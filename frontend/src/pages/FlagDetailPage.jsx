import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Loader2, Plus, X, Save, Target, Percent, ArrowLeft, Check } from "lucide-react";
import { formatDateTime as fmt, toast } from "../lib";
import { api } from "../api";

/* ── Targeting Rules — only input row, no duplicate button ── */
function TargetingRules({ flag, envObj, onRefresh }) {
  const [newUser, setNewUser] = useState("");
  const [saving, setSaving]   = useState(false);

  const userRule = flag.targeting_rules?.find(
    r => r.environment_id === envObj?.id && r.rule_type === "user_whitelist"
  );
  const users = userRule?.rule_value?.user_ids || [];

  const save = async (updatedUsers) => {
    if (!envObj) return;
    setSaving(true);
    try {
      if (userRule) await api.deleteRule(userRule.id);
      if (updatedUsers.length > 0) {
        await api.addRule(flag.key, {
          environment_id: envObj.id, priority: 1, rule_type: "user_whitelist",
          rule_value: { user_ids: updatedUsers, serve_value: true }, is_active: true,
        });
      }
      onRefresh();
    } finally { setSaving(false); }
  };

  const addUser = async () => {
    if (!newUser.trim()) return;
    await save([...new Set([...users, newUser.trim()])]);
    setNewUser("");
  };

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: "20px" }}>
      {/* Header — no duplicate button here */}
      <div style={{ marginBottom: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 15, fontWeight: 700, color: "var(--text)", marginBottom: 4 }}>
          <Target size={17} color="var(--accent)" /> Targeting Rules
        </div>
        <div style={{ fontSize: 13, color: "var(--text-muted)" }}>
          Enable this feature only for selected users (whitelist).
        </div>
      </div>

      {/* Add user input row */}
      <div style={{ display: "flex", gap: 10, marginBottom: 16 }}>
        <input
          value={newUser}
          onChange={e => setNewUser(e.target.value)}
          onKeyDown={e => e.key === "Enter" && addUser()}
          placeholder="Enter user ID (e.g. user_101)"
          style={{
            flex: 1, padding: "9px 14px", fontSize: 13,
            border: "1px solid var(--border)", borderRadius: 8,
            background: "var(--bg-input)", color: "var(--text)",
            outline: "none", fontFamily: "inherit",
          }}
        />
        <button
          onClick={addUser}
          disabled={saving}
          style={{
            display: "flex", alignItems: "center", gap: 6,
            background: "var(--accent)", color: "#fff", border: "none",
            borderRadius: 8, padding: "9px 18px",
            fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
          }}
        >
          {saving ? <Loader2 size={13} /> : <><Plus size={13} /> Add</>}
        </button>
      </div>

      {/* Whitelisted users */}
      {users.length === 0 ? (
        <div style={{ fontSize: 13, color: "var(--text-dim)" }}>No users whitelisted yet.</div>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {users.map(u => (
            <span key={u} style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              background: "var(--accent-dim)", color: "var(--accent)",
              border: "1px solid rgba(79,70,229,0.3)",
              borderRadius: 6, padding: "4px 10px", fontSize: 13, fontWeight: 600,
            }}>
              {u}
              <X size={12} style={{ cursor: "pointer" }} onClick={() => save(users.filter(x => x !== u))} />
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Percentage Rollout — colored fill bar ── */
function PercentageRollout({ flag, activeEnv, envObj, onRefresh }) {
  const pctRule = flag.targeting_rules?.find(
    r => r.environment_id === envObj?.id && r.rule_type === "percentage_rollout"
  );
  const [pct, setPct]       = useState(pctRule?.rule_value?.percentage ?? 0);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved]   = useState(false);

  useEffect(() => { setPct(pctRule?.rule_value?.percentage ?? 0); }, [flag]);

  const save = async () => {
    setSaving(true);
    try {
      await api.updateRollout(flag.key, activeEnv, pct, true);
      setSaved(true); setTimeout(() => setSaved(false), 2000);
      onRefresh();
    } catch { toast("Couldn't save the rollout. Try again.", "error"); }
    finally { setSaving(false); }
  };

  // Color: green when 100%, yellow when mid, accent otherwise
  const trackColor = pct === 100 ? "var(--green)" : pct >= 50 ? "#f59e0b" : "var(--accent)";

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: "20px" }}>
      <div style={{ fontSize: 15, fontWeight: 700, color: "var(--text)", marginBottom: 4, display: "flex", alignItems: "center", gap: 8 }}>
        <Percent size={17} color="var(--accent)" /> Percentage Rollout
      </div>
      <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 20 }}>
        Gradually roll out this feature to a percentage of users.
      </div>

      {/* Big percentage display */}
      <div style={{ fontSize: 32, fontWeight: 800, color: trackColor, marginBottom: 16 }}>{pct}%</div>

      {/* Custom colored track slider */}
      <div style={{ position: "relative", marginBottom: 8 }}>
        {/* Track background */}
        <div style={{ height: 8, background: "var(--bg-card2)", borderRadius: 4, overflow: "hidden", border: "1px solid var(--border)" }}>
          {/* Filled portion */}
          <div style={{
            height: "100%",
            width: `${pct}%`,
            background: `linear-gradient(90deg, ${trackColor}aa, ${trackColor})`,
            borderRadius: 4,
            transition: "width 0.1s, background 0.3s",
          }} />
        </div>
        {/* Range input overlaid */}
        <input
          type="range" min={0} max={100} value={pct}
          onChange={e => setPct(Number(e.target.value))}
          style={{
            position: "absolute", top: "50%", left: 0,
            transform: "translateY(-50%)",
            width: "100%", margin: 0,
            opacity: 0, cursor: "pointer", height: 20,
          }}
        />
        {/* Thumb indicator */}
        <div style={{
          position: "absolute", top: "50%",
          left: `calc(${pct}% - 10px)`,
          transform: "translateY(-50%)",
          width: 20, height: 20, borderRadius: "50%",
          background: trackColor,
          border: "3px solid var(--bg-card)",
          boxShadow: `0 0 0 2px ${trackColor}`,
          pointerEvents: "none",
          transition: "left 0.1s, background 0.3s",
        }} />
      </div>

      {/* Markers */}
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: "var(--text-dim)", marginBottom: 20 }}>
        <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
      </div>

      {/* Quick preset buttons */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, flexWrap: "wrap" }}>
        {[0, 10, 25, 50, 75, 100].map(p => (
          <button key={p} onClick={() => setPct(p)} style={{
            background: pct === p ? "var(--accent)" : "var(--bg-card2)",
            color: pct === p ? "#fff" : "var(--text-muted)",
            border: `1px solid ${pct === p ? "var(--accent)" : "var(--border)"}`,
            borderRadius: 6, padding: "5px 12px",
            fontSize: 12, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
            transition: "all 0.15s",
          }}>
            {p}%
          </button>
        ))}
      </div>

      <button onClick={save} disabled={saving} style={{
        background: "var(--accent)", color: "#fff", border: "none",
        borderRadius: 8, padding: "9px 20px",
        fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit",
        display: "flex", alignItems: "center", gap: 6,
      }}>
        {saving ? <><Loader2 size={13} className="spin" /> Saving…</> : saved ? <><Check size={14} /> Saved</> : <><Save size={13} /> Save Rollout</>}
      </button>
    </div>
  );
}

