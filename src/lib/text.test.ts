import { describe, expect, it } from "vitest";

import { byteLength, countChars, stripNul } from "./text";

describe("countChars", () => {
  it("menghitung per karakter seperti char_length Postgres, bukan unit UTF-16", () => {
    expect(countChars("abc")).toBe(3);
    expect("😀".length).toBe(2); // alasan fungsi ini ada
    expect(countChars("😀")).toBe(1);
    expect(countChars("😀".repeat(3000))).toBe(3000);
    expect(countChars("")).toBe(0);
  });
});

describe("stripNul", () => {
  it("membuang NUL dan membiarkan teks lain apa adanya", () => {
    expect(stripNul("a\u0000b\u0000")).toBe("ab");
    expect(stripNul("halo\nduniá")).toBe("halo\nduniá");
  });
});

describe("byteLength", () => {
  it("menghitung byte UTF-8", () => {
    expect(byteLength("abc")).toBe(3);
    expect(byteLength("é")).toBe(2);
    expect(byteLength("😀")).toBe(4);
  });
});
