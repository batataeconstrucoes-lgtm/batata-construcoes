#!/usr/bin/env node
// Gera app/js/seed.js a partir de dados/tabela-precos-referencia-poa-2026.csv (separador ";").
// Uso: node scripts/gerar-seed.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const entrada = join(raiz, "dados", "tabela-precos-referencia-poa-2026.csv");
const saida = join(raiz, "app", "js", "seed.js");

export function lerCSV(texto) {
  const linhas = texto.replace(/^\uFEFF/, "").split(/\r?\n/).filter((l) => l.trim());
  const cab = linhas.shift().split(";").map((c) => c.trim());
  return linhas.map((l) => {
    const cols = l.split(";");
    return Object.fromEntries(cab.map((c, i) => [c, (cols[i] ?? "").trim()]));
  });
}

const MARCADORES = [
  { re: /DEFINIR COM BATATA/i, aviso: "Preço ainda não definido: combinar com o Batata antes de usar." },
  { re: /CONFIRMAR COM BATATA/i, aviso: "Só há uma referência de preço: confirmar com o Batata antes de usar." },
];

/** UUID v5-like determinístico: o mesmo serviço sempre tem o mesmo id (bom para sincronizar depois). */
function uuidEstavel(txt) {
  const h = createHash("sha1").update("batata-seed:" + txt).digest();
  h[6] = (h[6] & 0x0f) | 0x50;
  h[8] = (h[8] & 0x3f) | 0x80;
  const x = h.subarray(0, 16).toString("hex");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

export function gerarSeed(csv) {
  return lerCSV(csv).map((r) => {
    const texto = `${r.observacao} ${r.fonte}`;
    const marc = MARCADORES.find((m) => m.re.test(texto));
    const obs = r.observacao.replace(/\s*(DEFINIR|CONFIRMAR) COM BATATA\.?/gi, "").trim().replace(/[.;,\s]+$/, "");
    const minimo = Number(r.minimo), sugerido = Number(r.sugerido), maximo = Number(r.maximo);
    const semPreco = !(sugerido > 0) && r.modalidade !== "unidade";
    const aviso = marc ? marc.aviso : semPreco ? MARCADORES[0].aviso : "";
    return {
      id: uuidEstavel(`${r.categoria}|${r.servico}`),
      categoria: r.categoria,
      nome: r.servico,
      unidade: r.unidade === "percentual" ? "%" : r.unidade,
      modalidade: r.modalidade,
      minimo, sugerido, maximo,
      obs,
      fonte: r.fonte === "—" ? "" : r.fonte,
      ativo: !aviso,
      aviso,
      usaPerda: r.categoria === "Piso" && /assentamento|instala[cç][aã]o de piso|adicional diagonal/i.test(r.servico),
      origem: "seed",
    };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const seed = gerarSeed(readFileSync(entrada, "utf8"));
  const corpo =
    "// GERADO por scripts/gerar-seed.mjs a partir de dados/tabela-precos-referencia-poa-2026.csv.\n" +
    "// Não edite à mão: rode `node scripts/gerar-seed.mjs`.\n" +
    `export const SEED = ${JSON.stringify(seed, null, 1)};\n`;
  writeFileSync(saida, corpo);
  const off = seed.filter((s) => !s.ativo).length;
  console.log(`Seed gerado: ${seed.length} serviços (${off} desativados) em app/js/seed.js`);
}
