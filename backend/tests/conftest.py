"""Test fixtures.

Sets test-mode env vars BEFORE the app is imported (SQLite -> a throwaway
file, so tests never touch a developer's real test.db) and swaps every
Mongo collection the routes use for a mongomock collection, so tests never
touch a real/dev MongoDB instance either.
"""
import os
import sys
import uuid

os.environ.setdefault("DATABASE_URL", f"sqlite:///./test_{uuid.uuid4().hex}.db")
os.environ.setdefault("SECRET_KEY", "test-secret-key")
os.environ.setdefault("MONGO_DB", "nyaya_shield_test")

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import mongomock
import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def mongo_client():
    return mongomock.MongoClient()


@pytest.fixture()
def app_client(monkeypatch, mongo_client, tmp_path):
    import db.mongo as mongo_module

    fake_db = mongo_client["nyaya_shield_test"]
    monkeypatch.setattr(mongo_module, "complaints_collection", fake_db["complaints"])
    monkeypatch.setattr(mongo_module, "chat_sessions_collection", fake_db["chat_sessions"])
    monkeypatch.setattr(mongo_module, "evidence_files_collection", fake_db["evidence_files"])

    import routes.complaint as complaint_routes
    import routes.chat as chat_routes
    import routes.evidence as evidence_routes
    import routes.generate_complaint as gc_routes

    monkeypatch.setattr(complaint_routes, "complaints_collection", fake_db["complaints"])
    monkeypatch.setattr(chat_routes, "chat_sessions_collection", fake_db["chat_sessions"])
    monkeypatch.setattr(evidence_routes, "evidence_files_collection", fake_db["evidence_files"])
    monkeypatch.setattr(gc_routes, "complaints_collection", fake_db["complaints"])
    monkeypatch.setattr(gc_routes, "evidence_files_collection", fake_db["evidence_files"])
    monkeypatch.setattr(gc_routes, "chat_sessions_collection", fake_db["chat_sessions"])

    monkeypatch.setattr(evidence_routes, "_STORAGE_ROOT", tmp_path)

    from app.main import app

    return TestClient(app)
