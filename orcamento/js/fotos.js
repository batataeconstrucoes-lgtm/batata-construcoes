// Fotos e logo no navegador: compressão (máx. 1280 px, JPEG 0,7) e rasterização do logo para o PDF.
import { dataUrlParaBytes, infoJpeg } from "./pdf-writer.js";

function carregar(src) {
  return new Promise((ok, erro) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => erro(new Error("Não foi possível abrir a imagem"));
    img.src = src;
  });
}

/** Comprime um arquivo de imagem e devolve um data URL JPEG. */
export async function comprimirFoto(arquivo, maxLado = 1280, qualidade = 0.7) {
  let fonte, w, h, liberar = () => {};
  if ("createImageBitmap" in window) {
    try {
      fonte = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
      w = fonte.width; h = fonte.height; liberar = () => fonte.close();
    } catch { fonte = null; }
  }
  if (!fonte) {
    const url = URL.createObjectURL(arquivo);
    try { fonte = await carregar(url); } finally { URL.revokeObjectURL(url); }
    w = fonte.naturalWidth; h = fonte.naturalHeight;
  }
  const esc = Math.min(1, maxLado / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * esc));
  c.height = Math.max(1, Math.round(h * esc));
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(fonte, 0, 0, c.width, c.height);
  liberar();
  return c.toDataURL("image/jpeg", qualidade);
}

let logoPadrao = null;

/** Logo para o PDF: o enviado nas Configurações (data URL) ou o padrão da marca (SVG -> JPEG fundo branco). */
export async function logoParaPdf(config) {
  try {
    if (config && config.logoDataUrl) {
      const jpeg = dataUrlParaBytes(config.logoDataUrl);
      const i = infoJpeg(jpeg);
      return { jpeg, w: i.w, h: i.h };
    }
    if (logoPadrao) return logoPadrao;
    const img = await carregar("../marca/logo-ativo.svg");
    const w0 = img.naturalWidth || 377, h0 = img.naturalHeight || 116;
    const esc = 3;
    const c = document.createElement("canvas");
    c.width = Math.round(w0 * esc); c.height = Math.round(h0 * esc);
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const jpeg = dataUrlParaBytes(c.toDataURL("image/jpeg", 0.92));
    logoPadrao = { jpeg, w: c.width, h: c.height };
    return logoPadrao;
  } catch {
    return null; // sem logo, o PDF usa o nome da empresa em texto
  }
}

/** Reduz um logo enviado pelo usuário (fundo branco, máx. 700 px). */
export function prepararLogo(arquivo) {
  return comprimirFoto(arquivo, 700, 0.92);
}
