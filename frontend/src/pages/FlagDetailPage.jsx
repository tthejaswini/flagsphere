import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Loader2, Plus, X, Save, Flag, Zap, ToggleRight, Users, Globe, FileText, CalendarPlus, Pencil, Target, Percent, ArrowLeft, Check } from "lucide-react";
import { formatDateTime as fmt } from "../lib";
import { api } from "../api";

function InfoCard({ icon, label, value, valueStyle = {} }) {
  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 10, padding: "16px 18px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ display: "inline-flex", color: "var(--accent)" }}>{icon}</span>
        <span style={{ fontSize: 11, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</span>
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, color: "var(--text)", ...valueStyle }}>{value}</div>
    </div>
  );
}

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
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "24px", marginTop: 20 }}>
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
    } catch { alert("Failed to save rollout"); }
    finally { setSaving(false); }
  };

  // Color: green when 100%, yellow when mid, accent otherwise
  const trackColor = pct === 100 ? "var(--green)" : pct >= 50 ? "#f59e0b" : "var(--accent)";

  return (
    <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "24px", marginTop: 16 }}>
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
export default function FlagDetailPage({ activeEnv }) {
  const { key }  = useParams();
  const navigate = useNavigate();
  const [flag, setFlag]       = useState(null);
  const [envs, setEnvs]       = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [f, e] = await Promise.all([api.getFlag(key), api.getEnvironments()]);
      setFlag(f); setEnvs(e);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { setFlag(null); load(); }, [key]);

  const handleToggle = async () => {
    setFlag(f => ({ ...f, is_enabled: !f.is_enabled }));
    try { await api.toggleFlag(key); }
    catch { alert("Failed to toggle flag"); load(); }
  };

  if (!flag) return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 300, color: "var(--text-muted)" }}>
      <Loader2 size={20} style={{ marginRight: 8 }} className="spin" /> Loading flag…
    </div>
  );

  const envObj = envs.find(e => e.key === activeEnv);

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1100, margin: "0 auto" }} className="page-narrow">

      {/* Header card */}
      <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "20px 22px", marginBottom: 20 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <button onClick={() => navigate("/flags")} style={{ display: "flex", alignItems: "center", gap: 6, background: "var(--accent-dim)", color: "var(--accent)", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" }}>
              <ArrowLeft size={14} /> Back
            </button>
            <div>
              <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text)" }}>{flag.name || flag.key}</div>
              <div className="code" style={{ marginTop: 6, display: "inline-block" }}>{flag.key}</div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{
              background: flag.is_enabled ? "var(--green-bg)" : "var(--red-bg)",
              color: flag.is_enabled ? "var(--green)" : "var(--red)",
              border: `1px solid ${flag.is_enabled ? "var(--green-border)" : "var(--red-border)"}`,
              borderRadius: 8, padding: "6px 14px", fontSize: 13, fontWeight: 700,
            }}>
              {flag.is_enabled ? "Enabled" : "Disabled"}
            </span>
            <button onClick={handleToggle} style={{ background: "var(--bg-card2)", border: "1px solid var(--border)", borderRadius: 8, padding: "6px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer", color: "var(--text-muted)", fontFamily: "inherit" }}>
              Toggle
            </button>
          </div>
        </div>
      </div>

      {/* Info cards row 1 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 14 }}>
        <InfoCard icon={<Flag size={16} />} label="Flag Key"  value={flag.key} valueStyle={{ fontFamily: "monospace", color: "var(--accent)" }} />
        <InfoCard icon={<Zap size={16} />} label="Type"      value={flag.type ? flag.type.charAt(0).toUpperCase() + flag.type.slice(1) : "Boolean"} />
        <InfoCard icon={<ToggleRight size={16} />} label="Status"    value={
          <span style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: 32, height: 18, borderRadius: 20, background: flag.is_enabled ? "var(--accent)" : "var(--bg-card2)", border: "1px solid var(--border)", position: "relative", cursor: "pointer" }} onClick={handleToggle}>
              <div style={{ position: "absolute", top: 2, left: flag.is_enabled ? 15 : 2, width: 12, height: 12, background: "#fff", borderRadius: "50%", transition: "left 0.2s", boxShadow: "0 1px 3px rgba(0,0,0,0.3)" }} />
            </div>
            {flag.is_enabled ? "Enabled" : "Disabled"}
          </span>
        } />
      </div>

      {/* Info cards row 2 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 14 }}>
        <InfoCard icon={<Users size={16} />} label="Owner Team"  value={flag.owner_team || "—"} />
        <InfoCard icon={<Globe size={16} />} label="Environment" value={activeEnv.charAt(0).toUpperCase() + activeEnv.slice(1)} />
        <InfoCard icon={<FileText size={16} />} label="Description" value={flag.description || "No description."} valueStyle={{ fontSize: 13, fontWeight: 400, color: "var(--text-muted)" }} />
      </div>

      {/* Info cards row 3 */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14 }}>
        <InfoCard icon={<CalendarPlus size={16} />} label="Created"      value={fmt(flag.created_at)} />
        <InfoCard icon={<Pencil size={16} />} label="Last Updated" value={fmt(flag.updated_at)} />
      </div>

      <TargetingRules flag={flag} envObj={envObj} onRefresh={load} />
      <PercentageRollout flag={flag} activeEnv={activeEnv} envObj={envObj} onRefresh={load} />
    </div>
  );
}
