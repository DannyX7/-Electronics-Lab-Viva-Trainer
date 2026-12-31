"""Single shared JWT + RBAC FastAPI dependency used by Module 1-4 and Auth routes."""

import os
from pathlib import Path
from typing import Callable, Iterable

import jwt
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from shared.schemas import RoleType, UserContext

load_dotenv(Path(__file__).resolve().parents[1] / ".env", override=False)

bearer_scheme = HTTPBearer(auto_error=False)

ALL_ROLES: tuple[RoleType, ...] = ("student", "lab_instructor", "admin")


def _jwt_secret() -> str:
    return os.getenv("JWT_SECRET", "dev-insecure-change-me-in-env-file")


def _jwt_algorithm() -> str:
    return os.getenv("JWT_ALGORITHM", "HS256")


def _decode_access_token(token: str) -> dict:
    try:
        payload = jwt.decode(token, _jwt_secret(), algorithms=[_jwt_algorithm()])
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Access token has expired. Use /api/auth/refresh to obtain a new token.",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid authentication token.",
        )

    if payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Wrong token type. An access token is required.",
        )
    return payload


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> UserContext:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing Bearer access token in Authorization header.",
        )
    payload = _decode_access_token(credentials.credentials)
    role = payload.get("role")
    if role not in ALL_ROLES:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Token contains an unrecognized role.",
        )
    return UserContext(
        user_id=str(payload["sub"]),
        email=str(payload.get("email", "")),
        full_name=str(payload.get("full_name", "")),
        role=role,
    )


def require_roles(allowed_roles: Iterable[RoleType] = ALL_ROLES) -> Callable[..., UserContext]:
    allowed = tuple(allowed_roles)

    def _dependency(user: UserContext = Depends(get_current_user)) -> UserContext:
        if user.role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{user.role}' is not permitted to access this resource.",
            )
        return user

    return _dependency
