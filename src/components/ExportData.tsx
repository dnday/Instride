"use client";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Icon } from "@/components/Icon";
import { Skeleton } from "@/components/Skeleton";
import { toast } from "@/components/Toast";
import {
  buildExport,
  countRecords,
  exportFilename,
  fetchAllPages,
  type JournalRow,
  type MoodRow,
  toCsv,
  toJson,
} from "@/lib/exportData";
import { currentUser, loadProfile } from "@/lib/session";
import { getSupabaseClient, SupabaseConfigError } from "@/lib/supabaseClient";

type State =
  | { status: "loading" }
  | { status: "guest" }
  | { status: "unavailable"; message: string }
  | { status: "ready"; supabase: SupabaseClient; user: User };

const FORMATS = [
  { ext: "csv", label: "Unduh CSV", hint: "Satu tabel untuk Excel atau Google Sheets", mime: "text/csv;charset=utf-8" },
  { ext: "json", label: "Unduh JSON", hint: "Lengkap dan terstruktur, untuk dipindahkan ke layanan lain", mime: "application/json;charset=utf-8" },
] as const;

function download(filename: string, mime: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Tombol ekspor data pribadi (hak portabilitas, UU 27/2022). Halaman Privasi bersifat publik, jadi tamu tidak
 * dialihkan ke login; mereka melihat ajakan masuk. Data dibaca lewat RLS, hanya milik pengguna sendiri.
 */
export function ExportData() {
  const [state, setState] = useState<State>({ status: "loading" });
  const [busy, setBusy] = useState<"csv" | "json" | null>(null);

  useEffect(() => {
    let supabase: SupabaseClient;
    try {
      supabase = getSupabaseClient();
    } catch (e) {
      setState({ status: "unavailable", message: e instanceof SupabaseConfigError ? e.message : "Konfigurasi tidak valid." });
      return;
    }
    currentUser(supabase).then((user) => setState(user ? { status: "ready", supabase, user } : { status: "guest" }));
  }, []);

  async function run(format: (typeof FORMATS)[number]) {
    if (state.status !== "ready") return;
    const { supabase, user } = state;
    setBusy(format.ext);
    try {
      const [moods, journals, profile] = await Promise.all([
        fetchAllPages<MoodRow>((from, to) =>
          supabase.from("moods").select("mood_value, recorded_at").eq("user_id", user.id).order("recorded_at").range(from, to),
        ),
        fetchAllPages<JournalRow>((from, to) =>
          supabase
            .from("journals")
            .select("journal_id, content, created_at, sentiment_analysis(sentiment, source, analyzed_at)")
            .eq("user_id", user.id)
            .order("created_at")
            .order("journal_id")
            .range(from, to) as unknown as PromiseLike<{ data: JournalRow[] | null; error: unknown }>,
        ),
        loadProfile(supabase, user.id),
      ]);
      const bundle = buildExport({ name: profile.name, email: user.email ?? null }, moods, journals);
      const total = countRecords(bundle);
      if (total === 0) {
        toast.error("Belum ada mood atau jurnal untuk diunduh. Catat dulu, lalu coba lagi.");
        return;
      }
      download(exportFilename(format.ext), format.mime, format.ext === "csv" ? toCsv(bundle) : toJson(bundle));
      toast.success(`Datamu berhasil diunduh (${bundle.moods.length} mood, ${bundle.journals.length} jurnal).`);
    } catch {
      toast.error("Data gagal diunduh. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <section aria-labelledby="ekspor-data" className="card space-y-4">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <Icon name="notes" className="h-5 w-5" />
        </span>
        <div>
          <h2 id="ekspor-data" className="type-h3">Unduh datamu</h2>
          <p className="mt-1 text-sm text-muted">
            Salinan mood, jurnal, dan hasil analisis sentimen milikmu. Kamu berhak membawanya ke tempat lain. File dibuat di perangkatmu dan tidak dikirim ke pihak mana pun.
          </p>
        </div>
      </div>

      {state.status === "loading" && <Skeleton className="h-12 w-full rounded-full" />}
      {state.status === "guest" && (
        <p className="rounded-xl bg-surface p-4 text-sm text-ink">
          <Link href="/login" className="font-semibold text-brand-700 underline">Masuk</Link> untuk mengunduh datamu.
        </p>
      )}
      {state.status === "unavailable" && <p role="alert" className="rounded-xl bg-negative-tint p-3 text-sm text-negative">{state.message}</p>}
      {state.status === "ready" && (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {FORMATS.map((f) => (
            <li key={f.ext}>
              <button type="button" className="btn-ghost h-auto w-full flex-col items-start gap-0.5 py-3 text-left" disabled={busy !== null} onClick={() => void run(f)}>
                <span className="font-semibold">{busy === f.ext ? "Menyiapkan..." : f.label}</span>
                <span className="text-xs font-normal text-muted">{f.hint}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
