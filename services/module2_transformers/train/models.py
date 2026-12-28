"""From-scratch PyTorch Transformer architectures and tokenizer for Module 2.

Implements:
1. LabTokenizer (word + punctuation + topic control tokens, JSON serializable)
2. TransformerEncoderClassifier (BERT-style Encoder-Only for topic classification)
3. TransformerDecoderLM (GPT-style Decoder-Only for viva question generation with temp/top-k/top-p)
4. TransformerSeq2Seq (T5-style Encoder-Decoder for experiment procedure summarization)
"""

from __future__ import annotations

import json
import math
import re
from collections import Counter
from pathlib import Path

import torch
import torch.nn as nn
import torch.nn.functional as F

SPECIAL_TOKENS = ["<pad>", "<unk>", "<bos>", "<eos>", "<cls>"]
TOPIC_TOKENS = [
    "<topic:ohms_law>",
    "<topic:diodes>",
    "<topic:filters>",
    "<topic:bjt_amplifiers>",
    "<topic:op_amps>",
    "<topic:measurements>",
]

TOPIC_TO_TOKEN = {
    "Ohm's Law": "<topic:ohms_law>",
    "Diodes": "<topic:diodes>",
    "Filters": "<topic:filters>",
    "BJT Amplifiers": "<topic:bjt_amplifiers>",
    "Op-Amps": "<topic:op_amps>",
    "Measurements": "<topic:measurements>",
}

TOKEN_PATTERN = re.compile(r"<[^>]+>|[a-z0-9]+(?:'[a-z]+)?|[^\s\w]")


def tokenize_text(text: str) -> list[str]:
    return TOKEN_PATTERN.findall(text.lower())


class LabTokenizer:
    """Compact, transparent word+symbol tokenizer tailored for small domain lab corpora."""

    def __init__(self, vocab: list[str] | None = None):
        if vocab is None:
            vocab = SPECIAL_TOKENS + TOPIC_TOKENS
        self.vocab = vocab
        self.token_to_id = {tok: idx for idx, tok in enumerate(vocab)}
        self.id_to_token = {idx: tok for idx, tok in enumerate(vocab)}
        self.pad_id = self.token_to_id["<pad>"]
        self.unk_id = self.token_to_id["<unk>"]
        self.bos_id = self.token_to_id["<bos>"]
        self.eos_id = self.token_to_id["<eos>"]
        self.cls_id = self.token_to_id["<cls>"]

    @classmethod
    def fit(cls, texts: list[str], min_freq: int = 1, max_vocab: int = 2000) -> "LabTokenizer":
        counts: Counter[str] = Counter()
        for t in texts:
            counts.update(tokenize_text(t))
        vocab = list(SPECIAL_TOKENS + TOPIC_TOKENS)
        existing = set(vocab)
        for tok, freq in counts.most_common(max_vocab):
            if freq >= min_freq and tok not in existing:
                vocab.append(tok)
                existing.add(tok)
        return cls(vocab=vocab)

    def __len__(self) -> int:
        return len(self.vocab)

    def encode(
        self,
        text: str,
        *,
        add_cls: bool = False,
        add_bos: bool = False,
        add_eos: bool = False,
        max_len: int | None = None,
    ) -> list[int]:
        ids: list[int] = []
        if add_cls:
            ids.append(self.cls_id)
        if add_bos:
            ids.append(self.bos_id)
        for tok in tokenize_text(text):
            ids.append(self.token_to_id.get(tok, self.unk_id))
        if add_eos:
            ids.append(self.eos_id)
        if max_len is not None:
            ids = ids[:max_len]
        return ids

    def decode(self, ids: list[int], skip_special: bool = True) -> str:
        skip = set(SPECIAL_TOKENS + TOPIC_TOKENS)
        tokens = []
        for idx in ids:
            tok = self.id_to_token.get(idx, "<unk>")
            if skip_special and tok in skip:
                continue
            tokens.append(tok)
        text = " ".join(tokens)
        text = re.sub(r"\s+([?.!,])", r"\1", text)
        text = re.sub(r"\s+'", "'", text)
        return text.strip()

    def save(self, path: Path) -> None:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps({"vocab": self.vocab}, indent=2), encoding="utf-8")

    @classmethod
    def load(cls, path: Path) -> "LabTokenizer":
        data = json.loads(path.read_text(encoding="utf-8"))
        return cls(vocab=data["vocab"])


