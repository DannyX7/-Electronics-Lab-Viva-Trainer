from typing import Any, Literal, Optional
from pydantic import BaseModel

RoleType = Literal["student", "lab_instructor", "admin"]


class UserContext(BaseModel):
    user_id: str
    email: str
    full_name: str
    role: RoleType


class ErrorResponse(BaseModel):
    error: str
    code: int
    detail: Any


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str = "1.0.0"
    details: Optional[dict[str, Any]] = None
