# Hybrid Email Classification Agent

Tài liệu mô tả cách phân loại email đang được triển khai. Xem [README](../README.md) để cài đặt và [kịch bản kiểm thử](HYBRID_EMAIL_CLASSIFICATION_TEST_SCENARIO.md) để thử trên giao diện hoặc API.

## 1. Luồng nhận và phân loại email

1. Khi khởi động backend, `EmailPoller` chạy một vòng rồi lặp lại theo `EMAIL_POLL_INTERVAL_MINUTES` (mặc định 5 phút). Poller lấy thư Gmail **chưa đọc** trong `GMAIL_LABEL` và đọc tệp `.eml` từ `data/emails_inbox/` tính từ thư mục chạy backend. `ALLOWED_SENDERS` lọc thư đầu vào. Khi chạy theo README, đường dẫn nhận EML là `backend/data/emails_inbox/`.
2. Backend bỏ qua ID email đã lưu khi chạy poller. Với email mới, poller xử lý lịch hẹn và PDF đính kèm trước khi lưu `emails_processed` rồi tạo job theo `email_id`. Thời gian xử lý này có thể làm thư xuất hiện muộn hơn chu kỳ quét. Chức năng **Quét Email** trong giao diện cũng lưu và đưa thư Gmail vào cùng hàng đợi.
3. `ClassificationWorker` kiểm tra hàng đợi SQLite theo lịch 1 phút. Worker gọi orchestrator, cập nhật email và ghi log. `POST /api/classifications/process-now` yêu cầu worker bắt đầu xử lý trong nền. API trả về sau khi kích hoạt, vì vậy theo dõi `status` hoặc `logs` để kiểm tra kết quả.
4. Job lỗi được thử lại khi đến `next_retry_at`. Sau 3 lần xử lý thất bại, job chuyển sang `FAILED` và thư còn chờ phân loại sẽ hiển thị **Lỗi phân loại** trong Hộp thư. Worker ghi từng lần lỗi vào log và giữ vị trí email. Có thể kiểm tra `failed_jobs` từ API trạng thái và xem log theo email.

| Việc cần làm | Thành phần phụ trách |
|---|---|
| Quét nguồn và lưu email | [email_poller.py](../backend/app/services/email_poller.py) và [emails.py](../backend/app/api/emails.py) |
| Đánh giá từ khóa và người gửi | [rule_engine.py](../backend/app/agents/classification/rule_engine.py) |
| Gọi mô hình và kiểm tra JSON | [ai_classifier.py](../backend/app/agents/classification/ai_classifier.py) |
| Chọn kết quả Rule-first, AI-fallback | [orchestrator.py](../backend/app/agents/classification/orchestrator.py) |
| Xử lý job, log, phản hồi và đồng bộ nhãn | [classification_worker.py](../backend/app/services/classification_worker.py) |
| Cấu hình lịch chạy | [main.py](../backend/app/main.py) |

## 2. Rule-first và AI-fallback

### Luật theo thư mục

Mỗi thư mục cấu hình có `keywords`, `senders`, `priority`, `rule_operator`, `rule_enabled`, `ai_enabled`, `auto_classify` và `auto_apply_gmail_label`. `description` mô tả ngữ cảnh để AI phân biệt các thư mục.

- Từ khóa được so khớp trong cả tiêu đề và nội dung, bỏ qua hoa thường. Người gửi hỗ trợ địa chỉ chính xác và mẫu tên miền `*@student.edu.vn`.
- Với OR, một từ khóa hoặc một người gửi khớp là đủ. Với AND, cần khớp tất cả từ khóa đã khai báo và ít nhất một người gửi nếu danh sách người gửi có giá trị. Luật trống không khớp.
- Số `priority` lớn hơn được ưu tiên. Khi chỉ có một thư mục ở mức ưu tiên cao nhất, kết quả là `RULE_BASED` với điểm 1,0. Tùy chọn `auto_classify` quyết định chuyển ngay hay chỉ đề xuất.
- Khi nhiều thư mục khớp đồng hạng cao nhất, AI chỉ xét các thư mục bật AI trong nhóm đó. Nếu cả nhóm tắt AI, Rule Engine lấy mục khớp đầu tiên ở mức ưu tiên đó. Khi không có luật khớp, AI xét các thư mục bật AI.

### Kết quả phân loại bằng AI

AI nhận người gửi, tiêu đề, phần đầu nội dung cùng danh sách thư mục hợp lệ và trả JSON có `folder_id`, `confidence`, `reason` và `detected_intent`. Bộ phân loại dùng tối đa 10 thư mục ứng viên, 1.500 ký tự đầu nội dung và tối đa 5 ví dụ từ phản hồi có thư mục đích phù hợp. ID ngoài danh sách ứng viên bị loại và điểm bị đặt về 0. Nhà cung cấp AI theo `LLM_PROVIDER`.

