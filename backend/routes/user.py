from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session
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

def get_current_user(authorization: str = Header(...), db: Session = Depends(get_db)):
    try:
        token = authorization.split(" ")[1]
        payload = verify_token(token)
        user = db.query(User).filter(User.id == payload["user_id"]).first()
        return user
    except:
        raise HTTPException(401, "Invalid token")

@router.get("/user/profile")
def get_profile(user: User = Depends(get_current_user)):
    return {
        "name": user.name,
        "phone": user.phone
    }

@router.put("/user/profile")
def update_profile(data: dict, user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    user.name = data.get("name", user.name)
    db.commit()
    return {"message": "Updated"}