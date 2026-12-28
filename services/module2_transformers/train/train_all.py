"""Train, evaluate, plot curves, run decoder sampling grid, and export Module 2 artifacts."""

from __future__ import annotations

import base64
import json
import math
import random
import shutil
import sys
from collections import Counter
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import torch
import torch.nn as nn
from torch.utils.data import DataLoader, TensorDataset

THIS_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(THIS_DIR))

from build_dataset import TOPICS
from models import (
    TOPIC_TO_TOKEN,
    LabTokenizer,
    TransformerDecoderLM,
    TransformerEncoderClassifier,
    TransformerSeq2Seq,
)

SEED = 42


def set_seed(seed: int = SEED) -> None:
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)


def load_json_rows(path: Path) -> list[dict]:
    return json.loads(path.read_text(encoding="utf-8"))


def save_json_checkpoint(payload: dict, path: Path) -> None:
    out = {}
    for k, v in payload.items():
        if k == "state_dict":
            sd = {}
            for name, tensor in v.items():
                arr = tensor.detach().cpu().contiguous().numpy()
                sd[name] = {
                    "dtype": str(arr.dtype),
                    "shape": list(arr.shape),
                    "data_b64": base64.b64encode(arr.tobytes()).decode("ascii"),
                }
            out["state_dict"] = sd
        else:
            out[k] = v
    path.write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")


def pad_batch(seqs: list[list[int]], max_len: int, pad_id: int) -> torch.Tensor:
    arr = np.full((len(seqs), max_len), pad_id, dtype=np.int64)
    for i, s in enumerate(seqs):
        s_trim = s[:max_len]
        arr[i, : len(s_trim)] = s_trim
    return torch.tensor(arr, dtype=torch.long)


def macro_f1_score(y_true: list[int], y_pred: list[int], num_classes: int) -> tuple[float, float, np.ndarray]:
    cm = np.zeros((num_classes, num_classes), dtype=np.int64)
    for t, p in zip(y_true, y_pred):
        cm[t, p] += 1
    acc = float(np.trace(cm) / max(cm.sum(), 1))
    f1s = []
    for c in range(num_classes):
        tp = cm[c, c]
        fp = cm[:, c].sum() - tp
        fn = cm[c, :].sum() - tp
        prec = tp / max(tp + fp, 1)
        rec = tp / max(tp + fn, 1)
        f1 = (2 * prec * rec / (prec + rec)) if (prec + rec) > 0 else 0.0
        f1s.append(f1)
    return acc, float(np.mean(f1s)), cm


def _lcs_len(a: list[str], b: list[str]) -> int:
    m, n = len(a), len(b)
    dp = [0] * (n + 1)
    for i in range(1, m + 1):
        prev = 0
        for j in range(1, n + 1):
            tmp = dp[j]
            if a[i - 1] == b[j - 1]:
                dp[j] = prev + 1
            else:
                dp[j] = max(dp[j], dp[j - 1])
            prev = tmp
    return dp[n]


def rouge_scores(preds: list[str], refs: list[str]) -> dict[str, float]:
    def ngrams(tokens: list[str], n: int) -> Counter:
        return Counter(tuple(tokens[i : i + n]) for i in range(max(len(tokens) - n + 1, 0)))

    r1s, r2s, rls = [], [], []
    for p, r in zip(preds, refs):
        pt, rt = p.lower().split(), r.lower().split()
        if not pt or not rt:
            r1s.append(0.0); r2s.append(0.0); rls.append(0.0)
            continue
        # ROUGE-1
        p1, r1 = ngrams(pt, 1), ngrams(rt, 1)
        ov1 = sum((p1 & r1).values())
        prec1, rec1 = ov1 / max(sum(p1.values()), 1), ov1 / max(sum(r1.values()), 1)
        r1s.append((2 * prec1 * rec1 / (prec1 + rec1)) if (prec1 + rec1) > 0 else 0.0)
        # ROUGE-2
        p2, r2 = ngrams(pt, 2), ngrams(rt, 2)
        ov2 = sum((p2 & r2).values())
        prec2, rec2 = ov2 / max(sum(p2.values()), 1), ov2 / max(sum(r2.values()), 1)
        r2s.append((2 * prec2 * rec2 / (prec2 + rec2)) if (prec2 + rec2) > 0 else 0.0)
        # ROUGE-L
        lcs = _lcs_len(pt, rt)
        precl, recl = lcs / len(pt), lcs / len(rt)
        rls.append((2 * precl * recl / (precl + recl)) if (precl + recl) > 0 else 0.0)
    return {
        "rouge1": round(float(np.mean(r1s)), 4),
        "rouge2": round(float(np.mean(r2s)), 4),
        "rougeL": round(float(np.mean(rls)), 4),
    }


