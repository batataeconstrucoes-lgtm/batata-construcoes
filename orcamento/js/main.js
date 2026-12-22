// Ponto de entrada: banco, rotas (por # na URL) e service worker.
import { iniciar } from "./db.js";
import { h, esvaziar } from "./util.js";
import * as inicio from "./telas/inicio.js";
import * as orcamento from "./telas/orcamento.js";
import * as previa from "./telas/previa.js";
import * as tabela from "./telas/tabela.js";
import * as config from "./telas/config.js";

const app = document.getElementById("app");
let token = 0;

function rota() {
  const partes = (location.hash || "#/").replace(/^#\/?/, "").split("/").filter(Boolean);
  const [a, b] = partes.map(decodeURIComponent);
  if (a === "orc") return { nome: "orc", tela: orcamento, id: b || "novo", semNav: true };
  if (a === "pdf") return { nome: "pdf", tela: previa, id: b, modo: "orcamento", semNav: true };
  if (a === "recibo") return { nome: "pdf", tela: previa, id: b, modo: "recibo", semNav: true };
  if (a === "tabela") return { nome: "tabela", tela: tabela };
  if (a === "config") return { nome: "config", tela: config };
  return { nome: "inicio", tela: inicio };
}

async function mostrar() {
  const meu = ++token;
  // Termina de salvar o orçamento aberto antes de trocar de tela (a lista do início já vem atualizada).
  if (window.antesDeSair) { try { await window.antesDeSair(); } catch (e) { console.error(e); } window.antesDeSair = null; }
  const r = rota();
  document.body.classList.toggle("sem-nav", !!r.semNav);
  document.querySelectorAll("#nav a").forEach((a) => {
    if (a.dataset.rota === r.nome) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
  });
  try {
    const el = await r.tela.montar(r);
    if (meu !== token) return;
    esvaziar(app).append(el);
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  } catch (e) {
    console.error(e);
    if (meu !== token) return;
    esvaziar(app).append(h("div", { class: "tela" },
      h("h1", null, "Algo deu errado"),
      h("p", null, "Não consegui abrir esta tela. Volte para o início e tente de novo."),
      h("a", { class: "btn", href: "#/" }, "Voltar ao início")));
  }
}

async function registrarSW() {
  if (!("serviceWorker" in navigator)) return;
  const barra = document.getElementById("atualizar");
  let recarregando = false;
  const oferecer = (reg) => {
    barra.hidden = false;
    document.getElementById("btn-atualizar").onclick = () => reg.waiting && reg.waiting.postMessage("SKIP_WAITING");
  };
  try {
    const reg = await navigator.serviceWorker.register("sw.js");
    if (reg.waiting && navigator.serviceWorker.controller) oferecer(reg);
    reg.addEventListener("updatefound", () => {
      const novo = reg.installing;
      if (novo) novo.addEventListener("statechange", () => {
        if (novo.state === "installed" && navigator.serviceWorker.controller) oferecer(reg);
      });
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (recarregando) return;
      recarregando = true;
      location.reload();
    });
  } catch (e) { console.warn("Service worker não registrado", e); }
}

async function comecar() {
  app.append(h("p", { class: "carregando" }, "Abrindo..."));
  try {
    await iniciar();
  } catch (e) {
    console.error(e);
    esvaziar(app).append(h("div", { class: "tela" }, h("h1", null, "Não consegui abrir o banco de dados"),
      h("p", null, "Feche outras abas deste app e tente de novo. Se estiver em aba anônima, abra numa aba normal.")));
    return;
  }
  window.addEventListener("hashchange", mostrar);
  await mostrar();
  registrarSW();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
comecar();
