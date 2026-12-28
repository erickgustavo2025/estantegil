#!/usr/bin/env bash
# Publica um APK na página /baixar do site: copia o arquivo e grava tamanho e SHA-256.
# Uso: bash scripts/update-apk.sh caminho/do/app-debug.apk
set -euo pipefail
apk="${1:?Informe o caminho do APK}"
dest="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/apps/web/public/app"
mkdir -p "$dest"
cp "$apk" "$dest/EstanteGil.apk"
size="$(stat -c %s "$dest/EstanteGil.apk")"
sha="$(sha256sum "$dest/EstanteGil.apk" | cut -d' ' -f1)"
printf '{\n  "size": %s,\n  "sha256": "%s",\n  "updated": "%s"\n}\n' "$size" "$sha" "$(date -u +%Y-%m-%d)" > "$dest/app.json"
# O .gitignore bloqueia *.apk de propósito; este é o único que entra no repositório.
git add -f "$dest/EstanteGil.apk" "$dest/app.json"
echo "APK publicado: $size bytes, sha256 $sha"
