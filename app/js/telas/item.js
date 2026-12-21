// Parte da tela 2 (Orçamento): escolher serviço da tabela e editar um item (calculadora de área, fotos, materiais).
import { preencher, h, aviso, confirmar } from "../util.js";
import { uuid } from "../db.js";
import { comprimirFoto } from "../fotos.js";
import {
  MODALIDADES, brl, numero, lerNumero, areaComPerda, quantidadeItem, maoDeObraItem, totalMateriais, r2,
} from "../calculo.js";

const MAX_FOTOS = 4;

/** Cria um item a partir de um serviço da tabela (ou livre, se servico for null). */
export function novoItem(servico) {
  const modalidade = servico ? servico.modalidade : "unidade";
  const mod = MODALIDADES[modalidade] || MODALIDADES.unidade;
  return {
    id: uuid(),
    servicoId: servico ? servico.id : null,
    nome: servico ? servico.nome : "",
    modalidade,
    unidade: servico ? servico.unidade : mod.unidade,
    quantidade: 1,
    preco: servico ? servico.sugerido : 0,
    ref: servico ? { minimo: servico.minimo, sugerido: servico.sugerido, maximo: servico.maximo } : null,
    obs: "",
    fotos: [],
    calc: {
      ativo: modalidade === "m2",
      retangulos: [{ largura: 0, comprimento: 0 }],
      usarPerda: !!(servico && servico.usaPerda),
      perdaPct: 10,
    },
    materialModo: "cliente",
    materiais: [],
  };
}

/** Lista de serviços com busca por nome e por categoria. Retorna Promise<servico | "livre" | null>. */
export function escolherServico(servicos) {
  return new Promise((ok) => {
    let busca = "", cat = "";
    const ativos = servicos.filter((s) => s.ativo);
    const cats = [...new Set(ativos.map((s) => s.categoria))];
    const lista = h("ul", { class: "lista-serv" });
    const chips = h("div", { class: "chips-modelo" });
    const fechar = (v) => { ov.remove(); ok(v); };

    const desenhar = () => {
      preencher(lista);
      const q = busca.trim().toLowerCase();
      const filtrados = ativos.filter((s) => (!cat || s.categoria === cat) && (!q || `${s.nome} ${s.categoria}`.toLowerCase().includes(q)));
      if (!filtrados.length) lista.append(h("li", { class: "vazio" }, "Nada encontrado. Use \"Item livre\" para criar um serviço na hora."));
      for (const s of filtrados) {
        lista.append(h("li", null, h("button", { class: "serv", type: "button", onclick: () => fechar(s) },
          h("div", { class: "nome" }, s.nome),
          h("div", { class: "linha2" }, h("span", null, s.categoria),
            h("span", null, s.sugerido > 0 ? `${s.modalidade === "percentual" ? numero(s.sugerido) + "%" : brl(s.sugerido)} / ${s.unidade}` : "")))));
      }
      preencher(chips, 
        h("button", { type: "button", "aria-pressed": String(!cat), onclick: () => { cat = ""; desenhar(); } }, "Todos"),
        ...cats.map((c) => h("button", { type: "button", "aria-pressed": String(cat === c), onclick: () => { cat = c; desenhar(); } }, c)));
      chips.querySelectorAll("button").forEach((b) => { if (b.getAttribute("aria-pressed") === "true") b.style.background = "#1F2328", b.style.color = "#fff"; });
    };
    const campo = h("input", { type: "search", placeholder: "Buscar pelo nome (ex.: piso, torneira)", "aria-label": "Buscar serviço" });
    campo.addEventListener("input", () => { busca = campo.value; desenhar(); });
    const ov = h("div", { class: "overlay" },
      h("div", { class: "tela" },
        h("button", { class: "voltar", type: "button", onclick: () => fechar(null) }, "‹ Voltar"),
        h("h1", null, "Qual serviço?"),
        campo, h("div", { style: "height:10px" }), chips, lista),
      h("div", { class: "overlay-rodape" }, h("button", { class: "btn sec", type: "button", onclick: () => fechar("livre") }, "Item livre (criar na hora)")));
    document.body.append(ov);
    desenhar();
  });
}

