# Projeto: Batata Construções — presença digital completa + app de orçamentos

> Prompt para o Claude Code. Cole este arquivo inteiro e anexe também `tabela-precos-referencia-poa-2026.csv` na pasta do projeto.

## 1. Contexto

Sou o Rafael, profissional de comunicação e audiovisual. Estou montando do zero a presença digital do meu amigo **Rodrigo, o "Batata"**, que atua com construção civil e reformas em **toda Porto Alegre/RS**.

- **Marca:** Batata Construções
- **Serviços:** reformas em geral, **pisos (especialidade)**, alvenaria completa, hidráulica e manutenções em geral
- **Situação:** o MEI está sendo aberto nesta semana. Ainda **não há fotos de obras**, telefone/CNPJ definidos nem domínio registrado.
- **Perfil do Batata:** tem pouca familiaridade com tecnologia. Tudo o que ele for usar precisa ser **muito simples, com botões grandes, poucas telas e em português claro**. Eu (Rafael) faço a manutenção.
- **Meu objetivo:** deixar tudo organizado e o **mais automatizado possível para mim**: um repositório, deploy automático e uma lista curta do que só eu posso fazer manualmente.

## 2. Monte a equipe (subagentes)

Crie subagentes em `.claude/agents/` e coordene o trabalho entre eles. Você é o **coordenador**: planeja, distribui as tarefas, revisa e integra.

| Agente | Responsabilidade |
|---|---|
| `marca-design` | Logotipo (SVG), paleta, tipografia, mini manual de marca, ícones do app e templates de post |
| `web-dev` | Site institucional estático, rápido, mobile-first, SEO local |
| `app-dev` | App de orçamentos (PWA): dados, telas, PDF e modo offline |
| `conteudo-seo` | Textos do site, bio e posts do Instagram, descrição do Perfil da Empresa no Google, palavras-chave locais |
| `qa` | Testa tudo no celular (viewport 375px), offline, PDF, acessibilidade e Lighthouse. Lista os bugs e devolve para quem fez |

Regras para todos:
- **Nada falso:** não invente depoimentos, avaliações, número de obras, anos de experiência, fotos de "obras realizadas" nem certificações. Onde faltar um dado real, use um placeholder claro, como `[TELEFONE]`, `[CNPJ]` ou `[FOTO OBRA 1]`, e liste os placeholders em `PENDENCIAS.md`.
- Use imagens ilustrativas apenas quando estiverem claramente marcadas como ilustração, ou ícones e grafismos. Nunca use foto de banco de imagens como se fosse uma obra do Batata.
- Todo texto em português do Brasil, num tom próximo, direto e confiável, de quem conversa como um profissional de obra.

## 3. Estrutura do repositório

```
batata-construcoes/
├── marca/          # logo SVG/PNG, paleta, manual-de-marca.md, templates de post
├── site/           # site institucional
├── app/            # PWA de orçamentos
├── conteudo/       # instagram.md, google-perfil.md, textos
├── dados/          # tabela-precos-referencia-poa-2026.csv (seed)
├── PENDENCIAS.md   # placeholders + o que só o Rafael pode fazer
└── README.md       # como rodar, publicar e atualizar
```

Inicialize com git. Configure **deploy automático** (GitHub Pages, Cloudflare Pages ou Netlify, no plano gratuito) a cada push na `main`, com o site na raiz e o app em `/orcamento`. Documente no README os passos de conexão que eu preciso fazer.

## 4. Entregas

### 4.1 Marca (`marca-design`)
- **3 propostas de logotipo** em SVG, de conceito diferente. Ideias: o apelido "Batata" de forma simpática e profissional, piso/ladrilho, prumo, colher de pedreiro. Ele precisa funcionar em tamanho pequeno (avatar do Instagram, favicon) e em uma cor só (adesivo, camiseta, carimbo de orçamento).
- Para cada uma: versão horizontal, versão vertical, ícone quadrado e versão monocromática.
- Paleta (3 a 5 cores com HEX), duas fontes do Google Fonts e `manual-de-marca.md` de 1 página.
- Templates de post para o Instagram (1080x1350) em HTML/SVG editável: antes e depois, dica rápida, serviço em destaque e "orçamento sem compromisso".
- Gere um `previa.html` mostrando as 3 propostas lado a lado para eu escolher. Até eu escolher, use a proposta 1 no resto do projeto, num lugar fácil de trocar (variáveis CSS e um único arquivo de logo).

