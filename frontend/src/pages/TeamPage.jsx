import React, { useState } from "react";
import { Users, Edit2, Trash2, X, Plus } from "lucide-react";

const COLOR_PALETTE = [
  { color: "#818cf8", bg: "rgba(129,140,248,0.15)" },
  { color: "#6366f1", bg: "rgba(99,102,241,0.15)"  },
  { color: "#8b5cf6", bg: "rgba(139,92,246,0.15)"  },
  { color: "#3b82f6", bg: "rgba(59,130,246,0.15)"  },
  { color: "#0ea5e9", bg: "rgba(14,165,233,0.15)"  },
  { color: "#10b981", bg: "rgba(16,185,129,0.15)"  },
  { color: "#f59e0b", bg: "rgba(245,158,11,0.15)"  },
  { color: "#ec4899", bg: "rgba(236,72,153,0.15)"  },
];

const DEFAULT_ROLE_STYLES = {
  "Feature Manager":    COLOR_PALETTE[0],
  "Backend Developer":  COLOR_PALETTE[3],
  "Frontend Developer": COLOR_PALETTE[4],
  "QA Engineer":        COLOR_PALETTE[6],
  "DevOps Engineer":    COLOR_PALETTE[5],
  "Product Manager":    COLOR_PALETTE[2],
};

