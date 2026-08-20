from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
import jwt

from db.postgres import SessionLocal
from models.user import User
from models.auth import RegisterRequest, LoginRequest, TokenResponse
from services.hash_service import hash_password, verify_password
from services.auth_service import create_access_token, create_refresh_token, verify_token

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _issue_tokens(user: User) -> TokenResponse:
    claims = {"user_id": user.id}
    return TokenResponse(
        access_token=create_access_token(claims),
        refresh_token=create_refresh_token(claims),
    )


@router.post("/auth/register", status_code=201)
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(400, "An account with this email already exists")
    if data.phone and db.query(User).filter(User.phone == data.phone).first():
        raise HTTPException(400, "An account with this phone number already exists")

    user = User(
        name=data.name,
        email=data.email,
        phone=data.phone,
        hashed_password=hash_password(data.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return _issue_tokens(user)


# Kept as an alias so nothing that already calls /auth/signup breaks.
@router.post("/auth/signup", status_code=201)
def signup(data: RegisterRequest, db: Session = Depends(get_db)):
    return register(data, db)


@router.post("/auth/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == data.email).first()
    if not user or not verify_password(data.password, user.hashed_password):
        raise HTTPException(401, "Invalid email or password")
    return _issue_tokens(user)


@router.post("/auth/refresh")
def refresh(body: dict, db: Session = Depends(get_db)):
    token = body.get("refresh_token")
    if not token:
        raise HTTPException(400, "refresh_token is required")
    try:
        payload = verify_token(token, expected_type="refresh")
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired refresh token")

    user = db.query(User).filter(User.id == payload["user_id"]).first()
    if not user:
        raise HTTPException(401, "Invalid refresh token")
    return _issue_tokens(user)
