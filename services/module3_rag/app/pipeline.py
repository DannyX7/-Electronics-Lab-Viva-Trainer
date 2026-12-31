"""Multi-source Electronics Lab RAG pipeline: clean, chunk, embed, store in ChromaDB, retrieve & cite."""

from __future__ import annotations

import json
import os
import re
from pathlib import Path
from typing import Any

import chromadb
from sentence_transformers import SentenceTransformer

DEFAULT_CHUNK_SIZE = int(os.getenv("RAG_CHUNK_SIZE", "500"))
DEFAULT_CHUNK_OVERLAP = int(os.getenv("RAG_CHUNK_OVERLAP", "100"))
DEFAULT_EMBED_MODEL = os.getenv("RAG_EMBED_MODEL", "all-MiniLM-L6-v2")
COLLECTION_NAME = os.getenv("CHROMA_COLLECTION", "electronics_lab_kb")

SOURCE_FILES = [
    "lab_manuals.json",
    "component_datasheets.json",
    "viva_faqs.json",
    "course_pages.json",
]


def resolve_data_dir() -> Path:
    env_dir = os.getenv("RAG_DATA_DIR")
    if env_dir and Path(env_dir).exists():
        return Path(env_dir)
    return Path(__file__).resolve().parents[3] / "data" / "manuals"


def clean_text(text: str) -> str:
    text = re.sub(r"\s+", " ", text or "").strip()
    return text


def chunk_text(text: str, *, chunk_size: int = DEFAULT_CHUNK_SIZE, overlap: int = DEFAULT_CHUNK_OVERLAP) -> list[str]:
    text = clean_text(text)
    if len(text) <= chunk_size:
        return [text]
    chunks: list[str] = []
    start = 0
    step = max(chunk_size - overlap, 50)
    while start < len(text):
        end = min(start + chunk_size, len(text))
        piece = text[start:end].strip()
        if end < len(text):
            last_space = piece.rfind(" ")
            if last_space > chunk_size * 0.6:
                end = start + last_space
                piece = text[start:end].strip()
        if piece:
            chunks.append(piece)
        if end >= len(text):
            break
        start += step
    return chunks


def format_citation(meta: dict[str, Any]) -> str:
    name = meta.get("source_name", "Unknown")
    stype = meta.get("source_type", "")
    if stype == "lab_manual":
        return f"[{name}, p.{meta.get('page', '?')}, {meta.get('section', '')}]".replace(", ]", "]")
    if stype == "lab_experiment":
        return f"[{name}, {meta.get('section', 'Experiment')}]"
    if stype == "datasheet_table":
        return f"[{name}, row {meta.get('row', '?')}]"
    if stype == "faq_record":
        return f"[{name}, FAQ]"
    return f"[{name}, Course Guide]"


