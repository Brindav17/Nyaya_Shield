import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";

const SCALES_SVG = () => (
  <svg viewBox="0 0 200 200" style={{ width: "100%", height: "100%" }} fill="none">
    {/* Central pillar */}
    <rect x="98" y="40" width="4" height="130" fill="rgba(201,168,76,0.6)" />
    {/* Top orb */}
    <circle cx="100" cy="38" r="8" fill="rgba(201,168,76,0.8)" />
    {/* Base */}
    <rect x="70" y="168" width="60" height="4" rx="2" fill="rgba(201,168,76,0.5)" />
    {/* Cross beam */}
    <rect x="40" y="78" width="120" height="3" rx="1.5" fill="rgba(201,168,76,0.5)" />
    {/* Left chain */}
    <line x1="55" y1="81" x2="42" y2="120" stroke="rgba(201,168,76,0.4)" strokeWidth="1.5" strokeDasharray="3,2"/>
    {/* Right chain */}
    <line x1="145" y1="81" x2="158" y2="120" stroke="rgba(201,168,76,0.4)" strokeWidth="1.5" strokeDasharray="3,2"/>
    {/* Left pan */}
    <ellipse cx="42" cy="122" rx="22" ry="5" stroke="rgba(201,168,76,0.6)" strokeWidth="1.5" fill="rgba(201,168,76,0.05)"/>
    {/* Right pan */}
    <ellipse cx="158" cy="122" rx="22" ry="5" stroke="rgba(201,168,76,0.6)" strokeWidth="1.5" fill="rgba(201,168,76,0.05)"/>
    {/* Decorative ring */}
    <circle cx="100" cy="80" r="18" stroke="rgba(201,168,76,0.2)" strokeWidth="1" fill="none" />
    <circle cx="100" cy="80" r="10" stroke="rgba(201,168,76,0.15)" strokeWidth="1" fill="none" />
  </svg>
);

