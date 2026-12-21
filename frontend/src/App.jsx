import React, { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Sidebar  from "./components/Sidebar";
import Navbar   from "./components/Navbar";

import LandingPage  from "./pages/LandingPage";
import LoginPage    from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

import DashboardPage    from "./pages/DashboardPage";
import FlagsPage        from "./pages/FlagsPage";
import FlagDetailPage   from "./pages/FlagDetailPage";
import EnvironmentsPage from "./pages/EnvironmentsPage";
import AuditLogPage     from "./pages/AuditLogPage";
import SandboxPage      from "./pages/SandboxPage";
import AnalyticsPage    from "./pages/AnalyticsPage";
import CleanupPage      from "./pages/CleanupPage";
import SettingsPage     from "./pages/SettingsPage";
import TeamPage         from "./pages/TeamPage";

// Shell shown when authenticated
function AuthenticatedShell({ onLogout }) {
  const [activeEnv, setActiveEnv] = useState("development");
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="shell">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="shell-main">
        <Navbar activeEnv={activeEnv} setActiveEnv={setActiveEnv} onLogout={onLogout} onMenu={() => setMenuOpen(true)} />
        <main className="shell-scroll">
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
            <Route path="/team"         element={<TeamPage />} />
            <Route path="*"             element={<Navigate to="/dashboard" replace />} />
          </Routes>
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
