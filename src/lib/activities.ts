import type { DayEntry } from "@/lib/history";
import type { IconName } from "@/components/Icon";

/** Tag aktivitas harian (tidur: Triantafillou dkk. 2019; olahraga: Chekroud dkk. 2018); nilai harus sama dengan CHECK moods_activities_check di database. */
export const ACTIVITIES: { id: string; label: string; icon: IconName }[] = [
  { id: "tidur", label: "Tidur cukup", icon: "moon" },
  { id: "olahraga", label: "Olahraga", icon: "flame" },
  { id: "kuliah", label: "Kuliah", icon: "book" },
  { id: "tugas", label: "Tugas menumpuk", icon: "pen" },
  { id: "teman", label: "Bareng teman", icon: "user" },
  { id: "keluarga", label: "Keluarga", icon: "heart" },
  { id: "istirahat", label: "Istirahat", icon: "leaf" },
  { id: "begadang", label: "Begadang", icon: "sun" },
];

export const activityLabel = (id: string) => ACTIVITIES.find((a) => a.id === id)?.label ?? id;

/** Minimal hari per kelompok supaya perbandingan tidak berasal dari satu-dua catatan saja. */
export const MIN_DAYS = 3;

/**
 * Aktivitas dengan selisih rata-rata mood terbesar antara hari dengan dan tanpa aktivitas itu.
 * Hanya deskriptif (bukan sebab-akibat); null bila tiap kelompok belum punya MIN_DAYS hari.
 */
export function activityInsight(entries: DayEntry[]): { id: string; withAvg: number; withoutAvg: number } | null {
  const days = entries.filter((e) => e.mood != null);
  let best: { id: string; withAvg: number; withoutAvg: number } | null = null;
  for (const { id } of ACTIVITIES) {
    const withA = days.filter((e) => e.activities?.includes(id)).map((e) => e.mood as number);
    const without = days.filter((e) => !e.activities?.includes(id)).map((e) => e.mood as number);
    if (withA.length < MIN_DAYS || without.length < MIN_DAYS) continue;
    const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const cand = { id, withAvg: avg(withA), withoutAvg: avg(without) };
    if (!best || Math.abs(cand.withAvg - cand.withoutAvg) > Math.abs(best.withAvg - best.withoutAvg)) best = cand;
  }
  return best && Math.abs(best.withAvg - best.withoutAvg) >= 0.05 ? best : null;
}
