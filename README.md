# Batata Construções

Presença digital da **Batata Construções** (reformas, pisos, alvenaria e hidráulica em Porto Alegre/RS):
site institucional, app de orçamentos (PWA offline), marca e conteúdo.

| Pasta | O que tem |
|---|---|
| `marca/` | Logo provisório, ícones, `og.png`, `tokens.css` (cores e fontes), `LOGO.md` (como trocar) |
| `site/` | Site one-page, publicado na raiz do domínio |
| `app/` | PWA de orçamentos, publicado em `/orcamento/` |
| `conteudo/` | Textos do site, Instagram, Perfil da Empresa no Google, mensagens de WhatsApp |
| `dados/` | Tabela de preços de referência (seed do app) |
| `PENDENCIAS.md` | Placeholders a preencher e o que só o Rafael faz |

## Rodar localmente
Requisito: Python 3, que já vem no macOS.

```bash
bash scripts/montar-site.sh
```

```bash
python3 -m http.server 8080 -d _site
```

Abra `http://localhost:8080` (site) e `http://localhost:8080/orcamento/` (app).
O service worker só funciona em `localhost` ou HTTPS. No celular, use o endereço publicado (HTTPS).

Testes do app (cálculo, PDF, seed e service worker):

```bash
node --test "app/tests/*.test.js"
```

## Publicar (deploy automático)
Cada push na `main` dispara `.github/workflows/deploy.yml`, que monta `_site/` e publica no **GitHub Pages**
(gratuito). A configuração, feita uma única vez:

1. Crie um repositório no GitHub (ex.: `batata-construcoes`). Pode ser público; repositório privado com Pages
   exige plano pago.
2. Na pasta do projeto:
   ```bash
   git remote add origin https://github.com/SEU-USUARIO/batata-construcoes.git
   ```
   ```bash
   git push -u origin main
   ```
3. No GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Aguarde a action "Deploy" terminar (aba **Actions**). O endereço fica
   `https://SEU-USUARIO.github.io/batata-construcoes/`.

> Enquanto não houver domínio próprio, o site fica em um subcaminho (`/batata-construcoes/`). Site e app usam
> caminhos relativos para funcionar nos dois cenários.

### Domínio próprio (depois de registrar no registro.br)
O passo a passo do DNS está em `PENDENCIAS.md`, item 7. Resumo: crie o arquivo `CNAME` na raiz do repositório com
`batataconstrucoes.com.br`, configure o DNS no registro.br e marque "Enforce HTTPS" em Settings → Pages.

## Atualizar
- **Trocar o logo:** o atual é provisório. Substitua os arquivos listados em `marca/LOGO.md` (mesmos nomes) e
  aumente `CACHE` em `app/sw.js`. Cores ficam em `marca/tokens.css`.
- **Fotos de obras:** coloque em `site/img/obras/` e troque os placeholders `[FOTO OBRA N]` no `site/index.html`.
- **Tabela de preços inicial:** edite `dados/tabela-precos-referencia-poa-2026.csv` e rode
  `node scripts/gerar-seed.mjs`. Os preços que o Batata já salvou no celular continuam valendo.
- **Nova versão do app:** a cada deploy o service worker detecta a mudança e o app oferece "Atualizar".

## Equipe de agentes (Claude Code)
Os subagentes ficam em `.claude/agents/`: `marca-design`, `web-dev`, `app-dev`, `conteudo-seo` e `qa`.
As regras comuns estão em `CLAUDE.md`, e o briefing original em `PROMPT-Batata-Construcoes.md`.
