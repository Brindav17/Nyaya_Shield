"""Pydantic schemas for the /api/legal-qa endpoint."""
from pydantic import BaseModel, Field
from typing import Dict, List, Optional


class LegalQARequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    session_id: Optional[str] = None  # pulls recent conversation as "situation" context
    language: Optional[str] = "en"  # "en" | "hi" | "kn" — the RAG answer is generated in this language


class LegalQAResponse(BaseModel):
    answer: str
    mode: str  # "rag" | "fallback"
    provider: Optional[str] = None  # "groq" | "openai" (only set when mode == "rag")
    sources: List[Dict[str, str]] = []
    category: Optional[str] = None
    disclaimer: str
