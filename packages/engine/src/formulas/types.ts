import type { LocalizedText } from "../data/types.js";
import type { Q } from "../mathx.js";

export type CategoryId = "mechanics" | "hydraulics" | "electricity" | "thermodynamics" | "motion" | "geometry" | "aviation" | "everyday";

/** Restrições em unidade SI (base) da grandeza; min/max inclusivos. */
export interface VarConstraint {
  readonly positive?: boolean;
  readonly nonNegative?: boolean;
  readonly min?: string;
  readonly max?: string;
}

export interface VariableDef {
  readonly id: string;
  readonly symbol: string;
  readonly name: LocalizedText;
  /** ID da grandeza no catálogo de unidades — garante a consistência dimensional na entrada. */
  readonly kind: string;
  readonly defaultUnit: string;
  readonly constraint?: VarConstraint;
  /** Lista de valores (ex.: resistências em série). */
  readonly list?: boolean;
  readonly note?: LocalizedText;
}

export type Compute = (x: Readonly<Record<string, Q>>, lists: Readonly<Record<string, readonly Q[]>>) => Q;

export interface SolverDef {
  readonly target: string;
  /** Entradas necessárias. Se houver vários solvers para o mesmo alvo, usa-se o primeiro completo. */
  readonly requires: readonly string[];
  /** Expressão apresentada ao utilizador, ex.: "m = F / a". */
  readonly expression: string;
  readonly compute: Compute;
  readonly variant?: string;
}

export interface VariantDef {
  readonly id: string;
  readonly name: LocalizedText;
  readonly display: string;
  readonly variables: readonly string[];
}

/** Todos os termos têm de ter a mesma dimensão. Chaves = variáveis ou constantes; valor = expoente. */
export interface DimCheck {
  readonly variant?: string;
  readonly terms: readonly Readonly<Record<string, number>>[];
}

export interface FormulaDef {
  readonly id: string;
  readonly category: CategoryId;
  readonly name: LocalizedText;
  readonly aliases?: readonly string[];
  readonly display: string;
  readonly variables: readonly VariableDef[];
  readonly variants?: readonly VariantDef[];
  readonly solvers: readonly SolverDef[];
  readonly checks: readonly DimCheck[];
  readonly constants?: readonly string[];
  readonly conditions?: readonly LocalizedText[];
}

export interface CategoryDef {
  readonly id: CategoryId;
  readonly name: LocalizedText;
  readonly formulas: readonly FormulaDef[];
}