def save_loss_plot(train_losses: list[float], val_losses: list[float], title: str, out_path: Path) -> None:
    plt.figure(figsize=(6.4, 3.8), dpi=140)
    epochs = list(range(1, len(train_losses) + 1))
    plt.plot(epochs, train_losses, label="Train Loss", color="#0F5E4E", linewidth=2.0)
    plt.plot(epochs, val_losses, label="Val Loss", color="#B07D3E", linewidth=2.0, linestyle="--")
    plt.title(title, fontsize=11, fontweight="bold", color="#14181F")
    plt.xlabel("Epoch", fontsize=9)
    plt.ylabel("Cross-Entropy Loss", fontsize=9)
    plt.grid(alpha=0.22)
    plt.legend(frameon=False, fontsize=9)
    plt.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(out_path)
    plt.close()


def save_confusion_matrix(cm: np.ndarray, labels: list[str], out_path: Path) -> None:
    plt.figure(figsize=(6.0, 4.8), dpi=140)
    plt.imshow(cm, cmap="Greens")
    plt.title("Encoder Topic Classifier — Test Confusion Matrix", fontsize=11, fontweight="bold")
    short = [l.replace(" Amplifiers", "") for l in labels]
    plt.xticks(range(len(short)), short, rotation=30, ha="right", fontsize=8)
    plt.yticks(range(len(short)), short, fontsize=8)
    for i in range(cm.shape[0]):
        for j in range(cm.shape[1]):
            val = cm[i, j]
            plt.text(j, i, str(val), ha="center", va="center", color="white" if val > cm.max() / 2 else "#14181F", fontsize=9)
    plt.xlabel("Predicted")
    plt.ylabel("Actual")
    plt.tight_layout()
    plt.savefig(out_path)
    plt.close()


