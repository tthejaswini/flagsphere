import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Flag, Percent, Target, ScrollText, Layers, FlaskConical, Moon, Sun, ArrowRight, Play } from "lucide-react";
import { useTheme } from "../ThemeContext";

// A tiny version of what the real engine does: every user gets a fixed bucket 0-99,
// and is served the feature when their bucket is below the rollout percentage.
const USERS = Array.from({ length: 60 }, (_, i) => ({ id: i, bucket: (i * 37 + 11) % 100 }));

function RolloutDemo() {
  const [pct, setPct] = useState(30);
  const on = USERS.filter(u => u.bucket < pct).length;
  return (
    <div className="lp-demo" aria-label="Interactive rollout demo">
      <div className="lp-demo-top"><span className="code">checkout_v2_flow</span><span className="lp-pill">{pct === 0 ? "Off" : pct === 100 ? "Everyone" : "Gradual rollout"}</span></div>
      <div className="lp-dots" aria-hidden="true">
        {USERS.map(u => <i key={u.id} className={u.bucket < pct ? "on" : ""} />)}
      </div>
      <p className="lp-demo-count"><strong>{on}</strong> of {USERS.length} sample users see the new feature</p>
      <label htmlFor="lp-range">Roll out to <strong>{pct}%</strong></label>
      <input id="lp-range" type="range" min="0" max="100" step="5" value={pct} onChange={e => setPct(+e.target.value)} />
      <p className="lp-hint">Drag the slider. The same users stay switched on as it grows, which is how real rollouts keep a person's experience stable.</p>
    </div>
  );
}

const FEATURES = [
  { icon: Flag,         title: "Flags without redeploys",   text: "Turn a feature on or off instantly. No new build, no waiting." },
  { icon: Percent,      title: "Gradual rollouts",          text: "Release to 5%, watch, then 50%, then everyone. Each user always gets the same answer." },
  { icon: Target,       title: "Precise targeting",         text: "Serve a feature to named users or groups first, such as beta testers or staff." },
  { icon: Layers,       title: "Environments",              text: "Keep development, staging and production separate, and compare a flag across them." },
  { icon: FlaskConical, title: "Sandbox",                   text: "Check what any user would see for any flag before you ship it." },
  { icon: ScrollText,   title: "Audit log and cleanup",     text: "Every change is recorded. Old flags are found for you so they don't pile up." },
];

const STEPS = [
  { n: "1", title: "Create a flag", text: "Give it a key like new_checkout and a default value." },
  { n: "2", title: "Choose who gets it", text: "Pick users, groups or a percentage, per environment." },
  { n: "3", title: "Ask the API", text: "Your app calls POST /evaluate and gets back true or false." },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="lp">
      <header className="lp-nav">
        <Link to="/" className="lp-brand"><span className="lp-logo"><Flag size={17} /></span> FlagSphere</Link>
        <nav>
          <a href="#features" className="hide-sm">Features</a>
          <a href="#how" className="hide-sm">How it works</a>
          <button className="lp-icon" onClick={toggleTheme} aria-label="Toggle dark mode">{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button>
          <Link to="/login" className="lp-link">Log in</Link>
          <Link to="/register" className="lp-btn">Get started</Link>
        </nav>
      </header>

      <section className="lp-hero">
        <div>
          <span className="lp-tag">Feature flags and release governance</span>
          <h1>Ship features safely.<br /><em>Release with confidence.</em></h1>
          <p>Turn features on for a few users first, then more, then everyone, and switch them off in a second if something goes wrong. Every change is tracked.</p>
          <div className="lp-cta">
            <Link to="/register" className="lp-btn lg">Create a free account <ArrowRight size={17} /></Link>
            <Link to="/login?demo=1" className="lp-btn ghost lg"><Play size={16} /> Try the demo</Link>
          </div>
        </div>
        <RolloutDemo />
      </section>

      <section id="features" className="lp-sec">
        <h2>Everything you need to release safely</h2>
        <div className="lp-grid">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <article key={title}><span className="lp-ico"><Icon size={20} /></span><h3>{title}</h3><p>{text}</p></article>
          ))}
        </div>
      </section>

      <section id="how" className="lp-sec alt">
        <h2>How it works</h2>
        <div className="lp-steps">
          {STEPS.map(s => <div key={s.n}><b>{s.n}</b><h3>{s.title}</h3><p>{s.text}</p></div>)}
        </div>
        <pre className="lp-code" aria-label="Example request">{`POST /evaluate
{ "flag_key": "checkout_v2_flow", "environment": "production",
  "user_context": { "user_id": "user_101" } }

→ { "value": true, "reason": "PERCENTAGE_ROLLOUT_MATCH" }`}</pre>
      </section>

      <footer className="lp-foot">
        <span>FlagSphere · built with FastAPI, React and SQLite</span>
        <span><a href="https://github.com/tthejaswini" rel="noopener noreferrer">GitHub</a> · <Link to="/login">Log in</Link></span>
      </footer>
    </div>
  );
}
