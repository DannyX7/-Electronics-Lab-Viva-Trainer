import hmac
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from typing import Literal, Optional

import jwt
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, EmailStr, Field
from pymongo import MongoClient
from pymongo.database import Database
from bson import ObjectId

from pathlib import Path
load_dotenv(Path(__file__).resolve().parents[3] / ".env")
load_dotenv()

from app.security import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.seed import seed_database
from shared.auth_dep import get_current_user, require_roles
from shared.error_handlers import register_json_error_handlers
from shared.schemas import HealthResponse, UserContext

MONGO_URI = os.getenv("MONGO_URI", "mongodb://127.0.0.1:27017/voltviva")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "voltviva")

mongo_client: Optional[MongoClient] = None
db: Optional[Database] = None


def get_db() -> Database:
    if db is None:
        raise HTTPException(status_code=503, detail="Database is not initialized.")
    return db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global mongo_client, db
    mongo_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    db = mongo_client[MONGO_DB_NAME]
    seed_database(db)
    yield
    if mongo_client:
        mongo_client.close()


app = FastAPI(
    title="VoltViva Auth & Lab Core Service",
    version="1.0.0",
    lifespan=lifespan,
)
register_json_error_handlers(app)

cors_origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class RegisterRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=8, max_length=128)
    role: Literal["student", "lab_instructor"] = "student"
    invite_code: Optional[str] = Field(default=None, max_length=128)


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class RefreshRequest(BaseModel):
    refresh_token: str


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in_seconds: int = ACCESS_TOKEN_EXPIRE_MINUTES * 60
    user: UserContext


class ScoreCreateRequest(BaseModel):
    student_id: Optional[str] = None
    experiment_slug: str
    experiment_title: str
    module: str = "module1_audio"
    score: float = Field(ge=0, le=100)
    max_score: float = Field(default=100.0, gt=0)
    gaps: list[str] = Field(default_factory=list)


@app.get("/health", response_model=HealthResponse)
def health():
    mongo_ok = False
    try:
        if mongo_client:
            mongo_client.admin.command("ping")
            mongo_ok = True
    except Exception:
        mongo_ok = False
    return HealthResponse(
        status="ok" if mongo_ok else "degraded",
        service="auth-service",
        details={"mongodb": "connected" if mongo_ok else "unreachable"},
    )


@app.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, database: Database = Depends(get_db)):
    if payload.role == "lab_instructor":
        expected_code = os.getenv("INSTRUCTOR_INVITE_CODE", "VOLTVIVA-FACULTY").strip()
        provided_code = (payload.invite_code or "").strip()
        if not expected_code or not hmac.compare_digest(provided_code, expected_code):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Valid faculty invite code is required to register as a Lab Instructor.",
            )
    if database.users.find_one({"email": payload.email.lower()}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )
    now = datetime.now(timezone.utc)
    doc = {
        "email": payload.email.lower(),
        "full_name": payload.full_name.strip(),
        "role": payload.role,
        "password_hash": hash_password(payload.password),
        "created_at": now,
    }
    inserted = database.users.insert_one(doc)
    user_id = str(inserted.inserted_id)

    access_token = create_access_token(
        user_id=user_id, email=doc["email"], full_name=doc["full_name"], role=doc["role"]
    )
    refresh_token, token_hash, expires_at = create_refresh_token(user_id=user_id)
    database.refresh_tokens.insert_one(
        {"user_id": user_id, "token_hash": token_hash, "expires_at": expires_at, "revoked": False}
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserContext(
            user_id=user_id,
            email=doc["email"],
            full_name=doc["full_name"],
            role=doc["role"],
        ),
    )


