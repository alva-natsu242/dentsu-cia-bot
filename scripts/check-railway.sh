#!/usr/bin/env bash
# Vérifie qu'un déploiement Railway du CIA bot répond vraiment.
#
#   ./scripts/check-railway.sh https://dentsu-cia-bot.up.railway.app
#
# Sans argument, utilise $RAILWAY_URL. Sort en erreur (code 1) si /healthz ne
# renvoie pas ok:true, pour pouvoir l'utiliser avant d'annoncer une mise en
# ligne.
set -u

BASE="${1:-${RAILWAY_URL:-}}"
if [ -z "$BASE" ]; then
  echo "usage: $0 https://<service>.up.railway.app" >&2
  exit 2
fi
BASE="${BASE%/}"

echo "→ $BASE/healthz"
body="$(curl -fsS --max-time 25 "$BASE/healthz" 2>/dev/null)" || {
  echo "✗ /healthz injoignable (service endormi, build en cours, ou URL erronée)" >&2
  exit 1
}

echo "$body"
case "$body" in
  *'"ok":true'*) ;;
  *) echo "✗ /healthz ne renvoie pas ok:true" >&2; exit 1 ;;
esac

# Le site de jumelage et la page owner doivent répondre aussi.
for path in / /owner; do
  code="$(curl -s -o /dev/null --max-time 25 -w '%{http_code}' "$BASE$path")"
  printf '%-10s %s\n' "$path" "$code"
  case "$code" in
    2*) ;;
    *) echo "✗ $path renvoie $code" >&2; exit 1 ;;
  esac
done

# La page owner ne doit JAMAIS servir de données sans jeton.
code="$(curl -s -o /dev/null --max-time 25 -w '%{http_code}' "$BASE/api/owner/state")"
printf '%-10s %s\n' "owner API" "$code"
if [ "$code" != "401" ]; then
  echo "✗ /api/owner/state devrait renvoyer 401 sans jeton (reçu $code)" >&2
  exit 1
fi

echo "✓ déploiement en ligne"
