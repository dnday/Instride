// Edge Function: refleksi singkat untuk satu jurnal milik user, dibuat model bahasa terbuka di Space Instride sendiri
// (Qwen2.5-1.5B-Instruct), tanpa API pihak ketiga. Hasilnya tidak disimpan.
import { createClient } from "npm:@supabase/supabase-js@2";
import { hasCrisisLanguage } from "../_shared/crisis.ts";
import { parseGradioSse, withRetry } from "../_shared/sentiment.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const SPACE_URL = Deno.env.get("SENTIMENT_URL");
const SPACE_KEY = Deno.env.get("SENTIMENT_KEY");

async function viaSpace(text: string): Promise<string | null> {
  const base = SPACE_URL!.replace(/\/+$/, "");
  const signal = AbortSignal.timeout(45000); // generasi di ZeroGPU bisa menunggu antrean GPU
  const start = await fetch(`${base}/gradio_api/call/reflect`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data: [text, SPACE_KEY] }),
    signal,
  });
  if (!start.ok) return null;
  const { event_id } = await start.json();
  if (!event_id) return null;
  const res = await fetch(`${base}/gradio_api/call/reflect/${event_id}`, { signal });
  if (!res.ok) return null;
  const data = parseGradioSse(await res.text());
  const out = Array.isArray(data) ? data[0] : null;
  return typeof out === "string" && out.trim() ? out.trim() : null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!SPACE_URL || !SPACE_KEY) return json({ reflection: null, reason: "unavailable" });

  const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: auth } = await asUser.auth.getUser();
  if (!auth.user) return json({ error: "unauthorized" }, 401);

  const { journal_id } = await req.json().catch(() => ({ journal_id: null }));
  if (!Number.isInteger(journal_id)) return json({ error: "journal_id wajib" }, 400);

  // RLS: hanya jurnal milik user sendiri yang bisa dibaca
  const { data: journal } = await asUser.from("journals").select("content").eq("journal_id", journal_id).maybeSingle();
  if (!journal) return json({ error: "jurnal tidak ditemukan" }, 404);

  // Ungkapan krisis tidak dijawab model: aplikasi menampilkan kontak bantuan manusia (SEJIWA 119 ext. 8)
  if (hasCrisisLanguage(journal.content)) return json({ reflection: null, reason: "crisis" });

  const reflection = await withRetry(() => viaSpace(journal.content).catch(() => null), 2, 2000);
  return json({ reflection, reason: reflection ? null : "unavailable" });
});
