"use client";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { ThemeToggle } from "@/components/ThemeToggle";
import { m } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

import { CAMPUS_DESTINATION } from "@/lib/constants";
import { Icon, type IconName } from "@/components/Icon";
import { springSoft } from "@/components/Motion";
import { Skeleton } from "@/components/Skeleton";
import { toast } from "@/components/Toast";
import { clearProfileCache, currentUser, loadProfile } from "@/lib/session";
import { getSupabaseClient, SupabaseConfigError } from "@/lib/supabaseClient";

// mobile:false = tidak muncul di tab bawah ponsel (Riwayat dibuka dari Tren supaya tab tidak sesak)
const NAV: { href: string; label: string; short: string; icon: IconName; mobile?: false }[] = [
  { href: "/dashboard", label: "Catatan", short: "Catatan", icon: "pen" },
  { href: "/ringkasan", label: "Dashboard Saya", short: "Tren", icon: "chart" },
  { href: "/riwayat", label: "Riwayat", short: "Riwayat", icon: "history", mobile: false },
  { href: "/chat", label: "Chat Konselor", short: "Chat", icon: "chat" },
  { href: "/bantuan", label: "Bantuan", short: "Bantuan", icon: "heart" },
  { href: "/profil", label: "Profil", short: "Profil", icon: "user" },
];

export type Session = { supabase: SupabaseClient; user: User };
type AuthState = { status: "loading" } | { status: "error"; message: string } | ({ status: "ready" } & Session);

/** Login wajib & khusus mahasiswa: tamu ke /login, konselor/admin ke Campus Dashboard. */
export function useStudent(): AuthState {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({ status: "loading" });
  useEffect(() => {
    let supabase: SupabaseClient;
    try {
      supabase = getSupabaseClient();
    } catch (e) {
      setState({ status: "error", message: e instanceof SupabaseConfigError ? e.message : "Konfigurasi tidak valid." });
      return;
    }
    (async () => {
      const user = await currentUser(supabase);
      if (!user) {
        toast.success("Masuk dulu untuk membuka halaman ini.");
        return router.replace("/login");
      }
      const me = await loadProfile(supabase, user.id);
      if (me.role === "konselor" || me.role === "admin") {
        toast.success("Halaman ini khusus mahasiswa. Kamu diarahkan ke Campus Dashboard.");
        return router.replace(CAMPUS_DESTINATION);
      }
      setState({ status: "ready", supabase, user });
    })();
  }, [router]);
  return state;
}

