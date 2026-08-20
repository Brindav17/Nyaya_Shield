"""
Complaint-category classification for the chat assistant.

This module is the single place that decides "what is this user talking
about?". It started life as a keyword-matching function hand-written in the
frontend chat UI (frontend/src/pages/Dashboardpage.jsx) and a small
knowledge base prototyped in the "WOmenn_SHELTER (1).ipynb" notebook
(a RAG experiment over the same eight situations). Both are folded in here
so there is one authoritative, testable, backend implementation.

v2 upgrade path
----------------
`classify()` is intentionally the *only* function callers depend on —
routes/chat.py and services/ai_service.py never look at CATEGORY_KEYWORDS
directly. That means swapping the keyword matcher for something smarter
later (TF-IDF, embeddings, a small trained model) only requires editing
this file and keeping the same `classify(text) -> (category, confidence)`
signature. As a bonus, a basic TF-IDF + cosine-similarity classifier is
implemented below (`_classify_tfidf`) and can be switched on via the
CLASSIFIER_MODE=tfidf env var — it is optional, off by default, and not
required for the app to work.
"""
import math
import re
from collections import Counter
from typing import Dict, List, Optional, Tuple

from app.config import CLASSIFIER_MODE
from services.ai_service import CATEGORY_LAWS

CATEGORIES = [
    "dowry",
    "domestic",
    "cyber",
    "stalking",
    "workplace",
    "blackmail",
    "assault",
    "general",
]

# Keyword lists ported from the frontend's classify() (Dashboardpage.jsx).
# Kept multilingual (English / Hindi / Kannada) to match the trilingual chat UI.
CATEGORY_KEYWORDS: Dict[str, List[str]] = {
    "dowry": [
        "dowry", "दहेज", "ವರದಕ್ಷಿಣೆ",
    ],
    "domestic": [
        "domestic", "husband beat", "घरेलू", "ಗೃಹ ಹಿಂಸೆ", "husband hit",
        "पति", "ಪತಿ", "husband",
    ],
    "cyber": [
        "cyber", "online", "hack", "साइबर", "ಸೈಬರ್", "photo share",
        "morphed",
    ],
    "stalking": [
        "stalk", "follow me", "पीछा", "ಬೆನ್ನಟ್ಟ",
    ],
    "workplace": [
        "workplace", "office", "कार्यस्थल", "ಕೆಲಸದ ಸ್ಥಳ", "boss harass",
    ],
    "blackmail": [
        "blackmail", "extort", "ब्लैकमेल", "ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್", "threat money",
    ],
    "assault": [
        "assault", "rape", "molest", "बलात्कार", "ಅತ್ಯಾಚಾರ", "touch wrong",
    ],
}

# Two-keyword AND-conditions from the original frontend logic (e.g. "demand"
# only means dowry when paired with "marriage").
_AND_CONDITIONS: List[Tuple[str, str, str]] = [
    ("dowry", "demand", "marriage"),
    ("domestic", "husband", "hit"),
    ("cyber", "photo", "share"),
    ("workplace", "boss", "harass"),
    ("blackmail", "threat", "money"),
    ("assault", "touch", "wrong"),
]

