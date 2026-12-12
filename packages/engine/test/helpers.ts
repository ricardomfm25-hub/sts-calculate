import assert from "node:assert/strict";
import { Rational, type Result } from "../src/index.js";

export const R = (s: string): Rational => Rational.parse(s);

export function unwrap<T>(r: Result<T>): T {
  if (!r.ok) assert.fail(`Esperado ok, obtido erro ${r.error.code} ${JSON.stringify(r.error.params)}`);
  return r.value;
}

export function expectError<T>(r: Result<T>, code: string): void {
  assert.equal(r.ok, false, `Esperado erro ${code}`);
  if (!r.ok) assert.equal(r.error.code, code);
}

export function assertRationalEq(actual: Rational, expected: Rational, msg?: string): void {
  assert.ok(actual.eq(expected), `${msg ?? ""} esperado ${expected.toString()}, obtido ${actual.toString()}`);
}
