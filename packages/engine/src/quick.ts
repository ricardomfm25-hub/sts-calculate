import type { Locale } from "./errors.js";
import { parseUserNumber } from "./parse.js";
import type { Rational } from "./rational.js";
import { listGroups, listUnits } from "./registry.js";
import { normalize } from "./search.js";

/** Pedido de conversão escrito na pesquisa: "100 psi em bar", "25 °C para F", "3,5 kW". */
export interface QuickQuery {
  readonly value: Rational;
  /** Número tal como foi escrito (para pré-preencher o conversor). */
  readonly valueText: string;
  readonly fromId: string;
  /** Ausente quando só foi indicada a unidade de origem. */
  readonly toId?: string;
}

interface Candidate { unitId: string; kindId: string; score: number; order: number }

const CONNECTOR = /\s+(?:para|em|to|in|into)\s+|\s*(?:->|→|=>|=)\s*/i;

/**
 * Lê "número unidade [ligação] unidade". Só aceita correspondências exatas de símbolo, nome ou sinónimo
 * (sem gralhas: um resultado mostrado de imediato não pode vir de um palpite) e unidades da mesma grandeza.
 * O número segue as regras estritas do idioma (PT: vírgula decimal).
 */
export function parseQuickQuery(query: string, locale: Locale): QuickQuery | undefined {
  const m = /^\s*([+\-−]?(?:\d[\d  ]*(?:[.,]\d+)?|[.,]\d+)(?:[eE][+-]?\d+)?)\s*(.+)$/.exec(query);
  if (!m) return undefined;
  const valueText = (m[1] as string).trim();
  const parsed = parseUserNumber(valueText, locale);
  if (!parsed.ok) return undefined;
  const rest = (m[2] as string).trim();

  const splits: [string, string | undefined][] = [];
  const parts = rest.split(CONNECTOR).filter(Boolean);
  if (parts.length === 2) splits.push([parts[0] as string, parts[1] as string]);
  else if (parts.length === 1) {
    const words = rest.split(/\s+/);
    for (let i = 1; i < words.length; i++) splits.push([words.slice(0, i).join(" "), words.slice(i).join(" ")]);
    splits.push([rest, undefined]);
  } else return undefined;

  let best: { from: Candidate; to?: Candidate; score: number } | undefined;
  for (const [fromText, toText] of splits) {
    const froms = resolveUnit(fromText, locale);
    if (!froms.length) continue;
    if (toText === undefined) {
      const f = froms[0] as Candidate;
      if (!best || f.score - 20 > best.score) best = { from: f, score: f.score - 20 };
      continue;
    }
    const tos = resolveUnit(toText, locale);
    for (const f of froms) {
      for (const t of tos) {
        if (t.kindId !== f.kindId || t.unitId === f.unitId) continue;
        const score = f.score + t.score - (f.order + t.order) / 1000;
        if (!best || score > best.score) best = { from: f, to: t, score };
      }
    }
  }
  if (!best) return undefined;
  return { value: parsed.value, valueText, fromId: best.from.unitId, ...(best.to ? { toId: best.to.unitId } : {}) };
}

/** Unidades cujo símbolo, nome ou sinónimo coincide exatamente com o texto (aceita "F" por "°F", plural simples). */
function resolveUnit(text: string, locale: Locale): Candidate[] {
  const q = normalize(text);
  if (!q) return [];
  const groupOrder = new Map(listGroups().map((g, i) => [g.id, i]));
  const out: Candidate[] = [];
  let i = 0;
  for (const u of listUnits()) {
    i++;
    const symbol = normalize(u.def.symbol);
    const names = [u.def.name[locale], u.def.name[locale === "pt" ? "en" : "pt"], ...(u.def.aliases ?? [])].map(normalize);
    let score = 0;
    if (u.def.symbol === text.trim()) score = 110; // símbolo com maiúsculas certas (mW ≠ MW)
    else if (symbol === q) score = 100;
    else if (symbol.replace(/^deg/, "") === q) score = 95;
    else if (names.includes(q)) score = 90;
    else if (q.length > 3 && names.some((n) => n === q.replace(/(es|s)$/, "") || n.replace(/(es|s)$/, "") === q.replace(/(es|s)$/, ""))) score = 80;
    // Diferenças de temperatura (Δ°C) só quando pedidas explicitamente.
    if (score && symbol.startsWith("δ") && !q.startsWith("δ") && !q.startsWith("delta")) score -= 30;
    if (score > 0) out.push({ unitId: u.def.id, kindId: u.kind.id, score, order: (groupOrder.get(u.group.id) ?? 0) * 100 + i / 1000 });
  }
  return out.sort((a, b) => b.score - a.score || a.order - b.order);
}
