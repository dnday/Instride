"use client";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";

import { CampusHeader } from "@/components/CampusHeader";
import { ChatBanner, Composer, EndConversation, MessageList } from "@/components/ChatParts";
import { Icon } from "@/components/Icon";
import { Illustration } from "@/components/Illustration";
import { PageEnter } from "@/components/Motion";
import { Skeleton } from "@/components/Skeleton";
import { toast } from "@/components/Toast";
import {
  buildInbox,
  type ChatMessage,
  CONVERSATION_COLUMNS,
  type Conversation,
  fmtDate,
  fmtTime,
  type InboxItem,
  MESSAGE_COLUMNS,
  preview,
} from "@/lib/chat";
import { getSupabaseClient, SupabaseConfigError } from "@/lib/supabaseClient";
import { useChat } from "@/lib/useChat";

type State =
  | { status: "loading" }
  | { status: "error"; title: string; message: string; action?: { href: string; label: string } }
  | { status: "ready"; supabase: SupabaseClient; user: User };

export default function KotakMasukKonselor() {
  const router = useRouter();
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let supabase: SupabaseClient;
    try {
      supabase = getSupabaseClient();
    } catch (e) {
      return setState({
        status: "error",
        title: "Layanan belum dikonfigurasi",
        message: e instanceof SupabaseConfigError ? e.message : "Konfigurasi tidak valid.",
      });
    }
    (async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user)
        return setState({
          status: "error",
          title: "Silakan masuk terlebih dahulu",
          message: "Kotak masuk chat hanya dapat diakses oleh akun Unit Konseling.",
          action: { href: "/login", label: "Masuk" },
        });
      const { data: me } = await supabase.from("users").select("role").eq("user_id", auth.user.id).single();
      if (me?.role !== "konselor" && me?.role !== "admin") return router.replace("/dashboard");
      setState({ status: "ready", supabase, user: auth.user });
    })();
  }, [router]);

  return (
    <div className="min-h-screen">
      <CampusHeader active="chat" />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
        <PageEnter className="space-y-6">
          <div>
            <h1 className="font-serif text-3xl font-semibold text-ink">Kotak Masuk Chat</h1>
            <p className="mt-1 text-muted">Percakapan yang dimulai mahasiswa. Kamu hanya melihat nama yang mereka pilih.</p>
          </div>
          {state.status === "loading" && <Skeleton className="h-96 w-full rounded-2xl" />}
          {state.status === "error" && (
            <div role="alert" className="rounded-2xl border border-brand-100 bg-surface-raised p-8 text-center">
              <h2 className="text-lg font-semibold text-ink">{state.title}</h2>
              <p className="mx-auto mt-2 max-w-md text-muted">{state.message}</p>
              {state.action && <Link href={state.action.href} className="btn mt-5">{state.action.label}</Link>}
            </div>
          )}
          {state.status === "ready" && <Inbox supabase={state.supabase} user={state.user} />}
        </PageEnter>
      </main>
    </div>
  );
}

