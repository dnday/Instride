"use client";

import { animate, LazyMotion, m, MotionConfig, useReducedMotion } from "framer-motion";
import { type ReactNode, useEffect, useRef, useState } from "react";

/**
 * Framer Motion untuk seluruh app.
 * - LazyMotion + komponen `m`: hanya fitur yang dipakai yang ikut ke bundel (domMax untuk shared layout).
 * - reducedMotion="user": bila pengguna memilih kurangi gerak, animasi transform/layout dimatikan,
 *   opacity tetap (sesuai better-ui & impeccable).
 */
// Fitur animasi diunduh setelah halaman tampil; elemen tetap muncul dalam keadaan akhirnya sampai fitur siap
const loadFeatures = () => import("./motionFeatures").then((mod) => mod.default);

export function MotionProvider({ children }: { children: ReactNode }) {
  return (
    <LazyMotion features={loadFeatures} strict>
      <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 380, damping: 32, mass: 0.8 }}>
        {children}
      </MotionConfig>
    </LazyMotion>
  );
}

/** Pegas tanpa pantulan untuk perpindahan state (better-ui: bounce selalu 0). */
export const springSoft = { type: "spring", stiffness: 380, damping: 32, mass: 0.8 } as const;
/** Kedatangan elemen: kurva ease-out yang sama dengan token CSS --ease-out. */
export const enterEase = [0.16, 1, 0.3, 1] as const;

/** Micro-interaction tekan tombol (0.96, 150ms ease-out = --dur-press). */
export const pressMotion = {
  whileTap: { scale: 0.96 },
  transition: { duration: 0.15, ease: enterEase },
} as const;

/** Masuk halaman halus; MotionConfig reducedMotion="user" otomatis menyisakan opacity saat reduce motion. */
export function PageEnter({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <m.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: enterEase }}
      className={className}
    >
      {children}
    </m.div>
  );
}

/** Angka yang menghitung naik saat pertama terlihat (0,8 detik, ease-out). Reduce motion / tanpa IntersectionObserver: langsung nilai akhir. */
export function CountUp({ value, className }: { value: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const el = ref.current;
    if (reduce || !el || typeof IntersectionObserver === "undefined") return setShown(value);
    setShown(0);
    let stop: (() => void) | undefined;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      stop = animate(0, value, { duration: 0.8, ease: enterEase, onUpdate: (v) => setShown(Math.round(v)) }).stop;
    });
    io.observe(el);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [value, reduce]);
  return <span ref={ref} className={className}>{shown.toLocaleString("id-ID")}</span>;
}
