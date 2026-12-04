#!/usr/bin/env bash
# Pengawas VM AI cadangan di Azure (Logic App, tiap 10 menit), tidak bergantung pada jadwal GitHub Actions.
# Space Hugging Face tidak RUNNING -> start VM; Space RUNNING -> deallocate VM. Akses lewat managed identity
# (Virtual Machine Contributor hanya pada VM itu), tanpa token. API_KEY sudah tersimpan di disk VM sejak
# workflow ai-backup pertama, jadi VM langsung melayani begitu menyala.
#
# Pakai (Azure Cloud Shell, dari root repo): bash deploy/ai/create-watcher.sh INSTRIDE-EA instride-ai
set -euo pipefail
RG="${1:?resource group}"
VM="${2:-instride-ai}"
NAME=instride-ai-watcher
LOC=eastasia

VM_ID=$(az vm show -g "$RG" -n "$VM" --query id -o tsv)
SUB=$(az account show --query id -o tsv)
URL="https://management.azure.com/subscriptions/$SUB/resourceGroups/$RG/providers/Microsoft.Logic/workflows/$NAME?api-version=2019-05-01"

body=$(python3 - "$VM_ID" "$LOC" <<'PY'
import json, sys
wf = json.load(open("deploy/ai/watcher.json"))
wf["parameters"] = {"vm": {"value": sys.argv[1]}}
wf["state"] = "Enabled"
print(json.dumps({"location": sys.argv[2], "identity": {"type": "SystemAssigned"}, "properties": wf}))
PY
)
az provider register --namespace Microsoft.Logic --wait -o none
principal=$(az rest --method put --url "$URL" --body "$body" --query identity.principalId -o tsv)
echo "Logic App $NAME dibuat, identitas $principal"

# Peran hanya pada VM AI; diulang karena identitas baru butuh beberapa detik untuk tersebar
for i in 1 2 3 4 5 6; do
  az role assignment create --assignee-object-id "$principal" --assignee-principal-type ServicePrincipal \
    --role "Virtual Machine Contributor" --scope "$VM_ID" -o none && break
  sleep 10
done
echo "Selesai. Riwayat run: Portal > $NAME > Run history"
