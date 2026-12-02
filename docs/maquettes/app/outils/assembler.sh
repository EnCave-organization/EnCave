#!/bin/sh
# Assemble la maquette dans un dossier servi en local, avec une enveloppe HTML complète (comme le fait l'artifact).
# Usage, depuis la racine du repo : sh docs/maquettes/app/outils/assembler.sh /tmp/maquette && (cd /tmp/maquette && python3 -m http.server 8765)
A=$(cd "$(dirname "$0")/.." && pwd)
O=${1:-/tmp/maquette-encave}
rm -rf "$O" && mkdir -p "$O" && cp "$A"/*.css "$A"/*.js "$O"/ && cp "$A/../../design-system/project/components/bundle.css" "$O/ds.css"
{ printf '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'; sed -n '1,/^<svg width/p' "$A/index.html" | sed '$d'; printf '</head><body>'; sed -n '/^<svg width/,$p' "$A/index.html"; printf '</body></html>'; } > "$O/index.html"
echo "Maquette assemblée dans $O"
