import { byteLength } from "@/lib/text";

/** A validatable auth form field. */
export type Field = "name" | "email" | "password";

/** Map of field name to its Indonesian validation message. */
export type FieldErrors = Partial<Record<Field, string>>;

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface ValidationResult {
  /** True when no field violates its rule. */
  ok: boolean;
  errors: FieldErrors;
}

/** Minimum password length, matching Supabase Auth (auth.minimum_password_length). */
export const PASSWORD_MIN_LENGTH = 6;

/** Maximum name length, matching the users_name_check constraint in the database. */
export const NAME_MAX_LENGTH = 100;

/** Maximum email length (RFC 5321); public.users.email is VARCHAR(255). */
export const EMAIL_MAX_LENGTH = 254;

/** bcrypt (Supabase Auth) only uses the first 72 bytes of a password. */
export const PASSWORD_MAX_BYTES = 72;

/** Indonesian validation messages, matching VALIDATION_RULES.md. */
export const MESSAGES = {
  nameRequired: "Field name wajib diisi",
  nameTooLong: `Nama maksimal ${NAME_MAX_LENGTH} karakter`,
  emailRequired: "Field email wajib diisi",
  emailInvalid: "Format email tidak valid",
  emailTooLong: `Email maksimal ${EMAIL_MAX_LENGTH} karakter`,
  passwordRequired: "Field password wajib diisi",
  passwordTooShort: `Password minimal ${PASSWORD_MIN_LENGTH} karakter`,
  passwordTooLong: `Password maksimal ${PASSWORD_MAX_BYTES} karakter`,
} as const;

/**
 * Returns true when `email` has a non-empty local part, a single `@`, and a
 * non-empty domain containing a dot. Whitespace-only and malformed values
 * return false.
 */
export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  if (trimmed === "") return false;
  const at = trimmed.indexOf("@");
  // exactly one "@", not first or last char
  if (at <= 0 || at !== trimmed.lastIndexOf("@")) return false;
  const domain = trimmed.slice(at + 1);
  if (domain === "" || !domain.includes(".")) return false;
  // no whitespace inside
  if (/\s/.test(trimmed)) return false;
  // domain must not start/end with a dot
  if (domain.startsWith(".") || domain.endsWith(".")) return false;
  return true;
}

/** Pesan galat untuk password BARU (daftar / ganti password), atau null bila lolos. */
export function newPasswordError(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return MESSAGES.passwordTooShort;
  if (byteLength(password) > PASSWORD_MAX_BYTES) return MESSAGES.passwordTooLong;
  return null;
}

function isEmpty(value: string): boolean {
  return value.trim() === "";
}

/**
 * Validates register input. All failing fields are reported in one pass.
 */
export function validateRegister(input: RegisterInput): ValidationResult {
  const errors: FieldErrors = {};

  if (isEmpty(input.name)) {
    errors.name = MESSAGES.nameRequired;
  } else if (input.name.trim().length > NAME_MAX_LENGTH) {
    // Nama dikirim dalam bentuk trim, jadi panjangnya dihitung setelah trim
    errors.name = MESSAGES.nameTooLong;
  }

  if (isEmpty(input.email)) {
    errors.email = MESSAGES.emailRequired;
  } else if (!isValidEmail(input.email)) {
    errors.email = MESSAGES.emailInvalid;
  } else if (input.email.trim().length > EMAIL_MAX_LENGTH) {
    errors.email = MESSAGES.emailTooLong;
  }

  if (isEmpty(input.password)) {
    errors.password = MESSAGES.passwordRequired;
  } else {
    // Hanya saat daftar: akun lama tetap bisa login apa pun panjang password-nya
    const problem = newPasswordError(input.password);
    if (problem) errors.password = problem;
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

/**
 * Validates login input. All failing fields are reported in one pass.
 */
export function validateLogin(input: LoginInput): ValidationResult {
  const errors: FieldErrors = {};

  if (isEmpty(input.email)) {
    errors.email = MESSAGES.emailRequired;
  } else if (!isValidEmail(input.email)) {
    errors.email = MESSAGES.emailInvalid;
  }

  if (isEmpty(input.password)) errors.password = MESSAGES.passwordRequired;

  return { ok: Object.keys(errors).length === 0, errors };
}
