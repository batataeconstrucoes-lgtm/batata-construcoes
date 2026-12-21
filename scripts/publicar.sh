#!/usr/bin/env bash
# Publica tudo: envia o código (main) e o site montado (gh-pages) para o GitHub.
# Uso: bash scripts/publicar.sh
# Troca temporariamente o gh para a conta do Batata e volta para a conta anterior no fim.
set -euo pipefail
cd "$(dirname "$0")/.."

USUARIO="batataeconstrucoes-lgtm"
REPO="https://github.com/${USUARIO}/batata-construcoes.git"

ANTERIOR="$(gh api user --jq .login 2>/dev/null || true)"
voltar() { [ -n "$ANTERIOR" ] && [ "$ANTERIOR" != "$USUARIO" ] && gh auth switch -h github.com -u "$ANTERIOR" >/dev/null 2>&1 || true; }
trap voltar EXIT
[ "$ANTERIOR" != "$USUARIO" ] && gh auth switch -h github.com -u "$USUARIO" >/dev/null

# 1) Código
git push -q origin main

# 2) Site + app (GitHub Pages lê a branch gh-pages)
bash scripts/montar-site.sh
cd _site
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="Batata Construções" -c user.email="${USUARIO}@users.noreply.github.com" \
  commit -q -m "Publicação $(date '+%d/%m/%Y %H:%M')"
git push -q -f "$REPO" gh-pages
rm -rf .git
echo "Publicado. Em 1 a 2 minutos: https://${USUARIO}.github.io/batata-construcoes/"
