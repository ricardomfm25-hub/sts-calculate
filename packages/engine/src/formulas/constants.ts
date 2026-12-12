import type { LocalizedText, SourceRef } from "../data/types.js";
import { Q } from "../mathx.js";

export interface ConstantDef {
  readonly id: string;
  readonly symbol: string;
  readonly name: LocalizedText;
  readonly value: string;
  /** Unidade SI do valor (para a dimensão e para apresentação). */
  readonly unit: string;
  readonly kind: string;
  readonly exact: boolean;
  readonly source: SourceRef | "ICAO-7488";
}

export const CONSTANTS: readonly ConstantDef[] = [
  {
    id: "g_n", symbol: "gₙ", name: { pt: "aceleração normal da gravidade", en: "standard acceleration of gravity" },
    value: "9.80665", unit: "acceleration.m_s2", kind: "acceleration", exact: true, source: "CGPM-1901",
  },
  {
    id: "gamma_air", symbol: "γ", name: { pt: "razão de calores específicos do ar (ISA)", en: "ratio of specific heats of air (ISA)" },
    value: "1.4", unit: "ratio.one", kind: "ratio", exact: true, source: "ICAO-7488",
  },
  {
    id: "R_air", symbol: "R", name: { pt: "constante específica do ar seco (ISA)", en: "specific gas constant of dry air (ISA)" },
    value: "287.05287", unit: "specific_heat.J_kgK", kind: "specific_heat", exact: true, source: "ICAO-7488",
  },
];

const byId = new Map(CONSTANTS.map((c) => [c.id, c]));

export function getConstant(id: string): ConstantDef | undefined {
  return byId.get(id);
}

/** Valor da constante como Q (o valor definido é tratado como exato: é uma convenção). */
export function k(id: string): Q {
  const c = byId.get(id);
  if (!c) throw new Error(`Constante desconhecida: ${id}`);
  return Q.of(c.value, true);
}
