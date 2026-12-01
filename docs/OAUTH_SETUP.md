# Hướng Dẫn Thiết Lập OAuth 2.0: Google Calendar & Gmail API

Tài liệu này hướng dẫn chi tiết từng bước thiết lập quyền truy cập đám mây (Cloud Integration) cho **Google Calendar** và **Gmail API v1** trên hệ thống **Local AI Assistant**.

---

## 0. Làm Rõ Về Chi Phí & Thẻ Tín Dụng (Billing & Free Tier)

| Dịch vụ | Yêu cầu thẻ tín dụng? | Chi phí sử dụng | Lưu ý quan trọng |
| :--- | :--- | :--- | :--- |
| **Google Cloud (Calendar & Gmail)** | ❌ **Không** | **100% Miễn phí** | Miễn phí cho ứng dụng Desktop ở chế độ Thử nghiệm (Testing mode) với tài khoản cá nhân. Không yêu cầu liên kết thẻ tín dụng. |

Hệ thống hoạt động theo cơ chế **Outbound Polling (Quét chủ động từ trong ra ngoài)**: Không cần mở port, không cần cài đặt ngrok hay webhook công khai.

---

## 1. Thiết Lập Google Cloud (Google Calendar API & Gmail API)

### Bước 1: Tạo Dự Án Trên Google Cloud Console
1. Truy cập [Google Cloud Console](https://console.cloud.google.com/) và đăng nhập bằng tài khoản Google.
2. Nhấn vào menu chọn dự án ở góc trên bên trái -> Chọn **New Project** (Dự án mới).
3. Đặt tên dự án: `Local-AI-Assistant` -> Nhấn **Create**.

### Bước 2: Bật Các API Cần Thiết
1. Vào menu **APIs & Services** -> **Enabled APIs & services** -> Nhấn **+ ENABLE APIS AND SERVICES**.
2. Tìm kiếm và bấm **Enable** cho 2 API:
   - **Google Calendar API**
   - **Gmail API**

### Bước 3: Cấu Hình Màn Hình Đồng Ý OAuth (OAuth Consent Screen)
1. Ở thanh menu bên trái, chọn **OAuth consent screen**.
2. Chọn **External** (Người dùng bên ngoài) -> Nhấn **Create**.
3. Điền thông tin cơ bản:
   - App name: `Local AI Assistant`
   - User support email: Email của bạn.
   - Developer contact email: Email của bạn.
4. Nhấn **Save and Continue** qua các bước Scopes.
5. Tại mục **Test users** (Người dùng thử nghiệm):
   - Nhấn **+ ADD USERS**.
   - Nhập chính địa chỉ email Google mà bạn muốn trợ lý AI truy cập lịch và thư.
   - Nhấn **Save and Continue** -> **Back to Dashboard**.

### Bước 4: Tạo Khóa OAuth Client ID (Desktop Application)
1. Chọn **Credentials** ở thanh menu bên trái.
2. Nhấn **+ CREATE CREDENTIALS** -> Chọn **OAuth client ID**.
3. Application type: Chọn **Desktop app**.
4. Name: `Local AI Desktop Client`.
5. Nhấn **Create**.
6. Một cửa sổ hiện ra -> Nhấn nút **DOWNLOAD JSON**.
7. Đổi tên file đã tải thành:
   `google_credentials.json`
8. Di chuyển file vào thư mục của dự án:
   `data/tokens/google_credentials.json`

### Bước 5: Xác Thực Lần Đầu & Kiểm Tra Gửi/Nhận Mail
Kích hoạt môi trường ảo Python và chạy các lệnh từ thư mục gốc. Đăng nhập qua trình duyệt để cấp các quyền `gmail.readonly`, `gmail.send`, `gmail.modify` và `gmail.labels`.
```powershell
# 1. Chỉ đăng nhập OAuth (mở trình duyệt cấp quyền, lưu token):
python backend/scripts/smoke_test_gmail_send.py --auth-only

# 2. Hoặc chạy kiểm tra gửi mail thực tế (gửi đến chính hộp thư của bạn và xác minh trong INBOX):
python backend/scripts/smoke_test_gmail_send.py

# 3. Gửi đến địa chỉ chỉ định:
python backend/scripts/smoke_test_gmail_send.py --to nguoinhan@example.com --subject "[Test] Thử nghiệm gửi mail"
```
Trình duyệt mở màn hình đăng nhập Google để bạn xác nhận quyền. Token Gmail được lưu dưới dạng JSON trong `data/tokens/google_gmail_token.json`. Kiểm tra `authenticated` và `has_modify_scope` tại `GET /api/emails/gmail/status`. Nếu cần cấp lại quyền, thêm `--force` vào lệnh `--auth-only`.

> **Lưu ý quan trọng về loại OAuth Client**:
> - Chọn loại **Desktop app** để xác thực trên máy cục bộ qua cổng ngẫu nhiên.
> - Nếu sử dụng loại **Web application**, Google yêu cầu redirect URI cố định. Bạn cần thêm redirect URI `http://localhost:8765/` trên Console và cấu hình `GOOGLE_OAUTH_PORT=8765` trong `.env`.
> - Ở chế độ Google Testing Mode, Refresh Token có thể hết hạn sau 7 ngày. Khi hết hạn, chỉ cần chạy lại lệnh `--auth-only`.

---

## 2. Lưu trữ token và quyền gắn nhãn

Gmail và Google Calendar ghi token bằng `Credentials.to_json()`. Giới hạn quyền đọc thư mục `data/tokens/` và giữ tệp token cùng `.env` ngoài kho mã nguồn. `.gitignore` đã khai báo thư mục token.

Hybrid Email dùng `gmail.modify` để tạo và gắn nhãn khi cấu hình thư mục bật đồng bộ. Worker giữ nhãn `INBOX` của Gmail. Xem [luồng đồng bộ Hybrid](HYBRID_EMAIL_CLASSIFICATION_PROPOSAL.md#3-duyệt-đề-xuất-phản-hồi-và-nhãn-gmail).

---

## 3. Kiểm tra tích hợp

```powershell
# 1. Kiểm tra gửi & xác thực Gmail API (OAuth v1)
python backend/scripts/smoke_test_gmail_send.py --auth-only   # Xác thực lần đầu
python backend/scripts/smoke_test_gmail_send.py               # Gửi mail thực tế & kiểm tra INBOX

# 2. Kiểm tra Google Calendar API
python backend/scripts/smoke_test_google_calendar.py

# 3. Kiểm tra Outbound Email Poller (Gmail, EML, PDF)
python backend/scripts/smoke_test_email.py

```

Các lệnh smoke test dùng tài khoản Google đã cấu hình và có thể gửi thư hoặc tạo sự kiện. Để chạy pytest, dùng [SQLite tạm theo README](../README.md#kiểm-thử).
