// Utilitários de interface: criar elementos, avisos, confirmação, download e compartilhamento.

/** h("div", {class:"x", onclick:fn}, filhos...) */
export function h(tag, attrs, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
    else if (k === "class") el.className = v;
    else if (["value", "checked", "disabled", "selected", "htmlFor", "textContent"].includes(k)) el[k] = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  const anexar = (f) => {
    if (f === null || f === undefined || f === false) return;
    if (Array.isArray(f)) f.forEach(anexar);
    else el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  };
  filhos.forEach(anexar);
  return el;
}

/** Troca os filhos de um elemento, ignorando false/null (evita escrever "false" na tela). */
export function preencher(el, ...filhos) {
  const plano = filhos.flat(Infinity).filter((f) => f !== null && f !== undefined && f !== false);
  el.replaceChildren(...plano);
  return el;
}

export function esvaziar(el) { while (el.firstChild) el.removeChild(el.firstChild); return el; }

export function debounce(fn, ms = 400) {
  let t;
  const d = (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  d.agora = (...a) => { clearTimeout(t); return fn(...a); };
  return d;
}

export function aviso(msg, ms = 3200) {
  let area = document.getElementById("avisos");
  if (!area) { area = h("div", { id: "avisos", role: "status", "aria-live": "polite" }); document.body.append(area); }
  const el = h("div", { class: "aviso" }, msg);
  area.append(el);
  setTimeout(() => el.remove(), ms);
}

/** Caixa de confirmação grande. Retorna Promise<boolean>. */
export function confirmar(mensagem, { sim = "Sim", nao = "Cancelar", perigo = false } = {}) {
  return new Promise((ok) => {
    const fechar = (v) => { fundo.remove(); ok(v); };
    const fundo = h("div", { class: "fundo", role: "dialog", "aria-modal": "true" },
      h("div", { class: "caixa" },
        h("p", { class: "caixa-texto" }, mensagem),
        h("div", { class: "caixa-botoes" },
          h("button", { class: "btn sec", onclick: () => fechar(false) }, nao),
          h("button", { class: "btn" + (perigo ? " perigo" : ""), onclick: () => fechar(true) }, sim))));
    document.body.append(fundo);
    fundo.querySelector("button").focus();
  });
}

/** Caixa com campos simples (usada no recibo). campos: [{id, rotulo, valor, tipo}] */
export function perguntar(titulo, campos, { ok = "Continuar" } = {}) {
  return new Promise((resolver) => {
    const inputs = campos.map((c) => h("input", { id: "p-" + c.id, type: c.tipo || "text", value: c.valor ?? "", inputmode: c.tipo === "date" ? null : c.modo }));
    const fechar = (v) => { fundo.remove(); resolver(v); };
    const fundo = h("div", { class: "fundo", role: "dialog", "aria-modal": "true" },
      h("div", { class: "caixa" },
        h("h2", null, titulo),
        campos.map((c, i) => h("label", { class: "campo" }, h("span", null, c.rotulo), inputs[i])),
        h("div", { class: "caixa-botoes" },
          h("button", { class: "btn sec", onclick: () => fechar(null) }, "Cancelar"),
          h("button", { class: "btn", onclick: () => fechar(Object.fromEntries(campos.map((c, i) => [c.id, inputs[i].value]))) }, ok))));
    document.body.append(fundo);
  });
}

export function baixar(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = h("a", { href: url, download: nome });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/**
 * Compartilha um arquivo pelo sistema (abre o WhatsApp). Retorna "compartilhado", "cancelado" ou "baixado".
 * Se o aparelho não consegue compartilhar arquivos, baixa o arquivo.
 */
export async function compartilharArquivo(blob, nome, tipo, titulo, texto) {
  const arquivo = new File([blob], nome, { type: tipo });
  if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: titulo, text: texto });
      return "compartilhado";
    } catch (e) {
      if (e && e.name === "AbortError") return "cancelado";
      // outro erro: cai para o download
    }
  }
  baixar(blob, nome);
  return "baixado";
}

/** Link do WhatsApp para um número brasileiro digitado de qualquer jeito. */
export function linkWhatsApp(telefone, texto) {
  let d = String(telefone || "").replace(/\D/g, "");
  if (d && d.length <= 11) d = "55" + d;
  return `https://wa.me/${d}?text=${encodeURIComponent(texto || "")}`;
}

export const CORES_STATUS = {
  Rascunho: "st-rascunho", Enviado: "st-enviado", Aprovado: "st-aprovado", "Em obra": "st-obra",
  Concluído: "st-concluido", Pago: "st-pago", Recusado: "st-recusado",
};
export const chipStatus = (s) => h("span", { class: "chip " + (CORES_STATUS[s] || "") }, s);
