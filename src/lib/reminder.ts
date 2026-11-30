export const REMINDER_ENABLED_KEY = "instride-reminder-enabled";
export const REMINDER_TIME_KEY = "instride-reminder-time";
export const REMINDER_LAST_DATE_KEY = "instride-reminder-last-date";
export const DEFAULT_REMINDER_TIME = "20:00";

export type NotificationState = NotificationPermission | "unsupported";

export function isValidReminderTime(value: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function localDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function readReminderSettings(): { enabled: boolean; time: string } {
  if (typeof window === "undefined") {
    return { enabled: false, time: DEFAULT_REMINDER_TIME };
  }
  try {
    const enabled = localStorage.getItem(REMINDER_ENABLED_KEY) === "true";
    const rawTime = localStorage.getItem(REMINDER_TIME_KEY) ?? "";
    const time = isValidReminderTime(rawTime) ? rawTime : DEFAULT_REMINDER_TIME;
    return { enabled, time };
  } catch {
    return { enabled: false, time: DEFAULT_REMINDER_TIME };
  }
}

export function saveReminderSettings(settings: { enabled?: boolean; time?: string }): void {
  if (typeof window === "undefined") return;
  try {
    if (typeof settings.enabled === "boolean") {
      localStorage.setItem(REMINDER_ENABLED_KEY, String(settings.enabled));
    }
    if (typeof settings.time === "string" && isValidReminderTime(settings.time)) {
      localStorage.setItem(REMINDER_TIME_KEY, settings.time);
    }
  } catch {
    // Private window atau storage diblokir: abaikan kegagalan localStorage
  }
}

export function readLastNotifiedDate(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(REMINDER_LAST_DATE_KEY);
  } catch {
    return null;
  }
}

export function markNotifiedToday(date = new Date()): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(REMINDER_LAST_DATE_KEY, localDateKey(date));
  } catch {
    // Abaikan kegagalan storage
  }
}

export function getNotificationPermission(): NotificationState {
  if (typeof window === "undefined") return "unsupported";
  try {
    if (!("Notification" in window)) return "unsupported";
    return Notification.permission;
  } catch {
    return "unsupported";
  }
}

export async function requestNotificationPermission(): Promise<NotificationState> {
  if (typeof window === "undefined") return "unsupported";
  try {
    if (!("Notification" in window)) return "unsupported";
    return await Notification.requestPermission();
  } catch {
    return "unsupported";
  }
}

export function isIosNonStandalone(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  try {
    const ua = navigator.userAgent || "";
    const isIos = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!isIos) return false;
    const navStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
    const displayStandalone = typeof window.matchMedia === "function" && window.matchMedia("(display-mode: standalone)").matches;
    return !navStandalone && !displayStandalone;
  } catch {
    return false;
  }
}

export function isReminderDue(now: Date, targetTime: string, lastNotifiedDate: string | null): boolean {
  if (!isValidReminderTime(targetTime)) return false;
  const today = localDateKey(now);
  if (lastNotifiedDate === today) return false;

  const [hh, mm] = targetTime.split(":").map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = hh * 60 + mm;
  const diff = nowMinutes - targetMinutes;
  return diff >= 0 && diff <= 120;
}

export async function sendReminderNotification(
  title = "Waktunya mencatat mood",
  body = "Luangkan satu menit untuk menuliskan perasaanmu hari ini di Instride."
): Promise<boolean> {
  if (getNotificationPermission() !== "granted") return false;

  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const options: NotificationOptions = {
    body,
    icon: `${base}/icons/icon-192.png`,
    badge: `${base}/icons/icon-192.png`,
    tag: "instride-daily-reminder",
  };

  try {
    if (typeof navigator !== "undefined" && "serviceWorker" in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && typeof reg.showNotification === "function") {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

export async function checkAndTriggerReminder(now = new Date()): Promise<boolean> {
  const { enabled, time } = readReminderSettings();
  if (!enabled || getNotificationPermission() !== "granted") return false;
  if (!isReminderDue(now, time, readLastNotifiedDate())) return false;

  const sent = await sendReminderNotification();
  if (sent) {
    markNotifiedToday(now);
  }
  return sent;
}
