import React from "react";

/** If a screen crashes, show a friendly message instead of a blank page. */
export default class ErrorBoundary extends React.Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error("Screen crashed:", error); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="center-note" style={{ flexDirection: "column", gap: 12 }}>
        <strong style={{ color: "var(--text)", fontSize: 18 }}>Something went wrong on this screen.</strong>
        <span>Your data is safe. Reload the page, or go back to the overview.</span>
        <div style={{ display: "flex", gap: 10 }}>
          <button className="btn-accent" onClick={() => window.location.reload()}>Reload</button>
          <a className="btn-ghost" href={import.meta.env.BASE_URL + "dashboard"} style={{ textDecoration: "none" }}>Overview</a>
        </div>
      </div>
    );
  }
}
