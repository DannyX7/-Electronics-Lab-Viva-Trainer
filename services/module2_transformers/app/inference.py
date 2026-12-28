"""Lazy loader and inference wrapper for the three from-scratch Module 2 Transformers."""

from __future__ import annotations

import base64
import json
import os
import sys
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F

ARTIFACTS_DIR = Path(os.getenv("MODULE2_ARTIFACTS_DIR", Path(__file__).resolve().parents[1] / "artifacts"))
TRAIN_DIR = Path(__file__).resolve().parents[1] / "train"

if (Path(__file__).resolve().parents[1] / "models.py").exists():
    sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
elif TRAIN_DIR.exists():
    sys.path.insert(0, str(TRAIN_DIR))

from models import (
    TOPIC_TO_TOKEN,
    LabTokenizer,
    TransformerDecoderLM,
    TransformerEncoderClassifier,
    TransformerSeq2Seq,
)


def load_json_checkpoint(path: Path) -> dict:
    raw = json.loads(path.read_text(encoding="utf-8"))
    state_dict = {}
    for name, meta in raw["state_dict"].items():
        buf = base64.b64decode(meta["data_b64"])
        arr = np.frombuffer(buf, dtype=np.dtype(meta["dtype"])).reshape(meta["shape"]).copy()
        state_dict[name] = torch.from_numpy(arr)
    out = dict(raw)
    out["state_dict"] = state_dict
    return out


class Module2Runtime:
    def __init__(self, artifacts_dir: Path = ARTIFACTS_DIR):
        self.artifacts_dir = artifacts_dir
        self.tokenizer: LabTokenizer | None = None
        self.encoder: TransformerEncoderClassifier | None = None
        self.encoder_topics: list[str] = []
        self.encoder_max_len: int = 40
        self.decoder: TransformerDecoderLM | None = None
        self.seq2seq: TransformerSeq2Seq | None = None
        self.seq2seq_max_len: int = 112
        self.metrics: dict | None = None
        self.loaded = False

    def load(self) -> None:
        tok_path = self.artifacts_dir / "tokenizer.json"
        enc_path = self.artifacts_dir / "encoder_classifier.json"
        dec_path = self.artifacts_dir / "decoder_lm.json"
        s2s_path = self.artifacts_dir / "seq2seq_summarizer.json"
        metrics_path = self.artifacts_dir / "metrics.json"

        if not (tok_path.exists() and enc_path.exists() and dec_path.exists() and s2s_path.exists()):
            self.loaded = False
            return

        self.tokenizer = LabTokenizer.load(tok_path)

        enc_ckpt = load_json_checkpoint(enc_path)
        self.encoder = TransformerEncoderClassifier(**enc_ckpt["config"])
        self.encoder.load_state_dict(enc_ckpt["state_dict"])
        self.encoder.eval()
        self.encoder_topics = list(enc_ckpt["topics"])
        self.encoder_max_len = int(enc_ckpt["config"]["max_len"])

        dec_ckpt = load_json_checkpoint(dec_path)
        self.decoder = TransformerDecoderLM(**dec_ckpt["config"])
        self.decoder.load_state_dict(dec_ckpt["state_dict"])
        self.decoder.eval()

        s2s_ckpt = load_json_checkpoint(s2s_path)
        self.seq2seq = TransformerSeq2Seq(**s2s_ckpt["config"])
        self.seq2seq.load_state_dict(s2s_ckpt["state_dict"])
        self.seq2seq.eval()
        self.seq2seq_max_len = int(s2s_ckpt["config"]["max_len"])

        if metrics_path.exists():
            self.metrics = json.loads(metrics_path.read_text(encoding="utf-8"))

        self.loaded = True

    def classify(self, question: str) -> dict:
        if not self.loaded or not self.tokenizer or not self.encoder:
            raise RuntimeError("Module 2 encoder checkpoint is not loaded.")
        ids = self.tokenizer.encode(question, add_cls=True, max_len=self.encoder_max_len)
        pad_len = self.encoder_max_len - len(ids)
        ids = ids + [self.tokenizer.pad_id] * max(pad_len, 0)
        tensor = torch.tensor([ids], dtype=torch.long)
        with torch.no_grad():
            probs = F.softmax(self.encoder(tensor)[0], dim=-1).tolist()
        pairs = sorted(
            [{"topic": t, "probability": round(float(p), 4)} for t, p in zip(self.encoder_topics, probs)],
            key=lambda x: x["probability"],
            reverse=True,
        )
        return {
            "question": question,
            "predicted_topic": pairs[0]["topic"],
            "confidence": pairs[0]["probability"],
            "distribution": pairs,
        }

    def generate(
        self,
        topic: str,
        *,
        temperature: float = 0.7,
        top_k: int = 20,
        top_p: float = 0.9,
        max_new_tokens: int = 26,
        seed: int | None = None,
    ) -> dict:
        if not self.loaded or not self.tokenizer or not self.decoder:
            raise RuntimeError("Module 2 decoder checkpoint is not loaded.")
        if topic not in TOPIC_TO_TOKEN:
            raise ValueError(f"Unknown topic '{topic}'. Choose from: {list(TOPIC_TO_TOKEN.keys())}")
        if seed is not None:
            torch.manual_seed(seed)
        prompt_ids = self.tokenizer.encode(TOPIC_TO_TOKEN[topic], add_bos=True)
        out_ids = self.decoder.generate(
            prompt_ids,
            eos_id=self.tokenizer.eos_id,
            max_new_tokens=max_new_tokens,
            temperature=temperature,
            top_k=top_k,
            top_p=top_p,
        )
        question = self.tokenizer.decode(out_ids)
        return {
            "topic": topic,
            "generated_question": question,
            "sampling": {"temperature": temperature, "top_k": top_k, "top_p": top_p},
        }

    def summarize(self, procedure: str, *, max_new_tokens: int = 44) -> dict:
        if not self.loaded or not self.tokenizer or not self.seq2seq:
            raise RuntimeError("Module 2 seq2seq checkpoint is not loaded.")
        src_ids = self.tokenizer.encode(procedure, add_eos=True, max_len=self.seq2seq_max_len)
        out_ids = self.seq2seq.summarize(
            src_ids,
            bos_id=self.tokenizer.bos_id,
            eos_id=self.tokenizer.eos_id,
            max_new_tokens=max_new_tokens,
        )
        return {
            "summary": self.tokenizer.decode(out_ids),
            "input_tokens": len(src_ids),
            "output_tokens": len(out_ids),
        }
