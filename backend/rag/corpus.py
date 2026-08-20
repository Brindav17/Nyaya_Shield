"""Builds the RAG document corpus.

Every document here has a real, checkable provenance — either:
  (a) this app's own curated guidance (logic/classifier.py, rag/legal_sections.py),
      already reviewed and now cited (see backend/logic/classifier.py LAW_SOURCES), or
  (b) text pulled directly from an official government page that was
      live-fetched and verified while building this feature (see SECURITY.md
      for the fetch dates and URLs).
Nothing here is invented statute text — where we don't have verified
detail (e.g. NALSA's exact eligibility categories), the document says so
explicitly rather than guessing, so retrieval-and-generation can surface
that honestly instead of fabricating specifics.
"""
from dataclasses import dataclass
from typing import List, Optional

from logic.classifier import CATEGORY_LAWS, GUIDANCE_EXTRA, source_for_law
from rag.legal_sections import LEGAL_SECTIONS


@dataclass
class Document:
    id: str
    title: str
    text: str
    source_url: Optional[str]
    source_label: str
    category: str


def _category_documents() -> List[Document]:
    docs = []
    for cat, laws_info in CATEGORY_LAWS.items():
        extra = GUIDANCE_EXTRA.get(cat, {})
        parts = [
            f"{laws_info['title']} ({cat}).",
            f"Applicable laws: {', '.join(laws_info['laws'])}.",
            f"Authority to approach: {laws_info['authority']}.",
        ]
        if extra.get("steps"):
            parts.append("Recommended immediate steps: " + "; ".join(extra["steps"]) + ".")
        if extra.get("evidence"):
            parts.append("Evidence to collect: " + "; ".join(extra["evidence"]) + ".")
        if extra.get("where"):
            parts.append("Where to go: " + "; ".join(extra["where"]) + ".")
        if extra.get("helplines"):
            parts.append("Helplines: " + "; ".join(extra["helplines"]) + ".")

        # Attach the first verified citation for this category's laws, if any.
        source_url, source_label = None, "Nyaya Shield curated guide"
        for law in laws_info["laws"]:
            src = source_for_law(law)
            if src:
                source_url, source_label = src["url"], src["label"]
                break

        docs.append(Document(
            id=f"category:{cat}",
            title=laws_info["title"],
            text=" ".join(parts),
            source_url=source_url,
            source_label=source_label,
            category=cat,
        ))
    return docs


def _legal_section_documents() -> List[Document]:
    docs = []
    for key, s in LEGAL_SECTIONS.items():
        text = (
            f"{s['section']} — {s['title']}. {s['desc']} "
            f"Punishment: {s['punishment']}. Applies to: {s['applies']}. "
            f"How to file: {s['how_to_file']}"
        )
        src = source_for_law(s["section"])
        docs.append(Document(
            id=f"legal_section:{key}",
            title=s["section"] + " — " + s["title"],
            text=text,
            source_url=src["url"] if src else None,
            source_label=src["label"] if src else "Nyaya Shield curated guide",
            category="legal_section",
        ))
    return docs


