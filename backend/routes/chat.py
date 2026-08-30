"""Chat endpoint: runs the classification module over each message, stores
the conversation in a Mongo chat_sessions document, and tells the frontend
whether there's enough signal to offer complaint generation.
"""
import logging
from datetime import datetime

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import APIRouter, Depends, HTTPException, Request

from app.limiter import limiter
from app.config import RATE_LIMIT_CHAT
from db.mongo import chat_sessions_collection
from logic.classifier import classify, get_guidance
from models.chat import ChatRequest, ChatResponse
from routes.user import get_current_user_optional
from services.translation_service import translate_text

router = APIRouter(tags=["chat"])
logger = logging.getLogger("nyaya_shield.chat")


def _compose_reply(category: str, confidence: float) -> str:
    guidance = get_guidance(category)
    if category == "general":
        return (
            "I'm here to help. Could you tell me a little more about what happened — "
            "for example whether it involves your home, workplace, online harassment, "
            "or something else? The more detail you share, the better guidance I can give."
        )
    lines = [f"This sounds like it may relate to: {guidance['title']}."]
    if guidance["steps"]:
        lines.append("Immediate steps: " + "; ".join(guidance["steps"][:3]) + ".")
    if guidance["where"]:
        lines.append("Where to go: " + guidance["where"][0] + ".")
    if guidance["helplines"]:
        lines.append("Helpline: " + guidance["helplines"][0] + ".")
    lines.append(
        "When you're ready, I can help you generate a structured complaint draft from this conversation."
    )
    return " ".join(lines)


def _load_or_create_session(session_id: str | None, user_id: int | None) -> dict:
    if session_id:
        try:
            doc = chat_sessions_collection.find_one({"_id": ObjectId(session_id)})
        except InvalidId:
            raise HTTPException(400, "Invalid session_id")
        if doc:
            return doc
    now = datetime.utcnow().isoformat()
    new_doc = {"user_id": user_id, "created_at": now, "messages": []}
    result = chat_sessions_collection.insert_one(new_doc)
    new_doc["_id"] = result.inserted_id
    return new_doc


@router.post("/chat", response_model=ChatResponse)
@limiter.limit(RATE_LIMIT_CHAT)
def chat(request: Request, body: ChatRequest, user=Depends(get_current_user_optional)):
    user_id = user.id if user else None
    session = _load_or_create_session(body.session_id, user_id)

    category, confidence = classify(body.message)
    if category == "general":
        # The message alone had no keyword signal — a common case for
        # short follow-ups ("but can they fire me?") that only make sense
        # given what was just said. Retry classification blended with the
        # last couple of user turns; only use it if that actually resolves
        # to something more specific, so a genuine topic change isn't
        # dragged back to the old subject.
        prior_user_messages = [m["content"] for m in session.get("messages", []) if m.get("sender") == "user"]
        if prior_user_messages:
            blended = " ".join(prior_user_messages[-2:] + [body.message])
            blended_category, blended_confidence = classify(blended)
            if blended_category != "general":
                category, confidence = blended_category, blended_confidence
    now = datetime.utcnow().isoformat()

    user_message = {"sender": "user", "content": body.message, "category": category, "created_at": now}
    reply_text = _compose_reply(category, confidence)
    bot_message = {"sender": "bot", "content": reply_text, "category": category, "created_at": now}

    messages = session.get("messages", []) + [user_message, bot_message]
    chat_sessions_collection.update_one(
        {"_id": session["_id"]}, {"$set": {"messages": messages}}
    )

    user_turns = sum(1 for m in messages if m["sender"] == "user")
    ready_for_complaint = category != "general" and user_turns >= 1

    logger.info("chat message classified session=%s category=%s", str(session["_id"]), category)

    # Stored messages stay English (classification of future turns only
    # reads user messages, never bot ones, so this doesn't affect that) —
    # only the text sent back to the user is translated.
    language = body.language or "en"
    reply_for_user = translate_text(reply_text, language) if language != "en" else reply_text

    return ChatResponse(
        session_id=str(session["_id"]),
        reply=reply_for_user,
        category=category,
        confidence=confidence,
        ready_for_complaint=ready_for_complaint,
        law_sources=get_guidance(category)["law_sources"],
    )
