"use client";

import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";

import { Icon } from "@/components/Icon";
import { type ChatMessage, dayOf, fmtDate, fmtTime, MESSAGE_MAX } from "@/lib/chat";
import { CRISIS_CONTACTS } from "@/lib/crisis";
import { countChars } from "@/lib/text";

/** Pita rujukan bantuan yang selalu terlihat selama chat (SEJIWA 119 ext. 8 dan 112). */
/** `sticky`: menempel di bawah header selama halaman digulir (dipakai di halaman chat mahasiswa). */
export function ChatBanner({ sticky = false }: { sticky?: boolean }) {
  return (
    <aside aria-label="Bantuan darurat" className={`flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border border-negative/30 bg-negative-tint px-4 py-2.5 text-sm text-ink ${sticky ? "sticky top-[4.25rem] z-20 sm:static" : ""}`}>
      <span className="flex items-center gap-2 font-semibold">
        <Icon name="lifebuoy" className="h-4 w-4 shrink-0 text-negative" />
        Butuh bantuan segera?
      </span>
      {CRISIS_CONTACTS.map((c) => (
        <a key={c.action} href={c.href} className="inline-flex min-h-11 items-center font-semibold text-negative underline sm:min-h-0">
          {c.action === "112" ? "Darurat 112" : `SEJIWA ${c.action}`}
        </a>
      ))}
      <span className="hidden text-muted sm:inline">Chat ini bukan layanan darurat.</span>
    </aside>
  );
}

/** Daftar pesan: gelembung kanan untuk saya, kiri untuk lawan bicara, dengan pemisah tanggal. */
export function MessageList({
  messages,
  myId,
  otherLabel,
  empty,
}: {
  messages: ChatMessage[];
  myId: string;
  otherLabel: string;
  empty: string;
}) {
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  if (messages.length === 0) return <p className="m-auto max-w-xs py-10 text-center text-sm text-muted">{empty}</p>;

  return (
    <ol role="log" aria-label="Percakapan" aria-live="polite" className="space-y-3">
      {messages.map((m, i) => {
        const mine = m.sender_id === myId;
        const newDay = i === 0 || dayOf(messages[i - 1].created_at) !== dayOf(m.created_at);
        return (
          <li key={m.id}>
            {newDay && (
              <p className="my-3 text-center text-xs font-semibold uppercase tracking-wide text-muted">{fmtDate(m.created_at)}</p>
            )}
            <div className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-2.5 sm:max-w-[75%] ${
                  mine ? "rounded-br-md bg-brand-700 text-on-brand" : "rounded-bl-md border border-brand-100 bg-brand-50 text-ink"
                }`}
              >
                <p className="sr-only">{mine ? "Kamu" : otherLabel}</p>
                <p className="whitespace-pre-wrap break-words leading-relaxed">{m.body}</p>
                <p className={`tnum mt-1 text-right text-[11px] ${mine ? "text-on-brand/70" : "text-muted"}`}>{fmtTime(m.created_at)}</p>
              </div>
            </div>
          </li>
        );
      })}
      <div ref={end} className="scroll-mb-44 sm:scroll-mb-0" />
    </ol>
  );
}

/** Kotak tulis pesan. Enter mengirim, Shift+Enter baris baru. Tidak memblokir pengiriman karena deteksi krisis. */
export function Composer({
  onSend,
  onChange,
  disabled,
  placeholder = "Tulis pesan…",
}: {
  onSend: (text: string) => Promise<boolean>;
  onChange?: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const empty = text.trim().length === 0;
  const chars = countChars(text);
  const over = chars > MESSAGE_MAX;

  function update(value: string) {
    setText(value);
    onChange?.(value);
  }

  async function submit(e?: FormEvent) {
    e?.preventDefault();
    if (empty || over || sending || disabled) return;
    setSending(true);
    setFailed(false);
    const ok = await onSend(text);
    setSending(false);
    if (ok) update("");
    else setFailed(true);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) void submit(e);
  }

  return (
    <form onSubmit={submit} className="space-y-2">
      <div className="flex items-end gap-2">
        <label htmlFor="pesan" className="sr-only">Pesan</label>
        <textarea
          id="pesan"
          rows={2}
          value={text}
          disabled={disabled}
          placeholder={placeholder}
          onChange={(e) => update(e.target.value)}
          onKeyDown={onKeyDown}
          aria-invalid={over || undefined}
          className="field min-h-[3.25rem] max-h-40 resize-y py-2.5 leading-relaxed disabled:opacity-60"
        />
        <button type="submit" disabled={empty || over || sending || disabled} className="btn h-[3.25rem] shrink-0" aria-label="Kirim pesan">
          <Icon name="arrowRight" className="h-5 w-5" />
          <span className="hidden sm:inline">{sending ? "Mengirim..." : "Kirim"}</span>
        </button>
      </div>
      <div className="flex justify-between gap-3 text-xs">
        <p role={failed ? "alert" : undefined} className={failed ? "text-negative" : "text-muted"}>
          {failed ? "Pesan belum terkirim. Periksa koneksi lalu coba lagi." : "Enter untuk kirim, Shift+Enter untuk baris baru."}
        </p>
        {chars > MESSAGE_MAX - 300 && (
          <p className={`tnum shrink-0 ${over ? "font-semibold text-negative" : "text-muted"}`}>{chars}/{MESSAGE_MAX}</p>
        )}
      </div>
    </form>
  );
}

/** Konfirmasi dua langkah untuk mengakhiri percakapan (tanpa dialog browser). */
export function EndConversation({ onConfirm, label = "Akhiri percakapan" }: { onConfirm: () => Promise<boolean>; label?: string }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run() {
    setBusy(true);
    setFailed(false);
    const ok = await onConfirm();
    setBusy(false);
    if (ok) setConfirming(false);
    else setFailed(true);
  }

  if (!confirming) {
    return (
      <button type="button" className="btn-ghost min-h-11" onClick={() => setConfirming(true)}>
        {label}
      </button>
    );
  }
  return (
    <div role="alert" className="flex flex-wrap items-center gap-2 rounded-xl border border-negative/30 bg-negative-tint p-3 text-sm text-ink">
      <span className="mr-auto font-medium">
        {failed ? "Gagal mengakhiri percakapan. Coba lagi." : "Akhiri percakapan ini? Pesan baru tidak bisa dikirim lagi."}
      </span>
      <button type="button" className="btn bg-negative hover:bg-negative" disabled={busy} onClick={run}>
        {busy ? "Mengakhiri..." : "Ya, akhiri"}
      </button>
      <button type="button" className="btn-ghost" disabled={busy} onClick={() => setConfirming(false)}>
        Batal
      </button>
    </div>
  );
}
