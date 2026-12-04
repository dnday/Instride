"use client";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { ThemeToggle } from "@/components/ThemeToggle";
import { m } from "framer-motion";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

import { CAMPUS_DESTINATION } from "@/lib/constants";
import { Icon, type IconName } from "@/components/Icon";
import { MoodFace } from "@/components/MoodFace";
import { enterEase, springSoft } from "@/components/Motion";
import { Skeleton } from "@/components/Skeleton";
import { toast } from "@/components/Toast";
import { clearProfileCache, currentUser, loadProfile } from "@/lib/session";
import { getSupabaseClient, SupabaseConfigError } from "@/lib/supabaseClient";

// mobile:false = tidak muncul di tab bawah ponsel (Riwayat dibuka dari Tren supaya tab tidak sesak)
// tint/tone: warna mood untuk item aktif (kelas ditulis utuh supaya terbaca Tailwind)
const NAV: { href: string; label: string; short: string; icon: IconName; tint: string; tone: string; mobile?: false }[] = [
  { href: "/dashboard", label: "Catatan", short: "Catatan", icon: "pen", tint: "bg-[rgb(var(--mood-5-tint))]", tone: "text-[rgb(var(--mood-5))]" },
  { href: "/ringkasan", label: "Dashboard Saya", short: "Tren", icon: "chart", tint: "bg-[rgb(var(--mood-4-tint))]", tone: "text-[rgb(var(--mood-4))]" },
  { href: "/riwayat", label: "Riwayat", short: "Riwayat", icon: "history", tint: "bg-[rgb(var(--mood-3-tint))]", tone: "text-[rgb(var(--mood-3))]", mobile: false },
  { href: "/chat", label: "Chat Konselor", short: "Chat", icon: "chat", tint: "bg-[rgb(var(--mood-2-tint))]", tone: "text-[rgb(var(--mood-2))]" },
  { href: "/bantuan", label: "Bantuan", short: "Bantuan", icon: "heart", tint: "bg-[rgb(var(--mood-1-tint))]", tone: "text-[rgb(var(--mood-1))]" },
  { href: "/profil", label: "Profil", short: "Profil", icon: "user", tint: "bg-brand-50", tone: "text-brand-900" },
];

/** Logo: karakter mood + nama, dipakai header mahasiswa dan publik. */
function Brand() {
  return (
    <Link href="/" className="group inline-flex min-h-11 shrink-0 items-center gap-2 font-serif text-xl font-semibold text-brand-900">
      <m.span aria-hidden="true" className="inline-flex" animate={{ y: [0, -3, 0], rotate: [0, -5, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}>
        <MoodFace value={5} className="h-8 w-8 transition-transform duration-300 ease-out group-hover:-rotate-12 group-hover:scale-110 motion-reduce:transform-none" />
      </m.span>
      Instride
    </Link>
  );
}

/** Ikon menu: bergoyang sekali saat menu menjadi aktif. */
function NavIcon({ name, on, tone, className }: { name: IconName; on: boolean; tone: string; className: string }) {
  return (
    <m.span key={on ? "on" : "off"} aria-hidden="true" className={`inline-flex ${className}`}
      animate={on ? { rotate: [0, -14, 10, -4, 0], scale: [1, 1.25, 1] } : undefined}
      transition={{ duration: 0.55, ease: "easeOut" }}>
      <Icon name={name} className={`h-full w-full ${on ? tone : ""}`} strokeWidth={on ? 2.4 : 1.9} />
    </m.span>
  );
}

/** Kapsul mengambang dengan kaca buram, menempel di atas saat digulir. */
const BAR_WRAP = "sticky top-0 z-30 px-3 pt-3 sm:px-6 print:hidden";
const BAR = "mx-auto flex h-16 max-w-5xl items-center gap-4 rounded-full border border-brand-100 bg-surface-raised/85 pl-4 pr-2 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.25)] backdrop-blur-md sm:pl-5";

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
      <header className={BAR_WRAP}>
        <m.div className={BAR} initial={{ y: -28, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.6, ease: enterEase }}>
          <Brand />
          <nav aria-label="Navigasi mahasiswa" className="hidden sm:block flex-1">
            <ul className="isolate flex justify-center gap-0.5">
              {NAV.map((n, i) => {
                const on = isActive(n.href);
                return (
                  <m.li key={n.href} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15 + i * 0.05, duration: 0.4, ease: enterEase }}>
                    <Link
                      href={n.href}
                      aria-current={on ? "page" : undefined}
                      className={`group relative inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-semibold transition-colors duration-150 ${
                        on ? "text-ink" : "text-muted hover:text-ink"
                      }`}
                    >
                      {on && (
                        <m.span layoutId="nav-pill" transition={springSoft} aria-hidden="true" className={`absolute inset-0 -z-10 rounded-full ${n.tint}`} />
                      )}
                      <NavIcon name={n.icon} on={on} tone={n.tone} className="hidden h-4 w-4 lg:inline-flex transition-transform duration-150 group-hover:-translate-y-0.5" />
                      {n.label}
                    </Link>
                  </m.li>
                );
              })}
            </ul>
          </nav>
          <div className="ml-auto flex items-center gap-1 sm:ml-0">
            <ThemeToggle />
            <button type="button" onClick={logout} disabled={loggingOut}
              className="min-h-10 rounded-full border border-brand-100 px-4 text-sm font-semibold text-ink transition-[transform,background-color] duration-150 ease-out hover:bg-brand-50 enabled:active:scale-[0.96] disabled:cursor-not-allowed disabled:text-muted motion-reduce:enabled:active:scale-100">
              {loggingOut ? "Keluar..." : "Keluar"}
            </button>
          </div>
        </m.div>
      </header>

      {/* Ponsel: tab bawah seperti aplikasi, mudah dijangkau jempol */}
      <nav aria-label="Navigasi mahasiswa (ponsel)" className="print:hidden sm:hidden fixed inset-x-0 bottom-0 z-30 border-t border-brand-100 bg-surface-raised/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
        <ul className="isolate grid grid-cols-5">
          {NAV.filter((n) => n.mobile !== false).map((n) => (
            <li key={n.href}>
              <Link
                href={n.href}
                aria-current={isActiveTab(n.href) ? "page" : undefined}
                className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors duration-150 ${
                  isActiveTab(n.href) ? "text-ink" : "text-muted"
                }`}
              >
                {isActiveTab(n.href) && (
                  <m.span layoutId="tab-pill" transition={springSoft} aria-hidden="true" className={`absolute inset-x-2 top-1.5 bottom-1.5 -z-10 rounded-2xl ${n.tint}`} />
                )}
                <NavIcon name={n.icon} on={isActiveTab(n.href)} tone={n.tone} className="h-5 w-5" />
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
    <header className={BAR_WRAP}>
      <div className={BAR}>
        <Brand />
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
