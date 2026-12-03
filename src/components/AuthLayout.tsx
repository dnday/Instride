import Link from "next/link";
import type { ReactNode } from "react";

import { MoodFace } from "@/components/MoodFace";
import { PageEnter } from "@/components/Motion";

// Karakter mood besar di panel kiri: ukuran dan geser vertikal berbeda supaya terasa hidup, bukan berbaris kaku
const CAST = [
  { v: 1, size: "h-20 w-20", lift: "translate-y-6" },
  { v: 2, size: "h-24 w-24", lift: "-translate-y-2" },
  { v: 3, size: "h-28 w-28", lift: "translate-y-3" },
  { v: 4, size: "h-24 w-24", lift: "-translate-y-4" },
  { v: 5, size: "h-32 w-32", lift: "translate-y-1" },
];

// Contoh satu minggu catatan: memperlihatkan inti aplikasi (mood harian membentuk pola)
const WEEK = [
  { d: "Sen", v: 3 }, { d: "Sel", v: 2 }, { d: "Rab", v: 3 }, { d: "Kam", v: 4 },
  { d: "Jum", v: 4 }, { d: "Sab", v: 5 }, { d: "Min", v: 4 },
];

/**
 * Kerangka halaman Masuk & Daftar: dua kolom di desktop (panel brand + form), satu kolom di ponsel.
 * Panel kiri memakai karakter mood Instride dan contoh minggu catatan, bukan ikon generik.
 */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-[rgb(var(--mood-5))] p-10 text-[#141414] lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="inline-flex min-h-11 items-center text-2xl font-extrabold tracking-tight">
          Instride
        </Link>

        <div className="my-8">
          <div aria-hidden="true" className="flex items-end justify-center gap-2 xl:gap-4">
            {CAST.map((c) => (
              <span key={c.v} className={c.lift}>
                <MoodFace value={c.v} className={c.size} />
              </span>
            ))}
          </div>

          <h2 className="mt-10 max-w-md text-4xl font-extrabold leading-[1.1] tracking-tight">
            Catat perasaanmu setiap hari.
          </h2>
          <p className="mt-3 max-w-md text-base leading-relaxed">
            Dari situ kamu bisa melihat apa yang membuat harimu naik turun, dan ada bantuan saat hari terasa berat.
          </p>

          <figure className="mt-8 max-w-md rounded-3xl bg-white/80 p-5 shadow-sm">
            <figcaption className="flex items-center justify-between text-sm font-semibold">
              <span>Minggu ini</span>
              <span className="font-medium text-[#5C5A55]">rata-rata 3,6</span>
            </figcaption>
            <ul className="mt-4 grid grid-cols-7 gap-1" aria-label="Contoh catatan mood satu minggu">
              {WEEK.map((w) => (
                <li key={w.d} className="flex flex-col items-center gap-1.5">
                  <MoodFace value={w.v} className="h-9 w-9" />
                  <span className="text-xs font-medium text-[#5C5A55]">{w.d}</span>
                </li>
              ))}
            </ul>
          </figure>
        </div>

        <p className="text-xs">Instride bukan pengganti layanan psikolog atau psikiater.</p>
      </aside>

      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8">
        <Link href="/" className="mb-4 inline-flex min-h-11 items-center font-serif text-2xl font-semibold text-brand-900 lg:hidden">
          Instride
        </Link>
        {/* Ponsel: panel kiri disembunyikan, jadi karakter mood tampil kecil di atas form */}
        <div aria-hidden="true" className="mb-6 flex gap-2 lg:hidden">
          {[1, 2, 3, 4, 5].map((v) => <MoodFace key={v} value={v} className="h-9 w-9" />)}
        </div>
        <PageEnter className="w-full max-w-md">
          <div className="mb-6">
            <h1 className="font-serif text-3xl font-semibold text-ink">{title}</h1>
            <p className="mt-1 text-muted">{subtitle}</p>
          </div>
          <div className="card sm:p-8">{children}</div>
          <nav aria-label="Tautan lain" className="mt-6 flex justify-center gap-4 text-sm text-muted">
            <Link href="/privasi" className="hover:text-ink hover:underline">Kebijakan privasi</Link>
            <span aria-hidden="true">·</span>
            <Link href="/bantuan" className="hover:text-ink hover:underline">Bantuan 24 jam</Link>
          </nav>
        </PageEnter>
      </main>
    </div>
  );
}
