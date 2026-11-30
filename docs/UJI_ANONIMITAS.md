# Laporan Uji Anonimitas Data Agregat (#43)

Tujuan pengujian ini memastikan Campus Dashboard tidak bisa dipakai untuk menebak kondisi mahasiswa tertentu. Dasar aturannya ada di [PRIVASI_DAN_DASAR_KLINIS.md](../PRIVASI_DAN_DASAR_KLINIS.md).

## Cara menjalankan

```
npx vitest run tests/database.test.mjs tests/rls_policies.test.mjs tests/counselor_chat.test.mjs
```

Semua migration dijalankan di PostgreSQL in-memory (PGlite), lalu setiap skenario diuji sebagai role yang berbeda.

## Hasil

| No | Skenario | Hasil yang diharapkan | Test | Status |
|---|---|---|---|---|
| 1 | Minggu dengan 10 mahasiswa aktif | Statistik tampil | `k-anonymity (k = 10)` | Lulus |
| 2 | Minggu dengan 9 mahasiswa aktif | Statistik disembunyikan | `9 mahasiswa aktif belum cukup` | Lulus |
| 3 | Kolom hasil statistik kampus | Tidak ada user_id, nama, email, atau isi jurnal | `tidak memuat kolom identitas` | Lulus |
| 4 | Mahasiswa dan anon membuka statistik kampus | Kosong atau ditolak | `TC-RBAC-003/004` | Lulus |
| 5 | Konselor membaca mood atau jurnal langsung | 0 baris | `R10.2` | Lulus |
| 6 | Konselor membaca profil mahasiswa | 0 baris | `RLS users ... hanya profil sendiri` | Lulus |
| 7 | Konselor memulai chat ke mahasiswa tertentu | Ditolak | `konselor tidak bisa memulai percakapan` | Lulus |
| 8 | Konselor melihat identitas di chat | Hanya nama samaran pilihan mahasiswa | `konselor hanya melihat nama samaran` | Lulus |

## Uji di produksi

Permintaan langsung ke REST API Supabase produksi memakai anon key tanpa login. Hasilnya `campus_wellbeing_stats` ditolak (401) dan tabel `journals` mengembalikan `[]`. Bukti tangkapan layarnya ada di worksheet Modul 11 bagian Security.

## Batasan

- Ambang k = 10 berlaku per minggu. Selisih antar minggu yang berurutan masih bisa memberi petunjuk kecil bila jumlah mahasiswa aktif hampir sama. Dengan k = 10, perubahan satu orang tetap tersamar di antara sembilan orang lain.
