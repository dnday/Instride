"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { currentUser, loadProfile } from "@/lib/session";
import { getSupabaseClient, SupabaseConfigError } from "@/lib/supabaseClient";
import DailyEntryForm from "./DailyEntryForm";
import { DashboardSkeleton } from "@/components/Skeleton";
import { Onboarding } from "@/components/Onboarding";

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
  | { status: "ready"; name: string; alreadyToday: boolean; warning?: string };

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
      const [me, moodRes, journalRes] = await Promise.all([
        loadProfile(supabase, user.id),
        supabase.from("moods").select("mood_id").gte("recorded_at", startIso).lt("recorded_at", endIso).limit(1),
        supabase.from("journals").select("journal_id").gte("created_at", startIso).lt("created_at", endIso).limit(1),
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
            <DailyEntryForm alreadyToday={state.alreadyToday} />
            <Onboarding />
          </>
        )}
      </main>
    </div>
  );
}
