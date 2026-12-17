/**
 * Distância de edição (Damerau–Levenshtein restrita: inserir, apagar, trocar, transpor adjacentes),
 * com corte: devolve max + 1 assim que a distância passar de `max`. Usada para tolerar gralhas na pesquisa.
 */
export function editDistance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  if (a === b) return 0;
  let prev2: number[] = [];
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min((prev[j] as number) + 1, (cur[j - 1] as number) + 1, (prev[j - 1] as number) + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, (prev2[j - 2] as number) + 1);
      cur.push(v);
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2 = prev;
    prev = cur;
  }
  return prev[b.length] as number;
}

/** Gralhas toleradas consoante o comprimento: nenhuma até 3 letras, 1 até 6, 2 a partir de 7. */
export function typoBudget(q: string): number {
  return q.length < 4 ? 0 : q.length < 7 ? 1 : 2;
}

/**
 * Pontuação aproximada (0 = não serve) de `q` contra um termo: termo inteiro com gralhas,
 * ou início do termo com gralhas (para quem ainda está a escrever).
 */
export function fuzzyScore(q: string, term: string): number {
  const max = typoBudget(q);
  if (max === 0 || term.length === 0) return 0;
  const d = editDistance(q, term, max);
  if (d <= max) return d === 1 ? 2 : 1;
  if (term.length > q.length && editDistance(q, term.slice(0, q.length), Math.min(1, max)) <= 1) return 1;
  return 0;
}
