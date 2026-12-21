import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { LayoutDashboard, BarChart2, Flag, Layers, ClipboardList, Settings, Users, FlaskConical, Archive, X } from "lucide-react";
import { api } from "../api";

const NAV = [
  { path: "/dashboard",    label: "Overview",      icon: LayoutDashboard },
  { path: "/flags",        label: "Feature Flags", icon: Flag },
  { path: "/sandbox",      label: "Sandbox",       icon: FlaskConical },
  { path: "/analytics",    label: "Analytics",     icon: BarChart2 },
  { path: "/environments", label: "Environments",  icon: Layers },
  { path: "/cleanup",      label: "Cleanup",       icon: Archive },
  { path: "/audit",        label: "Audit Log",     icon: ClipboardList },
  { path: "/team",         label: "Team",          icon: Users },
  { path: "/settings",     label: "Settings",      icon: Settings },
];

export default function Sidebar({ open, onClose }) {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    const ping = () => api.getHealth().then(setHealth).catch(() => setHealth({ status: "offline" }));
    ping();
    const id = setInterval(ping, 30000);
    return () => clearInterval(id);
  }, []);

  const online = health?.status === "online";
  const allGood = online && health?.database === "healthy";

  return (
    <>
      <div className={`sidebar-scrim ${open ? "open" : ""}`} onClick={onClose} aria-hidden="true" />
      <aside className={`sidebar-aside ${open ? "open" : ""}`} aria-label="Main navigation">
        <div style={{ padding: "18px 16px 14px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, var(--accent), var(--purple))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#fff" }}>
            <Flag size={18} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: "var(--text)" }}>FlagSphere</div>
            <div style={{ fontSize: 11, color: "var(--text-dim)" }}>Release governance</div>
          </div>
          <button className="menu-btn" onClick={onClose} aria-label="Close menu" style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}><X size={20} /></button>
        </div>

        <nav style={{ flex: 1, padding: 10, display: "flex", flexDirection: "column", gap: 2, overflowY: "auto" }}>
          {NAV.map(({ path, label, icon: Icon }) => (
            <NavLink key={path} to={path} onClick={onClose} style={({ isActive }) => ({
              display: "flex", alignItems: "center", gap: 10, padding: "9px 12px", borderRadius: 8, fontSize: 14,
              fontWeight: isActive ? 600 : 500,
              color: isActive ? "var(--accent)" : "var(--text-muted)",
              background: isActive ? "var(--accent-dim)" : "transparent",
              textDecoration: "none", transition: "background .15s, color .15s",
            })}>
              <Icon size={17} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div style={{ padding: "12px 16px", borderTop: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "var(--text-muted)" }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: allGood ? "var(--green)" : online ? "#f59e0b" : "var(--red)" }} />
          {allGood ? "All systems running" : online ? "Running with issues" : "Server unreachable"}
        </div>
      </aside>
    </>
  );
}
