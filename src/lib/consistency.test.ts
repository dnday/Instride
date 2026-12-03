import { consistencyGrid, longestStreak, totalWords, type DayEntry } from "./history";

const e = (date: string, journals: string[] = [], mood: number | null = 3): DayEntry => ({
  date, mood, journals: journals.map((content, i) => ({ id: i, content, created_at: date, sentiment: null, emotion: null }) as never),
});

describe("statistik konsistensi", () => {
  it("menghitung hari beruntun terpanjang, bukan yang terakhir", () => {
    expect(longestStreak([e("2026-11-01"), e("2026-11-02"), e("2026-11-03"), e("2026-11-10"), e("2026-11-11")])).toBe(3);
    expect(longestStreak([])).toBe(0);
  });
  it("menjumlah kata jurnal", () => {
    expect(totalWords([e("2026-11-01", ["satu dua tiga", "  "]), e("2026-11-02", ["empat"])])).toBe(4);
  });
  it("grid 16 minggu x 7 hari dengan level aktivitas dan hari mendatang -1", () => {
    const now = new Date(2026, 11, 3); // Kamis
    const g = consistencyGrid([e("2026-12-01", ["a"]), e("2026-12-02")], 16, now);
    expect(g).toHaveLength(16);
    const last = g[15];
    expect(last.map((c) => c.level)).toEqual([0, 2, 1, 0, -1, -1, -1]);
  });
});
