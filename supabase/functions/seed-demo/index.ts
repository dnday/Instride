// Edge Function: isi / hapus DATA DEMO untuk Campus Dashboard. Hanya akun ber-role admin.
// Mahasiswa demo memakai email @demo.instride.test sehingga mudah dikenali dan dihapus.
// Hapus = hapus akun demo; mood, jurnal, dan sentimennya ikut terhapus (ON DELETE CASCADE).
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });
const DOMAIN = "@demo.instride.test";
const STUDENTS = 40;
const WEEKS = 10;

type Sent = "Positif" | "Netral" | "Negatif";
type Emo = "Senang" | "Cinta" | "Sedih" | "Takut" | "Marah";
// Kalimat jurnal contoh (fiktif) dengan label sentimen dan emosi yang konsisten
const JOURNALS: [string, Sent, Emo][] = [
  ["Presentasi kelompok lancar, dosen memberi masukan yang membangun.", "Positif", "Senang"],
  ["Senang bisa makan malam bareng teman kos setelah ujian.", "Positif", "Senang"],
  ["Akhirnya revisi proposal disetujui pembimbing, lega.", "Positif", "Senang"],
  ["Ditelepon ibu, ngobrol lama soal rumah. Kangen tapi hangat.", "Positif", "Cinta"],
  ["Teman sekelompok bantu aku menyelesaikan bagian yang susah.", "Positif", "Cinta"],
  ["Pagi ini sempat lari keliling GSP, badan jadi lebih segar.", "Positif", "Senang"],
  ["Hari ini kuliah seperti biasa, lalu mengerjakan laporan praktikum.", "Netral", "Senang"],
  ["Ikut rapat organisasi, membahas program kerja semester ini.", "Netral", "Senang"],
  ["Seharian di perpustakaan, belum tahu hasilnya bagus atau tidak.", "Netral", "Takut"],
  ["Kuliah pagi, siangnya tidur sebentar, malam lanjut tugas.", "Netral", "Sedih"],
  ["Tugas menumpuk dan aku kurang tidur, rasanya capek sekali.", "Negatif", "Sedih"],
  ["Cemas menunggu nilai UTS keluar minggu depan.", "Negatif", "Takut"],
  ["Kepikiran terus soal tenggat skripsi, susah fokus.", "Negatif", "Takut"],
  ["Kesal karena anggota kelompok tidak mengerjakan bagiannya.", "Negatif", "Marah"],
  ["Merasa sendirian di kos, semua teman sedang pulang kampung.", "Negatif", "Sedih"],
  ["Begadang lagi buat laporan, besok pagi masih ada kuis.", "Negatif", "Sedih"],
];
const ACT_GOOD = ["tidur", "olahraga", "teman", "keluarga", "istirahat"];
const ACT_BAD = ["tugas", "begadang"];

