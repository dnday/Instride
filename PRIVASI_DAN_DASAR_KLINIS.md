# Privasi & Dasar Klinis Instride

Ringkasan keputusan pengolahan data dan fitur kesehatan mental Instride beserta rujukannya.
Instride adalah alat bantu refleksi, **bukan** perangkat diagnosis.

## 1. Status hukum data

| Keputusan | Dasar |
| --- | --- |
| Mood dan jurnal diperlakukan sebagai **data kesehatan**, yaitu data pribadi bersifat spesifik. | UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi membagi data pribadi menjadi spesifik dan umum; data dan informasi kesehatan termasuk spesifik. |
| Pendaftaran (email maupun Google) mewajibkan **persetujuan eksplisit**; waktu persetujuan disimpan di metadata akun (`consent_at`). | Pemrosesan data pribadi spesifik membutuhkan dasar yang jelas; persetujuan dipilih karena Instride bukan fasilitas pelayanan kesehatan. |
| Halaman **Kebijakan Privasi** (`/privasi`) menjelaskan data, tujuan, pihak pemroses, dan hak pengguna. | Transparansi kepada subjek data (UU 27/2022). |
| Pengguna dapat **menghapus semua catatan** atau **menghapus akun** beserta seluruh datanya dari halaman Profil (Edge Function `delete-account`). | Hak subjek data atas penghapusan (UU 27/2022). |
| Keamanan: RLS di database, kampus tanpa akses identitas, timestamp ditentukan server, token AI hanya di server. | Prinsip kerahasiaan, integritas, dan ketersediaan data kesehatan (selaras Permenkes No. 24/2022 tentang Rekam Medis, Pasal 29, untuk fasilitas kesehatan). |

Catatan: Instride bukan fasilitas pelayanan kesehatan, sehingga Permenkes 24/2022 tidak berlaku langsung; prinsip keamanannya dipakai sebagai acuan. Nomor pasal UU PDP belum dikutip karena teks resmi belum dicek langsung.

## 2. Anonimitas statistik kampus (k = 10)

Statistik untuk unit konseling hanya berupa agregat mingguan. **Minggu atau metrik yang berasal dari kurang dari 10 mahasiswa disembunyikan** (`private.compute_campus_stats()`, migration `20261113000000_k_anonymity_10.sql`). Sebelumnya ambangnya 5.

Dasar pemilihan 10:
- Tidak ada satu standar nasional; ambang yang umum dipakai antara 5 dan 11, dan literatur berkisar 3–40 dengan banyak di 10–15 (CalHHS Data De-identification Guidelines).
- Illinois Department of Public Health umumnya tidak mempublikasikan nilai 1–9.
- CMS menekan nilai yang berasal dari kurang dari 11 orang, untuk standar de-identifikasi HIPAA.

10 dipilih sebagai titik tengah yang ketat namun masih memungkinkan data muncul pada skala uji coba kampus. Diuji di `tests/database.test.mjs` (10 mahasiswa tampil, 9 mahasiswa disembunyikan).

## 3. Pengukuran kesehatan mental

| Keputusan | Dasar dan batasan |
| --- | --- |
| Mood harian memakai **satu butir skala 1–5**. | Ukuran satu butir lazim pada ecological momentary assessment (EMA) di aplikasi ponsel; tinjauan 2026 menemukan 74% instrumen stres EMA berupa satu butir. Namun versi singkat tidak otomatis mempertahankan sifat psikometrik instrumen aslinya, jadi skor ini **hanya untuk refleksi**, bukan skrining. |
| Sentimen jurnal dari IndoBERT ditampilkan sebagai **positif/netral/negatif**, bukan label klinis. | Model dilatih pada SmSA (ulasan umum), bukan data klinis; akurasi uji 91,6% (lihat `ml/README.md`). |
| Cadangan saat model tidak bisa dihubungi: leksikon **InSet** + negasi jendela 3 token. | Koto & Rahmaningtyas (2017); akurasi uji SmSA 55,2%. Setiap angka sentimen (hyperparameter, panjang input, aturan skor, jendela negasi) beserta sumbernya ada di `ml/README.md` bagian "Dasar setiap angka". |
| Kandidat pengembangan: **WHO-5 Well-Being Index** versi Indonesia untuk penilaian mingguan. | Sudah divalidasi dalam bahasa Indonesia (Latifa dkk., JP3I 2023, dengan CFA dan IRT). Belum diimplementasikan. |

## 4. Rujukan krisis

Jika jurnal yang baru disimpan mengandung ungkapan ingin menyakiti diri atau mengakhiri hidup, aplikasi langsung menampilkan kartu bantuan berisi Layanan SEJIWA Kemenkes (119 ext. 8) dan nomor darurat 112 (`src/lib/crisis.ts`, `src/components/CrisisNotice.tsx`).

