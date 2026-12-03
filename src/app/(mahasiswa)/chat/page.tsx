"use client";

import type { SupabaseClient, User } from "@supabase/supabase-js";
import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";

import { ChatBanner, Composer, EndConversation, MessageList } from "@/components/ChatParts";
import { CrisisNotice } from "@/components/CrisisNotice";
import { Icon, type IconName } from "@/components/Icon";
import { Skeleton } from "@/components/Skeleton";
import { ErrorNote, StudentPage, useStudent } from "@/components/StudentShell";
import { toast } from "@/components/Toast";
import { CONVERSATION_COLUMNS, type Conversation, DISPLAY_NAME_MAX, type NameChoice, resolveDisplayName } from "@/lib/chat";
import { hasCrisisLanguage } from "@/lib/crisis";
import { loadProfile } from "@/lib/session";
import { useChat } from "@/lib/useChat";

export default function ChatKonselorPage() {
  const auth = useStudent();
  return (
    <StudentPage title="Chat Konselor" intro="Bicara langsung dengan konselor kampus. Kamu yang memulai, dan kamu bisa mengakhirinya kapan saja.">
      {auth.status === "error" && <ErrorNote message={auth.message} />}
      {auth.status === "loading" && <ChatSkeleton />}
      {auth.status === "ready" && <Chat supabase={auth.supabase} user={auth.user} />}
    </StudentPage>
  );
}

function ChatSkeleton() {
  return (
    <div aria-busy="true" aria-label="Memuat chat" className="space-y-4">
      <Skeleton className="h-14 w-full rounded-2xl" />
      <Skeleton className="h-80 w-full rounded-2xl" />
    </div>
  );
}

function Chat({ supabase, user }: { supabase: SupabaseClient; user: User }) {
  // undefined = memuat, null = belum pernah chat
  const [conv, setConv] = useState<Conversation | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    supabase
      .from("conversations")
      .select(CONVERSATION_COLUMNS)
      .eq("student_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .then(({ data, error: err }) => {
        if (err) setError("Chat gagal dimuat. Periksa koneksi lalu muat ulang halaman.");
        else setConv((data?.[0] as Conversation | undefined) ?? null);
      });
  }, [supabase, user.id]);

  if (error) return <ErrorNote message={error} />;
  if (conv === undefined) return <ChatSkeleton />;

  if (conv === null || starting) {
    return (
      <StartForm
        supabase={supabase}
        user={user}
        onStarted={(c) => {
          setConv(c);
          setStarting(false);
        }}
        onCancel={conv ? () => setStarting(false) : undefined}
      />
    );
  }
  return <Thread key={conv.id} supabase={supabase} user={user} conv={conv} onNew={() => setStarting(true)} />;
}

const CONSENT_POINTS: { icon: IconName; text: string }[] = [
  { icon: "eye", text: "Konselor kampus membaca pesanmu. Konselor hanya melihat nama yang kamu pilih di bawah, bukan email, profil, atau jurnalmu." },
  { icon: "lock", text: "Isi pesan adalah data kesehatan. Pesan disimpan sampai kamu menghapus akunmu, dan tidak bisa diedit atau dihapus satu per satu." },
  { icon: "user", text: "Konselor tidak bisa menghubungimu lebih dulu. Percakapan hanya berjalan bila kamu memulainya." },
  { icon: "lifebuoy", text: "Chat ini bukan layanan darurat. Dalam keadaan darurat, hubungi SEJIWA 119 ext. 8 atau 112." },
];

