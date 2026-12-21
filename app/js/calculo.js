// Funções puras de cálculo, formatação e numeração. Sem DOM, roda no navegador e no Node.

export const MODALIDADES = {
  m2: { rotulo: "Por m² (área)", unidade: "m²" },
  metro: { rotulo: "Por metro linear", unidade: "m" },
  unidade: { rotulo: "Por unidade ou ponto", unidade: "un" },
  diaria: { rotulo: "Diária", unidade: "dia" },
  hora: { rotulo: "Por hora", unidade: "h" },
  empreitada: { rotulo: "Preço fechado (empreitada)", unidade: "obra", qtdFixa: true },
  percentual: { rotulo: "Percentual (%)", unidade: "%", qtdFixa: true },
};

export const STATUS = ["Rascunho", "Enviado", "Aprovado", "Em obra", "Concluído", "Pago", "Recusado"];
export const STATUS_COM_RECIBO = ["Aprovado", "Em obra", "Concluído", "Pago"];

/** Arredonda para 2 casas (centavos). */
export const r2 = (v) => {
  const n = Number(v) || 0;
  return Math.round((n + (n >= 0 ? 1 : -1) * 1e-9) * 100) / 100;
};

/** Arredonda para o múltiplo de R$ 5 mais próximo. */
export const arredondar5 = (v) => Math.round((Number(v) || 0) / 5) * 5;

const pos = (v) => Math.max(0, Number(v) || 0);

/** Soma das áreas dos retângulos {largura, comprimento}. */
export function areaBruta(retangulos = []) {
  return r2(retangulos.reduce((s, r) => s + pos(r.largura) * pos(r.comprimento), 0));
}

/** Área com perda: { bruta, perdaPct, total }. */
export function areaComPerda(retangulos = [], perdaPct = 0) {
  const bruta = areaBruta(retangulos);
  const p = pos(perdaPct);
  return { bruta, perdaPct: p, total: r2(bruta * (1 + p / 100)) };
}

/** Quantidade efetiva do item: da calculadora de área (se ativa), 1 para preço fechado/percentual, ou a digitada. */
export function quantidadeItem(item) {
  const mod = MODALIDADES[item.modalidade];
  if (mod && mod.qtdFixa) return 1;
  if (item.calc && item.calc.ativo && item.calc.retangulos && item.calc.retangulos.length) {
    return areaComPerda(item.calc.retangulos, item.calc.usarPerda ? item.calc.perdaPct : 0).total;
  }
  return pos(item.quantidade);
}

/** Total dos materiais de um item (0 se o material é por conta do cliente). */
export function totalMateriais(item) {
  if (item.materialModo !== "incluso") return 0;
  return r2((item.materiais || []).reduce((s, m) => s + pos(m.qtd) * pos(m.valor), 0));
}

/** Mão de obra de um item que não é percentual. */
export function maoDeObraItem(item) {
  if (item.modalidade === "percentual") return 0;
  return r2(quantidadeItem(item) * pos(item.preco));
}

/**
 * Calcula todos os totais do orçamento.
 * Ordem: mão de obra + materiais = subtotal; acréscimo % sobre o subtotal; desconto (R$ ou %) sobre
 * subtotal + acréscimo; depois somam-se deslocamento e caçamba (sem desconto); por fim, arredonda a R$ 5 se marcado.
 * Itens "percentual" valem % da mão de obra dos demais itens.
 */
export function calcularTotais(orc) {
  const itens = orc.itens || [];
  const aj = orc.ajustes || {};
  const baseMdo = r2(itens.reduce((s, it) => s + maoDeObraItem(it), 0));
  const linhas = itens.map((it) => {
    const maoDeObra = it.modalidade === "percentual" ? r2((baseMdo * pos(it.preco)) / 100) : maoDeObraItem(it);
    return { id: it.id, maoDeObra, materiais: totalMateriais(it) };
  });
  const subtotalMaoDeObra = r2(linhas.reduce((s, l) => s + l.maoDeObra, 0));
  const subtotalMateriais = r2(linhas.reduce((s, l) => s + l.materiais, 0));
  const subtotal = r2(subtotalMaoDeObra + subtotalMateriais);
  const acrescimo = r2((subtotal * pos(aj.acrescimoPct)) / 100);
  const baseDesc = r2(subtotal + acrescimo);
  let desconto = aj.descontoTipo === "pct" ? r2((baseDesc * pos(aj.descontoValor)) / 100) : r2(pos(aj.descontoValor));
  desconto = Math.min(desconto, baseDesc);
  const deslocamento = r2(pos(aj.deslocamento));
  const cacamba = r2(pos(aj.cacamba));
  const totalBruto = r2(baseDesc - desconto + deslocamento + cacamba);
  let total = totalBruto;
  if (aj.arredondar) total = r2(arredondar5(totalBruto));
  return {
    linhas, subtotalMaoDeObra, subtotalMateriais, subtotal, acrescimo, desconto,
    deslocamento, cacamba, totalBruto, arredondamento: r2(total - totalBruto), total,
  };
}

