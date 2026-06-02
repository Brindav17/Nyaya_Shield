from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from db.postgres import SessionLocal
from models.user import User
from services.hash_service import hash_password, verify_password
from services.auth_service import create_token

router = APIRouter()

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

@router.post("/auth/signup")
def signup(data: dict, db: Session = Depends(get_db)):

    if db.query(User).filter(User.phone == data["phone"]).first():
        raise HTTPException(400, "User already exists")

    user = User(
        name=data["name"],
        phone=data["phone"],
        password=hash_password(data["password"])
    )

    db.add(user)
    db.commit()

    return {"message": "User created"}
    return {"message": "User created"}

@router.post("/auth/login")
def login(data: dict, db: Session = Depends(get_db)):

    user = db.query(User).filter(User.phone == data["phone"]).first()

    if not user or not verify_password(data["password"], user.password):
        raise HTTPException(401, "Invalid credentials")

    token = create_token({"user_id": user.id})

    return {"token": token}