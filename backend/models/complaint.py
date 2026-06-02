"""Pydantic schemas for complaint generation requests/responses."""
from pydantic import BaseModel, Field
from typing import List, Optional


class ComplaintRequest(BaseModel):
    category: str = Field(..., description="dowry | domestic | cyber | stalking | workplace | blackmail | assault | general")
    victimName: str
    phone: Optional[str] = ""
    city: Optional[str] = ""
    incidentDate: Optional[str] = ""
    incidentTime: Optional[str] = ""
    incidentLocation: Optional[str] = ""
    accusedName: Optional[str] = ""
    accusedRelation: Optional[str] = ""
    description: str
    evidence: Optional[str] = ""
    witnesses: Optional[str] = ""
    language: Optional[str] = "en"  # "en" | "hi" | etc.


class ComplaintStructured(BaseModel):
    title: str
    category: str
    applicable_laws: List[str]
    authority: str
    facts: List[str]
    prayer: str
    full_text: str


class ComplaintResponse(BaseModel):
    id: str
    structured: ComplaintStructured
    created_at: str