### 4.2 Site (`web-dev` + `conteudo-seo`)
- Uma página só (one-page), estática e leve, sem framework pesado (HTML/CSS/JS ou Astro).
- Seções: topo com chamada + botão WhatsApp; serviços (Pisos em destaque, Alvenaria, Hidráulica, Reformas, Manutenção); como funciona (contato → visita → orçamento → obra); galeria (pronta para receber fotos reais, com placeholders por enquanto); área de atendimento (Porto Alegre, com os bairros em texto); perguntas frequentes; contato.
- **Botão flutuante de WhatsApp** com mensagem pré-preenchida ("Olá, vim pelo site e quero um orçamento").
- SEO local: title e description com "pedreiro / reformas / piso em Porto Alegre", Schema.org `HomeAndConstructionBusiness` com placeholders, sitemap.xml, robots.txt, Open Graph e favicon.
- Meta: Lighthouse ≥ 90 em todas as categorias no mobile.
- Link discreto "Área do Batata" para `/orcamento`.

### 4.3 App de orçamentos — PWA (`app-dev`)

**Objetivo:** o Batata vai na obra, abre o app no celular, cadastra o cliente, adiciona os serviços (com foto e metragem), e o app calcula e gera um **PDF profissional com a logo** para mandar pelo WhatsApp.

**Tecnologia:**
- PWA instalável (manifest + service worker), **funciona 100% offline**.
- Vanilla JS ou um framework leve (Preact/Svelte). Dados em **IndexedDB** (Dexie.js).
- PDF gerado no próprio aparelho (jsPDF ou pdfmake). Envio pela **Web Share API**, que abre direto o WhatsApp com o PDF, e download como alternativa.
- Fotos tiradas pela câmera, **comprimidas** (máx. ~1280px, JPEG ~70%) antes de salvar.
- Sem login e sem servidor na v1.

**Telas (no máximo 5, com botões grandes e texto grande):**
1. **Início:** botão gigante "Novo orçamento" + lista dos orçamentos recentes com status por cor.
2. **Orçamento:**
   - Dados do cliente: nome, WhatsApp, endereço/bairro e observações.
   - **Adicionar item:** escolher o serviço da tabela (busca por nome ou por categoria) ou criar um item livre.
   - Para cada item: **modalidade** (m², metro linear, unidade/ponto, diária, hora, empreitada/preço fechado, percentual), quantidade, preço unitário (vem o "sugerido" da tabela, editável), foto(s) opcional(is) e observação.
   - **Calculadora de área** dentro do item: largura x comprimento, com vários retângulos somados e % de perda opcional para pisos (padrão 10%).
   - **Materiais:** alternar entre "material por conta do cliente" e "material incluso". Quando for incluso, lista de materiais com quantidade e valor.
   - Ajustes: deslocamento, acréscimo (%), desconto (R$ ou %) e caçamba/entulho.
   - Total sempre visível no rodapé.
   - Prazo estimado (dias), validade (padrão 15 dias), forma de pagamento (texto livre com modelos: "50% na entrada e 50% na entrega", "semanal conforme medição", "à vista com desconto").
3. **Prévia do PDF** → botão "Enviar pelo WhatsApp".
4. **Tabela de preços:** lista editável (adicionar, editar, desativar). Começa com o seed do CSV, mostrando mínimo/sugerido/máximo como dica. O preço que o Batata salvar passa a valer.
5. **Configurações:** dados da empresa (nome, CNPJ, telefone, chave PIX como texto), logo, texto padrão de garantia e condições, numeração inicial, e **Backup** (exportar/importar JSON + aviso se o último backup tiver mais de 7 dias).

