import { useState, useEffect, useRef } from "react";
import { chatApi, legalQaApi } from "../api";

// ── TRANSLATIONS ─────────────────────────────────────────────────────────────
const T = {
  en: {
    title: "AI Legal", titleItalic: "Assistant",
    subtitle: "Describe your situation — I'll guide you step by step",
    secure: "Secure & Private",
    clearHistory: "Clear History",
    quickActions: "Quick Actions",
    browseIssue: "Browse by Issue",
    emergency: "🚨 Emergency",
    yourRights: "Your Rights",
    nextSteps: "📋 Next Steps",
    nextStepsDesc: "After chatting, generate your official complaint and upload evidence.",
    generateComplaint: "Generate Complaint →",
    officialPortals: "Official Portals",
    inputPlaceholder: "Describe your situation, ask about any legal section… (Enter to send)",
    send: "Send →",
    voiceHint: "🎤 Click mic to speak in English",
    listening: "🔴 Listening in English...",
    voiceLang: "en-IN",
    suggestions: ["My husband is threatening me", "How do I file at NCW?", "How to file an FIR?", "I'm being stalked online", "What is Section 498A?", "I need free legal help"],
    quickActionsList: [
      { label: "Generate Complaint", icon: "📄" },
      { label: "Upload Evidence", icon: "🔐" },
      { label: "File Online FIR", icon: "🌐" },
      { label: "NCW Complaint", icon: "⚖️" },
      { label: "SHe-Box (Workplace)", icon: "🏢" },
    ],
    rightsList: [
      { r: "Zero FIR", d: "File at any police station, any jurisdiction" },
      { r: "Free Legal Aid", d: "Every woman gets free legal services" },
      { r: "Anonymity", d: "Identity protected in all proceedings" },
      { r: "Compensation", d: "You may be entitled to monetary relief" },
      { r: "MLC Right", d: "Government hospitals cannot deny MLC" },
    ],
    welcomeMsg: (name) => `Hello ${name}! I'm your Nyaya Shield AI Legal Assistant. I'm here to guide you through any legal situation. Ask me about legal sections, how to file complaints, or describe your situation. 💛`,
    welcomeSteps: ["Describe your situation in your own words", "Ask about any legal section (e.g. 'What is Section 498A?')", "Click any category on the left to get started", "Say 'file NCW complaint' or 'file FIR' for step-by-step guide"],
  },
  hi: {
    title: "AI कानूनी", titleItalic: "सहायक",
    subtitle: "अपनी स्थिति बताएं — मैं आपको हर कदम पर मार्गदर्शन करूंगी",
    secure: "सुरक्षित और निजी",
    clearHistory: "इतिहास साफ करें",
    quickActions: "त्वरित कार्य",
    browseIssue: "समस्या से खोजें",
    emergency: "🚨 आपातकाल",
    yourRights: "आपके अधिकार",
    nextSteps: "📋 अगले कदम",
    nextStepsDesc: "चैट के बाद, अपनी शिकायत बनाएं और साक्ष्य अपलोड करें।",
    generateComplaint: "शिकायत बनाएं →",
    officialPortals: "सरकारी पोर्टल",
    inputPlaceholder: "अपनी स्थिति बताएं या कोई भी कानूनी प्रश्न पूछें… (भेजने के लिए Enter दबाएं)",
    send: "भेजें →",
    voiceHint: "🎤 हिंदी में बोलने के लिए माइक दबाएं",
    listening: "🔴 हिंदी में सुन रहा है...",
    voiceLang: "hi-IN",
    suggestions: ["मेरे पति मुझे धमकी दे रहे हैं", "NCW में शिकायत कैसे करें?", "FIR कैसे दर्ज करें?", "मुझे ऑनलाइन परेशान किया जा रहा है", "धारा 498A क्या है?", "मुझे मुफ्त कानूनी सहायता चाहिए"],
    quickActionsList: [
      { label: "शिकायत बनाएं", icon: "📄" },
      { label: "साक्ष्य अपलोड करें", icon: "🔐" },
      { label: "ऑनलाइन FIR दर्ज करें", icon: "🌐" },
      { label: "NCW शिकायत", icon: "⚖️" },
      { label: "SHe-Box (कार्यस्थल)", icon: "🏢" },
    ],
    rightsList: [
      { r: "जीरो FIR", d: "किसी भी पुलिस थाने में शिकायत दर्ज करें" },
      { r: "मुफ्त कानूनी सहायता", d: "हर महिला को मुफ्त कानूनी सेवाएं मिलती हैं" },
      { r: "गुमनामी", d: "सभी कार्यवाही में पहचान सुरक्षित" },
      { r: "मुआवजा", d: "आप आर्थिक राहत पाने की हकदार हैं" },
      { r: "MLC अधिकार", d: "सरकारी अस्पताल MLC से मना नहीं कर सकते" },
    ],
    welcomeMsg: (name) => `नमस्ते ${name}! मैं आपकी न्याय शील्ड AI कानूनी सहायक हूं। मैं यहां आपकी हर कानूनी स्थिति में मार्गदर्शन करने के लिए हूं। कानूनी धाराओं के बारे में पूछें या अपनी स्थिति बताएं। 💛`,
    welcomeSteps: ["अपनी स्थिति अपने शब्दों में बताएं", "कोई भी कानूनी धारा पूछें (जैसे 'धारा 498A क्या है?')", "बाईं ओर किसी भी श्रेणी पर क्लिक करें", "'NCW शिकायत' या 'FIR दर्ज करें' कहें"],
  },
  kn: {
    title: "AI ಕಾನೂನು", titleItalic: "ಸಹಾಯಕ",
    subtitle: "ನಿಮ್ಮ ಪರಿಸ್ಥಿತಿ ವಿವರಿಸಿ — ನಾನು ಹಂತ ಹಂತವಾಗಿ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತೇನೆ",
    secure: "ಸುರಕ್ಷಿತ & ಖಾಸಗಿ",
    clearHistory: "ಇತಿಹಾಸ ತೆರವು",
    quickActions: "ತ್ವರಿತ ಕ್ರಿಯೆಗಳು",
    browseIssue: "ಸಮಸ್ಯೆಯ ಮೂಲಕ ಹುಡುಕಿ",
    emergency: "🚨 ತುರ್ತು",
    yourRights: "ನಿಮ್ಮ ಹಕ್ಕುಗಳು",
    nextSteps: "📋 ಮುಂದಿನ ಹಂತಗಳು",
    nextStepsDesc: "ಚಾಟ್ ನಂತರ, ನಿಮ್ಮ ದೂರು ರಚಿಸಿ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ.",
    generateComplaint: "ದೂರು ರಚಿಸಿ →",
    officialPortals: "ಅಧಿಕೃತ ಪೋರ್ಟಲ್‌ಗಳು",
    inputPlaceholder: "ನಿಮ್ಮ ಪರಿಸ್ಥಿತಿ ವಿವರಿಸಿ ಅಥವಾ ಯಾವುದೇ ಕಾನೂನು ಪ್ರಶ್ನೆ ಕೇಳಿ… (ಕಳುಹಿಸಲು Enter ಒತ್ತಿ)",
    send: "ಕಳುಹಿಸಿ →",
    voiceHint: "🎤 ಕನ್ನಡದಲ್ಲಿ ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿ",
    listening: "🔴 ಕನ್ನಡದಲ್ಲಿ ಆಲಿಸುತ್ತಿದೆ...",
    voiceLang: "kn-IN",
    suggestions: ["ನನ್ನ ಪತಿ ನನ್ನನ್ನು ಬೆದರಿಸುತ್ತಿದ್ದಾರೆ", "NCW ನಲ್ಲಿ ದೂರು ಹೇಗೆ ನೀಡಬೇಕು?", "FIR ಹೇಗೆ ದಾಖಲಿಸಬೇಕು?", "ನನ್ನನ್ನು ಆನ್‌ಲೈನ್‌ನಲ್ಲಿ ಕಿರುಕುಳ ನೀಡಲಾಗುತ್ತಿದೆ", "ಕಲಂ 498A ಏನು?", "ನನಗೆ ಉಚಿತ ಕಾನೂನು ಸಹಾಯ ಬೇಕು"],
    quickActionsList: [
      { label: "ದೂರು ರಚಿಸಿ", icon: "📄" },
      { label: "ಸಾಕ್ಷ್ಯ ಅಪ್‌ಲೋಡ್", icon: "🔐" },
      { label: "ಆನ್‌ಲೈನ್ FIR", icon: "🌐" },
      { label: "NCW ದೂರು", icon: "⚖️" },
      { label: "SHe-Box (ಕೆಲಸದ ಸ್ಥಳ)", icon: "🏢" },
    ],
    rightsList: [
      { r: "ಜೀರೋ FIR", d: "ಯಾವುದೇ ಪೊಲೀಸ್ ಠಾಣೆಯಲ್ಲಿ ದೂರು ದಾಖಲಿಸಿ" },
      { r: "ಉಚಿತ ಕಾನೂನು ಸಹಾಯ", d: "ಪ್ರತಿ ಮಹಿಳೆಗೆ ಉಚಿತ ಕಾನೂನು ಸೇವೆ ಲಭ್ಯ" },
      { r: "ಗುರುತು ರಕ್ಷಣೆ", d: "ಎಲ್ಲಾ ಪ್ರಕ್ರಿಯೆಗಳಲ್ಲಿ ಗುರುತು ಸುರಕ್ಷಿತ" },
      { r: "ಪರಿಹಾರ", d: "ನೀವು ಆರ್ಥಿಕ ಪರಿಹಾರಕ್ಕೆ ಅರ್ಹರಾಗಿರಬಹುದು" },
      { r: "MLC ಹಕ್ಕು", d: "ಸರ್ಕಾರಿ ಆಸ್ಪತ್ರೆಗಳು MLC ನಿರಾಕರಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ" },
    ],
    welcomeMsg: (name) => `ನಮಸ್ತೆ ${name}! ನಾನು ನಿಮ್ಮ ನ್ಯಾಯ ಶೀಲ್ಡ್ AI ಕಾನೂನು ಸಹಾಯಕ. ನಾನು ಯಾವುದೇ ಕಾನೂನು ಸಮಸ್ಯೆಯಲ್ಲಿ ನಿಮಗೆ ಮಾರ್ಗದರ್ಶನ ನೀಡಲು ಇಲ್ಲಿದ್ದೇನೆ. 💛`,
    welcomeSteps: ["ನಿಮ್ಮ ಪರಿಸ್ಥಿತಿಯನ್ನು ನಿಮ್ಮ ಮಾತುಗಳಲ್ಲಿ ವಿವರಿಸಿ", "ಯಾವುದೇ ಕಾನೂನು ಕಲಂ ಬಗ್ಗೆ ಕೇಳಿ (ಉದಾ. 'ಕಲಂ 498A ಏನು?')", "ಎಡಭಾಗದ ಯಾವುದೇ ವರ್ಗದ ಮೇಲೆ ಕ್ಲಿಕ್ ಮಾಡಿ", "'NCW ದೂರು' ಅಥವಾ 'FIR ದಾಖಲಿಸಿ' ಎಂದು ಹೇಳಿ"],
  }
};

