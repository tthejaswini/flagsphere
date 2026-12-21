import axios from 'axios';
import { errorText } from './lib';

// In production (Vercel), set VITE_API_URL to your Render backend URL.
// Locally it falls back to http://localhost:8000 automatically.
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

// --- AUTHENTICATION (Axios) ---
const authClient = axios.create({
  baseURL: BASE_URL,
});

export const login = (username, password) => {
  const formData = new URLSearchParams();
  formData.append('username', username);
  formData.append('password', password);
  return authClient.post('/auth/login', formData, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
  });
};

export const register = (username, email, display_name, password) => {
  return authClient.post('/auth/register', { username, email, display_name, password });
};

export const changePassword = (current_password, new_password) => {
  const token = localStorage.getItem('token');
  return authClient.post('/auth/change-password',
    { current_password, new_password },
    { headers: { Authorization: `Bearer ${token}` } }
  );
};

// --- CORE API (Fetch) ---
// This safely attaches your login token to every existing request
async function fetchJSON(endpoint, options = {}) {
  try {
    const token = localStorage.getItem('token');
    const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

    const res = await fetch(`${BASE_URL}${endpoint}`, {
      headers: { 
        "Content-Type": "application/json", 
        ...authHeaders,
        ...(options.headers || {}) 
      },
      ...options
    });
    
    if (res.status === 401 && token) {
      // The login expired (or the server restarted): clear it and send the user back to log in.
      ["token", "display_name", "email"].forEach(k => localStorage.removeItem(k));
      window.dispatchEvent(new Event("flagsphere:logout"));
    }
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: res.statusText }));
      // 422 = the server rejected a value; its detail is a list, so turn it into one sentence
      throw new Error(errorText({ response: { data: err } }, res.status === 429 ? "Too many requests. Please wait a minute." : "Request failed."));
    }
    
    if (res.status === 204) return null;
    return await res.json();
  } catch (error) {
    console.error(`API Error on [${endpoint}]:`, error);
    throw error;
  }
}

// Standalone export for the Audit logs page with date filters
export const getAuditLogs = (actor, flag_key, date_from, date_to) => {
  const p = new URLSearchParams();
  if (actor)     p.append("actor", actor);
  if (flag_key)  p.append("flag_key", flag_key);
  if (date_from) p.append("date_from", date_from);
  if (date_to)   p.append("date_to", date_to);
  const qs = p.toString();
  
  // Wrap response in a 'data' object so it behaves smoothly with the UI
  return fetchJSON(`/audit-logs${qs ? `?${qs}` : ""}`).then(data => ({ data }));
};

// --- MAIN API EXPORT ---
export const api = {
  getHealth: () => fetchJSON("/health"),

  // Environments
  getEnvironments: () => fetchJSON("/environments"),
  createEnvironment: (data) => fetchJSON("/environments", { method: "POST", body: JSON.stringify(data) }),
  updateEnvironment: (id, data) => fetchJSON(`/environments/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteEnvironment: (id) => fetchJSON(`/environments/${id}`, { method: "DELETE" }),

  // Flags
  getFlags:   (env)       => fetchJSON(`/flags${env ? `?environment=${env}` : ""}`),
  getFlag:    (key)       => fetchJSON(`/flags/${key}`),
  createFlag: (data)      => fetchJSON("/flags", { method: "POST", body: JSON.stringify(data) }),
  updateFlag: (key, data) => fetchJSON(`/flags/${key}`, { method: "PUT", body: JSON.stringify(data) }),
  toggleFlag: (key)       => fetchJSON(`/flags/${key}/toggle`, { method: "POST" }),
  deleteFlag: (key)       => fetchJSON(`/flags/${key}`, { method: "DELETE" }),

  // Targeting & Rollouts
  addRule: (key, ruleData) =>
    fetchJSON(`/flags/${key}/rules`, { method: "POST", body: JSON.stringify(ruleData) }),
  updateRollout: (key, envKey, percentage, serveValue = true) =>
    fetchJSON(`/flags/${key}/rollout?environment_key=${envKey}&percentage=${percentage}&serve_value=${serveValue}`, { method: "PUT" }),
  deleteRule: (ruleId) => fetchJSON(`/rules/${ruleId}`, { method: "DELETE" }),
  addUserGroup: (userId, groupName) =>
    fetchJSON(`/users/groups?user_id=${encodeURIComponent(userId)}&group_name=${encodeURIComponent(groupName)}`, { method: "POST" }),

  // Evaluation
  evaluate: (flagKey, envKey, userId, groups = []) =>
    fetchJSON("/evaluate", {
      method: "POST",
      body: JSON.stringify({ flag_key: flagKey, environment: envKey, user_context: { user_id: userId, groups } })
    }),

  // Audit Logs (legacy fallback)
  getAuditLogs: (flagKey, actor) => getAuditLogs(actor, flagKey, null, null).then(res => res.data),

  // Analytics
  getAnalytics:  (key, env = "production") => fetchJSON(`/analytics/flags/${key}?environment_key=${env}`),
  flushAnalytics: () => fetchJSON("/analytics/flush", { method: "POST" }),

  // Technical Debt & Cleanup
  getCleanupSuggestions: () => fetchJSON("/cleanup/suggestions"),
  markReviewed: (flagId)    => fetchJSON(`/cleanup/review/${flagId}`, { method: "POST" })
};