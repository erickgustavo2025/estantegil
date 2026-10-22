#!/usr/bin/env bash
set -euo pipefail
project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$project_root"
version="$(node scripts/check-version.mjs "${1:?Informe a versão da imagem}")"
revision="$(git rev-parse HEAD)"
local_image="estantegil-web:$version"
registry_image="ghcr.io/erickgustavo2025/estantegil-web"
image_revision="$(docker inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$local_image")"
[[ "$image_revision" == "$revision" ]] || { echo 'A imagem não corresponde ao commit atual.' >&2; exit 1; }
registry_config="$(mktemp -d /tmp/estantegil-registry.XXXXXX)"
trap 'if [[ -f "$registry_config/config.json" ]]; then unlink "$registry_config/config.json"; fi; rmdir "$registry_config"' EXIT
gh auth token | docker --config "$registry_config" login ghcr.io --username erickgustavo2025 --password-stdin
docker tag "$local_image" "$registry_image:$version"
docker --config "$registry_config" push "$registry_image:$version"
docker tag "$local_image" "$registry_image:sha-${revision:0:12}"
docker --config "$registry_config" push "$registry_image:sha-${revision:0:12}"
# Pré-releases nunca alteram latest.
if [[ "$version" != *-* ]]; then
  docker tag "$local_image" "$registry_image:latest"
  docker --config "$registry_config" push "$registry_image:latest"
fi
docker image inspect "$registry_image:$version" --format '{{json .RepoDigests}}'
