#!/usr/bin/env bash
# Cek cepat aplikasi di VM setelah deploy. Pakai: bash deploy/check.sh https://<domain>
set -u
BASE="${1:?Isi URL, mis. https://reguler-kelompok-6.southeastasia.cloudapp.azure.com}"
fail=0
for p in / /login /register /dashboard /riwayat /bantuan /privasi /campus-dashboard /manifest.webmanifest; do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$BASE$p")
  printf '%-24s %s\n' "$p" "$code"
  [ "$code" = 200 ] || fail=1
done
code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 15 "$BASE/halaman-tidak-ada")
printf '%-24s %s (harus 404)\n' "/halaman-tidak-ada" "$code"
[ "$code" = 404 ] || fail=1
curl -sI --max-time 15 "$BASE" | grep -qi '^strict-transport-security\|^server: Caddy' && echo "HTTPS Caddy: ok"
[ $fail = 0 ] && echo "SEMUA OK" || { echo "ADA YANG GAGAL"; exit 1; }
