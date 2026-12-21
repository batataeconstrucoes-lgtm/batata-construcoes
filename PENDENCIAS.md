# Pendências

> Versão inicial (20/12/2026). Os agentes acrescentam os placeholders conforme forem criando; a versão final sai
> no fim do projeto.

## Placeholders a preencher
| Placeholder | Onde aparece | Quem fornece |
|---|---|---|
| `[CNPJ]` | site (JSON-LD, rodapé), app (configurações) | MEI do Batata |
| `[WHATSAPP]` / `[TELEFONE]` | site (botões, JSON-LD), app, conteúdo | Batata |
| `[EMAIL]` | site, Perfil no Google | Rafael (item 3) |
| `[DOMINIO]` | site (canonical, OG, sitemap) | Rafael (item 2) |
| `[INSTAGRAM]` | site, conteúdo | Rafael (item 4) |
| `[FOTO OBRA 1..N]` | site (galeria), posts antes/depois | Batata, depois das primeiras obras |
| `[PRAZO GARANTIA]` | site (FAQ), app (texto padrão) | Batata |
| `[CHAVE PIX]` | app (configurações) | Batata |

## O que só o Rafael faz
- [ ] **1. MEI:** abrir o MEI do Batata com CNAE de obras e reformas (ex.: 4399-1/03 obras de alvenaria,
      4330-4/04 serviços de pintura, 4322-3/01 instalações hidráulicas; confira quais são permitidos ao MEI no
      Portal do Empreendedor) → preencher o `[CNPJ]` no site e nas configurações do app.
- [ ] **2. Domínio:** registrar `batataconstrucoes.com.br` (ou similar) no registro.br e apontar o DNS para o
      GitHub Pages:
  1. registro.br → domínio → **DNS → Editar zona** (use os servidores DNS do próprio registro.br).
  2. Crie 4 registros **A** para o domínio raiz (`@`): `185.199.108.153`, `185.199.109.153`,
     `185.199.110.153`, `185.199.111.153`.
  3. Crie um **CNAME** `www` → `SEU-USUARIO.github.io`.
  4. No repositório, crie o arquivo `CNAME` na raiz com `batataconstrucoes.com.br` e faça push (o deploy copia
     o arquivo).
  5. GitHub → Settings → Pages → Custom domain → informe o domínio → aguarde a verificação → marque
     **Enforce HTTPS** (pode levar até 24h).
  6. Troque `[DOMINIO]` no site e faça push.
- [ ] **3. E-mail:** criar o Gmail (gratuito) ou o Google Workspace com o domínio (pago, opcional).
- [ ] **4. Instagram profissional e Perfil da Empresa no Google:** exigem verificação humana. Use os textos de
      `conteudo/instagram.md` e `conteudo/google-perfil.md`. No Google, marque "atendo os clientes no local
      deles" e **não** exiba endereço.
- [ ] **5. Escolher o logo** em `marca/previa.html` (até lá vale a proposta 1).
- [ ] **6. Instalar o app** no celular do Batata (abrir `/orcamento/` → "Adicionar à tela inicial"), preencher as
      configurações e fazer o primeiro backup.
- [ ] **7. Revisar a tabela de preços** com o Batata usando 3 a 5 orçamentos reais que ele já fez. Ativar os itens
      marcados "DEFINIR/CONFIRMAR COM BATATA" (atendimento mínimo, rodapé, caixa d'água).
- [ ] **8. Fotos:** substituir os placeholders assim que houver obras (com autorização do cliente).
- [ ] **Deploy:** criar o repositório no GitHub e ativar o Pages (passo a passo no `README.md`).
