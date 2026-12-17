import type { Locale } from "./errors.js";
import { fuzzyScore } from "./fuzzy.js";
import { listGroups, listUnits } from "./registry.js";

/** Normaliza para pesquisa: minúsculas, sem acentos, ² → 2, µ → u, Ω → ohm, ° → deg, ·/espaços removidos. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/²/g, "2")
    .replace(/³/g, "3")
    .replace(/[µμ]/g, "u")
    .replace(/ω/g, "ohm")
    .replace(/ₙ/g, "n")
    .replace(/[·.\s_-]+/g, "")
    .replace(/°/g, "deg");
}

export interface SearchHit {
  readonly unitId: string;
  readonly kindId: string;
  readonly groupId: string;
  /** Maior = mais relevante. */
  readonly score: number;
}

/**
 * Pesquisa por símbolo, nome (PT e EN), sinónimos da unidade e nome da grandeza/grupo.
 * Ordem: símbolo exato > nome/sinónimo exato > prefixo > contém > grandeza.
 */
export function searchUnits(query: string, locale: Locale, limit = 20): SearchHit[] {
  const q = normalize(query);
  if (q.length === 0) return [];
  const tokens = queryTokens(query);
  const hits: SearchHit[] = [];
  for (const u of listUnits()) {
    const terms = {
      symbol: normalize(u.def.symbol),
      own: normalize(u.def.name[locale]),
      other: normalize(u.def.name[locale === "pt" ? "en" : "pt"]),
      aliases: (u.def.aliases ?? []).map(normalize),
      kindTerms: [u.kind.name.pt, u.kind.name.en, u.group.name.pt, u.group.name.en, ...(u.kind.aliases ?? [])].map(normalize),
    };
    let score = scoreUnit(q, terms);
    // Várias palavras ("pressao psi"): todas têm de encaixar; vale a pior, um pouco abaixo de um acerto direto.
    if (score === 0 && tokens.length > 1) {
      const each = tokens.map((tk) => scoreUnit(tk, terms));
      if (each.every((x) => x > 0)) score = Math.max(1, Math.floor(Math.min(...each) * 0.8));
    }
    if (score > 0) {
      // Unidade SI da grandeza ligeiramente à frente em empates.
      if (u.kind.siUnit === u.def.id) score += 1;
      hits.push({ unitId: u.def.id, kindId: u.kind.id, groupId: u.group.id, score });
    }
  }
  const order = new Map(listGroups().map((g, i) => [g.id, i]));
  hits.sort((a, b) => b.score - a.score || (order.get(a.groupId) ?? 0) - (order.get(b.groupId) ?? 0));
  return hits.slice(0, limit);
}

interface UnitTerms { symbol: string; own: string; other: string; aliases: string[]; kindTerms: string[] }

function scoreUnit(q: string, t: UnitTerms): number {
  if (t.symbol === q) return 100;
  if (t.own === q || t.aliases.includes(q)) return 90;
  if (t.other === q) return 85;
  if (t.symbol.startsWith(q) || t.own.startsWith(q)) return 70;
  if (t.aliases.some((a) => a.startsWith(q)) || t.other.startsWith(q)) return 60;
  if (t.own.includes(q) || t.other.includes(q)) return 40;
  if (t.kindTerms.some((k) => k === q)) return 35;
  if (q.length >= 3 && t.kindTerms.some((k) => k.startsWith(q) || k.includes(q))) return 20;
  // Gralhas ("presao", "fahrenhiet"): só depois de tudo o resto falhar.
  const names = Math.max(0, ...[t.own, t.other, ...t.aliases].map((x) => fuzzyScore(q, x)));
  if (names) return 10 + names;
  const kinds = Math.max(0, ...t.kindTerms.map((x) => fuzzyScore(q, x)));
  return kinds ? 6 + kinds : 0;
}

/** Palavras da pesquisa (normalizadas), ignorando ligações ("de", "em", "to"…). */
export function queryTokens(query: string): string[] {
  const stop = new Set(["de", "da", "do", "em", "para", "a", "e", "to", "in", "of", "the", "and"]);
  return query.split(/\s+/).map(normalize).filter((x) => x.length >= 2 && !stop.has(x));
}
