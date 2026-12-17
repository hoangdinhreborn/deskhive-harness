"""Package existing files using only the standard library. Never import the trainer."""
import base64
import gzip
import json
from pathlib import Path
from textwrap import wrap

HERE = Path(__file__).resolve().parent
cells = []


def cell(source, kind="code", hide=False):
    item = {"cell_type": kind, "source": source.strip().splitlines(keepends=True), "metadata": {}}
    if kind == "code":
        item.update(execution_count=None, outputs=[])
    if hide:
        item["metadata"]["cellView"] = "form"
    cells.append(item)


cell("""
# DeskHive · Qwen3.5-4B · SFT với LoRA
Dùng **máy ảo GPU do Google Colab cấp**. Trong **Runtime → Change runtime type**, chọn L4/A100 nếu có hoặc thử T4. Bấm **Runtime → Run all**. Không chọn kết nối local. Không cần Drive, token, repository hay tệp bổ sung.

Notebook chứa dữ liệu giả lập và mã train. Máy ảo tải môi trường Python, CUDA và trọng số công khai từ PyTorch, PyPI và Hugging Face. Colab có thể giới hạn phiên GPU. Giữ lại ZIP ở cuối phiên.

**Mục tiêu** · Học cách gọi 5 tool, đọc nhiều nguồn, trích dẫn, sửa lỗi và đề xuất nháp trong chat. Đây là bộ thử nghiệm theo mẫu, chưa đại diện cho toàn bộ ứng dụng. Một mẫu tương ứng một lần gọi model. Dữ liệu kiểm tra giữ riêng các tình huống nhưng có thể dùng chung cách diễn đạt với tập train.
""", "markdown")

cell('''
#@title 1. Kiểm tra máy ảo Colab và GPU
import os, sys, subprocess, shutil, tempfile, json
from pathlib import Path

if not Path("/content").is_dir() or not any(k.startswith("COLAB_") for k in os.environ):
    raise RuntimeError("Chỉ dùng máy ảo Google Colab. Không chạy trên máy cá nhân.")
from google.colab import files
if not shutil.which("nvidia-smi"):
    raise RuntimeError("Chọn Runtime → Change runtime type → GPU và kết nối lại.")
gpu = subprocess.check_output(["nvidia-smi", "--query-gpu=name,memory.free", "--format=csv,noheader,nounits"], text=True)
print("GPU và VRAM trống (MiB):", gpu)
if int(gpu.splitlines()[0].split(",")[-1]) < 14000:
    raise RuntimeError("Cần ít nhất 14.000 MiB VRAM trống để thử. Dùng phiên GPU mới hoặc GPU lớn hơn.")
if shutil.disk_usage("/content").free < 22 * 2**30:
    raise RuntimeError("Cần thêm dung lượng tạm trên Colab. Hãy dùng máy ảo mới.")
work = Path(tempfile.mkdtemp(prefix="deskhive-", dir="/content"))
print("Thư mục phiên này:", work)
''')

raw = (HERE.parent / "datasets/deskhive_sft.json").read_bytes()
packed = base64.b64encode(gzip.compress(raw, mtime=0)).decode()
cell('''
#@title 2. Mở dữ liệu JSON có sẵn và xem một mẫu
import base64, gzip
encoded = (
''' + "\n".join('    "' + line + '"' for line in wrap(packed, 110)) + '''
)
data_path = work / "deskhive_sft.json"
data_path.write_bytes(gzip.decompress(base64.b64decode(encoded)))
data = json.loads(data_path.read_text())
train_cases, valid_cases = [{r["case"] for r in data[s]} for s in ("train","validation")]
assert train_cases.isdisjoint(valid_cases)
for split in ("train", "validation"):
    print(split, len(data[split]), "lượt")
print(json.dumps(data["train"][0], ensure_ascii=False, indent=2))
''', hide=True)

