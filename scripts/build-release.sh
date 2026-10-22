#!/usr/bin/env bash
set -euo pipefail
project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$project_root"
version="$(node scripts/check-version.mjs "${1:?Informe a versão da release}")"
revision="$(git rev-parse HEAD)"
image="estantegil-web:$version"
output="$project_root/.local/releases/v$version"
if [[ -e "$output" ]]; then
  echo "O diretório de release já existe: $output. Use uma nova versão ou preserve/remova o diretório conscientemente." >&2
  exit 1
fi
if [[ -n "$(git status --porcelain)" ]]; then
  echo 'Faça commit das alterações antes de gerar uma release rastreável.' >&2
  exit 1
fi
mkdir -p "$output"
npm --prefix apps/web run build
VERSION="$version" REVISION="$revision" OUTPUT="$output" node --input-type=module <<'JS'
import { writeFileSync } from 'node:fs';
const metadata = { version: process.env.VERSION, commit: process.env.REVISION, demo: true };
writeFileSync('apps/web/dist/version.json', JSON.stringify(metadata, null, 2) + '\n');
writeFileSync(process.env.OUTPUT + '/release.json', JSON.stringify({ ...metadata, localImage: `estantegil-web:${metadata.version}`, intendedRegistryImage: `ghcr.io/erickgustavo2025/estantegil-web:${metadata.version}` }, null, 2) + '\n');
JS
tar -C apps/web/dist -czf "$output/estantegil-web-$version.tar.gz" .
docker build --build-arg "VERSION=$version" --build-arg "VCS_REF=$revision" --tag "$image" --file apps/web/Dockerfile .
bash scripts/smoke-container.sh "$image"
docker image inspect "$image" > "$output/image-metadata.json"
docker save "$image" | gzip > "$output/estantegil-web-image-$version.tar.gz"
(
  cd "$output"
  sha256sum ./*.tar.gz release.json image-metadata.json > SHA256SUMS
)
echo "Artefatos preparados em $output"
