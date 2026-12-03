"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";

import { m } from "framer-motion";
import { CountUp, springSoft } from "@/components/Motion";

import { CardTitle, Icon, type IconName } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { MoodFace } from "@/components/MoodFace";
import { enterEase } from "@/components/Motion";
import { ErrorNote, loadWithBackgroundAnalysis, StudentPage, useStudent } from "@/components/StudentShell";
import { Skeleton, SummarySkeleton } from "@/components/Skeleton";
import { activityInsight, activityLabel } from "@/lib/activities";
import { Who5Prompt } from "@/components/Who5Prompt";
import { bestWeekday, type DayEntry, mergeEntries, monthGrid, streak, trendSeries, weekDelta, weeklySummary, consistencyGrid, longestStreak, totalWords } from "@/lib/history";
import { MOOD_LABELS } from "@/lib/mood";

// Recharts (~100 KB) dimuat setelah halaman tampil, supaya ringkasan & kalender tidak menunggu grafik
const MoodTrendChart = dynamic(() => import("@/components/MoodTrendChart"), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full" />,
});

const WEEKDAYS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const fmtNum = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: 1 });

export default function PersonalDashboard() {
  const auth = useStudent();
  const [entries, setEntries] = useState<DayEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<7 | 30>(7);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));

  useEffect(() => {
    if (auth.status !== "ready") return;
    return loadWithBackgroundAnalysis(auth.supabase, (r) => {
      setError(r.error ? "Data gagal dimuat. Periksa koneksi lalu muat ulang halaman." : null);
      setEntries(mergeEntries(r.moods, r.journals));
    });
  }, [auth]);

  const summary = useMemo(() => entries && weeklySummary(entries), [entries]);
  const series = useMemo(() => entries && trendSeries(entries, range), [entries, range]);
  const cells = useMemo(() => entries && monthGrid(entries, month), [entries, month]);
  const days = useMemo(() => (entries ? streak(entries) : 0), [entries]);
  const best = useMemo(() => (entries ? bestWeekday(entries) : null), [entries]);
  const delta = useMemo(() => (entries ? weekDelta(entries) : null), [entries]);
  const act = useMemo(() => (entries ? activityInsight(entries) : null), [entries]);
  const grid = useMemo(() => (entries ? consistencyGrid(entries) : null), [entries]);
  // Emosi yang paling sering muncul di jurnal 7 hari terakhir (label IndoBERT EmoT)
  const topEmotion = useMemo(() => {
    if (!entries) return null;
    const since = new Date(Date.now() - 6 * 864e5).toLocaleDateString("en-CA");
    const counts = new Map<string, number>();
    for (const e of entries) if (e.date >= since) for (const j of e.journals) if (j.emotion) counts.set(j.emotion, (counts.get(j.emotion) ?? 0) + 1);
    // Minimal 3 jurnal berlabel: satu jurnal saja terlalu sedikit dan sering bertentangan dengan mood
    const total = Array.from(counts.values()).reduce((x, y) => x + y, 0);
    if (total < 3) return null;
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  }, [entries]);

  const shiftMonth = (by: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));
  const thisMonth = month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth();

  return (
    <div className="relative isolate overflow-hidden">
    <StudentPage title="Dashboard Saya" intro="Ringkasan catatanmu. Hanya kamu yang bisa melihatnya.">
      {auth.status === "error" && <ErrorNote message={auth.message} />}
      {error && <ErrorNote message={error} />}
      {!entries || !summary || !series || !cells ? (
        auth.status !== "error" && <SummarySkeleton />
      ) : entries.length === 0 ? (
        <div className="card text-center">
          <Illustration name="empty-summary" className="mx-auto mb-3 h-28 w-40" />
          <h2 className="font-serif text-xl font-semibold text-ink">Belum ada catatan</h2>
          <p className="mt-2 text-muted">Catat mood pertamamu; kalender dan tren akan terisi dari sana.</p>
          <Link href="/dashboard" className="btn mt-5">Tulis catatan hari ini</Link>
        </div>
      ) : (
        <>
          {/* Kartu sorotan: putih polos dengan batas tipis, wajah mood melayang pelan */}
          <m.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: enterEase }}
            className="rounded-2xl border border-brand-100 bg-surface-raised p-6 sm:p-8"
          >
            <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
              {summary.averageMood != null ? (
                <m.div
                  className="shrink-0"
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                >
                  <MoodFace value={summary.averageMood} className="h-20 w-20 drop-shadow-sm" />
                </m.div>
              ) : (
                <Illustration name="empty-summary" className="h-20 w-28 shrink-0" />
              )}
              <p className="max-w-[56ch] font-serif text-2xl leading-snug text-ink text-pretty">
                {summary.averageMood != null ? (
                  <>
                    Tujuh hari terakhir mood-mu rata-rata <strong className="tnum">{fmtNum(summary.averageMood)}</strong>,{" "}
                    {MOOD_LABELS[Math.round(summary.averageMood)].toLowerCase()}
                  </>
                ) : (
                  <>Belum ada mood tercatat minggu ini</>
                )}
                {summary.dominantSentiment ? <>, dan jurnalmu kebanyakan bernada <strong>{summary.dominantSentiment.toLowerCase()}</strong>.</> : "."}
              </p>
            </div>
            <ul className="mt-6 flex flex-wrap gap-2">
              <Chip icon="flame" tone={days > 1 ? "warm" : "plain"}>{days > 1 ? `${days} hari beruntun` : "Mulai hari beruntunmu"}</Chip>
              <Chip icon="calendar">{summary.daysLogged} dari 7 hari tercatat</Chip>
              <Chip icon="pen">{summary.counts.reduce((a, c) => a + c.count, 0)} jurnal minggu ini</Chip>
              {topEmotion && <Chip icon="heart">Emosi terbanyak: {topEmotion.toLowerCase()}</Chip>}
            </ul>
          </m.section>

          {auth.status === "ready" && <Who5Prompt supabase={auth.supabase} />}

          {/* Wawasan: dihitung dari datamu sendiri */}
          {(best || delta != null || act) && (
            <div className="grid divide-y divide-brand-100 rounded-2xl border border-brand-100 bg-surface-raised sm:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] sm:divide-x sm:divide-y-0">
              {best && (
                <Insight icon="sun" title="Hari terbaikmu" delay={0.08}>
                  Dalam 30 hari terakhir, mood-mu paling baik di hari <strong>{best.name}</strong> (rata-rata{" "}
                  <span className="tnum">{fmtNum(best.average)}</span>).
                </Insight>
              )}
              {delta != null && (
                <Insight icon={delta >= 0 ? "trendUp" : "trendDown"} title="Dibanding minggu lalu" delay={0.14}>
                  {Math.abs(delta) < 0.05 ? (
                    <>Mood-mu stabil, sama seperti minggu lalu.</>
                  ) : (
                    <>
                      Rata-rata mood-mu {delta > 0 ? "naik" : "turun"} <strong className="tnum">{fmtNum(Math.abs(delta))}</strong> poin.
                      {delta < 0 && <> Tidak apa-apa; lihat <Link href="/bantuan" className="font-semibold text-brand-700 underline underline-offset-4">latihan singkat</Link> kalau butuh jeda.</>}
                    </>
                  )}
                </Insight>
              )}
              {act && (
                <Insight icon="sparkle" title="Yang memengaruhi mood-mu" delay={0.2}>
                  Di hari dengan <strong>{activityLabel(act.id).toLowerCase()}</strong>, rata-rata mood-mu{" "}
                  <span className="tnum">{fmtNum(act.withAvg)}</span>, dibanding <span className="tnum">{fmtNum(act.withoutAvg)}</span> di hari lain.
                  <span className="mt-1 block text-xs text-muted">Pola dari catatanmu sendiri, bukan sebab-akibat.</span>
                </Insight>
              )}
            </div>
          )}

          {/* Konsistensi ala Reflection.app: angka besar + grid harian 16 minggu */}
          {grid && (
            <section aria-labelledby="konsistensi" className="grid gap-6 rounded-2xl border border-brand-100 bg-surface-raised p-5 sm:p-6 lg:grid-cols-[auto_1fr] lg:items-center">
              <div>
                <h2 id="konsistensi" className="font-semibold text-ink">Konsistensimu</h2>
                <dl className="mt-4 grid grid-cols-3 gap-6">
                  {[
                    { label: "hari tercatat", value: entries!.length, icon: "calendar" as const },
                    { label: "kata ditulis", value: totalWords(entries!), icon: "pen" as const },
                    { label: "beruntun terpanjang", value: longestStreak(entries!), icon: "flame" as const },
                  ].map((st, i) => (
                    <m.div key={st.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...springSoft, delay: 0.05 * i }} className="text-center">
                      <Icon name={st.icon} className="mx-auto h-4 w-4 text-muted" />
                      <dd className="tnum mt-1 font-serif text-3xl font-bold text-ink"><CountUp value={st.value} /></dd>
                      <dt className="text-[11px] font-semibold uppercase leading-tight tracking-wide text-muted">{st.label}</dt>
                    </m.div>
                  ))}
                </dl>
              </div>
              <div className="min-w-0">
                <div className="overflow-x-auto pb-1">
                  <div role="img" aria-label="Grid konsistensi 16 minggu terakhir" className="inline-grid grid-flow-col grid-rows-7 gap-1">
                    {grid.flat().map((c, i) => (
                      <span key={c.key} title={c.level >= 0 ? c.key : undefined} style={{ ["--i" as string]: i }}
                        className={`cell-in h-3.5 w-3.5 rounded-[4px] sm:h-4 sm:w-4 ${
                          c.level < 0 ? "opacity-0" : c.level === 0 ? "bg-surface ring-1 ring-inset ring-brand-100" : c.level === 1 ? "bg-brand-700/35" : c.level === 2 ? "bg-brand-700/70" : "bg-brand-700"
                        }`} />
                    ))}
                  </div>
                </div>
                <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                  Sedikit
                  {["bg-surface ring-1 ring-inset ring-brand-100", "bg-brand-700/35", "bg-brand-700/70", "bg-brand-700"].map((c) => <span key={c} className={`h-3 w-3 rounded-[3px] ${c}`} />)}
                  Banyak · 16 minggu terakhir
                </p>
              </div>
            </section>
          )}

          <div className="flex justify-end print:hidden">
            <button type="button" onClick={() => window.print()} className="btn-ghost">
              <Icon name="book" className="h-4 w-4" /> Unduh laporan (PDF)
            </button>
          </div>

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-5">
            {/* Kalender mood: momen gerak halaman ini (sel terisi bertahap) */}
            <section className="card card-raised lg:col-span-3" aria-labelledby="kalender">
              <div className="flex items-center justify-between gap-2">
                <CardTitle icon="calendar" id="kalender">
                  {month.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
                </CardTitle>
                <div className="flex gap-1">
                  <button type="button" onClick={() => shiftMonth(-1)} aria-label="Bulan sebelumnya"
                    className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors duration-150 hover:bg-brand-50">
                    <Icon name="chevronLeft" className="h-5 w-5" />
                  </button>
                  <button type="button" onClick={() => shiftMonth(1)} disabled={thisMonth} aria-label="Bulan berikutnya"
                    className="grid h-11 w-11 place-items-center rounded-full text-ink transition-colors duration-150 hover:bg-brand-50 disabled:opacity-30">
                    <Icon name="chevronRight" className="h-5 w-5" />
                  </button>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-muted" aria-hidden="true">
                {WEEKDAYS.map((d) => <span key={d}>{d}</span>)}
              </div>
              <ol key={month.toISOString()} className="mt-1.5 grid grid-cols-7 gap-1.5">
                {cells.map((c, i) =>
                  c === null ? (
                    <li key={`kosong-${i}`} aria-hidden="true" />
                  ) : (
                    <li
                      key={c.date}
                      // Hari tercatat diisi wajah mood (seperti "Year in Pixels"); hari kosong cukup angka redup
                      style={{ ["--i" as string]: i }}
                      className={`cell-in tnum relative flex aspect-square flex-col items-center justify-center rounded-2xl text-sm leading-tight ${
                        c.mood != null ? "" : c.journals ? "bg-brand-50 font-semibold text-brand-900" : "text-muted/70"
                      }`}
                      aria-label={`${c.day}: ${c.mood != null ? `mood ${fmtNum(c.mood)}, ${MOOD_LABELS[Math.round(c.mood)]}` : "belum mencatat"}${c.journals ? `, ${c.journals} jurnal` : ""}`}
                    >
                      {c.mood != null ? (
                        <>
                          <MoodFace value={c.mood} className="h-[78%] w-[78%]" />
                          <span className="absolute -bottom-0.5 right-0.5 rounded-full bg-surface-raised px-1 text-[10px] font-semibold text-ink">{c.day}</span>
                        </>
                      ) : (
                        c.day
                      )}
                    </li>
                  ),
                )}
              </ol>
              <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-ink" aria-label="Keterangan warna">
                {[1, 2, 3, 4, 5].map((v) => (
                  <li key={v} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="h-3 w-3 rounded" style={{ background: `rgb(var(--mood-${v}))` }} />
                    <span className="tnum font-semibold">{v}</span>
                    {MOOD_LABELS[v]}
                  </li>
                ))}
              </ul>
            </section>

            <section className="card card-raised lg:col-span-2" aria-labelledby="sentimen">
              <CardTitle icon="chat" id="sentimen">Nada jurnal 7 hari</CardTitle>
              {(() => {
                const total = summary.counts.reduce((a, b) => a + b.count, 0);
                const color = (s: string) => (s === "Positif" ? "rgb(var(--mood-4))" : s === "Netral" ? "rgb(var(--mood-3))" : "rgb(var(--mood-1))");
                return (
                  <>
                    <div className="mt-5 flex h-4 gap-1 overflow-hidden rounded-full bg-surface" aria-hidden="true">
                      {total > 0 && summary.counts.filter((c) => c.count > 0).map((c) => (
                        <div key={c.sentiment} className="bar-grow h-full rounded-full" style={{ width: `${(c.count / total) * 100}%`, background: color(c.sentiment) }} />
                      ))}
                    </div>
                    <ul className="mt-4 space-y-2">
                      {summary.counts.map((c) => (
                        <li key={c.sentiment} className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2 text-ink">
                            <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: color(c.sentiment) }} />
                            {c.sentiment}
                          </span>
                          <span className="tnum font-semibold text-ink">{c.count} jurnal</span>
                        </li>
                      ))}
                    </ul>
                    {total === 0 && <p className="mt-3 text-sm text-muted">Belum ada jurnal minggu ini.</p>}
                  </>
                );
              })()}
              <Link href="/riwayat" className="mt-6 inline-flex min-h-11 items-center text-sm font-semibold text-brand-700 underline decoration-brand-100 decoration-2 underline-offset-4 hover:decoration-brand-700">
                Baca semua jurnal
              </Link>
            </section>
          </div>

          <section className="card card-raised" aria-labelledby="tren">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CardTitle icon="chart" id="tren">Tren mood {range} hari terakhir</CardTitle>
              <div role="group" aria-label="Rentang grafik" className="flex gap-1 rounded-full bg-surface p-1">
                {([7, 30] as const).map((r) => (
                  <button key={r} type="button" aria-pressed={range === r} onClick={() => setRange(r)}
                    className={`min-h-11 rounded-full px-4 text-sm font-medium transition-colors duration-150 ${range === r ? "bg-surface-raised text-ink shadow-sm" : "text-muted hover:text-ink"}`}>
                    {r} hari
                  </button>
                ))}
              </div>
            </div>
            <div className="mt-4 h-64" role="img"
              aria-label={`Grafik mood: ${series.filter((s) => s.mood != null).map((s) => `${s.label} ${s.mood}`).join(", ") || "belum ada data"}`}>
              <MoodTrendChart series={series} range={range} />
            </div>
          </section>
        </>
      )}
    </StudentPage>
    </div>
  );
}

function Chip({ icon, tone = "plain", children }: { icon: IconName; tone?: "plain" | "warm"; children: React.ReactNode }) {
  return (
    <li className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-sm font-medium ${
      tone === "warm" ? "bg-brand-50 text-brand-900 ring-1 ring-brand-100" : "bg-surface-raised/80 text-ink ring-1 ring-brand-100"
    }`}>
      <Icon name={icon} className="h-4 w-4" />
      <span className="tnum">{children}</span>
    </li>
  );
}

function Insight({ icon, title, delay, children }: { icon: IconName; title: string; delay: number; children: React.ReactNode }) {
  return (
    <m.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: enterEase, delay }}
      className="flex gap-4 p-5 sm:p-6"
    >
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <div>
        <h2 className="font-semibold text-ink">{title}</h2>
        <p className="mt-1 leading-relaxed text-ink">{children}</p>
      </div>
    </m.section>
  );
}
