import React from "react";
import { X, FileCode } from "lucide-react";

export default function DiffModal({ auditEntry, onClose }) {
  if (!auditEntry) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="glass-panel" 
        onClick={(e) => e.stopPropagation()} 
        style={{
          width: "600px",
          maxWidth: "90%",
          padding: "24px",
          borderRadius: "18px",
          background: "#0f172a",
          border: "1px solid var(--border-glass-accent)"
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <FileCode color="var(--color-cyan)" size={20} />
            <h3 style={{ fontSize: "1.1rem", fontWeight: 700 }}>Audit State Diff — {auditEntry.action}</h3>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}>
            <X size={20} />
          </button>
        </div>

        <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "14px" }}>
          Flag: <span style={{ color: "#38bdf8", fontWeight: 700 }}>{auditEntry.flag_key}</span> | Actor: <span style={{ color: "#fff" }}>{auditEntry.actor}</span> | Time: {new Date(auditEntry.timestamp).toLocaleString()}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
          <div>
            <h4 style={{ fontSize: "0.8rem", color: "#f87171", marginBottom: "6px" }}>BEFORE STATE</h4>
            <pre style={{
              background: "rgba(239, 68, 68, 0.08)",
              border: "1px solid rgba(239, 68, 68, 0.2)",
              padding: "12px",
              borderRadius: "8px",
              fontSize: "0.78rem",
              fontFamily: "var(--font-code)",
              color: "#fca5a5",
              maxHeight: "240px",
              overflow: "auto"
            }}>
              {auditEntry.before_state ? JSON.stringify(auditEntry.before_state, null, 2) : "None (New Creation)"}
            </pre>
          </div>

          <div>
            <h4 style={{ fontSize: "0.8rem", color: "#34d399", marginBottom: "6px" }}>AFTER STATE</h4>
            <pre style={{
              background: "rgba(16, 185, 129, 0.08)",
              border: "1px solid rgba(16, 185, 129, 0.2)",
              padding: "12px",
              borderRadius: "8px",
              fontSize: "0.78rem",
              fontFamily: "var(--font-code)",
              color: "#6ee7b7",
              maxHeight: "240px",
              overflow: "auto"
            }}>
              {auditEntry.after_state ? JSON.stringify(auditEntry.after_state, null, 2) : "None (Deleted)"}
            </pre>
          </div>
        </div>

        <div style={{ textAlign: "right", marginTop: "20px" }}>
          <button className="btn-secondary" onClick={onClose}>Close Diff</button>
        </div>
      </div>
    </div>
  );
}
