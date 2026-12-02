// Eksekusi otomatis test case validasi di TEST_CASES.md (TC-AUTH-002..005, TC-AUTH-007..009)
import { describe, expect, test } from "vitest";
import { EMAIL_MAX_LENGTH, MESSAGES, newPasswordError, PASSWORD_MAX_BYTES, validateLogin, validateRegister } from "./authValidation";

const valid = { name: "Nama Mahasiswa", email: "mahasiswa@example.com", password: "password123" };

describe("Register", () => {
  test("data valid lolos validasi (prasyarat TC-AUTH-001)", () => {
    expect(validateRegister(valid)).toEqual({ ok: true, errors: {} });
  });

  test("TC-AUTH-002 name kosong ditolak dengan error pada field name", () => {
    const r = validateRegister({ ...valid, name: "   " });
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual({ name: MESSAGES.nameRequired });
  });

  test("TC-AUTH-003 email kosong ditolak dengan error pada field email", () => {
    const r = validateRegister({ ...valid, email: "" });
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual({ email: MESSAGES.emailRequired });
  });

  test.each(["mahasiswa", "mahasiswa@", "@example.com", "a@b", "a@@example.com", "a b@example.com", "a@example."])(
    "TC-AUTH-004 format email tidak valid ditolak: %s",
    (email) => {
      const r = validateRegister({ ...valid, email });
      expect(r.ok).toBe(false);
      expect(r.errors).toEqual({ email: MESSAGES.emailInvalid });
    },
  );

  test("TC-AUTH-005 password kosong ditolak dengan error pada field password", () => {
    const r = validateRegister({ ...valid, password: "" });
    expect(r.ok).toBe(false);
    expect(r.errors).toEqual({ password: MESSAGES.passwordRequired });
  });

  test("nama lebih dari 100 karakter ditolak, tepat 100 diterima (dihitung setelah trim)", () => {
    expect(validateRegister({ ...valid, name: "a".repeat(101) }).errors).toEqual({ name: MESSAGES.nameTooLong });
    expect(validateRegister({ ...valid, name: "a".repeat(100) }).ok).toBe(true);
    expect(validateRegister({ ...valid, name: `  ${"a".repeat(100)}  ` }).ok).toBe(true);
  });

  test("password kurang dari 6 karakter ditolak saat daftar", () => {
    expect(validateRegister({ ...valid, password: "12345" }).errors).toEqual({ password: MESSAGES.passwordTooShort });
    expect(validateRegister({ ...valid, password: "123456" }).ok).toBe(true);
  });

  test("email lebih dari 254 karakter ditolak, tepat 254 diterima (kolom database VARCHAR(255))", () => {
    const email = (n: number) => `${"a".repeat(n - "@example.com".length)}@example.com`;
    expect(validateRegister({ ...valid, email: email(EMAIL_MAX_LENGTH + 1) }).errors).toEqual({ email: MESSAGES.emailTooLong });
    expect(validateRegister({ ...valid, email: email(EMAIL_MAX_LENGTH) }).ok).toBe(true);
  });

  test("password lebih dari 72 byte ditolak (batas bcrypt), dihitung per byte bukan per karakter", () => {
    expect(validateRegister({ ...valid, password: "a".repeat(PASSWORD_MAX_BYTES) }).ok).toBe(true);
    expect(validateRegister({ ...valid, password: "a".repeat(PASSWORD_MAX_BYTES + 1) }).errors).toEqual({ password: MESSAGES.passwordTooLong });
    // 37 huruf "é" = 37 karakter tetapi 74 byte
    expect(validateRegister({ ...valid, password: "é".repeat(37) }).errors).toEqual({ password: MESSAGES.passwordTooLong });
  });

  test("beberapa field kosong dilaporkan sekaligus (VALIDATION_RULES 5)", () => {
    expect(validateRegister({ name: "", email: "x", password: "" }).errors).toEqual({
      name: MESSAGES.nameRequired,
      email: MESSAGES.emailInvalid,
      password: MESSAGES.passwordRequired,
    });
  });
});

describe("Login", () => {
  const login = { email: valid.email, password: valid.password };

  test("data valid lolos validasi (prasyarat TC-AUTH-006)", () => {
    expect(validateLogin(login)).toEqual({ ok: true, errors: {} });
  });

  test("TC-AUTH-007 email kosong ditolak dengan error pada field email", () => {
    expect(validateLogin({ ...login, email: " " }).errors).toEqual({ email: MESSAGES.emailRequired });
  });

  test("TC-AUTH-008 format email tidak valid ditolak dengan error pada field email", () => {
    expect(validateLogin({ ...login, email: "mahasiswa.example.com" }).errors).toEqual({ email: MESSAGES.emailInvalid });
  });

  test("login tidak membatasi panjang password (akun lama tetap bisa masuk)", () => {
    expect(validateLogin({ ...login, password: "123" }).ok).toBe(true);
  });

  test("TC-AUTH-009 password kosong ditolak dengan error pada field password", () => {
    expect(validateLogin({ ...login, password: "" }).errors).toEqual({ password: MESSAGES.passwordRequired });
  });
});

describe("newPasswordError (daftar dan ganti password)", () => {
  test("null bila 6 karakter sampai 72 byte, pesan sesuai bila di luar batas", () => {
    expect(newPasswordError("123456")).toBeNull();
    expect(newPasswordError("12345")).toBe(MESSAGES.passwordTooShort);
    expect(newPasswordError("")).toBe(MESSAGES.passwordTooShort);
    expect(newPasswordError("a".repeat(73))).toBe(MESSAGES.passwordTooLong);
  });
});
