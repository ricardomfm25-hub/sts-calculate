/**
 * Moeda: conversão com taxas de referência do BCE ou com taxa manual.
 *
 * Diferente das unidades físicas, uma taxa de câmbio NÃO é uma constante: é um dado
 * de mercado com data e fonte. Por isso o motor:
 * - nunca guarda nem inventa taxas — recebe sempre uma tabela (BCE) ou uma taxa manual;
 * - devolve sempre a fonte, a data e a idade da taxa;
 * - limita os algarismos significativos do resultado aos da taxa publicada;
 * - faz a aritmética de forma exata sobre os valores publicados (sem vírgula flutuante).
 */
import { fail, ok, type LocalizedTextLike, type Result } from "./types.js";
import { Rational } from "../rational.js";
import { roundToDecimals } from "../format.js";

export interface CurrencyDef {
  readonly code: string;
  readonly name: LocalizedTextLike;
  readonly symbol: string;
  /** Casas decimais da moeda (ISO 4217). */
  readonly minorUnits: number;
}

const c = (code: string, pt: string, en: string, symbol: string, minorUnits = 2): CurrencyDef => ({ code, name: { pt, en }, symbol, minorUnits });

/** As 30 moedas da tabela de referência do BCE (dezembro de 2026), pela ordem do BCE. */
export const CURRENCIES: readonly CurrencyDef[] = [
  c("EUR", "euro", "euro", "€"),
  c("USD", "dólar dos EUA", "US dollar", "US$"),
  c("JPY", "iene japonês", "Japanese yen", "¥", 0),
  c("CZK", "coroa checa", "Czech koruna", "Kč"),
  c("DKK", "coroa dinamarquesa", "Danish krone", "kr"),
  c("GBP", "libra esterlina", "pound sterling", "£"),
  c("HUF", "forint húngaro", "Hungarian forint", "Ft"),
  c("PLN", "zlóti polaco", "Polish zloty", "zł"),
  c("RON", "leu romeno", "Romanian leu", "lei"),
  c("SEK", "coroa sueca", "Swedish krona", "kr"),
  c("CHF", "franco suíço", "Swiss franc", "CHF"),
  c("ISK", "coroa islandesa", "Icelandic krona", "kr", 0),
  c("NOK", "coroa norueguesa", "Norwegian krone", "kr"),
  c("TRY", "lira turca", "Turkish lira", "₺"),
  c("AUD", "dólar australiano", "Australian dollar", "A$"),
  c("BRL", "real brasileiro", "Brazilian real", "R$"),
  c("CAD", "dólar canadiano", "Canadian dollar", "C$"),
  c("CNY", "yuan renminbi", "Chinese yuan renminbi", "CN¥"),
  c("HKD", "dólar de Hong Kong", "Hong Kong dollar", "HK$"),
  c("IDR", "rupia indonésia", "Indonesian rupiah", "Rp"),
  c("ILS", "novo shekel israelita", "Israeli shekel", "₪"),
  c("INR", "rupia indiana", "Indian rupee", "₹"),
  c("KRW", "won sul-coreano", "South Korean won", "₩", 0),
  c("MXN", "peso mexicano", "Mexican peso", "MX$"),
  c("MYR", "ringgit malaio", "Malaysian ringgit", "RM"),
  c("NZD", "dólar neozelandês", "New Zealand dollar", "NZ$"),
  c("PHP", "peso filipino", "Philippine peso", "₱"),
  c("SGD", "dólar de Singapura", "Singapore dollar", "S$"),
  c("THB", "baht tailandês", "Thai baht", "฿"),
  c("ZAR", "rand sul-africano", "South African rand", "R"),
];

const BY_CODE = new Map(CURRENCIES.map((x) => [x.code, x]));

export function getCurrency(code: string): CurrencyDef | undefined {
  return BY_CODE.get(code);
}

/** Tabela de taxas: 1 EUR = rates[code] unidades da moeda. Valores exatamente como publicados. */
export interface RateTable {
  readonly source: "ECB";
  readonly base: "EUR";
  /** Data de referência publicada (AAAA-MM-DD). */
  readonly date: string;
  readonly rates: Readonly<Record<string, string>>;
}

const RATE_LITERAL = /^\d+(?:\.\d+)?$/;

function sigDigits(lit: string): number {
  return lit.replace(".", "").replace(/^0+/, "").length;
}

function validRate(lit: string | undefined): lit is string {
  return lit !== undefined && RATE_LITERAL.test(lit) && Rational.parse(lit).sign() > 0;
}

/**
 * Lê o ficheiro diário do BCE (eurofxref-daily.xml). Estrito: rejeita a tabela inteira
 * se a data ou qualquer taxa forem inválidas, para nunca usar dados parcialmente corrompidos.
 * Moedas que o catálogo não conhece são ignoradas e listadas em `ignored`.
 */
