"""Situation-aware legal Q&A: POST /api/legal-qa.

Tries retrieval-augmented generation first (services/rag_service.py). If
RAG is unavailable for any reason — no OPENAI_API_KEY, the index hasn't
been built, the OpenAI call fails, or nothing relevant enough was
retrieved — this falls back to the older static classifier + curated
content path (logic/classifier.py), exactly as it worked before RAG
existed. The response's `mode` field tells the caller which path answered.
"""
import logging

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Request

from app.limiter import limiter
from app.config import RATE_LIMIT_CHAT
from db.mongo import chat_sessions_collection
from logic.classifier import classify, classify_legal_section, get_guidance, source_for_law
from models.complaint import DRAFTING_DISCLAIMER
from models.legal_qa import LegalQARequest, LegalQAResponse
from rag.legal_sections import LEGAL_SECTIONS
from services.rag_service import answer_with_rag
from services.translation_service import translate_text

router = APIRouter(tags=["legal-qa"])
logger = logging.getLogger("nyaya_shield.legal_qa")


def _recent_situation(session_id: str | None) -> str:
    """Join the last few user messages from the chat session, if any, as
    context for a personalized answer. Never includes bot messages."""
    if not session_id:
        return ""
    try:
        doc = chat_sessions_collection.find_one({"_id": ObjectId(session_id)})
    except InvalidId:
        return ""
    if not doc:
        return ""
    user_lines = [m["content"] for m in doc.get("messages", []) if m.get("sender") == "user"]
    return " ".join(user_lines[-5:])


def _fallback_answer(question: str) -> LegalQAResponse:
    # Prefer a precise named-law match ("what does POSH act say") over the
    # broader 8-category situational classifier, which has no concept of
    # individual sections/acts.
    section_key = classify_legal_section(question)
    if section_key:
        s = LEGAL_SECTIONS[section_key]
        answer = (
            f"{s['section']} — {s['title']}. {s['desc']} Punishment: {s['punishment']}. "
            f"Applies to: {s['applies']}. How to file: {s['how_to_file']} "
            "This is general information, not advice tailored to your specific facts — "
            "for that, consult a qualified legal professional or NALSA (15100)."
        )
        src = source_for_law(s["section"])
        return LegalQAResponse(
            answer=answer,
            mode="fallback",
            sources=[{"law": s["section"], "url": src["url"], "label": src["label"]}] if src else [],
            category=section_key,
            disclaimer=DRAFTING_DISCLAIMER,
        )

    category, _ = classify(question)
    guidance = get_guidance(category)
    lines = [f"{guidance['title']} ({', '.join(guidance['applicable_laws'])})."]
    if guidance.get("steps"):
        lines.append("Recommended steps: " + "; ".join(guidance["steps"][:3]) + ".")
    if guidance.get("where"):
        lines.append("Where to go: " + guidance["where"][0] + ".")
    lines.append(
        "This is the closest matching general guidance available — it may not fully "
        "answer your specific question. Ask again with more detail, or consult a "
        "qualified legal professional or NALSA (15100) for advice specific to your case."
    )
    return LegalQAResponse(
        answer=" ".join(lines),
        mode="fallback",
        sources=[{"law": s["law"], "url": s["url"], "label": s["label"]} for s in guidance["law_sources"]],
        category=category,
        disclaimer=DRAFTING_DISCLAIMER,
    )


@router.post("/legal-qa", response_model=LegalQAResponse)
@limiter.limit(RATE_LIMIT_CHAT)
def legal_qa(request: Request, body: LegalQARequest):
    language = body.language or "en"
    situation = _recent_situation(body.session_id)
    result = answer_with_rag(body.question, situation)

    if result.success:
        logger.info(
            "legal_qa answered via RAG sources=%s",
            [s.id for s in result.sources],
        )
        response = LegalQAResponse(
            answer=result.answer,
            mode="rag",
            provider=result.provider,
            sources=[
                {"law": s.title, "url": s.url or "", "label": s.label}
                for s in result.sources
                if s.url
            ],
            category=None,
            disclaimer=DRAFTING_DISCLAIMER,
        )
    else:
        logger.info("legal_qa falling back to static classifier content")
        response = _fallback_answer(body.question)

    if language != "en":
        response.answer = translate_text(response.answer, language)
        response.disclaimer = translate_text(response.disclaimer, language)
    return response
