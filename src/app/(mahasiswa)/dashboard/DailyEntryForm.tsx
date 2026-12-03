"use client";

import { AnimatePresence, m } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";

import { cleanJournal, isOverLimit, JOURNAL_CHAR_LIMIT, validateJournal } from "@/lib/journalValidation";
import { countChars } from "@/lib/text";
import { mapSaveError } from "@/lib/moodJournalErrors";
import { validateMood } from "@/lib/moodValidation";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { hasCrisisLanguage } from "@/lib/crisis";
import { CrisisNotice } from "@/components/CrisisNotice";
import { Icon, type IconName } from "@/components/Icon";
import { MoodFace } from "@/components/MoodFace";
import { enterEase, pressMotion, springSoft } from "@/components/Motion";
import { toast } from "@/components/Toast";
import { MOOD_COLORS, MOOD_LABELS } from "@/lib/mood";
import { ACTIVITIES } from "@/lib/activities";
import { appendDictation, useDictation } from "@/lib/useDictation";

const MOOD_OPTIONS = [1, 2, 3, 4, 5] as const;

/** Tip singkat setelah menyimpan, menyesuaikan waktu (dasar: kebersihan tidur & jeda singkat, lihat /bantuan). */
function tipFor(hour = new Date().getHours()): { icon: IconName; title: string; text: string } {
  if (hour >= 18 || hour < 4)
    return { icon: "moon", title: "Rehat malam", text: "Coba jauhkan layar sekitar satu jam sebelum tidur." };
  if (hour < 11) return { icon: "sun", title: "Awal yang pelan", text: "Tulis satu hal kecil yang ingin kamu selesaikan hari ini." };
  return { icon: "leaf", title: "Jeda sebentar", text: "Latihan napas 1 menit di halaman Bantuan bisa membantu di tengah hari yang padat." };
}

/** Pertanyaan pemantik jurnal: rasa syukur (Emmons & McCullough 2003), expressive writing (Pennebaker 1997),
 *  self-compassion (Neff 2003). Dasar lengkap: PRIVASI_DAN_DASAR_KLINIS.md bagian 5. */
export const JOURNAL_PROMPTS = [
  "Apa satu hal yang membuat hari ini berat?",
  "Apa yang kamu syukuri hari ini, sekecil apa pun?",
  "Kapan hari ini kamu merasa paling tenang?",
  "Apa yang sedang paling sering kamu pikirkan?",
  "Siapa yang ingin kamu ajak bicara minggu ini, dan kenapa?",
  "Apa satu hal kecil yang bisa kamu lakukan besok untuk dirimu?",
  "Kalau temanmu mengalami harimu, apa yang akan kamu katakan padanya?",
] as const;
export const nextPrompt = (i: number | null) => (i === null ? Math.floor(Math.random() * JOURNAL_PROMPTS.length) : (i + 1) % JOURNAL_PROMPTS.length);

type FieldErrors = { mood?: string; content?: string };

/**
 * Satu form untuk mood (wajib) dan jurnal (opsional). Keduanya disimpan lewat
 * RPC save_daily_entry dalam satu transaksi, jadi tidak ada data setengah jadi.
 */
