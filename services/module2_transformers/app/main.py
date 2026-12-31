import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

load_dotenv(Path(__file__).resolve().parents[3] / ".env")
load_dotenv()

from app.inference import ARTIFACTS_DIR, Module2Runtime
from shared.auth_dep import require_roles
from shared.error_handlers import register_json_error_handlers
from shared.schemas import HealthResponse, UserContext

runtime = Module2Runtime()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    runtime.load()
    yield


app = FastAPI(title="VoltViva Module 2 — Custom Transformers Service", version="1.0.0", lifespan=lifespan)
register_json_error_handlers(app)

cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


TopicLiteral = Literal["Ohm's Law", "Diodes", "Filters", "BJT Amplifiers", "Op-Amps", "Measurements"]


class ClassifyRequest(BaseModel):
    question: str = Field(min_length=4, max_length=500)


class GenerateRequest(BaseModel):
    topic: TopicLiteral
    temperature: float = Field(default=0.7, ge=0.05, le=2.0)
    top_k: int = Field(default=20, ge=1, le=100)
    top_p: float = Field(default=0.9, ge=0.1, le=1.0)
    max_new_tokens: int = Field(default=26, ge=8, le=40)
    seed: Optional[int] = None


class SummarizeRequest(BaseModel):
    procedure: str = Field(min_length=20, max_length=2500)
    max_new_tokens: int = Field(default=44, ge=10, le=64)


@app.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(
        status="ok" if runtime.loaded else "degraded",
        service="module2-service",
        details={
            "checkpoints_loaded": runtime.loaded,
            "vocab_size": len(runtime.tokenizer) if runtime.tokenizer else 0,
        },
    )


@app.post("/classify")
def classify(
    payload: ClassifyRequest,
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    if not runtime.loaded:
        raise HTTPException(status_code=503, detail="Module 2 checkpoints are not trained/loaded yet.")
    return runtime.classify(payload.question)


@app.post("/generate")
def generate(
    payload: GenerateRequest,
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    if not runtime.loaded:
        raise HTTPException(status_code=503, detail="Module 2 checkpoints are not trained/loaded yet.")
    return runtime.generate(
        payload.topic,
        temperature=payload.temperature,
        top_k=payload.top_k,
        top_p=payload.top_p,
        max_new_tokens=payload.max_new_tokens,
        seed=payload.seed,
    )


@app.post("/summarize")
def summarize(
    payload: SummarizeRequest,
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    if not runtime.loaded:
        raise HTTPException(status_code=503, detail="Module 2 checkpoints are not trained/loaded yet.")
    return runtime.summarize(payload.procedure, max_new_tokens=payload.max_new_tokens)


@app.get("/report")
def report(
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    if not runtime.metrics:
        raise HTTPException(status_code=404, detail="Module 2 training report metrics.json not found.")
    return runtime.metrics


@app.get("/plots/{filename}")
def get_plot(filename: str):
    allowed = {"encoder_loss.png", "encoder_cm.png", "decoder_loss.png", "seq2seq_loss.png"}
    if filename not in allowed:
        raise HTTPException(status_code=404, detail="Requested plot does not exist.")
    target = Path(ARTIFACTS_DIR) / filename
    if not target.exists():
        raise HTTPException(status_code=404, detail="Plot file not generated yet.")
    return FileResponse(target, media_type="image/png")
