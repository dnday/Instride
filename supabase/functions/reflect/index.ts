// Edge Function: refleksi singkat untuk satu jurnal milik user. Hasilnya tidak disimpan.
// Jurnal adalah data kesehatan (UU 27/2022), jadi SELALU diredaksi di sini dulu (nama, email, nomor, NIM, tautan, akun)
// sebelum dikirim ke model mana pun. Urutan penyedia: Gemini API (bila GEMINI_API_KEY ada), lalu Space Instride sendiri.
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

// Format: reflective listening + satu pertanyaan terbuka (OARS, Miller & Rollnick 2013); tanpa diagnosis (WHO 2021).
// Dasar lengkap: PRIVASI_DAN_DASAR_KLINIS.md bagian 5.
const SYSTEM =
  "Kamu pendamping refleksi di aplikasi jurnal mahasiswa bernama Instride. Balas dalam bahasa Indonesia yang hangat, " +
  "santai, dan sederhana, paling banyak dua kalimat. Kalimat pertama mengakui perasaan penulis dengan menyebut satu hal " +
  "spesifik dari jurnalnya. Kalimat kedua berisi satu pertanyaan reflektif yang terbuka. Jangan mendiagnosis, jangan " +
  "memberi saran medis atau obat, jangan menghakimi, jangan menggurui, dan jangan menyebut dirimu AI. Teks bisa berisi " +
  "penanda seperti [nama], [email], atau [nomor] karena identitas sudah disamarkan; jangan menebak atau menyebut isinya. " +
  "Gaya bahasa: seperti teman sekampus yang baik dan sopan, memakai \"kamu\", kalimat pendek, kata sehari-hari, tanpa slang berlebihan dan tanpa emoji. Hindari frasa klise seperti \"perasaanmu valid\", \"wajar jika\", \"kedengarannya\", \"tidak apa-apa untuk merasa\", \"kamu tidak sendirian\", \"ingatlah\", dan \"semangat ya\". Jangan memulai dengan memuji atau berterima kasih. Contoh nada yang diinginkan: \"Tugas kelompok yang molor sampai malam memang bikin capek. Bagian mana yang paling menguras tenagamu hari ini?\"";

const GEMINI_KEY = Deno.env.get("GEMINI_API_KEY");
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest"; // alias ke model Flash terbaru

/** Gemini API (REST generateContent). Teks yang masuk ke sini sudah diredaksi. */
async function viaGemini(text: string): Promise<string | null> {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": GEMINI_KEY! },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: "user", parts: [{ text }] }],
      // Ruang token longgar: model Flash generasi baru bisa berpikir dulu sebelum menjawab
      generationConfig: { maxOutputTokens: 2048, temperature: 0.7 },
    }),
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) {
    console.error("reflect: Gemini gagal", res.status);
    return null;
  }
  const data = await res.json();
  const cand = data?.candidates?.[0];
  // Diblokir filter keamanan atau terpotong: jangan tampilkan apa pun
  if (!cand || (cand.finishReason && cand.finishReason !== "STOP")) return null;
  const out = (cand.content?.parts ?? []).map((p: { text?: string }) => p.text ?? "").join("").trim();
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
  if (GEMINI_KEY) {
    // Kunci salah, kuota habis, atau gangguan jaringan: lanjut ke Space sendiri
    const out = await viaGemini(text).catch(() => null);
    if (out) return out;
  }
  if (SPACE_URL && SPACE_KEY) return withRetry(() => viaSpace(text).catch(() => null), 2, 2000);
  return null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (!GEMINI_KEY && !(SPACE_URL && SPACE_KEY)) return json({ reflection: null, reason: "unavailable" });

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
