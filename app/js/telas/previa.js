// Tela 3: Prévia do PDF (orçamento ou recibo) e envio pelo WhatsApp.
import { preencher, h, aviso, baixar, compartilharArquivo, linkWhatsApp } from "../util.js";
import { obter, salvar, obterConfig } from "../db.js";
import { montarOrcamento, montarRecibo } from "../pdf.js";
import { gerarPdf, desenharPagina, A4 } from "../pdf-writer.js";
import { logoParaPdf } from "../fotos.js";
import { calcularTotais, brl, dataBR, somarDias } from "../calculo.js";

const slug = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function montar({ id, modo }) {
  const [orc, cfg] = await Promise.all([obter("orcamentos", id), obterConfig()]);
  if (!orc) return h("div", { class: "tela" }, h("h1", null, "Orçamento não encontrado"), h("a", { class: "btn", href: "#/" }, "Voltar ao início"));
  const recibo = modo === "recibo";
  if (recibo && !orc.recibo) return h("div", { class: "tela" }, h("h1", null, "Esse orçamento não tem recibo"), h("a", { class: "btn", href: `#/orc/${orc.id}` }, "Voltar"));

  const logo = await logoParaPdf(cfg);
  const doc = recibo ? montarRecibo(orc, cfg, logo, orc.recibo) : montarOrcamento(orc, cfg, logo);
  const bytes = gerarPdf(doc);
  const blob = new Blob([bytes], { type: "application/pdf" });
  const nomeArq = `${recibo ? "Recibo" : "Orcamento"}-${orc.numero}-${slug(orc.cliente?.nome) || "cliente"}.pdf`;

  const t = calcularTotais(orc);
  const nome = (orc.cliente?.nome || "").trim().split(/\s+/)[0];
  const textoMsg = recibo
    ? `Olá${nome ? ", " + nome : ""}! Segue o recibo de ${brl(orc.recibo.valor)} referente ao orçamento ${orc.numero}. Obrigado!`
    : `Olá${nome ? ", " + nome : ""}! Segue o orçamento ${orc.numero} da ${cfg.nome}: total de ${brl(t.total)}.` +
      `${orc.validadeDias ? ` Válido até ${dataBR(somarDias(orc.data, orc.validadeDias))}.` : ""} Qualquer dúvida, é só chamar.`;

  const pagsEl = h("div", { class: "paginas" });
  const extra = h("div");

  // Desenha as páginas em canvas (mesmo modelo que gera o PDF).
  const imagens = new Map();
  for (const p of doc.paginas) for (const op of p.ops) {
    if (op.t === "img" && !imagens.has(op.jpeg)) {
      try { imagens.set(op.jpeg, await createImageBitmap(new Blob([op.jpeg], { type: "image/jpeg" }))); } catch { /* sem miniatura */ }
    }
  }
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const escala = Math.min(2.2, 1.4 * dpr);
  doc.paginas.forEach((p, i) => {
    const c = h("canvas", { width: Math.round(A4.w * escala), height: Math.round(A4.h * escala), role: "img", "aria-label": `Página ${i + 1} de ${doc.paginas.length}` });
    desenharPagina(c.getContext("2d"), p, escala, imagens);
    pagsEl.append(c);
  });

  async function enviar() {
    const r = await compartilharArquivo(blob, nomeArq, "application/pdf", `${recibo ? "Recibo" : "Orçamento"} ${orc.numero}`, textoMsg);
    if (r === "cancelado") return;
    if (!recibo && r === "compartilhado" && orc.status === "Rascunho") {
      orc.status = "Enviado";
      await salvar("orcamentos", orc);
      aviso("Marquei como Enviado.");
    }
    if (r === "baixado") {
      aviso("Seu aparelho não abre o WhatsApp direto com o PDF. Salvei o arquivo: abra o WhatsApp e anexe.", 6000);
      preencher(extra, 
        h("div", { class: "alerta" },
          h("p", null, "O PDF foi salvo no aparelho. Abra a conversa do cliente e anexe o arquivo."),
          orc.cliente?.whatsapp && h("a", { class: "btn sec", href: linkWhatsApp(orc.cliente.whatsapp, textoMsg), target: "_blank", rel: "noopener" }, "Abrir conversa no WhatsApp"),
          !recibo && orc.status === "Rascunho" && h("button", { class: "btn sec", type: "button", style: "margin-top:8px", onclick: async () => { orc.status = "Enviado"; await salvar("orcamentos", orc); aviso("Marquei como Enviado."); } }, "Já mandei: marcar como Enviado")));
    }
  }

  return h("div", { class: "tela com-rodape" },
    h("div", { class: "topo" },
      h("a", { class: "voltar", href: `#/orc/${orc.id}` }, "‹ Voltar ao orçamento"),
      h("h1", null, recibo ? "Recibo" : "Prévia do PDF")),
    h("p", { class: "suave" }, "É assim que o cliente vai receber."),
    extra,
    h("button", { class: "btn sec", type: "button", style: "margin:0 0 12px;width:100%", onclick: async () => {
      const r = await compartilharArquivo(blob, nomeArq, "application/pdf", nomeArq, "");
      aviso(r === "compartilhado" ? "Pronto. Se escolheu o Drive, o PDF está na pasta Orcamentos."
        : r === "cancelado" ? "Cancelado." : "Este aparelho não abriu o Drive. Salvei o PDF no aparelho.", 5000);
    } }, "Guardar PDF no Google Drive"),
    pagsEl,
    h("div", { class: "rodape-total centro" },
      h("button", { class: "btn", type: "button", style: "flex:1", onclick: enviar }, "Mandar no WhatsApp"),
      h("button", { class: "btn sec", type: "button", onclick: () => baixar(blob, nomeArq) }, "Salvar PDF")));
}
