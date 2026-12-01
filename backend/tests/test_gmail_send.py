import base64
from concurrent.futures import ThreadPoolExecutor
import email
from email.message import EmailMessage
import email.policy
import json
from pathlib import Path
import ssl
from threading import Barrier, Event
from unittest.mock import MagicMock, patch
import pytest
from fastapi.testclient import TestClient
from google.oauth2.credentials import Credentials

from app.integrations.gmail import GmailService, SCOPES_GMAIL
from app.main import app

client = TestClient(app)


def test_gmail_send_email_success():
    service = GmailService()
    mock_api = MagicMock()

    mock_send = mock_api.users.return_value.messages.return_value.send
    mock_send.return_value.execute.return_value = {
        "id": "sent_msg_001",
        "threadId": "thread_001",
        "labelIds": ["SENT"],
    }

    with patch.object(service, "get_service", return_value=mock_api):
        res = service.send_email(
            to=["recipient@example.com"],
            subject="[Test] Tiêu đề tiếng Việt có dấu",
            body="Nội dung kiểm tra gửi email tự động.",
            cc=["cc@example.com"],
            bcc=["bcc@example.com"],
            is_html=False,
        )

    assert res["success"] is True
    assert res["provider"] == "gmail"
    assert res["message_id"] == "sent_msg_001"
    assert res["thread_id"] == "thread_001"
    assert "SENT" in res["label_ids"]

    # Verify message payload sent to API
    mock_send.assert_called_once()
    call_kwargs = mock_send.call_args[1]
    assert call_kwargs.get("userId") == "me"
    raw_b64 = call_kwargs["body"]["raw"]
    raw_bytes = base64.urlsafe_b64decode(raw_b64.encode("ascii"))
    parsed_msg = email.message_from_bytes(raw_bytes, policy=email.policy.default)

    assert parsed_msg["To"] == "recipient@example.com"
    assert parsed_msg["Cc"] == "cc@example.com"
    assert parsed_msg["Bcc"] == "bcc@example.com"
    assert parsed_msg["Subject"] == "[Test] Tiêu đề tiếng Việt có dấu"
    assert "Nội dung kiểm tra" in parsed_msg.get_payload()


def test_gmail_send_email_validation():
    service = GmailService()

    # Empty to
    with pytest.raises(ValueError, match="ít nhất một địa chỉ"):
        service.send_email(to=[], subject="Test", body="Hello")

    # Invalid email address (no @)
    with pytest.raises(ValueError, match="không hợp lệ"):
        service.send_email(to=["invalid-address"], subject="Test", body="Hello")

    # Subject with newline
    with pytest.raises(ValueError, match="xuống dòng"):
        service.send_email(to=["valid@example.com"], subject="Test\nHeader Injection", body="Hello")


def test_gmail_token_scope_check(tmp_path):
    token_file = tmp_path / "test_token.json"
    # Token only containing readonly scope
    token_data = {
        "token": "fake_token",
        "refresh_token": "fake_refresh",
        "token_uri": "https://oauth2.googleapis.com/token",
        "client_id": "test_client",
        "client_secret": "test_secret",
        "scopes": ["https://www.googleapis.com/auth/gmail.readonly"],
    }
    token_file.write_text(json.dumps(token_data), encoding="utf-8")

    service = GmailService()
    service.token_path = token_file

    # has_scopes fails because gmail.send is missing
    assert service.is_authenticated() is False

    with pytest.raises(PermissionError, match="Chưa đăng nhập Gmail"):
        service.authenticate(interactive=False)


