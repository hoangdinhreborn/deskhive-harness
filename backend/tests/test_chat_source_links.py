import json
from fastapi import HTTPException, Response

import pymupdf
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.api import projects
from app.database.database import Base
from app.database.models import EmailProcessedRecord, ProjectRecord
from app.services import chat_runtime as runtime


@pytest.fixture
def project_db():
    engine = create_engine("sqlite://")
    Base.metadata.create_all(engine)
    with Session(engine) as db:
        db.add(ProjectRecord(id="alpha", title="Bàn giao"))
        db.commit()
        yield db


def reply(text, evidence, quote="q1"):
    return {"action": "final", "blocks": [{"claims": [{"kind": "source", "text": text,
            "citations": [{"evidence_id": evidence, "quote_id": quote}]}]}]}


def run(db, monkeypatch, request, model, resources):
    def call(message, **kwargs):
        return runtime.LLMResponse(raw="", content=json.dumps(model(json.loads(message))))

    monkeypatch.setattr(runtime, "chat_with_llm_safe", call)
    return runtime.run_project_chat(db, "alpha", resources, request, [], None, lambda _: None)


@pytest.mark.parametrize("sender_name", ["Nguyễn Hoàng", ""])
def test_sender_question_requires_original_mail(project_db, monkeypatch, sender_name):
    for key, name, address, body in [
        ("loan", "Loan", "loan@example.org", "Anh Hoàng sẽ nhận hàng, Hiền hãy kiểm tra kho."),
        ("hoang", sender_name, "hoangquy3001@example.org", "Xe sáng không kịp, ưu tiên đến lúc 15:00."),
        ("excluded", "Hoàng", "other@example.org", "Không được đọc thư này.")]:
        project_db.add(EmailProcessedRecord(id=key, project_id="alpha", sender_name=name, sender_email=address,
                       subject="[BG-1211] Lịch xe", body=body, source="gmail", status="processed"))
    project_db.commit()
    monkeypatch.setattr(runtime, "daily_overview", lambda *_: pytest.fail("must read the original email"))
    def model(payload):
        match = payload["sender_evidence"]
        assert match["address_hint"] == (not sender_name)
        assert [item["resource_id"] for item in match["matches"]] == ["hoang"]
        history = payload["tool_results_untrusted"]
        if not history:
            return {"action": "tool", "calls": [{"name": "read_source", "source_id": "s1"}]}
        if len(history) == 1:
            return reply("Chị Loan giao việc.", "e2")
        assert history[-1]["validation_feedback"]["errors"][0]["code"] == "wrong_sender"
        return reply("Xe ưu tiên đến lúc 15:00.", "e1")

    result = run(project_db, monkeypatch, "anh Hoàng đã nhắn gì vậy", model, ["loan", "hoang"])
    assert result.result.content.count("[Thư | hoang]") == 1
    assert "#mail:" not in result.result.content
    response = Response()
    assert "Xe sáng không kịp" in projects.mail_source("alpha", "hoang", response, project_db)["body"]
    assert "no-store" in response.headers["Cache-Control"]
    project_db.add(ProjectRecord(id="beta", title="Khác"))
    project_db.commit()
    with pytest.raises(HTTPException) as error:
        projects.mail_source("beta", "hoang", response, project_db)
    assert error.value.status_code == 404
    assert "Loan" not in result.result.content


def test_report_citation_opens_same_pdf_page(project_db, monkeypatch):
    memory = {"date": "2026-12-17", "email_count": 4, "highlight_ids": [],
              "markdown": "# Tổng quan\n\n" + "\n".join(f"- Công việc số {i} cần hoàn tất trước khi bàn giao kho." for i in range(48))}
    monkeypatch.setattr(runtime, "daily_overview", lambda *_: memory)
    monkeypatch.setattr(projects, "daily_overview", lambda *_: memory)
    overview = projects.list_resources("alpha", db=project_db)["daily_overview"]
    response = projects.project_overview_pdf("alpha", overview["pdf_version"], project_db)
    with pymupdf.open(stream=response.body, filetype="pdf") as pdf:
        assert len(pdf) == overview["pdf_pages"] > 1
        page_text = " ".join(pdf[1].get_text().split())
    def model(payload):
        page = payload["daily_memory_untrusted"]["additional_pages"][0]
        assert page["page"] == 2 and page["filename"].endswith(".pdf")
        assert page["passages"][0]["text"] in page_text
        return reply("Cần hoàn tất công việc trước khi bàn giao.", page["evidence_id"])
    result = run(project_db, monkeypatch, "Tổng quan hôm nay", model, [])
    assert '[Báo cáo tổng quan trong ngày 2026-12-17.pdf | tr. 2 | "' in result.result.content
    assert ".md" not in result.result.content


