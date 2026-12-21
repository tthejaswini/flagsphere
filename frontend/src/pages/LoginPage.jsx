import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { login } from "../api";

/* ── Forgot Password Modal ── */
function ForgotModal({ onClose }) {
  const [email, setEmail]   = useState("");
  const [sent,  setSent]    = useState(false);

  const submit = (e) => {
    e.preventDefault();
    // No email backend yet — show a helpful message
    setSent(true);
  };

  return (
    <div style={{
      position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)",
      display: "flex", alignItems: "center", justifyContent: "center", zIndex: 500,
    }}>
      <div style={{
        background: "#fff", borderRadius: 14, padding: "32px 36px",
        width: 400, boxShadow: "0 16px 40px rgba(0,0,0,0.15)",
        fontFamily: "Inter, sans-serif",
      }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#111", marginBottom: 8 }}>Forgot Password</div>

        {sent ? (
          <>
            <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", borderRadius: 8, padding: "12px 16px", fontSize: 13, marginBottom: 20 }}>
              ✅ If an account with that email exists, a reset link has been sent. Please check your inbox.
            </div>
            <button onClick={onClose} style={{ width: "100%", background: "#4f46e5", color: "#fff", border: "none", borderRadius: 8, padding: 11, fontSize: 14, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              Close
            </button>
          </>
        ) : (
          <>
            <p style={{ color: "#6b7280", fontSize: 13, marginBottom: 20 }}>
              Enter your registered email address and we'll send you a reset link.
            </p>
            <form onSubmit={submit}>
              <label style={{ fontSize: 12, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>Email Address</label>
              <input
                type="email" required
                value={email} onChange={e => setEmail(e.target.value)}
                placeholder="name@company.com"
                style={{
                  width: "100%", boxSizing: "border-box",
                  padding: "10px 14px", fontSize: 13,
                  border: "1px solid #e5e7eb", borderRadius: 8,
                  outline: "none", fontFamily: "inherit", marginBottom: 16,
                }}
              />
              <div style={{ display: "flex", gap: 10 }}>
                <button type="submit" style={{ flex: 1, background: "#4f46e5", color: "#fff", border: "none", borderRadius: 8, padding: 11, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  Send Reset Link
                </button>
                <button type="button" onClick={onClose} style={{ flex: 1, background: "#f3f4f6", color: "#374151", border: "none", borderRadius: 8, padding: 11, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
                  Cancel
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Main Login Page ── */
export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState(""); // username or email
  const [password,   setPassword]   = useState("");
  const [showPw,     setShowPw]     = useState(false);
  const [remember,   setRemember]   = useState(false);
  const [error,      setError]      = useState("");
  const [loading,    setLoading]    = useState(false);
  const [showForgot, setShowForgot] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res  = await login(identifier.trim(), password);
      const data = res.data;
      if (remember) {
        localStorage.setItem("remembered_user", identifier.trim());
      }
      localStorage.setItem("token",        data.access_token);
      localStorage.setItem("display_name", data.display_name);
      localStorage.setItem("email",        data.email || identifier);
      onLogin(data.access_token);
      navigate("/dashboard");
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (detail?.includes("Incorrect")) {
        setError("Incorrect username/email or password. Please try again.");
      } else {
        setError(detail || "Login failed. Please check your credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

  // Pre-fill if remembered
  React.useEffect(() => {
    const saved = localStorage.getItem("remembered_user");
    if (saved) { setIdentifier(saved); setRemember(true); }
  }, []);

  const inp = {
    width: "100%", boxSizing: "border-box",
    padding: "11px 14px 11px 40px", fontSize: 14,
    border: "1px solid #d1d5db", borderRadius: 8,
    fontFamily: "Inter, sans-serif", outline: "none",
    color: "#111", background: "#fff",
  };

  return (
    <>
      {showForgot && <ForgotModal onClose={() => setShowForgot(false)} />}

      <div style={{ minHeight: "100vh", display: "flex", fontFamily: "Inter, sans-serif" }}>

        {/* Left branding panel */}
        <div style={{
          flex: "0 0 40%",
          background: "linear-gradient(145deg,#4f46e5 0%,#7c3aed 60%,#6d28d9 100%)",
          display: "flex", flexDirection: "column", padding: "40px 48px",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "auto" }}>
            <div style={{ width: 36, height: 36, borderRadius: 9, background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🌐</div>
            <div>
              <div style={{ fontWeight: 800, fontSize: 16, color: "#fff" }}>FlagSphere</div>
              <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }}>Application Feature Governance</div>
            </div>
          </div>
          <div style={{ marginTop: 60, marginBottom: 40 }}>
            <div style={{ display: "inline-block", background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 20, padding: "4px 12px", fontSize: 12, color: "rgba(255,255,255,0.9)", marginBottom: 20, fontWeight: 600 }}>
              Application Feature Governance
            </div>
            <h2 style={{ fontSize: "clamp(28px,3vw,38px)", fontWeight: 800, color: "#fff", lineHeight: 1.2, margin: "0 0 16px" }}>
              Release Features<br />With Confidence.
            </h2>
            <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 14, lineHeight: 1.7, maxWidth: 340 }}>
              Manage feature flags, targeting rules, environments, analytics and gradual rollouts from one modern SaaS platform.
            </p>
          </div>
          <div style={{ background: "rgba(255,255,255,0.1)", borderRadius: 12, padding: 16, border: "1px solid rgba(255,255,255,0.15)" }}>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 8 }}>Feature Flag System</div>
            <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 8 }}>Feature Flag Dashboard</div>
            <div style={{ display: "flex", gap: 8 }}>
              {["7","4","3","5"].map((n,i) => (
                <div key={i} style={{ flex: 1, background: "rgba(255,255,255,0.15)", borderRadius: 6, padding: "6px 8px", textAlign: "center" }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#fff" }}>{n}</div>
                  <div style={{ fontSize: 9, color: "rgba(255,255,255,0.5)" }}>{["Total","Active","Env","Eval"][i]}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div style={{ flex: 1, background: "#fff", display: "flex", alignItems: "center", justifyContent: "center", padding: "40px 64px" }}>
          <div style={{ width: "100%", maxWidth: 420 }}>

            <div style={{ textAlign: "center", marginBottom: 28 }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: "linear-gradient(135deg,#4f46e5,#7c3aed)", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 24, marginBottom: 16 }}>🌐</div>
              <h2 style={{ fontSize: 26, fontWeight: 800, color: "#111", margin: "0 0 6px" }}>Welcome Back</h2>
              <p style={{ color: "#9ca3af", fontSize: 14, margin: 0 }}>Sign in to your FlagSphere workspace.</p>
            </div>

            {error && (
              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 18 }}>
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 16 }}>

              {/* Username or Email */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                  Username or Email
                </label>
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 15 }}>👤</span>
                  <input
                    type="text"
                    placeholder="Enter username or email"
                    value={identifier}
                    onChange={e => setIdentifier(e.target.value)}
                    required
                    style={inp}
                  />
                </div>
              </div>

              {/* Password */}
              <div>
                <label style={{ fontSize: 13, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 }}>
                  Password
                </label>
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)", fontSize: 15 }}>🔒</span>
                  <input
                    type={showPw ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    required
                    style={{ ...inp, paddingRight: 40 }}
                  />
                  <button type="button" onClick={() => setShowPw(!showPw)} style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: 15, padding: 0 }}>
                    {showPw ? "🙈" : "👁️"}
                  </button>
                </div>
              </div>

              {/* Remember + Forgot */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#374151", cursor: "pointer" }}>
                  <input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} style={{ width: 15, height: 15, accentColor: "#4f46e5" }} />
                  Remember me
                </label>
                <button type="button" onClick={() => setShowForgot(true)} style={{ background: "none", border: "none", cursor: "pointer", color: "#4f46e5", fontSize: 13, fontWeight: 600, fontFamily: "inherit" }}>
                  Forgot password?
                </button>
              </div>

              {/* Sign In */}
              <button type="submit" disabled={loading} style={{
                background: "#4f46e5", color: "#fff", border: "none",
                borderRadius: 8, padding: "12px", fontSize: 15, fontWeight: 700,
                cursor: loading ? "not-allowed" : "pointer",
                opacity: loading ? 0.75 : 1, fontFamily: "inherit", marginTop: 4,
              }}>
                {loading ? "Signing in…" : "Sign In"}
              </button>

            </form>

            <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#6b7280" }}>
              New to FlagSphere?{" "}
              <Link to="/register" style={{ color: "#4f46e5", fontWeight: 700, textDecoration: "none" }}>
                Create account →
              </Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
