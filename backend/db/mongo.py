"""MongoDB connection used by Member 2 (complaints) and reusable by Members 3 & 4."""
from pymongo import MongoClient
from app.config import MONGO_URI, MONGO_DB

_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=3000)
db = _client[MONGO_DB]

# Collections
complaints_collection = db["complaints"]

def ping() -> bool:
    """Returns True if Mongo is reachable. Used by /complaint/health."""
    try:
        _client.admin.command("ping")
        return True
    except Exception:
        return False
