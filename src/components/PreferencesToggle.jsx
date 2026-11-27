import { Languages, Moon, Sun } from "lucide-react";
import { usePreferences } from "@/lib/preferences";

export default function PreferencesToggle({ compact = false }) {
  const { theme, toggleTheme, lang, toggleLang } = usePreferences();

  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={toggleLang}
        aria-label={lang === "fr" ? "Switch to English" : "Passer en français"}
        className="inline-flex items-center gap-1 rounded-full border border-border bg-card px-2.5 py-2 text-[11px] font-bold uppercase tracking-wide text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <Languages className="h-3.5 w-3.5" />
        {lang === "fr" ? "FR" : "EN"}
      </button>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={theme === "dark" ? "Activer le mode clair" : "Activer le mode sombre"}
        className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-2 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        {compact ? null : <span className="hidden sm:inline">{theme === "dark" ? "Clair" : "Sombre"}</span>}
      </button>
    </div>
  );
}