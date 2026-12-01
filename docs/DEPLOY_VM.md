# Panduan Deploy VM Azure DTETI (Hari H-1)

Target: Instride berjalan di VM `reguler-kelompok-6` dengan HTTPS, tanpa perlu SSH untuk instalasi.
Perkiraan waktu: 10 menit mengisi form, lalu sekitar 10 menit VM memasang dan membangun aplikasi sendiri.

> Nomor kelompok diambil dari nama laporan (`W2_REG_06`). Ganti angka 6 bila berbeda.

## 0. Sebelum mulai (di laptop)

1. Pastikan sudah `git pull` dan file `.env.local` ada di root repo.
2. Siapkan nama domain. Azure memberi domain gratis lewat **DNS name label** pada Public IP:
   `reguler-kelompok-6.<region>.cloudapp.azure.com`. `<region>` mengikuti region resource group DTETI,
   misalnya `southeastasia`. Lihat region di halaman resource group.
3. Buat file cloud-init (Git Bash, dari root repo):

   ```
   bash deploy/make-cloud-init.sh reguler-kelompok-6.southeastasia.cloudapp.azure.com
   ```

   Hasilnya `deploy/cloud-init.generated.yaml`. File ini tidak di-commit.

## 1. Membuat VM (Azure Portal, Create a virtual machine)

Semua nilai di bawah sesuai batasan asisten. Nilai lain biarkan bawaan.

**Basics**

| Kolom | Isi |
|---|---|
| Resource group | Resource group kelompok dari DTETI |
| Virtual machine name | `reguler-kelompok-6` |
| Region | Sama dengan resource group |
| Availability options | No infrastructure redundancy required |
| Security type | Standard |
| Image | Ubuntu Server 24.04 LTS - x64 Gen2 |
| Size | **Standard_B2ls_v2** (2 vCPU, 4 GiB) |
| Authentication type | SSH public key |
| Username | `azureuser` |
| SSH public key source | Generate new key pair (unduh file `.pem` saat diminta dan simpan baik-baik) |
| Public inbound ports | Allow selected ports: **SSH (22), HTTP (80), HTTPS (443)** |

**Disks**

| Kolom | Isi |
|---|---|
| OS disk size | Image default (30 GiB), maksimal 32 GiB |
| OS disk type | **Standard SSD (LRS)**. Jangan Premium SSD |
| Data disks | Tidak ada |

**Networking**

| Kolom | Isi |
|---|---|
| Public IP | Baru, SKU Standard (bawaan) |
| NIC network security group | Basic, port 22, 80, 443 |
| Load balancing | None. Jangan tambah NAT Gateway, Load Balancer, Application Gateway, atau Firewall |

**Advanced**

| Kolom | Isi |
|---|---|
| Custom data | Tempel **seluruh isi** `deploy/cloud-init.generated.yaml` |

Lalu **Review + create** dan **Create**.

## 2. Pasang domain

1. Buka resource **Public IP address** milik VM, menu **Configuration**.
2. Isi **DNS name label**: `reguler-kelompok-6`, lalu Save.
3. Domain jadi `reguler-kelompok-6.<region>.cloudapp.azure.com`. Harus sama persis dengan yang dipakai di langkah 0.3.

Caddy otomatis mengambil sertifikat HTTPS begitu domain mengarah ke VM. Tidak perlu melakukan apa-apa.

## 3. Izinkan domain baru untuk login

1. **Supabase**: Authentication, URL Configuration, Redirect URLs, tambahkan `https://<domain>/**`.
2. **Google Cloud Console**: APIs & Services, Credentials, OAuth client yang dipakai Instride,
   tambahkan `https://<domain>` ke **Authorized JavaScript origins**.

Tanpa langkah ini login email tetap jalan, tetapi login Google gagal.

## 4. Cek hasil

Tunggu sekitar 10 menit setelah VM dibuat, lalu dari laptop:

```
bash deploy/check.sh https://reguler-kelompok-6.southeastasia.cloudapp.azure.com
```

Harus berakhir dengan `SEMUA OK`. Setelah itu:

- Masuk sebagai admin, buka Campus Dashboard, klik **Isi data demo**.
- Perbarui link VM di `docs/index.md` dan README.

## 5. Bila ada masalah

Masuk ke VM (file `.pem` dari langkah 1):

```
ssh -i reguler-kelompok-6_key.pem azureuser@<IP publik>
```

| Gejala | Perintah | Penyebab umum |
|---|---|---|
| Situs belum bisa dibuka | `sudo tail -n 50 /var/log/cloud-init-output.log` | Build masih berjalan, tunggu |
| Build gagal | `cd /opt/instride && sudo docker compose up -d --build` | Ulangi build |
| HTTPS error | `sudo docker logs instride --tail 50` | DNS name label belum di-set atau beda dengan `DOMAIN` di `/opt/instride/.env` |
| Ganti domain | Edit `DOMAIN` di `/opt/instride/.env`, lalu `sudo docker compose up -d` | |

Tanda instalasi selesai: file `/var/log/instride-ready.log` ada.

## 6. Pembaruan setelah ada commit baru

Isi secrets GitHub sekali: `VM_HOST` (IP publik), `VM_USER` (`azureuser`), `VM_SSH_KEY` (isi file `.pem`).
Setelah itu jalankan workflow **Deploy VM** dari tab Actions. Atau lewat SSH:

```
cd /opt/instride && sudo git pull && sudo docker compose up -d --build
```

VM dimatikan asisten setelah penilaian. Aplikasi di GitHub Pages tetap jalan sebagai cadangan.
