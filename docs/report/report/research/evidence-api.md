# DeskHive — sổ đối chiếu backend

Ảnh chụp mã nguồn checkout chính, không gồm worktree phụ. Đường dẫn tính từ gốc kho. Kiểm kê tĩnh: đếm từng decorator HTTP của các router được đăng ký và của ứng dụng; một bí danh là một cặp method/path riêng. Không chạy server, gọi Google, đo tải hoặc chạy migration trên dữ liệu người dùng.

## Giao diện HTTP (đối chiếu từng tuyến ở cuối sổ)

- [API01] 11 router được nhập và gắn không thêm tiền tố; chúng khai báo 95 cặp HTTP. Ba GET trực tiếp đưa tổng số lên 98. `/static` là mount có điều kiện, không phải decorator; ứng dụng dùng tài liệu FastAPI mặc định. `/` cũng nhận callback loopback. `backend/app/main.py:10-20`, `backend/app/main.py:42-47`, `backend/app/main.py:58-69`, `backend/app/main.py:101-129`.
- [API02] OAuth (3): status không cache; khởi tạo ở đúng origin, cookie state; callback đối chiếu state rồi chuyển hướng, không giao token cho frontend. `backend/app/api/auth.py:15-71`, `backend/app/services/google_oauth.py:92-131`, `backend/app/services/google_oauth.py:155-180`.
- [API03] Dự án (7): cấu hình và thành viên, danh sách/tài nguyên gồm tổng quan ngày, PDF, thư, nháp; xóa vật lý, restore trả 410. `backend/app/api/projects.py:19-130`, `backend/app/services/daily_overview.py:35-59`, `backend/app/services/project_deletion.py:39-98`.
- [API04] Email (29): gửi Gmail trực tiếp khác luồng duyệt trả lời; fetch thô khác sync nhãn; `/sync`, `/analyze`, `/poll-now` dùng chung bộ nhận việc; rules cũ trả 410. Báo cáo ngày có thể xuất/tải PDF. `backend/app/api/emails.py:78-139`, `backend/app/api/emails.py:140-238`, `backend/app/api/emails.py:252-366`, `backend/app/api/emails.py:370-453`, `backend/app/services/pdf_generator.py:16-33`.
- [API05] Inbox (8): cài đặt, nhãn, thông báo phân trang theo ID, đánh dấu đã xem **trong DB**, liên kết Gmail, xem trước và chọn đích. Phân loại cục bộ không lấy model dự phòng; khi nhiều dự án khớp phải xem lại. `backend/app/api/inbox.py:131-220`, `backend/app/services/inbox_routing.py:299-380`, `backend/app/services/inbox_classifier.py:73-89`.
- [API06] Tài liệu (4): kiểm tra đầu tệp và giới hạn trước khi tóm tắt PDF, lưu tệp gốc và văn bản theo trang/đoạn; lỗi ghi DB dọn bản sao, lỗi trích nháp lịch sau commit chỉ ghi cảnh báo. Phân biệt với tóm tắt văn bản không có tệp gốc. `backend/app/api/documents.py:49-112`, `backend/app/api/documents.py:129-207`, `backend/app/services/document_processing.py:22-44`.
- [API07] Chat (11): phiên/tin, nháp gửi và đối soát; đồng bộ hoặc SSE có sự kiện kết thúc/lỗi, worker riêng; upload trong chat đã bỏ. `backend/app/api/chat.py:102-126`, `backend/app/api/chat.py:142-249`, `backend/app/api/chat.py:250-305`, `backend/app/api/chat.py:393-417`, `backend/app/services/chat_runtime.py:184-210`, `backend/app/services/chat_runtime.py:284-336`.
- [API08] Phương án (3): đề xuất theo vấn đề ghi `solutions`, nhưng tinh chỉnh tài nguyên ghi JSON và phiên bản trên thư hoặc tài liệu, không thêm dòng vào `solutions`. `backend/app/api/solutions.py:17-74`, `backend/app/services/solution_workflow.py:22-48`, `backend/app/services/solution_workflow.py:78-100`.
- [API09] Lịch (15): hai đường trích xuất chỉ tạo nháp; tạo thẳng trả 410. Duyệt, kiểm tra trùng/xung đột, đọc lại Google rồi mới xác nhận, hỗ trợ đối soát, hoàn tác, tải ICS và truy vấn liên dự án theo cờ. `backend/app/api/calendar.py:31-133`, `backend/app/services/calendar_workflow.py:292-369`, `backend/app/services/calendar_workflow.py:374-433`.
- [API10] Tác vụ (4): danh sách, tạo, sửa và xóa theo dự án; không có GET chi tiết riêng. `backend/app/api/tasks.py:47-97`, `backend/app/api/tasks.py:130-164`.
- [API11] Phản hồi (5): cờ dự án chặn ghi khi tắt; danh sách/thống kê theo dự án. Hai route quản trị không yêu cầu project_scope: xuất dataset thật nhưng loss/log mô phỏng; reload chỉ hỏi trạng thái và ước lượng VRAM. `backend/app/api/feedback.py:47-96`, `backend/app/api/feedback.py:150-176`, `backend/app/api/feedback.py:185-248`.
- [API12] LLM (6): lưu cấu hình và bí mật riêng, chống trùng ID model giữa các provider ở tầng ứng dụng, dọn selection khi xóa; fallback phải cục bộ, discovery là hành động riêng. `backend/app/api/llm.py:13-84`, `backend/app/services/llm_settings.py:19-46`, `backend/app/services/llm_settings.py:54-83`.

