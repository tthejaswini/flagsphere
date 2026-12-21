import React, { useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { RefreshCw, Activity } from "lucide-react";
import { Link } from "react-router-dom";
import { api } from "../api";

export default function AnalyticsPage({ activeEnv }) {
  const [rows, setRows] = useState(null);     // [{flag, total, points}]
  const [picked, setPicked] = useState("");
  const [error, setError] = useState("");

  const load = async () => {
    setRows(null); setError("");
    try {
      await api.flushAnalytics().catch(() => {});
      const flags = await api.getFlags();
      const data = await Promise.all(flags.map(async f => {
        const a = await api.getAnalytics(f.key, activeEnv).catch(() => ({ total_evaluations: 0, data_points: [] }));
        return { flag: f, total: a.total_evaluations, points: a.data_points };
      }));
      data.sort((a, b) => b.total - a.total);
      setRows(data);
      setPicked(p => (data.find(d => d.flag.key === p) ? p : data[0]?.flag.key || ""));
    } catch { setError("Couldn't load analytics. The server may be waking up."); }
  };
  useEffect(() => { load(); }, [activeEnv]);

  if (error) return <div className="center-note" style={{ flexDirection: "column", gap: 12 }}>{error}<button className="btn-accent" onClick={load}>Try again</button></div>;
  if (!rows) return <div className="center-note"><RefreshCw size={18} className="spin" /> Loading analytics…</div>;

  const total = rows.reduce((n, r) => n + r.total, 0);
  const max = Math.max(1, ...rows.map(r => r.total));
  const sel = rows.find(r => r.flag.key === picked);
  const chart = (sel?.points || []).map(p => ({ hour: p.time_bucket.slice(5).replace("-", "/").replace(/-(\d+)$/, " $1:00"), count: p.eval_count }));

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Analytics</h1>
          <p>How often each flag is asked for in <strong>{activeEnv}</strong>. Counts come from real <span className="code">/evaluate</span> calls.</p>
        </div>
        <button className="btn-ghost" onClick={load}><RefreshCw size={14} /> Refresh</button>
      </div>

      {total === 0 ? (
        <section className="card-box"><p className="empty" style={{ textAlign: "center", padding: "26px 8px" }}>
          <Activity size={22} style={{ display: "block", margin: "0 auto 8px" }} />
          No evaluations in {activeEnv} yet. Run a check in the <Link to="/sandbox" className="link-arrow">Sandbox</Link> or call the API from your app, then refresh.
        </p></section>
      ) : (
        <div className="dash-grid">
          <section className="card-box">
            <header className="card-head"><div><h2>Evaluations per flag</h2><p>{total.toLocaleString()} in total. Click a flag to see it by hour.</p></div></header>
            <ul className="rollouts">
              {rows.map(r => (
                <li key={r.flag.key}>
                  <button className={`an-row ${picked === r.flag.key ? "on" : ""}`} onClick={() => setPicked(r.flag.key)}>
                    <div className="row-between"><span className="code">{r.flag.key}</span><strong>{r.total.toLocaleString()}</strong></div>
                    <div className="bar"><span style={{ width: `${(r.total / max) * 100}%` }} /></div>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          <section className="card-box">
            <header className="card-head"><div><h2>{sel?.flag.name}</h2><p>Evaluations by hour</p></div></header>
            {chart.length === 0 ? <p className="empty">No data for this flag yet.</p> : (
              <div style={{ height: 240 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chart} margin={{ left: -18, right: 4, top: 6 }}>
                    <CartesianGrid stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="hour" tick={{ fill: "var(--text-muted)", fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis allowDecimals={false} tick={{ fill: "var(--text-muted)", fontSize: 11 }} tickLine={false} axisLine={false} />
                    <Tooltip contentStyle={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--text)" }} cursor={{ fill: "var(--accent-dim)" }} />
                    <Bar dataKey="count" name="Evaluations" fill="var(--accent)" radius={[5, 5, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
