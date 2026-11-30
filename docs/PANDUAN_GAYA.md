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
| `--brand-900` | `bg-brand-900`, `text-brand-900` | `31 78 75` | `#1F4E4B` | Teks di atas tint, fokus |
| `--on-brand` | `text-on-brand` | `255 255 255` | `#FFFFFF` | Teks di atas tombol `bg-brand-700` dan `bg-negative` |
| `--band` | `bg-band` | `31 78 75` | `#1F4E4B` | Latar pita gelap privasi (tetap gelap di kedua tema) |

### Palet Gelap

Mode gelap didefinisikan di `src/app/globals.css` melalui tiga lapis selektor agar preferensi sistem dan pilihan manual sama-sama bekerja dengan prioritas pilihan manual:
1. `@media (prefers-color-scheme: dark)` yang dibatasi ke `:root:not([data-theme="light"])`
2. `:root[data-theme="dark"]`

Skala `brand-50`–`brand-900` dibalik di mode gelap agar `text-brand-700` dan `text-brand-900` tetap lolos kontras WCAG AA (`>= 4.5:1`) di atas permukaan gelap, sementara `--on-brand` beralih ke gelap (`15 22 22`) dan `--band` tetap gelap (`21 52 50`). Properti `color-scheme` ikut diatur di `:root` agar kontrol bawaan browser (scrollbar, input) menyesuaikan tema.

| Token CSS | Nilai RGB Gelap | Hex Referensi | Pemakaian |
| :--- | :--- | :--- | :--- |
| `--surface` | `15 22 22` | `#0F1616` | Latar halaman utama |
| `--surface-raised` | `24 34 34` | `#182222` | Latar kartu, input, navbar, tooltip grafik |
| `--ink` | `234 240 239` | `#EAF0EF` | Teks utama dan angka |
| `--muted` | `160 174 171` | `#A0AEAB` | Teks sekunder, label, placeholder |
| `--neutral` | `122 136 133` | `#7A8885` | Batang sentimen netral, scrollbar |
| `--negative` | `232 131 104` | `#E88368` | Sentimen negatif, pesan error, peringatan krisis |
| `--negative-tint` | `58 28 23` | `#3A1C17` | Latar status error, peringatan krisis, dikte suara |
| `--brand-50` | `25 45 44` | `#192D2C` | Latar chip, pill aktif |
| `--brand-100` | `37 65 63` | `#25413F` | Garis tepi kartu, pembatas, grid grafik, seleksi teks |
| `--brand-200` | `48 84 81` | `#305451` | Hover tombol sekunder |
| `--brand-500` | `79 167 161` | `#4FA7A1` | Aksen dekoratif |
| `--brand-700` | `91 181 175` | `#5BB5AF` | Tombol utama, tautan, garis grafik |
| `--brand-900` | `207 233 230` | `#CFE9E6` | Teks di atas tint, logo, outline `:focus-visible` |
| `--on-brand` | `15 22 22` | `#0F1616` | Teks di atas tombol `bg-brand-700` dan `bg-negative` |
| `--band` | `21 52 50` | `#153432` | Latar pita gelap privasi |

### Pengaturan Tema & Anti-Kedip

- Pilihan tema (`Terang`, `Gelap`, `Ikut sistem`) tersedia di halaman Profil (`src/app/(mahasiswa)/profil/page.tsx`) dan dikelola lewat `src/lib/theme.ts`.
- Pilihan disimpan di `localStorage` (`instride-theme`) dalam blok `try/catch` (aman di private window) dan diterapkan lewat atribut `data-theme` pada `<html>`.
- Untuk mencegah kedip tema saat halaman statis dimuat, `src/app/layout.tsx` menjalankan skrip inline `THEME_INIT_SCRIPT` dengan strategi `beforeInteractive` agar `data-theme` terpasang sebelum paint pertama.

### Palet Mood (1–5)

Didefinisikan di `:root` (`--mood-1` s.d. `--mood-5` dan `--mood-*-tint`) serta di `src/lib/mood.ts`. Teks di atas warna mood selalu memakai `ink`, bukan putih.

### Pengecualian Nilai Warna Statis

Beberapa berkas sengaja mempertahankan literal hex/numerik karena kebutuhan runtime:
- `src/components/GoogleSignInButton.tsx`: warna logo resmi Google (`#FFC107`, `#FF3D00`, `#4CAF50`, `#1976D2`) mengikuti pedoman merek Google.
- `src/lib/mood.ts` & `src/components/MoodOrbs.tsx`: Three.js (`MeshPhysicalMaterial`, `HemisphereLight`) dan interpolasi `boxShadow` Framer Motion memerlukan nilai warna terselesaikan, bukan CSS `var()`.
- `src/app/layout.tsx`: `viewport.themeColor` (`#2A7470`) pada metadata statis Next.js memerlukan literal warna CSS.
- `public/manifest.webmanifest` & `public/offline.html`: manifest PWA (`theme_color` `#2A7470`, `background_color` `#F8FAFA`) dan halaman fallback offline statis memerlukan literal warna karena berjalan di luar bundle CSS Tailwind.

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
- Nilai warna hex/rgb atau utilitas warna statis (`bg-white`, `text-red-600`, `bg-gray-50`, `bg-orange-50`) di komponen/halaman baru; gunakan token semantik Tailwind (`bg-surface-raised`, `text-on-brand`, `text-negative`, `bg-negative-tint`, `border-brand-100`) atau `rgb(var(--...))` agar mode terang dan gelap otomatis selaras.
- Emoji sebagai ikon navigasi, status, atau tombol.
- Tata letak kartu seragam berulang tanpa hierarki visual yang jelas (gunakan `.card` dan `.card-raised` sesuai tingkat kepentingan).

