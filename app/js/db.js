// IndexedDB nativo com um wrapper pequeno. Todo registro tem `id` estável (uuid) e `updatedAt` (ms),
// para facilitar a sincronização na v2 (ver app/V2.md).
import { SEED } from "./seed.js";
import { proximoNumero } from "./calculo.js";

const NOME = "batata-orcamentos";
const VERSAO = 1;
export const STORES = ["orcamentos", "servicos", "config"];

export const CONFIG_PADRAO = {
  id: "config",
  nome: "Batata Construções",
  cnpj: "",
  telefone: "(51) 8616-4015",
  whatsapp: "",
  email: "batataeconstrucoes@gmail.com",
  cidade: "Porto Alegre/RS",
  pix: "",
  logoDataUrl: "",
  garantia: "Garantia legal de 90 dias sobre o serviço executado, contra defeitos de execução (Código de Defesa do Consumidor).",
  condicoes: "Materiais não descritos neste orçamento ficam por conta do cliente. Mudanças no serviço combinadas na obra podem alterar o valor.",
  numeracaoInicial: 1,
  validadeDias: 15,
  arredondarPadrao: false,
  ultimoBackup: null,
  seedVersao: 0,
};

export const uuid = () => {
  if (globalThis.crypto && crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const x = [...b].map((v) => v.toString(16).padStart(2, "0")).join("");
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
};

let _db = null;

export function abrir() {
  if (!_db) {
    _db = new Promise((ok, erro) => {
      const rq = indexedDB.open(NOME, VERSAO);
      rq.onupgradeneeded = (e) => {
        const db = rq.result;
        if (e.oldVersion < 1) {
          const o = db.createObjectStore("orcamentos", { keyPath: "id" });
          o.createIndex("numero", "numero");
          o.createIndex("status", "status");
          o.createIndex("updatedAt", "updatedAt");
          const s = db.createObjectStore("servicos", { keyPath: "id" });
          s.createIndex("categoria", "categoria");
          s.createIndex("updatedAt", "updatedAt");
          db.createObjectStore("config", { keyPath: "id" });
        }
        // Próximas versões: if (e.oldVersion < 2) { ... }
      };
      rq.onsuccess = () => ok(rq.result);
      rq.onerror = () => erro(rq.error);
      rq.onblocked = () => erro(new Error("Banco bloqueado por outra aba"));
    });
  }
  return _db;
}

async function transacao(store, modo, fn) {
  const db = await abrir();
  return new Promise((ok, erro) => {
    const tx = db.transaction(store, modo);
    let resultado;
    const r = fn(tx.objectStore(store));
    if (r && "onsuccess" in r) r.onsuccess = () => { resultado = r.result; };
    tx.oncomplete = () => ok(resultado);
    tx.onerror = () => erro(tx.error);
    tx.onabort = () => erro(tx.error || new Error("Operação cancelada"));
  });
}

export const obter = (store, id) => transacao(store, "readonly", (s) => s.get(id));
export const todos = (store) => transacao(store, "readonly", (s) => s.getAll());
export const porIndice = (store, indice, chave) => transacao(store, "readonly", (s) => s.index(indice).getAll(chave));
export const apagar = (store, id) => transacao(store, "readwrite", (s) => s.delete(id));

/** Salva um registro, carimbando `updatedAt` (a menos que manter=true, usado na importação). */
export function salvar(store, registro, manter = false) {
  if (!registro.id) registro.id = uuid();
  if (!manter) registro.updatedAt = Date.now();
  return transacao(store, "readwrite", (s) => s.put(registro)).then(() => registro);
}

export async function salvarVarios(store, lista, manter = false) {
  const db = await abrir();
  await new Promise((ok, erro) => {
    const tx = db.transaction(store, "readwrite");
    const os = tx.objectStore(store);
    for (const r of lista) {
      if (!r.id) r.id = uuid();
      if (!manter) r.updatedAt = Date.now();
      os.put(r);
    }
    tx.oncomplete = ok;
    tx.onerror = () => erro(tx.error);
    tx.onabort = () => erro(tx.error);
  });
}

export async function obterConfig() {
  const c = await obter("config", "config");
  const cfg = { ...CONFIG_PADRAO, ...(c || {}) };
  // Dados da empresa que ainda estão vazios no aparelho recebem o padrão.
  for (const k of ["nome", "telefone", "email", "cidade"]) if (!cfg[k]) cfg[k] = CONFIG_PADRAO[k];
  return cfg;
}
export const salvarConfig = (c) => salvar("config", { ...c, id: "config" });

/** Primeira abertura: carrega a tabela de preços do seed. */
export async function iniciar() {
  const servicos = await todos("servicos");
  if (!servicos.length) {
    await salvarVarios("servicos", SEED.map((s) => ({ ...s })));
  }
  const c = await obter("config", "config");
  if (!c) await salvarConfig({ ...CONFIG_PADRAO, seedVersao: 1 });
}

/** Próximo número ORC-AAAA-001 (considera a numeração inicial das Configurações). */
export async function novoNumero() {
  const [orcs, cfg] = await Promise.all([todos("orcamentos"), obterConfig()]);
  return proximoNumero(orcs.map((o) => o.numero), new Date().getFullYear(), cfg.numeracaoInicial);
}