## Vòng đời, lưu trữ, di trú

- [API13] Lifespan gọi init_db trước khi bật poller theo cờ; sau yield yêu cầu dừng, không chờ hoàn thành job. Có ba lịch nền độc lập (đồng bộ dự án, phát hiện Inbox, phân loại AI). `backend/app/main.py:27-46`, `backend/app/services/email_poller.py:21-57`.
- [API14] SQLAlchemy lấy URL cấu hình (SQLite tệp mặc định), giải đường dẫn và bật foreign_keys trên từng kết nối SQLite; get_db đóng session ở finally, việc commit thuộc nghiệp vụ. `backend/app/config.py:89`, `backend/app/database/database.py:7-32`. Không có cam kết hỗ trợ mọi DB chỉ vì URL cấu hình được.
- [API15] Di trú ngay trong init_db, không thấy chuỗi phiên bản Alembic trong backend: create_all, dò cột rồi ALTER, tạo chỉ mục, bổ sung dữ liệu Inbox, tài liệu, email và lịch; khi khởi động đánh dấu thư processing bị gián đoạn thành error. `backend/app/database/database.py:35-105`.
- [API16] Gom hàng mồ côi của bảy bảng vào dự án legacy, điền ID nhà cung cấp và vai trò người gửi, chỉ mục ghép thư; trigger SQLite chặn INSERT vào dự án không còn hoạt động, bảo vệ tin chat trên DB cũ; nhập nháp cũ nếu chưa có và bỏ qua JSON hỏng. Có mã kiểm thử lặp migration, không coi là kết quả chạy. `backend/app/database/database.py:106-147`, `backend/app/services/calendar_workflow.py:99-116`, `backend/tests/test_projects.py:157`, `backend/tests/test_inbox_project_integration.py:57`.
- [API17] Phạm vi dự án là bộ lọc, không phải tài khoản/RBAC. Thiếu project_id chọn/tạo legacy; owned_query cho legacy có thể đọc cả hàng NULL. CORS rộng, auth Google riêng, và calendar có truy vấn tổng hợp. `backend/app/services/projects.py:9-32`, `backend/app/main.py:49-69`, `backend/app/api/calendar.py:98-119`.
- [API18] Một worker daemon/hàng đợi và tiến độ trong RAM, giữ một việc đang chờ/chạy mỗi dự án; xóa tín hiệu Inbox theo timestamp đã đọc và chỉ khi lưu thành công. Dữ liệu nguồn và kết quả phân tích ghi riêng; retry từ nội dung đã lưu. `backend/app/services/email_sync_jobs.py:15-86`, `backend/app/services/email_ingest.py:117-221`, `backend/app/services/email_analysis.py:101-134`.
- [API19] Duyệt thư: soạn khác với phát lệnh; gửi dùng mã yêu cầu/hàm băm và RFC Message-ID; ghi nhận kết quả mơ hồ rồi đối soát, không mặc định tái gửi. Xóa dự án khóa tạm, gỡ liên kết hai chiều lịch, dọn hàng và tệp, không phải API thu hồi thư đã gửi. `backend/app/services/email_reply.py:185-240`, `backend/app/services/email_reply.py:293-366`, `backend/app/services/project_deletion.py:39-98`.
- [API20] Kiểm soát phiên bản: nháp lịch từ 1, PATCH kiểm tra rồi tăng theo điều kiện; duyệt cũng khóa phiên bản trước khi ghi lịch pending. Phương án tài nguyên từ 0, kiểm tra trước suy luận và UPDATE theo phiên bản sau suy luận; tối đa 20 ràng buộc, kết quả 1–3 phương án, xung đột 409. `backend/app/schemas/calendar.py:118-131`, `backend/app/database/models.py:116-117`, `backend/app/database/models.py:139-140`, `backend/app/database/models.py:213-217`, `backend/app/schemas/solution.py:10-25`, `backend/app/services/solution_workflow.py:29-39`, `backend/app/services/solution_workflow.py:78-98`, `backend/app/services/calendar_workflow.py:119-129`, `backend/app/services/calendar_workflow.py:310-342`.
- [API21] Kiểm tra đầu vào không phải ràng buộc SQL: project config 30–720 phút, 30 luật Inbox, tên và ID nhãn đi đôi; tệp PDF mặc định 50 MiB; gửi trả lời tối đa 20 đính kèm, ngân sách byte riêng. Schema thư nội bộ khác hợp đồng HTTP, pagination và chat có kiểu riêng. `backend/app/schemas/project.py:75-103`, `backend/app/api/documents.py:54-65`, `backend/app/config.py:73`, `backend/app/api/emails.py:107-123`, `backend/app/schemas/email_reply.py:8-44`, `backend/app/schemas/email.py:6-24`, `backend/app/schemas/pagination.py:7-12`, `backend/app/schemas/chat.py:32-79`, `backend/app/schemas/llm.py:22-55`.
- [API22] Middleware che query callback; riêng lỗi validation `/api/llm/` không lặp giá trị gửi vào; ngoại lệ LLMError ánh xạ mã HTTP. Trích dẫn hiển thị trong chat khác dấu nguồn bị lược trong văn bản báo cáo. `backend/app/main.py:72-98`, `backend/app/services/chat_runtime.py:284-336`, `backend/app/services/report_citations.py:15-22`.

