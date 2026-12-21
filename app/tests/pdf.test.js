import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gerarPdf, larguraTexto, quebrarTexto, paraCP1252, infoJpeg } from "../js/pdf-writer.js";
import { montarOrcamento, montarRecibo, fotoParaImagem } from "../js/pdf.js";

const aqui = (p) => fileURLToPath(new URL(p, import.meta.url));
const jpegLogo = new Uint8Array(readFileSync(aqui("./fixtures/logo-exemplo.jpg")));
const fotoUrl = "data:image/jpeg;base64," + readFileSync(aqui("./fixtures/foto-exemplo.jpg")).toString("base64");
const logo = { jpeg: jpegLogo, ...(({ w, h }) => ({ w, h }))(infoJpeg(jpegLogo)) };

const config = { nome: "Batata Construções", cnpj: "00.000.000/0001-00", telefone: "(51) 90000-0000", email: "contato@exemplo.com.br", cidade: "Porto Alegre/RS", pix: "batata@exemplo.com" };
const base = {
  numero: "ORC-2026-001", data: "2026-12-21", status: "Rascunho",
  cliente: { nome: "Maria da Silva", whatsapp: "(51) 99999-0000", endereco: "Rua das Flores, 123, Bairro Menino Deus", obs: "Apartamento no 3º andar, sem elevador." },
  itens: [
    { id: "1", nome: "Assentamento porcelanato 60x60 a 60x120 / retificado", modalidade: "m2", unidade: "m²", preco: 70, quantidade: 0,
      calc: { ativo: true, usarPerda: true, perdaPct: 10, retangulos: [{ largura: 3, comprimento: 4 }, { largura: 2, comprimento: 2.5 }] },
      materialModo: "incluso", materiais: [{ nome: "Porcelanato 60x60", qtd: 19, valor: 89.9 }, { nome: "Argamassa AC-III (saco 20 kg)", qtd: 8, valor: 32 }],
      obs: "Sala e corredor.", fotos: [fotoUrl, fotoUrl] },
    { id: "2", nome: "Diária de pedreiro (8h)", modalidade: "diaria", unidade: "dia", preco: 320, quantidade: 2, materialModo: "cliente", fotos: [] },
    { id: "3", nome: "Ponto hidráulico novo (água ou esgoto)", modalidade: "unidade", unidade: "ponto", preco: 250, quantidade: 1, materialModo: "cliente", fotos: [fotoUrl] },
  ],
  ajustes: { deslocamento: 40, acrescimoPct: 0, descontoTipo: "pct", descontoValor: 5, cacamba: 500, arredondar: true },
  prazoDias: 12, validadeDias: 15, pagamento: "50% na entrada e 50% na entrega",
  garantia: "Garantia de 90 dias sobre o serviço executado.", condicoes: "Entulho e materiais não descritos por conta do cliente.",
};

/** Confere a estrutura do PDF: cabeçalho, xref com offsets exatos, trailer e startxref. */
function validar(bytes) {
  const s = Buffer.from(bytes).toString("latin1");
  assert.ok(s.startsWith("%PDF-1.4\n"), "cabeçalho %PDF");
  assert.ok(s.trimEnd().endsWith("%%EOF"), "termina com %%EOF");
  const sx = /startxref\n(\d+)\n%%EOF/.exec(s);
  assert.ok(sx, "startxref");
  const posXref = Number(sx[1]);
  assert.equal(s.slice(posXref, posXref + 5), "xref\n", "startxref aponta para xref");
  const m = /xref\n0 (\d+)\n/.exec(s.slice(posXref));
  const n = Number(m[1]);
  const tr = /trailer\n<< \/Size (\d+) \/Root 1 0 R \/Info (\d+) 0 R >>/.exec(s);
  assert.equal(Number(tr[1]), n, "/Size confere com a tabela xref");
  const ini = posXref + m[0].length;
  const entradas = s.slice(ini, ini + n * 20);
  assert.equal(entradas.length, n * 20);
  assert.ok(entradas.startsWith("0000000000 65535 f \n"));
  for (let i = 1; i < n; i++) {
    const e = entradas.slice(i * 20, i * 20 + 20);
    assert.match(e, /^\d{10} 00000 n \n$/);
    const off = Number(e.slice(0, 10));
    assert.ok(s.startsWith(`${i} 0 obj\n`, off), `objeto ${i} está no offset ${off}`);
  }
  // Comprimento dos streams
  const re = /(\d+) 0 obj\n<<[^>]*?\/Length (\d+)[^>]*>>\nstream\n/g;
  let k, streams = 0;
  while ((k = re.exec(s))) {
    const ini2 = k.index + k[0].length, len = Number(k[2]);
    assert.equal(s.slice(ini2 + len, ini2 + len + 10), "\nendstream", `stream ${k[1]} com /Length exato`);
    streams++;
  }
  assert.ok(streams >= 2);
  const paginas = (s.match(/\/Type \/Page /g) || []).length;
  assert.equal(Number(/\/Type \/Pages \/Count (\d+)/.exec(s)[1]), paginas, "/Count confere");
  return { s, paginas, n };
}

