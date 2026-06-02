"""
AI / Complaint generation service.

If OPENAI_API_KEY is set, use OpenAI to produce structured JSON.
Otherwise fall back to a deterministic template generator so the app
still works for the hackathon demo without paying anything.
"""
import json
from datetime import datetime
from typing import Dict, Any

from app.config import OPENAI_API_KEY, OPENAI_MODEL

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


def _openai_generate(data: dict) -> dict:
    """Uses OpenAI to produce the same structured JSON shape."""
    from openai import OpenAI
    client = OpenAI(api_key=OPENAI_API_KEY)

    info = CATEGORY_LAWS.get(data.get("category", "general"), CATEGORY_LAWS["general"])
    language = data.get("language", "en")

    system = (
        "You are an Indian legal-aid drafting assistant. "
        "Produce an FIR-ready formal complaint. Be factual, respectful, and avoid invented details. "
        f"Write in language code: {language}. Return ONLY valid JSON matching the schema."
    )
    user = (
        "Draft a complaint with the following input and return JSON with keys: "
        "title, category, applicable_laws (array), authority, facts (array of numbered factual sentences), "
        "prayer, full_text (the complete written letter from 'To,' to 'Yours faithfully').\n\n"
        f"Default category info: {json.dumps(info)}\n\n"
        f"User input: {json.dumps(data)}"
    )

    resp = client.chat.completions.create(
        model=OPENAI_MODEL,
        messages=[{"role": "system", "content": system}, {"role": "user", "content": user}],
        response_format={"type": "json_object"},
        temperature=0.3,
    )
    return json.loads(resp.choices[0].message.content)


def generate_complaint(data: dict) -> dict:
    """Primary entry point. Falls back to template on any AI failure."""
    if OPENAI_API_KEY:
        try:
            return _openai_generate(data)
        except Exception as e:
            print(f"[ai_service] OpenAI failed, falling back to template: {e}")
    return _template_generate(data)
