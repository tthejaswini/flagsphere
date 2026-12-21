import React from "react";
import { Link } from "react-router-dom";
import { Flag, ShieldCheck, Percent, ScrollText, Moon, Sun } from "lucide-react";
import { useTheme } from "../ThemeContext";

const POINTS = [
  { icon: Flag,       text: "Switch features on or off without redeploying." },
  { icon: Percent,    text: "Roll out to 5%, then 50%, then everyone." },
  { icon: ShieldCheck, text: "Target by user, group or environment." },
  { icon: ScrollText, text: "Every change is recorded in an audit log." },
];

/** Shared frame for the login and register pages. */
export default function AuthShell({ title, subtitle, children, footer }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="auth">
      <aside className="auth-side">
        <Link to="/" className="auth-brand"><span className="auth-logo"><Flag size={18} /></span> FlagSphere</Link>
        <div>
          <h2>Ship features safely.<br />Release with confidence.</h2>
          <ul>{POINTS.map(({ icon: Icon, text }) => <li key={text}><Icon size={18} /> {text}</li>)}</ul>
        </div>
        <p className="auth-fine">A feature flag and release governance system.</p>
      </aside>
      <main className="auth-main">
        <button className="auth-theme" onClick={toggleTheme} aria-label="Toggle dark mode">{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button>
        <div className="auth-card">
          <Link to="/" className="auth-brand auth-brand-sm"><span className="auth-logo"><Flag size={16} /></span> FlagSphere</Link>
          <h1>{title}</h1>
          <p className="auth-sub">{subtitle}</p>
          {children}
          <p className="auth-foot">{footer}</p>
        </div>
      </main>
    </div>
  );
}
