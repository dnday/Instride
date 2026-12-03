"use client";

import { getSupabaseClient, SupabaseConfigError } from "@/lib/supabaseClient";
import { CampusHeader } from "@/components/CampusHeader";
import { DemoControls } from "@/components/DemoControls";
import { Icon, type IconName } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { CampusExtras } from "@/components/CampusExtras";
import { MoodFace } from "@/components/MoodFace";
import { trendAlert } from "@/lib/campusTrend";
import { PageEnter } from "@/components/Motion";
import { CampusSkeleton } from "@/components/Skeleton";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

type Stat = {
  period: string;
  average_mood: number | null;
  total_journals: number;
  active_students: number;
  positive_percentage: number | null;
  neutral_percentage: number | null;
  negative_percentage: number | null;
};

type State =
  | { status: "loading" }
  | { status: "error"; title: string; message: string; action?: { href: string; label: string } }
  | { status: "ready"; stats: Stat[] };

const SENTIMENT = [
  { key: "positive_percentage", label: "Positif", color: "rgb(var(--mood-4))" },
  { key: "neutral_percentage", label: "Netral", color: "rgb(var(--neutral))" },
  { key: "negative_percentage", label: "Negatif", color: "rgb(var(--negative))" },
] as const;

const fmtWeek = (iso: string) => {
  const start = new Date(iso);
  const end = new Date(start.getTime() + 6 * 864e5);
  const d = (x: Date, o: Intl.DateTimeFormatOptions) => x.toLocaleDateString("id-ID", o);
  return `${d(start, { day: "numeric", month: "short" })} – ${d(end, { day: "numeric", month: "short", year: "numeric" })}`;
};

export default function CampusDashboard() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let supabase;
    try {
      supabase = getSupabaseClient();
    } catch (e) {
      return setState({
        status: "error",
        title: "Layanan belum dikonfigurasi",
        message: e instanceof SupabaseConfigError ? e.message : "Konfigurasi tidak valid.",
      });
    }

    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user)
        return setState({
          status: "error",
          title: "Silakan masuk terlebih dahulu",
          message: "Campus Dashboard hanya dapat diakses oleh akun Unit Konseling.",
          action: { href: "/login", label: "Masuk" },
        });

      const { data: me } = await supabase.from("users").select("role").eq("user_id", auth.user.id).single();
      if (me?.role !== "konselor" && me?.role !== "admin") {
        // Mahasiswa/role tak dikenal: arahkan ke halaman mahasiswa, bukan tampilkan error.
        router.replace("/dashboard");
        return;
      }

      const { data, error } = await supabase.rpc("campus_wellbeing_stats");
      if (error)
        return setState({ status: "error", title: "Gagal memuat data", message: `${error.message}. Coba muat ulang halaman.` });
      setState({ status: "ready", stats: data as Stat[] });
    })();
  }, [router]);

  return (
    <div className="min-h-screen">
      <CampusHeader active="ringkasan" />

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
        <PageEnter className="space-y-6">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-ink">Ringkasan Wellbeing Kampus</h1>
            <p className="mt-1 text-muted">Tren wellbeing mahasiswa secara agregat dan anonim.</p>
          </div>

          {state.status === "loading" && <CampusSkeleton />}
          {state.status === "error" && <Notice {...state} />}
          {state.status === "ready" && <Overview stats={state.stats} />}
          {state.status === "ready" && <CampusExtras />}
          {state.status === "ready" && <DemoControls />}

          <aside className="flex gap-4 rounded-2xl border border-brand-100 bg-brand-50 p-5">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-700 text-on-brand">
              <Icon name="shield" className="h-5 w-5" />
            </span>
            <div className="text-sm">
              <p className="font-semibold text-ink">Kenapa ada minggu yang tidak tampil?</p>
              <p className="mt-1 max-w-[70ch] text-muted">
                Data hanya ditampilkan secara agregat, tanpa nama, email, atau isi jurnal. Minggu dengan kurang dari 10
                mahasiswa aktif disembunyikan (k-anonymity, k = 10) supaya tidak ada mahasiswa yang bisa dikenali dari
                angka rata-rata.
              </p>
            </div>
          </aside>
        </PageEnter>
      </main>
    </div>
  );
}