- Dasar: WHO mendorong layanan kesehatan mental digital dan berbasis AI memiliki jalur rujukan krisis (workshop WHO, Januari 2026), serta menempatkan platform digital sebagai bagian dari sistem layanan kesehatan mental yang lebih luas (laporan WHO 2024).
- Privasi: deteksi berjalan di perangkat pengguna, hasilnya tidak disimpan dan tidak dikirim ke kampus. Di Chat Konselor, deteksi yang sama berjalan pada draf dan pesan yang pernah dikirim mahasiswa.
- Bahasa pesan: tenang, tidak menghakimi, langsung berisi kontak.
- Batasan: deteksi berbasis pola kata, bukan penilaian risiko klinis; salah deteksi hanya memunculkan kartu bantuan.

## 5. Fitur AI dan pendukung refleksi

| Keputusan | Dasar |
| --- | --- |
| Label **emosi** (sedih, marah, takut, senang, cinta) di samping sentimen. | Memberi nama pada perasaan (*affect labeling*) menurunkan respons amigdala terhadap stimulus emosional (Lieberman dkk., 2007). Model dilatih pada EmoT (Saputri dkk., 2018) dari benchmark IndoNLU (Wilie dkk., 2020); akurasi uji 0,750, macro-F1 0,757 (`ml/README.md`). |
| **Refleksi** dua kalimat: mengakui perasaan dengan detail dari jurnal, lalu satu pertanyaan terbuka. | Pola *reflective listening* dan pertanyaan terbuka pada OARS dalam Motivational Interviewing (Miller & Rollnick, 2013). Menulis tentang pengalaman emosional sendiri berdampak baik bagi kesehatan (Pennebaker, 1997). |
| Refleksi **tidak mendiagnosis, tidak memberi saran medis**, tidak dibuat untuk jurnal berisi ungkapan krisis; pengguna diarahkan ke layanan manusia (SEJIWA 119 ext. 8). | Prinsip keselamatan dan otonomi manusia pada pedoman WHO *Ethics and governance of artificial intelligence for health* (2021); rujukan krisis pada bagian 4. |
| **Redaksi identitas** sebelum teks dikirim ke layanan AI (nama, email, nomor HP, NIM, tautan, akun, angka identitas, nama orang/tempat). | Daftar pengenal pada metode *Safe Harbor* HIPAA, 45 CFR §164.514(b)(2), dipakai sebagai acuan; UU 27/2022 mewajibkan pelindungan data kesehatan sebagai data pribadi spesifik. |
| **Pertanyaan pemantik** jurnal (rasa syukur, hal yang membebani, belas kasih pada diri sendiri). | Menulis hal yang disyukuri meningkatkan kesejahteraan (Emmons & McCullough, 2003); pertanyaan "apa yang akan kamu katakan pada temanmu" mengikuti konsep *self-compassion* (Neff, 2003); menulis hal yang membebani mengikuti *expressive writing* (Pennebaker, 1997). |
| **Cek kesejahteraan WHO-5** tiap 2 minggu; skor ≤ 50 memunculkan saran ke konselor, ≤ 28 disebut sangat rendah. Kampus hanya melihat rata-rata dan persentase skor rendah, minimal 10 responden per minggu. | WHO-5 Well-Being Index; ambang dari tinjauan sistematis Topp dkk. (2015); versi Indonesia divalidasi Latifa dkk. (2023). Bukan alat diagnosis. |
| **Rencana keselamatan** enam langkah, hanya terbaca oleh pemiliknya, ditautkan dari kartu krisis. | Safety Planning Intervention (Stanley & Brown, 2012). |
| **Distribusi emosi kampus**, agregat mingguan dengan batas 10 mahasiswa. | Ambang k = 10 pada bagian 2; label emosi pada baris di atas. |
| **Tag aktivitas** (tidur, olahraga, dsb.) dan wawasan "yang memengaruhi mood-mu", disajikan sebagai pola, bukan sebab-akibat. | Kualitas tidur berkaitan dengan mood harian pada studi EMA (Triantafillou dkk., 2019); olahraga berkaitan dengan lebih sedikit hari kesehatan mental yang buruk (Chekroud dkk., 2018). |

## 6. Chat konselor

Mahasiswa dapat mengobrol dengan konselor kampus (migration `20261201000000_counselor_chat.sql`, `src/lib/chat.ts`). Berbeda dari statistik kampus, **isi pesan dibaca konselor secara langsung**, jadi aturan k = 10 tidak berlaku. Pengamannya ada pada hal berikut.

| Keputusan | Alasan |
| --- | --- |
| Hanya mahasiswa yang dapat memulai percakapan; konselor tidak bisa menghubungi lebih dulu. | Agregat k-anonymity tidak boleh dipakai untuk menyasar individu. |
| Persetujuan eksplisit dicatat (`conversations.consent_at`) sebelum chat dimulai, dengan ringkasan siapa membaca apa. | Isi pesan adalah data kesehatan (data pribadi spesifik, UU 27/2022). |
| Konselor hanya melihat `display_name` pilihan mahasiswa (nama samaran atau nama asli), bukan email, profil, mood, atau jurnal. | Minimisasi data: konselor tidak perlu identitas akun untuk membalas. |
| Pesan tidak bisa diedit atau dihapus satu per satu (UPDATE dan DELETE dicabut dari `authenticated`); percakapan dapat diakhiri oleh mahasiswa. | Menjaga integritas catatan percakapan. |
| Semua percakapan dan pesan terhapus bersama akun (`ON DELETE CASCADE`). | Hak penghapusan; selaras dengan penghapusan akun di halaman Profil. |
| Banner rujukan darurat (SEJIWA 119 ext. 8, 112) selalu tampil; chat dinyatakan bukan layanan darurat. | Konselor tidak selalu tersedia seketika. |

