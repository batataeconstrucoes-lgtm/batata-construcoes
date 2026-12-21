import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join, resolve } from "node:path";
import { SEED } from "../js/seed.js";
import { gerarSeed } from "../../scripts/gerar-seed.mjs";

const app = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const raiz = resolve(app, "..");

test("seed bate com o CSV e desativa itens a confirmar/definir", () => {
  const csv = readFileSync(join(raiz, "dados/tabela-precos-referencia-poa-2026.csv"), "utf8");
  assert.deepEqual(SEED, JSON.parse(JSON.stringify(gerarSeed(csv))), "app/js/seed.js desatualizado: rode node scripts/gerar-seed.mjs");
  assert.equal(SEED.length, 30);
  const off = SEED.filter((s) => !s.ativo).map((s) => s.nome);
  assert.ok(off.includes("Atendimento mínimo (meia diária)"));
  assert.ok(off.includes("Rodapé (assentamento)"));
  assert.ok(off.includes("Instalação de caixa d'água"));
  for (const s of SEED.filter((s) => !s.ativo)) assert.ok(s.aviso, "item desativado tem aviso");
  assert.equal(new Set(SEED.map((s) => s.id)).size, SEED.length, "ids únicos");
  assert.ok(SEED.every((s) => /^[0-9a-f-]{36}$/.test(s.id)), "ids em formato uuid");
  assert.ok(SEED.find((s) => s.nome.startsWith("Assentamento porcelanato")).usaPerda);
});

test("service worker pré-cacheia todos os arquivos do app e da marca", () => {
  const sw = readFileSync(join(app, "sw.js"), "utf8");
  const lista = [...sw.matchAll(/^\s+"([^"]+)",?$/gm)].map((m) => m[1]);
  const arquivos = [];
  const varrer = (dir) => {
    for (const e of readdirSync(join(app, dir), { withFileTypes: true })) {
      if (e.isDirectory()) varrer(join(dir, e.name)); else arquivos.push(join(dir, e.name));
    }
  };
  varrer("js");
  for (const f of arquivos) assert.ok(lista.includes(f), `${f} faltando no sw.js`);
  for (const f of lista) {
    if (f === "./") continue;
    assert.ok(existsSync(resolve(app, f)), `${f} listado no sw.js mas não existe`);
  }
  assert.ok(lista.includes("../marca/tokens.css") && lista.includes("../marca/logo-ativo.svg"));
  assert.match(sw, /const CACHE = "orc-v\d+"/);
});

test("manifest e html usam só caminhos relativos", () => {
  const m = JSON.parse(readFileSync(join(app, "manifest.webmanifest"), "utf8"));
  assert.equal(m.start_url, "./");
  assert.equal(m.scope, "./");
  for (const i of m.icons) { assert.ok(!i.src.startsWith("/")); assert.ok(existsSync(resolve(app, i.src)), i.src); }
  const html = readFileSync(join(app, "index.html"), "utf8");
  assert.ok(!/(href|src)="\/(?!\/)/.test(html), "caminho absoluto no index.html");
  assert.ok(!/https?:\/\//.test(html.replace(/<!--.*?-->/gs, "")), "sem CDN no index.html");
});

test("imports dos módulos existem e não há CDN no código", () => {
  const verificar = (dir) => {
    for (const e of readdirSync(join(app, dir), { withFileTypes: true })) {
      const rel = join(dir, e.name);
      if (e.isDirectory()) { verificar(rel); continue; }
      const src = readFileSync(join(app, rel), "utf8");
      for (const m of src.matchAll(/from\s+"(\.[^"]+)"/g)) assert.ok(existsSync(resolve(app, dirname(rel), m[1])), `${rel}: import ${m[1]}`);
      if (e.name !== "seed.js") assert.ok(!/https?:\/\/(?!wa\.me)/.test(src.replace(/\/\/.*$/gm, "")), `${rel}: URL externa`);
    }
  };
  verificar("js");
});