export default function LoginPage({ onLogin }) {
  const { register, login } = useAuth();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [shake, setShake] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setTimeout(() => setMounted(true), 100);
  }, []);

  const fail = (msg) => {
    setError(msg);
    setShake(true);
    setTimeout(() => setShake(false), 600);
  };

  const handleSubmit = async () => {
    setError("");
    if (isRegister && !name.trim()) return fail("Please enter your name.");
    if (!email.trim() || !password.trim()) return fail("Email and password are required.");
    if (password.length < 6) return fail("Password must be at least 6 characters.");

    setSubmitting(true);
    try {
      if (isRegister) {
        await register({ name, email, password, phone: phone || undefined });
      } else {
        await login({ email, password });
      }
      onLogin();
    } catch (err) {
      fail(err?.response?.data?.detail || "Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };


  return (
    <div style={{
      minHeight: "100vh",
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      background: "var(--cream)",
      position: "relative",
      overflow: "hidden"
    }}>
      {/* Left Panel */}
      <div style={{
        background: "var(--ink)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: "4rem",
        position: "relative",
        overflow: "hidden"
      }}>
        {/* Decorative circles */}
        <div style={{
          position: "absolute", width: "500px", height: "500px",
          border: "1px solid rgba(201,168,76,0.1)", borderRadius: "50%",
          top: "50%", left: "50%", transform: "translate(-50%,-50%)",
          animation: "rotateSlow 40s linear infinite"
        }}/>
        <div style={{
          position: "absolute", width: "350px", height: "350px",
          border: "1px solid rgba(201,168,76,0.08)", borderRadius: "50%",
          top: "50%", left: "50%", transform: "translate(-50%,-50%)",
          animation: "rotateSlow 25s linear infinite reverse"
        }}/>

        {/* Scales Icon */}
        <div style={{
          width: "120px", height: "120px",
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(-30px)",
          transition: "all 1s cubic-bezier(0.16,1,0.3,1)",
          animation: "float 4s ease-in-out infinite",
          marginBottom: "2rem"
        }}>
          <SCALES_SVG />
        </div>

        <div style={{
          textAlign: "center",
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(30px)",
          transition: "all 1s cubic-bezier(0.16,1,0.3,1) 0.2s"
        }}>
          <h1 style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: "3.5rem",
            fontWeight: "300",
            color: "var(--cream)",
            lineHeight: "1.1",
            letterSpacing: "-0.02em"
          }}>
            Nyaya<br/>
            <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Shield</em>
          </h1>

          <div style={{ width: "60px", height: "1px", background: "var(--gold)", margin: "1.5rem auto" }} />

          <p style={{
            fontFamily: "'DM Sans', sans-serif",
            fontSize: "0.8rem",
            letterSpacing: "0.15em",
            textTransform: "uppercase",
            color: "rgba(245,240,232,0.5)",
            fontWeight: "400"
          }}>
            Women's Legal Aid Platform
          </p>

          <p style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: "1.1rem",
            fontStyle: "italic",
            color: "rgba(245,240,232,0.35)",
            marginTop: "2rem",
            lineHeight: "1.6",
            maxWidth: "280px"
          }}>
            "Justice is not a privilege — it is your right."
          </p>
        </div>

        {/* Bottom tags */}
        <div style={{
          position: "absolute", bottom: "2.5rem",
          display: "flex", gap: "0.75rem",
          flexWrap: "wrap", justifyContent: "center", padding: "0 2rem"
        }}>
          {["Domestic Violence", "Cyber Crime", "Dowry", "Stalking", "Workplace"].map((t, i) => (
            <span key={t} style={{
              fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase",
              color: "rgba(201,168,76,0.5)", border: "1px solid rgba(201,168,76,0.15)",
              padding: "0.25rem 0.6rem", fontFamily: "'DM Sans', sans-serif",
              opacity: mounted ? 1 : 0, transition: `opacity 0.5s ease ${0.5 + i * 0.1}s`
            }}>{t}</span>
          ))}
        </div>
      </div>

      {/* Right Panel */}
      <div style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: "4rem 5rem",
        position: "relative"
      }}>
        {/* Corner ornament */}
        <div style={{
          position: "absolute", top: "2rem", right: "2rem",
          fontFamily: "'Cormorant Garamond', serif",
          fontSize: "6rem", color: "rgba(201,168,76,0.08)",
          fontStyle: "italic", lineHeight: 1, userSelect: "none"
        }}>§</div>

        <div style={{
          opacity: mounted ? 1 : 0,
          transform: mounted ? "translateY(0)" : "translateY(40px)",
          transition: "all 0.9s cubic-bezier(0.16,1,0.3,1) 0.3s"
        }}>
          <p style={{
            fontSize: "0.72rem", letterSpacing: "0.18em",
            textTransform: "uppercase", color: "var(--gold-muted)",
            fontWeight: "600", marginBottom: "1rem"
          }}>
            {isRegister ? "Create Account" : "Welcome Back"}
          </p>

          <h2 style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: "2.8rem", fontWeight: "300",
            color: "var(--ink)", lineHeight: "1.1", marginBottom: "0.5rem"
          }}>
            {isRegister ? "Begin your" : "Continue your"}
            <br /><em style={{ fontStyle: "italic", color: "var(--gold)" }}>journey to justice</em>
          </h2>

          <div style={{
            width: "40px", height: "2px",
            background: "linear-gradient(90deg, var(--gold), var(--gold-light))",
            marginBottom: "3rem",
            animation: mounted ? "scaleX 0.8s cubic-bezier(0.16,1,0.3,1) 0.6s both" : "none",
            transformOrigin: "left"
          }}/>

          <p style={{
            fontSize: "0.88rem", color: "var(--slate)",
            lineHeight: "1.6", marginBottom: "3rem", maxWidth: "340px"
          }}>
            Your information is stored locally on your device only.
            We never share your data with anyone.
          </p>

          {/* Form */}
          <div style={{
            display: "flex", flexDirection: "column", gap: "2.5rem",
            maxWidth: "380px",
            animation: shake ? "shake 0.5s ease" : "none"
          }}>
            <style>{`
              @keyframes shake {
                0%,100%{transform:translateX(0)}
                20%,60%{transform:translateX(-8px)}
                40%,80%{transform:translateX(8px)}
              }
            `}</style>

            {isRegister && (
              <div>
                <label className="input-label">Your Name</label>
                <input
                  className="input-field"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleSubmit()}
                />
              </div>
            )}

            <div>
              <label className="input-label">Email Address</label>
              <input
                className="input-field"
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSubmit()}
                type="email"
                autoComplete="email"
              />
            </div>

            {isRegister && (
              <div>
                <label className="input-label">Phone Number (Optional)</label>
                <input
                  className="input-field"
                  placeholder="+91 XXXXX XXXXX"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleSubmit()}
                  type="tel"
                />
              </div>
            )}

            <div>
              <label className="input-label">Password</label>
              <input
                className="input-field"
                placeholder="At least 6 characters"
                value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleSubmit()}
                type="password"
                autoComplete={isRegister ? "new-password" : "current-password"}
              />
            </div>

            {error && (
              <p style={{ fontSize: "0.78rem", color: "var(--rust)", marginTop: "-1rem" }}>{error}</p>
            )}

            <button className="btn-primary" onClick={handleSubmit} disabled={submitting} style={{ marginTop: "0.5rem" }}>
              <span>
                {submitting
                  ? "Please wait…"
                  : isRegister ? "Create Account & Continue" : "Enter Safely →"}
              </span>
            </button>
          </div>

          <div className="gold-line" style={{ maxWidth: "380px", marginTop: "2.5rem" }} />

          <p style={{ fontSize: "0.8rem", color: "var(--slate)" }}>
            {isRegister ? "Already have an account? " : "First time here? "}
            <button
              onClick={() => setIsRegister(!isRegister)}
              style={{
                background: "none", border: "none", color: "var(--gold-muted)",
                cursor: "pointer", fontSize: "0.8rem", fontWeight: "600",
                textDecoration: "underline"
              }}
            >
              {isRegister ? "Sign In" : "Get Started"}
            </button>
          </p>

          {/* Emergency */}
          <div style={{
            marginTop: "2.5rem",
            padding: "1rem 1.25rem",
            background: "rgba(192,57,43,0.05)",
            border: "1px solid rgba(192,57,43,0.15)",
            display: "flex", alignItems: "center", gap: "1rem",
            maxWidth: "380px"
          }}>
            <span style={{ fontSize: "1.2rem" }}>🚨</span>
            <div>
              <p style={{ fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--rust)", fontWeight: "600" }}>
                Emergency?
              </p>
              <p style={{ fontSize: "0.82rem", color: "var(--charcoal)" }}>
                Call Women Helpline: <strong>1091</strong> · Police: <strong>100</strong>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}