def _official_portal_documents() -> List[Document]:
    """Text pulled directly from official government pages (live-fetched
    and verified while building this feature). Marked with their real URL."""
    return [
        Document(
            id="portal:nalsa_eligibility",
            title="Free Legal Aid Eligibility (NALSA)",
            text=(
                "NALSA (National Legal Services Authority) was constituted under the "
                "Legal Services Authorities Act, 1987 to provide free legal services to "
                "weaker sections of society. Every woman is entitled to free legal aid "
                "regardless of income level, under Section 12 of the Act. Applications "
                "can be made online via the Legal Aid Application on the LSAMS system at "
                "nalsa.gov.in, or by calling the NALSA helpline 15100, or by visiting "
                "your District Legal Services Authority in person. Note: the exact "
                "detailed eligibility categories for other applicants are set out in the "
                "Act and NALSA's regulations, not summarized on the NALSA homepage — for "
                "categories other than women, verify with your DLSA."
            ),
            source_url="https://nalsa.gov.in/",
            source_label="NALSA official website (fetched live)",
            category="legal_aid",
        ),
        Document(
            id="portal:ncw_process",
            title="How the National Commission for Women handles complaints",
            text=(
                "The National Commission for Women (NCW) handles complaints through "
                "specialized cells: the Complaint & Investigation Cell (general complaints "
                "from women), the NRI Cell (complaints against Non-Resident Indians), and "
                "a Suo-motu Cell (cases the Commission initiates on its own). Complaints "
                "can be filed via the Online Complaints Registration portal at "
                "ncwapps.nic.in, by calling the 24x7 NCW helpline at 14490, or by physical "
                "submission to the Commission. Complainants can check status through the "
                "portal's 'Status of a Complaint Filed' section. The NCW's Standard "
                "Operating Procedures, 2023 govern how the Complaint and Investigation "
                "Cell handles and closes complaints, but exact resolution timelines are "
                "not published on the public site."
            ),
            source_url="https://www.ncw.gov.in/",
            source_label="NCW official website (fetched live)",
            category="ncw",
        ),
        Document(
            id="portal:shebox_process",
            title="How SHe-Box (POSH complaint portal) works",
            text=(
                "SHe-Box (shebox.wcd.gov.in) is the Ministry of Women and Child "
                "Development's single-window portal for workplace sexual harassment "
                "complaints under the POSH Act, 2013. Filing starts with identifying "
                "whether the workplace is Central Government, State Government, or "
                "Private Sector, then selecting from listed categories of sexual "
                "harassment (including physical contact, hostile work environment, or "
                "unwelcome conduct of a sexual nature). Once submitted, the complaint is "
                "sent directly to the authority with jurisdiction to act on it — for a "
                "private-sector workplace, that is typically the employer's Internal "
                "Committee (IC). Progress can be tracked via the portal or the Mission "
                "Shakti app. The public-facing page does not specify whether anonymous "
                "filing is supported or exact response timelines — check the portal's "
                "Complainant/Aggrieved user manual for those specifics before relying on them."
            ),
            source_url="https://shebox.wcd.gov.in/",
            source_label="SHe-Box official portal (fetched live)",
            category="workplace",
        ),
        Document(
            id="portal:cybercrime_categories",
            title="What can be reported on the National Cyber Crime Reporting Portal",
            text=(
                "cybercrime.gov.in accepts complaints in three categories: Women/Children "
                "Related Crime, Financial Fraud, and Other Cyber Crime. For Women/Child "
                "related crime specifically, the portal offers two filing paths: "
                "'Register ANONYMOUSLY' (report without tracking) or 'Register & TRACK' "
                "(report with a trackable case). This is the correct portal for reporting "
                "revenge porn, morphed images, online stalking, cyberbullying, account "
                "hacking, and similar online offences against women. After filing, "
                "complaints can be tracked via the portal's 'Track your Complaint' option."
            ),
            source_url="https://cybercrime.gov.in/",
            source_label="National Cyber Crime Reporting Portal (fetched live)",
            category="cyber",
        ),
        Document(
            id="note:bns_transition",
            title="IPC sections have been replaced by the Bharatiya Nyaya Sanhita (BNS), 2023",
            text=(
                "The Bharatiya Nyaya Sanhita (BNS), 2023 came into force on 1 July 2024 "
                "and replaced the Indian Penal Code (IPC), 1860 for criminal offences. If "
                "an offence was committed before 1 July 2024, the IPC applies; if "
                "committed on or after 1 July 2024, the BNS applies instead. Similarly, "
                "the Bharatiya Nagarik Suraksha Sanhita (BNSS), 2023 replaced the Code of "
                "Criminal Procedure (CrPC), 1973, governing FIR registration and "
                "investigation procedure from the same date. This app does not have a "
                "verified IPC-to-BNS section-number mapping, so specific IPC section "
                "numbers referenced elsewhere (e.g. 'Section 498A IPC') should be treated "
                "as the historically-known reference; for incidents from 1 July 2024 "
                "onward, the equivalent BNS provision applies and should be confirmed "
                "with a police station or lawyer rather than assumed from the IPC number."
            ),
            source_url="https://www.indiacode.nic.in/handle/123456789/20062",
            source_label="Bharatiya Nyaya Sanhita, 2023 — India Code",
            category="legal_note",
        ),
    ]


def build_corpus() -> List[Document]:
    return _category_documents() + _legal_section_documents() + _official_portal_documents()
