# Repaginada do site: auditoria e proposta

Data: 21/12/2026. Analisado: site no ar (https://batataeconstrucoes-lgtm.github.io/batata-construcoes/), `site/index.html`, `site/estilo.css`, `site/script.js`, `marca/tokens.css`.
Prints (fora do git, em `.playwright-mcp/`): `auditoria-375.jpg` (celular) e `auditoria-1280.jpg` (desktop).
Nada em `site/`, `app/` ou `marca/` foi alterado.

---

## Resumo para decidir (Rafael)

- **O que está bom:** texto honesto e claro, sem promessa inventada; paleta grafite/dourado/tijolo tem personalidade; frases como "Fica reto, fica firme." e "Se for com o Batata, ele diz. Se não for, ele também diz." soam como gente de obra. Manter.
- **O que dá cara de template:** é o esqueleto de landing page padrão (faixa escura com título + botão → card "Destaque" → grade 2×2 de cards com ícone → 4 passos numerados em bolinha → pílulas de bairros → sanfona de FAQ → faixa escura de contato). Nenhuma seção mostra **quem** é o Rodrigo nem **como** ele trabalha. No desktop, metade direita do topo fica vazia.
- **Direção proposta:** "caderno de obra". Grafismos que só um site de pedreiro teria (rejunte, cotas de medida, linha de prumo, régua), voz em primeira pessoa do Rodrigo, piso como seção própria e o PDF de orçamento (que o app já gera) como prova concreta.
- **Decisões que só você toma:**
  1. Voz: primeira pessoa ("Sou o Rodrigo…") ou terceira ("o Batata…")? Recomendo primeira pessoa. Hoje está misturado.
  2. Topo com foto real do Rodrigo (feita por você, com celular) ou só grafismo até ter a foto? Recomendo agendar a foto: é o que mais tira a cara de IA.
  3. Usar fotos de banco só como **textura de fundo**, ou também como imagem com legenda "Imagem ilustrativa"? Recomendo só textura (ou nem isso): foto de banco em site de pedreiro é justamente o que parece genérico.
- **Ordem sugerida:** fazer o bloco "Rápido" (só CSS e texto, sem foto) agora; "Médio" quando a voz estiver decidida; "Maior" depende de fotos reais e do domínio.

---

## 1. Diagnóstico: o que soa genérico ou "feito por IA"

### Estrutura e ritmo
| # | Problema | Onde | Por que parece template |
|---|---|---|---|
| D1 | Sequência de seções idêntica a qualquer landing gerada | página toda | Hero → serviços em cards → "como funciona" em 4 passos → FAQ → CTA final. É a ordem padrão de geradores. |
| D2 | Faixas alternadas escura/clara/escura de forma mecânica, todas com `padding: 64px` e o mesmo alinhamento à esquerda | `.secao`, `.escura`, `.clara` | Ritmo de "zebra": nenhuma seção tem peso diferente das outras. |
| D3 | Topo só com texto em bloco grafite | `.hero` | Sem pessoa, sem material, sem grafismo. No 1280px a metade direita fica vazia (print desktop). |
| D4 | Selo "DESTAQUE" num card branco com borda amarela | `.destaque .selo` | Rótulo de UI ("Destaque") não é fala de gente; é linguagem de painel. |
| D5 | Grade 2×2 de cards iguais com ícone de linha fina + título + 2 linhas | `.cards` | O clichê número 1 de site gerado. Ícones (tijolinho, gota, casinha, chave) são os mais óbvios para cada palavra. |
| D6 | 4 passos em caixas com número em círculo dourado | `.passos` | Padrão "How it works" de template SaaS. |
| D7 | 19 pílulas de bairro | `.bairros` | Lista para SEO com cara de tag cloud. "Zona Norte" aparece misturada a bairros (é região, não bairro). |
| D8 | FAQ com 8 itens, 4 deles respondem "vai escrito no orçamento" | `#perguntas` | Repetição soa evasiva e enche a página (visita, prazo, pagamento, garantia). |
| D9 | Rodapé com "Todos os direitos reservados" | `.rodape` | Frase de modelo, não acrescenta nada. |

### Texto e voz
| # | Problema | Exemplo |
|---|---|---|
| T1 | Voz misturada: terceira pessoa ("o Batata vai até você") com primeira ("Atendo em toda Porto Alegre", menu "Onde atendo") e plural ("Vocês compram o material?") | seções Atendimento e FAQ |
| T2 | Títulos de fórmula | "O que o Batata faz", "Do primeiro contato até a obra pronta", "Vamos conversar sobre a sua obra", "Perguntas frequentes" |
| T3 | H1 é o título de SEO, não uma frase | "Pedreiro e reformas em Porto Alegre" (bom para o Google, mas fica genérico como manchete; pode ficar como sobretítulo/kicker) |
| T4 | Nome do Rodrigo só aparece no fim, em "Responsável:" | contato |
| T5 | Quatro rótulos diferentes para o mesmo botão de WhatsApp | "Pedir orçamento no WhatsApp", "Quero orçar meu piso", "Chamar no WhatsApp", flutuante |

### Tipografia e cor
| # | Problema |
|---|---|
| V1 | Escala tímida: h2 e h3 quase do mesmo peso visual; todos os h3 têm o mesmo tamanho; não há nenhum elemento tipográfico "de assinatura" (número grande, medida, anotação). |
| V2 | Barlow Condensed + Barlow está certo para o ramo, mas é usado só de um jeito (negrito 700). Falta contraste (caixa-alta pequena espaçada para rótulos, monoespaçada para medidas). |
| V3 | Verde do WhatsApp domina todos os botões; o tijolo (cor da marca para botões) quase não aparece, e o dourado só em listras. A página fica com cara de "botão de WhatsApp" e não de Batata Construções. |
| V4 | Card de piso no desktop tem linha com ~120 caracteres (leitura cansa; ideal 60–75). |

### Detalhes técnicos vistos de passagem
- **Botão flutuante cobre o card de piso no celular** (canto superior direito do card, no print 375px). Também ocupa a área do botão "Quero orçar meu piso" ao rolar.
- Botão do topo quebra em duas linhas no 375px ("Pedir orçamento no / WhatsApp").
- Ícone do WhatsApp é um desenho próprio simplificado; parece "quase" o oficial. Ou usa o desenho oficial (marca do WhatsApp, permitido para indicar o canal) ou um balão de conversa neutro.
- CSS morto da galeria antiga: `.galeria`, `.foto-vazia`, `.aviso` e uma regra `.galeria` duplicada dentro da media query de `.cards`.

---

## 2. Proposta: direção "caderno de obra"

Ideia em uma linha: **o site deve parecer a prancheta do Rodrigo**: medidas anotadas, rejunte, prumo e um orçamento no papel. Nada de ícone genérico ou card flutuando.

### Grafismos de obra (todos em CSS/SVG próprio, sem biblioteca, custo zero)
- **Rejunte:** fundo de seção desenhado com `repeating-linear-gradient` imitando placas de porcelanato 60×60 com junta fina (cimento sobre cimento, bem sutil). Usar no topo e na seção de piso.
- **Cotas de medida:** linhas com setinhas e texto tipo `3,20 m`, em fonte monoespaçada do sistema (`ui-monospace`), como numa planta. Servem para separar seções e emoldurar títulos.
- **Linha de prumo / nível:** uma linha vertical dourada com o peso do prumo no fim, ligando os passos do "como funciona" (substitui as caixas com bolinha).
- **Régua:** divisor horizontal com marcações de centímetro (SVG pequeno repetido) no lugar das bordas retas.
- **Etiqueta de fita crepe:** rótulos curtos ("PISO", "ORÇAMENTO NO PAPEL") num retângulo bege levemente torto. Substitui o selo "DESTAQUE".
- Paleta: manter tokens. Botões principais em **tijolo** com ícone do WhatsApp; verde só no flutuante. Dourado para cotas, prumo e números.

### Tipografia
- Títulos: Barlow Condensed 700, maiores e mais apertados no topo (h1 até ~5rem no desktop), com **sobretítulo** em caixa-alta pequena espaçada (Barlow 600, 0.85rem, `letter-spacing: .12em`) que leva o texto de SEO ("PEDREIRO E REFORMAS · PORTO ALEGRE").
- Medidas e números: `ui-monospace` (zero download).
- Texto: manter Barlow 400 a 18px, largura máxima ~65 caracteres.
- Opcional, avaliar: Barlow Condensed 800 só no h1 (mesma família do Google Fonts, sem nova dependência).

### Nova ordem das seções
1. **Topo.** Duas colunas no desktop. Esquerda: sobretítulo SEO + manchete + subtítulo em primeira pessoa + um botão + telefone em texto. Direita: **foto real do Rodrigo** (quando houver) ou, até lá, um quadro de piso com rejunte e cotas desenhadas. No celular, a foto/grafismo vem abaixo do botão.
2. **Piso (seção própria, não card).** Título forte e três etapas técnicas com mini desenho de cota: "Confiro o nível do contrapiso" / "Meço e calculo a perda certa" / "Assento, nivelo e rejunto". Botão "Orçar meu piso".
3. **Outros serviços como lista de trabalho**, não cards: duas colunas com o nome do serviço à esquerda e exemplos à direita, separados por linha de régua. Sem ícones.
4. **Como trabalho**, com a linha de prumo ligando 4 etapas. Ao lado, **amostra do PDF de orçamento** gerado pelo próprio app, com dados claramente fictícios e carimbo "EXEMPLO". É prova real do processo, não depoimento inventado.
5. **Onde atendo**: texto corrido por regiões (Centro, Zona Sul, Zona Norte, Zona Leste), com os bairros em linha, sem pílulas. Mantém o SEO.
6. **Dúvidas**: 5 perguntas, respostas concretas (juntar visita/prazo/pagamento/garantia numa resposta só: "Tudo vai escrito no orçamento: …").
7. **Contato como cartão de visita**: nome, apelido, WhatsApp grande, e-mail, "atendo em domicílio". Rodapé enxuto (CNPJ quando o MEI sair).

### Microtextos (tom de pedreiro de Porto Alegre, sem caricatura)
Regra: fala simples e segura. Gauchês no máximo um toque, e só se for natural do Rodrigo (validar com ele). Evitar "solução", "qualidade", "excelência", "compromisso", "transformar seu lar".
Toda frase em primeira pessoa precisa ser verdadeira: **confirmar cada uma com o Rodrigo antes de publicar.**

| Onde | Hoje | Sugestão |
|---|---|---|
| Sobretítulo | (não tem) | PEDREIRO E REFORMAS · PORTO ALEGRE |
| H1 | Pedreiro e reformas em Porto Alegre | Piso reto, parede no prumo e preço no papel. |
| Subtítulo | Piso, alvenaria, hidráulica e reforma da sua casa… | Sou o Rodrigo, o Batata. Faço piso, alvenaria, hidráulica e reforma em Porto Alegre. Vou até aí, olho, meço e passo o orçamento por escrito. |
| Botão principal (único rótulo no site todo) | 4 rótulos diferentes | Chamar o Batata no WhatsApp |
| Apoio do botão | Atendimento em Porto Alegre, direto com o Batata. | Manda uma foto do lugar que já adianta a conversa. |
| Título piso | Instalação de piso | Piso é o meu forte |
| Título serviços | O que o Batata faz | Também faço |
| Nota serviços | (manter) | Não achou o seu serviço aqui? Me chama e explica. Se for comigo, eu digo. Se não for, também digo. |
| Como funciona | Do primeiro contato até a obra pronta | Como eu trabalho |
| Passo 3 | Orçamento por escrito. | Orçamento no papel. Mão de obra separada do material, com prazo e forma de pagamento. |
| Garantia | Garantia, prazo e forma de pagamento vão escritos… | Nada de combinado só de boca: vai tudo escrito antes de começar. |
| Contato | Vamos conversar sobre a sua obra | Me conta o que tu precisa / (ou, se preferir "você") Me conta o que você precisa |
| Rodapé | © 2026 … Todos os direitos reservados. | © 2026 Batata Construções · Porto Alegre/RS |

Obs.: "tu" é natural em POA, mas o site hoje usa "você". Escolher um e manter (recomendo "você" no site, mais neutro para quem chega pelo Google; "tu" fica para o Instagram, se o Rodrigo falar assim).

### Uso de fotos (regra do projeto)
- **Prioridade absoluta:** fotos reais tiradas por você (Rafael): retrato do Rodrigo com as ferramentas, mãos dele assentando piso, detalhes de obra em andamento. Isso entra como foto real, sem legenda de ilustração.
- Foto de banco: **nunca** em lugar que sugira obra do Batata (nada de "galeria", "antes/depois" ou ao lado de "meu trabalho"). Só como textura de fundo com sobreposição forte (grafite a 75–85%) ou com legenda visível "Imagem ilustrativa".
- Sem pessoas identificáveis, sem marcas, sem logotipo de fabricante de piso.

### Prioridades

**Rápido (só CSS e texto, 1 a 3 horas, sem foto):**
1. Definir a voz (primeira pessoa) e reescrever os textos da tabela acima.
2. Um único rótulo de botão; botões em tijolo; verde só no flutuante.
3. Corrigir o flutuante que cobre o card no celular (ex.: margem inferior/direita no conteúdo, ou ocultar o flutuante enquanto o botão do topo está visível; esta segunda exige um pouco de JS).
4. Sobretítulo SEO + manchete nova + telefone em texto no topo; botão do topo cabendo em 1 linha no 375px.
5. Trocar selo "DESTAQUE" por etiqueta "PISO" e tirar a sombra do card.
6. Fundo de rejunte em CSS no topo (preenche a metade vazia do desktop).
7. FAQ de 8 para 5; tirar "Zona Norte" das pílulas (ou agrupar por região); rodapé enxuto.
8. Limpar CSS morto (`.galeria`, `.foto-vazia`, `.aviso`).

**Médio (meio dia a um dia):**
1. Seção de piso própria com as 3 etapas e cotas desenhadas.
2. Serviços como lista com régua, sem cards e sem ícones.
3. "Como eu trabalho" com linha de prumo.
4. Amostra do PDF de orçamento do app, marcada "EXEMPLO", com dados fictícios óbvios.
5. Nova escala tipográfica (sobretítulos, monoespaçada para medidas, h1 maior).
6. Bairros em texto corrido por região.

**Maior (depende de terceiros ou de produção):**
1. Sessão de fotos real com o Rodrigo (retrato + mãos + obra). Substitui grafismo do topo.
2. Seção "Obras" com fotos reais e autorização dos clientes (antes/depois). Só quando existir.
3. Páginas por serviço para SEO local ("assentamento de porcelanato em Porto Alegre" etc.).
4. Domínio batataconstrucoes.com.br ativo (atualizar canonical, og:url, JSON-LD, sitemap).
5. Mapa esquemático de Porto Alegre em SVG próprio com as regiões atendidas.

---

## 3. Fotografias de banco: licenças e candidatas

### Licenças conferidas em 21/12/2026 (páginas lidas)
| Banco | Uso comercial | Atribuição | Restrições relevantes | Página |
|---|---|---|---|---|
| Unsplash | Sim | Não obrigatória | Não vender sem modificação relevante; não montar serviço concorrente. A página não fala de pessoas/marcas: aplicar a regra do projeto mesmo assim. **Fotos "Unsplash+" são pagas: não usar.** | https://unsplash.com/license |
| Pexels | Sim | Não obrigatória | Não vender cópia sem alteração; não sugerir endosso de pessoa/marca; pessoas identificáveis não podem aparecer de forma negativa; **não usar como parte de marca/nome comercial** (logo segue sendo próprio). | https://www.pexels.com/license/ |
| Pixabay | Sim | Não obrigatória | Não vender/distribuir a imagem isolada; marcas e logos reconhecíveis não podem ser usados comercialmente; não usar em marca/nome comercial. O resumo diz que vale o texto completo em https://pixabay.com/service/terms/ (não lido). | https://pixabay.com/service/license-summary/ |

Nenhuma página mostra data ou versão da licença. Reconferir no dia de usar e guardar o link da foto em `PENDENCIAS.md` ou num `marca/CREDITOS-FOTOS.md`.

### Candidatas (só links; nada foi baixado)
**Atenção:** a lista saiu do texto das páginas de busca (título/texto alternativo), **sem ver as imagens**. Antes de usar, abrir cada link e conferir: sem rosto, sem marca, sem selo Unsplash+, autor correto. Nos Pexels, o "autor" é o identificador que aparece no link de download, não o nome exibido; nos Pixabay 11, 16 e 20, o autor não foi confirmado.

| # | Banco | Link | Autor | O que mostra | Onde usar | Status |
|---|---|---|---|---|---|---|
| 1 | Unsplash | https://unsplash.com/photos/photo-of-gray-floor-tiles-n3GDA7mZVyU | Carl Raw | Piso cinza em close | Textura do topo / seção piso (fundo escurecido) | Conferir visualmente |
| 2 | Unsplash | https://unsplash.com/photos/white-and-brown-floor-tiles-yg-nrRoZcw0 | Glen Ardi | Piso branco e marrom | Faixa decorativa da seção piso | Conferir |
| 3 | Unsplash | https://unsplash.com/photos/sage-green-and-white-tiles-cB18uhhf43s | Bernard Hermant | Grade de azulejos verde-sálvia e branco | Post de Instagram (dica de paginação) | Conferir; cor foge da paleta |
| 4 | Pixabay | https://pixabay.com/photos/tiles-floor-ceramic-floor-tiles-2707684/ | rkit | Piso cerâmico | Textura alternativa | Conferir |
| 5 | Unsplash | https://unsplash.com/photos/an-old-red-brick-wall-with-white-mortar-lines-CChgFm_W5c4 | Wolfgang Weiser | Tijolo vermelho com junta branca | Fundo do item "Alvenaria" / contato | Conferir |
| 6 | Unsplash | https://unsplash.com/photos/weathered-brick-wall-with-plaster-Ny7UDRl2LZY | Dave Webb | Tijolo com reboco descascado | Fundo de "Manutenção" (reboco soltando) | Conferir; não pode parecer "obra mal feita do Batata" |
| 7 | Pexels | https://www.pexels.com/photo/a-brown-brick-wall-10900422/ | tomek-stab (não verificado) | Parede de tijolo em close | Textura | Conferir |
| 8 | Pexels | https://www.pexels.com/photo/photo-of-brickwall-1101125/ | mdsnmdsnmdsn (não verificado) | Tijolo com sombra forte | Textura escura (contato/rodapé) | Conferir |
| 9 | Unsplash | https://unsplash.com/photos/light-grey-concrete-wall-texture-jgP2szvR8xw | Pawel Czerwinski | Parede de concreto cinza-claro | **Melhor candidata a fundo geral** (combina com cimento #EEEAE3) | Conferir |
| 10 | Unsplash | https://unsplash.com/photos/a-close-up-of-a-gray-concrete-surface-ctXf1GVyf9A | Annie Spratt | Superfície de concreto | Fundo do topo escuro | Conferir |
| 11 | Pixabay | https://pixabay.com/photos/construction-material-plate-texture-1957315/ | andreas160578 (não confirmado) | Textura de concreto | Alternativa à 9 | Conferir autor e imagem |
| 12 | Unsplash | https://unsplash.com/photos/plain-white-textured-plaster-surface-R53t-Tg6J4c | NordWood Themes | Reboco branco texturizado | Fundo claro de FAQ/serviços | Conferir |
| 13 | Pexels | https://www.pexels.com/photo/tiling-equipment-laid-out-on-a-job-18861859/ | bimbim-sindu (não verificado) | Desempenadeira, trena e fita prontos para assentar | Seção piso, com legenda "Imagem ilustrativa" | Conferir marcas nas ferramentas |
| 14 | Unsplash | https://unsplash.com/photos/assortment-of-construction-tools-on-a-building-site-MlXFL3VBOhQ | Annie Spratt | Ferramentas de obra | "Como eu trabalho", com legenda | Conferir marcas |
| 15 | Pexels | https://www.pexels.com/photo/yellow-and-black-hand-tools-4312854/ | shvetsa (não verificado) | Ferramentas sobre fundo preto (serrote, nível, trena) | Post/Instagram; arriscado no site (ferramentas amarelo/preto costumam ter marca) | Conferir marcas |
| 16 | Pixabay | https://pixabay.com/photos/master-ok-putty-knife-construction-1501487/ | klimkin (não confirmado) | Espátula | Detalhe em "Manutenção" | Conferir autor e imagem |
| 17 | Pexels | https://www.pexels.com/photo/unfinished-wall-tiling-in-construction-site-29181495/ | sejio402 (não verificado) | Parede parcialmente revestida em obra | Só com legenda "Imagem ilustrativa"; risco de parecer obra do Batata | Conferir; usar com cuidado |
| 18 | Pexels | https://www.pexels.com/photo/a-person-inserting-tile-spacers-11806486/ | vladimirsrajber (não verificado) | Mãos de luva colocando espaçadores | Seção piso, com legenda | Só mãos; conferir |
| 19 | Pexels | https://www.pexels.com/photo/close-up-of-man-building-bricks-wall-19688828/ | gowtham-agm (não verificado) | Mãos assentando tijolo | Alvenaria, com legenda | Conferir se aparece rosto |
| 20 | Pixabay | https://pixabay.com/photos/building-tiler-ceramic-tiles-1080602/ | jarmoluk (não confirmado) | Azulejista com nível | Provavelmente descartar (pessoa) | Conferir; tendência a excluir |

Descartadas na busca: fotos Unsplash+ (pagas, da Getty), incluindo as mais próximas de "assentamento com argamassa"; uma foto com caminho "flagged" no Unsplash; ilustrações e vetores.

**Recomendação:** se for usar banco, ficar com 9 (fundo geral), 1 ou 10 (topo) e 5 (alvenaria), todas como textura escurecida, sem legenda necessária por não mostrarem "trabalho". Fotos com mãos/obra (13, 17–20) só com legenda "Imagem ilustrativa" e, de preferência, substituídas assim que houver fotos reais do Rodrigo. Antes de publicar, otimizar cada uma (WebP, ~1600px, < 150 KB) e salvar o link de origem.
