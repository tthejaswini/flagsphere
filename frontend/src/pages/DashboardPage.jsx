import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Flag, ToggleRight, Percent, Archive, Activity, ArrowRight, RefreshCw, CheckCircle2, AlertTriangle } from "lucide-react";
import { api } from "../api";
import { timeAgo, describeAction } from "../lib";

function Tile({ icon: Icon, color, bg, label, value, hint, to }) {
  return (
    <Link to={to} className="tile" style={{ textDecoration: "none" }}>
      <span className="tile-icon" style={{ background: bg, color }}><Icon size={20} /></span>
      <div>
        <div className="tile-value">{value}</div>
        <div className="tile-label">{label}</div>
        {hint && <div className="tile-hint">{hint}</div>}
      </div>
    </Link>
  );
}

function Card({ title, sub, action, children }) {
  return (
    <section className="card-box">
      <header className="card-head">
        <div>
          <h2>{title}</h2>
          {sub && <p>{sub}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

const seeAll = (to, label = "View all") => (
  <Link to={to} className="link-arrow">{label} <ArrowRight size={14} /></Link>
);

export default function DashboardPage({ activeEnv }) {
  const [state, setState] = useState({ loading: true });

  const load = async () => {
    setState(s => ({ ...s, loading: true }));
    try {
      const [flags, health, logs, cleanup, envs] = await Promise.all([
        api.getFlags(), api.getHealth(), api.getAuditLogs(null, null).catch(() => []), api.getCleanupSuggestions().catch(() => []), api.getEnvironments().catch(() => []),
      ]);
      setState({ loading: false, flags, health, logs, cleanup, envs });
    } catch (e) {
      setState({ loading: false, error: "Couldn't reach the server. It may be waking up (can take ~30 s on the free plan)." });
    }
  };
  useEffect(() => { load(); }, []);

  if (state.loading && !state.flags) return (
    <div className="center-note"><RefreshCw size={18} className="spin" /> Loading your overview…</div>
  );
  if (state.error) return (
    <div className="center-note" style={{ flexDirection: "column", gap: 12 }}>
      <AlertTriangle size={22} color="#f59e0b" /> {state.error}
      <button className="btn-accent" onClick={load}>Try again</button>
    </div>
  );

  const { flags, health, logs, cleanup, envs } = state;
  const envName = (id) => envs.find(e => e.id === id)?.name || "";
  const enabled  = flags.filter(f => f.is_enabled).length;
  const rollouts = flags.flatMap(f => (f.targeting_rules || [])
    .filter(r => r.rule_type === "percentage_rollout" && r.is_active)
    .map(r => ({ flag: f, pct: r.rule_value?.percentage ?? 0, env: envName(r.environment_id) })));
  const stale = cleanup.filter(c => !c.is_reviewed);
  const services = [
    { label: "API",      ok: health?.status === "online",     text: health?.status === "online" ? "Online" : "Offline" },
    { label: "Database", ok: health?.database === "healthy",  text: health?.database === "healthy" ? "Connected" : "Error" },
    { label: "Cache",    ok: health?.redis === "healthy",     text: health?.redis === "healthy" ? "Redis" : "In-memory" },
  ];

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Overview</h1>
          <p>Everything about your feature flags in one place. Environment: <strong>{activeEnv}</strong></p>
        </div>
        <button className="btn-ghost" onClick={load} disabled={state.loading}><RefreshCw size={14} className={state.loading ? "spin" : ""} /> Refresh</button>
      </div>

      <div className="stat-grid">
        <Tile to="/flags" icon={Flag}        color="var(--accent)" bg="var(--accent-dim)" label="Flags in total" value={flags.length} />
        <Tile to="/flags" icon={ToggleRight} color="var(--green)"  bg="var(--green-bg)"  label="Switched on"    value={enabled} hint={`${flags.length - enabled} off`} />
        <Tile to="/flags" icon={Percent}     color="var(--blue)"   bg="var(--blue-bg)"   label="Gradual rollouts" value={rollouts.length} hint="in progress" />
        <Tile to="/cleanup" icon={Archive}   color={stale.length ? "#d97706" : "var(--green)"} bg={stale.length ? "rgba(245,158,11,0.14)" : "var(--green-bg)"} label="Need cleanup" value={stale.length} hint={stale.length ? "stale flags" : "all tidy"} />
      </div>

      <div className="dash-grid">
        <Card title="Recent activity" sub="The latest changes made by your team." action={seeAll("/audit", "Audit log")}>
          {logs.length === 0 ? <p className="empty">Nothing has changed yet.</p> : (
            <ul className="feed">
              {logs.slice(0, 6).map(l => (
                <li key={l.id}>
                  <span className="avatar">{(l.actor || "?").charAt(0).toUpperCase()}</span>
                  <div>
                    <div><strong>{l.actor}</strong> {describeAction(l.action)} <Link to={`/flags/${l.flag_key}`} className="code">{l.flag_key}</Link>{l.environment_key && <span className="muted"> in {l.environment_key}</span>}</div>
                    <div className="muted small">{timeAgo(l.timestamp)}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="stack">
          <Card title="Gradual rollouts" sub="Flags being released to a share of users." action={seeAll("/flags", "All flags")}>
            {rollouts.length === 0 ? <p className="empty">No rollouts running. Open a flag to start one.</p> : (
              <ul className="rollouts">
                {rollouts.slice(0, 4).map((r, i) => (
                  <li key={i}>
                    <div className="row-between"><span><Link to={`/flags/${r.flag.key}`} className="code">{r.flag.key}</Link>{r.env && <span className="muted small"> · {r.env}</span>}</span><strong>{r.pct}%</strong></div>
                    <div className="bar"><span style={{ width: `${r.pct}%` }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title="System" sub="Is everything running?">
            <ul className="services">
              {services.map(s => (
                <li key={s.label}>
                  {s.ok ? <CheckCircle2 size={16} color="var(--green)" /> : <AlertTriangle size={16} color="#f59e0b" />}
                  <span>{s.label}</span><span className="muted">{s.text}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