cell('''
#@title 3. Tạo môi trường Python 3.12 riêng và kiểm tra phụ thuộc
lock = """''' + (HERE / "requirements.txt").read_text() + '''"""
(work / "requirements.txt").write_text(lock)
env = os.environ.copy()
env.pop("PYTHONPATH", None)
env.pop("PYTHONHOME", None)
env.update(UV_HTTP_TIMEOUT="600", PYTHONNOUSERSITE="1", HF_HUB_DOWNLOAD_TIMEOUT="180",
           PYTORCH_ALLOC_CONF="expandable_segments:True")

def run(*args):
    subprocess.run([str(a) for a in args], cwd=work, env=env, check=True)

bootstrap = work / "bootstrap"
run(sys.executable, "-m", "pip", "install", "--no-deps", "--target", bootstrap, "uv==0.12.24")
uv = bootstrap / "bin/uv"
py = work / ".venv/bin/python"
if not py.exists():
    run(uv, "venv", "--python", "3.12", work / ".venv")
run(uv, "pip", "install", "--python", py, "--only-binary", ":all:", "-r", "requirements.txt")
run(uv, "pip", "check", "--python", py)
run(py, "-c", """
import torch, transformers, peft, accelerate
from transformers import Qwen3_5ForCausalLM, Qwen3_5TextConfig
print(torch.__version__, transformers.__version__, peft.__version__, accelerate.__version__)
assert torch.cuda.is_available(), "PyTorch không truy cập được GPU Colab"
print(torch.cuda.get_device_name(), torch.ones(1, device="cuda").item())
""")
''', hide=True)

cell("""
## Cách tính loss
Một epoch, LoRA hạng 8 trên 8 lớp cuối của phần văn bản, batch 1 và tích lũy 4 mẫu. Mỗi lượt giữ nguyên system prompt và dữ liệu harness. Chỉ JSON trả lời cùng token kết thúc được tính loss. Notebook dừng nếu một mẫu vượt 4.096 token. Cảnh báo thiếu kernel tăng tốc Gated DeltaNet có thể xuất hiện khi Transformers dùng PyTorch thay thế.
""", "markdown")
cell('''#@title 4. Ghi script train lên máy ảo
(work / "train.py").write_text(r\'\'\'''' + (HERE / "train.py").read_text() + "''' , encoding='utf-8')", hide=True)
cell('''
#@title 5. Huấn luyện trên GPU Colab
# Để False cho một epoch. True chỉ thử bốn mẫu và lưu kết quả vào thư mục riêng.
smoke = False #@param {type:"boolean"}
name = "deskhive_smoke" if smoke else "deskhive_lora"
out = Path(tempfile.mkdtemp(prefix=name+"-", dir=work))
run(py, "-u", "train.py", "--output", out, *(["--smoke"] if smoke else []))
''')
cell('''
#@title 6. Xem kết quả và tải ZIP chứa adapter
if not (out / "adapter_model.safetensors").is_file():
    raise RuntimeError("Chưa có adapter. Kiểm tra ô train.")
if (out / "metrics.json").is_file():
    print((out / "metrics.json").read_text())
else:
    print("Đây chỉ là bản lưu giữa chừng, chưa có đánh giá đầy đủ.")
archive = shutil.make_archive(str(work / name), "zip", out)
print("Nếu tải tự động bị chặn, mở Files trên Colab và tải", archive)
files.download(archive)
''')
cell("""
So sánh `valid_before` với `valid_after` và đọc dự đoán trên ví dụ giữ lại. Loss giảm chỉ cho thấy model khớp nhãn hơn trên bộ mẫu này. Để đánh giá nghiệp vụ, cần kiểm tra thêm tool, tham số, dẫn chứng và quyền thao tác với tình huống mới.

ZIP chứa **adapter PEFT**, dùng cùng bản `Qwen/Qwen3.5-4B` ghi trong metrics. Muốn nạp lại, dùng `PeftModel.from_pretrained` trên `Qwen3_5ForCausalLM` với `Qwen3_5TextConfig`, cùng tokenizer và `enable_thinking=False`. ZIP chưa phải tệp GGUF.

Tham khảo [Qwen](https://huggingface.co/Qwen/Qwen3.5-4B) · [Transformers Qwen3.5](https://huggingface.co/docs/transformers/main/model_doc/qwen3_5) · [PEFT LoRA](https://huggingface.co/docs/peft/package_reference/lora) · [Colab](https://research.google.com/colaboratory/faq.html).
""", "markdown")
notebook = {"nbformat": 4, "nbformat_minor": 0, "cells": cells, "metadata": {
    "accelerator": "GPU", "kernelspec": {"name": "python3", "display_name": "Python 3"},
    "colab": {"provenance": []},
}}
(HERE / "DeskHive_Qwen35_4B.ipynb").write_text(json.dumps(notebook, ensure_ascii=False, indent=1) + "\n")
