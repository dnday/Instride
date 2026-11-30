"use client";

import { AnimatePresence, m } from "framer-motion";
import { useEffect, useState } from "react";

import { Icon, type IconName } from "./Icon";
import { enterEase } from "./Motion";

// ---------------------------------------------------------------------------------------------------
// Latihan napas pelan: tarik 4 detik, hembuskan 6 detik = 6 napas per menit.
// Dasar: napas pelan (sekitar 4-10 napas/menit) dikaitkan dengan rasa tenang dan aktivitas parasimpatis
// (tinjauan sistematis Zaccaro dkk., 2018, Frontiers in Human Neuroscience); 6 napas/menit adalah laju
// "resonansi" pada pelatihan HRV biofeedback (Lehrer & Gevirtz, 2014, Frontiers in Psychology).
// ---------------------------------------------------------------------------------------------------
const PHASES = [
  { label: "Tarik napas", secs: 4, scale: 1 },
  { label: "Hembuskan perlahan", secs: 6, scale: 0.55 },
] as const;
const ROUNDS = 6; // 6 napas x 10 detik = 1 menit

export function BreathingExercise() {
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState(0);
  const [left, setLeft] = useState<number>(PHASES[0].secs);
  const [round, setRound] = useState(0);

  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      const next = (phase + 1) % PHASES.length;
      if (next === 0) {
        if (round + 1 >= ROUNDS) {
          setRunning(false);
          setRound(ROUNDS);
          return;
        }
        setRound(round + 1);
      }
      setPhase(next);
      setLeft(PHASES[next].secs);
    }, 1000);
    return () => clearTimeout(t);
  }, [running, left, phase, round]);

  function start() {
    setPhase(0);
    setLeft(PHASES[0].secs);
    setRound(0);
    setRunning(true);
  }

  const done = !running && round === ROUNDS;
  const current = PHASES[phase];
  const scale = running ? current.scale : 0.55;

  return (
    <section className="card flex flex-col items-center text-center" aria-labelledby="napas-title">
      <h2 id="napas-title" className="font-serif text-2xl font-semibold text-ink">Latihan napas 1 menit</h2>
      <p className="mt-1 max-w-sm text-sm text-muted">Ikuti lingkaran: tarik napas saat membesar, hembuskan saat mengecil.</p>

      <div className="relative my-8 grid h-56 w-56 place-items-center" aria-hidden="true">
        <div className="absolute inset-0 rounded-full bg-brand-50" />
        <div
          className="absolute inset-0 rounded-full border-2 border-brand motion-reduce:!transition-none"
          style={{
            transform: `scale(${scale * 1.08})`,
            opacity: running && phase === 0 ? 0.6 : 0,
            transition: `transform ${running ? current.secs : 0.6}s var(--ease-in-out), opacity ${running ? current.secs : 0.3}s ease-out`,
          }}
        />
        <div
          className="absolute inset-3 rounded-full bg-brand-500 motion-reduce:!transition-none"
          style={{ transform: `scale(${scale})`, transition: `transform ${running ? current.secs : 0.6}s var(--ease-in-out)` }}
        />
        <div className="tnum relative font-serif text-4xl font-semibold text-brand-900">
          {running ? left : done ? <Icon name="check" className="h-10 w-10" strokeWidth={2.2} /> : null}
        </div>
      </div>

      <p className="min-h-7 text-lg font-semibold text-ink" role="status" aria-live="polite">
        {running ? current.label : done ? "Selesai. Bagaimana rasanya sekarang?" : "Siap kapan pun kamu siap"}
      </p>
      <p className="mt-1 text-sm text-muted">{running ? `Napas ${round + 1} dari ${ROUNDS}` : "Tarik 4 detik · hembuskan 6 detik"}</p>

      <button type="button" className="btn mt-6" onClick={running ? () => setRunning(false) : start}>
        {running ? "Berhenti" : done ? "Ulangi" : "Mulai latihan"}
      </button>
    </section>
  );
}

