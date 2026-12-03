/**
 * WHO-5 Well-Being Index (WHO Collaborating Centre in Mental Health, Psychiatric Centre North Zealand).
 * Skor = jumlah 5 butir (0-5) x 4 -> 0-100. Ambang dari tinjauan sistematis Topp dkk. (2015, Psychother Psychosom 84:167-176):
 * <= 50 kesejahteraan rendah (disarankan pemeriksaan lanjutan), <= 28 kemungkinan depresi.
 * Versi Indonesia divalidasi Latifa dkk. (2023, JP3I). Bukan alat diagnosis.
 */
export const WHO5_ITEMS = [
  "Saya merasa ceria dan bersemangat",
  "Saya merasa tenang dan santai",
  "Saya merasa aktif dan bertenaga",
  "Saya bangun dengan perasaan segar dan cukup istirahat",
  "Kehidupan sehari-hari saya dipenuhi hal-hal yang menarik minat saya",
] as const;

export const WHO5_OPTIONS = [
  { value: 5, label: "Sepanjang waktu" },
  { value: 4, label: "Sebagian besar waktu" },
  { value: 3, label: "Lebih dari separuh waktu" },
  { value: 2, label: "Kurang dari separuh waktu" },
  { value: 1, label: "Sesekali" },
  { value: 0, label: "Tidak pernah" },
] as const;

/** Interval pengisian ulang: WHO-5 menanyakan dua minggu terakhir. */
export const WHO5_INTERVAL_DAYS = 14;

export const who5Score = (items: number[]) => items.reduce((a, b) => a + b, 0) * 4;

export function who5Level(score: number): { level: "baik" | "rendah" | "sangat-rendah"; title: string; text: string } {
  if (score <= 28)
    return {
      level: "sangat-rendah",
      title: "Kesejahteraanmu sedang sangat rendah",
      text: "Skor serendah ini sering berkaitan dengan gejala depresi. Ini bukan diagnosis, tetapi sebaiknya kamu bicara dengan konselor atau psikolog.",
    };
  if (score <= 50)
    return {
      level: "rendah",
      title: "Kesejahteraanmu sedang rendah",
      text: "Dua minggu terakhir sepertinya berat buatmu. Bicara dengan konselor bisa membantu, dan latihan singkat di halaman Bantuan bisa jadi awal yang baik.",
    };
  return {
    level: "baik",
    title: "Kesejahteraanmu cukup baik",
    text: "Teruskan hal-hal yang membuatmu merasa baik. Isi lagi dua minggu dari sekarang untuk melihat perubahannya.",
  };
}

/** Sudah waktunya mengisi lagi? (belum pernah, atau terakhir >= 14 hari lalu) */
export const who5Due = (lastIso: string | null, now = Date.now()) =>
  !lastIso || now - new Date(lastIso).getTime() >= WHO5_INTERVAL_DAYS * 864e5;