export function parseEcbDailyXml(xml: string): Result<{ table: RateTable; ignored: string[] }> {
  const dateMatch = /<Cube\s+time=["'](\d{4}-\d{2}-\d{2})["']\s*>/.exec(xml);
  if (!dateMatch?.[1]) return fail("RATES_INVALID", { reason: "sem data" });
  const date = dateMatch[1];
  if (Number.isNaN(Date.parse(date + "T00:00:00Z"))) return fail("RATES_INVALID", { reason: "data inválida" });

  const rates: Record<string, string> = {};
  const ignored: string[] = [];
  const re = /<Cube\s+currency=["']([A-Z]{3})["']\s+rate=["']([^"']*)["']\s*\/>/g;
  for (let m = re.exec(xml); m; m = re.exec(xml)) {
    const [, code, rate] = m as unknown as [string, string, string];
    if (!validRate(rate)) return fail("RATES_INVALID", { reason: `taxa inválida para ${code}` });
    if (code === "EUR" || !BY_CODE.has(code)) {
      ignored.push(code);
      continue;
    }
    if (rates[code] !== undefined) return fail("RATES_INVALID", { reason: `taxa duplicada para ${code}` });
    rates[code] = rate;
  }
  if (Object.keys(rates).length === 0) return fail("RATES_INVALID", { reason: "sem taxas" });
  return ok({ table: { source: "ECB", base: "EUR", date, rates }, ignored });
}

export interface CurrencyConversion {
  readonly value: Rational;
  readonly from: string;
  readonly to: string;
  /** 1 unidade de `from` = rate unidades de `to`. */
  readonly rate: Rational;
  readonly source: "ECB" | "MANUAL";
  /** Data de referência da taxa (só BCE). */
  readonly date?: string;
  /** Dias desde a data de referência até `now` (só BCE). */
  readonly ageDays?: number;
  /** true se a taxa for mais antiga que o limite (por defeito 4 dias: cobre fim de semana e feriado). */
  readonly stale?: boolean;
  /** Máximo de algarismos significativos com sentido (os da taxa publicada). */
  readonly significantDigits?: number;
  /** Sempre true: uma taxa de câmbio é referência de mercado, não um valor exato. */
  readonly marketReference: true;
}

export interface EcbOptions {
  readonly now?: Date;
  readonly maxAgeDays?: number;
}

function euroRate(table: RateTable, code: string): Rational | undefined {
  if (code === "EUR") return Rational.ONE;
  const lit = table.rates[code];
  return validRate(lit) ? Rational.parse(lit) : undefined;
}

export function convertWithEcb(amount: Rational, from: string, to: string, table: RateTable, opts: EcbOptions = {}): Result<CurrencyConversion> {
  for (const code of [from, to]) if (!BY_CODE.has(code)) return fail("UNKNOWN_CURRENCY", { currency: code });
  const rFrom = euroRate(table, from);
  if (!rFrom) return fail("RATE_UNAVAILABLE", { currency: from, source: table.source, date: table.date });
  const rTo = euroRate(table, to);
  if (!rTo) return fail("RATE_UNAVAILABLE", { currency: to, source: table.source, date: table.date });

  const rate = rTo.div(rFrom); // cruzada via EUR
  const digits = [from, to].filter((x) => x !== "EUR").map((x) => sigDigits(table.rates[x] as string));
  const now = opts.now ?? new Date();
  const ageDays = Math.floor((now.getTime() - Date.parse(table.date + "T00:00:00Z")) / 86_400_000);
  return ok({
    value: amount.mul(rate),
    from,
    to,
    rate,
    source: "ECB",
    date: table.date,
    ageDays,
    stale: ageDays > (opts.maxAgeDays ?? 4),
    ...(digits.length ? { significantDigits: Math.min(...digits) } : {}),
    marketReference: true,
  });
}

/** Conversão com taxa escrita pelo utilizador: 1 `from` = rate `to`. Totalmente determinística. */
export function convertWithManualRate(amount: Rational, from: string, to: string, rate: Rational): Result<CurrencyConversion> {
  for (const code of [from, to]) if (!BY_CODE.has(code)) return fail("UNKNOWN_CURRENCY", { currency: code });
  if (rate.sign() <= 0) return fail("INVALID_RATE");
  return ok({ value: amount.mul(rate), from, to, rate, source: "MANUAL", marketReference: true });
}

/** Arredonda às casas decimais da moeda (ISO 4217), regra half-even. */
export function roundToMinorUnits(value: Rational, code: string): Rational {
  const cur = BY_CODE.get(code);
  return roundToDecimals(value, cur ? cur.minorUnits : 2);
}
