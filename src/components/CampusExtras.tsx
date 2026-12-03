"use client";

import { useEffect, useState } from "react";

import { getSupabaseClient } from "@/lib/supabaseClient";

type Who5Week = { period: string; average_score: number; low_percentage: number; respondents: number };
type EmotionRow = { period: string; emotion: string; percentage: number; students: number };

const EMOTION_COLOR: Record<string, string> = {
  Senang: "rgb(var(--mood-5))", Cinta: "rgb(var(--mood-4))", Sedih: "rgb(var(--mood-2))", Takut: "rgb(var(--mood-3))", Marah: "rgb(var(--mood-1))",
};

/** WHO-5 dan distribusi emosi kampus minggu terakhir. Fungsi database sudah menyembunyikan minggu dengan < 10 mahasiswa. */
export function CampusExtras() {
  const [who5, setWho5] = useState<Who5Week | null | undefined>(undefined);
  const [emotions, setEmotions] = useState<EmotionRow[] | undefined>(undefined);

  useEffect(() => {
    const supabase = getSupabaseClient();
    supabase.rpc("campus_who5_stats").then(({ data }) => setWho5(((data as Who5Week[]) ?? []).at(-1) ?? null));
    supabase.rpc("campus_emotion_stats").then(({ data }) => {
      const rows = (data as EmotionRow[]) ?? [];
      const latest = rows.at(-1)?.period;
      setEmotions(rows.filter((r) => r.period === latest));
    });
  }, []);

  if (who5 === undefined || emotions === undefined) return null;
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="rounded-2xl border border-brand-100 bg-surface-raised p-5 sm:p-6">
        <h2 className="font-semibold text-ink">Kesejahteraan WHO-5</h2>
        <p className="text-sm text-muted">Skor 0 sampai 100, rendah bila 50 atau kurang (Topp dkk., 2015)</p>
        {who5 ? (
          <div className="mt-5 flex flex-wrap gap-8">
            <p><span className="tnum block font-serif text-4xl font-semibold text-ink">{Number(who5.average_score).toFixed(0)}</span><span className="text-sm text-muted">rata-rata skor</span></p>
            <p><span className="tnum block font-serif text-4xl font-semibold text-ink">{Number(who5.low_percentage).toFixed(0)}%</span><span className="text-sm text-muted">skor rendah</span></p>
            <p><span className="tnum block font-serif text-4xl font-semibold text-ink">{who5.respondents}</span><span className="text-sm text-muted">responden</span></p>
          </div>
        ) : (
          <p className="mt-5 text-sm text-muted">Belum ada minggu dengan minimal 10 mahasiswa yang mengisi WHO-5.</p>
        )}
      </section>

      <section className="rounded-2xl border border-brand-100 bg-surface-raised p-5 sm:p-6">
        <h2 className="font-semibold text-ink">Emosi dalam jurnal</h2>
        <p className="text-sm text-muted">Label emosi IndoBERT minggu terakhir yang memenuhi batas 10 mahasiswa</p>
        {emotions.length ? (
          <ul className="mt-5 space-y-3">
            {emotions.map((e) => (
              <li key={e.emotion} className="flex items-center gap-3 text-sm">
                <span className="w-16 font-medium text-ink">{e.emotion}</span>
                <span className="h-3 flex-1 overflow-hidden rounded-full bg-surface">
                  <span className="block h-full rounded-full" style={{ width: `${e.percentage}%`, background: EMOTION_COLOR[e.emotion] }} />
                </span>
                <span className="tnum w-12 text-right font-semibold">{Number(e.percentage).toFixed(0)}%</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-5 text-sm text-muted">Belum ada minggu dengan minimal 10 mahasiswa berlabel emosi.</p>
        )}
      </section>
    </div>
  );
}
