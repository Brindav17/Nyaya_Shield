from fastapi import FastAPI
from db.postgres import Base, engine
from routes import auth, user, complaint 
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI()

# ✅ CORS (fix for frontend connection)
origins = [
    "http://localhost:5173",   # Vite frontend
    "http://127.0.0.1:5173"
]

app.add_middleware(
    CORSMiddleware,
     allow_origins=["*"],   # TEMP FIX     # 👈 better than "*"
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ✅ Create tables
Base.metadata.create_all(bind=engine)

# ✅ Include routes
app.include_router(auth.router)
app.include_router(user.router)
app.include_router(complaint.router)

# ✅ Optional: root route (so "/" doesn't show Not Found)
@app.get("/")
def home():
    return {"message": "Backend is running 🚀"}