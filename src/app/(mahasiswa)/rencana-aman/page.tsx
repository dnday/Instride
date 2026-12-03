"use client";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import { type FormEvent, useEffect, useState } from "react";

import { CRISIS_CONTACTS } from "@/lib/crisis";
import { ErrorNote, Loading, StudentPage, useStudent } from "@/components/StudentShell";
import { toast } from "@/components/Toast";

// Enam langkah Safety Planning Intervention (Stanley & Brown, 2012, Cognitive and Behavioral Practice 19:256-264)
const STEPS = [
  { title: "Tanda bahaya pribadiku", hint: "Pikiran, perasaan, atau situasi yang biasanya muncul sebelum aku merasa sangat buruk." },
  { title: "Cara menenangkan diri sendiri", hint: "Hal yang bisa kulakukan sendiri tanpa menghubungi siapa pun, misalnya jalan kaki atau latihan napas." },
  { title: "Orang dan tempat untuk mengalihkan pikiran", hint: "Teman yang enak diajak ngobrol santai, atau tempat yang membuatku merasa lebih baik." },
  { title: "Orang yang bisa kumintai tolong", hint: "Nama dan nomor orang yang bisa kuhubungi saat butuh bantuan." },
  { title: "Layanan profesional", hint: "Konselor kampus, psikolog, atau layanan darurat. SEJIWA 119 ext. 8 dan 112 selalu tersedia." },
  { title: "Membuat lingkunganku lebih aman", hint: "Langkah untuk menjauhkan hal yang bisa membahayakanku saat sedang krisis." },
];

export default function RencanaAmanPage() {
  const auth = useStudent();
  return (
    <StudentPage title="Rencana Keselamatan" intro="Rencana pribadi untuk saat-saat yang berat. Hanya kamu yang bisa membacanya.">
      {auth.status === "error" && <ErrorNote message={auth.message} />}
      {auth.status === "loading" && <Loading />}
      {auth.status === "ready" && <Plan supabase={auth.supabase} user={auth.user} />}
    </StudentPage>
  );
}

function Plan({ supabase, user }: { supabase: SupabaseClient; user: User }) {
  const [steps, setSteps] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.from("safety_plans").select("steps").eq("user_id", user.id).maybeSingle()
      .then(({ data }) => setSteps((data?.steps as string[] | undefined) ?? STEPS.map(() => "")));
  }, [supabase, user.id]);

  async function save(e: FormEvent) {
    e.preventDefault();
    if (!steps) return;
    setBusy(true);
    const { error } = await supabase.from("safety_plans").upsert({ user_id: user.id, steps: steps.map((s) => s.trim()), updated_at: new Date().toISOString() });
    setBusy(false);
    if (error) toast.error("Rencana belum tersimpan. Coba lagi.");
    else toast.success("Rencana keselamatan tersimpan.");
  }

  if (!steps) return <Loading />;
  return (
    <form onSubmit={save} className="space-y-4">
      <div className="rounded-2xl bg-negative-tint p-4 text-sm text-ink">
        Kalau kamu dalam bahaya sekarang, jangan menunggu:{" "}
        {CRISIS_CONTACTS.map((c, i) => (
          <span key={c.action}>{i > 0 && " atau "}<a href={c.href} className="font-semibold underline">{c.name} {c.action}</a></span>
        ))}.
      </div>
      {STEPS.map((s, i) => (
        <div key={s.title} className="card">
          <label htmlFor={`step-${i}`} className="font-semibold text-ink">{i + 1}. {s.title}</label>
          <p id={`hint-${i}`} className="mt-1 text-sm text-muted">{s.hint}</p>
          <textarea id={`step-${i}`} aria-describedby={`hint-${i}`} rows={3} maxLength={1000} value={steps[i]}
            onChange={(e) => setSteps((cur) => cur!.map((x, j) => (j === i ? e.target.value : x)))}
            className="field mt-3 resize-y" />
        </div>
      ))}
      <button type="submit" disabled={busy} className="btn w-full sm:w-auto">{busy ? "Menyimpan..." : "Simpan rencana"}</button>
      <p className="text-xs text-muted">
        Disusun mengikuti Safety Planning Intervention (Stanley &amp; Brown, 2012). Akan lebih baik bila diisi bersama konselor.
      </p>
    </form>
  );
}
