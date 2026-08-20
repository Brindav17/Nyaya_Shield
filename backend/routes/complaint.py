"""
Member 2 — Complaint Generator + AI Layer.
Mounts under /complaint/*. Uses Member 1's auth via Authorization: Bearer <jwt>.
"""
from datetime import datetime
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
import io

from models.complaint import ComplaintRequest
from services.ai_service import generate_complaint
from services.pdf_service import complaint_to_pdf_bytes
from db.mongo import complaints_collection, ping
from routes.user import get_current_user  # reuse Member 1's JWT auth

router = APIRouter(prefix="/complaint", tags=["complaint"])


def _serialize(doc: dict) -> dict:
    doc = dict(doc)
    doc["id"] = str(doc.pop("_id"))
    return doc


@router.get("/health")
def health():
    return {"mongo": ping()}


@router.post("/generate")
def generate(req: ComplaintRequest, user=Depends(get_current_user)):
    structured, generated_by = generate_complaint(req.dict())
    record = {
        "user_id": user.id,
        "input": req.dict(),
        "structured": structured,
        "generated_by": generated_by,
        "created_at": datetime.utcnow().isoformat(),
    }
    res = complaints_collection.insert_one(record)
    record["_id"] = res.inserted_id
    return _serialize(record)


@router.get("/history")
def history(user=Depends(get_current_user)):
    items = list(
        complaints_collection
        .find({"user_id": user.id})
        .sort("created_at", -1)
        .limit(100)
    )
    return [_serialize(i) for i in items]


@router.delete("/{complaint_id}")
def delete_complaint(complaint_id: str, user=Depends(get_current_user)):
    try:
        oid = ObjectId(complaint_id)
    except InvalidId:
        raise HTTPException(400, "Invalid id")
    res = complaints_collection.delete_one({"_id": oid, "user_id": user.id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Not found")
    return {"message": "Deleted"}


@router.get("/{complaint_id}/pdf")
def download_pdf(complaint_id: str, user=Depends(get_current_user)):
    try:
        oid = ObjectId(complaint_id)
    except InvalidId:
        raise HTTPException(400, "Invalid id")
    doc = complaints_collection.find_one({"_id": oid, "user_id": user.id})
    if not doc:
        raise HTTPException(404, "Not found")
    pdf_bytes = complaint_to_pdf_bytes(doc["structured"])
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="complaint_{complaint_id}.pdf"'},
    )
