#!/bin/sh
# Gera um número de versão novo no site e no version.json (rodar antes de cada publicação)
set -e
cd "$(dirname "$0")/.."
V=$(date -u +%Y%m%d%H%M%S)
sed -i "s/const APP_VERSION='[^']*'/const APP_VERSION='$V'/" index.html
printf '{"v":"%s"}\n' "$V" > version.json
echo "$V"
