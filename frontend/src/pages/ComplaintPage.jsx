import { useState, useRef } from "react";
import { generateComplaintApi } from "../api";

// Mirrors the LAW_SOURCES in Dashboardpage.jsx / backend/logic/classifier.py
// — every URL was live-checked before being added (see SECURITY.md). No
// entry means no citation link is shown for it, rather than guessing one.
const LAW_SOURCES = [
  ["PWDVA", "https://www.indiacode.nic.in/handle/123456789/2021", "Protection of Women from Domestic Violence Act, 2005 — India Code"],
  ["Dowry Prohibition", "https://www.indiacode.nic.in/handle/123456789/1679", "Dowry Prohibition Act, 1961 — India Code"],
  ["POSH", "https://www.indiacode.nic.in/handle/123456789/2104", "Sexual Harassment of Women at Workplace Act, 2013 — India Code"],
  ["POCSO", "https://www.indiacode.nic.in/handle/123456789/2079", "Protection of Children from Sexual Offences Act, 2012 — India Code"],
  ["IT Act", "https://www.indiacode.nic.in/handle/123456789/13116", "Information Technology Act, 2000 — India Code"],
  ["CrPC", "https://www.indiacode.nic.in/handle/123456789/20099", "Bharatiya Nagarik Suraksha Sanhita, 2023 (supersedes CrPC from 1 Jul 2024) — India Code"],
  ["IPC", "https://www.indiacode.nic.in/handle/123456789/20062", "Bharatiya Nyaya Sanhita, 2023 (supersedes IPC from 1 Jul 2024) — India Code"],
];

function sourceForLaw(lawName) {
  const lower = lawName.toLowerCase();
  const match = LAW_SOURCES.find(([needle]) => lower.includes(needle.toLowerCase()));
  return match ? { url: match[1], label: match[2] } : null;
}

const CATEGORY_LAWS = {
  dowry: { title: "Dowry Harassment", laws: ["Section 498A IPC", "Dowry Prohibition Act 1961", "PWDVA 2005"], authority: "Police Station / National Commission for Women" },
  domestic: { title: "Domestic Violence", laws: ["PWDVA 2005", "Section 354 IPC", "Section 498A IPC"], authority: "Protection Officer / Magistrate / NCW" },
  cyber: { title: "Cyber Crime / Online Harassment", laws: ["Section 66C IT Act", "Section 354D IPC", "Section 67 IT Act"], authority: "Cyber Crime Cell / cybercrime.gov.in" },
  cyber_link: { title: "Cyber Crime", laws: ["Section 66C IT Act", "Section 67 IT Act"], authority: "Cyber Crime Cell / cybercrime.gov.in" },
  stalking: { title: "Stalking", laws: ["Section 354D IPC", "Section 12 PWDVA"], authority: "Police / Magistrate" },
  workplace: { title: "Workplace Harassment", laws: ["POSH Act 2013", "Section 354A IPC"], authority: "Internal Complaints Committee (ICC)" },
  blackmail: { title: "Blackmail / Threats", laws: ["Section 384 IPC", "Section 66E IT Act"], authority: "Police / Cyber Crime Cell" },
  assault: { title: "Physical / Sexual Assault", laws: ["Section 375/376 IPC", "POCSO Act"], authority: "Police Station (Zero FIR)" },
  fir_guide: { title: "General Complaint / FIR", laws: ["Section 154 CrPC"], authority: "Nearest Police Station" },
  general: { title: "Legal Complaint", laws: ["Applicable IPC Sections"], authority: "Relevant Authority" },
};

const TEMPLATES = {
  dowry: "My husband and in-laws have been demanding additional dowry since our marriage. They have been threatening me and causing physical and emotional harm. I wish to report this under the Dowry Prohibition Act 1961 and Section 498A IPC.",
  domestic: "I am being subjected to continuous physical, emotional, and verbal abuse by my husband/family members at home. The violence has been ongoing and I fear for my safety. I seek immediate protection under the PWDVA 2005.",
  cyber: "I am being harassed online by an individual who has been sending threatening messages, sharing my personal content without consent, and misusing my identity online. I wish to report this under the IT Act 2000 and IPC.",
  stalking: "An individual has been repeatedly following me, monitoring my movements, and contacting me against my will both online and offline. This behaviour has made me fear for my personal safety.",
  workplace: "I am being sexually harassed by a colleague/supervisor at my workplace. The harassment has been ongoing and is creating a hostile work environment. I wish to formally complain under the POSH Act 2013.",
  blackmail: "An individual is threatening me and demanding money/compliance under the threat of releasing private/false information about me. I wish to report this extortion under Section 384 IPC.",
  assault: "I was physically/sexually assaulted on the specified date and time. I have sought medical attention and obtained a Medico-Legal Certificate. I wish to register a Zero FIR under the relevant sections of IPC.",
  general: "I wish to formally report an incident that has caused me harm and distress. The following details describe the situation for which I am seeking legal remedy.",
};