// PRNG deterministik supaya data demo sama setiap kali di-seed
function rng(seed: number) {
  return () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = Deno.env.get("SUPABASE_URL")!;
  const asUser = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: req.headers.get("Authorization") ?? "" } },
  });
  const { data: auth } = await asUser.auth.getUser();
  if (!auth.user) return json({ error: "unauthorized" }, 401);
  const admin = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  const { data: me } = await admin.from("users").select("role").eq("user_id", auth.user.id).single();
  if (me?.role !== "admin") return json({ error: "hanya admin" }, 403);

  const { action } = await req.json().catch(() => ({ action: "" }));

  // Selalu hapus demo lama dulu agar "seed" bisa diulang tanpa duplikat
  let removed = 0;
  for (let page = 1; page < 20; page++) {
    const { data } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    const demo = (data?.users ?? []).filter((u) => u.email?.endsWith(DOMAIN));
    for (const u of demo) if (!(await admin.auth.admin.deleteUser(u.id)).error) removed++;
    if (!data || data.users.length < 200) break;
  }
  if (action === "clear") return json({ removed });
  if (action !== "seed") return json({ error: "action harus seed atau clear" }, 400);

  const now = Date.now();
  const day = 86_400_000;
  const moods: { user_id: string; mood_value: number; recorded_at: string; activities: string[] }[] = [];
  const journals: { user_id: string; content: string; created_at: string; sentiment: Sent; emotion: Emo }[] = [];
  const who5: { user_id: string; items: number[]; created_at: string }[] = [];

  for (let n = 1; n <= STUDENTS; n++) {
    const { data: created, error } = await admin.auth.admin.createUser({
      email: `mahasiswa${n}${DOMAIN}`,
      email_confirm: true,
      user_metadata: { name: `Mahasiswa Demo ${n}` },
    });
    if (error || !created.user) return json({ error: `gagal membuat akun demo: ${error?.message}` }, 500);
    const id = created.user.id;
    const r = rng(n * 7919);
    const base = 2.4 + r() * 1.8; // kecenderungan mood tiap mahasiswa berbeda
    const diligence = 0.55 + r() * 0.4; // seberapa rajin mencatat
    for (let d = WEEKS * 7 - 1; d >= 0; d--) {
      if (r() > diligence) continue;
      // Pola semester: turun menjelang UTS (minggu ke-4..5 dari sekarang) lalu pulih, plus naik turun mingguan
      const exam = d >= 21 && d <= 35 ? -0.8 : 0;
      const weekend = new Date(now - d * day).getDay() % 6 === 0 ? 0.4 : 0;
      const value = Math.max(1, Math.min(5, Math.round(base + exam + weekend + Math.sin((d + n) / 5) * 0.7 + (r() - 0.5))));
      const at = new Date(now - d * day - Math.floor(r() * 600) * 60_000).toISOString();
      const pick = (pool: string[], k: number) => pool.filter(() => r() < k);
      const activities = [...pick(value >= 4 ? ACT_GOOD : ACT_GOOD.slice(2), 0.35), ...(value <= 2 ? pick(ACT_BAD, 0.6) : []), ...(r() < 0.5 ? ["kuliah"] : [])];
      moods.push({ user_id: id, mood_value: value, recorded_at: at, activities: Array.from(new Set(activities)) });
      if (r() < 0.6) {
        const want: Sent = value >= 4 ? "Positif" : value <= 2 ? "Negatif" : r() < 0.5 ? "Netral" : r() < 0.5 ? "Positif" : "Negatif";
        const pool = JOURNALS.filter(([, s]) => s === want);
        const [content, sentiment, emotion] = pool[Math.floor(r() * pool.length)];
        journals.push({ user_id: id, content, created_at: at, sentiment, emotion });
      }
    }
    // WHO-5 tiap dua minggu; separuh mahasiswa mengisi di minggu ganjil, separuh di minggu genap (agar tiap minggu >= 10 orang)
    for (let w = n % 2; w < WEEKS; w += 2) {
      const lvl = Math.max(0, Math.min(5, Math.round(base - 0.5 + (w >= 3 && w <= 5 ? -0.8 : 0))));
      who5.push({ user_id: id, items: [0, 1, 2, 3, 4].map(() => Math.max(0, Math.min(5, lvl + Math.round((r() - 0.5) * 2)))), created_at: new Date(now - w * 7 * day - 3600_000).toISOString() });
    }
  }

  const { error: mErr } = await admin.from("moods").insert(moods);
  if (mErr) return json({ error: mErr.message }, 500);
  const { data: inserted, error: jErr } = await admin
    .from("journals")
    .insert(journals.map(({ sentiment: _s, emotion: _e, ...j }) => j))
    .select("journal_id, created_at");
  if (jErr || !inserted) return json({ error: jErr?.message }, 500);
  const { error: sErr } = await admin.from("sentiment_analysis").insert(
    inserted.map((j, i) => ({ journal_id: j.journal_id, sentiment: journals[i].sentiment, emotion: journals[i].emotion, analyzed_at: j.created_at })),
  );
  if (sErr) return json({ error: sErr.message }, 500);
  const { error: wErr } = await admin.from("who5_responses").insert(who5);
  if (wErr) return json({ error: wErr.message }, 500);
  await admin.rpc("refresh_wellbeing_aggregation"); // arsip mingguan; dashboard tetap real-time

  return json({ removed, students: STUDENTS, moods: moods.length, journals: journals.length, who5: who5.length });
});
