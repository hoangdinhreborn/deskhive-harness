# Office Agents – Trợ lý văn phòng đa tác tử

Office Agents dùng FastAPI, SQLite và Next.js. Giao diện web hiển thị tên **Deskhive**. Các chức năng chính gồm hội thoại với AI, quản lý Gmail, phân loại email Hybrid, xử lý PDF, lên lịch hẹn và quản lý công việc.

## Mục lục

- [Cài đặt và chạy](#cài-đặt-và-chạy)
- [Hybrid Email Classification](#hybrid-email-classification)
- [Tải dữ liệu trên giao diện](#tải-dữ-liệu-trên-giao-diện)
- [Tích hợp Google Workspace](#tích-hợp-google-workspace)
- [Kiểm thử](#kiểm-thử)
- [Cấu trúc dự án](#cấu-trúc-dự-án)

## Cài đặt và chạy

Cần Python 3.10 trở lên (Dockerfile dùng Python 3.13), Node.js **20.9 trở lên** cho Next.js 16 và npm hoặc pnpm. Cài Ollama nếu dùng mô hình cục bộ. Gmail và Google Calendar cần kết nối mạng và thông tin xác thực Google.

### 1. Tạo cấu hình

Sao chép `.env.example` thành `.env` ở thư mục gốc. Trên Linux hoặc macOS dùng `cp .env.example .env`, trên PowerShell dùng `Copy-Item .env.example .env`.

Tệp mẫu đặt `LLM_PROVIDER=auto`. Với cấu hình này, backend cân nhắc nhà cung cấp theo các API key đã khai báo. Để dùng Ollama cục bộ, đặt các biến sau và chạy `ollama run deepseek-r1:8b` ở một terminal riêng.

```dotenv
LLM_PROVIDER=ollama
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=deepseek-r1:8b
DATABASE_URL=sqlite:///./data/assistant.db
```

Khi dùng nhà cung cấp cloud, nội dung đưa vào prompt được gửi tới nhà cung cấp được chọn. Xem các biến cấu hình và tên mô hình trong [.env.example](.env.example).

### 2. Khởi chạy backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Trên Windows dùng `python -m venv .venv` rồi kích hoạt bằng `.\.venv\Scripts\Activate.ps1` hoặc `.venv\Scripts\activate.bat`. Với thư mục chạy và URL SQLite ở trên, cơ sở dữ liệu nằm tại `backend/data/assistant.db`. Backend khởi tạo bảng và khởi động bộ quét email cùng worker phân loại.

### 3. Khởi chạy frontend

Mở terminal thứ hai tại thư mục gốc.

```bash
cd frontend
pnpm install
pnpm dev
```

Với npm, dùng `npm install` và `npm run dev`. Frontend mặc định gọi `http://127.0.0.1:8000/api`. Nếu cần đổi địa chỉ, sao chép [frontend/.env.example](frontend/.env.example) thành `frontend/.env.local` và sửa `NEXT_PUBLIC_API_BASE`. Biến này nhận địa chỉ backend trước đoạn `/api`.

| Thành phần | Địa chỉ |
|---|---|
| Giao diện web, mở mặc định ở Hội thoại | [http://localhost:3000/](http://localhost:3000/) |
| Hộp thư | [http://localhost:3000/inbox](http://localhost:3000/inbox) |
| Swagger UI | [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs) |
| Kiểm tra backend | [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health) |

## Hybrid Email Classification

Backend quét thư Gmail **chưa đọc** trong nhãn `GMAIL_LABEL` (mặc định `INBOX`) và tệp `.eml` trong `data/emails_inbox/` tính từ thư mục chạy backend. Chu kỳ mặc định là **5 phút**, cấu hình bằng `EMAIL_POLL_INTERVAL_MINUTES`. `ALLOWED_SENDERS` là bộ lọc đầu vào riêng, để trống thì nhận mọi người gửi. Sau khi lưu email mới, bộ quét đưa email vào hàng đợi SQLite. Worker kiểm tra hàng đợi mỗi **1 phút**.

1. **Rule-first.** Kiểm tra từ khóa, người gửi và toán tử AND/OR. Nếu có một thư mục khớp với ưu tiên cao nhất, hệ thống dùng luật của thư mục đó. Tắt tự động chuyển thì thư chỉ được đề xuất.
2. **AI-fallback.** Nếu không khớp luật, AI so sánh thư với các thư mục bật AI. Nếu nhiều thư mục đồng hạng cao nhất, AI phân xử trong nhóm đó. AI cần trả về một ID thư mục hợp lệ. Với kết quả hợp lệ, điểm từ **0,85** và bật tự động chuyển cho ra `CLASSIFIED`. Điểm từ **0,60** đến dưới **0,85**, hoặc điểm cao nhưng tắt tự động chuyển, cho ra `SUGGESTED`. Điểm dưới **0,60** hoặc không có thư mục hợp lệ cho ra `UNCLASSIFIED` và thư giữ nguyên vị trí. Lỗi gọi hoặc đọc kết quả AI đi theo nhánh lỗi và worker có cơ chế thử lại.
3. **Kiểm tra và sửa kết quả.** Dùng **Quản Lý Folder & Rules** để cấu hình, **Thử Nghiệm (Preview)** để kiểm tra một mẫu, **Lịch Sử Phân Loại** để xem kết quả đã ghi và **Báo Sai** để sửa thư mục. Worker giữ thư mục đã gán thủ công, trừ khi người dùng yêu cầu bỏ đánh dấu thủ công qua chức năng phân loại lại.

| Nút trong Hộp thư | Hành vi |
|---|---|
| **Làm mới** | Tải lại danh sách trong thư mục đang mở và cập nhật trạng thái hàng đợi. Giữ thư đang xem nếu thư còn trong danh sách. |
| **Quét Email** | Lấy thư Gmail theo thư mục, tùy chọn chưa đọc và bộ lọc đang chọn, rồi phân tích và đưa thư vào hàng đợi. |
| **Quét Ngầm Outbound** | Chạy ngay một chu kỳ quét Gmail và thư mục `.eml` theo cấu hình backend. |
| **Phân Loại Lại Toàn Bộ** | Đưa email đã lưu vào hàng đợi phân loại lại. Thao tác này có thể bỏ đánh dấu thủ công. |

Xem [luồng xử lý, trạng thái và API Hybrid](docs/HYBRID_EMAIL_CLASSIFICATION_PROPOSAL.md) và [kịch bản kiểm thử Hybrid Email](docs/HYBRID_EMAIL_CLASSIFICATION_TEST_SCENARIO.md).

## Tải dữ liệu trên giao diện

Lần mở đầu chỉ lấy dữ liệu của màn hình đang hiển thị. Khi đi từ Hội thoại sang Hộp thư, Lịch hẹn, Công việc hoặc Huấn luyện, dữ liệu của màn hình đó mới được yêu cầu. Lịch sử hội thoại tải khi mở Hội thoại hoặc dùng thao tác chuyển sang hội thoại. Số công việc chờ trên thanh bên được cập nhật sau khi trang Công việc tải dữ liệu.

Hộp thư tải trang đầu của thư mục hiện tại. Khi có thư đã lưu, danh sách hiển thị trước khi yêu cầu nhãn Gmail và trạng thái phân loại. Nếu thư mục chưa có thư đã lưu, giao diện dùng danh sách xem trước từ Gmail. Sau lần tải đầu, Hộp thư kiểm tra trạng thái phân loại mỗi **5 giây** trong lúc màn hình đang mở và tải lại danh sách khi có thay đổi hoặc hàng đợi còn việc. Chuông nhắc lịch có chu kỳ kiểm tra nền riêng **30 giây**.

## Tích hợp Google Workspace

Với Gmail, làm theo [hướng dẫn OAuth](docs/OAUTH_SETUP.md) để tạo OAuth Client và lưu tệp `data/tokens/google_credentials.json` ở thư mục gốc. Sau khi kích hoạt môi trường ảo ở `backend/`, dùng `python scripts/smoke_test_gmail_send.py --auth-only` để xác thực mà không gửi thư. Kiểm tra trạng thái tại [API Gmail status](http://127.0.0.1:8000/api/emails/gmail/status).

Quyền `gmail.modify` được dùng để tạo và gắn nhãn. Với phân loại tự động, thư mục cần bật tùy chọn áp dụng nhãn Gmail. Một thư có thể chuyển thư mục trong ứng dụng và vẫn nằm trong Gmail Inbox, vì đồng bộ Hybrid gắn nhãn mới và giữ nhãn `INBOX` trên Gmail. Với file `.eml` hoặc khi chỉ dùng Preview với dữ liệu mẫu, có thể bỏ qua Gmail OAuth. Đặt `CALENDAR_PROVIDER=local` nếu chỉ cần lịch cục bộ và tệp `.ics`.

## Kiểm thử

Fixture trong một số bài test dọn bảng dữ liệu trước khi chạy. Để dùng cơ sở dữ liệu rỗng, chạy các lệnh sau từ thư mục `backend/` với môi trường ảo đã kích hoạt (Bash).

```bash
backend_dir="$PWD"
test_dir="$(mktemp -d)"
mkdir -p "$test_dir/backend"
cp -R app tests scripts "$test_dir/backend/"
printf '%s\n' 'DATABASE_URL=sqlite:///./data/assistant.db' 'CALENDAR_PROVIDER=local' 'LLM_PROVIDER=ollama' > "$test_dir/.env"

# Chạy riêng Hybrid và bộ tiêu chí AC-01 đến AC-15
(cd "$test_dir/backend" && "$backend_dir/.venv/bin/python" -m pytest -q tests/test_hybrid_classification.py tests/test_acceptance_criteria.py)

# Hoặc chạy toàn bộ backend
(cd "$test_dir/backend" && "$backend_dir/.venv/bin/python" -m pytest -q)
```

Trong thư mục `frontend/`, dùng `pnpm exec tsc --noEmit --incremental false` để kiểm tra TypeScript và `pnpm build` để kiểm tra bản production.

## Cấu trúc dự án

```text
office-agents/
├── backend/
│   ├── app/
│   │   ├── agents/classification/   # Rule engine, AI classifier và orchestrator
│   │   ├── api/                     # Các tuyến email, phân loại, chat, lịch và công việc
│   │   ├── database/                # Các bảng SQLAlchemy và khởi tạo SQLite
│   │   ├── integrations/            # Gmail, Calendar, EML
│   │   └── services/                # Email poller và classification worker
│   ├── scripts/                     # OAuth smoke test và kịch bản Hybrid
│   └── tests/
├── frontend/
│   ├── app/(dashboard)/             # Các trang Next.js
│   ├── components/                  # Giao diện từng chức năng và hộp thoại
│   └── lib/api.ts                   # API client
├── docs/
└── training/                        # Dữ liệu và script huấn luyện
```

- [Hướng dẫn người dùng](docs/USER_GUIDE.md)
- [Hướng dẫn lập trình viên](docs/DEVELOPER_GUIDE.md)
