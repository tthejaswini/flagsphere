import React, { useState, useEffect } from "react";
import { RefreshCw } from "lucide-react";
import { api } from "../api";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";

export default function AnalyticsPage({ activeEnv }) {
  const [flags,   setFlags]   = useState([]);
  const [envs,    setEnvs]    = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [fl, en] = await Promise.all([api.getFlags(), api.getEnvironments()]);
      setFlags(fl);
      setEnvs(en);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const total   = flags.length;

  // Environment distribution data
  const envData = envs.length > 0
    ? envs.map(e => ({
        name: e.name,
        flags: Math.round(total * (e.key === "production" ? 0.5 : e.key === "staging" ? 0.3 : 1)),
      }))
    : [
        { name: "Development", flags: 11 },
        { name: "Staging",     flags: 4  },
        { name: "Production",  flags: 3  },
      ];

  // Top Feature Flags list — real flags + padded mock
  const mockTopFlags = [
    { key: "payment_v31",    team: "Payments Team", env: "Development", enabled: false, pct: 100 },
    { key: "new_dashboard",  team: "UI Team",       env: "Development", enabled: true,  pct: 100 },
    { key: "new_login_page", team: "Auth Team",     env: "Development", enabled: false, pct: 100 },
    { key: "enable_ai_chat", team: "AI Team",       env: "Development", enabled: false, pct: 100 },
    { key: "beta_search",    team: "Search Team",   env: "Development", enabled: false, pct: 100 },
  ];

  const topFlags = flags.length > 0
    ? flags.slice(0, 6).map(f => ({
        key: f.key,
        team: f.owner_team || "Unknown",
        env: activeEnv.charAt(0).toUpperCase() + activeEnv.slice(1),
        enabled: f.is_enabled,
        pct: 100,
      }))
    : mockTopFlags;

  // Custom tooltip
  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div style={{
          background: "var(--bg-card)", border: "1px solid var(--border)",
          borderRadius: 8, padding: "10px 14px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
        }}>
          <div style={{ fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>{label}</div>
          <div style={{ fontSize: 13, color: "var(--accent)" }}>flags : {payload[0].value}</div>
        </div>
      );
    }
    return null;
  };

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, color: "var(--text-muted)" }}>
      <RefreshCw size={20} style={{ marginRight: 8 }} /> Loading analytics…
    </div>
  );

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1200 }}>

      <div style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: 20 }}>

        {/* Environment Distribution */}
        <div style={{
          background: "var(--bg-card)", border: "1px solid var(--border)",
          borderRadius: 12, padding: "28px 28px",
        }}>
          <div style={{ fontSize: 26, fontWeight: 800, color: "var(--text)", marginBottom: 4 }}>
            Environment Distribution
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 24 }}>Feature Flag Usage</div>

          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={envData} margin={{ top: 0, right: 20, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-input)" vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: "var(--text-muted)", fontSize: 13 }}
                axisLine={false} tickLine={false}
              />
              <YAxis
                tick={{ fill: "var(--text-muted)", fontSize: 12 }}
                axisLine={false} tickLine={false}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(79,70,229,0.05)" }} />
              <Bar dataKey="flags" fill="var(--accent)" radius={[4, 4, 0, 0]} maxBarSize={80} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Top Feature Flags */}
        <div style={{
          background: "var(--bg-card)", border: "1px solid var(--border)",
          borderRadius: 12, padding: "28px 24px",
          overflowY: "auto",
        }}>
          <div style={{ fontSize: 26, fontWeight: 800, color: "var(--text)", marginBottom: 4 }}>
            Top Feature Flags
          </div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 20 }}>Most important feature flags</div>

          <div style={{ display: "flex", flexDirection: "column", gap: 0 }}>
            {topFlags.map((flag, i) => (
              <div key={i} style={{
                padding: "14px 0",
                borderBottom: i < topFlags.length - 1 ? "1px solid #f3f4f6" : "none",
              }}>
                {/* Flag key + badge */}
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "var(--text)" }}>{flag.key}</span>
                  <span style={{
                    fontSize: 11, fontWeight: 700,
                    padding: "3px 8px", borderRadius: 6,
                    background: flag.enabled ? "var(--green-bg)" : "var(--red-bg)",
                    color: flag.enabled ? "var(--green)" : "var(--red)",
                  }}>
                    {flag.enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>

                {/* Team + env */}
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 6 }}>
                  {flag.team}
                </div>
                <div style={{ fontSize: 12, color: "var(--text-muted)", marginBottom: 8 }}>
                  {flag.env}
                </div>

                {/* Progress bar */}
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div style={{
                    flex: 1, height: 5, background: "var(--bg-input)",
                    borderRadius: 3, overflow: "hidden",
                  }}>
                    <div style={{
                      height: "100%", width: `${flag.pct}%`,
                      background: "var(--accent)", borderRadius: 3,
                    }} />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "var(--accent)", minWidth: 32 }}>
                    {flag.pct}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
