import React, { useState } from "react";
import { useNavigate } from "react-router-dom";

// ── Contact Form ──────────────────────────────────────────────────────────────
// Opens the user's default email client with recipient, subject, and body
// pre-filled. The "To" address is entered by the user in the form.

function ContactForm() {
  const [to,      setTo]      = useState("");
  const [name,    setName]    = useState("");
  const [email,   setEmail]   = useState("");
  const [message, setMessage] = useState("");
  const [sent,    setSent]    = useState(false);
  const [error,   setError]   = useState("");

  const inputStyle = {
    width: "100%", boxSizing: "border-box",
    padding: "11px 14px", fontSize: 14,
    border: "1px solid #e5e7eb", borderRadius: 8,
    fontFamily: "inherit", outline: "none",
    background: "#fff", color: "#111",
  };

  const labelStyle = {
    fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 4, display: "block",
  };

  const handleSend = (e) => {
    e.preventDefault();

    if (!to.trim())      { setError("Please enter the recipient's email.");  return; }
    if (!name.trim())    { setError("Please enter your name.");              return; }
    if (!email.trim())   { setError("Please enter your email.");             return; }
    if (!message.trim()) { setError("Please enter a message.");              return; }

    // Simple email format check for the "To" field
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to.trim())) {
      setError("Please enter a valid recipient email address.");
      return;
    }

    setError("");

    const subject = encodeURIComponent(`FlagSphere Message from ${name}`);
    const body    = encodeURIComponent(
      `Name: ${name}\nFrom: ${email}\n\nMessage:\n${message}`
    );
    window.location.href = `mailto:${encodeURIComponent(to.trim())}?subject=${subject}&body=${body}`;

    setSent(true);
    setTo(""); setName(""); setEmail(""); setMessage("");
  };

  if (sent) {
    return (
      <div style={{
        background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12,
        padding: "32px 24px", textAlign: "center",
      }}>
        <div style={{ fontSize: 36, marginBottom: 12 }}>📬</div>
        <div style={{ fontWeight: 700, color: "#166534", marginBottom: 6 }}>Email client opened!</div>
        <div style={{ fontSize: 13, color: "#15803d" }}>
          Your message was pre-filled — just hit Send in your email app.
        </div>
        <button
          onClick={() => setSent(false)}
          style={{
            marginTop: 20, background: "none", border: "1px solid #86efac",
            borderRadius: 7, cursor: "pointer", color: "#166534",
            fontSize: 13, fontWeight: 600, padding: "7px 18px", fontFamily: "inherit",
          }}
        >
          Send Another
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSend} style={{ display: "flex", flexDirection: "column", gap: 14, textAlign: "left" }}>
      <div>
        <label style={labelStyle}>To (Recipient Email)</label>
        <input
          type="email"
          placeholder="recipient@example.com"
          value={to}
          onChange={e => setTo(e.target.value)}
          style={inputStyle}
        />
      </div>
      <div>
        <label style={labelStyle}>Your Name</label>
        <input
          type="text"
          placeholder="John Doe"
          value={name}
          onChange={e => setName(e.target.value)}
          style={inputStyle}
        />
      </div>
      <div>
        <label style={labelStyle}>Your Email</label>
        <input
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={e => setEmail(e.target.value)}
          style={inputStyle}
        />
      </div>
      <div>
        <label style={labelStyle}>Message</label>
        <textarea
          placeholder="Your message..."
          rows={4}
          value={message}
          onChange={e => setMessage(e.target.value)}
          style={{ ...inputStyle, resize: "vertical" }}
        />
      </div>
      {error && (
        <div style={{ color: "#dc2626", fontSize: 13, marginTop: -4 }}>⚠ {error}</div>
      )}
      <button
        type="submit"
        style={{
          background: "#4f46e5", color: "#fff", border: "none",
          borderRadius: 8, padding: "12px", fontSize: 15,
          fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
        }}
        onMouseOver={e => e.currentTarget.style.background = "#4338ca"}
        onMouseOut={e  => e.currentTarget.style.background = "#4f46e5"}
      >
        Send Message →
      </button>
      <p style={{ fontSize: 12, color: "#9ca3af", margin: 0, textAlign: "center" }}>
        Opens your email client with the message pre-filled.
      </p>
    </form>
  );
}