/** Editor de item em tela cheia. Retorna Promise<item | "apagar" | null>. */
export function editarItem(original, { existente }) {
  return new Promise((ok) => {
    const it = structuredClone(original);
    const corpo = h("div", { class: "tela" });
    const fechar = (v) => { ov.remove(); ok(v); };
    const campo = (rot, el, dica) => h("label", { class: "campo" }, h("span", null, rot), el, dica && h("small", null, dica));
    const entradaNum = (valor, aoMudar, { sufixo, casas = 2, rotulo } = {}) => {
      const i = h("input", { value: valor ? numero(valor, casas) : "", inputmode: "decimal", "aria-label": rotulo });
      i.addEventListener("input", () => { aoMudar(lerNumero(i.value)); atualizarTotais(); });
      return sufixo ? h("div", { class: "com-sufixo" }, i, h("b", null, sufixo)) : i;
    };

    const totalEl = h("div", { class: "area-res" });
    const areaEl = h("div", { class: "area-res" });
    function atualizarTotais() {
      const mod = MODALIDADES[it.modalidade];
      const mdo = it.modalidade === "percentual" ? null : maoDeObraItem(it);
      const mat = totalMateriais(it);
      totalEl.textContent = it.modalidade === "percentual"
        ? `Vale ${numero(it.preco)}% da mão de obra dos outros itens`
        : `Mão de obra: ${brl(mdo)}${mat ? `  ·  Materiais: ${brl(mat)}` : ""}`;
      if (it.modalidade === "m2" && it.calc.ativo) {
        const a = areaComPerda(it.calc.retangulos, it.calc.usarPerda ? it.calc.perdaPct : 0);
        areaEl.textContent = it.calc.usarPerda
          ? `Área: ${numero(a.bruta)} m² + ${numero(a.perdaPct)}% de perda = ${numero(a.total)} m²`
          : `Área: ${numero(a.bruta)} m²`;
      }
      void mod;
    }

    function desenhar() {
      const y = ov.scrollTop;
      const mod = MODALIDADES[it.modalidade];
      preencher(corpo, 
        h("button", { class: "voltar", type: "button", onclick: sair }, "‹ Voltar"),
        h("h1", null, existente ? "Editar item" : "Novo item"),
        campo("Serviço", (() => { const i = h("input", { value: it.nome, placeholder: "Ex.: Assentamento de piso" }); i.addEventListener("input", () => { it.nome = i.value; }); return i; })()),
        campo("Como cobra", (() => {
          const s = h("select", null, Object.entries(MODALIDADES).map(([id, m]) => h("option", { value: id, selected: id === it.modalidade }, m.rotulo)));
          s.addEventListener("change", () => {
            it.modalidade = s.value;
            it.unidade = MODALIDADES[s.value].unidade;
            if (s.value === "m2" && !it.calc.retangulos.length) it.calc.retangulos = [{ largura: 0, comprimento: 0 }];
            desenhar();
          });
          return s;
        })()),
        blocoQuantidade(mod),
        blocoPreco(mod),
        totalEl,
        h("h2", { class: "secao" }, "Fotos"),
        blocoFotos(),
        campo("Observação do item", (() => { const t = h("textarea", { value: it.obs, placeholder: "Ex.: sala e corredor, piso antigo a retirar" }); t.addEventListener("input", () => { it.obs = t.value; }); return t; })()),
        h("h2", { class: "secao" }, "Material"),
        blocoMateriais(),
        existente && h("button", { class: "btn perigo-sec bloco", type: "button", onclick: apagar }, "Apagar este item"));
      atualizarTotais();
      ov.scrollTop = y;
    }

    function blocoQuantidade(mod) {
      if (mod.qtdFixa) return null;
      if (it.modalidade === "m2") {
        const c = it.calc;
        const alternar = h("div", { class: "seg" },
          h("button", { type: "button", "aria-pressed": String(c.ativo), onclick: () => { c.ativo = true; if (!c.retangulos.length) c.retangulos.push({ largura: 0, comprimento: 0 }); desenhar(); } }, "Medir (largura x comprimento)"),
          h("button", { type: "button", "aria-pressed": String(!c.ativo), onclick: () => { it.quantidade = quantidadeItem(it) || it.quantidade; c.ativo = false; desenhar(); } }, "Digitar os m²"));
        if (!c.ativo) return h("div", null, alternar, campo("Área (m²)", entradaNum(it.quantidade, (v) => { it.quantidade = v; }, { sufixo: "m²", rotulo: "Área em metros quadrados" })));
        return h("div", null, alternar,
          c.retangulos.map((r, i) => h("div", { class: "ret" },
            entradaNum(r.largura, (v) => { r.largura = v; }, { rotulo: `Largura da medida ${i + 1} em metros` }),
            h("span", { class: "x" }, "x"),
            entradaNum(r.comprimento, (v) => { r.comprimento = v; }, { rotulo: `Comprimento da medida ${i + 1} em metros` }),
            h("button", { type: "button", "aria-label": `Tirar medida ${i + 1}`, onclick: () => { c.retangulos.splice(i, 1); desenhar(); } }, "✕"))),
          h("p", { class: "dica" }, "Largura x comprimento, em metros. Cada cômodo ou trecho é uma medida."),
          h("button", { class: "btn sec bloco", type: "button", onclick: () => { c.retangulos.push({ largura: 0, comprimento: 0 }); desenhar(); } }, "+ Mais uma medida"),
          h("label", { class: "marcar" },
            (() => { const k = h("input", { type: "checkbox", checked: !!c.usarPerda }); k.addEventListener("change", () => { c.usarPerda = k.checked; desenhar(); }); return k; })(),
            "Somar perda (corte e quebra)"),
          c.usarPerda && campo("Perda", entradaNum(c.perdaPct, (v) => { c.perdaPct = v; }, { sufixo: "%", rotulo: "Percentual de perda" })),
          areaEl);
      }
      const rot = { metro: "Metros", unidade: "Quantidade", diaria: "Quantas diárias", hora: "Quantas horas" }[it.modalidade] || "Quantidade";
      return campo(rot, entradaNum(it.quantidade, (v) => { it.quantidade = v; }, { sufixo: it.unidade, rotulo: rot }));
    }

    function blocoPreco(mod) {
      const rot = it.modalidade === "percentual" ? "Percentual" : it.modalidade === "empreitada" ? "Valor do serviço (preço fechado)" : `Preço por ${it.unidade || mod.unidade}`;
      const ref = it.ref && (it.ref.minimo || it.ref.maximo) ? h("small", null, `Tabela: mínimo ${numero(it.ref.minimo)} · sugerido ${numero(it.ref.sugerido)} · máximo ${numero(it.ref.maximo)}`) : null;
      return h("label", { class: "campo" }, h("span", null, rot), entradaNum(it.preco, (v) => { it.preco = v; }, { sufixo: it.modalidade === "percentual" ? "%" : "R$", rotulo: rot }), ref);
    }

    function blocoFotos() {
      const arq = h("input", { type: "file", accept: "image/*", multiple: true, hidden: true });
      const cam = h("input", { type: "file", accept: "image/*", capture: "environment", hidden: true });
      const aoEscolher = async (inp) => {
        const arqs = [...inp.files];
        inp.value = "";
        for (const f of arqs) {
          if (it.fotos.length >= MAX_FOTOS) { aviso(`No máximo ${MAX_FOTOS} fotos por item.`); break; }
          try { it.fotos.push(await comprimirFoto(f)); } catch { aviso("Não consegui abrir essa foto."); }
        }
        desenhar();
      };
      arq.addEventListener("change", () => aoEscolher(arq));
      cam.addEventListener("change", () => aoEscolher(cam));
      return h("div", null,
        h("div", { class: "fotos-grade" }, it.fotos.map((src, i) => h("div", { class: "foto-box" },
          h("img", { src, alt: `Foto ${i + 1}` }),
          h("button", { type: "button", "aria-label": `Tirar foto ${i + 1}`, onclick: () => { it.fotos.splice(i, 1); desenhar(); } }, "✕")))),
        h("div", { class: "linha-btn" },
          h("button", { class: "btn sec", type: "button", onclick: () => cam.click() }, "Tirar foto"),
          h("button", { class: "btn sec", type: "button", onclick: () => arq.click() }, "Escolher da galeria")),
        arq, cam);
    }

    function blocoMateriais() {
      const inc = it.materialModo === "incluso";
      const seg = h("div", { class: "seg" },
        h("button", { type: "button", "aria-pressed": String(!inc), onclick: () => { it.materialModo = "cliente"; desenhar(); } }, "Material por conta do cliente"),
        h("button", { type: "button", "aria-pressed": String(inc), onclick: () => { it.materialModo = "incluso"; if (!it.materiais.length) it.materiais.push({ id: uuid(), nome: "", qtd: 1, valor: 0 }); desenhar(); } }, "Material incluso no orçamento"));
      if (!inc) return seg;
      return h("div", null, seg,
        it.materiais.map((m, i) => h("div", { class: "mat-linha" },
          h("div", { class: "mat" },
            h("div", { class: "nome-mat" }, (() => { const n = h("input", { value: m.nome, placeholder: "Material (ex.: argamassa, rejunte)", "aria-label": "Nome do material" }); n.addEventListener("input", () => { m.nome = n.value; }); return n; })()),
            h("div", { class: "com-sufixo" }, entradaNum(m.qtd, (v) => { m.qtd = v; }, { rotulo: "Quantidade do material" }), h("b", null, "qtd")),
            entradaNum(m.valor, (v) => { m.valor = v; }, { sufixo: "R$", rotulo: "Valor de cada unidade" })),
          h("button", { class: "btn perigo-sec", type: "button", onclick: () => { it.materiais.splice(i, 1); desenhar(); } }, "Tirar este material"))),
        h("button", { class: "btn sec bloco", type: "button", onclick: () => { it.materiais.push({ id: uuid(), nome: "", qtd: 1, valor: 0 }); desenhar(); } }, "+ Adicionar material"),
        h("p", { class: "dica" }, "Valor de cada unidade x quantidade."));
    }

    async function apagar() {
      if (await confirmar("Apagar este item do orçamento?", { sim: "Apagar", perigo: true })) fechar("apagar");
    }
    async function sair() {
      if (JSON.stringify(it) === JSON.stringify(original)) return fechar(null);
      if (await confirmar("Sair sem salvar as mudanças deste item?", { sim: "Sair sem salvar", nao: "Continuar editando" })) fechar(null);
    }
    function salvarItem() {
      if (!it.nome.trim()) { aviso("Escreva o nome do serviço."); return; }
      if (it.materialModo === "incluso") it.materiais = it.materiais.filter((m) => m.nome.trim() || m.valor);
      if (it.modalidade === "m2" && it.calc.ativo) it.calc.retangulos = it.calc.retangulos.filter((r) => r.largura || r.comprimento);
      fechar(it);
    }

    const ov = h("div", { class: "overlay" }, corpo,
      h("div", { class: "overlay-rodape" }, h("button", { class: "btn", type: "button", onclick: salvarItem }, "Salvar item")));
    document.body.append(ov);
    desenhar();
  });
}