def load_mongo_lab_docs(
    *,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    overlap: int = DEFAULT_CHUNK_OVERLAP,
    existing_faq_texts: set[str] | None = None,
) -> tuple[list[dict[str, Any]], dict[str, int], dict[str, Any]]:
    """Fetch live experiments and troubleshooting FAQs from MongoDB for ChromaDB sync."""
    mongo_uri = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/voltviva").strip()
    mongo_db = os.getenv("MONGO_DB_NAME", "voltviva").strip()
    if not mongo_uri:
        return [], {}, {"status": "disabled", "experiments": 0, "faqs": 0}

    records: list[dict[str, Any]] = []
    counts: dict[str, int] = {}
    exp_count = 0
    faq_count = 0
    seen_faqs = existing_faq_texts or set()

    try:
        from pymongo import MongoClient
    except Exception:
        return [], {}, {"status": "pymongo_missing", "experiments": 0, "faqs": 0}

    client = None
    try:
        client = MongoClient(mongo_uri, serverSelectionTimeoutMS=2000)
        client.admin.command("ping")
        database = client[mongo_db]

        for exp in database.experiments.find():
            slug = str(exp.get("slug") or exp.get("code") or exp.get("_id"))
            code = str(exp.get("code", "LAB"))
            title = str(exp.get("title", "Electronics Experiment"))
            topic = str(exp.get("topic", "General"))
            formula = str(exp.get("key_formula", ""))
            summary = str(exp.get("summary", ""))
            components = ", ".join(str(c) for c in (exp.get("components") or []))
            objectives = " ".join(str(o) for o in (exp.get("objectives") or []))
            raw_text = clean_text(
                f"Experiment {code}: {title}. Topic: {topic}. Summary: {summary} "
                f"Key Formula: {formula}. Components: {components}. {objectives}"
            )
            if not raw_text:
                continue
            pieces = chunk_text(raw_text, chunk_size=chunk_size, overlap=overlap)
            for idx, piece in enumerate(pieces):
                meta = {
                    "source_id": f"mongo_exp_{slug}",
                    "source_name": f"Live Lab — {code}",
                    "source_type": "lab_experiment",
                    "file": "mongodb:experiments",
                    "section": title,
                    "experiment": code,
                    "topic": topic,
                    "origin": "mongodb",
                    "chunk_index": idx,
                }
                records.append({"id": f"mongo_exp_{slug}_c{idx}", "text": piece, "metadata": meta})
                counts["lab_experiment"] = counts.get("lab_experiment", 0) + 1
            exp_count += 1

        for faq in database.faqs.find():
            q = clean_text(str(faq.get("question", "")))
            a = clean_text(str(faq.get("answer", "")))
            if not q or not a:
                continue
            q_key = re.sub(r"[^a-z0-9]+", " ", q.lower()).strip()
            if q_key in seen_faqs:
                continue
            seen_faqs.add(q_key)
            slug = str(faq.get("slug") or faq.get("_id"))
            raw_text = clean_text(f"Q: {q} A: {a}")
            pieces = chunk_text(raw_text, chunk_size=chunk_size, overlap=overlap)
            for idx, piece in enumerate(pieces):
                meta = {
                    "source_id": f"mongo_faq_{slug}",
                    "source_name": "Instructor Viva FAQ",
                    "source_type": "faq_record",
                    "file": "mongodb:faqs",
                    "origin": "mongodb",
                    "chunk_index": idx,
                }
                records.append({"id": f"mongo_faq_{slug}_c{idx}", "text": piece, "metadata": meta})
                counts["faq_record"] = counts.get("faq_record", 0) + 1
            faq_count += 1

        return records, counts, {"status": "connected", "experiments": exp_count, "faqs": faq_count}
    except Exception as exc:
        return [], {}, {"status": "unreachable", "experiments": 0, "faqs": 0, "error": str(exc)}
    finally:
        if client is not None:
            try:
                client.close()
            except Exception:
                pass


def load_and_chunk_sources(
    data_dir: Path | None = None,
    *,
    chunk_size: int = DEFAULT_CHUNK_SIZE,
    overlap: int = DEFAULT_CHUNK_OVERLAP,
) -> tuple[list[dict[str, Any]], dict[str, int]]:
    base = data_dir or resolve_data_dir()
    records: list[dict[str, Any]] = []
    counts_by_type: dict[str, int] = {}

    for fname in SOURCE_FILES:
        fpath = base / fname
        if not fpath.exists():
            continue
        items = json.loads(fpath.read_text(encoding="utf-8"))
        for item in items:
            stype = item.get("source_type", "general")
            raw_text = clean_text(item.get("text", ""))
            # Keep datasheet table rows intact so component specs are never split mid-row
            if stype == "datasheet_table":
                pieces = [raw_text]
            else:
                pieces = chunk_text(raw_text, chunk_size=chunk_size, overlap=overlap)

            for idx, piece in enumerate(pieces):
                chunk_id = f"{item['source_id']}_c{idx}"
                meta = {
                    "source_id": str(item["source_id"]),
                    "source_name": str(item.get("source_name", fname)),
                    "source_type": str(stype),
                    "file": fname,
                    "chunk_index": idx,
                }
                if "page" in item:
                    meta["page"] = int(item["page"])
                if "section" in item:
                    meta["section"] = str(item["section"])
                if "row" in item:
                    meta["row"] = int(item["row"])
                if "experiment" in item:
                    meta["experiment"] = str(item["experiment"])
                if "component" in item:
                    meta["component"] = str(item["component"])
                if "topic" in item:
                    meta["topic"] = str(item["topic"])

                records.append({"id": chunk_id, "text": piece, "metadata": meta})
                counts_by_type[stype] = counts_by_type.get(stype, 0) + 1

    return records, counts_by_type


