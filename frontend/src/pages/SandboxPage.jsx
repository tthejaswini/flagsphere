import React, { useState, useEffect } from "react";
import { PlayCircle, Cpu, CheckCircle2, Clock, Zap } from "lucide-react";
import { api } from "../api";

export default function SandboxPage({ activeEnv }) {
  const [flags, setFlags] = useState([]);
  const [selectedFlag, setSelectedFlag] = useState("");
  const [userId, setUserId] = useState("user_alpha_101");
  const [groups, setGroups] = useState("beta_testers, internal_team");
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function loadFlags() {
      const list = await api.getFlags(activeEnv);
      setFlags(list);
      if (list.length > 0) setSelectedFlag(list[0].key);
    }
    loadFlags();
  }, [activeEnv]);

  const handleEvaluate = async () => {
    if (!selectedFlag) return;
    setLoading(true);
    const parsedGroups = groups.split(",").map(g => g.trim()).filter(Boolean);
    try {
      const res = await api.evaluate(selectedFlag, activeEnv, userId, parsedGroups);
      setResult(res);
    } catch (e) {
      alert("Evaluation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "28px" }}>
      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Live Evaluation Sandbox & Resolution Tracer</h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Simulate rule evaluation resolution paths, measure execution latency, and verify user targeting in real-time
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
        {/* Input Panel */}
        <div className="glass-panel" style={{ padding: "24px" }}>
          <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "18px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Cpu color="var(--color-cyan)" size={20} /> Evaluation Input Context
          </h3>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)" }}>Target Feature Flag</label>
              <select 
                value={selectedFlag}
                onChange={(e) => setSelectedFlag(e.target.value)}
                style={{ width: "100%", background: "#1e293b", border: "1px solid var(--border-glass)", color: "#fff", padding: "10px", borderRadius: "8px", marginTop: "4px" }}
              >
                {flags.map(f => <option key={f.key} value={f.key}>{f.key} ({f.name})</option>)}
              </select>
            </div>

            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)" }}>Simulated User ID</label>
              <input 
                type="text" 
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="e.g. user_101"
                style={{ width: "100%", background: "#1e293b", border: "1px solid var(--border-glass)", color: "#fff", padding: "10px", borderRadius: "8px", marginTop: "4px" }}
              />
            </div>

            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)" }}>Simulated User Groups (Comma Separated)</label>
              <input 
                type="text" 
                value={groups}
                onChange={(e) => setGroups(e.target.value)}
                placeholder="e.g. beta_testers, internal_team"
                style={{ width: "100%", background: "#1e293b", border: "1px solid var(--border-glass)", color: "#fff", padding: "10px", borderRadius: "8px", marginTop: "4px" }}
              />
            </div>

            <div>
              <label style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)" }}>Active Environment</label>
              <input 
                type="text" 
                disabled 
                value={activeEnv}
                style={{ width: "100%", background: "rgba(0,0,0,0.3)", border: "1px solid var(--border-glass)", color: "var(--color-cyan)", padding: "10px", borderRadius: "8px", marginTop: "4px", fontWeight: 700 }}
              />
            </div>

            <button className="btn-primary" onClick={handleEvaluate} disabled={loading} style={{ marginTop: "8px" }}>
              <PlayCircle size={18} />
              <span>{loading ? "Executing Evaluation Engine..." : "Execute Evaluation Engine"}</span>
            </button>
          </div>
        </div>

        {/* Trace Output Panel */}
        <div className="glass-panel" style={{ padding: "24px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, marginBottom: "18px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Zap color="var(--color-cyan)" size={20} /> Resolution Trace Output
            </h3>

            {result ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div style={{ background: "rgba(0, 242, 254, 0.08)", border: "1px solid rgba(0, 242, 254, 0.25)", padding: "16px", borderRadius: "12px" }}>
                  <div style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginBottom: "4px" }}>EVALUATED FLAG VALUE</div>
                  <div style={{ fontSize: "1.6rem", fontWeight: 800, color: result.value ? "var(--color-emerald)" : "var(--color-rose)" }}>
                    {JSON.stringify(result.value)}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-glass)", paddingBottom: "8px" }}>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Decision Reason:</span>
                    <span className="badge badge-cyan">{result.reason}</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-glass)", paddingBottom: "8px" }}>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Execution Latency:</span>
                    <span style={{ fontWeight: 700, color: "#fff" }}>{result.eval_time_ms} ms</span>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid var(--border-glass)", paddingBottom: "8px" }}>
                    <span style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>Redis Cache Hit:</span>
                    <span style={{ fontWeight: 700, color: result.cached ? "var(--color-cyan)" : "var(--text-muted)" }}>
                      {result.cached ? "True (Sub-ms Cache)" : "False (Engine Computation)"}
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
                Click 'Execute Evaluation Engine' to trace resolution logic.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
