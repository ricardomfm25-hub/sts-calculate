/**
 * Moeda. A tabela abaixo é um FICHEIRO DE TESTE no formato do BCE (eurofxref-daily.xml),
 * com valores fictícios escolhidos para contas fáceis — não são taxas reais.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CURRENCIES, convertWithEcb, convertWithManualRate, errorMessage, parseEcbDailyXml, roundToMinorUnits } from "../src/index.js";
import { R, assertRationalEq, expectError, unwrap } from "./helpers.js";

const FIXTURE = `<?xml version="1.0" encoding="UTF-8"?>
<gesmes:Envelope xmlns:gesmes="http://www.gesmes.org/xml/2002-08-01" xmlns="http://www.ecb.int/vocabulary/2002-08-01/eurofxref">
  <gesmes:subject>Reference rates</gesmes:subject>
  <Cube>
    <Cube time='2026-12-11'>
      <Cube currency='USD' rate='1.2500'/>
      <Cube currency='JPY' rate='160.00'/>
      <Cube currency='GBP' rate='0.80000'/>
      <Cube currency='CHF' rate='0.9375'/>
      <Cube currency='XXX' rate='2'/>
    </Cube>
  </Cube>
</gesmes:Envelope>`;

const table = unwrap(parseEcbDailyXml(FIXTURE)).table;
const now = new Date("2026-12-12T12:00:00Z");

test("catálogo: as 30 moedas do BCE, códigos únicos, casas decimais ISO 4217", () => {
  assert.equal(CURRENCIES.length, 30);
  assert.equal(new Set(CURRENCIES.map((x) => x.code)).size, 30);
  const zero = CURRENCIES.filter((x) => x.minorUnits === 0).map((x) => x.code).sort();
  assert.deepEqual(zero, ["ISK", "JPY", "KRW"]);
  for (const x of CURRENCIES) assert.ok(x.name.pt && x.name.en && x.symbol, x.code);
  assert.ok(!CURRENCIES.some((x) => ["RUB", "BGN", "HRK"].includes(x.code)), "moedas que o BCE já não publica");
});

test("leitura do XML do BCE: data, taxas exatas como publicadas, moedas desconhecidas ignoradas", () => {
  const r = unwrap(parseEcbDailyXml(FIXTURE));
  assert.equal(r.table.date, "2026-12-11");
  assert.equal(r.table.rates["USD"], "1.2500");
  assert.deepEqual(r.ignored, ["XXX"]);
  assert.equal(Object.keys(r.table.rates).length, 4);
});

test("leitura estrita: uma tabela corrompida é rejeitada inteira", () => {
  expectError(parseEcbDailyXml("<html>erro</html>"), "RATES_INVALID");
  expectError(parseEcbDailyXml(FIXTURE.replace("rate='1.2500'", "rate='-1'")), "RATES_INVALID");
  expectError(parseEcbDailyXml(FIXTURE.replace("rate='1.2500'", "rate='N/A'")), "RATES_INVALID");
  expectError(parseEcbDailyXml(FIXTURE.replace("rate='0.9375'", "rate='0'")), "RATES_INVALID");
  expectError(parseEcbDailyXml(FIXTURE.replace("<Cube currency='JPY' rate='160.00'/>", "<Cube currency='USD' rate='1.3'/>")), "RATES_INVALID");
  expectError(parseEcbDailyXml(FIXTURE.replace(/<Cube currency=[^>]+>/g, "")), "RATES_INVALID");
  const bad = parseEcbDailyXml(FIXTURE.replace("rate='-1'", ""));
  assert.equal(bad.ok, true);
});

test("conversão BCE: direta, inversa e cruzada via EUR, exata sobre os valores publicados", () => {
  assertRationalEq(unwrap(convertWithEcb(R("100"), "EUR", "USD", table, { now })).value, R("125"));
  assertRationalEq(unwrap(convertWithEcb(R("125"), "USD", "EUR", table, { now })).value, R("100"));
  // cruzada: 1 USD = 0,8/1,25 GBP = 0,64 GBP
  const x = unwrap(convertWithEcb(R("10"), "USD", "GBP", table, { now }));
  assertRationalEq(x.rate, R("0.64"));
  assertRationalEq(x.value, R("6.4"));
  // ida e volta exata
  const back = unwrap(convertWithEcb(x.value, "GBP", "USD", table, { now }));
  assertRationalEq(back.value, R("10"));
  assertRationalEq(unwrap(convertWithEcb(R("7"), "CHF", "CHF", table, { now })).value, R("7"));
});

test("conversão BCE: fonte, data, idade, frescura e algarismos significativos", () => {
  const r = unwrap(convertWithEcb(R("1"), "EUR", "JPY", table, { now }));
  assert.equal(r.source, "ECB");
  assert.equal(r.date, "2026-12-11");
  assert.equal(r.ageDays, 1);
  assert.equal(r.stale, false);
  assert.equal(r.marketReference, true);
  assert.equal(r.significantDigits, 5); // "160.00"
  const cross = unwrap(convertWithEcb(R("1"), "USD", "CHF", table, { now }));
  assert.equal(cross.significantDigits, 4); // min("1.2500" → 5, "0.9375" → 4)
  const old = unwrap(convertWithEcb(R("1"), "EUR", "USD", table, { now: new Date("2026-12-20T12:00:00Z") }));
  assert.equal(old.stale, true);
  assert.equal(old.ageDays, 9);
});

test("conversão BCE: moeda desconhecida ou sem taxa na tabela", () => {
  expectError(convertWithEcb(R("1"), "EUR", "ABC", table), "UNKNOWN_CURRENCY");
  const r = convertWithEcb(R("1"), "EUR", "BRL", table);
  expectError(r, "RATE_UNAVAILABLE");
  if (!r.ok) assert.equal(errorMessage(r.error, "pt"), "Não há taxa para BRL nesta tabela (ECB, 2026-12-11). Indique uma taxa manual.");
});

test("taxa manual: determinística, valida a taxa", () => {
  const r = unwrap(convertWithManualRate(R("250"), "EUR", "USD", R("1.0832")));
  assertRationalEq(r.value, R("270.8"));
  assert.equal(r.source, "MANUAL");
  expectError(convertWithManualRate(R("1"), "EUR", "USD", R("0")), "INVALID_RATE");
  expectError(convertWithManualRate(R("1"), "EUR", "USD", R("-1")), "INVALID_RATE");
  expectError(convertWithManualRate(R("1"), "EUR", "ZZZ", R("1")), "UNKNOWN_CURRENCY");
});

test("arredondamento às casas da moeda (ISO 4217, half-even)", () => {
  assertRationalEq(roundToMinorUnits(R("12.345"), "EUR"), R("12.34"));
  assertRationalEq(roundToMinorUnits(R("12.355"), "EUR"), R("12.36"));
  assertRationalEq(roundToMinorUnits(R("1234.5"), "JPY"), R("1234"));
  assertRationalEq(roundToMinorUnits(R("1235.5"), "JPY"), R("1236"));
});
