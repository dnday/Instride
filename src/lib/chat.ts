// Logika murni chat konselor (#65): tipe, validasi, dan format. Aturan batas mengikuti CHECK di migration #59
// (display_name 1-60 karakter, body 1-2000 karakter) supaya kesalahan tertangkap sebelum sampai ke database.

import { countChars, stripNul } from "@/lib/text";

export const MESSAGE_MAX = 2000;
export const DISPLAY_NAME_MAX = 60;

export type Conversation = {
  id: string;
  student_id: string;
  display_name: string;
  consent_at: string;
  status: "open" | "closed";
  created_at: string;
};

export type ChatMessage = {
  id: number;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export const CONVERSATION_COLUMNS = "id, student_id, display_name, consent_at, status, created_at";
export const MESSAGE_COLUMNS = "id, conversation_id, sender_id, body, created_at";

export type NameChoice = "real" | "alias";

/** Nama yang akan dilihat konselor. Mengembalikan pesan galat bila tidak valid. */
export function resolveDisplayName(choice: NameChoice, realName: string, alias: string): { name: string } | { error: string } {
  const name = (choice === "real" ? realName : alias).trim();
  if (!name) {
    return { error: choice === "real" ? "Nama di profilmu masih kosong. Pilih nama samaran atau isi nama di Profil." : "Isi nama samaran dulu." };
  }
  if (countChars(name) > DISPLAY_NAME_MAX) return { error: `Nama maksimal ${DISPLAY_NAME_MAX} karakter.` };
  return { name };
}

/** Pesan siap kirim (NUL dibuang), atau null bila kosong / lebih dari batas karakter (dihitung seperti char_length). */
export function cleanMessage(raw: string): string | null {
  const body = stripNul(raw).trim();
  return body.length >= 1 && countChars(body) <= MESSAGE_MAX ? body : null;
}

/** Gabungkan pesan baru ke daftar: tanpa duplikat (realtime + polling + respons kirim), urut waktu lalu id. */
export function mergeMessages(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map<number, ChatMessage>();
  for (const m of [...current, ...incoming]) byId.set(m.id, m);
  return Array.from(byId.values()).sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id - b.id);
}

export const fmtTime = (iso: string) =>
  new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", hour12: false }).replace(".", ":");

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** Penanda hari lokal (bukan UTC) untuk memberi pemisah tanggal di daftar pesan. */
export const dayOf = (iso: string) => new Date(iso).toLocaleDateString("en-CA");

export function preview(body: string, max = 70): string {
  const flat = body.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
}

export type InboxItem = { conversation: Conversation; last: ChatMessage | null };

/** Kotak masuk konselor: percakapan terbuka dulu, lalu yang paling baru aktif. */
export function buildInbox(conversations: Conversation[], messages: ChatMessage[]): InboxItem[] {
  const last = new Map<string, ChatMessage>();
  for (const m of messages) {
    const prev = last.get(m.conversation_id);
    if (!prev || m.created_at > prev.created_at || (m.created_at === prev.created_at && m.id > prev.id)) last.set(m.conversation_id, m);
  }
  const activity = (i: InboxItem) => i.last?.created_at ?? i.conversation.created_at;
  return conversations
    .map((conversation) => ({ conversation, last: last.get(conversation.id) ?? null }))
    .sort(
      (a, b) =>
        Number(b.conversation.status === "open") - Number(a.conversation.status === "open") || activity(b).localeCompare(activity(a)),
    );
}