@app.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, database: Database = Depends(get_db)):
    user_doc = database.users.find_one({"email": payload.email.lower()})
    if not user_doc or not verify_password(payload.password, user_doc["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    user_id = str(user_doc["_id"])
    access_token = create_access_token(
        user_id=user_id,
        email=user_doc["email"],
        full_name=user_doc["full_name"],
        role=user_doc["role"],
    )
    refresh_token, token_hash, expires_at = create_refresh_token(user_id=user_id)
    database.refresh_tokens.insert_one(
        {"user_id": user_id, "token_hash": token_hash, "expires_at": expires_at, "revoked": False}
    )

    return TokenResponse(
        access_token=access_token,
        refresh_token=refresh_token,
        user=UserContext(
            user_id=user_id,
            email=user_doc["email"],
            full_name=user_doc["full_name"],
            role=user_doc["role"],
        ),
    )


@app.post("/refresh", response_model=TokenResponse)
def refresh_tokens(payload: RefreshRequest, database: Database = Depends(get_db)):
    try:
        decoded = decode_refresh_token(payload.refresh_token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token has expired. Please sign in again.")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token.")

    old_hash = hash_refresh_token(payload.refresh_token)
    stored = database.refresh_tokens.find_one({"token_hash": old_hash, "revoked": False})
    if not stored:
        raise HTTPException(status_code=401, detail="Refresh token has been revoked or rotated.")

    user_doc = database.users.find_one({"_id": ObjectId(decoded["sub"])})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User account no longer exists.")

    # Rotate refresh token
    database.refresh_tokens.update_one({"_id": stored["_id"]}, {"$set": {"revoked": True}})

    user_id = str(user_doc["_id"])
    new_access = create_access_token(
        user_id=user_id,
        email=user_doc["email"],
        full_name=user_doc["full_name"],
        role=user_doc["role"],
    )
    new_refresh, new_hash, expires_at = create_refresh_token(user_id=user_id)
    database.refresh_tokens.insert_one(
        {"user_id": user_id, "token_hash": new_hash, "expires_at": expires_at, "revoked": False}
    )

    return TokenResponse(
        access_token=new_access,
        refresh_token=new_refresh,
        user=UserContext(
            user_id=user_id,
            email=user_doc["email"],
            full_name=user_doc["full_name"],
            role=user_doc["role"],
        ),
    )


@app.post("/logout")
def logout(payload: RefreshRequest, database: Database = Depends(get_db)):
    database.refresh_tokens.update_one(
        {"token_hash": hash_refresh_token(payload.refresh_token)},
        {"$set": {"revoked": True}},
    )
    return {"status": "ok", "message": "Signed out and refresh token revoked."}


@app.get("/me", response_model=UserContext)
def get_me(current_user: UserContext = Depends(get_current_user)):
    return current_user


@app.get("/experiments")
def list_experiments(
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    docs = list(database.experiments.find({}, {"_id": 0}).sort("code", 1))
    return {"experiments": docs, "count": len(docs)}


@app.get("/scores")
def list_scores(
    current_user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    """Privacy rule: students see ONLY their own scores; instructors/admins see all scores."""
    query = {} if current_user.role in ("lab_instructor", "admin") else {"student_id": current_user.user_id}
    docs = []
    for doc in database.scores.find(query).sort("created_at", -1):
        doc["id"] = str(doc.pop("_id"))
        if isinstance(doc.get("created_at"), datetime):
            doc["created_at"] = doc["created_at"].isoformat()
        docs.append(doc)
    return {"scores": docs, "scope": "all" if not query else "self", "count": len(docs)}


@app.get("/scores/{student_id}")
def list_student_scores(
    student_id: str,
    current_user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    """Explicitly enforce student score privacy with HTTP 403."""
    if current_user.role == "student" and current_user.user_id != student_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Scores are private. Students may only access their own viva records.",
        )
    docs = []
    for doc in database.scores.find({"student_id": student_id}).sort("created_at", -1):
        doc["id"] = str(doc.pop("_id"))
        if isinstance(doc.get("created_at"), datetime):
            doc["created_at"] = doc["created_at"].isoformat()
        docs.append(doc)
    return {"scores": docs, "student_id": student_id, "count": len(docs)}


@app.post("/scores", status_code=status.HTTP_201_CREATED)
def record_score(
    payload: ScoreCreateRequest,
    current_user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    target_id = current_user.user_id
    target_email = current_user.email
    target_name = current_user.full_name
    if payload.student_id and current_user.role in ("lab_instructor", "admin"):
        try:
            stu = database.users.find_one({"_id": ObjectId(payload.student_id)})
        except Exception:
            stu = None
        if not stu:
            raise HTTPException(status_code=404, detail="Target student account not found.")
        target_id = str(stu["_id"])
        target_email = stu["email"]
        target_name = stu["full_name"]

    doc = {
        "student_id": target_id,
        "student_email": target_email,
        "student_name": target_name,
        "experiment_slug": payload.experiment_slug,
        "experiment_title": payload.experiment_title,
        "module": payload.module,
        "score": payload.score,
        "max_score": payload.max_score,
        "gaps": payload.gaps,
        "graded_by": current_user.email if current_user.role in ("lab_instructor", "admin") else "self_practice",
        "created_at": datetime.now(timezone.utc),
    }
    res = database.scores.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    doc["created_at"] = doc["created_at"].isoformat()
    return doc


class ScoreUpdateRequest(BaseModel):
    score: Optional[float] = Field(default=None, ge=0, le=100)
    gaps: Optional[list[str]] = None


class ExperimentCreateRequest(BaseModel):
    code: str = Field(min_length=2, max_length=20)
    title: str = Field(min_length=4, max_length=160)
    topic: str = Field(min_length=2, max_length=60)
    difficulty: Literal["Foundational", "Intermediate", "Advanced"] = "Intermediate"
    duration_minutes: int = Field(default=60, ge=15, le=240)
    summary: str = Field(min_length=10, max_length=600)
    key_formula: str = Field(min_length=2, max_length=200)
    components: list[str] = Field(default_factory=list)
    objectives: list[str] = Field(default_factory=list)


class FaqCreateRequest(BaseModel):
    question: str = Field(min_length=8, max_length=300)
    answer: str = Field(min_length=10, max_length=1200)


class AdminUserCreateRequest(BaseModel):
    email: EmailStr
    full_name: str = Field(min_length=2, max_length=100)
    password: str = Field(min_length=8, max_length=128)
    role: Literal["student", "lab_instructor", "admin"] = "student"


class RoleUpdateRequest(BaseModel):
    role: Literal["student", "lab_instructor", "admin"]


def _slugify(text: str) -> str:
    import re
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s[:60] or f"item-{int(datetime.now(timezone.utc).timestamp())}"


@app.post("/experiments", status_code=status.HTTP_201_CREATED)
def create_experiment(
    payload: ExperimentCreateRequest,
    current_user: UserContext = Depends(require_roles(["lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    slug = _slugify(f"{payload.code}-{payload.title}")
    if database.experiments.find_one({"slug": slug}):
        raise HTTPException(status_code=409, detail="An experiment with a similar code and title already exists.")
    doc = {
        "slug": slug,
        "code": payload.code.strip().upper(),
        "title": payload.title.strip(),
        "topic": payload.topic.strip(),
        "difficulty": payload.difficulty,
        "duration_minutes": payload.duration_minutes,
        "summary": payload.summary.strip(),
        "key_formula": payload.key_formula.strip(),
        "components": [c.strip() for c in payload.components if c.strip()],
        "objectives": [o.strip() for o in payload.objectives if o.strip()],
        "created_by": current_user.email,
        "created_at": datetime.now(timezone.utc),
    }
    database.experiments.insert_one(doc)
    doc.pop("_id", None)
    doc["created_at"] = doc["created_at"].isoformat()
    return doc


@app.delete("/experiments/{slug}")
def delete_experiment(
    slug: str,
    _user: UserContext = Depends(require_roles(["lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    res = database.experiments.delete_one({"slug": slug})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Experiment not found.")
    return {"status": "deleted", "slug": slug}


@app.get("/faqs")
def list_faqs(
    _user: UserContext = Depends(require_roles(["student", "lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    docs = []
    for doc in database.faqs.find().sort("created_at", 1):
        doc["id"] = str(doc.pop("_id"))
        if isinstance(doc.get("created_at"), datetime):
            doc["created_at"] = doc["created_at"].isoformat()
        docs.append(doc)
    return {"faqs": docs, "count": len(docs)}


@app.post("/faqs", status_code=status.HTTP_201_CREATED)
def create_faq(
    payload: FaqCreateRequest,
    current_user: UserContext = Depends(require_roles(["lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    now = datetime.now(timezone.utc)
    slug = f"{_slugify(payload.question)[:48]}-{int(now.timestamp())}"
    doc = {
        "slug": slug,
        "question": payload.question.strip(),
        "answer": payload.answer.strip(),
        "created_by": current_user.email,
        "created_at": now,
    }
    res = database.faqs.insert_one(doc)
    doc["id"] = str(res.inserted_id)
    doc.pop("_id", None)
    doc["created_at"] = doc["created_at"].isoformat()
    return doc


@app.delete("/faqs/{faq_id}")
def delete_faq(
    faq_id: str,
    _user: UserContext = Depends(require_roles(["lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    try:
        oid = ObjectId(faq_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid FAQ ID.")
    res = database.faqs.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="FAQ not found.")
    return {"status": "deleted", "id": faq_id}


@app.get("/students")
def list_students(
    _user: UserContext = Depends(require_roles(["lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    docs = []
    for doc in database.users.find({"role": "student"}, {"password_hash": 0}).sort("full_name", 1):
        doc["user_id"] = str(doc.pop("_id"))
        if isinstance(doc.get("created_at"), datetime):
            doc["created_at"] = doc["created_at"].isoformat()
        docs.append(doc)
    return {"students": docs, "count": len(docs)}


@app.patch("/scores/{score_id}")
def update_score(
    score_id: str,
    payload: ScoreUpdateRequest,
    current_user: UserContext = Depends(require_roles(["lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    try:
        oid = ObjectId(score_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid score ID.")
    updates: dict = {"graded_by": current_user.email}
    if payload.score is not None:
        updates["score"] = payload.score
    if payload.gaps is not None:
        updates["gaps"] = payload.gaps
    res = database.scores.find_one_and_update({"_id": oid}, {"$set": updates}, return_document=True)
    if not res:
        raise HTTPException(status_code=404, detail="Score record not found.")
    res["id"] = str(res.pop("_id"))
    if isinstance(res.get("created_at"), datetime):
        res["created_at"] = res["created_at"].isoformat()
    return res


@app.delete("/scores/{score_id}")
def delete_score(
    score_id: str,
    _user: UserContext = Depends(require_roles(["lab_instructor", "admin"])),
    database: Database = Depends(get_db),
):
    try:
        oid = ObjectId(score_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid score ID.")
    res = database.scores.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Score record not found.")
    return {"status": "deleted", "id": score_id}


@app.get("/users")
def list_users(
    _admin: UserContext = Depends(require_roles(["admin"])),
    database: Database = Depends(get_db),
):
    docs = []
    for doc in database.users.find({}, {"password_hash": 0}).sort("created_at", 1):
        doc["user_id"] = str(doc.pop("_id"))
        if isinstance(doc.get("created_at"), datetime):
            doc["created_at"] = doc["created_at"].isoformat()
        docs.append(doc)
    return {"users": docs, "count": len(docs)}


@app.post("/users", status_code=status.HTTP_201_CREATED)
def admin_create_user(
    payload: AdminUserCreateRequest,
    _admin: UserContext = Depends(require_roles(["admin"])),
    database: Database = Depends(get_db),
):
    email_low = payload.email.lower()
    if database.users.find_one({"email": email_low}):
        raise HTTPException(status_code=409, detail="An account with this email already exists.")
    now = datetime.now(timezone.utc)
    doc = {
        "email": email_low,
        "full_name": payload.full_name.strip(),
        "role": payload.role,
        "password_hash": hash_password(payload.password),
        "created_at": now,
    }
    res = database.users.insert_one(doc)
    return {
        "user_id": str(res.inserted_id),
        "email": doc["email"],
        "full_name": doc["full_name"],
        "role": doc["role"],
        "created_at": now.isoformat(),
    }


@app.patch("/users/{user_id}/role")
def admin_update_role(
    user_id: str,
    payload: RoleUpdateRequest,
    admin: UserContext = Depends(require_roles(["admin"])),
    database: Database = Depends(get_db),
):
    if user_id == admin.user_id and payload.role != "admin":
        raise HTTPException(status_code=400, detail="You cannot remove your own admin role.")
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user ID.")
    res = database.users.find_one_and_update(
        {"_id": oid},
        {"$set": {"role": payload.role}},
        projection={"password_hash": 0},
        return_document=True,
    )
    if not res:
        raise HTTPException(status_code=404, detail="User not found.")
    res["user_id"] = str(res.pop("_id"))
    if isinstance(res.get("created_at"), datetime):
        res["created_at"] = res["created_at"].isoformat()
    return res


@app.delete("/users/{user_id}")
def admin_delete_user(
    user_id: str,
    admin: UserContext = Depends(require_roles(["admin"])),
    database: Database = Depends(get_db),
):
    if user_id == admin.user_id:
        raise HTTPException(status_code=400, detail="You cannot delete your own active admin account.")
    try:
        oid = ObjectId(user_id)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid user ID.")
    res = database.users.delete_one({"_id": oid})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="User not found.")
    database.refresh_tokens.delete_many({"user_id": user_id})
    return {"status": "deleted", "user_id": user_id}


@app.get("/admin/summary")
def admin_summary(
    _admin: UserContext = Depends(require_roles(["admin"])),
    database: Database = Depends(get_db),
):
    users_by_role = {"student": 0, "lab_instructor": 0, "admin": 0}
    for u in database.users.find({}, {"role": 1}):
        r = u.get("role", "student")
        users_by_role[r] = users_by_role.get(r, 0) + 1
    return {
        "total_users": sum(users_by_role.values()),
        "users_by_role": users_by_role,
        "total_experiments": database.experiments.count_documents({}),
        "total_faqs": database.faqs.count_documents({}),
        "total_scores": database.scores.count_documents({}),
        "active_sessions": database.refresh_tokens.count_documents({"revoked": False}),
    }
