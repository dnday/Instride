"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useRef, useState } from "react";

import { type ChatMessage, cleanMessage, MESSAGE_COLUMNS, mergeMessages } from "@/lib/chat";

const POLL_MS = 15_000;

/**
 * Pesan dan status satu percakapan. Realtime (postgres_changes, dihormati RLS) memicu muat ulang segera;
 * polling 15 detik menjadi cadangan bila koneksi Realtime putus atau belum diaktifkan.
 */
export function useChat(supabase: SupabaseClient, conversationId: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<"open" | "closed" | null>(null);
  const [loading, setLoading] = useState(!!conversationId);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    if (!conversationId) return;
    const [msgs, conv] = await Promise.all([
      supabase.from("messages").select(MESSAGE_COLUMNS).eq("conversation_id", conversationId).order("created_at").order("id").limit(1000),
      supabase.from("conversations").select("status").eq("id", conversationId).single(),
    ]);
    if (!alive.current) return;
    if (msgs.error || conv.error) {
      setError("Pesan gagal dimuat. Periksa koneksi lalu coba lagi.");
    } else {
      setError(null);
      setMessages((cur) => mergeMessages(cur, msgs.data as ChatMessage[]));
      setStatus(conv.data.status as "open" | "closed");
    }
    setLoading(false);
  }, [supabase, conversationId]);

  useEffect(() => {
    alive.current = true;
    setMessages([]);
    setStatus(null);
    setError(null);
    setLoading(!!conversationId);
    if (!conversationId) return;
    void refresh();
    const timer = setInterval(() => void refresh(), POLL_MS);
    const channel = supabase
      .channel(`chat-${conversationId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` }, () => void refresh())
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "conversations", filter: `id=eq.${conversationId}` }, () => void refresh())
      .subscribe();
    return () => {
      alive.current = false;
      clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [supabase, conversationId, refresh]);

  /** Kirim pesan. Mengembalikan true bila tersimpan; pesan langsung ditampilkan tanpa menunggu Realtime. */
  const send = useCallback(
    async (raw: string): Promise<boolean> => {
      const body = cleanMessage(raw);
      if (!conversationId || !body) return false;
      const { data, error: err } = await supabase
        .from("messages")
        .insert({ conversation_id: conversationId, body })
        .select(MESSAGE_COLUMNS)
        .single();
      if (err || !data) return false;
      setMessages((cur) => mergeMessages(cur, [data as ChatMessage]));
      return true;
    },
    [supabase, conversationId],
  );

  /** Akhiri percakapan (hanya kolom status yang boleh diubah, ditegakkan GRANT di database). */
  const close = useCallback(async (): Promise<boolean> => {
    if (!conversationId) return false;
    const { error: err } = await supabase.from("conversations").update({ status: "closed" }).eq("id", conversationId);
    if (err) return false;
    setStatus("closed");
    return true;
  }, [supabase, conversationId]);

  return { messages, status, loading, error, send, close, refresh };
}