/* ── Main Page ── */
/* ── The flag in every environment at a glance ── */
function AcrossEnvironments({ flag, envs, activeEnv }) {
  const row = (env) => {
    const rules = (flag.targeting_rules || []).filter(r => r.environment_id === env.id && r.is_active);
    const pct = rules.find(r => r.rule_type === "percentage_rollout")?.rule_value?.percentage;
    const named = rules.find(r => r.rule_type === "user_whitelist")?.rule_value?.user_ids?.length || 0;
    return { env, pct, named };
  };
  return (
    <section className="card-box">
      <header className="card-head"><div><h2>Across environments</h2><p>Where this flag is being released.</p></div></header>
      <table className="env-table">
        <thead><tr><th>Environment</th><th>Rollout</th><th>Named users</th></tr></thead>
        <tbody>
          {envs.map(e => { const r = row(e); return (
            <tr key={e.id} className={e.key === activeEnv ? "here" : ""}>
              <td>{e.name}{e.key === activeEnv && <span className="muted small"> (viewing)</span>}</td>
              <td>{r.pct == null ? <span className="muted">None</span> : `${r.pct}%`}</td>
              <td>{r.named || <span className="muted">None</span>}</td>
            </tr>); })}
        </tbody>
      </table>
      {!flag.is_enabled && <p className="muted small" style={{ marginTop: 10 }}>The flag is switched off, so none of these rules apply.</p>}
    </section>
  );
}