## 18 bảng ORM: nguồn khai báo khóa và vai trò

- [API23] Ba bảng cấu hình: `llm_providers` (PK id, catalog JSON); `llm_provider_secrets` (PK/FK provider_id, CASCADE); `llm_runtime` (PK id, hai model ID không FK, service dùng dòng 1). `backend/app/database/models.py:8-27`, `backend/app/services/llm_settings.py:38-55`.
- [API24] `projects`: PK id, ba khóa duy nhất đơn **độc lập** trên mail_label_id/name/key, nullable. `project_members`: PK id, FK project_id bắt buộc, UNIQUE(project_id,email). `backend/app/database/models.py:30-45`, `backend/app/database/models.py:86-93`.
- [API25] `inbox_mailboxes`: PK account_key, lưu checkpoint; `inbox_notifications`: PK id tự tăng, FK hộp thư, UNIQUE(account_key,message_id), ba chỉ mục phân trang/trạng thái/chưa xem; project_id chỉ là dấu vết logic, không FK. `backend/app/database/models.py:48-83`.
- [API26] `documents`, `emails_processed`: FK project_id nullable, PK id; nguồn và phương án lưu trên mỗi hàng. Email có unique index(project_id,source,provider_message_id); ID nghiệp vụ cũ được giữ. `backend/app/database/models.py:96-119`, `backend/app/database/models.py:184-224`.
- [API27] `calendar_drafts`, `calendar_events`: PK id, FK dự án và FK chéo ở approved_event_id/draft_id (đều nullable, không UNIQUE); draft có FK phiên chat tùy chọn. resource_id không FK. Chỉ mục UNIQUE trên stable_hash của sự kiện. `backend/app/database/models.py:131-170`.
- [API28] `solutions`, `tasks`, `rl_feedbacks`: PK id, mỗi bảng có FK dự án nullable. source_reference của task là chuỗi không FK. `backend/app/database/models.py:173-181`, `backend/app/database/models.py:276-302`.
- [API29] `sent_mails`: PK id, FK dự án bắt buộc, RFC Message-ID duy nhất, request_hash **không** UNIQUE; resource_id và solution_id không FK. `email_folder_rules`: PK id, folder_name duy nhất, không FK dự án; các route rules cũ trả 410. `backend/app/database/models.py:227-255`, `backend/app/api/emails.py:357-366`.
- [API30] `chat_sessions` (PK id, FK dự án nullable), `chat_messages` (PK id, FK phiên bắt buộc, ON DELETE CASCADE); metadata/lịch sử công cụ lưu JSON. `backend/app/database/models.py:305-325`.

