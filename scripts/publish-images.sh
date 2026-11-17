#!/usr/bin/env bash
# Constrói as imagens da API e do site e as publica no GHCR com as tags "main" e "sha-<commit>".
# Roda na CI depois que as verificações passam na main. Localmente, DRY_RUN=1 só constrói.
set -euo pipefail
project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$project_root"

revision="${REVISION:-$(git rev-parse HEAD)}"
short="${revision:0:12}"
owner="${GITHUB_REPOSITORY_OWNER:-erickgustavo2025}"
owner="${owner,,}"
version="main-$short"
api="ghcr.io/$owner/estantegil-api"
web="ghcr.io/$owner/estantegil-web"

# A Altare só roda linux/amd64; o runner da CI já é amd64.
docker build --build-arg "VERSION=$version" --build-arg "VCS_REF=$revision" \
  --tag "$api:main" --tag "$api:sha-$short" apps/api
docker build --build-arg "VERSION=$version" --build-arg "VCS_REF=$revision" \
  --tag "$web:main" --tag "$web:sha-$short" --file apps/web/Dockerfile .

if [[ "${DRY_RUN:-}" == 1 ]]; then
  echo "DRY_RUN: construídas, sem publicar: $api:main $api:sha-$short $web:main $web:sha-$short"
  exit 0
fi

for image in "$api" "$web"; do
  docker push "$image:main"
  docker push "$image:sha-$short"
done
docker image inspect "$api:main" "$web:main" --format '{{index .RepoTags 0}} {{json .RepoDigests}}'
