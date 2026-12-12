import { AUX_GROUP } from "./data/auxiliary.js";
import { GROUPS } from "./data/catalog.js";
import type { GroupDef, KindDef, UnitDef } from "./data/types.js";
import { parseFactor, type Factor } from "./factor.js";
import { Rational } from "./rational.js";

/** Unidade pronta a usar: fator e offset já lidos e validados. */
export interface ResolvedUnit {
  readonly def: UnitDef;
  readonly kind: KindDef;
  readonly group: GroupDef;
  readonly factor: Factor;
  readonly offset: Rational;
}

const UNITS = new Map<string, ResolvedUnit>();
const KINDS = new Map<string, { kind: KindDef; group: GroupDef }>();

for (const group of [...GROUPS, AUX_GROUP]) {
  for (const kind of group.kinds) {
    if (KINDS.has(kind.id)) throw new Error(`Grandeza duplicada: ${kind.id}`);
    KINDS.set(kind.id, { kind, group });
    for (const def of kind.units) {
      if (UNITS.has(def.id)) throw new Error(`Unidade duplicada: ${def.id}`);
      UNITS.set(def.id, {
        def,
        kind,
        group,
        factor: parseFactor(def.factor),
        offset: def.offset ? parseFactor(def.offset).r : Rational.ZERO,
      });
    }
  }
}

export function getUnit(id: string): ResolvedUnit | undefined {
  return UNITS.get(id);
}

export function getKind(id: string): KindDef | undefined {
  return KINDS.get(id)?.kind;
}

export function listGroups(): readonly GroupDef[] {
  return GROUPS;
}

/** Unidades do conversor (17 grupos). */
export function listUnits(): readonly ResolvedUnit[] {
  return [...UNITS.values()].filter((u) => u.group.id !== AUX_GROUP.id);
}

/** Todas as unidades, incluindo as auxiliares das fórmulas (ângulo, rácio…). */
export function listAllUnits(): readonly ResolvedUnit[] {
  return [...UNITS.values()];
}
