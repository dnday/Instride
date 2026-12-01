import Link from "next/link";

import { ThemeToggle } from "@/components/ThemeToggle";

const TABS = [
  { href: "/campus-dashboard", key: "ringkasan", label: "Ringkasan" },
  { href: "/campus-dashboard/chat", key: "chat", label: "Kotak masuk chat" },
] as const;

/** Header Unit Konseling: dipakai Campus Dashboard dan kotak masuk chat. */
export function CampusHeader({ active }: { active: (typeof TABS)[number]["key"] }) {
  return (
    <header className="bg-surface-raised border-b border-brand-100">
      <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-6 gap-y-1 px-4 sm:px-8">
        <Link href="/" className="inline-flex min-h-11 items-center font-serif text-2xl font-semibold text-brand-900">
          Instride <span className="ml-2 font-sans text-sm font-medium text-muted">Unit Konseling</span>
        </Link>
        <nav aria-label="Navigasi Unit Konseling" className="order-last w-full sm:order-none sm:w-auto sm:flex-1">
          <ul className="flex gap-1">
            {TABS.map((t) => (
              <li key={t.key}>
                <Link
                  href={t.href}
                  aria-current={active === t.key ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-full px-3 text-sm font-medium transition-colors duration-150 ${
                    active === t.key ? "bg-brand-50 text-brand-900" : "text-ink hover:text-brand-700"
                  }`}
                >
                  {t.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />
          <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-ink">Beranda</Link>
        </div>
      </div>
    </header>
  );
}
