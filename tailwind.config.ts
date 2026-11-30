import type { Config } from "tailwindcss";

const withAlpha = (token: string) => `rgb(var(${token}) / <alpha-value>)`;

const config: Config = {
  // Hover hanya di perangkat yang punya hover; di layar sentuh :hover tidak "tersangkut" (better-ui)
  future: { hoverOnlyWhenSupported: true },
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      // Nilai warna berasal dari CSS custom properties di src/app/globals.css (:root)
      // agar tema gelap (#62) cukup menambah override variabel tanpa menyentuh komponen.
      // Teks & tombol memakai brand-700 agar kontras >= 4.5:1 (WCAG AA);
      // brand / brand-500 (#4FA7A1) hanya untuk aksen dekoratif karena teks putih di atasnya 2.85:1.
      colors: {
        brand: {
          50: withAlpha("--brand-50"),
          100: withAlpha("--brand-100"),
          200: withAlpha("--brand-200"),
          500: withAlpha("--brand-500"),
          DEFAULT: withAlpha("--brand-500"),
          700: withAlpha("--brand-700"),
          900: withAlpha("--brand-900"),
        },
        surface: {
          DEFAULT: withAlpha("--surface"),
          raised: withAlpha("--surface-raised"),
        },
        ink: withAlpha("--ink"),
        muted: withAlpha("--muted"),
        neutral: withAlpha("--neutral"),
        negative: {
          DEFAULT: withAlpha("--negative"),
          tint: withAlpha("--negative-tint"),
        },
        "on-brand": withAlpha("--on-brand"),
        band: withAlpha("--band"),
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        // Judul memakai font yang sama (tebal), kelas font-serif dipertahankan agar tidak perlu ubah semua komponen
        serif: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
export default config;
