"use client";

import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { type FormEvent, useEffect, useMemo, useState } from "react";

import { ErrorNote, loadWithBackgroundAnalysis, SentimentBadge, StudentPage, useStudent } from "@/components/StudentShell";
import { Illustration } from "@/components/Illustration";
import { MoodFace } from "@/components/MoodFace";
import { enterEase, springSoft } from "@/components/Motion";
import { HistorySkeleton } from "@/components/Skeleton";
import { toast } from "@/components/Toast";
import { type DayEntry, filterEntries, type HistoryFilter, mergeEntries, SENTIMENTS } from "@/lib/history";
import { MOOD_LABELS } from "@/lib/mood";

const fmtDay = (d: string) =>
  new Date(`${d}T00:00`).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

export default function RiwayatPage() {
  const auth = useStudent();
  const [entries, setEntries] = useState<DayEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<HistoryFilter>({ from: "", to: "", sentiment: "" });
  const [filter, setFilter] = useState<HistoryFilter>({});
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
  const rangeInvalid = !!draft.from && !!draft.to && draft.from > draft.to;

  function apply(e: FormEvent) {
    e.preventDefault();
    if (!rangeInvalid) setFilter(draft);
  }
  function reset() {
    setDraft({ from: "", to: "", sentiment: "" });
    setFilter({});
  }

  return (
    <StudentPage title="Riwayat Jurnal" intro="Semua mood dan jurnal yang pernah kamu catat.">
      {auth.status === "error" && <ErrorNote message={auth.message} />}
      {error && <ErrorNote message={error} />}

      <form onSubmit={apply} className="card grid grid-cols-1 sm:grid-cols-[1fr_1fr_1fr_auto] gap-4 items-end">
        <div>
          <label htmlFor="from" className="label">Dari tanggal</label>
          <input id="from" type="date" className="field" value={draft.from} max={draft.to || undefined}
            onChange={(e) => setDraft({ ...draft, from: e.target.value })} />
        </div>
        <div>
          <label htmlFor="to" className="label">Sampai tanggal</label>
          <input id="to" type="date" className="field" value={draft.to} min={draft.from || undefined}
            aria-invalid={rangeInvalid || undefined} aria-describedby={rangeInvalid ? "range-error" : undefined}
            onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
        </div>
        <div>
          <label htmlFor="sentiment" className="label">Sentimen</label>
          <select id="sentiment" className="field" value={draft.sentiment}
            onChange={(e) => setDraft({ ...draft, sentiment: e.target.value as HistoryFilter["sentiment"] })}>
            <option value="">Semua</option>
            {SENTIMENTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <button type="submit" className="btn" disabled={rangeInvalid}>Terapkan</button>
          <button type="button" className="btn-ghost" onClick={reset}>Reset</button>
        </div>
        {rangeInvalid && (
          <p id="range-error" role="alert" className="sm:col-span-4 text-xs text-negative">
            Tanggal awal harus sebelum tanggal akhir.
          </p>
        )}
      </form>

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
        <ul className="space-y-3">
          <AnimatePresence initial={false}>
          {shown.map((e, i) => (
            <m.li
              key={e.date}
              layout="position"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: enterEase, delay: Math.min(i, 6) * 0.04 } }}
              exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.15 } }}
              className="card"
            >
              <div className="flex flex-wrap items-center gap-3">
                {e.mood == null ? (
                  <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-dashed border-brand-100 text-muted" aria-label="Tanpa mood">–</span>
                ) : (
                  <span role="img" aria-label={`Mood ${e.mood.toFixed(1)} dari 5`}>
                    <MoodFace value={e.mood} className="h-11 w-11" />
                  </span>
                )}
                <div>
                  <h2 className="font-semibold text-ink">{fmtDay(e.date)}</h2>
                  {e.mood != null && (
                    <p className="text-sm text-muted">
                      Mood {Number.isInteger(e.mood) ? e.mood : e.mood.toFixed(1)} · {MOOD_LABELS[Math.round(e.mood)]}
                    </p>
                  )}
                </div>
              </div>
              {e.journals.length > 0 && (
                <ul className="mt-3 space-y-3">
                  <AnimatePresence initial={false}>
                  {e.journals.map((j) => (
                    <m.li
                      key={j.id}
                      layout
                      exit={{ opacity: 0, x: -24, transition: { duration: 0.18 } }}
                      transition={springSoft}
                      className="rounded-xl bg-surface p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <SentimentBadge sentiment={j.sentiment} />
                        {confirmId !== j.id && (
                          <button type="button" onClick={() => setConfirmId(j.id)}
                            className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-muted hover:text-negative"
                            aria-label="Hapus jurnal ini">
                            Hapus
                          </button>
                        )}
                      </div>
                      <p className="mt-2 whitespace-pre-line break-words text-ink leading-relaxed">{j.content}</p>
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
                  ))}
                  </AnimatePresence>
                </ul>
              )}
            </m.li>
          ))}
          </AnimatePresence>
        </ul>
      )}
    </StudentPage>
  );
}
