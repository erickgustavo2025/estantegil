#!/usr/bin/env bash
# Publica um APK numa versão do GitHub e aponta a página /baixar para ele.
# Uso: bash scripts/update-apk.sh caminho/do/app-debug.apk
# Precisa do GitHub CLI (gh) com acesso de escrita ao repositório.
set -euo pipefail
apk="${1:?Informe o caminho do APK}"
repo="erickgustavo2025/estantegil"
info="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/apps/web/src/features/download/app.json"
day="$(date -u +%Y-%m-%d)"
tag="app-$day"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp "$apk" "$tmp/EstanteGil.apk"
size="$(stat -c %s "$tmp/EstanteGil.apk")"
sha="$(sha256sum "$tmp/EstanteGil.apk" | cut -d' ' -f1)"
# Se já houver uma versão com a data de hoje, o gh para aqui e o app.json não muda.
gh release create "$tag" "$tmp/EstanteGil.apk" --repo "$repo" --prerelease --latest=false \
  --title "App Android de $day" \
  --notes "APK de teste do EstanteGil. Como instalar: https://estantegil.vercel.app/baixar

SHA-256: \`$sha\`"
printf '{\n  "url": "%s",\n  "size": %s,\n  "sha256": "%s",\n  "updated": "%s"\n}\n' \
  "https://github.com/$repo/releases/download/$tag/EstanteGil.apk" "$size" "$sha" "$day" > "$info"
echo "APK publicado em $tag: $size bytes, sha256 $sha"
echo "Falta enviar a mudança em apps/web/src/features/download/app.json."
