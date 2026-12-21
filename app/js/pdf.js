// Monta o modelo do documento (orçamento e recibo). Sem DOM: roda no navegador e no Node.
import { A4, larguraTexto, quebrarTexto, infoJpeg, dataUrlParaBytes } from "./pdf-writer.js";
import {
  calcularTotais, quantidadeItem, areaComPerda, brl, numero, dataBR, somarDias, MODALIDADES,
  valorPorExtenso, r2,
} from "./calculo.js";

const M = 40;
const LARG = A4.w - 2 * M;
const BAIXO = 790; // limite do conteúdo (rodapé fica abaixo)
const GRAFITE = [31, 35, 40], TIJOLO = [168, 64, 31], BATATA = [232, 163, 61];
const CIMENTO = [238, 234, 227], CINZA = [90, 90, 90], BRANCO = [255, 255, 255], LINHA = [200, 195, 187];
const CORPO = 10; // pt: corpo de texto nunca abaixo de 10

class Fluxo {
  constructor(cabecalhoContinuacao) {
    this.paginas = [];
    this.cont = cabecalhoContinuacao;
    this.nova(false);
  }
  nova(continuacao = true) {
    this.pag = { ops: [] };
    this.paginas.push(this.pag);
    this.y = 40;
    if (continuacao && this.cont) this.cont(this);
  }
  garantir(h) { if (this.y + h > BAIXO) this.nova(true); }
  op(o) { this.pag.ops.push(o); }
  texto(s, x, y, o = {}) { this.op({ t: "text", x, y, s: String(s), size: o.size || CORPO, bold: !!o.bold, cor: o.cor || GRAFITE, align: o.align }); }
  retangulo(x, y, w, h, fill, stroke, lw) { this.op({ t: "rect", x, y, w, h, fill, stroke, lw }); }
  linha(x1, y1, x2, y2, cor = LINHA, lw = 0.7) { this.op({ t: "line", x1, y1, x2, y2, cor, lw }); }
  /** Parágrafo com quebra de linha; retorna a altura usada. */
  paragrafo(s, x, w, o = {}) {
    const size = o.size || CORPO, lh = size * 1.35;
    const linhas = quebrarTexto(s, size, o.bold, w);
    for (const l of linhas) {
      this.garantir(lh);
      this.texto(l, x, this.y + size, { size, bold: o.bold, cor: o.cor });
      this.y += lh;
    }
  }
}

function imagemOp(img, x, y, w, h) {
  return { t: "img", x, y, w, h, jpeg: img.jpeg };
}

/** Converte data URL JPEG em {jpeg, w, h}. */
export function fotoParaImagem(dataUrl) {
  const jpeg = dataUrlParaBytes(dataUrl);
  const i = infoJpeg(jpeg);
  return { jpeg, w: i.w, h: i.h };
}

function cabecalhoEmpresa(fl, config, logo) {
  const topo = fl.y;
  let alturaLogo = 0;
  if (logo) {
    const maxW = 190, maxH = 58;
    const esc = Math.min(maxW / logo.w, maxH / logo.h);
    const w = logo.w * esc, h = logo.h * esc;
    fl.op(imagemOp(logo, M, topo, w, h));
    alturaLogo = h;
  }
  let y = topo + 10;
  const dir = A4.w - M;
  const linhas = [];
  if (!logo) linhas.push({ s: config.nome || "Batata Construções", bold: true, size: 13 });
  if (config.cnpj) linhas.push({ s: `CNPJ: ${config.cnpj}` });
  const tel = [config.telefone, config.whatsapp && config.whatsapp !== config.telefone ? config.whatsapp : ""].filter(Boolean).join(" / ");
  if (tel) linhas.push({ s: `Tel./WhatsApp: ${tel}` });
  if (config.email) linhas.push({ s: config.email });
  if (config.cidade) linhas.push({ s: config.cidade });
  for (const l of linhas) {
    fl.texto(l.s, dir, y + (l.size || CORPO), { align: "right", bold: l.bold, size: l.size });
    y += (l.size || CORPO) + 4;
  }
  fl.y = Math.max(topo + alturaLogo, y) + 8;
  fl.linha(M, fl.y, A4.w - M, fl.y, TIJOLO, 2);
  fl.y += 14;
}