const NAV_LINKS = ["Features", "How It Works", "Tech Stack", "Contact"];

export default function LandingPage() {
  const navigate    = useNavigate();
  const [activeNav, setActiveNav] = useState("Features");

  const scrollTo = (id) => {
    setActiveNav(id);
    const el = document.getElementById(id.toLowerCase().replace(/ /g, "-"));
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div style={{ fontFamily: "Inter, sans-serif", color: "#111", background: "#fff", minHeight: "100vh" }}>

      {/* ── Navbar ── */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "#fff", borderBottom: "1px solid #e5e7eb",
        display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 48px", height: 64,
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: "linear-gradient(135deg,#4f46e5,#7c3aed)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 18 }}>🌐</span>
          </div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: "#111", lineHeight: 1.1 }}>FlagSphere</div>
            <div style={{ fontSize: 10, color: "#6b7280" }}>Feature Planning & Governance</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 32 }}>
          {NAV_LINKS.map(l => (
            <button key={l} onClick={() => scrollTo(l)} style={{
              background: "none", border: "none", cursor: "pointer",
              fontSize: 14, fontWeight: 500, fontFamily: "inherit",
              color: activeNav === l ? "#4f46e5" : "#6b7280",
              borderBottom: activeNav === l ? "2px solid #4f46e5" : "2px solid transparent",
              paddingBottom: 2,
            }}>{l}</button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 12 }}>
          <button onClick={() => navigate("/login")} style={{ background: "none", border: "1px solid #e5e7eb", borderRadius: 7, cursor: "pointer", fontSize: 14, fontWeight: 600, color: "#374151", fontFamily: "inherit", padding: "7px 18px" }}>
            Login
          </button>
          <button onClick={() => navigate("/register")} style={{ background: "#4f46e5", color: "#fff", border: "none", borderRadius: 8, padding: "9px 20px", fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
            Get Started
          </button>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{
        background: "linear-gradient(135deg, #4338ca 0%, #4f46e5 45%, #7c3aed 100%)",
        minHeight: 520, display: "flex", flexDirection: "column",
        alignItems: "center", justifyContent: "center",
        textAlign: "center", padding: "80px 48px",
      }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.25)", borderRadius: 20, padding: "6px 16px", fontSize: 13, color: "#fff", marginBottom: 28, fontWeight: 600 }}>
          🚩 Application Feature Planning & Release Governance
        </div>

        <h1 style={{ fontSize: "clamp(32px,5vw,58px)", fontWeight: 800, color: "#fff", lineHeight: 1.1, margin: "0 0 20px", letterSpacing: "-0.02em", maxWidth: 700 }}>
          Ship Features Safely.<br />
          <span style={{ color: "#a5b4fc" }}>Release With Confidence.</span>
        </h1>

        <p style={{ fontSize: 17, color: "rgba(255,255,255,0.8)", lineHeight: 1.7, marginBottom: 44, maxWidth: 540 }}>
          FlagSphere gives your team complete control over feature releases — with flag management, smart targeting, gradual rollouts, environment governance, and a full audit trail.
        </p>

        <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap", marginBottom: 56 }}>
          <button onClick={() => navigate("/register")} style={{ background: "#fff", color: "#4f46e5", border: "none", borderRadius: 8, padding: "13px 30px", fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "inherit", boxShadow: "0 4px 14px rgba(0,0,0,0.15)" }}>
            Get Started Free →
          </button>
          <button onClick={() => navigate("/login")} style={{ background: "transparent", color: "#fff", border: "1.5px solid rgba(255,255,255,0.5)", borderRadius: 8, padding: "13px 28px", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
            Sign In
          </button>
        </div>

        {/* Trust stats */}
        <div style={{ display: "flex", gap: 48, justifyContent: "center", flexWrap: "wrap" }}>
          {[
            { num: "100%",    label: "Audit Coverage"      },
            { num: "< 1ms",   label: "Flag Evaluation"     },
            { num: "Multi-env", label: "Environment Support" },
            { num: "Real-time", label: "Analytics"           },
          ].map(s => (
            <div key={s.label} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 22, fontWeight: 800, color: "#fff" }}>{s.num}</div>
              <div style={{ fontSize: 13, color: "rgba(255,255,255,0.65)" }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" style={{ padding: "80px 72px", maxWidth: 1200, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 52 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#4f46e5", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>WHAT YOU GET</div>
          <h2 style={{ fontSize: 36, fontWeight: 800, color: "#111", marginBottom: 14 }}>Everything You Need to Ship Safely</h2>
          <p style={{ color: "#6b7280", fontSize: 16, maxWidth: 500, margin: "0 auto" }}>One platform for your entire feature release lifecycle — from creation to cleanup.</p>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))", gap: 22 }}>
          {[
            { icon: "🚩", title: "Feature Flag Management",   desc: "Create and manage boolean, string, number, and JSON flags. Enable or disable features instantly without redeployment." },
            { icon: "🎯", title: "Smart User Targeting",      desc: "Target specific users or groups like beta testers, premium users, and internal teams with precise whitelist rules." },
            { icon: "📈", title: "Gradual Rollouts",          desc: "Release features to 10%, 50%, or 100% of users using deterministic percentage-based rollouts. No user flickering." },
            { icon: "🌐", title: "Multi-Environment Control", desc: "Manage Development, Staging, and Production independently. Different flag behavior per environment, always." },
            { icon: "⚡", title: "Sub-millisecond Evaluation",desc: "Redis-powered caching ensures flag evaluations are blazing fast. Cache invalidates automatically on every update." },
            { icon: "📋", title: "Complete Audit Trail",      desc: "Every flag change is logged with actor, timestamp, and before/after JSON diff. Full accountability, always." },
            { icon: "📊", title: "Usage Analytics",           desc: "See how often each flag is evaluated per day. Identify high-traffic flags and track adoption over time." },
            { icon: "🧹", title: "Technical Debt Cleanup",    desc: "Automatically surface flags that are fully rolled out or long-disabled. Keep your codebase clean and debt-free." },
          ].map(f => (
            <div key={f.title} style={{ border: "1px solid #e5e7eb", borderRadius: 12, padding: "24px 22px" }}>
              <div style={{ width: 44, height: 44, borderRadius: 10, background: "#eef2ff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 22, marginBottom: 14 }}>{f.icon}</div>
              <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 8, color: "#111" }}>{f.title}</div>
              <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.65 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="how-it-works" style={{ background: "#f9fafb", padding: "80px 72px", borderTop: "1px solid #e5e7eb" }}>
        <div style={{ maxWidth: 900, margin: "0 auto", textAlign: "center" }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#4f46e5", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>HOW IT WORKS</div>
          <h2 style={{ fontSize: 36, fontWeight: 800, color: "#111", marginBottom: 14 }}>From Flag to Feature in 3 Steps</h2>
          <p style={{ color: "#6b7280", fontSize: 15, marginBottom: 52 }}>Simple, fast, and safe feature delivery for your entire team.</p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 32 }}>
            {[
              { step: "01", icon: "🚩", title: "Create Your Flag",       desc: "Define a feature flag with a key, type, default value, and owner team. Set it to any environment." },
              { step: "02", icon: "🎯", title: "Configure Targeting",    desc: "Add user whitelists, group rules, or percentage rollout to control exactly who sees your feature." },
              { step: "03", icon: "📊", title: "Monitor & Govern",       desc: "Track evaluations in real time, view the full audit trail, and clean up stale flags when done." },
            ].map(s => (
              <div key={s.step} style={{ textAlign: "center" }}>
                <div style={{ width: 56, height: 56, borderRadius: "50%", background: "linear-gradient(135deg,#4f46e5,#7c3aed)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14, margin: "0 auto 16px" }}>
                  {s.step}
                </div>
                <div style={{ fontSize: 28, marginBottom: 12 }}>{s.icon}</div>
                <div style={{ fontWeight: 700, fontSize: 17, marginBottom: 8, color: "#111" }}>{s.title}</div>
                <div style={{ fontSize: 13, color: "#6b7280", lineHeight: 1.65 }}>{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Tech Stack ── */}
      <section id="tech-stack" style={{ padding: "80px 72px", maxWidth: 1100, margin: "0 auto" }}>
        <div style={{ textAlign: "center", marginBottom: 48 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: "#4f46e5", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>TECH STACK</div>
          <h2 style={{ fontSize: 36, fontWeight: 800, color: "#111", marginBottom: 12 }}>Built on a Modern, Reliable Stack</h2>
          <p style={{ color: "#6b7280", fontSize: 15 }}>Production-ready technologies trusted by engineering teams worldwide.</p>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 20, flexWrap: "wrap" }}>
          {[
            { icon: "🐍", label: "FastAPI",     desc: "High-performance REST API" },
            { icon: "🗄️", label: "PostgreSQL",  desc: "Reliable relational database" },
            { icon: "🔴", label: "Redis",        desc: "Sub-millisecond caching" },
            { icon: "⚛️", label: "React",        desc: "Modern admin dashboard" },
            { icon: "📊", label: "Recharts",     desc: "Beautiful analytics charts" },
            { icon: "🔷", label: "SQLAlchemy",   desc: "Type-safe ORM layer" },
          ].map(t => (
            <div key={t.label} style={{ background: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: 12, padding: "22px 28px", textAlign: "center", minWidth: 140 }}>
              <div style={{ fontSize: 30, marginBottom: 10 }}>{t.icon}</div>
              <div style={{ fontWeight: 700, fontSize: 14, color: "#111", marginBottom: 4 }}>{t.label}</div>
              <div style={{ fontSize: 12, color: "#6b7280" }}>{t.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── CTA Banner ── */}
      <section style={{ background: "linear-gradient(135deg,#4f46e5,#7c3aed)", padding: "64px 72px", textAlign: "center" }}>
        <h2 style={{ fontSize: 34, fontWeight: 800, color: "#fff", marginBottom: 14 }}>Ready to Ship with Confidence?</h2>
        <p style={{ color: "rgba(255,255,255,0.75)", fontSize: 16, marginBottom: 32 }}>Join your team on FlagSphere and take full control of your feature releases.</p>
        <div style={{ display: "flex", gap: 14, justifyContent: "center" }}>
          <button onClick={() => navigate("/register")} style={{ background: "#fff", color: "#4f46e5", border: "none", borderRadius: 8, padding: "13px 30px", fontSize: 15, fontWeight: 800, cursor: "pointer", fontFamily: "inherit" }}>
            Create Free Account →
          </button>
          <button onClick={() => navigate("/login")} style={{ background: "transparent", color: "#fff", border: "1.5px solid rgba(255,255,255,0.5)", borderRadius: 8, padding: "13px 28px", fontSize: 15, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
            Sign In
          </button>
        </div>
      </section>

      {/* ── Contact ── */}
      <section id="contact" style={{ padding: "80px 72px", maxWidth: 560, margin: "0 auto", textAlign: "center" }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: "#4f46e5", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 10 }}>CONTACT</div>
        <h2 style={{ fontSize: 34, fontWeight: 800, color: "#111", marginBottom: 12 }}>Get In Touch</h2>
        <p style={{ color: "#6b7280", marginBottom: 32 }}>Have a question or feedback? Fill in the form and it will open your email client with the message ready to send.</p>
        <ContactForm />
      </section>

      {/* ── Footer ── */}
      <footer style={{ borderTop: "1px solid #e5e7eb", padding: "24px 72px", display: "flex", justifyContent: "space-between", alignItems: "center", color: "#9ca3af", fontSize: 13, background: "#f9fafb" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 16 }}>🚩</span>
          <span style={{ fontWeight: 700, color: "#374151" }}>FlagSphere</span>
          <span>— Feature Planning & Release Governance</span>
        </div>
        <span>© 2026 FlagSphere</span>
      </footer>

    </div>
  );
}
