#!/usr/bin/env bash
# Cloud-init untuk VM AI cadangan (dipakai Edge Function analyze-sentiment bila Hugging Face Space mati).
# Ukuran: Standard_B1ms (1 vCPU, 2 GiB) + swap 2 GiB. Ubuntu 24.04, port 80 & 443 terbuka.
# Tanpa rahasia: API_KEY diisi oleh .github/workflows/ai-backup.yml setiap kali VM dinyalakan.
# Sebelum itu API kosong kuncinya, jadi semua request ditolak (lihat _check di app.py).
#
# Pakai (dari root repo, mis. di Azure Cloud Shell setelah git clone):
#   bash deploy/ai/make-cloud-init.sh instride-ai.eastasia.cloudapp.azure.com > cloud-init.yaml
set -euo pipefail

DOMAIN="${1:?Isi domain VM AI, mis. instride-ai.eastasia.cloudapp.azure.com}"
b64() { base64 -w0 "$1"; }

cat <<YAML
#cloud-config
package_update: true
packages: [docker.io, docker-compose-v2]
write_files:
  - path: /opt/instride-ai/.env
    permissions: "0600"
    content: |
      DOMAIN=$DOMAIN
      API_KEY=
  - path: /opt/instride-ai/docker-compose.yml
    encoding: b64
    content: $(sed 's#build: ../../ml/space#build: ./app#' deploy/ai/docker-compose.yml | base64 -w0)
  - path: /opt/instride-ai/app/Dockerfile
    encoding: b64
    content: $(b64 ml/space/Dockerfile)
  - path: /opt/instride-ai/app/app.py
    encoding: b64
    content: $(b64 ml/space/app.py)
runcmd:
  # Swap 2 GiB: RAM 2 GiB terlalu pas untuk build torch + memuat dua model
  - fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  - echo '/swapfile none swap sw 0 0' >> /etc/fstab
  # Satu item: penanda siap hanya ditulis bila build berhasil (item runcmd berjalan sendiri-sendiri,
  # dan workflow ai-backup hanya mematikan VM yang sudah siap)
  # Build diulang sampai 3 kali bila unduhan dari PyPI gagal sesaat
  - cd /opt/instride-ai && for i in 1 2 3; do docker compose up -d --build && touch /var/log/instride-ai-ready && break; sleep 30; done
YAML
