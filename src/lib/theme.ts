export type Theme = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "instride-theme";

/** Skrip inline untuk `beforeInteractive`: menyetel `data-theme` sebelum paint agar tidak berkedip. */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export function readTheme(): Theme {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    if (v === "light" || v === "dark") return v;
  } catch {
    // Private window atau storage diblokir: fallback ke preferensi sistem
  }
  return "system";
}

export function applyTheme(theme: Theme) {
  if (typeof document === "undefined") return;
  if (theme === "light" || theme === "dark") {
    document.documentElement.dataset.theme = theme;
  } else {
    delete document.documentElement.dataset.theme;
  }
}

export function saveTheme(theme: Theme) {
  try {
    if (theme === "system") {
      localStorage.removeItem(THEME_STORAGE_KEY);
    } else {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    }
  } catch {
    // Abaikan kegagalan storage; tetap terapkan di sesi aktif
  }
  applyTheme(theme);
}
