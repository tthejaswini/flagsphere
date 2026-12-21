import React, { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { register } from "../api";
import { errorText, saveSession } from "../lib";
import AuthShell from "../components/AuthShell";

export default function RegisterPage({ onLogin }) {
  const navigate = useNavigate();
  const [f, setF] = useState({ name: "", username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy]   = useState(false);
  const set = k => e => setF(v => ({ ...v, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault(); setError("");
    if (/\s/.test(f.username)) return setError("Username can't contain spaces.");
    if (f.password.length < 6) return setError("Password needs at least 6 characters.");
    setBusy(true);
    try {
      const { data } = await register(f.username.trim(), f.email.trim(), f.name.trim() || f.username.trim(), f.password);
      saveSession(data, f.email);
      onLogin(data.access_token);
      navigate("/dashboard");
    } catch (err) { setError(errorText(err, "Couldn't create the account. Please try again.")); }
    finally { setBusy(false); }
  };

  return (
    <AuthShell title="Create your account" subtitle="Free. Takes about ten seconds."
      footer={<>Already have an account? <Link to="/login">Log in</Link></>}>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <form onSubmit={submit}>
        <label htmlFor="name">Your name</label>
        <input id="name" autoComplete="name" value={f.name} onChange={set("name")} autoFocus />
        <label htmlFor="un">Username</label>
        <input id="un" autoComplete="username" value={f.username} onChange={set("username")} required />
        <label htmlFor="em">Email</label>
        <input id="em" type="email" autoComplete="email" value={f.email} onChange={set("email")} required />
        <label htmlFor="pw">Password</label>
        <input id="pw" type="password" autoComplete="new-password" value={f.password} onChange={set("password")} required minLength={6} />
        <button className="auth-primary" disabled={busy}>{busy ? "Creating…" : "Create account"}</button>
      </form>
    </AuthShell>
  );
}
