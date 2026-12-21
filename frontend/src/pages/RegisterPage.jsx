import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { register } from "../api";

export default function RegisterPage({ onLogin }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "", confirm: "" });
  const [terms, setTerms]     = useState(false);
  const [error, setError]     = useState("");
  const [loading, setLoading] = useState(false);

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password.length < 6) { setError("Password must be at least 6 characters."); return; }
    if (form.password !== form.confirm) { setError("Passwords do not match."); return; }
    if (!terms) { setError("Please agree to the Terms & Privacy Policy."); return; }
    setLoading(true);
    try {
      const res  = await register(form.username, form.email, form.username, form.password);
      const data = res.data;
      localStorage.setItem("token",        data.access_token);
      localStorage.setItem("display_name", data.display_name);
      localStorage.setItem("email",        data.email || form.email);
      onLogin(data.access_token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.detail || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const inp = {
    width: "100%", boxSizing: "border-box",
    padding: "11px 14px 11px 40px", fontSize: 14,
    border: "1px solid #d1d5db", borderRadius: 8,
    fontFamily: "Inter,sans-serif", outline: "none",
    color: "#111", background: "#fff",
  };

  const lbl = { fontSize: 13, fontWeight: 600, color: "#374151", display: "block", marginBottom: 6 };

  return (
    <div style={{ minHeight: "100vh", display: "flex", fontFamily: "Inter,sans-serif" }}>

      {/* Left panel */}
      <div style={{
        flex: "0 0 40%",
        background: "linear-gradient(145deg,#4f46e5 0%,#7c3aed 60%,#6d28d9 100%)",
        display: "flex", flexDirection: "column", padding: "40px 48px",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: "auto" }}>
          <div style={{ width: 36, height: 36, borderRadius: 9, background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🌐</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 16, color: "#fff" }}>FlagSphere</div>
            <div style={{ fontSize: 11, color: "rgba(255,255,255,0.6)" }}>Enterprise Feature Planning & Governance</div>
          </div>
        </div>
        <div style={{ marginTop: 60, marginBottom: 40 }}>
          <div style={{ display: "inline-block", background: "rgba(255,255,255,0.15)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: 20, padding: "4px 12px", fontSize: 12, color: "rgba(255,255,255,0.9)", marginBottom: 20, fontWeight: 600 }}>Application Feature Governance</div>
          <h2 style={{ fontSize: "clamp(28px,3vw,38px)", fontWeight: 800, color: "#fff", lineHeight: 1.2, margin: "0 0 16px" }}>Release Features<br />With Confidence.</h2>
          <p style={{ color: "rgba(255,255,255,0.65)", fontSize: 14, lineHeight: 1.7, maxWidth: 340 }}>Manage feature flags, targeting rules, environments, analytics and gradual rollouts from one modern SaaS platform.</p>
        </div>
        <div style={{ background: "rgba(255,255,255,0.1)", borderRadius: 12, padding: 16, border: "1px solid rgba(255,255,255,0.15)" }}>
          <div style={{ fontSize: 11, color: "rgba(255,255,255,0.5)", marginBottom: 8 }}>Feature Flag System</div>
          <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 4 }}>Feature Flag Dashboard</div>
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
            <h2 style={{ fontSize: 26, fontWeight: 800, color: "#111", margin: "0 0 6px" }}>Create Account</h2>
            <p style={{ color: "#9ca3af", fontSize: 14, margin: 0 }}>Start using FlagSphere in less than a minute.</p>
          </div>

          {error && (
            <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626", borderRadius: 8, padding: "10px 14px", fontSize: 13, marginBottom: 18 }}>{error}</div>
          )}

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div>
              <label style={lbl}>Username</label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}>👤</span>
                <input type="text" placeholder="John Doe" value={form.username} onChange={set("username")} required style={inp} />
              </div>
            </div>
            <div>
              <label style={lbl}>Email Address</label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}>✉️</span>
                <input type="email" placeholder="name@company.com" value={form.email} onChange={set("email")} required style={inp} />
              </div>
            </div>
            <div>
              <label style={lbl}>Password</label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}>🔒</span>
                <input type="password" placeholder="Create password" value={form.password} onChange={set("password")} required style={inp} />
              </div>
            </div>
            <div>
              <label style={lbl}>Confirm Password</label>
              <div style={{ position: "relative" }}>
                <span style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }}>🔒</span>
                <input type="password" placeholder="Confirm password" value={form.confirm} onChange={set("confirm")} required style={inp} />
              </div>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "#374151", cursor: "pointer" }}>
              <input type="checkbox" checked={terms} onChange={e => setTerms(e.target.checked)} style={{ width: 15, height: 15, accentColor: "#4f46e5" }} />
              I agree to the Terms &amp; Privacy Policy
            </label>

            <button type="submit" disabled={loading} style={{
              background: "#4f46e5", color: "#fff", border: "none",
              borderRadius: 8, padding: "12px", fontSize: 15, fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.75 : 1, fontFamily: "inherit", marginTop: 4,
            }}>
              {loading ? "Creating account…" : "Create Account"}
            </button>
          </form>

          <p style={{ textAlign: "center", marginTop: 20, fontSize: 13, color: "#9ca3af" }}>
            Already have an account?{" "}
            <Link to="/login" style={{ color: "#4f46e5", fontWeight: 700, textDecoration: "none" }}>Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
