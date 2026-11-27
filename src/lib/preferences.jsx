import { createContext, useContext, useEffect, useMemo, useState } from "react";

const LANG_KEY = "trackard.lang";
const THEME_KEY = "trackard.theme";

const PreferencesContext = createContext(null);

const read = (key, fallback) => {
  if (typeof window === "undefined") return fallback;
  return window.localStorage.getItem(key) || fallback;
};

export function PreferencesProvider({ children }) {
  const [lang, setLang] = useState(() => read(LANG_KEY, "fr"));
  const [theme, setTheme] = useState(() => read(THEME_KEY, "light"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = lang;
    window.localStorage.setItem(LANG_KEY, lang);
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      theme,
      setLang,
      setTheme,
      toggleLang: () => setLang((current) => (current === "fr" ? "en" : "fr")),
      toggleTheme: () => setTheme((current) => (current === "dark" ? "light" : "dark")),
      tr: (fr, en) => (lang === "en" ? en : fr),
    }),
    [lang, theme]
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  return (
    useContext(PreferencesContext) || {
      lang: "fr",
      theme: "light",
      setLang: () => {},
      setTheme: () => {},
      toggleLang: () => {},
      toggleTheme: () => {},
      tr: (fr) => fr,
    }
  );
}