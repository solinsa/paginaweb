#!/usr/bin/env bash
# Cambia solinsa.mx y www.solinsa.mx entre el VPS (Coolify) y Vercel en Cloudflare.
#   ./ops/dns-solinsa.sh vps      → A 144.217.95.180 (proxy activo)
#   ./ops/dns-solinsa.sh vercel   → CNAME a Vercel (valores previos al 07/12/2026)
#   ./ops/dns-solinsa.sh estado   → muestra los registros actuales
# Requiere ~/.credentials/cloudflare.env con CLOUDFLARE_DNS_TOKEN (Zone DNS Edit en solinsa.mx).
# Con el proxy activo el cambio se ve en segundos (Cloudflare no cambia sus IPs públicas).
set -euo pipefail
source ~/.credentials/cloudflare.env

VPS_IP="144.217.95.180"
VERCEL_TARGET="562161481aabb917.vercel-dns-017.com"
API="https://api.cloudflare.com/client/v4"
H=(-H "Authorization: Bearer $CLOUDFLARE_DNS_TOKEN" -H "Content-Type: application/json")

ZONE=$(curl -fsS "${H[@]}" "$API/zones?name=solinsa.mx" | python3 -c 'import sys,json;print(json.load(sys.stdin)["result"][0]["id"])')

record_id() { # nombre → id del registro A/CNAME
  curl -fsS "${H[@]}" "$API/zones/$ZONE/dns_records?name=$1" |
    python3 -c 'import sys,json;r=[x for x in json.load(sys.stdin)["result"] if x["type"] in ("A","CNAME")];print(r[0]["id"] if r else "")'
}

poner() { # nombre tipo contenido
  local id; id=$(record_id "$1")
  local body="{\"type\":\"$2\",\"name\":\"$1\",\"content\":\"$3\",\"proxied\":true,\"ttl\":1}"
  if [[ -n "$id" ]]; then
    curl -fsS -X PUT "${H[@]}" "$API/zones/$ZONE/dns_records/$id" -d "$body" >/dev/null
  else
    curl -fsS -X POST "${H[@]}" "$API/zones/$ZONE/dns_records" -d "$body" >/dev/null
  fi
  echo "$1 → $2 $3 (proxy)"
}

case "${1:-estado}" in
  vps)    poner solinsa.mx A "$VPS_IP";              poner www.solinsa.mx A "$VPS_IP" ;;
  vercel) poner solinsa.mx CNAME "$VERCEL_TARGET";   poner www.solinsa.mx CNAME "$VERCEL_TARGET" ;;
  estado) ;;
  *) echo "uso: $0 vps|vercel|estado"; exit 1 ;;
esac

for n in solinsa.mx www.solinsa.mx; do
  curl -fsS "${H[@]}" "$API/zones/$ZONE/dns_records?name=$n" |
    python3 -c 'import sys,json;[print("  ",x["type"],x["name"],x["content"],"proxied=%s"%x["proxied"]) for x in json.load(sys.stdin)["result"] if x["type"] in ("A","CNAME")]'
done
