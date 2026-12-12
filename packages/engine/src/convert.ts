import { fail, ok, type Result } from "./errors.js";
import { factorDiv, resolveFactor } from "./factor.js";
import { parseUserNumber } from "./parse.js";
import { Rational } from "./rational.js";
import { getUnit, type ResolvedUnit } from "./registry.js";
import type { Locale } from "./errors.js";

export interface ConvertOptions {
  /**
   * Pressão atmosférica de referência, ABSOLUTA, em Pa. Só é usada (e é obrigatória)
   * entre unidades absolutas e relativas. O motor nunca assume um valor por defeito.
   */
  readonly ambientPressurePa?: Rational;
}

export interface Conversion {
  readonly value: Rational;
  /** false quando entra π não cancelado (ex.: rpm → rad/s): o valor é aproximado a 50 casas. */
  readonly exact: boolean;
  readonly from: ResolvedUnit;
  readonly to: ResolvedUnit;
  /** Referência de pressão do resultado, se conhecida. */
  readonly pressureRef?: "abs" | "gauge";
  /** true se a pressão atmosférica indicada foi usada. */
  readonly usedAmbientPressure?: boolean;
}

export function convert(value: Rational, fromId: string, toId: string, opts: ConvertOptions = {}): Result<Conversion> {
  const from = getUnit(fromId);
  if (!from) return fail("UNKNOWN_UNIT", { unit: fromId });
  const to = getUnit(toId);
  if (!to) return fail("UNKNOWN_UNIT", { unit: toId });
  if (from.kind.id !== to.kind.id) {
    return fail("INCOMPATIBLE_UNITS", { from: from.def.symbol, to: to.def.symbol });
  }
  const kind = from.kind;

  if (kind.nonNegative && value.sign() < 0) return fail("NEGATIVE_NOT_ALLOWED");

  // Valor na unidade SI (racional exato; π fica pendente no fator).
  // Temperatura: verificar zero absoluto no valor de origem (offset só existe sem π).
  if (kind.absoluteTemperature) {
    const siCheck = value.mul(from.factor.r).add(from.offset);
    if (siCheck.sign() < 0) return fail("BELOW_ABSOLUTE_ZERO");
  }

  // Pressão absoluta/relativa
  let pressureShiftSi = Rational.ZERO;
  let pressureRef: "abs" | "gauge" | undefined;
  let usedAmbient = false;
  if (kind.pressure) {
    const a = from.def.pressureRef;
    const b = to.def.pressureRef;
    pressureRef = b ?? a;
    if (a && b && a !== b) {
      const amb = opts.ambientPressurePa;
      if (!amb) return fail("PRESSURE_REFERENCE_REQUIRED");
      if (amb.sign() <= 0) return fail("INVALID_AMBIENT_PRESSURE");
      pressureShiftSi = a === "gauge" ? amb : amb.neg(); // relativa → absoluta soma; absoluta → relativa subtrai
      usedAmbient = true;
    }
    if (a === "abs" && value.sign() < 0) return fail("NEGATIVE_ABSOLUTE_PRESSURE");
  }

  // out = v·(f1/f2) + (o1 − o2 + shift)/f2   — π só pode aparecer em f1/f2 (offsets são racionais)
  const ratio = resolveFactor(factorDiv(from.factor, to.factor));
  let out = value.mul(ratio.value);
  const shift = from.offset.sub(to.offset).add(pressureShiftSi);
  if (!shift.isZero()) {
    const f2 = resolveFactor(to.factor);
    if (!f2.exact) throw new Error("Invariante: unidade com offset e π"); // nunca acontece no catálogo
    out = out.add(shift.div(f2.value));
  }

  if (kind.pressure && pressureRef === "abs" && out.sign() < 0) return fail("NEGATIVE_ABSOLUTE_PRESSURE");

  const result: Conversion = {
    value: out,
    exact: ratio.exact,
    from,
    to,
    ...(pressureRef ? { pressureRef } : {}),
    ...(usedAmbient ? { usedAmbientPressure: true } : {}),
  };
  return ok(result);
}

/** Atalho para a UI: lê o texto do utilizador e converte. */
export function convertInput(input: string, locale: Locale, fromId: string, toId: string, opts: ConvertOptions = {}): Result<Conversion> {
  const parsed = parseUserNumber(input, locale);
  if (!parsed.ok) return parsed;
  return convert(parsed.value, fromId, toId, opts);
}
