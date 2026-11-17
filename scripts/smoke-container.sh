#!/usr/bin/env bash
set -euo pipefail
image="${1:?Informe a imagem Docker a verificar}"
container_id="$(docker run --detach --read-only --tmpfs /tmp --tmpfs /etc/nginx/conf.d:uid=101,gid=101,mode=0755 --cap-drop ALL --security-opt no-new-privileges "$image")"
trap 'docker rm --force "$container_id" >/dev/null' EXIT
ready=false
for attempt in $(seq 1 30); do
  if docker exec "$container_id" wget -q -O /dev/null http://127.0.0.1:8080/health; then
    ready=true
    break
  fi
  sleep 1
done
if [[ "$ready" != true ]]; then
  docker logs "$container_id"
  exit 1
fi
docker exec "$container_id" wget -q -O - http://127.0.0.1:8080/ | grep -q 'EstanteGil'
docker exec "$container_id" wget -q -O - http://127.0.0.1:8080/version.json
docker exec "$container_id" wget -q -O /dev/null http://127.0.0.1:8080/brand/estantegil.png
runtime_uid="$(docker exec "$container_id" id -u)"
[[ "$runtime_uid" != 0 ]] || { echo 'O container não deve executar como root.' >&2; exit 1; }
echo "Container verificado: health, HTML, versão, marca e usuário sem root."
