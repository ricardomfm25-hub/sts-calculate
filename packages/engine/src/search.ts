import type { Locale } from "./errors.js";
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
  const hits: SearchHit[] = [];
  for (const u of listUnits()) {
    const symbol = normalize(u.def.symbol);
    const own = normalize(u.def.name[locale]);
    const other = normalize(u.def.name[locale === "pt" ? "en" : "pt"]);
    const aliases = (u.def.aliases ?? []).map(normalize);
    const kindTerms = [u.kind.name.pt, u.kind.name.en, u.group.name.pt, u.group.name.en, ...(u.kind.aliases ?? [])].map(normalize);

    let score = 0;
    if (symbol === q) score = 100;
    else if (own === q || aliases.includes(q)) score = 90;
    else if (other === q) score = 85;
    else if (symbol.startsWith(q) || own.startsWith(q)) score = 70;
    else if (aliases.some((a) => a.startsWith(q)) || other.startsWith(q)) score = 60;
    else if (own.includes(q) || other.includes(q)) score = 40;
    else if (kindTerms.some((k) => k === q)) score = 35;
    else if (q.length >= 3 && kindTerms.some((k) => k.startsWith(q) || k.includes(q))) score = 20;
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