// ── LEGAL SECTIONS (English only — legal precision required) ──────────────────
const LEGAL_SECTIONS = {
  "498a": { section: "Section 498A IPC", title: "Cruelty by Husband / Relatives", desc: "Deals with cruelty by a husband or his relatives towards a married woman. Cognizable, non-bailable and non-compoundable offence.", punishment: "Imprisonment up to 3 years + fine", applies: "Domestic cruelty, dowry harassment, mental/physical abuse by husband or in-laws", howToFile: "File FIR at nearest police station. Police MUST register it.", links: [{ label: "NCW Complaint →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }] },
  "354": { section: "Section 354 IPC", title: "Assault / Criminal Force on Woman", desc: "Assault or criminal force with intent to outrage a woman's modesty. Covers unwanted touching, groping, and physical assault.", punishment: "1–5 years imprisonment + fine", applies: "Physical assault, groping, unwanted touch, outrage of modesty", howToFile: "File FIR immediately. Zero FIR at any police station.", links: [{ label: "File FIR Guide →", url: "https://cybercrime.gov.in" }] },
  "354d": { section: "Section 354D IPC", title: "Stalking", desc: "Following, contacting, or monitoring a woman despite her clear disinterest. Online and offline stalking both covered.", punishment: "First offence: up to 3 years. Repeat: up to 5 years.", applies: "Following, monitoring social media, repeated unwanted contact, GPS tracking", howToFile: "File FIR under 354D. For online stalking, also file at cybercrime.gov.in.", links: [{ label: "Cyber Crime Portal →", url: "https://cybercrime.gov.in" }, { label: "NCW →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }] },
  "375": { section: "Section 375 IPC", title: "Rape", desc: "Covers all forms of sexual assault. Zero FIR can be filed at any police station.", punishment: "Minimum 7 years, can extend to life imprisonment", applies: "Sexual assault, non-consensual intercourse", howToFile: "Go to any police station — Zero FIR is your right. Request a female officer. Get MLC from government hospital.", links: [{ label: "One Stop Centre →", url: "https://wcd.gov.in/offerings/one-stop-centre-scheme" }] },
  "66c": { section: "Section 66C IT Act", title: "Identity Theft Online", desc: "Fraudulently using someone's electronic signature, password or unique identification feature.", punishment: "Up to 3 years + fine up to ₹1 lakh", applies: "Hacking accounts, using someone's password, fake profiles", howToFile: "File at cybercrime.gov.in or nearest Cyber Crime Cell.", links: [{ label: "Cyber Crime Portal →", url: "https://cybercrime.gov.in" }] },
  "66e": { section: "Section 66E IT Act", title: "Privacy Violation Online", desc: "Publishing private images/videos of a person without consent. Covers morphed images and non-consensual intimate content.", punishment: "Up to 3 years + fine up to ₹2 lakh", applies: "Morphed photos, private video sharing, revenge porn", howToFile: "File at cybercrime.gov.in — select 'Women/Child Related Crime'.", links: [{ label: "Cyber Crime Portal →", url: "https://cybercrime.gov.in" }] },
  "67": { section: "Section 67 IT Act", title: "Publishing Obscene Content Online", desc: "Publishing or transmitting obscene content in electronic form, including social media.", punishment: "First: 3 years + ₹5 lakh. Repeat: 5 years + ₹10 lakh.", applies: "Sharing obscene photos/videos online, sending obscene content", howToFile: "Report to cybercrime.gov.in and also to the platform.", links: [{ label: "Cyber Crime Portal →", url: "https://cybercrime.gov.in" }] },
  "384": { section: "Section 384 IPC", title: "Extortion / Blackmail", desc: "Putting a person in fear of injury and inducing them to deliver property or comply with demands.", punishment: "Up to 3 years imprisonment, or fine, or both", applies: "Blackmail, demanding money under threats, threatening to release private content", howToFile: "File FIR immediately. Do NOT pay. For online blackmail, file at cybercrime.gov.in.", links: [{ label: "Cyber Crime Portal →", url: "https://cybercrime.gov.in" }] },
  "posh": { section: "POSH Act 2013", title: "Prevention of Sexual Harassment at Workplace", desc: "Every organisation with 10+ employees must have an Internal Complaints Committee (ICC). File within 3 months of incident.", punishment: "Compensation, disciplinary action, criminal proceedings", applies: "Sexual harassment at workplace, hostile work environment", howToFile: "File written complaint with your company's ICC. If no ICC, file with Local Complaints Committee.", links: [{ label: "SHe-Box Portal →", url: "https://shebox.wcd.gov.in" }, { label: "NCW →", url: "https://ncwapps.nic.in" }] },
  "pwdva": { section: "PWDVA 2005", title: "Protection of Women from Domestic Violence Act", desc: "Provides civil remedies including protection orders, residence orders, and monetary relief. Faster than criminal proceedings.", punishment: "Protection orders, custody orders, monetary compensation, residence rights", applies: "Physical, sexual, verbal, emotional and economic abuse at home", howToFile: "Contact a Protection Officer (free government service) or file before a Magistrate.", links: [{ label: "Find Protection Officer →", url: "https://wcd.gov.in" }, { label: "NCW →", url: "https://ncwapps.nic.in" }] },
  "dowry": { section: "Dowry Prohibition Act 1961", title: "Prohibition of Dowry Demands", desc: "Giving and taking dowry is illegal. Any demand before, at, or after marriage is a criminal offence.", punishment: "Minimum 5 years + ₹15,000 fine or value of dowry (whichever higher)", applies: "Demands for cash, gold, property, vehicles in connection with marriage", howToFile: "File FIR under Section 498A IPC + Dowry Prohibition Act.", links: [{ label: "NCW Complaint →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }] },
  "nalsa": { section: "Legal Services Authorities Act 1987", title: "Right to Free Legal Aid", desc: "Every woman is entitled to FREE legal representation. You do not need to pay a single rupee.", punishment: "N/A — this is your right as a citizen", applies: "All women regardless of income level", howToFile: "Call NALSA helpline 15100 or visit your District Legal Services Authority.", links: [{ label: "NALSA Website →", url: "https://nalsa.gov.in" }, { label: "Find your DLSA →", url: "https://nalsa.gov.in/lsams/" }] },
};

// ── TRILINGUAL RESPONSE CONTENT ───────────────────────────────────────────────
// Each response key has content in en / hi / kn
const RESPONSE_CONTENT = {
  dowry: {
    en: {
      category: "Dowry Harassment", icon: "⚖️", color: "var(--rust)",
      message: "I hear you, and you are incredibly brave. Dowry demands are illegal under the Dowry Prohibition Act 1961 and Section 498A IPC. The law is fully on your side. 💛",
      steps: ["Ensure your immediate safety — leave if threatened", "Document all demands (screenshots, messages, voice recordings)", "Note exact dates, times and witnesses", "Inform a trusted family member right away"],
      evidence: ["WhatsApp/text messages demanding dowry", "Bank transaction records", "Audio/video recordings of threats", "Witness testimonies"],
      where: ["Police station — FIR under Section 498A IPC", "National Commission for Women (ncwapps.nic.in)", "Dowry Prohibition Officer in your district"],
      laws: ["Section 498A IPC", "Dowry Prohibition Act 1961", "PWDVA 2005"],
      links: [{ label: "File complaint at NCW →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "Would you like me to help you generate an official complaint document? Just say 'generate complaint'. 💪"
    },
    hi: {
      category: "दहेज उत्पीड़न", icon: "⚖️", color: "var(--rust)",
      message: "मैं आपकी बात सुन रही हूं, और आप बेहद साहसी हैं। दहेज की मांग दहेज निषेध अधिनियम 1961 और धारा 498A IPC के तहत अवैध है। कानून पूरी तरह आपके साथ है। 💛",
      steps: ["तुरंत सुरक्षित स्थान पर जाएं — धमकी मिलने पर घर छोड़ें", "सभी मांगों को दस्तावेज़ करें (स्क्रीनशॉट, संदेश, आवाज़ रिकॉर्डिंग)", "सटीक तारीखें, समय और गवाहों को नोट करें", "किसी विश्वसनीय परिवार के सदस्य को तुरंत सूचित करें"],
      evidence: ["दहेज मांगने वाले WhatsApp/SMS संदेश", "बैंक लेनदेन रिकॉर्ड", "धमकियों की ऑडियो/वीडियो रिकॉर्डिंग", "गवाहों की गवाही"],
      where: ["पुलिस थाना — धारा 498A IPC के तहत FIR", "राष्ट्रीय महिला आयोग (ncwapps.nic.in)", "आपके जिले में दहेज निषेध अधिकारी"],
      laws: ["धारा 498A IPC", "दहेज निषेध अधिनियम 1961", "PWDVA 2005"],
      links: [{ label: "NCW में शिकायत दर्ज करें →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "क्या आप चाहती हैं कि मैं आपके लिए आधिकारिक शिकायत दस्तावेज़ बनाऊं? बस 'शिकायत बनाएं' कहें। 💪"
    },
    kn: {
      category: "ವರದಕ್ಷಿಣೆ ಕಿರುಕುಳ", icon: "⚖️", color: "var(--rust)",
      message: "ನಾನು ನಿಮ್ಮ ಮಾತು ಕೇಳುತ್ತಿದ್ದೇನೆ, ನೀವು ತುಂಬಾ ಧೈರ್ಯಶಾಲಿ. ವರದಕ್ಷಿಣೆ ಬೇಡಿಕೆ ವರದಕ್ಷಿಣೆ ನಿಷೇಧ ಕಾಯ್ದೆ 1961 ಮತ್ತು ಕಲಂ 498A IPC ಅಡಿಯಲ್ಲಿ ಅಕ್ರಮ. ಕಾನೂನು ಸಂಪೂರ್ಣವಾಗಿ ನಿಮ್ಮ ಕಡೆ ಇದೆ. 💛",
      steps: ["ತಕ್ಷಣ ಸುರಕ್ಷಿತ ಸ್ಥಳಕ್ಕೆ ಹೋಗಿ", "ಎಲ್ಲಾ ಬೇಡಿಕೆಗಳನ್ನು ದಾಖಲಿಸಿ (ಸ್ಕ್ರೀನ್‌ಶಾಟ್, ಸಂದೇಶ, ಧ್ವನಿ ರೆಕಾರ್ಡಿಂಗ್)", "ನಿಖರ ದಿನಾಂಕ, ಸಮಯ ಮತ್ತು ಸಾಕ್ಷಿಗಳನ್ನು ನಮೂದಿಸಿ", "ವಿಶ್ವಾಸಾರ್ಹ ಕುಟುಂಬ ಸದಸ್ಯರಿಗೆ ತಕ್ಷಣ ತಿಳಿಸಿ"],
      evidence: ["ವರದಕ್ಷಿಣೆ ಕೇಳುವ WhatsApp/SMS ಸಂದೇಶಗಳು", "ಬ್ಯಾಂಕ್ ವ್ಯವಹಾರ ದಾಖಲೆಗಳು", "ಬೆದರಿಕೆಗಳ ಆಡಿಯೋ/ವೀಡಿಯೋ ರೆಕಾರ್ಡಿಂಗ್", "ಸಾಕ್ಷಿಗಳ ಹೇಳಿಕೆ"],
      where: ["ಪೊಲೀಸ್ ಠಾಣೆ — ಕಲಂ 498A IPC ಅಡಿ FIR", "ರಾಷ್ಟ್ರೀಯ ಮಹಿಳಾ ಆಯೋಗ (ncwapps.nic.in)", "ನಿಮ್ಮ ಜಿಲ್ಲೆಯ ವರದಕ್ಷಿಣೆ ನಿಷೇಧ ಅಧಿಕಾರಿ"],
      laws: ["ಕಲಂ 498A IPC", "ವರದಕ್ಷಿಣೆ ನಿಷೇಧ ಕಾಯ್ದೆ 1961", "PWDVA 2005"],
      links: [{ label: "NCW ನಲ್ಲಿ ದೂರು ದಾಖಲಿಸಿ →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "ನಿಮ್ಮಗಾಗಿ ಅಧಿಕೃತ ದೂರು ದಾಖಲೆ ರಚಿಸಲು ಸಹಾಯ ಮಾಡಲೇ? 'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ. 💪"
    }
  },
  domestic: {
    en: {
      category: "Domestic Violence", icon: "🏠", color: "#E67E22",
      message: "What you're going through is NOT your fault. The PWDVA 2005 gives you strong legal protection. Help is available right now. 💛",
      steps: ["Get to a safe place immediately", "Call Women Helpline 181 now", "Document injuries with timestamped photos", "Seek medical attention — request an MLC (Medico-Legal Certificate)"],
      evidence: ["Medical records and MLC", "Photographs of injuries", "Call logs and message screenshots", "Witness statements"],
      where: ["Nearest Police Station — file an FIR", "Protection Officer in your district (free)", "National Commission for Women"],
      laws: ["PWDVA 2005", "Section 354 IPC", "Section 498A IPC"],
      links: [{ label: "Call 181 Women Helpline", url: "tel:181" }, { label: "NCW Complaint →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "Say 'generate complaint' and we'll draft an official complaint together. You are stronger than you feel. 🌟"
    },
    hi: {
      category: "घरेलू हिंसा", icon: "🏠", color: "#E67E22",
      message: "आप जो झेल रही हैं वह आपकी गलती नहीं है। PWDVA 2005 आपको मजबूत कानूनी सुरक्षा देता है। अभी मदद उपलब्ध है। 💛",
      steps: ["तुरंत सुरक्षित स्थान पर जाएं", "अभी महिला हेल्पलाइन 181 पर कॉल करें", "समयबद्ध तस्वीरों के साथ चोटों को दस्तावेज़ करें", "चिकित्सा सहायता लें — MLC (मेडिको-लीगल सर्टिफिकेट) मांगें"],
      evidence: ["चिकित्सा रिकॉर्ड और MLC", "चोटों की तस्वीरें", "कॉल लॉग और संदेश स्क्रीनशॉट", "गवाहों के बयान"],
      where: ["निकटतम पुलिस थाना — FIR दर्ज करें", "आपके जिले में संरक्षण अधिकारी (निःशुल्क)", "राष्ट्रीय महिला आयोग"],
      laws: ["PWDVA 2005", "धारा 354 IPC", "धारा 498A IPC"],
      links: [{ label: "181 महिला हेल्पलाइन", url: "tel:181" }, { label: "NCW शिकायत →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "'शिकायत बनाएं' कहें और हम मिलकर आधिकारिक शिकायत तैयार करेंगे। आप जितना महसूस करती हैं उससे कहीं अधिक मजबूत हैं। 🌟"
    },
    kn: {
      category: "ಗೃಹ ಹಿಂಸೆ", icon: "🏠", color: "#E67E22",
      message: "ನೀವು ಅನುಭವಿಸುತ್ತಿರುವುದು ನಿಮ್ಮ ತಪ್ಪಲ್ಲ. PWDVA 2005 ನಿಮಗೆ ಬಲವಾದ ಕಾನೂನು ರಕ್ಷಣೆ ನೀಡುತ್ತದೆ. ಈಗ ಸಹಾಯ ಲಭ್ಯವಿದೆ. 💛",
      steps: ["ತಕ್ಷಣ ಸುರಕ್ಷಿತ ಸ್ಥಳಕ್ಕೆ ಹೋಗಿ", "ಈಗ ಮಹಿಳಾ ಸಹಾಯವಾಣಿ 181 ಕರೆ ಮಾಡಿ", "ಸಮಯದ ಮುದ್ರೆಯೊಂದಿಗೆ ಗಾಯಗಳನ್ನು ದಾಖಲಿಸಿ", "ವೈದ್ಯಕೀಯ ಸಹಾಯ ಪಡೆಯಿರಿ — MLC ಕೋರಿ"],
      evidence: ["ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳು ಮತ್ತು MLC", "ಗಾಯಗಳ ಛಾಯಾಚಿತ್ರಗಳು", "ಕರೆ ಲಾಗ್ ಮತ್ತು ಸಂದೇಶ ಸ್ಕ್ರೀನ್‌ಶಾಟ್", "ಸಾಕ್ಷಿ ಹೇಳಿಕೆಗಳು"],
      where: ["ಹತ್ತಿರದ ಪೊಲೀಸ್ ಠಾಣೆ — FIR ದಾಖಲಿಸಿ", "ನಿಮ್ಮ ಜಿಲ್ಲೆಯ ರಕ್ಷಣಾ ಅಧಿಕಾರಿ (ಉಚಿತ)", "ರಾಷ್ಟ್ರೀಯ ಮಹಿಳಾ ಆಯೋಗ"],
      laws: ["PWDVA 2005", "ಕಲಂ 354 IPC", "ಕಲಂ 498A IPC"],
      links: [{ label: "181 ಮಹಿಳಾ ಸಹಾಯವಾಣಿ", url: "tel:181" }, { label: "NCW ದೂರು →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ, ನಾವು ಒಟ್ಟಿಗೆ ಅಧಿಕೃತ ದೂರು ಸಿದ್ಧಪಡಿಸೋಣ. ನೀವು ಭಾವಿಸುವುದಕ್ಕಿಂತ ಹೆಚ್ಚು ಶಕ್ತಿಶಾಲಿ. 🌟"
    }
  },
  cyber: {
    en: {
      category: "Cyber Crime / Online Harassment", icon: "💻", color: "#2980B9",
      message: "This is a criminal offence under the IT Act 2000. Do NOT delete any evidence — we need it. You have every right to report this. 💙",
      steps: ["Screenshot EVERYTHING now — profiles, messages, posts, URLs", "Do NOT delete any evidence", "Block the person only AFTER taking screenshots", "Report content to the platform immediately"],
      evidence: ["Screenshots of all harassment", "URLs of offensive content", "Email headers if via email", "Profile details of the harasser"],
      where: ["National Cyber Crime Reporting Portal: cybercrime.gov.in", "Local Cyber Crime Cell", "NCW Online Complaint Portal"],
      laws: ["Section 66C, 66E, 67 IT Act 2000", "Section 354D IPC", "Section 509 IPC"],
      links: [{ label: "File on Cyber Crime Portal →", url: "https://cybercrime.gov.in" }, { label: "Report to NCW →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "Would you like step-by-step guidance for filing on the Cyber Crime portal? Just ask! 💪"
    },
    hi: {
      category: "साइबर अपराध / ऑनलाइन उत्पीड़न", icon: "💻", color: "#2980B9",
      message: "यह IT Act 2000 के तहत एक आपराधिक अपराध है। कोई भी सबूत डिलीट न करें — हमें इसकी जरूरत है। आपको इसे रिपोर्ट करने का पूरा अधिकार है। 💙",
      steps: ["अभी सब कुछ स्क्रीनशॉट करें — प्रोफाइल, संदेश, पोस्ट, URL", "कोई भी सबूत डिलीट न करें", "स्क्रीनशॉट लेने के बाद ही उस व्यक्ति को ब्लॉक करें", "तुरंत प्लेटफॉर्म पर सामग्री रिपोर्ट करें"],
      evidence: ["सभी उत्पीड़न के स्क्रीनशॉट", "आपत्तिजनक सामग्री के URL", "ईमेल हेडर (ईमेल के मामले में)", "उत्पीड़क की प्रोफाइल जानकारी"],
      where: ["राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल: cybercrime.gov.in", "स्थानीय साइबर क्राइम सेल", "NCW ऑनलाइन शिकायत पोर्टल"],
      laws: ["धारा 66C, 66E, 67 IT Act 2000", "धारा 354D IPC", "धारा 509 IPC"],
      links: [{ label: "साइबर क्राइम पोर्टल पर दर्ज करें →", url: "https://cybercrime.gov.in" }, { label: "NCW को रिपोर्ट करें →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "क्या आप साइबर क्राइम पोर्टल पर दर्ज करने के लिए चरण-दर-चरण मार्गदर्शन चाहती हैं? बस पूछें! 💪"
    },
    kn: {
      category: "ಸೈಬರ್ ಅಪರಾಧ / ಆನ್‌ಲೈನ್ ಕಿರುಕುಳ", icon: "💻", color: "#2980B9",
      message: "ಇದು IT Act 2000 ಅಡಿಯಲ್ಲಿ ಅಪರಾಧ. ಯಾವುದೇ ಸಾಕ್ಷ್ಯ ಅಳಿಸಬೇಡಿ — ನಮಗೆ ಅದು ಬೇಕಾಗುತ್ತದೆ. ಇದನ್ನು ವರದಿ ಮಾಡಲು ನಿಮಗೆ ಸಂಪೂರ್ಣ ಹಕ್ಕಿದೆ. 💙",
      steps: ["ಈಗ ಎಲ್ಲವನ್ನೂ ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ತೆಗೆಯಿರಿ — ಪ್ರೊಫೈಲ್, ಸಂದೇಶ, ಪೋಸ್ಟ್, URL", "ಯಾವುದೇ ಸಾಕ್ಷ್ಯ ಅಳಿಸಬೇಡಿ", "ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ತೆಗೆದ ನಂತರ ಮಾತ್ರ ಬ್ಲಾಕ್ ಮಾಡಿ", "ತಕ್ಷಣ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್‌ಗೆ ವಿಷಯ ವರದಿ ಮಾಡಿ"],
      evidence: ["ಎಲ್ಲಾ ಕಿರುಕುಳದ ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳು", "ಆಕ್ಷೇಪಾರ್ಹ ವಿಷಯದ URL ಗಳು", "ಇಮೇಲ್ ಹೆಡರ್‌ಗಳು", "ಕಿರುಕುಳ ನೀಡುತ್ತಿರುವವರ ಪ್ರೊಫೈಲ್ ವಿವರ"],
      where: ["ರಾಷ್ಟ್ರೀಯ ಸೈಬರ್ ಅಪರಾಧ ವರದಿ ಪೋರ್ಟಲ್: cybercrime.gov.in", "ಸ್ಥಳೀಯ ಸೈಬರ್ ಕ್ರೈಮ್ ಸೆಲ್", "NCW ಆನ್‌ಲೈನ್ ದೂರು ಪೋರ್ಟಲ್"],
      laws: ["ಕಲಂ 66C, 66E, 67 IT Act 2000", "ಕಲಂ 354D IPC", "ಕಲಂ 509 IPC"],
      links: [{ label: "ಸೈಬರ್ ಕ್ರೈಮ್ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ದಾಖಲಿಸಿ →", url: "https://cybercrime.gov.in" }, { label: "NCW ಗೆ ವರದಿ ಮಾಡಿ →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "ಸೈಬರ್ ಕ್ರೈಮ್ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ದಾಖಲಿಸಲು ಹಂತ ಹಂತದ ಮಾರ್ಗದರ್ಶನ ಬೇಕೇ? ಕೇಳಿ! 💪"
    }
  },
  stalking: {
    en: {
      category: "Stalking", icon: "👁️", color: "#8E44AD",
      message: "Stalking is a serious criminal offence under Section 354D IPC. Your safety is the absolute priority. 💜",
      steps: ["Note every incident with exact date, time, location", "Tell trusted people about the stalker", "Vary your daily routines and routes", "Apply for a restraining order through a magistrate"],
      evidence: ["Incident diary with dates, times, locations", "Screenshots of online stalking", "Witness statements", "CCTV footage if available"],
      where: ["Police complaint under Section 354D IPC", "Magistrate for restraining order", "National Commission for Women"],
      laws: ["Section 354D IPC", "Section 12 PWDVA 2005"],
      links: [{ label: "File at Cyber Crime Portal →", url: "https://cybercrime.gov.in" }, { label: "NCW Complaint →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "Say 'generate complaint' anytime to draft a formal complaint. You deserve to feel safe. 🌟"
    },
    hi: {
      category: "पीछा करना (स्टॉकिंग)", icon: "👁️", color: "#8E44AD",
      message: "पीछा करना धारा 354D IPC के तहत एक गंभीर आपराधिक अपराध है। आपकी सुरक्षा सर्वोच्च प्राथमिकता है। 💜",
      steps: ["हर घटना को सटीक तारीख, समय, स्थान के साथ नोट करें", "विश्वसनीय लोगों को पीछा करने वाले के बारे में बताएं", "अपनी दैनिक दिनचर्या और रास्तों को बदलें", "मजिस्ट्रेट के माध्यम से निरोधक आदेश के लिए आवेदन करें"],
      evidence: ["तारीख, समय, स्थान के साथ घटना डायरी", "ऑनलाइन पीछा करने के स्क्रीनशॉट", "गवाहों के बयान", "CCTV फुटेज (यदि उपलब्ध हो)"],
      where: ["धारा 354D IPC के तहत पुलिस शिकायत", "निरोधक आदेश के लिए मजिस्ट्रेट", "राष्ट्रीय महिला आयोग"],
      laws: ["धारा 354D IPC", "धारा 12 PWDVA 2005"],
      links: [{ label: "साइबर क्राइम पोर्टल पर दर्ज करें →", url: "https://cybercrime.gov.in" }, { label: "NCW शिकायत →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "'शिकायत बनाएं' कहें — आप सुरक्षित महसूस करने की हकदार हैं। 🌟"
    },
    kn: {
      category: "ಬೆನ್ನಟ್ಟುವಿಕೆ (ಸ್ಟಾಕಿಂಗ್)", icon: "👁️", color: "#8E44AD",
      message: "ಬೆನ್ನಟ್ಟುವಿಕೆ ಕಲಂ 354D IPC ಅಡಿಯಲ್ಲಿ ಗಂಭೀರ ಅಪರಾಧ. ನಿಮ್ಮ ಸುರಕ್ಷತೆ ಅತ್ಯಂತ ಮಹತ್ವದ್ದು. 💜",
      steps: ["ಪ್ರತಿ ಘಟನೆಯನ್ನು ನಿಖರ ದಿನಾಂಕ, ಸಮಯ, ಸ್ಥಳದೊಂದಿಗೆ ನಮೂದಿಸಿ", "ವಿಶ್ವಾಸಾರ್ಹ ವ್ಯಕ್ತಿಗಳಿಗೆ ಸ್ಟಾಕರ್ ಬಗ್ಗೆ ತಿಳಿಸಿ", "ನಿಮ್ಮ ದೈನಂದಿನ ದಿನಚರಿ ಮತ್ತು ದಾರಿ ಬದಲಾಯಿಸಿ", "ಮ್ಯಾಜಿಸ್ಟ್ರೇಟ್ ಮೂಲಕ ನಿರ್ಬಂಧ ಆದೇಶ ಕೋರಿ"],
      evidence: ["ದಿನಾಂಕ, ಸಮಯ, ಸ್ಥಳದೊಂದಿಗೆ ಘಟನೆ ದಿನಚರಿ", "ಆನ್‌ಲೈನ್ ಬೆನ್ನಟ್ಟುವಿಕೆಯ ಸ್ಕ್ರೀನ್‌ಶಾಟ್", "ಸಾಕ್ಷಿ ಹೇಳಿಕೆಗಳು", "CCTV ಫುಟೇಜ್ (ಲಭ್ಯವಿದ್ದರೆ)"],
      where: ["ಕಲಂ 354D IPC ಅಡಿ ಪೊಲೀಸ್ ದೂರು", "ನಿರ್ಬಂಧ ಆದೇಶಕ್ಕಾಗಿ ಮ್ಯಾಜಿಸ್ಟ್ರೇಟ್", "ರಾಷ್ಟ್ರೀಯ ಮಹಿಳಾ ಆಯೋಗ"],
      laws: ["ಕಲಂ 354D IPC", "ಕಲಂ 12 PWDVA 2005"],
      links: [{ label: "ಸೈಬರ್ ಕ್ರೈಮ್ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ದಾಖಲಿಸಿ →", url: "https://cybercrime.gov.in" }, { label: "NCW ದೂರು →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ — ನೀವು ಸುರಕ್ಷಿತವಾಗಿ ಇರಲು ಅರ್ಹರು. 🌟"
    }
  },
  workplace: {
    en: {
      category: "Workplace Harassment", icon: "🏢", color: "#16A085",
      message: "The POSH Act 2013 legally mandates every workplace to have an ICC. You have a protected right to file — your employer MUST act. 💚",
      steps: ["Report to your ICC in writing", "Keep a detailed diary of all incidents", "Preserve all evidence — emails, messages, witnesses", "You have 3 months from the last incident to file", "Document any threat of retaliation itself (e.g. threats to get you fired) — that is a separate violation, not something you have to accept", "Do not resign preemptively — courts have held that terminating an employee during or after a pending harassment complaint attracts strict legal scrutiny and can itself be challenged"],
      evidence: ["Email and message threads", "Detailed incident diary", "Witness names and contacts", "HR communications", "Messages or witnesses to any retaliation threat (e.g. 'I'll get you fired')"],
      where: ["Internal Complaints Committee (ICC)", "Local Complaints Committee if no ICC", "Labour Commissioner's office"],
      laws: ["POSH Act 2013", "Section 354A IPC", "IPC 509"],
      links: [{ label: "NCW Complaint →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }, { label: "SHe-Box Portal →", url: "https://shebox.wcd.gov.in" }],
      followup: "Say 'generate complaint' for a formal ICC complaint letter. You've done nothing wrong. 💪"
    },
    hi: {
      category: "कार्यस्थल उत्पीड़न", icon: "🏢", color: "#16A085",
      message: "POSH Act 2013 हर कार्यस्थल को ICC रखने के लिए बाध्य करता है। आपको शिकायत दर्ज करने का संरक्षित अधिकार है — आपके नियोक्ता को कार्रवाई करनी ही होगी। 💚",
      steps: ["लिखित में अपनी ICC को रिपोर्ट करें", "सभी घटनाओं की विस्तृत डायरी रखें", "सभी सबूत सुरक्षित रखें — ईमेल, संदेश, गवाह", "अंतिम घटना से 3 महीने के भीतर दर्ज करना होगा", "प्रतिशोध की धमकी (जैसे नौकरी से निकालने की धमकी) को भी दस्तावेज़ करें — यह अपने आप में एक अलग उल्लंघन है, इसे सहना ज़रूरी नहीं", "पहले से इस्तीफ़ा न दें — अदालतों ने माना है कि शिकायत लंबित रहते हुए या उसके बाद कर्मचारी को नौकरी से निकालना सख्त कानूनी जांच के दायरे में आता है और इसे चुनौती दी जा सकती है"],
      evidence: ["ईमेल और संदेश थ्रेड", "विस्तृत घटना डायरी", "गवाहों के नाम और संपर्क", "HR संचार", "प्रतिशोध की धमकी के संदेश या गवाह (जैसे 'मैं तुम्हें निकलवा दूंगा')"],
      where: ["आंतरिक शिकायत समिति (ICC)", "ICC न होने पर स्थानीय शिकायत समिति", "श्रम आयुक्त का कार्यालय"],
      laws: ["POSH Act 2013", "धारा 354A IPC", "IPC 509"],
      links: [{ label: "NCW शिकायत →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }, { label: "SHe-Box पोर्टल →", url: "https://shebox.wcd.gov.in" }],
      followup: "औपचारिक ICC शिकायत पत्र के लिए 'शिकायत बनाएं' कहें। आपने कुछ गलत नहीं किया। 💪"
    },
    kn: {
      category: "ಕೆಲಸದ ಸ್ಥಳ ಕಿರುಕುಳ", icon: "🏢", color: "#16A085",
      message: "POSH Act 2013 ಪ್ರತಿ ಕೆಲಸದ ಸ್ಥಳದಲ್ಲಿ ICC ಇರಲೇಬೇಕೆಂದು ಕಡ್ಡಾಯ ಮಾಡುತ್ತದೆ. ದೂರು ನೀಡಲು ನಿಮಗೆ ಸಂರಕ್ಷಿತ ಹಕ್ಕಿದೆ. 💚",
      steps: ["ICC ಗೆ ಲಿಖಿತ ವರದಿ ನೀಡಿ", "ಎಲ್ಲಾ ಘಟನೆಗಳ ವಿವರವಾದ ದಿನಚರಿ ಇಡಿ", "ಎಲ್ಲಾ ಸಾಕ್ಷ್ಯ ಸಂರಕ್ಷಿಸಿ — ಇಮೇಲ್, ಸಂದೇಶ, ಸಾಕ್ಷಿಗಳು", "ಕೊನೆಯ ಘಟನೆಯಿಂದ 3 ತಿಂಗಳಲ್ಲಿ ದಾಖಲಿಸಬೇಕು", "ಪ್ರತೀಕಾರದ ಬೆದರಿಕೆಯನ್ನೂ ದಾಖಲಿಸಿ (ಉದಾ. ಕೆಲಸದಿಂದ ತೆಗೆದುಹಾಕುವ ಬೆದರಿಕೆ) — ಇದು ಪ್ರತ್ಯೇಕ ಉಲ್ಲಂಘನೆ, ಇದನ್ನು ಸಹಿಸಬೇಕಿಲ್ಲ", "ಮೊದಲೇ ರಾಜೀನಾಮೆ ನೀಡಬೇಡಿ — ದೂರು ಬಾಕಿ ಇರುವಾಗ ಅಥವಾ ನಂತರ ಉದ್ಯೋಗಿಯನ್ನು ವಜಾಗೊಳಿಸುವುದು ಕಠಿಣ ಕಾನೂನು ಪರಿಶೀಲನೆಗೆ ಒಳಪಡುತ್ತದೆ ಎಂದು ನ್ಯಾಯಾಲಯಗಳು ಹೇಳಿವೆ, ಮತ್ತು ಇದನ್ನು ಪ್ರಶ್ನಿಸಬಹುದು"],
      evidence: ["ಇಮೇಲ್ ಮತ್ತು ಸಂದೇಶ ಎಳೆಗಳು", "ವಿವರವಾದ ಘಟನೆ ದಿನಚರಿ", "ಸಾಕ್ಷಿಗಳ ಹೆಸರು ಮತ್ತು ಸಂಪರ್ಕ", "HR ಸಂವಹನ", "ಪ್ರತೀಕಾರದ ಬೆದರಿಕೆಯ ಸಂದೇಶ ಅಥವಾ ಸಾಕ್ಷಿಗಳು (ಉದಾ. 'ನಿನ್ನನ್ನು ಕೆಲಸದಿಂದ ತೆಗೆಸುತ್ತೇನೆ')"],
      where: ["ಆಂತರಿಕ ದೂರು ಸಮಿತಿ (ICC)", "ICC ಇಲ್ಲದಿದ್ದರೆ ಸ್ಥಳೀಯ ದೂರು ಸಮಿತಿ", "ಕಾರ್ಮಿಕ ಆಯುಕ್ತರ ಕಚೇರಿ"],
      laws: ["POSH Act 2013", "ಕಲಂ 354A IPC", "IPC 509"],
      links: [{ label: "NCW ದೂರು →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }, { label: "SHe-Box ಪೋರ್ಟಲ್ →", url: "https://shebox.wcd.gov.in" }],
      followup: "ಔಪಚಾರಿಕ ICC ದೂರು ಪತ್ರಕ್ಕಾಗಿ 'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ. ನೀವು ಏನೂ ತಪ್ಪು ಮಾಡಿಲ್ಲ. 💪"
    }
  },
  blackmail: {
    en: {
      category: "Blackmail / Threats", icon: "⚠️", color: "var(--rust)",
      message: "Blackmail is a serious crime. The most important thing: do NOT comply with demands. Every payment makes it worse. You can stop this. 🛡️",
      steps: ["Do NOT pay or comply under any circumstances", "Screenshot all threat messages immediately", "Block only AFTER collecting all evidence", "Contact police immediately — this is a cognizable offence"],
      evidence: ["Screenshots of all threat messages", "Call recordings if possible", "Email evidence with full headers"],
      where: ["Cyber Crime Cell (cybercrime.gov.in)", "Nearest Police Station — Section 384 IPC", "National Commission for Women"],
      laws: ["Section 384 IPC", "Section 507 IPC", "Section 66E IT Act"],
      links: [{ label: "File at Cyber Crime Portal →", url: "https://cybercrime.gov.in" }],
      followup: "Say 'generate complaint' and I'll create an official document right now. 💛"
    },
    hi: {
      category: "ब्लैकमेल / धमकी", icon: "⚠️", color: "var(--rust)",
      message: "ब्लैकमेल एक गंभीर अपराध है। सबसे महत्वपूर्ण बात: किसी भी मांग को पूरा न करें। हर भुगतान स्थिति को और खराब करता है। आप इसे रोक सकती हैं। 🛡️",
      steps: ["किसी भी परिस्थिति में भुगतान या अनुपालन न करें", "तुरंत सभी धमकी भरे संदेशों का स्क्रीनशॉट लें", "सभी सबूत इकट्ठा करने के बाद ही ब्लॉक करें", "तुरंत पुलिस से संपर्क करें — यह एक संज्ञेय अपराध है"],
      evidence: ["सभी धमकी भरे संदेशों के स्क्रीनशॉट", "कॉल रिकॉर्डिंग (यदि संभव हो)", "पूर्ण हेडर के साथ ईमेल सबूत"],
      where: ["साइबर क्राइम सेल (cybercrime.gov.in)", "निकटतम पुलिस थाना — धारा 384 IPC", "राष्ट्रीय महिला आयोग"],
      laws: ["धारा 384 IPC", "धारा 507 IPC", "धारा 66E IT Act"],
      links: [{ label: "साइबर क्राइम पोर्टल पर दर्ज करें →", url: "https://cybercrime.gov.in" }],
      followup: "'शिकायत बनाएं' कहें और मैं अभी एक आधिकारिक दस्तावेज़ बनाऊंगी। 💛"
    },
    kn: {
      category: "ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್ / ಬೆದರಿಕೆ", icon: "⚠️", color: "var(--rust)",
      message: "ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್ ಗಂಭೀರ ಅಪರಾಧ. ಯಾವ ಬೇಡಿಕೆಗೂ ಒಪ್ಪಿಕೊಳ್ಳಬೇಡಿ. ಪ್ರತಿ ಪಾವತಿ ಪರಿಸ್ಥಿತಿ ಇನ್ನಷ್ಟು ಹದಗೆಡಿಸುತ್ತದೆ. ನೀವು ಇದನ್ನು ನಿಲ್ಲಿಸಬಹುದು. 🛡️",
      steps: ["ಯಾವ ಸಂದರ್ಭದಲ್ಲೂ ಪಾವತಿ ಅಥವಾ ಅನುಸರಿಸಬೇಡಿ", "ತಕ್ಷಣ ಎಲ್ಲಾ ಬೆದರಿಕೆ ಸಂದೇಶಗಳ ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ತೆಗೆಯಿರಿ", "ಎಲ್ಲಾ ಸಾಕ್ಷ್ಯ ಸಂಗ್ರಹಿಸಿದ ನಂತರ ಮಾತ್ರ ಬ್ಲಾಕ್ ಮಾಡಿ", "ತಕ್ಷಣ ಪೊಲೀಸರನ್ನು ಸಂಪರ್ಕಿಸಿ"],
      evidence: ["ಎಲ್ಲಾ ಬೆದರಿಕೆ ಸಂದೇಶಗಳ ಸ್ಕ್ರೀನ್‌ಶಾಟ್", "ಕರೆ ರೆಕಾರ್ಡಿಂಗ್‌ಗಳು (ಸಾಧ್ಯವಿದ್ದರೆ)", "ಸಂಪೂರ್ಣ ಹೆಡರ್‌ನೊಂದಿಗೆ ಇಮೇಲ್ ಸಾಕ್ಷ್ಯ"],
      where: ["ಸೈಬರ್ ಕ್ರೈಮ್ ಸೆಲ್ (cybercrime.gov.in)", "ಹತ್ತಿರದ ಪೊಲೀಸ್ ಠಾಣೆ — ಕಲಂ 384 IPC", "ರಾಷ್ಟ್ರೀಯ ಮಹಿಳಾ ಆಯೋಗ"],
      laws: ["ಕಲಂ 384 IPC", "ಕಲಂ 507 IPC", "ಕಲಂ 66E IT Act"],
      links: [{ label: "ಸೈಬರ್ ಕ್ರೈಮ್ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ದಾಖಲಿಸಿ →", url: "https://cybercrime.gov.in" }],
      followup: "'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ, ನಾನು ಈಗ ಅಧಿಕೃತ ದಾಖಲೆ ರಚಿಸುತ್ತೇನೆ. 💛"
    }
  },
  assault: {
    en: {
      category: "Physical / Sexual Assault", icon: "🚨", color: "var(--rust)",
      message: "This was NOT your fault. Not in any way. Please let me guide you right now. Your bravery in seeking help is extraordinary. 💛",
      steps: ["Seek immediate medical attention — get an MLC", "Do NOT bathe or change clothes before medical exam", "Call 1091 (Women Helpline) or 100 (Police) NOW", "File a Zero FIR at ANY police station — it's your right"],
      evidence: ["Medico-Legal Certificate (MLC) — critical", "Clothing preserved in a paper bag", "CCTV footage from the location", "Witness statements"],
      where: ["ANY Police Station — Zero FIR", "Government Hospital — request MLC", "One Stop Centre: call 181"],
      laws: ["Section 354, 375, 376 IPC", "POCSO Act", "Criminal Law Amendment Act 2013"],
      links: [{ label: "One Stop Centre →", url: "https://wcd.gov.in/offerings/one-stop-centre-scheme" }],
      followup: "I am right here with you. Say 'generate complaint' whenever you're ready. 🌟"
    },
    hi: {
      category: "शारीरिक / यौन उत्पीड़न", icon: "🚨", color: "var(--rust)",
      message: "यह आपकी गलती नहीं थी। किसी भी तरह से नहीं। कृपया मुझे अभी आपको मार्गदर्शन करने दें। मदद मांगने में आपकी बहादुरी असाधारण है। 💛",
      steps: ["तुरंत चिकित्सा सहायता लें — MLC प्राप्त करें", "चिकित्सा परीक्षण से पहले नहाएं या कपड़े न बदलें", "अभी 1091 (महिला हेल्पलाइन) या 100 (पुलिस) कॉल करें", "किसी भी पुलिस थाने में Zero FIR दर्ज करें — यह आपका अधिकार है"],
      evidence: ["मेडिको-लीगल सर्टिफिकेट (MLC) — बहुत महत्वपूर्ण", "पेपर बैग में सुरक्षित कपड़े", "घटनास्थल से CCTV फुटेज", "गवाहों के बयान"],
      where: ["कोई भी पुलिस थाना — Zero FIR", "सरकारी अस्पताल — MLC मांगें", "वन स्टॉप सेंटर: 181 पर कॉल करें"],
      laws: ["धारा 354, 375, 376 IPC", "POCSO Act", "Criminal Law Amendment Act 2013"],
      links: [{ label: "वन स्टॉप सेंटर →", url: "https://wcd.gov.in/offerings/one-stop-centre-scheme" }],
      followup: "मैं आपके साथ हूं। जब आप तैयार हों 'शिकायत बनाएं' कहें। 🌟"
    },
    kn: {
      category: "ದೈಹಿಕ / ಲೈಂಗಿಕ ದೌರ್ಜನ್ಯ", icon: "🚨", color: "var(--rust)",
      message: "ಇದು ನಿಮ್ಮ ತಪ್ಪಲ್ಲ. ಯಾವ ರೀತಿಯಲ್ಲೂ ಅಲ್ಲ. ದಯವಿಟ್ಟು ನನ್ನನ್ನು ಈಗ ನಿಮಗೆ ಮಾರ್ಗದರ್ಶನ ನೀಡಲು ಬಿಡಿ. 💛",
      steps: ["ತಕ್ಷಣ ವೈದ್ಯಕೀಯ ಸಹಾಯ ಪಡೆಯಿರಿ — MLC ತೆಗೆಯಿರಿ", "ವೈದ್ಯಕೀಯ ತಪಾಸಣೆಗೆ ಮೊದಲು ಸ್ನಾನ ಅಥವಾ ಬಟ್ಟೆ ಬದಲಾಯಿಸಬೇಡಿ", "ಈಗ 1091 (ಮಹಿಳಾ ಸಹಾಯವಾಣಿ) ಅಥವಾ 100 (ಪೊಲೀಸ್) ಕರೆ ಮಾಡಿ", "ಯಾವುದೇ ಪೊಲೀಸ್ ಠಾಣೆಯಲ್ಲಿ Zero FIR ದಾಖಲಿಸಿ"],
      evidence: ["ಮೆಡಿಕೋ-ಲೀಗಲ್ ಸರ್ಟಿಫಿಕೇಟ್ (MLC) — ಅತ್ಯಂತ ಮುಖ್ಯ", "ಪೇಪರ್ ಚೀಲದಲ್ಲಿ ಸಂರಕ್ಷಿತ ಬಟ್ಟೆ", "ಸ್ಥಳದ CCTV ಫುಟೇಜ್", "ಸಾಕ್ಷಿ ಹೇಳಿಕೆಗಳು"],
      where: ["ಯಾವುದೇ ಪೊಲೀಸ್ ಠಾಣೆ — Zero FIR", "ಸರ್ಕಾರಿ ಆಸ್ಪತ್ರೆ — MLC ಕೋರಿ", "ಒನ್ ಸ್ಟಾಪ್ ಸೆಂಟರ್: 181 ಕರೆ ಮಾಡಿ"],
      laws: ["ಕಲಂ 354, 375, 376 IPC", "POCSO Act", "Criminal Law Amendment Act 2013"],
      links: [{ label: "ಒನ್ ಸ್ಟಾಪ್ ಸೆಂಟರ್ →", url: "https://wcd.gov.in/offerings/one-stop-centre-scheme" }],
      followup: "ನಾನು ನಿಮ್ಮೊಂದಿಗಿದ್ದೇನೆ. ತಯಾರಾದಾಗ 'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ. 🌟"
    }
  },
  helpline: {
    en: {
      category: "Emergency & Helpline Numbers", icon: "🚨", color: "var(--rust)",
      message: "Help is available right now, 24/7. Save these numbers in your phone immediately: 💛",
      steps: ["1091 — Women Helpline (24/7, free, confidential)", "181 — Women Helpline (One Stop Centres)", "100 — Police Emergency", "1800-11-0031 — National Women Helpline (toll-free)"],
      evidence: [], where: ["iCall: 9152987821 (free counselling)", "Vandrevala Foundation: 1860-2662-345 (24/7 mental health)", "NALSA: 15100 (free legal aid)"],
      laws: [], links: [{ label: "One Stop Centres →", url: "https://wcd.gov.in/offerings/one-stop-centre-scheme" }],
      followup: "Please reach out. Talking to someone can make a real difference. I'm right here. 💙"
    },
    hi: {
      category: "आपातकालीन और हेल्पलाइन नंबर", icon: "🚨", color: "var(--rust)",
      message: "मदद अभी, 24/7 उपलब्ध है। इन नंबरों को तुरंत अपने फोन में सेव करें: 💛",
      steps: ["1091 — महिला हेल्पलाइन (24/7, निःशुल्क, गोपनीय)", "181 — महिला हेल्पलाइन (वन स्टॉप सेंटर)", "100 — पुलिस आपातकाल", "1800-11-0031 — राष्ट्रीय महिला हेल्पलाइन (टोल-फ्री)"],
      evidence: [], where: ["iCall: 9152987821 (निःशुल्क परामर्श)", "Vandrevala Foundation: 1860-2662-345 (24/7 मानसिक स्वास्थ्य)", "NALSA: 15100 (निःशुल्क कानूनी सहायता)"],
      laws: [], links: [{ label: "वन स्टॉप सेंटर →", url: "https://wcd.gov.in/offerings/one-stop-centre-scheme" }],
      followup: "कृपया संपर्क करें। किसी से बात करना बहुत फर्क कर सकता है। मैं यहां हूं। 💙"
    },
    kn: {
      category: "ತುರ್ತು ಮತ್ತು ಸಹಾಯವಾಣಿ ಸಂಖ್ಯೆಗಳು", icon: "🚨", color: "var(--rust)",
      message: "ಸಹಾಯ ಈಗ, 24/7 ಲಭ್ಯವಿದೆ. ಈ ಸಂಖ್ಯೆಗಳನ್ನು ತಕ್ಷಣ ನಿಮ್ಮ ಫೋನ್‌ನಲ್ಲಿ ಉಳಿಸಿ: 💛",
      steps: ["1091 — ಮಹಿಳಾ ಸಹಾಯವಾಣಿ (24/7, ಉಚಿತ, ಗೌಪ್ಯ)", "181 — ಮಹಿಳಾ ಸಹಾಯವಾಣಿ (ಒನ್ ಸ್ಟಾಪ್ ಸೆಂಟರ್)", "100 — ಪೊಲೀಸ್ ತುರ್ತು", "1800-11-0031 — ರಾಷ್ಟ್ರೀಯ ಮಹಿಳಾ ಸಹಾಯವಾಣಿ (ಟೋಲ್-ಫ್ರೀ)"],
      evidence: [], where: ["iCall: 9152987821 (ಉಚಿತ ಸಮಾಲೋಚನೆ)", "Vandrevala Foundation: 1860-2662-345 (24/7 ಮಾನಸಿಕ ಆರೋಗ್ಯ)", "NALSA: 15100 (ಉಚಿತ ಕಾನೂನು ಸಹಾಯ)"],
      laws: [], links: [{ label: "ಒನ್ ಸ್ಟಾಪ್ ಸೆಂಟರ್ →", url: "https://wcd.gov.in/offerings/one-stop-centre-scheme" }],
      followup: "ದಯವಿಟ್ಟು ಸಂಪರ್ಕಿಸಿ. ನಾನು ಇಲ್ಲಿದ್ದೇನೆ. 💙"
    }
  },
  emotional: {
    en: {
      category: "You Are Not Alone", icon: "💛", color: "var(--gold-muted)",
      message: "I hear you. What you're feeling is completely valid. You have shown tremendous courage just by being here. 💛",
      steps: ["Take a deep breath — you are safe right now", "You don't have to figure everything out at once", "Call 181 or 1091 to talk to someone immediately", "I am right here to guide you through every step"],
      evidence: [], where: ["iCall free counselling: 9152987821", "Vandrevala Foundation 24/7: 1860-2662-345", "Women Helpline: 1091"],
      laws: [], links: [{ label: "iCall Counselling →", url: "https://icallhelpline.org" }],
      followup: "Whenever you're ready, I'll help you take the next step. I'm here. 🌟"
    },
    hi: {
      category: "आप अकेली नहीं हैं", icon: "💛", color: "var(--gold-muted)",
      message: "मैं आपकी बात सुन रही हूं। आप जो महसूस कर रही हैं वह बिल्कुल सही है। यहां आकर आपने बहुत साहस दिखाया है। 💛",
      steps: ["गहरी सांस लें — आप अभी सुरक्षित हैं", "सब कुछ एक साथ समझने की जरूरत नहीं", "किसी से बात करने के लिए अभी 181 या 1091 पर कॉल करें", "मैं यहां हर कदम पर आपको मार्गदर्शन करने के लिए हूं"],
      evidence: [], where: ["iCall निःशुल्क परामर्श: 9152987821", "Vandrevala Foundation 24/7: 1860-2662-345", "महिला हेल्पलाइन: 1091"],
      laws: [], links: [{ label: "iCall परामर्श →", url: "https://icallhelpline.org" }],
      followup: "जब आप तैयार हों, मैं आपको अगला कदम उठाने में मदद करूंगी। मैं यहां हूं। 🌟"
    },
    kn: {
      category: "ನೀವು ಒಂಟಿಯಲ್ಲ", icon: "💛", color: "var(--gold-muted)",
      message: "ನಾನು ನಿಮ್ಮ ಮಾತು ಕೇಳುತ್ತಿದ್ದೇನೆ. ನೀವು ಅನುಭವಿಸುತ್ತಿರುವುದು ಸಂಪೂರ್ಣ ಸರಿ. ಇಲ್ಲಿಗೆ ಬಂದ ಮೂಲಕ ನೀವು ದೊಡ್ಡ ಧೈರ್ಯ ತೋರಿದ್ದೀರಿ. 💛",
      steps: ["ಆಳವಾದ ಉಸಿರು ತೆಗೆಯಿರಿ — ನೀವು ಈಗ ಸುರಕ್ಷಿತ", "ಎಲ್ಲವನ್ನೂ ಒಮ್ಮೆಲೇ ಅರ್ಥ ಮಾಡಿಕೊಳ್ಳಬೇಕಿಲ್ಲ", "ಮಾತನಾಡಲು ಈಗ 181 ಅಥವಾ 1091 ಕರೆ ಮಾಡಿ", "ನಾನು ಪ್ರತಿ ಹಂತದಲ್ಲೂ ನಿಮಗೆ ಮಾರ್ಗದರ್ಶನ ನೀಡಲು ಇಲ್ಲಿದ್ದೇನೆ"],
      evidence: [], where: ["iCall ಉಚಿತ ಸಮಾಲೋಚನೆ: 9152987821", "Vandrevala Foundation 24/7: 1860-2662-345", "ಮಹಿಳಾ ಸಹಾಯವಾಣಿ: 1091"],
      laws: [], links: [{ label: "iCall ಸಮಾಲೋಚನೆ →", url: "https://icallhelpline.org" }],
      followup: "ನೀವು ತಯಾರಾದಾಗ, ಮುಂದಿನ ಹಂತ ತೆಗೆಯಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ. 🌟"
    }
  },
  general: {
    en: {
      category: "How Can I Help You?", icon: "⚖️", color: "var(--gold-muted)",
      message: "I'm here to guide you through the legal system — with compassion, clarity, and care. Ask about any legal section or describe your situation.",
      steps: ["Domestic violence or abuse at home", "Dowry harassment or demands", "Cyber crime or online harassment", "Stalking (online or offline)", "Workplace harassment (POSH Act)", "Blackmail or threats", "Any legal section explained", "How to file an FIR or police complaint"],
      evidence: [], where: [], laws: [],
      links: [{ label: "NCW Complaint →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }, { label: "Cyber Crime Portal →", url: "https://cybercrime.gov.in" }],
      followup: "Describe your situation in your own words and I'll give exact guidance. You are safe here. 💛"
    },
    hi: {
      category: "मैं आपकी कैसे मदद कर सकती हूं?", icon: "⚖️", color: "var(--gold-muted)",
      message: "मैं आपको कानूनी प्रणाली से गुजरने में मार्गदर्शन करने के लिए यहां हूं — करुणा, स्पष्टता और देखभाल के साथ। किसी भी कानूनी धारा के बारे में पूछें।",
      steps: ["घरेलू हिंसा या घर पर दुर्व्यवहार", "दहेज उत्पीड़न या मांग", "साइबर अपराध या ऑनलाइन उत्पीड़न", "पीछा करना (ऑनलाइन या ऑफलाइन)", "कार्यस्थल उत्पीड़न (POSH Act)", "ब्लैकमेल या धमकी", "कोई भी कानूनी धारा समझाएं", "FIR या पुलिस शिकायत कैसे दर्ज करें"],
      evidence: [], where: [], laws: [],
      links: [{ label: "NCW शिकायत →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }, { label: "साइबर क्राइम पोर्टल →", url: "https://cybercrime.gov.in" }],
      followup: "अपनी स्थिति अपने शब्दों में बताएं और मैं सटीक मार्गदर्शन दूंगी। आप यहां सुरक्षित हैं। 💛"
    },
    kn: {
      category: "ನಾನು ಹೇಗೆ ಸಹಾಯ ಮಾಡಲಿ?", icon: "⚖️", color: "var(--gold-muted)",
      message: "ನಾನು ನಿಮಗೆ ಕಾನೂನು ವ್ಯವಸ್ಥೆಯ ಮೂಲಕ ಮಾರ್ಗದರ್ಶನ ನೀಡಲು ಇಲ್ಲಿದ್ದೇನೆ — ಸಹಾನುಭೂತಿ, ಸ್ಪಷ್ಟತೆ ಮತ್ತು ಕಾಳಜಿಯೊಂದಿಗೆ. ಯಾವುದೇ ಕಾನೂನು ಕಲಂ ಬಗ್ಗೆ ಕೇಳಿ.",
      steps: ["ಗೃಹ ಹಿಂಸೆ ಅಥವಾ ಮನೆಯಲ್ಲಿ ದೌರ್ಜನ್ಯ", "ವರದಕ್ಷಿಣೆ ಕಿರುಕುಳ ಅಥವಾ ಬೇಡಿಕೆ", "ಸೈಬರ್ ಅಪರಾಧ ಅಥವಾ ಆನ್‌ಲೈನ್ ಕಿರುಕುಳ", "ಬೆನ್ನಟ್ಟುವಿಕೆ (ಆನ್‌ಲೈನ್ ಅಥವಾ ಆಫ್‌ಲೈನ್)", "ಕೆಲಸದ ಸ್ಥಳ ಕಿರುಕುಳ (POSH Act)", "ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್ ಅಥವಾ ಬೆದರಿಕೆ", "ಯಾವುದೇ ಕಾನೂನು ಕಲಂ ವಿವರಿಸಿ", "FIR ಅಥವಾ ಪೊಲೀಸ್ ದೂರು ಹೇಗೆ ದಾಖಲಿಸಬೇಕು"],
      evidence: [], where: [], laws: [],
      links: [{ label: "NCW ದೂರು →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }, { label: "ಸೈಬರ್ ಕ್ರೈಮ್ ಪೋರ್ಟಲ್ →", url: "https://cybercrime.gov.in" }],
      followup: "ನಿಮ್ಮ ಪರಿಸ್ಥಿತಿಯನ್ನು ನಿಮ್ಮ ಮಾತಿನಲ್ಲಿ ವಿವರಿಸಿ, ನಾನು ನಿಖರ ಮಾರ್ಗದರ್ಶನ ನೀಡುತ್ತೇನೆ. ನೀವು ಇಲ್ಲಿ ಸುರಕ್ಷಿತ. 💛"
    }
  },
  ncw_link: {
    en: {
      category: "National Commission for Women", icon: "⚖️", color: "var(--gold-muted)",
      message: "The NCW is the official government body for women's rights. Here's exactly how to file a complaint — it's free and confidential:",
      steps: ["Go to ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx", "Click 'Register Online Complaint'", "Fill in your personal details", "Describe the incident in detail", "Upload any evidence", "Submit and note your complaint number"],
      evidence: ["Any documents related to your case", "Screenshots or photos", "Your ID proof"],
      where: ["NCW Online Portal: ncwapps.nic.in", "NCW Helpline: 14490"],
      laws: ["National Commission for Women Act 1990"],
      links: [{ label: "🔗 Go to NCW Complaint Portal →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "Say 'generate complaint' to prepare your complaint text before going to the NCW portal. 💛"
    },
    hi: {
      category: "राष्ट्रीय महिला आयोग", icon: "⚖️", color: "var(--gold-muted)",
      message: "NCW महिलाओं के अधिकारों के लिए आधिकारिक सरकारी संस्था है। यहां बताया गया है कि शिकायत कैसे दर्ज करें — यह निःशुल्क और गोपनीय है:",
      steps: ["ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx पर जाएं", "'Register Online Complaint' पर क्लिक करें", "अपनी व्यक्तिगत जानकारी भरें", "घटना का विस्तार से वर्णन करें", "कोई भी सबूत अपलोड करें", "सबमिट करें और शिकायत नंबर नोट करें"],
      evidence: ["आपके मामले से संबंधित कोई भी दस्तावेज़", "स्क्रीनशॉट या फ़ोटो", "आपका पहचान प्रमाण"],
      where: ["NCW ऑनलाइन पोर्टल: ncwapps.nic.in", "NCW हेल्पलाइन: 14490"],
      laws: ["National Commission for Women Act 1990"],
      links: [{ label: "🔗 NCW शिकायत पोर्टल पर जाएं →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "NCW पोर्टल पर जाने से पहले अपना शिकायत पाठ तैयार करने के लिए 'शिकायत बनाएं' कहें। 💛"
    },
    kn: {
      category: "ರಾಷ್ಟ್ರೀಯ ಮಹಿಳಾ ಆಯೋಗ", icon: "⚖️", color: "var(--gold-muted)",
      message: "NCW ಮಹಿಳಾ ಹಕ್ಕುಗಳಿಗಾಗಿ ಅಧಿಕೃತ ಸರ್ಕಾರಿ ಸಂಸ್ಥೆ. ದೂರು ದಾಖಲಿಸುವ ವಿಧಾನ — ಇದು ಉಚಿತ ಮತ್ತು ಗೌಪ್ಯ:",
      steps: ["ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx ಗೆ ಹೋಗಿ", "'Register Online Complaint' ಕ್ಲಿಕ್ ಮಾಡಿ", "ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ವಿವರ ಭರ್ತಿ ಮಾಡಿ", "ಘಟನೆಯನ್ನು ವಿವರವಾಗಿ ವಿವರಿಸಿ", "ಯಾವುದೇ ಸಾಕ್ಷ್ಯ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ", "ಸಲ್ಲಿಸಿ ಮತ್ತು ದೂರು ಸಂಖ್ಯೆ ಗಮನಿಸಿ"],
      evidence: ["ನಿಮ್ಮ ಪ್ರಕರಣಕ್ಕೆ ಸಂಬಂಧಿಸಿದ ಯಾವುದೇ ದಾಖಲೆ", "ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಅಥವಾ ಫೋಟೋ", "ನಿಮ್ಮ ID ಪ್ರಮಾಣ"],
      where: ["NCW ಆನ್‌ಲೈನ್ ಪೋರ್ಟಲ್: ncwapps.nic.in", "NCW ಸಹಾಯವಾಣಿ: 14490"],
      laws: ["National Commission for Women Act 1990"],
      links: [{ label: "🔗 NCW ದೂರು ಪೋರ್ಟಲ್‌ಗೆ ಹೋಗಿ →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }],
      followup: "NCW ಪೋರ್ಟಲ್‌ಗೆ ಹೋಗುವ ಮೊದಲು ದೂರು ಸಿದ್ಧಪಡಿಸಲು 'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ. 💛"
    }
  },
  fir_guide: {
    en: {
      category: "How to File an FIR", icon: "📋", color: "var(--sage)",
      message: "Filing an FIR is your legal right. The police CANNOT refuse to register it. Here's everything you need:",
      steps: ["Go to the nearest police station (Zero FIR — any station)", "Ask for a female officer if you prefer", "Give your statement: who, what, where, when", "Officer writes FIR and reads it back to you", "Sign only after verifying all details are correct", "Get a FREE copy of the FIR — this is your RIGHT", "Note the FIR number"],
      evidence: ["Any documents, screenshots, messages", "Medical records if applicable", "Witness contact details"],
      where: ["ANY Police Station in India (Zero FIR)", "State police portal for online FIR", "cybercrime.gov.in for cyber crimes"],
      laws: ["Section 154 CrPC — FIR is your legal right"],
      links: [{ label: "Cyber Crime FIR →", url: "https://cybercrime.gov.in" }],
      followup: "Say 'generate complaint' and I'll create a ready-to-use FIR draft. 💛"
    },
    hi: {
      category: "FIR कैसे दर्ज करें", icon: "📋", color: "var(--sage)",
      message: "FIR दर्ज कराना आपका कानूनी अधिकार है। पुलिस इसे दर्ज करने से मना नहीं कर सकती। यहां वह सब कुछ है जो आपको चाहिए:",
      steps: ["निकटतम पुलिस थाने में जाएं (Zero FIR — कोई भी थाना)", "महिला अधिकारी की मांग करें (यदि चाहें)", "अपना बयान दें: कौन, क्या, कहां, कब", "अधिकारी FIR लिखता है और आपको वापस पढ़ता है", "सभी विवरण सही होने पर ही हस्ताक्षर करें", "FIR की निःशुल्क प्रति प्राप्त करें — यह आपका अधिकार है", "FIR नंबर नोट करें"],
      evidence: ["कोई भी दस्तावेज़, स्क्रीनशॉट, संदेश", "चिकित्सा रिकॉर्ड (यदि लागू हो)", "गवाहों की संपर्क जानकारी"],
      where: ["भारत में कोई भी पुलिस थाना (Zero FIR)", "ऑनलाइन FIR के लिए राज्य पुलिस पोर्टल", "साइबर अपराधों के लिए cybercrime.gov.in"],
      laws: ["धारा 154 CrPC — FIR आपका कानूनी अधिकार है"],
      links: [{ label: "साइबर क्राइम FIR →", url: "https://cybercrime.gov.in" }],
      followup: "'शिकायत बनाएं' कहें और मैं उपयोग के लिए तैयार FIR ड्राफ्ट बनाऊंगी। 💛"
    },
    kn: {
      category: "FIR ಹೇಗೆ ದಾಖಲಿಸಬೇಕು", icon: "📋", color: "var(--sage)",
      message: "FIR ದಾಖಲಿಸುವುದು ನಿಮ್ಮ ಕಾನೂನು ಹಕ್ಕು. ಪೊಲೀಸರು ಇದನ್ನು ನೋಂದಾಯಿಸಲು ನಿರಾಕರಿಸಲು ಸಾಧ್ಯವಿಲ್ಲ. ನಿಮಗೆ ಬೇಕಾದ ಎಲ್ಲವೂ ಇಲ್ಲಿದೆ:",
      steps: ["ಹತ್ತಿರದ ಪೊಲೀಸ್ ಠಾಣೆಗೆ ಹೋಗಿ (Zero FIR — ಯಾವುದೇ ಠಾಣೆ)", "ಬೇಕಿದ್ದರೆ ಮಹಿಳಾ ಅಧಿಕಾರಿ ಕೇಳಿ", "ನಿಮ್ಮ ಹೇಳಿಕೆ ನೀಡಿ: ಯಾರು, ಏನು, ಎಲ್ಲಿ, ಯಾವಾಗ", "ಅಧಿಕಾರಿ FIR ಬರೆದು ನಿಮಗೆ ಓದಿ ಹೇಳುತ್ತಾರೆ", "ಎಲ್ಲಾ ವಿವರ ಸರಿ ಇದ್ದ ನಂತರ ಮಾತ್ರ ಸಹಿ ಮಾಡಿ", "FIR ನ ಉಚಿತ ಪ್ರತಿ ಪಡೆಯಿರಿ — ಇದು ನಿಮ್ಮ ಹಕ್ಕು", "FIR ಸಂಖ್ಯೆ ಗಮನಿಸಿ"],
      evidence: ["ಯಾವುದೇ ದಾಖಲೆ, ಸ್ಕ್ರೀನ್‌ಶಾಟ್, ಸಂದೇಶ", "ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳು (ಅನ್ವಯವಾದರೆ)", "ಸಾಕ್ಷಿಗಳ ಸಂಪರ್ಕ ವಿವರ"],
      where: ["ಭಾರತದ ಯಾವುದೇ ಪೊಲೀಸ್ ಠಾಣೆ (Zero FIR)", "ಆನ್‌ಲೈನ್ FIR ಗೆ ರಾಜ್ಯ ಪೊಲೀಸ್ ಪೋರ್ಟಲ್", "ಸೈಬರ್ ಅಪರಾಧಕ್ಕೆ cybercrime.gov.in"],
      laws: ["ಕಲಂ 154 CrPC — FIR ನಿಮ್ಮ ಕಾನೂನು ಹಕ್ಕು"],
      links: [{ label: "ಸೈಬರ್ ಕ್ರೈಮ್ FIR →", url: "https://cybercrime.gov.in" }],
      followup: "'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ, ನಾನು ಸಿದ್ಧ FIR ಕರಡು ರಚಿಸುತ್ತೇನೆ. 💛"
    }
  },
  thanks: {
    en: { category: "You're Welcome", icon: "💛", color: "var(--gold-muted)", message: "It means a lot. You are doing something incredibly important — for yourself and every woman who faces what you're facing. You are so strong. 🌟", steps: [], evidence: [], where: ["NCW Helpline: 14490", "Women Helpline: 1091"], laws: [], links: [{ label: "NCW Portal →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }], followup: "Is there anything else I can help you with? 💛" },
    hi: { category: "आपका स्वागत है", icon: "💛", color: "var(--gold-muted)", message: "इसका बहुत अर्थ है। आप कुछ अविश्वसनीय रूप से महत्वपूर्ण कर रही हैं। आप बहुत मजबूत हैं। 🌟", steps: [], evidence: [], where: ["NCW हेल्पलाइन: 14490", "महिला हेल्पलाइन: 1091"], laws: [], links: [{ label: "NCW पोर्टल →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }], followup: "क्या मैं आपकी और कोई मदद कर सकती हूं? 💛" },
    kn: { category: "ಸ್ವಾಗತ", icon: "💛", color: "var(--gold-muted)", message: "ಇದು ತುಂಬಾ ಅರ್ಥಪೂರ್ಣ. ನೀವು ತುಂಬಾ ಮುಖ್ಯವಾದ ಕೆಲಸ ಮಾಡುತ್ತಿದ್ದೀರಿ. ನೀವು ತುಂಬಾ ಶಕ್ತಿಶಾಲಿ. 🌟", steps: [], evidence: [], where: ["NCW ಸಹಾಯವಾಣಿ: 14490", "ಮಹಿಳಾ ಸಹಾಯವಾಣಿ: 1091"], laws: [], links: [{ label: "NCW ಪೋರ್ಟಲ್ →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }], followup: "ನಾನು ಮತ್ತೇನಾದರೂ ಸಹಾಯ ಮಾಡಲೇ? 💛" }
  },
  complaint_nav: {
    en: { category: "Generate Your Complaint", icon: "📄", color: "var(--gold-muted)", message: "Let's create your official complaint document! Click 'Complaint' in the navigation above.", steps: ["Click 'Complaint' in the nav bar above", "Fill in your personal details (auto-filled from profile)", "Describe the incident", "Click 'Generate Official Complaint'", "Copy or download your complaint"], evidence: [], where: [], laws: [], links: [], followup: "The complaint generator auto-suggests the right legal sections. You've got this! 💪" },
    hi: { category: "शिकायत बनाएं", icon: "📄", color: "var(--gold-muted)", message: "आइए आपका आधिकारिक शिकायत दस्तावेज़ बनाएं! ऊपर नेविगेशन में 'Complaint' पर क्लिक करें।", steps: ["ऊपर नेव बार में 'Complaint' पर क्लिक करें", "अपनी व्यक्तिगत जानकारी भरें", "घटना का वर्णन करें", "'Generate Official Complaint' पर क्लिक करें", "शिकायत कॉपी या डाउनलोड करें"], evidence: [], where: [], laws: [], links: [], followup: "शिकायत जनरेटर सही कानूनी धाराएं स्वतः सुझाता है। आप यह कर सकती हैं! 💪" },
    kn: { category: "ದೂರು ರಚಿಸಿ", icon: "📄", color: "var(--gold-muted)", message: "ನಿಮ್ಮ ಅಧಿಕೃತ ದೂರು ದಾಖಲೆ ರಚಿಸೋಣ! ಮೇಲಿನ ನ್ಯಾವಿಗೇಶನ್‌ನಲ್ಲಿ 'Complaint' ಕ್ಲಿಕ್ ಮಾಡಿ.", steps: ["ಮೇಲಿನ ನ್ಯಾವ್ ಬಾರ್‌ನಲ್ಲಿ 'Complaint' ಕ್ಲಿಕ್ ಮಾಡಿ", "ನಿಮ್ಮ ವೈಯಕ್ತಿಕ ವಿವರ ಭರ್ತಿ ಮಾಡಿ", "ಘಟನೆ ವಿವರಿಸಿ", "'Generate Official Complaint' ಕ್ಲಿಕ್ ಮಾಡಿ", "ದೂರು ನಕಲಿಸಿ ಅಥವಾ ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ"], evidence: [], where: [], laws: [], links: [], followup: "ದೂರು ಜನರೇಟರ್ ಸರಿಯಾದ ಕಾನೂನು ಕಲಂಗಳನ್ನು ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸೂಚಿಸುತ್ತದೆ. 💪" }
  },
  evidence_nav: {
    en: { category: "Evidence Upload & Security", icon: "🔐", color: "var(--sage)", message: "Smart move! Our evidence vault creates a SHA-256 hash for each file — proving in court that evidence was not tampered with.", steps: ["Click 'Evidence' in the nav bar", "Drag and drop your screenshots, recordings, documents", "Each file gets an instant SHA-256 hash", "Download the Evidence Integrity Report for court use"], evidence: [], where: [], laws: [], links: [], followup: "The evidence vault organises everything into a timeline. 💛" },
    hi: { category: "साक्ष्य अपलोड और सुरक्षा", icon: "🔐", color: "var(--sage)", message: "बहुत अच्छा! हमारा एविडेंस वॉल्ट प्रत्येक फ़ाइल के लिए SHA-256 हैश बनाता है — अदालत में साबित करता है कि साक्ष्य से छेड़छाड़ नहीं हुई।", steps: ["नेव बार में 'Evidence' पर क्लिक करें", "स्क्रीनशॉट, रिकॉर्डिंग, दस्तावेज़ ड्रैग करें", "प्रत्येक फ़ाइल को तत्काल SHA-256 हैश मिलता है", "कोर्ट उपयोग के लिए Evidence Integrity Report डाउनलोड करें"], evidence: [], where: [], laws: [], links: [], followup: "एविडेंस वॉल्ट सब कुछ टाइमलाइन में व्यवस्थित करता है। 💛" },
    kn: { category: "ಸಾಕ್ಷ್ಯ ಅಪ್‌ಲೋಡ್ ಮತ್ತು ಸುರಕ್ಷತೆ", icon: "🔐", color: "var(--sage)", message: "ಒಳ್ಳೆಯ ನಿರ್ಧಾರ! ನಮ್ಮ ಎವಿಡೆನ್ಸ್ ವಾಲ್ಟ್ ಪ್ರತಿ ಫೈಲ್‌ಗೆ SHA-256 ಹ್ಯಾಶ್ ರಚಿಸುತ್ತದೆ — ಸಾಕ್ಷ್ಯ ತಿರುಚಲ್ಪಟ್ಟಿಲ್ಲ ಎಂದು ನ್ಯಾಯಾಲಯದಲ್ಲಿ ಸಾಬೀತುಪಡಿಸುತ್ತದೆ.", steps: ["ನ್ಯಾವ್ ಬಾರ್‌ನಲ್ಲಿ 'Evidence' ಕ್ಲಿಕ್ ಮಾಡಿ", "ಸ್ಕ್ರೀನ್‌ಶಾಟ್, ರೆಕಾರ್ಡಿಂಗ್, ದಾಖಲೆ ಡ್ರ್ಯಾಗ್ ಮಾಡಿ", "ಪ್ರತಿ ಫೈಲ್‌ಗೆ ತಕ್ಷಣ SHA-256 ಹ್ಯಾಶ್ ದೊರೆಯುತ್ತದೆ", "ನ್ಯಾಯಾಲಯ ಬಳಕೆಗೆ Evidence Integrity Report ಡೌನ್‌ಲೋಡ್ ಮಾಡಿ"], evidence: [], where: [], laws: [], links: [], followup: "ಎವಿಡೆನ್ಸ್ ವಾಲ್ಟ್ ಎಲ್ಲವನ್ನೂ ಟೈಮ್‌ಲೈನ್‌ನಲ್ಲಿ ಜೋಡಿಸುತ್ತದೆ. 💛" }
  },
  cyber_link: {
    en: { category: "Cyber Crime Reporting Portal", icon: "💻", color: "#2980B9", message: "Here's a step-by-step guide to filing on the National Cyber Crime Reporting Portal:", steps: ["Go to cybercrime.gov.in", "Click 'File a Complaint' → Select 'Women/Child Related Crime'", "Register with your mobile number (OTP)", "Describe the incident with dates, times, links", "Upload screenshots and evidence", "Submit — you'll get a complaint number"], evidence: ["Screenshots of offensive content", "URLs / usernames of offender", "Messages or emails received"], where: ["cybercrime.gov.in (available 24/7)", "Local Cyber Crime Cell"], laws: ["IT Act 2000", "Section 66C, 66E, 67 IT Act"], links: [{ label: "🔗 Go to Cyber Crime Portal →", url: "https://cybercrime.gov.in" }], followup: "Say 'generate complaint' to prepare a strong incident description first. 💪" },
    hi: { category: "साइबर क्राइम रिपोर्टिंग पोर्टल", icon: "💻", color: "#2980B9", message: "राष्ट्रीय साइबर अपराध रिपोर्टिंग पोर्टल पर दर्ज करने के लिए चरण-दर-चरण मार्गदर्शिका:", steps: ["cybercrime.gov.in पर जाएं", "'File a Complaint' क्लिक करें → 'Women/Child Related Crime' चुनें", "अपने मोबाइल नंबर से रजिस्टर करें (OTP)", "तारीखों, समय, लिंक के साथ घटना का वर्णन करें", "स्क्रीनशॉट और सबूत अपलोड करें", "सबमिट करें — आपको शिकायत नंबर मिलेगा"], evidence: ["आपत्तिजनक सामग्री के स्क्रीनशॉट", "अपराधी के URL / उपयोगकर्ता नाम", "प्राप्त संदेश या ईमेल"], where: ["cybercrime.gov.in (24/7 उपलब्ध)", "स्थानीय साइबर क्राइम सेल"], laws: ["IT Act 2000", "धारा 66C, 66E, 67 IT Act"], links: [{ label: "🔗 साइबर क्राइम पोर्टल पर जाएं →", url: "https://cybercrime.gov.in" }], followup: "पहले एक मजबूत घटना विवरण तैयार करने के लिए 'शिकायत बनाएं' कहें। 💪" },
    kn: { category: "ಸೈಬರ್ ಕ್ರೈಮ್ ರಿಪೋರ್ಟಿಂಗ್ ಪೋರ್ಟಲ್", icon: "💻", color: "#2980B9", message: "ರಾಷ್ಟ್ರೀಯ ಸೈಬರ್ ಅಪರಾಧ ವರದಿ ಪೋರ್ಟಲ್‌ನಲ್ಲಿ ದಾಖಲಿಸಲು ಹಂತ ಹಂತದ ಮಾರ್ಗದರ್ಶಿ:", steps: ["cybercrime.gov.in ಗೆ ಹೋಗಿ", "'File a Complaint' ಕ್ಲಿಕ್ ಮಾಡಿ → 'Women/Child Related Crime' ಆಯ್ಕೆಮಾಡಿ", "ನಿಮ್ಮ ಮೊಬೈಲ್ ಸಂಖ್ಯೆಯಿಂದ ನೋಂದಾಯಿಸಿ (OTP)", "ದಿನಾಂಕ, ಸಮಯ, ಲಿಂಕ್‌ಗಳೊಂದಿಗೆ ಘಟನೆ ವಿವರಿಸಿ", "ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಮತ್ತು ಸಾಕ್ಷ್ಯ ಅಪ್‌ಲೋಡ್ ಮಾಡಿ", "ಸಲ್ಲಿಸಿ — ದೂರು ಸಂಖ್ಯೆ ದೊರೆಯುತ್ತದೆ"], evidence: ["ಆಕ್ಷೇಪಾರ್ಹ ವಿಷಯದ ಸ್ಕ್ರೀನ್‌ಶಾಟ್", "ಅಪರಾಧಿಯ URL / ಬಳಕೆದಾರ ಹೆಸರು", "ಸ್ವೀಕರಿಸಿದ ಸಂದೇಶ ಅಥವಾ ಇಮೇಲ್"], where: ["cybercrime.gov.in (24/7 ಲಭ್ಯ)", "ಸ್ಥಳೀಯ ಸೈಬರ್ ಕ್ರೈಮ್ ಸೆಲ್"], laws: ["IT Act 2000", "ಕಲಂ 66C, 66E, 67 IT Act"], links: [{ label: "🔗 ಸೈಬರ್ ಕ್ರೈಮ್ ಪೋರ್ಟಲ್‌ಗೆ ಹೋಗಿ →", url: "https://cybercrime.gov.in" }], followup: "ಮೊದಲು ಬಲವಾದ ಘಟನೆ ವಿವರ ಸಿದ್ಧಪಡಿಸಲು 'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ. 💪" }
  },
};

// ── LAW CITATIONS ────────────────────────────────────────────────────────────
// Mirrors backend/logic/classifier.py's LAW_SOURCES — every URL here was
// live-checked before being added (see SECURITY.md). If a law isn't listed,
// no citation link is shown for it rather than guessing one: laws/steps
// without a verified source are shown as plain text, never as if they were
// backed by something clickable.
const LAW_SOURCES = [
  ["PWDVA", "https://www.indiacode.nic.in/handle/123456789/2021", "Protection of Women from Domestic Violence Act, 2005 — India Code"],
  ["Domestic Violence Act", "https://www.indiacode.nic.in/handle/123456789/2021", "Protection of Women from Domestic Violence Act, 2005 — India Code"],
  ["Dowry Prohibition", "https://www.indiacode.nic.in/handle/123456789/1679", "Dowry Prohibition Act, 1961 — India Code"],
  ["POSH", "https://www.indiacode.nic.in/handle/123456789/2104", "Sexual Harassment of Women at Workplace Act, 2013 — India Code"],
  ["POCSO", "https://www.indiacode.nic.in/handle/123456789/2079", "Protection of Children from Sexual Offences Act, 2012 — India Code"],
  ["National Commission for Women Act", "https://www.indiacode.nic.in/handle/123456789/1944", "National Commission for Women Act, 1990 — India Code"],
  ["Legal Services Authorities Act", "https://www.indiacode.nic.in/handle/123456789/1925", "Legal Services Authorities Act, 1987 — India Code"],
  ["NALSA", "https://www.indiacode.nic.in/handle/123456789/1925", "Legal Services Authorities Act, 1987 — India Code"],
  ["IT Act", "https://www.indiacode.nic.in/handle/123456789/13116", "Information Technology Act, 2000 — India Code"],
  ["66C", "https://www.indiacode.nic.in/handle/123456789/13116", "Information Technology Act, 2000 — India Code"],
  ["66E", "https://www.indiacode.nic.in/handle/123456789/13116", "Information Technology Act, 2000 — India Code"],
  ["Section 67", "https://www.indiacode.nic.in/handle/123456789/13116", "Information Technology Act, 2000 — India Code"],
  // BNS 2023 replaced the IPC for offences on/after 1 Jul 2024; IPC still
  // applies to older incidents. No verified IPC-to-BNS section mapping is
  // used here — we cite the current Act, not a guessed section number.
  ["CrPC", "https://www.indiacode.nic.in/handle/123456789/20099", "Bharatiya Nagarik Suraksha Sanhita, 2023 (supersedes CrPC from 1 Jul 2024) — India Code"],
  ["IPC", "https://www.indiacode.nic.in/handle/123456789/20062", "Bharatiya Nyaya Sanhita, 2023 (supersedes IPC from 1 Jul 2024) — India Code"],
];

function sourceForLaw(lawName) {
  const lower = lawName.toLowerCase();
  const match = LAW_SOURCES.find(([needle]) => lower.includes(needle.toLowerCase()));
  return match ? { url: match[1], label: match[2] } : null;
}

// ── CLASSIFIER ────────────────────────────────────────────────────────────────
const classify = (msg) => {
  const m = msg.toLowerCase();
  // Legal section queries — English only (users type section numbers in any language)
  if (m.includes("498a") || m.includes("498 a") || (m.includes("section") && m.includes("498")) || (m.includes("धारा") && m.includes("498")) || (m.includes("ಕಲಂ") && m.includes("498"))) return "legal_498a";
  if ((m.includes("354d") || m.includes("354 d")) && (m.includes("stalk") || m.includes("section") || m.includes("धारा") || m.includes("ಕಲಂ"))) return "legal_354d";
  if (m.includes("354") && !m.includes("354d") && (m.includes("section") || m.includes("धारा") || m.includes("ಕಲಂ"))) return "legal_354";
  if ((m.includes("375") || m.includes("376")) && (m.includes("section") || m.includes("धारा") || m.includes("ಕಲಂ"))) return "legal_375";
  if (m.includes("66c") || (m.includes("66") && m.includes("identity"))) return "legal_66c";
  if (m.includes("66e") || (m.includes("66") && m.includes("privacy"))) return "legal_66e";
  if ((m.includes("67") && m.includes("it act")) || m.includes("section 67")) return "legal_67";
  if (m.includes("384") && (m.includes("section") || m.includes("धारा") || m.includes("ಕಲಂ"))) return "legal_384";
  if (m.includes("posh") || m.includes("prevention of sexual harassment") || (m.includes("workplace") && m.includes("act")) || (m.includes("कार्यस्थल") && m.includes("act")) || (m.includes("ಕೆಲಸ") && m.includes("act"))) return "legal_posh";
  if (m.includes("pwdva") || m.includes("domestic violence act") || m.includes("protection of women")) return "legal_pwdva";
  if (m.includes("dowry prohibition") || m.includes("दहेज निषेध") || m.includes("ವರದಕ್ಷಿಣೆ ನಿಷೇಧ")) return "legal_dowry_act";
  if (m.includes("nalsa") || m.includes("legal aid") || (m.includes("free") && m.includes("lawyer")) || m.includes("मुफ्त कानूनी") || m.includes("ಉಚಿತ ಕಾನೂನು")) return "legal_nalsa";
  // Situation queries — multilingual keywords
  if (m.includes("dowry") || m.includes("दहेज") || m.includes("ವರದಕ್ಷಿಣೆ") || (m.includes("demand") && m.includes("marriage"))) return "dowry";
  if (m.includes("domestic") || m.includes("husband beat") || m.includes("घरेलू") || m.includes("ಗೃಹ ಹಿಂಸೆ") || (m.includes("husband") && m.includes("hit")) || m.includes("पति") || m.includes("ಪತಿ")) return "domestic";
  if (m.includes("cyber") || m.includes("online") || m.includes("hack") || m.includes("साइबर") || m.includes("ಸೈಬರ್") || (m.includes("photo") && m.includes("share")) || m.includes("morphed")) return "cyber";
  if (m.includes("stalk") || m.includes("follow me") || m.includes("पीछा") || m.includes("ಬೆನ್ನಟ್ಟ")) return "stalking";
  if (m.includes("workplace") || m.includes("office") || m.includes("कार्यस्थल") || m.includes("ಕೆಲಸದ ಸ್ಥಳ") || (m.includes("boss") && m.includes("harass"))) return "workplace";
  if (m.includes("blackmail") || m.includes("extort") || m.includes("ब्लैकमेल") || m.includes("ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್") || (m.includes("threat") && m.includes("money"))) return "blackmail";
  if (m.includes("assault") || m.includes("rape") || m.includes("molest") || m.includes("बलात्कार") || m.includes("ಅತ್ಯಾಚಾರ") || (m.includes("touch") && m.includes("wrong"))) return "assault";
  if (m.includes("ncw") || m.includes("national commission") || m.includes("राष्ट्रीय महिला") || m.includes("ರಾಷ್ಟ್ರೀಯ ಮಹಿಳಾ ಆಯೋಗ")) return "ncw_link";
  if (m.includes("cyber crime") && (m.includes("portal") || m.includes("file") || m.includes("report") || m.includes("दर्ज") || m.includes("ದಾಖಲ"))) return "cyber_link";
  // Word-boundary check for "fir" — a plain substring test also matches
  // "fired", "fire", "first", "confirm" etc., which previously misread
  // "threatens to get me fired" as a question about filing an FIR.
  if (/\bfir\b/.test(m) && (m.includes("file") || m.includes("how") || m.includes("where") || m.includes("register") || m.includes("कैसे") || m.includes("हेगे"))) return "fir_guide";
  if (m.includes("helpline") || m.includes("हेल्पलाइन") || m.includes("ಸಹಾಯವಾಣಿ") || m.includes("emergency number") || m.includes("call for help")) return "helpline";
  if (m.includes("complaint") && (m.includes("generate") || m.includes("draft") || m.includes("write")) || m.includes("शिकायत बनाएं") || m.includes("ದೂರು ರಚಿಸಿ")) return "complaint_nav";
  if (m.includes("evidence") || m.includes("proof") || m.includes("upload") || m.includes("साक्ष्य") || m.includes("ಸಾಕ್ಷ್ಯ")) return "evidence_nav";
  if (m.includes("scared") || m.includes("afraid") || m.includes("डर") || m.includes("ಭಯ") || m.includes("alone") || m.includes("help me")) return "emotional";
  if (m.includes("thank") || m.includes("धन्यवाद") || m.includes("ಧನ್ಯವಾದ")) return "thanks";
  if (m.includes("husband") || m.includes("threatening") || m.includes("पति") || m.includes("ಪತಿ")) return "domestic";
  return "general";
};

// ── BUILD RESPONSE FOR CURRENT LANGUAGE ──────────────────────────────────────
const buildLegalResponse = (key, lang) => {
  const s = LEGAL_SECTIONS[key];
  if (!s) return null;
  // Legal sections stay in English for precision
  return {
    category: s.section, icon: "⚖️", color: "var(--gold-muted)",
    message: `${s.title} — ${s.desc}`,
    steps: [`Punishment: ${s.punishment}`, `Applies to: ${s.applies}`, `How to file: ${s.howToFile}`],
    evidence: [], where: [], laws: [s.section],
    links: s.links,
    followup: lang === "hi"
      ? "क्या आप इस धारा का उपयोग करके औपचारिक शिकायत बनाना चाहती हैं? 'शिकायत बनाएं' कहें। कानून आपके साथ है। 💛"
      : lang === "kn"
      ? "ಈ ಕಲಂ ಬಳಸಿ ಔಪಚಾರಿಕ ದೂರು ರಚಿಸಲು ಬಯಸುತ್ತೀರಾ? 'ದೂರು ರಚಿಸಿ' ಎಂದು ಹೇಳಿ. ಕಾನೂನು ನಿಮ್ಮ ಪರ ಇದೆ. 💛"
      : "Would you like me to generate a formal complaint using this section? Just say 'generate complaint'. You have the law on your side. 💛"
  };
};

const getResponse = (cat, lang) => {
  // Legal section responses always in English
  const legalKeys = ["legal_498a","legal_354","legal_354d","legal_375","legal_66c","legal_66e","legal_67","legal_384","legal_posh","legal_pwdva","legal_dowry_act","legal_nalsa"];
  const legalMap = { legal_498a:"498a", legal_354:"354", legal_354d:"354d", legal_375:"375", legal_66c:"66c", legal_66e:"66e", legal_67:"67", legal_384:"384", legal_posh:"posh", legal_pwdva:"pwdva", legal_dowry_act:"dowry", legal_nalsa:"nalsa" };
  if (legalKeys.includes(cat)) return buildLegalResponse(legalMap[cat], lang);
  // Situation responses in current language
  const content = RESPONSE_CONTENT[cat];
  if (content) return content[lang] || content.en;
  return RESPONSE_CONTENT.general[lang] || RESPONSE_CONTENT.general.en;
};

const QUICK_CATS = [
  { label: { en: "Domestic Violence", hi: "घरेलू हिंसा", kn: "ಗೃಹ ಹಿಂಸೆ" }, icon: "🏠", key: "domestic" },
  { label: { en: "Dowry Harassment", hi: "दहेज उत्पीड़न", kn: "ವರದಕ್ಷಿಣೆ ಕಿರುಕುಳ" }, icon: "⚖️", key: "dowry" },
  { label: { en: "Cyber Crime", hi: "साइबर अपराध", kn: "ಸೈಬರ್ ಅಪರಾಧ" }, icon: "💻", key: "cyber" },
  { label: { en: "Stalking", hi: "पीछा करना", kn: "ಬೆನ್ನಟ್ಟುವಿಕೆ" }, icon: "👁️", key: "stalking" },
  { label: { en: "Workplace Harassment", hi: "कार्यस्थल उत्पीड़न", kn: "ಕೆಲಸದ ಸ್ಥಳ ಕಿರುಕುಳ" }, icon: "🏢", key: "workplace" },
  { label: { en: "Blackmail", hi: "ब्लैकमेल", kn: "ಬ್ಲ್ಯಾಕ್‌ಮೇಲ್" }, icon: "⚠️", key: "blackmail" },
  { label: { en: "File FIR", hi: "FIR दर्ज करें", kn: "FIR ದಾಖಲಿಸಿ" }, icon: "📋", key: "fir_guide" },
  { label: { en: "Helplines", hi: "हेल्पलाइन", kn: "ಸಹಾಯವಾಣಿ" }, icon: "🚨", key: "helpline" },
];

function LinkButton({ label, url }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem", fontSize: "0.75rem", color: "var(--gold-muted)", fontWeight: "600", padding: "0.3rem 0.7rem", border: "1px solid rgba(201,168,76,0.3)", textDecoration: "none", background: "rgba(201,168,76,0.06)", transition: "all 0.25s ease", fontFamily: "'DM Sans', sans-serif", letterSpacing: "0.04em", marginBottom: "0.3rem", marginRight: "0.3rem" }}
      onMouseEnter={e => { e.currentTarget.style.background = "rgba(201,168,76,0.18)"; e.currentTarget.style.color = "var(--gold)"; }}
      onMouseLeave={e => { e.currentTarget.style.background = "rgba(201,168,76,0.06)"; e.currentTarget.style.color = "var(--gold-muted)"; }}>
      {label}
    </a>
  );
}

function BotResponse({ data }) {
  if (!data) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxWidth: "88%" }}>
      <div className="chat-bubble-bot">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.5rem", flexWrap: "wrap" }}>
          <span style={{ fontSize: "1rem" }}>{data.icon}</span>
          <span style={{ fontSize: "0.68rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: "600", color: data.color }}>{data.category}</span>
          {typeof data.confidence === "number" && (
            <span title="Backend classifier confidence" style={{
              fontSize: "0.6rem", letterSpacing: "0.06em", color: "var(--slate)",
              background: "rgba(74,103,65,0.08)", border: "1px solid rgba(74,103,65,0.15)",
              padding: "0.1rem 0.4rem", borderRadius: "999px", fontFamily: "'Space Mono', monospace"
            }}>
              {Math.round(data.confidence * 100)}% match
            </span>
          )}
        </div>
        <p style={{ fontSize: "0.88rem", lineHeight: "1.7" }}>{data.message}</p>
      </div>
      {data.steps?.length > 0 && (
        <div className="chat-bubble-bot" style={{ background: "rgba(201,168,76,0.05)" }}>
          <p style={{ fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.5rem" }}>
            {data.stepsLabel || "Immediate Steps"}
          </p>
          {data.steps.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: "0.6rem", marginBottom: "0.35rem" }}>
              <span style={{ color: "var(--gold)", fontWeight: "700", minWidth: "16px", fontSize: "0.8rem" }}>{i + 1}.</span>
              <span style={{ fontSize: "0.85rem", color: "var(--charcoal)" }}>{s}</span>
            </div>
          ))}
        </div>
      )}
      {data.where?.length > 0 && (
        <div className="chat-bubble-bot">
          <p style={{ fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.5rem" }}>Where to Go</p>
          {data.where.map((w, i) => (
            <div key={i} style={{ display: "flex", gap: "0.5rem", marginBottom: "0.25rem", fontSize: "0.85rem" }}>
              <span style={{ color: "var(--gold)" }}>→</span><span>{w}</span>
            </div>
          ))}
        </div>
      )}
      {data.evidence?.length > 0 && (
        <div className="chat-bubble-bot" style={{ background: "rgba(74,103,65,0.05)", border: "1px solid rgba(74,103,65,0.15)" }}>
          <p style={{ fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--sage)", fontWeight: "600", marginBottom: "0.5rem" }}>Evidence to Collect</p>
          {data.evidence.map((e, i) => (
            <div key={i} style={{ display: "flex", gap: "0.5rem", marginBottom: "0.2rem", fontSize: "0.82rem" }}>
              <span style={{ color: "var(--sage)" }}>✓</span><span>{e}</span>
            </div>
          ))}
        </div>
      )}
      {data.links?.length > 0 && (
        <div className="chat-bubble-bot" style={{ background: "rgba(201,168,76,0.04)" }}>
          <p style={{ fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.6rem" }}>🔗 Official Links</p>
          <div style={{ display: "flex", flexWrap: "wrap" }}>
            {data.links.map(l => <LinkButton key={l.label} label={l.label} url={l.url} />)}
          </div>
        </div>
      )}
      {data.laws?.length > 0 && (
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", paddingLeft: "0.25rem" }}>
          {data.laws.map(l => {
            const src = sourceForLaw(l);
            const badgeStyle = { fontSize: "0.65rem", letterSpacing: "0.08em", textTransform: "uppercase", background: "rgba(201,168,76,0.1)", border: "1px solid rgba(201,168,76,0.25)", color: "var(--gold-muted)", padding: "0.2rem 0.6rem", fontWeight: "600" };
            return src ? (
              <a key={l} href={src.url} target="_blank" rel="noreferrer" title={src.label}
                style={{ ...badgeStyle, textDecoration: "none", display: "inline-flex", alignItems: "center", gap: "0.25rem", cursor: "pointer" }}>
                {l} <span style={{ fontSize: "0.6rem" }}>↗</span>
              </a>
            ) : (
              <span key={l} style={badgeStyle}>{l}</span>
            );
          })}
        </div>
      )}
      {data.followup && (
        <div className="chat-bubble-bot" style={{ background: "rgba(74,103,65,0.06)", borderLeft: "3px solid var(--sage)" }}>
          <p style={{ fontSize: "0.85rem", lineHeight: "1.6", color: "var(--charcoal)", fontStyle: "italic" }}>{data.followup}</p>
        </div>
      )}
    </div>
  );
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function DashboardPage({ user, navigate, onLogout }) {
  // Language selection persists across reloads. Static UI/response text
  // switches immediately via T / RESPONSE_CONTENT; LLM-generated answers
  // and complaint drafts are translated server-side via MarianMT for
  // "hi"/"kn" (see backend/services/translation_service.py).
  // sessionStorage (not localStorage) so it lines up with the key
  // ComplaintPage.jsx already reads when passing `language` through to
  // POST /api/generate-complaint.
  const [lang, setLang] = useState(() => sessionStorage.getItem("nyaya_lang") || "en");
  const t = T[lang];

  useEffect(() => {
    sessionStorage.setItem("nyaya_lang", lang);
  }, [lang]);

  const loadHistory = () => {
    try {
      const saved = localStorage.getItem("nyaya_chat_history");
      if (saved) return JSON.parse(saved);
      const welcomeLang = lang;
      return [{
        type: "bot",
        data: {
          icon: "💛", category: "Welcome", color: "var(--gold-muted)",
          message: T[welcomeLang].welcomeMsg(user?.name || ""),
          steps: T[welcomeLang].welcomeSteps,
          evidence: [], where: [], laws: [],
          links: [{ label: "NCW Complaint Portal →", url: "https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx" }, { label: "Cyber Crime Portal →", url: "https://cybercrime.gov.in" }],
          followup: "You are safe here. Take your time. 💛"
        }
      }];
    } catch { return []; }
  };

  const [messages, setMessages] = useState(loadHistory);
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [detectedCategory, setDetectedCategory] = useState(sessionStorage.getItem("nyaya_category") || null);
  const [sessionId, setSessionId] = useState(sessionStorage.getItem("nyaya_session_id") || null);
  const [readyForComplaint, setReadyForComplaint] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(false);
  const [voiceError, setVoiceError] = useState("");
  const chatRef = useRef();
  const recognitionRef = useRef(null);

  useEffect(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SR) setVoiceSupported(true);
  }, []);

  useEffect(() => {
    if (chatRef.current) chatRef.current.scrollTop = chatRef.current.scrollHeight;
  }, [messages, typing]);

  // ── VOICE — language follows UI language ──────────────────────────────────
  const startListening = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setVoiceError("Voice not supported in this browser. Use Chrome."); return; }
    setVoiceError("");
    const recognition = new SR();
    // ✅ KEY FIX: mic language matches selected UI language
    recognition.lang = t.voiceLang;   // en-IN / hi-IN / kn-IN
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognitionRef.current = recognition;
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (e) => {
      const transcript = Array.from(e.results).map(r => r[0].transcript).join("");
      setInput(transcript);
    };
    recognition.onerror = (e) => {
      setIsListening(false);
      if (e.error === "not-allowed") setVoiceError("Microphone access denied. Allow mic in browser settings.");
      else setVoiceError("Voice error: " + e.error);
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const stopListening = () => {
    if (recognitionRef.current) { recognitionRef.current.stop(); setIsListening(false); }
  };

  const toggleVoice = () => { isListening ? stopListening() : startListening(); };

  // ── SEND MESSAGE ──────────────────────────────────────────────────────────
  // classify() (local, this file) recognizes ~25 intents: 8 situational
  // categories used for complaint drafting, plus legal-section lookups
  // (legal_498a, legal_posh, ...), navigation actions (complaint_nav,
  // evidence_nav), and meta intents (helpline, emotional, thanks, ncw_link,
  // cyber_link, fir_guide). Only the 8 situational categories mean anything
  // to the backend's classifier and to complaint generation, so only those
  // are sent to /api/chat. Everything else is answered entirely client-side:
  // sending it to the backend would silently drop it (its coarser category
  // always won the reply before) and would pollute the chat session's
  // message log — which /api/generate-complaint turns into complaint facts —
  // with off-topic questions like "what is section 498a".
  const SITUATION_CATEGORIES = ["dowry", "domestic", "cyber", "stalking", "workplace", "blackmail", "assault", "general"];
  // Named-law lookups ("what does POSH act say") — routed to /api/legal-qa
  // for a grounded, situation-aware answer (RAG over a real document corpus)
  // with automatic fallback to the same static legal_* content used before
  // RAG existed if retrieval/generation is unavailable for any reason.
  const LEGAL_KEYS = ["legal_498a", "legal_354", "legal_354d", "legal_375", "legal_66c", "legal_66e", "legal_67", "legal_384", "legal_posh", "legal_pwdva", "legal_dowry_act", "legal_nalsa"];

  const buildQaResponse = (result) => ({
    icon: result.mode === "rag" ? "🔎" : "⚖️",
    category: result.mode === "rag" ? "Grounded Answer (AI + sources)" : "Legal Information",
    color: "var(--sage)",
    message: result.answer,
    steps: [],
    evidence: [],
    where: [],
    laws: [],
    links: (result.sources || []).map(s => ({ label: s.label, url: s.url })),
    followup: null,
  });

  const finalizeReply = (cat, newMessages, msg, confidence) => {
    if (cat === "complaint_nav") navigate("complaint");
    if (cat === "evidence_nav") navigate("evidence");
    const response = getResponse(cat, lang);
    if (typeof confidence === "number") response.confidence = confidence;
    setDetectedCategory(cat);
    setTyping(false);
    const finalMessages = [...newMessages, { type: "bot", data: response }];
    setMessages(finalMessages);
    localStorage.setItem("nyaya_chat_history", JSON.stringify(finalMessages));
    if (SITUATION_CATEGORIES.includes(cat)) {
      sessionStorage.setItem("nyaya_category", cat);
      sessionStorage.setItem("nyaya_description", msg);
    }
  };

  const finalizeQaReply = (data, newMessages) => {
    setTyping(false);
    const finalMessages = [...newMessages, { type: "bot", data }];
    setMessages(finalMessages);
    localStorage.setItem("nyaya_chat_history", JSON.stringify(finalMessages));
  };

  const sendMessage = async (text) => {
    const msg = text || input.trim();
    if (!msg) return;
    setInput("");
    setVoiceError("");
    const userMsg = { type: "user", text: msg };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    localStorage.setItem("nyaya_chat_history", JSON.stringify(newMessages));
    setTyping(true);

    const localCat = classify(msg);

    if (!SITUATION_CATEGORIES.includes(localCat)) {
      if (LEGAL_KEYS.includes(localCat)) {
        // Named-law lookup — try the RAG-backed endpoint for a grounded,
        // situation-aware answer. It already falls back to static legal_*
        // content server-side if RAG is unavailable; if the request itself
        // fails (network down), fall through to the same instant local
        // content below as a second layer of fallback.
        try {
          const result = await legalQaApi.ask(msg, sessionId, lang);
          finalizeQaReply(buildQaResponse(result), newMessages);
          return;
        } catch {
          // fall through to local content below
        }
      }
      // Nav action, meta intent, or legal-qa unavailable — instant local content.
      setTimeout(() => finalizeReply(localCat, newMessages, msg), 500);
      return;
    }

    try {
      const res = await chatApi.send({ session_id: sessionId, message: msg, language: lang });
      setSessionId(res.session_id);
      sessionStorage.setItem("nyaya_session_id", res.session_id);
      setReadyForComplaint(res.ready_for_complaint);
      finalizeReply(res.category, newMessages, msg, res.confidence);
    } catch {
      // Backend unreachable/rate-limited — keep the chat usable offline.
      setTimeout(() => finalizeReply(localCat, newMessages, msg), 600);
    }
  };

  const handleCategoryClick = (key) => {
    const labels = { en: "I need help with", hi: "मुझे मदद चाहिए", kn: "ನನಗೆ ಸಹಾಯ ಬೇಕು" };
    const catName = QUICK_CATS.find(c => c.key === key)?.label[lang] || key;
    sendMessage(`${labels[lang]} ${catName}`);
  };

  const getDetectedCategoryLabel = () => {
    if (!detectedCategory) return null;
    const content = RESPONSE_CONTENT[detectedCategory];
    if (content) return content[lang]?.category || content.en?.category;
    return null;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", background: "var(--cream)" }}>
      {/* NAV */}
      <nav className="nav">
        <div className="nav-logo">Nyaya<span>Shield</span></div>
        <div className="nav-links">
          <button className="nav-link active">Dashboard</button>
          <button className="nav-link" onClick={() => navigate("complaint")}>Complaint</button>
          <button className="nav-link" onClick={() => navigate("evidence")}>Evidence</button>
          <button className="nav-link" onClick={() => navigate("profile")}>Profile</button>
          <button className="btn-outline" style={{ padding: "0.4rem 1rem", fontSize: "0.7rem" }} onClick={onLogout}>Exit</button>
        </div>
      </nav>

      <div style={{ paddingTop: "72px", display: "flex", flex: 1 }}>
        {/* LEFT SIDEBAR */}
        <div style={{ width: "280px", minWidth: "280px", borderRight: "1px solid rgba(201,168,76,0.15)", padding: "2rem 1.5rem", display: "flex", flexDirection: "column", gap: "1.5rem", background: "var(--ivory)", overflowY: "auto" }}>
          <div style={{ padding: "1.25rem", background: "var(--ink)", animation: "fadeUp 0.6s ease" }}>
            <div style={{ width: "44px", height: "44px", background: "var(--gold)", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "'Cormorant Garamond', serif", fontSize: "1.3rem", color: "var(--ink)", fontWeight: "600", marginBottom: "0.75rem" }}>
              {(user?.name || "U")[0].toUpperCase()}
            </div>
            <p style={{ color: "var(--cream)", fontWeight: "500", fontSize: "0.95rem" }}>{user?.name}</p>
            <p style={{ color: "rgba(245,240,232,0.4)", fontSize: "0.75rem", marginTop: "0.2rem" }}>{user?.phone}</p>
            {getDetectedCategoryLabel() && (
              <div style={{ marginTop: "0.75rem" }}>
                <span style={{ fontSize: "0.62rem", letterSpacing: "0.1em", textTransform: "uppercase", background: "rgba(201,168,76,0.15)", color: "var(--gold)", padding: "0.2rem 0.6rem", fontWeight: "600" }}>
                  {getDetectedCategoryLabel()}
                </span>
              </div>
            )}
          </div>

          <div>
            <p style={{ fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.75rem" }}>{t.quickActions}</p>
            {[
              { label: t.quickActionsList[0].label, icon: "📄", action: () => navigate("complaint"), color: "var(--ink)" },
              { label: t.quickActionsList[1].label, icon: "🔐", action: () => navigate("evidence"), color: "var(--sage)" },
              { label: t.quickActionsList[2].label, icon: "🌐", action: () => window.open("https://cybercrime.gov.in", "_blank"), color: "#2980B9" },
              { label: t.quickActionsList[3].label, icon: "⚖️", action: () => window.open("https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx", "_blank"), color: "var(--rust)" },
              { label: t.quickActionsList[4].label, icon: "🏢", action: () => window.open("https://shebox.wcd.gov.in", "_blank"), color: "#16A085" },
            ].map((a, i) => (
              <button key={i} onClick={a.action} style={{ width: "100%", display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.8rem 1rem", background: "transparent", border: "1px solid rgba(26,20,16,0.08)", borderBottom: "none", cursor: "pointer", transition: "all 0.3s ease", fontFamily: "'DM Sans', sans-serif", fontSize: "0.8rem", color: "var(--charcoal)", fontWeight: "500", animation: `fadeUp 0.5s ease ${i * 0.1}s both` }}
                onMouseEnter={e => { e.currentTarget.style.background = a.color; e.currentTarget.style.color = "white"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--charcoal)"; }}>
                <span>{a.icon}</span>{a.label}
              </button>
            ))}
            <div style={{ border: "1px solid rgba(26,20,16,0.08)", height: "1px" }} />
          </div>

          <div>
            <p style={{ fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.75rem" }}>{t.browseIssue}</p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              {QUICK_CATS.map((cat, i) => (
                <button key={cat.key} onClick={() => handleCategoryClick(cat.key)} className="category-chip"
                  style={{ animation: `fadeUp 0.5s ease ${0.3 + i * 0.08}s both`, textAlign: "left" }}>
                  <span>{cat.icon}</span>{cat.label[lang] || cat.label.en}
                </button>
              ))}
            </div>
          </div>

          <div style={{ padding: "1rem", background: "rgba(192,57,43,0.06)", border: "1px solid rgba(192,57,43,0.15)", marginTop: "auto" }}>
            <p style={{ fontSize: "0.68rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--rust)", fontWeight: "600", marginBottom: "0.4rem" }}>{t.emergency}</p>
            <p style={{ fontSize: "0.8rem", color: "var(--charcoal)", lineHeight: "1.8" }}>
              Women Helpline: <strong>1091</strong><br />
              One Stop Centre: <strong>181</strong><br />
              Police: <strong>100</strong><br />
              NCW: <strong>14490</strong>
            </p>
          </div>
        </div>

        {/* MAIN CHAT */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "1.5rem 2rem", borderBottom: "1px solid rgba(201,168,76,0.15)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div>
              <h2 style={{ fontSize: "1.6rem", fontWeight: "300", color: "var(--ink)" }}>
                {t.title} <em style={{ fontStyle: "italic", color: "var(--gold)" }}>{t.titleItalic}</em>
              </h2>
              <p style={{ fontSize: "0.75rem", color: "var(--slate)", letterSpacing: "0.05em" }}>{t.subtitle}</p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--sage-light)", animation: "pulseGold 2s infinite" }} />
                <span style={{ fontSize: "0.7rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--sage)" }}>{t.secure}</span>
              </div>
              <div style={{ display: "flex", border: "1px solid rgba(26,20,16,0.15)" }}>
                {[["en", "EN"], ["hi", "हिं"], ["kn", "ಕನ"]].map(([code, label]) => (
                  <button key={code} onClick={() => setLang(code)}
                    style={{
                      background: lang === code ? "var(--gold)" : "none",
                      color: lang === code ? "#fff" : "var(--slate)",
                      border: "none", fontSize: "0.7rem", fontWeight: lang === code ? "600" : "400",
                      padding: "0.3rem 0.6rem", cursor: "pointer", fontFamily: "'DM Sans', sans-serif",
                    }}>
                    {label}
                  </button>
                ))}
              </div>
              <button onClick={() => { localStorage.removeItem("nyaya_chat_history"); window.location.reload(); }}
                style={{ background: "none", border: "1px solid rgba(26,20,16,0.15)", fontSize: "0.68rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--slate)", padding: "0.3rem 0.75rem", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
                {t.clearHistory}
              </button>
            </div>
          </div>

          <div ref={chatRef} style={{ flex: 1, overflowY: "auto", padding: "2rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: "flex", justifyContent: msg.type === "user" ? "flex-end" : "flex-start" }}>
                {msg.type === "user"
                  ? <div className="chat-bubble-user">{msg.text}</div>
                  : <BotResponse data={msg.data} />}
              </div>
            ))}
            {typing && (
              <div style={{ display: "flex" }}>
                <div className="chat-bubble-bot" style={{ padding: "0.75rem 1rem" }}>
                  <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                    {[0, 1, 2].map(i => (
                      <div key={i} style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--gold)", animation: `float 1s ease-in-out ${i * 0.2}s infinite` }} />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Suggestions */}
          <div style={{ padding: "0 2rem 0.75rem", display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {t.suggestions.map(q => (
              <button key={q} onClick={() => sendMessage(q)} style={{ fontSize: "0.72rem", padding: "0.35rem 0.8rem", background: "transparent", border: "1px solid rgba(201,168,76,0.25)", color: "var(--gold-muted)", cursor: "pointer", fontFamily: "'DM Sans', sans-serif", transition: "all 0.3s ease" }}
                onMouseEnter={e => { e.currentTarget.style.background = "rgba(201,168,76,0.1)"; e.currentTarget.style.color = "var(--gold)"; }}
                onMouseLeave={e => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--gold-muted)"; }}>
                {q}
              </button>
            ))}
          </div>

          {voiceError && (
            <div style={{ padding: "0 2rem 0.5rem" }}>
              <p style={{ fontSize: "0.72rem", color: "var(--rust)", background: "rgba(192,57,43,0.06)", border: "1px solid rgba(192,57,43,0.15)", padding: "0.4rem 0.8rem" }}>{voiceError}</p>
            </div>
          )}

          {readyForComplaint && (
            <div style={{ padding: "0 2rem 0.5rem" }}>
              <button
                onClick={() => navigate("complaint")}
                style={{
                  width: "100%", textAlign: "left", cursor: "pointer",
                  fontSize: "0.78rem", color: "var(--sage)", background: "rgba(74,103,65,0.06)",
                  border: "1px solid rgba(74,103,65,0.2)", padding: "0.6rem 0.9rem",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                ✓ I have enough detail to draft a complaint — click to generate it →
              </button>
            </div>
          )}

          {/* Input + Voice */}
          <div style={{ padding: "1.25rem 2rem", borderTop: "1px solid rgba(201,168,76,0.15)", background: "var(--ivory)" }}>
            <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-end" }}>
              <textarea
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder={isListening ? t.listening : t.inputPlaceholder}
                style={{ flex: 1, background: isListening ? "rgba(192,57,43,0.04)" : "transparent", border: "none", borderBottom: `1px solid ${isListening ? "rgba(192,57,43,0.4)" : "rgba(26,20,16,0.2)"}`, padding: "0.75rem 0", fontFamily: "'DM Sans', sans-serif", fontSize: "0.92rem", color: "var(--ink)", outline: "none", resize: "none", height: "50px", lineHeight: "1.5", transition: "border-color 0.3s ease" }}
              />
              {voiceSupported && (
                <button onClick={toggleVoice} title={isListening ? "Stop" : t.voiceHint}
                  style={{ width: "46px", height: "46px", minWidth: "46px", background: isListening ? "var(--rust)" : "rgba(201,168,76,0.1)", border: `1px solid ${isListening ? "var(--rust)" : "rgba(201,168,76,0.3)"}`, borderRadius: "50%", cursor: "pointer", fontSize: "1.1rem", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.3s ease", animation: isListening ? "pulseGold 1s infinite" : "none" }}
                  onMouseEnter={e => { if (!isListening) e.currentTarget.style.background = "rgba(201,168,76,0.2)"; }}
                  onMouseLeave={e => { if (!isListening) e.currentTarget.style.background = "rgba(201,168,76,0.1)"; }}>
                  {isListening ? "⏹" : "🎙️"}
                </button>
              )}
              <button onClick={() => sendMessage()} className="btn-primary" style={{ minWidth: "90px", height: "46px", padding: "0 1rem" }}>
                <span>{t.send}</span>
              </button>
            </div>
            {voiceSupported && !isListening && (
              <p style={{ fontSize: "0.65rem", color: "var(--slate)", marginTop: "0.4rem", letterSpacing: "0.05em" }}>
                {t.voiceHint} · {lang === "en" ? "Speaking: English" : lang === "hi" ? "बोलें: हिंदी" : "ಮಾತನಾಡಿ: ಕನ್ನಡ"}
              </p>
            )}
            {isListening && (
              <p style={{ fontSize: "0.65rem", color: "var(--rust)", marginTop: "0.4rem", letterSpacing: "0.05em", animation: "pulseGold 1s infinite" }}>
                {t.listening}
              </p>
            )}
          </div>
        </div>

        {/* RIGHT PANEL */}
        <div style={{ width: "260px", minWidth: "260px", borderLeft: "1px solid rgba(201,168,76,0.15)", padding: "2rem 1.5rem", background: "var(--ivory)", display: "flex", flexDirection: "column", gap: "1.5rem", overflowY: "auto" }}>
          <div>
            <p style={{ fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "1rem" }}>{t.yourRights}</p>
            {t.rightsList.map((item, i) => (
              <div key={i} style={{ padding: "0.75rem", borderBottom: "1px solid rgba(201,168,76,0.1)", animation: `fadeUp 0.5s ease ${i * 0.1}s both` }}>
                <p style={{ fontSize: "0.8rem", fontWeight: "600", color: "var(--ink)", marginBottom: "0.2rem" }}>{item.r}</p>
                <p style={{ fontSize: "0.73rem", color: "var(--slate)", lineHeight: "1.5" }}>{item.d}</p>
              </div>
            ))}
          </div>
          <div style={{ padding: "1rem", background: "rgba(201,168,76,0.06)", border: "1px solid rgba(201,168,76,0.15)" }}>
            <p style={{ fontSize: "0.68rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.5rem" }}>{t.nextSteps}</p>
            <p style={{ fontSize: "0.78rem", color: "var(--charcoal)", lineHeight: "1.6" }}>{t.nextStepsDesc}</p>
            <button className="btn-gold" style={{ marginTop: "0.75rem", padding: "0.6rem 1rem", fontSize: "0.72rem", width: "100%" }} onClick={() => navigate("complaint")}>{t.generateComplaint}</button>
          </div>
          <div style={{ padding: "0.85rem 1rem", background: "rgba(26,20,16,0.04)", border: "1px solid rgba(26,20,16,0.08)" }}>
            <p style={{ fontSize: "0.68rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--slate)", fontWeight: "600", marginBottom: "0.4rem" }}>⚖️ {lang === "en" ? "Ask any legal section" : lang === "hi" ? "कोई भी धारा पूछें" : "ಯಾವ ಕಲಂ ಬೇಕಾದರೂ ಕೇಳಿ"}</p>
            <p style={{ fontSize: "0.72rem", color: "var(--slate)", lineHeight: "1.5" }}>
              {lang === "en" ? 'Try: "What is Section 498A?" or "Explain POSH Act"' : lang === "hi" ? '"धारा 498A क्या है?" या "POSH Act समझाएं"' : '"ಕಲಂ 498A ಏನು?" ಅಥವಾ "POSH Act ವಿವರಿಸಿ"'}
            </p>
          </div>
          <div>
            <p style={{ fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.75rem" }}>{t.officialPortals}</p>
            {[
              { name: "Cyber Crime Portal", url: "https://cybercrime.gov.in" },
              { name: "National Commission for Women", url: "https://ncwapps.nic.in" },
              { name: "SHe-Box (Workplace)", url: "https://shebox.wcd.gov.in" },
              { name: "NALSA Free Legal Aid", url: "https://nalsa.gov.in" },
              { name: "One Stop Centre Scheme", url: "https://wcd.gov.in/offerings/one-stop-centre-scheme" },
            ].map(p => (
              <a key={p.name} href={p.url} target="_blank" rel="noreferrer" style={{ display: "block", fontSize: "0.76rem", color: "var(--gold-muted)", padding: "0.45rem 0", borderBottom: "1px solid rgba(201,168,76,0.08)", textDecoration: "none", transition: "color 0.3s ease" }}
                onMouseEnter={e => e.currentTarget.style.color = "var(--gold)"}
                onMouseLeave={e => e.currentTarget.style.color = "var(--gold-muted)"}>
                ↗ {p.name}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}