// ── Timeline / Folder System ──────────────────────────────────────────────
function TimelineView({ entries, onDelete }) {
  if (entries.length === 0) return (
    <div style={{ padding: "1.5rem", textAlign: "center", color: "var(--slate)", fontSize: "0.82rem" }}>
      No documents yet. Generate your first complaint above.
    </div>
  );
  return (
    <div style={{ position: "relative", paddingLeft: "2rem" }}>
      <div style={{ position: "absolute", left: "0.6rem", top: 0, bottom: 0, width: "1px", background: "rgba(201,168,76,0.25)" }} />
      {entries.map((e, i) => (
        <div key={e.id} style={{ position: "relative", marginBottom: "1.25rem", animation: `fadeUp 0.5s ease ${i * 0.1}s both` }}>
          <div style={{ position: "absolute", left: "-1.75rem", top: "0.75rem", width: "10px", height: "10px", borderRadius: "50%", background: "var(--gold)", border: "2px solid var(--cream)" }} />
          <div className="card" style={{ padding: "1rem 1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "0.4rem" }}>
              <div>
                <p style={{ fontSize: "0.8rem", fontWeight: "600", color: "var(--ink)" }}>{e.title}</p>
                <p style={{ fontSize: "0.68rem", color: "var(--gold-muted)", letterSpacing: "0.08em", textTransform: "uppercase" }}>{e.category}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <p style={{ fontSize: "0.68rem", color: "var(--slate)" }}>{e.date}</p>
                <p style={{ fontSize: "0.65rem", color: "var(--slate)", fontFamily: "'Space Mono', monospace" }}>{e.time}</p>
              </div>
            </div>
            <p style={{ fontSize: "0.75rem", color: "var(--slate)", lineHeight: "1.5", marginBottom: "0.6rem" }}>
              {e.preview}...
            </p>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button onClick={() => { navigator.clipboard.writeText(e.full); }} style={{ fontSize: "0.65rem", letterSpacing: "0.08em", textTransform: "uppercase", background: "transparent", border: "1px solid rgba(201,168,76,0.25)", color: "var(--gold-muted)", padding: "0.25rem 0.6rem", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Copy</button>
              <button onClick={() => {
                const blob = new Blob([e.full], { type: "text/plain" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a"); a.href = url; a.download = `${e.title}.txt`; a.click();
                URL.revokeObjectURL(url);
              }} style={{ fontSize: "0.65rem", letterSpacing: "0.08em", textTransform: "uppercase", background: "rgba(201,168,76,0.1)", border: "1px solid rgba(201,168,76,0.25)", color: "var(--gold-muted)", padding: "0.25rem 0.6rem", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Download</button>
              <button onClick={() => onDelete(e.id)} style={{ fontSize: "0.65rem", letterSpacing: "0.08em", textTransform: "uppercase", background: "transparent", border: "1px solid rgba(192,57,43,0.2)", color: "var(--rust)", padding: "0.25rem 0.6rem", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>Delete</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ComplaintPage({ user, navigate }) {
  const cat = sessionStorage.getItem("nyaya_category") || "general";
  const catInfo = CATEGORY_LAWS[cat] || CATEGORY_LAWS.general;

  const [form, setForm] = useState({
    victimName: user?.name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    incidentDate: "",
    incidentTime: "",
    incidentLocation: "",
    accusedName: "",
    accusedRelation: "",
    description: sessionStorage.getItem("nyaya_description") || TEMPLATES[cat] || TEMPLATES.general,
    evidence: "",
    witnesses: "",
  });

  const [generated, setGenerated] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [complaint, setComplaint] = useState("");
  const [generatedBy, setGeneratedBy] = useState(null); // "openai" | "template" | null (offline mock)
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("generate");
  const [timeline, setTimeline] = useState(() => {
    try { return JSON.parse(localStorage.getItem("nyaya_complaint_timeline") || "[]"); } catch { return []; }
  });
  const previewRef = useRef();

  const update = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const saveToTimeline = (text, source) => {
    const today = new Date();
    const entry = {
      id: Date.now().toString(),
      title: `Complaint — ${catInfo.title}`,
      category: catInfo.title,
      date: today.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }),
      time: today.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
      preview: text.slice(0, 120),
      full: text,
      generatedBy: source || null,
    };
    const updated = [entry, ...timeline];
    setTimeline(updated);
    localStorage.setItem("nyaya_complaint_timeline", JSON.stringify(updated));
  };

  const deleteEntry = (id) => {
    const updated = timeline.filter(e => e.id !== id);
    setTimeline(updated);
    localStorage.setItem("nyaya_complaint_timeline", JSON.stringify(updated));
  };

  const generateComplaint = async () => {
    setGenerating(true);

    // If this complaint follows a chat conversation, prefer the real
    // backend draft (OpenAI-or-template, per /api/generate-complaint) over
    // the client-side mock below — it uses the actual conversation history.
    const sessionId = sessionStorage.getItem("nyaya_session_id");
    if (sessionId) {
      try {
        const evidenceIds = JSON.parse(sessionStorage.getItem("nyaya_evidence_ids") || "[]");
        const lang = sessionStorage.getItem("nyaya_lang") || "en";
        const result = await generateComplaintApi.generate(sessionId, evidenceIds, lang);
        setComplaint(result.structured_text);
        setGeneratedBy(result.generated_by);
        setGenerating(false);
        setGenerated(true);
        saveToTimeline(result.structured_text, result.generated_by);
        setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth" }), 300);
        return;
      } catch {
        // Backend/session unavailable — fall through to the offline mock below.
      }
    }

    setTimeout(() => {
      const today = new Date();
      const dateStr = today.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
      const text = `FORMAL COMPLAINT — ${catInfo.title.toUpperCase()}
${"═".repeat(60)}

To,
The Competent Authority,
${catInfo.authority}

Subject: Formal complaint regarding ${catInfo.title}

Date: ${dateStr}

${"─".repeat(60)}

COMPLAINANT / VICTIM DETAILS
${"─".repeat(30)}
Full Name    : ${form.victimName || "[Name]"}
Phone        : ${form.phone || "[Phone]"}
City         : ${form.city || "[City]"}

ACCUSED DETAILS
${"─".repeat(30)}
Name         : ${form.accusedName || "[Name of Accused / Unknown]"}
Relation     : ${form.accusedRelation || "[Relation to Complainant]"}

INCIDENT DETAILS
${"─".repeat(30)}
Date         : ${form.incidentDate || "[Date of Incident]"}
Time         : ${form.incidentTime || "[Approximate Time]"}
Location     : ${form.incidentLocation || "[Location of Incident]"}
Category     : ${catInfo.title}

DESCRIPTION OF INCIDENT
${"─".repeat(30)}
${form.description || "[Please provide a detailed description of the incident]"}

EVIDENCE AVAILABLE
${"─".repeat(30)}
${form.evidence || "Evidence to be submitted separately as per availability."}

WITNESSES
${"─".repeat(30)}
${form.witnesses || "No witnesses identified at this time. To be provided if available."}

APPLICABLE LEGAL PROVISIONS
${"─".repeat(30)}
${catInfo.laws.map(l => "• " + l).join("\n")}

RELIEF SOUGHT
${"─".repeat(30)}
I respectfully request the competent authority to:
1. Register this complaint and take immediate cognizance
2. Initiate appropriate legal proceedings against the accused
3. Ensure my personal safety and protection during proceedings
4. Provide all legally mandated support and assistance
5. Take all necessary steps to deliver swift justice

DECLARATION
${"─".repeat(30)}
I, ${form.victimName || "[Name]"}, hereby solemnly declare that the information provided in this complaint is true and correct to the best of my knowledge and belief. I am making this complaint voluntarily, without coercion, and with full understanding of its legal implications.

Complainant Signature : ___________________
Name                  : ${form.victimName || "[Name]"}
Date                  : ${dateStr}
Place                 : ${form.city || "[City]"}

${"═".repeat(60)}
Document generated by Nyaya Shield — AI-Powered Women's Legal Aid Platform
This document is for reference. Please consult a qualified legal professional.
Document ID: NS-${Date.now().toString(36).toUpperCase()}`;

      setComplaint(text);
      setGeneratedBy(null);
      setGenerating(false);
      setGenerated(true);
      saveToTimeline(text, null);
      setTimeout(() => previewRef.current?.scrollIntoView({ behavior: "smooth" }), 300);
    }, 1800);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(complaint);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([complaint], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `NyayaShield_${catInfo.title.replace(/\s+/g, "_")}_${new Date().toLocaleDateString("en-IN").replace(/\//g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const TABS = [
    { id: "generate", label: "Generate Complaint" },
    { id: "timeline", label: `Document Folder (${timeline.length})` },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)" }}>
      <nav className="nav">
        <div className="nav-logo">Nyaya<span>Shield</span></div>
        <div className="nav-links">
          <button className="nav-link" onClick={() => navigate("dashboard")}>← Dashboard</button>
          <button className="nav-link active">Complaint</button>
          <button className="nav-link" onClick={() => navigate("evidence")}>Evidence</button>
        </div>
      </nav>

      <div style={{ paddingTop: "72px", maxWidth: "960px", margin: "0 auto", padding: "100px 2rem 4rem" }}>

        {/* Header */}
        <div style={{ marginBottom: "2.5rem", animation: "fadeUp 0.7s ease" }}>
          <p style={{ fontSize: "0.72rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.5rem" }}>Step 3 of 4</p>
          <h1 style={{ fontSize: "3.2rem", fontWeight: "300", color: "var(--ink)", lineHeight: "1.1", marginBottom: "0.75rem" }}>
            Complaint <em style={{ fontStyle: "italic", color: "var(--gold)" }}>Generator</em>
          </h1>
          <div className="gold-line" />
          <div style={{ display: "flex", alignItems: "center", gap: "1rem", marginTop: "0.5rem", flexWrap: "wrap" }}>
            <span style={{ fontSize: "0.72rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600" }}>
              Category: {catInfo.title}
            </span>
            {catInfo.laws.map(l => {
              const src = sourceForLaw(l);
              const style = { fontSize: "0.62rem", background: "rgba(201,168,76,0.1)", border: "1px solid rgba(201,168,76,0.2)", color: "var(--gold-muted)", padding: "0.15rem 0.5rem" };
              return src ? (
                <a key={l} href={src.url} target="_blank" rel="noreferrer" title={src.label} style={{ ...style, textDecoration: "none" }}>{l} ↗</a>
              ) : (
                <span key={l} style={style}>{l}</span>
              );
            })}
          </div>
        </div>

        {/* TABS */}
        <div style={{ display: "flex", gap: "0", marginBottom: "2rem", borderBottom: "1px solid rgba(201,168,76,0.2)" }}>
          {TABS.map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{
              padding: "0.75rem 1.5rem", background: "none", border: "none",
              borderBottom: activeTab === tab.id ? "2px solid var(--gold)" : "2px solid transparent",
              color: activeTab === tab.id ? "var(--ink)" : "var(--slate)",
              fontFamily: "'DM Sans', sans-serif", fontSize: "0.82rem", fontWeight: activeTab === tab.id ? "600" : "400",
              cursor: "pointer", transition: "all 0.3s ease", letterSpacing: "0.04em"
            }}>
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB: GENERATE */}
        {activeTab === "generate" && (
          <>
            <div className="card" style={{ padding: "2.5rem", marginBottom: "2rem", animation: "fadeUp 0.7s ease 0.2s both" }}>
              <p style={{ fontSize: "0.72rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "2rem" }}>Complaint Details</p>

              {/* Row 1 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", marginBottom: "2.5rem" }}>
                <div><label className="input-label">Your Full Name</label><input className="input-field" placeholder="Enter your name" value={form.victimName} onChange={e => update("victimName", e.target.value)} /></div>
                <div><label className="input-label">Phone Number</label><input className="input-field" placeholder="+91 XXXXX XXXXX" value={form.phone} onChange={e => update("phone", e.target.value)} /></div>
              </div>

              {/* Row 2 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", marginBottom: "2.5rem" }}>
                <div><label className="input-label">City / Location</label><input className="input-field" placeholder="Your city" value={form.city} onChange={e => update("city", e.target.value)} /></div>
                <div><label className="input-label">Date of Incident</label><input className="input-field" type="date" value={form.incidentDate} onChange={e => update("incidentDate", e.target.value)} /></div>
              </div>

              {/* Row 3 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", marginBottom: "2.5rem" }}>
                <div><label className="input-label">Time of Incident</label><input className="input-field" type="time" value={form.incidentTime} onChange={e => update("incidentTime", e.target.value)} /></div>
                <div><label className="input-label">Location of Incident</label><input className="input-field" placeholder="Where did it happen?" value={form.incidentLocation} onChange={e => update("incidentLocation", e.target.value)} /></div>
              </div>

              {/* Row 4 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", marginBottom: "2.5rem" }}>
                <div><label className="input-label">Accused Name (Optional)</label><input className="input-field" placeholder="Name of the person" value={form.accusedName} onChange={e => update("accusedName", e.target.value)} /></div>
                <div><label className="input-label">Relation to You</label><input className="input-field" placeholder="e.g., husband, colleague" value={form.accusedRelation} onChange={e => update("accusedRelation", e.target.value)} /></div>
              </div>

              {/* Description */}
              <div style={{ marginBottom: "2.5rem" }}>
                <label className="input-label">Detailed Description of Incident</label>
                <textarea className="input-field" placeholder="Describe what happened in detail..." value={form.description} onChange={e => update("description", e.target.value)}
                  style={{ resize: "vertical", minHeight: "130px", lineHeight: "1.7" }} />
              </div>

              {/* Row 5 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem", marginBottom: "2.5rem" }}>
                <div>
                  <label className="input-label">Evidence Available</label>
                  <textarea className="input-field" placeholder="e.g., screenshots, audio recordings, medical certificate..." value={form.evidence} onChange={e => update("evidence", e.target.value)} style={{ resize: "vertical", minHeight: "80px" }} />
                </div>
                <div>
                  <label className="input-label">Witnesses (Optional)</label>
                  <textarea className="input-field" placeholder="Names and contact of witnesses..." value={form.witnesses} onChange={e => update("witnesses", e.target.value)} style={{ resize: "vertical", minHeight: "80px" }} />
                </div>
              </div>

              <button className="btn-primary" onClick={generateComplaint} disabled={generating} style={{ minWidth: "240px" }}>
                <span>
                  {generating ? (
                    <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                      <span style={{ display: "inline-block", animation: "rotateSlow 1s linear infinite", border: "2px solid var(--cream)", borderTopColor: "transparent", borderRadius: "50%", width: "14px", height: "14px" }} />
                      Generating Official Complaint...
                    </span>
                  ) : "Generate Official Complaint →"}
                </span>
              </button>
            </div>

            {/* Preview */}
            {generated && (
              <div ref={previewRef} style={{ animation: "fadeUp 0.8s cubic-bezier(0.16,1,0.3,1)" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "1rem", flexWrap: "wrap", gap: "0.75rem" }}>
                  <div>
                    <p style={{ fontSize: "0.72rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--sage)", fontWeight: "600", display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
                      ✓ Complaint Generated & Saved to Folder
                      {generatedBy && (
                        <span style={{
                          fontSize: "0.62rem", letterSpacing: "0.04em", textTransform: "none",
                          background: generatedBy === "openai" ? "rgba(41,128,185,0.1)" : "rgba(201,168,76,0.12)",
                          border: `1px solid ${generatedBy === "openai" ? "rgba(41,128,185,0.3)" : "rgba(201,168,76,0.3)"}`,
                          color: generatedBy === "openai" ? "#2980B9" : "var(--gold-muted)",
                          padding: "0.15rem 0.5rem", fontFamily: "'Space Mono', monospace"
                        }}>
                          generated_by: {generatedBy}
                        </span>
                      )}
                    </p>
                    <h3 style={{ fontSize: "1.4rem", fontWeight: "300", color: "var(--ink)" }}>Preview & Export</h3>
                  </div>
                  <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                    <button className="btn-outline" onClick={handleCopy} style={{ padding: "0.6rem 1.2rem", fontSize: "0.75rem" }}>{copied ? "✓ Copied!" : "Copy Text"}</button>
                    <button className="btn-gold" onClick={handleDownload} style={{ padding: "0.6rem 1.2rem", fontSize: "0.75rem" }}>Download .txt</button>
                    <button className="btn-primary" onClick={() => window.open("https://ncwapps.nic.in/onlinecomplaintsv2/frmPubRegistration.aspx", "_blank")} style={{ padding: "0.6rem 1.2rem" }}>
                      <span>Submit to NCW →</span>
                    </button>
                    <button className="btn-primary" onClick={() => window.open("https://cybercrime.gov.in", "_blank")} style={{ padding: "0.6rem 1.2rem", background: "var(--sage)" }}>
                      <span style={{ color: "var(--cream)" }}>Cyber Crime Portal →</span>
                    </button>
                  </div>
                </div>

                <div style={{ marginBottom: "1rem", padding: "0.85rem 1.25rem", background: "rgba(192,57,43,0.05)", border: "1px solid rgba(192,57,43,0.15)" }}>
                  <p style={{ fontSize: "0.74rem", color: "var(--rust)", lineHeight: "1.6" }}>
                    ⚠️ This is an AI-assisted drafting aid, not legal advice and not an official FIR or legal filing. Please review it and consult a qualified legal professional before submitting anywhere.
                  </p>
                </div>

                <div className="card" style={{ padding: "2.5rem", fontFamily: "'Space Mono', monospace", fontSize: "0.76rem", lineHeight: "1.9", color: "var(--charcoal)", whiteSpace: "pre-wrap", background: "var(--ivory)", borderLeft: "3px solid var(--gold)", maxHeight: "500px", overflowY: "auto" }}>
                  {complaint}
                </div>

                <div style={{ marginTop: "1.5rem", padding: "1rem 1.5rem", background: "rgba(74,103,65,0.06)", border: "1px solid rgba(74,103,65,0.15)", display: "flex", alignItems: "center", gap: "1rem" }}>
                  <span style={{ fontSize: "1.2rem" }}>✅</span>
                  <p style={{ fontSize: "0.82rem", color: "var(--sage)", lineHeight: "1.5" }}>
                    <strong>Saved to your Document Folder!</strong> Click the "Document Folder" tab to view your timeline.
                    <button onClick={() => navigate("evidence")} style={{ background: "none", border: "none", color: "var(--gold-muted)", cursor: "pointer", fontWeight: "600", marginLeft: "0.5rem", fontSize: "0.82rem", textDecoration: "underline" }}>
                      Upload Evidence →
                    </button>
                  </p>
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB: TIMELINE FOLDER */}
        {activeTab === "timeline" && (
          <div style={{ animation: "fadeUp 0.6s ease" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <div>
                <h3 style={{ fontSize: "1.4rem", fontWeight: "300", color: "var(--ink)" }}>Document <em style={{ fontStyle: "italic", color: "var(--gold)" }}>Folder</em></h3>
                <p style={{ fontSize: "0.8rem", color: "var(--slate)" }}>{timeline.length} complaint{timeline.length !== 1 ? "s" : ""} saved on this device</p>
              </div>
              {timeline.length > 0 && (
                <button onClick={() => {
                  if (window.confirm("Delete all saved complaints?")) {
                    setTimeline([]);
                    localStorage.removeItem("nyaya_complaint_timeline");
                  }
                }} style={{ fontSize: "0.72rem", letterSpacing: "0.08em", textTransform: "uppercase", background: "transparent", border: "1px solid rgba(192,57,43,0.2)", color: "var(--rust)", padding: "0.5rem 1rem", cursor: "pointer", fontFamily: "'DM Sans', sans-serif" }}>
                  Clear All
                </button>
              )}
            </div>

            {timeline.length === 0 && (
              <div style={{ padding: "4rem 2rem", textAlign: "center", border: "1px dashed rgba(201,168,76,0.3)" }}>
                <p style={{ fontSize: "2rem", marginBottom: "1rem" }}>📂</p>
                <p style={{ fontSize: "1rem", color: "var(--slate)", fontFamily: "'Cormorant Garamond', serif", fontStyle: "italic" }}>Your document folder is empty</p>
                <p style={{ fontSize: "0.82rem", color: "var(--slate)", marginTop: "0.5rem" }}>Generated complaints are automatically saved here with timestamps.</p>
                <button className="btn-gold" style={{ marginTop: "1.5rem" }} onClick={() => setActiveTab("generate")}>Generate First Complaint →</button>
              </div>
            )}

            <TimelineView entries={timeline} onDelete={deleteEntry} />
          </div>
        )}
      </div>
    </div>
  );
}