export default function DailyEntryForm({
  alreadyToday,
  onSaved,
}: {
  alreadyToday: boolean;
  onSaved?: () => void;
}) {
  const router = useRouter();
  const [mood, setMood] = useState<number | null>(null);
  const [content, setContent] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [savedNow, setSavedNow] = useState(false);
  const [promptIdx, setPromptIdx] = useState<number | null>(null);
  const [activities, setActivities] = useState<string[]>([]);
  const [reflection, setReflection] = useState<{ status: "loading" } | { status: "done"; text: string } | null>(null);
  const toggleActivity = (id: string) => setActivities((cur) => (cur.includes(id) ? cur.filter((a) => a !== id) : [...cur, id]));
  const [needsHelp, setNeedsHelp] = useState(false);
  const [saved, setSaved] = useState<{ mood: number; time: string; withJournal: boolean } | null>(null);

  const over = isOverLimit(content);
  const dictation = useDictation((spoken) => setContent((c) => appendDictation(c, spoken)));

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    dictation.stop();
    setFormError(null);
    setSavedNow(false);
    setNeedsHelp(false);

    // Validasi semua field sekaligus agar semua pesan muncul bersamaan
    const moodResult = validateMood({ mood });
    const journalResult = validateJournal({ content }, { optional: true });
    const errors: FieldErrors = { ...moodResult.errors, ...journalResult.errors };
    setFieldErrors(errors);
    if (!moodResult.ok || !journalResult.ok) return;

    setSubmitting(true);
    try {
      const supabase = getSupabaseClient();
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) {
        router.replace("/login");
        return;
      }
      const { data, error } = await supabase.rpc("save_daily_entry", {
        p_mood: mood,
        // Jurnal kosong dikirim sebagai null supaya hanya mood yang tersimpan
        p_content: cleanJournal(content),
        p_activities: activities,
      });
      if (error) {
        const mapped = mapSaveError(error);
        if (mapped.kind === "no_session") {
          router.replace("/login");
          return;
        }
        // Isian tetap dipertahankan supaya pengguna tidak perlu mengetik ulang
        setFormError(mapped.message);
        toast.error(mapped.message);
        return;
      }
      // Rujukan krisis dicek di perangkat saja; hasilnya tidak disimpan
      const crisis = hasCrisisLanguage(content);
      setNeedsHelp(crisis);
      // Refleksi AI hanya untuk jurnal tanpa ungkapan krisis (Edge Function juga memeriksa ulang)
      const journalId = (data as { journal_id?: number } | null)?.journal_id;
      setReflection(journalId && !crisis ? { status: "loading" } : null);
      if (journalId && !crisis) {
        supabase.functions
          .invoke("reflect", { body: { journal_id: journalId } })
          .then(({ data: r }) => setReflection(r?.reflection ? { status: "done", text: r.reflection } : null))
          .catch(() => setReflection(null));
      }
      setSaved({
        mood: mood as number,
        time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
        withJournal: content.trim() !== "",
      });
      setMood(null);
      setContent("");
      setActivities([]);
      setFieldErrors({});
      setSavedNow(true);
      toast.success("Catatan harian tersimpan.");
      onSaved?.();
    } catch {
      const msg = "Gagal menyimpan catatan. Periksa koneksi lalu coba lagi.";
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  // ---------- Layar sukses (desain Stitch "Catatan Tersimpan"), teks disesuaikan dengan kenyataan ----------
  if (savedNow && saved) {
    const color = MOOD_COLORS[saved.mood];
    const tip = tipFor();
    return (
      <m.section
        initial={{ opacity: 0, y: 12, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: enterEase }}
        className="card card-raised relative overflow-hidden rounded-3xl px-6 py-8 text-center sm:px-10"
        role="status"
      >
        <div className="relative mx-auto h-28 w-28">
          {/* Percikan: 10 titik warna mood menyebar sekali lalu hilang */}
          {Array.from({ length: 10 }, (_, i) => {
            const a = (i / 10) * Math.PI * 2;
            return (
              <m.span key={i} aria-hidden="true" className="absolute left-1/2 top-1/2 h-2.5 w-2.5 rounded-full"
                style={{ background: i % 2 ? color.fill : "rgb(var(--brand-700))", marginLeft: -5, marginTop: -5 }}
                initial={{ x: 0, y: 0, scale: 0, opacity: 1 }}
                animate={{ x: Math.cos(a) * 70, y: Math.sin(a) * 70, scale: [0, 1.2, 0.6], opacity: [1, 1, 0] }}
                transition={{ duration: 0.9, delay: 0.15, ease: enterEase }} />
            );
          })}
          <m.div
            initial={{ scale: 0.4, opacity: 0, rotate: -15 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 18, delay: 0.05 }}
            className="grid h-28 w-28 place-items-center rounded-full"
            style={{ backgroundColor: `rgb(var(--mood-${saved.mood}-tint))` }}
          >
            <MoodFace value={saved.mood} className="h-20 w-20" />
          </m.div>
          <m.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ ...springSoft, delay: 0.35 }}
            className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full bg-brand-900 ring-4 ring-surface-raised">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5">
              <path className="check-draw" d="M6 12.5l4 4L18 8.5" fill="none" stroke="rgb(var(--surface-raised))" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </m.span>
        </div>
        <h2 className="mt-6 font-serif text-3xl font-semibold text-brand-900">Catatan harian tersimpan.</h2>
        <p className="mx-auto mt-2 max-w-xs text-lg leading-relaxed text-ink">Terima kasih sudah bercerita hari ini.</p>

        <div className="mt-6 rounded-2xl bg-surface p-5 text-left">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-medium text-ink">Suasana hati terpilih</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-surface-raised px-3 py-1 text-sm shadow-sm">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: color.fill }} />
              <strong>{MOOD_LABELS[saved.mood]}</strong>
              <span className="tnum text-muted">(skala {saved.mood}/5)</span>
            </span>
          </div>
          <p className="mt-3 flex items-center gap-2 text-sm text-muted">
            <Icon name="lock" className="h-4 w-4" />
            Tersimpan pukul <span className="tnum">{saved.time}</span>
            {saved.withJournal ? " · jurnal hanya bisa kamu baca" : ""}
          </p>
        </div>

        {needsHelp && <div className="text-left"><CrisisNotice /></div>}

        {reflection && (
          <div className="mt-4 rounded-2xl bg-surface p-5 text-left" aria-live="polite">
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-900"><Icon name="sparkle" className="h-4 w-4" /> Refleksi untukmu</p>
            {reflection.status === "loading" ? (
              <p className="mt-2 flex items-center gap-2 text-sm text-muted">
                Sedang membaca jurnalmu
                <span aria-hidden="true" className="inline-flex gap-1">
                  {[0, 1, 2].map((i) => <span key={i} className="typing-dot h-1.5 w-1.5 rounded-full bg-current" />)}
                </span>
              </p>
            ) : (
              <>
                <p className="mt-2 leading-relaxed text-ink">{reflection.text}</p>
                <p className="mt-2 text-xs text-muted">Ditulis AI dari jurnalmu yang identitasnya sudah disamarkan. AI bisa keliru, dan ini bukan pengganti konselor atau psikolog.</p>
              </>
            )}
          </div>
        )}

        {saved.mood <= 2 ? (
          // Mood buruk: arahkan langsung ke bantuan yang ada di aplikasi (inti alur Instride: catat lalu dapat dukungan)
          <div className="mt-4 rounded-2xl bg-brand-50/60 p-4 text-left">
            <p className="font-semibold text-ink">Hari ini sedang berat, ya?</p>
            <p className="mt-1 text-sm leading-relaxed text-ink">Dua hal ini bisa kamu coba sekarang:</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <Link href="/bantuan" className="btn-ghost flex-1"><Icon name="leaf" className="h-4 w-4" /> Latihan napas 1 menit</Link>
              <Link href="/chat" className="btn-ghost flex-1"><Icon name="chat" className="h-4 w-4" /> Ngobrol dengan konselor</Link>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex items-start gap-3 rounded-2xl bg-brand-50/60 p-4 text-left">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-surface-raised text-brand-700"><Icon name={tip.icon} className="h-5 w-5" /></span>
            <span>
              <span className="block font-semibold text-ink">{tip.title}</span>
              <span className="block text-sm leading-relaxed text-ink">{tip.text}</span>
            </span>
          </div>
        )}

        <div className="mt-6 flex flex-col items-center gap-2">
          <Link href="/ringkasan" className="btn w-full min-h-12 text-base">
            Lihat tren mingguan <Icon name="arrowRight" className="h-5 w-5" />
          </Link>
          <button type="button" onClick={() => setSavedNow(false)} className="inline-flex min-h-11 items-center gap-2 px-3 text-sm font-semibold text-brand-700 hover:underline">
            <Icon name="pen" className="h-4 w-4" /> Tulis catatan lagi
          </button>
        </div>
      </m.section>
    );
  }

  // ---------- Form (desain Stitch "Catatan Harian") ----------
  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {alreadyToday && (
        <p className="flex items-center gap-2 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-900" role="status">
          <Icon name="check" className="h-4 w-4 shrink-0" />
          Kamu sudah mencatat hari ini. Kamu tetap bisa menambah catatan lagi.
        </p>
      )}
      <AnimatePresence initial={false}>
        {formError && (
          <m.p key="err" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="rounded-2xl bg-negative-tint px-4 py-3 text-sm text-negative" role="alert">
            {formError}
          </m.p>
        )}
      </AnimatePresence>

      {/* Bagian mood ikut berwarna sesuai pilihan, seperti Daylio dan How We Feel */}
      <section
        className="card card-raised rounded-3xl transition-[background-color] duration-500 ease-out"
        style={mood ? { backgroundColor: `rgb(var(--mood-${mood}-tint))` } : undefined}
      >
        <fieldset>
          <legend className="sr-only">Bagaimana harimu?</legend>
          <p aria-hidden="true" className="font-serif text-2xl font-semibold text-ink">
            {mood ? (
              <>Hari ini terasa{" "}
                <m.span key={mood} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={springSoft}
                  className="inline-block" style={{ color: MOOD_COLORS[mood].fill }}>{MOOD_LABELS[mood].toLowerCase()}</m.span>
              </>
            ) : "Bagaimana harimu?"}
          </p>
          <p className="mt-1 text-sm text-muted">Pilih yang paling mewakili suasana hatimu. Tidak ada jawaban yang salah.</p>
          <div
            role="radiogroup"
            aria-label="Pilih mood 1 sampai 5"
            aria-invalid={fieldErrors.mood ? "true" : undefined}
            aria-describedby={fieldErrors.mood ? "mood-error" : undefined}
            className="mt-5 grid grid-cols-5 gap-1 sm:gap-3"
          >
            {MOOD_OPTIONS.map((v) => {
              const active = mood === v;
              const color = MOOD_COLORS[v];
              return (
                <m.button
                  type="button"
                  key={v}
                  role="radio"
                  aria-checked={active}
                  aria-label={`Mood ${v} - ${MOOD_LABELS[v]}`}
                  onClick={() => setMood(v)}
                  {...pressMotion}
                  className="flex min-h-11 flex-col items-center gap-2 rounded-2xl py-1"
                >
                  <m.span
                    className="relative grid place-items-center rounded-full"
                    animate={{
                      scale: active ? 1.1 : mood ? 0.92 : 1,
                      opacity: !mood || active ? 1 : 0.5,
                      rotate: active ? [0, -10, 8, -4, 0] : 0,
                      boxShadow: active ? `0 0 0 3px ${color.fill}` : "0 0 0 0px rgba(0,0,0,0)",
                    }}
                    transition={{ ...springSoft, rotate: { duration: 0.5, ease: "easeOut" } }}
                  >
                    <MoodFace value={v} className="h-14 w-14 sm:h-[4.5rem] sm:w-[4.5rem]" />
                    <AnimatePresence>
                      {active && (
                        <m.span
                          key="cek"
                          initial={{ scale: 0 }}
                          animate={{ scale: 1 }}
                          exit={{ scale: 0 }}
                          transition={springSoft}
                          aria-hidden="true"
                          className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full text-white ring-2 ring-white/80"
                          style={{ background: color.fill }}
                        >
                          <Icon name="check" className="h-3 w-3" />
                        </m.span>
                      )}
                    </AnimatePresence>
                  </m.span>
                  <span className={`text-center text-xs leading-tight sm:text-sm ${active ? "font-semibold text-ink" : "text-muted"}`}>{MOOD_LABELS[v]}</span>
                </m.button>
              );
            })}
          </div>
          {fieldErrors.mood && (
            <p id="mood-error" className="mt-3 text-sm text-negative" role="alert">
              {fieldErrors.mood}
            </p>
          )}
        </fieldset>
      </section>

      <fieldset className="px-1 pt-4">
        <legend className="sr-only">Aktivitas hari ini</legend>
        <div className="flex items-center justify-between gap-3">
          <h2 aria-hidden="true" className="font-serif text-2xl font-semibold text-ink">Hari ini ada apa?</h2>
          <Skippable />
        </div>
        <p className="mt-1 text-sm text-muted">Dari sini kamu bisa melihat apa yang memengaruhi mood-mu.</p>
        <div className="mt-4 grid grid-cols-4 gap-2 sm:gap-3">
          {ACTIVITIES.map((a) => {
            const on = activities.includes(a.id);
            return (
              <button key={a.id} type="button" aria-pressed={on} onClick={() => toggleActivity(a.id)}
                className="group flex flex-col items-center gap-1.5 rounded-2xl py-2 text-center text-xs font-medium text-ink">
                <m.span
                  animate={{ scale: on ? [1, 1.18, 1] : 1, rotate: on ? [0, -8, 0] : 0 }}
                  whileTap={{ scale: 0.9 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className={`grid h-14 w-14 place-items-center rounded-2xl transition-colors duration-150 ${
                    on ? "bg-brand-700 text-on-brand" : "bg-surface-raised ring-1 ring-brand-100 group-hover:ring-brand-700"
                  }`}>
                  <Icon name={a.icon} className="h-5 w-5" />
                </m.span>
                <span className="leading-tight">{a.label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <section className="px-1 pt-4">
        <div className="flex items-center justify-between gap-3">
        <label htmlFor="journal" className="block font-serif text-2xl font-semibold text-ink"><span className="sr-only">Jurnal: </span>Ceritakan sedikit</label>
          <Skippable />
        </div>
        <p className="mt-1 text-sm text-muted">Tulis apa saja yang sedang kamu pikirkan. Tidak perlu rapi.</p>

        {/* Pertanyaan pemantik: hanya ditampilkan, tidak ikut tersimpan atau dianalisis */}
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setPromptIdx((i) => nextPrompt(i))}
            className="inline-flex min-h-11 items-center gap-2 rounded-full bg-surface px-4 text-sm font-semibold text-brand-900 ring-1 ring-brand-100 hover:ring-brand-700">
            <Icon name="sparkle" className="h-4 w-4" /> {promptIdx === null ? "Beri aku pertanyaan" : "Pertanyaan lain"}
          </button>
          {promptIdx !== null && (
            <p aria-live="polite" className="text-base font-semibold text-ink">{JOURNAL_PROMPTS[promptIdx]}</p>
          )}
        </div>

        <div className={`mt-4 rounded-2xl bg-surface-raised ring-1 transition-shadow focus-within:ring-2 focus-within:ring-brand-700 ${
          fieldErrors.content || over ? "ring-negative" : "ring-brand-100"
        }`}>
          <textarea
            id="journal"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={6}
            placeholder="Hari ini ada cerita apa?"
            aria-invalid={fieldErrors.content ? "true" : undefined}
            aria-describedby={fieldErrors.content ? "journal-error" : undefined}
            className="block w-full resize-y rounded-2xl bg-transparent px-5 pt-4 text-base leading-relaxed text-ink placeholder:font-serif placeholder:italic placeholder:text-muted focus:outline-none"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-3">
            {dictation.supported ? (
              <button
                type="button"
                onClick={dictation.toggle}
                aria-pressed={dictation.listening}
                className={`inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors duration-150 ${
                  dictation.listening ? "bg-negative-tint text-negative" : "bg-brand-100 text-brand-900 hover:bg-brand-200"
                }`}
              >
                <span className="relative grid h-5 w-5 place-items-center">
                  {dictation.listening && <span className="absolute inset-0 rounded-full bg-negative/30 motion-safe:animate-ping" />}
                  <Icon name="mic" className="relative h-4 w-4" />
                </span>
                {dictation.listening ? "Berhenti" : "Dikte suara"}
              </button>
            ) : (
              <span />
            )}
            {dictation.listening && (
              <span className="text-sm text-negative" role="status" aria-live="polite">
                Mendengarkan… {dictation.interim && <span className="italic text-muted">{dictation.interim}</span>}
              </span>
            )}
          </div>
        </div>
        {dictation.error && (
          <p className="mt-2 text-sm text-negative" role="alert">{dictation.error}</p>
        )}
        <div className="mt-3 flex items-center justify-between gap-3">
          {fieldErrors.content ? (
            <p id="journal-error" className="text-sm text-negative" role="alert">{fieldErrors.content}</p>
          ) : (
            <span className="flex items-center gap-2 text-sm text-muted">
              <Icon name="lock" className="h-4 w-4" />
              Hanya kamu yang bisa membaca jurnal ini
            </span>
          )}
          <span className={`tnum text-sm ${over ? "font-semibold text-negative" : "text-muted"}`}>
            {countChars(content)}/{JOURNAL_CHAR_LIMIT}
          </span>
        </div>
      </section>

      {/* Bilah simpan menempel di bawah (di atas tab ponsel) agar tidak perlu menggulir ke akhir */}
      <m.div initial={{ y: 24, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...springSoft, delay: 0.2 }}
        className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 -mx-1 sm:bottom-4">
        <div className="flex items-center gap-3 rounded-full border border-brand-100 bg-surface-raised/95 p-2 pl-3 shadow-lg backdrop-blur">
          <span className="flex min-w-0 flex-1 items-center gap-2 text-sm text-muted">
            <AnimatePresence mode="popLayout" initial={false}>
              <m.span key={mood ?? 0} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={springSoft} className="shrink-0">
                {mood ? <MoodFace value={mood} className="h-8 w-8" /> : <span className="block h-8 w-8 rounded-full border border-dashed border-brand-200" />}
              </m.span>
            </AnimatePresence>
            <span className="truncate">
              {mood ? MOOD_LABELS[mood] : "Pilih mood dulu"}
              {activities.length > 0 && ` · ${activities.length} aktivitas`}
              {content.trim() && " · jurnal"}
            </span>
          </span>
          <button type="submit" disabled={submitting} className={`btn min-h-12 px-6 text-base ${mood && !submitting ? "ring-pulse" : ""}`}>
            <Icon name="checkCircle" className="h-5 w-5" />
            {submitting ? "Menyimpan..." : <>Simpan<span className="sr-only"> catatan</span></>}
          </button>
        </div>
      </m.div>
    </form>
  );
}

/** Penanda bagian yang boleh dilewati. */
function Skippable() {
  return <span className="shrink-0 rounded-full bg-surface-raised px-3 py-1 text-xs font-medium text-muted ring-1 ring-brand-100">Boleh dilewati</span>;
}
