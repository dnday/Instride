"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect, useState } from "react";

import { ExportData } from "@/components/ExportData";
import { CardTitle, Icon } from "@/components/Icon";
import { ErrorNote, loadHistory, type Session, StudentPage, useStudent } from "@/components/StudentShell";
import { ProfileSkeleton } from "@/components/Skeleton";
import { toast } from "@/components/Toast";
import { MESSAGES, NAME_MAX_LENGTH, newPasswordError } from "@/lib/authValidation";
import {
  DEFAULT_REMINDER_TIME,
  getNotificationPermission,
  isIosNonStandalone,
  isValidReminderTime,
  type NotificationState,
  readReminderSettings,
  requestNotificationPermission,
  saveReminderSettings,
  sendReminderNotification,
} from "@/lib/reminder";
import { mergeEntries, streak } from "@/lib/history";
import { clearProfileCache } from "@/lib/session";
import { readTheme, saveTheme, type Theme } from "@/lib/theme";

type Note = { ok: boolean; text: string } | null;

const THEME_OPTIONS: { value: Theme; label: string }[] = [
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
  { value: "system", label: "Ikut sistem" },
];

// Tombol simpan nonaktif tampil meredup dengan teks terbaca (kontras >= 4.5:1), tidak pudar
const SAVE_BTN = "btn disabled:bg-brand-100 disabled:text-muted disabled:opacity-100 disabled:hover:bg-brand-100";

export default function ProfilPage() {
  const auth = useStudent();
  return (
    <div className="relative isolate overflow-hidden">
      <StudentPage title="Profil & Pengaturan" intro="Atur akun, tampilan, dan pengingatmu.">
        {auth.status === "error" && <ErrorNote message={auth.message} />}
        {auth.status === "loading" && <ProfileSkeleton />}
        {auth.status === "ready" && <Settings supabase={auth.supabase} user={auth.user} />}
      </StudentPage>
    </div>
  );
}

