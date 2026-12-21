import React, { useState, useEffect } from "react";
import { Play, Users, RefreshCw } from "lucide-react";
import { api } from "../api";

const REASONS = {
  FLAG_DISABLED: "The flag is switched off, so everyone gets its default value.",
  USER_WHITELIST_MATCH: "This user is on the flag's named-user list.",
  GROUP_TARGETING_MATCH: "One of this user's groups is targeted by a rule.",
  PERCENTAGE_ROLLOUT_MATCH: "This user falls inside the rollout percentage.",
  ENVIRONMENT_OVERRIDE: "An environment override sets the value here.",
  DEFAULT_FALLBACK: "No rule matched this user, so they get the default value.",
  FLAG_NOT_FOUND: "That flag doesn't exist.",
  ENVIRONMENT_NOT_FOUND_DEFAULT_FALLBACK: "This environment isn't registered, so the default value is used.",
};

const show = (v) => (typeof v === "object" ? JSON.stringify(v) : String(v));

export default function SandboxPage({ activeEnv }) {
  const [flags, setFlags] = useState([]);
  const [flagKey, setFlagKey] = useState("");
  const [userId, setUserId] = useState("user_101");
  const [groups, setGroups] = useState("beta_testers");
  const [result, setResult] = useState(null);
  const [spread, setSpread] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getFlags().then(list => { setFlags(list); setFlagKey(k => k || list[0]?.key || ""); }).catch(() => setError("Couldn't load flags."));
  }, []);
  useEffect(() => { setResult(null); setSpread(null); }, [flagKey, activeEnv]);

  const groupList = () => groups.split(",").map(g => g.trim()).filter(Boolean);

  const run = async () => {
    if (!flagKey) return;
    setBusy(true); setError(""); setSpread(null);
    try { setResult(await api.evaluate(flagKey, activeEnv, userId.trim() || null, groupList())); }
    catch { setError("The evaluation failed. Is the server awake?"); }
    finally { setBusy(false); }
  };

  // Evaluate 50 made-up users to see what share a rollout really reaches.
  const sample = async () => {
    if (!flagKey) return;
    setBusy(true); setError(""); setResult(null);
    try {
      const ids = Array.from({ length: 50 }, (_, i) => `sample_user_${i + 1}`);
      const out = await Promise.all(ids.map(id => api.evaluate(flagKey, activeEnv, id, [])));
      const on = out.filter(o => o.value === true).length;
      setSpread({ on, total: out.length, values: [...new Set(out.map(o => show(o.value)))] });
    } catch { setError("The sample run failed."); }
    finally { setBusy(false); }
  };

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <h1>Sandbox</h1>
          <p>Check what a user would get for a flag in <strong>{activeEnv}</strong>, and why. Nothing is changed.</p>
        </div>
      </div>

      <div className="sb-grid">
        <section className="card-box">
          <header className="card-head"><div><h2>Who is asking?</h2></div></header>
          <div className="field"><label htmlFor="sb-flag">Flag</label>
            <select id="sb-flag" value={flagKey} onChange={e => setFlagKey(e.target.value)}>
              {flags.map(f => <option key={f.key} value={f.key}>{f.name} ({f.key})</option>)}
            </select></div>
          <div className="field"><label htmlFor="sb-user">User ID</label>
            <input id="sb-user" value={userId} onChange={e => setUserId(e.target.value)} placeholder="user_101" /></div>
          <div className="field"><label htmlFor="sb-groups">Groups <span className="muted">(comma separated)</span></label>
            <input id="sb-groups" value={groups} onChange={e => setGroups(e.target.value)} placeholder="beta_testers" /></div>
          <div className="sb-actions">
            <button className="btn-accent" onClick={run} disabled={busy || !flagKey}>{busy ? <RefreshCw size={15} className="spin" /> : <Play size={15} />} Check this user</button>
            <button className="btn-ghost" onClick={sample} disabled={busy || !flagKey} title="Evaluate 50 made-up users"><Users size={15} /> Try 50 users</button>
          </div>
          {error && <p className="auth-error" style={{ marginTop: 12 }}>{error}</p>}
        </section>

        <section className="card-box">
          <header className="card-head"><div><h2>Result</h2></div></header>
          {!result && !spread && <p className="empty">Pick a flag and press <strong>Check this user</strong>. Or press <strong>Try 50 users</strong> to see how many a rollout reaches.</p>}
          {result && (
            <div>
              <div className="sb-value"><span>Value served</span><strong className={result.value === true ? "yes" : result.value === false ? "no" : ""}>{show(result.value)}</strong></div>
              <p className="sb-why">{REASONS[result.reason] || result.reason}</p>
              <dl className="sb-meta">
                <div><dt>Reason code</dt><dd className="code">{result.reason}</dd></div>
                <div><dt>Flag switched on</dt><dd>{result.is_enabled ? "Yes" : "No"}</dd></div>
                <div><dt>Answered in</dt><dd>{result.eval_time_ms} ms{result.cached ? " (cached)" : ""}</dd></div>
              </dl>
            </div>
          )}
          {spread && (
            <div>
              <div className="sb-value"><span>Users who get “true”</span><strong>{spread.on} of {spread.total}</strong></div>
              <div className="bar" style={{ margin: "10px 0 8px" }}><span style={{ width: `${(spread.on / spread.total) * 100}%` }} /></div>
              <p className="sb-why">That is about {Math.round((spread.on / spread.total) * 100)}% of the sample. It should be close to the rollout percentage you set.{spread.values.some(v => v !== "true" && v !== "false") && ` Values served: ${spread.values.join(", ")}.`}</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
