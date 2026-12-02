"""Authentication and demo credentials API."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status

from database.db import db_session
from database.models import LoginRequest, UserPublic
from database.seed import DEMO_USERS
from utils.security import create_token, get_current_user, verify_password

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.get("/demo-accounts")
def get_demo_accounts() -> list[dict[str, str]]:
    return [
        {
            "username": u["username"],
            "password": u["password"],
            "full_name": u["full_name"],
            "role": u["role"],
            "specialty": u["specialty"],
        }
        for u in DEMO_USERS
    ]


@router.post("/login")
def login(payload: LoginRequest) -> dict:
    with db_session() as conn:
        row = conn.execute("SELECT * FROM users WHERE username = ?", (payload.username.strip(),)).fetchone()
    if row is None or not verify_password(payload.password, row["password_hash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid username or password")
    user_dict = dict(row)
    token = create_token(user_dict)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user_dict["id"],
            "username": user_dict["username"],
            "full_name": user_dict["full_name"],
            "role": user_dict["role"],
            "specialty": user_dict.get("specialty") or "",
        },
    }


@router.get("/me", response_model=UserPublic)
def me(current_user: UserPublic = Depends(get_current_user)) -> UserPublic:
    return current_user
