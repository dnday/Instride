#!/usr/bin/env bash
# Menyiapkan VM Ubuntu LTS baru (Azure Standard_B2ls_v2) lalu menjalankan Instride.
# Pakai: curl -fsSLO https://raw.githubusercontent.com/dnday/Instride/main/deploy/setup-vm.sh && bash setup-vm.sh
set -euo pipefail

# Docker dari repo resmi Ubuntu
sudo apt-get update -y
sudo apt-get install -y docker.io docker-compose-v2 git
sudo usermod -aG docker "$USER"

# Swap 2 GiB supaya npm ci + next build tidak kehabisan RAM 4 GiB
if ! swapon --show | grep -q /swapfile; then
  sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile
  sudo mkswap /swapfile && sudo swapon /swapfile
  echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
fi

[ -d /opt/instride ] || sudo git clone https://github.com/dnday/Instride.git /opt/instride
cd /opt/instride
if [ ! -f .env ]; then
  sudo cp deploy/.env.example .env
  echo "Isi /opt/instride/.env (URL dan anon key Supabase, DOMAIN), lalu jalankan: cd /opt/instride && sudo docker compose up -d --build"
  exit 0
fi
sudo docker compose up -d --build