function Inbox({ supabase, user }: { supabase: SupabaseClient; user: User }) {
  const [items, setItems] = useState<InboxItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [showClosed, setShowClosed] = useState(false);

  const load = useCallback(async () => {
    const [convs, msgs] = await Promise.all([
      supabase.from("conversations").select(CONVERSATION_COLUMNS).order("created_at", { ascending: false }).limit(200),
      supabase.from("messages").select(MESSAGE_COLUMNS).order("created_at", { ascending: false }).limit(1000),
    ]);
    if (convs.error || msgs.error) return setError("Kotak masuk gagal dimuat. Periksa koneksi lalu coba lagi.");
    setError(null);
    setItems(buildInbox(convs.data as Conversation[], msgs.data as ChatMessage[]));
  }, [supabase]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 15_000);
    const channel = supabase
      .channel("inbox")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "conversations" }, () => void load())
      .subscribe();
    return () => {
      clearInterval(timer);
      void supabase.removeChannel(channel);
    };
  }, [supabase, load]);

  const visible = useMemo(() => (items ?? []).filter((i) => showClosed || i.conversation.status === "open"), [items, showClosed]);
  const openCount = (items ?? []).filter((i) => i.conversation.status === "open").length;
  const active = items?.find((i) => i.conversation.id === selected)?.conversation ?? null;

  if (error && !items) return <p role="alert" className="rounded-xl bg-negative-tint p-3 text-sm text-negative">{error}</p>;
  if (!items) return <Skeleton className="h-96 w-full rounded-2xl" />;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section aria-label="Daftar percakapan" className={`card space-y-3 self-start ${active ? "hidden lg:block" : ""}`}>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-semibold text-ink">
            Percakapan <span className="tnum text-muted">({openCount} berlangsung)</span>
          </h2>
          <label className="flex min-h-11 items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={showClosed} onChange={(e) => setShowClosed(e.target.checked)} className="h-5 w-5 accent-brand-700" />
            Tampilkan selesai
          </label>
        </div>
        {visible.length === 0 ? (
          <div className="py-6 text-center">
            <Illustration name="empty-summary" className="mx-auto mb-3 h-24 w-32" />
            <p className="text-sm text-muted">Belum ada percakapan yang berlangsung. Percakapan muncul di sini saat mahasiswa memulai chat.</p>
          </div>
        ) : (
          <ul className="divide-y divide-brand-100">
            {visible.map(({ conversation: c, last }) => (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={selected === c.id ? "true" : undefined}
                  onClick={() => setSelected(c.id)}
                  className={`flex w-full min-h-16 flex-col gap-1 rounded-xl px-3 py-3 text-left transition-colors duration-150 hover:bg-brand-50 ${selected === c.id ? "bg-brand-50" : ""}`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-ink">{c.display_name}</span>
                    <span className="flex shrink-0 items-center gap-2 text-xs text-muted">
                      <span className={`rounded-full px-2 py-0.5 font-semibold ${c.status === "open" ? "bg-brand-50 text-brand-900" : "bg-surface text-muted"}`}>
                        {c.status === "open" ? "Berlangsung" : "Selesai"}
                      </span>
                      <span className="tnum">{fmtTime(last?.created_at ?? c.created_at)}</span>
                    </span>
                  </span>
                  <span className="truncate text-sm text-muted">{last ? preview(last.body) : "Belum ada pesan"}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Percakapan terpilih" className={active ? "" : "hidden lg:block"}>
        {active ? (
          <Thread key={active.id} supabase={supabase} user={user} conv={active} onBack={() => setSelected(null)} />
        ) : (
          <div className="card py-16 text-center text-sm text-muted">Pilih percakapan di sebelah kiri untuk membaca dan membalas.</div>
        )}
      </section>
    </div>
  );
}

function Thread({ supabase, user, conv, onBack }: { supabase: SupabaseClient; user: User; conv: Conversation; onBack: () => void }) {
  const chat = useChat(supabase, conv.id);
  const status = chat.status ?? conv.status;

  async function close() {
    const ok = await chat.close();
    if (ok) toast.success("Percakapan diakhiri.");
    else toast.error("Percakapan belum bisa diakhiri. Coba lagi.");
    return ok;
  }

  return (
    <div className="card flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 border-b border-brand-100 pb-4">
        <button type="button" onClick={onBack} className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-brand-700 lg:hidden">
          <Icon name="chevronLeft" className="h-4 w-4" />
          Kembali
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-semibold text-ink">{conv.display_name}</h2>
          <p className="text-xs text-muted">Dimulai {fmtDate(conv.created_at)}, {fmtTime(conv.created_at)}</p>
        </div>
        {status === "open" && <EndConversation onConfirm={close} label="Akhiri" />}
      </div>

      <ChatBanner />
      {chat.error && <p role="alert" className="rounded-xl bg-negative-tint p-3 text-sm text-negative">{chat.error}</p>}
      <div className="max-h-[50vh] min-h-64 overflow-y-auto pr-1">
        {chat.loading ? (
          <Skeleton className="h-12 w-2/3" />
        ) : (
          <MessageList messages={chat.messages} myId={user.id} otherLabel={conv.display_name} empty="Belum ada pesan." />
        )}
      </div>

      {status === "open" ? (
        <Composer onSend={chat.send} placeholder="Tulis balasan…" />
      ) : (
        <p className="rounded-xl bg-surface p-4 text-sm text-ink">Percakapan ini sudah berakhir. Pesan baru tidak bisa dikirim.</p>
      )}
    </div>
  );
}
