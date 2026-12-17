"""One epoch of assistant-only LoRA SFT for the DeskHive JSON protocol."""
import argparse
import json
import math
import os
import random
from pathlib import Path

import torch
from peft import LoraConfig, get_peft_model
from transformers import AutoTokenizer, Qwen3_5ForCausalLM, Qwen3_5TextConfig

MODEL = "Qwen/Qwen3.5-4B"
REVISION = "851bf6e806efd8d0a36b00ddf55e13ccb7b8cd0a"
SEED = 42
ACCUM = 4


def encode(tokenizer, systems, row):
    messages = [
        {"role": "system", "content": systems[row["system"]]},
        {"role": "user", "content": json.dumps(row["input"], ensure_ascii=False)},
    ]
    prefix = tokenizer.apply_chat_template(
        messages, tokenize=False, add_generation_prompt=True, enable_thinking=False
    )
    prompt = tokenizer.encode(prefix, add_special_tokens=False)
    text = json.dumps(row["output"], ensure_ascii=False, separators=(",", ":"))
    target = tokenizer.encode(text, add_special_tokens=False) + [tokenizer.eos_token_id]
    if len(prompt) + len(target) > 4096:
        raise ValueError(f"{row['case']}/{row['task']} vượt 4096 token. Không tự cắt nguồn hoặc nhãn.")
    return prompt, target


def attach_lora(base):
    # Hybrid decoder: both full attention and Gated DeltaNet projections.
    layers = list(range(max(0, base.config.num_hidden_layers - 8), base.config.num_hidden_layers))
    model = get_peft_model(base, LoraConfig(
        task_type="CAUSAL_LM", r=8, lora_alpha=16, lora_dropout=0.05, bias="none",
        layers_to_transform=layers, layers_pattern="layers",
        target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "in_proj_qkv", "out_proj",
                        "gate_proj", "up_proj", "down_proj"],
    ))
    base.gradient_checkpointing_enable(gradient_checkpointing_kwargs={"use_reentrant": False})
    # Non-reentrant checkpointing does not need gradients through the frozen prefix.
    base.disable_input_require_grads()
    model.print_trainable_parameters()
    return model


def loss_for(model, example):
    prompt, target = example
    # Last prompt position predicts the first JSON token. Last JSON token predicts im_end.
    inputs = torch.tensor([prompt + target[:-1]], device=model.device)
    labels = torch.tensor(target, device=model.device)
    logits = model(input_ids=inputs, use_cache=False, logits_to_keep=len(target)).logits
    return torch.nn.functional.cross_entropy(logits[0].float(), labels)


@torch.no_grad()
def validation_loss(model, rows):
    model.eval()
    value = sum(loss_for(model, row).item() for row in rows) / len(rows)
    if not math.isfinite(value):
        raise FloatingPointError("Validation loss không hữu hạn.")
    return value


def fit(model, train, valid, output, fp16):
    params = [p for p in model.parameters() if p.requires_grad]
    assert params and all(p.dtype == torch.float32 for p in params)
    opt = torch.optim.AdamW(params, lr=5e-5)
    scaler = torch.amp.GradScaler("cuda", enabled=fp16, init_scale=128)
    metrics = {"base": MODEL, "revision": REVISION, "train": len(train), "validation": len(valid)}
    # Test the longest sequence before spending time on the full run.
    model.train()
    probe = max(train, key=lambda pair: len(pair[0]) + len(pair[1]))
    loss = loss_for(model, probe)
    loss.backward()
    norm = torch.nn.utils.clip_grad_norm_(params, 1.0, error_if_nonfinite=True)
    if norm.item() == 0:
        raise RuntimeError("Gradient LoRA bằng 0.")
    opt.zero_grad(set_to_none=True)
    print(f"Forward/backward OK, loss={loss.item():.4f}, grad_norm={norm.item():.4f}")
    del loss
    metrics["valid_before"] = validation_loss(model, valid)
    print(f"Validation trước train: {metrics['valid_before']:.4f}")
    model.train()
    random.Random(SEED).shuffle(train)
    steps = math.ceil(len(train) / ACCUM)
    updates = 0
    for step, offset in enumerate(range(0, len(train), ACCUM), 1):
        batch = train[offset:offset + ACCUM]
        total = 0.0
        for example in batch:
            loss = loss_for(model, example) / len(batch)
            if not torch.isfinite(loss):
                raise FloatingPointError(f"Loss không hữu hạn ở bước {step}.")
            total += loss.item()
            scaler.scale(loss).backward()
        scaler.unscale_(opt)
        torch.nn.utils.clip_grad_norm_(params, 1.0, error_if_nonfinite=not fp16)
        scale = scaler.get_scale()
        scaler.step(opt)
        scaler.update()
        opt.zero_grad(set_to_none=True)
        updates += int(scaler.get_scale() >= scale)
        print(f"{step}/{steps} | loss={total:.4f} | cập nhật={updates}")
        if step % 10 == 0 and updates:
            model.save_pretrained(output, save_embedding_layers=False)
    if not updates:
        raise RuntimeError("Không có bước cập nhật hữu hạn. Hãy thử GPU hỗ trợ BF16.")
    model.save_pretrained(output, save_embedding_layers=False)
    metrics["updates"] = updates
    metrics["valid_after"] = validation_loss(model, valid)
    (output / "metrics.json").write_text(json.dumps(metrics, indent=2))
    print("Validation sau train:", metrics["valid_after"])
    return metrics


