"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Icon } from "@/components/Icon";
import { who5Due, who5Level } from "@/lib/who5";

/** Ajakan cek WHO-5 bila sudah 14 hari (atau belum pernah); bila belum jatuh tempo, tampilkan skor terakhir. */
export function Who5Prompt({ supabase }: { supabase: SupabaseClient }) {
  const [last, setLast] = useState<{ score: number; created_at: string } | null | undefined>(undefined);

  useEffect(() => {
    supabase.from("who5_responses").select("score, created_at").order("created_at", { ascending: false }).limit(1)
      .then(({ data }) => setLast(data?.[0] ?? null));
  }, [supabase]);

  if (last === undefined) return null;
  const due = who5Due(last?.created_at ?? null);
  return (
    <Link href="/kesejahteraan" className="card flex items-center gap-4 transition-colors hover:border-brand-700">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
        <Icon name="heart" className="h-6 w-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-ink">{due ? "Cek kesejahteraan dua mingguan" : `Skor WHO-5 terakhir: ${last!.score}/100`}</span>
        <span className="block text-sm text-muted">
          {due ? "Lima pertanyaan WHO-5, sekitar satu menit." : who5Level(last!.score).title}
        </span>
      </span>
      <Icon name="arrowRight" className="h-5 w-5 shrink-0 text-muted" />
    </Link>
  );
}
