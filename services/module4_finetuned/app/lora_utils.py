"""Lossless JSON serialization/loading for PEFT LoRA adapter weights (avoids .pt/.safetensors files)."""

from __future__ import annotations

import base64
import json
from pathlib import Path

import numpy as np
import torch


def save_lora_adapter_json(peft_model, lora_cfg_dict: dict, base_model_name: str, out_path: Path) -> int:
    """Extract only trainable LoRA parameters and serialize losslessly to JSON."""
    tensors = {}
    param_count = 0
    for name, param in peft_model.named_parameters():
        if "lora_" in name:
            arr = param.detach().cpu().contiguous().numpy()
            tensors[name] = {
                "dtype": str(arr.dtype),
                "shape": list(arr.shape),
                "data_b64": base64.b64encode(arr.tobytes()).decode("ascii"),
            }
            param_count += arr.size

    payload = {
        "base_model_name": base_model_name,
        "lora_config": lora_cfg_dict,
        "trainable_lora_params": param_count,
        "tensors": tensors,
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
    return param_count


def apply_lora_adapter_json(base_model, adapter_path: Path):
    """Wrap a base Hugging Face model with PEFT LoraConfig and restore LoRA weights from JSON."""
    from peft import LoraConfig, TaskType, get_peft_model

    payload = json.loads(adapter_path.read_text(encoding="utf-8"))
    cfg = payload["lora_config"]
    lora_cfg = LoraConfig(
        task_type=TaskType.SEQ_2_SEQ_LM,
        r=int(cfg["r"]),
        lora_alpha=int(cfg["lora_alpha"]),
        lora_dropout=float(cfg["lora_dropout"]),
        target_modules=list(cfg["target_modules"]),
    )
    peft_model = get_peft_model(base_model, lora_cfg)
    named = dict(peft_model.named_parameters())
    with torch.no_grad():
        for name, meta in payload["tensors"].items():
            if name in named:
                buf = base64.b64decode(meta["data_b64"])
                arr = np.frombuffer(buf, dtype=np.dtype(meta["dtype"])).reshape(meta["shape"]).copy()
                named[name].copy_(torch.from_numpy(arr).to(named[name].device, dtype=named[name].dtype))
    peft_model.eval()
    return peft_model, payload
