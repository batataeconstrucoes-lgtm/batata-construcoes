// Tela 4: Tabela de preços (lista editável: adicionar, editar, desativar).
import { h, esvaziar, aviso } from "../util.js";
import { todos, salvar, uuid } from "../db.js";
import { MODALIDADES, brl, lerNumero, numero } from "../calculo.js";

export async function montar() {
  let servicos = await todos("servicos");
  let busca = "";
  const raiz = h("div", { class: "tela" });
  const lista = h("div");

  const campoBusca = h("input", { type: "search", placeholder: "Buscar serviço ou categoria", "aria-label": "Buscar serviço" });
  campoBusca.addEventListener("input", () => { busca = campoBusca.value; desenhar(); });

  function desenhar() {
    esvaziar(lista);
    const q = busca.trim().toLowerCase();
    const filtrados = servicos.filter((s) => !q || `${s.nome} ${s.categoria}`.toLowerCase().includes(q));
    const grupos = new Map();
    for (const s of filtrados.sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nome.localeCompare(b.nome))) {
      if (!grupos.has(s.categoria)) grupos.set(s.categoria, []);
      grupos.get(s.categoria).push(s);
    }
    if (!filtrados.length) lista.append(h("p", { class: "vazio" }, "Nenhum serviço encontrado."));
    for (const [cat, itens] of grupos) {
      lista.append(h("h2", { class: "secao" }, cat));
      for (const s of itens) {
        lista.append(h("button", { class: "serv" + (s.ativo ? "" : " off"), type: "button", onclick: () => editar(s) },
          h("div", { class: "nome" }, s.nome),
          h("div", { class: "linha2" },
            h("span", null, s.sugerido > 0 ? `${s.modalidade === "percentual" ? numero(s.sugerido) + "%" : brl(s.sugerido)} / ${s.unidade}` : `Sem preço / ${s.unidade}`),
            h("span", null, s.minimo || s.maximo ? `mín ${numero(s.minimo)} · máx ${numero(s.maximo)}` : "")),
          !s.ativo && h("div", { class: "aviso-preco" }, s.aviso ? `Desativado: ${s.aviso}` : "Desativado (não aparece ao montar orçamento)")));
      }
    }
  }

  function editar(s) {
    const novo = !s;
    const d = s ? { ...s } : { id: uuid(), categoria: "Outros", nome: "", unidade: "un", modalidade: "unidade", minimo: 0, sugerido: 0, maximo: 0, obs: "", fonte: "", ativo: true, aviso: "", usaPerda: false, origem: "usuario" };
    const campo = (rot, el, dica) => h("label", { class: "campo" }, h("span", null, rot), el, dica && h("small", null, dica));
    const txt = (k, extra = {}) => { const i = h("input", { value: d[k] ?? "", ...extra }); i.addEventListener("input", () => { d[k] = i.value; }); return i; };
    const num = (k) => { const i = h("input", { value: d[k] ? numero(d[k]) : "", inputmode: "decimal" }); i.addEventListener("input", () => { d[k] = lerNumero(i.value); }); return i; };
    const selMod = h("select", null, Object.entries(MODALIDADES).map(([id, m]) => h("option", { value: id, selected: id === d.modalidade }, m.rotulo)));
    const inUn = txt("unidade");
    selMod.addEventListener("change", () => { d.modalidade = selMod.value; d.unidade = MODALIDADES[d.modalidade].unidade; inUn.value = d.unidade; });
    const ativo = h("input", { type: "checkbox", checked: !!d.ativo });
    ativo.addEventListener("change", () => { d.ativo = ativo.checked; if (d.ativo) d.aviso = ""; });
    const perda = h("input", { type: "checkbox", checked: !!d.usaPerda });
    perda.addEventListener("change", () => { d.usaPerda = perda.checked; });
    const obs = h("textarea", { value: d.obs || "" });
    obs.addEventListener("input", () => { d.obs = obs.value; });

    const fechar = () => ov.remove();
    const salvarServ = async () => {
      if (!d.nome.trim()) { aviso("Escreva o nome do serviço."); return; }
      if (d.modalidade === "percentual" && !d.unidade) d.unidade = "%";
      await salvar("servicos", d);
      servicos = await todos("servicos");
      desenhar();
      fechar();
      aviso("Preço salvo. Já vale nos próximos orçamentos.");
    };
    const ov = h("div", { class: "overlay" },
      h("div", { class: "tela" },
        h("button", { class: "voltar", type: "button", onclick: fechar }, "‹ Voltar"),
        h("h1", null, novo ? "Novo serviço" : "Editar serviço"),
        d.aviso && h("div", { class: "alerta" }, d.aviso),
        campo("Nome do serviço", txt("nome")),
        campo("Categoria", txt("categoria", { list: "cats" })),
        h("datalist", { id: "cats" }, [...new Set(servicos.map((x) => x.categoria))].map((c) => h("option", { value: c }))),
        campo("Como cobra", selMod),
        campo("Unidade (aparece no PDF)", inUn),
        campo("Preço que você cobra (sugerido)", num("sugerido"), "Este é o valor que vem preenchido nos orçamentos."),
        h("div", { class: "par" }, campo("Mínimo", num("minimo")), campo("Máximo", num("maximo"))),
        h("label", { class: "marcar" }, ativo, "Usar este serviço nos orçamentos"),
        h("label", { class: "marcar" }, perda, "Piso: sugerir 10% de perda"),
        campo("Observação", obs),
        d.fonte && h("p", { class: "dica" }, `Referência: ${d.fonte}`)),
      h("div", { class: "overlay-rodape" }, h("button", { class: "btn", type: "button", onclick: salvarServ }, "Salvar")));
    document.body.append(ov);
  }

  raiz.append(
    h("h1", null, "Tabela de preços"),
    h("p", { class: "suave" }, "Toque num serviço para mudar o preço. O que você salvar passa a valer nos próximos orçamentos."),
    campoBusca,
    h("div", { class: "linha-btn" }, h("button", { class: "btn", type: "button", onclick: () => editar(null) }, "+ Novo serviço")),
    lista);
  desenhar();
  return raiz;
}
