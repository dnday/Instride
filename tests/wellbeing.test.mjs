// @vitest-environment node
// Uji WHO-5, rencana keselamatan, dan statistik kampus WHO-5/emosi (k = 10) terhadap semua migration via PGlite.
import { test, beforeAll } from "vitest";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const dir = new URL("../supabase/migrations/", import.meta.url);
const db = new PGlite();
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const KONSELOR = id(99);

async function as(uid, sql) {
  await db.exec(`SET ROLE authenticated; SELECT set_config('test.uid', '${uid}', false);`);
  try {
    return (await db.query(sql)).rows;
  } finally {
    await db.exec("RESET ROLE;");
  }
}
const fails = (p) => p.then(() => assert.fail("seharusnya ditolak"), () => {});

beforeAll(async () => {
  await db.exec(`
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (id uuid PRIMARY KEY, email text, raw_user_meta_data jsonb DEFAULT '{}');
    CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
      AS $$ SELECT nullif(current_setting('test.uid', true), '')::uuid $$;
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
    GRANT USAGE ON SCHEMA public, auth TO anon, authenticated, service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated;
  `);
  for (const f of fs.readdirSync(dir).sort()) await db.exec(fs.readFileSync(new URL(f, dir), "utf8"));
  for (let n = 1; n <= 12; n++) await db.exec(`INSERT INTO auth.users VALUES ('${id(n)}', 'u${n}@ugm.ac.id', '{"name":"U${n}"}')`);
  await db.exec(`INSERT INTO auth.users VALUES ('${KONSELOR}', 'k@ugm.ac.id', '{"name":"K"}')`);
  await db.exec(`UPDATE public.users SET role = 'konselor' WHERE user_id = '${KONSELOR}'`);
}, 60_000);

test("WHO-5: skor = jumlah x 4, butir di luar 0-5 ditolak, hanya pemilik yang membaca", async () => {
  const [r] = await as(id(1), `INSERT INTO who5_responses (items) VALUES ('{5,4,3,2,1}') RETURNING score`);
  assert.equal(Number(r.score), 60);
  await fails(as(id(1), `INSERT INTO who5_responses (items) VALUES ('{6,0,0,0,0}')`));
  await fails(as(id(1), `INSERT INTO who5_responses (items) VALUES ('{1,1,1,1}')`));
  assert.equal((await as(id(2), "SELECT * FROM who5_responses")).length, 0);
  assert.equal((await as(KONSELOR, "SELECT * FROM who5_responses")).length, 0);
});

test("WHO-5 kampus: 9 responden disembunyikan, 10 ditampilkan, hanya untuk konselor", async () => {
  for (let n = 2; n <= 9; n++) await as(id(n), `INSERT INTO who5_responses (items) VALUES ('{2,2,2,2,2}')`);
  assert.equal((await as(KONSELOR, "SELECT * FROM campus_who5_stats()")).length, 0, "9 responden");
  await as(id(10), `INSERT INTO who5_responses (items) VALUES ('{5,5,5,5,5}')`);
  const [row] = await as(KONSELOR, "SELECT * FROM campus_who5_stats()");
  assert.equal(Number(row.respondents), 10);
  assert.equal(Number(row.low_percentage), 80); // 8 dari 10 skor 40 (<= 50)
  assert.equal((await as(id(1), "SELECT * FROM campus_who5_stats()")).length, 0, "mahasiswa tidak melihat");
});

test("rencana keselamatan: harus 6 langkah dan hanya pemiliknya yang bisa membaca", async () => {
  await as(id(1), `INSERT INTO safety_plans (steps) VALUES ('{a,b,c,d,e,f}')`);
  await fails(as(id(2), `INSERT INTO safety_plans (steps) VALUES ('{a,b}')`));
  assert.equal((await as(id(2), "SELECT * FROM safety_plans")).length, 0);
  assert.equal((await as(KONSELOR, "SELECT * FROM safety_plans")).length, 0);
  assert.equal((await as(id(1), "SELECT * FROM safety_plans")).length, 1);
});

test("emosi kampus: muncul hanya bila minimal 10 mahasiswa", async () => {
  const add = async (n, emotion) => {
    const [j] = (await db.query(`INSERT INTO journals (user_id, content) VALUES ('${id(n)}', 'x') RETURNING journal_id`)).rows;
    await db.exec(`INSERT INTO sentiment_analysis (journal_id, sentiment, emotion) VALUES (${j.journal_id}, 'Negatif', '${emotion}')`);
  };
  for (let n = 1; n <= 9; n++) await add(n, n <= 6 ? "Takut" : "Sedih");
  assert.equal((await as(KONSELOR, "SELECT * FROM campus_emotion_stats()")).length, 0);
  await add(10, "Senang");
  const rows = await as(KONSELOR, "SELECT * FROM campus_emotion_stats()");
  assert.equal(rows[0].emotion, "Takut");
  assert.equal(Number(rows[0].percentage), 60);
});
