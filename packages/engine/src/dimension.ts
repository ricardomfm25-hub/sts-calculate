/**
 * Vetor dimensional: expoentes das 7 grandezas de base SI + ângulo plano.
 * O ângulo (rad) é dimensionalmente 1 no SI, mas é seguido aqui para impedir
 * misturas como Hz ↔ rad/s sem o fator 2π explícito.
 */
export const BASE_DIMENSIONS = ["L", "M", "T", "I", "Θ", "N", "J", "A"] as const;
export type BaseDimension = (typeof BASE_DIMENSIONS)[number];

export type Dimension = readonly [number, number, number, number, number, number, number, number];

export const DIMENSIONLESS: Dimension = [0, 0, 0, 0, 0, 0, 0, 0];

/** Atalho legível: dim({ L: 1, T: -1 }) → velocidade. */
export function dim(parts: Partial<Record<BaseDimension, number>>): Dimension {
  return BASE_DIMENSIONS.map((k) => parts[k] ?? 0) as unknown as Dimension;
}

export function dimMul(a: Dimension, b: Dimension): Dimension {
  return a.map((v, i) => v + (b[i] ?? 0)) as unknown as Dimension;
}

export function dimDiv(a: Dimension, b: Dimension): Dimension {
  return a.map((v, i) => v - (b[i] ?? 0)) as unknown as Dimension;
}

export function dimPow(a: Dimension, k: number): Dimension {
  return a.map((v) => v * k) as unknown as Dimension;
}

export function dimEq(a: Dimension, b: Dimension): boolean {
  return a.every((v, i) => v === b[i]);
}

/** Ex.: [1,1,-2,0,0,0,0,0] → "L·M·T⁻²". */
export function dimToString(d: Dimension): string {
  const sup: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  const parts = BASE_DIMENSIONS.flatMap((name, i) => {
    const e = d[i] ?? 0;
    if (e === 0) return [];
    if (e === 1) return [name];
    return [name + String(e).split("").map((c) => sup[c] ?? c).join("")];
  });
  return parts.length ? parts.join("·") : "1";
}
