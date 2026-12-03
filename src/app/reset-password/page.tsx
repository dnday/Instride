"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { AuthLayout } from "@/components/AuthLayout";
import { toast } from "@/components/Toast";
import { newPasswordError } from "@/lib/authValidation";
import { getSupabaseClient } from "@/lib/supabaseClient";

/** Tujuan tautan dari email "lupa password". supabase-js membaca token pemulihan dari URL secara otomatis. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = useState<boolean | null>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseClient();
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY" || session) setReady(true);
    });
    // Beri waktu supabase-js memproses token di URL; tanpa sesi berarti tautan kedaluwarsa atau sudah dipakai
    const t = setTimeout(async () => {
      const { data: s } = await supabase.auth.getSession();
      setReady((r) => r ?? !!s.session);
    }, 1500);
    return () => {
      clearTimeout(t);
      data.subscription.unsubscribe();
    };
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const problem = newPasswordError(password) ?? (password !== confirm ? "Kedua password tidak sama." : null);
    setError(problem);
    if (problem) return;
    setBusy(true);
    const { error: err } = await getSupabaseClient().auth.updateUser({ password });
    setBusy(false);
    if (err) return setError("Password belum bisa diganti. Minta tautan baru lalu coba lagi.");
    toast.success("Password berhasil diganti.");
    router.replace("/dashboard");
  }

  return (
    <AuthLayout title="Buat password baru" subtitle="Pilih password baru untuk akun Instride-mu.">
      {ready === null && <p className="text-muted" role="status">Memeriksa tautan...</p>}
      {ready === false && (
        <div role="alert" className="space-y-4 text-ink">
          <p>Tautan ini sudah kedaluwarsa atau sudah dipakai.</p>
          <Link href="/lupa-password" className="btn w-full">Minta tautan baru</Link>
        </div>
      )}
      {ready && (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div>
            <label htmlFor="password" className="block text-sm font-medium text-ink">Password baru</label>
            <input id="password" type="password" autoComplete="new-password" value={password}
              onChange={(e) => setPassword(e.target.value)} className="field mt-1" />
          </div>
          <div>
            <label htmlFor="confirm" className="block text-sm font-medium text-ink">Ulangi password baru</label>
            <input id="confirm" type="password" autoComplete="new-password" value={confirm}
              onChange={(e) => setConfirm(e.target.value)} className="field mt-1"
              aria-invalid={error ? "true" : undefined} aria-describedby={error ? "pw-error" : undefined} />
            {error && <p id="pw-error" role="alert" className="mt-1 text-xs text-negative">{error}</p>}
          </div>
          <button type="submit" disabled={busy} className="btn w-full">{busy ? "Menyimpan..." : "Simpan password"}</button>
        </form>
      )}
    </AuthLayout>
  );
}
