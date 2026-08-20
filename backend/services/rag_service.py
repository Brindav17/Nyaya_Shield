"""Retrieval-augmented legal Q&A.

Embeds the user's question locally (no API key — see rag/local_embeddings.py),
retrieves the most relevant documents from the precomputed corpus index
(backend/rag/index.json, built by scripts/build_rag_index.py), and asks an
LLM (Groq first, then OpenAI) to answer using ONLY that retrieved context
plus the user's own conversation ("situation"), citing which document
backs each claim.

Every failure mode here — no chat provider configured, missing/empty
index, an API error, or retrieval finding nothing relevant enough —
returns success=False rather than raising, so routes/legal_qa.py can fall
back to the older static classifier-based answer. RAG is additive; it
never removes the fallback path.
"""
import json
import logging
from dataclasses import dataclass, field
from pathlib import Path
from typing import List, Optional

from app.config import (
    OPENAI_API_KEY,
    OPENAI_MODEL,
    GROQ_API_KEY,
    GROQ_MODEL,
    GROQ_BASE_URL,
    RAG_MIN_SIMILARITY,
    RAG_TOP_K,
)
from rag.local_embeddings import embed_query

logger = logging.getLogger("nyaya_shield.rag")

_INDEX_PATH = Path(__file__).resolve().parent.parent / "rag" / "index.json"


@dataclass
class Source:
    id: str
    title: str
    url: Optional[str]
    label: str
    score: float


@dataclass
class RagResult:
    success: bool
    answer: Optional[str] = None
    sources: List[Source] = field(default_factory=list)
    provider: Optional[str] = None  # "groq" | "openai"


_index_cache = None


def _load_index():
    global _index_cache
    if _index_cache is not None:
        return _index_cache
    if not _INDEX_PATH.exists():
        logger.warning("RAG index not found at %s — run scripts/build_rag_index.py", _INDEX_PATH)
        _index_cache = []
        return _index_cache
    try:
        data = json.loads(_INDEX_PATH.read_text(encoding="utf-8"))
        _index_cache = data.get("documents", [])
    except Exception:
        logger.warning("RAG index at %s is unreadable/corrupt", _INDEX_PATH)
        _index_cache = []
    return _index_cache


def _cosine(a: List[float], b: List[float]) -> float:
    import math
    dot = sum(x * y for x, y in zip(a, b))
    norm_a = math.sqrt(sum(x * x for x in a))
    norm_b = math.sqrt(sum(y * y for y in b))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


def _retrieve(query: str, k: int):
    index = _load_index()
    if not index:
        return []
    query_vec = embed_query(query)
    scored = [(doc, _cosine(query_vec, doc["embedding"])) for doc in index]
    scored.sort(key=lambda pair: pair[1], reverse=True)
    return scored[:k]


def _chat_client_and_model():
    """First available chat-completion provider: Groq (free), then OpenAI.
    Returns (client, model, provider_name) or (None, None, None)."""
    from openai import OpenAI

    if GROQ_API_KEY:
        return OpenAI(api_key=GROQ_API_KEY, base_url=GROQ_BASE_URL), GROQ_MODEL, "groq"
    if OPENAI_API_KEY:
        return OpenAI(api_key=OPENAI_API_KEY), OPENAI_MODEL, "openai"
    return None, None, None


_LANGUAGE_NAMES = {"en": "English", "hi": "Hindi", "kn": "Kannada"}


def answer_with_rag(question: str, situation: str = "", language: str = "en") -> RagResult:
    """Retrieve + generate a grounded answer. Returns success=False on any
    failure or if nothing sufficiently relevant was found — callers should
    fall back to the static classifier-based answer in that case."""
    try:
        top = _retrieve(question, RAG_TOP_K)
        if not top or top[0][1] < RAG_MIN_SIMILARITY:
            return RagResult(success=False)

        client, model, provider = _chat_client_and_model()
        if not client:
            return RagResult(success=False)

        context_lines = []
        for i, (doc, score) in enumerate(top, start=1):
            context_lines.append(f"[{i}] {doc['title']}: {doc['text']} (Source: {doc['source_label']})")

        language_name = _LANGUAGE_NAMES.get(language, "English")
        system = (
            "You are a legal-information assistant for Nyaya Shield, a women's safety "
            "complaint-assistance tool in India. Answer the user's question using ONLY "
            "the numbered CONTEXT documents below and the SITUATION they've described. "
            "Do not invent statute text, section numbers, or facts that aren't in the "
            "context. Refer to context items by their [n] number when you use them. If "
            "the context does not fully cover the question, say so explicitly rather "
            "than filling the gap with something unverified. Keep the answer concise, "
            "specific to their situation where possible, and end with one line noting "
            "this is informational, not a substitute for legal advice. "
            f"Write your entire answer in {language_name} (language code: {language}) — "
            "the CONTEXT documents are in English, but your answer must not be, unless "
            "the language code is 'en'. Keep legal terms/section names/act names as "
            "commonly written (often kept in English/Latin script) even when the "
            "surrounding sentence is in another language, matching how this app's own "
            "existing content mixes languages."
        )
        user_prompt = (
            f"SITUATION (from the conversation so far, may be empty): {situation or 'Not provided.'}\n\n"
            f"CONTEXT:\n" + "\n".join(context_lines) + f"\n\nQUESTION: {question}"
        )

        resp = client.chat.completions.create(
            model=model,
            messages=[{"role": "system", "content": system}, {"role": "user", "content": user_prompt}],
            temperature=0.2,
        )
        answer = resp.choices[0].message.content

        sources = [
            Source(id=doc["id"], title=doc["title"], url=doc["source_url"], label=doc["source_label"], score=round(score, 3))
            for doc, score in top
        ]
        return RagResult(success=True, answer=answer, sources=sources, provider=provider)
    except Exception as e:
        logger.warning("RAG answer failed (%s), falling back to static classifier content", type(e).__name__)
        return RagResult(success=False)
