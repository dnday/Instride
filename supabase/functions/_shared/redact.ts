// Redaksi identitas sebelum teks jurnal (data kesehatan, UU 27/2022) dikirim ke penyedia AI di luar infrastruktur Instride.
// Acuan daftar pengenal: HIPAA Safe Harbor, 45 CFR §164.514(b)(2). Lihat PRIVASI_DAN_DASAR_KLINIS.md bagian 5.
// Prinsip: lebih baik terlalu banyak yang disamarkan daripada ada identitas yang bocor. Teks asli tidak pernah dikirim.

// Kata berhuruf kapital yang lazim dan tidak menunjuk orang atau tempat tertentu
const KEEP = new Set(
  [
    "aku", "saya", "gue", "gw", "kamu", "dia", "mereka", "kami", "kita", "tuhan", "allah", "instride",
    "senin", "selasa", "rabu", "kamis", "jumat", "sabtu", "minggu",
    "januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember",
    "uts", "uas", "ipk", "ips", "sks", "krs", "kkn", "ta", "pr", "ok", "oke",
  ],
);

export type RedactOptions = { names?: string[] };

export function redact(text: string, opts: RedactOptions = {}): string {
  let out = text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[email]")
    .replace(/\bhttps?:\/\/\S+|\bwww\.\S+/gi, "[tautan]")
    .replace(/(^|\s)@\w{2,}/g, "$1[akun]")
    // NIM UGM, mis. 24/533842/TK/59152
    .replace(/\b\d{2}\/\d{5,6}\/[A-Za-z]{2}\/\d{4,5}\b/g, "[NIM]")
    // Nomor HP Indonesia (+62 / 62 / 08), boleh dengan spasi atau tanda hubung
    .replace(/(\+?62|0)8[\d\s-]{7,14}\d/g, "[nomor]")
    // Deret angka panjang lain (NIK, nomor rekening, dsb.)
    .replace(/\b\d{6,}\b/g, "[angka]");

  // Nama pemilik akun, kata per kata (huruf besar-kecil diabaikan)
  for (const part of (opts.names ?? []).flatMap((n) => n.split(/\s+/))) {
    if (part.length >= 3) out = out.replace(new RegExp(`\\b${escapeRe(part)}\\b`, "gi"), "[nama]");
  }

  // Kata berhuruf kapital di tengah kalimat dianggap nama orang/tempat
  out = out.replace(/([^.!?\n]\s+)([A-Z][A-Za-zÀ-ɏ'-]+)/g, (m, pre: string, word: string) =>
    KEEP.has(word.toLowerCase()) ? m : `${pre}[nama]`,
  );
  return out;
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
