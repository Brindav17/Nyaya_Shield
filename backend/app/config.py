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
