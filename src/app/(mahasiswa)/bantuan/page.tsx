import Link from "next/link";

import { BreathingExercise, GroundingExercise } from "@/components/CalmTools";
import { Icon, type IconName } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { SignedInOnly } from "@/components/StudentShell";

const CONTACTS: { name: string; detail: string; action: string; href: string; icon: IconName; tone: string }[] = [
  { name: "Layanan SEJIWA Kemenkes", detail: "Konseling psikologi gratis, 24 jam", action: "119 ext. 8", href: "tel:119", icon: "phone", tone: "bg-brand-700" },
  { name: "Darurat nasional", detail: "Kondisi yang mengancam keselamatan", action: "112", href: "tel:112", icon: "alert", tone: "bg-negative" },
];

const TIPS: { title: string; icon: IconName; points: string[] }[] = [
  {
    title: "Saat tugas menumpuk",
    icon: "book",
    points: [
      "Pecah tugas besar menjadi langkah kecil yang bisa selesai dalam satu sesi.",
      "Tulis tiga prioritas hari ini; sisanya boleh menunggu besok.",
      "Minta bantuan teman atau dosen lebih awal, sebelum tenggat terasa menekan.",
    ],
  },
  {
    title: "Saat tidur berantakan",
    icon: "moon",
    points: [
      "Usahakan jam tidur dan bangun yang sama setiap hari, termasuk akhir pekan.",
      "Jauhkan layar sekitar satu jam sebelum tidur.",
      "Begadang sebelum ujian cenderung menurunkan daya ingat, bukan menambahnya.",
    ],
  },
  {
    title: "Kapan perlu bantuan profesional",
    icon: "lifebuoy",
    points: [
      "Sedih, cemas, atau hampa hampir setiap hari selama dua minggu atau lebih.",
      "Sulit tidur, makan, atau kuliah seperti biasanya.",
      "Muncul pikiran menyakiti diri: segera hubungi layanan di atas, jangan menunggu.",
    ],
  },
];

// Halaman publik: tidak bergantung pada login maupun hasil analisis sentimen (FR 9)
export default function BantuanPage() {
  return (
    <div className="relative isolate overflow-hidden">

      <header className="border-b border-brand-100 bg-brand-50">
        <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 sm:px-8 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-6">
            <Illustration name="header-calm" className="mb-4 h-16 w-36 justify-start" />
            <h1 className="font-serif text-4xl font-semibold leading-tight text-ink text-balance sm:text-5xl">
              Lagi butuh bantuan?
            </h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-ink">
              Coba latihan singkat di bawah untuk menenangkan diri, atau hubungi layanan ini kapan saja. Gratis dan rahasia.
            </p>
          </div>

          <section aria-labelledby="darurat" className="lg:col-span-6">
            <div className="rounded-2xl border border-brand-100 bg-surface-raised p-6">
              <h2 id="darurat" className="font-serif text-xl font-semibold text-ink">Hubungi sekarang</h2>
              <p className="mt-1 text-sm text-ink">Gratis, rahasia, dan bisa dihubungi 24 jam.</p>
              <ul className="mt-4 divide-y divide-brand-100">
                {CONTACTS.map((c) => (
                  <li key={c.action}>
                    <a href={c.href} className="group flex min-h-16 items-center gap-4 py-3">
                      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-on-brand ${c.tone}`}>
                        <Icon name={c.icon} className="h-6 w-6" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-ink">{c.name}</span>
                        <span className="block text-sm text-muted">{c.detail}</span>
                      </span>
                      <span className="tnum shrink-0 font-serif text-lg sm:text-xl font-semibold text-ink underline decoration-brand-100 decoration-2 underline-offset-4 transition-colors duration-150 group-hover:decoration-brand-700">
                        {c.action}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex items-start gap-2 text-sm text-muted">
                <Icon name="campus" className="mt-0.5 h-4 w-4 shrink-0" />
                Untuk janji temu, hubungi layanan konseling fakultas atau pusat kesehatan mahasiswa di kampusmu.
              </p>
            </div>
          </section>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-12 px-4 pb-24 pt-10 sm:px-8 sm:pb-16">
        <div className="grid items-stretch gap-6 lg:grid-cols-2">
          <BreathingExercise />
          <GroundingExercise />
        </div>

        {/* Alat pribadi yang butuh akun: tidak ditampilkan ke tamu supaya tidak dilempar ke halaman masuk */}
        <SignedInOnly>
        <div className="grid gap-4 md:grid-cols-2">
          <Link href="/rencana-aman" className="flex gap-4 rounded-2xl border border-brand-100 bg-surface-raised p-5 transition-colors hover:border-brand-700">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name="lifebuoy" className="h-5 w-5" /></span>
            <span><span className="block font-semibold text-ink">Rencana keselamatan pribadi</span>
              <span className="block text-sm text-muted">Enam langkah untuk saat-saat berat (Stanley &amp; Brown, 2012).</span></span>
          </Link>
          <Link href="/kesejahteraan" className="flex gap-4 rounded-2xl border border-brand-100 bg-surface-raised p-5 transition-colors hover:border-brand-700">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><Icon name="heart" className="h-5 w-5" /></span>
            <span><span className="block font-semibold text-ink">Cek kesejahteraan WHO-5</span>
              <span className="block text-sm text-muted">Lima pertanyaan tentang dua minggu terakhir.</span></span>
          </Link>
        </div>
        </SignedInOnly>

        <section aria-labelledby="tips">
          <h2 id="tips" className="font-serif text-3xl font-semibold leading-tight text-ink">
            Tips saat hari terasa berat
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {TIPS.map((t) => (
              <div key={t.title} className="rounded-2xl border border-brand-100 bg-surface-raised p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                  <Icon name={t.icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-ink">{t.title}</h3>
                <ul className="mt-3 space-y-2 text-ink">
                  {t.points.map((p) => (
                    <li key={p} className="flex max-w-[65ch] gap-3 leading-relaxed">
                      <span aria-hidden="true" className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-700" />
                      {p}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <p className="text-sm text-muted">
          Instride adalah alat bantu refleksi, bukan pengganti diagnosis atau layanan psikolog profesional.
        </p>
      </main>
    </div>
  );
}
