"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { readTheme, saveTheme } from "@/lib/theme";

const systemDark = () => window.matchMedia("(prefers-color-scheme: dark)").matches;

/** Tombol cepat terang/gelap. Pilihan "ikuti sistem" tetap ada di halaman Profil. */
export function ThemeToggle() {
  const [dark, setDark] = useState<boolean | null>(null);
  useEffect(() => {
    const t = readTheme();
    setDark(t === "system" ? systemDark() : t === "dark");
  }, []);

  if (dark === null) return <span className="h-11 w-11" aria-hidden="true" />;
  return (
    <button type="button" onClick={() => { saveTheme(dark ? "light" : "dark"); setDark(!dark); }}
      aria-label={dark ? "Ganti ke mode terang" : "Ganti ke mode gelap"} title={dark ? "Mode terang" : "Mode gelap"}
      className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-ink transition-colors duration-150 hover:bg-brand-50 hover:text-brand-700">
      <Icon name={dark ? "sun" : "moon"} className="h-5 w-5" />
    </button>
  );
}
