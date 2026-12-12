import { Rational } from "./rational.js";

/**
 * π com 50 casas decimais. Só é usado quando π não se cancela numa conversão;
 * nesse caso o resultado é marcado como não exato (exact = false).
 */
export const PI_50 = Rational.parse("3.14159265358979323846264338327950288419716939937510");

/** Fator de conversão exato: r × π^piExp. */
export interface Factor {
  readonly r: Rational;
  readonly piExp: number;
}

export const ONE_FACTOR: Factor = { r: Rational.ONE, piExp: 0 };

/**
 * Lê uma expressão de fator: produtos e quocientes de literais decimais exatos,
 * "pi" e sub-expressões entre parênteses, avaliados da esquerda para a direita.
 * Ex.: "0.45359237*9.80665", "1852/3600", "2*pi/60", "0.45359237/(231*0.0254*0.0254*0.0254)".
 */
export function parseFactor(expr: string): Factor {
  const src = expr.replace(/\s+/g, "");
  let pos = 0;

  const term = (): Factor => {
    if (src[pos] === "(") {
      pos++;
      const inner = product();
      if (src[pos] !== ")") throw new SyntaxError(`Falta ")" em "${expr}"`);
      pos++;
      return inner;
    }
    const m = /^(pi|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/.exec(src.slice(pos));
    if (!m || !m[1]) throw new SyntaxError(`Termo inválido em "${expr}" (posição ${pos})`);
    pos += m[1].length;
    return m[1] === "pi" ? { r: Rational.ONE, piExp: 1 } : { r: Rational.parse(m[1]), piExp: 0 };
  };

  const product = (): Factor => {
    let acc = term();
    while (src[pos] === "*" || src[pos] === "/") {
      const op = src[pos++];
      const rhs = term();
      acc = op === "*" ? factorMul(acc, rhs) : factorDiv(acc, rhs);
    }
    return acc;
  };

  if (src.length === 0) throw new SyntaxError("Fator vazio");
  const f = product();
  if (pos !== src.length) throw new SyntaxError(`Conteúdo inesperado em "${expr}" (posição ${pos})`);
  if (f.r.sign() <= 0) throw new RangeError(`Fator tem de ser positivo: "${expr}"`);
  return f;
}

export function factorMul(a: Factor, b: Factor): Factor {
  return { r: a.r.mul(b.r), piExp: a.piExp + b.piExp };
}

export function factorDiv(a: Factor, b: Factor): Factor {
  return { r: a.r.div(b.r), piExp: a.piExp - b.piExp };
}

export function factorEq(a: Factor, b: Factor): boolean {
  return a.piExp === b.piExp && a.r.eq(b.r);
}

/** Resolve π e devolve um racional; exact = false se π não se cancelou. */
export function resolveFactor(f: Factor): { value: Rational; exact: boolean } {
  if (f.piExp === 0) return { value: f.r, exact: true };
  return { value: f.r.mul(PI_50.powInt(f.piExp)), exact: false };
}
