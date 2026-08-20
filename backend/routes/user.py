from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
import jwt

from db.postgres import SessionLocal
from models.user import User
from services.auth_service import verify_token

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(authorization: str = Header(...), db: Session = Depends(get_db)) -> User:
    try:
        scheme, token = authorization.split(" ", 1)
        if scheme.lower() != "bearer":
            raise ValueError("Expected Bearer token")
        payload = verify_token(token, expected_type="access")
        user = db.query(User).filter(User.id == payload["user_id"]).first()
    except (jwt.PyJWTError, ValueError, KeyError, IndexError):
        raise HTTPException(401, "Invalid or expired token")
    if not user:
        raise HTTPException(401, "Invalid token")
    return user


def get_current_user_optional(
    authorization: Optional[str] = Header(None), db: Session = Depends(get_db)
) -> Optional[User]:
    """Same as get_current_user but returns None instead of raising —
    for endpoints that support anonymous use (chat, evidence upload)."""
    if not authorization:
        return None
    try:
        return get_current_user(authorization, db)
    except HTTPException:
        return None


@router.get("/user/profile")
def get_profile(user: User = Depends(get_current_user)):
    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "phone": user.phone,
    }


@router.put("/user/profile")
def update_profile(data: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.name = data.get("name", user.name)
    db.commit()
    return {"message": "Updated"}
