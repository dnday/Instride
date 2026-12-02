import { describe, expect, it } from "vitest";

import {
  buildExport,
  countRecords,
  csvText,
  exportFilename,
  fetchAllPages,
  type JournalRow,
  type MoodRow,
  toCsv,
  toJson,
} from "./exportData";

const account = { name: "Alice", email: "alice@ugm.ac.id" };
const NOW = new Date("2026-12-03T10:00:00Z");

const moods: MoodRow[] = [
  { mood_value: 4, recorded_at: "2026-12-02T08:00:00Z" },
  { mood_value: 2, recorded_at: "2026-12-01T08:00:00Z" },
];
const journals: JournalRow[] = [
  {
    journal_id: 2,
    content: "Hari ini baik, tapi capek.",
    created_at: "2026-12-02T09:00:00Z",
    sentiment_analysis: { sentiment: "Positif", source: "indobert", analyzed_at: "2026-12-02T09:01:00Z" },
  },
  { journal_id: 1, content: "Belum dianalisis", created_at: "2026-12-01T09:00:00Z", sentiment_analysis: null },
];

describe("buildExport", () => {
  const b = buildExport(account, moods, journals, NOW);

  it("mengurutkan mood dan jurnal dari yang terlama", () => {
    expect(b.moods.map((m) => m.mood_value)).toEqual([2, 4]);
    expect(b.journals.map((j) => j.id)).toEqual([1, 2]);
    expect(b.exported_at).toBe("2026-12-03T10:00:00.000Z");
  });
  it("membaca sentimen berbentuk objek maupun array, atau null bila belum ada", () => {
    expect(b.journals[1]).toMatchObject({ sentiment: "Positif", sentiment_source: "indobert" });
    expect(b.journals[0]).toMatchObject({ sentiment: null, sentiment_source: null, analyzed_at: null });
    const asArray = buildExport(account, [], [{ ...journals[0], sentiment_analysis: [{ sentiment: "Negatif" }] }], NOW);
    expect(asArray.journals[0].sentiment).toBe("Negatif");
  });
  it("hanya memuat kolom milik pengguna (tanpa user_id atau role)", () => {
    expect(Object.keys(b.account)).toEqual(["name", "email"]);
    expect(JSON.stringify(b)).not.toMatch(/user_id|role/);
  });
  it("menangani data kosong dan akun tanpa nama", () => {
    const empty = buildExport({ name: null, email: null }, [], [], NOW);
    expect(countRecords(empty)).toBe(0);
    expect(empty.account).toEqual({ name: "", email: "" });
    expect(JSON.parse(toJson(empty)).moods).toEqual([]);
  });
  it("menghitung jumlah catatan", () => {
    expect(countRecords(b)).toBe(4);
  });
});

describe("toJson", () => {
  it("menghasilkan JSON valid yang dapat dibaca kembali", () => {
    const b = buildExport(account, moods, journals, NOW);
    expect(JSON.parse(toJson(b))).toEqual(b);
  });
});

describe("csvText", () => {
  it("mengutip koma, tanda kutip, dan baris baru", () => {
    expect(csvText("biasa")).toBe("biasa");
    expect(csvText("a, b")).toBe('"a, b"');
    expect(csvText('dia bilang "ya"')).toBe('"dia bilang ""ya"""');
    expect(csvText("baris1\nbaris2")).toBe('"baris1\nbaris2"');
  });
  it("menetralkan awalan rumus spreadsheet", () => {
    expect(csvText("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(csvText("+62 812")).toBe("'+62 812");
    expect(csvText("-1")).toBe("'-1");
    expect(csvText("@cmd")).toBe("'@cmd");
    expect(csvText("=1,2")).toBe(`"'=1,2"`);
  });
});

describe("toCsv", () => {
  const csv = toCsv(buildExport(account, moods, journals, NOW));
  const lines = csv.replace("﻿", "").trimEnd().split("\r\n");

  it("diawali BOM UTF-8 dan header, memakai CRLF", () => {
    expect(csv.startsWith("﻿jenis,waktu,nilai_mood,isi_jurnal,sentimen,sumber_sentimen,dianalisis_pada")).toBe(true);
    expect(csv.endsWith("\r\n")).toBe(true);
  });
  it("satu baris per mood atau jurnal, urut waktu", () => {
    expect(lines).toHaveLength(1 + 4);
    expect(lines.slice(1).map((l) => l.split(",")[0])).toEqual(["mood", "jurnal", "mood", "jurnal"]);
    expect(lines[1]).toBe("mood,2026-12-01T08:00:00Z,2,,,,");
    expect(lines[4]).toBe("jurnal,2026-12-02T09:00:00Z,,\"Hari ini baik, tapi capek.\",Positif,indobert,2026-12-02T09:01:00Z");
  });
  it("hanya header bila tidak ada data", () => {
    expect(toCsv(buildExport(account, [], [], NOW)).trimEnd().split("\r\n")).toHaveLength(1);
  });
});

describe("exportFilename", () => {
  it("memakai tanggal lokal dan ekstensi", () => {
    expect(exportFilename("csv", new Date(2026, 11, 3, 8))).toBe("instride-data-2026-12-03.csv");
    expect(exportFilename("json", new Date(2026, 0, 9, 23))).toBe("instride-data-2026-01-09.json");
  });
});

describe("fetchAllPages", () => {
  const rows = (n: number, offset = 0) => Array.from({ length: n }, (_, i) => ({ id: offset + i }));

  it("mengulang sampai halaman terakhir (lebih dari 1000 baris)", async () => {
    const calls: [number, number][] = [];
    const data = await fetchAllPages(async (from, to) => {
      calls.push([from, to]);
      return { data: from === 0 ? rows(1000) : rows(250, 1000), error: null };
    });
    expect(data).toHaveLength(1250);
    expect(calls).toEqual([[0, 999], [1000, 1999]]);
  });
  it("berhenti setelah satu halaman bila kurang dari batas", async () => {
    let n = 0;
    const data = await fetchAllPages(async () => ({ data: (n++, rows(3)), error: null }));
    expect(data).toHaveLength(3);
    expect(n).toBe(1);
  });
  it("melempar galat dari server", async () => {
    await expect(fetchAllPages(async () => ({ data: null, error: new Error("rls") }))).rejects.toThrow("rls");
  });
});
