"use client";

import { useEffect, useState } from "react";

import { toast } from "@/components/Toast";
import { currentUser, loadProfile } from "@/lib/session";
import { getSupabaseClient } from "@/lib/supabaseClient";

/** Hanya untuk admin: isi atau hapus data demo (40 mahasiswa @demo.instride.test, 10 minggu). */
export function DemoControls() {
  const [isAdmin, setIsAdmin] = useState(false);
  const [busy, setBusy] = useState<"seed" | "clear" | null>(null);

  useEffect(() => {
    const supabase = getSupabaseClient();
    currentUser(supabase).then(async (u) => u && setIsAdmin((await loadProfile(supabase, u.id)).role === "admin"));
  }, []);

  if (!isAdmin) return null;

  async function run(action: "seed" | "clear") {
    setBusy(action);
    const { data, error } = await getSupabaseClient().functions.invoke("seed-demo", { body: { action } });
    setBusy(null);
    if (error || data?.error) {
      toast.error(`Gagal: ${data?.error ?? error?.message ?? "periksa koneksi lalu coba lagi"}`);
      return;
    }
    if (action === "seed") {
      toast.success(`Data demo dibuat: ${data.students} mahasiswa, ${data.moods} mood, ${data.journals} jurnal, ${data.who5} WHO-5. Memuat ulang…`);
      setTimeout(() => window.location.reload(), 1200);
    } else {
      toast.success(`${data.removed} akun demo dihapus. Memuat ulang…`);
      setTimeout(() => window.location.reload(), 1200);
    }
  }

  return (
    <section className="rounded-2xl border border-dashed border-brand-100 bg-surface-raised p-5">
      <h2 className="font-semibold text-ink">Data demo (khusus admin)</h2>
      <p className="mt-1 text-sm text-muted">
        Membuat 40 mahasiswa fiktif (email @demo.instride.test) dengan mood, aktivitas, jurnal, emosi, dan WHO-5 selama 10 minggu terakhir agar dashboard
        bisa dicoba. Hapus sebelum dipakai sungguhan karena ikut terhitung di statistik.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" className="btn" disabled={busy !== null} onClick={() => run("seed")}>
          {busy === "seed" ? "Membuat data… (±1 menit)" : "Isi data demo"}
        </button>
        <button type="button" className="btn-ghost" disabled={busy !== null} onClick={() => run("clear")}>
          {busy === "clear" ? "Menghapus…" : "Hapus data demo"}
        </button>
      </div>
    </section>
  );
}
