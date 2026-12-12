/**
 * Número racional exato (BigInt). Toda a aritmética do motor passa por aqui:
 * não há vírgula flutuante em nenhum cálculo, só na apresentação final, se pedida.
 */

const abs = (x: bigint): bigint => (x < 0n ? -x : x);

function gcd(a: bigint, b: bigint): bigint {
  a = abs(a);
  b = abs(b);
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

/** Limite de expoente aceite em literais (proteção contra entradas absurdas). */
export const MAX_EXPONENT = 400;

const DECIMAL_LITERAL = /^([+-])?(\d+)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/;

export class Rational {
  /** Numerador (sinal incluído). */
  readonly num: bigint;
  /** Denominador, sempre > 0. Fração sempre irredutível. */
  readonly den: bigint;

  private constructor(num: bigint, den: bigint) {
    this.num = num;
    this.den = den;
  }

  static readonly ZERO = new Rational(0n, 1n);
  static readonly ONE = new Rational(1n, 1n);

  static of(num: bigint | number, den: bigint | number = 1n): Rational {
    let n = BigInt(num);
    let d = BigInt(den);
    if (d === 0n) throw new RangeError("Rational: denominador zero");
    if (d < 0n) {
      n = -n;
      d = -d;
    }
    const g = gcd(n, d);
    return g > 1n ? new Rational(n / g, d / g) : new Rational(n, d);
  }

  /**
   * Converte um literal decimal canónico ("-12.5", "4.4482216152605", "1e-6").
   * Aceita apenas ponto decimal; a entrada do utilizador passa por parseUserNumber().
   */
  static parse(literal: string): Rational {
    const m = DECIMAL_LITERAL.exec(literal);
    if (!m) throw new SyntaxError(`Rational: literal inválido "${literal}"`);
    const sign = m[1] === "-" ? -1n : 1n;
    const intPart = m[2] ?? "0";
    const fracPart = m[3] ?? "";
    const exp = m[4] !== undefined ? Number(m[4]) : 0;
    if (!Number.isSafeInteger(exp) || Math.abs(exp) > MAX_EXPONENT) {
      throw new RangeError(`Rational: expoente fora do limite em "${literal}"`);
    }
    let num = BigInt(intPart + fracPart) * sign;
    let den = 10n ** BigInt(fracPart.length);
    if (exp > 0) num *= 10n ** BigInt(exp);
    if (exp < 0) den *= 10n ** BigInt(-exp);
    return Rational.of(num, den);
  }

  static pow10(k: number): Rational {
    if (!Number.isInteger(k)) throw new RangeError("pow10: expoente não inteiro");
    return k >= 0 ? Rational.of(10n ** BigInt(k)) : Rational.of(1n, 10n ** BigInt(-k));
  }

  add(o: Rational): Rational {
    return Rational.of(this.num * o.den + o.num * this.den, this.den * o.den);
  }

  sub(o: Rational): Rational {
    return Rational.of(this.num * o.den - o.num * this.den, this.den * o.den);
  }

  mul(o: Rational): Rational {
    return Rational.of(this.num * o.num, this.den * o.den);
  }

  div(o: Rational): Rational {
    if (o.num === 0n) throw new RangeError("Rational: divisão por zero");
    return Rational.of(this.num * o.den, this.den * o.num);
  }

  neg(): Rational {
    return new Rational(-this.num, this.den);
  }

  abs(): Rational {
    return this.num < 0n ? this.neg() : this;
  }

  inv(): Rational {
    if (this.num === 0n) throw new RangeError("Rational: inverso de zero");
    return Rational.of(this.den, this.num);
  }

  powInt(k: number): Rational {
    if (!Number.isInteger(k)) throw new RangeError("powInt: expoente não inteiro");
    if (k === 0) return Rational.ONE;
    const base: Rational = k < 0 ? this.inv() : this;
    const e = BigInt(Math.abs(k));
    return Rational.of(base.num ** e, base.den ** e);
  }

  sign(): -1 | 0 | 1 {
    return this.num === 0n ? 0 : this.num < 0n ? -1 : 1;
  }

  isZero(): boolean {
    return this.num === 0n;
  }

  isInteger(): boolean {
    return this.den === 1n;
  }

  cmp(o: Rational): -1 | 0 | 1 {
    const l = this.num * o.den;
    const r = o.num * this.den;
    return l === r ? 0 : l < r ? -1 : 1;
  }

  eq(o: Rational): boolean {
    return this.num === o.num && this.den === o.den;
  }

  /** Aproximação em float — apenas para usos não críticos (ex.: gráficos). */
  toNumber(): number {
    if (this.num === 0n) return 0;
    const n = abs(this.num);
    // Escala para ~20 dígitos significativos e deixa o parser de JS arredondar corretamente.
    const shift = n.toString().length - this.den.toString().length - 20;
    const q = shift >= 0 ? n / (this.den * 10n ** BigInt(shift)) : (n * 10n ** BigInt(-shift)) / this.den;
    const v = Number(`${q}e${shift}`);
    return this.num < 0n ? -v : v;
  }

  /** Representação exata para depuração: "num/den" ou "num". */
  toString(): string {
    return this.den === 1n ? this.num.toString() : `${this.num}/${this.den}`;
  }
}
