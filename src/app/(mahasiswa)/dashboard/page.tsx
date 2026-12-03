"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { currentUser, loadProfile } from "@/lib/session";
import { getSupabaseClient, SupabaseConfigError } from "@/lib/supabaseClient";
import DailyEntryForm from "./DailyEntryForm";
import { DashboardSkeleton } from "@/components/Skeleton";
import { Onboarding } from "@/components/Onboarding";
import { Icon } from "@/components/Icon";
import { CountUp } from "@/components/Motion";
import { m } from "framer-motion";
import { MoodFace } from "@/components/MoodFace";
import { dayKey, mergeEntries, streak, type DayEntry } from "@/lib/history";

const today = () => new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long" });
function greeting(hour = new Date().getHours()) {
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 18) return "Selamat sore";
  return "Selamat malam";
}

type State =
  | { status: "loading" }
  | { status: "configError"; message: string }
  | { status: "ready"; name: string; alreadyToday: boolean; warning?: string; recent: DayEntry[] };

function todayRange(now: Date = new Date()): { startIso: string; endIso: string } {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { startIso: start.toISOString(), endIso: end.toISOString() };
}

export default function DashboardPage() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });
  // Tanggal dan sapaan bergantung jam perangkat: dihitung setelah mount agar cocok dengan HTML statis (hindari hydration error)
  const [clock, setClock] = useState<{ date: string; hello: string } | null>(null);
  useEffect(() => setClock({ date: today(), hello: greeting() }), []);

  useEffect(() => {
    let supabase: ReturnType<typeof getSupabaseClient>;
    try {
      supabase = getSupabaseClient();
    } catch (e) {
      if (e instanceof SupabaseConfigError) {
        return setState({ status: "configError", message: e.message });
      }
      return setState({ status: "configError", message: "Konfigurasi tidak valid." });
    }

    (async () => {
      const user = await currentUser(supabase);
      if (!user) {
        router.replace("/login");
        return;
      }
      // Profil (ter-cache) dan status hari ini diambil bersamaan, bukan berurutan
      const { startIso, endIso } = todayRange();
      const since = new Date(Date.now() - 60 * 864e5).toISOString();
      const [me, moodRes, journalRes, recentRes] = await Promise.all([
        loadProfile(supabase, user.id),
        supabase.from("moods").select("mood_id").gte("recorded_at", startIso).lt("recorded_at", endIso).limit(1),
        supabase.from("journals").select("journal_id").gte("created_at", startIso).lt("created_at", endIso).limit(1),
        // Mood 60 hari untuk strip minggu ini dan hitungan hari beruntun
        supabase.from("moods").select("mood_value, recorded_at").gte("recorded_at", since),
      ]);
      // Konselor/admin salah halaman: arahkan ke campus dashboard.
      if (me.role === "konselor" || me.role === "admin") {
        router.replace("/campus-dashboard");
        return;
      }
      setState({
        status: "ready",
        name: me.name?.split(" ")[0] ?? "",
        // Jurnal lama bisa tersimpan tanpa mood, jadi keduanya tetap dicek
        alreadyToday: (moodRes.data?.length ?? 0) > 0 || (journalRes.data?.length ?? 0) > 0,
        recent: mergeEntries(recentRes.data ?? [], []),
        // Jangan diam-diam menganggap belum ada entri kalau pengecekan gagal
        warning:
          moodRes.error || journalRes.error
            ? "Status catatan hari ini gagal dimuat. Periksa koneksi sebelum menyimpan lagi."
            : undefined,
      });
    })();
  }, [router]);

  return (
    <div className="text-ink">

      <main className="max-w-2xl mx-auto px-4 sm:px-8 pt-8 pb-24 sm:pb-12 space-y-6">
        <div>
          <p className="min-h-5 text-sm font-medium text-muted">{clock?.date}</p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-ink">
            {clock?.hello ?? "Halo"}{state.status === "ready" && state.name ? `, ${state.name}` : ""}
          </h1>
        </div>

        {state.status === "loading" && <DashboardSkeleton />}
        {state.status === "configError" && (
          <p className="text-negative" role="alert">{state.message}</p>
        )}
        {state.status === "ready" && (
          <>
            {state.warning && (
              <p className="rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm text-ink" role="status">
                {state.warning}
              </p>
            )}
            <WeekStrip entries={state.recent} />
            <DailyEntryForm alreadyToday={state.alreadyToday} />
            <Onboarding />
          </>
        )}
      </main>
    </div>
  );
}

const DAY_SHORT = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];

/** Strip 7 hari terakhir + hari beruntun (terinspirasi layar "Today" Reflection.app dan Daylio). */
function WeekStrip({ entries }: { entries: DayEntry[] }) {
  const byDate = new Map(entries.map((e) => [e.date, e.mood]));
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return { key: dayKey(d), label: DAY_SHORT[d.getDay()], date: d.getDate(), mood: byDate.get(dayKey(d)) ?? null, today: i === 6 };
  });
  const run = streak(entries);
  return (
    <section aria-label="Tujuh hari terakhir" className="flex items-center gap-4 rounded-3xl border border-brand-100 bg-surface-raised px-4 py-3 sm:px-5">
      <div className="shrink-0 text-center">
        <p className="tnum flex items-center justify-center gap-1 text-2xl font-bold text-ink">
          <Icon name="flame" className={`h-5 w-5 ${run > 0 ? "text-[rgb(var(--mood-5))]" : "text-muted"}`} />
          <CountUp value={run} />
        </p>
        <p className="text-[11px] font-medium leading-tight text-muted">hari<br />beruntun</p>
      </div>
      <ol className="grid flex-1 grid-cols-7 gap-1 border-l border-brand-100 pl-3 sm:pl-4">
        {days.map((d, i) => (
          <li key={d.key} className="cell-in flex flex-col items-center gap-1" style={{ ["--i" as string]: i * 4 }}
            aria-label={`${d.label} ${d.date}: ${d.mood != null ? `mood ${Math.round(d.mood)}` : "belum dicatat"}`}>
            <span className={`text-[11px] font-semibold ${d.today ? "text-ink" : "text-muted"}`}>{d.today ? "Hari ini" : d.label}</span>
            {d.mood != null ? (
              <m.span initial={{ scale: 0, rotate: -20 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 420, damping: 20, delay: 0.1 + i * 0.05 }}>
                <MoodFace value={d.mood} className="h-8 w-8 sm:h-9 sm:w-9" />
              </m.span>
            ) : (
              <span className={`grid h-8 w-8 place-items-center rounded-full text-xs sm:h-9 sm:w-9 ${
                d.today ? "ring-pulse border-2 border-dashed border-brand-700 text-ink" : "border border-brand-100 text-muted"
              }`}>{d.date}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
