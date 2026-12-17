# Train DeskHive trên Google Colab

Chỉ cần [DeskHive_Qwen35_4B.ipynb](colab/DeskHive_Qwen35_4B.ipynb). File đã chứa script, phiên bản thư viện và dữ liệu giả lập. Không tải `.env`, thư Gmail, PDF thực, khóa Google hay cả repository lên Colab.

1. Vào [Google Colab](https://colab.research.google.com/), chọn **File → Upload notebook** và mở file trên.
2. Chọn **Runtime → Change runtime type → GPU** do Google cấp. Ưu tiên L4 hoặc A100 nếu có. Có thể thử T4 với phiên mới. Không chọn **Connect to local runtime**.
3. Chọn **Runtime → Run all**. Ô đầu kiểm tra môi trường, GPU và chỗ trống trước khi tải. Phần cài đặt và huấn luyện chỉ chạy trên máy ảo. Không cần mount Drive.
4. Để `smoke=False` cho một epoch. Nếu chỉ muốn kiểm tra, chọn `True` trong ô 5 để chạy bốn mẫu. Sau đó đổi lại `False`, chạy lại ô 5 và 6 để train từ model gốc.
5. Giữ file **deskhive_lora.zip** trước khi máy ảo hết hạn. Nếu trình duyệt chặn tải xuống, mở **Files** trên Colab và tìm đường dẫn mà ô 6 in ra.

## Kết quả và phạm vi

- ZIP chứa adapter LoRA của PEFT và `metrics.json`. Muốn dùng lại cần nạp phần text của đúng model gốc đi kèm adapter. Không đưa ZIP trực tiếp vào Ollama. Chưa có bước chuyển sang GGUF.
- So sánh `valid_before` và `valid_after` trên cùng tập giữ lại, kiểm tra `updates` và đọc dự đoán mẫu. Loss thấp hơn chưa chứng minh model chọn đúng nguồn hay thực hiện đúng nghiệp vụ. Bản lưu giữa chừng chỉ chứa adapter, không lưu trạng thái optimizer.
- Nếu hết VRAM, dùng phiên GPU trống hoặc GPU lớn hơn. Không tự cắt prompt vì có thể mất đoạn trích hoặc hướng dẫn. Cảnh báo thiếu kernel tăng tốc Gated DeltaNet có thể xuất hiện khi dùng PyTorch thuần.

## Dữ liệu và mã nguồn

[Dataset](datasets/deskhive_sft.json) gồm 193 lượt train và 45 lượt validation. Mỗi lượt có một prompt hệ thống dùng chung, đầu vào JSON và câu trả lời đích. 13 bối cảnh train và 3 bối cảnh validation tách theo mã công việc, có dùng chung mẫu câu. [Script sinh dữ liệu](scripts/build_harness_sft.py) dùng SQLite trong RAM với tài liệu giả và phản hồi được soạn trước, chạy qua vòng xử lý chat thật. Các lượt cố ý gọi sai được giữ trong ngữ cảnh sửa lỗi và loại khỏi nhãn huấn luyện.

Phạm vi gồm năm tool chat, chọn bằng chứng, đối chiếu PDF, xử lý lệnh nhúng, hỏi lại, đề xuất hoặc sửa nháp, trích lịch và sửa lỗi. Đây là SFT cho chat và nhánh lịch trong chat. Các script GRPO cũ và `export_to_ollama.py` không nằm trong quy trình này.

[Script train](colab/train.py) dùng [Qwen/Qwen3.5-4B](https://huggingface.co/Qwen/Qwen3.5-4B) ở chế độ text, tắt thinking trong chat template, chỉ tính loss trên JSON đích cùng token kết thúc. [LoRA](https://huggingface.co/docs/peft/package_reference/lora) áp dụng cho 8 lớp cuối, gồm cả attention thông thường và Gated DeltaNet. Môi trường Python 3.12 tách riêng dùng [PyTorch CUDA 12.6](https://download.pytorch.org/whl/cu126/torch/) và [các phiên bản đã ghim](colab/requirements.txt). Chi tiết kiến trúc ở [Transformers Qwen3.5](https://huggingface.co/docs/transformers/main/model_doc/qwen3_5).

Khi thay dữ liệu hoặc script, [make_notebook.py](colab/make_notebook.py) đóng gói lại notebook bằng thư viện chuẩn. Người dùng bản notebook có sẵn không cần chạy bước này.
