import { useState, useCallback } from "react";

// ── CLOUDINARY CONFIG ─────────────────────────────────────────────────────────
// 🔧 SETUP (5 minutes):
// 1. Go to cloudinary.com → Sign up free (25GB storage, no credit card)
// 2. Copy your Cloud Name from the Dashboard
// 3. Settings → Upload → Add upload preset → set to "Unsigned" → copy preset name
// 4. Replace the two values below:
const CLOUDINARY_CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
const CLOUDINARY_UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;

const CLOUDINARY_CONFIGURED =
  CLOUDINARY_CLOUD_NAME !== "YOUR_CLOUD_NAME" &&
  CLOUDINARY_UPLOAD_PRESET !== "YOUR_UPLOAD_PRESET";

// ── UTILITIES ─────────────────────────────────────────────────────────────────
async function sha256(file) {
  const buffer = await file.arrayBuffer();
  const hashBuffer = await crypto.subtle.digest("SHA-256", buffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function uploadToCloudinary(file) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);

  const resourceType = file.type.startsWith("video/")
    ? "video"
    : file.type.startsWith("audio/")
    ? "video"
    : file.type.startsWith("image/")
    ? "image"
    : "raw";

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/${resourceType}/upload`;

  const res = await fetch(endpoint, { method: "POST", body: formData });
  if (!res.ok) {
    const errData = await res.json();
    console.error("Cloudinary error details:", JSON.stringify(errData));
    throw new Error("Cloudinary upload failed");
  }
  const data = await res.json();
  return {
    url: data.secure_url,
    publicId: data.public_id,
    format: data.format,
    bytes: data.bytes,
  };
}

const formatSize = (bytes) => {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
};

const fileIcon = (type) => {
  if (!type) return "📎";
  if (type.startsWith("image/")) return "🖼️";
  if (type.startsWith("video/")) return "🎥";
  if (type.startsWith("audio/")) return "🎵";
  if (type.includes("pdf")) return "📄";
  return "📎";
};

// ── TIMELINE ENTRY CARD ───────────────────────────────────────────────────────
function TimelineEntry({ entry, onDelete }) {
  const [copying, setCopying] = useState(false);

  const copyHash = () => {
    navigator.clipboard.writeText(entry.hash);
    setCopying(true);
    setTimeout(() => setCopying(false), 1500);
  };

  return (
    <div
      style={{
        position: "relative",
        marginBottom: "1.25rem",
        animation: "fadeUp 0.5s ease both",
      }}
    >
      {/* Timeline dot */}
      <div
        style={{
          position: "absolute",
          left: "-1.75rem",
          top: "1rem",
          width: "10px",
          height: "10px",
          borderRadius: "50%",
          background: entry.cloudUrl ? "var(--sage)" : "var(--gold)",
          border: "2px solid var(--cream)",
          boxShadow: entry.cloudUrl
            ? "0 0 0 3px rgba(74,103,65,0.15)"
            : "0 0 0 3px rgba(201,168,76,0.15)",
        }}
      />

      <div className="card" style={{ padding: "1rem 1.25rem" }}>
        {/* Top row: file info + timestamp */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            marginBottom: "0.6rem",
            flexWrap: "wrap",
            gap: "0.5rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
            <span style={{ fontSize: "1.2rem" }}>{fileIcon(entry.mimeType)}</span>
            <div>
              <p
                style={{
                  fontSize: "0.82rem",
                  fontWeight: "600",
                  color: "var(--ink)",
                  wordBreak: "break-word",
                }}
              >
                {entry.name}
              </p>
              <p style={{ fontSize: "0.68rem", color: "var(--slate)" }}>
                {formatSize(entry.size)} · {entry.mimeType || "Unknown type"}
              </p>
            </div>
          </div>
          <div style={{ textAlign: "right", flexShrink: 0 }}>
            <p
              style={{
                fontSize: "0.68rem",
                color: "var(--gold-muted)",
                letterSpacing: "0.06em",
              }}
            >
              {entry.date}
            </p>
            <p
              style={{
                fontSize: "0.65rem",
                color: "var(--slate)",
                fontFamily: "'Space Mono', monospace",
              }}
            >
              {entry.time}
            </p>
          </div>
        </div>

        {/* Cloud status badge */}
        {entry.cloudUrl ? (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              fontSize: "0.65rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              background: "rgba(74,103,65,0.08)",
              border: "1px solid rgba(74,103,65,0.2)",
              color: "var(--sage)",
              padding: "0.2rem 0.6rem",
              fontWeight: "600",
              marginBottom: "0.6rem",
            }}
          >
            ☁️ Secured in Cloud · Cloudinary
          </div>
        ) : (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "0.4rem",
              fontSize: "0.65rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              background: "rgba(201,168,76,0.06)",
              border: "1px solid rgba(201,168,76,0.2)",
              color: "var(--gold-muted)",
              padding: "0.2rem 0.6rem",
              fontWeight: "600",
              marginBottom: "0.6rem",
            }}
          >
            💾 Local Only · Configure Cloudinary for cloud
          </div>
        )}

        {/* SHA-256 Hash */}
        <div
          style={{
            background: "rgba(201,168,76,0.06)",
            border: "1px solid rgba(201,168,76,0.15)",
            padding: "0.5rem 0.75rem",
            marginBottom: "0.6rem",
          }}
        >
          <p
            style={{
              fontSize: "0.65rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "var(--sage)",
              fontWeight: "600",
              marginBottom: "0.2rem",
            }}
          >
            SHA-256 Hash (Tamper-Proof Fingerprint)
          </p>
          <p
            style={{
              fontFamily: "'Space Mono', monospace",
              fontSize: "0.68rem",
              color: "var(--gold-muted)",
              wordBreak: "break-all",
              lineHeight: "1.5",
            }}
          >
            {entry.hash}
          </p>
        </div>

        {/* Action buttons */}
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
          <button
            onClick={copyHash}
            style={{
              fontSize: "0.65rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              background: copying ? "rgba(74,103,65,0.1)" : "transparent",
              border: "1px solid rgba(201,168,76,0.25)",
              color: copying ? "var(--sage)" : "var(--gold-muted)",
              padding: "0.25rem 0.6rem",
              cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif",
              transition: "all 0.3s ease",
            }}
          >
            {copying ? "✓ Copied!" : "Copy Hash"}
          </button>

          {entry.cloudUrl && (
            <a
              href={entry.cloudUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                fontSize: "0.65rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                background: "rgba(74,103,65,0.08)",
                border: "1px solid rgba(74,103,65,0.2)",
                color: "var(--sage)",
                padding: "0.25rem 0.6rem",
                cursor: "pointer",
                fontFamily: "'DM Sans', sans-serif",
                textDecoration: "none",
              }}
            >
              View in Cloud ↗
            </a>
          )}

          <button
            onClick={() => onDelete(entry.id)}
            style={{
              fontSize: "0.65rem",
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              background: "transparent",
              border: "1px solid rgba(192,57,43,0.2)",
              color: "var(--rust)",
              padding: "0.25rem 0.6rem",
              cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif",
            }}
          >
            Remove
          </button>
        </div>
      </div>
    </div>
  );
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────────
export default function EvidencePage({ navigate }) {
  const [files, setFiles] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({});
  const [activeTab, setActiveTab] = useState("upload");
  const [savedEvidence, setSavedEvidence] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("nyaya_evidence_timeline") || "[]");
    } catch {
      return [];
    }
  });

  const processFiles = useCallback(
    async (newFiles) => {
      setProcessing(true);
      const processed = [];

      for (const f of Array.from(newFiles)) {
        const fileId = Math.random().toString(36).slice(2);
        setUploadProgress((prev) => ({ ...prev, [fileId]: "hashing" }));

        // Step 1: SHA-256 hash (always, instant, browser-native)
        const hash = await sha256(f);
        const localUrl = URL.createObjectURL(f);
        const now = new Date();

        let cloudUrl = null;
        let cloudPublicId = null;

        // Step 2: Upload to Cloudinary if configured
        if (CLOUDINARY_CONFIGURED) {
          setUploadProgress((prev) => ({ ...prev, [fileId]: "uploading" }));
          try {
            const cloud = await uploadToCloudinary(f);
            cloudUrl = cloud.url;
            cloudPublicId = cloud.publicId;
            setUploadProgress((prev) => ({ ...prev, [fileId]: "done" }));
          } catch (err) {
            console.error("Cloudinary upload error:", err);
            setUploadProgress((prev) => ({ ...prev, [fileId]: "error" }));
          }
        } else {
          setUploadProgress((prev) => ({ ...prev, [fileId]: "done" }));
        }

        const entry = {
          id: fileId,
          name: f.name,
          size: f.size,
          mimeType: f.type || "Unknown",
          type: f.type.startsWith("image/")
            ? "image"
            : f.type.startsWith("video/")
            ? "video"
            : f.type.startsWith("audio/")
            ? "audio"
            : "document",
          hash,
          localUrl,
          cloudUrl,
          cloudPublicId,
          date: now.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
          }),
          time: now.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
          }),
        };

        processed.push(entry);
      }

      setFiles((prev) => [...prev, ...processed]);

      // Save timeline entries (without localUrl — that's session only)
      const timelineEntries = processed.map(({ localUrl: _skip, ...rest }) => rest);
      const updatedSaved = [...timelineEntries, ...savedEvidence];
      setSavedEvidence(updatedSaved);
      localStorage.setItem("nyaya_evidence_timeline", JSON.stringify(updatedSaved));

      setProcessing(false);
    },
    [savedEvidence]
  );

  const handleDrop = useCallback(
    (e) => {
      e.preventDefault();
      setDragging(false);
      processFiles(e.dataTransfer.files);
    },
    [processFiles]
  );

  const removeFile = (id) => setFiles((prev) => prev.filter((f) => f.id !== id));

  const deleteFromTimeline = (id) => {
    const updated = savedEvidence.filter((e) => e.id !== id);
    setSavedEvidence(updated);
    localStorage.setItem("nyaya_evidence_timeline", JSON.stringify(updated));
  };

  const downloadReport = () => {
    const entries = savedEvidence;
    const cloudCount = entries.filter((e) => e.cloudUrl).length;
    const report = `EVIDENCE INTEGRITY REPORT
Generated by Nyaya Shield — AI-Powered Women's Legal Aid Platform
Report Date: ${new Date().toLocaleString("en-IN")}
${"═".repeat(64)}

Total Files Secured   : ${entries.length}
Cloud-Backed Files    : ${cloudCount}
Local-Only Files      : ${entries.length - cloudCount}

${entries
  .map(
    (f, i) => `
File ${i + 1}
${"─".repeat(44)}
Name          : ${f.name}
Size          : ${formatSize(f.size)}
Type          : ${f.mimeType}
Uploaded      : ${f.date} at ${f.time}
Cloud Storage : ${f.cloudUrl ? "✓ Secured in Cloudinary — " + f.cloudUrl : "✗ Local only"}
SHA-256 Hash  : ${f.hash}
`
  )
  .join("\n")}

${"═".repeat(64)}
VERIFICATION STATEMENT

The SHA-256 cryptographic hashes listed above serve as tamper-proof
fingerprints for each file. These hashes can be independently verified
by any party to confirm that the files have not been modified since
the time of upload.

To verify: compute the SHA-256 hash of the original file and compare
with the hash listed in this report. An exact match confirms the file
is unchanged and has not been tampered with.

Cloud-backed files are additionally secured with a permanent URL and
can be retrieved from any device at any time.

${"═".repeat(64)}
Nyaya Shield · Women's Legal Aid Platform
Document ID: NS-${Date.now().toString(36).toUpperCase()}`;

    const blob = new Blob([report], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `NyayaShield_Evidence_Report_${new Date()
      .toLocaleDateString("en-IN")
      .replace(/\//g, "-")}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const TABS = [
    { id: "upload", label: "Upload Evidence" },
    { id: "vault", label: `Evidence Vault (${savedEvidence.length})` },
  ];

  const cloudCount = savedEvidence.filter((e) => e.cloudUrl).length;

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)" }}>
      {/* NAV */}
      <nav className="nav">
        <div className="nav-logo">
          Nyaya<span>Shield</span>
        </div>
        <div className="nav-links">
          <button className="nav-link" onClick={() => navigate("dashboard")}>
            ← Dashboard
          </button>
          <button className="nav-link" onClick={() => navigate("complaint")}>
            Complaint
          </button>
          <button className="nav-link active">Evidence</button>
        </div>
      </nav>

      <div
        style={{
          maxWidth: "900px",
          margin: "0 auto",
          padding: "100px 2rem 4rem",
        }}
      >
        {/* HEADER */}
        <div style={{ marginBottom: "2.5rem", animation: "fadeUp 0.7s ease" }}>
          <p
            style={{
              fontSize: "0.72rem",
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "var(--gold-muted)",
              fontWeight: "600",
              marginBottom: "0.5rem",
            }}
          >
            Step 4 of 4
          </p>
          <h1
            style={{
              fontSize: "3.2rem",
              fontWeight: "300",
              color: "var(--ink)",
              lineHeight: "1.1",
              marginBottom: "0.75rem",
            }}
          >
            Evidence{" "}
            <em style={{ fontStyle: "italic", color: "var(--gold)" }}>Vault</em>
          </h1>
          <div className="gold-line" />
          <p
            style={{
              fontSize: "0.88rem",
              color: "var(--slate)",
              lineHeight: "1.6",
              maxWidth: "580px",
            }}
          >
            Every file is instantly hashed using SHA-256 — a tamper-proof
            cryptographic fingerprint. Files are also uploaded to Cloudinary
            cloud storage for permanent, device-independent access.
          </p>
        </div>

        {/* CLOUDINARY STATUS BANNER */}
        {!CLOUDINARY_CONFIGURED && (
          <div
            style={{
              padding: "1rem 1.5rem",
              background: "rgba(201,168,76,0.06)",
              border: "1px solid rgba(201,168,76,0.2)",
              marginBottom: "1.5rem",
              display: "flex",
              alignItems: "flex-start",
              gap: "0.75rem",
              animation: "fadeUp 0.6s ease",
            }}
          >
            <span style={{ fontSize: "1.1rem", marginTop: "0.1rem" }}>☁️</span>
            <div>
              <p
                style={{
                  fontSize: "0.78rem",
                  fontWeight: "600",
                  color: "var(--gold-muted)",
                  letterSpacing: "0.06em",
                  textTransform: "uppercase",
                  marginBottom: "0.3rem",
                }}
              >
                Cloud Storage Not Configured
              </p>
              <p
                style={{
                  fontSize: "0.78rem",
                  color: "var(--slate)",
                  lineHeight: "1.6",
                }}
              >
                SHA-256 hashing works perfectly right now. To enable cloud
                backup:{" "}
                <strong>
                  (1) Sign up free at cloudinary.com → (2) Copy Cloud Name →
                  (3) Create unsigned upload preset → (4) Replace
                  YOUR_CLOUD_NAME and YOUR_UPLOAD_PRESET at the top of
                  EvidencePage.jsx
                </strong>
              </p>
            </div>
          </div>
        )}

        {CLOUDINARY_CONFIGURED && (
          <div
            style={{
              padding: "0.75rem 1.25rem",
              background: "rgba(74,103,65,0.06)",
              border: "1px solid rgba(74,103,65,0.2)",
              marginBottom: "1.5rem",
              display: "flex",
              alignItems: "center",
              gap: "0.75rem",
            }}
          >
            <span>☁️</span>
            <p
              style={{
                fontSize: "0.78rem",
                color: "var(--sage)",
                fontWeight: "600",
              }}
            >
              Cloud Storage Active · {cloudCount} file
              {cloudCount !== 1 ? "s" : ""} secured in Cloudinary ·{" "}
              {savedEvidence.length - cloudCount} local only
            </p>
          </div>
        )}

        {/* TABS */}
        <div
          style={{
            display: "flex",
            gap: "0",
            marginBottom: "2rem",
            borderBottom: "1px solid rgba(201,168,76,0.2)",
          }}
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: "0.75rem 1.5rem",
                background: "none",
                border: "none",
                borderBottom:
                  activeTab === tab.id
                    ? "2px solid var(--gold)"
                    : "2px solid transparent",
                color:
                  activeTab === tab.id ? "var(--ink)" : "var(--slate)",
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "0.82rem",
                fontWeight: activeTab === tab.id ? "600" : "400",
                cursor: "pointer",
                transition: "all 0.3s ease",
                letterSpacing: "0.04em",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── TAB: UPLOAD ── */}
        {activeTab === "upload" && (
          <>
            {/* DROP ZONE */}
            <div
              onDrop={handleDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onClick={() => document.getElementById("fileInput").click()}
              style={{
                border: `2px dashed ${
                  dragging ? "var(--gold)" : "rgba(201,168,76,0.3)"
                }`,
                padding: "4rem 2rem",
                textAlign: "center",
                cursor: "pointer",
                background: dragging
                  ? "rgba(201,168,76,0.05)"
                  : "var(--ivory)",
                transition: "all 0.3s ease",
                marginBottom: "2rem",
                animation: "fadeUp 0.7s ease 0.2s both",
              }}
            >
              <input
                id="fileInput"
                type="file"
                multiple
                hidden
                onChange={(e) => {
                  if (e.target.files.length) processFiles(e.target.files);
                }}
              />
              <div
                style={{
                  width: "70px",
                  height: "70px",
                  background: "rgba(201,168,76,0.1)",
                  border: "1px solid rgba(201,168,76,0.3)",
                  borderRadius: "50%",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 1.5rem",
                  fontSize: "1.8rem",
                  animation: processing
                    ? "pulseGold 1s infinite"
                    : dragging
                    ? "pulseGold 1s infinite"
                    : "float 3s ease-in-out infinite",
                }}
              >
                {processing ? "⏳" : "🔐"}
              </div>

              <h3
                style={{
                  fontSize: "1.5rem",
                  fontWeight: "300",
                  color: "var(--ink)",
                  marginBottom: "0.5rem",
                }}
              >
                {processing
                  ? CLOUDINARY_CONFIGURED
                    ? "Hashing & uploading to cloud..."
                    : "Hashing your files..."
                  : dragging
                  ? "Drop to secure"
                  : "Drop files here to secure"}
              </h3>
              <p
                style={{
                  fontSize: "0.82rem",
                  color: "var(--slate)",
                  marginBottom: "1rem",
                }}
              >
                Screenshots · Videos · Audio · PDFs · Documents — any file type
              </p>
              <div
                style={{
                  display: "flex",
                  gap: "0.5rem",
                  justifyContent: "center",
                  flexWrap: "wrap",
                }}
              >
                {["JPG / PNG", "MP4", "PDF", "DOC", "MP3", "AAC", "AVI", "TXT"].map(
                  (t) => (
                    <span
                      key={t}
                      style={{
                        fontSize: "0.65rem",
                        letterSpacing: "0.1em",
                        background: "rgba(201,168,76,0.08)",
                        border: "1px solid rgba(201,168,76,0.2)",
                        color: "var(--gold-muted)",
                        padding: "0.25rem 0.6rem",
                      }}
                    >
                      {t}
                    </span>
                  )
                )}
              </div>
            </div>

            {/* HOW HASHING PROTECTS YOU */}
            {files.length === 0 && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                  gap: "1rem",
                  animation: "fadeUp 0.7s ease 0.4s both",
                }}
              >
                {[
                  {
                    icon: "🔐",
                    title: "SHA-256 Tamper Detection",
                    desc: "Every file gets a unique cryptographic fingerprint. Any change — even one pixel — creates a completely different hash, proving tampering.",
                  },
                  {
                    icon: "☁️",
                    title: "Cloud Backup",
                    desc: "Files uploaded to Cloudinary are permanently stored and accessible from any device, even if your phone is taken or damaged.",
                  },
                  {
                    icon: "📋",
                    title: "Court-Ready Report",
                    desc: "Download an evidence integrity report with all hashes — acceptable as proof of authenticity in legal proceedings.",
                  },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="card"
                    style={{ padding: "1.5rem", textAlign: "center" }}
                  >
                    <div
                      style={{ fontSize: "2rem", marginBottom: "0.75rem" }}
                    >
                      {item.icon}
                    </div>
                    <p
                      style={{
                        fontWeight: "600",
                        fontSize: "0.85rem",
                        marginBottom: "0.4rem",
                        color: "var(--ink)",
                      }}
                    >
                      {item.title}
                    </p>
                    <p
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--slate)",
                        lineHeight: "1.5",
                      }}
                    >
                      {item.desc}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* PROCESSED FILES LIST */}
            {files.length > 0 && (
              <div style={{ animation: "fadeUp 0.6s ease" }}>
                {/* Success banner */}
                <div
                  style={{
                    padding: "1rem 1.5rem",
                    background: CLOUDINARY_CONFIGURED
                      ? "rgba(74,103,65,0.06)"
                      : "rgba(201,168,76,0.06)",
                    border: `1px solid ${
                      CLOUDINARY_CONFIGURED
                        ? "rgba(74,103,65,0.2)"
                        : "rgba(201,168,76,0.2)"
                    }`,
                    display: "flex",
                    alignItems: "center",
                    gap: "1rem",
                    marginBottom: "1.5rem",
                  }}
                >
                  <span style={{ fontSize: "1.5rem" }}>
                    {CLOUDINARY_CONFIGURED ? "☁️" : "🛡️"}
                  </span>
                  <div>
                    <p
                      style={{
                        fontSize: "0.78rem",
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                        color: CLOUDINARY_CONFIGURED
                          ? "var(--sage)"
                          : "var(--gold-muted)",
                        fontWeight: "600",
                      }}
                    >
                      {CLOUDINARY_CONFIGURED
                        ? "Evidence Secured with SHA-256 + Cloud Storage"
                        : "Evidence Integrity Secured Using SHA-256 Hashing"}
                    </p>
                    <p
                      style={{
                        fontSize: "0.78rem",
                        color: "var(--charcoal)",
                        marginTop: "0.2rem",
                      }}
                    >
                      {files.length} file{files.length > 1 ? "s" : ""} processed
                      · Saved to Evidence Vault
                    </p>
                  </div>
                </div>

                {/* Header + actions */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: "1rem",
                    flexWrap: "wrap",
                    gap: "0.75rem",
                  }}
                >
                  <h3
                    style={{
                      fontSize: "1.2rem",
                      fontWeight: "300",
                      color: "var(--ink)",
                    }}
                  >
                    Secured Files ({files.length})
                  </h3>
                  <div style={{ display: "flex", gap: "0.75rem" }}>
                    <button
                      className="btn-outline"
                      onClick={() => setActiveTab("vault")}
                      style={{ padding: "0.5rem 1rem", fontSize: "0.72rem" }}
                    >
                      View Vault →
                    </button>
                    <button
                      className="btn-gold"
                      onClick={downloadReport}
                      style={{ padding: "0.6rem 1.25rem", fontSize: "0.75rem" }}
                    >
                      Download Hash Report
                    </button>
                  </div>
                </div>

                {/* File cards */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "0.75rem",
                  }}
                >
                  {files.map((file, i) => {
                    const progress = uploadProgress[file.id];
                    return (
                      <div
                        key={file.id}
                        className="card"
                        style={{
                          padding: "1.25rem 1.5rem",
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "1.25rem",
                          animation: `fadeUp 0.5s ease ${i * 0.1}s both`,
                        }}
                      >
                        {/* Thumbnail */}
                        <div
                          style={{
                            width: "56px",
                            height: "56px",
                            minWidth: "56px",
                            background: "rgba(201,168,76,0.1)",
                            border: "1px solid rgba(201,168,76,0.2)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "1.5rem",
                            overflow: "hidden",
                          }}
                        >
                          {file.mimeType?.startsWith("image/") && file.localUrl ? (
                            <img
                              src={file.localUrl}
                              alt=""
                              style={{
                                width: "100%",
                                height: "100%",
                                objectFit: "cover",
                              }}
                            />
                          ) : (
                            fileIcon(file.mimeType)
                          )}
                        </div>

                        {/* Info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "0.75rem",
                              marginBottom: "0.4rem",
                              flexWrap: "wrap",
                            }}
                          >
                            <p
                              style={{
                                fontWeight: "500",
                                fontSize: "0.9rem",
                                color: "var(--ink)",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                                maxWidth: "300px",
                              }}
                            >
                              {file.name}
                            </p>
                            <span
                              style={{
                                fontSize: "0.68rem",
                                color: "var(--slate)",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {formatSize(file.size)}
                            </span>
                          </div>

                          {/* Status indicators */}
                          <div
                            style={{
                              display: "flex",
                              gap: "0.5rem",
                              marginBottom: "0.35rem",
                              flexWrap: "wrap",
                            }}
                          >
                            <span
                              style={{
                                fontSize: "0.65rem",
                                letterSpacing: "0.08em",
                                textTransform: "uppercase",
                                color: "var(--sage)",
                                fontWeight: "600",
                              }}
                            >
                              ✓ SHA-256 Hash Generated
                            </span>
                            {CLOUDINARY_CONFIGURED && (
                              <span
                                style={{
                                  fontSize: "0.65rem",
                                  letterSpacing: "0.08em",
                                  textTransform: "uppercase",
                                  color:
                                    file.cloudUrl
                                      ? "var(--sage)"
                                      : progress === "uploading"
                                      ? "var(--gold-muted)"
                                      : "var(--rust)",
                                  fontWeight: "600",
                                }}
                              >
                                {file.cloudUrl
                                  ? "☁️ Cloud Secured"
                                  : progress === "uploading"
                                  ? "⏳ Uploading..."
                                  : progress === "error"
                                  ? "⚠️ Upload Failed"
                                  : ""}
                              </span>
                            )}
                          </div>

                          {/* Hash display */}
                          <div
                            style={{
                              fontFamily: "'Space Mono', monospace",
                              fontSize: "0.7rem",
                              color: "var(--gold-muted)",
                              background: "rgba(201,168,76,0.06)",
                              border: "1px solid rgba(201,168,76,0.15)",
                              padding: "0.4rem 0.6rem",
                              wordBreak: "break-all",
                              lineHeight: "1.4",
                              marginBottom: "0.3rem",
                            }}
                          >
                            {file.hash}
                          </div>

                          <p
                            style={{
                              fontSize: "0.7rem",
                              color: "var(--slate)",
                            }}
                          >
                            {file.date} · {file.time}
                            {file.cloudUrl && (
                              <span
                                style={{
                                  marginLeft: "0.75rem",
                                  color: "var(--sage)",
                                }}
                              >
                                · ☁️ Cloudinary
                              </span>
                            )}
                          </p>
                        </div>

                        {/* Action buttons */}
                        <div
                          style={{
                            display: "flex",
                            flexDirection: "column",
                            gap: "0.4rem",
                            minWidth: "90px",
                          }}
                        >
                          <button
                            className="btn-outline"
                            style={{ padding: "0.4rem 0.75rem", fontSize: "0.68rem" }}
                            onClick={() => navigator.clipboard.writeText(file.hash)}
                          >
                            Copy Hash
                          </button>
                          {file.cloudUrl && (
                            <a
                              href={file.cloudUrl}
                              target="_blank"
                              rel="noreferrer"
                              style={{
                                textAlign: "center",
                                fontSize: "0.68rem",
                                letterSpacing: "0.06em",
                                textTransform: "uppercase",
                                background: "rgba(74,103,65,0.08)",
                                border: "1px solid rgba(74,103,65,0.2)",
                                color: "var(--sage)",
                                padding: "0.4rem 0.75rem",
                                fontFamily: "'DM Sans', sans-serif",
                                textDecoration: "none",
                              }}
                            >
                              View ↗
                            </a>
                          )}
                          <button
                            onClick={() => removeFile(file.id)}
                            style={{
                              background: "none",
                              border: "1px solid rgba(192,57,43,0.2)",
                              color: "var(--rust)",
                              padding: "0.4rem 0.75rem",
                              fontSize: "0.68rem",
                              cursor: "pointer",
                              fontFamily: "'DM Sans', sans-serif",
                              letterSpacing: "0.06em",
                              textTransform: "uppercase",
                              transition: "all 0.3s ease",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background =
                                "rgba(192,57,43,0.08)";
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = "none";
                            }}
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* CTA Panel */}
                <div
                  style={{
                    marginTop: "2.5rem",
                    padding: "2rem",
                    background: "var(--ink)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    flexWrap: "wrap",
                    gap: "1rem",
                  }}
                >
                  <div>
                    <p
                      style={{
                        fontFamily: "'Cormorant Garamond', serif",
                        fontSize: "1.4rem",
                        color: "var(--cream)",
                        fontWeight: "300",
                      }}
                    >
                      Ready to file your complaint?
                    </p>
                    <p
                      style={{
                        fontSize: "0.8rem",
                        color: "rgba(245,240,232,0.5)",
                        marginTop: "0.25rem",
                      }}
                    >
                      Proceed to official government portals
                    </p>
                  </div>
                  <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
                    <button
                      className="btn-gold"
                      onClick={() =>
                        window.open("https://cybercrime.gov.in", "_blank")
                      }
                    >
                      Cyber Crime Portal ↗
                    </button>
                    <button
                      className="btn-outline"
                      style={{
                        borderColor: "rgba(245,240,232,0.3)",
                        color: "var(--cream)",
                      }}
                      onClick={() =>
                        window.open(
                          "https://www.ncw.gov.in/",
                          "_blank"
                        )
                      }
                    >
                      NCW Portal ↗
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ── TAB: EVIDENCE VAULT ── */}
        {activeTab === "vault" && (
          <div style={{ animation: "fadeUp 0.6s ease" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "1.5rem",
                flexWrap: "wrap",
                gap: "1rem",
              }}
            >
              <div>
                <h3
                  style={{
                    fontSize: "1.4rem",
                    fontWeight: "300",
                    color: "var(--ink)",
                  }}
                >
                  Evidence{" "}
                  <em style={{ fontStyle: "italic", color: "var(--gold)" }}>
                    Timeline
                  </em>
                </h3>
                <p style={{ fontSize: "0.8rem", color: "var(--slate)" }}>
                  {savedEvidence.length} file
                  {savedEvidence.length !== 1 ? "s" : ""} secured ·{" "}
                  {cloudCount} in cloud ·{" "}
                  {savedEvidence.length - cloudCount} local
                </p>
              </div>
              {savedEvidence.length > 0 && (
                <div style={{ display: "flex", gap: "0.75rem" }}>
                  <button
                    className="btn-gold"
                    onClick={downloadReport}
                    style={{ padding: "0.5rem 1rem", fontSize: "0.72rem" }}
                  >
                    Download Report
                  </button>
                  <button
                    onClick={() => {
                      if (
                        window.confirm(
                          "Clear all evidence records from this device? Cloud files remain safe."
                        )
                      ) {
                        setSavedEvidence([]);
                        localStorage.removeItem("nyaya_evidence_timeline");
                      }
                    }}
                    style={{
                      fontSize: "0.72rem",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      background: "transparent",
                      border: "1px solid rgba(192,57,43,0.2)",
                      color: "var(--rust)",
                      padding: "0.5rem 1rem",
                      cursor: "pointer",
                      fontFamily: "'DM Sans', sans-serif",
                    }}
                  >
                    Clear Local
                  </button>
                </div>
              )}
            </div>

            {/* Cloud summary */}
            {savedEvidence.length > 0 && cloudCount > 0 && (
              <div
                style={{
                  padding: "0.75rem 1.25rem",
                  background: "rgba(74,103,65,0.05)",
                  border: "1px solid rgba(74,103,65,0.15)",
                  marginBottom: "1.5rem",
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                }}
              >
                <span>☁️</span>
                <p style={{ fontSize: "0.78rem", color: "var(--sage)" }}>
                  <strong>{cloudCount} files</strong> are permanently secured in
                  Cloudinary cloud — accessible from any device, even if this
                  phone is lost or damaged.
                </p>
              </div>
            )}

            {savedEvidence.length === 0 ? (
              <div
                style={{
                  padding: "4rem 2rem",
                  textAlign: "center",
                  border: "1px dashed rgba(201,168,76,0.3)",
                }}
              >
                <p style={{ fontSize: "2rem", marginBottom: "1rem" }}>🔐</p>
                <p
                  style={{
                    fontSize: "1rem",
                    color: "var(--slate)",
                    fontFamily: "'Cormorant Garamond', serif",
                    fontStyle: "italic",
                  }}
                >
                  Your evidence vault is empty
                </p>
                <p
                  style={{
                    fontSize: "0.82rem",
                    color: "var(--slate)",
                    marginTop: "0.5rem",
                  }}
                >
                  Uploaded files are saved here with timestamps, SHA-256 hashes,
                  and cloud URLs.
                </p>
                <button
                  className="btn-gold"
                  style={{ marginTop: "1.5rem" }}
                  onClick={() => setActiveTab("upload")}
                >
                  Upload Evidence →
                </button>
              </div>
            ) : (
              <div
                style={{ position: "relative", paddingLeft: "2rem" }}
              >
                {/* Timeline line */}
                <div
                  style={{
                    position: "absolute",
                    left: "0.6rem",
                    top: 0,
                    bottom: 0,
                    width: "1px",
                    background:
                      "linear-gradient(to bottom, rgba(74,103,65,0.4), rgba(201,168,76,0.2))",
                  }}
                />
                {savedEvidence.map((entry, i) => (
                  <TimelineEntry
                    key={entry.id}
                    entry={entry}
                    onDelete={deleteFromTimeline}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}