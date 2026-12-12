/** Valores de referência calculados de forma independente (Python decimal, 70 dígitos). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { PI, Q, cosDeg, roundToSignificant, sqrt } from "../src/index.js";
import { R, assertRationalEq } from "./helpers.js";

const sig = (q: Q, d: number) => roundToSignificant(q.v, d);

test("√: exata em quadrados perfeitos, aproximada a 45+ algarismos nos outros casos", () => {
  const a = sqrt(Q.of("2.25"));
  assert.equal(a.exact, true);
  assertRationalEq(a.v, R("1.5"));
  const b = sqrt(Q.of(R("9").div(R("4"))));
  assertRationalEq(b.v, R("1.5"));
  const c = sqrt(Q.of("2"));
  assert.equal(c.exact, false);
  assertRationalEq(sig(c, 45), R("1.41421356237309504880168872420969807856967188"));
  assertRationalEq(sig(sqrt(Q.of("1e-30")), 10), R("1e-15"));
  assertRationalEq(sig(sqrt(Q.of("2e40")), 20), R("141421356237309504880"));
  assert.throws(() => sqrt(Q.of("-1")), /NO_REAL_SOLUTION/);
  assert.equal(sqrt(Q.of("0")).v.isZero(), true);
});

test("cos em graus: exato nos ângulos notáveis", () => {
  const cases: [string, string][] = [["0", "1"], ["60", "0.5"], ["90", "0"], ["120", "-0.5"], ["180", "-1"], ["270", "0"], ["300", "0.5"], ["-60", "0.5"], ["420", "0.5"], ["720", "1"]];
  for (const [deg, expected] of cases) {
    const c = cosDeg(Q.of(deg));
    assert.equal(c.exact, true, deg);
    assertRationalEq(c.v, R(expected), `cos ${deg}°`);
  }
});

test("cos aproximado a 45 algarismos", () => {
  const c30 = cosDeg(Q.of("30"));
  assert.equal(c30.exact, false);
  assertRationalEq(sig(c30, 45), R("0.866025403784438646763723170752936183471402627"));
  // cos(1 rad): ângulo em graus = 180/π
  const oneRad = Q.of("180").div(PI);
  assertRationalEq(sig(cosDeg(oneRad), 40), R("0.5403023058681397174009366074429766037323"));
  // 45° → √2/2
  assertRationalEq(sig(cosDeg(Q.of("45")), 40), sig(sqrt(Q.of("2")).div(Q.of("2")), 40));
  // simetria e periodicidade
  assertRationalEq(sig(cosDeg(Q.of("-30")), 45), sig(c30, 45));
  assertRationalEq(sig(cosDeg(Q.of("330")), 45), sig(c30, 45));
  assertRationalEq(sig(cosDeg(Q.of("150")), 45), sig(c30.neg(), 45));
});

test("Q: exatidão propaga-se corretamente", () => {
  assert.equal(Q.of("2").mul(Q.of("3")).exact, true);
  assert.equal(PI.mul(Q.of("2")).exact, false);
  assert.equal(PI.div(PI).exact, false); // π aproximado: nunca se declara exato
  assert.throws(() => Q.of("1").div(Q.of("0")), /DIVISION_BY_ZERO/);
});
