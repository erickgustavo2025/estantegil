#!/usr/bin/env bash
# Compila e testa a API num contêiner Maven, com um PostgreSQL descartável.
# Uso: scripts/api-verify.sh [argumentos do mvn]   (padrão: verify)
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
db="estantegil-test-db-$$"
cleanup() { docker rm -f "$db" >/dev/null 2>&1 || true; }
trap cleanup EXIT

docker run -d --name "$db" -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=estantegil_test \
  -p 127.0.0.1:5433:5432 postgres:17-alpine >/dev/null
for _ in $(seq 1 40); do
  docker exec "$db" pg_isready -U postgres -d estantegil_test >/dev/null 2>&1 && break
  sleep 1
done

mkdir -p "$HOME/.cache/estantegil-m2"
docker run --rm --network host --user "$(id -u):$(id -g)" \
  -e HOME=/tmp -e TEST_DB_URL=jdbc:postgresql://127.0.0.1:5433/estantegil_test \
  -v "$root/apps/api":/app -v "$HOME/.cache/estantegil-m2":/m2 -w /app \
  maven:3.9-eclipse-temurin-21 mvn -B -Dmaven.repo.local=/m2 "${@:-verify}"
