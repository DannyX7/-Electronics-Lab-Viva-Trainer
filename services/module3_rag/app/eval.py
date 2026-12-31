"""Evaluate Module 3 RAG pipeline on 24 multi-source questions (Hit Rate@5, MRR, Answer Faithfulness)."""

from __future__ import annotations

import json
import re
import shutil
import sys
from collections import defaultdict
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

APP_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(APP_DIR))

from pipeline import LabRAGPipeline


def faithfulness_score(answer: str, retrieved_chunks: list[dict]) -> float:
    """Measure sentence/token grounding fraction strictly against retrieved chunk text."""
    context_text = " ".join(ch["text"] for ch in retrieved_chunks).lower()
    context_tokens = set(re.findall(r"[a-z0-9_]+", context_text))
    # Strip inline bracket citations before measuring factual token support
    cleaned_answer = re.sub(r"\[[^\]]+\]", "", answer).lower()
    ans_tokens = [
        t for t in re.findall(r"[a-z0-9_]+", cleaned_answer)
        if len(t) > 2 and t not in {"the", "and", "for", "with", "that", "this", "from", "are", "was"}
    ]
    if not ans_tokens:
        return 0.0
    supported = sum(1 for t in ans_tokens if t in context_tokens)
    return round(supported / len(ans_tokens), 4)


def fact_coverage(answer: str, gold_facts: list[str]) -> float:
    if not gold_facts:
        return 1.0
    ans_low = answer.lower()
    hits = sum(1 for f in gold_facts if f.lower() in ans_low)
    return round(hits / len(gold_facts), 4)


def save_eval_plot(per_type: dict[str, dict], overall_hr5: float, overall_faith: float, out_path: Path) -> None:
    labels = [k.replace("_", " ").title() for k in per_type.keys()] + ["Overall"]
    hr5_vals = [v["hit_rate_at_5"] * 100 for v in per_type.values()] + [overall_hr5 * 100]
    faith_vals = [v["avg_faithfulness"] * 100 for v in per_type.values()] + [overall_faith * 100]

    x = range(len(labels))
    width = 0.36
    plt.figure(figsize=(7.6, 4.2), dpi=140)
    plt.bar([i - width / 2 for i in x], hr5_vals, width, label="Hit Rate@5 (%)", color="#0F5E4E")
    plt.bar([i + width / 2 for i in x], faith_vals, width, label="Answer Faithfulness (%)", color="#B07D3E")
    plt.xticks(list(x), labels, rotation=15, ha="right", fontsize=8.5)
    plt.ylim(0, 124)
    plt.ylabel("Score (%)", fontsize=9)
    plt.title("Module 3 RAG Evaluation — 24 Multi-Source Questions", fontsize=11, fontweight="bold", color="#14181F", pad=16)
    plt.grid(axis="y", alpha=0.22)
    plt.legend(frameon=False, fontsize=9, ncol=2, loc="upper center")
    plt.tight_layout()
    out_path.parent.mkdir(parents=True, exist_ok=True)
    plt.savefig(out_path)
    plt.close()