function Settings({ supabase, user }: Session) {
  const [name, setName] = useState("");
  const [savedName, setSavedName] = useState("");
  const [nameNote, setNameNote] = useState<Note>(null);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passNote, setPassNote] = useState<Note>(null);
  const metaTime = typeof user.user_metadata?.daily_reminder_time === "string" && isValidReminderTime(user.user_metadata.daily_reminder_time)
    ? user.user_metadata.daily_reminder_time
    : DEFAULT_REMINDER_TIME;
  const [reminder, setReminder] = useState<boolean>(user.user_metadata?.daily_reminder === true);
  const [reminderTime, setReminderTime] = useState<string>(metaTime);
  const [notifPermission, setNotifPermission] = useState<NotificationState>("default");
  const [iosNeedsInstall, setIosNeedsInstall] = useState(false);
  const [theme, setTheme] = useState<Theme>("system");
  const [busy, setBusy] = useState<"name" | "pass" | "reminder" | "notif" | null>(null);
  const [stats, setStats] = useState<{ streak: number; days: number; journals: number } | null>(null);

  useEffect(() => {
    let alive = true;
    loadHistory(supabase).then((r) => {
      if (!alive || r.error) return;
      const entries = mergeEntries(r.moods, r.journals);
      setStats({ streak: streak(entries), days: entries.length, journals: entries.reduce((n, e) => n + e.journals.length, 0) });
    });
    return () => {
      alive = false;
    };
  }, [supabase]);

  useEffect(() => {
    setTheme(readTheme());
    setNotifPermission(getNotificationPermission());
    setIosNeedsInstall(isIosNonStandalone());
    const stored = readReminderSettings();
    if (stored.enabled !== reminder) {
      saveReminderSettings({ enabled: reminder, time: metaTime });
    } else if (isValidReminderTime(stored.time)) {
      setReminderTime(stored.time);
    }
  }, [metaTime, reminder]);

  function chooseTheme(next: Theme) {
    setTheme(next);
    saveTheme(next);
  }

  useEffect(() => {
    supabase.from("users").select("name").eq("user_id", user.id).single().then(({ data }) => {
      setName(data?.name ?? "");
      setSavedName(data?.name ?? "");
    });
  }, [supabase, user.id]);

  async function saveName(e: FormEvent) {
    e.preventDefault();
    setNameNote(null);
    const value = name.trim();
    if (!value) return setNameNote({ ok: false, text: MESSAGES.nameRequired });
    if (value.length > NAME_MAX_LENGTH) return setNameNote({ ok: false, text: MESSAGES.nameTooLong });
    setBusy("name");
    // Hanya kolom name yang boleh diubah user (email & role dijaga trigger database)
    const { error } = await supabase.from("users").update({ name: value }).eq("user_id", user.id);
    setBusy(null);
    if (error) {
      toast.error("Nama gagal disimpan. Periksa koneksi lalu coba lagi.");
      return;
    }
    clearProfileCache(); // sapaan di halaman Catatan memakai nama baru
    setSavedName(value);
    setName(value);
    toast.success("Nama tersimpan.");
  }

  async function savePassword(e: FormEvent) {
    e.preventDefault();
    setPassNote(null);
    const passwordProblem = newPasswordError(password);
    if (passwordProblem) return setPassNote({ ok: false, text: passwordProblem });
    if (password !== confirm) return setPassNote({ ok: false, text: "Konfirmasi password tidak sama" });
    setBusy("pass");
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(null);
    if (error) {
      toast.error("Password gagal diubah. Coba masuk ulang lalu ulangi.");
      return;
    }
    setPassword("");
    setConfirm("");
    toast.success("Password berhasil diubah.");
  }

  async function toggleReminder() {
    const next = !reminder;
    setReminder(next);
    saveReminderSettings({ enabled: next, time: reminderTime });
    setBusy("reminder");
    if (next && notifPermission === "default") {
      const result = await requestNotificationPermission();
      setNotifPermission(result);
    }
    const { error } = await supabase.auth.updateUser({
      data: { daily_reminder: next, daily_reminder_time: reminderTime },
    });
    setBusy(null);
    if (error) {
      setReminder(!next);
      saveReminderSettings({ enabled: !next, time: reminderTime });
      toast.error("Preferensi pengingat gagal disimpan. Coba lagi.");
      return;
    }
    toast.success(next ? "Pengingat harian aktif." : "Pengingat harian nonaktif.");
  }

  async function changeReminderTime(nextTime: string) {
    if (!isValidReminderTime(nextTime)) return;
    const prevTime = reminderTime;
    setReminderTime(nextTime);
    saveReminderSettings({ enabled: reminder, time: nextTime });
    setBusy("reminder");
    const { error } = await supabase.auth.updateUser({
      data: { daily_reminder: reminder, daily_reminder_time: nextTime },
    });
    setBusy(null);
    if (error) {
      setReminderTime(prevTime);
      saveReminderSettings({ enabled: reminder, time: prevTime });
      toast.error("Jam pengingat gagal disimpan. Coba lagi.");
      return;
    }
    toast.success(`Jam pengingat diatur ke ${nextTime}.`);
  }

  async function askNotificationPermission() {
    setBusy("notif");
    const result = await requestNotificationPermission();
    setNotifPermission(result);
    setBusy(null);
    if (result === "granted") {
      toast.success("Izin notifikasi aktif.");
    } else if (result === "denied") {
      toast.error("Izin notifikasi ditolak. Aktifkan lewat setelan browser.");
    } else {
      toast.error("Izin notifikasi belum diberikan.");
    }
  }

  async function testNotification() {
    const ok = await sendReminderNotification(
      "Tes pengingat Instride",
      "Notifikasi aktif. Pengingat harian akan muncul di jam yang kamu pilih saat browser berjalan."
    );
    if (ok) {
      toast.success("Notifikasi percobaan dikirim.");
    } else {
      toast.error("Notifikasi gagal dikirim. Periksa izin notifikasi di browser.");
    }
  }

  return (
    <div className="space-y-6">
      <section aria-label="Ringkasan akun" className="card flex flex-col gap-5 sm:flex-row sm:items-center">
        <div aria-hidden="true" className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-brand-50 font-serif text-3xl font-semibold text-brand-900">
          {(savedName || user.email || "?").charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-serif text-2xl font-semibold text-ink">{savedName || "Mahasiswa"}</h2>
          <p className="break-all text-sm text-muted">{user.email}</p>
        </div>
        <dl className="grid w-full grid-cols-3 gap-3 sm:w-auto">
          {[
            { label: "Streak", value: stats ? `${stats.streak} hari` : "–", icon: "flame" as const },
            { label: "Hari tercatat", value: stats ? String(stats.days) : "–", icon: "calendar" as const },
            { label: "Jurnal", value: stats ? String(stats.journals) : "–", icon: "notes" as const },
          ].map((s) => (
            <div key={s.label} className="rounded-xl bg-surface p-3 text-center sm:min-w-24">
              <dt className="flex items-center justify-center gap-1 text-xs font-semibold uppercase tracking-wide text-muted">
                <Icon name={s.icon} className="h-3.5 w-3.5" />
                {s.label}
              </dt>
              <dd className="tnum mt-1 text-lg font-semibold text-ink">{s.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="grup-akun" className="space-y-3">
        <h2 id="grup-akun" className="type-h3">Akun</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <form onSubmit={saveName} className="card space-y-4" noValidate>
            <CardTitle icon="user">Data diri</CardTitle>
            <div>
              <label htmlFor="name" className="label">Nama lengkap</label>
              <input id="name" className="field" value={name} maxLength={255} autoComplete="name"
                aria-describedby={nameNote ? "name-note" : undefined} aria-invalid={nameNote?.ok === false || undefined}
                onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <p className="label">Email</p>
              <p className="break-all text-sm text-ink">{user.email}</p>
            </div>
            <FormNote id="name-note" note={nameNote} />
            <button type="submit" className={`${SAVE_BTN} w-full`} disabled={busy === "name" || name.trim() === savedName}>
              {busy === "name" ? "Menyimpan..." : "Simpan nama"}
            </button>
          </form>

          <form onSubmit={savePassword} className="card space-y-4" noValidate>
            <CardTitle icon="lock">Ubah password</CardTitle>
            <div>
              <label htmlFor="password" className="label">Password baru</label>
              <input id="password" type="password" className="field" value={password} autoComplete="new-password"
                aria-describedby={passNote ? "pass-note" : undefined} aria-invalid={passNote?.ok === false || undefined}
                onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div>
              <label htmlFor="confirm" className="label">Ulangi password baru</label>
              <input id="confirm" type="password" className="field" value={confirm} autoComplete="new-password"
                onChange={(e) => setConfirm(e.target.value)} />
            </div>
            <FormNote id="pass-note" note={passNote} />
            <button type="submit" className={`${SAVE_BTN} w-full`} disabled={busy === "pass" || !password}>
              {busy === "pass" ? "Menyimpan..." : "Simpan password"}
            </button>
          </form>
        </div>
      </section>

      <section aria-labelledby="grup-preferensi" className="space-y-3">
        <h2 id="grup-preferensi" className="type-h3">Preferensi</h2>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:items-start">
          <div className="card space-y-4">
            <CardTitle icon="sun">Tampilan</CardTitle>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span id="theme-label" className="text-sm text-ink">Tema tampilan</span>
              <div role="radiogroup" aria-labelledby="theme-label"
                className="inline-flex rounded-full border border-brand-100 bg-surface p-1">
                {THEME_OPTIONS.map((opt) => {
                  const active = theme === opt.value;
                  return (
                    <button key={opt.value} type="button" role="radio" aria-checked={active}
                      onClick={() => chooseTheme(opt.value)}
                      className={`min-h-11 rounded-full px-3.5 text-sm font-medium transition-colors duration-150 ${
                        active ? "bg-brand-700 text-on-brand" : "text-muted hover:text-ink"
                      }`}>
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card space-y-4">
            <CardTitle icon="bell">Pengingat harian</CardTitle>
            <div className="flex items-center justify-between gap-4">
              <span id="reminder-label" className="text-sm text-ink">Pengingat harian untuk mencatat mood</span>
              <button type="button" role="switch" aria-checked={reminder} aria-labelledby="reminder-label"
                disabled={busy === "reminder"} onClick={toggleReminder}
                className="grid h-11 w-14 shrink-0 place-items-center disabled:opacity-60">
                <span className={`flex h-7 w-12 items-center rounded-full p-0.5 transition-colors ${reminder ? "bg-brand-700" : "bg-neutral/40"}`}>
                  <span className={`h-6 w-6 rounded-full bg-surface-raised transition-transform motion-reduce:transition-none ${reminder ? "translate-x-5" : ""}`} />
                </span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-brand-100 pt-4">
              <label htmlFor="reminder-time" className="text-sm text-ink">Jam pengingat harian</label>
              <input
                id="reminder-time"
                type="time"
                value={reminderTime}
                disabled={busy === "reminder"}
                onChange={(e) => void changeReminderTime(e.target.value)}
                className="field w-auto min-w-[120px] tnum"
              />
            </div>

            <div className="space-y-3 rounded-xl border border-brand-100 bg-surface p-4 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-ink">
                  <span className="font-medium">Status izin notifikasi:</span>
                  {notifPermission === "granted" && (
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-900">Aktif</span>
                  )}
                  {notifPermission === "default" && (
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-muted">Belum diminta</span>
                  )}
                  {notifPermission === "denied" && (
                    <span className="rounded-full bg-negative-tint px-2.5 py-0.5 text-xs font-semibold text-negative">Diblokir</span>
                  )}
                  {notifPermission === "unsupported" && (
                    <span className="rounded-full bg-negative-tint px-2.5 py-0.5 text-xs font-semibold text-negative">Tidak didukung</span>
                  )}
                </div>

                {notifPermission === "default" && (
                  <button
                    type="button"
                    className="btn-ghost px-3.5 py-1.5 text-sm"
                    disabled={busy === "notif"}
                    onClick={() => void askNotificationPermission()}
                  >
                    {busy === "notif" ? "Meminta izin..." : "Izinkan notifikasi"}
                  </button>
                )}

                {notifPermission === "granted" && (
                  <button
                    type="button"
                    className="btn-ghost px-3.5 py-1.5 text-sm"
                    onClick={() => void testNotification()}
                  >
                    Kirim tes notifikasi
                  </button>
                )}
              </div>

              {notifPermission === "denied" && (
                <p className="text-negative">
                  Izin notifikasi diblokir oleh browser. Klik ikon gembok/info di bilah alamat, ubah izin Notifikasi menjadi Izinkan, lalu muat ulang halaman ini.
                </p>
              )}

              {iosNeedsInstall && (
                <p className="text-muted">
                  Di iPhone/iPad, notifikasi web hanya berjalan jika Instride dipasang ke Home Screen (Safari: Bagikan → Tambah ke Layar Utama, iOS 16.4+).
                </p>
              )}

              <p className="text-muted">
                Pengingat hanya muncul saat browser masih berjalan. Jika aplikasi ditutup penuh atau HP terkunci, notifikasi tidak muncul. Untuk pengingat yang pasti, pakai alarm di HP.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="grup-data" className="space-y-3">
        <h2 id="grup-data" className="type-h3">Data &amp; privasi</h2>
        <ExportData />
        <DataSection supabase={supabase} user={user} />
      </section>
    </div>
  );
}

/** Hak penghapusan data (UU 27/2022): konfirmasi dua langkah di halaman, tanpa dialog browser. */
function DataSection({ supabase, user }: Session) {
  const router = useRouter();
  const [confirming, setConfirming] = useState<"entries" | "account" | null>(null);
  const [busy, setBusy] = useState(false);

  async function run() {
    setBusy(true);
    try {
      if (confirming === "entries") {
        // RLS hanya mengizinkan menghapus baris milik sendiri; sentimen ikut terhapus (ON DELETE CASCADE)
        const [m, j] = await Promise.all([
          supabase.from("moods").delete().eq("user_id", user.id),
          supabase.from("journals").delete().eq("user_id", user.id),
        ]);
        if (m.error || j.error) throw new Error();
        toast.success("Semua mood dan jurnalmu sudah dihapus.");
      } else {
        const { error } = await supabase.functions.invoke("delete-account", { body: {} });
        if (error) throw error;
        clearProfileCache();
        await supabase.auth.signOut();
        toast.success("Akunmu sudah dihapus.");
        router.replace("/");
        return;
      }
      setConfirming(null);
    } catch {
      toast.error("Penghapusan gagal. Periksa koneksi lalu coba lagi.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card">
      <CardTitle icon="shield">Data saya</CardTitle>
      <p className="mt-1 text-sm text-ink">
        Kamu bisa menghapus data kapan saja. Penghapusan bersifat permanen dan tidak bisa dibatalkan. Lihat{" "}
        <Link href="/privasi" className="font-semibold text-brand-700 underline">Kebijakan Privasi</Link>.
      </p>
      {confirming ? (
        <div role="alert" className="mt-4 rounded-xl border border-negative/30 bg-negative-tint p-4 text-sm text-ink">
          <p className="font-semibold">
            {confirming === "entries"
              ? "Hapus semua mood, jurnal, dan hasil analisisnya?"
              : "Hapus akun beserta semua mood dan jurnal?"}
          </p>
          <p className="mt-1">Tindakan ini permanen.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className="btn bg-negative hover:bg-negative" disabled={busy} onClick={run}>
              {busy ? "Menghapus..." : "Ya, hapus permanen"}
            </button>
            <button type="button" className="btn-ghost" disabled={busy} onClick={() => setConfirming(null)}>
              Batal
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-ghost" onClick={() => setConfirming("entries")}>
            Hapus semua catatan
          </button>
          <button type="button" className="btn-ghost text-negative border-negative" onClick={() => setConfirming("account")}>
            Hapus akun
          </button>
        </div>
      )}
    </section>
  );
}

function FormNote({ id, note }: { id: string; note: Note }) {
  if (!note) return null;
  return (
    <p id={id} role={note.ok ? "status" : "alert"} className={`text-sm ${note.ok ? "text-brand-700" : "text-negative"}`}>
      {note.text}
    </p>
  );
}
