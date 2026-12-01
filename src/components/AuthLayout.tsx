import Link from "next/link";
import type { ReactNode } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { PageEnter } from "@/components/Motion";

const POINTS: { icon: IconName; text: string }[] = [
  { icon: "pen", text: "Catat mood dan jurnal harian dalam satu menit." },
  { icon: "chart", text: "Lihat tren perasaanmu dari minggu ke minggu." },
  { icon: "shieldCheck", text: "Kampus hanya melihat angka agregat yang anonim." },
];

/**
 * Kerangka halaman Masuk & Daftar: dua kolom di desktop (panel ilustrasi + form), satu kolom di ponsel.
 * Hanya tampilan; logika form tetap di halaman masing-masing.
 */
export function AuthLayout({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-surface lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-band p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="inline-flex min-h-11 items-center font-serif text-2xl font-semibold text-white">
          Instride
        </Link>
        <div className="my-10">
          <Illustration name="auth-hero" className="mx-auto h-44 w-auto max-w-full" />
          <h2 className="mt-8 max-w-sm font-serif text-3xl font-semibold leading-tight text-white">
            Ruang tenang untuk mengenali perasaanmu.
          </h2>
          <ul className="mt-6 space-y-3">
            {POINTS.map((p) => (
              <li key={p.text} className="flex items-start gap-3 text-sm text-white/85">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10">
                  <Icon name={p.icon} className="h-4 w-4" />
                </span>
                <span className="pt-1">{p.text}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-white/60">Instride bukan pengganti layanan psikolog atau psikiater.</p>
      </aside>

      <main className="flex min-h-screen flex-col items-center justify-center px-4 py-10 sm:px-8">
        <Link href="/" className="mb-6 inline-flex min-h-11 items-center font-serif text-2xl font-semibold text-brand-900 lg:hidden">
          Instride
        </Link>
        <PageEnter className="w-full max-w-md">
          <div className="mb-6">
            <h1 className="font-serif text-3xl font-semibold text-ink">{title}</h1>
            <p className="mt-1 text-muted">{subtitle}</p>
          </div>
          <div className="card sm:p-8">{children}</div>
        </PageEnter>
      </main>
    </div>
  );
}
