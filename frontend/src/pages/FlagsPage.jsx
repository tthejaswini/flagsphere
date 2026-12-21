import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { RefreshCw, Plus, Pencil, Trash2, Flag } from "lucide-react";
import { api } from "../api";

const TYPE_COLORS = {
  boolean: { bg: "rgba(59,130,246,0.15)", color: "var(--blue)" },
  string:  { bg: "rgba(139,92,246,0.15)", color: "var(--purple)" },
  number:  { bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
  json:    { bg: "rgba(245,158,11,0.15)", color: "#f59e0b" },
};

export default function FlagsPage({ activeEnv }) {
  const navigate = useNavigate();
  const [flags,   setFlags]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab,     setTab]     = useState("All");   // All | Enabled | Disabled
  const [search,  setSearch]  = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [deleting,   setDeleting]   = useState(null);
  const [newFlag, setNewFlag] = useState({ key: "", name: "", type: "boolean", default_value: false, is_enabled: true, description: "", owner_team: "" });
  const [createErr, setCreateErr] = useState("");

  const load = async () => {
    setLoading(true);
    try { setFlags(await api.getFlags()); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const filtered = flags.filter(f => {
    if (tab === "Enabled"  && !f.is_enabled) return false;
    if (tab === "Disabled" && f.is_enabled)  return false;
    if (search && !f.key.includes(search.toLowerCase()) && !f.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const enabled  = flags.filter(f => f.is_enabled).length;
  const disabled = flags.filter(f => !f.is_enabled).length;

  const handleToggle = async (key) => {
    try { await api.toggleFlag(key); await load(); }
    catch (e) { console.error(e); }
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

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1200 }}>

      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "rgba(99,102,241,0.15)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Flag size={22} color="var(--accent)" />
          </div>
          <div>
            <div className="page-title">Feature Flags</div>
            <div className="page-subtitle">Manage feature flags, rollout strategies and feature releases.</div>
          </div>
        </div>
        <button onClick={() => setShowCreate(true)} style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent)", color: "#000", border: "none", borderRadius: "var(--radius-sm)", padding: "9px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "var(--font)" }}>
          <Plus size={15} /> Create Flag
        </button>
      </div>

      {/* Welcome banner */}
      <div style={{ background: "linear-gradient(135deg, var(--accent), var(--purple))", borderRadius: "var(--radius)", padding: "20px 24px", marginBottom: 24 }}>
        <div style={{ fontSize: 20, fontWeight: 800, color: "#fff", marginBottom: 4 }}>Welcome Back 👋</div>
        <div style={{ fontSize: 13, color: "rgba(255,255,255,0.75)" }}>Manage and monitor feature flags across Development, Staging and Production environments.</div>
      </div>

      {/* Stats cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Total Flags",  value: flags.length, sub: "Manage all feature flags", color: "var(--accent)", border: "var(--accent)" },
          { label: "Enabled",      value: enabled,       sub: "Currently active",          color: "var(--green)", border: "var(--green)" },
          { label: "Disabled",     value: disabled,      sub: "Currently inactive",         color: "var(--red)", border: "var(--red)" },
        ].map(s => (
          <div key={s.label} className="card" style={{ padding: "18px 22px", borderLeft: `4px solid ${s.border}` }}>
            <div style={{ fontSize: 11, color: "var(--text-dim)", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 6 }}>{s.label}</div>
            <div style={{ fontSize: 32, fontWeight: 800, color: s.color, marginBottom: 4 }}>{s.value}</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* Filter + Search bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {["All","Enabled","Disabled"].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              display: "flex", alignItems: "center", gap: 6,
              background: tab === t ? "var(--accent)" : "var(--bg-card)",
              color: tab === t ? "#000" : "var(--text-muted)",
              border: `1px solid ${tab === t ? "var(--accent)" : "var(--border)"}`,
              borderRadius: 20, padding: "7px 16px", fontSize: 13, fontWeight: 600,
              cursor: "pointer", fontFamily: "var(--font)",
            }}>
              {t === "All" ? <Flag size={13} /> : t === "Enabled" ? "✅" : "⭕"} {t}
            </button>
          ))}
        </div>
        <input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search feature flags..."
          style={{ ...inp, width: 240, padding: "8px 14px" }} />
      </div>

      {/* Table */}
      <div className="card" style={{ overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)" }}>
            <RefreshCw size={18} className="spin" /> Loading flags…
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ background: "var(--accent)" }}>
                {["Flag ID","Flag Key","Type","Status","Owner Team","Actions"].map(h => (
                  <th key={h} style={thStyle}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={6} style={{ ...tdStyle, textAlign: "center", color: "var(--text-muted)", padding: 40 }}>No flags found.</td></tr>
              ) : filtered.map(f => (
                <tr key={f.id} style={{ cursor: "pointer" }} onMouseEnter={e => e.currentTarget.style.background = "var(--bg-card2)"} onMouseLeave={e => e.currentTarget.style.background = ""}>
                  <td style={tdStyle}><span style={{ color: "var(--text-dim)", fontFamily: "monospace" }}>#{f.id}</span></td>
                  <td style={tdStyle}>
                    <span onClick={() => navigate(`/flags/${f.key}`)}
                      style={{ fontFamily: "monospace", fontWeight: 700, color: "var(--accent)", cursor: "pointer", textDecoration: "underline" }}>
                      {f.key}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ background: TYPE_COLORS[f.type]?.bg || "rgba(148,163,184,0.15)", color: TYPE_COLORS[f.type]?.color || "#94a3b8", padding: "3px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600 }}>
                      {f.type}
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <span style={{ background: f.is_enabled ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)", color: f.is_enabled ? "var(--green)" : "var(--red)", padding: "4px 12px", borderRadius: 12, fontSize: 12, fontWeight: 700 }}>
                      {f.is_enabled ? "Enabled" : "Disabled"}
                    </span>
                  </td>
                  <td style={{ ...tdStyle, color: "var(--text-muted)" }}>{f.owner_team}</td>
                  <td style={tdStyle}>
                    <div style={{ display: "flex", gap: 8 }}>
                      <button onClick={() => navigate(`/flags/${f.key}`)} style={{ background: "none", border: "1px solid #3b82f6", borderRadius: 6, padding: "6px 8px", cursor: "pointer", color: "var(--blue)", display: "flex", alignItems: "center" }}>
                        <Pencil size={13} />
                      </button>
                      <button onClick={() => handleDelete(f.key)} disabled={deleting === f.key} style={{ background: "none", border: "1px solid #ef4444", borderRadius: 6, padding: "6px 8px", cursor: "pointer", color: "var(--red)", display: "flex", alignItems: "center" }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Create Flag Modal */}
      {showCreate && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
          <div className="card" style={{ width: 520, padding: 28, maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: "var(--text)", marginBottom: 20 }}>Create Feature Flag</div>
            {createErr && <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--red)", borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 14 }}>{createErr}</div>}
            <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Flag Key *</label>
                  <input style={inp} value={newFlag.key} onChange={e => setNewFlag(f => ({ ...f, key: e.target.value.toLowerCase().replace(/\s/g,"_") }))} required placeholder="my_flag_key" />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 4 }}>Name *</label>
                  <input style={inp} value={newFlag.name} onChange={e => setNewFlag(f => ({ ...f, name: e.target.value }))} required placeholder="My Feature Flag" />
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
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
                <button type="submit" style={{ background: "var(--accent)", color: "#000", border: "none", borderRadius: "var(--radius-sm)", padding: "9px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "var(--font)" }}>Create Flag</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
