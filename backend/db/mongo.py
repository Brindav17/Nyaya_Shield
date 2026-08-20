"""MongoDB connection used by Member 2 (complaints) and reusable by Members 3 & 4."""
from pymongo import MongoClient
from app.config import MONGO_URI, MONGO_DB

_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
db = _client[MONGO_DB]

# Collections
complaints_collection = db["complaints"]
chat_sessions_collection = db["chat_sessions"]
evidence_files_collection = db["evidence_files"]


def ping() -> bool:
    """Returns True if Mongo is reachable. Used by /complaint/health."""
    try:
        _client.admin.command("ping")
        return True
    except Exception:
        return False


def create_indexes() -> None:
    """Best-effort index creation, called once at app startup.

    Wrapped in try/except so a missing/unreachable Mongo instance doesn't
    crash the whole app at import/startup time — endpoints that need Mongo
    will simply fail individually until it's available.
    """
    try:
        chat_sessions_collection.create_index("user_id")
        complaints_collection.create_index("user_id")
        evidence_files_collection.create_index("complaint_id")
    except Exception:
        pass