class SinusoidalPositionalEncoding(nn.Module):
    def __init__(self, d_model: int, max_len: int = 256):
        super().__init__()
        pe = torch.zeros(max_len, d_model)
        position = torch.arange(0, max_len, dtype=torch.float).unsqueeze(1)
        div_term = torch.exp(torch.arange(0, d_model, 2).float() * (-math.log(10000.0) / d_model))
        pe[:, 0::2] = torch.sin(position * div_term)
        pe[:, 1::2] = torch.cos(position * div_term)
        self.register_buffer("pe", pe.unsqueeze(0), persistent=False)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return x + self.pe[:, : x.size(1), :]


class MultiHeadAttention(nn.Module):
    def __init__(self, d_model: int, n_heads: int, dropout: float = 0.1):
        super().__init__()
        assert d_model % n_heads == 0
        self.n_heads = n_heads
        self.head_dim = d_model // n_heads
        self.q_proj = nn.Linear(d_model, d_model)
        self.k_proj = nn.Linear(d_model, d_model)
        self.v_proj = nn.Linear(d_model, d_model)
        self.out_proj = nn.Linear(d_model, d_model)
        self.dropout = nn.Dropout(dropout)

    def forward(
        self,
        query: torch.Tensor,
        key: torch.Tensor,
        value: torch.Tensor,
        *,
        causal: bool = False,
        key_padding_mask: torch.Tensor | None = None,
    ) -> torch.Tensor:
        B, Tq, D = query.shape
        Tk = key.size(1)

        q = self.q_proj(query).view(B, Tq, self.n_heads, self.head_dim).transpose(1, 2)
        k = self.k_proj(key).view(B, Tk, self.n_heads, self.head_dim).transpose(1, 2)
        v = self.v_proj(value).view(B, Tk, self.n_heads, self.head_dim).transpose(1, 2)

        scores = torch.matmul(q, k.transpose(-2, -1)) / math.sqrt(self.head_dim)

        if causal:
            mask = torch.triu(torch.ones(Tq, Tk, device=query.device, dtype=torch.bool), diagonal=1)
            scores = scores.masked_fill(mask.unsqueeze(0).unsqueeze(0), float("-inf"))

        if key_padding_mask is not None:
            scores = scores.masked_fill(key_padding_mask.unsqueeze(1).unsqueeze(2), float("-inf"))

        attn = F.softmax(scores, dim=-1)
        attn = self.dropout(attn)
        out = torch.matmul(attn, v).transpose(1, 2).contiguous().view(B, Tq, D)
        return self.out_proj(out)


class FeedForward(nn.Module):
    def __init__(self, d_model: int, d_ff: int, dropout: float = 0.1):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(d_model, d_ff),
            nn.GELU(),
            nn.Dropout(dropout),
            nn.Linear(d_ff, d_model),
            nn.Dropout(dropout),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x)


class EncoderBlock(nn.Module):
    def __init__(self, d_model: int, n_heads: int, d_ff: int, dropout: float):
        super().__init__()
        self.ln1 = nn.LayerNorm(d_model)
        self.attn = MultiHeadAttention(d_model, n_heads, dropout)
        self.ln2 = nn.LayerNorm(d_model)
        self.ff = FeedForward(d_model, d_ff, dropout)
        self.drop = nn.Dropout(dropout)

    def forward(self, x: torch.Tensor, key_padding_mask: torch.Tensor | None = None) -> torch.Tensor:
        h = self.ln1(x)
        x = x + self.drop(self.attn(h, h, h, causal=False, key_padding_mask=key_padding_mask))
        x = x + self.ff(self.ln2(x))
        return x


class DecoderBlock(nn.Module):
    def __init__(self, d_model: int, n_heads: int, d_ff: int, dropout: float, with_cross: bool = False):
        super().__init__()
        self.with_cross = with_cross
        self.ln1 = nn.LayerNorm(d_model)
        self.self_attn = MultiHeadAttention(d_model, n_heads, dropout)
        if with_cross:
            self.ln_cross = nn.LayerNorm(d_model)
            self.cross_attn = MultiHeadAttention(d_model, n_heads, dropout)
        self.ln2 = nn.LayerNorm(d_model)
        self.ff = FeedForward(d_model, d_ff, dropout)
        self.drop = nn.Dropout(dropout)

    def forward(
        self,
        x: torch.Tensor,
        enc_out: torch.Tensor | None = None,
        self_pad_mask: torch.Tensor | None = None,
        enc_pad_mask: torch.Tensor | None = None,
    ) -> torch.Tensor:
        h = self.ln1(x)
        x = x + self.drop(self.self_attn(h, h, h, causal=True, key_padding_mask=self_pad_mask))
        if self.with_cross and enc_out is not None:
            hc = self.ln_cross(x)
            x = x + self.drop(self.cross_attn(hc, enc_out, enc_out, causal=False, key_padding_mask=enc_pad_mask))
        x = x + self.ff(self.ln2(x))
        return x


