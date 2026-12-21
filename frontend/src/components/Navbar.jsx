import React, { useState, useEffect, useRef } from "react";
import { Bell, Moon, Sun, ChevronDown, Globe } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useTheme } from "../ThemeContext";

export default function Navbar({ activeEnv, setActiveEnv, onLogout }) {
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [environments, setEnvironments] = useState([]);
  const [showNotifs, setShowNotifs]     = useState(false);
  const [showUser, setShowUser]         = useState(false);
  const notifsRef = useRef(null);
  const userRef   = useRef(null);

  const displayName = localStorage.getItem("display_name") || "Admin";
  const role        = "Feature Manager";

  const isDark = theme === "dark";

  useEffect(() => {
    api.getEnvironments().then(envs => setEnvironments(envs)).catch(() => {});
  }, []);

  useEffect(() => {
    const handler = (e) => {
      if (notifsRef.current && !notifsRef.current.contains(e.target)) setShowNotifs(false);
      if (userRef.current   && !userRef.current.contains(e.target))   setShowUser(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const notifications = [
    { color: "var(--accent)", text: "New feature rollout started." },
    { color: "var(--green)", text: "Feature flag updated successfully." },
    { color: "#f59e0b", text: "Analytics report generated." },
  ];

  // Adaptive styles based on theme
  const navBg      = isDark ? "#131720" : "#ffffff";
  const navBorder  = isDark ? "#2a3045" : "var(--border)";
  const textColor  = isDark ? "#e2e8f0" : "var(--text-muted)";
  const mutedColor = isDark ? "#8892a4" : "var(--text-muted)";
  const pillBg     = isDark ? "#1e2438" : "var(--bg-card2)";
  const pillBorder = isDark ? "#2a3045" : "var(--border)";
  const dropBg     = isDark ? "#1a1f2e" : "#ffffff";

  return (
    <header style={{
      height: 56,
      background: navBg,
      borderBottom: `1px solid ${navBorder}`,
      display: "flex", alignItems: "center", justifyContent: "space-between",
      padding: "0 24px", position: "sticky", top: 0, zIndex: 100, flexShrink: 0,
    }}>

      {/* Left: breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: textColor, fontWeight: 500 }}>
        <span style={{ fontSize: 16 }}>🏠</span>
        <span>Dashboard</span>
        <span style={{ color: mutedColor }}>›</span>
        <span style={{ color: mutedColor }}>Environment</span>
      </div>

      {/* Right: controls */}
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>

        {/* Environment selector */}
        <div style={{
          display: "flex", alignItems: "center", gap: 6,
          background: pillBg, border: `1px solid ${pillBorder}`,
          borderRadius: 8, padding: "6px 12px",
        }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--green)", display: "inline-block" }} />
          <Globe size={14} color={mutedColor} />
          <select
            value={activeEnv}
            onChange={(e) => setActiveEnv(e.target.value)}
            style={{
              border: "none", background: "transparent",
              fontSize: 13, fontWeight: 600, color: textColor,
              cursor: "pointer", outline: "none", fontFamily: "inherit",
            }}
          >
            {environments.length > 0
              ? environments.map(e => <option key={e.key} value={e.key}>{e.name}</option>)
              : <>
                  <option value="development">Development</option>
                  <option value="staging">Staging</option>
                  <option value="production">Production</option>
                </>
            }
          </select>
        </div>

        {/* Language */}
        <div style={{
          background: pillBg, border: `1px solid ${pillBorder}`,
          borderRadius: 8, padding: "6px 12px",
          fontSize: 13, color: textColor,
        }}>
          🌐 English
        </div>

        {/* Dark/Light mode toggle — moon or sun */}
        <button
          onClick={toggleTheme}
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          style={{
            background: pillBg, border: `1px solid ${pillBorder}`,
            borderRadius: 8, width: 36, height: 36,
            display: "flex", alignItems: "center", justifyContent: "center",
            cursor: "pointer", color: mutedColor, transition: "all 0.2s",
          }}
        >
          {isDark ? <Sun size={16} color="#f59e0b" /> : <Moon size={16} color="var(--accent)" />}
        </button>

        {/* Bell / Notifications */}
        <div style={{ position: "relative" }} ref={notifsRef}>
          <button
            onClick={() => { setShowNotifs(p => !p); setShowUser(false); }}
            style={{
              background: pillBg, border: `1px solid ${pillBorder}`,
              borderRadius: 8, width: 36, height: 36,
              display: "flex", alignItems: "center", justifyContent: "center",
              cursor: "pointer", color: mutedColor, position: "relative",
            }}
          >
            <Bell size={16} />
            <span style={{
              position: "absolute", top: 6, right: 6,
              width: 7, height: 7, borderRadius: "50%",
              background: "var(--red)", border: `1.5px solid ${navBg}`,
            }} />
          </button>

          {showNotifs && (
            <div style={{
              position: "absolute", top: "calc(100% + 8px)", right: 0,
              width: 280, background: dropBg,
              border: `1px solid ${navBorder}`, borderRadius: 12,
              boxShadow: "0 8px 24px rgba(0,0,0,0.15)", zIndex: 200,
            }}>
              <div style={{ padding: "14px 16px 10px", fontWeight: 700, fontSize: 14, color: textColor, borderBottom: `1px solid ${navBorder}` }}>
                Notifications
              </div>
              {notifications.map((n, i) => (
                <div key={i} style={{
                  display: "flex", alignItems: "flex-start", gap: 10,
                  padding: "12px 16px",
                  borderBottom: i < notifications.length - 1 ? `1px solid ${pillBg}` : "none",
                  cursor: "pointer",
                }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: n.color, flexShrink: 0, marginTop: 5 }} />
                  <span style={{ fontSize: 13, color: textColor, lineHeight: 1.5 }}>{n.text}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* User profile */}
        <div style={{ position: "relative" }} ref={userRef}>
          <button
            onClick={() => { setShowUser(p => !p); setShowNotifs(false); }}
            style={{
              display: "flex", alignItems: "center", gap: 8,
              background: pillBg, border: `1px solid ${pillBorder}`,
              borderRadius: 8, padding: "6px 10px",
              cursor: "pointer", fontFamily: "inherit",
            }}
          >
            <div style={{
              width: 28, height: 28, borderRadius: "50%",
              background: "linear-gradient(135deg, var(--accent), var(--purple))",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 12, fontWeight: 700, color: "#fff", flexShrink: 0,
            }}>
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div style={{ textAlign: "left" }}>
              <div style={{ fontSize: 13, fontWeight: 600, color: textColor }}>{displayName}</div>
              <div style={{ fontSize: 11, color: mutedColor }}>{role}</div>
            </div>
            <ChevronDown size={14} color={mutedColor} />
          </button>

          {showUser && (
            <div style={{
              position: "absolute", top: "calc(100% + 8px)", right: 0,
              width: 180, background: dropBg,
              border: `1px solid ${navBorder}`, borderRadius: 10,
              boxShadow: "0 8px 24px rgba(0,0,0,0.15)", zIndex: 200,
            }}>
              {["Profile", "Settings", "Logout"].map((item, i) => (
                <div key={item} onClick={() => {
                  setShowUser(false);
                  if (item === "Logout")   { onLogout && onLogout(); }
                  if (item === "Profile")  { navigate("/settings"); }
                  if (item === "Settings") { navigate("/settings"); }
                }} style={{
                  padding: "10px 16px", fontSize: 13,
                  color: item === "Logout" ? "var(--red)" : textColor,
                  cursor: "pointer",
                  borderBottom: i < 2 ? `1px solid ${pillBg}` : "none",
                  fontWeight: 500,
                }}>
                  {item}
                </div>
              ))}
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