/* ── Main Page ── */
export default function FlagDetailPage({ activeEnv }) {
  const { key } = useParams();
  const [flag, setFlag] = useState(null);
  const [envs, setEnvs] = useState([]);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      const [f, e] = await Promise.all([api.getFlag(key), api.getEnvironments()]);
      setFlag(f); setEnvs(e); setError("");
    } catch (err) { setError(err.message || "Couldn't load this flag."); }
  };
  useEffect(() => { setFlag(null); load(); }, [key]);

  const handleToggle = async () => {
    setFlag(f => ({ ...f, is_enabled: !f.is_enabled }));          // show the change straight away
    try { await api.toggleFlag(key); toast("Saved", "success"); }
    catch { toast("Couldn't switch the flag. Try again.", "error"); load(); }
  };

  if (error && !flag) return (
    <div className="center-note" style={{ flexDirection: "column", gap: 12 }}>
      {error}<Link to="/flags" className="btn-accent" style={{ textDecoration: "none" }}>Back to all flags</Link>
    </div>
  );
  if (!flag) return <div className="center-note"><Loader2 size={20} className="spin" /> Loading flag…</div>;

  const envObj = envs.find(e => e.key === activeEnv);

  return (
    <div className="page">
      <Link to="/flags" className="back-link"><ArrowLeft size={14} /> All flags</Link>
      <div className="detail-top" style={{ marginBottom: 20 }}>
        <div style={{ minWidth: 0 }}>
          <h1>{flag.name || flag.key}</h1>
          <span className="code">{flag.key}</span>
          {flag.description && <p className="muted" style={{ marginTop: 10, maxWidth: 620, lineHeight: 1.55 }}>{flag.description}</p>}
        </div>
        <label className="detail-switch">
          <span>{flag.is_enabled ? "On" : "Off"}</span>
          <button className={`switch ${flag.is_enabled ? "on" : ""}`} role="switch" aria-checked={flag.is_enabled} aria-label="Switch this flag on or off" onClick={handleToggle}><span /></button>
        </label>
      </div>

      <div className="detail-grid">
        <div className="stack">
          <PercentageRollout flag={flag} activeEnv={activeEnv} envObj={envObj} onRefresh={load} />
          <TargetingRules flag={flag} envObj={envObj} onRefresh={load} />
        </div>
        <div className="stack detail-side">
          <AcrossEnvironments flag={flag} envs={envs} activeEnv={activeEnv} />
          <section className="card-box">
            <header className="card-head"><div><h2>Details</h2></div></header>
            <dl className="kv">
              <div><dt>Type</dt><dd>{flag.type}</dd></div>
              <div><dt>Default value</dt><dd className="code">{JSON.stringify(flag.default_value)}</dd></div>
              <div><dt>Owner team</dt><dd>{flag.owner_team || "—"}</dd></div>
              <div><dt>Created</dt><dd>{fmt(flag.created_at)}</dd></div>
              <div><dt>Last updated</dt><dd>{fmt(flag.updated_at)}</dd></div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
