import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from slowapi.errors import RateLimitExceeded
from slowapi import _rate_limit_exceeded_handler

from db.postgres import Base, engine
from db.mongo import create_indexes, ping as mongo_ping
from routes import auth, user, complaint, chat, evidence, generate_complaint, legal_qa
from app.config import CORS_ORIGINS
from app.limiter import limiter

# INFO-level logging only ever carries ids/hashes/timestamps in this app —
# see routes/chat.py, routes/evidence.py, routes/generate_complaint.py.
# Never log SECRET_KEY, OPENAI_API_KEY, MONGO_URI, full evidence contents,
# or full complaint text.
logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")

app = FastAPI(title="Nyaya Shield API")

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Create SQLite tables (users)
Base.metadata.create_all(bind=engine)


@app.on_event("startup")
def on_startup():
    create_indexes()


# All application routes live under /api.
app.include_router(auth.router, prefix="/api", tags=["auth"])
app.include_router(user.router, prefix="/api", tags=["user"])
app.include_router(complaint.router, prefix="/api", tags=["complaint"])
app.include_router(chat.router, prefix="/api")
app.include_router(evidence.router, prefix="/api")
app.include_router(generate_complaint.router, prefix="/api")
app.include_router(legal_qa.router, prefix="/api")


@app.get("/api/health")
def health():
    return {"status": "ok", "mongo": mongo_ping()}


@app.get("/")
def home():
    return {"message": "Nyaya Shield backend is running"}
