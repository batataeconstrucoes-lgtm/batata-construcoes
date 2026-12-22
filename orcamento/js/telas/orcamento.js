// Tela 2: Orçamento (cliente, itens, ajustes, prazo, pagamento) com o total sempre visível no rodapé.
import { preencher, h, aviso, confirmar, perguntar, debounce, chipStatus } from "../util.js";
import { obter, salvar, apagar, todos, obterConfig, novoNumero, uuid } from "../db.js";
import { calcularTotais, brl, numero, lerNumero, hojeISO, STATUS, STATUS_COM_RECIBO, quantidadeItem, MODALIDADES } from "../calculo.js";
import { escolherServico, novoItem, editarItem } from "./item.js";

const MODELOS_PAGAMENTO = [
  ["50% na entrada, 50% na entrega", "50% na entrada e 50% na entrega."],
  ["Semanal, conforme a medição", "Semanal, conforme medição do serviço executado."],
  ["À vista, com desconto", "À vista, com desconto."],
];

export async function montar({ id }) {
  const cfg = await obterConfig();
  let orc;
  let existe = true;
  if (id === "novo") {
    existe = false;
    orc = {
      id: uuid(), numero: await novoNumero(), status: "Rascunho", data: hojeISO(),
      cliente: { nome: "", whatsapp: "", endereco: "", obs: "" },
      itens: [],
      ajustes: { deslocamento: 0, acrescimoPct: 0, descontoTipo: "valor", descontoValor: 0, cacamba: 0, arredondar: !!cfg.arredondarPadrao },
      prazoDias: 0, validadeDias: cfg.validadeDias || 15, pagamento: "",
      garantia: cfg.garantia, condicoes: cfg.condicoes, recibo: null,
    };
  } else {
    orc = await obter("orcamentos", id);
    if (!orc) {
      return h("div", { class: "tela" }, h("h1", null, "Orçamento não encontrado"), h("a", { class: "btn", href: "#/" }, "Voltar ao início"));
    }
  }

  // Salva sozinho meio segundo depois de cada mudança e, sem esperar, ao sair da tela ou fechar o app.
  let sujo = false;
  const gravar = debounce(async () => {
    sujo = false;
    await salvar("orcamentos", orc);
    if (!existe && location.hash === "#/orc/novo") history.replaceState(null, "", `#/orc/${orc.id}`);
    existe = true;
  }, 500);
  const mudou = () => { sujo = true; atualizarTotal(); gravar(); };
  const salvarJa = () => (sujo ? gravar.agora() : Promise.resolve());
  const aoEsconder = () => { if (document.visibilityState === "hidden") salvarJa(); };
  document.addEventListener("visibilitychange", aoEsconder);
  window.addEventListener("pagehide", salvarJa);
  window.antesDeSair = () => {
    document.removeEventListener("visibilitychange", aoEsconder);
    window.removeEventListener("pagehide", salvarJa);
    return salvarJa();
  };

  const campo = (rot, el, dica) => h("label", { class: "campo" }, h("span", null, rot), el, dica && h("small", null, dica));
  const texto = (obj, k, extra = {}) => {
    const i = h("input", { value: obj[k] ?? "", ...extra });
    i.addEventListener("input", () => { obj[k] = i.value; mudou(); });
    return i;
  };
  const numeroCampo = (obj, k, { sufixo, rotulo } = {}) => {
    const i = h("input", { value: obj[k] ? numero(obj[k]) : "", inputmode: "decimal", "aria-label": rotulo });
    i.addEventListener("input", () => { obj[k] = lerNumero(i.value); mudou(); });
    return sufixo ? h("div", { class: "com-sufixo" }, i, h("b", null, sufixo)) : i;
  };

  // --- Rodapé com total ---
  const totalEl = h("strong", null, "R$ 0,00");
  const resumoEl = h("div", { class: "resumo" });
  function atualizarTotal() {
    const t = calcularTotais(orc);
    totalEl.textContent = brl(t.total);
    const linhas = [["Mão de obra", brl(t.subtotalMaoDeObra)]];
    if (t.subtotalMateriais) linhas.push(["Materiais", brl(t.subtotalMateriais)]);
    if (t.acrescimo) linhas.push(["Acréscimo", brl(t.acrescimo)]);
    if (t.desconto) linhas.push(["Desconto", "- " + brl(t.desconto)]);
    if (t.deslocamento) linhas.push(["Deslocamento", brl(t.deslocamento)]);
    if (t.cacamba) linhas.push(["Caçamba / entulho", brl(t.cacamba)]);
    if (t.arredondamento) linhas.push(["Arredondamento", (t.arredondamento < 0 ? "- " : "") + brl(Math.abs(t.arredondamento))]);
    preencher(resumoEl, 
      ...linhas.map(([r, v]) => h("div", null, h("span", null, r), h("span", null, v))),
      h("div", { class: "total" }, h("span", null, "Total"), h("span", null, brl(t.total))));
  }

  // --- Itens ---
  const itensEl = h("div");
  function desenharItens() {
    const t = calcularTotais(orc);
    preencher(itensEl);
    if (!orc.itens.length) itensEl.append(h("p", { class: "vazio" }, "Ainda não tem nenhum serviço. Toque em \"Adicionar item\"."));
    orc.itens.forEach((it, idx) => {
      const l = t.linhas[idx];
      const mod = MODALIDADES[it.modalidade] || {};
      const qtd = it.modalidade === "percentual" ? `${numero(it.preco)}%` : mod.qtdFixa ? "preço fechado" : `${numero(quantidadeItem(it))} ${it.unidade || ""} x ${brl(it.preco)}`;
      itensEl.append(h("button", { class: "cartao item", type: "button", onclick: () => abrirItem(idx) },
        h("div", { class: "miolo" }, h("span", { class: "nome" }, it.nome || "Serviço"), h("span", { class: "valor" }, brl(l.maoDeObra))),
        h("div", { class: "suave" }, qtd),
        l.materiais > 0 && h("div", { class: "suave" }, `Materiais incluídos: ${brl(l.materiais)}`),
        it.materialModo === "cliente" && it.modalidade !== "percentual" && h("div", { class: "suave" }, "Material por conta do cliente"),
        it.fotos && it.fotos.length > 0 && h("div", { class: "mini-fotos" }, it.fotos.map((f) => h("img", { src: f, alt: "" })))));
    });
  }

  async function abrirItem(idx) {
    const r = await editarItem(orc.itens[idx], { existente: true });
    if (r === "apagar") orc.itens.splice(idx, 1);
    else if (r) orc.itens[idx] = r;
    else return;
    desenharItens(); mudou();
  }

  async function adicionarItem() {
    const servicos = await todos("servicos");
    const esc = await escolherServico(servicos);
    if (!esc) return;
    const r = await editarItem(novoItem(esc === "livre" ? null : esc), { existente: false });
    if (!r || r === "apagar") return;
    orc.itens.push(r);
    desenharItens(); mudou();
  }

  // --- Campos ---
  const statusSel = h("select", { "aria-label": "Situação do orçamento" }, STATUS.map((s) => h("option", { value: s, selected: s === orc.status }, s)));
  const chipEl = h("span");
  const acoesExtra = h("div", { class: "linha-btn" });
  const mostrarStatus = () => {
    preencher(chipEl, chipStatus(orc.status));
    preencher(acoesExtra, 
      STATUS_COM_RECIBO.includes(orc.status) && h("button", { class: "btn sec", type: "button", onclick: gerarRecibo }, "Gerar recibo"));
  };
  statusSel.addEventListener("change", () => { orc.status = statusSel.value; mostrarStatus(); mudou(); });

  const pagamento = h("textarea", { value: orc.pagamento, placeholder: "Como o cliente vai pagar" });
  pagamento.addEventListener("input", () => { orc.pagamento = pagamento.value; mudou(); });

  const descTipo = h("select", { "aria-label": "Desconto em reais ou em por cento" },
    h("option", { value: "valor", selected: orc.ajustes.descontoTipo === "valor" }, "Desconto em R$"),
    h("option", { value: "pct", selected: orc.ajustes.descontoTipo === "pct" }, "Desconto em %"));
  descTipo.addEventListener("change", () => { orc.ajustes.descontoTipo = descTipo.value; mudou(); });

  const arred = h("input", { type: "checkbox", checked: !!orc.ajustes.arredondar });
  arred.addEventListener("change", () => { orc.ajustes.arredondar = arred.checked; mudou(); });

  async function verPdf() {
    if (!orc.itens.length) { aviso("Adicione pelo menos um item para gerar o PDF."); return; }
    if (!orc.cliente.nome.trim()) { aviso("Escreva o nome do cliente."); return; }
    await gravar.agora();
    location.hash = `#/pdf/${orc.id}`;
  }

  async function gerarRecibo() {
    const t = calcularTotais(orc);
    const r = await perguntar("Recibo", [
      { id: "valor", rotulo: "Valor recebido (R$)", valor: numero(orc.recibo?.valor ?? t.total), modo: "decimal" },
      { id: "data", rotulo: "Data", valor: orc.recibo?.data || hojeISO(), tipo: "date" },
      { id: "forma", rotulo: "Forma de pagamento (opcional)", valor: orc.recibo?.forma || "" },
    ], { ok: "Gerar recibo" });
    if (!r) return;
    const valor = lerNumero(r.valor);
    if (!(valor > 0)) { aviso("Informe o valor recebido."); return; }
    orc.recibo = { valor, data: r.data || hojeISO(), forma: r.forma.trim() };
    await gravar.agora();
    location.hash = `#/recibo/${orc.id}`;
  }

  async function duplicar() {
    const copia = structuredClone(orc);
    copia.id = uuid();
    copia.numero = await novoNumero();
    copia.status = "Rascunho";
    copia.data = hojeISO();
    copia.recibo = null;
    copia.itens.forEach((i) => { i.id = uuid(); (i.materiais || []).forEach((m) => { m.id = uuid(); }); });
    await gravar.agora();
    await salvar("orcamentos", copia);
    aviso(`Criei ${copia.numero} a partir deste. Troque o cliente e ajuste os valores.`, 4500);
    location.hash = `#/orc/${copia.id}`;
  }

  async function excluir() {
    if (!(await confirmar(`Apagar o orçamento ${orc.numero}? Não dá para desfazer.`, { sim: "Apagar", perigo: true }))) return;
    if (existe) await apagar("orcamentos", orc.id);
    location.hash = "#/";
  }

  const raiz = h("div", { class: "tela com-rodape" },
    h("div", { class: "topo" },
      h("a", { class: "voltar", href: "#/", onclick: () => gravar.agora() }, "‹ Início"),
      h("h1", null, orc.numero), chipEl),
    campo("Situação", statusSel),
    acoesExtra,

    h("h2", { class: "secao" }, "Cliente"),
    campo("Nome do cliente", texto(orc.cliente, "nome", { autocomplete: "off", placeholder: "Nome" })),
    campo("WhatsApp", texto(orc.cliente, "whatsapp", { type: "tel", placeholder: "(51) 99999-9999" })),
    campo("Endereço ou bairro", texto(orc.cliente, "endereco")),
    campo("Observações", (() => { const t = h("textarea", { value: orc.cliente.obs }); t.addEventListener("input", () => { orc.cliente.obs = t.value; mudou(); }); return t; })()),

    h("h2", { class: "secao" }, "Serviços"),
    itensEl,
    h("button", { class: "btn bloco", type: "button", onclick: adicionarItem, style: "margin-bottom:8px" }, "+ Adicionar item"),

    h("h2", { class: "secao" }, "Ajustes"),
    campo("Deslocamento", numeroCampo(orc.ajustes, "deslocamento", { sufixo: "R$", rotulo: "Deslocamento em reais" })),
    campo("Acréscimo (urgência, andar alto, fim de semana)", numeroCampo(orc.ajustes, "acrescimoPct", { sufixo: "%", rotulo: "Acréscimo em por cento" })),
    descTipo,
    h("div", { style: "height:10px" }),
    campo("Valor do desconto", numeroCampo(orc.ajustes, "descontoValor", { sufixo: "", rotulo: "Valor do desconto" })),
    campo("Caçamba / entulho", numeroCampo(orc.ajustes, "cacamba", { sufixo: "R$", rotulo: "Caçamba em reais" })),
    h("label", { class: "marcar" }, arred, "Arredondar o total para R$ 5"),

    h("h2", { class: "secao" }, "Prazo e pagamento"),
    h("div", { class: "par" },
      campo("Prazo (dias)", numeroCampo(orc, "prazoDias", { rotulo: "Prazo em dias" })),
      campo("Validade (dias)", numeroCampo(orc, "validadeDias", { rotulo: "Validade em dias" }))),
    h("span", { class: "dica", style: "margin:-8px 0 10px" }, "A proposta vale por esse número de dias."),
    h("div", { class: "chips-modelo" }, MODELOS_PAGAMENTO.map(([rot, txt]) =>
      h("button", { type: "button", onclick: () => { orc.pagamento = txt; pagamento.value = txt; mudou(); } }, rot))),
    campo("Forma de pagamento", pagamento),

    h("h2", { class: "secao" }, "Resumo"),
    h("div", { class: "cartao" }, resumoEl),

    h("div", { class: "linha-btn" },
      h("button", { class: "btn sec", type: "button", onclick: duplicar }, "Duplicar orçamento"),
      h("button", { class: "btn perigo-sec", type: "button", onclick: excluir }, "Apagar orçamento")),

    h("div", { class: "rodape-total" },
      h("div", null, h("small", null, "Total"), totalEl),
      h("button", { class: "btn", type: "button", onclick: verPdf }, "Ver PDF")));

  mostrarStatus();
  desenharItens();
  atualizarTotal();
  return raiz;
}
