"""Backend port of the frontend's LEGAL_SECTIONS (Dashboardpage.jsx).

Kept here (not imported cross-language) so the RAG corpus can index this
content on the backend. Content matches the frontend verbatim; if you
change one, change the other.
"""
from typing import Dict

LEGAL_SECTIONS: Dict[str, Dict] = {
    "498a": {
        "section": "Section 498A IPC",
        "title": "Cruelty by Husband / Relatives",
        "desc": "Deals with cruelty by a husband or his relatives towards a married woman. Cognizable, non-bailable and non-compoundable offence.",
        "punishment": "Imprisonment up to 3 years + fine",
        "applies": "Domestic cruelty, dowry harassment, mental/physical abuse by husband or in-laws",
        "how_to_file": "File FIR at nearest police station. Police MUST register it.",
    },
    "354": {
        "section": "Section 354 IPC",
        "title": "Assault / Criminal Force on Woman",
        "desc": "Assault or criminal force with intent to outrage a woman's modesty. Covers unwanted touching, groping, and physical assault.",
        "punishment": "1-5 years imprisonment + fine",
        "applies": "Physical assault, groping, unwanted touch, outrage of modesty",
        "how_to_file": "File FIR immediately. Zero FIR at any police station.",
    },
    "354d": {
        "section": "Section 354D IPC",
        "title": "Stalking",
        "desc": "Following, contacting, or monitoring a woman despite her clear disinterest. Online and offline stalking both covered.",
        "punishment": "First offence: up to 3 years. Repeat: up to 5 years.",
        "applies": "Following, monitoring social media, repeated unwanted contact, GPS tracking",
        "how_to_file": "File FIR under 354D. For online stalking, also file at cybercrime.gov.in.",
    },
    "375": {
        "section": "Section 375/376 IPC",
        "title": "Rape",
        "desc": "Covers all forms of sexual assault. Zero FIR can be filed at any police station.",
        "punishment": "Minimum 7 years, can extend to life imprisonment",
        "applies": "Sexual assault, non-consensual intercourse",
        "how_to_file": "Go to any police station — Zero FIR is your right. Request a female officer. Get MLC from government hospital.",
    },
    "66c": {
        "section": "Section 66C IT Act",
        "title": "Identity Theft Online",
        "desc": "Fraudulently using someone's electronic signature, password or unique identification feature.",
        "punishment": "Up to 3 years + fine up to Rs 1 lakh",
        "applies": "Hacking accounts, using someone's password, fake profiles",
        "how_to_file": "File at cybercrime.gov.in or nearest Cyber Crime Cell.",
    },
    "66e": {
        "section": "Section 66E IT Act",
        "title": "Privacy Violation Online",
        "desc": "Publishing private images/videos of a person without consent. Covers morphed images and non-consensual intimate content.",
        "punishment": "Up to 3 years + fine up to Rs 2 lakh",
        "applies": "Morphed photos, private video sharing, revenge porn",
        "how_to_file": "File at cybercrime.gov.in — select 'Women/Child Related Crime'.",
    },
    "67": {
        "section": "Section 67 IT Act",
        "title": "Publishing Obscene Content Online",
        "desc": "Publishing or transmitting obscene content in electronic form, including social media.",
        "punishment": "First: 3 years + Rs 5 lakh. Repeat: 5 years + Rs 10 lakh.",
        "applies": "Sharing obscene photos/videos online, sending obscene content",
        "how_to_file": "Report to cybercrime.gov.in and also to the platform.",
    },
    "384": {
        "section": "Section 384 IPC",
        "title": "Extortion / Blackmail",
        "desc": "Putting a person in fear of injury and inducing them to deliver property or comply with demands.",
        "punishment": "Up to 3 years imprisonment, or fine, or both",
        "applies": "Blackmail, demanding money under threats, threatening to release private content",
        "how_to_file": "File FIR immediately. Do NOT pay. For online blackmail, file at cybercrime.gov.in.",
    },
    "posh": {
        "section": "POSH Act 2013",
        "title": "Prevention of Sexual Harassment at Workplace",
        "desc": "Every organisation with 10+ employees must have an Internal Complaints Committee (ICC). File within 3 months of incident.",
        "punishment": "Compensation, disciplinary action, criminal proceedings",
        "applies": "Sexual harassment at workplace, hostile work environment",
        "how_to_file": "File written complaint with your company's ICC. If no ICC, file with Local Complaints Committee. As of 2024, complaints can also be filed via the SHe-Box portal (shebox.wcd.gov.in), which routes the complaint to the authority with jurisdiction.",
    },
    "pwdva": {
        "section": "PWDVA 2005",
        "title": "Protection of Women from Domestic Violence Act",
        "desc": "Provides civil remedies including protection orders, residence orders, and monetary relief. Faster than criminal proceedings.",
        "punishment": "Protection orders, custody orders, monetary compensation, residence rights",
        "applies": "Physical, sexual, verbal, emotional and economic abuse at home",
        "how_to_file": "Contact a Protection Officer (free government service) or file before a Magistrate.",
    },
    "dowry": {
        "section": "Dowry Prohibition Act 1961",
        "title": "Prohibition of Dowry Demands",
        "desc": "Giving and taking dowry is illegal. Any demand before, at, or after marriage is a criminal offence.",
        "punishment": "Minimum 5 years + Rs 15,000 fine or value of dowry (whichever higher)",
        "applies": "Demands for cash, gold, property, vehicles in connection with marriage",
        "how_to_file": "File FIR under Section 498A IPC + Dowry Prohibition Act.",
    },
    "nalsa": {
        "section": "Legal Services Authorities Act 1987",
        "title": "Right to Free Legal Aid",
        "desc": "Every woman is entitled to FREE legal representation regardless of income, per NALSA's mandate to provide free legal services to weaker sections of society. The exact eligibility categories are set out in the Act's Section 12 and NALSA's regulations, not fully detailed on the NALSA homepage.",
        "punishment": "N/A — this is your right as a citizen",
        "applies": "All women regardless of income level",
        "how_to_file": "Call NALSA helpline 15100 or visit your District Legal Services Authority. Apply online via the Legal Aid Application on nalsa.gov.in.",
    },
}
