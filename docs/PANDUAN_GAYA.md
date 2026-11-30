# Panduan Gaya Visual Instride

Acuan desain antarmuka Instride agar seluruh halaman memakai palet, tipografi, ikon, dan ilustrasi yang seragam serta siap mendukung tema gelap.

## 1. Palet Warna

Seluruh warna utama didefinisikan sebagai kanal RGB di `:root` pada `src/app/globals.css` dan dipetakan ke utilitas Tailwind di `tailwind.config.ts` dengan format `rgb(var(--token) / <alpha-value>)` agar modifier opasitas (`/95`, `/60`, `/10`) tetap berfungsi.

| Token CSS | Utilitas Tailwind | Nilai RGB | Hex Referensi | Pemakaian |
| :--- | :--- | :--- | :--- | :--- |
| `--surface` | `bg-surface` | `248 250 250` | `#F8FAFA` | Latar halaman utama |
| `--surface-raised` | `bg-surface-raised` | `255 255 255` | `#FFFFFF` | Latar kartu, input, navbar |
| `--ink` | `text-ink` | `31 42 43` | `#1F2A2B` | Teks utama dan angka |
| `--muted` | `text-muted` | `86 98 95` | `#56625F` | Teks sekunder, label, placeholder |
| `--neutral` | `bg-neutral` | `154 165 162` | `#9AA5A2` | Batang sentimen netral, scrollbar |
| `--negative` | `text-negative`, `bg-negative` | `180 83 58` | `#B4533A` | Sentimen negatif, peringatan krisis |
| `--negative-tint` | `bg-negative-tint` | `246 222 214` | `#F6DED6` | Latar status aktif dikte suara |
| `--brand-50` | `bg-brand-50` | `230 242 241` | `#E6F2F1` | Latar chip, pill aktif, grid grafik |
| `--brand-100` | `border-brand-100`, `bg-brand-100` | `207 233 230` | `#CFE9E6` | Garis tepi kartu, pembatas, seleksi teks |
| `--brand-200` | `bg-brand-200` | `185 227 222` | `#B9E3DE` | Hover tombol sekunder |
| `--brand-500` | `bg-brand`, `bg-brand-500` | `79 167 161` | `#4FA7A1` | Aksen dekoratif (bukan latar teks putih) |
| `--brand-700` | `bg-brand-700`, `text-brand-700` | `42 116 112` | `#2A7470` | Tombol utama, tautan, aksen kontras AA |
| `--brand-900` | `bg-brand-900`, `text-brand-900` | `31 78 75` | `#1F4E4B` | Teks di atas tint, pita gelap privasi, fokus |

### Palet Mood (1–5)

Didefinisikan di `:root` (`--mood-1` s.d. `--mood-5` dan `--mood-*-tint`) serta di `src/lib/mood.ts`. Teks di atas warna mood selalu memakai `ink`, bukan putih.

### Pengecualian Nilai Warna Statis

Beberapa berkas sengaja mempertahankan literal hex/numerik karena kebutuhan runtime:
- `src/components/GoogleSignInButton.tsx`: warna logo resmi Google (`#FFC107`, `#FF3D00`, `#4CAF50`, `#1976D2`) mengikuti pedoman merek Google.
- `src/lib/mood.ts` & `src/components/MoodOrbs.tsx`: Three.js (`MeshPhysicalMaterial`, `HemisphereLight`) dan interpolasi `boxShadow` Framer Motion memerlukan nilai warna terselesaikan, bukan CSS `var()`.
- `src/app/layout.tsx`: `viewport.themeColor` (`#2A7470`) pada metadata statis Next.js memerlukan literal warna CSS.

## 2. Tipografi

Font dimuat di `src/app/layout.tsx`: `Geist` (`--font-geist-sans`) untuk antarmuka dan teks tubuh, serta `Fraunces` (`--font-serif`) untuk judul yang hangat dan mudah dipindai.

| Peran | Token / Kelas | Ukuran | Line-height | Weight | Font |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Display / Hero | `.type-display` / `--text-display` | `clamp(2.25rem, 4vw, 3rem)` | `1.12` | `600` | `Fraunces` |
| Judul Halaman | `.type-h1` / `--text-h1` | `1.875rem` (`30px`) | `1.2` | `600` | `Fraunces` |
| Judul Bagian / Kartu | `.type-h2` / `--text-h2` | `1.5rem` (`24px`) | `1.28` | `600` | `Fraunces` |
| Subjudul | `.type-h3` / `--text-h3` | `1.125rem` (`18px`) | `1.35` | `600` | `Geist` |
| Lead / Pengantar | `.type-lead` / `--text-lead` | `1.125rem` (`18px`) | `1.6` | `400` | `Geist` |
| Teks Tubuh | `--text-body` | `1rem` (`16px`) | `1.6` | `400` | `Geist` |
| Sekunder | `--text-sm` | `0.875rem` (`14px`) | `1.5` | `400–600` | `Geist` |
| Label | `.label` / `--text-label` | `0.75rem` (`12px`) | `1.4` | `600` | `Geist` (uppercase) |

Angka metrik, tanggal kalender, dan penghitung wajib memakai kelas `.tnum` (`font-variant-numeric: tabular-nums`).

## 3. Aturan Ikon

- Semua ikon antarmuka berasal dari `src/components/Icon.tsx` (`<Icon name="..." />`).
- Grid seragam `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `strokeLinecap="round"`, `strokeLinejoin="round"`, dan `strokeWidth="1.8"` (kecuali penekanan aktif tertentu seperti tab ponsel aktif).
- Ukuran standar: `h-4 w-4` (inline/keterangan), `h-5 w-5` (tombol/navigasi), `h-6 w-6` s.d. `h-7 w-7` (ikon fitur/kartu).
- Dilarang menulis `<svg>` ikon satu-kali di dalam halaman atau memakai emoji sebagai ikon antarmuka.

## 4. Aturan Ilustrasi

- Ilustrasi empty state dan aksen header memakai komponen `src/components/Illustration.tsx` (`empty-journal`, `empty-filter`, `empty-summary`, `header-calm`).
- Menggunakan SVG vektor ringan dengan token palet Instride dan aksen hangat dari `MOOD_COLORS`, selaras dengan `WarmGlow`.
- Tidak menambahkan aset gambar biner besar atau dependensi pustaka ilustrasi eksternal.

## 5. Yang Dihindari

- Gradien ungu/neon generik atau warna di luar palet tenang Instride.
- Nilai warna hex/rgb hardcode di komponen/halaman baru; gunakan token Tailwind atau `rgb(var(--...))`.
- Emoji sebagai ikon navigasi, status, atau tombol.
- Tata letak kartu seragam berulang tanpa hierarki visual yang jelas (gunakan `.card` dan `.card-raised` sesuai tingkat kepentingan).
