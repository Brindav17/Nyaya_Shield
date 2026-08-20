"""Pydantic schemas for the /api/upload-evidence endpoint."""
from pydantic import BaseModel
from typing import Optional


class EvidenceUploadResponse(BaseModel):
    id: str
    filename: str
    hash: str
    size: int
    mime_type: str
    uploaded_at: str
    complaint_id: Optional[str] = None
