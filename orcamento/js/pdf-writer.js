// Escritor de PDF 1.4 mínimo, próprio (sem bibliotecas).
// Modelo de documento: { titulo, data:"AAAA-MM-DD", paginas:[{ ops:[...] }] } com origem no canto superior
// esquerdo, em pontos (A4 = 595 x 842). Operações:
//   {t:"text", x, y(linha de base), s, size, bold, cor:[r,g,b], align:"left"|"right"}
//   {t:"rect", x, y, w, h, fill:[r,g,b]?, stroke:[r,g,b]?, lw?}
//   {t:"line", x1, y1, x2, y2, cor, lw}
//   {t:"img", x, y, w, h, jpeg:Uint8Array}
// Fontes: Helvetica e Helvetica-Bold (WinAnsiEncoding). Imagens: JPEG (DCTDecode).

export const A4 = { w: 595, h: 842 };

// ---------- Largura de texto (AFM Helvetica, de 32 a 126) ----------
const W_REG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556,
  556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const W_BOLD = [278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278,
  556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611,
  975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778,
  667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556,
  333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611,
  611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584];

const CP1252_ESPECIAL = {
  "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89,
  "Š": 0x8a, "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95,
  "–": 0x96, "—": 0x97, "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f,
};

/** Converte texto Unicode em uma string em que cada caractere é um byte CP1252. */
export function paraCP1252(s) {
  let out = "";
  for (const ch of String(s ?? "")) {
    const c = ch.codePointAt(0);
    if (ch === "\u00a0" || ch === "\u202f") out += " ";
    else if (c === 9 || c === 10 || c === 13) out += " ";
    else if (c >= 32 && c < 127) out += ch;
    else if (c >= 0xa0 && c <= 0xff) out += ch;
    else if (CP1252_ESPECIAL[ch] !== undefined) out += String.fromCharCode(CP1252_ESPECIAL[ch]);
    else out += "?";
  }
  return out;
}

function larguraChar(ch, bold) {
  const c = ch.charCodeAt(0);
  const tab = bold ? W_BOLD : W_REG;
  if (c >= 32 && c <= 126) return tab[c - 32];
  if (c === 0x95) return 350;
  if (c === 0x96) return 556;
  if (c === 0x97) return 1000;
  if (c === 0x85) return 1000;
  if (c === 0x80) return 556;
  if (c === 0xb2 || c === 0xb3 || c === 0xb9) return 333;
  if (c === 0xb0) return 400;
  if (c === 0xaa || c === 0xba) return 370;
  if (c === 0xd7) return 584;
  if (c >= 0xc0) { // letra acentuada: mesma largura da letra base
    const base = ch.normalize("NFD")[0];
    if (base && base.charCodeAt(0) < 127 && base !== ch) return tab[base.charCodeAt(0) - 32];
    if (c === 0xe7) return tab["c".charCodeAt(0) - 32];
    if (c === 0xc7) return tab["C".charCodeAt(0) - 32];
  }
  return 556;
}

/** Largura do texto em pontos. */
export function larguraTexto(s, size, bold = false) {
  let w = 0;
  for (const ch of paraCP1252(s)) w += larguraChar(ch, bold);
  return (w * size) / 1000;
}

/** Quebra o texto em linhas que cabem em maxW (respeita \n; corta palavras gigantes). */
export function quebrarTexto(s, size, bold, maxW) {
  const linhas = [];
  for (const par of String(s ?? "").split(/\r?\n/)) {
    let atual = "";
    for (let palavra of par.split(/\s+/).filter(Boolean)) {
      while (larguraTexto(palavra, size, bold) > maxW && palavra.length > 1) {
        let n = palavra.length - 1;
        while (n > 1 && larguraTexto(palavra.slice(0, n), size, bold) > maxW) n--;
        if (atual) { linhas.push(atual); atual = ""; }
        linhas.push(palavra.slice(0, n));
        palavra = palavra.slice(n);
      }
      const teste = atual ? atual + " " + palavra : palavra;
      if (larguraTexto(teste, size, bold) <= maxW) atual = teste;
      else { linhas.push(atual); atual = palavra; }
    }
    linhas.push(atual);
  }
  return linhas.length ? linhas : [""];
}

