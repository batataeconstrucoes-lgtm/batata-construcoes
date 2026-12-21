# Plano de execução

| Fase | Quem | Entrega | Depende de |
|---|---|---|---|
| 1. Base | coordenador | estrutura, git, README, CLAUDE.md, agentes, deploy, PENDENCIAS | — ✅ |
| 2. Marca | `marca-design` | 3 propostas, previa.html, tokens.css, logo ativo (proposta 1), ícones, manual, templates | 1 |
| 3a. Conteúdo | `conteudo-seo` | textos do site, palavras-chave, Instagram, Google, WhatsApp | 1 |
| 3b. Site | `web-dev` | site one-page com SEO local | 2 (tokens/logo), 3a (textos; pode começar com rascunho) |
| 3c. App | `app-dev` | PWA offline, seed do CSV, PDF, backup, testes de cálculo | 2 (ícones; pode usar provisórios) |
| 4. QA | `qa` | QA-RELATORIO.md → rodada de correções pelos responsáveis | 3a–3c |
| 5. Fechamento | coordenador | deploy validado, PENDENCIAS final, resumo | 4 |

## Decisões
- **Host:** GitHub Pages via Actions (gratuito, sem conta extra além do GitHub).
- **Sem build:** HTML/CSS/JS puros; o único "build" é o `scripts/montar-site.sh`, que copia as pastas para `_site/`.
- **App:** vanilla JS com módulos ES, IndexedDB nativo e gerador de PDF próprio, sem bibliotecas de terceiros.
- **Marca trocável:** `marca/tokens.css` e `marca/logo-ativo.svg`.

## Custo de uso (plano Pro)
Cada subagente começa do zero e consome mais da cota. Para economizar: marca e conteúdo em sessões separadas
com Sonnet; app com Sonnet (a maior fase); QA com Sonnet só no fim.
