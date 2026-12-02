// Ekspor data pribadi (#66): hak portabilitas data menurut UU No. 27/2022.
// Logika murni (tanpa jaringan/DOM) supaya mudah diuji. Pengambilan data hanya membaca tabel yang sudah
// dibatasi RLS ke pemiliknya, jadi tidak ada migration baru.

export type MoodRow = { mood_value: number; recorded_at: string };

type SentimentRel = { sentiment: string; source?: string | null; analyzed_at?: string | null };
export type JournalRow = {
  journal_id: number;
  content: string;
  created_at: string;
  // Array (relasi 1-n) atau objek (relasi 1-1 setelah journal_id UNIQUE), tergantung deteksi PostgREST
  sentiment_analysis?: SentimentRel[] | SentimentRel | null;
};

export type ExportBundle = {
  exported_at: string;
  account: { name: string; email: string };
  moods: { recorded_at: string; mood_value: number }[];
  journals: {
    id: number;
    created_at: string;
    content: string;
    sentiment: string | null;
    sentiment_source: string | null;
    analyzed_at: string | null;
  }[];
};

export function buildExport(
  account: { name: string | null; email: string | null },
  moods: MoodRow[],
  journals: JournalRow[],
  now = new Date(),
): ExportBundle {
  return {
    exported_at: now.toISOString(),
    account: { name: account.name ?? "", email: account.email ?? "" },
    moods: moods
      .map((m) => ({ recorded_at: m.recorded_at, mood_value: m.mood_value }))
      .sort((a, b) => a.recorded_at.localeCompare(b.recorded_at)),
    journals: journals
      .map((j) => {
        const s = [j.sentiment_analysis].flat()[0];
        return {
          id: j.journal_id,
          created_at: j.created_at,
          content: j.content,
          sentiment: s?.sentiment ?? null,
          sentiment_source: s?.source ?? null,
          analyzed_at: s?.analyzed_at ?? null,
        };
      })
      .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id),
  };
}

/** Jumlah catatan yang diekspor (mood + jurnal). */
export const countRecords = (b: ExportBundle) => b.moods.length + b.journals.length;

export const toJson = (b: ExportBundle) => JSON.stringify(b, null, 2);

/**
 * Sel teks CSV: dikutip bila perlu (RFC 4180) dan dinetralkan dari injeksi rumus. Sel yang diawali = + - @ tab
 * atau CR dibaca Excel/Sheets sebagai rumus, jadi diberi apostrof di depan.
 */
export function csvText(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

export const CSV_HEADER = ["jenis", "waktu", "nilai_mood", "isi_jurnal", "sentimen", "sumber_sentimen", "dianalisis_pada"];

/** Satu tabel datar (satu baris per mood atau jurnal, urut waktu) agar langsung terbuka rapi di spreadsheet. */
export function toCsv(b: ExportBundle): string {
  const rows: { time: string; cells: string[] }[] = [
    ...b.moods.map((m) => ({
      time: m.recorded_at,
      cells: ["mood", m.recorded_at, String(m.mood_value), "", "", "", ""],
    })),
    ...b.journals.map((j) => ({
      time: j.created_at,
      cells: ["jurnal", j.created_at, "", csvText(j.content), j.sentiment ?? "", j.sentiment_source ?? "", j.analyzed_at ?? ""],
    })),
  ].sort((a, b) => a.time.localeCompare(b.time));
  const lines = [CSV_HEADER.join(","), ...rows.map((r) => r.cells.join(","))];
  // BOM agar Excel membaca UTF-8 (huruf non-ASCII); CRLF sesuai RFC 4180
  return `﻿${lines.join("\r\n")}\r\n`;
}

export const exportFilename = (ext: "csv" | "json", now = new Date()) =>
  `instride-data-${now.toLocaleDateString("en-CA")}.${ext}`;

const PAGE = 1000;

/** Ambil semua halaman: PostgREST membatasi satu respons (default 1000 baris), jadi diulang sampai habis. */
export async function fetchAllPages<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await page(from, from + PAGE - 1);
    if (error) throw error;
    all.push(...(data ?? []));
    if (!data || data.length < PAGE) return all;
  }
}
