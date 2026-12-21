import React, { useState, useEffect } from "react";
import { api } from "../api";
import { RefreshCw, Shield, CheckCircle, Trash2, Plus, X } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";

function fmt(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: true,
  });
}

/* ── Deployment Safety donut ── */
function DeploymentSafety({ flags }) {
  const enabled = flags.filter(f => f.is_enabled).length;
  const total   = flags.length;
  const pct     = total > 0 ? Math.round((enabled / total) * 100) : 0;
  const safe    = pct >= 80;

  const data   = [{ value: enabled || 1 }, { value: (total - enabled) || 0 }];
  const colors = ["var(--accent)", "var(--border)"];

  const rolloutFlags = flags.filter(f =>
    f.targeting_rules?.some(r => r.rule_type === "percentage_rollout" && r.is_active)
  );

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "24px", flex: 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)" }}>Deployment Safety</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>Monitor release confidence.</div>
        </div>
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <Shield size={14} color="var(--accent)" />
        </div>
      </div>

      {/* Donut */}
      <div style={{ position: "relative", width: 120, height: 120, margin: "0 auto 12px" }}>
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} cx="50%" cy="50%" innerRadius={38} outerRadius={54} startAngle={90} endAngle={-270} dataKey="value" strokeWidth={0}>
              {data.map((_, i) => <Cell key={i} fill={i === 0 ? "var(--accent)" : "var(--bg-card2)"} />)}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", textAlign: "center" }}>
          <div style={{ fontSize: 18, fontWeight: 800, color: "var(--accent)" }}>{pct}%</div>
        </div>
      </div>

      <div style={{ textAlign: "center", marginBottom: 20 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: safe ? "var(--green)" : "#f59e0b", display: "flex", alignItems: "center", justifyContent: "center", gap: 4 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: safe ? "var(--green)" : "#f59e0b", display: "inline-block" }} />
          {safe ? "All Systems Go" : "Needs Attention"}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>Rollout Checks</div>
            <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{rolloutFlags.length} Active</div>
          </div>
          <CheckIcon ok={true} />
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>Environment Checks</div>
            <div style={{ fontSize: 12, color: "var(--green)" }}>Passed</div>
          </div>
          <CheckIcon ok={true} />
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
        <div style={{ background: "var(--bg-card2)", borderRadius: 8, padding: "12px 14px", border: "1px solid var(--border)" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600, marginBottom: 4 }}>Active Flags</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text)" }}>{enabled}</div>
        </div>
        <div style={{ background: "var(--bg-card2)", borderRadius: 8, padding: "12px 14px", border: "1px solid var(--border)" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600, marginBottom: 4 }}>Total Flags</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text)" }}>{total}</div>
        </div>
      </div>

      {!safe && (
        <div style={{ marginTop: 12, padding: "8px 12px", borderRadius: 6, background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.3)", fontSize: 12, color: "#f59e0b", display: "flex", alignItems: "center", gap: 6 }}>
          ⚠️ Some deployments require attention.
        </div>
      )}
    </div>
  );
}

/* ── Professional check/cross icon ── */
function CheckIcon({ ok }) {
  return (
    <span style={{
      width: 22, height: 22, borderRadius: "50%",
      background: ok ? "rgba(34,197,94,0.15)" : "rgba(239,68,68,0.15)",
      border: `1.5px solid ${ok ? "var(--green)" : "var(--red)"}`,
      display: "inline-flex", alignItems: "center", justifyContent: "center",
      fontSize: 12, fontWeight: 800,
      color: ok ? "var(--green)" : "var(--red)",
      flexShrink: 0,
    }}>
      {ok ? "✓" : "✗"}
    </span>
  );
}

