"""Pydantic schemas for the /api/chat endpoint."""
from pydantic import BaseModel, Field
from typing import Dict, List, Optional


class ChatRequest(BaseModel):
    session_id: Optional[str] = None
    message: str = Field(..., min_length=1, max_length=4000)
    language: Optional[str] = "en"


class ChatResponse(BaseModel):
    session_id: str
    reply: str
    category: str
    confidence: float
    ready_for_complaint: bool
    law_sources: List[Dict[str, str]] = []  # only laws with a verified citation — see logic/classifier.py