class TransformerEncoderClassifier(nn.Module):
    """BERT-style Encoder-only Transformer for question topic classification."""

    def __init__(
        self,
        vocab_size: int,
        num_classes: int,
        d_model: int = 96,
        n_heads: int = 4,
        n_layers: int = 2,
        d_ff: int = 192,
        max_len: int = 64,
        dropout: float = 0.15,
        pad_id: int = 0,
    ):
        super().__init__()
        self.pad_id = pad_id
        self.emb = nn.Embedding(vocab_size, d_model, padding_idx=pad_id)
        self.pos = SinusoidalPositionalEncoding(d_model, max_len=max_len)
        self.drop = nn.Dropout(dropout)
        self.layers = nn.ModuleList([EncoderBlock(d_model, n_heads, d_ff, dropout) for _ in range(n_layers)])
        self.norm = nn.LayerNorm(d_model)
        self.head = nn.Linear(d_model, num_classes)

    def forward(self, input_ids: torch.Tensor) -> torch.Tensor:
        pad_mask = input_ids.eq(self.pad_id)
        x = self.drop(self.pos(self.emb(input_ids)))
        for layer in self.layers:
            x = layer(x, key_padding_mask=pad_mask)
        x = self.norm(x)
        # CLS token pooling combined with mean pooling over valid tokens
        cls_vec = x[:, 0, :]
        valid_mask = (~pad_mask).unsqueeze(-1).float()
        mean_vec = (x * valid_mask).sum(dim=1) / valid_mask.sum(dim=1).clamp(min=1.0)
        return self.head(0.5 * (cls_vec + mean_vec))


def sample_next_token(
    logits: torch.Tensor,
    *,
    temperature: float = 0.7,
    top_k: int = 20,
    top_p: float = 0.9,
) -> int:
    temp = max(temperature, 1e-4)
    scaled = logits / temp

    if top_k > 0 and top_k < scaled.size(-1):
        values, _ = torch.topk(scaled, top_k)
        cutoff = values[-1]
        scaled = torch.where(scaled < cutoff, torch.full_like(scaled, float("-inf")), scaled)

    probs = F.softmax(scaled, dim=-1)

    if 0.0 < top_p < 1.0:
        sorted_probs, sorted_indices = torch.sort(probs, descending=True)
        cumulative = torch.cumsum(sorted_probs, dim=-1)
        remove = cumulative > top_p
        remove[1:] = remove[:-1].clone()
        remove[0] = False
        sorted_probs = sorted_probs.masked_fill(remove, 0.0)
        sorted_probs = sorted_probs / sorted_probs.sum().clamp(min=1e-9)
        choice = torch.multinomial(sorted_probs, 1).item()
        return int(sorted_indices[choice].item())

    return int(torch.multinomial(probs, 1).item())


