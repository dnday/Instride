"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";

import { AuthLayout } from "@/components/AuthLayout";
import { isValidEmail } from "@/lib/authValidation";
import { getSupabaseClient } from "@/lib/supabaseClient";

export default function LupaPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!isValidEmail(email.trim())) return setError("Masukkan alamat email yang valid.");
    setError(null);
    setBusy(true);
    try {
      await getSupabaseClient().auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/reset-password`,
      });
      // Pesan sama apa pun hasilnya, supaya halaman ini tidak bisa dipakai menebak email yang terdaftar
      setSent(true);
    } catch {
      setError("Gagal mengirim. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Lupa password" subtitle="Kami kirim tautan untuk membuat password baru ke emailmu.">
      {sent ? (
        <div role="status" className="space-y-4 text-ink">
          <p>Kalau <strong>{email.trim()}</strong> terdaftar, tautan untuk membuat password baru sudah dikirim. Periksa juga folder spam.</p>
          <Link href="/login" className="btn w-full">Kembali ke halaman masuk</Link>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-ink">Email</label>
            <input id="email" type="email" autoComplete="email" inputMode="email" value={email}
              onChange={(e) => setEmail(e.target.value)} className={`field mt-1 ${error ? "border-negative" : ""}`}
              aria-invalid={error ? "true" : undefined} aria-describedby={error ? "email-error" : undefined} />
            {error && <p id="email-error" role="alert" className="mt-1 text-xs text-negative">{error}</p>}
          </div>
          <button type="submit" disabled={busy} className="btn w-full">{busy ? "Mengirim..." : "Kirim tautan"}</button>
          <p className="text-center text-sm text-ink">
            Ingat password? <Link href="/login" className="font-semibold text-brand-700 hover:underline">Masuk</Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