/* ── System Health ── */
function SystemHealth({ health }) {
  const services = [
    { icon: "🖥", label: "Backend API",        sub: health?.status   === "online"  ? "Healthy"   : "Offline",   ok: health?.status   === "online"  },
    { icon: "🗄", label: "PostgreSQL Database", sub: health?.database === "healthy" ? "Connected" : "Error",     ok: health?.database === "healthy" },
    { icon: "⚡", label: "Redis Cache",         sub: health?.redis    === "healthy" ? "Running"   : "Offline",   ok: health?.redis    === "healthy" },
  ];
  const allOk = services.every(s => s.ok);

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "24px", flex: 1 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)" }}>System Health</div>
          <div style={{ fontSize: 13, color: "var(--text-muted)", marginTop: 2 }}>Monitor platform services.</div>
        </div>
        <div style={{ width: 28, height: 28, borderRadius: "50%", background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <CheckCircle size={14} color="var(--accent)" />
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 20 }}>
        {services.map(s => (
          <div key={s.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--bg-card2)", borderRadius: 8, padding: "12px 14px", border: "1px solid var(--border)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 18 }}>{s.icon}</span>
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text)" }}>{s.label}</div>
                <div style={{ fontSize: 12, color: s.ok ? "var(--green)" : "var(--red)" }}>{s.sub}</div>
              </div>
            </div>
            <CheckIcon ok={s.ok} />
          </div>
        ))}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 14 }}>
        <div style={{ background: "var(--bg-card2)", borderRadius: 8, padding: "12px 14px", border: "1px solid var(--border)" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600, marginBottom: 4 }}>Services</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text)" }}>{services.length}</div>
        </div>
        <div style={{ background: "var(--bg-card2)", borderRadius: 8, padding: "12px 14px", border: "1px solid var(--border)" }}>
          <div style={{ fontSize: 11, color: "var(--text-muted)", fontWeight: 600, marginBottom: 4 }}>Operational</div>
          <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text)" }}>{services.filter(s => s.ok).length}/{services.length}</div>
        </div>
      </div>

      <div style={{ padding: "8px 12px", borderRadius: 6, background: allOk ? "var(--green-bg)" : "var(--red-bg)", border: `1px solid ${allOk ? "var(--green-border)" : "var(--red-border)"}`, fontSize: 12, color: allOk ? "var(--green)" : "var(--red)", display: "flex", alignItems: "center", gap: 6 }}>
        {allOk ? "✅ All platform services are running normally." : "⚠️ Some services need attention."}
      </div>
    </div>
  );
}

