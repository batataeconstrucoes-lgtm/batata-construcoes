// Tela 1: Início. Botão gigante "Novo orçamento" + lista dos orçamentos recentes.
import { h, chipStatus, aviso, baixar } from "../util.js";
import { todos, obterConfig } from "../db.js";
import { calcularTotais, brl, dataBR } from "../calculo.js";
import { backupAtrasado, exportarBackup } from "../backup.js";

export async function montar() {
  const [orcs, cfg, atrasado] = await Promise.all([todos("orcamentos"), obterConfig(), backupAtrasado()]);
  orcs.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

  const topo = h("div", { class: "topo" }, h("img", { src: "../marca/logo-ativo.svg", alt: "Batata Construções" }));
  const avisos = [];

  if (atrasado) {
    const btn = h("button", { class: "btn", type: "button" }, "Salvar cópia agora");
    btn.addEventListener("click", async () => {
      const { blob, nome } = await exportarBackup();
      baixar(blob, nome);
      aviso("Cópia salva no aparelho. Guarde o arquivo em um lugar seguro.");
      btn.closest(".alerta").remove();
    });
    avisos.push(h("div", { class: "alerta" },
      h("strong", null, "Faz mais de 7 dias sem cópia de segurança."),
      h("p", null, cfg.ultimoBackup ? `Última cópia: ${new Date(cfg.ultimoBackup).toLocaleDateString("pt-BR")}.` : "Você ainda não salvou nenhuma cópia."),
      btn));
  }
  if (!cfg.telefone) {
    avisos.push(h("div", { class: "alerta" },
      h("strong", null, "Faltam os dados da empresa."),
      h("p", null, "Coloque telefone e CNPJ para aparecerem no PDF."),
      h("a", { class: "btn sec", href: "#/config" }, "Abrir configurações")));
  }

  const lista = orcs.length
    ? orcs.slice(0, 40).map((o) => {
        const t = calcularTotais(o);
        return h("a", { class: "cartao", href: `#/orc/${o.id}` },
          h("div", { class: "cartao-linha" },
            h("span", { class: "num" }, o.numero),
            chipStatus(o.status)),
          h("div", { class: "cartao-linha" },
            h("span", null, o.cliente?.nome || "Sem nome"),
            h("span", { class: "valor" }, brl(t.total))),
          h("div", { class: "suave" }, dataBR(o.data)));
      })
    : h("p", { class: "vazio" }, "Nenhum orçamento ainda. Toque em \"Novo orçamento\" para começar.");

  return h("div", { class: "tela" },
    topo,
    avisos,
    h("a", { class: "btn grande", href: "#/orc/novo" }, "+ Novo orçamento"),
    h("h2", { class: "secao" }, "Orçamentos recentes"),
    lista);
}
