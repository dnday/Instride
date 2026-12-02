// Pembantu teks bersama untuk validasi input (#10). Aturan panjang di database memakai char_length
// (hitungan karakter / code point), jadi sisi klien harus menghitung dengan cara yang sama.

/** Jumlah karakter seperti char_length Postgres. String.length menghitung unit UTF-16, sehingga emoji terhitung 2. */
export const countChars = (s: string): number => {
  let n = 0;
  for (const _ of s) n++; // eslint-disable-line @typescript-eslint/no-unused-vars
  return n;
};

/** Kolom text Postgres tidak bisa menyimpan karakter NUL (\u0000); kirimannya ditolak dengan galat tak jelas. */
export const stripNul = (s: string): string => s.replace(/\u0000/g, "");

/** Panjang UTF-8 dalam byte (bcrypt di Supabase Auth hanya membaca 72 byte pertama password). */
export const byteLength = (s: string): number => new TextEncoder().encode(s).length;
