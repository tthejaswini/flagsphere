import React, { useState, useEffect } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import { Eye, EyeOff, Play } from "lucide-react";
import { login } from "../api";
import { errorText, saveSession } from "../lib";
import AuthShell from "../components/AuthShell";

export default function LoginPage({ onLogin }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [who, setWho]   = useState("");
  const [pw, setPw]     = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const signIn = async (user, pass) => {
    setError(""); setBusy(true);
    try {
      const { data } = await login(user.trim(), pass);
      saveSession(data, user);
      onLogin(data.access_token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.status === 401 ? "That username or password isn't right." : errorText(err, "Can't reach the server. It may be waking up, so try again in a few seconds."));
    } finally { setBusy(false); }
  };

  // /login?demo=1 (from the landing page) signs straight into the demo account.
  useEffect(() => { if (params.get("demo")) signIn("demo", "demo1234"); }, []);

  return (
    <AuthShell title="Welcome back" subtitle="Log in to your workspace."
      footer={<>New here? <Link to="/register">Create an account</Link></>}>
      {error && <div className="auth-error" role="alert">{error}</div>}
      <form onSubmit={e => { e.preventDefault(); signIn(who, pw); }}>
        <label htmlFor="who">Username or email</label>
        <input id="who" autoComplete="username" value={who} onChange={e => setWho(e.target.value)} required autoFocus />
        <label htmlFor="pw">Password</label>
        <div className="auth-pw">
          <input id="pw" type={show ? "text" : "password"} autoComplete="current-password" value={pw} onChange={e => setPw(e.target.value)} required />
          <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"}>{show ? <EyeOff size={17} /> : <Eye size={17} />}</button>
        </div>
        <button className="auth-primary" disabled={busy}>{busy ? "Logging in…" : "Log in"}</button>
      </form>
      <div className="auth-or"><span>or</span></div>
      <button className="auth-demo" disabled={busy} onClick={() => signIn("demo", "demo1234")}><Play size={15} /> Try the demo, no sign-up</button>
    </AuthShell>
  );
}
