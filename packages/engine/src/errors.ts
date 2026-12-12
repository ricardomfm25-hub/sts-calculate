export type Locale = "pt" | "en";

export type EngineErrorCode =
  | "INVALID_NUMBER"
  | "WRONG_DECIMAL_SEPARATOR"
  | "EXPONENT_OUT_OF_RANGE"
  | "UNKNOWN_UNIT"
  | "INCOMPATIBLE_UNITS"
  | "NEGATIVE_NOT_ALLOWED"
  | "BELOW_ABSOLUTE_ZERO"
  | "NEGATIVE_ABSOLUTE_PRESSURE"
  | "PRESSURE_REFERENCE_REQUIRED"
  | "INVALID_AMBIENT_PRESSURE";

export interface EngineError {
  readonly code: EngineErrorCode;
  readonly params: Readonly<Record<string, string>>;
}

export type Result<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: EngineError };

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });
export const fail = <T = never>(code: EngineErrorCode, params: Record<string, string> = {}): Result<T> => ({
  ok: false,
  error: { code, params },
});

const MESSAGES: Record<EngineErrorCode, Record<Locale, string>> = {
  INVALID_NUMBER: {
    pt: "Valor inválido: \"{input}\". Introduza um número (ex.: 12,5 ou 1,2e3).",
    en: "Invalid value: \"{input}\". Enter a number (e.g. 12.5 or 1.2e3).",
  },
  WRONG_DECIMAL_SEPARATOR: {
    pt: "Use vírgula como separador decimal (ex.: 12,5). O ponto não é aceite para evitar ambiguidade.",
    en: "Use a dot as decimal separator (e.g. 12.5). The comma is not accepted to avoid ambiguity.",
  },
  EXPONENT_OUT_OF_RANGE: {
    pt: "Expoente fora do intervalo suportado.",
    en: "Exponent out of the supported range.",
  },
  UNKNOWN_UNIT: {
    pt: "Unidade desconhecida: {unit}.",
    en: "Unknown unit: {unit}.",
  },
  INCOMPATIBLE_UNITS: {
    pt: "Não é possível converter {from} em {to}: são grandezas diferentes.",
    en: "Cannot convert {from} to {to}: they are different quantities.",
  },
  NEGATIVE_NOT_ALLOWED: {
    pt: "Esta grandeza não pode ser negativa.",
    en: "This quantity cannot be negative.",
  },
  BELOW_ABSOLUTE_ZERO: {
    pt: "Temperatura abaixo do zero absoluto (0 K = −273,15 °C = −459,67 °F).",
    en: "Temperature below absolute zero (0 K = −273.15 °C = −459.67 °F).",
  },
  NEGATIVE_ABSOLUTE_PRESSURE: {
    pt: "A pressão absoluta não pode ser negativa.",
    en: "Absolute pressure cannot be negative.",
  },
  PRESSURE_REFERENCE_REQUIRED: {
    pt: "Para converter entre pressão absoluta e relativa indique a pressão atmosférica de referência.",
    en: "To convert between absolute and gauge pressure, enter the reference atmospheric pressure.",
  },
  INVALID_AMBIENT_PRESSURE: {
    pt: "A pressão atmosférica de referência tem de ser positiva.",
    en: "The reference atmospheric pressure must be positive.",
  },
};

export function errorMessage(error: EngineError, locale: Locale): string {
  return MESSAGES[error.code][locale].replace(/\{(\w+)\}/g, (_, k: string) => error.params[k] ?? `{${k}}`);
}

export const ERROR_CODES = Object.keys(MESSAGES) as EngineErrorCode[];
