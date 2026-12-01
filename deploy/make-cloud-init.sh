#!/usr/bin/env bash
# Membuat file cloud-init untuk "Custom data" (Azure) atau "Cloud-init script" (Oracle Cloud).
# VM akan memasang Docker, mengunduh Instride ke /opt/instride, dan menjalankannya dengan HTTPS otomatis.
#
# Pakai (dari root repo, di Git Bash):
#   bash deploy/make-cloud-init.sh reguler-kelompok-6.southeastasia.cloudapp.azure.com
# Nilai Supabase dan Google diambil dari .env.local (nilai publik, sama seperti di GitHub Pages).
# Hasil: deploy/cloud-init.generated.yaml (tidak di-commit).
set -euo pipefail

DOMAIN="${1:?Isi domain VM, mis. reguler-kelompok-6.southeastasia.cloudapp.azure.com}"
ENV_FILE="${2:-.env.local}"
OUT="deploy/cloud-init.generated.yaml"

get() { { grep -E "^$1=" "$ENV_FILE" || true; } | head -1 | cut -d= -f2- | tr -d '\r"'"'"; }
URL=$(get NEXT_PUBLIC_SUPABASE_URL)
ANON=$(get NEXT_PUBLIC_SUPABASE_ANON_KEY)
GOOGLE=$(get NEXT_PUBLIC_GOOGLE_CLIENT_ID)
[ -n "$URL" ] && [ -n "$ANON" ] || { echo "NEXT_PUBLIC_SUPABASE_URL / ANON_KEY tidak ada di $ENV_FILE"; exit 1; }

cat > "$OUT" <<YAML
#cloud-config
package_update: true
packages: [docker.io, docker-compose-v2, git]
write_files:
  - path: /opt/instride.env
    permissions: "0600"
    content: |
      NEXT_PUBLIC_SUPABASE_URL=$URL
      NEXT_PUBLIC_SUPABASE_ANON_KEY=$ANON
      NEXT_PUBLIC_GOOGLE_CLIENT_ID=$GOOGLE
      DOMAIN=$DOMAIN
runcmd:
  # Image Ubuntu di Oracle Cloud memblokir port selain 22 lewat iptables. Di Azure aturan ini tidak ada, jadi dilewati.
  - if iptables -S INPUT | grep -q REJECT; then iptables -I INPUT 1 -p tcp -m multiport --dports 80,443 -j ACCEPT && netfilter-persistent save; fi
  # Swap 2 GiB agar npm ci + next build muat di RAM 4 GiB
  - fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  - echo '/swapfile none swap sw 0 0' >> /etc/fstab
  - git clone https://github.com/dnday/Instride.git /opt/instride
  - mv /opt/instride.env /opt/instride/.env
  - cd /opt/instride && docker compose up -d --build
  - echo "INSTRIDE SIAP di https://$DOMAIN" > /var/log/instride-ready.log
YAML
echo "Tersimpan: $OUT"
echo "Tempel isinya ke Azure Portal > Create VM > Advanced > Custom data."