/* ── Add / Edit Modal ── */
function MemberModal({ member, roles, onSave, onClose, onAddRole }) {
  const [form, setForm] = useState(
    member
      ? { name: member.name, email: member.email, role: member.role, status: member.status }
      : { name: "", email: "", role: roles[0] || "", status: "Active" }
  );
  const [error,       setError]       = useState("");
  const [newRole,     setNewRole]     = useState("");
  const [showRoleBox, setShowRoleBox] = useState(false);

  const handle = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleAddRole = () => {
    const t = newRole.trim();
    if (!t) return;
    if (!roles.map(r => r.toLowerCase()).includes(t.toLowerCase())) {
      onAddRole(t);
      setForm(f => ({ ...f, role: t }));
    }
    setNewRole(""); setShowRoleBox(false);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.name.trim())  { setError("Name is required."); return; }
    if (!form.email.trim()) { setError("Email is required."); return; }
    if (!form.role.trim())  { setError("Role is required."); return; }
    onSave(form);
  };

  // Purple-tinted inputs for the modal
  const inp = {
    width: "100%", boxSizing: "border-box",
    padding: "9px 13px", fontSize: 13,
    background: "var(--bg-input)",
    border: "1.5px solid var(--accent)",
    borderRadius: 8, color: "var(--text)",
    fontFamily: "inherit", outline: "none",
    marginBottom: 14,
    transition: "border-color 0.15s",
  };
  const lbl = { fontSize: 12, fontWeight: 600, color: "var(--accent)", display: "block", marginBottom: 5 };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 500 }}>
      <div style={{
        background: "var(--bg-card)", border: "1px solid var(--border)",
        borderRadius: 14, padding: "28px 32px", width: 440,
        boxShadow: "0 16px 40px rgba(0,0,0,0.2)",
        position: "relative", maxHeight: "90vh", overflowY: "auto",
      }}>
        <button onClick={onClose} style={{ position: "absolute", top: 14, right: 14, background: "none", border: "none", cursor: "pointer", color: "var(--text-muted)" }}>
          <X size={18} />
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Users size={18} color="var(--accent)" />
          </div>
          <div style={{ fontSize: 17, fontWeight: 800, color: "var(--text)" }}>
            {member ? "Edit Member" : "Add New Member"}
          </div>
        </div>

        {error && (
          <div style={{ background: "var(--red-bg)", border: "1px solid var(--red-border)", color: "var(--red)", borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 14 }}>
            {error}
          </div>
        )}

        <form onSubmit={submit}>
          <label style={lbl}>Full Name</label>
          <input style={inp} value={form.name} onChange={e => handle("name", e.target.value)} placeholder="e.g. Alice Johnson" autoFocus />

          <label style={lbl}>Email Address</label>
          <input style={inp} type="email" value={form.email} onChange={e => handle("email", e.target.value)} placeholder="alice@example.com" />

          {/* Role selector + add new */}
          <label style={lbl}>Role</label>
          <div style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: showRoleBox ? 8 : 0 }}>
              <select
                style={{ ...inp, marginBottom: 0, flex: 1, cursor: "pointer" }}
                value={form.role}
                onChange={e => handle("role", e.target.value)}
              >
                {roles.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
              <button type="button" onClick={() => setShowRoleBox(p => !p)} style={{
                background: "var(--accent-dim)", border: "1.5px solid var(--accent)",
                borderRadius: 8, padding: "0 12px", cursor: "pointer",
                color: "var(--accent)", display: "flex", alignItems: "center",
                gap: 4, fontSize: 12, fontWeight: 700, whiteSpace: "nowrap",
              }}>
                <Plus size={13} /> New Role
              </button>
            </div>
            {showRoleBox && (
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  value={newRole} onChange={e => setNewRole(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && (e.preventDefault(), handleAddRole())}
                  placeholder="e.g. Security Engineer"
                  style={{ flex: 1, padding: "8px 12px", fontSize: 13, border: "1.5px solid var(--accent)", borderRadius: 8, background: "var(--bg-input)", color: "var(--text)", outline: "none", fontFamily: "inherit" }}
                  autoFocus
                />
                <button type="button" onClick={handleAddRole} style={{ background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
                  Add
                </button>
              </div>
            )}
          </div>

          <label style={lbl}>Status</label>
          <select style={{ ...inp, cursor: "pointer" }} value={form.status} onChange={e => handle("status", e.target.value)}>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>

          <div style={{ display: "flex", gap: 10, marginTop: 4 }}>
            <button type="submit" style={{ flex: 1, background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "10px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              {member ? "Save Changes" : "Add Member"}
            </button>
            <button type="button" onClick={onClose} style={{ flex: 1, background: "var(--bg-card2)", color: "var(--text-muted)", border: "1px solid var(--border)", borderRadius: 8, padding: "10px", fontSize: 13, cursor: "pointer", fontFamily: "inherit" }}>
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* ── Main Page ── */
export default function TeamPage() {
  // Start with EMPTY list — no hardcoded members
  const [members,    setMembers]    = useState([]);
  const [roleStyles, setRoleStyles] = useState(DEFAULT_ROLE_STYLES);
  const [search,     setSearch]     = useState("");
  const [modal,      setModal]      = useState(null);

  const roles = Object.keys(roleStyles);

  const handleAddRole = (roleName) => {
    const idx   = Object.keys(roleStyles).length % COLOR_PALETTE.length;
    setRoleStyles(prev => ({ ...prev, [roleName]: COLOR_PALETTE[idx] }));
  };

  const getRoleStyle = (role) => roleStyles[role] || COLOR_PALETTE[0];

  const filtered = members.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase())  ||
    m.email.toLowerCase().includes(search.toLowerCase()) ||
    m.role.toLowerCase().includes(search.toLowerCase())
  );

  const stats = [
    { label: "Total Members",  value: members.length },
    { label: "Developers",     value: members.filter(m => m.role.toLowerCase().includes("developer")).length },
    { label: "Managers",       value: members.filter(m => m.role.toLowerCase().includes("manager")).length },
    { label: "Active Members", value: members.filter(m => m.status === "Active").length },
  ];

  const handleSave = (form) => {
    if (modal === "add") {
      setMembers(prev => [...prev, { id: Date.now(), ...form }]);
    } else {
      setMembers(prev => prev.map(m => m.id === modal.editing.id ? { ...m, ...form } : m));
    }
    setModal(null);
  };

  const handleDelete = (id) => {
    if (window.confirm("Remove this member?")) setMembers(prev => prev.filter(m => m.id !== id));
  };

  const thStyle = { padding: "12px 16px", textAlign: "left", fontSize: 12, fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", background: "var(--bg-card2)", borderBottom: "1px solid var(--border)" };
  const tdStyle = { padding: "14px 16px", fontSize: 14, color: "var(--text-muted)", borderBottom: "1px solid var(--border-light)", verticalAlign: "middle" };

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1100 }}>

      {modal && (
        <MemberModal
          member={modal === "add" ? null : modal.editing}
          roles={roles}
          onSave={handleSave}
          onClose={() => setModal(null)}
          onAddRole={handleAddRole}
        />
      )}

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 44, height: 44, borderRadius: 12, background: "var(--accent-dim)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Users size={22} color="var(--accent)" />
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 800, color: "var(--text)" }}>Team Management</div>
            <div style={{ fontSize: 13, color: "var(--text-muted)" }}>Manage project members and their roles.</div>
          </div>
        </div>
        <button onClick={() => setModal("add")} style={{ background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "10px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
          + Add Member
        </button>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 16, marginBottom: 24 }}>
        {stats.map(s => (
          <div key={s.label} style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, padding: "20px 22px" }}>
            <div style={{ fontSize: 32, fontWeight: 800, color: "var(--text)", marginBottom: 6 }}>{s.value}</div>
            <div style={{ fontSize: 13, color: "var(--text-muted)", fontWeight: 500 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={{ background: "var(--bg-card)", border: "1px solid var(--border)", borderRadius: 12, overflow: "hidden" }}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--border-light)" }}>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search team members..."
            style={{ width: 280, padding: "8px 14px", fontSize: 13, border: "1px solid var(--border)", borderRadius: 8, background: "var(--bg-input)", color: "var(--text)", outline: "none", fontFamily: "inherit" }}
          />
        </div>

        {members.length === 0 ? (
          <div style={{ padding: "48px", textAlign: "center" }}>
            <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: "var(--text)", marginBottom: 8 }}>No team members yet</div>
            <div style={{ fontSize: 13, color: "var(--text-muted)", marginBottom: 20 }}>Add your first team member to get started.</div>
            <button onClick={() => setModal("add")} style={{ background: "var(--accent)", color: "#fff", border: "none", borderRadius: 8, padding: "10px 20px", fontSize: 13, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" }}>
              + Add First Member
            </button>
          </div>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={thStyle}>Name</th>
                <th style={thStyle}>Email</th>
                <th style={thStyle}>Role</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr><td colSpan={5} style={{ ...tdStyle, textAlign: "center", padding: "32px", color: "var(--text-dim)" }}>No members match your search.</td></tr>
              ) : filtered.map(m => {
                const rs = getRoleStyle(m.role);
                return (
                  <tr key={m.id}>
                    <td style={tdStyle}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 32, height: 32, borderRadius: "50%", background: "linear-gradient(135deg, var(--accent), var(--purple))", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#fff", flexShrink: 0 }}>
                          {m.name.charAt(0).toUpperCase()}
                        </div>
                        <span style={{ fontWeight: 600, color: "var(--text)" }}>{m.name}</span>
                      </div>
                    </td>
                    <td style={{ ...tdStyle, color: "var(--text-muted)" }}>{m.email}</td>
                    <td style={tdStyle}>
                      <span style={{ background: rs.bg, color: rs.color, borderRadius: 6, padding: "4px 10px", fontSize: 12, fontWeight: 700 }}>
                        {m.role}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <span style={{
                        background: m.status === "Active" ? "var(--green-bg)" : "var(--red-bg)",
                        color:      m.status === "Active" ? "var(--green)"    : "var(--red)",
                        border: `1px solid ${m.status === "Active" ? "var(--green-border)" : "var(--red-border)"}`,
                        borderRadius: 6, padding: "4px 10px", fontSize: 12, fontWeight: 700,
                      }}>
                        {m.status}
                      </span>
                    </td>
                    <td style={tdStyle}>
                      <div style={{ display: "flex", gap: 8 }}>
                        <button onClick={() => setModal({ editing: m })} style={{ background: "var(--accent-dim)", border: "none", borderRadius: 6, width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <Edit2 size={13} color="var(--accent)" />
                        </button>
                        <button onClick={() => handleDelete(m.id)} style={{ background: "var(--red-bg)", border: "none", borderRadius: 6, width: 30, height: 30, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <Trash2 size={13} color="var(--red)" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