// ---------- Numeração e datas ----------

/** Próximo número ORC-AAAA-001 dado os números já existentes. */
export function proximoNumero(existentes, ano, inicial = 1) {
  let max = 0;
  for (const n of existentes) {
    const m = /^ORC-(\d{4})-(\d+)$/.exec(n || "");
    if (m && Number(m[1]) === ano) max = Math.max(max, Number(m[2]));
  }
  const seq = Math.max(max + 1, Math.floor(Number(inicial)) || 1);
  return `ORC-${ano}-${String(seq).padStart(3, "0")}`;
}

/** Data local de hoje como AAAA-MM-DD. */
export function hojeISO(d = new Date()) {
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function somarDias(iso, dias) {
  const [a, m, d] = iso.split("-").map(Number);
  const dt = new Date(a, m - 1, d + (Number(dias) || 0), 12);
  return hojeISO(dt);
}

export function dataBR(iso) {
  if (!iso) return "";
  const [a, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
}

// ---------- Números e dinheiro ----------

const fmtBRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
export const brl = (v) => fmtBRL.format(r2(v));
export const numero = (v, casas = 2) =>
  new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: casas }).format(Number(v) || 0);

/** Lê números digitados no padrão brasileiro ("1.234,56", "12,5", "12.5"). */
export function lerNumero(txt) {
  if (typeof txt === "number") return txt;
  let s = String(txt ?? "").trim().replace(/[^\d.,-]/g, "");
  if (!s) return 0;
  if (s.includes(",")) s = s.replace(/\./g, "").replace(",", ".");
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, "");
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : 0;
}

// ---------- Valor por extenso (para o recibo) ----------

const U = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez", "onze", "doze",
  "treze", "quatorze", "quinze", "dezesseis", "dezessete", "dezoito", "dezenove"];
const D = ["", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta", "oitenta", "noventa"];
const C = ["", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos", "seiscentos", "setecentos", "oitocentos", "novecentos"];

function ate999(n) {
  if (n === 100) return "cem";
  const c = Math.floor(n / 100), r = n % 100, p = [];
  if (c) p.push(C[c]);
  if (r) {
    if (r < 20) p.push(U[r]);
    else p.push(D[Math.floor(r / 10)] + (r % 10 ? " e " + U[r % 10] : ""));
  }
  return p.join(" e ");
}

function inteiroExtenso(n) {
  if (n === 0) return "zero";
  const mi = Math.floor(n / 1e6), mil = Math.floor((n % 1e6) / 1000), resto = n % 1000;
  const partes = [];
  if (mi) partes.push(mi === 1 ? "um milhão" : ate999(mi) + " milhões");
  if (mil) partes.push(mil === 1 ? "mil" : ate999(mil) + " mil");
  if (resto) partes.push(ate999(resto));
  return partes.reduce((acc, p, i) => {
    if (i === 0) return p;
    const ultimo = i === partes.length - 1;
    const simples = resto < 100 || resto % 100 === 0;
    return acc + (ultimo && simples ? " e " : " ") + p;
  }, "");
}

export function valorPorExtenso(valor) {
  const v = r2(Math.abs(valor));
  const reais = Math.floor(v);
  const cent = Math.round((v - reais) * 100);
  const partes = [];
  if (reais > 0 || cent === 0) {
    const sufixo = reais % 1e6 === 0 && reais > 0 ? "de reais" : reais === 1 ? "real" : "reais";
    partes.push(`${inteiroExtenso(reais)} ${sufixo}`);
  }
  if (cent > 0) partes.push(`${inteiroExtenso(cent)} ${cent === 1 ? "centavo" : "centavos"}`);
  return partes.join(" e ");
}
