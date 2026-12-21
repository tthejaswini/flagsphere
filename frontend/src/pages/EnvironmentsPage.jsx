import React, { useState, useEffect } from "react";
import { Plus, X, Pencil, Trash2, Search } from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend
} from "recharts";
import { api } from "../api";

/* ── Create Modal ── */
function CreateEnvModal({ onClose, onCreated }) {
  const [name, setName]     = useState("");
  const [label, setLabel]   = useState("");
  const [desc, setDesc]     = useState("");
  const [active, setActive] = useState(true);
  const [err, setErr]       = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr(""); setSaving(true);
    try {
      await api.createEnvironment({
        key: name.toLowerCase().replace(/\s+/g, "_"),
        name: label || name,
        description: desc,
        is_default: false
      });
      onCreated();
    } catch (ex) { setErr(ex.message || "Failed to create."); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-title">
          Create new environment
          <button onClick={onClose} style={{ background:"none", border:"none", color:"var(--text-muted)", cursor:"pointer" }}>
            <X size={18} />
          </button>
        </div>
        {err && <div style={{ background:"var(--red-bg)", border:"1px solid var(--red-border)", color:"var(--red)", padding:"9px 12px", borderRadius:"var(--radius)", fontSize:13, marginBottom:14 }}>{err}</div>}
        <form onSubmit={submit} style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div className="form-group">
            <label className="form-label">Name (used in code)</label>
            <input className="form-input" required placeholder="e.g. canary"
              value={name} onChange={e => setName(e.target.value.toLowerCase().replace(/\s+/g,"_"))}
              style={{ fontFamily:"monospace" }} />
          </div>
          <div className="form-group">
            <label className="form-label">Label (display name)</label>
            <input className="form-input" placeholder="e.g. Canary"
              value={label} onChange={e => setLabel(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Description (optional)</label>
            <input className="form-input" placeholder="Early testing environment for internal team"
              value={desc} onChange={e => setDesc(e.target.value)} />
          </div>
          <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div>
              <div style={{ fontSize:13.5, fontWeight:600, color:"var(--text)" }}>Active</div>
              <div style={{ fontSize:12, color:"var(--text-muted)" }}>Inactive environments still let flag manage, will disabled override storage.</div>
            </div>
            <div className={`toggle-track ${active ? "on-amber" : ""}`} style={{ flexShrink:0, cursor:"pointer" }}
              onClick={() => setActive(p => !p)}>
              <div className="toggle-thumb" />
            </div>
          </div>
          <button type="submit" className="btn-accent" disabled={saving}
            style={{ width:"100%", justifyContent:"center", marginTop:4 }}>
            {saving ? "Creating…" : "Create environment"}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ── Edit Modal ── */
function EditEnvModal({ env, onClose, onSaved }) {
  const [name, setName]   = useState(env.name);
  const [desc, setDesc]   = useState(env.description || "");
  const [err, setErr]     = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setErr(""); setSaving(true);
    try {
      await api.updateEnvironment(env.id, { name, description: desc });
      onSaved();
    } catch (ex) { setErr(ex.message || "Failed to update."); }
    finally { setSaving(false); }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <div className="modal-title">
          Edit environment
          <button onClick={onClose} style={{ background:"none", border:"none", color:"var(--text-muted)", cursor:"pointer" }}>
            <X size={18} />
          </button>
        </div>
        {err && <div style={{ background:"var(--red-bg)", border:"1px solid var(--red-border)", color:"var(--red)", padding:"9px 12px", borderRadius:"var(--radius)", fontSize:13, marginBottom:14 }}>{err}</div>}
        <form onSubmit={submit} style={{ display:"flex", flexDirection:"column", gap:14 }}>
          <div className="form-group">
            <label className="form-label">Key (read-only)</label>
            <input className="form-input" value={env.key} disabled
              style={{ fontFamily:"monospace", opacity:0.6 }} />
          </div>
          <div className="form-group">
            <label className="form-label">Display Name</label>
            <input className="form-input" required value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="form-group">
            <label className="form-label">Description</label>
            <input className="form-input" value={desc} onChange={e => setDesc(e.target.value)} />
          </div>
          <div style={{ display:"flex", justifyContent:"flex-end", gap:10, marginTop:4 }}>
            <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-accent" disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── colour helpers ── */
const ENV_DOT = { production:"var(--green)", staging:"#f5a623", development:"var(--blue)" };
function envDot(key = "") {
  const k = key.toLowerCase();
  if (k.includes("prod")) return "var(--green)";
  if (k.includes("stag")) return "#f5a623";
  return "var(--blue)";
}
function envLabel(key = "") {
  const k = key.toLowerCase();
  if (k.includes("prod")) return "PRODUCTION";
  if (k.includes("stag")) return "STAGING";
  return "DEVELOPMENT";
}

/* ── Main Page ── */
export default function EnvironmentsPage() {
  const [environments, setEnvironments] = useState([]);
  const [flags, setFlags]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [showCreate, setShowCreate]     = useState(false);
  const [editEnv, setEditEnv]           = useState(null);
  const [compareKey, setCompareKey]     = useState("");
  const [compareResult, setCompareResult] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [envs, fl] = await Promise.all([api.getEnvironments(), api.getFlags()]);
      setEnvironments(envs);
      setFlags(fl);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleDelete = async (id) => {
    if (!confirm("Delete this environment?")) return;
    try { await api.deleteEnvironment(id); load(); }
    catch (e) { alert(e.message || "Failed to delete"); }
  };

  const handleCompare = () => {
    if (!compareKey.trim()) return;
    const flag = flags.find(f => f.key.toLowerCase() === compareKey.trim().toLowerCase());
    setCompareResult(flag || "not_found");
  };

  /* per-env stats */
  const envStats = environments.map(env => {
    const envFlags = flags; // all flags exist across envs
    const enabled  = flags.filter(f => f.is_enabled).length;
    const disabled = flags.length - enabled;
    const bool     = flags.filter(f => f.type === "boolean").length;
    const str      = flags.filter(f => f.type === "string").length;
    const num      = flags.filter(f => f.type === "number").length;
    return { env, total: flags.length, enabled, disabled, bool, str, num };
  });

  /* bar chart data */
  const barData = environments.map(env => ({
    name: env.name,
    Enabled:  flags.filter(f => f.is_enabled).length,
    Disabled: flags.filter(f => !f.is_enabled).length,
  }));

  const tooltipStyle = { background:"var(--bg-card2)", border:"1px solid var(--border)", color:"var(--text)", borderRadius:8, fontSize:12 };

  return (
    <div style={{ padding:"24px", maxWidth:1100 }}>

      {/* ── Header ── */}
      <div className="page-header">
        <div>
          <div className="page-title">Environments</div>
          <div className="page-subtitle">Manage environments and flag overrides</div>
        </div>
        <button className="btn-accent" onClick={() => setShowCreate(true)}>
          <Plus size={15} /> New Environment
        </button>
      </div>

      {/* ── Environments Table ── */}
      <div className="card" style={{ marginBottom:20, overflow:"hidden" }}>
        <div className="card-header">
          <div style={{ display:"flex", alignItems:"center", gap:8, fontSize:13.5, fontWeight:600, color:"var(--text)" }}>
            <span style={{ fontSize:16 }}>☰</span>
            Environments ({environments.length})
          </div>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width:50 }}>ID</th>
              <th>Name</th>
              <th>Description</th>
              <th>Status</th>
              <th>Flags</th>
              <th style={{ width:90, textAlign:"center" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {environments.map(env => (
              <tr key={env.id}>
                <td style={{ color:"var(--text-muted)", fontSize:13 }}>{env.id}</td>
                <td>
                  <span style={{ fontWeight:700, color:"var(--text)" }}>{env.name}</span>
                  {" "}
                  <span style={{ fontSize:12, color:"var(--text-dim)", fontFamily:"monospace" }}>({env.key})</span>
                </td>
                <td style={{ color:"var(--text-muted)", fontSize:13 }}>{env.description || "—"}</td>
                <td>
                  <span className="badge badge-green" style={{ gap:5 }}>
                    <span style={{ width:6, height:6, borderRadius:"50%", background:"var(--green)", display:"inline-block" }} />
                    Active
                  </span>
                </td>
                <td style={{ color:"var(--text)", fontWeight:600 }}>{flags.length}</td>
                <td>
                  <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:10 }}>
                    <button onClick={() => setEditEnv(env)} title="Edit"
                      style={{ background:"none", border:"none", color:"var(--text-muted)", cursor:"pointer", display:"flex" }}>
                      <Pencil size={15} />
                    </button>
                    <button onClick={() => handleDelete(env.id)} title="Delete"
                      style={{ background:"none", border:"none", color:"var(--red)", cursor:"pointer", display:"flex" }}>
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Stat Cards ── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(280px,1fr))", gap:14, marginBottom:20 }}>
        {envStats.map(({ env, total, enabled, disabled, bool, str, num }) => {
          const dot   = envDot(env.key);
          const label = envLabel(env.key);
          return (
            <div key={env.id} className="card" style={{ padding:20 }}>
              {/* Card header */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:12 }}>
                <span style={{ fontSize:12, fontWeight:700, color:dot, letterSpacing:"0.08em" }}>{label}</span>
                <span style={{ width:10, height:10, borderRadius:"50%", background:dot, display:"inline-block" }} />
              </div>

              {/* Big number */}
              <div style={{ fontSize:36, fontWeight:800, color:"var(--text)", lineHeight:1, marginBottom:4 }}>{total}</div>
              <div style={{ fontSize:12, color:"var(--text-muted)", marginBottom:12 }}>flags</div>

              {/* Progress bar */}
              <div style={{ height:4, borderRadius:2, background:"var(--bg-input)", marginBottom:12, overflow:"hidden" }}>
                <div style={{ height:"100%", width: total > 0 ? `${(enabled/total)*100}%` : "0%", background:dot, borderRadius:2, transition:"width 0.4s" }} />
              </div>

              {/* Enabled / Disabled */}
              <div style={{ display:"flex", gap:16, marginBottom:10 }}>
                <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:12, color:"var(--green)" }}>
                  <span style={{ fontSize:14 }}>✓</span> {enabled} enabled
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:5, fontSize:12, color:"var(--text-muted)" }}>
                  <span style={{ fontSize:14 }}>✗</span> {disabled} disabled
                </div>
              </div>

              {/* Type breakdown */}
              <div style={{ display:"flex", gap:12, fontSize:11.5 }}>
                <span style={{ color:"var(--blue)" }}>● Bool: {bool}</span>
                <span style={{ color:"var(--purple)" }}>● Str: {str}</span>
                <span style={{ color:"var(--green)" }}>● Num: {num}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Enabled vs Disabled by Environment bar chart ── */}
      <div className="card" style={{ marginBottom:20 }}>
        <div className="card-header">
          <div>
            <div style={{ display:"flex", alignItems:"center", gap:8, fontSize:13.5, fontWeight:600, color:"var(--text)" }}>
              <span>📊</span> Enabled vs Disabled by Environment
            </div>
          </div>
        </div>
        <div style={{ padding:"12px 16px 16px", height:220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={barData} barSize={32} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill:"var(--text-muted)", fontSize:12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill:"var(--text-muted)", fontSize:11 }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize:12, color:"var(--text-muted)" }} />
              <Bar dataKey="Enabled"  fill="var(--green)" radius={[4,4,0,0]} />
              <Bar dataKey="Disabled" fill="#334155" radius={[4,4,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ── Compare a Flag Across Environments ── */}
      <div className="card">
        <div className="card-header">
          <div style={{ display:"flex", alignItems:"center", gap:8, fontSize:13.5, fontWeight:600, color:"var(--text)" }}>
            <span>🔁</span> Compare a Flag Across Environments
          </div>
          <div style={{ fontSize:12, color:"var(--text-muted)" }}>Type a flag key to see its override status per environment</div>
        </div>
        <div style={{ padding:18 }}>
          <div style={{ display:"flex", gap:10, marginBottom:16 }}>
            <div className="search-bar" style={{ flex:1 }}>
              <Search size={14} color="var(--text-dim)" />
              <input className="search-input" placeholder="Start typing a flag key…"
                value={compareKey} onChange={e => setCompareKey(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleCompare()} />
            </div>
            <button className="btn-ghost" onClick={handleCompare}>
              🔁 Compare
            </button>
          </div>

          {/* Compare result */}
          {compareResult === "not_found" && (
            <div style={{ color:"var(--red)", fontSize:13 }}>Flag "{compareKey}" not found.</div>
          )}
          {compareResult && compareResult !== "not_found" && (
            <div className="card" style={{ overflow:"hidden" }}>
              <div style={{ padding:"12px 16px", borderBottom:"1px solid var(--border)", fontWeight:700, fontFamily:"monospace", color:"var(--accent)" }}>
                {compareResult.key}
              </div>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Environment</th>
                    <th>Status</th>
                    <th>Override</th>
                    <th>Default Value</th>
                  </tr>
                </thead>
                <tbody>
                  {environments.map(env => {
                    const overrideRule = compareResult.targeting_rules?.find(
                      r => r.environment_id === env.id && r.rule_type === "environment_override"
                    );
                    const hasOverride = !!overrideRule;
                    return (
                      <tr key={env.id}>
                        <td style={{ fontWeight:600 }}>{env.name}</td>
                        <td>
                          <span className={`badge ${compareResult.is_enabled ? "badge-green" : "badge-red"}`}>
                            {compareResult.is_enabled ? "Enabled" : "Disabled"}
                          </span>
                        </td>
                        <td>
                          {hasOverride
                            ? <span className="badge-override badge">Overridden → {String(overrideRule.rule_value?.override_value)}</span>
                            : <span className="badge-default badge">Using Default</span>
                          }
                        </td>
                        <td>
                          <code style={{ fontSize:12, fontFamily:"monospace", color:"var(--text-muted)" }}>
                            {JSON.stringify(compareResult.default_value)}
                          </code>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* ── Modals ── */}
      {showCreate && (
        <CreateEnvModal onClose={() => setShowCreate(false)} onCreated={() => { setShowCreate(false); load(); }} />
      )}
      {editEnv && (
        <EditEnvModal env={editEnv} onClose={() => setEditEnv(null)} onSaved={() => { setEditEnv(null); load(); }} />
      )}
    </div>
  );
}
