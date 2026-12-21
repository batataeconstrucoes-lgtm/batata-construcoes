#!/usr/bin/env bash
# Publica o site e o app no GitHub Pages (branch gh-pages).
# Uso: bash scripts/publicar.sh
# Monta _site/ (site na raiz, app em /orcamento/) e envia para a branch gh-pages do repositório.
set -euo pipefail
cd "$(dirname "$0")/.."

USUARIO="batataeconstrucoes-lgtm"
REPO="https://${USUARIO}@github.com/${USUARIO}/batata-construcoes.git"

bash scripts/montar-site.sh
cd _site
rm -rf .git
git init -q -b gh-pages
git config credential.https://github.com.username "$USUARIO"
git add -A
git -c user.name="Batata Construções" -c user.email="${USUARIO}@users.noreply.github.com" \
  commit -q -m "Publicação $(date '+%d/%m/%Y %H:%M')"
git push -q -f "$REPO" gh-pages
rm -rf .git
echo "Publicado. Em 1 a 2 minutos: https://${USUARIO}.github.io/batata-construcoes/"
