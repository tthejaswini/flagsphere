import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Plus, Trash2 } from "lucide-react";
import { api } from "../api";
import { toast } from "../lib";

const TYPE_COLORS = {
  boolean: { bg: "rgba(59,130,246,0.15)", color: "var(--blue)" },
  string:  { bg: "rgba(139,92,246,0.15)", color: "var(--purple)" },
  number:  { bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
  json:    { bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
};

export default function FlagsPage({ activeEnv }) {
  const [flags,   setFlags]   = useState([]);
  const [envs,    setEnvs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState("All");   // All | Enabled | Disabled
  const [search,  setSearch]  = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [deleting,   setDeleting]   = useState(null);
  const [newFlag, setNewFlag] = useState({ key: "", name: "", type: "boolean", default_value: false, is_enabled: true, description: "", owner_team: "" });
  const [createErr, setCreateErr] = useState("");

  const load = async () => {
    setLoading(true);
    try { const [f, e] = await Promise.all([api.getFlags(), api.getEnvironments()]); setFlags(f); setEnvs(e); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {                       // Esc closes the dialog
    if (!showCreate) return;
    const onKey = (e) => e.key === "Escape" && setShowCreate(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showCreate]);

  const filtered = flags.filter(f => {
    if (tab === "Enabled"  && !f.is_enabled) return false;
    if (tab === "Disabled" && f.is_enabled)  return false;
    if (search && !f.key.includes(search.toLowerCase()) && !f.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const enabled  = flags.filter(f => f.is_enabled).length;
  const disabled = flags.filter(f => !f.is_enabled).length;

  const handleToggle = async (key) => {
    // flip instantly, then confirm with the server
    setFlags(fs => fs.map(f => f.key === key ? { ...f, is_enabled: !f.is_enabled } : f));
    try { await api.toggleFlag(key); }
    catch (e) { toast("Couldn't switch the flag. Try again.", "error"); await load(); }
  };

  const handleDelete = async (key) => {
    if (!window.confirm(`Delete flag "${key}"?`)) return;
    setDeleting(key);
    try { await api.deleteFlag(key); await load(); }
    catch (e) { console.error(e); }
    finally { setDeleting(null); }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreateErr("");
    try {
      let val = newFlag.default_value;
      if (newFlag.type === "boolean") val = val === "true" || val === true;
      if (newFlag.type === "number")  val = Number(val);
      if (newFlag.type === "json")    { try { val = JSON.parse(val); } catch { setCreateErr("Invalid JSON value"); return; } }
      await api.createFlag({ ...newFlag, default_value: val });
      setShowCreate(false);
      setNewFlag({ key: "", name: "", type: "boolean", default_value: false, is_enabled: true, description: "", owner_team: "" });
      await load();
    } catch (err) {
      setCreateErr(err.message || "Failed to create flag");
    }
  };

  const thStyle = { padding: "12px 16px", fontSize: 12, fontWeight: 700, textAlign: "left", color: "#fff", letterSpacing: "0.05em", textTransform: "uppercase" };
  const tdStyle = { padding: "14px 16px", fontSize: 13, borderBottom: "1px solid var(--border)" };
  const inp = { width: "100%", boxSizing: "border-box", padding: "9px 12px", fontSize: 13, background: "var(--bg-card2)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", color: "var(--text)", fontFamily: "var(--font)", outline: "none" };

  // "35% in Production" for each active percentage rollout, or a dash.
  const rolloutLabel = (f) => {
    const rs = (f.targeting_rules || []).filter(r => r.rule_type === "percentage_rollout" && r.is_active);
    if (rs.length === 0) return <span className="muted">—</span>;
    return rs.map(r => <div key={r.id} className="small"><strong>{r.rule_value?.percentage ?? 0}%</strong> <span className="muted">{envs.find(e => e.id === r.environment_id)?.name || ""}</span></div>);
  };
  const counts = { All: flags.length, Enabled: enabled, Disabled: disabled };

  return (
    <div className="page">

      <div className="page-head">
        <div>
          <h1>Feature Flags</h1>
          <p>Switch features on or off, and open a flag to set up a gradual rollout.</p>
        </div>
        <button className="btn-accent" onClick={() => setShowCreate(true)}><Plus size={15} /> Create flag</button>
      </div>

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
        <div className="chips" role="tablist">
          {["All", "Enabled", "Disabled"].map(t => (
            <button key={t} role="tab" aria-selected={tab === t} className={`chip ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>
              {t} <span>{counts[t]}</span>
            </button>
          ))}
        </div>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search flags…" aria-label="Search flags" className="search-box" />
      </div>

      <div className="card" style={{ overflow: "hidden" }}>
        {loading ? (
          <div className="center-note" style={{ minHeight: 160 }}><RefreshCw size={18} className="spin" /> Loading flags…</div>
        ) : filtered.length === 0 ? (
          <div className="center-note" style={{ minHeight: 160 }}>{flags.length === 0 ? "No flags yet. Create your first one." : "No flags match your search."}</div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table className="flag-table">
              <thead>
                <tr><th>Flag</th><th>Type</th><th className="hide-sm">Rollout</th><th className="hide-sm">Owner</th><th>On / off</th><th aria-label="Actions" /></tr>
              </thead>
              <tbody>
                {filtered.map(f => (
                  <tr key={f.id}>
                    <td>
                      <Link to={`/flags/${f.key}`} className="flag-name">
                        {f.name}
                        <div className="code" style={{ marginTop: 3, display: "block", width: "fit-content", fontWeight: 400 }}>{f.key}</div>
                      </Link>
                    </td>
                    <td>
                      <span style={{ background: TYPE_COLORS[f.type]?.bg || "rgba(148,163,184,0.15)", color: TYPE_COLORS[f.type]?.color || "#94a3b8", padding: "3px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600 }}>{f.type}</span>
                    </td>
                    <td className="hide-sm">{rolloutLabel(f)}</td>
                    <td className="hide-sm" style={{ color: "var(--text-muted)" }}>{f.owner_team}</td>
                    <td>
                      <button className={`switch ${f.is_enabled ? "on" : ""}`} role="switch" aria-checked={f.is_enabled}
                        aria-label={`${f.is_enabled ? "Turn off" : "Turn on"} ${f.key}`} onClick={() => handleToggle(f.key)}>
                        <span />
                      </button>
                    </td>
                    <td style={{ textAlign: "right" }}>
                      <button className="icon-btn danger" onClick={() => handleDelete(f.key)} disabled={deleting === f.key} aria-label={`Delete ${f.key}`}><Trash2 size={15} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Flag Modal */}
      {showCreate && (
        <div role="dialog" aria-modal="true" aria-label="Create feature flag" onClick={e => e.target === e.currentTarget && setShowCreate(false)} style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 12 }}>
          <div className="card" style={{ width: "min(520px, 100%)", padding: 28, maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginBottom: 20 }}>Create Feature Flag</div>
            {createErr && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--red)", borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 14 }}>{createErr}</div>}
            <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Flag Key *</label>
                  <input style={inp} value={newFlag.key} onChange={e => setNewFlag(f => ({ ...f, key: e.target.value.toLowerCase().replace(/\s/g,"_") }))} required placeholder="my_flag_key" />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Name *</label>
                  <input style={inp} value={newFlag.name} onChange={e => setNewFlag(f => ({ ...f, name: e.target.value }))} required placeholder="My Feature Flag" />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Type</label>
                  <select style={{ ...inp, cursor: "pointer" }} value={newFlag.type} onChange={e => setNewFlag(f => ({ ...f, type: e.target.value }))}>
                    {["boolean","string","number","json"].map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Owner Team</label>
                  <input style={inp} value={newFlag.owner_team} onChange={e => setNewFlag(f => ({ ...f, owner_team: e.target.value }))} placeholder="Core Platform" />
                </div>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Default Value</label>
                {newFlag.type === "boolean" ? (
                  <select style={{ ...inp, cursor: "pointer" }} value={String(newFlag.default_value)} onChange={e => setNewFlag(f => ({ ...f, default_value: e.target.value === "true" }))}>
                    <option value="false">false</option>
                    <option value="true">true</option>
                  </select>
                ) : (
                  <input style={inp} value={newFlag.default_value} onChange={e => setNewFlag(f => ({ ...f, default_value: e.target.value }))} placeholder={newFlag.type === "json" ? '{"key":"value"}' : "value"} />
                )}
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Description</label>
                <textarea style={{ ...inp, minHeight: 72, resize: "vertical" }} value={newFlag.description} onChange={e => setNewFlag(f => ({ ...f, description: e.target.value }))} placeholder="Optional description..." />
              </div>
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end", marginTop: 4 }}>
                <button type="button" onClick={() => setShowCreate(false)} className="btn-ghost">Cancel</button>
                <button type="submit" style={{ background: "var(--accent)", color: "#fff", border: "none", borderRadius: "var(--radius-sm)", padding: "9px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "var(--font)" }}>Create Flag</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
