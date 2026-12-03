import Link from "next/link";

import { ExportData } from "@/components/ExportData";
import { Icon, type IconName } from "@/components/Icon";
import { StudentPage } from "@/components/StudentShell";

const HIGHLIGHTS: { icon: IconName; title: string; text: string }[] = [
  { icon: "lock", title: "Hanya dengan persetujuanmu", text: "Mood, jurnal, dan pesan chat adalah data kesehatan, jadi hanya diproses setelah kamu setuju." },
  { icon: "eye", title: "Kampus tidak melihat isimu", text: "Statistik kampus hanya berupa angka agregat. Pesan chat hanya dibaca konselor, dan hanya bila kamu memulai chat." },
  { icon: "shieldCheck", title: "Minimal 10 mahasiswa", text: "Angka dari kurang dari 10 mahasiswa disembunyikan agar tidak ada yang bisa dikenali." },
  { icon: "cross", title: "Hapus kapan saja", text: "Hapus semua catatan atau akunmu dari halaman Profil. Penghapusan permanen." },
];

const SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: "Data yang kami kumpulkan",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Nama dan email untuk akunmu.</li>
        <li>Skor mood harian (1–5) dan isi jurnal yang kamu tulis.</li>
        <li>Hasil analisis sentimen jurnal (positif, netral, atau negatif).</li>
        <li>Bila kamu memakai Chat Konselor: isi pesanmu, nama yang kamu pilih untuk ditampilkan ke konselor, serta waktu persetujuan dan waktu pesan.</li>
      </ul>
    ),
  },
  {
    title: "Mengapa data ini sensitif",
    body: (
      <p>
        Mood dan jurnal menggambarkan kondisi kesehatan mentalmu, sehingga termasuk <strong>data pribadi yang bersifat
        spesifik</strong> (data dan informasi kesehatan) menurut UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi.
        Karena itu kami memprosesnya hanya dengan persetujuan eksplisit yang kamu berikan saat mendaftar.
      </p>
    ),
  },
  {
    title: "Untuk apa data dipakai",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Menampilkan riwayat dan tren mood untukmu sendiri.</li>
        <li>Menganalisis sentimen jurnal dengan model IndoBERT. Hanya teks jurnal yang dikirim ke layanan analisis, tanpa nama atau email.</li>
        <li>Menyusun statistik kampus yang anonim untuk unit konseling.</li>
        <li>Mengirim pesanmu ke konselor kampus bila kamu memulai Chat Konselor.</li>
      </ul>
    ),
  },
  {
    title: "Yang dilihat kampus",
    body: (
      <p>
        Untuk statistik, unit konseling hanya melihat angka agregat per minggu: rata-rata mood, persentase sentimen, dan jumlah mahasiswa
        aktif. Nama, email, dan isi jurnal tidak pernah ditampilkan. Pengecualiannya adalah Chat Konselor: pesan yang kamu kirim sendiri dibaca konselor (lihat bagian di bawah). Minggu atau angka yang berasal dari{" "}
        <strong>kurang dari 10 mahasiswa</strong> disembunyikan agar tidak ada yang bisa dikenali, mengikuti praktik
        penekanan sel kecil pada statistik kesehatan publik. Aturan ini ditegakkan langsung di database.
      </p>
    ),
  },
  {
    title: "Chat Konselor",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Chat hanya berjalan bila kamu memulainya dan menyetujui di layar awal. Konselor tidak bisa menghubungimu lebih dulu.</li>
        <li>Pesan chat adalah data kesehatan, sama seperti mood dan jurnal. Konselor kampus membaca pesanmu secara langsung, bukan sebagai angka agregat. Aturan minimal 10 mahasiswa tidak berlaku untuk chat.</li>
        <li>Konselor hanya melihat nama yang kamu pilih saat memulai (nama samaran atau nama aslimu). Email, profil, mood, dan jurnalmu tidak terlihat oleh konselor.</li>
        <li>Pesan tidak bisa diedit atau dihapus satu per satu. Kamu bisa mengakhiri percakapan kapan saja, tetapi pesannya tetap tersimpan sampai kamu menghapus akunmu; saat itu semua percakapan dan pesanmu ikut terhapus permanen.</li>
        <li>Pesan chat tidak ikut dalam unduhan data (CSV atau JSON) di halaman ini.</li>
        <li>Deteksi kata krisis pada pesan berjalan di perangkatmu dan tidak dikirim ke mana pun.</li>
        <li>Chat bukan layanan darurat. Dalam keadaan darurat, hubungi SEJIWA 119 ext. 8 atau 112.</li>
      </ul>
    ),
  },
  {
    title: "Pihak pemroses data",
    body: (
      <ul className="list-disc space-y-1 pl-5">
        <li>Supabase: penyimpanan database (termasuk pesan chat) dan autentikasi.</li>
        <li>Hugging Face: menjalankan model sentimen, emosi, dan refleksi milik Instride (IndoBERT dan Qwen2.5).</li>
        <li>Google (Gemini API): membuat refleksi singkat setelah kamu menulis jurnal. Pada layanan Gemini tingkat gratis, Google dapat memakai isi permintaan untuk meningkatkan produknya dan peninjau manusia dapat membacanya, karena itu yang dikirim hanya teks yang sudah disamarkan. Refleksi tidak disimpan oleh Instride.</li>
        <li>Sebelum jurnal dikirim ke layanan mana pun di atas, identitas disamarkan di server Instride: nama, email, nomor HP, NIM, tautan, akun media sosial, dan nama orang atau tempat. Jurnal yang berisi ungkapan krisis tidak dikirim untuk refleksi.</li>
        <li>GitHub Pages: hosting halaman aplikasi (tidak menyimpan data jurnal).</li>
        <li>
          Fitur Dikte suara (opsional) memakai pengenalan suara bawaan browser. Di Chrome dan Edge, rekaman suaramu
          diproses oleh layanan pengenalan suara Google atau Microsoft. Jika tidak ingin, cukup ketik jurnalmu.
        </li>
      </ul>
    ),
  },
  {
    title: "Hakmu",
    body: (
      <p>
        Kamu dapat melihat seluruh catatanmu di halaman <Link href="/riwayat" className="font-semibold text-brand-700 underline">Riwayat</Link>,
        mengunduh salinannya (CSV atau JSON) lewat tombol di halaman ini, mengubah nama di <Link href="/profil" className="font-semibold text-brand-700 underline">Profil</Link>, serta
        menghapus semua mood dan jurnal atau menghapus akun beserta seluruh datanya (termasuk pesan chat) kapan saja dari halaman Profil.
        Penghapusan berlaku permanen. Data disimpan sampai kamu menghapusnya.
      </p>
    ),
  },
  {
    title: "Batasan layanan",
    body: (
      <p>
        Instride adalah alat bantu refleksi, bukan alat diagnosis atau pengganti layanan psikolog dan psikiater. Skor
        mood dan sentimen bukan hasil pemeriksaan klinis. Jika kamu dalam kondisi darurat, hubungi layanan di halaman{" "}
        <Link href="/bantuan" className="font-semibold text-brand-700 underline">Bantuan</Link>.
      </p>
    ),
  },
];

