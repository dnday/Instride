import Link from "next/link";
import type { ReactNode } from "react";

import { Icon, type IconName } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { MoodFace } from "@/components/MoodFace";
import { Parallax } from "@/components/Parallax";

const INK = "text-[#111]"; // teks di atas panel warna mood: selalu gelap agar kontras di kedua tema

const WEEK = [
  { d: "Sen", v: 3 }, { d: "Sel", v: 2 }, { d: "Rab", v: 3 }, { d: "Kam", v: 4 },
  { d: "Jum", v: 3 }, { d: "Sab", v: 5 }, { d: "Min", v: 4 },
];

/** Grafik tren contoh: gaya sama dengan grafik di Dashboard Saya (kurva halus, area bergradien, titik karakter mood). */
function TrendPreview() {
  const W = 320, H = 150, L = 18, R = 18, T = 20, B = 30;
  const x = (i: number) => L + (i * (W - L - R)) / (WEEK.length - 1);
  const y = (v: number) => T + ((5 - v) * (H - T - B)) / 4;
  const pts = WEEK.map((p, i) => [x(i), y(p.v)]);
  // Kurva Catmull-Rom ke Bezier agar garis melengkung halus melewati tiap titik
  const curve = pts.reduce((d, [px, py], i) => {
    if (i === 0) return `M${px},${py}`;
    const [x0, y0] = pts[i - 2] ?? pts[i - 1], [x1, y1] = pts[i - 1], [x3, y3] = pts[i + 1] ?? [px, py];
    return `${d} C${x1 + (px - x0) / 6},${y1 + (py - y0) / 6} ${px - (x3 - x1) / 6},${py - (y3 - y1) / 6} ${px},${py}`;
  }, "");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-3 w-full" aria-hidden="true">
      <defs>
        <linearGradient id="trendPreview" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#111" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#111" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[1, 2, 3, 4, 5].map((v) => (
        <line key={v} x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#111" strokeOpacity="0.08" strokeDasharray="3 5" />
      ))}
      <path d={`${curve} L${x(WEEK.length - 1)},${H - B} L${x(0)},${H - B} Z`} fill="url(#trendPreview)" />
      <path d={curve} fill="none" stroke="#111" strokeWidth="3" strokeLinecap="round" />
      {WEEK.map((p, i) => (
        <g key={p.d}>
          <foreignObject x={x(i) - 13} y={y(p.v) - 13} width="26" height="26">
            <MoodFace value={p.v} className="h-full w-full" />
          </foreignObject>
          <text x={x(i)} y={H - 6} textAnchor="middle" fontSize="11" fontWeight="600" fill="#111" fillOpacity="0.6">{p.d}</text>
        </g>
      ))}
    </svg>
  );
}

const SENTIMENT_PREVIEW = [
  { label: "Positif", pct: 58, mood: 5 },
  { label: "Netral", pct: 27, mood: 3 },
  { label: "Negatif", pct: 15, mood: 1 },
];

