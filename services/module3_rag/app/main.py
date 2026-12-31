import json
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

load_dotenv(Path(__file__).resolve().parents[3] / ".env")
load_dotenv()

from app.pipeline import DEFAULT_CHUNK_OVERLAP, DEFAULT_CHUNK_SIZE, LabRAGPipeline, resolve_data_dir
from shared.auth_dep import require_roles
from shared.error_handlers import register_json_error_handlers
from shared.schemas import HealthResponse, UserContext

ARTIFACTS_DIR = Path(os.getenv("MODULE3_ARTIFACTS_DIR", Path(__file__).resolve().parents[1] / "artifacts"))
rag = LabRAGPipeline()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        rag.connect()
    except Exception:
        rag.ready = False
    yield


app = FastAPI(title="VoltViva Module 3 — Lab Manual RAG Service", version="1.0.0", lifespan=lifespan)
register_json_error_handlers(app)

cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class QueryRequest(BaseModel):
    question: str = Field(min_length=4, max_length=1000)
    top_k: int = Field(default=5, ge=1, le=10)
    use_llm: bool = Field(default=True)


class IngestRequest(BaseModel):
    chunk_size: int = Field(default=DEFAULT_CHUNK_SIZE, ge=200, le=1500)
    chunk_overlap: int = Field(default=DEFAULT_CHUNK_OVERLAP, ge=0, le=400)
    include_mongodb: bool = Field(default=True)


@app.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(
        status="ok" if rag.ready else "degraded",
        service="module3-service",
        details={
            "vector_store": "chromadb",
            "embed_model": rag.embed_model_name,
            "total_chunks": rag.total_chunks,
            "sources": rag.counts_by_type,
        },
    )


@app.get("/sources")
def sources(_user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"]))):
    return {
        "data_dir": str(resolve_data_dir()),
        "total_chunks": rag.total_chunks,
        "counts_by_source_type": rag.counts_by_type,
        "chunk_size": rag.chunk_size,
        "chunk_overlap": rag.chunk_overlap,
        "embed_model": rag.embed_model_name,
    }


@app.post("/query")
def query_rag(
    payload: QueryRequest,
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    if not rag.ready:
        try:
            rag.connect()
        except Exception as exc:
            raise HTTPException(status_code=503, detail=f"ChromaDB vector store is not reachable: {exc}")
    return rag.answer(payload.question, top_k=payload.top_k, use_llm=payload.use_llm)


@app.post("/ingest")
def reingest(
    payload: IngestRequest,
    _user: UserContext = Depends(require_roles(["lab_instructor", "admin"])),
):
    try:
        if rag.client is None:
            rag.connect()
        return rag.ingest(
            chunk_size=payload.chunk_size,
            overlap=payload.chunk_overlap,
            include_mongodb=payload.include_mongodb,
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {exc}")


@app.get("/report")
def report(_user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"]))):
    report_path = ARTIFACTS_DIR / "eval_report.json"
    if not report_path.exists():
        raise HTTPException(status_code=404, detail="Module 3 evaluation report not generated yet.")
    return json.loads(report_path.read_text(encoding="utf-8"))


@app.get("/plots/{filename}")
def get_plot(filename: str):
    if filename != "module3_eval.png":
        raise HTTPException(status_code=404, detail="Requested plot does not exist.")
    target = ARTIFACTS_DIR / filename
    if not target.exists():
        raise HTTPException(status_code=404, detail="Plot file not generated yet.")
    return FileResponse(target, media_type="image/png")
