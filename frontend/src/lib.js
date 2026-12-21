// Small helpers shared by several pages.

/** The server stores UTC times without a "Z"; add it so the browser shows the user's local time. */
export function parseUtc(value) {
  if (!value) return null;
  const s = String(value);
  return new Date(/[zZ]|[+-]\d\d:?\d\d$/.test(s) ? s : s + "Z");
}

export function formatDateTime(value) {
  const d = parseUtc(value);
  if (!d || isNaN(d)) return "—";
  return d.toLocaleString(undefined, { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

/** "just now", "5 min ago", "3 h ago", "2 days ago" */
export function timeAgo(value) {
  const d = parseUtc(value);
  if (!d || isNaN(d)) return "—";
  const s = Math.max(0, Math.round((Date.now() - d.getTime()) / 1000));
  if (s < 45) return "just now";
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  const days = Math.round(s / 86400);
  return days === 1 ? "yesterday" : `${days} days ago`;
}

const ACTIONS = {
  CREATE_FLAG: "created the flag",
  UPDATE_FLAG: "edited the flag",
  DELETE_FLAG: "deleted the flag",
  TOGGLE_FLAG: "switched the flag",
  UPDATE_ROLLOUT: "changed the rollout of",
  DELETE_RULE: "removed a rule from",
  MARK_REVIEWED: "marked as reviewed",
};

/** Turn an audit action code into a readable phrase. */
export function describeAction(action = "") {
  if (ACTIONS[action]) return ACTIONS[action];
  if (action.startsWith("ADD_RULE")) return "added a rule to";
  return action.toLowerCase().replace(/_/g, " ");
}

/** Turn whatever the server sent back (string, or a list of validation problems) into one readable line. */
export function errorText(err, fallback = "Something went wrong. Please try again.") {
  const d = err?.response?.data?.detail ?? err?.message;
  if (!d) return fallback;
  if (typeof d === "string") return d;
  if (Array.isArray(d)) {
    const one = (x) => {
      const field = String(x.loc?.[x.loc.length - 1] ?? "value");
      if (x.type === "string_pattern_mismatch") return `The ${field} can only use lowercase letters, digits, "_", "-" and ".", and must start with a letter or digit.`;
      if (x.type === "string_too_long") return `The ${field} is too long.`;
      if (x.type === "string_too_short") return `The ${field} can't be empty.`;
      if (x.type === "literal_error") return `That ${field} isn't allowed.`;
      return (x.msg || "").replace(/^Value error, /, "");
    };
    return d.map(one).filter(Boolean).join(" ") || fallback;
  }
  return fallback;
}

/** Save a successful login in the browser. */
export function saveSession(data, fallbackEmail = "") {
  localStorage.setItem("token", data.access_token);
  localStorage.setItem("display_name", data.display_name);
  localStorage.setItem("email", data.email || fallbackEmail);
}

/** Show a small message at the bottom of the screen. kind: "info" | "error" | "success". */
export function toast(message, kind = "info") {
  window.dispatchEvent(new CustomEvent("flagsphere:toast", { detail: { message, kind, id: Date.now() + Math.random() } }));
}
