// Tela 5: Configurações (empresa, logo, textos padrão, numeração e backup).
import { h, aviso, confirmar, baixar, compartilharArquivo } from "../util.js";
import { obterConfig, salvarConfig } from "../db.js";
import { prepararLogo } from "../fotos.js";
import { exportarBackup, importarBackup } from "../backup.js";
import { lerNumero } from "../calculo.js";

export async function montar() {
  let cfg = await obterConfig();
  const raiz = h("div", { class: "tela" });

  const campo = (rot, el, dica) => h("label", { class: "campo" }, h("span", null, rot), el, dica && h("small", null, dica));
  const txt = (k, extra = {}) => {
    const i = h("input", { value: cfg[k] ?? "", ...extra });
    i.addEventListener("input", () => { cfg[k] = i.value; guardar(); });
    return i;
  };
  const area = (k) => {
    const t = h("textarea", { value: cfg[k] ?? "" });
    t.addEventListener("input", () => { cfg[k] = t.value; guardar(); });
    return t;
  };
  let timer;
  const guardar = () => { clearTimeout(timer); timer = setTimeout(() => salvarConfig(cfg).then(() => aviso("Salvo", 1200)), 600); };

  const logoImg = h("img", { class: "logo-prev", alt: "Logo atual", src: cfg.logoDataUrl || "../marca/logo-ativo.svg" });
  const arq = h("input", { type: "file", accept: "image/*", hidden: true });
  arq.addEventListener("change", async () => {
    if (!arq.files[0]) return;
    try {
      cfg.logoDataUrl = await prepararLogo(arq.files[0]);
      logoImg.src = cfg.logoDataUrl;
      await salvarConfig(cfg);
      aviso("Logo trocado.");
    } catch { aviso("Não consegui abrir essa imagem."); }
    arq.value = "";
  });

  const ultimo = h("p", { class: "dica" });
  const mostrarUltimo = () => { ultimo.textContent = cfg.ultimoBackup ? `Última cópia: ${new Date(cfg.ultimoBackup).toLocaleString("pt-BR")}` : "Você ainda não salvou nenhuma cópia."; };
  mostrarUltimo();

  const arqBackup = h("input", { type: "file", accept: "application/json,.json", hidden: true });
  arqBackup.addEventListener("change", async () => {
    const f = arqBackup.files[0];
    arqBackup.value = "";
    if (!f) return;
    if (!(await confirmar("Trazer os dados deste arquivo para o app? Orçamentos e preços iguais ficam com a versão mais recente.", { sim: "Trazer dados" }))) return;
    try {
      const r = await importarBackup(await f.text());
      aviso(`Pronto: ${r.orcamentos} orçamentos e ${r.servicos} serviços trazidos.`);
      setTimeout(() => location.reload(), 1600);
    } catch (e) { aviso(e.message || "Não consegui ler o arquivo."); }
  });

  raiz.append(
    h("h1", null, "Configurações"),
    h("h2", { class: "secao" }, "Sua empresa"),
    campo("Nome da empresa", txt("nome")),
    campo("CNPJ", txt("cnpj", { inputmode: "numeric" })),
    campo("Telefone / WhatsApp", txt("telefone", { type: "tel" })),
    campo("E-mail", txt("email", { type: "email" })),
    campo("Cidade", txt("cidade")),
    campo("Chave PIX", txt("pix"), "Aparece no PDF, na forma de pagamento. Pode ser CPF, CNPJ, telefone ou e-mail."),
    h("h2", { class: "secao" }, "Logo"),
    logoImg,
    h("div", { class: "linha-btn" },
      h("button", { class: "btn sec", type: "button", onclick: () => arq.click() }, "Trocar logo"),
      h("button", { class: "btn sec", type: "button", onclick: async () => { cfg.logoDataUrl = ""; logoImg.src = "../marca/logo-ativo.svg"; await salvarConfig(cfg); aviso("Voltou o logo padrão."); } }, "Usar logo padrão")),
    arq,
    h("h2", { class: "secao" }, "Textos padrão do PDF"),
    campo("Garantia", area("garantia")),
    campo("Condições", area("condicoes")),
    h("h2", { class: "secao" }, "Orçamentos"),
    campo("Número do primeiro orçamento", (() => {
      const i = h("input", { value: cfg.numeracaoInicial, inputmode: "numeric" });
      i.addEventListener("input", () => { cfg.numeracaoInicial = Math.max(1, Math.floor(lerNumero(i.value)) || 1); guardar(); });
      return i;
    })(), "Ex.: 1 gera ORC-2026-001. Se já tem orçamentos, o app continua depois do último."),
    campo("Validade padrão (dias)", (() => {
      const i = h("input", { value: cfg.validadeDias, inputmode: "numeric" });
      i.addEventListener("input", () => { cfg.validadeDias = Math.max(1, Math.floor(lerNumero(i.value)) || 15); guardar(); });
      return i;
    })()),
    h("label", { class: "marcar" }, (() => {
      const c = h("input", { type: "checkbox", checked: !!cfg.arredondarPadrao });
      c.addEventListener("change", () => { cfg.arredondarPadrao = c.checked; guardar(); });
      return c;
    })(), "Arredondar o total para R$ 5 nos novos orçamentos"),
    h("h2", { class: "secao" }, "Cópia de segurança"),
    h("p", null, "Os orçamentos ficam só neste celular. Toque em \"Guardar cópia no Google Drive\", escolha Drive e a pasta Orcamentos."),
    ultimo,
    h("div", { class: "linha-btn" },
      h("button", { class: "btn", type: "button", onclick: async () => {
        const { blob, nome } = await exportarBackup();
        baixar(blob, nome);
        cfg = await obterConfig(); mostrarUltimo();
        aviso("Cópia salva no aparelho.");
      } }, "Salvar cópia agora"),
      h("button", { class: "btn sec", type: "button", onclick: async () => {
        const { blob, nome } = await exportarBackup();
        const r = await compartilharArquivo(blob, nome, "application/json", "Cópia dos orçamentos",
          "Cópia de segurança dos orçamentos da Batata Construções");
        cfg = await obterConfig(); mostrarUltimo();
        aviso(r === "compartilhado" ? "Pronto. Se escolheu o Drive, a cópia está na pasta Orcamentos."
          : r === "cancelado" ? "Cancelado." : "Este aparelho não abriu o Drive. Salvei a cópia no aparelho.", 5000);
      } }, "Guardar cópia no Google Drive"),
      h("button", { class: "btn sec", type: "button", onclick: () => arqBackup.click() }, "Trazer cópia de um arquivo")),
    arqBackup);
  return raiz;
}
