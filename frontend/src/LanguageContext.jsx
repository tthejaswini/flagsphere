import React, { createContext, useContext, useState, useEffect } from "react";
import T, { detectLanguage, LANGUAGES } from "./i18n";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(detectLanguage);

  // Apply RTL direction + persist to localStorage whenever lang changes
  useEffect(() => {
    localStorage.setItem("lang", lang);
    const isRtl = LANGUAGES.find((l) => l.code === lang)?.rtl || false;
    document.documentElement.dir = isRtl ? "rtl" : "ltr";
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (code) => {
    if (LANGUAGES.find((l) => l.code === code)) setLangState(code);
  };

  // t(key) returns translated string, falls back to English
  const t = (key) => T[lang]?.[key] ?? T["en"][key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t, languages: LANGUAGES }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used inside LanguageProvider");
  return ctx;
}

// Reusable language picker dropdown component
export function LanguagePicker({ dark = true }) {
  const { lang, setLang, languages } = useLanguage();

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <select
        value={lang}
        onChange={(e) => setLang(e.target.value)}
        style={{
          background:   dark ? "rgba(255,255,255,0.08)" : "rgba(99,102,241,0.1)",
          border:       dark ? "1px solid rgba(255,255,255,0.15)" : "1px solid rgba(99,102,241,0.3)",
          color:        dark ? "#fff" : "var(--accent)",
          borderRadius: 8,
          padding:      "6px 30px 6px 10px",
          fontSize:     13,
          cursor:       "pointer",
          fontFamily:   "inherit",
          outline:      "none",
          appearance:   "none",
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 24 24' fill='none' stroke='${dark ? '%23ffffff' : '%234f46e5'}' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E")`,
          backgroundRepeat:   "no-repeat",
          backgroundPosition: "right 8px center",
        }}
      >
        {languages.map((l) => (
          <option key={l.code} value={l.code}
            style={{ background: dark ? "#1e1b4b" : "#fff", color: dark ? "#fff" : "var(--text)" }}>
            {l.native}
          </option>
        ))}
      </select>
    </div>
  );
}
