#!/usr/bin/env bash
# Publica tudo: envia o código (main) e o site montado (gh-pages) para o GitHub do Batata.
# Uso: bash scripts/publicar.sh
# Usa SOMENTE a conta batataeconstrucoes-lgtm: pega o token dela e usa só neste envio.
# Não troca a conta ativa do gh nem usa qualquer outra conta deste Mac.
set -euo pipefail
cd "$(dirname "$0")/.."

USUARIO="batataeconstrucoes-lgtm"
REPO="https://github.com/${USUARIO}/batata-construcoes.git"
TOKEN="$(gh auth token -h github.com -u "$USUARIO")"

# Credencial só para este comando: ignora qualquer outra configurada no Mac.
enviar() {
  GIT_TOKEN="$TOKEN" git -c credential.helper= \
    -c credential.helper='!f() { echo username=x-access-token; echo "password=$GIT_TOKEN"; }; f' "$@"
}

# 1) Código
enviar push -q "$REPO" main
git fetch -q "$REPO" main 2>/dev/null || true

# 2) Site + app (GitHub Pages lê a branch gh-pages)
bash scripts/montar-site.sh
cd _site
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="Batata Construções" -c user.email="${USUARIO}@users.noreply.github.com" \
  commit -q -m "Publicação $(date '+%d/%m/%Y %H:%M')"
enviar push -q -f "$REPO" gh-pages
rm -rf .git
echo "Publicado na conta ${USUARIO}: https://${USUARIO}.github.io/batata-construcoes/"
