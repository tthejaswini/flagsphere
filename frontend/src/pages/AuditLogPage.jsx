import React, { useState, useEffect, useRef } from "react";
import { RefreshCw, Search, Calendar, ChevronLeft, ChevronRight, FileText, Copy, X } from "lucide-react";
import { api, getAuditLogs } from "../api";

/* ─────────────────────────────────────────────
   Action badge config
───────────────────────────────────────────── */
const ACTION_META = {
  CREATE_FLAG:    { label: "Created", bg: "rgba(34,197,94,0.15)", color: "var(--green)", border: "rgba(34,197,94,0.4)" },
  UPDATE_FLAG:    { label: "Edited", bg: "rgba(245,158,11,0.15)", color: "#d97706", border: "rgba(245,158,11,0.4)" },
  TOGGLE_FLAG:    { label: "Switched", bg: "rgba(59,130,246,0.15)", color: "var(--blue)", border: "rgba(59,130,246,0.4)" },
  UPDATE_ROLLOUT: { label: "Rollout", bg: "rgba(139,92,246,0.15)", color: "var(--purple)", border: "rgba(139,92,246,0.4)" },
  DELETE_RULE:    { label: "Rule removed", bg: "rgba(245,158,11,0.15)", color: "#d97706", border: "rgba(245,158,11,0.4)" },
  DELETE_FLAG:    { label: "Deleted", bg: "rgba(239,68,68,0.15)", color: "var(--red)", border: "rgba(239,68,68,0.4)" },
};
const RULE_ADDED = { label: "Rule added", bg: "rgba(34,197,94,0.15)", color: "var(--green)", border: "rgba(34,197,94,0.4)" };
const FALLBACK = { label: "Other", bg: "rgba(148,163,184,0.15)", color: "#64748b", border: "rgba(148,163,184,0.3)" };
/** Look up how an action from the server is shown. */
const metaFor = (action = "") => ACTION_META[action] || (action.startsWith("ADD_RULE") ? RULE_ADDED : { ...FALLBACK, label: action.toLowerCase().replace(/_/g, " ") });
const ACTION_LABELS = ["Created", "Edited", "Switched", "Rollout", "Rule added", "Rule removed", "Deleted"];

function ActionBadge({ action }) {
  const m = metaFor(action);
  return (
    <span style={{
      background: m.bg,
      color: m.color,
      border: `1px solid ${m.border}`,
      padding: "3px 12px",
      borderRadius: 20,
      fontSize: 12,
      fontWeight: 700,
      letterSpacing: "0.03em",
      display: "inline-block",
    }}>
      {m.label}
    </span>
  );
}

/* ─────────────────────────────────────────────
   Format timestamp: '3/8/2026, 7:11:35 pm'
───────────────────────────────────────────── */
function formatTimestamp(ts) {
  if (!ts) return "—";
  const d = new Date(ts);
  const day    = d.getDate();
  const month  = d.getMonth() + 1;
  const year   = d.getFullYear();
  const hours  = d.getHours();
  const mins   = String(d.getMinutes()).padStart(2, "0");
  const secs   = String(d.getSeconds()).padStart(2, "0");
  const ampm   = hours >= 12 ? "pm" : "am";
  const h12    = hours % 12 || 12;
  return `${day}/${month}/${year}, ${h12}:${mins}:${secs} ${ampm}`;
}

/* ─────────────────────────────────────────────
   Build JSON diff object from audit entry
───────────────────────────────────────────── */
function buildDiffJson(entry) {
  return {
    previous: entry.before_state ?? null,
    new: entry.after_state ?? null,
  };
}

