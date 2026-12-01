# HƯỚNG DẪN DÀNH CHO LẬP TRÌNH VIÊN (DEVELOPER GUIDE)

Office Agents dùng FastAPI cho backend và Next.js App Router cho giao diện. Chạy hệ thống theo [README](../README.md#cài-đặt-và-chạy).

## 1. Các điểm vào chính

- [backend/app/main.py](../backend/app/main.py) đăng ký router và khởi động scheduler.
- [backend/app/api](../backend/app/api) chứa API chat, tài liệu, email, lịch, công việc và phản hồi.
- [backend/app/agents](../backend/app/agents) chứa tác tử và điều phối. Hybrid Email có [module phân loại riêng](../backend/app/agents/classification).
- [frontend/app/(dashboard)](../frontend/app/%28dashboard%29) chứa các trang. [dashboard-shell.tsx](../frontend/components/layout/dashboard-shell.tsx) quản lý layout, phiên hội thoại và nhắc hẹn. [api.ts](../frontend/lib/api.ts) gọi backend.
- [training/](../training) chứa dữ liệu và script huấn luyện.

## 2. Kiến Trúc Kỹ Thuật & Luồng Xử Lý (Core Architecture)

### 2.1. Chọn nhà cung cấp mô hình
- Khi `LLM_PROVIDER=ollama`, các tác tử gọi Ollama theo `OLLAMA_MODEL`. Các lựa chọn `auto`, `groq` và `gemini` dùng cấu hình trong `.env`.
- LLM được đóng các vai trò khác nhau thông qua cơ chế **Dynamic Persona Injection** và **Multi-Step Tool Orchestration**:
  1. `SYSTEM_ORCHESTRATOR_PROMPT` -> Phân loại Intent và điều hướng luồng.
  2. `SYSTEM_SUMMARY_PROMPT` -> Đóng vai trò chuyên gia tóm tắt văn bản điều hành.
  3. `SYSTEM_SOLUTION_PROMPT` -> Đóng vai trò cố vấn phân tích Root Cause và ma trận giải pháp.
  4. `SYSTEM_EMAIL_PROMPT` -> Đóng vai trò trợ lý xử lý email chuyên nghiệp.
  5. `SYSTEM_CALENDAR_PROMPT` -> Đóng vai trò chuyên viên bóc tách ngày giờ và thời gian báo động.

### 2.2. Bóc tách suy luận DeepSeek-R1 (`<think>...</think>`)
Mô hình DeepSeek-R1 luôn sinh ra chuỗi suy luận nội tại trước khi đưa ra câu trả lời:
```text
<think>
1. Người dùng gửi email từ sếp: có sự cố thanh toán.
2. Cần phân tích nguyên nhân gốc rễ và đề xuất giải pháp.
3. Trong email có nhắc: họp khẩn 15h30 chiều nay, nhắc trước 30 phút.
4. Lên kế hoạch gọi Solution Agent và Calendar Agent.
</think>
Câu trả lời cuối cùng...
```
Hàm `parse_thinking_and_content()` trong `backend/app/llm/ollama.py` bóc tách độc lập 2 thành phần này:
- Phần suy luận `<think>` được hiển thị trên UI phục vụ Audit / Explainability.
- Phần kết quả được parse JSON hoặc định dạng Markdown chuẩn.

---

## 3. Tích Hợp Gmail API & Lịch Điện Tử

### 3.1. Gmail API, luồng Hybrid và Hộp thư

`EmailPoller` lưu thư từ Gmail hoặc EML và thêm job vào SQLite. `ClassificationWorker` gọi Rule Engine trước, gọi AI khi cần và ghi kết quả vào email cùng log. Quét Gmail từ Hộp thư cũng đưa thư đã lưu vào hàng đợi này. Xem [tài liệu Hybrid](HYBRID_EMAIL_CLASSIFICATION_PROPOSAL.md) để tra quy tắc chọn thư mục, trạng thái, retry và endpoint.

Khi vào Hộp thư, `inbox-view.tsx` tải danh sách đã lưu theo thư mục và trang đầu. Nhãn Gmail và số liệu phân loại tải sau khi hoàn thành lượt danh sách. Khi danh sách trống, UI có thể lấy bản xem trước Gmail. Sau đó UI kiểm tra trạng thái phân loại mỗi 5 giây. Nút **Làm mới** tải lại dữ liệu của thư mục hiện tại.

Layout chỉ lấy lịch sử chat khi vào Hội thoại hoặc khi một thao tác cần đến phiên chat. Số công việc chờ lấy từ dữ liệu trang Công việc. Lịch sắp tới được lấy khi vào Lịch hẹn hoặc mở thông báo, cùng chu kỳ nhắc nền 30 giây. Các route trên thanh bên tắt prefetch.

### 3.2. Chuông nhắc hẹn trước (Advance Reminders)
- **Đồng bộ Google Calendar API**:
  Tự động tạo sự kiện lịch trên Google Calendar kèm thông báo nhắc hẹn trước:
  ```python
  google_calendar.create_event(
      title=event.title,
      start_time=event.start_time,
      end_time=event.end_time,
      reminder_minutes=30,
  )
  ```
- **File chuẩn iCalendar (`.ics`)**:
  Sử dụng khối `VALARM` theo chuẩn RFC-5545:
  ```text
  BEGIN:VALARM
  TRIGGER:-PT30M
  ACTION:DISPLAY
  DESCRIPTION:Nhắc hẹn: Họp bàn giao dự án
  END:VALARM
  ```

---

## 4. Huấn Luyện Học Tăng Cường Thêm Cho LLM (RL Post-Training Pipeline)

Khi doanh nghiệp có thêm dữ liệu (ví dụ: các mẫu biên bản họp nội bộ, mẫu email khách hàng đặc thù), lập trình viên có thể huấn luyện tăng cường mô hình bằng thuật toán **GRPO (Group Relative Policy Optimization)**.

### 4.1. Chuẩn bị tập dữ liệu (`training/datasets/*.jsonl`)
Mỗi dòng là một bản ghi JSON có trường `prompt` và các nhãn đánh giá tương ứng:
```json
{
  "prompt": "Thời điểm hiện tại: 2026-10-05 08:30:00. Trích xuất lịch: 'Họp xử lý sự cố lúc 14h chiều nay, nhắc trước 30 phút.'",
  "target_start_time": "2026-10-05T14:00:00",
  "target_reminder_minutes": 30
}
```

### 4.2. Xây dựng hàm Reward (`training/scripts/reward_functions.py`)
Trong GRPO, mô hình sinh ra một nhóm câu trả lời ($G$ rollouts), các hàm reward sẽ chấm điểm:
1. `format_reward_func`: Thưởng điểm khi mô hình sinh đúng khối suy luận `<think>` và khối JSON hợp lệ.
2. `calendar_accuracy_reward_func`: So khớp ngày giờ và số phút nhắc hẹn với ground-truth.
3. `solution_quality_reward_func`: Chấm điểm mức độ bao phủ 4 giai đoạn giải pháp (Nguyên nhân, Ngắn hạn, Trung hạn, Dài hạn, Kế hoạch).

### 4.3. Chạy lệnh huấn luyện
```bash
# Kiểm thử nhanh logic reward
python training/scripts/train_rl_grpo.py --test_rewards

# Chạy huấn luyện GRPO với TRL và LoRA trên GPU
python training/scripts/train_rl_grpo.py --base_model "deepseek-ai/DeepSeek-R1-Distill-Qwen-8B" --epochs 3
```

### 4.4. Đóng gói và cập nhật ngược lại Ollama
1. Chạy script tạo Modelfile:
   ```bash
   python training/scripts/export_to_ollama.py
   ```
2. Đăng ký mô hình mới vào Ollama:
   ```bash
   ollama create deepseek-r1-custom -f Modelfile
   ```
3. Cập nhật biến môi trường `OLLAMA_MODEL=deepseek-r1-custom` trong file `.env`.

---

## 5. Kiểm thử

Dùng hướng dẫn [chạy pytest với SQLite tạm](../README.md#kiểm-thử). Bộ Hybrid tập trung vào Rule Engine, AI fallback, worker, API và các ca AC-01 đến AC-15. [Kịch bản Hybrid](HYBRID_EMAIL_CLASSIFICATION_TEST_SCENARIO.md) hướng dẫn thử trên giao diện, Preview API và bản sao thử nghiệm.