class TransformerDecoderLM(nn.Module):
    """GPT-style Decoder-only Transformer for generating viva questions."""

    def __init__(
        self,
        vocab_size: int,
        d_model: int = 96,
        n_heads: int = 4,
        n_layers: int = 2,
        d_ff: int = 192,
        max_len: int = 64,
        dropout: float = 0.12,
        pad_id: int = 0,
    ):
        super().__init__()
        self.pad_id = pad_id
        self.max_len = max_len
        self.emb = nn.Embedding(vocab_size, d_model, padding_idx=pad_id)
        self.pos = SinusoidalPositionalEncoding(d_model, max_len=max_len)
        self.drop = nn.Dropout(dropout)
        self.layers = nn.ModuleList(
            [DecoderBlock(d_model, n_heads, d_ff, dropout, with_cross=False) for _ in range(n_layers)]
        )
        self.norm = nn.LayerNorm(d_model)
        self.lm_head = nn.Linear(d_model, vocab_size, bias=False)
        self.lm_head.weight = self.emb.weight  # weight tying

    def forward(self, input_ids: torch.Tensor) -> torch.Tensor:
        pad_mask = input_ids.eq(self.pad_id)
        x = self.drop(self.pos(self.emb(input_ids)))
        for layer in self.layers:
            x = layer(x, self_pad_mask=pad_mask)
        return self.lm_head(self.norm(x))

    @torch.no_grad()
    def generate(
        self,
        prompt_ids: list[int],
        *,
        eos_id: int,
        max_new_tokens: int = 28,
        temperature: float = 0.7,
        top_k: int = 20,
        top_p: float = 0.9,
        device: torch.device | None = None,
    ) -> list[int]:
        self.eval()
        dev = device or next(self.parameters()).device
        generated = list(prompt_ids)
        for _ in range(max_new_tokens):
            window = generated[-self.max_len :]
            inp = torch.tensor([window], dtype=torch.long, device=dev)
            logits = self.forward(inp)[0, -1, :]
            next_id = sample_next_token(logits, temperature=temperature, top_k=top_k, top_p=top_p)
            generated.append(next_id)
            if next_id == eos_id:
                break
        return generated[len(prompt_ids) :]


class TransformerSeq2Seq(nn.Module):
    """T5-style Encoder-Decoder Transformer for experiment procedure summarization."""

    def __init__(
        self,
        vocab_size: int,
        d_model: int = 96,
        n_heads: int = 4,
        n_enc_layers: int = 2,
        n_dec_layers: int = 2,
        d_ff: int = 192,
        max_len: int = 128,
        dropout: float = 0.1,
        pad_id: int = 0,
    ):
        super().__init__()
        self.pad_id = pad_id
        self.max_len = max_len
        self.emb = nn.Embedding(vocab_size, d_model, padding_idx=pad_id)
        self.pos = SinusoidalPositionalEncoding(d_model, max_len=max_len)
        self.drop = nn.Dropout(dropout)
        self.encoder = nn.ModuleList([EncoderBlock(d_model, n_heads, d_ff, dropout) for _ in range(n_enc_layers)])
        self.enc_norm = nn.LayerNorm(d_model)
        self.decoder = nn.ModuleList(
            [DecoderBlock(d_model, n_heads, d_ff, dropout, with_cross=True) for _ in range(n_dec_layers)]
        )
        self.dec_norm = nn.LayerNorm(d_model)
        self.lm_head = nn.Linear(d_model, vocab_size, bias=False)
        self.lm_head.weight = self.emb.weight

    def encode(self, src_ids: torch.Tensor) -> tuple[torch.Tensor, torch.Tensor]:
        src_pad = src_ids.eq(self.pad_id)
        x = self.drop(self.pos(self.emb(src_ids)))
        for layer in self.encoder:
            x = layer(x, key_padding_mask=src_pad)
        return self.enc_norm(x), src_pad

    def decode(
        self,
        tgt_ids: torch.Tensor,
        enc_out: torch.Tensor,
        src_pad: torch.Tensor,
    ) -> torch.Tensor:
        tgt_pad = tgt_ids.eq(self.pad_id)
        x = self.drop(self.pos(self.emb(tgt_ids)))
        for layer in self.decoder:
            x = layer(x, enc_out=enc_out, self_pad_mask=tgt_pad, enc_pad_mask=src_pad)
        return self.lm_head(self.dec_norm(x))

    def forward(self, src_ids: torch.Tensor, tgt_ids: torch.Tensor) -> torch.Tensor:
        enc_out, src_pad = self.encode(src_ids)
        return self.decode(tgt_ids, enc_out, src_pad)

    @torch.no_grad()
    def summarize(
        self,
        src_ids: list[int],
        *,
        bos_id: int,
        eos_id: int,
        max_new_tokens: int = 44,
        device: torch.device | None = None,
    ) -> list[int]:
        self.eval()
        dev = device or next(self.parameters()).device
        src = torch.tensor([src_ids[: self.max_len]], dtype=torch.long, device=dev)
        enc_out, src_pad = self.encode(src)
        tgt = [bos_id]
        for _ in range(max_new_tokens):
            t_in = torch.tensor([tgt[-self.max_len :]], dtype=torch.long, device=dev)
            logits = self.decode(t_in, enc_out, src_pad)[0, -1, :]
            next_id = int(torch.argmax(logits).item())
            if next_id == eos_id:
                break
            tgt.append(next_id)
        return tgt[1:]
