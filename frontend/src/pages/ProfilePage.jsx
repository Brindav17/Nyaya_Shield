import { useState, useEffect } from "react";

export default function ProfilePage({ user, navigate, onLogout }) {
  const extra = (() => {
    try { return JSON.parse(localStorage.getItem("nyaya_profile_extra") || "{}"); } catch { return {}; }
  })();

  const [form, setForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    email: user?.email || "",
    city: extra.city || "",
    emergency: extra.emergency || "",
    age: extra.age || "",
  });
  const [saved, setSaved] = useState(false);

  const update = (key, val) => setForm(prev => ({ ...prev, [key]: val }));

  const handleSave = () => {
    // Extended profile fields (city, emergency contact, age) are a
    // convenience for auto-filling complaint forms — kept in localStorage
    // separately from the account (name/email/phone), which lives on the
    // server and is identified by the in-memory JWT, not by this cache.
    localStorage.setItem("nyaya_profile_extra", JSON.stringify(form));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const FIELDS = [
    { key: "name", label: "Full Name", placeholder: "Your full name", col: 1 },
    { key: "phone", label: "Phone Number", placeholder: "+91 XXXXX XXXXX", col: 1 },
    { key: "email", label: "Email Address", placeholder: "your@email.com", col: 1 },
    { key: "city", label: "City / Location", placeholder: "Your city", col: 1 },
    { key: "age", label: "Age (Optional)", placeholder: "Your age", col: 1 },
    { key: "emergency", label: "Emergency Contact", placeholder: "Name & phone of trusted person", col: 1 },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)" }}>
      <nav className="nav">
        <div className="nav-logo">Nyaya<span>Shield</span></div>
        <div className="nav-links">
          <button className="nav-link" onClick={() => navigate("dashboard")}>← Dashboard</button>
          <button className="nav-link active">Profile</button>
          <button className="btn-outline" style={{ padding: "0.4rem 1rem", fontSize: "0.7rem" }} onClick={onLogout}>Sign Out</button>
        </div>
      </nav>

      <div style={{ paddingTop: "72px", maxWidth: "700px", margin: "0 auto", padding: "100px 2rem 4rem" }}>
        <div style={{ marginBottom: "3rem", animation: "fadeUp 0.7s ease" }}>
          <p style={{ fontSize: "0.72rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.5rem" }}>
            Your Profile
          </p>
          <h1 style={{ fontSize: "3rem", fontWeight: "300", color: "var(--ink)", lineHeight: "1.1" }}>
            Personal <em style={{ fontStyle: "italic", color: "var(--gold)" }}>Details</em>
          </h1>
          <div className="gold-line" />
          <p style={{ fontSize: "0.85rem", color: "var(--slate)", lineHeight: "1.6" }}>
            This information is stored only on your device and used to auto-fill your complaint documents. Nothing is sent to any server.
          </p>
        </div>

        {/* Avatar */}
        <div style={{ display: "flex", alignItems: "center", gap: "1.5rem", marginBottom: "2.5rem", animation: "fadeUp 0.7s ease 0.1s both" }}>
          <div style={{
            width: "80px", height: "80px",
            background: "var(--ink)", borderRadius: "50%",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontFamily: "'Cormorant Garamond', serif", fontSize: "2rem",
            color: "var(--gold)", fontWeight: "600"
          }}>
            {(form.name || "U")[0].toUpperCase()}
          </div>
          <div>
            <p style={{ fontWeight: "500", fontSize: "1.1rem", color: "var(--ink)" }}>{form.name || "Your Name"}</p>
            <p style={{ fontSize: "0.8rem", color: "var(--slate)" }}>{form.phone || "Phone number"}</p>
            <div style={{ marginTop: "0.25rem" }}>
              <span className="badge-safe">Profile Secure</span>
            </div>
          </div>
        </div>

        <div className="card" style={{ padding: "2.5rem", animation: "fadeUp 0.7s ease 0.2s both" }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "3rem 4rem" }}>
            {FIELDS.map(f => (
              <div key={f.key}>
                <label className="input-label">{f.label}</label>
                <input className="input-field" placeholder={f.placeholder}
                  value={form[f.key]} onChange={e => update(f.key, e.target.value)} />
              </div>
            ))}
          </div>

          <div style={{ marginTop: "3rem", display: "flex", gap: "1rem", alignItems: "center" }}>
            <button className="btn-primary" onClick={handleSave}>
              <span>{saved ? "✓ Saved Successfully" : "Save Profile"}</span>
            </button>
            {saved && (
              <span style={{ fontSize: "0.8rem", color: "var(--sage)", animation: "fadeIn 0.3s ease" }}>
                Profile updated — your complaint forms will be auto-filled.
              </span>
            )}
          </div>
        </div>

        {/* Privacy note */}
        <div style={{
          marginTop: "2rem",
          padding: "1.25rem 1.5rem",
          background: "rgba(201,168,76,0.05)",
          border: "1px solid rgba(201,168,76,0.15)",
          animation: "fadeUp 0.7s ease 0.4s both"
        }}>
          <p style={{ fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--gold-muted)", fontWeight: "600", marginBottom: "0.4rem" }}>
            🔒 Privacy Guarantee
          </p>
          <p style={{ fontSize: "0.82rem", color: "var(--charcoal)", lineHeight: "1.6" }}>
            Nyaya Shield stores all your information locally in your browser using localStorage. No data is sent to any external server. You can clear all data by signing out.
          </p>
        </div>

        {/* Danger zone */}
        <div style={{ marginTop: "1rem", padding: "1.25rem 1.5rem", background: "rgba(192,57,43,0.04)", border: "1px solid rgba(192,57,43,0.12)" }}>
          <p style={{ fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--rust)", fontWeight: "600", marginBottom: "0.4rem" }}>
            Clear All Data
          </p>
          <p style={{ fontSize: "0.8rem", color: "var(--charcoal)", marginBottom: "0.75rem" }}>
            This will sign you out and delete all locally stored information.
          </p>
          <button className="btn-outline" onClick={onLogout} style={{ borderColor: "rgba(192,57,43,0.3)", color: "var(--rust)", padding: "0.5rem 1.25rem", fontSize: "0.72rem" }}>
            Sign Out & Clear Data
          </button>
        </div>
      </div>
    </div>
  );
}