import type { Sentiment } from "../../supabase/functions/_shared/sentiment";

export type { Sentiment };
export const SENTIMENTS: Sentiment[] = ["Positif", "Netral", "Negatif"];

export type MoodRow = { mood_value: number; recorded_at: string; activities?: string[] | null };
export type JournalRow = {
  journal_id: number;
  content: string;
  created_at: string;
  // Array (relasi 1-n) atau objek (relasi 1-1 setelah journal_id UNIQUE), tergantung deteksi PostgREST
  sentiment_analysis?: { sentiment: Sentiment; emotion?: string | null }[] | { sentiment: Sentiment; emotion?: string | null } | null;
};

export type Journal = { id: number; content: string; sentiment: Sentiment | null; emotion?: string | null };
/** Satu hari catatan: rata-rata mood hari itu + semua jurnal hari itu. */
export type DayEntry = { date: string; mood: number | null; journals: Journal[]; activities?: string[] };

/** Tanggal lokal YYYY-MM-DD (bukan UTC, agar jurnal jam 01.00 WIB tidak masuk hari sebelumnya). */
export const dayKey = (d: Date | string) => new Date(d).toLocaleDateString("en-CA");

export function mergeEntries(moods: MoodRow[], journals: JournalRow[]): DayEntry[] {
  const days = new Map<string, { moods: number[]; journals: Journal[]; activities: Set<string> }>();
  const day = (k: string) => days.get(k) ?? days.set(k, { moods: [], journals: [], activities: new Set() }).get(k)!;
  for (const m of moods) {
    const d = day(dayKey(m.recorded_at));
    d.moods.push(m.mood_value);
    for (const a of m.activities ?? []) d.activities.add(a);
  }
  for (const j of journals)
    day(dayKey(j.created_at)).journals.push({
      id: j.journal_id,
      content: j.content,
      sentiment: [j.sentiment_analysis].flat()[0]?.sentiment ?? null,
      emotion: [j.sentiment_analysis].flat()[0]?.emotion ?? null,
    });
  return Array.from(days.entries())
    .map(([date, d]) => ({
      date,
      mood: d.moods.length ? d.moods.reduce((a, b) => a + b, 0) / d.moods.length : null,
      journals: d.journals,
      activities: Array.from(d.activities),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export type HistoryFilter = { from?: string; to?: string; sentiment?: Sentiment | "" };

export function filterEntries(entries: DayEntry[], f: HistoryFilter): DayEntry[] {
  return entries.filter(
    (e) =>
      (!f.from || e.date >= f.from) &&
      (!f.to || e.date <= f.to) &&
      (!f.sentiment || e.journals.some((j) => j.sentiment === f.sentiment)),
  );
}

/** Deret mood harian `days` hari terakhir (hari tanpa mood = null, garis grafik terputus). */
export function trendSeries(entries: DayEntry[], days: number, now = new Date()) {
  const byDate = new Map(entries.map((e) => [e.date, e.mood]));
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1 - i));
    const mood = byDate.get(dayKey(d));
    return {
      date: dayKey(d),
      label: d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
      mood: mood == null ? null : Math.round(mood * 10) / 10,
    };
  });
}

/** Ringkasan 7 hari terakhir untuk kartu Personal Dashboard. */
export function weeklySummary(entries: DayEntry[], now = new Date()) {
  const from = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6));
  const week = entries.filter((e) => e.date >= from && e.date <= dayKey(now));
  const moods = week.map((e) => e.mood).filter((m): m is number => m != null);
  const counts = new Map<Sentiment, number>();
  for (const j of week.flatMap((e) => e.journals))
    if (j.sentiment) counts.set(j.sentiment, (counts.get(j.sentiment) ?? 0) + 1);
  const dominant = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  return {
    averageMood: moods.length ? moods.reduce((a, b) => a + b, 0) / moods.length : null,
    dominantSentiment: dominant,
    daysLogged: week.length,
    counts: SENTIMENTS.map((s) => ({ sentiment: s, count: counts.get(s) ?? 0 })),
  };
}

