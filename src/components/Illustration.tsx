import { MOOD_COLORS } from "@/lib/mood";

export type IllustrationName = "empty-journal" | "empty-filter" | "empty-summary" | "header-calm" | "auth-hero";

/**
 * Ilustrasi SVG vektor ringan untuk empty state dan header halaman.
 * Memakai palet token CSS Instride dan aksen hangat dari MOOD_COLORS agar serasi dengan WarmGlow.
 */
export function Illustration({
  name,
  className = "mx-auto h-28 w-40",
}: {
  name: IllustrationName;
  className?: string;
}) {
  if (name === "empty-journal") {
    return (
      <svg viewBox="0 0 180 120" aria-hidden="true" className={className} fill="none">
        <ellipse cx="90" cy="96" rx="64" ry="12" fill="rgb(var(--brand-50))" />
        <path
          d="M44 36c0-4 3-7 7-7h34c3 0 5 2 5 5v54c-7-4-17-4-24 0H51c-4 0-7-3-7-7V36Z"
          fill="rgb(var(--surface-raised))"
          stroke="rgb(var(--brand-700))"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path
          d="M136 36c0-4-3-7-7-7H95c-3 0-5 2-5 5v54c7-4 17-4 24 0h15c4 0 7-3 7-7V36Z"
          fill="rgb(var(--surface-raised))"
          stroke="rgb(var(--brand-700))"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <path d="M56 46h22M56 56h18M104 46h20M104 56h14" stroke="rgb(var(--brand-100))" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="132" cy="28" r="10" fill={MOOD_COLORS[3].tint} />
        <path d="M128 32c0-5 3-8 9-9-1 6-4 9-9 9Z" fill={MOOD_COLORS[4].fill} />
      </svg>
    );
  }

  if (name === "empty-filter") {
    return (
      <svg viewBox="0 0 180 120" aria-hidden="true" className={className} fill="none">
        <ellipse cx="90" cy="96" rx="60" ry="11" fill="rgb(var(--brand-50))" />
        <rect
          x="48"
          y="28"
          width="68"
          height="56"
          rx="12"
          fill="rgb(var(--surface-raised))"
          stroke="rgb(var(--brand-700))"
          strokeWidth="1.8"
        />
        <path d="M62 44h40M62 56h28M62 68h20" stroke="rgb(var(--brand-100))" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="116" cy="70" r="16" fill={MOOD_COLORS[2].tint} stroke="rgb(var(--brand-700))" strokeWidth="1.8" />
        <path d="m128 82 10 10" stroke="rgb(var(--brand-700))" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }

  if (name === "empty-summary") {
    return (
      <svg viewBox="0 0 180 120" aria-hidden="true" className={className} fill="none">
        <ellipse cx="90" cy="96" rx="64" ry="12" fill="rgb(var(--brand-50))" />
        <circle cx="90" cy="58" r="24" fill={MOOD_COLORS[3].tint} />
        <circle cx="90" cy="58" r="14" fill={MOOD_COLORS[2].tint} />
        <path
          d="M34 78c18-10 36-10 56 0s38 10 56 0"
          stroke="rgb(var(--brand-700))"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M48 88c14-6 28-6 42 0s28 6 42 0"
          stroke="rgb(var(--brand-500))"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  if (name === "auth-hero") {
    // Panel gelap (bg-band) di halaman masuk/daftar: garis terang, mood sebagai bulatan warna
    return (
      <svg viewBox="0 0 280 180" aria-hidden="true" className={className} fill="none">
        <ellipse cx="140" cy="156" rx="104" ry="14" fill="rgb(255 255 255 / 0.06)" />
        <rect x="64" y="26" width="152" height="118" rx="18" fill="rgb(255 255 255 / 0.08)" stroke="rgb(255 255 255 / 0.55)" strokeWidth="1.8" />
        <path d="M84 56h64M84 72h96M84 88h72" stroke="rgb(255 255 255 / 0.35)" strokeWidth="3" strokeLinecap="round" />
        <path d="M84 118c16-14 28-14 44 0s30 14 46 0 22-8 22-8" stroke="rgb(255 255 255 / 0.7)" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="196" cy="52" r="14" fill={MOOD_COLORS[5].fill} />
        <circle cx="52" cy="104" r="11" fill={MOOD_COLORS[2].fill} />
        <circle cx="232" cy="118" r="9" fill={MOOD_COLORS[4].fill} />
        <circle cx="40" cy="48" r="6" fill={MOOD_COLORS[3].fill} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 220 64" aria-hidden="true" className={className} fill="none">
      <circle cx="32" cy="32" r="20" fill={MOOD_COLORS[2].tint} />
      <circle cx="56" cy="36" r="14" fill="rgb(var(--brand-100))" />
      <path
        d="M16 42c24-16 48-16 72 0s48 16 72 0 34-10 44-4"
        stroke="rgb(var(--brand-700))"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M84 28c0-6 4-10 12-11-1 7-5 11-12 11Z"
        fill="rgb(var(--brand-500))"
      />
    </svg>
  );
}
