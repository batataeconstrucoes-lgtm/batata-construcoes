#!/usr/bin/env bash
# Monta _site/ para publicação: site na raiz, app em /orcamento/, marca em /marca/.
# Usado pelo GitHub Actions e para testar localmente.
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf _site
mkdir -p _site/orcamento _site/marca

cp -R site/. _site/
cp -R app/. _site/orcamento/
cp -R marca/. _site/marca/
[ -f CNAME ] && cp CNAME _site/CNAME

# Remove arquivos que não devem ir para o ar
find _site -name '.gitkeep' -delete
rm -rf _site/orcamento/tests _site/orcamento/scripts
rm -f _site/orcamento/package.json
touch _site/.nojekyll

# Versão no endereço do CSS/JS: quando o arquivo muda, o navegador é obrigado a baixar o novo
for arq in estilo.css script.js marca/tokens.css; do
  v=$(git hash-object "_site/$arq" | cut -c1-8)
  sed -i.bak "s|\"$arq\"|\"$arq?v=$v\"|" _site/index.html
done
rm -f _site/index.html.bak

echo "Montado em _site/ ($(find _site -type f | wc -l | tr -d ' ') arquivos)"
