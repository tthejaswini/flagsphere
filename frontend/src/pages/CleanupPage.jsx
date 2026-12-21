import React, { useState, useEffect } from "react";
import { Trash2, AlertTriangle, CheckCircle, ShieldAlert } from "lucide-react";
import { api } from "../api";

export default function CleanupPage() {
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchSuggestions = async () => {
    setLoading(true);
    try {
      const res = await api.getCleanupSuggestions();
      setSuggestions(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const handleMarkReviewed = async (flagId) => {
    try {
      await api.markReviewed(flagId);
      fetchSuggestions();
    } catch (e) {
      alert("Failed to mark as reviewed");
    }
  };

  return (
    <div style={{ padding: "28px" }}>
      <div style={{ marginBottom: "24px" }}>
        <h2 style={{ fontSize: "1.6rem", fontWeight: 800 }}>Technical Debt & Stale Flag Cleanup Tooling</h2>
        <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
          Automated scanner surfacing feature flags that are candidates for permanent code incorporation or safe deletion
        </p>
      </div>

      <div className="glass-panel" style={{ padding: "20px", marginBottom: "24px", display: "flex", alignItems: "center", gap: "16px", borderLeft: "4px solid var(--color-amber)" }}>
        <ShieldAlert size={28} color="var(--color-amber)" />
        <div>
          <h4 style={{ fontSize: "1rem", fontWeight: 700, color: "var(--color-amber)" }}>Technical Debt Prevention Policy</h4>
          <p style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
            Flags left active at 100% rollout or fully disabled for over 30 days should be removed from application code to preserve codebase health.
          </p>
        </div>
      </div>

      <div className="glass-panel" style={{ overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>Scanning codebase for stale feature flags...</div>
        ) : suggestions.length === 0 ? (
          <div style={{ padding: "50px", textAlign: "center" }}>
            <CheckCircle size={40} color="var(--color-emerald)" style={{ marginBottom: "12px" }} />
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--color-emerald)" }}>Codebase is Clean!</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>No stale or obsolete feature flags detected.</p>
          </div>
        ) : (
          <table className="table-container">
            <thead>
              <tr>
                <th>FLAG KEY</th>
                <th>OWNER TEAM</th>
                <th>DEBT REASON</th>
                <th>DAYS STALE</th>
                <th>GOVERNANCE STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {suggestions.map((item) => (
                <tr key={item.flag_id}>
                  <td style={{ fontWeight: 700, color: "var(--color-cyan)" }}>{item.flag_key}</td>
                  <td>{item.owner_team}</td>
                  <td style={{ fontSize: "0.85rem", color: "#fff" }}>{item.reason}</td>
                  <td>
                    <span className="badge badge-warning">{item.days_stale} Days</span>
                  </td>
                  <td>
                    {item.is_reviewed ? (
                      <span className="badge badge-success">Reviewed</span>
                    ) : (
                      <span className="badge badge-disabled">Pending Audit</span>
                    )}
                  </td>
                  <td>
                    {!item.is_reviewed ? (
                      <button className="btn-secondary" onClick={() => handleMarkReviewed(item.flag_id)} style={{ padding: "6px 12px", fontSize: "0.78rem" }}>
                        Mark as Reviewed
                      </button>
                    ) : (
                      <span style={{ fontSize: "0.78rem", color: "var(--color-emerald)" }}>✓ Auditor Approved</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
