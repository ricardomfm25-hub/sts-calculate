import { test } from "node:test";
import assert from "node:assert/strict";
import { editDistance, getUnit, parseQuickQuery, searchFormulas, searchUnits } from "../src/index.js";

test("distância de edição com transposição e corte", () => {
  assert.equal(editDistance("pressao", "pressao", 2), 0);
  assert.equal(editDistance("presao", "pressao", 2), 1);
  assert.equal(editDistance("fahrenhiet", "fahrenheit", 2), 1);
  assert.equal(editDistance("abc", "xyzuvw", 2), 3);
});

test("pesquisa tolera gralhas", () => {
  assert.equal(searchUnits("fahrenhiet", "pt")[0]?.unitId, "temperature.F");
  assert.ok(searchUnits("presao", "pt").some((h) => h.groupId === "pressure"));
  assert.ok(searchFormulas("potensia", "pt").length > 0);
});

test("gralhas nunca passam à frente de acertos exatos", () => {
  const hits = searchUnits("psi", "pt");
  assert.equal(hits[0]?.unitId.startsWith("pressure.psi"), true);
  assert.equal(searchUnits("bar", "pt")[0]?.unitId, "pressure.bar");
});

test("várias palavras: todas têm de encaixar", () => {
  const hits = searchUnits("pressao psi", "pt");
  assert.ok(hits.length > 0 && hits.every((h) => h.groupId === "pressure"));
});

test("conversão direta: número + origem + destino", () => {
  const q = parseQuickQuery("100 psi em bar", "pt");
  assert.ok(q);
  assert.equal(getUnit(q.fromId)?.def.symbol, "psi");
  assert.equal(q.toId, "pressure.bar");
  assert.equal(q.valueText, "100");
});

test("conversão direta: formas alternativas", () => {
  assert.equal(parseQuickQuery("25 °C para °F", "pt")?.toId, "temperature.F");
  assert.equal(parseQuickQuery("25 C F", "pt")?.fromId, "temperature.C");
  assert.equal(parseQuickQuery("25 c to f", "en")?.toId, "temperature.F");
  assert.equal(parseQuickQuery("3,5 kW hp", "pt")?.fromId, "power.kW");
  assert.equal(parseQuickQuery("10 km/h → kt", "pt")?.toId, "speed.kt");
  assert.equal(parseQuickQuery("5 metros em pés", "pt")?.toId, "length.ft");
});

test("conversão direta: só a origem", () => {
  const q = parseQuickQuery("12 kt", "pt");
  assert.equal(q?.fromId, "speed.kt");
  assert.equal(q?.toId, undefined);
});

test("conversão direta: recusa o que não é seguro", () => {
  assert.equal(parseQuickQuery("1.5 psi bar", "pt"), undefined, "separador errado em PT");
  assert.equal(parseQuickQuery("100 psi em kg", "pt"), undefined, "grandezas diferentes");
  assert.equal(parseQuickQuery("psi bar", "pt"), undefined, "sem número");
  assert.equal(parseQuickQuery("100 presao", "pt"), undefined, "sem palpites com gralhas");
});
