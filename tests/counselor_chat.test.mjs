// @vitest-environment node
// Uji RLS chat konselor (#59) terhadap semua migration via PGlite.
import { test, beforeAll } from "vitest";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const dir = new URL("../supabase/migrations/", import.meta.url);
const db = new PGlite();
const id = (n) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const ALICE = id(1);
const BOB = id(2);
const KONSELOR = id(99);
let convo;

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
  // Meniru default Supabase: role authenticated mendapat semua hak tabel, RLS yang membatasi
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
  for (const [n, name] of [[1, "Alice"], [2, "Bob"], [99, "Konselor"]])
    await db.exec(`INSERT INTO auth.users VALUES ('${id(n)}', 'u${n}@ugm.ac.id', '{"name":"${name}"}')`);
  await db.exec(`UPDATE public.users SET role = 'konselor' WHERE user_id = '${KONSELOR}'`);
  [convo] = await as(ALICE, `INSERT INTO conversations (display_name, consent_at) VALUES ('Mawar', now()) RETURNING id`);
  await as(ALICE, `INSERT INTO messages (conversation_id, body) VALUES ('${convo.id}', 'aku butuh teman cerita')`);
}, 60_000);

test("mahasiswa memulai percakapan dan konselor bisa membalas", async () => {
  await as(KONSELOR, `INSERT INTO messages (conversation_id, body) VALUES ('${convo.id}', 'halo, aku di sini')`);
  const msgs = await as(ALICE, `SELECT body FROM messages WHERE conversation_id = '${convo.id}' ORDER BY id`);
  assert.deepEqual(msgs.map((m) => m.body), ["aku butuh teman cerita", "halo, aku di sini"]);
});

test("konselor tidak bisa memulai percakapan", () =>
  fails(as(KONSELOR, `INSERT INTO conversations (student_id, display_name, consent_at) VALUES ('${BOB}', 'x', now())`)));

test("percakapan tanpa persetujuan ditolak", () =>
  fails(as(BOB, `INSERT INTO conversations (display_name, consent_at) VALUES ('Bob', NULL)`)));

test("mahasiswa lain tidak bisa membaca atau mengirim ke percakapan orang lain", async () => {
  assert.equal((await as(BOB, "SELECT * FROM conversations")).length, 0);
  assert.equal((await as(BOB, "SELECT * FROM messages")).length, 0);
  await fails(as(BOB, `INSERT INTO messages (conversation_id, body) VALUES ('${convo.id}', 'iseng')`));
});

test("konselor hanya melihat nama samaran, bukan profil mahasiswa", async () => {
  const [c] = await as(KONSELOR, `SELECT display_name FROM conversations WHERE id = '${convo.id}'`);
  assert.equal(c.display_name, "Mawar");
  assert.equal((await as(KONSELOR, `SELECT * FROM users WHERE user_id = '${ALICE}'`)).length, 0);
});

test("pesan tidak bisa diedit dan percakapan tertutup menolak pesan baru", async () => {
  await fails(as(ALICE, `UPDATE messages SET body = 'ubah' WHERE conversation_id = '${convo.id}'`));
  await fails(as(ALICE, `UPDATE conversations SET student_id = '${BOB}' WHERE id = '${convo.id}'`));
  await as(ALICE, `UPDATE conversations SET status = 'closed' WHERE id = '${convo.id}'`);
  await fails(as(KONSELOR, `INSERT INTO messages (conversation_id, body) VALUES ('${convo.id}', 'lagi')`));
});

test("menghapus akun ikut menghapus percakapan dan pesan", async () => {
  await db.exec(`DELETE FROM auth.users WHERE id = '${ALICE}'`);
  const [{ n }] = (await db.query("SELECT count(*)::int AS n FROM messages")).rows;
  assert.equal(n, 0);
});
