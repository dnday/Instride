/**
 * Karakter mood: tiap nilai punya warna dan bentuk sendiri (1 tetesan, 2 kapsul, 3 bulat, 4 kotak lembut,
 * 5 bunga) dengan ekspresi wajah yang naik bertahap. Bentuk berbeda membantu pengguna buta warna membedakan mood.
 * Detail kecil (kilau mata, pipi) memang hilang di ukuran sangat kecil; siluet dan mulut tetap terbaca.
 * `active` dipertahankan untuk kompatibilitas; seleksi digambar oleh pembungkus (cincin + centang).
 */
const PETALS = Array.from({ length: 8 }, (_, i) => [16 + 9.6 * Math.cos((i * Math.PI) / 4), 16 + 9.6 * Math.sin((i * Math.PI) / 4)]);
const INK = "#141414";
const CHEEK = "#FF8FA3";

function Body({ v }: { v: number }) {
  const fill = `rgb(var(--mood-${v}))`;
  switch (v) {
    case 1:
      return <path fill={fill} d="M16 2c4.8 0 13 16.6 13 21.6 0 5-6 6.4-13 6.4S3 28.6 3 23.6C3 18.6 11.2 2 16 2z" />;
    case 2:
      return <rect fill={fill} x="5" y="1.5" width="22" height="29" rx="11" />;
    case 3:
      return <circle fill={fill} cx="16" cy="16" r="14.5" />;
    case 4:
      return <rect fill={fill} x="1.5" y="2.5" width="29" height="27" rx="9.5" />;
    default:
      return (
        <g fill={fill}>
          {PETALS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.6" />)}
          <circle cx="16" cy="16" r="10.2" />
        </g>
      );
  }
}

/** Mata bulat dengan kilau kecil agar terlihat hidup */
function Eye({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <ellipse cx={x} cy={y} rx="1.55" ry="1.95" fill={INK} />
      <circle cx={x + 0.55} cy={y - 0.7} r="0.55" fill="#fff" />
    </g>
  );
}

function Face({ v }: { v: number }) {
  const line = { fill: "none", stroke: INK, strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  switch (v) {
    case 1:
      return (
        <g transform="translate(0 2.2)">
          <path {...line} d="M10.6 12.2l3-1.3M21.4 12.2l-3-1.3" />
          <Eye x={12.2} y={14.8} />
          <Eye x={19.8} y={14.8} />
          <path fill="#9BD0FF" d="M21.3 17.2c.8 1.2 1.3 2 1.3 2.6a1.3 1.3 0 0 1-2.6 0c0-.6.5-1.4 1.3-2.6z" />
          <path {...line} d="M12.6 21.4q3.4-3 6.8 0" />
        </g>
      );
    case 2:
      return (
        <g>
          <path {...line} strokeWidth={1.5} d="M10.8 11.4l2.6-.8M21.2 11.4l-2.6-.8" />
          <Eye x={12.4} y={14.6} />
          <Eye x={19.6} y={14.6} />
          <path {...line} d="M13.2 21.2q2.8-1.9 5.6 0" />
        </g>
      );
    case 3:
      return (
        <g>
          <Eye x={12} y={14.4} />
          <Eye x={20} y={14.4} />
          <path {...line} d="M13 20.4h6" />
        </g>
      );
    case 4:
      return (
        <g>
          <ellipse cx="9" cy="18.6" rx="2" ry="1.2" fill={CHEEK} opacity="0.7" />
          <ellipse cx="23" cy="18.6" rx="2" ry="1.2" fill={CHEEK} opacity="0.7" />
          <Eye x={12} y={14.2} />
          <Eye x={20} y={14.2} />
          <path {...line} d="M12.6 19q3.4 3.4 6.8 0" />
        </g>
      );
    default:
      return (
        <g>
          <ellipse cx="9.6" cy="18" rx="2" ry="1.2" fill={CHEEK} opacity="0.75" />
          <ellipse cx="22.4" cy="18" rx="2" ry="1.2" fill={CHEEK} opacity="0.75" />
          <path {...line} d="M10.4 14.6q1.7-2.4 3.4 0M18.2 14.6q1.7-2.4 3.4 0" />
          <path fill={INK} d="M12 18h8q0 4.8-4 4.8T12 18z" />
          <path fill="#FF6B7A" d="M13.9 21.4q2.1-1.5 4.2 0q-1 1.3-2.1 1.3t-2.1-1.3z" />
        </g>
      );
  }
}

export function MoodFace({ value, className = "h-10 w-10" }: { value: number; active?: boolean; className?: string }) {
  const v = Math.min(5, Math.max(1, Math.round(value)));
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
      <Body v={v} />
      {/* Kilau lembut di kiri atas tubuh */}
      <ellipse cx={v === 1 ? 13 : 10} cy={v === 1 ? 10 : 8.4} rx="3" ry="1.6" fill="#fff" opacity="0.3"
        transform={`rotate(-35 ${v === 1 ? 13 : 10} ${v === 1 ? 10 : 8.4})`} />
      <Face v={v} />
    </svg>
  );
}