## 6. Skeleton Loading

- Gunakan komponen bersama `src/components/Skeleton.tsx` (`Skeleton`, `DashboardSkeleton`, `SummarySkeleton`, `HistorySkeleton`, `CampusSkeleton`, `ProfileSkeleton`) — dilarang menyalin markup skeleton di tiap halaman.
- Bentuk dan tinggi skeleton harus menyerupai konten aslinya untuk mencegah lompatan tata letak saat data masuk.
- Warna memakai token semantik (`bg-brand-100/60`) agar terbaca di mode terang maupun gelap.
- Animasi kedip (`animate-pulse`) wajib dimatikan saat `prefers-reduced-motion: reduce` (`motion-reduce:animate-none`).

## 7. Empty State

- Setiap daftar, grafik, atau ringkasan yang dapat kosong wajib menampilkan empty state dengan tiga unsur:
  1. Ilustrasi dari `src/components/Illustration.tsx`
  2. Satu kalimat penjelas yang tenang, tidak menghakimi, dan berbahasa Indonesia
  3. Satu tombol atau tautan aksi yang jelas (mis. menulis catatan, menghapus filter, atau memuat ulang data)

## 8. Toast & Feedback Aksi

- Gunakan mekanisme toast seragam dari `src/components/Toast.tsx` (`toast.success`, `toast.error`, dengan `<Toaster />` di `src/app/layout.tsx`).
- Atribut aksesibilitas wajib:
  - Toast sukses: `role="status"` dan `aria-live="polite"`, boleh auto-dismiss (~4,5 detik), dan tetap dapat ditutup manual.
  - Toast error: `role="alert"` dan `aria-live="assertive"`, **dilarang** auto-dismiss agar pesan dapat dibaca hingga selesai.
- Pesan error harus dapat ditindaklanjuti (jelaskan apa yang gagal dan langkah berikutnya), bukan pesan generik.
- Posisi toast di layar ponsel (`bottom-20`) berada di atas bilah navigasi bawah agar tidak menutupi tombol navigasi.
- Setiap aksi yang memanggil Supabase wajib memiliki state loading (tombol nonaktif dengan kontras terjaga + label proses), feedback sukses, dan feedback gagal.

## 9. Animasi & Micro-interaction

- Gunakan token CSS di `src/app/globals.css` (`--ease-out`, `--ease-in-out`, `--ease-exit`, `--dur-press`, `--dur-state`, `--dur-enter`, `--dur-focal`) dan helper di `src/components/Motion.tsx` (`PageEnter`, `pressMotion`, `springSoft`, `enterEase`).
- Hormati `prefers-reduced-motion`: gerak spasial hanya aktif saat `no-preference`, sedangkan saat `reduce` tetap ada transisi `opacity` (diatur lewat `MotionConfig reducedMotion="user"` dan `globals.css`).
- Micro-interaction tekan tombol memakai skala `0.96` dengan durasi `150ms` (`--dur-press`) dan `transition` agar dapat berbalik halus; tombol nonaktif tidak mengecil.
- Batasi satu momen gerak fokus per halaman; jangan menganimasikan elemen yang sering berubah isinya.

## 10. PWA & Pengingat Harian

- **Manifest & Ikon**: Didefinisikan di `public/manifest.webmanifest` (memakai path relatif `./` dan `icons/...` agar `start_url`, `scope`, dan ikon tetap valid baik di lokal `/` maupun di GitHub Pages `/Instride/app/`) dan ditautkan dari `src/app/layout.tsx` dengan `NEXT_PUBLIC_BASE_PATH`. Ikon berada di `public/icons/` (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png` dengan safe area maskable, serta `icon.svg` dan `icon-maskable.svg`).
- **Service Worker**: `public/sw.js` didaftarkan oleh `src/components/PwaManager.tsx` dengan scope `${base}/`. Strategi cache menggunakan *network-first* untuk navigasi HTML dengan fallback ke `public/offline.html`, serta *stale-while-revalidate* untuk aset statis ter-hash dan ikon.
- **Batasan Pengingat Harian (Client-Side Only)**:
  - Karena aplikasi menggunakan *static export* tanpa backend push (tidak ada server Web Push + kunci VAPID), pengingat harian di `src/lib/reminder.ts` berjalan murni di sisi klien (`setInterval` + pengecekan saat tab aktif).
  - Pengingat **hanya muncul selama browser masih berjalan** dan tab/service worker belum dimatikan oleh OS. Jika browser ditutup penuh atau ponsel terkunci lama, notifikasi tidak akan berbunyi.
  - Di **iOS Safari**, notifikasi web hanya didukung jika aplikasi dipasang ke Home Screen (*Add to Home Screen*, iOS 16.4+), bukan di tab Safari biasa.
  - Untuk pengingat latar belakang yang andal saat aplikasi ditutup, diperlukan server push + kunci VAPID di luar static export.
