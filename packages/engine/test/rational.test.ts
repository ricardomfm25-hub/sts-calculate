import { test } from "node:test";
import assert from "node:assert/strict";
import { Rational } from "../src/index.js";
import { R, assertRationalEq } from "./helpers.js";

test("parse de literais canónicos", () => {
  assertRationalEq(R("12.5"), Rational.of(25, 2));
  assertRationalEq(R("-0.001"), Rational.of(-1, 1000));
  assertRationalEq(R("1e-6"), Rational.of(1, 1_000_000));
  assertRationalEq(R("2.5E3"), Rational.of(2500));
  assertRationalEq(R("0"), Rational.ZERO);
  assert.throws(() => R("1,5"));
  assert.throws(() => R(".5"));
  assert.throws(() => R("1e500"));
});

test("normalização: fração irredutível e denominador positivo", () => {
  const r = Rational.of(6, -4);
  assert.equal(r.num, -3n);
  assert.equal(r.den, 2n);
  assert.throws(() => Rational.of(1, 0));
});

test("aritmética exata (0,1 + 0,2 = 0,3 sem erro)", () => {
  assertRationalEq(R("0.1").add(R("0.2")), R("0.3"));
  assertRationalEq(R("1").div(R("3")).mul(R("3")), Rational.ONE);
  assertRationalEq(R("2").powInt(-3), Rational.of(1, 8));
  assertRationalEq(R("1.5").sub(R("2")), R("-0.5"));
  assert.throws(() => Rational.ONE.div(Rational.ZERO));
});

test("comparação e sinal", () => {
  assert.equal(R("1.5").cmp(R("1.49")), 1);
  assert.equal(R("-2").cmp(R("1")), -1);
  assert.equal(R("0.50").cmp(Rational.of(1, 2)), 0);
  assert.equal(R("-3").sign(), -1);
});

test("toNumber aproxima corretamente, mesmo com números muito grandes/pequenos", () => {
  assert.equal(Rational.of(1, 3).toNumber(), 1 / 3);
  assert.equal(R("1e300").mul(R("1e5")).div(R("1e5")).toNumber(), 1e300);
  assert.equal(R("-1e-300").toNumber(), -1e-300);
  assert.equal(R("0.1").toNumber(), 0.1);
});
