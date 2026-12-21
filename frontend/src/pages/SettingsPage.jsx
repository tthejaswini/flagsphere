import React, { useState, useEffect } from "react";
import { api, changePassword } from "../api";
import { Settings } from "lucide-react";
import { useTheme } from "../ThemeContext";

export default function SettingsPage({ onLogout }) {
  const { theme, setTheme } = useTheme();
  const [profile, setProfile] = useState({
    name:  localStorage.getItem("display_name") || "Admin",
    email: localStorage.getItem("email")        || "admin@FlagSphere.ai",
    role:  "Administrator",
  });

  const [defEnv,  setDefEnv]  = useState(localStorage.getItem("def_env") || "");
  const [envList, setEnvList] = useState([]);
  const [saveMsg, setSaveMsg] = useState("");
  const [pw, setPw]             = useState({ current: "", newPw: "", confirm: "" });
  const [pwStatus, setPwStatus] = useState(null);
  const [pwLoading, setPwLoading] = useState(false);

  useEffect(() => {
    api.getEnvironments().then(envs => {
      setEnvList(envs);
      if (!defEnv && envs.length > 0) setDefEnv(envs[0].key);
    }).catch(() => {});
  }, []);

  const saveProfile = () => {
    localStorage.setItem("display_name", profile.name);
    localStorage.setItem("email", profile.email);
    setSaveMsg("Profile saved.");
    setTimeout(() => setSaveMsg(""), 2500);
  };

  const saveAppearance = () => {
    localStorage.setItem("def_env", defEnv);
    setSaveMsg("Appearance saved.");
    setTimeout(() => setSaveMsg(""), 2500);
  };

  const handlePwChange = async (e) => {
    e.preventDefault();
    setPwStatus(null);
    if (pw.newPw !== pw.confirm) { setPwStatus({ ok: false, msg: "Passwords do not match." }); return; }
    if (pw.newPw.length < 6)     { setPwStatus({ ok: false, msg: "Password must be at least 6 characters." }); return; }
    setPwLoading(true);
    try {
      await changePassword(pw.current, pw.newPw);
      setPwStatus({ ok: true, msg: "Password updated successfully." });
      setPw({ current: "", newPw: "", confirm: "" });
    } catch (err) {
      setPwStatus({ ok: false, msg: err.response?.data?.detail || "Failed to update password." });
    } finally { setPwLoading(false); }
  };

  // All styles use CSS variables
  const card  = { background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "28px 32px", marginBottom: 20 };
  const sTitle = { fontSize: 16, fontWeight: 700, color: "var(--text)", marginBottom: 4 };
  const sSub   = { fontSize: 13, color: "var(--text-muted)", marginBottom: 22 };
  const inp    = {
    width: "100%", boxSizing: "border-box",
    padding: "10px 14px", fontSize: 13,
    background: "var(--bg-input)", border: "1px solid var(--border)",
    borderRadius: 8, color: "var(--text)",
    fontFamily: "inherit", outline: "none",
  };
  const lbl   = { fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 6 };
  const grid2 = { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 };
  const btn   = {
    background: "var(--accent)", color: "#fff", border: "none",
    borderRadius: 8, padding: "9px 20px", fontSize: 13,
    fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
  };

  return (
    <div style={{ padding: "28px 32px", maxWidth: 820, margin: "0 auto" }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 28 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Settings size={22} color="var(--accent)" />
        </div>
        <div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text)" }}>Settings</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Manage your profile, appearance, notifications, and security preferences.</div>
        </div>
      </div>

      {saveMsg && (
        <div style={{ background: "var(--green-bg)", border: "1px solid var(--green-border)", color: "var(--green)", borderRadius: 8, padding: "10px 16px", fontSize: 13, marginBottom: 16 }}>
          ✓ {saveMsg}
        </div>
      )}

      {/* Profile */}
      <div style={card}>
        <div style={sTitle}>Profile</div>
        <div style={sSub}>View your account information.</div>
        <div style={grid2}>
          <div>
            <label style={lbl}>Name</label>
            <input style={inp} value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))} />
          </div>
          <div>
            <label style={lbl}>Email</label>
            <input style={inp} type="email" value={profile.email} onChange={e => setProfile(p => ({ ...p, email: e.target.value }))} />
          </div>
        </div>
        <div style={{ marginBottom: 20 }}>
          <label style={lbl}>Role</label>
          <input style={{ ...inp, maxWidth: "calc(50% - 8px)", opacity: 0.7, cursor: "not-allowed" }} value={profile.role} readOnly />
        </div>
        <button style={btn} onClick={saveProfile}>Save Profile</button>
      </div>

      {/* Appearance */}
      <div style={card}>
        <div style={sTitle}>Appearance</div>
        <div style={sSub}>Customize the look and default environment of the dashboard.</div>
        <div style={grid2}>
          <div>
            <label style={lbl}>Theme</label>
            <select style={{ ...inp, cursor: "pointer" }} value={theme} onChange={e => setTheme(e.target.value)}>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
          <div>
            <label style={lbl}>Default Environment</label>
            <select style={{ ...inp, cursor: "pointer" }} value={defEnv} onChange={e => setDefEnv(e.target.value)}>
              {envList.length > 0
                ? envList.map(e => <option key={e.key} value={e.key}>{e.name}</option>)
                : <>
                    <option value="development">Development</option>
                    <option value="staging">Staging</option>
                    <option value="production">Production</option>
                  </>
              }
            </select>
          </div>
        </div>
        <button style={btn} onClick={saveAppearance}>Save Appearance</button>
      </div>

      {/* Notifications */}
      <div style={card}>
        <div style={sTitle}>Notifications</div>
        <div style={sSub}>Manage how you receive notifications.</div>
        <div style={{ background: "var(--bg-card2)", border: "1px solid var(--border)", borderRadius: 10, overflow: "hidden" }}>
          {[
            { label: "New feature rollout started.",       color: "var(--accent)"  },
            { label: "Feature flag updated successfully.", color: "var(--green)"   },
            { label: "Analytics report generated.",        color: "#f59e0b"        },
          ].map((n, i, arr) => (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 12, padding: "14px 18px",
              borderBottom: i < arr.length - 1 ? "1px solid var(--border)" : "none",
            }}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: n.color, flexShrink: 0 }} />
              <span style={{ fontSize: 13, color: "var(--text)" }}>{n.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Security */}
      <div style={card}>
        <div style={sTitle}>Security</div>
        <div style={sSub}>Manage your account security.</div>
        <form onSubmit={handlePwChange}>
          <div style={grid2}>
            <div>
              <label style={lbl}>Current Password</label>
              <input type="password" style={inp} value={pw.current} onChange={e => setPw(p => ({ ...p, current: e.target.value }))} required placeholder="Enter current password" />
            </div>
            <div>
              <label style={lbl}>New Password</label>
              <input type="password" style={inp} value={pw.newPw} onChange={e => setPw(p => ({ ...p, newPw: e.target.value }))} required placeholder="Enter new password" />
            </div>
          </div>
          <div style={{ marginBottom: 20 }}>
            <label style={lbl}>Confirm Password</label>
            <input type="password" style={{ ...inp, maxWidth: "calc(50% - 8px)" }} value={pw.confirm} onChange={e => setPw(p => ({ ...p, confirm: e.target.value }))} required placeholder="Confirm new password" />
          </div>
          {pwStatus && (
            <div style={{
              marginBottom: 16, padding: "10px 14px", borderRadius: 8, fontSize: 13,
              background: pwStatus.ok ? "var(--green-bg)" : "var(--red-bg)",
              border: `1px solid ${pwStatus.ok ? "var(--green-border)" : "var(--red-border)"}`,
              color: pwStatus.ok ? "var(--green)" : "var(--red)",
            }}>
              {pwStatus.msg}
            </div>
          )}
          <div style={{ display: "flex", gap: 12 }}>
            <button type="submit" disabled={pwLoading} style={{ ...btn, opacity: pwLoading ? 0.7 : 1 }}>
              {pwLoading ? "Updating…" : "Update Password"}
            </button>
            <button type="button" onClick={onLogout} style={{ ...btn, background: "var(--red)" }}>
              Logout
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
