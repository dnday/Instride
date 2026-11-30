"use client";

import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";

import { Icon } from "@/components/Icon";
import { enterEase } from "@/components/Motion";

export type ToastKind = "success" | "error";

export type ToastItem = {
  id: number;
  kind: ToastKind;
  message: string;
};

type Listener = (items: ToastItem[]) => void;

const SUCCESS_DURATION_MS = 4500;
let nextId = 1;
let items: ToastItem[] = [];
const listeners = new Set<Listener>();
const timers = new Map<number, ReturnType<typeof setTimeout>>();

function emit() {
  const snapshot = [...items];
  listeners.forEach((fn) => fn(snapshot));
}

export function dismissToast(id: number) {
  const timer = timers.get(id);
  if (timer) {
    clearTimeout(timer);
    timers.delete(id);
  }
  const prevLen = items.length;
  items = items.filter((item) => item.id !== id);
  if (items.length !== prevLen) emit();
}

export function clearToasts() {
  timers.forEach((timer) => clearTimeout(timer));
  timers.clear();
  items = [];
  emit();
}

function pushToast(kind: ToastKind, message: string) {
  const id = nextId++;
  items = [...items.slice(-2), { id, kind, message }];
  emit();
  // Pesan error tidak boleh hilang otomatis agar pengguna sempat membaca dan menindaklanjuti
  if (kind === "success") {
    const timer = setTimeout(() => dismissToast(id), SUCCESS_DURATION_MS);
    timers.set(id, timer);
  }
  return id;
}

export const toast = {
  success: (message: string) => pushToast("success", message),
  error: (message: string) => pushToast("error", message),
  dismiss: dismissToast,
};

/**
 * Kontainer toast global. Dipasang sekali di root layout.
 * - Sukses: role="status" + aria-live="polite" (auto-dismiss)
 * - Error: role="alert" + aria-live="assertive" (tetap tampil sampai ditutup manual)
 * - Posisi ponsel: di atas bilah navigasi bawah (bottom-20) agar tidak menutupi tombol navigasi.
 */
export function Toaster() {
  const [list, setList] = useState<ToastItem[]>([]);

  useEffect(() => {
    setList([...items]);
    listeners.add(setList);
    return () => {
      listeners.delete(setList);
    };
  }, []);

  return (
    <div
      aria-label="Notifikasi"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col gap-2 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-full sm:max-w-sm"
    >
      <AnimatePresence initial={false}>
        {list.map((item) => {
          const isError = item.kind === "error";
          return (
            <m.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.22, ease: enterEase }}
              role={isError ? "alert" : "status"}
              aria-live={isError ? "assertive" : "polite"}
              className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-3.5 text-sm shadow-lg ${
                isError
                  ? "border-negative/40 bg-negative-tint text-ink"
                  : "border-brand-200 bg-surface-raised text-ink"
              }`}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                  isError ? "bg-surface-raised/80 text-negative" : "bg-brand-50 text-brand-700"
                }`}
              >
                <Icon name={isError ? "alert" : "checkCircle"} className="h-4 w-4" />
              </span>
              <p className="flex-1 leading-snug font-medium">{item.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(item.id)}
                aria-label="Tutup notifikasi"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted transition-colors duration-150 hover:bg-brand-50 hover:text-ink"
              >
                <Icon name="cross" className="h-4 w-4" />
              </button>
            </m.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
