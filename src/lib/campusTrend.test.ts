import { describe, expect, it } from "vitest";

import { trendAlert } from "./campusTrend";

const week = (mood: number | null, neg: number | null) => ({
  period: "2026-11-23T00:00:00Z", average_mood: mood, total_journals: 20, active_students: 12,
  positive_percentage: 50, neutral_percentage: 30, negative_percentage: neg,
});

describe("trendAlert", () => {
  it("diam tanpa minggu pembanding atau bila membaik", () => {
    expect(trendAlert(week(3.5, 20), null)).toBeNull();
    expect(trendAlert(week(3.8, 15), week(3.5, 20))).toBeNull();
  });
  it("menyebut penurunan mood dan kenaikan sentimen negatif", () => {
    expect(trendAlert(week(3.1, 30), week(3.6, 20))).toBe(
      "Dibanding minggu lalu, rata-rata mood turun 0,5 poin dan jurnal bernada negatif naik 10 poin persen.",
    );
  });
});