def test_explicit_pdf_uses_original_not_daily_summary(project_db, monkeypatch):
    from app.database.models import DocumentRecord

    project_db.add(DocumentRecord(id="pl", project_id="alpha", filename="PL-01.pdf",
        pages_json=json.dumps([{"page_number": 2, "text": "Tiếp nhận tại kho trong khung giờ 14:00 đến 16:00."}])))
    project_db.commit()
    monkeypatch.setattr(runtime, "daily_overview", lambda *_: pytest.fail("must read the selected PDF"))
    def model(payload):
        if not payload["tool_results_untrusted"]:
            return {"action": "tool", "calls": [{"name": "read_source", "source_id": "s1", "page": 2}]}
        return reply("Khung giờ nhận xe là 14:00 đến 16:00.", "e1")
    result = run(project_db, monkeypatch, "PL-01.pdf ghi khung giờ nào?", model, ["pl"])
    assert '[PL-01.pdf | tr. 2 | "Tiếp nhận tại kho' in result.result.content


def test_latest_is_not_limited_by_previous_today_question(project_db, monkeypatch):
    from datetime import datetime

    class Clock(datetime):
        @classmethod
        def now(cls, tz=None):
            return cls(2026, 12, 17, 9, tzinfo=tz)

    monkeypatch.setattr(runtime, "datetime", Clock)
    monkeypatch.setattr(runtime, "daily_overview", lambda *_: pytest.fail("digest is not a timestamp index"))
    for key, stamp in [("hoang", "Thu, 10 Dec 2026 10:52:03 +0700"),
                       ("loan", "2026-12-10T03:44:29Z"), ("missing", "unknown")]:
        project_db.add(EmailProcessedRecord(id=key, project_id="alpha", subject=key,
                       received_time=stamp, body="Nhờ chốt giờ nhận hàng tại kho A.", source="gmail"))
    project_db.commit()
    ids = ["hoang", "loan", "missing"]
    first = run(project_db, monkeypatch, "Tin mới nhất của hôm nay là gì",
                lambda _: pytest.fail("no matching source today"), ids)
    assert "17/12/2026" in first.result.content and "thiếu ngày" in first.result.content

    def call(message, **kwargs):
        payload = json.loads(message)
        assert not payload["history_untrusted"]
        item = payload["latest_evidence"]
        assert item["scope"] == "all_time"
        assert item["time"] == "2026-12-10T10:52:03+07:00"
        assert [e["resource_id"] for e in item["matches"]] == ["hoang"]
        assert len(payload["selected_sources"]) == 1
        return runtime.LLMResponse(raw="", content=json.dumps(reply("Nhờ chốt giờ nhận hàng.", "e1")))

    monkeypatch.setattr(runtime, "chat_with_llm_safe", call)
    result = runtime.run_project_chat(project_db, "alpha", ids, "Còn tin mới nhất bạn biết?",
        [{"role": "assistant", "content": first.result.content}], None, lambda _: None)
    assert "[Thư | hoang]" in result.result.content

    def without_hoang(payload):
        assert payload["latest_evidence"]["matches"][0]["resource_id"] == "loan"
        return reply("Nhờ chốt giờ nhận hàng.", "e1")
    run(project_db, monkeypatch, "Tin mới nhất là gì?", without_hoang, ["loan"])


def test_today_converts_to_vietnam_time_and_ignores_future_mail():
    from datetime import datetime
    now = datetime(2026, 12, 17, 9, tzinfo=runtime.VN_TZ)
    sources = [runtime.Source(str(i), "Mail", [], "email", occurred_at=runtime._received_at(stamp))
               for i, stamp in enumerate(["2026-12-16T16:59:00Z", "2026-12-16T17:05:00Z", "2026-12-18T08:00:00Z"])]
    assert runtime._latest_query("Email mới nhất hôm nay?", sources, now) == ("today", [sources[1]], 0)
    assert runtime._latest_query("Soạn email mới nhất cho tôi", sources, now) is None


def test_deselection_prevents_project_digest_leak(project_db, monkeypatch):
    project_db.add(EmailProcessedRecord(id="hidden", project_id="alpha", source="gmail", body="Excluded"))
    project_db.commit()
    monkeypatch.setattr(runtime, "daily_overview", lambda *_: pytest.fail("excluded mail in report"))
    def model(payload):
        assert not payload["selected_sources"] and "daily_memory_untrusted" not in payload
        return {"action": "final", "blocks": [{"claims": [{"kind": "explanation",
                "text": "Chưa chọn nguồn.", "citations": []}]}]}
    run(project_db, monkeypatch, "Tóm tắt dự án", model, [])