// Halaman publik: ditautkan dari formulir pendaftaran sebelum akun dibuat
export default function PrivasiPage() {
  return (
    <div className="relative isolate overflow-hidden">
    <StudentPage title="Kebijakan Privasi" intro="Apa saja yang kami simpan, siapa yang bisa melihatnya, dan hakmu atas datamu.">
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2" aria-label="Ringkasan privasi">
        {HIGHLIGHTS.map((h) => (
          <li key={h.title} className="card flex gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <Icon name={h.icon} className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-ink">{h.title}</h2>
              <p className="mt-1 text-sm text-muted">{h.text}</p>
            </div>
          </li>
        ))}
      </ul>

      <ExportData />

      <section aria-labelledby="detail-privasi" className="space-y-3">
        <h2 id="detail-privasi" className="type-h3">Selengkapnya</h2>
        <div className="space-y-3">
          {SECTIONS.map((s, i) => (
            <details key={s.title} open={i === 0} className="group card p-0">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-5 py-3 font-semibold text-ink [&::-webkit-details-marker]:hidden">
                {s.title}
                <Icon name="chevronRight" className="h-5 w-5 shrink-0 text-muted transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none" />
              </summary>
              <div className="border-t border-brand-100 px-5 py-4 text-ink leading-relaxed">{s.body}</div>
            </details>
          ))}
        </div>
      </section>
    </StudentPage>
    </div>
  );
}