# Guidance content (steps / evidence to collect / where to go) — ported from
# the frontend's RESPONSE_CONTENT (English) and the notebook's knowledge
# base. Applicable laws + authority are NOT duplicated here — they already
# live in services.ai_service.CATEGORY_LAWS and are merged in at lookup time.
GUIDANCE_EXTRA: Dict[str, Dict[str, List[str]]] = {
    "dowry": {
        "steps": [
            "Ensure your immediate safety — leave if threatened",
            "Document all demands (screenshots, messages, voice recordings)",
            "Note exact dates, times and witnesses",
            "Inform a trusted family member right away",
        ],
        "evidence": [
            "WhatsApp/text messages demanding dowry",
            "Bank transaction records",
            "Audio/video recordings of threats",
            "Witness testimonies",
        ],
        "where": [
            "Police station — FIR under Section 498A IPC",
            "National Commission for Women (ncwapps.nic.in)",
            "Dowry Prohibition Officer in your district",
        ],
        "helplines": ["Women Helpline: 1091", "NCW Helpline: 14490"],
    },
    "domestic": {
        "steps": [
            "Get to a safe place immediately",
            "Call the Women Helpline now",
            "Document injuries with timestamped photos",
            "Seek medical attention — request an MLC (Medico-Legal Certificate)",
        ],
        "evidence": [
            "Medical records and MLC",
            "Photographs of injuries",
            "Call logs and message screenshots",
            "Witness statements",
        ],
        "where": [
            "Nearest Police Station — file an FIR",
            "Protection Officer in your district (free)",
            "National Commission for Women",
        ],
        "helplines": ["Women Helpline: 181 / 1091", "Police: 100"],
    },
    "cyber": {
        "steps": [
            "Screenshot EVERYTHING now — profiles, messages, posts, URLs",
            "Do NOT delete any evidence",
            "Block the person only AFTER taking screenshots",
            "Report content to the platform immediately",
        ],
        "evidence": [
            "Screenshots of all harassment",
            "URLs of offensive content",
            "Email headers if via email",
            "Profile details of the harasser",
        ],
        "where": [
            "National Cyber Crime Reporting Portal: cybercrime.gov.in",
            "Local Cyber Crime Cell",
            "NCW Online Complaint Portal",
        ],
        "helplines": ["Cyber Crime Helpline: 1930"],
    },
    "stalking": {
        "steps": [
            "Note every incident with exact date, time, location",
            "Tell trusted people about the stalker",
            "Vary your daily routines and routes",
            "Apply for a restraining order through a magistrate",
        ],
        "evidence": [
            "Incident diary with dates, times, locations",
            "Screenshots of online stalking",
            "Witness statements",
            "CCTV footage if available",
        ],
        "where": [
            "Police complaint under Section 354D IPC",
            "Magistrate for restraining order",
            "National Commission for Women",
        ],
        "helplines": ["Women Helpline: 1091", "Police: 100"],
    },
    "workplace": {
        "steps": [
            "Report to your Internal Complaints Committee (ICC) in writing",
            "Keep a detailed diary of all incidents",
            "Preserve all evidence — emails, messages, witnesses",
            "You have 3 months from the last incident to file",
            "Document any threat of retaliation itself (e.g. threats to get you "
            "fired) — retaliation for reporting harassment is treated as a "
            "separate violation, not something you have to just accept",
            "Do not resign preemptively — courts have held that terminating or "
            "otherwise penalising an employee during or after a pending "
            "harassment complaint attracts strict legal scrutiny and can itself "
            "be challenged as illegal",
        ],
        "evidence": [
            "Email and message threads",
            "Detailed incident diary",
            "Witness names and contacts",
            "HR communications",
            "Any messages or witnesses to a retaliation threat (e.g. 'I'll get you fired')",
        ],
        "where": [
            "Internal Complaints Committee (ICC)",
            "Local Complaints Committee if no ICC",
            "Labour Commissioner's office",
        ],
        "helplines": ["SHe-Box Portal: shebox.wcd.gov.in"],
    },
    "blackmail": {
        "steps": [
            "Do NOT pay or comply under any circumstances",
            "Screenshot all threat messages immediately",
            "Block only AFTER collecting all evidence",
            "Contact police immediately — this is a cognizable offence",
        ],
        "evidence": [
            "Screenshots of all threat messages",
            "Call recordings if possible",
            "Email evidence with full headers",
        ],
        "where": [
            "Cyber Crime Cell (cybercrime.gov.in)",
            "Nearest Police Station — Section 384 IPC",
            "National Commission for Women",
        ],
        "helplines": ["Cyber Crime Helpline: 1930", "Police: 100"],
    },
    "assault": {
        "steps": [
            "Seek immediate medical attention — get an MLC",
            "Do NOT bathe or change clothes before medical exam",
            "Call the Women Helpline or Police NOW",
            "File a Zero FIR at ANY police station — it's your right",
        ],
        "evidence": [
            "Medico-Legal Certificate (MLC) — critical",
            "Clothing preserved in a paper bag",
            "CCTV footage from the location",
            "Witness statements",
        ],
        "where": [
            "ANY Police Station — Zero FIR",
            "Government Hospital — request MLC",
            "One Stop Centre",
        ],
        "helplines": ["Women Helpline: 1091", "Police / Emergency: 100 / 112"],
    },
    "general": {
        "steps": [
            "Describe your situation in your own words so we can guide you accurately",
            "Note down dates, times, and locations of anything relevant",
            "Save any messages, photos, or documents related to the incident",
        ],
        "evidence": ["Any documents, screenshots, or messages related to the incident"],
        "where": ["Nearest Police Station", "National Commission for Women"],
        "helplines": ["Women Helpline: 1091 / 181", "NALSA Free Legal Aid: 15100"],
    },
}


