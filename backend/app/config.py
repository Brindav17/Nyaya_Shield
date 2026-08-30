# Member 2 update: load secrets from .env instead of hardcoding.
# Member 1's variables (SECRET_KEY, DATABASE_URL) still exist with the same names,
# so routes/auth.py and routes/user.py keep working unchanged.

import os
from dotenv import load_dotenv

load_dotenv()  # reads backend/.env if present

# --- Member 1 (Auth) ---
SECRET_KEY = os.getenv("SECRET_KEY", "your_secret_key")
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./test.db")

# --- Member 2 (Complaints + AI + Mongo) ---
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB = os.getenv("MONGO_DB", "nyaya_shield")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

# Groq (https://console.groq.com) — OpenAI-compatible chat-completions API
# with a genuinely free tier (no credit card). Preferred over OpenAI for
# generation when set, since it's free; OpenAI is the secondary fallback if
# Groq is unset/fails, then the static template/classifier is the final
# fallback. Groq has no embeddings endpoint, so it's chat-only — see
# LOCAL_EMBEDDING_MODEL below for retrieval.
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")
GROQ_BASE_URL = "https://api.groq.com/openai/v1"

# --- RAG legal Q&A (backend/rag/, backend/services/rag_service.py) ---
# Embeddings run locally via sentence-transformers — free, no API key,
# no quota to run out of. Only the final answer-generation call needs
# GROQ_API_KEY or OPENAI_API_KEY (see above).
LOCAL_EMBEDDING_MODEL = os.getenv("LOCAL_EMBEDDING_MODEL", "all-MiniLM-L6-v2")
# Below this cosine-similarity score, retrieved context is considered too
# weak to answer from — the request falls back to the static classifier
# path instead of forcing an ungrounded answer.
RAG_MIN_SIMILARITY = float(os.getenv("RAG_MIN_SIMILARITY", "0.25"))
RAG_TOP_K = int(os.getenv("RAG_TOP_K", "5"))

# --- Translation (MarianMT, local — no API key, no quota) ---
# Applied as a post-processing step on top of the English text the app
# already produces (LLM answers/drafts, template/static fallback content)
# so translation behaves consistently no matter which path generated the
# English original — see services/translation_service.py. Models download
# from the HuggingFace Hub on first use and are cached locally after that.
TRANSLATION_ENABLED = os.getenv("TRANSLATION_ENABLED", "true").lower() == "true"
EN_HI_MODEL = os.getenv("EN_HI_MODEL", "Helsinki-NLP/opus-mt-en-hi")
# Helsinki-NLP has no dedicated en->kn pair; opus-mt-en-dra is a single
# model covering several Dravidian languages (Kannada/Malayalam/Tamil/
# Telugu), selected per-request via a ">>kan<<" target-language token.
EN_KN_MODEL = os.getenv("EN_KN_MODEL", "Helsinki-NLP/opus-mt-en-dra")

# --- New: evidence upload, CORS, rate limiting ---
EVIDENCE_STORAGE_DIR = os.getenv("EVIDENCE_STORAGE_DIR", "storage/evidence")
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "10"))
ALLOWED_EVIDENCE_EXTENSIONS = set(
    e.strip().lower()
    for e in os.getenv(
        "ALLOWED_EVIDENCE_EXTENSIONS",
        ".jpg,.jpeg,.png,.gif,.webp,.pdf,.mp3,.wav,.m4a,.ogg",
    ).split(",")
    if e.strip()
)
ALLOWED_EVIDENCE_MIME_PREFIXES = ("image/", "audio/")
ALLOWED_EVIDENCE_MIME_EXACT = {"application/pdf"}
CORS_ORIGINS = [
    o.strip()
    for o in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if o.strip()
]
RATE_LIMIT_CHAT = os.getenv("RATE_LIMIT_CHAT", "20/minute")
RATE_LIMIT_UPLOAD = os.getenv("RATE_LIMIT_UPLOAD", "10/minute")
# Feature flag for the optional v2 classifier (see backend/logic/classifier.py)
CLASSIFIER_MODE = os.getenv("CLASSIFIER_MODE", "keyword")  # "keyword" | "tfidf"
