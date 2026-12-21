# Pendências

> Atualizado em 21/12/2026. Site, app, conteúdo e logo provisório estão prontos; o que segue depende de dados
> reais ou de ações que só o Rafael (ou o Batata) pode fazer.

## O que só o Rafael faz (em ordem sugerida)
- [ ] **1. Publicar:** criar o repositório no GitHub, dar push e ativar o Pages (passo a passo no `README.md`).
      Sem isso o app não abre no celular, porque o modo offline e o compartilhamento exigem HTTPS.
- [ ] **2. MEI:** abrir o MEI do Batata com CNAE de obras e reformas (ex.: 4399-1/03 obras de alvenaria,
      4330-4/05 aplicação de revestimentos, 4322-3/01 instalações hidráulicas; confira no Portal do Empreendedor
      quais ocupações o MEI permite) → preencher o `[CNPJ]` no site e nas Configurações do app.
- [ ] **3. Responder as perguntas do Batata** (seção abaixo) e trocar os placeholders do site.
- [ ] **4. Instalar o app** no celular do Batata: abrir `…/orcamento/` → "Adicionar à tela inicial" → preencher
      Configurações (nome, CNPJ, telefone, PIX, garantia) → fazer **um orçamento de teste e mandar para você
      mesmo pelo WhatsApp** (ver "Ainda não testado") → fazer o primeiro backup.
- [ ] **5. Revisar a tabela de preços** com o Batata usando 3 a 5 orçamentos reais que ele já fez. Ativar os itens
      que entraram desligados: atendimento mínimo, rodapé e caixa d'água.
- [ ] **6. Logo definitivo** (ChatGPT/designer): substituir os arquivos listados em `marca/LOGO.md`, mantendo os
      nomes, e aumentar `CACHE` em `app/sw.js`.
- [ ] **7. Domínio:** registrar `batataconstrucoes.com.br` (ou similar) no registro.br e apontar para o GitHub Pages:
  1. registro.br → domínio → **DNS → Editar zona** (use os servidores DNS do próprio registro.br).
  2. Crie 4 registros **A** para o domínio raiz (`@`): `185.199.108.153`, `185.199.109.153`,
     `185.199.110.153`, `185.199.111.153`.
  3. Crie um **CNAME** `www` → `SEU-USUARIO.github.io`.
  4. No repositório, crie o arquivo `CNAME` na raiz com `batataconstrucoes.com.br` e faça push.
  5. GitHub → Settings → Pages → Custom domain → informe o domínio → marque **Enforce HTTPS** (até 24h).
  6. Troque `[DOMINIO]` em `site/index.html`, `site/sitemap.xml` e `site/robots.txt` e faça push.
- [ ] **8. E-mail:** criar o Gmail (gratuito) ou o Google Workspace com o domínio (pago, opcional).
- [ ] **9. Instagram profissional e Perfil da Empresa no Google:** exigem verificação humana. Textos prontos em
      `conteudo/instagram.md` e `conteudo/google-perfil.md`. No Google, "atendo no local do cliente", **sem**
      endereço público. Escolher o @ entre as 3 opções.
- [ ] **10. Fotos:** substituir `[FOTO OBRA N]` assim que houver obras (com autorização do cliente), em
      `site/img/obras/`.

## Perguntas para o Batata
1. Faz orçamento grátis, ou cobra a visita (a tabela sugere R$ 80, abatido se fechar)?
2. Atende fim de semana ou à noite? Quais horários?
3. Quais bairros atende de fato? (O site mostra uma lista sugerida, marcada para confirmar.)
4. Qual o prazo e a cobertura da garantia?
5. Formas de pagamento: PIX, cartão, entrada mais entrega?
6. Compra o material para o cliente ou só cobra a mão de obra? (O site e o app preveem as duas formas.)
7. Aceita aparecer em foto ou vídeo no Instagram?
8. Na hidráulica, só serviços simples (torneira, vazamento, ponto de água) ou instalações maiores?
9. Quais pisos instala (cerâmico, porcelanato, laminado, vinílico)? Faz reforma completa de banheiro e cozinha?

## Placeholders a preencher
| Placeholder | Onde aparece | Quem fornece |
|---|---|---|
| `[WHATSAPP]` (só números, ex. `5551999999999`) / `[TELEFONE]` | site (botões, contato, JSON-LD), conteúdo | Batata |
| `[CNPJ]` | site (rodapé, JSON-LD); no app, em Configurações | MEI |
| `[EMAIL]` | site (contato, JSON-LD), Perfil no Google | Rafael |
| `[DOMINIO]` | site (canonical, Open Graph, JSON-LD, sitemap, robots) | Rafael |
| `[INSTAGRAM]` | site (galeria, contato, JSON-LD), conteúdo | Rafael |
| `[LINK GOOGLE PERFIL]` / `[LINK AVALIACAO]` | site (JSON-LD), mensagens de WhatsApp | Rafael, depois do Perfil |
| `[PRAZO GARANTIA]` | site (Como funciona, FAQ), conteúdo; no app, em Configurações | Batata |
| `[BAIRROS ATENDIDOS - CONFIRMAR COM O BATATA]` | site (área de atendimento) | Batata |
| `[HORÁRIOS DE ATENDIMENTO…]` | site (FAQ, contato) | Batata |
| `[ORÇAMENTO GRÁTIS? …]` / `[FORMAS DE PAGAMENTO …]` | site (FAQ) | Batata |
| `[FOTO OBRA 1..6]`, `[TIPO DE SERVIÇO] em [BAIRRO]` | site (galeria) | Batata, depois das obras |
| `[FOTO BATATA]`, `[FRASE PESSOAL DO BATATA, OPCIONAL]` | conteúdo (Instagram) | Batata |
| Chave PIX | app (Configurações) | Batata |

Para achar todos no código: `grep -rn "\[[A-ZÇÃÕÉ ]*\]" site conteudo`.

## Ainda não testado (precisa de celular real)
- Compartilhar o PDF direto no WhatsApp (Web Share com arquivo): testado só no Chrome simulado. No iPhone, se não
  abrir o WhatsApp com o PDF, o app baixa o arquivo e oferece um botão para abrir a conversa (o Batata anexa à mão).
- Botão "Tirar foto" com a câmera de verdade.
- Instalação como app ("Adicionar à tela inicial") e os ícones no Android e no iPhone.
- Aviso "Atualizar" quando sair versão nova.
- Lighthouse do site (meta ≥ 90): rodar no Chrome → DevTools → Lighthouse → Mobile, depois de publicado.
