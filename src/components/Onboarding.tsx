"use client";

import { useEffect, useRef, useState } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { MoodFace } from "@/components/MoodFace";

export const ONBOARDED_KEY = "instride:onboarded";

const STEPS: { title: string; text: string; icon?: IconName; moods?: boolean }[] = [
  { title: "Catat setiap hari", text: "Pilih satu dari lima karakter mood, lalu tulis atau dikte jurnal singkat. Cukup satu menit.", moods: true },
  { title: "Lihat polamu", text: "IndoBERT memberi label sentimen pada jurnalmu. Di Dashboard Saya kamu bisa melihat tren, kalender, dan hari beruntun.", icon: "chart" },
  { title: "Kampus bantu lebih awal", text: "Kampus hanya melihat rata-rata minimal 10 mahasiswa, tidak pernah namamu. Kalau hari terasa berat, ada latihan napas dan chat konselor.", icon: "heart" },
];

function seen() {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === "1";
  } catch {
    return true; // storage diblokir: jangan tampilkan berulang-ulang
  }
}

/** Penjelasan inti aplikasi dalam tiga layar, sekali saja per perangkat. */
export function Onboarding() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(0);
  const nextRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(!seen()), []);
  useEffect(() => {
    if (open) nextRef.current?.focus();
  }, [open, step]);

  function finish() {
    try {
      localStorage.setItem(ONBOARDED_KEY, "1");
    } catch {
      // abaikan
    }
    setOpen(false);
  }

  if (!open) return null;
  const s = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm" onKeyDown={(e) => e.key === "Escape" && finish()}>
      <div role="dialog" aria-modal="true" aria-labelledby="onb-title" className="w-full max-w-md rounded-3xl bg-surface-raised p-6 sm:p-8 text-center shadow-xl">
        <p className="text-sm font-medium text-muted">{step + 1} dari {STEPS.length}</p>
        <div className="mt-5 flex h-20 items-center justify-center gap-2">
          {s.moods
            ? [1, 2, 3, 4, 5].map((v) => <MoodFace key={v} value={v} className="h-12 w-12" />)
            : <span className="grid h-20 w-20 place-items-center rounded-full bg-brand-50 text-brand-700"><Icon name={s.icon!} className="h-9 w-9" /></span>}
        </div>
        <h2 id="onb-title" className="mt-5 font-serif text-2xl font-semibold text-ink">{s.title}</h2>
        <p className="mt-2 leading-relaxed text-ink">{s.text}</p>
        <div className="mt-6 flex items-center justify-between gap-3">
          <button type="button" onClick={finish} className="min-h-11 px-3 text-sm font-medium text-muted hover:text-ink">Lewati</button>
          <button ref={nextRef} type="button" className="btn" onClick={() => (last ? finish() : setStep(step + 1))}>
            {last ? "Mulai mencatat" : "Lanjut"}
          </button>
        </div>
      </div>
    </div>
  );
}
