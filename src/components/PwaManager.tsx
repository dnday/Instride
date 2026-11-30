"use client";

import { useEffect } from "react";

import { checkAndTriggerReminder } from "@/lib/reminder";

/**
 * Mendaftarkan service worker dengan basePath yang benar dan menjalankan
 * pengecekan pengingat harian selama tab/aplikasi aktif.
 */
export function PwaManager() {
  useEffect(() => {
    if (typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
      navigator.serviceWorker
        .register(`${base}/sw.js`, { scope: `${base}/` })
        .catch(() => {
          // Abaikan kegagalan registrasi SW di mode privat atau browser tanpa dukungan
        });
    }

    void checkAndTriggerReminder();
    const timer = window.setInterval(() => {
      void checkAndTriggerReminder();
    }, 30_000);

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void checkAndTriggerReminder();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return null;
}
