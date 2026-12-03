import { describe, expect, it } from "vitest";

import { activityInsight } from "./activities";

const day = (i: number, mood: number, activities: string[]) => ({ date: `2026-11-${10 + i}`, mood, journals: [], activities });

describe("activityInsight", () => {
  it("null bila data tiap kelompok belum cukup", () => {
    expect(activityInsight([day(1, 4, ["tidur"]), day(2, 2, [])])).toBeNull();
  });
  it("memilih aktivitas dengan selisih rata-rata terbesar", () => {
    const entries = [
      day(1, 5, ["tidur"]), day(2, 4, ["tidur"]), day(3, 4, ["tidur", "kuliah"]),
      day(4, 2, ["kuliah"]), day(5, 2, []), day(6, 3, ["kuliah"]),
    ];
    expect(activityInsight(entries)).toEqual({ id: "tidur", withAvg: 13 / 3, withoutAvg: 7 / 3 });
  });
});
