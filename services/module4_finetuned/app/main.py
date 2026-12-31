"""Module 4: FastAPI service for offline open-source model + LoRA fine-tuned viva feedback."""

from __future__ import annotations

import json
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

import torch
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

load_dotenv(Path(__file__).resolve().parents[3] / ".env")
load_dotenv()

from app.lora_utils import apply_lora_adapter_json
from shared.auth_dep import require_roles
from shared.error_handlers import register_json_error_handlers
from shared.schemas import HealthResponse, UserContext

ARTIFACTS_DIR = Path(os.getenv("MODULE4_ARTIFACTS_DIR", Path(__file__).resolve().parents[1] / "artifacts"))
BASE_MODEL_NAME = os.getenv("OFFLINE_BASE_MODEL", "google/flan-t5-small")


class OfflineFeedbackRuntime:
    def __init__(self):
        self.tokenizer = None
        self.base_model = None
        self.finetuned_model = None
        self.adapter_meta = None
        self.loaded = False

    def load(self) -> None:
        from transformers import AutoModelForSeq2SeqLM, AutoTokenizer

        offline = os.getenv("TRANSFORMERS_OFFLINE", "1") == "1"
        allow_download = os.getenv("ALLOW_BASE_DOWNLOAD", "0") == "1"
        adapter_path = ARTIFACTS_DIR / "lora_adapter.json"
        if not adapter_path.exists():
            self.loaded = False
            return

        try:
            self.tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL_NAME, local_files_only=offline)
            self.base_model = AutoModelForSeq2SeqLM.from_pretrained(BASE_MODEL_NAME, local_files_only=offline)
            tuned_base = AutoModelForSeq2SeqLM.from_pretrained(BASE_MODEL_NAME, local_files_only=offline)
        except OSError:
            if not allow_download:
                raise
            # One-time download onto local cache when explicitly enabled via ALLOW_BASE_DOWNLOAD=1
            self.tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL_NAME)
            self.base_model = AutoModelForSeq2SeqLM.from_pretrained(BASE_MODEL_NAME)
            tuned_base = AutoModelForSeq2SeqLM.from_pretrained(BASE_MODEL_NAME)

        self.base_model.eval()
        self.finetuned_model, self.adapter_meta = apply_lora_adapter_json(tuned_base, adapter_path)
        self.loaded = True

    @torch.no_grad()
    def _generate(self, model, prompt: str, max_new_tokens: int = 88) -> str:
        inputs = self.tokenizer(prompt, return_tensors="pt", truncation=True, max_length=128)
        out_ids = model.generate(
            **inputs,
            max_new_tokens=max_new_tokens,
            num_beams=2,
            early_stopping=True,
            no_repeat_ngram_size=3,
        )
        return self.tokenizer.decode(out_ids[0], skip_special_tokens=True).strip()

    def feedback(self, experiment: str, question: str, student_answer: str, mode: str) -> dict:
        prompt = f"Evaluate viva answer. Lab: {experiment}. Q: {question} Student: {student_answer}"
        result = {
            "prompt": prompt,
            "mode": mode,
            "offline": True,
            "base_model": BASE_MODEL_NAME,
        }
        if mode in ("base", "compare"):
            result["base_output"] = self._generate(self.base_model, prompt)
        if mode in ("finetuned", "compare"):
            result["finetuned_output"] = self._generate(self.finetuned_model, prompt)
        return result


runtime = OfflineFeedbackRuntime()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        runtime.load()
    except Exception:
        runtime.loaded = False
    yield


app = FastAPI(title="VoltViva Module 4 — Offline Fine-Tuned LLM Service", version="1.0.0", lifespan=lifespan)
register_json_error_handlers(app)

cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class FeedbackRequest(BaseModel):
    experiment: str = Field(default="LAB-05 LM741 Op-Amp", min_length=2, max_length=200)
    question: str = Field(min_length=4, max_length=500)
    student_answer: str = Field(min_length=2, max_length=1000)
    mode: Literal["compare", "finetuned", "base"] = "compare"


@app.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(
        status="ok" if runtime.loaded else "degraded",
        service="module4-service",
        details={
            "offline_mode": os.getenv("TRANSFORMERS_OFFLINE", "1") == "1",
            "base_model": BASE_MODEL_NAME,
            "adapter_loaded": runtime.loaded,
            "trainable_lora_params": (runtime.adapter_meta or {}).get("trainable_lora_params", 0),
        },
    )


@app.post("/feedback")
def get_feedback(
    payload: FeedbackRequest,
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    if not runtime.loaded:
        raise HTTPException(
            status_code=503,
            detail="Offline model or LoRA adapter is not loaded. Ensure base model is cached locally.",
        )
    return runtime.feedback(
        experiment=payload.experiment,
        question=payload.question,
        student_answer=payload.student_answer,
        mode=payload.mode,
    )


@app.get("/report")
def report(_user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"]))):
    report_path = ARTIFACTS_DIR / "report.json"
    if not report_path.exists():
        raise HTTPException(status_code=404, detail="Module 4 evaluation report not generated yet.")
    return json.loads(report_path.read_text(encoding="utf-8"))


@app.get("/plots/{filename}")
def get_plot(filename: str):
    allowed = {"module4_training_loss.png", "module4_comparison.png"}
    if filename not in allowed:
        raise HTTPException(status_code=404, detail="Requested plot does not exist.")
    target = ARTIFACTS_DIR / filename
    if not target.exists():
        raise HTTPException(status_code=404, detail="Plot file not generated yet.")
    return FileResponse(target, media_type="image/png")
