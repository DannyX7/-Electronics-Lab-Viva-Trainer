from fastapi import Depends, FastAPI
from dotenv import load_dotenv

load_dotenv()

from shared.auth_dep import require_roles
from shared.error_handlers import register_json_error_handlers
from shared.schemas import HealthResponse, UserContext

app = FastAPI(title="VoltViva Module 3 — Lab Manual RAG (Day 3)", version="0.1.0")
register_json_error_handlers(app)


@app.get("/health", response_model=HealthResponse)
def health():
    return HealthResponse(
        status="ok",
        service="module3-service",
        details={"stage": "day3_scheduled", "vector_store": "chromadb"},
    )


@app.get("/status")
def status_info(_user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"]))):
    return {
        "module": "module3_rag",
        "implemented": False,
        "scheduled": "Day 3",
        "planned_sources": ["PDF lab manuals", "CSV component datasheets", "JSON FAQs", "TXT/HTML guides"],
    }
