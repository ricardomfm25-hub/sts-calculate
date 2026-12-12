import { Rational } from "./rational.js";
import type { Locale } from "./errors.js";

/** Divisão inteira com arredondamento "half-even" (ISO 80000-1, Anexo B, regra B). */
function roundHalfEvenDiv(n: bigint, d: bigint): bigint {
  const neg = n < 0n;
  const a = neg ? -n : n;
  let q = a / d;
  const twice = 2n * (a % d);
  if (twice > d || (twice === d && q % 2n === 1n)) q += 1n;
  return neg ? -q : q;
}

/** Arredonda a `decimals` casas decimais (pode ser negativo: dezenas, centenas…). */
export function roundToDecimals(x: Rational, decimals: number): Rational {
  if (!Number.isInteger(decimals)) throw new RangeError("decimals tem de ser inteiro");
  if (decimals >= 0) {
    const s = 10n ** BigInt(decimals);
    return Rational.of(roundHalfEvenDiv(x.num * s, x.den), s);
  }
  const s = 10n ** BigInt(-decimals);
  return Rational.of(roundHalfEvenDiv(x.num, x.den * s) * s);
}

/** floor(log10 |x|) exato, para x ≠ 0. */
export function exponent10(x: Rational): number {
  if (x.isZero()) throw new RangeError("exponent10(0)");
  const n = x.num < 0n ? -x.num : x.num;
  const d = x.den;
  let e = n.toString().length - d.toString().length;
  const below = e >= 0 ? n < d * 10n ** BigInt(e) : n * 10n ** BigInt(-e) < d;
  if (below) e -= 1;
  return e;
}

export function roundToSignificant(x: Rational, digits: number): Rational {
  if (!Number.isInteger(digits) || digits < 1) throw new RangeError("digits ≥ 1");
  if (x.isZero()) return x;
  return roundToDecimals(x, digits - 1 - exponent10(x));
}

export interface FormatOptions {
  /** "significant": algarismos significativos; "decimals": casas decimais fixas. */
  readonly mode: "significant" | "decimals";
  readonly digits: number;
  readonly locale: Locale;
  /** Agrupar milhares com espaço fino (regra SI, só a partir de 5 algarismos). Por defeito true. */
  readonly group?: boolean;
  /** Remover zeros finais da parte decimal. Por defeito true. */
  readonly trimZeros?: boolean;
  /** Notação científica: "auto" usa-a se o expoente sair de [sciMin, sciMax]. */
  readonly scientific?: "auto" | "never" | "always";
  readonly sciMin?: number;
  readonly sciMax?: number;
}

export interface Formatted {
  readonly text: string;
  /** true se o texto representa o valor exatamente (sem arredondamento). */
  readonly exact: boolean;
}

const NNBSP = " ";
const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };

function groupInt(s: string, group: boolean): string {
  if (!group || s.length <= 4) return s;
  return s.replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP);
}

/** Escreve um racional que já é múltiplo de 10^-decimals. */
function renderFixed(r: Rational, decimals: number, locale: Locale, group: boolean, trim: boolean): string {
  const dec = Math.max(0, decimals);
  const scaled = (r.num * 10n ** BigInt(dec)) / r.den; // exato por construção
  const neg = scaled < 0n;
  let digits = (neg ? -scaled : scaled).toString().padStart(dec + 1, "0");
  let intPart = digits.slice(0, digits.length - dec);
  let frac = digits.slice(digits.length - dec);
  if (trim) frac = frac.replace(/0+$/, "");
  const sep = locale === "pt" ? "," : ".";
  const body = groupInt(intPart, group) + (frac ? sep + frac : "");
  return (neg ? "−" : "") + body;
}

export function formatRational(x: Rational, opts: FormatOptions): Formatted {
  const group = opts.group ?? true;
  const trim = opts.trimZeros ?? true;
  const sciMode = opts.scientific ?? "auto";
  const sciMin = opts.sciMin ?? -6;
  const sciMax = opts.sciMax ?? 12;
  if (!Number.isInteger(opts.digits) || opts.digits < (opts.mode === "significant" ? 1 : 0) || opts.digits > 30) {
    throw new RangeError("digits fora do intervalo suportado");
  }
  if (x.isZero()) return { text: "0", exact: true };

  if (opts.mode === "decimals") {
    const rounded = roundToDecimals(x, opts.digits);
    const useSci = sciMode === "always" || (sciMode === "auto" && rounded.isZero());
    if (!useSci) {
      return { text: renderFixed(rounded, opts.digits, opts.locale, group, trim), exact: rounded.eq(x) };
    }
    // Valor diferente de zero arredondaria para 0: mostra em científica com 3 significativos.
    return formatRational(x, { ...opts, mode: "significant", digits: 3, scientific: "always" });
  }

  const rounded = roundToSignificant(x, opts.digits);
  const e = exponent10(rounded);
  const exact = rounded.eq(x);
  const useSci = sciMode === "always" || (sciMode === "auto" && (e < sciMin || e > sciMax));
  if (!useSci) {
    return { text: renderFixed(rounded, opts.digits - 1 - e, opts.locale, group, trim), exact };
  }
  const mantissa = rounded.div(Rational.pow10(e));
  const m = renderFixed(mantissa, opts.digits - 1, opts.locale, false, trim);
  const expStr = String(e).split("").map((c) => SUP[c] ?? c).join("");
  return { text: `${m} × 10${expStr}`, exact };
}
