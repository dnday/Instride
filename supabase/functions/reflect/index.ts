// Edge Function: refleksi singkat untuk satu jurnal milik user. Hasilnya tidak disimpan.
// Jurnal adalah data kesehatan (UU 27/2022), jadi SELALU diredaksi di sini dulu (nama, email, nomor, NIM, tautan, akun)
// sebelum dikirim ke model mana pun. Urutan penyedia: Claude API (bila ANTHROPIC_API_KEY ada), lalu Space Instride sendiri.
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import { hasCrisisLanguage } from "../_shared/crisis.ts";
import { redact } from "../_shared/redact.ts";
import { parseGradioSse, withRetry } from "../_shared/sentiment.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const SPACE_URL = Deno.env.get("SENTIMENT_URL");
const SPACE_KEY = Deno.env.get("SENTIMENT_KEY");
const claude = Deno.env.get("ANTHROPIC_API_KEY") ? new Anthropic() : null;

const SYSTEM =
  "Kamu pendamping refleksi di aplikasi jurnal mahasiswa bernama Instride. Balas dalam bahasa Indonesia yang hangat, " +
  "santai, dan sederhana, paling banyak dua kalimat. Kalimat pertama mengakui perasaan penulis dengan menyebut satu hal " +
  "spesifik dari jurnalnya. Kalimat kedua berisi satu pertanyaan reflektif yang terbuka. Jangan mendiagnosis, jangan " +
  "memberi saran medis atau obat, jangan menghakimi, jangan menggurui, dan jangan menyebut dirimu AI. Teks bisa berisi " +
  "penanda seperti [nama], [email], atau [nomor] karena identitas sudah disamarkan; jangan menebak atau menyebut isinya.";

async function viaClaude(text: string): Promise<string | null> {
  const response = await claude!.beta.messages.create({
    model: "claude-opus-5-5",
    max_tokens: 2000,
    // Balasan dua kalimat: effort rendah cukup dan lebih cepat
    output_config: { effort: "low" },
    // Bila Claude menolak karena kebijakan keamanan, server mencoba model cadangan dalam panggilan yang sama
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [{ role: "user", content: text }],
  });
  if (response.stop_reason === "refusal") return null;
  const out = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();
  return out ? out.slice(0, 500) : null;
}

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

async function reflectOn(text: string): Promise<string | null> {
  if (claude) {
    try {
      const out = await viaClaude(text);
      if (out) return out;
    } catch (e) {
      // Kunci salah, kuota habis, atau gangguan jaringan: lanjut ke Space sendiri
      console.error("reflect: Claude gagal", e instanceof Anthropic.APIError ? e.status : e);
    }
  }
  if (SPACE_URL && SPACE_KEY) return withRetry(() => viaSpace(text).catch(() => null), 2, 2000);
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!claude && !(SPACE_URL && SPACE_KEY)) return json({ reflection: null, reason: "unavailable" });

  const asUser = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: auth } = await asUser.auth.getUser();
  if (!auth.user) return json({ error: "unauthorized" }, 401);

  const { journal_id } = await req.json().catch(() => ({ journal_id: null }));
  if (!Number.isInteger(journal_id)) return json({ error: "journal_id wajib" }, 400);

  // RLS: hanya jurnal dan profil milik user sendiri yang bisa dibaca
  const [{ data: journal }, { data: me }] = await Promise.all([
    asUser.from("journals").select("content").eq("journal_id", journal_id).maybeSingle(),
    asUser.from("users").select("name").eq("user_id", auth.user.id).maybeSingle(),
  ]);
  if (!journal) return json({ error: "jurnal tidak ditemukan" }, 404);

  // Ungkapan krisis tidak dijawab model: aplikasi menampilkan kontak bantuan manusia (SEJIWA 119 ext. 8)
  if (hasCrisisLanguage(journal.content)) return json({ reflection: null, reason: "crisis" });

  const safe = redact(journal.content, { names: [me?.name ?? "", auth.user.email?.split("@")[0] ?? ""] });
  const reflection = await reflectOn(safe);
  return json({ reflection, reason: reflection ? null : "unavailable" });
});
