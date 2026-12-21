// Backup em JSON: exportar, importar (mescla pelo mais recente) e aviso depois de 7 dias.
import { todos, salvarVarios, obterConfig, salvarConfig } from "./db.js";
import { hojeISO } from "./calculo.js";

export const DIAS_AVISO = 7;

export async function montarBackup() {
  const [orcamentos, servicos, config] = await Promise.all([todos("orcamentos"), todos("servicos"), obterConfig()]);
  return { app: "batata-orcamentos", versao: 1, exportadoEm: new Date().toISOString(), config, servicos, orcamentos };
}

export async function exportarBackup() {
  const dados = await montarBackup();
  const blob = new Blob([JSON.stringify(dados)], { type: "application/json" });
  const nome = `backup-batata-${hojeISO()}.json`;
  const cfg = await obterConfig();
  await salvarConfig({ ...cfg, ultimoBackup: Date.now() });
  return { blob, nome };
}

/** Importa um backup. Registros iguais: vale o mais recente (updatedAt). Retorna contagens. */
export async function importarBackup(texto) {
  let d;
  try { d = JSON.parse(texto); } catch { throw new Error("Este arquivo não é um backup válido."); }
  if (!d || d.app !== "batata-orcamentos" || !Array.isArray(d.orcamentos) || !Array.isArray(d.servicos)) {
    throw new Error("Este arquivo não é um backup do app do Batata.");
  }
  const mesclar = async (store, novos) => {
    const atuais = new Map((await todos(store)).map((r) => [r.id, r]));
    const aplicar = novos.filter((r) => r && r.id && (!atuais.has(r.id) || (r.updatedAt || 0) > (atuais.get(r.id).updatedAt || 0)));
    await salvarVarios(store, aplicar, true);
    return aplicar.length;
  };
  const orcamentos = await mesclar("orcamentos", d.orcamentos);
  const servicos = await mesclar("servicos", d.servicos);
  if (d.config) {
    const atual = await obterConfig();
    await salvarConfig({ ...d.config, ultimoBackup: atual.ultimoBackup, id: "config" });
  }
  return { orcamentos, servicos };
}

/** true se nunca foi feito backup (e já há orçamentos) ou se faz mais de 7 dias. */
export async function backupAtrasado() {
  const [cfg, orcs] = await Promise.all([obterConfig(), todos("orcamentos")]);
  if (!orcs.length) return false;
  if (!cfg.ultimoBackup) return true;
  return (Date.now() - cfg.ultimoBackup) / 86400000 > DIAS_AVISO;
}
