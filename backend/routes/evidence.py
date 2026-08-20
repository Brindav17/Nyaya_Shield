"""Evidence upload: validates the file (extension + declared MIME type +
size), streams it to disk under a non-guessable path outside any publicly
served static directory, hashes it with SHA-256, and records metadata in
Mongo. The file's own bytes/content are never logged — only metadata.
"""
import logging
import os
import uuid
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile, File, Form

from app.limiter import limiter
from app.config import (
    RATE_LIMIT_UPLOAD,
    EVIDENCE_STORAGE_DIR,
    MAX_UPLOAD_MB,
    ALLOWED_EVIDENCE_EXTENSIONS,
    ALLOWED_EVIDENCE_MIME_PREFIXES,
    ALLOWED_EVIDENCE_MIME_EXACT,
)
from db.mongo import evidence_files_collection
from models.evidence import EvidenceUploadResponse
from routes.user import get_current_user_optional

router = APIRouter(tags=["evidence"])
logger = logging.getLogger("nyaya_shield.evidence")

_STORAGE_ROOT = Path(EVIDENCE_STORAGE_DIR).resolve()
_STORAGE_ROOT.mkdir(parents=True, exist_ok=True)
_MAX_BYTES = MAX_UPLOAD_MB * 1024 * 1024
_CHUNK = 65536


def _validate(filename: str, content_type: str) -> str:
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EVIDENCE_EXTENSIONS:
        raise HTTPException(400, f"File type '{ext}' is not allowed")
    if content_type == "application/pdf" and ".pdf" not in ALLOWED_EVIDENCE_EXTENSIONS:
        raise HTTPException(400, "PDF uploads are not allowed")
    is_allowed_mime = (
        content_type in ALLOWED_EVIDENCE_MIME_EXACT
        or any(content_type.startswith(p) for p in ALLOWED_EVIDENCE_MIME_PREFIXES)
    )
    if not is_allowed_mime:
        raise HTTPException(400, f"MIME type '{content_type}' is not allowed")
    return ext


@router.post("/upload-evidence", response_model=EvidenceUploadResponse)
@limiter.limit(RATE_LIMIT_UPLOAD)
def upload_evidence(
    request: Request,
    file: UploadFile = File(...),
    complaint_id: str = Form(None),
    user=Depends(get_current_user_optional),
):
    ext = _validate(file.filename, file.content_type or "")

    token = uuid.uuid4().hex
    dest_dir = _STORAGE_ROOT / token[:2]
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest_path = dest_dir / f"{token}{ext}"

    import hashlib

    digest = hashlib.sha256()
    size = 0
    try:
        with open(dest_path, "wb") as out:
            while True:
                chunk = file.file.read(_CHUNK)
                if not chunk:
                    break
                size += len(chunk)
                if size > _MAX_BYTES:
                    raise HTTPException(413, f"File exceeds the {MAX_UPLOAD_MB}MB limit")
                digest.update(chunk)
                out.write(chunk)
    except HTTPException:
        dest_path.unlink(missing_ok=True)
        raise
    except Exception:
        dest_path.unlink(missing_ok=True)
        logger.warning("evidence upload failed while writing to disk")
        raise HTTPException(500, "Failed to store the uploaded file")

    file_hash = digest.hexdigest()
    uploaded_at = datetime.utcnow().isoformat()

    record = {
        "complaint_id": complaint_id,
        "original_filename": file.filename,
        "stored_path": str(dest_path),
        "sha256_hash": file_hash,
        "file_size": size,
        "mime_type": file.content_type or "application/octet-stream",
        "uploaded_at": uploaded_at,
    }
    result = evidence_files_collection.insert_one(record)

    logger.info(
        "evidence stored id=%s size=%d hash=%s", str(result.inserted_id), size, file_hash
    )

    return EvidenceUploadResponse(
        id=str(result.inserted_id),
        filename=file.filename,
        hash=file_hash,
        size=size,
        mime_type=record["mime_type"],
        uploaded_at=uploaded_at,
        complaint_id=complaint_id,
    )
