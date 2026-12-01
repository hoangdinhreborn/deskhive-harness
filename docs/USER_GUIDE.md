# HƯỚNG DẪN SỬ DỤNG CHO NGƯỜI DÙNG (USER GUIDE)

Office Agents là ứng dụng trợ lý văn phòng. Giao diện web hiển thị tên **Deskhive**. Có thể dùng Ollama trên máy hoặc cấu hình nhà cung cấp mô hình trong `.env`.

## 1. Cài đặt và khởi chạy

Khởi chạy backend ở cổng 8000 và frontend ở cổng 3000 theo [README](../README.md#cài-đặt-và-chạy). Mở [giao diện web](http://localhost:3000/) để vào Hội thoại. Nếu dùng Gmail hoặc Google Calendar, thiết lập tài khoản theo [hướng dẫn OAuth](OAUTH_SETUP.md).

## 2. Sử dụng giao diện

Thanh bên có các trang **Hội thoại**, **Tài liệu**, **Hộp thư**, **Lịch hẹn**, **Công việc** và **Huấn luyện**. Mỗi trang lấy dữ liệu khi được mở. Dùng nút thông báo trên thanh trên cùng để xem lịch nhắc.

### Hội thoại và điều phối AI
Đây là cổng tương tác thông minh nhất của hệ thống:
- **Tự động nhận diện ý định**: Bạn chỉ cần gõ yêu cầu bằng ngôn ngữ tự nhiên tiếng Việt, Trợ lý sẽ tự động phân loại và kích hoạt các Agent phù hợp.
- **Đính kèm tài liệu PDF**: Bấm nút **"Đính kèm PDF"** bên cạnh ô nhập chat để gửi file kèm câu hỏi (ví dụ: *"Tóm tắt các điều khoản phạt trong hợp đồng này và lên lịch họp nghiệm thu"*).
- **Minh bạch quá trình suy luận**: Bấm vào thanh **"Suy luận DeepSeek-R1 (`<think>`)"** để xem trực tiếp các bước phân tích logic từng bước của mô hình AI.

**Ví dụ câu lệnh mẫu:**
> *"Đọc email từ sếp trong thư mục Inbox, nếu có sự cố hãy đề xuất phương án xử lý và tạo lịch họp khẩn vào 15h30 chiều nay, nhắc trước 30 phút."*

---

### Tài liệu PDF

Để phân tích PDF, mở **Hội thoại**, đính kèm tệp và nêu yêu cầu, ví dụ *“Tóm tắt các điều khoản thanh toán và liệt kê hạn chót trong tài liệu này”*. Trang **Tài liệu** có phần xem mẫu và các thao tác gửi yêu cầu sang Hội thoại.

### Hộp thư và phân loại Hybrid

1. **Nhận thư.** Backend quét thư Gmail chưa đọc và tệp `.eml` mỗi 5 phút theo cấu hình mặc định. Dùng **Quét Ngầm Outbound** để chạy ngay một lượt, hoặc **Quét Email** để quét Gmail theo bộ lọc trên màn hình. Dùng **Làm mới** để tải lại danh sách của thư mục đang xem. Hộp thư đang mở cũng tự cập nhật theo trạng thái phân loại.
2. **Đặt luật.** Mở **Quản Lý Folder & Rules** rồi nhập thư mục, từ khóa, địa chỉ hay mẫu tên miền như `*@student.edu.vn`, ưu tiên và toán tử AND/OR. Bật AI và thêm mô tả để AI có thể dùng thư mục khi phân loại theo ngữ nghĩa. Dùng **Thử Nghiệm (Preview)** để thử trên thư mẫu.
3. **Duyệt đề xuất.** Khi thư có đề xuất, chọn **Xác Nhận** hoặc **Từ Chối / Chọn Folder Khác**. Dùng **Lịch Sử Phân Loại** để kiểm tra cách hệ thống chọn thư mục. **Báo Sai** lưu thư mục đúng làm phản hồi.
4. **Phân loại lại.** **⚡ Phân Loại Lại** áp dụng cho thư đang mở. **Phân Loại Lại Toàn Bộ** chạy trên các thư đã lưu, kể cả thư đã gán thủ công.
5. **Xem nội dung và thao tác với thư.** Thư đã xử lý có thể hiển thị tóm tắt PDF đính kèm và mức độ khẩn cấp. Dùng **Báo Cáo Ngày (PDF)** để xem và xuất tổng hợp trong ngày, hoặc **Soạn Thư Mới** để gửi qua Gmail nếu đã cấp quyền.

Khi thư đã được chuyển tự động, mở thư mục đích hoặc **Tất cả thư mục** để tìm. Nếu bật đồng bộ, Gmail nhận thêm nhãn tương ứng. Nhãn Inbox trên Gmail vẫn được giữ trong luồng Hybrid. Xem [kịch bản kiểm thử](HYBRID_EMAIL_CLASSIFICATION_TEST_SCENARIO.md) để thử với bộ luật mẫu.

### Đề xuất giải pháp trong Hội thoại

Mở **Hội thoại**, mô tả sự cố và các ràng buộc. Ví dụ *“Máy chủ thanh toán bị timeout giờ cao điểm. Hãy phân tích nguyên nhân và đề xuất phương án ngắn hạn, trung hạn và dài hạn”*.

### Lịch làm việc và nhắc hẹn
1. **Lên lịch tự do bằng ngôn ngữ tự nhiên**:
   Nhập vào ô lệnh câu nói tự nhiên, ví dụ:
   > *"Họp bàn giao tiến độ dự án với khách hàng lúc 9h30 sáng thứ 5 tuần tới tại phòng họp A, nhắc trước 30 phút"*
2. Bấm **"Tạo Lịch & Nhắc Hẹn"**.
3. **Cơ chế nhắc hẹn trước quy định (Advance Reminders)**:
   - AI tự động tính toán thời gian bắt đầu, kết thúc và số phút nhắc hẹn (`15 phút`, `30 phút`, `60 phút`, hoặc `1 ngày` tùy theo yêu cầu).
   - **Google Calendar Cloud Sync**: Sự kiện tự động đồng bộ trực tiếp lên tài khoản **Google Calendar** của bạn nếu đã kích hoạt OAuth 2.0.
   - **Tải file chuẩn `.ICS`**: Bạn có thể bấm nút **".ICS"** trên bảng danh sách để tải file sự kiện chuẩn quốc tế RFC-5545. Nhấp đúp vào file tải về để mở và thêm vào bất kỳ ứng dụng lịch nào (Google Calendar, Apple Calendar, v.v.).

---

## 3. Các Tùy Chỉnh Cấu Hình Nhanh (`.env`)

Bạn có thể chỉnh sửa file `.env` tại thư mục gốc để cấu hình hệ thống phù hợp với nhu cầu:
- `OLLAMA_MODEL`: Đổi tên mô hình (mặc định: `deepseek-r1:8b`).
- `CALENDAR_PROVIDER`: `google` (Google Calendar API) hoặc `local` (chỉ tạo file .ics).
- `GMAIL_LABEL` chọn nhãn Gmail cần quét, mặc định là `INBOX`.
- `EMAIL_POLL_INTERVAL_MINUTES` đặt chu kỳ quét Gmail và EML, mặc định là 5 phút.
- `ALLOWED_SENDERS`: Danh sách email người gửi cho phép mặc định (để trống = cho phép tất cả).
- `CALENDAR_DEFAULT_REMINDER_MINUTES`: Số phút nhắc trước mặc định (mặc định: `30` phút).

---

## 4. Tài Liệu Hỗ Trợ Khác

- 📖 [Hướng Dẫn Thiết Lập OAuth 2.0 (Google Calendar & Gmail API)](./OAUTH_SETUP.md)
- 🛠️ [Hướng Dẫn Kỹ Thuật Dành Cho Lập Trình Viên (Developer Guide)](./DEVELOPER_GUIDE.md)
- 🎓 [Cẩm Nang Vấn Đáp Bảo Vệ Đồ Án Với Giáo Viên Siêu Khó](./ORAL_DEFENSE_GUIDE.md)
