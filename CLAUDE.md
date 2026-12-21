# Batata Construções: regras do projeto

Presença digital da **Batata Construções** (Rodrigo "Batata", reformas e pisos em Porto Alegre/RS)
e PWA de orçamentos. O briefing completo está em `PROMPT-Batata-Construcoes.md`, que é a fonte de verdade.
Mantenedor: Rafael.

## Regras inegociáveis (valem para todos os agentes)
- **Nada falso:** não invente depoimentos, avaliações, número de obras, anos de experiência, certificações nem
  fotos de "obras realizadas". Onde faltar um dado real, use um placeholder explícito (`[TELEFONE]`, `[CNPJ]`,
  `[WHATSAPP]`, `[EMAIL]`, `[INSTAGRAM]`, `[DOMINIO]`, `[FOTO OBRA 1]`…) e registre-o em `PENDENCIAS.md`.
- Imagem ilustrativa só quando estiver marcada visivelmente como ilustração. Prefira ícones e grafismos.
  Nunca use foto de banco de imagens como se fosse obra do Batata.
- Português do Brasil, tom próximo, direto e confiável, como fala um profissional de obra.
- O usuário final (Batata) tem pouca intimidade com tecnologia: botões grandes, poucas telas, texto claro.

## Decisões técnicas
- Sem build obrigatório e **sem bibliotecas de terceiros** (nada de npm, CDN ou download): HTML/CSS/JS puros.
  O app usa IndexedDB nativo (wrapper próprio) e um gerador de PDF próprio, para funcionar offline e não depender
  de nada externo.
- Marca trocável em um só lugar: variáveis CSS em `marca/tokens.css` e os arquivos listados em `marca/LOGO.md`.
  O logo atual é **provisório** (casa minimalista); o definitivo será feito à parte. Nunca embutir o logo no código:
  sempre referenciar os arquivos de `marca/`.
- Deploy: GitHub Pages via GitHub Actions a cada push na `main`. `site/` vira a raiz e `app/` vira `/orcamento/`
  (ver `.github/workflows/deploy.yml`). Por isso todo caminho dentro do app é **relativo**.
- Testes de QA: viewport 375px, modo offline, geração do PDF, acessibilidade e Lighthouse mobile ≥ 90.
- Custo zero: nada de serviço pago, chave de API ou plano além do gratuito.

## Estrutura
```
marca/     logo SVG/PNG, tokens.css, manual-de-marca.md, templates de post, previa.html
site/      site one-page
app/       PWA de orçamentos
conteudo/  instagram.md, google-perfil.md, mensagens-whatsapp.md
dados/     tabela-precos-referencia-poa-2026.csv (seed; separador ;)
```
