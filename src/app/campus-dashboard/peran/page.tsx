"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

import { CampusHeader } from "@/components/CampusHeader";
import { Icon, type IconName } from "@/components/Icon";
import { PageEnter, springSoft } from "@/components/Motion";
import { Skeleton } from "@/components/Skeleton";
import { toast } from "@/components/Toast";
import { getSupabaseClient } from "@/lib/supabaseClient";

type Role = "mahasiswa" | "konselor" | "admin";
type Account = { user_id: string; name: string; email: string; role: Role };
type State =
  | { status: "loading" }
  | { status: "denied"; title: string; message: string; action?: { href: string; label: string } }
  | { status: "ready"; supabase: SupabaseClient; me: string };

const ROLES: { id: Role; label: string; icon: IconName; hint: string }[] = [
  { id: "mahasiswa", label: "Mahasiswa", icon: "user", hint: "Mencatat mood dan jurnal" },
  { id: "konselor", label: "Konselor", icon: "chat", hint: "Statistik kampus dan kotak masuk chat" },
  { id: "admin", label: "Admin", icon: "shieldCheck", hint: "Semua akses konselor, data demo, dan kelola peran" },
];

export default function KelolaPeran() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  const [accounts, setAccounts] = useState<Account[] | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Role | "semua">("semua");
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    let supabase: SupabaseClient;
    try {
      supabase = getSupabaseClient();
    } catch {
      return setState({ status: "denied", title: "Layanan belum dikonfigurasi", message: "Periksa variabel lingkungan Supabase." });
    }
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        toast.success("Masuk dulu untuk membuka halaman ini.");
        return router.replace("/login");
      }
      const { data: admin } = await supabase.rpc("is_admin");
      if (!admin)
        return setState({
          status: "denied",
          title: "Khusus admin",
          message: "Hanya admin yang bisa mengubah peran akun. Minta admin kampus bila kamu perlu akses konselor.",
          action: { href: "/campus-dashboard", label: "Kembali ke Ringkasan" },
        });
      setState({ status: "ready", supabase, me: auth.user.id });
    })();
  }, [router]);

  // Cari di server (debounce 250 ms) agar tidak memuat semua akun sekaligus
  useEffect(() => {
    if (state.status !== "ready") return;
    const t = setTimeout(async () => {
      const { data, error } = await state.supabase.rpc("admin_list_users", { q: q.trim() });
      if (error) toast.error("Daftar akun gagal dimuat. Coba muat ulang halaman.");
      else setAccounts(data as Account[]);
    }, 250);
    return () => clearTimeout(t);
  }, [state, q]);

  const counts = useMemo(() => {
    const c = { semua: accounts?.length ?? 0, mahasiswa: 0, konselor: 0, admin: 0 };
    accounts?.forEach((a) => c[a.role]++);
    return c;
  }, [accounts]);
  const shown = accounts?.filter((a) => filter === "semua" || a.role === filter) ?? [];

  async function change(a: Account, role: Role) {
    if (state.status !== "ready" || role === a.role || saving) return;
    setSaving(a.user_id);
    const { error } = await state.supabase.rpc("admin_set_role", { target_user_id: a.user_id, new_role: role });
    setSaving(null);
    if (error) return toast.error(`Gagal mengubah peran ${a.name}: ${error.message}`);
    setAccounts((list) => list?.map((x) => (x.user_id === a.user_id ? { ...x, role } : x)) ?? null);
    toast.success(`${a.name} sekarang ${ROLES.find((r) => r.id === role)!.label.toLowerCase()}.`);
  }

  return (
    <div className="min-h-screen">
      <CampusHeader active="peran" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
        <PageEnter className="space-y-6">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-ink">Kelola Peran</h1>
            <p className="mt-1 text-muted">Jadikan akun sebagai konselor atau admin. Akun baru selalu terdaftar sebagai mahasiswa.</p>
          </div>

          {state.status === "loading" && <Skeleton className="h-96 w-full rounded-2xl" />}
          {state.status === "denied" && (
            <div role="alert" className="rounded-2xl border border-brand-100 bg-surface-raised p-8 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-700"><Icon name="lock" className="h-5 w-5" /></span>
              <h2 className="mt-4 text-lg font-semibold text-ink">{state.title}</h2>
              <p className="mx-auto mt-2 max-w-md text-muted">{state.message}</p>
              {state.action && <Link href={state.action.href} className="btn mt-5">{state.action.label}</Link>}
            </div>
          )}

          {state.status === "ready" && (
            <>
              {/* Ringkasan sekaligus filter */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4" role="group" aria-label="Saring berdasarkan peran">
                {([{ id: "semua", label: "Semua akun", icon: "campus" as IconName }, ...ROLES] as const).map((r) => (
                  <button key={r.id} type="button" aria-pressed={filter === r.id} onClick={() => setFilter(r.id)}
                    className={`relative isolate flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors duration-150 ${
                      filter === r.id ? "border-brand-700" : "border-brand-100 hover:border-brand-200"
                    }`}>
                    {filter === r.id && <m.span layoutId="role-filter" transition={springSoft} className="absolute inset-0 -z-10 rounded-2xl bg-brand-50" />}
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-raised text-brand-700 ring-1 ring-brand-100">
                      <Icon name={r.icon} className="h-5 w-5" />
                    </span>
                    <span>
                      <span className="tnum block text-xl font-bold text-ink">{accounts ? counts[r.id] : "–"}</span>
                      <span className="text-xs font-medium text-muted">{r.label}</span>
                    </span>
                  </button>
                ))}
              </div>

              <div className="rounded-2xl border border-brand-100 bg-surface-raised">
                <div className="border-b border-brand-100 p-4">
                  <label htmlFor="cari-akun" className="sr-only">Cari nama atau email</label>
                  <input id="cari-akun" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama atau email…" className="field" />
                </div>
                {!accounts ? (
                  <div className="space-y-3 p-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
                ) : shown.length === 0 ? (
                  <p className="p-8 text-center text-muted">{q ? `Tidak ada akun yang cocok dengan "${q}".` : "Belum ada akun dengan peran ini."}</p>
                ) : (
                  <ul className="divide-y divide-brand-100">
                    <AnimatePresence initial={false}>
                      {shown.map((a) => (
                        <m.li key={a.user_id} layout initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }}
                          transition={springSoft} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
                          <div className="flex min-w-0 flex-1 items-center gap-3">
                            <span aria-hidden="true" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${
                              a.role === "admin" ? "bg-brand-700 text-on-brand" : a.role === "konselor" ? "bg-brand-100 text-brand-900" : "bg-surface text-muted ring-1 ring-brand-100"
                            }`}>{(a.name || a.email).charAt(0).toUpperCase()}</span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-ink">
                                {a.name || "Tanpa nama"}
                                {a.user_id === state.me && <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-medium text-brand-900">Kamu</span>}
                              </p>
                              <p className="truncate text-sm text-muted">{a.email}</p>
                            </div>
                          </div>
                          {/* Kontrol bersegmen: peran sendiri dikunci agar admin tidak mengunci dirinya keluar */}
                          <div role="radiogroup" aria-label={`Peran ${a.name}`} className="isolate inline-flex rounded-full bg-surface p-1 ring-1 ring-brand-100">
                            {ROLES.map((r) => {
                              const on = a.role === r.id;
                              const locked = a.user_id === state.me;
                              return (
                                <button key={r.id} type="button" role="radio" aria-checked={on} title={locked ? "Peranmu sendiri tidak bisa diubah" : r.hint}
                                  disabled={locked || saving === a.user_id} onClick={() => change(a, r.id)}
                                  className={`relative min-h-9 rounded-full px-3 text-xs font-semibold transition-colors duration-150 disabled:cursor-not-allowed ${
                                    on ? "text-on-brand" : "text-muted enabled:hover:text-ink"
                                  }`}>
                                  {on && <m.span layoutId={`pill-${a.user_id}`} transition={springSoft} className="absolute inset-0 -z-10 rounded-full bg-brand-700" />}
                                  {r.label}
                                </button>
                              );
                            })}
                          </div>
                        </m.li>
                      ))}
                    </AnimatePresence>
                  </ul>
                )}
              </div>

              <div className="flex gap-3 rounded-2xl border border-brand-100 bg-surface-raised p-5 text-sm text-muted">
                <Icon name="shield" className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                <p>
                  Konselor bisa melihat statistik kampus dan membalas chat, tetapi tidak bisa membaca jurnal atau mood pribadi siapa pun.
                  Setiap perubahan peran berlaku saat akun tersebut membuka aplikasi lagi. Akun demo tidak ditampilkan di sini.
                </p>
              </div>
            </>
          )}
        </PageEnter>
      </main>
    </div>
  );
}
