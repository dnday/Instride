# Panduan Deploy di Oracle Cloud Always Free

Dipakai untuk VM uji sebelum VM Azure DTETI, atau sebagai cadangan. Hasil akhirnya sama dengan [DEPLOY_VM.md](DEPLOY_VM.md): Instride berjalan dengan HTTPS, dipasang otomatis lewat cloud-init tanpa SSH.

> Oracle tetap meminta verifikasi kartu saat daftar (tidak ditagih). Kartu debit Visa atau Mastercard, termasuk kartu virtual bank digital, biasanya diterima.

## 1. Daftar akun

1. Buka https://www.oracle.com/cloud/free/ lalu **Start for free**.
2. **Home region**: pilih **Singapore** (`ap-singapore-1`). Tidak bisa diganti, dan sumber daya Always Free hanya ada di home region.
3. Selesaikan verifikasi kartu. Tunggu email bahwa akun aktif (biasanya beberapa menit).

## 2. Siapkan domain gratis (DuckDNS)

1. Buka https://www.duckdns.org, login (GitHub atau Google).
2. Buat subdomain, misalnya `instride-kelompok6`. Domain jadi `instride-kelompok6.duckdns.org`.
3. IP diisi nanti setelah VM jadi.

## 3. Buat file cloud-init (di laptop, Git Bash, root repo)

```
git pull
bash deploy/make-cloud-init.sh instride-kelompok6.duckdns.org
```

Hasilnya `deploy/cloud-init.generated.yaml`. File ini juga membuka port 80 dan 443 di iptables bawaan Ubuntu Oracle.

## 4. Buat VM

Menu **Compute, Instances, Create instance**.

| Kolom | Isi |
|---|---|
| Name | `instride` |
| Image | **Canonical Ubuntu 24.04** (klik Change image) |
| Shape | Change shape, **Ampere**, `VM.Standard.A1.Flex`, **2 OCPU, 12 GB** (Always Free) |
| Networking | Create new virtual cloud network, **Assign a public IPv4 address**: Yes |
| SSH keys | **Generate a key pair for me**, lalu **Save private key** (simpan baik-baik) |
| Boot volume | Bawaan (47 GB, masih dalam kuota gratis) |
| Show advanced options, Management | **Paste cloud-init script**, tempel seluruh isi `deploy/cloud-init.generated.yaml` |

Klik **Create**.

**Bila muncul "Out of capacity"**: kapasitas Ampere gratis sedang penuh. Coba availability domain lain (AD-1/2/3), ulangi beberapa saat lagi, atau di jam sepi (malam/pagi). Bentuk AMD `VM.Standard.E2.1.Micro` (1 GB) terlalu kecil untuk build aplikasi.

## 5. Buka port 80 dan 443 di jaringan Oracle

1. Di halaman instance, klik nama **Subnet**, lalu **Default Security List**.
2. **Add Ingress Rules**, dua kali:

| Source CIDR | IP Protocol | Destination port |
|---|---|---|
| `0.0.0.0/0` | TCP | `80` |
| `0.0.0.0/0` | TCP | `443` |

Port 22 sudah terbuka bawaan.

## 6. Arahkan domain ke VM

1. Salin **Public IP address** dari halaman instance.
2. Di DuckDNS, isi kolom **current ip** pada subdomainmu dengan IP tersebut, lalu **update ip**.

Caddy otomatis mengambil sertifikat HTTPS begitu domain mengarah ke VM.

## 7. Izinkan domain baru untuk login

1. **Supabase**: Authentication, URL Configuration, Redirect URLs, tambahkan `https://instride-kelompok6.duckdns.org/**`.
2. **Google Cloud Console**: Credentials, OAuth client Instride, **Authorized JavaScript origins**, tambahkan `https://instride-kelompok6.duckdns.org`.

## 8. Cek hasil

Tunggu sekitar 10 menit setelah VM menyala (build di Arm bisa sedikit lebih lama), lalu:

```
bash deploy/check.sh https://instride-kelompok6.duckdns.org
```

Harus berakhir dengan `SEMUA OK`.

## 9. Bila ada masalah

```
ssh -i <file-private-key> ubuntu@<IP publik>
```

Di Windows, bila muncul error permission pada file key, jalankan di PowerShell:
`icacls <file-private-key> /inheritance:r /grant:r "$($env:USERNAME):R"`

| Gejala | Perintah | Penyebab umum |
|---|---|---|
| Situs belum bisa dibuka | `sudo tail -n 50 /var/log/cloud-init-output.log` | Build masih berjalan |
| Timeout dari luar | `sudo iptables -S INPUT` | Port 80/443 belum dibuka (langkah 5 atau iptables) |
| HTTPS error | `sudo docker logs instride --tail 50` | IP di DuckDNS belum diperbarui |
| Build ulang | `cd /opt/instride && sudo docker compose up -d --build` | |

User SSH di Oracle adalah `ubuntu`, bukan `azureuser`. Untuk workflow **Deploy VM**, isi secret `VM_USER` dengan `ubuntu`.
