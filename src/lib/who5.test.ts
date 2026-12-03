import { describe, expect, it } from "vitest";

import { who5Due, who5Level, who5Score } from "./who5";

describe("WHO-5", () => {
  it("skor = jumlah x 4", () => {
    expect(who5Score([5, 5, 5, 5, 5])).toBe(100);
    expect(who5Score([3, 2, 3, 2, 3])).toBe(52);
  });
  it("ambang Topp dkk. 2015: <= 28 sangat rendah, <= 50 rendah", () => {
    expect(who5Level(28).level).toBe("sangat-rendah");
    expect(who5Level(50).level).toBe("rendah");
    expect(who5Level(52).level).toBe("baik");
  });
  it("jatuh tempo setelah 14 hari atau bila belum pernah", () => {
    const now = Date.parse("2026-12-15T00:00:00Z");
    expect(who5Due(null, now)).toBe(true);
    expect(who5Due("2026-12-02T00:00:00Z", now)).toBe(false);
    expect(who5Due("2026-12-01T00:00:00Z", now)).toBe(true);
  });
});
