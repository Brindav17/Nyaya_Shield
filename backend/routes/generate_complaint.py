"""Chat-driven complaint generation.

POST /api/generate-complaint pulls the conversation history for a chat
session plus its classified category, drafts a structured complaint
(OpenAI if available, template fallback otherwise — see services/ai_service),
stores it, and returns it. GET /api/complaints/{id} fetches a stored
complaint together with any evidence linked to it.
"""
import logging
from datetime import datetime
from typing import Optional

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException

from db.mongo import complaints_collection, evidence_files_collection, chat_sessions_collection
from logic.classifier import get_guidance
from models.complaint import GenerateComplaintRequest, GenerateComplaintResponse, DRAFTING_DISCLAIMER
from services.ai_service import generate_complaint
from routes.user import get_current_user_optional

router = APIRouter(tags=["complaints"])
logger = logging.getLogger("nyaya_shield.complaints")


def _session_category(session: dict) -> str:
    messages = session.get("messages", [])
    for m in reversed(messages):
        if m.get("category") and m.get("category") != "general":
            return m["category"]
    return "general"


def _session_description(session: dict) -> str:
    user_lines = [m["content"] for m in session.get("messages", []) if m.get("sender") == "user"]
    return " ".join(user_lines).strip() or "The complainant wishes to report the matter discussed in the chat."


def _oid_list(ids: Optional[list]) -> list:
    out = []
    for i in ids or []:
        try:
            out.append(ObjectId(i))
        except InvalidId:
            continue
    return out


@router.post("/generate-complaint", response_model=GenerateComplaintResponse)
def generate_complaint_endpoint(
    req: GenerateComplaintRequest, user=Depends(get_current_user_optional)
):
    try:
        session = chat_sessions_collection.find_one({"_id": ObjectId(req.session_id)})
    except InvalidId:
        raise HTTPException(400, "Invalid session_id")
    if not session:
        raise HTTPException(404, "Chat session not found")

    category = req.category or _session_category(session)
    description = _session_description(session)
    guidance = get_guidance(category)
    law_sources = guidance["law_sources"]

    data = {
        "category": category,
        "victimName": user.name if user else "Complainant",
        "description": description,
        "language": req.language or "en",
    }
    structured, generated_by = generate_complaint(data)

    evidence_oids = _oid_list(req.evidence_ids)
    now = datetime.utcnow().isoformat()
    record = {
        "session_id": req.session_id,
        "user_id": user.id if user else None,
        "category": category,
        "structured_text": structured["full_text"],
        "generated_by": generated_by,
        "status": "draft",
        "evidence_ids": evidence_oids,
        "law_sources": law_sources,
        "created_at": now,
    }
    result = complaints_collection.insert_one(record)
    complaint_id = str(result.inserted_id)

    if evidence_oids:
        evidence_files_collection.update_many(
            {"_id": {"$in": evidence_oids}}, {"$set": {"complaint_id": complaint_id}}
        )

    logger.info(
        "complaint generated id=%s category=%s generated_by=%s", complaint_id, category, generated_by
    )

    return GenerateComplaintResponse(
        id=complaint_id,
        session_id=req.session_id,
        category=category,
        structured_text=structured["full_text"],
        generated_by=generated_by,
        status="draft",
        evidence_ids=[str(e) for e in evidence_oids],
        law_sources=law_sources,
        disclaimer=DRAFTING_DISCLAIMER,
        created_at=now,
    )


@router.get("/complaints/{complaint_id}")
def get_complaint(complaint_id: str, user=Depends(get_current_user_optional)):
    try:
        oid = ObjectId(complaint_id)
    except InvalidId:
        raise HTTPException(400, "Invalid complaint id")

    doc = complaints_collection.find_one({"_id": oid})
    if not doc:
        raise HTTPException(404, "Complaint not found")

    owner_id = doc.get("user_id")
    if owner_id is not None and (user is None or user.id != owner_id):
        raise HTTPException(403, "You do not have access to this complaint")

    evidence_docs = list(
        evidence_files_collection.find({"complaint_id": complaint_id})
    )
    evidence = [
        {
            "id": str(e["_id"]),
            "original_filename": e["original_filename"],
            "sha256_hash": e["sha256_hash"],
            "file_size": e["file_size"],
            "mime_type": e["mime_type"],
            "uploaded_at": e["uploaded_at"],
        }
        for e in evidence_docs
    ]

    return {
        "id": str(doc["_id"]),
        "session_id": doc.get("session_id"),
        "category": doc.get("category"),
        "structured_text": doc.get("structured_text"),
        "generated_by": doc.get("generated_by"),
        "status": doc.get("status"),
        "created_at": doc.get("created_at"),
        "law_sources": doc.get("law_sources", []),
        "disclaimer": DRAFTING_DISCLAIMER,
        "evidence": evidence,
    }