**Regras de negócio:**
- Numeração automática: `ORC-AAAA-001`.
- Status: Rascunho → Enviado → Aprovado → Em obra → Concluído → Pago (ou Recusado).
- Botão **"Duplicar orçamento"**, para servir de modelo em obras parecidas.
- Ao aprovar, botão "Gerar recibo" (PDF simples com valor recebido e data).
- Arredondamento a R$ 5 opcional.
- Separar no PDF **Mão de obra** e **Materiais**, com subtotais.

**PDF (A4, retrato, limpo):** logo e dados da empresa; nº e data; dados do cliente; tabela de itens (descrição, quantidade + unidade, valor unitário, total); miniaturas das fotos em uma página de anexo; subtotais, ajustes e total em destaque; prazo, validade, pagamento e garantia; linha para assinatura de "De acordo". Fonte legível, com corpo de texto ≥ 10pt.

**Importar a tabela de preços:** leia `dados/tabela-precos-referencia-poa-2026.csv` (separador `;`) e gere o seed. Itens marcados "DEFINIR COM BATATA" entram desativados, com aviso.

**v2 (só deixar preparado e documentado, sem implementar agora):** sincronização na nuvem (Supabase ou Google Sheets) para o Rafael acompanhar, cadastro de clientes recorrentes e relatório mensal de orçamentos/aprovados/faturado.

### 4.4 Conteúdo (`conteudo-seo`) → pasta `conteudo/`
- `instagram.md`: 3 opções de @ (verificar disponibilidade é tarefa minha), bio com até 150 caracteres, destaques (Pisos, Alvenaria, Hidráulica, Antes/Depois, Orçamento) e **12 primeiras ideias de post** com legenda e hashtags locais (#portoalegre #reformaspoa etc.). Priorize posts que funcionam sem fotos de obra: dicas, "você sabia", bastidores e apresentação do Batata.
- `google-perfil.md`: categoria principal e secundárias, descrição de até 750 caracteres, lista de serviços com descrição curta, área de atendimento (Porto Alegre, sem endereço público se ele atende em domicílio) e mensagem padrão para pedir avaliação a clientes **reais** depois da obra.
- `mensagens-whatsapp.md`: respostas prontas (primeiro contato, agendar visita, envio de orçamento, follow-up em 3 dias, pós-obra pedindo avaliação).

## 5. O que só o Rafael faz (gere um checklist em `PENDENCIAS.md`)
1. Abrir o MEI do Batata (CNAE de obras/reformas) → preencher o CNPJ no site e no app.
2. Registrar o domínio no registro.br (ex.: `batataconstrucoes.com.br`) e apontar o DNS para o host do deploy (com o passo a passo exato).
3. Criar o e-mail (Gmail ou Google Workspace com o domínio).
4. Criar o Instagram profissional e o Perfil da Empresa no Google (exigem verificação humana).
5. Escolher o logo em `marca/previa.html`.
6. Instalar o app no celular do Batata ("Adicionar à tela inicial") e fazer o primeiro backup.
7. Revisar a tabela de preços com o Batata usando 3 a 5 orçamentos reais que ele já fez.
8. Substituir os placeholders de fotos assim que houver obras.

## 6. Ordem de execução
1. Coordenador cria a estrutura, o README e os agentes, e mostra o plano.
2. `marca-design` entrega as 3 propostas (eu escolho depois; segue com a 1).
3. Em paralelo: `web-dev` + `conteudo-seo` (site e textos) e `app-dev` (PWA).
4. `qa` testa e devolve as correções → rodada de ajustes.
5. Deploy configurado, `PENDENCIAS.md` final e um resumo do que ficou pronto e do que depende de mim.

**Critério de pronto:** abro o link do app no celular, instalo, crio um orçamento com 3 itens (um por m² com calculadora de área, uma diária e um ponto hidráulico, um deles com foto), gero o PDF e compartilho no WhatsApp, tudo **sem internet** depois da primeira abertura.