## Đối chiếu báo cáo gốc

- [API31] Mục 2 gom hộp thư ở mức nghiệp vụ; trong mã có hai router emails/inbox, cùng ba GET riêng của main. Bổ sung phạm vi thay vì coi báo cáo đếm sai. `docs/report/report/pages/body.tex:9-19`, `backend/app/main.py:58-69`, `backend/app/main.py:101-129`.
- [API32] Câu “các biến môi trường … chỉ khởi tạo cấu hình cho cơ sở dữ liệu mới” chưa chính xác về điều kiện: runtime() kiểm tra **dòng id=1**, không kiểm tra tuổi tệp DB. Quy trình soạn/duyệt đúng cho nháp chat và trả lời phương án, nhưng không phải tiền điều kiện của mọi API gửi: `/api/emails/send` nhận trực tiếp người nhận/tiêu đề/nội dung. `docs/report/report/pages/body.tex:39-43`, `docs/report/report/pages/body.tex:51-55`, `backend/app/services/llm_settings.py:42-63`, `backend/app/api/emails.py:78-99`.

## Sổ tuyến chi tiết

Mã nhóm nối từng hàng với nhận xét và nguồn triển khai ở trên; `path:line` của từng decorator được giữ nguyên để phát hiện thiếu bí danh hoặc nhầm phương thức.