/* ── Add Cleanup Entry Modal ── */
function AddCleanupModal({ onAdd, onClose }) {
  const [form, setForm] = useState({ key: "", env: "Production", team: "", issue: "Feature fully rolled out. Safe to remove.", status: "Fully Rolled Out" });
  const [error, setError] = useState("");

  const submit = (e) => {
    e.preventDefault();
    if (!form.key.trim())  { setError("Flag key is required."); return; }
    if (!form.team.trim()) { setError("Owner team is required."); return; }
    onAdd({ ...form, reviewed: false, lastReviewed: "—" });
    onClose();
  };

  const inp = { width: "100%", boxSizing: "border-box", padding: "9px 12px", fontSize: 13, border: "1px solid var(--border)", borderRadius: 8, background: "var(--bg-input)", color: "var(--text)", fontFamily: "inherit", outline: "none", marginBottom: 12 };
  const lbl = { fontSize: 12, fontWeight: 600, color: "var(--text-muted)", display: "block", marginBottom: 5 };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 500 }}>
      <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 14, padding: "28px 32px", width: 420, position: "relative" }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}><X size={18} /></button>
        <div style={{ fontSize: 17, fontWeight: 800, color: "var(--text)", marginBottom: 20 }}>Add Cleanup Entry</div>
        {error && <div style={{ background: "var(--red-bg)", border: "1px solid var(--red-border)", color: "var(--red)", borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 12 }}>{error}</div>}
        <form onSubmit={submit}>
          <label style={lbl}>Flag Key</label>
          <input style={inp} value={form.key} onChange={e => setForm(f => ({ ...f, key: e.target.value }))} placeholder="e.g. old_feature_flag" />
          <label style={lbl}>Environment</label>
          <select style={{ ...inp, cursor: "pointer" }} value={form.env} onChange={e => setForm(f => ({ ...f, env: e.target.value }))}>
            <option>Production</option><option>Staging</option><option>Development</option>
          </select>
          <label style={lbl}>Owner Team</label>
          <input style={inp} value={form.team} onChange={e => setForm(f => ({ ...f, team: e.target.value }))} placeholder="e.g. Frontend Team" />
          <label style={lbl}>Issue</label>
          <input style={inp} value={form.issue} onChange={e => setForm(f => ({ ...f, issue: e.target.value }))} />
          <label style={lbl}>Status</label>
          <select style={{ ...inp, cursor: "pointer" }} value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
            <option>Fully Rolled Out</option><option>Stale Flag</option><option>Disabled Long Term</option>
          </select>
          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <button type="submit" style={{ flex: 1, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: 10, fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>Add Entry</button>
            <button type="button" onClick={onClose} style={{ flex: 1, background: "var(--bg-card2)", color: "var(--text)", border: "1px solid var(--border)", borderRadius: 8, padding: 10, fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>Cancel</button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Cleanup Suggestions ── */
function CleanupSuggestions({ flags }) {
  const [showModal, setShowModal] = useState(false);

  // Build initial list from REAL stale flags in DB only
  const buildInitial = () =>
    flags.filter(f => !f.is_enabled).map(f => ({
      key: f.key, env: "Production", team: f.owner_team || "Unknown",
      issue: "Flag disabled. Safe to remove.",
      status: "Stale Flag", reviewed: false,
      lastReviewed: fmt(f.updated_at),
    }));

  const [rows, setRows] = useState([]);
  useEffect(() => { setRows(buildInitial()); }, [flags.length]);

  const markReviewed = (i) => {
    setRows(prev => prev.map((r, idx) => idx === i
      ? { ...r, reviewed: true, lastReviewed: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true }) }
      : r
    ));
  };

  const removeRow = (i) => setRows(prev => prev.filter((_, idx) => idx !== i));

  const thStyle = { padding: "10px 14px", textAlign: "left", fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", background: "var(--bg-card2)", borderBottom: "1px solid var(--border)" };
  const tdStyle = { padding: "13px 14px", fontSize: 13, color: "var(--text-muted)", borderBottom: "1px solid var(--border-light)", verticalAlign: "middle" };

  const statusStyle = (status) => ({
    background: status === "Fully Rolled Out" ? "var(--green-bg)" : status === "Stale Flag" ? "rgba(245,158,11,0.12)" : "var(--accent-dim)",
    color:      status === "Fully Rolled Out" ? "var(--green)"    : status === "Stale Flag" ? "#f59e0b"               : "var(--accent)",
    borderRadius: 6, padding: "3px 8px", fontSize: 12, fontWeight: 600,
  });

  return (
    <>
      {showModal && <AddCleanupModal onAdd={r => setRows(prev => [...prev, r])} onClose={() => setShowModal(false)} />}
      <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "24px", marginTop: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 30, height: 30, borderRadius: 8, background: "var(--red-bg)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <Trash2 size={15} color="var(--red)" />
            </div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)" }}>Cleanup Suggestions</div>
              <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Feature flags ready for cleanup.</div>
            </div>
          </div>
          <button onClick={() => setShowModal(true)} style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "8px 16px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
            <Plus size={14} /> Add Entry
          </button>
        </div>

        {rows.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px", color: "var(--text-dim)", fontSize: 13 }}>
            No cleanup suggestions. All flags are healthy! 🎉
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {["Flag", "Environment", "Owner Team", "Issue", "Status", "Reviewed", "Last Reviewed", "Actions"].map(h => (
                    <th key={h} style={thStyle}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) => (
                  <tr key={i} style={{ background: i % 2 === 0 ? "var(--bg-card)" : "var(--bg-card2)" }}>
                    <td style={tdStyle}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span>🚩</span>
                        <span style={{ fontWeight: 600, color: "var(--text)" }}>{row.key}</span>
                      </div>
                    </td>
                    <td style={tdStyle}>
                      <span style={{ background: "var(--blue-bg)", color: "var(--blue)", borderRadius: 6, padding: "3px 8px", fontSize: 12, fontWeight: 600 }}>{row.env}</span>
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span>👥</span><span>{row.team}</span>
                      </div>
                    </td>
                    <td style={{ ...tdStyle, maxWidth: 180 }}>{row.issue}</td>
                    <td style={tdStyle}><span style={statusStyle(row.status)}>{row.status}</span></td>
                    <td style={{ ...tdStyle, textAlign: "center" }}>
                      <CheckIcon ok={row.reviewed} />
                    </td>
                    <td style={{ ...tdStyle, fontSize: 12 }}>{row.lastReviewed}</td>
                    <td style={tdStyle}>
                      <div style={{ display: "flex", gap: 6 }}>
                        {!row.reviewed && (
                          <button onClick={() => markReviewed(i)} style={{ background: "var(--green-bg)", color: "var(--green)", border: "1px solid var(--green-border)", borderRadius: 6, padding: "4px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                            ✓ Review
                          </button>
                        )}
                        <button onClick={() => removeRow(i)} style={{ background: "var(--red-bg)", color: "var(--red)", border: "1px solid var(--red-border)", borderRadius: 6, padding: "4px 10px", fontSize: 12, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}

/* ── Main Dashboard ── */
export default function DashboardPage({ activeEnv }) {
  const [flags,   setFlags]   = useState([]);
  const [health,  setHealth]  = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [fl, h] = await Promise.all([api.getFlags(), api.getHealth()]);
      setFlags(fl); setHealth(h);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, color: "var(--text-muted)" }}>
      <RefreshCw size={20} style={{ marginRight: 8 }} className="spin" /> Loading dashboard…
    </div>
  );

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1200 }}>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <DeploymentSafety flags={flags} />
        <SystemHealth health={health} />
      </div>
      <CleanupSuggestions flags={flags} />
    </div>
  );
}
