type WeekStat = { average_mood: number | null; negative_percentage: number | null };

/**
 * Peringatan bila rata-rata mood turun atau porsi sentimen negatif naik dibanding minggu lalu.
 * Tidak ada ambang buatan: setiap penurunan ditampilkan apa adanya beserta besarnya, keputusan tetap di konselor.
 */
export function trendAlert(latest: WeekStat, prev: WeekStat | null): string | null {
  if (!prev) return null;
  const parts: string[] = [];
  if (latest.average_mood != null && prev.average_mood != null) {
    const d = Number(latest.average_mood) - Number(prev.average_mood);
    if (d < 0) parts.push(`rata-rata mood turun ${Math.abs(d).toFixed(1).replace(".", ",")} poin`);
  }
  if (latest.negative_percentage != null && prev.negative_percentage != null) {
    const d = Number(latest.negative_percentage) - Number(prev.negative_percentage);
    if (d > 0) parts.push(`jurnal bernada negatif naik ${d.toFixed(0)} poin persen`);
  }
  return parts.length ? `Dibanding minggu lalu, ${parts.join(" dan ")}.` : null;
}
