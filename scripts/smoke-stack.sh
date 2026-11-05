#!/usr/bin/env bash
# Confere a pilha do compose já em execução (perfil demo): saúde, proxy, login e permissões.
set -euo pipefail
base="${1:-http://127.0.0.1:8080}"
origin="$base"

status() { curl -s -o /dev/null -w '%{http_code}' "$@"; }
expect() { [[ "$2" == "$3" ]] || { echo "Falhou: $1 (esperado $3, veio $2)" >&2; exit 1; }; }

expect "página inicial" "$(status "$base/")" 200
expect "API sem login" "$(status "$base/api/books")" 401
token="$(curl -s -X POST "$base/api/auth/login" -H "Origin: $origin" -H 'Content-Type: application/json' \
  -d '{"email":"equipe@estantegil.test","password":"biblioteca-demo-26"}' | sed -n 's/.*"token":"\([^"]*\)".*/\1/p')"
[[ -n "$token" ]] || { echo 'Falhou: login da equipe pelo proxy' >&2; exit 1; }
expect "acervo com login" "$(status -H "Authorization: Bearer $token" "$base/api/books")" 200
expect "fila da equipe" "$(status -H "Authorization: Bearer $token" "$base/api/service/holds")" 200
expect "rota de aluno para equipe" "$(status -H "Authorization: Bearer $token" "$base/api/loans/mine")" 403
if docker compose exec -T api wget -q -O /dev/null http://127.0.0.1:8081/actuator/env 2>/dev/null; then
  echo 'Falhou: o actuator só deve expor health' >&2; exit 1
fi

for service in api web; do
  uid="$(docker compose exec -T "$service" id -u)"
  [[ "$uid" != 0 ]] || { echo "Falhou: $service roda como root" >&2; exit 1; }
done
[[ -z "$(docker compose port db 5432 2>/dev/null | grep -v '^:0$' || true)" ]] || {
  echo 'Falhou: o banco não deve publicar portas' >&2; exit 1; }
echo "Pilha verificada: proxy, login, papéis, usuários sem root e banco interno."