def _extractive_grounded_answer(question: str, chunks: list[dict[str, Any]]) -> str:
    """Strictly grounded fallback synthesis using verbatim sentences from retrieved chunks."""
    if not chunks:
        return "I could not find relevant information in the lab manuals, datasheets, FAQs, or course guides."

    q_words = set(re.findall(r"[a-z0-9_]+", question.lower())) - {
        "what", "is", "the", "a", "an", "in", "of", "for", "to", "how", "why", "do", "does", "you", "and", "or", "on", "with", "are", "be", "can",
    }
    scored_sents: list[tuple[float, str, str]] = []
    for ch in chunks:
        cite = ch["citation"]
        sents = re.split(r"(?<=[.!?])\s+", ch["text"])
        for s in sents:
            s_clean = s.strip()
            if len(s_clean) < 16:
                continue
            s_words = set(re.findall(r"[a-z0-9_]+", s_clean.lower()))
            overlap = len(q_words & s_words)
            # Combine lexical overlap with vector similarity rank score
            score = overlap * 1.4 + float(ch.get("score", 0.0)) * 2.0
            scored_sents.append((score, s_clean, cite))

    scored_sents.sort(key=lambda x: x[0], reverse=True)
    chosen: list[str] = []
    seen_texts: set[str] = set()
    for _sc, sent, cite in scored_sents:
        key = sent.lower()[:80]
        if key in seen_texts:
            continue
        seen_texts.add(key)
        chosen.append(f"{sent} {cite}")
        if len(chosen) >= 3:
            break

    if not chosen:
        top = chunks[0]
        return f"{top['text']} {top['citation']}"
    return " ".join(chosen)


def _gemini_grounded_answer(question: str, chunks: list[dict[str, Any]]) -> str | None:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key or api_key == "your-gemini-api-key-here":
        return None
    try:
        from google import genai
        from google.genai import types

        context_block = "\n\n".join(
            f"Source {i + 1} {ch['citation']}:\n{ch['text']}" for i, ch in enumerate(chunks)
        )
        prompt = (
            "You are an Electronics Lab Viva assistant. Answer the question using ONLY the retrieved "
            "sources below. Do not add facts outside the sources. Include inline citations exactly as "
            "shown in brackets (e.g., [Datasheet_1N4007_Diode_Table, row 1]). If the sources do not "
            "contain the answer, say so explicitly.\n\n"
            f"Retrieved Sources:\n{context_block}\n\n"
            f"Question: {question}\n\n"
            "Grounded Answer:"
        )
        client = genai.Client(api_key=api_key)
        model_name = os.getenv("GEMINI_MODEL_TEXT", "gemini-3.5-flash-lite")
        resp = client.models.generate_content(
            model=model_name,
            contents=[prompt],
            config=types.GenerateContentConfig(temperature=0.1),
        )
        text = (resp.text or "").strip()
        return text if text else None
    except Exception:
        return None


