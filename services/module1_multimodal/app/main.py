import os
from datetime import datetime, timezone
from typing import Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pymongo import MongoClient

from pathlib import Path
load_dotenv(Path(__file__).resolve().parents[3] / ".env")
load_dotenv()

from app.providers import (
    analyze_audio_answer,
    analyze_circuit_image,
    analyze_text_question,
    analyze_video_demo,
)
from app.schemas import (
    AudioVivaResponse,
    ImageCircuitResponse,
    TextQuestionRequest,
    TextQuestionResponse,
    VideoDemoResponse,
)
from shared.auth_dep import require_roles
from shared.error_handlers import register_json_error_handlers
from shared.schemas import HealthResponse, UserContext

MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/voltviva")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "voltviva")

ALLOWED_AUDIO = {"audio/wav", "audio/x-wav", "audio/mpeg", "audio/mp3", "audio/webm", "audio/ogg", "audio/mp4"}
ALLOWED_VIDEO = {"video/mp4", "video/webm", "video/quicktime", "video/mpeg"}
ALLOWED_IMAGE = {"image/jpeg", "image/jpg", "image/png", "image/webp"}
MAX_AUDIO_BYTES = 15 * 1024 * 1024
MAX_VIDEO_BYTES = 40 * 1024 * 1024
MAX_IMAGE_BYTES = 10 * 1024 * 1024

app = FastAPI(title="VoltViva Module 1 — Multimodal AI Service", version="1.0.0")
register_json_error_handlers(app)

cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _save_audio_score(user: UserContext, experiment_title: str, result: AudioVivaResponse) -> None:
    try:
        client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=2000)
        db = client[MONGO_DB_NAME]
        db.scores.insert_one(
            {
                "student_id": user.user_id,
                "student_email": user.email,
                "student_name": user.full_name,
                "experiment_slug": experiment_title.lower().replace(" ", "-")[:60],
                "experiment_title": experiment_title,
                "module": "module1_audio",
                "score": float(result.accuracy_score),
                "max_score": 100.0,
                "gaps": result.gaps,
                "created_at": datetime.now(timezone.utc),
            }
        )
        client.close()
    except Exception:
        # Score persistence must not break the validated JSON API response
        pass


@app.get("/health", response_model=HealthResponse)
def health():
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    configured = bool(api_key and api_key != "your-gemini-api-key-here")
    return HealthResponse(
        status="ok",
        service="module1-service",
        details={
            "provider": "gemini",
            "model": os.getenv("GEMINI_MODEL_MULTIMODAL", "gemini-3.5-flash-lite"),
            "api_key_configured": configured,
        },
    )


@app.post("/text", response_model=TextQuestionResponse)
def text_endpoint(
    payload: TextQuestionRequest,
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    return analyze_text_question(
        question=payload.question,
        experiment_title=payload.experiment_title,
        response_model=TextQuestionResponse,
    )


@app.post("/audio", response_model=AudioVivaResponse)
async def audio_endpoint(
    file: UploadFile = File(...),
    question: str = Form(..., min_length=4, max_length=1000),
    experiment_title: str = Form(default="General Electronics Viva"),
    expected_answer: Optional[str] = Form(default=None),
    user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    mime = (file.content_type or "").lower()
    if mime not in ALLOWED_AUDIO:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported audio type '{mime}'. Allowed: {sorted(ALLOWED_AUDIO)}",
        )
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded audio file is empty.")
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="Audio file exceeds 15 MB limit.")

    result = analyze_audio_answer(
        audio_bytes=data,
        mime_type=mime,
        question=question,
        expected_answer=expected_answer,
        response_model=AudioVivaResponse,
    )
    _save_audio_score(user, experiment_title, result)
    return result


@app.post("/video", response_model=VideoDemoResponse)
async def video_endpoint(
    file: UploadFile = File(...),
    experiment_title: Optional[str] = Form(default=None),
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    mime = (file.content_type or "").lower()
    if mime not in ALLOWED_VIDEO:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported video type '{mime}'. Allowed: {sorted(ALLOWED_VIDEO)}",
        )
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded video file is empty.")
    if len(data) > MAX_VIDEO_BYTES:
        raise HTTPException(status_code=413, detail="Video file exceeds 40 MB limit.")

    return analyze_video_demo(
        video_bytes=data,
        mime_type=mime,
        experiment_title=experiment_title,
        response_model=VideoDemoResponse,
    )


@app.post("/image", response_model=ImageCircuitResponse)
async def image_endpoint(
    file: UploadFile = File(...),
    experiment_title: Optional[str] = Form(default=None),
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
):
    mime = (file.content_type or "").lower()
    if mime not in ALLOWED_IMAGE:
        raise HTTPException(
            status_code=415,
            detail=f"Unsupported image type '{mime}'. Allowed: {sorted(ALLOWED_IMAGE)}",
        )
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(status_code=413, detail="Image file exceeds 10 MB limit.")

    return analyze_circuit_image(
        image_bytes=data,
        mime_type=mime,
        experiment_title=experiment_title,
        response_model=ImageCircuitResponse,
    )