Celah yang diketahui: pesan chat belum ikut dalam unduhan data pribadi (CSV dan JSON) di halaman Privasi, sehingga hak atas salinan data baru berlaku penuh untuk mood dan jurnal. Halaman `/privasi` menyebut hal ini terus terang.


## Sumber

- [UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (JDIH Kemenkeu)](https://jdih.kemenkeu.go.id/download/46c17b53-4a45-411c-9b76-c6799e5769fc/UU_Nomor_27_Tahun_2022%20Perlindungan%20Data%20Pribadi.pdf)
- [Implikasi UU PDP terhadap data pasien (Hukumonline)](https://www.hukumonline.com/berita/a/implikasi-uu-pdp-terhadap-data-pasien-lt634fd7122856c/?page=all)
- [Permenkes No. 24 Tahun 2022 tentang Rekam Medis (Pasal.id)](https://pasal.id/peraturan/permen/permenkes-no-24-tahun-2022)
- [CalHHS Data De-identification Guidelines: justifikasi ambang](https://kb.data.chhs.ca.gov/ddg/6.-justification-of-thresholds-identified/6.2-assessing-potential-risk-publication-scoring-criteria)
- [Illinois Department of Public Health: Aggregate Data Suppression Policy (2025)](https://dph.illinois.gov/content/dam/soi/en/web/idph/resources/data-statistics/aggregate-data-suppression-policy-09242025.pdf)
- [Public Health Law Center: Small Numbers Policies and Data Suppression](https://www.publichealthlawcenter.org/resources/small-numbers-policies-and-data-suppression-what-health-department-attorneys-need-know)
- [Latifa dkk. (2023), Indonesian Version of WHO-5 Well-being Index, JP3I](https://journal.uinjkt.ac.id/index.php/jp3i/article/view/33964)
- [Tinjauan ukuran stres EMA berbasis ponsel (JMIR mHealth, 2026)](https://mhealth.jmir.org/2026/1/e94204/PDF)
- [EMA masalah kesehatan mental mahasiswa: evaluasi kualitas data (JMIR, 2024)](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11668991/)
- [WHO: laporan konten kesehatan mental untuk anak muda (2024)](https://www.who.int/news/item/06-02-2024-announcement--who-meeting-report-released-on-mental-health-content-that-supports-young-people)
- [WHO: rekomendasi AI yang bertanggung jawab untuk kesehatan mental (HTN, 2026)](https://htn.co.uk/2026/03/23/who-issues-three-recommendations-for-responsible-ai-use-in-mental-health-and-wellbeing/)
- Lieberman, M. D. dkk. (2007). Putting feelings into words: Affect labeling disrupts amygdala activity in response to affective stimuli. *Psychological Science*, 18(5), 421–428.
- Saputri, M. S., Mahendra, R., & Adriani, M. (2018). Emotion classification on Indonesian Twitter dataset. *International Conference on Asian Language Processing (IALP)*.
- Wilie, B. dkk. (2020). IndoNLU: Benchmark and resources for evaluating Indonesian natural language understanding. *AACL-IJCNLP*.
- Miller, W. R., & Rollnick, S. (2013). *Motivational Interviewing: Helping People Change* (ed. ke-3). Guilford Press.
- Pennebaker, J. W. (1997). Writing about emotional experiences as a therapeutic process. *Psychological Science*, 8(3), 162–166.
- World Health Organization (2021). *Ethics and governance of artificial intelligence for health*.
- U.S. HHS, 45 CFR §164.514(b)(2): metode *Safe Harbor* de-identifikasi.
- Emmons, R. A., & McCullough, M. E. (2003). Counting blessings versus burdens. *Journal of Personality and Social Psychology*, 84(2), 377–389.
- Neff, K. D. (2003). Self-compassion: An alternative conceptualization of a healthy attitude toward oneself. *Self and Identity*, 2(2), 85–101.
- Triantafillou, S. dkk. (2019). Relationship between sleep quality and mood: Ecological momentary assessment study. *JMIR Mental Health*, 6(3), e12613.
- Chekroud, S. R. dkk. (2018). Association between physical exercise and mental health in 1.2 million individuals in the USA. *The Lancet Psychiatry*, 5(9), 739–746.
- Topp, C. W., Østergaard, S. D., Søndergaard, S., & Bech, P. (2015). The WHO-5 Well-Being Index: A systematic review of the literature. *Psychotherapy and Psychosomatics*, 84(3), 167–176.
- Stanley, B., & Brown, G. K. (2012). Safety planning intervention: A brief intervention to mitigate suicide risk. *Cognitive and Behavioral Practice*, 19(2), 256–264.