function tituloDoc(fl, titulo, numero, data) {
  fl.texto(titulo, M, fl.y + 18, { size: 18, bold: true });
  fl.texto(`Nº ${numero}`, A4.w - M, fl.y + 13, { size: 13, bold: true, align: "right" });
  fl.texto(`Data: ${dataBR(data)}`, A4.w - M, fl.y + 28, { align: "right" });
  fl.y += 40;
}

function blocoCliente(fl, cli) {
  const linhas = [];
  linhas.push(["Cliente", cli.nome || "—"]);
  if (cli.whatsapp) linhas.push(["WhatsApp", cli.whatsapp]);
  if (cli.endereco) linhas.push(["Endereço", cli.endereco]);
  if (cli.obs) linhas.push(["Observações", cli.obs]);
  const prep = linhas.map(([r, v]) => [r, quebrarTexto(v, CORPO, false, LARG - 100)]);
  const altura = prep.reduce((s, [, ls]) => s + ls.length * 14, 0) + 14;
  fl.garantir(altura + 6);
  fl.retangulo(M, fl.y, LARG, altura, CIMENTO);
  let y = fl.y + 8;
  for (const [rot, ls] of prep) {
    fl.texto(rot + ":", M + 8, y + CORPO, { bold: true });
    for (const l of ls) { fl.texto(l, M + 92, y + CORPO); y += 14; }
  }
  fl.y += altura + 12;
}

const COL = { desc: M + 6, qtd: M + 345, unit: M + 428, tot: M + LARG - 6 };

function cabecalhoTabela(fl, rotulos) {
  fl.garantir(24);
  fl.retangulo(M, fl.y, LARG, 20, GRAFITE);
  fl.texto(rotulos[0], COL.desc, fl.y + 14, { bold: true, cor: BRANCO });
  fl.texto(rotulos[1], COL.qtd, fl.y + 14, { bold: true, cor: BRANCO, align: "right" });
  fl.texto(rotulos[2], COL.unit, fl.y + 14, { bold: true, cor: BRANCO, align: "right" });
  fl.texto(rotulos[3], COL.tot, fl.y + 14, { bold: true, cor: BRANCO, align: "right" });
  fl.y += 20;
}

function faixa(fl, titulo) {
  fl.garantir(40);
  fl.retangulo(M, fl.y, LARG, 18, CIMENTO);
  fl.texto(titulo, M + 6, fl.y + 13, { bold: true, cor: TIJOLO });
  fl.y += 18;
}

function linhaItem(fl, desc, notas, qtd, unit, total) {
  const wDesc = COL.qtd - 70 - COL.desc;
  const ld = quebrarTexto(desc, CORPO, true, wDesc);
  const ln = notas.flatMap((n) => quebrarTexto(n, CORPO, false, wDesc));
  const altura = (ld.length + ln.length) * 13.5 + 8;
  fl.garantir(altura);
  const topo = fl.y;
  let y = topo + 5;
  ld.forEach((l) => { fl.texto(l, COL.desc, y + CORPO, { bold: true }); y += 13.5; });
  ln.forEach((l) => { fl.texto(l, COL.desc, y + CORPO, { cor: CINZA }); y += 13.5; });
  fl.texto(qtd, COL.qtd, topo + 5 + CORPO, { align: "right" });
  if (unit) fl.texto(unit, COL.unit, topo + 5 + CORPO, { align: "right" });
  fl.texto(total, COL.tot, topo + 5 + CORPO, { align: "right", bold: true });
  fl.y = topo + altura;
  fl.linha(M, fl.y, A4.w - M, fl.y);
}

