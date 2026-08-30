"""
AI / Complaint generation service.

Tries Groq first (free tier, no billing needed), then OpenAI, then falls
back to a deterministic template generator — so the app always produces a
usable complaint regardless of which (if any) API key is configured or
working.
"""
import json
import logging
from datetime import datetime
from typing import Dict, Any, Tuple

from app.config import OPENAI_API_KEY, OPENAI_MODEL, GROQ_API_KEY, GROQ_MODEL, GROQ_BASE_URL
from services.translation_service import translate_list, translate_text

logger = logging.getLogger("nyaya_shield.ai_service")

CATEGORY_LAWS: Dict[str, Dict[str, Any]] = {
    "dowry": {
        "title": "Dowry Harassment Complaint",
        "laws": ["Section 498A IPC", "Dowry Prohibition Act 1961", "PWDVA 2005"],
        "authority": "Station House Officer, Local Police Station / National Commission for Women",
    },
    "domestic": {
        "title": "Domestic Violence Complaint",
        "laws": ["PWDVA 2005", "Section 354 IPC", "Section 498A IPC"],
        "authority": "Protection Officer / Judicial Magistrate / NCW",
    },
    "cyber": {
        "title": "Cyber Crime Complaint",
        "laws": ["Section 66C IT Act", "Section 354D IPC", "Section 67 IT Act"],
        "authority": "Cyber Crime Cell (cybercrime.gov.in)",
    },
    "stalking": {
        "title": "Stalking Complaint",
        "laws": ["Section 354D IPC", "Section 12 PWDVA"],
        "authority": "Station House Officer / Magistrate",
    },
    "workplace": {
        "title": "Workplace Sexual Harassment Complaint",
        "laws": ["POSH Act 2013", "Section 354A IPC"],
        "authority": "Internal Complaints Committee (ICC)",
    },
    "blackmail": {
        "title": "Extortion / Blackmail Complaint",
        "laws": ["Section 384 IPC", "Section 66E IT Act"],
        "authority": "Station House Officer / Cyber Crime Cell",
    },
    "assault": {
        "title": "Assault Complaint (Zero FIR)",
        "laws": ["Section 375/376 IPC", "POCSO Act (if applicable)"],
        "authority": "Station House Officer (Zero FIR — any police station)",
    },
    "general": {
        "title": "General Legal Complaint",
        "laws": ["Section 154 CrPC"],
        "authority": "Station House Officer, Local Police Station",
    },
}


def _template_generate(data: dict) -> dict:
    """Deterministic FIR-ready formatting (works without OpenAI)."""
    cat = data.get("category", "general")
    info = CATEGORY_LAWS.get(cat, CATEGORY_LAWS["general"])
    today = datetime.utcnow().strftime("%d %B %Y")

    facts = []
    if data.get("incidentDate") or data.get("incidentTime") or data.get("incidentLocation"):
        facts.append(
            f"On {data.get('incidentDate','[date]')} at approximately "
            f"{data.get('incidentTime','[time]')}, at {data.get('incidentLocation','[location]')}, "
            "the following incident occurred."
        )
    if data.get("accusedName"):
        rel = data.get("accusedRelation") or "known to the complainant"
        facts.append(f"The accused is {data['accusedName']} ({rel}).")
    facts.append(data.get("description", "").strip() or "The complainant wishes to report the matter described above.")
    if data.get("witnesses"):
        facts.append(f"Witnesses: {data['witnesses']}.")
    if data.get("evidence"):
        facts.append(f"Evidence available: {data['evidence']}.")

    prayer = (
        "It is humbly prayed that an FIR be registered against the accused under the "
        f"applicable provisions ({', '.join(info['laws'])}), an impartial investigation be conducted, "
        "and protective measures be granted to the complainant under the relevant laws."
    )

    full_text = (
        f"To,\nThe {info['authority']}.\n\n"
        f"Date: {today}\n\n"
        f"Subject: {info['title']}\n\n"
        f"Respected Sir/Madam,\n\n"
        f"I, {data.get('victimName','[Name]')}"
        f"{', resident of ' + data['city'] if data.get('city') else ''}"
        f"{', contact: ' + data['phone'] if data.get('phone') else ''}, "
        "wish to file the following complaint:\n\nFACTS OF THE CASE:\n"
        + "\n".join(f"{i+1}. {f}" for i, f in enumerate(facts))
        + f"\n\nAPPLICABLE LAWS:\n- " + "\n- ".join(info["laws"])
        + f"\n\nPRAYER:\n{prayer}\n\n"
        f"Yours faithfully,\n{data.get('victimName','[Name]')}"
    )

    return {
        "title": info["title"],
        "category": cat,
        "applicable_laws": info["laws"],
        "authority": info["authority"],
        "facts": facts,
        "prayer": prayer,
        "full_text": full_text,
    }


