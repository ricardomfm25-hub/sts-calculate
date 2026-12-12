import { test } from "node:test";
import assert from "node:assert/strict";
import { Rational, formatRational, parseUserNumber, roundToDecimals, exponent10 } from "../src/index.js";
import { R, assertRationalEq, expectError, unwrap } from "./helpers.js";

const NNBSP = " ";

test("arredondamento half-even (ISO 80000-1)", () => {
  assertRationalEq(roundToDecimals(R("2.5"), 0), R("2"));
  assertRationalEq(roundToDecimals(R("3.5"), 0), R("4"));
  assertRationalEq(roundToDecimals(R("-2.5"), 0), R("-2"));
  assertRationalEq(roundToDecimals(R("2.51"), 0), R("3"));
  // 1,005 é exatamente 1,005: half-even → 1,00 (em float daria 1,00 por erro, aqui é por regra)
  assertRationalEq(roundToDecimals(R("1.005"), 2), R("1.00"));
  assertRationalEq(roundToDecimals(R("1.015"), 2), R("1.02"));
  assertRationalEq(roundToDecimals(R("1250"), -2), R("1200"));
});

test("exponent10 exato", () => {
  assert.equal(exponent10(R("1")), 0);
  assert.equal(exponent10(R("9.999")), 0);
  assert.equal(exponent10(R("10")), 1);
  assert.equal(exponent10(R("0.001")), -3);
  assert.equal(exponent10(R("0.00099")), -4);
  assert.equal(exponent10(Rational.of(1, 3)), -1);
});

test("formatação significativa PT/EN", () => {
  const pt = { mode: "significant", digits: 4, locale: "pt" } as const;
  assert.equal(formatRational(Rational.of(1, 3), pt).text, "0,3333");
  assert.equal(formatRational(Rational.of(1, 3), { ...pt, locale: "en" }).text, "0.3333");
  assert.equal(formatRational(R("1.852"), pt).text, "1,852");
  assert.equal(formatRational(R("1.852"), pt).exact, true);
  assert.equal(formatRational(Rational.of(1, 3), pt).exact, false);
  assert.equal(formatRational(R("1234"), pt).text, "1234");
  assert.equal(formatRational(R("123456789"), { ...pt, digits: 3 }).text, `123${NNBSP}000${NNBSP}000`);
  assert.equal(formatRational(R("-40"), pt).text, "−40");
  assert.equal(formatRational(R("2"), { ...pt, trimZeros: false }).text, "2,000");
});

test("notação científica automática", () => {
  const o = { mode: "significant", digits: 4, locale: "pt" } as const;
  assert.equal(formatRational(R("1e-9"), o).text, "1 × 10⁻⁹");
  assert.equal(formatRational(R("602214076e15"), o).text, "6,022 × 10²³");
  assert.equal(formatRational(R("0.000001"), o).text, "0,000001");
});

test("modo casas decimais: valor não nulo nunca aparece como 0", () => {
  const o = { mode: "decimals", digits: 2, locale: "pt" } as const;
  assert.equal(formatRational(R("3.14159"), o).text, "3,14");
  assert.equal(formatRational(R("0.0001"), o).text, "1 × 10⁻⁴");
  assert.equal(formatRational(R("0"), o).text, "0");
});

test("leitura de números do utilizador — PT", () => {
  assertRationalEq(unwrap(parseUserNumber("12,5", "pt")), R("12.5"));
  assertRationalEq(unwrap(parseUserNumber(" 1 000,5 ", "pt")), R("1000.5"));
  assertRationalEq(unwrap(parseUserNumber("−3", "pt")), R("-3"));
  assertRationalEq(unwrap(parseUserNumber(",5", "pt")), R("0.5"));
  assertRationalEq(unwrap(parseUserNumber("1,5e3", "pt")), R("1500"));
  assertRationalEq(unwrap(parseUserNumber("+7", "pt")), R("7"));
  expectError(parseUserNumber("12.5", "pt"), "WRONG_DECIMAL_SEPARATOR");
  expectError(parseUserNumber("1.500", "pt"), "WRONG_DECIMAL_SEPARATOR");
  expectError(parseUserNumber("abc", "pt"), "INVALID_NUMBER");
  expectError(parseUserNumber("", "pt"), "INVALID_NUMBER");
  expectError(parseUserNumber("5,", "pt"), "INVALID_NUMBER");
  expectError(parseUserNumber("1,2,3", "pt"), "INVALID_NUMBER");
  expectError(parseUserNumber("1e999", "pt"), "EXPONENT_OUT_OF_RANGE");
});

test("leitura de números do utilizador — EN", () => {
  assertRationalEq(unwrap(parseUserNumber("12.5", "en")), R("12.5"));
  assertRationalEq(unwrap(parseUserNumber("1.5E-3", "en")), R("0.0015"));
  expectError(parseUserNumber("12,5", "en"), "WRONG_DECIMAL_SEPARATOR");
  expectError(parseUserNumber("1,000", "en"), "WRONG_DECIMAL_SEPARATOR");
});
