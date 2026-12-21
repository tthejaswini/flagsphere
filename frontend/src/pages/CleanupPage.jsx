import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, CheckCircle2, Archive } from "lucide-react";
import { api } from "../api";

export default function CleanupPage() {
  const [items, setItems] = useState(null);
  const [error, setError] = useState("");
  const load = () => api.getCleanupSuggestions().then(setItems).catch(() => setError("Couldn't load suggestions."));
  useEffect(() => { load(); }, []);

  const review = async (id) => {
    setItems(list => list.map(i => (i.flag_id === id ? { ...i, is_reviewed: true } : i)));
    try { await api.markReviewed(id); } catch { load(); }
  };

  if (error) return <div className="center-note">{error}</div>;
  if (!items) return <div className="center-note"><RefreshCw size={18} className="spin" /> Looking for stale flags…</div>;
  const pending = items.filter(i => !i.is_reviewed).length;

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Cleanup</h1>
          <p>Old flags are clutter and a risk. These have been switched off, or left unchanged, for over 30 days. Remove them from your code, then delete the flag.</p>
        </div>
      </div>
      {items.length === 0 ? (
        <section className="card-box center-note" style={{ flexDirection: "column", gap: 8, minHeight: 200 }}>
          <Archive size={24} /> Nothing to clean up. Every flag is in use.
        </section>
      ) : (
        <section className="card" style={{ overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table className="flag-table">
              <thead><tr><th>Flag</th><th>Why it's listed</th><th>Days stale</th><th>Status</th></tr></thead>
              <tbody>
                {items.map(i => (
                  <tr key={i.flag_id}>
                    <td><Link to={`/flags/${i.flag_key}`} className="flag-name">{i.name}<div className="code" style={{ display: "block", width: "fit-content", marginTop: 3, fontWeight: 400 }}>{i.flag_key}</div></Link>
                      <div className="muted small" style={{ marginTop: 4 }}>{i.owner_team}</div></td>
                    <td style={{ color: "var(--text-muted)", maxWidth: 320 }}>{i.reason}</td>
                    <td><span className="badge badge-warning">{i.days_stale} days</span></td>
                    <td>
                      {i.is_reviewed
                        ? <span className="muted" style={{ display: "inline-flex", gap: 6, alignItems: "center" }}><CheckCircle2 size={15} color="var(--green)" /> Reviewed</span>
                        : <button className="btn-ghost btn-sm" onClick={() => review(i.flag_id)}>Mark reviewed</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted small" style={{ padding: "12px 16px" }}>{pending} waiting for review.</p>
        </section>
      )}
    </div>
  );
}
