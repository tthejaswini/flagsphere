import React, { useState, useEffect } from "react";
import { NavLink } from "react-router-dom";
import { LayoutDashboard, BarChart2, Flag, Layers, ClipboardList, Settings, Users } from "lucide-react";
import { api } from "../api";

export default function Sidebar() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api.getHealth().then(h => setHealth(h)).catch(() => setHealth({ status: "offline", database: "error", redis: "error" }));
    const id = setInterval(() => {
      api.getHealth().then(h => setHealth(h)).catch(() => setHealth({ status: "offline", database: "error", redis: "error" }));
    }, 30000);
    return () => clearInterval(id);
  }, []);

  const navItems = [
    { path: "/dashboard",    label: "Dashboard",     icon: LayoutDashboard },
    { path: "/analytics",    label: "Analytics",     icon: BarChart2 },
    { path: "/flags",        label: "Feature Flags", icon: Flag },
    { path: "/environments", label: "Environments",  icon: Layers },
    { path: "/team",         label: "Team",          icon: Users },
    { path: "/audit",        label: "Audit Logs",    icon: ClipboardList },
    { path: "/settings",     label: "Settings",      icon: Settings },
  ];

  const isOnline    = health?.status   === "online";
  const apiStatus   = isOnline                       ? { label: "Healthy",   color: "var(--green)" } : { label: "Offline",  color: "var(--red)" };
  const dbStatus    = health?.database === "healthy" ? { label: "Connected", color: "var(--green)" } : { label: "Error",    color: "var(--red)" };
  const redisStatus = health?.redis    === "healthy" ? { label: "Running",   color: "var(--green)" } : { label: "Offline",  color: "#f59e0b"    };

  return (
    <aside style={{
      width: 220, minWidth: 220,
      background: "var(--bg-sidebar)",
      borderRight: "1px solid var(--border)",
      display: "flex", flexDirection: "column",
      height: "100vh", overflow: "hidden",
      transition: "background 0.2s, border-color 0.2s",
    }}>
      {/* Brand */}
      <div style={{ padding: "20px 18px 16px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, var(--accent), var(--purple))", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
          <span style={{ fontSize: 18 }}>🌐</span>
        </div>
        <div>
          <div style={{ fontWeight: 800, fontSize: 15, color: "var(--text)" }}>FlagSphere</div>
          <div style={{ fontSize: 11, color: "var(--text-dim)" }}>Feature Planning & Governance</div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "10px", display: "flex", flexDirection: "column", gap: 2, overflowY: "auto" }}>
        {navItems.map(({ path, label, icon: Icon }) => (
          <NavLink key={path} to={path} style={({ isActive }) => ({
            display: "flex", alignItems: "center", gap: 10,
            padding: "9px 12px", borderRadius: 8, fontSize: 14,
            fontWeight: isActive ? 600 : 500,
            color: isActive ? "var(--accent)" : "var(--text-muted)",
            background: isActive ? "var(--accent-dim)" : "transparent",
            border: isActive ? "1px solid rgba(79,70,229,0.2)" : "1px solid transparent",
            textDecoration: "none", transition: "all 0.15s",
          })}>
            <Icon size={17} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* System Status */}
      <div style={{ padding: "14px 14px 10px", borderTop: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: "var(--text)", marginBottom: 10 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: isOnline ? "var(--green)" : "var(--red)", display: "inline-block" }} />
          System {isOnline ? "Online" : "Offline"}
        </div>
        {[
          { label: "API",      ...apiStatus },
          { label: "Database", ...dbStatus  },
          { label: "Redis",    ...redisStatus },
        ].map(({ label, color }) => (
          <div key={label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 12, color: "var(--text-muted)" }}>{label}</span>
            <span style={{ fontSize: 12, fontWeight: 600, color }}>
              {label === "API" ? apiStatus.label : label === "Database" ? dbStatus.label : redisStatus.label}
            </span>
          </div>
        ))}
        <div style={{ fontSize: 11, color: "var(--text-dim)", marginTop: 8 }}>Version 1.0.0</div>
        <div style={{ fontSize: 11, color: "var(--text-dim)" }}>© 2026 FlagSphere</div>
      </div>
    </aside>
  );
}
