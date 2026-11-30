// Warna per mood (inspirasi How We Feel): hangat untuk mood rendah, sejuk untuk mood tinggi.
// Dipakai konsisten di form, riwayat, kalender, dan grafik. Teks tidak pernah ditaruh di atas warna ini;
// label tetap memakai warna ink agar kontras terjaga.
export const MOOD_LABELS: Record<number, string> = {
  1: "Sangat buruk",
  2: "Buruk",
  3: "Biasa",
  4: "Baik",
  5: "Sangat baik",
};

export const MOOD_COLORS: Record<number, { fill: string; tint: string }> = {
  1: { fill: "#E84C3D", tint: "#FCE2DE" },
  2: { fill: "#4A86E8", tint: "#DEEAFC" },
  3: { fill: "#9678E6", tint: "#ECE6FC" },
  4: { fill: "#34A862", tint: "#DCF4E5" },
  5: { fill: "#F7BE28", tint: "#FEF3D2" },
};

/** Warna untuk nilai mood rata-rata (1..5, boleh pecahan). */
export const moodColor = (v: number) => MOOD_COLORS[Math.min(5, Math.max(1, Math.round(v)))];
