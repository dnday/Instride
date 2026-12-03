import { describe, expect, it } from "vitest";

import { redact } from "../../supabase/functions/_shared/redact";

describe("redact", () => {
  it("menyamarkan email, tautan, akun, NIM, nomor HP, dan angka panjang", () => {
    const out = redact(
      "Chat aku di 0812-3456-7890 atau marcel@mail.ugm.ac.id, NIM 24/533842/TK/59152, cek https://x.com/a dan @raka_s, NIK 3404123456789",
    );
    expect(out).not.toMatch(/0812|marcel@|533842|https|@raka|3404/);
    expect(out).toContain("[nomor]");
    expect(out).toContain("[email]");
    expect(out).toContain("[NIM]");
    expect(out).toContain("[tautan]");
    expect(out).toContain("[akun]");
    expect(out).toContain("[angka]");
  });

  it("menyamarkan nama pemilik akun dan nama orang/tempat di tengah kalimat", () => {
    const out = redact("marcelinus capek. Tadi ketemu Budi di Jogja sebelum UTS hari Senin.", { names: ["Marcelinus Dino"] });
    expect(out).not.toMatch(/marcelinus|Budi|Jogja/i);
    expect(out).toContain("UTS");
    expect(out).toContain("Senin");
  });

  it("membiarkan teks tanpa identitas", () => {
    expect(redact("Hari ini aku capek tapi lega tugas selesai.")).toBe("Hari ini aku capek tapi lega tugas selesai.");
  });
});