function linhaSubtotal(fl, rotulo, valor) {
  fl.garantir(22);
  fl.texto(rotulo, COL.unit, fl.y + 16, { bold: true, align: "right" });
  fl.texto(valor, COL.tot, fl.y + 16, { bold: true, align: "right" });
  fl.y += 24;
}

function qtdTexto(it) {
  const mod = MODALIDADES[it.modalidade] || {};
  if (it.modalidade === "percentual") return `${numero(it.preco)} %`;
  const q = quantidadeItem(it);
  return `${numero(q)} ${plural(it.unidade || mod.unidade || "", q)}`.trim();
}

// "2 dia" -> "2 dias", "3 ponto" -> "3 pontos"; abreviações (m², m, h, un) ficam como estão.
export function plural(unidade, q) {
  return q > 1 && /^[a-zà-ú]{3,}$/i.test(unidade) && /[aeiouáéíóúâêôãõ]$/i.test(unidade) ? unidade + "s" : unidade;
}

/** Modelo do PDF do orçamento. logo = {jpeg,w,h} | null. */
export function montarOrcamento(orc, config, logo) {
  const t = calcularTotais(orc);
  const numeroOrc = orc.numero;
  const cont = (fl) => {
    fl.texto(`Orçamento ${numeroOrc}${orc.cliente?.nome ? " · " + orc.cliente.nome : ""} (continuação)`, M, fl.y + CORPO, { bold: true, cor: CINZA });
    fl.y += 14;
    fl.linha(M, fl.y, A4.w - M, fl.y, TIJOLO, 1.5);
    fl.y += 10;
  };
  const fl = new Fluxo(cont);
  cabecalhoEmpresa(fl, config, logo);
  tituloDoc(fl, "ORÇAMENTO", numeroOrc, orc.data);
  blocoCliente(fl, orc.cliente || {});

  const itens = orc.itens || [];
  const algumIncluso = itens.some((i) => i.materialModo === "incluso" && t.linhas.find((l) => l.id === i.id)?.materiais > 0);
  const mdo = itens.map((it) => ({ it, v: t.linhas.find((l) => l.id === it.id).maoDeObra }));

  cabecalhoTabela(fl, ["Descrição", "Quantidade", "Valor unit.", "Total"]);
  faixa(fl, "MÃO DE OBRA");
  if (!mdo.length) linhaItem(fl, "Nenhum item adicionado", [], "", "", "");
  for (const { it, v } of mdo) {
    const notas = [];
    if (it.calc?.ativo && it.calc.retangulos?.length) {
      const a = areaComPerda(it.calc.retangulos, it.calc.usarPerda ? it.calc.perdaPct : 0);
      notas.push(`Área medida: ${numero(a.bruta)} m²` + (a.perdaPct ? ` + ${numero(a.perdaPct)}% de perda = ${numero(a.total)} m²` : ""));
    }
    if (it.modalidade === "percentual") notas.push("Calculado sobre a mão de obra dos demais itens");
    if (it.obs) notas.push(it.obs);
    if (algumIncluso && it.materialModo !== "incluso" && it.modalidade !== "percentual") notas.push("Material por conta do cliente");
    const unit = it.modalidade === "percentual" ? "" : brl(it.preco);
    linhaItem(fl, it.nome || "Serviço", notas, qtdTexto(it), unit, brl(v));
  }
  linhaSubtotal(fl, "Subtotal mão de obra", brl(t.subtotalMaoDeObra));

  if (algumIncluso) {
    cabecalhoTabela(fl, ["Material", "Quantidade", "Valor unit.", "Total"]);
    faixa(fl, "MATERIAIS");
    for (const it of itens) {
      if (it.materialModo !== "incluso") continue;
      for (const m of it.materiais || []) {
        const total = r2((Number(m.qtd) || 0) * (Number(m.valor) || 0));
        if (!m.nome && !total) continue;
        linhaItem(fl, m.nome || "Material", [`Para: ${it.nome || "serviço"}`], numero(m.qtd), brl(m.valor), brl(total));
      }
    }
    linhaSubtotal(fl, "Subtotal materiais", brl(t.subtotalMateriais));
  } else {
    fl.paragrafo("Materiais: por conta do cliente (não estão incluídos neste orçamento).", M, LARG, { bold: true });
    fl.y += 6;
  }

  // Totais
  const linhasTot = [];
  if (t.acrescimo) linhasTot.push([`Acréscimo (${numero(orc.ajustes.acrescimoPct)}%)`, brl(t.acrescimo)]);
  if (t.desconto) linhasTot.push([`Desconto${orc.ajustes.descontoTipo === "pct" ? ` (${numero(orc.ajustes.descontoValor)}%)` : ""}`, "- " + brl(t.desconto)]);
  if (t.deslocamento) linhasTot.push(["Deslocamento", brl(t.deslocamento)]);
  if (t.cacamba) linhasTot.push(["Caçamba / entulho", brl(t.cacamba)]);
  if (t.arredondamento) linhasTot.push(["Arredondamento", (t.arredondamento < 0 ? "- " : "") + brl(Math.abs(t.arredondamento))]);
  fl.garantir(linhasTot.length * 18 + 60);
  for (const [r, v] of linhasTot) {
    fl.texto(r, COL.unit, fl.y + 13, { align: "right" });
    fl.texto(v, COL.tot, fl.y + 13, { align: "right", bold: true });
    fl.y += 18;
  }
  fl.y += 4;
  fl.retangulo(M, fl.y, LARG, 36, GRAFITE);
  fl.texto("TOTAL", M + 12, fl.y + 24, { size: 15, bold: true, cor: BRANCO });
  fl.texto(brl(t.total), A4.w - M - 12, fl.y + 25, { size: 19, bold: true, cor: BATATA, align: "right" });
  fl.y += 36 + 16;

  // Condições
  const bloco = (rot, txt) => {
    if (!txt) return;
    fl.garantir(40);
    fl.texto(rot, M, fl.y + CORPO, { bold: true, cor: TIJOLO });
    fl.y += 15;
    fl.paragrafo(txt, M, LARG);
    fl.y += 6;
  };
  const prazo = Number(orc.prazoDias) || 0;
  const validade = Number(orc.validadeDias) || 0;
  bloco("PRAZO ESTIMADO", prazo ? `${prazo} ${prazo === 1 ? "dia" : "dias"} para executar o serviço, a contar do início da obra.` : "");
  bloco("VALIDADE DA PROPOSTA", validade ? `${validade} dias, até ${dataBR(somarDias(orc.data, validade))}.` : "");
  bloco("FORMA DE PAGAMENTO", [orc.pagamento, config.pix ? `Chave PIX: ${config.pix}` : ""].filter(Boolean).join("\n"));
  bloco("GARANTIA E CONDIÇÕES", [orc.garantia, orc.condicoes].filter(Boolean).join("\n"));

  // Assinatura
  fl.garantir(110);
  fl.y += 34;
  fl.texto("De acordo:", M, fl.y, { bold: true });
  const yl = fl.y + 34;
  fl.linha(M, yl, M + 235, yl, GRAFITE, 0.8);
  fl.linha(A4.w - M - 235, yl, A4.w - M, yl, GRAFITE, 0.8);
  fl.texto(orc.cliente?.nome ? `Cliente: ${orc.cliente.nome}` : "Cliente", M, yl + 14);
  fl.texto(config.nome || "Batata Construções", A4.w - M - 235, yl + 14);
  fl.texto("Data: ____/____/________", M, yl + 32);
  fl.y = yl + 40;

  // Anexo de fotos
  const fotos = [];
  for (const it of itens) for (const url of it.fotos || []) {
    try { fotos.push({ nome: it.nome || "Serviço", img: fotoParaImagem(url) }); } catch { /* foto inválida é ignorada */ }
  }
  if (fotos.length) {
    const colW = (LARG - 20) / 2, maxH = 200;
    fl.nova(false);
    fl.texto("FOTOS DO SERVIÇO", M, fl.y + 16, { size: 16, bold: true });
    fl.texto(`Orçamento ${numeroOrc}`, A4.w - M, fl.y + 16, { align: "right", cor: CINZA });
    fl.y += 34;
    const linhaAlt = maxH + 28;
    fotos.forEach((f, i) => {
      const col = i % 2;
      if (col === 0) fl.garantir(linhaAlt);
      const esc = Math.min(colW / f.img.w, maxH / f.img.h);
      const w = f.img.w * esc, h = f.img.h * esc;
      const x = M + col * (colW + 20);
      fl.op(imagemOp(f.img, x + (colW - w) / 2, fl.y, w, h));
      const leg = quebrarTexto(f.nome, CORPO, false, colW)[0];
      fl.texto(leg, x, fl.y + h + 14, { cor: CINZA });
      if (col === 1 || i === fotos.length - 1) fl.y += linhaAlt;
    });
  }

  return finalizar(fl, `Orçamento ${numeroOrc}`, orc.data, numeroOrc);
}