| Điều kiện | Kết quả |
|---|---|
| Có thư mục hợp lệ, điểm ≥ 0,85 và bật tự động chuyển | `CLASSIFIED`. Chuyển thư mục trong ứng dụng. |
| Có thư mục hợp lệ và 0,60 ≤ điểm < 0,85 | `SUGGESTED`. Lưu thư mục đề xuất để người dùng duyệt. |
| Có thư mục hợp lệ, điểm ≥ 0,85 và tắt tự động chuyển | `SUGGESTED`. |
| Điểm < 0,60, AI chọn giữ thư ở Inbox hoặc ID không hợp lệ | `UNCLASSIFIED`. Giữ thư mục hiện tại. |
| Lỗi nhà cung cấp hoặc JSON không đọc được | `FAILED` ở kết quả phân loại. Worker ghi log và xử lý retry khi chạy từ hàng đợi. |

Email mới chờ phân loại hiển thị `PENDING`. Các trạng thái `PENDING`, `PROCESSING`, `DONE` và `FAILED` của job dùng để theo dõi hàng đợi.

## 3. Duyệt đề xuất, phản hồi và nhãn Gmail

- **Xác Nhận** chuyển thư sang thư mục đề xuất, ghi `CLASSIFIED` và đánh dấu đã được người dùng chốt.
- **Từ Chối / Chọn Folder Khác** cho phép chọn lại thư mục, ghi `MANUAL` và thêm phản hồi sai thư mục.
- Đổi thư mục thủ công hoặc gửi **Báo Sai** với thư mục đúng cũng đánh dấu `MANUAL`. Worker giữ các kết quả thủ công. Nút **⚡ Phân Loại Lại** gọi API với `force_reclassify=true`. Nút **Phân Loại Lại Toàn Bộ** gửi `reset_manual=true`, nên email đã được chốt cũng có thể được xử lý lại.
- Phản hồi `WRONG_FOLDER` lưu trong `classification_feedback`. Những ví dụ phù hợp được đưa vào prompt phân loại sau, theo cơ chế học từ ví dụ trong prompt.
- Phân loại tự động chỉ gắn nhãn Gmail cho thư Gmail khi thư mục bật `auto_apply_gmail_label` và tài khoản đủ quyền `gmail.modify`. Gắn nhãn dùng giá trị mặc định giữ nhãn Gmail `INBOX`, nên vị trí trong ứng dụng và các nhãn trên Gmail có thể khác nhau.

## 4. API đang sử dụng

Tham số và schema đầy đủ có trong [Swagger UI](http://127.0.0.1:8000/docs) sau khi chạy backend. Các API phân loại được khai báo tại [classification.py](../backend/app/api/classification.py).

| Phương thức | Đường dẫn | Dùng để |
|---|---|---|
| POST | `/api/classifications/preview` | Thử bằng `email_id` hoặc `sender_email`, `subject`, `body`. Trả kết quả để xem và không ghi lịch sử phân loại. |
| POST | `/api/classifications/classify/{email_id}` | Phân loại ngay một email đã lưu. `force_reclassify` mặc định là `false`. |
| POST | `/api/classifications/reprocess` | Đưa email đã lưu vào hàng đợi lại. Có thể chọn `email_ids`, `reset_manual` và `reclassify_all`. |
| GET | `/api/classifications/status` | Xem số job chờ, đang xử lý, đã hoàn thành, lỗi và tổng email. |
| POST | `/api/classifications/process-now` | Kích hoạt xử lý hàng đợi trong nền. |
| GET | `/api/classifications/logs` | Xem lịch sử mới nhất. Có thể lọc `email_id` và `limit`. |
| GET | `/api/classifications/emails/suggested` | Xem thư chờ duyệt đề xuất. |
| POST | `/api/classifications/emails/{email_id}/confirm` | Chấp nhận hoặc từ chối đề xuất. |
| PATCH | `/api/classifications/emails/{email_id}/folder` | Đổi thư mục thủ công bằng `folder_name`. |
| POST | `/api/classifications/feedback` | Ghi phản hồi. `WRONG_FOLDER` kèm thư mục đúng cập nhật email. |

Các API `GET /api/emails/rules`, `POST /api/emails/rules` và `DELETE /api/emails/rules/{rule_id}` dùng để quản lý luật. `POST /api/emails/folders/import-gmail` nhập nhãn Gmail thành luật chưa có. `POST /api/emails/folders/sync-gmail` tạo các nhãn được chọn đồng bộ. `POST /api/emails/poll-now` chạy một vòng **nhận thư**, còn `POST /api/classifications/process-now` chạy **xử lý job đã có**.

## 5. Dữ liệu và làm mới Hộp thư

Các bảng chính gồm `email_folder_rules`, `emails_processed`, `classification_jobs`, `classification_logs` và `classification_feedback`. [Các model SQLAlchemy](../backend/app/database/models.py) định nghĩa cột và ràng buộc, còn [init_db()](../backend/app/database/database.py) tạo bảng và bổ sung cột cho SQLite đã có.

Khi mở [Hộp thư](http://localhost:3000/inbox), giao diện ưu tiên trang đầu của danh sách email đã lưu. Nhãn Gmail và trạng thái phân loại tải sau khi danh sách ban đầu sẵn sàng. Nếu thư mục trống trong SQLite, giao diện thử lấy bản xem trước Gmail, với tùy chọn chưa đọc mặc định được bật. Khi trang đang mở, giao diện kiểm tra trạng thái phân loại mỗi 5 giây và cập nhật danh sách nếu trạng thái thay đổi hoặc hàng đợi còn việc. **Làm mới** chạy lại lượt tải của thư mục đang mở và giữ thư đang xem nếu thư còn trong danh sách.
