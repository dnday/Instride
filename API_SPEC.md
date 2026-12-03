# Instride API Specification

Dokumen ini mendefinisikan rancangan endpoint API untuk aplikasi Instride berdasarkan functional requirements dan pembagian tugas pengembangan.

---

## 1. Authentication

Authentication digunakan untuk menangani proses registrasi dan login pengguna.

Role yang digunakan dalam sistem:
- `mahasiswa`
- `konselor`

Implementasi authentication direncanakan menggunakan Supabase Auth.

### 1.1 Register

**Endpoint**

`POST /api/auth/register`

**Description**

Mendaftarkan pengguna baru ke dalam sistem.

**Request Body**

```json
{
  "name": "Nama Mahasiswa",
  "email": "mahasiswa@example.com",
  "password": "password123"
}
```

**Validation**
- `name` wajib diisi.
- `email` wajib diisi.
- `email` harus memiliki format email yang valid.
- `password` wajib diisi.

---

### 1.2 Login

**Endpoint**

`POST /api/auth/login`

**Description**

Melakukan login pengguna ke dalam sistem.

**Request Body**

```json
{
  "email": "mahasiswa@example.com",
  "password": "password123"
}
```

**Validation**
- `email` wajib diisi.
- `email` harus memiliki format email yang valid.
- `password` wajib diisi.

---

## 2. Mood Tracker

Mood Tracker digunakan untuk mencatat mood mahasiswa.

### 2.1 Create Mood

**Endpoint**

`POST /api/moods`

**Description**

Menyimpan data mood mahasiswa.

**Request Body**

```json
{
  "mood": 4
}
```

**Validation**
- `mood` wajib diisi.
- Nilai `mood` harus berada pada rentang `1–5`.

---

### 2.2 Get Mood

**Endpoint**

`GET /api/moods`

**Description**

Mengambil data mood mahasiswa.

---

### 2.3 Save Daily Entry (mood + jurnal)

**Endpoint**

`POST /rest/v1/rpc/save_daily_entry` (Supabase RPC, dipanggil lewat `supabase.rpc("save_daily_entry", ...)`)

**Description**

Menyimpan mood dan jurnal opsional milik pengguna yang sedang login dalam satu transaksi. Hanya role `mahasiswa` yang bisa menyimpan (RLS).

**Request Body**

```json
{
  "p_mood": 4,
  "p_content": "Hari ini saya merasa cukup baik."
}
```

`p_content` boleh `null` atau dihilangkan bila hanya menyimpan mood.

**Response**

```json
{ "mood_id": 12, "journal_id": 7 }
```

`journal_id` bernilai `null` bila jurnal tidak diisi.

**Errors**

| SQLSTATE | Kondisi |
|---|---|
| `28000` | Tidak ada sesi login |
| `22023` | `p_mood` kosong atau di luar 1–5 |
| `23514` | `p_content` lebih dari 5000 karakter |
| `42501` | Role bukan mahasiswa (ditolak RLS) |

---

## 3. Journal

Journal digunakan untuk menyimpan catatan harian mahasiswa.

### 3.1 Create Journal

**Endpoint**

`POST /api/journals`

**Description**

Menyimpan journal mahasiswa.

**Request Body**

```json
{
  "content": "Hari ini saya merasa cukup baik."
}
```

**Validation**
- `content` wajib diisi.
- `content` tidak boleh kosong.
- `content` tidak boleh melebihi batas karakter yang telah ditentukan.

---

### 3.2 Get Journal

**Endpoint**

`GET /api/journals`

**Description**

Mengambil data journal mahasiswa.

---

## 4. Dashboard

Dashboard digunakan untuk menampilkan data wellbeing berdasarkan kebutuhan pengguna.

### 4.1 Personal Dashboard

Personal Dashboard digunakan oleh mahasiswa untuk melihat data wellbeing pribadi.

**Access Role**

`mahasiswa`

Data yang digunakan berasal dari data mood dan journal mahasiswa.

---

### 4.2 Campus Dashboard

Campus Dashboard digunakan oleh konselor untuk melihat data wellbeing mahasiswa dalam bentuk agregat.

**Access Role**

`konselor`

Mahasiswa tidak diperbolehkan mengakses Campus Dashboard.

---

### 4.3 Chat Konselor

Percakapan antara mahasiswa dan konselor. Tabel `conversations` dan `messages` (migration `20261201000000_counselor_chat.sql`).

**Aturan akses (ditegakkan RLS)**