/** Modelo do recibo (uma página). */
export function montarRecibo(orc, config, logo, recibo) {
  const fl = new Fluxo(null);
  cabecalhoEmpresa(fl, config, logo);
  tituloDoc(fl, "RECIBO", orc.numero, recibo.data);
  const t = calcularTotais(orc);
  const valor = r2(recibo.valor);
  const cliente = orc.cliente?.nome || "o cliente";
  fl.y += 6;
  fl.paragrafo(
    `Recebi de ${cliente} a quantia de ${brl(valor)} (${valorPorExtenso(valor)}), referente ao orçamento ${orc.numero}` +
    `${recibo.forma ? `, pago em ${recibo.forma}` : ""}, em ${dataBR(recibo.data)}.`, M, LARG, { size: 12 });
  fl.y += 14;
  const linhas = [["Valor do orçamento", brl(t.total)], ["Valor recebido", brl(valor)]];
  if (r2(t.total - valor) > 0) linhas.push(["Saldo a receber", brl(t.total - valor)]);
  for (const [r, v] of linhas) {
    fl.texto(r, M, fl.y + 12, { size: 12 });
    fl.texto(v, A4.w - M, fl.y + 12, { size: 12, bold: true, align: "right" });
    fl.y += 24;
    fl.linha(M, fl.y - 4, A4.w - M, fl.y - 4);
  }
  fl.y += 6;
  fl.retangulo(M, fl.y, LARG, 36, GRAFITE);
  fl.texto("VALOR RECEBIDO", M + 12, fl.y + 24, { size: 14, bold: true, cor: BRANCO });
  fl.texto(brl(valor), A4.w - M - 12, fl.y + 25, { size: 19, bold: true, cor: BATATA, align: "right" });
  fl.y += 36 + 70;
  const x1 = A4.w / 2 - 130;
  fl.linha(x1, fl.y, x1 + 260, fl.y, GRAFITE, 0.8);
  fl.texto(config.nome || "Batata Construções", A4.w / 2, fl.y + 16, { align: "center", bold: true });
  if (config.cnpj) fl.texto(`CNPJ: ${config.cnpj}`, A4.w / 2, fl.y + 30, { align: "center" });
  return finalizar(fl, `Recibo ${orc.numero}`, recibo.data, `Recibo ${orc.numero}`);
}

function finalizar(fl, titulo, data, rotulo) {
  const n = fl.paginas.length;
  fl.paginas.forEach((p, i) => {
    p.ops.push({ t: "line", x1: M, y1: 812, x2: A4.w - M, y2: 812, cor: LINHA, lw: 0.7 });
    p.ops.push({ t: "text", x: M, y: 826, s: rotulo, size: CORPO, bold: false, cor: CINZA });
    p.ops.push({ t: "text", x: A4.w - M, y: 826, s: `Página ${i + 1} de ${n}`, size: CORPO, bold: false, cor: CINZA, align: "right" });
  });
  return { titulo, data, paginas: fl.paginas };
}
