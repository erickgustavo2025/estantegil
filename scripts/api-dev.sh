#!/usr/bin/env bash
# Sobe a API em modo demonstração com um PostgreSQL descartável, ambos em contêineres.
# A API fica em http://127.0.0.1:8081. Ctrl+C remove os contêineres; se outro programa encerrar
# o script (como o Playwright), rode `scripts/api-dev.sh stop` para limpar.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
db=estantegil-dev-db
api=estantegil-dev-api
cleanup() { docker rm -f "$api" "$db" >/dev/null 2>&1 || true; }
if [ "${1:-}" = stop ]; then cleanup; exit 0; fi
trap cleanup EXIT INT TERM
cleanup

docker run -d --name "$db" -e POSTGRES_USER=estantegil -e POSTGRES_PASSWORD=dev \
  -e POSTGRES_DB=estantegil -p 127.0.0.1:5434:5432 postgres:17-alpine >/dev/null
for _ in $(seq 1 40); do
  docker exec "$db" pg_isready -U estantegil -d estantegil >/dev/null 2>&1 && break
  sleep 1
done

maven_cache="${XDG_CACHE_HOME:-${RUNNER_TEMP:-$HOME/.cache}}/estantegil-m2"
mkdir -p "$maven_cache"
docker run --rm --name "$api" --network host --user "$(id -u):$(id -g)" \
  -e HOME=/tmp -e SPRING_PROFILES_ACTIVE=demo \
  -e DB_URL=jdbc:postgresql://127.0.0.1:5434/estantegil -e DB_USER=estantegil -e DB_PASSWORD=dev \
  -e DEMO_RESET_TOKEN=e2e-local -e APP_PUBLIC_URL=http://localhost:5173 \
  -e SPRING_MAIL_HOST -e SPRING_MAIL_PORT \
  -v "$root/apps/api":/app -v "$maven_cache":/m2 -w /app \
  maven:3.9-eclipse-temurin-21 mvn -B -q -Dmaven.repo.local=/m2 -DskipTests spring-boot:run &
wait $!
