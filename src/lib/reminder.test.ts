import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DEFAULT_REMINDER_TIME,
  isReminderDue,
  isValidReminderTime,
  localDateKey,
  readReminderSettings,
  saveReminderSettings,
} from "./reminder";

describe("reminder helpers", () => {
  afterEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("memvalidasi format jam HH:MM 24 jam", () => {
    expect(isValidReminderTime("08:30")).toBe(true);
    expect(isValidReminderTime("20:00")).toBe(true);
    expect(isValidReminderTime("23:59")).toBe(true);
    expect(isValidReminderTime("24:00")).toBe(false);
    expect(isValidReminderTime("8:30")).toBe(false);
    expect(isValidReminderTime("12:60")).toBe(false);
    expect(isValidReminderTime("")).toBe(false);
  });

  it("menyimpan dan membaca preferensi pengingat di localStorage dengan fallback aman", () => {
    expect(readReminderSettings()).toEqual({ enabled: false, time: DEFAULT_REMINDER_TIME });

    saveReminderSettings({ enabled: true, time: "21:15" });
    expect(readReminderSettings()).toEqual({ enabled: true, time: "21:15" });

    localStorage.setItem("instride-reminder-time", "invalid");
    expect(readReminderSettings()).toEqual({ enabled: true, time: DEFAULT_REMINDER_TIME });
  });

  it("menangani kegagalan localStorage tanpa melempar error", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("SecurityError");
    });

    expect(() => saveReminderSettings({ enabled: true, time: "19:00" })).not.toThrow();
    expect(readReminderSettings()).toEqual({ enabled: false, time: DEFAULT_REMINDER_TIME });
  });

  it("menentukan kapan pengingat jatuh tempo dengan tepat", () => {
    const now = new Date(2026, 10, 30, 20, 15, 0);
    const today = localDateKey(now);

    expect(isReminderDue(now, "20:00", null)).toBe(true);
    expect(isReminderDue(now, "20:15", null)).toBe(true);
    expect(isReminderDue(now, "20:30", null)).toBe(false);
    expect(isReminderDue(now, "17:00", null)).toBe(false);
    expect(isReminderDue(now, "20:00", today)).toBe(false);
    expect(isReminderDue(now, "20:00", "2026-11-29")).toBe(true);
  });
});
