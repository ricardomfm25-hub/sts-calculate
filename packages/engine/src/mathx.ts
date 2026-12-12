/**
 * Quantidades numéricas para o motor de fórmulas.
 *
 * Q = racional + indicação de exatidão. Operações racionais mantêm a exatidão;
 * √, cos e π produzem valores aproximados com WORK_DIGITS algarismos significativos.
 * Um resultado aproximado é garantido a RELIABLE_DIGITS algarismos (margem larga
 * sobre o erro acumulado), e a UI nunca deve mostrar mais do que isso.
 */
import type { EngineErrorCode } from "./errors.js";
import { PI_50 } from "./factor.js";
import { roundToDecimals, roundToSignificant } from "./format.js";
import { Rational } from "./rational.js";

export const WORK_DIGITS = 60;
/** π tem 50 casas: os resultados aproximados são fiáveis a 40 algarismos significativos. */
export const RELIABLE_DIGITS = 40;

/** Erro de domínio dentro de um cálculo (divisão por zero, raiz negativa…). */
export class FormulaError extends Error {
  readonly code: EngineErrorCode;
  readonly params: Record<string, string>;
  constructor(code: EngineErrorCode, params: Record<string, string> = {}) {
    super(code);
    this.code = code;
    this.params = params;
  }
}

const trunc = (r: Rational): Rational => (r.isZero() ? r : roundToSignificant(r, WORK_DIGITS));

export class Q {
  readonly v: Rational;
  readonly exact: boolean;

  private constructor(v: Rational, exact: boolean) {
    this.v = v;
    this.exact = exact;
  }

  static of(v: Rational | string | number, exact = true): Q {
    const r = typeof v === "string" ? Rational.parse(v) : typeof v === "number" ? Rational.of(v) : v;
    return new Q(exact ? r : trunc(r), exact);
  }

  private static from(r: Rational, exact: boolean): Q {
    return new Q(exact ? r : trunc(r), exact);
  }

  add(o: Q): Q {
    return Q.from(this.v.add(o.v), this.exact && o.exact);
  }
  sub(o: Q): Q {
    return Q.from(this.v.sub(o.v), this.exact && o.exact);
  }
  mul(o: Q): Q {
    return Q.from(this.v.mul(o.v), this.exact && o.exact);
  }
  div(o: Q): Q {
    if (o.v.isZero()) throw new FormulaError("DIVISION_BY_ZERO");
    return Q.from(this.v.div(o.v), this.exact && o.exact);
  }
  neg(): Q {
    return new Q(this.v.neg(), this.exact);
  }
  sq(): Q {
    return this.mul(this);
  }
  sign(): -1 | 0 | 1 {
    return this.v.sign();
  }
  cmp(o: Q): -1 | 0 | 1 {
    return this.v.cmp(o.v);
  }
}

/** Atalho para constantes numéricas exatas: n("0.5"), n(2). */
export const n = (v: string | number): Q => Q.of(v);

export const PI = Q.of(PI_50, false);

function isqrt(x: bigint): bigint {
  if (x < 0n) throw new RangeError("isqrt negativo");
  if (x < 2n) return x;
  let r = 1n << BigInt(Math.ceil(x.toString(2).length / 2));
  for (;;) {
    const y = (r + x / r) >> 1n;
    if (y >= r) return r;
    r = y;
  }
}

/** Raiz quadrada. Exata se o argumento for exato e quadrado perfeito racional. */
export function sqrt(x: Q): Q {
  const s = x.sign();
  if (s < 0) throw new FormulaError("NO_REAL_SOLUTION");
  if (s === 0) return x;
  const rn = isqrt(x.v.num);
  const rd = isqrt(x.v.den);
  if (rn * rn === x.v.num && rd * rd === x.v.den) return Q.of(Rational.of(rn, rd), x.exact);
  // √(n/d) = √(n·d·10^(2k)) / (d·10^k), com k para obter WORK_DIGITS + margem
  const digits = x.v.num.toString().length - x.v.den.toString().length;
  const k = Math.max(0, WORK_DIGITS + 5 - Math.floor(digits / 2));
  const scale = 10n ** BigInt(k);
  const root = isqrt(x.v.num * x.v.den * scale * scale);
  return Q.of(Rational.of(root, x.v.den * scale), false);
}

/** Cosseno de um ângulo em graus. Exato para múltiplos de 60° e 90°. */
export function cosDeg(deg: Q): Q {
  const turn = Rational.of(360);
  // redução a [0, 360)
  let r = deg.v.sub(turn.mul(Rational.of(floorDiv(deg.v.num, deg.v.den * 360n))));
  if (deg.exact && r.isInteger()) {
    const table: Record<string, string> = { "0": "1", "60": "0.5", "90": "0", "120": "-0.5", "180": "-1", "240": "-0.5", "270": "0", "300": "0.5" };
    const hit = table[r.num.toString()];
    if (hit !== undefined) return Q.of(hit);
  }
  if (r.cmp(Rational.of(180)) > 0) r = turn.sub(r); // cos(360° − x) = cos x
  // x em radianos, |x| ≤ π; série de Taylor com 70 casas decimais
  const x = roundToDecimals(r.mul(PI_50).div(Rational.of(180)), 70);
  const x2 = roundToDecimals(x.mul(x), 70);
  const eps = Rational.pow10(-(WORK_DIGITS + 5));
  let term = Rational.ONE;
  let sum = Rational.ONE;
  for (let k = 0; k < 200; k++) {
    term = roundToDecimals(term.mul(x2).neg().div(Rational.of((2 * k + 1) * (2 * k + 2))), 70);
    sum = sum.add(term);
    if (term.abs().cmp(eps) < 0) break;
  }
  return Q.of(sum, false);
}

function floorDiv(a: bigint, b: bigint): bigint {
  const q = a / b;
  return (a % b !== 0n && (a < 0n) !== (b < 0n)) ? q - 1n : q;
}