def _build_complaint_prompt(data: dict) -> Tuple[str, str]:
    """Shared system/user prompt for any OpenAI-compatible chat provider.
    Always drafts in English — a requested non-English language (see
    `generate_complaint`) is applied afterwards via MarianMT translation
    (services/translation_service.py) so translation behavior is
    consistent whether the draft came from an LLM or the template
    fallback."""
    info = CATEGORY_LAWS.get(data.get("category", "general"), CATEGORY_LAWS["general"])

    system = (
        "You are an Indian legal-aid drafting assistant. "
        "Produce an FIR-ready formal complaint. Be factual, respectful, and avoid invented details. "
        "Write in English. Return ONLY valid JSON matching the schema."
    )
    user = (
        "Draft a complaint with the following input and return JSON with keys: "
        "title, category, applicable_laws (array), authority, facts (array of numbered factual sentences), "
        "prayer, full_text (the complete written letter from 'To,' to 'Yours faithfully').\n\n"
        f"Default category info: {json.dumps(info)}\n\n"
        f"User input: {json.dumps(data)}"
    )
    return system, user


def _chat_json_generate(data: dict, api_key: str, model: str, base_url: str = None) -> dict:
    """Calls any OpenAI-compatible chat-completions endpoint (OpenAI or
    Groq) and parses the JSON-mode response into the complaint schema."""
    from openai import OpenAI
    client = OpenAI(api_key=api_key, base_url=base_url) if base_url else OpenAI(api_key=api_key)

    system, user = _build_complaint_prompt(data)
    resp = client.chat.completions.create(
        model=model,
        messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
        response_format={"type": "json_object"},
        temperature=0.3,
    )
    return json.loads(resp.choices[0].message.content)


def _groq_generate(data: dict) -> dict:
    return _chat_json_generate(data, GROQ_API_KEY, GROQ_MODEL, GROQ_BASE_URL)


def _openai_generate(data: dict) -> dict:
    return _chat_json_generate(data, OPENAI_API_KEY, OPENAI_MODEL)


def _translate_structured(structured: dict, language: str) -> dict:
    """Translates the user-facing text fields of a generated complaint.
    `applicable_laws` and `authority` are left in English, matching how
    this app's other content keeps act/section names and official body
    names in their commonly-written form even in a translated sentence."""
    structured = dict(structured)
    structured["title"] = translate_text(structured.get("title", ""), language)
    structured["facts"] = translate_list(structured.get("facts", []), language)
    structured["prayer"] = translate_text(structured.get("prayer", ""), language)
    structured["full_text"] = translate_text(structured.get("full_text", ""), language)
    return structured


def generate_complaint(data: dict) -> Tuple[dict, str]:
    """Primary entry point. Tries Groq, then OpenAI, then falls back to
    the deterministic template — each wrapped in try/except (not a startup
    check) so a runtime failure (rate limit, no quota, network error, bad
    response) falls back gracefully instead of crashing the request.
    Drafting always happens in English; if data["language"] requests
    Hindi/Kannada, the result is translated afterwards via MarianMT
    (services/translation_service.py).

    Returns (structured_complaint, generated_by) where generated_by is
    "groq" | "openai" | "template" — callers surface this so the
    frontend/tester can see which path produced the draft.
    """
    if GROQ_API_KEY:
        try:
            structured, generated_by = _groq_generate(data), "groq"
        except Exception as e:
            # Never log the exception body as-is: some SDK errors echo
            # request context. Log only the exception type for debugging.
            logger.warning("Groq generation failed (%s), trying next fallback", type(e).__name__)
            structured, generated_by = None, None
    else:
        structured, generated_by = None, None

    if structured is None and OPENAI_API_KEY:
        try:
            structured, generated_by = _openai_generate(data), "openai"
        except Exception as e:
            logger.warning("OpenAI generation failed (%s), falling back to template", type(e).__name__)
            structured, generated_by = None, None

    if structured is None:
        structured, generated_by = _template_generate(data), "template"

    language = data.get("language", "en")
    if language != "en":
        structured = _translate_structured(structured, language)
    return structured, generated_by
