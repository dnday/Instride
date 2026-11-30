/**
 * Karakter mood: tiap nilai punya warna dan bentuk sendiri (1 tetesan, 2 kapsul, 3 bulat, 4 kotak lembut,
 * 5 bunga) dengan wajah bergaris gelap. Bentuk berbeda membantu pengguna buta warna membedakan mood.
 * `active` dipertahankan untuk kompatibilitas; seleksi digambar oleh pembungkus (cincin + centang).
 */
const PETALS = Array.from({ length: 8 }, (_, i) => [16 + 9.5 * Math.cos((i * Math.PI) / 4), 16 + 9.5 * Math.sin((i * Math.PI) / 4)]);

export function MoodFace({ value, className = "h-10 w-10" }: { value: number; active?: boolean; className?: string }) {
  const v = Math.min(5, Math.max(1, Math.round(value)));
  const curve = (v - 3) * 2.4;
  const fill = `rgb(var(--mood-${v}))`;
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <g fill={fill}>
        {v === 1 && <path d="M16 2.5c4.5 0 12.5 17 12.5 21.5 0 4.5-5.6 5.5-12.5 5.5S3.5 28.5 3.5 24C3.5 19.5 11.5 2.5 16 2.5z" />}
        {v === 2 && <rect x="5.5" y="1.5" width="21" height="29" rx="10.5" />}
        {v === 3 && <circle cx="16" cy="16" r="14.5" />}
        {v === 4 && <rect x="1.5" y="3" width="29" height="27" rx="9" />}
        {v === 5 && (
          <>
            {PETALS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.5" />)}
            <circle cx="16" cy="16" r="10" />
          </>
        )}
      </g>
      <g fill="none" stroke="#111" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 1.5)">
        {v === 1 ? (
          <path d="M11.6 12.4l2 2m0-2l-2 2M18.4 12.4l2 2m0-2l-2 2" />
        ) : v === 5 ? (
          <path d="M11.4 14.2q1.2-1.6 2.4 0M18.2 14.2q1.2-1.6 2.4 0" />
        ) : (
          <path d="M12.6 13.4h.01M19.4 13.4h.01" strokeWidth="2.8" />
        )}
        {v === 3 ? (
          <path d="M12.8 19.4h6.4" />
        ) : (
          <path d={`M12.2 ${19.6 - curve / 3} Q16 ${19.6 + curve} 19.8 ${19.6 - curve / 3}`} />
        )}
      </g>
    </svg>
  );
}