def test_api_send_email_endpoints():
    # 1. Unauthenticated -> 401
    with patch("app.api.emails.gmail_service.is_authenticated", return_value=False):
        res = client.post(
            "/api/emails/send",
            json={
                "to": ["user@test.com"],
                "subject": "Test",
                "body": "Test body",
            },
        )
        assert res.status_code == 401
        assert "Chưa đăng nhập" in res.json()["detail"]

    # 2. Invalid input -> 400
    with patch("app.api.emails.gmail_service.is_authenticated", return_value=True):
        res = client.post(
            "/api/emails/send",
            json={
                "to": ["not-an-email"],
                "subject": "Test",
                "body": "Test body",
            },
        )
        assert res.status_code == 400

    # 3. Success -> 200
    with patch("app.api.emails.gmail_service.is_authenticated", return_value=True), \
         patch("app.api.emails.gmail_service.send_email") as mock_send:
        mock_send.return_value = {
            "success": True,
            "provider": "gmail",
            "message_id": "msg_999",
            "thread_id": "thread_999",
            "label_ids": ["SENT"],
        }
        res = client.post(
            "/api/emails/send",
            json={
                "to": ["target@example.com"],
                "subject": "Chào bạn",
                "body": "Nội dung tiếng Việt",
            },
        )
        assert res.status_code == 200
        assert res.json()["message_id"] == "msg_999"

    # 4. Gmail API runtime error -> 502
    with patch("app.api.emails.gmail_service.is_authenticated", return_value=True), \
         patch("app.api.emails.gmail_service.send_email", side_effect=RuntimeError("Gmail API lỗi HTTP 500")):
        res = client.post(
            "/api/emails/send",
            json={
                "to": ["target@example.com"],
                "subject": "Chào bạn",
                "body": "Nội dung",
            },
        )
        assert res.status_code == 502


def test_api_gmail_status():
    with patch("app.api.emails.gmail_service.is_authenticated", return_value=True), \
         patch("app.api.emails.gmail_service.get_profile_email", return_value="myuser@gmail.com"):
        res = client.get("/api/emails/gmail/status")
        assert res.status_code == 200
        data = res.json()
        assert data["authenticated"] is True
        assert data["email"] == "myuser@gmail.com"
        assert "credentials_path" in data
        assert "token_path" in data


def test_gmail_retry_on_read_operation_timed_out():
    """Kiểm tra _execute_with_retry tự động phục hồi khi gặp 'The read operation timed out'."""
    service = GmailService()
    calls = []

    def flaky_call(svc):
        calls.append(1)
        if len(calls) == 1:
            raise TimeoutError("The read operation timed out")
        return {"labels": [{"id": "Label_1", "name": "Tuyển dụng"}]}

    with patch.object(service, "get_service", return_value=MagicMock()):
        result = service._execute_with_retry(flaky_call, max_retries=2)
        assert len(calls) == 2
        assert result["labels"][0]["name"] == "Tuyển dụng"


def test_gmail_transport_isolated_between_threads_during_ssl_retry():
    service = GmailService()
    started = Barrier(2)
    retried = Event()

    def healthy_worker():
        original = service.get_service()
        started.wait(timeout=5)
        assert retried.wait(timeout=5)
        return original, service.get_service()

    def retrying_worker():
        attempts = []

        def fetch(client):
            attempts.append(client)
            if len(attempts) == 1:
                started.wait(timeout=5)
                raise ssl.SSLError("RECORD_LAYER_FAILURE")
            return client

        try:
            service._execute_with_retry(fetch, max_retries=1)
        finally:
            retried.set()
        return attempts

    with patch.object(service, "_load_creds", side_effect=lambda: Credentials(token="fake")), \
        ThreadPoolExecutor(max_workers=2) as executor:
        healthy = executor.submit(healthy_worker)
        retrying = executor.submit(retrying_worker)
        healthy_original, healthy_after_retry = healthy.result(timeout=10)
        failed, replacement = retrying.result(timeout=10)

    assert healthy_after_retry is healthy_original
    assert len({id(client._http.http) for client in (healthy_original, failed, replacement)}) == 3
    assert replacement._http.http.timeout == 30.0


def test_gmail_list_user_labels_cache_and_timeout_fallback():
    """Kiểm tra list_user_labels lưu cache và trả về cache khi timeout."""
    service = GmailService()
    service._labels_cache = [{"id": "Label_Cached", "name": "Thực tập"}]
    service._labels_cache_time = 9999999999.0  # Far in the future -> cache is valid

    # Lần 1: Không gọi API, trả về từ cache
    with patch.object(service, "_execute_with_retry") as mock_exec:
        labels = service.list_user_labels(force_refresh=False)
        assert len(labels) == 1
        assert labels[0]["name"] == "Thực tập"
        mock_exec.assert_not_called()

    # Lần 2: Ép refresh nhưng API bị Timeout -> Fallback về cache cũ
    with patch.object(service, "_execute_with_retry", side_effect=TimeoutError("The read operation timed out")):
        labels = service.list_user_labels(force_refresh=True)
        assert len(labels) == 1
        assert labels[0]["name"] == "Thực tập"