| Aksi | Mahasiswa | Konselor/admin |
|---|---|---|
| Memulai percakapan | Ya, milik sendiri, wajib `consent_at` | Tidak |
| Membaca percakapan dan pesan | Hanya milik sendiri | Semua, hanya `display_name` (nama samaran) |
| Mengirim pesan | Ke percakapan sendiri yang berstatus `open` | Ke percakapan `open` |
| Mengubah atau menghapus pesan | Tidak | Tidak |
| Menutup percakapan (`status = 'closed'`) | Ya | Ya |

**Memulai percakapan**

```
POST /rest/v1/conversations
{ "display_name": "Mawar", "consent_at": "2026-12-01T10:00:00Z" }
```

**Mengirim pesan**

```
POST /rest/v1/messages
{ "conversation_id": "<uuid>", "body": "aku butuh teman cerita" }
```

`body` 1 sampai 2000 karakter. Pesan baru disiarkan lewat Supabase Realtime (`postgres_changes` pada tabel `messages`), dan Realtime menghormati RLS sehingga hanya peserta yang menerima. Semua pesan terhapus otomatis bila akun mahasiswa dihapus.

---

## 5. Authentication and Authorization

### 5.1 Authentication

Authentication digunakan untuk memastikan pengguna dapat melakukan register dan login ke dalam sistem.

Setelah login berhasil, sistem melakukan pengecekan role pengguna.

Role yang digunakan:
- `mahasiswa`
- `konselor`

---

### 5.2 Authorization

Authorization digunakan untuk menentukan akses pengguna berdasarkan role.

Aturan akses:

| Role | Personal Dashboard | Campus Dashboard |
|---|---|---|
| `mahasiswa` | Diizinkan | Ditolak |
| `konselor` | - | Diizinkan |

---

## 6. Validation

Validation API mengikuti aturan yang didefinisikan pada `VALIDATION_RULES.md`.

Validation mencakup:
- Register
- Login
- Mood Tracker
- Journal

Input yang tidak memenuhi validation rules harus ditolak oleh sistem.

---

## 7. Authentication Requirement

Endpoint yang membutuhkan pengguna terautentikasi hanya dapat digunakan setelah pengguna berhasil login.

Data mood dan journal yang bersifat personal harus dikaitkan dengan pengguna yang sedang login.

---

## 8. API Endpoint Summary

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register pengguna |
| `POST` | `/api/auth/login` | Login pengguna |
| `POST` | `/api/moods` | Menyimpan mood |
| `GET` | `/api/moods` | Mengambil data mood |
| `POST` | `/api/journals` | Menyimpan journal |
| `POST` | `/rest/v1/rpc/save_daily_entry` | Menyimpan mood + journal sekaligus (dipakai form Catatan Harian) |
| `GET` | `/api/journals` | Mengambil data journal |
| `POST` | `/rest/v1/rpc/campus_wellbeing_stats` | Statistik kampus agregat (konselor/admin, k = 10) |
| `POST` | `/functions/v1/analyze-sentiment` | Analisis sentimen jurnal (IndoBERT, cadangan InSet) |
| `POST` | `/functions/v1/delete-account` | Menghapus akun dan seluruh data milik sendiri |
| `POST` | `/functions/v1/seed-demo` | Mengisi atau menghapus data demo (khusus admin) |
| `POST` | `/rest/v1/conversations` | Memulai chat konselor (mahasiswa) |
| `GET` | `/rest/v1/messages?conversation_id=eq.<id>` | Membaca pesan percakapan |
| `POST` | `/rest/v1/messages` | Mengirim pesan chat |
| `POST` | `/rest/v1/rpc/save_daily_entry` | Mood, jurnal, dan tag aktivitas (`p_activities`) dalam satu transaksi |
| `POST` | `/functions/v1/reflect` | Refleksi AI untuk satu jurnal milik sendiri (`journal_id`); teks diredaksi, tidak disimpan |
| `POST` / `GET` | `/rest/v1/who5_responses` | Mengisi dan membaca skor WHO-5 milik sendiri |
| `GET` / `POST` / `PATCH` | `/rest/v1/safety_plans` | Rencana keselamatan milik sendiri (6 langkah) |
| `POST` | `/rest/v1/rpc/campus_who5_stats` | Rata-rata WHO-5 dan persentase skor rendah per minggu (konselor/admin, k = 10) |
| `POST` | `/rest/v1/rpc/campus_emotion_stats` | Distribusi emosi jurnal per minggu (konselor/admin, k = 10) |

---

## 9. Implementation Notes

- Authentication direncanakan menggunakan Supabase Auth.
- Role digunakan untuk membedakan akses `mahasiswa` dan `konselor`.
- Validation harus mengikuti aturan pada `VALIDATION_RULES.md`.
- Pengujian endpoint dilakukan berdasarkan test case pada `TEST_CASES.md`.
- Test case tetap berstatus `NOT RUN` sampai implementasi benar-benar tersedia dan pengujian telah dilakukan.