/** Sel kalender satu bulan (Senin pertama), termasuk sel kosong sebelum tanggal 1. */
export function monthGrid(entries: DayEntry[], month: Date) {
  const byDate = new Map(entries.map((e) => [e.date, e]));
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7; // Senin = 0
  const cells: ({ date: string; day: number; mood: number | null; journals: number } | null)[] = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) {
    const date = dayKey(new Date(month.getFullYear(), month.getMonth(), d));
    const e = byDate.get(date);
    cells.push({ date, day: d, mood: e?.mood ?? null, journals: e?.journals.length ?? 0 });
  }
  return cells;
}

/** Jumlah hari beruntun mencatat, berakhir hari ini (atau kemarin bila hari ini belum mencatat). */
export function streak(entries: DayEntry[], now = new Date()) {
  const logged = new Set(entries.map((e) => e.date));
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!logged.has(dayKey(day))) day.setDate(day.getDate() - 1);
  let n = 0;
  while (logged.has(dayKey(day))) {
    n++;
    day.setDate(day.getDate() - 1);
  }
  return n;
}

const WEEKDAY_NAMES = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

/** Hari dalam seminggu dengan rata-rata mood tertinggi dalam `days` hari terakhir (butuh >= 2 hari bermood). */
export function bestWeekday(entries: DayEntry[], now = new Date(), days = 30) {
  const from = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - (days - 1)));
  const buckets = new Map<number, number[]>();
  for (const e of entries)
    if (e.mood != null && e.date >= from && e.date <= dayKey(now)) {
      const wd = new Date(`${e.date}T00:00`).getDay();
      buckets.set(wd, (buckets.get(wd) ?? []).concat(e.mood));
    }
  if (Array.from(buckets.values()).flat().length < 2) return null;
  const [wd, moods] = Array.from(buckets.entries())
    .map(([d, ms]) => [d, ms] as const)
    .sort((a, b) => b[1].reduce((x, y) => x + y, 0) / b[1].length - a[1].reduce((x, y) => x + y, 0) / a[1].length)[0];
  return { name: WEEKDAY_NAMES[wd], average: moods.reduce((a, b) => a + b, 0) / moods.length };
}

/** Selisih rata-rata mood 7 hari terakhir dibanding 7 hari sebelumnya; null bila salah satu minggu kosong. */
export function weekDelta(entries: DayEntry[], now = new Date()) {
  const avg = (fromOffset: number, toOffset: number) => {
    const lo = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - fromOffset));
    const hi = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - toOffset));
    const ms = entries.filter((e) => e.mood != null && e.date >= lo && e.date <= hi).map((e) => e.mood as number);
    return ms.length ? ms.reduce((a, b) => a + b, 0) / ms.length : null;
  };
  const current = avg(6, 0);
  const previous = avg(13, 7);
  return current == null || previous == null ? null : current - previous;
}

/** Hari beruntun terpanjang sepanjang catatan (bukan hanya yang sedang berjalan). */
export function longestStreak(entries: DayEntry[]) {
  const keys = Array.from(new Set(entries.map((e) => e.date))).sort();
  let best = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const k of keys) {
    const d = new Date(`${k}T00:00:00`);
    run = prev && Math.round((d.getTime() - prev.getTime()) / 864e5) === 1 ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

/** Jumlah kata di semua jurnal. */
export const totalWords = (entries: DayEntry[]) =>
  entries.reduce((n, e) => n + e.journals.reduce((m, j) => m + (j.content.trim() ? j.content.trim().split(/\s+/).length : 0), 0), 0);

/** Grid konsistensi: `weeks` kolom x 7 baris (Sen–Min), nilai 0–3 = tidak ada / mood / mood+jurnal / beberapa jurnal. */
export function consistencyGrid(entries: DayEntry[], weeks = 16, now = new Date()) {
  const byDate = new Map(entries.map((e) => [e.date, e]));
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(end);
  start.setDate(end.getDate() - ((end.getDay() + 6) % 7) - (weeks - 1) * 7); // Senin, `weeks` minggu lalu
  return Array.from({ length: weeks }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => {
      const day = new Date(start);
      day.setDate(start.getDate() + w * 7 + d);
      const key = dayKey(day);
      const e = byDate.get(key);
      const level = day > end ? -1 : !e ? 0 : e.journals.length > 1 ? 3 : e.journals.length === 1 && e.mood != null ? 2 : 1;
      return { key, level };
    }),
  );
}
