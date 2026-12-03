"use client";

import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useState } from "react";

import { ErrorNote, loadWithBackgroundAnalysis, SentimentBadge, StudentPage, useStudent } from "@/components/StudentShell";
import { Icon } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { MoodFace } from "@/components/MoodFace";
import { ACTIVITIES, activityLabel } from "@/lib/activities";
import { enterEase, springSoft } from "@/components/Motion";
import { HistorySkeleton } from "@/components/Skeleton";
import { toast } from "@/components/Toast";
import { type DayEntry, filterEntries, type HistoryFilter, mergeEntries, SENTIMENTS } from "@/lib/history";
import { MOOD_LABELS } from "@/lib/mood";

const fmtDay = (d: string) =>
  new Date(`${d}T00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** Jurnal lebih panjang dari ini dilipat dulu; pengguna membuka detailnya sendiri. */
const COLLAPSE_AT = 160;

const moodLevel = (v: number) => Math.min(5, Math.max(1, Math.round(v)));

const CHIP = "inline-flex min-h-11 items-center rounded-full border px-3 text-sm font-medium transition-colors duration-150 sm:px-4";
const CHIP_ON = "border-brand-700 bg-brand-700 text-on-brand";
const CHIP_OFF = "border-brand-100 bg-surface-raised text-ink hover:bg-brand-50";

export default function RiwayatPage() {
  const auth = useStudent();
  const [entries, setEntries] = useState<DayEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [range, setRange] = useState<{ from: string; to: string }>({ from: "", to: "" });
  const [filter, setFilter] = useState<HistoryFilter>({});
  const [showRange, setShowRange] = useState(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const [confirmId, setConfirmId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  /** Hapus satu jurnal (hasil sentimennya ikut terhapus lewat ON DELETE CASCADE). RLS: hanya milik sendiri. */
  async function removeJournal(id: number) {
    if (auth.status !== "ready") return;
    setDeleting(true);
    const { error: err } = await auth.supabase.from("journals").delete().eq("journal_id", id);
    setDeleting(false);
    if (err) {
      toast.error("Jurnal gagal dihapus. Periksa koneksi lalu coba lagi.");
      return;
    }
    setConfirmId(null);
    setEntries((list) =>
      (list ?? []).map((e) => ({ ...e, journals: e.journals.filter((j) => j.id !== id) })).filter((e) => e.mood != null || e.journals.length),
    );
    toast.success("Jurnal berhasil dihapus.");
  }

  useEffect(() => {
    if (auth.status !== "ready") return;
    return loadWithBackgroundAnalysis(auth.supabase, (r) => {
      setError(r.error ? "Riwayat gagal dimuat. Periksa koneksi lalu muat ulang halaman." : null);
      setEntries(mergeEntries(r.moods, r.journals));
    });
  }, [auth]);

  const shown = useMemo(() => entries && filterEntries(entries, filter), [entries, filter]);
  const rangeInvalid = !!range.from && !!range.to && range.from > range.to;
  const hasFilter = !!(filter.from || filter.to || filter.sentiment);
  const journalCount = useMemo(() => (shown ?? []).reduce((n, e) => n + e.journals.length, 0), [shown]);

  function applyRange(e: FormEvent) {
    e.preventDefault();
    if (!rangeInvalid) setFilter((f) => ({ ...f, from: range.from, to: range.to }));
  }
  function chooseSentiment(sentiment: HistoryFilter["sentiment"]) {
    setFilter((f) => ({ ...f, sentiment }));
  }
  function reset() {
    setRange({ from: "", to: "" });
    setFilter({});
  }
  function toggleExpanded(id: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  return (
    <StudentPage title="Riwayat Jurnal" intro="Semua mood dan jurnal yang pernah kamu catat.">
      {auth.status === "error" && <ErrorNote message={auth.message} />}
      {error && <ErrorNote message={error} />}

      <section aria-label="Filter riwayat" className="card space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span id="sentiment-label" className="label mb-0 mr-1">Sentimen</span>
          <div role="group" aria-labelledby="sentiment-label" className="flex flex-wrap gap-2">
            <button type="button" aria-pressed={!filter.sentiment} onClick={() => chooseSentiment("")}
              className={`${CHIP} ${!filter.sentiment ? CHIP_ON : CHIP_OFF}`}>
              Semua
            </button>
            {SENTIMENTS.map((s) => (
              <button key={s} type="button" aria-pressed={filter.sentiment === s} onClick={() => chooseSentiment(s)}
                className={`${CHIP} ${filter.sentiment === s ? CHIP_ON : CHIP_OFF}`}>
                {s}
              </button>
            ))}
          </div>
          <button type="button" aria-expanded={showRange} aria-controls="range-form" onClick={() => setShowRange((v) => !v)}
            className={`${CHIP} ml-auto gap-2 ${filter.from || filter.to ? CHIP_ON : CHIP_OFF}`}>
            <Icon name="calendar" className="h-4 w-4" />
            Rentang tanggal
          </button>
        </div>

        {showRange && (
          <form id="range-form" onSubmit={applyRange} className="grid grid-cols-1 items-end gap-4 border-t border-brand-100 pt-4 sm:grid-cols-[1fr_1fr_auto]">
            <div>
              <label htmlFor="from" className="label">Dari tanggal</label>
              <input id="from" type="date" className="field" value={range.from} max={range.to || undefined}
                onChange={(e) => setRange({ ...range, from: e.target.value })} />
            </div>
            <div>
              <label htmlFor="to" className="label">Sampai tanggal</label>
              <input id="to" type="date" className="field" value={range.to} min={range.from || undefined}
                aria-invalid={rangeInvalid || undefined} aria-describedby={rangeInvalid ? "range-error" : undefined}
                onChange={(e) => setRange({ ...range, to: e.target.value })} />
            </div>
            <button type="submit" className="btn" disabled={rangeInvalid}>Terapkan</button>
            {rangeInvalid && (
              <p id="range-error" role="alert" className="text-xs text-negative sm:col-span-3">
                Tanggal awal harus sebelum tanggal akhir.
              </p>
            )}
          </form>
        )}

        {shown && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-brand-100 pt-3 text-sm text-muted" aria-live="polite">
            <span className="tnum">{shown.length} hari · {journalCount} jurnal</span>
            {hasFilter && (
              <button type="button" className="inline-flex min-h-11 items-center font-semibold text-brand-700 hover:underline" onClick={reset}>
                Hapus filter
              </button>
            )}
          </div>
        )}
      </section>

      {!shown ? (
        auth.status !== "error" && <HistorySkeleton />
      ) : shown.length === 0 ? (
        <div className="card text-center">
          <Illustration name={entries?.length ? "empty-filter" : "empty-journal"} className="mx-auto mb-3 h-28 w-40" />
          <h2 className="text-lg font-semibold text-ink">
            {entries?.length ? "Tidak ada catatan yang cocok dengan filter" : "Belum ada catatan"}
          </h2>
          <p className="mt-2 text-muted max-w-md mx-auto">
            {entries?.length
              ? "Coba ubah rentang tanggal atau pilih semua sentimen untuk melihat catatan lainnya."
              : "Saat kamu siap, kamu bisa mulai mencatat suasana hati atau hal kecil yang terjadi hari ini."}
          </p>
          {entries?.length ? (
            <button type="button" className="btn-ghost mt-5" onClick={reset}>Hapus filter</button>
          ) : (
            <Link href="/dashboard" className="btn mt-5">Tulis catatan hari ini</Link>
          )}
        </div>
      ) : (
        <ul>
          <AnimatePresence initial={false}>
          {shown.map((e, i) => {
            const level = e.mood == null ? null : moodLevel(e.mood);
            return (
            <m.li
              key={e.date}
              layout="position"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: enterEase, delay: Math.min(i, 6) * 0.04 } }}
              exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
              className="group/day relative grid grid-cols-[3rem_1fr] gap-x-4 pb-8 last:pb-0"
            >
              {/* Garis penghubung antarhari */}
              <span aria-hidden="true" className="line-draw absolute bottom-0 left-6 top-14 w-px -translate-x-1/2 bg-brand-100 group-last/day:hidden" />
              {e.mood == null ? (
                <span className="grid h-12 w-12 place-items-center rounded-full border-2 border-dashed border-brand-200 text-muted" aria-label="Tanpa mood">–</span>
              ) : (
                <span role="img" aria-label={`Mood ${e.mood.toFixed(1)} dari 5`}>
                  <MoodFace value={e.mood} className="h-12 w-12" />
                </span>
              )}
              <div className="min-w-0 pt-1">
                <h2 className="font-semibold text-ink">
                  {fmtDay(e.date)}
                  {level && (
                    <span className="ml-2 rounded-full px-2 py-0.5 text-xs font-semibold text-ink"
                      style={{ backgroundColor: `rgb(var(--mood-${level}-tint))` }}>
                      {MOOD_LABELS[level]}
                    </span>
                  )}
                </h2>
                {e.activities && e.activities.length > 0 && (
                  <ul aria-label="Aktivitas" className="mt-2 flex flex-wrap gap-1.5">
                    {e.activities.map((id) => {
                      const a = ACTIVITIES.find((x) => x.id === id);
                      return (
                        <li key={id} className="inline-flex items-center gap-1 rounded-full bg-surface-raised px-2.5 py-1 text-xs font-medium text-muted ring-1 ring-brand-100">
                          {a && <Icon name={a.icon} className="h-3.5 w-3.5" />} {activityLabel(id)}
                        </li>
                      );
                    })}
                  </ul>
                )}
              {e.journals.length > 0 && (
                <ul className="mt-3 space-y-3">
                  <AnimatePresence initial={false}>
                  {e.journals.map((j) => {
                    const long = j.content.length > COLLAPSE_AT || j.content.includes("\n");
                    const open = expanded.has(j.id);
                    return (
                    <m.li
                      key={j.id}
                      layout
                      exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
                      transition={springSoft}
                      className="rounded-2xl border border-brand-100 bg-surface-raised p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex flex-wrap items-center gap-2">
                          <SentimentBadge sentiment={j.sentiment} />
                          {j.emotion && <span className="rounded-full bg-surface-raised px-2.5 py-0.5 text-xs font-semibold text-ink ring-1 ring-brand-100">Emosi: {j.emotion.toLowerCase()}</span>}
                        </span>
                        {confirmId !== j.id && (
                          <button type="button" onClick={() => setConfirmId(j.id)}
                            className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-muted hover:text-negative"
                            aria-label="Hapus jurnal ini">
                            Hapus
                          </button>
                        )}
                      </div>
                      <p id={`jurnal-${j.id}`} className={`mt-2 whitespace-pre-line break-words text-ink leading-relaxed ${long && !open ? "line-clamp-3" : ""}`}>
                        {j.content}
                      </p>
                      {long && (
                        <button type="button" aria-expanded={open} aria-controls={`jurnal-${j.id}`} onClick={() => toggleExpanded(j.id)}
                          className="mt-1 inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">
                          {open ? "Tutup" : "Baca selengkapnya"}
                          <Icon name="chevronRight" className={`h-4 w-4 transition-transform motion-reduce:transition-none ${open ? "-rotate-90" : "rotate-90"}`} />
                        </button>
                      )}
                      <AnimatePresence initial={false}>
                      {confirmId === j.id && (
                        <m.div
                          key="konfirmasi"
                          role="alert"
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: "auto" }}
                          exit={{ opacity: 0, height: 0, transition: { duration: 0.15 } }}
                          className="overflow-hidden"
                        >
                        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-negative/30 bg-negative-tint p-3 text-sm">
                          <span className="mr-auto font-medium text-ink">Hapus jurnal ini secara permanen?</span>
                          <button type="button" className="btn bg-negative hover:bg-negative" disabled={deleting} onClick={() => removeJournal(j.id)}>
                            {deleting ? "Menghapus..." : "Ya, hapus"}
                          </button>
                          <button type="button" className="btn-ghost" disabled={deleting} onClick={() => setConfirmId(null)}>Batal</button>
                        </div>
                        </m.div>
                      )}
                      </AnimatePresence>
                    </m.li>
                    );
                  })}
                  </AnimatePresence>
                </ul>
              )}
              </div>
            </m.li>
            );
          })}
          </AnimatePresence>
        </ul>
      )}
    </StudentPage>
  );
}