const steps: { title: string; desc: string; label: string; bg: string; ui: ReactNode }[] = [
  {
    title: "Catat mood dan jurnal",
    desc: "Pilih satu dari lima karakter mood, lalu tulis atau dikte jurnal singkat. Cukup satu menit setiap hari.",
    label: "Contoh form mood: lima karakter mood dengan mood 4 terpilih",
    bg: "bg-[rgb(var(--mood-5))]",
    ui: (
      <div className="w-full rounded-3xl bg-white/70 p-5 sm:p-6">
        <p className="text-sm font-semibold">Bagaimana perasaanmu hari ini?</p>
        <div className="mt-4 flex justify-between">
          {[1, 2, 3, 4, 5].map((v) => (
            <span key={v} className={`rounded-full p-1 ${v === 4 ? "ring-[3px] ring-[#111]" : ""}`}>
              <MoodFace value={v} className="h-9 w-9 sm:h-12 sm:w-12" />
            </span>
          ))}
        </div>
        <div className="mt-5 space-y-2">
          <span className="block h-2.5 w-full rounded-full bg-black/10" />
          <span className="block h-2.5 w-2/3 rounded-full bg-black/10" />
        </div>
      </div>
    ),
  },
  {
    title: "Pahami pola emosimu",
    desc: "IndoBERT membaca sentimen jurnal berbahasa Indonesia, lalu Dashboard Saya menunjukkan tren, hari beruntun, dan hari terbaikmu.",
    label: "Contoh dashboard pribadi: grafik tren mood 7 hari dengan sentimen positif",
    bg: "bg-[rgb(var(--mood-2))]",
    ui: (
      <div className="w-full rounded-3xl bg-white/70 p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Tren 7 hari</p>
          <span className="rounded-full bg-[#111] px-3 py-1 text-xs font-semibold text-white">Positif</span>
        </div>
        <TrendPreview />
      </div>
    ),
  },
  {
    title: "Kampus membantu lebih awal",
    desc: "Unit konseling melihat tren seluruh kampus secara anonim untuk merancang dukungan yang tepat waktu.",
    label: "Contoh dashboard kampus: distribusi sentimen agregat positif, netral, dan negatif",
    bg: "bg-[rgb(var(--mood-4))]",
    ui: (
      <div className="w-full rounded-3xl bg-white/70 p-5 sm:p-6">
        <p className="text-sm font-semibold">Sentimen kampus minggu ini</p>
        <ul className="mt-5 space-y-3">
          {SENTIMENT_PREVIEW.map((r) => (
            <li key={r.label} className="flex items-center gap-3">
              <MoodFace value={r.mood} className="h-8 w-8 shrink-0" />
              <span className="w-16 text-sm font-semibold">{r.label}</span>
              <span className="h-3 flex-1 overflow-hidden rounded-full bg-black/10">
                <span className="block h-full rounded-full bg-[#111]" style={{ width: `${r.pct}%` }} />
              </span>
              <span className="w-10 text-right text-sm font-bold tabular-nums">{r.pct}%</span>
            </li>
          ))}
        </ul>
        <p className="mt-5 text-xs font-medium opacity-70">Contoh data · tanpa nama, tanpa isi jurnal</p>
      </div>
    ),
  },
];

const features: { icon: IconName; title: string; desc: string; tint: string }[] = [
  { icon: "mic", title: "Dikte suara", desc: "Malas mengetik? Bicara saja, jurnalmu ditulis otomatis.", tint: "bg-[rgb(var(--mood-3))]" },
  { icon: "calendar", title: "Kalender mood", desc: "Satu bulan dalam satu pandangan, berwarna sesuai mood.", tint: "bg-[rgb(var(--mood-5))]" },
  { icon: "flame", title: "Hari beruntun", desc: "Kebiasaan kecil yang terlihat tumbuh setiap hari.", tint: "bg-[rgb(var(--mood-1))]" },
  { icon: "leaf", title: "Latihan napas", desc: "Satu menit napas 4-6 untuk meredakan tegang.", tint: "bg-[rgb(var(--mood-4))]" },
  { icon: "hand", title: "Grounding 5-4-3-2-1", desc: "Kembali ke saat ini lewat lima indra.", tint: "bg-[rgb(var(--mood-2))]" },
  { icon: "bell", title: "Pengingat harian", desc: "Notifikasi lembut di jam yang kamu pilih.", tint: "bg-[rgb(var(--mood-5))]" },
];

const campusSees = ["Rata-rata mood mingguan seluruh kampus", "Persentase sentimen positif, netral, dan negatif", "Jumlah mahasiswa aktif per minggu"];
const campusNeverSees = ["Nama, email, atau identitasmu", "Isi jurnal pribadimu", "Data minggu dengan kurang dari 10 mahasiswa"];

const riwayat = [
  { day: "Kamis, 12 November", mood: 4, sentiment: "Positif", w: "80%" },
  { day: "Rabu, 11 November", mood: 3, sentiment: "Netral", w: "55%" },
  { day: "Selasa, 10 November", mood: 2, sentiment: "Negatif", w: "70%" },
];