def main() -> None:
    root = Path(__file__).resolve().parents[3]
    data_dir = root / "data" / "manuals"
    art_dir = root / "services" / "module3_rag" / "artifacts"
    docs_dir = root / "docs"
    plots_dir = docs_dir / "plots"
    art_dir.mkdir(parents=True, exist_ok=True)
    plots_dir.mkdir(parents=True, exist_ok=True)

    bench = json.loads((data_dir / "eval_questions.json").read_text(encoding="utf-8"))
    chroma_tmp = "/tmp/voltviva_chroma_eval"
    shutil.rmtree(chroma_tmp, ignore_errors=True)

    rag = LabRAGPipeline(persist_path=chroma_tmp)
    rag.connect()
    ingest_info = rag.ingest(data_dir=data_dir)
    print(f"Ingested {ingest_info['total_chunks']} chunks across {ingest_info['counts_by_source_type']}")

    results = []
    hits_at_5 = 0
    hits_at_1 = 0
    rr_sum = 0.0
    faith_sum = 0.0
    fact_sum = 0.0
    by_type = defaultdict(lambda: {"count": 0, "hit5": 0, "faith": 0.0, "fact": 0.0})

    for q in bench:
        out = rag.answer(q["question"], top_k=5, use_llm=False)
        retrieved_ids = [c["source_id"] for c in out["retrieved_chunks"]]
        gold_id = q["expected_source_id"]
        hit5 = gold_id in retrieved_ids
        hit1 = bool(retrieved_ids) and retrieved_ids[0] == gold_id
        rank = (retrieved_ids.index(gold_id) + 1) if hit5 else None
        rr = (1.0 / rank) if rank else 0.0
        faith = faithfulness_score(out["answer"], out["retrieved_chunks"])
        fcov = fact_coverage(out["answer"], q.get("gold_facts", []))

        hits_at_5 += int(hit5)
        hits_at_1 += int(hit1)
        rr_sum += rr
        faith_sum += faith
        fact_sum += fcov

        st = q["expected_source_type"]
        by_type[st]["count"] += 1
        by_type[st]["hit5"] += int(hit5)
        by_type[st]["faith"] += faith
        by_type[st]["fact"] += fcov

        results.append(
            {
                "id": q["id"],
                "question": q["question"],
                "expected_source_id": gold_id,
                "expected_source_type": st,
                "rank_found": rank,
                "hit_at_5": hit5,
                "hit_at_1": hit1,
                "faithfulness": faith,
                "fact_coverage": fcov,
                "top_citations": out["citations"][:3],
                "answer_preview": out["answer"][:260],
            }
        )

    n = len(bench)
    per_type_summary = {}
    for st, vals in sorted(by_type.items()):
        c = vals["count"]
        per_type_summary[st] = {
            "count": c,
            "hit_rate_at_5": round(vals["hit5"] / c, 4),
            "avg_faithfulness": round(vals["faith"] / c, 4),
            "avg_fact_coverage": round(vals["fact"] / c, 4),
        }

    report = {
        "title": "Module 3 RAG Evaluation Report",
        "ingestion": ingest_info,
        "num_questions": n,
        "metrics": {
            "hit_rate_at_5": round(hits_at_5 / n, 4),
            "hit_rate_at_1": round(hits_at_1 / n, 4),
            "mrr": round(rr_sum / n, 4),
            "avg_answer_faithfulness": round(faith_sum / n, 4),
            "avg_gold_fact_coverage": round(fact_sum / n, 4),
        },
        "per_source_type": per_type_summary,
        "generator_note": (
            "Benchmark evaluated using deterministic extractive grounded synthesis (no external API quota needed), "
            "guaranteeing reproducible citations and faithfulness scoring. When GEMINI_API_KEY is configured in .env, "
            "the API upgrades synthesis to Gemini while enforcing the exact same retrieved-only citation rule."
        ),
        "plot": "docs/plots/module3_eval.png",
        "questions": results,
    }

    (art_dir / "eval_report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    (docs_dir / "module3_eval.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    save_eval_plot(
        per_type_summary,
        report["metrics"]["hit_rate_at_5"],
        report["metrics"]["avg_answer_faithfulness"],
        art_dir / "module3_eval.png",
    )
    shutil.copy2(art_dir / "module3_eval.png", plots_dir / "module3_eval.png")
    shutil.rmtree(chroma_tmp, ignore_errors=True)
    print(f"[RAG Eval] n={n} Hit@5={report['metrics']['hit_rate_at_5']:.2%} Hit@1={report['metrics']['hit_rate_at_1']:.2%} MRR={report['metrics']['mrr']:.4f} Faithfulness={report['metrics']['avg_answer_faithfulness']:.2%}")


if __name__ == "__main__":
    main()
