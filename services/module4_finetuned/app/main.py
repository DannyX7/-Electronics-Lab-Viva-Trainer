from fastapi import Depends, FastAPI
from dotenv import load_dotenv

load_dotenv()

from shared.auth_dep import require_roles
from shared.error_handlers import register_json_error_handlers
from shared.schemas import HealthResponse, UserContext

app = FastAPI(title="VoltViva Module 4 — Offline Fine-Tuned LLM (Day 4)", version="0.1.0")
register_json_error_handlers(app)


@app.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(
        status="ok",
        service="module4-service",
        details={"stage": "day4_scheduled", "offline_mode": True},
    )


@app.get("/status")
def status_info(_user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"]))):
    return {
        "module": "module4_finetuned",
        "implemented": False,
        "scheduled": "Day 4",
        "planned_model": "Qwen/Qwen2.5-0.5B-Instruct or 1.5B-Instruct with LoRA/QLoRA",
    }