| Mã | HTTP | Đường dẫn | Nguồn | Chức năng thực hiện |
|---|---|---|---|---|
| [API01] | GET | `/api/account` | `backend/app/main.py:101` | Đọc hồ sơ chủ máy từ cấu hình hoặc tài khoản Google. |
| [API01] | GET | `/` | `backend/app/main.py:114` | Trả dashboard cũ hoặc tiếp nhận callback OAuth loopback. |
| [API01] | GET | `/health` | `backend/app/main.py:127` | Báo tiến trình HTTP đang phản hồi; không thăm dò Google hay DB. |
| [API02] | GET | `/api/auth/google/status` | `backend/app/api/auth.py:30` | Kiểm tra trạng thái kết nối Google. |
| [API02] | GET | `/api/auth/google/start` | `backend/app/api/auth.py:36` | Khởi tạo OAuth và chuyển hướng trình duyệt. |
| [API02] | GET | `/api/auth/google/callback` | `backend/app/api/auth.py:60` | Kiểm tra state/cookie, đổi mã và trở về giao diện. |
| [API03] | GET | `/api/projects` | `backend/app/api/projects.py:64` | Tìm và sắp xếp các dự án hiện hành. |
| [API03] | POST | `/api/projects` | `backend/app/api/projects.py:72` | Tạo dự án cùng cấu hình và thành viên. |
| [API03] | GET | `/api/projects/{project_id}` | `backend/app/api/projects.py:79` | Đọc chi tiết dự án. |
| [API03] | PATCH | `/api/projects/{project_id}` | `backend/app/api/projects.py:84` | Sửa thông tin, thành viên hoặc cấu hình. |
| [API03] | DELETE | `/api/projects/{project_id}` | `backend/app/api/projects.py:89` | Xóa vĩnh viễn dữ liệu cục bộ của dự án. |
| [API03] | POST | `/api/projects/{project_id}/restore` | `backend/app/api/projects.py:95` | Trả 410: không khôi phục dự án đã xóa. |
| [API03] | GET | `/api/projects/{project_id}/resources` | `backend/app/api/projects.py:100` | Tập hợp PDF, thư, nháp và tổng quan ngày. |
| [API04] | POST | `/api/emails/send` | `backend/app/api/emails.py:78` | Gửi trực tiếp nội dung đã cung cấp qua Gmail. |
| [API04] | POST | `/api/emails/reply-draft` | `backend/app/api/emails.py:102` | Soạn nháp trả lời theo phương án đã chọn. |
| [API04] | POST | `/api/emails/reply-send` | `backend/app/api/emails.py:107` | Gửi thư trả lời đã duyệt cùng tệp đính kèm. |
| [API04] | GET | `/api/emails/reply-sends` | `backend/app/api/emails.py:126` | Liệt kê các lượt gửi; có thể lọc theo tài nguyên. |
| [API04] | POST | `/api/emails/reply-sends/{send_id}/reconcile` | `backend/app/api/emails.py:135` | Đối chiếu lượt gửi có kết quả chưa rõ. |
| [API04] | GET | `/api/emails/gmail/status` | `backend/app/api/emails.py:140` | Đọc trạng thái cấu hình và xác thực Gmail. |
| [API04] | POST | `/api/emails/gmail/fetch` | `backend/app/api/emails.py:161` | Đọc thư theo nhãn qua Gmail, không gọi mô hình. |
| [API04] | GET | `/api/emails/folders` | `backend/app/api/emails.py:188` | Liệt kê tên nhãn Gmail của người dùng. |
| [API04] | GET | `/api/emails/labels` | `backend/app/api/emails.py:189` | Bí danh cùng trình xử lý liệt kê nhãn. |
| [API04] | POST | `/api/emails/fetch` | `backend/app/api/emails.py:199` | Lấy thư thô theo nhãn, bộ lọc và token trang. |
| [API04] | POST | `/api/emails/sync` | `backend/app/api/emails.py:252` | Nhận việc đồng bộ dự án (202). |
| [API04] | POST | `/api/emails/sync-jobs` | `backend/app/api/emails.py:257` | Xếp việc đồng bộ theo nhãn dự án (202). |
| [API04] | GET | `/api/emails/sync-jobs/current` | `backend/app/api/emails.py:266` | Đọc tiến độ hoặc kết quả của việc hiện tại. |
| [API04] | POST | `/api/emails/analyze` | `backend/app/api/emails.py:271` | Tương thích: xếp việc đồng bộ dự án, không dùng bộ lọc tự do (202). |
| [API04] | POST | `/api/emails/poll-now` | `backend/app/api/emails.py:277` | Kích hoạt đồng bộ dự án qua cùng hàng đợi (202). |
| [API04] | POST | `/api/emails/route` | `backend/app/api/emails.py:286` | Chuyển thư đã chỉ định về nhãn dự án. |
| [API04] | POST | `/api/emails/processed/{email_id}/retry` | `backend/app/api/emails.py:296` | Thử phân tích lại thư đã lưu. |
| [API04] | PATCH | `/api/emails/processed/{email_id}/urgency` | `backend/app/api/emails.py:304` | Thay đổi mức khẩn cấp sau khi phân tích. |
| [API04] | GET | `/api/emails/processed/{email_id}/pdf/{attachment_index}` | `backend/app/api/emails.py:316` | Mở PDF đính kèm theo chỉ số. |
| [API04] | GET | `/api/emails/processed/{email_id}/pdf` | `backend/app/api/emails.py:329` | Mở PDF đính kèm đầu tiên. |
| [API04] | GET | `/api/emails/processed` | `backend/app/api/emails.py:334` | Lọc, liệt kê hoặc phân trang thư đã nhập. |
| [API04] | GET | `/api/emails/rules` | `backend/app/api/emails.py:358` | Trả 410: không còn đọc luật thư mục cũ. |
| [API04] | POST | `/api/emails/rules` | `backend/app/api/emails.py:359` | Trả 410: không còn tạo luật thư mục cũ. |
| [API04] | DELETE | `/api/emails/rules/{rule_id}` | `backend/app/api/emails.py:364` | Trả 410: không còn xóa luật thư mục cũ. |
| [API04] | POST | `/api/emails/daily-digest` | `backend/app/api/emails.py:370` | Tổng hợp thư trong ngày của dự án. |
| [API04] | POST | `/api/emails/daily-digest/export-pdf` | `backend/app/api/emails.py:379` | Xuất bản tổng hợp ngày thành PDF. |
| [API04] | GET | `/api/emails/daily-digest/download/{filename}` | `backend/app/api/emails.py:401` | Tải bản PDF tổng hợp thuộc dự án. |
| [API04] | GET | `/api/emails/mailbox-labels` | `backend/app/api/emails.py:434` | Liệt kê ID và tên nhãn hộp thư Gmail. |
| [API04] | POST | `/api/emails/mailbox-labels` | `backend/app/api/emails.py:444` | Lấy hoặc tạo nhãn theo tên; trả ID nhãn. |
| [API05] | GET | `/api/emails/inbox/settings` | `backend/app/api/inbox.py:131` | Đọc cấu hình theo dõi của hộp thư hiện tại. |
| [API05] | PUT | `/api/emails/inbox/settings` | `backend/app/api/inbox.py:136` | Bật hoặc tắt theo dõi và phân loại AI. |
| [API05] | GET | `/api/emails/inbox/labels` | `backend/app/api/inbox.py:141` | Liệt kê nhãn người dùng có thể chọn. |
| [API05] | GET | `/api/emails/inbox/notifications` | `backend/app/api/inbox.py:149` | Lấy trang thông báo và số chưa xem. |
| [API05] | POST | `/api/emails/inbox/notifications/read` | `backend/app/api/inbox.py:178` | Ghi nhận đã xem thông báo cục bộ, không sửa trạng thái đọc trên Gmail. |
| [API05] | GET | `/api/emails/inbox/notifications/{notification_id}/gmail-link` | `backend/app/api/inbox.py:190` | Chuyển hướng 303 sang Gmail. |
| [API05] | GET | `/api/emails/inbox/notifications/{notification_id}/preview` | `backend/app/api/inbox.py:200` | Xem trước thư của thông báo. |
| [API05] | POST | `/api/emails/inbox/notifications/{notification_id}/route` | `backend/app/api/inbox.py:212` | Chuyển thư đến nhãn hoặc dự án được chọn. |
| [API06] | POST | `/api/documents/summarize-pdf` | `backend/app/api/documents.py:49` | Tải PDF, tóm tắt và lưu nguồn theo trang. |
| [API06] | POST | `/api/documents/summarize-text` | `backend/app/api/documents.py:129` | Tóm tắt văn bản và lưu tài nguyên. |
| [API06] | GET | `/api/documents` | `backend/app/api/documents.py:173` | Liệt kê tài liệu của dự án. |
| [API06] | GET | `/api/documents/{document_id}/file` | `backend/app/api/documents.py:199` | Mở tệp PDF gốc của tài liệu. |
| [API07] | POST | `/api/chat/email-drafts/{message_id}/send` | `backend/app/api/chat.py:102` | Gửi nháp thư của tin chat sau khi duyệt. |
| [API07] | POST | `/api/chat/email-drafts/{message_id}/check` | `backend/app/api/chat.py:122` | Đối soát nháp thư chat với trạng thái gửi. |
| [API07] | GET | `/api/chat/sessions` | `backend/app/api/chat.py:142` | Liệt kê phiên và số tin nhắn. |
| [API07] | POST | `/api/chat/sessions` | `backend/app/api/chat.py:164` | Tạo phiên mới. |
| [API07] | GET | `/api/chat/sessions/{session_id}` | `backend/app/api/chat.py:182` | Đọc phiên và lịch sử tin nhắn. |
| [API07] | PATCH | `/api/chat/sessions/{session_id}` | `backend/app/api/chat.py:203` | Sửa tiêu đề phiên. |
| [API07] | DELETE | `/api/chat/sessions/{session_id}` | `backend/app/api/chat.py:226` | Xóa phiên và tin nhắn. |
| [API07] | POST | `/api/chat` | `backend/app/api/chat.py:243` | Hỏi đáp trên nguồn đã chọn, trả kết quả một lần. |
| [API07] | POST | `/api/chat/stream` | `backend/app/api/chat.py:249` | Trả sự kiện SSE của cùng luồng hỏi đáp. |
| [API07] | POST | `/api/chat/with-file` | `backend/app/api/chat.py:393` | Trả 410: tải tệp qua tài nguyên, không qua chat. |
| [API07] | GET | `/api/chat/status` | `backend/app/api/chat.py:403` | Đọc chẩn đoán Ollama và cấu hình dịch vụ. |
| [API08] | POST | `/api/solutions/resources/{resource_id}/refine` | `backend/app/api/solutions.py:17` | Tinh chỉnh phương án từ nguồn và phiên bản hiện tại. |
| [API08] | POST | `/api/solutions/propose` | `backend/app/api/solutions.py:31` | Đề xuất theo mô tả vấn đề và lưu bản phân tích. |
| [API08] | GET | `/api/solutions` | `backend/app/api/solutions.py:67` | Liệt kê các đề xuất độc lập trong dự án. |
| [API09] | POST | `/api/calendar/drafts` | `backend/app/api/calendar.py:31` | Lưu nháp lịch. |
| [API09] | GET | `/api/calendar/drafts` | `backend/app/api/calendar.py:38` | Liệt kê nháp; có thể lọc theo tài nguyên. |
| [API09] | GET | `/api/calendar/drafts/{draft_id}` | `backend/app/api/calendar.py:47` | Đọc chi tiết nháp. |
| [API09] | PATCH | `/api/calendar/drafts/{draft_id}` | `backend/app/api/calendar.py:52` | Cập nhật nháp với phiên bản kỳ vọng. |
| [API09] | POST | `/api/calendar/drafts/extract` | `backend/app/api/calendar.py:57` | Trích nháp từ nguồn hoặc văn bản, chưa tạo sự kiện. |
| [API09] | POST | `/api/calendar/extract-and-schedule` | `backend/app/api/calendar.py:58` | Bí danh tương thích: chỉ trích nháp. |
| [API09] | POST | `/api/calendar/conflicts` | `backend/app/api/calendar.py:64` | Kiểm tra xung đột khung giờ. |
| [API09] | POST | `/api/calendar/events` | `backend/app/api/calendar.py:77` | Duyệt nháp và xác nhận sự kiện qua Google. |
| [API09] | POST | `/api/calendar/create` | `backend/app/api/calendar.py:82` | Trả 410: không tạo thẳng sự kiện bằng AI. |
| [API09] | POST | `/api/calendar/events/{event_id}/verify` | `backend/app/api/calendar.py:87` | Đọc lại Google để đối soát sự kiện. |
| [API09] | DELETE | `/api/calendar/events/{event_id}` | `backend/app/api/calendar.py:92` | Hoàn tác sự kiện qua dịch vụ lịch. |
| [API09] | GET | `/api/calendar/events` | `backend/app/api/calendar.py:98` | Liệt kê sự kiện chưa xóa, có thể tổng hợp nhiều dự án. |
| [API09] | GET | `/api/calendar/upcoming` | `backend/app/api/calendar.py:115` | Lấy lịch sắp tới trong cửa sổ thời gian. |
| [API09] | GET | `/api/calendar/google/status` | `backend/app/api/calendar.py:122` | Kiểm tra trạng thái kết nối Google Calendar. |
| [API09] | GET | `/api/calendar/download-ics/{event_id}` | `backend/app/api/calendar.py:127` | Tải ICS cho lịch đã xác nhận hoặc lịch cũ. |
| [API10] | GET | `/api/tasks` | `backend/app/api/tasks.py:47` | Lọc và liệt kê tác vụ của dự án. |
| [API10] | POST | `/api/tasks` | `backend/app/api/tasks.py:96` | Tạo tác vụ. |
| [API10] | PATCH | `/api/tasks/{task_id}` | `backend/app/api/tasks.py:130` | Sửa thuộc tính tác vụ. |
| [API10] | DELETE | `/api/tasks/{task_id}` | `backend/app/api/tasks.py:157` | Xóa tác vụ. |
| [API11] | POST | `/api/feedback` | `backend/app/api/feedback.py:47` | Lưu phản hồi nếu dự án cho phép thu thập. |
| [API11] | GET | `/api/feedback` | `backend/app/api/feedback.py:80` | Lọc và liệt kê phản hồi. |
| [API11] | GET | `/api/feedback/stats` | `backend/app/api/feedback.py:150` | Tổng hợp thống kê phản hồi theo dự án. |
| [API11] | POST | `/api/feedback/train-dpo` | `backend/app/api/feedback.py:185` | Xuất tập DPO; nhật ký và loss là mô phỏng. |
| [API11] | POST | `/api/feedback/reload-model` | `backend/app/api/feedback.py:224` | Kiểm tra Ollama và ước lượng VRAM, không nạp lại trọng số. |
| [API12] | GET | `/api/llm/settings` | `backend/app/api/llm.py:13` | Đọc cấu hình, model hiện tại và trạng thái có khóa. |
| [API12] | PUT | `/api/llm/providers/{provider_id}` | `backend/app/api/llm.py:18` | Lưu nhà cung cấp, danh mục model và khóa nếu có. |
| [API12] | DELETE | `/api/llm/providers/{provider_id}` | `backend/app/api/llm.py:44` | Xóa nhà cung cấp, bỏ lựa chọn liên quan. |
| [API12] | PUT | `/api/llm/selection` | `backend/app/api/llm.py:60` | Chọn model chính hỗ trợ văn bản. |
| [API12] | PUT | `/api/llm/fallback` | `backend/app/api/llm.py:69` | Chọn hoặc bỏ model dự phòng cục bộ. |
| [API12] | POST | `/api/llm/providers/discover` | `backend/app/api/llm.py:81` | Chủ động yêu cầu đầu cuối liệt kê model. |
