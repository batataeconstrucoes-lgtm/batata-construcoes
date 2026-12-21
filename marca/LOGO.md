# Logo: provisório

O logo atual (casa minimalista + **BATATA CONSTRUÇÕES**) é **provisório**. O definitivo vai ser feito à parte
(ChatGPT/designer). Site e app só usam os arquivos abaixo. Para trocar, substitua cada um mantendo **o mesmo nome**
e faça push.

| Arquivo | Uso | Formato |
|---|---|---|
| `logo-ativo.svg` | topo do site, PDF do orçamento, telas do app | SVG horizontal, fundo transparente |
| `logo-ativo-negativo.svg` | rodapé do site / fundos escuros | SVG horizontal, cores claras |
| `logo-mono.svg` | carimbo, adesivo, uma cor | SVG |
| `logo-vertical.svg` | avatar, materiais impressos | SVG |
| `icone-ativo.svg` | ícone quadrado (avatar do Instagram) | SVG 512x512 com fundo |
| `icones/favicon.svg`, `icones/favicon-32.png` | aba do navegador | quadrado |
| `icones/icon-192.png`, `icones/icon-512.png` | ícone do app instalado | PNG quadrado com fundo |
| `icones/maskable-512.png` | ícone do app no Android (recorte redondo) | PNG 512, desenho dentro dos 80% centrais |
| `icones/apple-touch-icon.png` | ícone no iPhone | PNG 180x180 |
| `og.png` | prévia do link no WhatsApp/Facebook | PNG 1200x630 |

Se o logo novo vier só em PNG, peça também a versão SVG (ou PNG grande, com fundo transparente).
Depois de trocar, aumente a versão do cache do app (`CACHE` em `app/sw.js`) para os celulares baixarem o novo.

Para regenerar o provisório: `python3 scripts/gerar-logos.py` (usa o Google Chrome para criar os PNGs).