// ---------- JPEG ----------

/** Lê largura, altura e componentes de um JPEG (marcador SOF). */
export function infoJpeg(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) throw new Error("Não é um JPEG");
  let i = 2;
  while (i < bytes.length - 9) {
    if (bytes[i] !== 0xff) { i++; continue; }
    const m = bytes[i + 1];
    if (m === 0xff) { i++; continue; }
    if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) {
      return { h: (bytes[i + 5] << 8) | bytes[i + 6], w: (bytes[i + 7] << 8) | bytes[i + 8], comps: bytes[i + 9] };
    }
    i += 2 + len;
  }
  throw new Error("JPEG sem cabeçalho de imagem");
}

export function dataUrlParaBytes(url) {
  const b64 = url.slice(url.indexOf(",") + 1);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// ---------- Escrita ----------

const f = (n) => {
  const s = (Math.round(n * 100) / 100).toFixed(2);
  return s.replace(/\.?0+$/, "") || "0";
};
const cor = (c) => c.map((v) => f(v / 255)).join(" ");

function escapar(s) {
  let out = "";
  for (const ch of paraCP1252(s)) {
    const c = ch.charCodeAt(0);
    if (ch === "(" || ch === ")" || ch === "\\") out += "\\" + ch;
    else if (c > 126) out += "\\" + c.toString(8).padStart(3, "0");
    else out += ch;
  }
  return out;
}

function conteudoPagina(pagina, imagens) {
  const H = A4.h, cmd = [];
  for (const op of pagina.ops) {
    if (op.t === "text") {
      let x = op.x;
      const w = larguraTexto(op.s, op.size, op.bold);
      if (op.align === "right") x = op.x - w;
      else if (op.align === "center") x = op.x - w / 2;
      cmd.push(`BT /${op.bold ? "F2" : "F1"} ${f(op.size)} Tf ${cor(op.cor || [0, 0, 0])} rg ${f(x)} ${f(H - op.y)} Td (${escapar(op.s)}) Tj ET`);
    } else if (op.t === "rect") {
      const partes = [];
      if (op.fill) partes.push(`${cor(op.fill)} rg`);
      if (op.stroke) partes.push(`${cor(op.stroke)} RG ${f(op.lw || 1)} w`);
      const pinta = op.fill && op.stroke ? "B" : op.fill ? "f" : "S";
      cmd.push(`${partes.join(" ")} ${f(op.x)} ${f(H - op.y - op.h)} ${f(op.w)} ${f(op.h)} re ${pinta}`);
    } else if (op.t === "line") {
      cmd.push(`${cor(op.cor || [0, 0, 0])} RG ${f(op.lw || 1)} w ${f(op.x1)} ${f(H - op.y1)} m ${f(op.x2)} ${f(H - op.y2)} l S`);
    } else if (op.t === "img") {
      const nome = imagens.get(op.jpeg).nome;
      cmd.push(`q ${f(op.w)} 0 0 ${f(op.h)} ${f(op.x)} ${f(H - op.y - op.h)} cm /${nome} Do Q`);
    }
  }
  return cmd.join("\n");
}

const pdfData = (iso) => `D:${(iso || "2026-01-01").replace(/-/g, "")}120000`;

/** Gera o PDF (Uint8Array) a partir do modelo de documento. */
export function gerarPdf(doc) {
  const partes = [];
  const offsets = [];
  let pos = 0;
  const enc = (s) => { const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i) & 255; return b; };
  const add = (x) => { const b = typeof x === "string" ? enc(x) : x; partes.push(b); pos += b.length; };
  const obj = (n, corpo) => { offsets[n] = pos; add(`${n} 0 obj\n`); corpo(); add("\nendobj\n"); };

  // Imagens distintas (por referência do array de bytes).
  const imagens = new Map();
  let proximo = 5;
  for (const p of doc.paginas) for (const op of p.ops) {
    if (op.t === "img" && !imagens.has(op.jpeg)) {
      imagens.set(op.jpeg, { nome: `Im${imagens.size + 1}`, num: proximo++, info: infoJpeg(op.jpeg) });
    }
  }
  const nPag = doc.paginas.length;
  const numConteudo = (i) => proximo + i * 2;
  const numPagina = (i) => proximo + i * 2 + 1;
  const numInfo = proximo + nPag * 2;
  const total = numInfo; // último objeto

  add("%PDF-1.4\n");
  add(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));
  obj(1, () => add("<< /Type /Catalog /Pages 2 0 R >>"));
  obj(2, () => add(`<< /Type /Pages /Count ${nPag} /Kids [${doc.paginas.map((_, i) => `${numPagina(i)} 0 R`).join(" ")}] >>`));
  obj(3, () => add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>"));
  obj(4, () => add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"));
  for (const [bytes, im] of imagens) {
    obj(im.num, () => {
      const cs = im.info.comps === 1 ? "/DeviceGray" : im.info.comps === 4 ? "/DeviceCMYK" : "/DeviceRGB";
      add(`<< /Type /XObject /Subtype /Image /Width ${im.info.w} /Height ${im.info.h} /ColorSpace ${cs} /BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`);
      add(bytes);
      add("\nendstream");
    });
  }
  doc.paginas.forEach((p, i) => {
    const txt = enc(conteudoPagina(p, imagens));
    obj(numConteudo(i), () => { add(`<< /Length ${txt.length} >>\nstream\n`); add(txt); add("\nendstream"); });
    const usadas = [...new Set(p.ops.filter((o) => o.t === "img").map((o) => o.jpeg))];
    const xobj = usadas.length ? ` /XObject << ${usadas.map((b) => `/${imagens.get(b).nome} ${imagens.get(b).num} 0 R`).join(" ")} >>` : "";
    obj(numPagina(i), () => add(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] /Contents ${numConteudo(i)} 0 R ` +
      `/Resources << /Font << /F1 3 0 R /F2 4 0 R >>${xobj} >> >>`));
  });
  obj(numInfo, () => add(`<< /Title (${escapar(doc.titulo || "Documento")}) /Producer (Batata Construcoes) /CreationDate (${pdfData(doc.data)}) >>`));

  const xref = pos;
  add(`xref\n0 ${total + 1}\n0000000000 65535 f \n`);
  for (let n = 1; n <= total; n++) add(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  add(`trailer\n<< /Size ${total + 1} /Root 1 0 R /Info ${numInfo} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);

  const saida = new Uint8Array(pos);
  let o = 0;
  for (const b of partes) { saida.set(b, o); o += b.length; }
  return saida;
}

// ---------- Prévia em canvas (mesmo modelo, mesma geometria) ----------

/** Desenha uma página do modelo num CanvasRenderingContext2D. imagens: Map(jpeg -> CanvasImageSource). */
export function desenharPagina(ctx, pagina, escala, imagens) {
  const S = escala;
  const rgb = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, A4.w * S, A4.h * S);
  for (const op of pagina.ops) {
    if (op.t === "text") {
      ctx.font = `${op.bold ? "bold " : ""}${op.size * S}px Helvetica, Arial, sans-serif`;
      ctx.fillStyle = rgb(op.cor || [0, 0, 0]);
      ctx.textBaseline = "alphabetic";
      const w = larguraTexto(op.s, op.size, op.bold) * S;
      let x = op.x * S;
      if (op.align === "right") x -= w; else if (op.align === "center") x -= w / 2;
      ctx.fillText(String(op.s), x, op.y * S);
    } else if (op.t === "rect") {
      if (op.fill) { ctx.fillStyle = rgb(op.fill); ctx.fillRect(op.x * S, op.y * S, op.w * S, op.h * S); }
      if (op.stroke) { ctx.strokeStyle = rgb(op.stroke); ctx.lineWidth = (op.lw || 1) * S; ctx.strokeRect(op.x * S, op.y * S, op.w * S, op.h * S); }
    } else if (op.t === "line") {
      ctx.strokeStyle = rgb(op.cor || [0, 0, 0]); ctx.lineWidth = (op.lw || 1) * S;
      ctx.beginPath(); ctx.moveTo(op.x1 * S, op.y1 * S); ctx.lineTo(op.x2 * S, op.y2 * S); ctx.stroke();
    } else if (op.t === "img") {
      const im = imagens && imagens.get(op.jpeg);
      if (im) ctx.drawImage(im, op.x * S, op.y * S, op.w * S, op.h * S);
    }
  }
}