// ---------------------------------------------------------------------------------------------------
// Grounding 5-4-3-2-1: teknik grounding yang umum dipakai untuk meredakan cemas dengan mengarahkan
// perhatian ke panca indra. Ditampilkan sebagai latihan mandiri, bukan terapi.
// ---------------------------------------------------------------------------------------------------
const SENSES: { n: number; verb: string; hint: string; icon: IconName }[] = [
  { n: 5, verb: "lihat", hint: "Sebut 5 benda yang bisa kamu lihat di sekitarmu.", icon: "eye" },
  { n: 4, verb: "rasakan", hint: "Sebut 4 hal yang bisa kamu sentuh atau rasakan di kulit.", icon: "hand" },
  { n: 3, verb: "dengar", hint: "Sebut 3 suara yang bisa kamu dengar sekarang.", icon: "ear" },
  { n: 2, verb: "cium", hint: "Sebut 2 aroma yang bisa kamu cium.", icon: "scent" },
  { n: 1, verb: "kecap", hint: "Sebut 1 rasa yang bisa kamu kecap di mulut.", icon: "taste" },
];

export function GroundingExercise() {
  const [step, setStep] = useState(0);
  const [taps, setTaps] = useState(0);
  const finished = step >= SENSES.length;
  const s = SENSES[Math.min(step, SENSES.length - 1)];

  function tap() {
    if (taps + 1 >= s.n) {
      setStep(step + 1);
      setTaps(0);
    } else setTaps(taps + 1);
  }

  return (
    <section className="card flex flex-col" aria-labelledby="grounding-title">
      <h2 id="grounding-title" className="font-serif text-2xl font-semibold text-ink">Grounding 5-4-3-2-1</h2>
      <p className="mt-1 text-sm text-muted">Saat pikiran berputar, kembalikan perhatian ke panca indra.</p>

      <ol className="mt-5 flex gap-2" aria-label="Langkah grounding">
        {SENSES.map((x, i) => (
          <li key={x.verb} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i < step ? "bg-brand-700" : i === step ? "bg-brand" : "bg-brand-100"}`}>
            <span className="sr-only">{`${x.n} ${x.verb}${i < step ? " (selesai)" : ""}`}</span>
          </li>
        ))}
      </ol>

      {finished ? (
        <div className="pop-in mt-6 text-center">
          <p className="font-serif text-xl font-semibold text-ink">Kamu kembali ke saat ini.</p>
          <p className="mt-1 text-sm text-muted">Tarik napas sekali lagi, lalu lanjutkan harimu pelan-pelan.</p>
          <button type="button" className="btn-ghost mt-5" onClick={() => setStep(0)}>Ulangi</button>
        </div>
      ) : (
        <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={step}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0, transition: { duration: 0.3, ease: enterEase } }}
          exit={{ opacity: 0, x: -24, transition: { duration: 0.15 } }}
          className="mt-6 flex flex-1 flex-col"
        >
          <div className="flex items-center gap-4">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-700">
              <Icon name={s.icon} className="h-7 w-7" />
            </span>
            <div>
              <p className="font-serif text-3xl font-semibold text-ink">{s.n} <span className="text-xl">hal yang kamu {s.verb}</span></p>
              <p className="text-sm text-muted">{s.hint}</p>
            </div>
          </div>
          <div className="mt-auto flex flex-wrap gap-3 pt-5" role="group" aria-label={`Ketuk tiap kali menyebut satu hal (${taps} dari ${s.n})`}>
            {Array.from({ length: s.n }, (_, i) => (
              <button
                key={i}
                type="button"
                onClick={i === taps ? tap : undefined}
                disabled={i !== taps}
                aria-label={i < taps ? `Hal ${i + 1} sudah disebut` : `Sebut hal ${i + 1}`}
                className={`tnum grid h-12 w-12 place-items-center rounded-full border-2 text-sm font-semibold transition-colors duration-150 ${
                  i < taps
                    ? "border-brand-700 bg-brand-700 text-on-brand"
                    : i === taps
                      ? "border-brand-700 bg-surface-raised text-brand-900 hover:bg-brand-50"
                      : "border-brand-100 bg-surface-raised text-muted"
                }`}
              >
                {i < taps ? (
                  <Icon name="check" className="h-5 w-5" strokeWidth={2.2} />
                ) : (
                  i + 1
                )}
              </button>
            ))}
          </div>
        </m.div>
        </AnimatePresence>
      )}
    </section>
  );
}