test("PDF do orçamento: estrutura consistente, 2+ páginas (corpo + anexo de fotos)", () => {
  const doc = montarOrcamento(base, config, logo);
  const bytes = gerarPdf(doc);
  const { s, paginas } = validar(bytes);
  assert.ok(paginas >= 2, "tem página de anexo com fotos");
  assert.ok(s.includes("/DCTDecode"), "tem imagem JPEG");
  assert.ok(s.includes("/BaseFont /Helvetica-Bold"));
  // acentos em CP1252 (ç = 0xE7, ã = 0xE3) escapados em octal
  assert.ok(s.includes("\\347") && s.includes("\\343"));
  const texto = doc.paginas.flatMap((p) => p.ops.filter((o) => o.t === "text").map((o) => o.s)).join("\n");
  for (const esperado of ["ORÇAMENTO", "MÃO DE OBRA", "MATERIAIS", "Subtotal mão de obra", "Subtotal materiais", "TOTAL", "De acordo:", "PRAZO ESTIMADO", "VALIDADE DA PROPOSTA", "FORMA DE PAGAMENTO", "GARANTIA E CONDIÇÕES", "FOTOS DO SERVIÇO", "Maria da Silva"]) {
    assert.ok(texto.includes(esperado), `texto "${esperado}"`);
  }
  // corpo >= 10 pt
  for (const p of doc.paginas) for (const o of p.ops) if (o.t === "text") assert.ok(o.size >= 10, `fonte ${o.size} < 10`);
  if (process.env.PDF_SAIDA) {
    writeFileSync(process.env.PDF_SAIDA, bytes);
    doc.paginas.forEach((p, i) => writeFileSync(process.env.PDF_SAIDA.replace(".pdf", `-p${i + 1}.pdf`), gerarPdf({ ...doc, paginas: [p] })));
  }
});

test("PDF sem logo, sem fotos e com muitos itens quebra em várias páginas", () => {
  const orc = structuredClone(base);
  orc.itens = Array.from({ length: 40 }, (_, i) => ({ id: String(i), nome: `Serviço número ${i + 1} com descrição um pouco longa para quebrar linha na tabela do orçamento`, modalidade: "unidade", unidade: "un", preco: 100 + i, quantidade: 1, materialModo: "cliente", fotos: [] }));
  const bytes = gerarPdf(montarOrcamento(orc, config, null));
  const { paginas, s } = validar(bytes);
  assert.ok(paginas >= 3);
  assert.ok(!s.includes("/DCTDecode"));
  assert.ok(s.includes("P\\341gina 2 de"));
  if (process.env.PDF_SAIDA) writeFileSync(process.env.PDF_SAIDA.replace(".pdf", "-longo.pdf"), bytes);
});

test("PDF do recibo", () => {
  const bytes = gerarPdf(montarRecibo(base, config, logo, { valor: 1500, data: "2026-12-22", forma: "PIX" }));
  const { paginas } = validar(bytes);
  assert.equal(paginas, 1);
  if (process.env.PDF_SAIDA) writeFileSync(process.env.PDF_SAIDA.replace(".pdf", "-recibo.pdf"), bytes);
});

test("medição e quebra de texto", () => {
  // AFM Helvetica: "Hello" = 722+556+222+222+556 = 2278
  assert.equal(Math.round(larguraTexto("Hello", 1000)), 2278);
  assert.ok(larguraTexto("Hello", 10, true) > larguraTexto("Hello", 10, false));
  const ls = quebrarTexto("uma frase bem comprida para quebrar em varias linhas dentro da caixa", 10, false, 100);
  assert.ok(ls.length > 3);
  for (const l of ls) assert.ok(larguraTexto(l, 10) <= 100);
  assert.deepEqual(quebrarTexto("a\nb", 10, false, 100), ["a", "b"]);
  assert.equal(paraCP1252("ação €"), "a\xE7\xE3o \x80");
  assert.equal(paraCP1252("→"), "?");
});

test("fotoParaImagem lê dimensões do JPEG", () => {
  const im = fotoParaImagem(fotoUrl);
  assert.equal(im.w, 640);
  assert.ok(im.h > 300);
});
