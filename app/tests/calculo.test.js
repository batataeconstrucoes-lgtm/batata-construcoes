import { test } from "node:test";
import assert from "node:assert/strict";
import {
  areaBruta, areaComPerda, quantidadeItem, totalMateriais, calcularTotais, arredondar5, proximoNumero,
  lerNumero, valorPorExtenso, somarDias, dataBR, r2,
} from "../js/calculo.js";

const orcBase = (extra = {}) => ({
  itens: [],
  ajustes: { deslocamento: 0, acrescimoPct: 0, descontoTipo: "valor", descontoValor: 0, cacamba: 0, arredondar: false },
  ...extra,
});

test("área soma vários retângulos e aplica perda de 10%", () => {
  const rets = [{ largura: 3, comprimento: 4 }, { largura: 2, comprimento: 2.5 }];
  assert.equal(areaBruta(rets), 17);
  const a = areaComPerda(rets, 10);
  assert.equal(a.bruta, 17);
  assert.equal(a.total, 18.7);
  assert.equal(areaComPerda(rets, 0).total, 17);
  assert.equal(areaComPerda([], 10).total, 0);
});

test("quantidade do item usa a calculadora quando ativa", () => {
  const item = { modalidade: "m2", quantidade: 99, calc: { ativo: true, usarPerda: true, perdaPct: 10, retangulos: [{ largura: 5, comprimento: 4 }] } };
  assert.equal(quantidadeItem(item), 22);
  item.calc.usarPerda = false;
  assert.equal(quantidadeItem(item), 20);
  item.calc.ativo = false;
  assert.equal(quantidadeItem(item), 99);
  assert.equal(quantidadeItem({ modalidade: "empreitada", quantidade: 5 }), 1);
});

test("materiais: só contam quando inclusos", () => {
  const mats = [{ qtd: 2, valor: 10.5 }, { qtd: 3, valor: 4 }];
  assert.equal(totalMateriais({ materialModo: "incluso", materiais: mats }), 33);
  assert.equal(totalMateriais({ materialModo: "cliente", materiais: mats }), 0);
});

test("total: mão de obra + materiais por item", () => {
  const orc = orcBase({
    itens: [
      { id: "a", modalidade: "m2", preco: 50, calc: { ativo: true, usarPerda: true, perdaPct: 10, retangulos: [{ largura: 10, comprimento: 2 }] }, materialModo: "incluso", materiais: [{ qtd: 1, valor: 200 }] },
      { id: "b", modalidade: "diaria", quantidade: 2, preco: 320, materialModo: "cliente" },
      { id: "c", modalidade: "unidade", quantidade: 1, preco: 250 },
    ],
  });
  const t = calcularTotais(orc);
  assert.equal(t.subtotalMaoDeObra, 22 * 50 + 640 + 250);
  assert.equal(t.subtotalMateriais, 200);
  assert.equal(t.total, 1100 + 640 + 250 + 200);
});

test("desconto em R$ e em %, acréscimo e extras", () => {
  const itens = [{ id: "a", modalidade: "diaria", quantidade: 5, preco: 200 }]; // 1000
  let t = calcularTotais(orcBase({ itens, ajustes: { descontoTipo: "valor", descontoValor: 100 } }));
  assert.equal(t.desconto, 100);
  assert.equal(t.total, 900);
  t = calcularTotais(orcBase({ itens, ajustes: { descontoTipo: "pct", descontoValor: 10 } }));
  assert.equal(t.desconto, 100);
  assert.equal(t.total, 900);
  t = calcularTotais(orcBase({ itens, ajustes: { acrescimoPct: 15 } }));
  assert.equal(t.acrescimo, 150);
  assert.equal(t.total, 1150);
  // acréscimo antes do desconto; deslocamento e caçamba entram sem desconto
  t = calcularTotais(orcBase({ itens, ajustes: { acrescimoPct: 10, descontoTipo: "pct", descontoValor: 10, deslocamento: 30, cacamba: 500 } }));
  assert.equal(t.total, 1100 - 110 + 30 + 500);
  // desconto não passa do total
  t = calcularTotais(orcBase({ itens, ajustes: { descontoTipo: "valor", descontoValor: 5000 } }));
  assert.equal(t.total, 0);
});

test("item percentual vale % da mão de obra dos outros itens", () => {
  const t = calcularTotais(orcBase({ itens: [
    { id: "a", modalidade: "diaria", quantidade: 2, preco: 300 },
    { id: "p", modalidade: "percentual", preco: 15 },
  ] }));
  assert.equal(t.linhas[1].maoDeObra, 90);
  assert.equal(t.total, 690);
});

test("arredondamento a R$ 5 é opcional", () => {
  assert.equal(arredondar5(1234.4), 1235);
  assert.equal(arredondar5(1232.4), 1230);
  assert.equal(arredondar5(1232.5), 1235);
  const itens = [{ id: "a", modalidade: "unidade", quantidade: 1, preco: 1233.4 }];
  let t = calcularTotais(orcBase({ itens }));
  assert.equal(t.total, 1233.4);
  assert.equal(t.arredondamento, 0);
  t = calcularTotais(orcBase({ itens, ajustes: { arredondar: true } }));
  assert.equal(t.total, 1235);
  assert.equal(t.arredondamento, 1.6);
});

test("centavos não acumulam erro de ponto flutuante", () => {
  assert.equal(r2(0.1 + 0.2), 0.3);
  const t = calcularTotais(orcBase({ itens: [{ id: "a", modalidade: "m2", quantidade: 3, preco: 0.1 }, { id: "b", modalidade: "m2", quantidade: 3, preco: 0.2 }] }));
  assert.equal(t.total, 0.9);
});

test("numeração ORC-AAAA-001", () => {
  assert.equal(proximoNumero([], 2026), "ORC-2026-001");
  assert.equal(proximoNumero(["ORC-2026-001", "ORC-2026-007", "ORC-2025-050"], 2026), "ORC-2026-008");
  assert.equal(proximoNumero(["ORC-2026-001"], 2026, 100), "ORC-2026-100");
  assert.equal(proximoNumero(["ORC-2025-050"], 2026), "ORC-2026-001");
});

test("números e datas no padrão brasileiro", () => {
  assert.equal(lerNumero("1.234,56"), 1234.56);
  assert.equal(lerNumero("12,5"), 12.5);
  assert.equal(lerNumero("12.5"), 12.5);
  assert.equal(lerNumero(""), 0);
  assert.equal(somarDias("2026-12-20", 15), "2027-01-04");
  assert.equal(dataBR("2026-03-09"), "09/03/2026");
});

test("valor por extenso", () => {
  assert.equal(valorPorExtenso(1), "um real");
  assert.equal(valorPorExtenso(1250.5), "mil duzentos e cinquenta reais e cinquenta centavos");
  assert.equal(valorPorExtenso(2000), "dois mil reais");
  assert.equal(valorPorExtenso(100), "cem reais");
  assert.equal(valorPorExtenso(0.01), "um centavo");
  assert.equal(valorPorExtenso(2345), "dois mil trezentos e quarenta e cinco reais");
});