# Verified citation sources for the laws named above. Each entry is
# (substring to match against a law name, source URL, human label). Checked
# in order, so more specific acts are listed before the IPC/CrPC catch-alls.
# Every URL here was live-checked before being added — see SECURITY.md.
# Deliberately conservative: if a law isn't in this list, no link is shown
# for it rather than guessing one (matches the "don't cite what you can't
# source" rule this list exists to enforce).
LAW_SOURCES: List[Tuple[str, str, str]] = [
    ("PWDVA", "https://www.indiacode.nic.in/handle/123456789/2021",
     "Protection of Women from Domestic Violence Act, 2005 — India Code"),
    ("Domestic Violence Act", "https://www.indiacode.nic.in/handle/123456789/2021",
     "Protection of Women from Domestic Violence Act, 2005 — India Code"),
    ("Dowry Prohibition", "https://www.indiacode.nic.in/handle/123456789/1679",
     "Dowry Prohibition Act, 1961 — India Code"),
    ("POSH", "https://www.indiacode.nic.in/handle/123456789/2104",
     "Sexual Harassment of Women at Workplace Act, 2013 — India Code"),
    ("POCSO", "https://www.indiacode.nic.in/handle/123456789/2079",
     "Protection of Children from Sexual Offences Act, 2012 — India Code"),
    ("National Commission for Women Act", "https://www.indiacode.nic.in/handle/123456789/1944",
     "National Commission for Women Act, 1990 — India Code"),
    ("Legal Services Authorities Act", "https://www.indiacode.nic.in/handle/123456789/1925",
     "Legal Services Authorities Act, 1987 — India Code"),
    ("NALSA", "https://www.indiacode.nic.in/handle/123456789/1925",
     "Legal Services Authorities Act, 1987 — India Code"),
    ("IT Act", "https://www.indiacode.nic.in/handle/123456789/13116",
     "Information Technology Act, 2000 — India Code"),
    ("66C", "https://www.indiacode.nic.in/handle/123456789/13116",
     "Information Technology Act, 2000 — India Code"),
    ("66E", "https://www.indiacode.nic.in/handle/123456789/13116",
     "Information Technology Act, 2000 — India Code"),
    ("Section 67", "https://www.indiacode.nic.in/handle/123456789/13116",
     "Information Technology Act, 2000 — India Code"),
    # BNS 2023 replaced the IPC for offences on/after 1 July 2024; IPC still
    # applies to older incidents. We don't have verified individual
    # IPC-to-BNS section-number mappings, so we cite the current Act itself
    # rather than guess a specific BNS section number.
    ("CrPC", "https://www.indiacode.nic.in/handle/123456789/20099",
     "Bharatiya Nagarik Suraksha Sanhita, 2023 — supersedes the CrPC from 1 Jul 2024 — India Code"),
    ("IPC", "https://www.indiacode.nic.in/handle/123456789/20062",
     "Bharatiya Nyaya Sanhita, 2023 — supersedes the IPC from 1 Jul 2024 — India Code"),
]


def source_for_law(law_name: str) -> Dict[str, str] | None:
    """Best-effort citation lookup. Returns None (no link) rather than
    guessing when a law isn't in the verified LAW_SOURCES list above."""
    for needle, url, label in LAW_SOURCES:
        if needle.lower() in law_name.lower():
            return {"law": law_name, "url": url, "label": label}
    return None


def _levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if len(a) < len(b):
        a, b = b, a
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        curr = [i] + [0] * len(b)
        for j, cb in enumerate(b, 1):
            curr[j] = min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + (ca != cb))
        prev = curr
    return prev[-1]


def _fuzzy_keyword_in_text(keyword: str, text_lower: str, max_distance: int = 1) -> bool:
    """Typo-tolerant version of `keyword in text_lower`.

    Real messages have typos ("asssaulting" for "assaulting") that break
    exact substring matching on exactly the situations this app most needs
    to catch. Deliberately conservative to avoid false positives: only
    applied to single-word keywords of 6+ characters (so short/common
    substrings like "hit" or "fir" are never fuzzy-matched), and only a
    single-character edit is tolerated.
    """
    if keyword in text_lower:
        return True
    if len(keyword) < 6 or " " in keyword:
        return False
    klen = len(keyword)
    for wlen in (klen - 1, klen, klen + 1):
        if wlen < 3:
            continue
        for i in range(max(len(text_lower) - wlen + 1, 0)):
            window = text_lower[i:i + wlen]
            if not window[0].isalpha():
                continue
            if _levenshtein(window, keyword) <= max_distance:
                return True
    return False


def _score_keyword_hits(text_lower: str, category: str) -> int:
    score = sum(
        1 for kw in CATEGORY_KEYWORDS.get(category, []) if _fuzzy_keyword_in_text(kw, text_lower)
    )
    for cat, a, b in _AND_CONDITIONS:
        if cat == category and a in text_lower and b in text_lower:
            score += 1
    return score


def _classify_keyword(text: str) -> Tuple[str, float]:
    text_lower = (text or "").lower()
    scores = {cat: _score_keyword_hits(text_lower, cat) for cat in CATEGORY_KEYWORDS}
    best_category = max(scores, key=scores.get)
    best_score = scores[best_category]
    if best_score == 0:
        return "general", 0.3
    # Confidence rises with keyword hits but never claims certainty.
    confidence = min(0.5 + 0.15 * best_score, 0.95)
    return best_category, round(confidence, 2)


