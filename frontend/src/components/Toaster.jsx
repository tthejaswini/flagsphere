import React, { useState, useEffect } from "react";
import { CheckCircle2, AlertTriangle, Info } from "lucide-react";

/** Listens for toast() calls from anywhere and shows them for a few seconds. */
export default function Toaster() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const on = (e) => {
      const t = e.detail;
      setItems(list => [...list.slice(-2), t]);
      setTimeout(() => setItems(list => list.filter(x => x.id !== t.id)), 4500);
    };
    window.addEventListener("flagsphere:toast", on);
    return () => window.removeEventListener("flagsphere:toast", on);
  }, []);
  const icon = { success: <CheckCircle2 size={16} color="var(--green)" />, error: <AlertTriangle size={16} color="var(--red)" />, info: <Info size={16} color="var(--accent)" /> };
  return (
    <div className="toaster" role="status" aria-live="polite">
      {items.map(t => <div key={t.id} className={`toast ${t.kind}`}>{icon[t.kind] || icon.info}<span>{t.message}</span></div>)}
    </div>
  );
}
