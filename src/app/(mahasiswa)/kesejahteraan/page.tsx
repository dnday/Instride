"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";

import { Icon } from "@/components/Icon";
import { ErrorNote, Loading, StudentPage, useStudent } from "@/components/StudentShell";
import { toast } from "@/components/Toast";
import { WHO5_ITEMS, WHO5_OPTIONS, who5Due, who5Level } from "@/lib/who5";

type Row = { score: number; created_at: string };
const fmt = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });

export default function KesejahteraanPage() {
  const auth = useStudent();
  return (
    <StudentPage title="Cek Kesejahteraan" intro="Lima pertanyaan singkat tentang dua minggu terakhir. Hanya kamu yang bisa melihat hasilnya.">
      {auth.status === "error" && <ErrorNote message={auth.message} />}
      {auth.status === "loading" && <Loading />}
      {auth.status === "ready" && <Who5 supabase={auth.supabase} />}
    </StudentPage>
  );
}

function Who5({ supabase }: { supabase: SupabaseClient }) {
  const [history, setHistory] = useState<Row[] | null>(null);
  const [answers, setAnswers] = useState<(number | null)[]>([null, null, null, null, null]);
  const [result, setResult] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("who5_responses").select("score, created_at").order("created_at", { ascending: false }).limit(12)
      .then(({ data, error: e }) => {
        if (e) setError("Riwayat gagal dimuat. Periksa koneksi lalu muat ulang.");
        setHistory((data as Row[]) ?? []);
      });
  }, [supabase]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (answers.some((a) => a === null)) return setError("Jawab kelima pertanyaan dulu.");
    setError(null);
    setBusy(true);
    const { data, error: err } = await supabase.from("who5_responses").insert({ items: answers }).select("score, created_at").single();
    setBusy(false);
    if (err || !data) return toast.error("Jawaban belum tersimpan. Coba lagi.");
    setResult((data as Row).score);
    setHistory((h) => [data as Row, ...(h ?? [])]);
    setAnswers([null, null, null, null, null]);
  }

  if (!history) return <Loading />;
  const last = history[0] ?? null;

  if (result !== null) return <Result score={result} onAgain={() => setResult(null)} />;

  return (
    <div className="space-y-6">
      {last && !who5Due(last.created_at) && (
        <p role="status" className="rounded-2xl bg-brand-50 px-4 py-3 text-sm text-ink">
          Terakhir diisi {fmt(last.created_at)} dengan skor <strong className="tnum">{last.score}</strong>. WHO-5 paling berarti diisi setiap dua minggu, tetapi kamu tetap boleh mengisinya sekarang.
        </p>
      )}

      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="text-ink">Dalam <strong>dua minggu terakhir</strong>, seberapa sering kamu merasakan hal berikut?</p>
        {WHO5_ITEMS.map((q, i) => (
          <fieldset key={q} className="card">
            {/* float-left w-full: tanpa ini legend menempel di garis kartu dan menyisakan celah kosong di bawahnya */}
            <legend className="float-left mb-3 flex w-full items-start gap-3 p-0 font-semibold text-ink">
              <span aria-hidden="true" className="tnum grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-50 text-sm text-brand-700">{i + 1}</span>
              <span className="pt-0.5">{q}</span>
            </legend>
            <div className="clear-both grid grid-cols-2 gap-2 sm:grid-cols-3">
              {WHO5_OPTIONS.map((o) => (
                <label key={o.value} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-3 text-sm ring-1 ${
                  answers[i] === o.value ? "bg-brand-50 text-brand-900 ring-brand-700" : "text-ink ring-brand-100"
                }`}>
                  <input type="radio" name={`q${i}`} className="h-4 w-4 accent-brand-700" checked={answers[i] === o.value}
                    onChange={() => setAnswers((a) => a.map((x, j) => (j === i ? o.value : x)))} />
                  {o.label}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {error && <ErrorNote message={error} />}
        <div className="flex flex-wrap items-center gap-4">
          <button type="submit" disabled={busy} className="btn w-full sm:w-auto">{busy ? "Menyimpan..." : "Lihat hasil"}</button>
          <p className="tnum text-sm text-muted" aria-live="polite">{answers.filter((a) => a !== null).length} dari 5 dijawab</p>
        </div>
      </form>

      {history.length > 0 && (
        <section className="card" aria-labelledby="riwayat-who5">
          <h2 id="riwayat-who5" className="type-h3">Riwayat skor</h2>
          <ul className="mt-3 divide-y divide-brand-100">
            {history.map((h) => (
              <li key={h.created_at} className="flex items-center justify-between py-2 text-sm">
                <span className="text-muted">{fmt(h.created_at)}</span>
                <span className="tnum font-semibold text-ink">{h.score} / 100</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-xs text-muted">
        WHO-5 Well-Being Index (WHO), versi Indonesia divalidasi Latifa dkk. (2023). Ambang skor mengikuti tinjauan sistematis
        Topp dkk. (2015). Ini alat refleksi, bukan diagnosis.
      </p>
    </div>
  );
}

function Result({ score, onAgain }: { score: number; onAgain: () => void }) {
  const r = who5Level(score);
  return (
    <section role="status" className="card space-y-4 text-center">
      <p className="text-sm text-muted">Skor WHO-5 kamu</p>
      <p className="tnum font-serif text-6xl font-semibold text-ink">{score}<span className="text-2xl text-muted"> / 100</span></p>
      <h2 className="type-h3">{r.title}</h2>
      <p className="mx-auto max-w-prose text-ink">{r.text}</p>
      {r.level !== "baik" ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Link href="/chat" className="btn"><Icon name="chat" className="h-4 w-4" /> Ngobrol dengan konselor</Link>
          <Link href="/rencana-aman" className="btn-ghost">Isi rencana keselamatan</Link>
          <Link href="/bantuan" className="btn-ghost">Latihan singkat</Link>
        </div>
      ) : (
        <button type="button" onClick={onAgain} className="btn-ghost">Kembali</button>
      )}
    </section>
  );
}
