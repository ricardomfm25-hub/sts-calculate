import { MAX_EXPONENT, Rational } from "./rational.js";
import { fail, ok, type Locale, type Result } from "./errors.js";

/**
 * Lê um número escrito pelo utilizador, de forma estrita e sem adivinhar.
 * - PT: vírgula decimal; EN: ponto decimal. O outro separador é recusado (evita 1.500 = 1500 ou 1,5?).
 * - Espaços (incl. espaço fino) são aceites como agrupamento de milhares.
 * - Aceita sinal (+, -, −) e expoente (1,5e3 / 1.5E-3).
 */
export function parseUserNumber(input: string, locale: Locale): Result<Rational> {
  const raw = input.trim();
  const params = { input: raw };
  if (raw === "") return fail("INVALID_NUMBER", params);

  const decimalSep = locale === "pt" ? "," : ".";
  const otherSep = locale === "pt" ? "." : ",";
  let s = raw.replace(/[\s   ]/g, "").replace(/−/g, "-");
  if (s.includes(otherSep)) return fail("WRONG_DECIMAL_SEPARATOR", params);
  if (decimalSep === ",") s = s.replace(",", ".");

  const m = /^([+-])?(\d*)(?:\.(\d+))?(?:[eE]([+-]?\d+))?$/.exec(s);
  if (!m || (m[2] === "" && m[3] === undefined)) return fail("INVALID_NUMBER", params);
  if (m[4] !== undefined && Math.abs(Number(m[4])) > MAX_EXPONENT) return fail("EXPONENT_OUT_OF_RANGE", params);

  const canonical = `${m[1] ?? ""}${m[2] === "" ? "0" : m[2]}${m[3] !== undefined ? "." + m[3] : ""}${m[4] !== undefined ? "e" + m[4] : ""}`;
  return ok(Rational.parse(canonical));
}
