# Kịch bản kiểm thử Hybrid Email Classification

Chạy backend và frontend theo [README](../README.md#cài-đặt-và-chạy). Dùng cơ sở dữ liệu thử nghiệm cho các ca tạo luật, chuyển thư hoặc phân loại lại. **Thử Nghiệm (Preview)** chạy logic phân loại với dữ liệu mẫu và phù hợp để kiểm tra nhanh trước khi áp dụng cho email đã lưu.

## 1. Tạo bộ luật mẫu

Mở [Hộp thư](http://localhost:3000/inbox) → **Quản Lý Folder & Rules** hoặc dùng `POST /api/emails/rules`. Bật Rule, bật AI và chọn OR cho cả ba thư mục. Tắt đồng bộ nhãn Gmail khi chỉ thử với dữ liệu cục bộ.

| Thư mục | Ưu tiên | Từ khóa | Người gửi | Mô tả cho AI | Tự động chuyển |
|---|---:|---|---|---|---|
| Tuyển dụng | 100 | `interview`, `recruitment`, `tuyển dụng` | `recruiter@tech.example`, `*@careers.example` | Ứng tuyển, phỏng vấn, trao đổi việc làm | Bật |
| Học vụ | 50 | `lịch thi`, `học phí`, `hoãn thi` | `*@student.example` | Lịch thi, học phí và thông báo đào tạo | Bật |
| VIP Đối tác | 80 | `hợp đồng`, `đối tác chiến lược` | `ceo@partner.example` | Hợp đồng và hợp tác với đối tác | Tắt |

## 2. Ca kiểm tra bằng Preview

Bấm **Thử Nghiệm (Preview)** và nhập người gửi, tiêu đề, nội dung. Với API, gửi cùng dữ liệu tới `POST /api/classifications/preview`. Ví dụ kiểm tra khớp luật qua từ khóa.

```bash
curl -sS http://127.0.0.1:8000/api/classifications/preview \
  -H 'Content-Type: application/json' \
  -d '{"sender_email":"staff@example.org","subject":"Lich Interview Frontend","body":"Moi ban xac nhan tham gia."}'
```

Kết quả của ví dụ là `preview: true`, `status: CLASSIFIED`, `folder: Tuyển dụng`, `method: RULE_BASED` và `confidence: 1.0` khi bộ luật mẫu là bộ luật duy nhất đang bật.

| Ca | Dữ liệu hoặc thao tác | Kết quả cần đối chiếu |
|---|---|---|
| Khớp tên miền | `person@careers.example`, tiêu đề `Cập nhật hồ sơ` | `RULE_BASED`, `CLASSIFIED`, `Tuyển dụng`. |
| Khớp từ khóa | `staff@example.org`, tiêu đề `Lịch Interview Frontend` | `RULE_BASED`, `CLASSIFIED`, `Tuyển dụng`. |
| So ưu tiên | Tiêu đề `Lịch thi tuyển dụng trợ giảng` | Hai luật khớp. `Tuyển dụng` thắng vì 100 > 50. |
| Luật chỉ đề xuất | Tiêu đề `Gửi bản hợp đồng mới` | `RULE_BASED`, `SUGGESTED`, điểm 1,0 vì thư mục tắt tự động chuyển. |
| AI theo ngữ nghĩa | `talent@example.org`, tiêu đề `Next step in your candidacy`, nội dung `We reviewed your profile and would like to speak with you about the role.` | Khi không có từ khóa hay người gửi khớp, kết quả đi qua `AI_BASED`. Kiểm tra thư mục và trạng thái theo điểm mô hình trả về. |
| Nội dung ngoài phạm vi | Tiêu đề `Hóa đơn điện sinh hoạt` với bộ luật mẫu | Kiểm tra mục tiêu `UNCLASSIFIED` khi AI không tìm được thư mục phù hợp. Kết quả chạy thật phụ thuộc mô hình. |
| ID thư mục AI không hợp lệ | Chạy `test_ac_13_invalid_folder_id_rejected` với đầu ra AI giả lập | ID ngoài danh sách bị loại và ca kiểm thử xác minh `UNCLASSIFIED`. |
| Lỗi AI và retry | Chạy `test_ac_08_ai_error_handling_and_retry` với lỗi giả lập | Worker ghi lỗi và đặt lại thời điểm thử. Khi hết số lần thử, job chuyển `FAILED` và Hộp thư báo **Lỗi phân loại**. Thư vẫn ở thư mục cũ. |

Với các ca dùng mô hình thật, ghi lại nhà cung cấp, phản hồi API, điểm và thời gian đo được. Preview không tạo email, chuyển thư hay tạo bản ghi lịch sử. Kiểm tra tự động dùng phản hồi giả lập để xác minh các nhánh có ngưỡng điểm cố định.

## 3. Kiểm tra email đã lưu trên giao diện

1. Chuẩn bị một thư Gmail chưa đọc trong nhãn đang quét hoặc một tệp `.eml` trong `backend/data/emails_inbox/` nếu chạy backend theo README. Dùng tiêu đề chứa `hợp đồng` để thử luật chỉ đề xuất. Nếu đã cấu hình `ALLOWED_SENDERS`, chọn người gửi phù hợp.
2. Chờ lượt quét định kỳ hoặc bấm **Quét Ngầm Outbound**. Khi có email trong cơ sở dữ liệu, mở đúng thư mục hoặc **Tất cả thư mục**. Giữ giao diện đang mở để kiểm tra nó tự tải lại khi trạng thái thay đổi. Có thể dùng `POST /api/classifications/process-now` để bắt đầu xử lý hàng đợi mà không chờ lịch chạy.
3. Sau khi thư hiển thị `SUGGESTED`, bấm **Xác Nhận** để chuyển sang thư mục đã đề xuất. Thử **Từ Chối / Chọn Folder Khác** trên một email thứ hai. Dùng **Lịch Sử Phân Loại** để kiểm tra kết quả và **Báo Sai** để ghi nhận một lần sửa thư mục.
4. Thử đổi thư mục thủ công rồi kiểm tra worker giữ lựa chọn đó. Để thử phân loại lại có chủ đích, dùng **⚡ Phân Loại Lại** trên email mẫu. Nút này yêu cầu phân loại lại bắt buộc và bỏ đánh dấu thủ công.
5. Chọn một email rồi bấm **Làm mới**. Kiểm tra danh sách tải lại thư mục đang hiển thị và thư đang mở được giữ nếu vẫn có trong danh sách.

Để kiểm tra lazy load, mở thẳng `/inbox` khi SQLite đã có thư và xem tab Network của trình duyệt. Lượt tải đầu lấy `/api/emails/processed?page=1` với bộ lọc thư mục, sau đó lấy `/api/emails/folders` và `/api/classifications/status`. So sánh khi chuyển sang Công việc hoặc Huấn luyện để thấy API của các màn hình đó chỉ được gọi khi mở trang. Nhắc lịch có chu kỳ nền riêng sau lượt tải đầu.

## 4. Chạy kiểm thử tự động

Tạo SQLite tạm theo [mục Kiểm thử của README](../README.md#kiểm-thử). Hai bộ pytest chính là [test_hybrid_classification.py](../backend/tests/test_hybrid_classification.py) và [test_acceptance_criteria.py](../backend/tests/test_acceptance_criteria.py).

Để chạy [run_scenario_test.py](../backend/scripts/run_scenario_test.py) trên cùng bản sao thử nghiệm, dùng các biến `backend_dir` và `test_dir` đã tạo từ README.

```bash
(cd "$test_dir/backend" && "$backend_dir/.venv/bin/python" scripts/run_scenario_test.py)
```

Script xóa dữ liệu phân loại và luật trong database đang kết nối trước khi tạo mẫu. Nó kiểm tra trực tiếp các nhánh khớp luật, ưu tiên, từ chối tên thư mục ngoài danh sách và sửa thư mục bằng feedback. Nhánh gọi mô hình in kết quả để đối chiếu. Dòng tổng kết của script không thay thế kết quả kiểm thử mô hình thật.

[live_practical_test.py](../backend/scripts/live_practical_test.py) gọi backend đang chạy ở cổng 8000. Script tạo và xóa một số luật, đưa email vào phân loại lại và sửa thư mục email. Chỉ chạy nó với backend thử nghiệm và dữ liệu dùng riêng.
