import { countChars, stripNul } from "@/lib/text";

/** Validatable journal field. */
export type JournalField = "content";

/** Map of journal field to its Indonesian validation message. */
export type JournalFieldErrors = Partial<Record<JournalField, string>>;

export interface JournalInput {
  content: string;
}

export interface JournalValidationOptions {
  /** When true, empty (or whitespace-only) content is accepted. */
  optional?: boolean;
}

export interface JournalValidationResult {
  /** True when the content is valid. */
  ok: boolean;
  errors: JournalFieldErrors;
}

/** Maximum allowed journal content length (confirmed decision). */
export const JOURNAL_CHAR_LIMIT = 5000;

/** Indonesian validation messages. */
export const JOURNAL_MESSAGES = {
  contentRequired: "Jurnal wajib diisi",
  contentTooLong: "Jurnal maksimal 5000 karakter",
} as const;

/**
 * Validates journal content. Rejects content that is empty after trimming
 * (contentRequired) unless `optional` is set, and content longer than
 * JOURNAL_CHAR_LIMIT characters (contentTooLong). Length is counted per character
 * (code point) like Postgres char_length, so an emoji counts as 1, not 2.
 */
export function validateJournal(
  input: JournalInput,
  options: JournalValidationOptions = {},
): JournalValidationResult {
  const errors: JournalFieldErrors = {};
  const { content } = input;

  if (content.trim().length === 0) {
    if (!options.optional) errors.content = JOURNAL_MESSAGES.contentRequired;
  } else if (countChars(content) > JOURNAL_CHAR_LIMIT) {
    errors.content = JOURNAL_MESSAGES.contentTooLong;
  }

  return { ok: Object.keys(errors).length === 0, errors };
}

/** True when content exceeds the character limit (for the live counter). */
export function isOverLimit(content: string): boolean {
  return countChars(content) > JOURNAL_CHAR_LIMIT;
}

/**
 * Isi jurnal yang siap dikirim ke save_daily_entry: karakter NUL dibuang (tidak bisa disimpan Postgres),
 * dan null bila kosong/hanya spasi supaya hanya mood yang tersimpan.
 */
export function cleanJournal(content: string): string | null {
  const clean = stripNul(content);
  return clean.trim() === "" ? null : clean;
}