/* ─────────────────────────────────────────────
   Diff Modal
───────────────────────────────────────────── */
function DiffModal({ entry, onClose }) {
  const [copied, setCopied] = useState(false);
  const diffJson = buildDiffJson(entry);
  const jsonStr  = JSON.stringify(diffJson, null, 2);
  const actionLabel = metaFor(entry.action).label;

  const handleCopy = () => {
    navigator.clipboard.writeText(jsonStr).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Close on overlay click
  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) onClose();
  };

  // Close on Escape
  useEffect(() => {
    const handler = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div
      onClick={handleOverlayClick}
      style={{
        position: "fixed", inset: 0,
        background: "rgba(0,0,0,0.65)",
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 1000,
        backdropFilter: "blur(2px)",
      }}
    >
      <div style={{
        background: "var(--bg-card)", borderRadius: 12, padding: "32px 36px", width: "100%", maxWidth: 520, boxShadow: "0 25px 60px rgba(0,0,0,0.35)", color: "var(--text)",
        fontFamily: "inherit",
      }}>
        {/* Modal header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
          <h2 style={{ margin: 0, fontSize: 20, fontWeight: 700, color: "var(--text)" }}>Audit Details</h2>
          <button
            onClick={onClose}
            style={{
              background: "none", border: "none", cursor: "pointer",
              color: "var(--text-muted)", padding: 4, borderRadius: 6,
              display: "flex", alignItems: "center",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Details */}
        <div style={{
          background: "var(--bg-card2)",
          border: "1px solid #e2e8f0",
          borderRadius: 8,
          padding: "16px 18px",
          marginBottom: 20,
          display: "flex",
          flexDirection: "column",
          gap: 8,
        }}>
          <div style={{ fontSize: 14, color: "var(--text-muted)" }}>
            <span style={{ fontWeight: 600, color: "var(--text)" }}>Flag:</span>{" "}
            <code style={{ fontFamily: "monospace", background: "var(--border)", padding: "1px 6px", borderRadius: 4 }}>
              {entry.flag_key}
            </code>
          </div>
          <div style={{ fontSize: 14, color: "var(--text-muted)" }}>
            <span style={{ fontWeight: 600, color: "var(--text)" }}>Action:</span>{" "}
            {actionLabel}
          </div>
          <div style={{ fontSize: 14, color: "var(--text-muted)" }}>
            <span style={{ fontWeight: 600, color: "var(--text)" }}>Actor:</span>{" "}
            {entry.actor}
          </div>
          <div style={{ fontSize: 14, color: "var(--text-muted)" }}>
            <span style={{ fontWeight: 600, color: "var(--text)" }}>Timestamp:</span>{" "}
            {formatTimestamp(entry.timestamp)}
          </div>
        </div>

        {/* JSON Diff section */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: "var(--text-muted)", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            JSON Diff
          </div>
          <pre style={{
            background: "#1e293b",
            color: "var(--border)",
            borderRadius: 8,
            padding: "16px 18px",
            fontSize: 12.5,
            lineHeight: 1.6,
            overflowX: "auto",
            margin: 0,
            fontFamily: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
            maxHeight: 200,
            overflowY: "auto",
          }}>
            {jsonStr}
          </pre>
        </div>

        {/* Buttons */}
        <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
          <button
            onClick={handleCopy}
            style={{
              background: copied ? "rgba(34,197,94,0.9)" : "var(--green)",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              padding: "9px 18px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
              transition: "background 0.15s",
            }}
          >
            <Copy size={14} />
            {copied ? "Copied!" : "Copy JSON"}
          </button>
          <button
            onClick={onClose}
            style={{
              background: "var(--accent)",
              color: "#fff",
              border: "none",
              borderRadius: 7,
              padding: "9px 22px",
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   Date input with calendar icon
───────────────────────────────────────────── */
function DateInput({ value, onChange, placeholder = "dd-mm-yyyy" }) {
  const inputRef = useRef(null);

  // Convert dd-mm-yyyy display value ↔ date input value (yyyy-mm-dd)
  const toDisplayValue = (isoVal) => {
    if (!isoVal) return "";
    const [y, m, d] = isoVal.split("-");
    return `${d}-${m}-${y}`;
  };

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 7,
      background: "var(--bg-card)", border: "1px solid var(--border)",
      borderRadius: "var(--radius)",
      padding: "8px 12px",
      cursor: "pointer",
    }}
      onClick={() => inputRef.current?.showPicker?.()}
    >
      <Calendar size={14} color="var(--text-muted)" />
      <span style={{ fontSize: 13, color: value ? "var(--text)" : "var(--text-muted)", minWidth: 90 }}>
        {value ? toDisplayValue(value) : placeholder}
      </span>
      <input
        ref={inputRef}
        type="date"
        value={value}
        onChange={e => onChange(e.target.value)}
        style={{
          position: "absolute", opacity: 0, width: 1, height: 1, pointerEvents: "none",
        }}
      />
    </div>
  );
}

/* ─────────────────────────────────────────────
   Main Page
───────────────────────────────────────────── */
const PAGE_SIZE = 10;

export default function AuditLogPage() {
  const [logs,    setLogs]    = useState([]);
  const [flags,   setFlags]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDiff, setSelectedDiff] = useState(null);

  // Filters (local state)
  const [search,       setSearch]       = useState("");
  const [dateFrom,     setDateFrom]     = useState("");
  const [dateTo,       setDateTo]       = useState("");
  const [actionFilter, setActionFilter] = useState("All Actions");
  const [flagFilter,   setFlagFilter]   = useState("All Flags");

  // Pagination
  const [page, setPage] = useState(1);

  /* ── Data fetcher ── */
  const load = async (actor = "", flag_key = "", date_from = "", date_to = "") => {
    setLoading(true);
    try {
      const [logsRes, fl] = await Promise.all([
        getAuditLogs(
          actor    || undefined,
          flag_key !== "All Flags" ? flag_key : undefined,
          date_from || undefined,
          date_to   || undefined,
        ),
        api.getFlags(),
      ]);
      setLogs(Array.isArray(logsRes.data) ? logsRes.data : []);
      setFlags(Array.isArray(fl) ? fl : []);
      setPage(1);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  /* ── Client-side filtering (action + flag + actor search) ── */
  const filtered = logs.filter((l) => {
    if (search && !l.actor?.toLowerCase().includes(search.toLowerCase())) return false;
    if (actionFilter !== "All Actions") {
      if (metaFor(l.action).label !== actionFilter) return false;
    }
    if (flagFilter !== "All Flags" && l.flag_key !== flagFilter) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated  = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const allFlagKeys = ["All Flags", ...Array.from(new Set(logs.map((l) => l.flag_key).filter(Boolean)))];

  /* ── Filter button handler: re-fetches from backend ── */
  const applyFilter = () => {
    load(
      search || undefined,
      flagFilter !== "All Flags" ? flagFilter : "",
      dateFrom,
      dateTo,
    );
    setPage(1);
  };

  /* ─────────────── Styles ─────────────── */
  const containerStyle = {
    padding: "28px 32px",
    maxWidth: 1100,
    minHeight: "100vh",
    color: "var(--text)",
  };

  const tableHeaderStyle = {
    background: "var(--accent)",
    color: "#fff",
  };

  const thStyle = {
    padding: "13px 16px",
    fontWeight: 600,
    fontSize: 13,
    textAlign: "left",
    whiteSpace: "nowrap",
    color: "#fff",
    letterSpacing: "0.02em",
  };

  const tdStyle = {
    padding: "13px 16px",
    fontSize: 13,
    color: "var(--text)",
    borderBottom: "1px solid var(--border)",
    verticalAlign: "middle",
  };

  /* ──────────────────────────────────────── */
  return (
    <div style={containerStyle}>

      {/* ── Page Header ── */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{
            width: 44, height: 44,
            background: "rgba(59,130,246,0.15)",
            border: "1px solid rgba(59,130,246,0.3)",
            borderRadius: 10,
            display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0,
          }}>
            <FileText size={22} color="var(--accent)" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 700, color: "var(--text)", lineHeight: 1.2 }}>
              Audit Logs
            </h1>
            <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--text-muted)" }}>
              Track feature flag changes and activities across environments.
            </p>
          </div>
        </div>
        <button
          onClick={applyFilter}
          style={{
            display: "flex", alignItems: "center", gap: 7,
            background: "var(--bg-card)", border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            color: "var(--text)",
            padding: "9px 16px",
            fontSize: 13, fontWeight: 500,
            cursor: "pointer",
          }}
        >
          <RefreshCw size={14} className={loading ? "spin" : ""} />
          Refresh
        </button>
      </div>

      {/* ── Filter Bar ── */}
      <div style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        marginBottom: 20,
        flexWrap: "wrap",
        background: "var(--bg-card)", border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        padding: "14px 16px",
      }}>
        {/* Search by actor */}
        <div style={{
          display: "flex", alignItems: "center", gap: 8,
          background: "var(--bg-card2)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius)",
          padding: "8px 12px",
          flex: "1 1 160px",
          minWidth: 160,
        }}>
          <Search size={14} color="var(--text-muted)" />
          <input
            type="text"
            placeholder="Search by actor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              background: "none", border: "none", outline: "none",
              color: "var(--text)", fontSize: 13,
              fontFamily: "var(--font)", width: "100%",
            }}
          />
        </div>

        {/* Date from */}
        <DateInput value={dateFrom} onChange={setDateFrom} placeholder="dd-mm-yyyy" />

        {/* Arrow */}
        <span style={{ color: "var(--text-muted)", fontSize: 18, userSelect: "none" }}>→</span>

        {/* Date to */}
        <DateInput value={dateTo} onChange={setDateTo} placeholder="dd-mm-yyyy" />

        {/* Action dropdown */}
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          style={{
            background: "var(--bg-card2)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            color: "var(--text)",
            padding: "8px 12px",
            fontSize: 13,
            cursor: "pointer",
            outline: "none",
            fontFamily: "var(--font)",
          }}
        >
          <option value="All Actions">All Actions</option>
          {ACTION_LABELS.map(l => <option key={l} value={l}>{l}</option>)}
        </select>

        {/* Flag dropdown */}
        <select
          value={flagFilter}
          onChange={(e) => setFlagFilter(e.target.value)}
          style={{
            background: "var(--bg-card2)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius)",
            color: "var(--text)",
            padding: "8px 12px",
            fontSize: 13,
            cursor: "pointer",
            outline: "none",
            fontFamily: "var(--font)",
          }}
        >
          {allFlagKeys.map((f) => (
            <option key={f} value={f}>{f}</option>
          ))}
        </select>

        {/* Filter button */}
        <button
          onClick={applyFilter}
          style={{
            background: "var(--accent)",
            color: "#fff",
            border: "none",
            borderRadius: "var(--radius)",
            padding: "9px 22px",
            fontSize: 13,
            fontWeight: 600,
            cursor: "pointer",
            whiteSpace: "nowrap",
          }}
        >
          Filter
        </button>
      </div>

      {/* ── Table ── */}
      <div style={{
        background: "var(--bg-card)", border: "1px solid var(--border)",
        borderRadius: "var(--radius)",
        overflow: "hidden",
        marginBottom: 16,
      }}>
        {loading ? (
          <div style={{ padding: 56, textAlign: "center", color: "var(--text-muted)" }}>
            <RefreshCw size={20} className="spin" style={{ marginBottom: 10, display: "block", margin: "0 auto 10px" }} />
            <span style={{ fontSize: 14 }}>Loading audit logs…</span>
          </div>
        ) : paginated.length === 0 ? (
          <div style={{ padding: 56, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>
            No audit log entries found.
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead style={tableHeaderStyle}>
              <tr>
                <th style={thStyle}>Timestamp</th>
                <th style={thStyle}>Actor</th>
                <th style={thStyle}>Flag</th>
                <th style={thStyle}>Action Type</th>
                <th style={{ ...thStyle, textAlign: "center" }}>View Diff</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map((entry, idx) => (
                <tr
                  key={entry.id ?? idx}
                  style={{
                    background: idx % 2 === 0 ? "var(--bg-card)" : "var(--bg-card2)",
                    transition: "background 0.12s",
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(59,130,246,0.06)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = idx % 2 === 0 ? "var(--bg-card)" : "var(--bg-card2)")}
                >
                  {/* Timestamp */}
                  <td style={{ ...tdStyle, color: "var(--text-muted)", fontSize: 12.5, whiteSpace: "nowrap" }}>
                    {formatTimestamp(entry.timestamp)}
                  </td>

                  {/* Actor */}
                  <td style={tdStyle}>
                    <span style={{ fontWeight: 500 }}>{entry.actor || "—"}</span>
                  </td>

                  {/* Flag key */}
                  <td style={tdStyle}>
                    <code style={{
                      fontFamily: "'Fira Code', 'Cascadia Code', 'Consolas', monospace",
                      fontSize: 12.5,
                      background: "rgba(59,130,246,0.1)",
                      color: "var(--accent)",
                      padding: "2px 7px",
                      borderRadius: 4,
                    }}>
                      {entry.flag_key || "—"}
                    </code>
                  </td>

                  {/* Action Type */}
                  <td style={tdStyle}>
                    <ActionBadge action={entry.action} />
                  </td>

                  {/* View Diff button */}
                  <td style={{ ...tdStyle, textAlign: "center" }}>
                    <button
                      onClick={() => setSelectedDiff(entry)}
                      style={{
                        background: "var(--accent)",
                        color: "#fff",
                        border: "none",
                        borderRadius: 6,
                        padding: "6px 14px",
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                        whiteSpace: "nowrap",
                      }}
                    >
                      View Diff
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* ── Pagination ── */}
      {!loading && filtered.length > 0 && (
        <div style={{
          display: "flex", alignItems: "center",
          justifyContent: "space-between",
          fontSize: 13, color: "var(--text-muted)",
          padding: "4px 0",
        }}>
          <span>
            Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length} logs
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              style={{
                width: 32, height: 32, borderRadius: 6,
                background: "var(--bg-card)", border: "1px solid var(--border)",
                color: page === 1 ? "var(--text-muted)" : "var(--text)",
                cursor: page === 1 ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                opacity: page === 1 ? 0.5 : 1,
              }}
            >
              <ChevronLeft size={14} />
            </button>

            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              // Show pages smartly around current page
              let p;
              if (totalPages <= 7) {
                p = i + 1;
              } else if (page <= 4) {
                p = i + 1;
              } else if (page >= totalPages - 3) {
                p = totalPages - 6 + i;
              } else {
                p = page - 3 + i;
              }
              return (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  style={{
                    width: 32, height: 32, borderRadius: 6,
                    background: page === p ? "var(--accent)" : "var(--bg-card)",
                    color: page === p ? "#fff" : "var(--text-muted)",
                    border: `1px solid ${page === p ? "var(--accent)" : "var(--border)"}`,
                    cursor: "pointer",
                    fontWeight: page === p ? 700 : 400,
                    fontSize: 13,
                  }}
                >
                  {p}
                </button>
              );
            })}

            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              style={{
                width: 32, height: 32, borderRadius: 6,
                background: "var(--bg-card)", border: "1px solid var(--border)",
                color: page === totalPages ? "var(--text-muted)" : "var(--text)",
                cursor: page === totalPages ? "not-allowed" : "pointer",
                display: "flex", alignItems: "center", justifyContent: "center",
                opacity: page === totalPages ? 0.5 : 1,
              }}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* ── View Diff Modal ── */}
      {selectedDiff && (
        <DiffModal entry={selectedDiff} onClose={() => setSelectedDiff(null)} />
      )}
    </div>
  );
}