function StartForm({
  supabase,
  user,
  onStarted,
  onCancel,
}: {
  supabase: SupabaseClient;
  user: User;
  onStarted: (c: Conversation) => void;
  onCancel?: () => void;
}) {
  const [realName, setRealName] = useState("");
  const [choice, setChoice] = useState<NameChoice>("alias");
  const [alias, setAlias] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; consent?: string }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadProfile(supabase, user.id).then((p) => setRealName(p.name ?? ""));
  }, [supabase, user.id]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const resolved = resolveDisplayName(choice, realName, alias);
    const next = {
      name: "error" in resolved ? resolved.error : undefined,
      consent: consent ? undefined : "Centang persetujuan untuk memulai chat.",
    };
    setErrors(next);
    if (next.name || next.consent || "error" in resolved) return;

    setBusy(true);
    const { data, error } = await supabase
      .from("conversations")
      .insert({ display_name: resolved.name, consent_at: new Date().toISOString() })
      .select(CONVERSATION_COLUMNS)
      .single();
    setBusy(false);
    if (error || !data) {
      toast.error("Chat belum bisa dimulai. Periksa koneksi lalu coba lagi.");
      return;
    }
    onStarted(data as Conversation);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <section className="card space-y-4">
        <h2 className="type-h3">Sebelum mulai</h2>
        <ul className="space-y-3">
          {CONSENT_POINTS.map((p) => (
            <li key={p.text} className="flex items-start gap-3 text-sm text-ink">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <Icon name={p.icon} className="h-[18px] w-[18px]" />
              </span>
              <span className="pt-1.5">{p.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <fieldset className="card space-y-3">
        <legend className="sr-only">Nama yang ditampilkan ke konselor</legend>
        <h2 className="type-h3" aria-hidden="true">Nama yang dilihat konselor</h2>
        <label className="flex min-h-11 items-center gap-3 rounded-xl border border-brand-100 p-3 text-sm text-ink has-[:checked]:border-brand-700">
          <input type="radio" name="nama" checked={choice === "alias"} onChange={() => setChoice("alias")} className="h-5 w-5 accent-brand-700" />
          <span>Nama samaran (disarankan)</span>
        </label>
        {choice === "alias" && (
          <div>
            <label htmlFor="alias" className="label">Nama samaran</label>
            <input id="alias" className="field" value={alias} maxLength={DISPLAY_NAME_MAX} placeholder="Contoh: Mawar"
              aria-invalid={errors.name ? "true" : undefined} aria-describedby={errors.name ? "nama-error" : undefined}
              onChange={(e) => setAlias(e.target.value)} />
          </div>
        )}
        <label className="flex min-h-11 items-center gap-3 rounded-xl border border-brand-100 p-3 text-sm text-ink has-[:checked]:border-brand-700">
          <input type="radio" name="nama" checked={choice === "real"} onChange={() => setChoice("real")} className="h-5 w-5 accent-brand-700" />
          <span>Nama asliku{realName ? `: ${realName}` : ""}</span>
        </label>
        {errors.name && <p id="nama-error" role="alert" className="text-xs text-negative">{errors.name}</p>}
      </fieldset>

      <div className="card space-y-3">
        <label className="flex items-start gap-3 text-sm text-ink">
          <input type="checkbox" checked={consent} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-700"
            aria-invalid={errors.consent ? "true" : undefined} aria-describedby={errors.consent ? "setuju-error" : undefined}
            onChange={(e) => {
              setConsent(e.target.checked);
              if (e.target.checked) setErrors((x) => ({ ...x, consent: undefined }));
            }} />
          <span>
            Saya menyetujui pesan saya dibaca konselor kampus dan disimpan sesuai{" "}
            <Link href="/privasi" className="font-semibold text-brand-700 underline">Kebijakan Privasi</Link>.
          </span>
        </label>
        {errors.consent && <p id="setuju-error" role="alert" className="text-xs text-negative">{errors.consent}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="submit" className="btn" disabled={busy}>{busy ? "Memulai..." : "Mulai chat"}</button>
          {onCancel && <button type="button" className="btn-ghost" onClick={onCancel}>Kembali</button>}
        </div>
      </div>
    </form>
  );
}

function Thread({ supabase, user, conv, onNew }: { supabase: SupabaseClient; user: User; conv: Conversation; onNew: () => void }) {
  const chat = useChat(supabase, conv.id);
  const status = chat.status ?? conv.status;
  const [draft, setDraft] = useState("");
  // Deteksi krisis berjalan di perangkat: pada draf yang sedang diketik dan pada pesan yang pernah kamu kirim
  const crisis = hasCrisisLanguage(draft) || chat.messages.some((m) => m.sender_id === user.id && hasCrisisLanguage(m.body));

  async function close() {
    const ok = await chat.close();
    if (ok) toast.success("Percakapan diakhiri.");
    else toast.error("Percakapan belum bisa diakhiri. Coba lagi.");
    return ok;
  }

  return (
    <div className="space-y-4">
      <ChatBanner sticky />

      <section aria-label="Percakapan dengan konselor" className="card flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-100 pb-4">
          <div className="min-w-0">
            <p className="text-sm text-muted">Konselor melihatmu sebagai</p>
            <p className="truncate font-semibold text-ink">{conv.display_name}</p>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${status === "open" ? "bg-brand-50 text-brand-900" : "bg-surface text-muted"}`}>
            {status === "open" ? "Berlangsung" : "Selesai"}
          </span>
        </div>

        {chat.error && <ErrorNote message={chat.error} />}
        {/* Ponsel: halaman yang digulir (kotak tulis menempel di atas tab bawah). Layar lebar: daftar pesan menggulir sendiri. */}
        <div className="min-h-64 sm:max-h-[52vh] sm:overflow-y-auto sm:pr-1">
          {chat.loading ? (
            <div aria-busy="true" aria-label="Memuat pesan" className="space-y-3">
              <Skeleton className="h-12 w-2/3" />
              <Skeleton className="ml-auto h-12 w-1/2" />
            </div>
          ) : (
            <MessageList
              messages={chat.messages}
              myId={user.id}
              otherLabel="Konselor"
              empty="Tulis pesan pertamamu di bawah. Konselor akan membalas saat sedang tersedia, bisa tidak langsung."
            />
          )}
        </div>

        {crisis && <CrisisNotice />}

        {status === "open" ? (
          <>
            <div className="sticky bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-10 -mx-5 border-t border-brand-100 bg-surface-raised px-5 pb-1 pt-3 sm:static sm:mx-0 sm:border-0 sm:p-0">
              <Composer onSend={chat.send} onChange={setDraft} />
            </div>
            <div className="border-t border-brand-100 pt-4">
              <EndConversation onConfirm={close} />
            </div>
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-4 text-sm text-ink">
            <span>Percakapan ini sudah berakhir. Kamu bisa memulai percakapan baru kapan saja.</span>
            <button type="button" className="btn" onClick={onNew}>Mulai percakapan baru</button>
          </div>
        )}
      </section>
    </div>
  );
}
