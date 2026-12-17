import { formatRational, type Rational } from "@sts/calculate-engine";
import { getSettings } from "./store.js";

/**
 * Formata um resultado segundo as definições do utilizador.
 * maxDigits limita os algarismos significativos (ex.: 40 para aproximações, os da taxa de câmbio).
 */
export function fmt(value: Rational, maxDigits?: number): { text: string; exact: boolean } {
  const s = getSettings();
  const digits = s.mode === "significant" && maxDigits !== undefined ? Math.min(s.digits, maxDigits) : s.digits;
  return formatRational(value, {
    mode: s.mode,
    digits,
    locale: s.lang,
    group: s.group,
    scientific: s.sci ? "auto" : "never",
  });
}

/** Representação para copiar: sem espaços de agrupamento, com o separador do idioma. */
export function plain(text: string): string {
  return text.replace(/[   ]/g, "").replace("×10", " × 10");
}
