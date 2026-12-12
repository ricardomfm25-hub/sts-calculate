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
  | "INVALID_AMBIENT_PRESSURE"
  | "UNKNOWN_FORMULA"
  | "VARIANT_REQUIRED"
  | "UNKNOWN_VARIANT"
  | "UNKNOWN_TARGET"
  | "MISSING_INPUT"
  | "WRONG_UNIT_KIND"
  | "LIST_TOO_SHORT"
  | "CONSTRAINT_POSITIVE"
  | "CONSTRAINT_NON_NEGATIVE"
  | "CONSTRAINT_RANGE"
  | "DIVISION_BY_ZERO"
  | "NO_REAL_SOLUTION"
  | "INNER_NOT_SMALLER"
  | "TRIANGLE_INEQUALITY"
  | "ABSOLUTE_PRESSURE_NOT_ALLOWED"
  | "UNKNOWN_CURRENCY"
  | "RATE_UNAVAILABLE"
  | "INVALID_RATE"
  | "RATES_INVALID";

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
  UNKNOWN_FORMULA: {
    pt: "Fórmula desconhecida: {formula}.",
    en: "Unknown formula: {formula}.",
  },
  VARIANT_REQUIRED: {
    pt: "Escolha uma variante: {variants}.",
    en: "Choose a variant: {variants}.",
  },
  UNKNOWN_VARIANT: {
    pt: "Variante desconhecida: {variant}.",
    en: "Unknown variant: {variant}.",
  },
  UNKNOWN_TARGET: {
    pt: "Esta ficha não calcula {target}.",
    en: "This sheet does not calculate {target}.",
  },
  MISSING_INPUT: {
    pt: "Para calcular {target} indique: {missing}.",
    en: "To calculate {target} enter: {missing}.",
  },
  WRONG_UNIT_KIND: {
    pt: "A unidade {unit} não serve para {variable}.",
    en: "Unit {unit} is not valid for {variable}.",
  },
  LIST_TOO_SHORT: {
    pt: "Indique pelo menos {min} valores em {variable}.",
    en: "Enter at least {min} values for {variable}.",
  },
  CONSTRAINT_POSITIVE: {
    pt: "{variable} tem de ser maior que zero.",
    en: "{variable} must be greater than zero.",
  },
  CONSTRAINT_NON_NEGATIVE: {
    pt: "{variable} não pode ser negativo.",
    en: "{variable} cannot be negative.",
  },
  CONSTRAINT_RANGE: {
    pt: "{variable} tem de estar entre {min} e {max}. Verifique os dados.",
    en: "{variable} must be between {min} and {max}. Check the data.",
  },
  DIVISION_BY_ZERO: {
    pt: "Os dados levam a uma divisão por zero: não há resultado.",
    en: "The data lead to a division by zero: there is no result.",
  },
  NO_REAL_SOLUTION: {
    pt: "Os dados não têm solução real (ex.: hipotenusa menor que um cateto).",
    en: "The data have no real solution (e.g. hypotenuse shorter than a leg).",
  },
  INNER_NOT_SMALLER: {
    pt: "{inner} tem de ser menor que {outer}.",
    en: "{inner} must be smaller than {outer}.",
  },
  UNKNOWN_CURRENCY: {
    pt: "Moeda desconhecida: {currency}.",
    en: "Unknown currency: {currency}.",
  },
  RATE_UNAVAILABLE: {
    pt: "Não há taxa para {currency} nesta tabela ({source}, {date}). Indique uma taxa manual.",
    en: "No rate for {currency} in this table ({source}, {date}). Enter a manual rate.",
  },
  INVALID_RATE: {
    pt: "A taxa de câmbio tem de ser um número positivo.",
    en: "The exchange rate must be a positive number.",
  },
  RATES_INVALID: {
    pt: "A tabela de taxas recebida não é válida ({reason}). Foi mantida a última tabela guardada.",
    en: "The received rate table is not valid ({reason}). The last saved table was kept.",
  },
  ABSOLUTE_PRESSURE_NOT_ALLOWED: {
    pt: "Esta ficha usa pressão relativa (manométrica). Use uma unidade relativa em vez de {unit}.",
    en: "This sheet uses gauge pressure. Use a gauge unit instead of {unit}.",
  },
  TRIANGLE_INEQUALITY: {
    pt: "Estes lados não formam um triângulo: cada lado tem de ser menor que a soma dos outros dois.",
    en: "These sides do not form a triangle: each side must be shorter than the sum of the other two.",
  },
};

export function errorMessage(error: EngineError, locale: Locale): string {
  return MESSAGES[error.code][locale].replace(/\{(\w+)\}/g, (_, k: string) => error.params[k] ?? `{${k}}`);
}

export const ERROR_CODES = Object.keys(MESSAGES) as EngineErrorCode[];