const footerLinks: { title: string; links: { label: string; href: string; external?: boolean }[] }[] = [
  { title: "Instride", links: [{ label: "Cara kerja", href: "#cara-kerja" }, { label: "Fitur", href: "#fitur" }, { label: "Privasi", href: "#privasi" }, { label: "Kebijakan privasi", href: "/privasi" }] },
  { title: "Akun", links: [{ label: "Masuk", href: "/login" }, { label: "Daftar", href: "/register" }, { label: "Bantuan", href: "/bantuan" }] },
  {
    title: "Darurat",
    links: [
      { label: "Healing119 (119 ext. 8)", href: "tel:119" },
      { label: "Darurat nasional 112", href: "tel:112" },
      { label: "healing119.id", href: "https://healing119.id", external: true },
    ],
  },
  {
    title: "Proyek",
    links: [
      { label: "Halaman kelompok", href: "https://dnday.github.io/Instride/", external: true },
      { label: "Kode sumber", href: "https://github.com/dnday/Instride", external: true },
    ],
  },
];

export default function Home() {
  return (
    <>
      <header className="nav sticky top-0 z-40 h-16 bg-surface/95 backdrop-blur border-b border-brand-100">
        <a href="#konten" className="skip-link sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 bg-surface-raised px-4 py-2 rounded-md">
          Lewati ke konten
        </a>
        <div className="wrap flex items-center justify-between h-full">
          <Link href="/" className="inline-flex min-h-11 items-center font-serif text-2xl font-semibold text-brand-900">Instride</Link>
          <nav aria-label="Navigasi utama" className="flex items-center gap-1 sm:gap-4 text-sm font-medium">
            <a href="#cara-kerja" className="hidden md:inline-flex min-h-11 items-center px-2 text-ink hover:text-brand-700">Cara kerja</a>
            <a href="#privasi" className="hidden md:inline-flex min-h-11 items-center px-2 text-ink hover:text-brand-700">Privasi</a>
            <ThemeToggle />
            <Link href="/login" className="inline-flex min-h-11 items-center px-3 -mr-3 sm:mr-0 text-ink hover:text-brand-700">Masuk</Link>
            <Link href="/register" className="btn hidden sm:inline-flex">Mulai Sekarang</Link>
          </nav>
        </div>
      </header>

      <main id="konten">
        {/* Hero: sendirian di layar pertama */}
        <section data-enter className="hero-enter -mt-16 min-h-svh flex flex-col justify-center pt-28 pb-16">
          <div className="wrap flex flex-col items-center text-center">
            {/* Lima karakter mood: warna dan bentuk berbeda, sama seperti pilihan di aplikasi */}
            <div aria-hidden="true" className="flex items-end justify-center gap-2 sm:gap-5">
              {[1, 2, 3, 4, 5].map((v, i) => (
                <Parallax key={v} speed={-0.08 - (i % 2) * 0.1}>
                  <MoodFace value={v} className={`${i % 2 ? "h-12 w-12 sm:h-24 sm:w-24" : "h-14 w-14 sm:h-28 sm:w-28"}`} />
                </Parallax>
              ))}
            </div>
            <h1 className="mt-10 max-w-3xl font-serif text-[2.5rem] leading-[1.05] sm:text-6xl lg:text-7xl text-ink text-balance">
              {/* tanda hubung tak terputus agar "wellbeing-mu" tidak terpotong di akhir baris */}
              Jurnal harian untuk wellbeing‑mu
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted">
              Catat mood dan jurnal dalam 1 menit, kenali pola emosimu, dan bantu kampus memberi dukungan lebih awal
              tanpa membuka identitasmu.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/register" className="btn">Mulai mencatat</Link>
              <a href="#cara-kerja" className="btn-ghost">Lihat cara kerjanya</a>
            </div>
          </div>
        </section>

        {/* Cara kerja: satu panel warna mood per langkah */}
        <section id="cara-kerja" className="scroll-mt-16 py-20 sm:py-28">
          <div className="wrap">
            <h2 className="max-w-2xl font-serif text-4xl sm:text-5xl text-ink text-balance">Tiga langkah kecil, setiap hari</h2>
            <ol className="mt-12 space-y-6">
              {steps.map((s, i) => (
                <li key={s.title} className={`grid items-center gap-8 overflow-hidden rounded-[2rem] p-6 sm:p-10 md:grid-cols-2 ${s.bg} ${INK}`}>
                  <div className={i % 2 ? "md:order-2" : ""}>
                    <span className="font-serif text-6xl sm:text-7xl opacity-30">0{i + 1}</span>
                    <h3 className="mt-2 font-serif text-3xl sm:text-4xl text-balance">{s.title}</h3>
                    <p className="mt-4 max-w-md text-lg leading-relaxed">{s.desc}</p>
                  </div>
                  <Parallax speed={-0.06}>
                    <div role="img" data-ui aria-label={s.label}>{s.ui}</div>
                  </Parallax>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Fitur */}
        <section id="fitur" aria-labelledby="fitur-judul" className="scroll-mt-16 bg-surface-raised py-20 sm:py-28">
          <div className="wrap">
            <h2 id="fitur-judul" className="max-w-2xl font-serif text-4xl sm:text-5xl text-ink text-balance">
              Dibuat untuk hari baik maupun hari berat
            </h2>
            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <li key={f.title} className="rounded-3xl bg-surface p-6">
                  <span className={`grid h-12 w-12 place-items-center rounded-2xl ${f.tint} ${INK}`}>
                    <Icon name={f.icon} className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 text-xl font-bold text-ink">{f.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted">{f.desc}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Privasi */}
        <section id="privasi" className="scroll-mt-16 py-20 sm:py-28">
          <div className="wrap">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div>
                <h2 className="font-serif text-4xl sm:text-5xl text-ink text-balance">Jurnalmu hanya untukmu</h2>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-muted">
                  Kampus hanya melihat gambaran besar. Jurnal banyak mahasiswa digabung menjadi angka anonim, dan aturan
                  aksesnya ditegakkan langsung di database, bukan sekadar di tampilan.
                </p>
              </div>
              {/* Diagram: banyak karakter mood (jurnal pribadi) menjadi satu angka agregat */}
              <div role="img"
                aria-label="Diagram: jurnal pribadi banyak mahasiswa digabung menjadi statistik anonim minimal 10 mahasiswa sebelum sampai ke unit konseling"
                className="flex items-center justify-between gap-2 rounded-[2rem] bg-surface-raised p-5 sm:gap-3 sm:p-8">
                <div className="grid grid-cols-2 gap-1.5 sm:gap-2">
                  {[1, 2, 3, 4, 5, 4].map((v, i) => <MoodFace key={i} value={v} className="h-8 w-8 sm:h-11 sm:w-11" />)}
                </div>
                <Icon name="arrowRight" className="h-5 w-5 shrink-0 text-muted sm:h-6 sm:w-6" />
                <div className="rounded-2xl bg-surface px-3 py-4 text-center sm:px-4 sm:py-5">
                  <p className="font-serif text-3xl text-ink">3,8</p>
                  <p className="mt-1 text-xs font-semibold text-muted">rata-rata<br />min. 10 orang</p>
                </div>
                <Icon name="arrowRight" className="h-5 w-5 shrink-0 text-muted sm:h-6 sm:w-6" />
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-700 text-on-brand sm:h-14 sm:w-14">
                  <Icon name="campus" className="h-6 w-6 sm:h-7 sm:w-7" />
                </span>
              </div>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-2">
              <div className={`rounded-[2rem] bg-[rgb(var(--mood-4))] p-6 sm:p-8 ${INK}`}>
                <h3 className="text-xl font-bold">Yang dilihat unit konseling</h3>
                <ul className="mt-5 space-y-3 text-lg">
                  {campusSees.map((t) => (
                    <li key={t} className="flex gap-3"><Icon name="check" className="mt-1 h-5 w-5 shrink-0" /> {t}</li>
                  ))}
                </ul>
              </div>
              <div className={`rounded-[2rem] bg-[rgb(var(--mood-1))] p-6 sm:p-8 ${INK}`}>
                <h3 className="text-xl font-bold">Yang tidak pernah dilihat</h3>
                <ul className="mt-5 space-y-3 text-lg">
                  {campusNeverSees.map((t) => (
                    <li key={t} className="flex gap-3"><Icon name="cross" className="mt-1 h-5 w-5 shrink-0" /> {t}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Ajakan */}
        <section aria-labelledby="mulai" className="pb-20 sm:pb-28">
          <div className="wrap">
            <div className={`grid items-center gap-10 rounded-[2rem] bg-[rgb(var(--mood-3))] p-6 sm:p-12 lg:grid-cols-2 ${INK}`}>
              <div>
                <h2 id="mulai" className="font-serif text-4xl sm:text-5xl text-balance">Catatan pertamamu selesai dalam 1 menit</h2>
                <p className="mt-5 max-w-xl text-lg leading-relaxed">
                  Daftar dengan email kampus atau akun Google, lalu lihat riwayat dan trenmu tumbuh dari hari ke hari.
                </p>
                <Link href="/register"
                  className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#111] px-6 font-semibold text-white transition-transform duration-150 ease-out active:scale-[0.96]">
                  Mulai mencatat <Icon name="arrowRight" className="h-5 w-5" />
                </Link>
              </div>
              <div role="img" data-ui aria-label="Tampilan riwayat jurnal Instride: tiga catatan harian dengan mood dan label sentimen"
                className="space-y-3">
                {riwayat.map((r) => (
                  <div key={r.day} className="flex items-center gap-4 rounded-3xl bg-white/70 p-4">
                    <MoodFace value={r.mood} className="h-11 w-11 shrink-0" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{r.day}</span>
                      <span className="mt-2 block h-2 rounded-full bg-black/10" style={{ width: r.w }} />
                    </span>
                    <span className="rounded-full bg-[#111] px-3 py-1 text-xs font-semibold text-white">{r.sentiment}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-[#111] text-white">
        <div className="wrap pt-16 sm:pt-20">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <div className="flex gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((v) => <MoodFace key={v} value={v} className="h-8 w-8" />)}
              </div>
              <p className="mt-6 max-w-xs text-lg leading-relaxed text-white/80">
                Jurnal harian dan pemantauan wellbeing mahasiswa, dengan privasi sebagai dasar.
              </p>
              <a href="tel:119"
                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-[#111] transition-transform duration-150 ease-out active:scale-[0.96]">
                <Icon name="phone" className="h-4 w-4" /> Butuh bicara sekarang? 119 ext. 8
              </a>
            </div>
            <nav aria-label="Tautan footer" className="grid grid-cols-2 gap-8 sm:grid-cols-4 lg:col-span-8">
              {footerLinks.map((g) => (
                <div key={g.title}>
                  <h3 className="text-sm font-semibold text-white/50">{g.title}</h3>
                  <ul className="mt-4 space-y-3">
                    {g.links.map((l) => (
                      <li key={l.label}>
                        {l.href.startsWith("/") ? (
                          <Link href={l.href} className="font-medium hover:underline">{l.label}</Link>
                        ) : (
                          <a href={l.href} className="font-medium hover:underline"
                            {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
                            {l.label}
                          </a>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>

          <p className="mt-16 max-w-3xl text-sm leading-relaxed text-white/50">
            Instride adalah alat bantu refleksi, bukan pengganti diagnosis atau layanan psikolog profesional. Bila kamu
            atau orang di sekitarmu dalam bahaya, hubungi 112.
          </p>

          {/* Nama besar di dasar halaman */}
          <p aria-hidden="true" className="mt-10 select-none font-serif text-[22vw] leading-[0.8] tracking-tighter text-white/10 sm:text-[18vw]">
            Instride
          </p>
          <div className="flex flex-wrap justify-between gap-2 border-t border-white/10 py-6 text-sm text-white/50">
            <span>© 2026 Instride · Senior Project DTETI UGM</span>
            <span>Dibuat oleh Kelompok Instride</span>
          </div>
        </div>
      </footer>
    </>
  );
}