function Notice({ title, message, action }: { title: string; message: string; action?: { href: string; label: string } }) {
  return (
    <div role="alert" className="bg-surface-raised rounded-2xl border border-brand-100 p-8 text-center">
      <h2 className="text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-muted max-w-md mx-auto">{message}</p>
      {action && (
        <Link href={action.href} className="inline-block mt-5 px-5 py-2.5 rounded-full bg-brand-700 text-on-brand font-semibold hover:bg-brand-900">
          {action.label}
        </Link>
      )}
    </div>
  );
}

function Overview({ stats }: { stats: Stat[] }) {
  if (stats.length === 0)
    return (
      <div className="bg-surface-raised rounded-2xl border border-brand-100 p-8 text-center">
        <Illustration name="empty-summary" className="mx-auto mb-3 h-28 w-40" />
        <h2 className="text-lg font-semibold text-ink">Belum cukup data untuk ditampilkan</h2>
        <p className="mt-2 text-muted max-w-lg mx-auto">
          Statistik muncul setelah minimal 10 mahasiswa mencatat mood atau jurnal dalam satu minggu. Batas ini menjaga
          agar tidak ada mahasiswa yang dapat dikenali dari data agregat.
        </p>
        <button type="button" onClick={() => window.location.reload()} className="btn-ghost mt-5">
          Muat ulang data
        </button>
      </div>
    );

  const latest = stats[stats.length - 1];
  const prev = stats.length > 1 ? stats[stats.length - 2] : null;
  const delta =
    latest.average_mood != null && prev?.average_mood != null ? Number(latest.average_mood) - Number(prev.average_mood) : null;

  return (
    <>
      <p className="text-sm font-medium text-muted">Minggu {fmtWeek(latest.period)}</p>

      {trendAlert(latest, prev) && (
        <div role="status" className="flex gap-4 rounded-2xl border border-negative/30 bg-negative-tint p-5">
          <Icon name="alert" className="mt-0.5 h-6 w-6 shrink-0 text-negative" />
          <div className="text-sm text-ink">
            <p className="font-semibold">{trendAlert(latest, prev)}</p>
            <p className="mt-1">Pertimbangkan mengumumkan ulang layanan konseling, membuka sesi konseling kelompok, atau mengecek beban akademik minggu ini (misalnya masa ujian).</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Kpi icon="heart" label="Rata-rata mood kampus"
          value={latest.average_mood == null ? "—" : Number(latest.average_mood).toFixed(1)} unit="/ 5"
          note={delta == null ? "Belum ada pembanding minggu lalu" : "dari minggu lalu"} delta={delta} />
        <Kpi icon="pen" label="Jurnal ditulis" value={String(latest.total_journals)} note="minggu ini" />
        <Kpi icon="user" label="Mahasiswa aktif" value={String(latest.active_students)} note="mencatat mood atau jurnal" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <section className="lg:col-span-2 bg-surface-raised rounded-2xl border border-brand-100 p-5 sm:p-6">
          <h2 className="font-semibold text-ink">Tren rata-rata mood mingguan</h2>
          <p className="text-sm text-muted">Skala 1 (sangat buruk) – 5 (sangat baik)</p>
          <TrendChart stats={stats} />
        </section>

        <section className="bg-surface-raised rounded-2xl border border-brand-100 p-5 sm:p-6">
          <h2 className="font-semibold text-ink">Distribusi sentimen jurnal</h2>
          <p className="text-sm text-muted">Hasil analisis AI minggu ini</p>
          {latest.positive_percentage == null ? (
            <p className="mt-6 text-sm text-muted">
              Data sentimen minggu ini belum mencapai 10 mahasiswa, sehingga belum ditampilkan.
            </p>
          ) : (
            <>
              <div className="mt-6 flex h-4 rounded-full overflow-hidden" role="img"
                aria-label={SENTIMENT.map((s) => `${s.label} ${Number(latest[s.key]).toFixed(0)}%`).join(", ")}>
                {SENTIMENT.map((s) => (
                  <div key={s.key} style={{ width: `${latest[s.key]}%`, background: s.color }} />
                ))}
              </div>
              <ul className="mt-5 space-y-3">
                {SENTIMENT.map((s) => (
                  <li key={s.key} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-ink">
                      <span className="w-3 h-3 rounded-sm" style={{ background: s.color }} aria-hidden="true" />
                      {s.label}
                    </span>
                    <span className="font-semibold tabular-nums">{Number(latest[s.key] ?? 0).toFixed(1)}%</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </>
  );
}

function Kpi({ icon, label, value, unit, note, delta }: {
  icon: IconName; label: string; value: string; unit?: string; note: string; delta?: number | null;
}) {
  return (
    <div className="bg-surface-raised rounded-2xl border border-brand-100 p-5">
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <Icon name={icon} className="h-5 w-5" />
        </span>
        <p className="text-sm font-medium text-muted">{label}</p>
      </div>
      <p className="mt-3 font-serif text-4xl font-semibold text-ink tabular-nums">
        {value} {unit && <span className="font-sans text-lg font-medium text-muted">{unit}</span>}
      </p>
      <p className="mt-1 flex items-center gap-2 text-sm text-muted">
        {delta != null && (
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums ${delta >= 0 ? "bg-brand-50 text-brand-700" : "bg-negative-tint text-negative"}`}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}
          </span>
        )}
        {note}
      </p>
    </div>
  );
}

// ponytail: SVG sederhana; ganti ke Recharts setelah #14 menambahkannya
function TrendChart({ stats }: { stats: Stat[] }) {
  const points = stats.filter((s) => s.average_mood != null);
  if (points.length < 2)
    return <p className="mt-6 text-sm text-muted">Grafik tren muncul setelah ada data dari minimal 2 minggu.</p>;

  const W = 640, H = 240, L = 28, R = 24, T = 12, B = 28;
  const x = (i: number) => L + (i * (W - L - R)) / (points.length - 1);
  const y = (v: number) => T + ((5 - v) * (H - T - B)) / 4;
  const line = points.map((s, i) => `${x(i)},${y(Number(s.average_mood))}`).join(" ");
  const every = Math.ceil(points.length / 8); // maks ~8 label sumbu-x agar tidak bertumpuk
  const short = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full h-auto" role="img"
      aria-label={`Tren mood: ${points.map((s) => `${short(s.period)} ${Number(s.average_mood).toFixed(1)}`).join(", ")}`}>
      {[1, 2, 3, 4, 5].map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="rgb(var(--brand-50))" />
          <text x={L - 10} y={y(v) + 4} fontSize="11" fill="rgb(var(--muted))" textAnchor="end">{v}</text>
        </g>
      ))}
      <defs>
        <linearGradient id="campusArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgb(var(--mood-5))" stopOpacity="0.45" />
          <stop offset="50%" stopColor="rgb(var(--mood-3))" stopOpacity="0.2" />
          <stop offset="100%" stopColor="rgb(var(--mood-2))" stopOpacity="0.03" />
        </linearGradient>
      </defs>
      <polygon points={`${x(0)},${y(1)} ${line} ${x(points.length - 1)},${y(1)}`} fill="url(#campusArea)" />
      <polyline fill="none" stroke="rgb(var(--ink))" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" points={line} />
      {points.map((s, i) => (
        <g key={s.period}>
          <foreignObject x={x(i) - 12} y={y(Number(s.average_mood)) - 12} width="24" height="24">
            <MoodFace value={Number(s.average_mood)} className="h-full w-full" />
          </foreignObject>
          <title>{`${fmtWeek(s.period)}: ${Number(s.average_mood).toFixed(2)}`}</title>
          {i % every === 0 && (
            <text x={x(i)} y={H - 8} fontSize="11" fill="rgb(var(--muted))" textAnchor="middle">{short(s.period)}</text>
          )}
        </g>
      ))}
    </svg>
  );
}