def main():
    if not Path("/content").is_dir() or not any(k.startswith("COLAB_") for k in os.environ):
        raise SystemExit("Hãy mở notebook bằng máy ảo GPU do Google Colab cấp.")
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=Path("deskhive_sft.json"))
    parser.add_argument("--output", type=Path, default=Path("deskhive_lora"))
    parser.add_argument("--smoke", action="store_true", help="Only four training examples and two validation examples")
    args = parser.parse_args()
    if not torch.cuda.is_available():
        raise SystemExit("Hãy bật GPU trong Runtime → Change runtime type của Colab.")
    torch.manual_seed(SEED)
    dtype = torch.bfloat16 if torch.cuda.is_bf16_supported(including_emulation=False) else torch.float16
    print(torch.cuda.get_device_name(), torch.__version__, dtype)
    data = json.loads(args.data.read_text(encoding="utf8"))
    tok = AutoTokenizer.from_pretrained(MODEL, revision=REVISION)
    assert tok.eos_token == "<|im_end|>"
    train, valid = [[encode(tok, data["systems"], r) for r in data[k]] for k in ("train", "validation")]
    print(f"Token tối đa: {max(len(p)+len(t) for p,t in train+valid)} | train={len(train)}, validation={len(valid)}")
    if args.smoke:
        train = sorted(train, key=lambda x: len(x[0])+len(x[1]), reverse=True)[:4]
        valid = valid[:2]
    config = Qwen3_5TextConfig.from_pretrained(MODEL, revision=REVISION)
    base, info = Qwen3_5ForCausalLM.from_pretrained(
        MODEL, revision=REVISION, config=config, dtype=dtype, device_map={"": 0},
        attn_implementation="sdpa", output_loading_info=True,
    )
    if info["missing_keys"] or info["mismatched_keys"] or any(
        key.startswith(("model.language_model.", "model.layers.")) for key in info["unexpected_keys"]
    ):
        raise RuntimeError(f"Trọng số text không khớp: {info}")
    model = attach_lora(base)
    fit(model, train, valid, args.output, dtype == torch.float16)
    print(f"VRAM đỉnh: {torch.cuda.max_memory_allocated()/2**30:.2f} GiB")
    print(f"Đã lưu adapter tại {args.output}")
    # The held-out reference is never appended to the generation prompt.
    prompt, target = valid[0]
    with torch.inference_mode():
        tokens = model.generate(
            input_ids=torch.tensor([prompt], device=model.device), max_new_tokens=192,
            do_sample=False, use_cache=True, eos_token_id=tok.eos_token_id, pad_token_id=tok.pad_token_id,
        )
    print("Dự đoán:", tok.decode(tokens[0, len(prompt):], skip_special_tokens=True))
    print("Nhãn tham khảo:", tok.decode(target, skip_special_tokens=True))


if __name__ == "__main__":
    main()
