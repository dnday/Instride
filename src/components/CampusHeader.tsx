"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { ThemeToggle } from "@/components/ThemeToggle";
import { toast } from "@/components/Toast";
import { clearProfileCache } from "@/lib/session";
import { getSupabaseClient } from "@/lib/supabaseClient";

const TABS = [
  { href: "/campus-dashboard", key: "ringkasan", label: "Ringkasan" },
  { href: "/campus-dashboard/chat", key: "chat", label: "Kotak masuk chat" },
  { href: "/campus-dashboard/peran", key: "peran", label: "Kelola peran", adminOnly: true },
] as const;

/** Header Unit Konseling: Ringkasan, kotak masuk chat, dan (khusus admin) Kelola peran. */
export function CampusHeader({ active }: { active: (typeof TABS)[number]["key"] }) {
  const router = useRouter();
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    try {
      getSupabaseClient().rpc("is_admin").then(({ data }) => setAdmin(data === true));
    } catch {
      /* tanpa konfigurasi: tab admin tidak tampil */
    }
  }, []);
  async function logout() {
    clearProfileCache();
    await getSupabaseClient().auth.signOut().catch(() => undefined);
    toast.success("Kamu sudah keluar.");
    router.replace("/login");
  }
  return (
    <header className="bg-surface-raised border-b border-brand-100">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 sm:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center font-serif text-2xl font-semibold text-brand-900">
          Instride <span className="ml-2 font-sans text-sm font-medium text-muted">Unit Konseling</span>
        </Link>
        <nav aria-label="Navigasi Unit Konseling" className="order-last w-full overflow-x-auto sm:order-none sm:w-auto sm:flex-1">
          <ul className="flex gap-1">
            {TABS.filter((t) => !("adminOnly" in t) || admin || active === t.key).map((t) => (
              <li key={t.key}>
                <Link
                  href={t.href}
                  aria-current={active === t.key ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium transition-colors duration-150 ${
                    active === t.key ? "bg-brand-50 text-brand-900" : "text-ink hover:text-brand-700"
                  }`}
                >
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-1">
          <ThemeToggle />
          <button type="button" onClick={logout} className="min-h-11 px-3 text-sm font-medium text-ink hover:text-brand-700">Keluar</button>
        </div>
      </div>
    </header>
  );
}
