// Satu set ikon garis (grid 24x24, stroke 1.8, currentColor) agar semua ikon satu gaya.
const PATHS = {
  flame: "M12 22c4 0 7-2.7 7-6.8 0-3.4-2.2-5.7-4-7.7-.5 1.7-1.6 3-3 3.5.3-2.8-.6-5.6-3-8C9 6 5 9.6 5 15.2 5 19.3 8 22 12 22Zm0 0c-1.7 0-3-1.2-3-3 0-1.6 1.2-2.7 3-4.5 1.8 1.8 3 2.9 3 4.5 0 1.8-1.3 3-3 3Z",
  calendar: "M7 3v3m10-3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Zm3 8h2m4 0h2m-8 4h2",
  pen: "M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z",
  sun: "M12 4V2m0 20v-2m8-8h2M2 12h2m13.7-5.7 1.4-1.4M4.9 19.1l1.4-1.4m0-11.4L4.9 4.9m14.2 14.2-1.4-1.4M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  trendUp: "M3 17l6-6 4 4 8-8m0 0h-6m6 0v6",
  trendDown: "M3 7l6 6 4-4 8 8m0 0h-6m6 0v-6",
  chart: "M4 19V5m0 14h16M8 15l3-4 3 2 4-6",
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z",
  book: "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14Zm0 0A2.5 2.5 0 0 0 6.5 22H20v-5",
  lock: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1Z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  cross: "M6 6l12 12M18 6 6 18",
  checkCircle: "M8.5 12.5l2.5 2.5 5-5.5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  mic: "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Zm-7 8a7 7 0 0 0 14 0M12 18v3",
  notes: "M4 6h16M4 11h16M4 16h8m6.5-1.5a1.6 1.6 0 0 1 2.3 2.3L16 21.6l-3 .7.7-3 4.8-4.8Z",
  leaf: "M5 19c0-8 5-13 15-14-1 10-6 15-14 15H5v-1Zm0 0 9-9",
  moon: "M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z",
  arrowRight: "M5 12h14m-6-6 6 6-6 6",
  chevronLeft: "m15 6-6 6 6 6",
  chevronRight: "m9 6 6 6-6 6",
  lifebuoy: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-2.8-6.8L5.6 5.6m8.8 3.6 3.6-3.6m-3.6 9.2 3.6 3.6m-9.2-3.6-3.6 3.6",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 9a7 7 0 0 1 14 0",
  sparkle: "M12 3l1.8 4.9L19 10l-5.2 2.1L12 17l-1.8-4.9L5 10l5.2-2.1L12 3Zm7 13 .8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16Z",
  history: "M12 8v4l3 2M3.05 11a9 9 0 1 1 .5 4M3 4v5h5",
  heart: "M12 21s-7-4.5-9.5-9A5.5 5.5 0 0 1 12 6a5.5 5.5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9Z",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z",
  alert: "M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z",
  campus: "M3 10 12 4l9 6M5 10v9h14v-9M9 19v-5h6v5",
  shield: "M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Z",
  shieldCheck: "M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6l-7-3Zm-3 9 2 2 4-4",
  eye: "M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  hand: "M8 13V5.5a1.5 1.5 0 0 1 3 0V12m0-1V4.5a1.5 1.5 0 0 1 3 0V12m0-6.5a1.5 1.5 0 0 1 3 0V13a7 7 0 0 1-12.4 4.4L3 14.6a1.6 1.6 0 0 1 2.4-2L8 15",
  ear: "M3 14v-2a9 9 0 0 1 18 0v2M3 14h3v6H4a1 1 0 0 1-1-1v-5Zm18 0h-3v6h2a1 1 0 0 0 1-1v-5Z",
  scent: "M12 3c-2 3-3 6-3 9a3 3 0 0 0 6 0c0-3-1-6-3-9Zm-5 16c1.5 1.3 3.2 2 5 2s3.5-.7 5-2",
  taste: "M4 11h16a8 8 0 0 1-16 0Zm4-4c0-1 1-2 2-2m2 2c0-1 1-2 2-2",
  bell: "M15 17h5l-1.4-1.4A2 2 0 0 1 18 14.2V11a6 6 0 1 0-12 0v3.2a2 2 0 0 1-.6 1.4L4 17h5m6 0a3 3 0 1 1-6 0",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({
  name,
  className = "h-5 w-5",
  strokeWidth = 1.8,
}: {
  name: IconName;
  className?: string;
  strokeWidth?: number;
}) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Judul kartu dengan ikon bertint. */
export function CardTitle({ icon, id, children }: { icon: IconName; id?: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className="flex items-center gap-2.5 font-semibold text-ink">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
        <Icon name={icon} className="h-[18px] w-[18px]" />
      </span>
      {children}
    </h2>
  );
}