class LabRAGPipeline:
    def __init__(self, *, persist_path: str | None = None, embed_model: str = DEFAULT_EMBED_MODEL):
        self.persist_path = persist_path
        self.embed_model_name = embed_model
        self.embedder: SentenceTransformer | None = None
        self.client: chromadb.ClientAPI | None = None
        self.collection = None
        self.counts_by_type: dict[str, int] = {}
        self.total_chunks: int = 0
        self.chunk_size: int = DEFAULT_CHUNK_SIZE
        self.chunk_overlap: int = DEFAULT_CHUNK_OVERLAP
        self.ready = False

    def connect(self) -> None:
        if self.embedder is None:
            self.embedder = SentenceTransformer(self.embed_model_name)

        if self.persist_path:
            Path(self.persist_path).mkdir(parents=True, exist_ok=True)
            self.client = chromadb.PersistentClient(path=self.persist_path)
        elif os.getenv("CHROMA_MODE", "local").lower() == "http":
            host = os.getenv("CHROMA_HOST", "127.0.0.1")
            port = int(os.getenv("CHROMA_PORT", "8000"))
            self.client = chromadb.HttpClient(host=host, port=port)
        else:
            default_local = Path(__file__).resolve().parents[1] / "artifacts" / "chroma_db"
            local_dir = Path(os.getenv("CHROMA_PERSIST_DIR", str(default_local)))
            local_dir.mkdir(parents=True, exist_ok=True)
            self.client = chromadb.PersistentClient(path=str(local_dir))

        self.collection = self.client.get_or_create_collection(
            name=COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"},
        )
        existing_count = self.collection.count()
        if existing_count == 0:
            self.ingest()
        else:
            self.total_chunks = existing_count
            self._refresh_counts()
            self.ready = True

    def _refresh_counts(self) -> None:
        if not self.collection:
            return
        all_meta = self.collection.get(include=["metadatas"]).get("metadatas") or []
        counts: dict[str, int] = {}
        for m in all_meta:
            st = (m or {}).get("source_type", "general")
            counts[st] = counts.get(st, 0) + 1
        self.counts_by_type = counts
        self.total_chunks = len(all_meta)

    def ingest(
        self,
        *,
        data_dir: Path | None = None,
        chunk_size: int = DEFAULT_CHUNK_SIZE,
        overlap: int = DEFAULT_CHUNK_OVERLAP,
        include_mongodb: bool = True,
    ) -> dict[str, Any]:
        if self.embedder is None:
            self.embedder = SentenceTransformer(self.embed_model_name)
        if self.client is None:
            raise RuntimeError("ChromaDB client is not connected.")

        try:
            self.client.delete_collection(COLLECTION_NAME)
        except Exception:
            pass
        self.collection = self.client.create_collection(
            name=COLLECTION_NAME,
            metadata={"hnsw:space": "cosine"},
        )

        self.chunk_size = chunk_size
        self.chunk_overlap = overlap
        records, counts = load_and_chunk_sources(data_dir, chunk_size=chunk_size, overlap=overlap)

        mongo_synced: dict[str, Any] = {"status": "disabled", "experiments": 0, "faqs": 0}
        if include_mongodb:
            existing_faq_keys: set[str] = set()
            for r in records:
                if (r.get("metadata") or {}).get("source_type") == "faq_record":
                    text_low = r["text"].lower()
                    q_part = text_low.split("a:", 1)[0].replace("q:", "").strip()
                    existing_faq_keys.add(re.sub(r"[^a-z0-9]+", " ", q_part).strip())
            m_records, m_counts, mongo_synced = load_mongo_lab_docs(
                chunk_size=chunk_size,
                overlap=overlap,
                existing_faq_texts=existing_faq_keys,
            )
            records.extend(m_records)
            for k, v in m_counts.items():
                counts[k] = counts.get(k, 0) + v

        texts = [r["text"] for r in records]
        embeddings = self.embedder.encode(texts, normalize_embeddings=True).tolist()

        self.collection.add(
            ids=[r["id"] for r in records],
            documents=texts,
            embeddings=embeddings,
            metadatas=[r["metadata"] for r in records],
        )
        self.counts_by_type = counts
        self.total_chunks = len(records)
        self.ready = True
        return {
            "status": "ingested",
            "collection": COLLECTION_NAME,
            "total_chunks": len(records),
            "counts_by_source_type": counts,
            "mongo_synced": mongo_synced,
            "chunk_size": chunk_size,
            "chunk_overlap": overlap,
            "embed_model": self.embed_model_name,
        }

    def retrieve(self, question: str, *, top_k: int = 5) -> list[dict[str, Any]]:
        if not self.ready or not self.collection or not self.embedder:
            raise RuntimeError("RAG pipeline is not initialized.")
        q_emb = self.embedder.encode([question], normalize_embeddings=True).tolist()
        res = self.collection.query(
            query_embeddings=q_emb,
            n_results=min(max(top_k, 1), max(self.total_chunks, 1)),
            include=["documents", "metadatas", "distances"],
        )
        docs = res.get("documents", [[]])[0]
        metas = res.get("metadatas", [[]])[0]
        dists = res.get("distances", [[]])[0]
        chunks = []
        for doc, meta, dist in zip(docs, metas, dists):
            similarity = round(max(0.0, 1.0 - float(dist)), 4)
            chunks.append(
                {
                    "text": doc,
                    "source_id": meta.get("source_id", ""),
                    "source_name": meta.get("source_name", ""),
                    "source_type": meta.get("source_type", ""),
                    "citation": format_citation(meta),
                    "metadata": meta,
                    "score": similarity,
                }
            )
        return chunks

    def answer(self, question: str, *, top_k: int = 5, use_llm: bool = True) -> dict[str, Any]:
        chunks = self.retrieve(question, top_k=top_k)
        llm_answer = _gemini_grounded_answer(question, chunks) if use_llm else None
        if llm_answer:
            mode = "gemini_grounded"
            final_answer = llm_answer
        else:
            mode = "extractive_grounded"
            final_answer = _extractive_grounded_answer(question, chunks)

        citations = []
        seen = set()
        for ch in chunks:
            if ch["citation"] not in seen:
                seen.add(ch["citation"])
                citations.append(ch["citation"])

        return {
            "question": question,
            "answer": final_answer,
            "citations": citations,
            "retrieved_chunks": chunks,
            "top_k": top_k,
            "generator_mode": mode,
        }
