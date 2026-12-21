import React, { useState, useEffect, Suspense, lazy } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";

import Sidebar  from "./components/Sidebar";
import Navbar   from "./components/Navbar";
import Toaster  from "./components/Toaster";
import ErrorBoundary from "./components/ErrorBoundary";

import LandingPage  from "./pages/LandingPage";
import LoginPage    from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

const DashboardPage = lazy(() => import("./pages/DashboardPage"));
const FlagsPage = lazy(() => import("./pages/FlagsPage"));
const FlagDetailPage = lazy(() => import("./pages/FlagDetailPage"));
const EnvironmentsPage = lazy(() => import("./pages/EnvironmentsPage"));
const AuditLogPage = lazy(() => import("./pages/AuditLogPage"));
const SandboxPage = lazy(() => import("./pages/SandboxPage"));
const AnalyticsPage = lazy(() => import("./pages/AnalyticsPage"));
const CleanupPage = lazy(() => import("./pages/CleanupPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));

// Shell shown when authenticated
const TITLES = { dashboard: "Overview", flags: "Feature Flags", sandbox: "Sandbox", analytics: "Analytics", environments: "Environments", cleanup: "Cleanup", audit: "Audit Log", settings: "Settings" };

// Keep the browser tab title in step with the page.
function useTitle() {
  const { pathname } = useLocation();
  useEffect(() => {
    const [first, second] = pathname.split("/").filter(Boolean);
    const page = first === "flags" && second ? second : TITLES[first];
    document.title = page ? `${page} · FlagSphere` : "FlagSphere";
  }, [pathname]);
}

function AuthenticatedShell({ onLogout }) {
  useTitle();
  const [activeEnv, setActiveEnv] = useState(() => localStorage.getItem("def_env") || "development");
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="shell">
      <Toaster />
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="shell-main">
        <Navbar activeEnv={activeEnv} setActiveEnv={setActiveEnv} onLogout={onLogout} onMenu={() => setMenuOpen(true)} />
        <main className="shell-scroll">
          <ErrorBoundary>
          <Suspense fallback={<div className="center-note">Loading…</div>}>
          <Routes>
            <Route path="/dashboard"    element={<DashboardPage  activeEnv={activeEnv} />} />
            <Route path="/flags"        element={<FlagsPage      activeEnv={activeEnv} />} />
            <Route path="/flags/:key"   element={<FlagDetailPage activeEnv={activeEnv} />} />
            <Route path="/environments" element={<EnvironmentsPage />} />
            <Route path="/audit"        element={<AuditLogPage />} />
            <Route path="/sandbox"      element={<SandboxPage   activeEnv={activeEnv} />} />
            <Route path="/analytics"    element={<AnalyticsPage activeEnv={activeEnv} />} />
            <Route path="/cleanup"      element={<CleanupPage />} />
            <Route path="/settings"     element={<SettingsPage onLogout={onLogout} />} />
            <Route path="*"             element={<Navigate to="/dashboard" replace />} />
          </Routes>
          </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem("token"));

  const handleLogin  = (newToken) => setToken(newToken);
  // api.js fires this when the server says the login has expired.
  useEffect(() => {
    const out = () => setToken(null);
    window.addEventListener("flagsphere:logout", out);
    return () => window.removeEventListener("flagsphere:logout", out);
  }, []);
  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("display_name");
    localStorage.removeItem("email");
    setToken(null);
  };

  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}>
      <Routes>
        <Route path="/"        element={token ? <Navigate to="/dashboard" replace /> : <LandingPage />} />
        <Route path="/login"   element={token ? <Navigate to="/dashboard" replace /> : <LoginPage onLogin={handleLogin} />} />
        <Route path="/register" element={token ? <Navigate to="/dashboard" replace /> : <RegisterPage onLogin={handleLogin} />} />
        <Route path="/*"       element={token ? <AuthenticatedShell onLogout={handleLogout} /> : <Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