# ---------------------------------------------------------------------------
# Optional v2 classifier: tiny pure-Python TF-IDF + cosine similarity.
# No extra dependencies (no scikit-learn) — good enough as a bonus/demo of
# the upgrade path, not meant to replace a real ML classifier.
# ---------------------------------------------------------------------------
_TOKEN_RE = re.compile(r"[a-zA-Z]+")


def _tokenize(text: str) -> List[str]:
    return _TOKEN_RE.findall(text.lower())


def _build_tfidf_corpus() -> Dict[str, Counter]:
    corpus = {}
    for cat, keywords in CATEGORY_KEYWORDS.items():
        tokens = []
        for kw in keywords:
            tokens.extend(_tokenize(kw))
        extra = GUIDANCE_EXTRA.get(cat, {})
        for field in ("steps", "evidence", "where"):
            for line in extra.get(field, []):
                tokens.extend(_tokenize(line))
        corpus[cat] = Counter(tokens)
    return corpus


_TFIDF_CORPUS = _build_tfidf_corpus()


def _cosine(a: Counter, b: Counter) -> float:
    common = set(a) & set(b)
    dot = sum(a[t] * b[t] for t in common)
    norm_a = math.sqrt(sum(v * v for v in a.values()))
    norm_b = math.sqrt(sum(v * v for v in b.values()))
    if norm_a == 0 or norm_b == 0:
        return 0.0
    return dot / (norm_a * norm_b)


def _classify_tfidf(text: str) -> Tuple[str, float]:
    query_vec = Counter(_tokenize(text))
    if not query_vec:
        return "general", 0.3
    scores = {cat: _cosine(query_vec, vec) for cat, vec in _TFIDF_CORPUS.items()}
    best_category = max(scores, key=scores.get)
    best_score = scores[best_category]
    if best_score <= 0:
        return "general", 0.3
    return best_category, round(min(best_score, 0.95), 2)


def classify(text: str) -> Tuple[str, float]:
    """Classify free-text into one of CATEGORIES. Returns (category, confidence)."""
    if CLASSIFIER_MODE == "tfidf":
        return _classify_tfidf(text)
    return _classify_keyword(text)


def classify_legal_section(text: str) -> Optional[str]:
    """Detects a lookup for a *specific* named law/section (e.g. "what does
    POSH act say") as opposed to a situational narrative. Ported from the
    frontend's legal_* checks in Dashboardpage.jsx's classify(). Returns a
    key into rag/legal_sections.py's LEGAL_SECTIONS, or None.

    Kept separate from classify() (the 8 broad situational categories)
    because it answers a different question: "which specific law is this
    about?" rather than "what kind of incident is this?". Used by the
    /api/legal-qa fallback path so it can give a precise answer instead of
    falling all the way back to a generic category.
    """
    m = text.lower()
    if "498a" in m or "498 a" in m or ("section" in m and "498" in m):
        return "498a"
    if ("354d" in m or "354 d" in m) and ("stalk" in m or "section" in m):
        return "354d"
    if "354" in m and "354d" not in m and "section" in m:
        return "354"
    if ("375" in m or "376" in m) and "section" in m:
        return "375"
    if "66c" in m or ("66" in m and "identity" in m):
        return "66c"
    if "66e" in m or ("66" in m and "privacy" in m):
        return "66e"
    if ("67" in m and "it act" in m) or "section 67" in m:
        return "67"
    if "384" in m and "section" in m:
        return "384"
    if "posh" in m or "prevention of sexual harassment" in m or ("workplace" in m and "act" in m):
        return "posh"
    if "pwdva" in m or "domestic violence act" in m or "protection of women" in m:
        return "pwdva"
    if "dowry prohibition" in m:
        return "dowry"
    if "nalsa" in m or "legal aid" in m or ("free" in m and "lawyer" in m):
        return "nalsa"
    return None


def get_guidance(category: str) -> Dict:
    """Merged guidance for a category: laws/authority (ai_service) + steps/evidence/where (here)."""
    category = category if category in CATEGORIES else "general"
    laws_info = CATEGORY_LAWS.get(category, CATEGORY_LAWS["general"])
    extra = GUIDANCE_EXTRA.get(category, GUIDANCE_EXTRA["general"])
    law_sources = [
        src for src in (source_for_law(law) for law in laws_info["laws"]) if src
    ]
    return {
        "category": category,
        "title": laws_info["title"],
        "applicable_laws": laws_info["laws"],
        "law_sources": law_sources,  # only laws with a verified citation
        "authority": laws_info["authority"],
        **extra,
    }