def main() -> None:
    set_seed()
    root = Path(__file__).resolve().parents[3]
    data_dir = root / "data" / "transformers"
    art_dir = root / "services" / "module2_transformers" / "artifacts"
    docs_plots = root / "docs" / "plots"
    art_dir.mkdir(parents=True, exist_ok=True)
    docs_plots.mkdir(parents=True, exist_ok=True)

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Training Module 2 from-scratch Transformers on device={device}")

    cls_train = load_json_rows(data_dir / "cls_train.json")
    cls_val = load_json_rows(data_dir / "cls_val.json")
    cls_test = load_json_rows(data_dir / "cls_test.json")
    sum_train = load_json_rows(data_dir / "sum_train.json")
    sum_val = load_json_rows(data_dir / "sum_val.json")
    sum_test = load_json_rows(data_dir / "sum_test.json")

    # Fit shared custom tokenizer on training splits ONLY (no test leakage)
    corpus_texts = (
        [r["question"] for r in cls_train]
        + [r["procedure"] for r in sum_train]
        + [r["summary"] for r in sum_train]
    )
    tokenizer = LabTokenizer.fit(corpus_texts, min_freq=1, max_vocab=2000)
    tokenizer.save(art_dir / "tokenizer.json")
    vocab_size = len(tokenizer)
    print(f"Custom tokenizer vocab_size={vocab_size}")

    topic_to_id = {t: i for i, t in enumerate(TOPICS)}

    # ============================================================
    # 1. ENCODER-ONLY: Topic Classifier (BERT-style)
    # ============================================================
    enc_cfg = dict(
        vocab_size=vocab_size,
        num_classes=len(TOPICS),
        d_model=96,
        n_heads=4,
        n_layers=2,
        d_ff=192,
        max_len=40,
        dropout=0.15,
        pad_id=tokenizer.pad_id,
    )
    enc_epochs = 24
    enc_lr = 1.5e-3
    enc_batch = 32

    def make_cls_loader(rows: list[dict], shuffle: bool) -> DataLoader:
        x = pad_batch([tokenizer.encode(r["question"], add_cls=True, max_len=40) for r in rows], 40, tokenizer.pad_id)
        y = torch.tensor([topic_to_id[r["topic"]] for r in rows], dtype=torch.long)
        return DataLoader(TensorDataset(x, y), batch_size=enc_batch, shuffle=shuffle)

    enc_model = TransformerEncoderClassifier(**enc_cfg).to(device)
    enc_opt = torch.optim.AdamW(enc_model.parameters(), lr=enc_lr, weight_decay=1e-2)
    enc_crit = nn.CrossEntropyLoss()
    enc_train_loader = make_cls_loader(cls_train, True)
    enc_val_loader = make_cls_loader(cls_val, False)
    enc_test_loader = make_cls_loader(cls_test, False)

    enc_train_losses, enc_val_losses = [], []
    best_val = float("inf")
    best_enc_state = None
    for ep in range(enc_epochs):
        enc_model.train()
        total, steps = 0.0, 0
        for xb, yb in enc_train_loader:
            xb, yb = xb.to(device), yb.to(device)
            enc_opt.zero_grad()
            loss = enc_crit(enc_model(xb), yb)
            loss.backward()
            torch.nn.utils.clip_grad_norm_(enc_model.parameters(), 1.0)
            enc_opt.step()
            total += loss.item(); steps += 1
        tr_loss = total / max(steps, 1)

        enc_model.eval()
        vtot, vsteps = 0.0, 0
        with torch.no_grad():
            for xb, yb in enc_val_loader:
                xb, yb = xb.to(device), yb.to(device)
                vtot += enc_crit(enc_model(xb), yb).item(); vsteps += 1
        va_loss = vtot / max(vsteps, 1)
        enc_train_losses.append(round(tr_loss, 4))
        enc_val_losses.append(round(va_loss, 4))
        if va_loss < best_val:
            best_val = va_loss
            best_enc_state = {k: v.cpu().clone() for k, v in enc_model.state_dict().items()}

    enc_model.load_state_dict(best_enc_state)
    enc_model.eval()
    y_true, y_pred = [], []
    with torch.no_grad():
        for xb, yb in enc_test_loader:
            preds = enc_model(xb.to(device)).argmax(dim=-1).cpu().tolist()
            y_pred.extend(preds)
            y_true.extend(yb.tolist())
    enc_acc, enc_f1, cm = macro_f1_score(y_true, y_pred, len(TOPICS))
    save_json_checkpoint({"config": enc_cfg, "state_dict": best_enc_state, "topics": TOPICS}, art_dir / "encoder_classifier.json")
    save_loss_plot(enc_train_losses, enc_val_losses, "Encoder-Only (Topic Classifier) — Loss Curve", art_dir / "encoder_loss.png")
    save_confusion_matrix(cm, TOPICS, art_dir / "encoder_cm.png")
    print(f"[Encoder] Test Acc={enc_acc:.4f}, Macro-F1={enc_f1:.4f}, Final Val Loss={enc_val_losses[-1]:.4f}")

    # ============================================================
    # 2. DECODER-ONLY: Viva Question Generator (GPT-style)
    # ============================================================
    dec_max_len = 40
    dec_cfg = dict(
        vocab_size=vocab_size,
        d_model=96,
        n_heads=4,
        n_layers=2,
        d_ff=192,
        max_len=dec_max_len,
        dropout=0.12,
        pad_id=tokenizer.pad_id,
    )
    dec_epochs = 28
    dec_lr = 2e-3
    dec_batch = 32

    def make_dec_loader(rows: list[dict], shuffle: bool) -> DataLoader:
        seqs = []
        for r in rows:
            t_tok = TOPIC_TO_TOKEN[r["topic"]]
            seqs.append(tokenizer.encode(f"{t_tok} {r['question']}", add_bos=True, add_eos=True, max_len=dec_max_len + 1))
        padded = pad_batch(seqs, dec_max_len + 1, tokenizer.pad_id)
        return DataLoader(TensorDataset(padded[:, :-1], padded[:, 1:]), batch_size=dec_batch, shuffle=shuffle)

    dec_model = TransformerDecoderLM(**dec_cfg).to(device)
    dec_opt = torch.optim.AdamW(dec_model.parameters(), lr=dec_lr, weight_decay=1e-2)
    dec_crit = nn.CrossEntropyLoss(ignore_index=tokenizer.pad_id)
    dec_train_loader = make_dec_loader(cls_train, True)
    dec_val_loader = make_dec_loader(cls_val, False)
    dec_test_loader = make_dec_loader(cls_test, False)

    dec_train_losses, dec_val_losses = [], []
    best_dec_val = float("inf")
    best_dec_state = None
    for ep in range(dec_epochs):
        dec_model.train()
        total, steps = 0.0, 0
        for xb, yb in dec_train_loader:
            xb, yb = xb.to(device), yb.to(device)
            dec_opt.zero_grad()
            logits = dec_model(xb)
            loss = dec_crit(logits.reshape(-1, vocab_size), yb.reshape(-1))
            loss.backward()
            torch.nn.utils.clip_grad_norm_(dec_model.parameters(), 1.0)
            dec_opt.step()
            total += loss.item(); steps += 1
        tr_loss = total / max(steps, 1)

        dec_model.eval()
        vtot, vsteps = 0.0, 0
        with torch.no_grad():
            for xb, yb in dec_val_loader:
                xb, yb = xb.to(device), yb.to(device)
                logits = dec_model(xb)
                vtot += dec_crit(logits.reshape(-1, vocab_size), yb.reshape(-1)).item(); vsteps += 1
        va_loss = vtot / max(vsteps, 1)
        dec_train_losses.append(round(tr_loss, 4))
        dec_val_losses.append(round(va_loss, 4))
        if va_loss < best_dec_val:
            best_dec_val = va_loss
            best_dec_state = {k: v.cpu().clone() for k, v in dec_model.state_dict().items()}

    dec_model.load_state_dict(best_dec_state)
    dec_model.eval()
    ttot, tsteps = 0.0, 0
    with torch.no_grad():
        for xb, yb in dec_test_loader:
            xb, yb = xb.to(device), yb.to(device)
            logits = dec_model(xb)
            ttot += dec_crit(logits.reshape(-1, vocab_size), yb.reshape(-1)).item(); tsteps += 1
    dec_test_loss = ttot / max(tsteps, 1)
    dec_ppl = math.exp(min(dec_test_loss, 20.0))
    save_json_checkpoint({"config": dec_cfg, "state_dict": best_dec_state}, art_dir / "decoder_lm.json")
    save_loss_plot(dec_train_losses, dec_val_losses, "Decoder-Only (Viva Question Gen) — Loss Curve", art_dir / "decoder_loss.png")
    print(f"[Decoder] Test Loss={dec_test_loss:.4f}, Perplexity={dec_ppl:.2f}")

    # Sampling grid experiments (temperature, top-k, top-p)
    sampling_tests = []
    configs = [
        {"temperature": 0.2, "top_k": 5, "top_p": 0.7, "topic": "Op-Amps"},
        {"temperature": 0.7, "top_k": 20, "top_p": 0.9, "topic": "Op-Amps"},
        {"temperature": 1.1, "top_k": 50, "top_p": 0.95, "topic": "Op-Amps"},
        {"temperature": 0.2, "top_k": 5, "top_p": 0.7, "topic": "Diodes"},
        {"temperature": 0.7, "top_k": 20, "top_p": 0.9, "topic": "Diodes"},
        {"temperature": 1.1, "top_k": 50, "top_p": 0.95, "topic": "Diodes"},
    ]
    for cfg in configs:
        set_seed(101)
        prompt_ids = tokenizer.encode(TOPIC_TO_TOKEN[cfg["topic"]], add_bos=True)
        gen_ids = dec_model.generate(
            prompt_ids,
            eos_id=tokenizer.eos_id,
            max_new_tokens=26,
            temperature=cfg["temperature"],
            top_k=cfg["top_k"],
            top_p=cfg["top_p"],
            device=device,
        )
        sampling_tests.append({**cfg, "output": tokenizer.decode(gen_ids)})

    # ============================================================
    # 3. ENCODER-DECODER: Procedure Summarizer (T5-style)
    # ============================================================
    seq_max_len = 112
    tgt_max_len = 44
    s2s_cfg = dict(
        vocab_size=vocab_size,
        d_model=96,
        n_heads=4,
        n_enc_layers=2,
        n_dec_layers=2,
        d_ff=192,
        max_len=seq_max_len,
        dropout=0.1,
        pad_id=tokenizer.pad_id,
    )
    s2s_epochs = 26
    s2s_lr = 2e-3
    s2s_batch = 24

    def make_s2s_loader(rows: list[dict], shuffle: bool) -> DataLoader:
        src = pad_batch([tokenizer.encode(r["procedure"], add_eos=True, max_len=seq_max_len) for r in rows], seq_max_len, tokenizer.pad_id)
        tgt = pad_batch(
            [tokenizer.encode(r["summary"], add_bos=True, add_eos=True, max_len=tgt_max_len + 1) for r in rows],
            tgt_max_len + 1,
            tokenizer.pad_id,
        )
        return DataLoader(TensorDataset(src, tgt[:, :-1], tgt[:, 1:]), batch_size=s2s_batch, shuffle=shuffle)

    s2s_model = TransformerSeq2Seq(**s2s_cfg).to(device)
    s2s_opt = torch.optim.AdamW(s2s_model.parameters(), lr=s2s_lr, weight_decay=1e-2)
    s2s_crit = nn.CrossEntropyLoss(ignore_index=tokenizer.pad_id)
    s2s_train_loader = make_s2s_loader(sum_train, True)
    s2s_val_loader = make_s2s_loader(sum_val, False)

    s2s_train_losses, s2s_val_losses = [], []
    best_s2s_val = float("inf")
    best_s2s_state = None
    for ep in range(s2s_epochs):
        s2s_model.train()
        total, steps = 0.0, 0
        for src_b, tin_b, tout_b in s2s_train_loader:
            src_b, tin_b, tout_b = src_b.to(device), tin_b.to(device), tout_b.to(device)
            s2s_opt.zero_grad()
            logits = s2s_model(src_b, tin_b)
            loss = s2s_crit(logits.reshape(-1, vocab_size), tout_b.reshape(-1))
            loss.backward()
            torch.nn.utils.clip_grad_norm_(s2s_model.parameters(), 1.0)
            s2s_opt.step()
            total += loss.item(); steps += 1
        tr_loss = total / max(steps, 1)

        s2s_model.eval()
        vtot, vsteps = 0.0, 0
        with torch.no_grad():
            for src_b, tin_b, tout_b in s2s_val_loader:
                src_b, tin_b, tout_b = src_b.to(device), tin_b.to(device), tout_b.to(device)
                logits = s2s_model(src_b, tin_b)
                vtot += s2s_crit(logits.reshape(-1, vocab_size), tout_b.reshape(-1)).item(); vsteps += 1
        va_loss = vtot / max(vsteps, 1)
        s2s_train_losses.append(round(tr_loss, 4))
        s2s_val_losses.append(round(va_loss, 4))
        if va_loss < best_s2s_val:
            best_s2s_val = va_loss
            best_s2s_state = {k: v.cpu().clone() for k, v in s2s_model.state_dict().items()}

    s2s_model.load_state_dict(best_s2s_state)
    preds, refs, sample_sums = [], [], []
    for i, row in enumerate(sum_test):
        src_ids = tokenizer.encode(row["procedure"], add_eos=True, max_len=seq_max_len)
        gen_ids = s2s_model.summarize(src_ids, bos_id=tokenizer.bos_id, eos_id=tokenizer.eos_id, max_new_tokens=tgt_max_len, device=device)
        pred_text = tokenizer.decode(gen_ids)
        preds.append(pred_text)
        refs.append(row["summary"])
        if i < 3:
            sample_sums.append({"topic": row["topic"], "reference": row["summary"], "predicted": pred_text})
    rouge = rouge_scores(preds, refs)
    save_json_checkpoint({"config": s2s_cfg, "state_dict": best_s2s_state}, art_dir / "seq2seq_summarizer.json")
    save_loss_plot(s2s_train_losses, s2s_val_losses, "Encoder-Decoder (Summarizer) — Loss Curve", art_dir / "seq2seq_loss.png")
    print(f"[Seq2Seq] ROUGE-1={rouge['rouge1']}, ROUGE-2={rouge['rouge2']}, ROUGE-L={rouge['rougeL']}")

    # Copy plots to docs/plots/
    for png in ("encoder_loss.png", "encoder_cm.png", "decoder_loss.png", "seq2seq_loss.png"):
        shutil.copy2(art_dir / png, docs_plots / png)

    # Save structured metrics JSON for API & frontend Training Report tab
    metrics = {
        "device": str(device),
        "seed": SEED,
        "tokenizer": {"type": "LabTokenizer (word+symbol+topic control tokens)", "vocab_size": vocab_size},
        "hyperparameters": {
            "d_model": 96,
            "n_heads": 4,
            "n_layers": "2 encoder / 2 decoder / 2+2 enc-dec",
            "d_ff": 192,
            "dropout": "0.10-0.15",
            "optimizer": "AdamW (weight_decay=0.01, grad_clip=1.0)",
            "justification": (
                "Compact 2-layer, 4-head, d_model=96 architectures prevent overfitting on a focused ~700-sample "
                "electronics lab corpus while enabling fast reproducible CPU/GPU training and low-latency microservice inference. "
                "Weight tying on decoder/seq2seq output heads further cuts parameters and improves generalization."
            ),
        },
        "encoder": {
            "task": "Question Topic Classification (6 lab topics)",
            "epochs": enc_epochs,
            "lr": enc_lr,
            "batch_size": enc_batch,
            "context_length": 40,
            "train_losses": enc_train_losses,
            "val_losses": enc_val_losses,
            "best_val_loss": round(best_val, 4),
            "test_accuracy": round(enc_acc, 4),
            "test_macro_f1": round(enc_f1, 4),
            "confusion_matrix": cm.tolist(),
            "topics": TOPICS,
            "params": sum(p.numel() for p in enc_model.parameters()),
        },
        "decoder": {
            "task": "Topic-Conditioned Viva Question Generation",
            "epochs": dec_epochs,
            "lr": dec_lr,
            "batch_size": dec_batch,
            "context_length": dec_max_len,
            "train_losses": dec_train_losses,
            "val_losses": dec_val_losses,
            "best_val_loss": round(best_dec_val, 4),
            "test_loss": round(dec_test_loss, 4),
            "test_perplexity": round(dec_ppl, 2),
            "sampling_tests": sampling_tests,
            "params": sum(p.numel() for p in dec_model.parameters()),
        },
        "seq2seq": {
            "task": "Experiment Procedure Summarization",
            "epochs": s2s_epochs,
            "lr": s2s_lr,
            "batch_size": s2s_batch,
            "src_max_len": seq_max_len,
            "tgt_max_len": tgt_max_len,
            "train_losses": s2s_train_losses,
            "val_losses": s2s_val_losses,
            "best_val_loss": round(best_s2s_val, 4),
            "rouge": rouge,
            "sample_predictions": sample_sums,
            "params": sum(p.numel() for p in s2s_model.parameters()),
        },
    }
    (art_dir / "metrics.json").write_text(json.dumps(metrics, indent=2), encoding="utf-8")

    # Write Markdown report
    report = f"""# Module 2 Report — From-Scratch Transformers

All three models were implemented directly in PyTorch (`services/module2_transformers/train/models.py`) with random weight initialization (no pretrained checkpoints).

## Architecture & Hyperparameter Justification
- **Tokenizer:** Custom word + electronics symbol + `<topic:...>` control-token vocabulary (`vocab_size = {vocab_size}`), fit strictly on the training split to prevent data leakage.
- **Hidden size (`d_model = 96`), Attention heads (`4`, `head_dim = 24`), FFN (`d_ff = 192`), Depth (`2` layers):** Appropriately sized for a focused domain corpus (~700 QA pairs, 360 procedure pairs) to balance representational capacity against overfitting.
- **Regularization:** Dropout (`0.10–0.15`), AdamW (`weight_decay = 0.01`), gradient norm clipping (`1.0`), and weight tying between token embedding and LM output projection in Decoder and Encoder-Decoder models.

## Summary of Test Metrics

| Architecture | Task | Params | Best Val Loss | Primary Test Metric |
| :--- | :--- | ---: | ---: | :--- |
| **Encoder-Only (BERT-style)** | Topic Classification (6 classes) | {metrics['encoder']['params']:,} | {metrics['encoder']['best_val_loss']} | Accuracy: **{enc_acc:.2%}**, Macro-F1: **{enc_f1:.4f}** |
| **Decoder-Only (GPT-style)** | Viva Question Generation | {metrics['decoder']['params']:,} | {metrics['decoder']['best_val_loss']} | Test Loss: **{dec_test_loss:.4f}**, Perplexity: **{dec_ppl:.2f}** |
| **Encoder-Decoder (T5-style)** | Procedure Summarization | {metrics['seq2seq']['params']:,} | {metrics['seq2seq']['best_val_loss']} | ROUGE-1: **{rouge['rouge1']}**, ROUGE-2: **{rouge['rouge2']}**, ROUGE-L: **{rouge['rougeL']}** |

## Decoder Sampling Tests (`temperature`, `top-k`, `top-p`)

| Topic | Temp | Top-K | Top-P | Generated Viva Question |
| :--- | ---: | ---: | ---: | :--- |
""" + "\n".join(
        f"| {s['topic']} | {s['temperature']} | {s['top_k']} | {s['top_p']} | {s['output']} |"
        for s in sampling_tests
    ) + """

## Saved Plots
- `docs/plots/encoder_loss.png`
- `docs/plots/encoder_cm.png`
- `docs/plots/decoder_loss.png`
- `docs/plots/seq2seq_loss.png`
"""
    (root / "docs" / "module2_report.json").write_text(json.dumps({"title": "Module 2 Report", "metrics": metrics, "markdown_lines": report.splitlines()}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Saved all Module 2 artifacts, metrics.json, plots, and docs/module2_report.json")


if __name__ == "__main__":
    main()