export function StudentNav() {
  const path = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  // Halaman publik (Privasi, Bantuan) juga memakai layout ini: tamu mendapat header Masuk/Daftar, bukan menu mahasiswa
  // null = belum diketahui; selama itu hanya logo yang tampil supaya menu mahasiswa tidak berkedip untuk tamu
  const viewer = useViewer(path);
  async function logout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      clearProfileCache();
      const { error } = await getSupabaseClient().auth.signOut();
      if (error) {
        toast.error("Gagal keluar dari sesi. Mengarahkan ke halaman masuk.");
      } else {
        toast.success("Kamu sudah keluar.");
      }
    } catch {
      toast.error("Gagal keluar dari sesi. Mengarahkan ke halaman masuk.");
    } finally {
      router.replace("/login");
    }
  }
  const isActive = (href: string) => path === href || path === `${href}/`;
  // Di ponsel, Riwayat bagian dari Tren
  const isActiveTab = (href: string) => isActive(href) || (href === "/ringkasan" && isActive("/riwayat"));
  // Menu mahasiswa hanya untuk mahasiswa; tamu dan konselor/admin mendapat header publik
  if (viewer !== "mahasiswa") return <PublicHeader viewer={viewer} />;
  return (
    <>
      <header className="sticky top-0 z-30 bg-surface-raised/95 backdrop-blur border-b border-brand-100 print:hidden">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 h-16 flex items-center gap-6">
          <Link href="/" className="inline-flex min-h-11 items-center font-serif text-2xl font-semibold text-brand-900">Instride</Link>
          <nav aria-label="Navigasi mahasiswa" className="hidden sm:block flex-1">
            <ul className="isolate flex gap-1">
              {NAV.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={isActive(n.href) ? "page" : undefined}
                    className={`relative inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors duration-150 ${
                      isActive(n.href) ? "text-brand-900" : "text-ink hover:text-brand-700"
                    }`}
                  >
                    {isActive(n.href) && (
                      <m.span layoutId="nav-pill" transition={springSoft} aria-hidden="true" className="absolute inset-0 -z-10 rounded-full bg-brand-50" />
                    )}
                    {n.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ml-auto flex items-center sm:ml-0">
          <ThemeToggle />
          <button type="button" onClick={logout} disabled={loggingOut}
            className="min-h-11 px-3 text-sm font-medium text-ink transition-[transform,color] duration-150 ease-out hover:text-brand-700 enabled:active:scale-[0.96] disabled:cursor-not-allowed disabled:text-muted motion-reduce:enabled:active:scale-100">
            {loggingOut ? "Keluar..." : "Keluar"}
          </button>
          </div>
        </div>
      </header>

      {/* Ponsel: tab bawah seperti aplikasi, mudah dijangkau jempol */}
      <nav aria-label="Navigasi mahasiswa (ponsel)" className="print:hidden sm:hidden fixed inset-x-0 bottom-0 z-30 border-t border-brand-100 bg-surface-raised/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <ul className="isolate grid grid-cols-5">
          {NAV.filter((n) => n.mobile !== false).map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={isActiveTab(n.href) ? "page" : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors duration-150 ${
                  isActiveTab(n.href) ? "text-brand-900" : "text-muted"
                }`}
              >
                {isActiveTab(n.href) && (
                  <m.span layoutId="tab-pill" transition={springSoft} aria-hidden="true" className="absolute inset-x-2 top-1.5 bottom-1.5 -z-10 rounded-2xl bg-brand-50" />
                )}
                <Icon name={n.icon} className="h-5 w-5" strokeWidth={isActiveTab(n.href) ? 2.2 : 1.8} />
                {n.short}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}

type Viewer = "tamu" | "mahasiswa" | "kampus" | null; // null = belum diketahui

/** Siapa yang melihat halaman publik: tamu, mahasiswa, atau konselor/admin. */
function useViewer(dep?: unknown): Viewer {
  const [viewer, setViewer] = useState<Viewer>(null);
  useEffect(() => {
    let supabase: SupabaseClient;
    try {
      supabase = getSupabaseClient();
    } catch {
      setViewer("tamu");
      return;
    }
    (async () => {
      const u = await currentUser(supabase);
      if (!u) return setViewer("tamu");
      const me = await loadProfile(supabase, u.id);
      setViewer(me.role === "konselor" || me.role === "admin" ? "kampus" : "mahasiswa");
    })().catch(() => setViewer("tamu"));
  }, [dep]);
  return viewer;
}

/** Header halaman publik (Privasi, dan Bantuan untuk tamu/konselor): tanpa menu mahasiswa. */
export function PublicHeader({ viewer: given }: { viewer?: Viewer }) {
  const own = useViewer();
  const viewer = given !== undefined ? given : own;
  return (
    <header className="sticky top-0 z-30 bg-surface-raised/95 backdrop-blur border-b border-brand-100 print:hidden">
      <div className="max-w-5xl mx-auto px-4 sm:px-8 h-16 flex items-center gap-2">
        <Link href="/" className="inline-flex min-h-11 items-center font-serif text-2xl font-semibold text-brand-900">Instride</Link>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          {viewer === "tamu" && (
            <>
              <Link href="/login" className="inline-flex min-h-11 items-center px-3 text-sm font-medium text-ink hover:text-brand-700">Masuk</Link>
              <Link href="/register" className="btn">Daftar</Link>
            </>
          )}
          {viewer === "mahasiswa" && <Link href="/dashboard" className="btn">Buka aplikasi</Link>}
          {viewer === "kampus" && <Link href={CAMPUS_DESTINATION} className="btn">Campus Dashboard</Link>}
        </div>
      </div>
    </header>
  );
}

/** Hanya tampil untuk mahasiswa yang sudah masuk (fitur pribadi di halaman publik). */
export function StudentOnly({ children }: { children: ReactNode }) {
  return useViewer() === "mahasiswa" ? <>{children}</> : null;
}

export function StudentPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <main className="page-enter max-w-5xl mx-auto px-4 sm:px-8 pt-8 pb-24 sm:pb-12 space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-ink">{title}</h1>
        {intro && <p className="mt-1 text-muted">{intro}</p>}
      </div>
      {children}
    </main>
  );
}

export function Loading() {
  return (
    <div aria-busy="true" aria-label="Memuat data" className="space-y-4">
      <Skeleton className="h-28 w-full rounded-2xl border border-brand-100" />
      <Skeleton className="h-64 w-full rounded-2xl border border-brand-100" />
    </div>
  );
}

export function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded-xl bg-negative-tint p-3 text-sm text-negative">
      {message}
    </p>
  );
}

const BADGE: Record<string, string> = {
  Positif: "border-transparent bg-[rgb(var(--mood-4-tint))] text-ink",
  Netral: "bg-surface text-muted border-brand-100",
  Negatif: "bg-negative-tint text-negative border-negative/30",
};

export function SentimentBadge({ sentiment }: { sentiment: string | null }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${BADGE[sentiment ?? ""] ?? "bg-surface-raised text-muted border-brand-100"}`}>
      {sentiment ?? "Menunggu analisis"}
    </span>
  );
}

/** Analisis sentimen jurnal yang belum berlabel. Dipanggil di latar belakang (jangan di-await sebelum data
 *  ditampilkan): bila Space sedang tidur, panggilan ini bisa butuh puluhan detik.
 *  Mengembalikan jumlah jurnal yang baru dianalisis (0 bila gagal / tidak ada). */
export async function analyzePending(supabase: SupabaseClient): Promise<number> {
  try {
    const { data } = await supabase.functions.invoke("analyze-sentiment", { body: {} });
    return Number((data as { analyzed?: number } | null)?.analyzed ?? 0);
  } catch {
    return 0; /* Edge Function belum ter-deploy / offline */
  }
}

/** Muat riwayat sekarang juga, lalu muat ulang diam-diam bila analisis latar belakang menghasilkan label baru. */
export function loadWithBackgroundAnalysis(
  supabase: SupabaseClient,
  onData: (r: Awaited<ReturnType<typeof loadHistory>>) => void,
) {
  let alive = true;
  loadHistory(supabase).then((r) => alive && onData(r));
  analyzePending(supabase).then(async (n) => {
    if (n > 0 && alive) {
      const r = await loadHistory(supabase);
      if (alive) onData(r);
    }
  });
  return () => {
    alive = false;
  };
}

/** Ambil mood + jurnal (dengan sentimen) milik user; RLS membatasi ke data sendiri. */
export async function loadHistory(supabase: SupabaseClient) {
  const [moods, journals] = await Promise.all([
    supabase.from("moods").select("mood_value, recorded_at, activities").order("recorded_at", { ascending: false }).limit(1000),
    supabase
      .from("journals")
      .select("journal_id, content, created_at, sentiment_analysis(sentiment, emotion)")
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  return { moods: moods.data ?? [], journals: journals.data ?? [], error: moods.error || journals.error };
}
