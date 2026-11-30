"use client";

import { m, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { type ReactNode, useRef } from "react";


/** Lapisan yang bergeser saat halaman di-scroll. speed > 0 = lebih lambat dari scroll (terasa jauh). */
export function Parallax({ speed, children, className = "" }: { speed: number; children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, speed * 220]);
  return (
    <m.div ref={ref} style={reduce ? undefined : { y }} className={className}>
      {children}
    </m.div>
  );
}

/** Latar hero: bola mood 3D, bergeser paling lambat (lapisan terjauh) dan memudar saat di-scroll. */
