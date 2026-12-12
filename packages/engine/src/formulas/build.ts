import type { LocalizedText } from "../data/types.js";
import type { Compute, SolverDef, VarConstraint, VariableDef } from "./types.js";

export const t = (pt: string, en: string): LocalizedText => ({ pt, en });

export const POS: VarConstraint = { positive: true };
export const NONNEG: VarConstraint = { nonNegative: true };

export function v(
  id: string,
  symbol: string,
  name: LocalizedText,
  kind: string,
  defaultUnit: string,
  constraint?: VarConstraint,
  extra: Partial<Pick<VariableDef, "list" | "note">> = {},
): VariableDef {
  return { id, symbol, name, kind, defaultUnit, ...(constraint ? { constraint } : {}), ...extra };
}

export function s(target: string, requires: readonly string[], expression: string, compute: Compute, variant?: string): SolverDef {
  return { target, requires, expression, compute, ...(variant ? { variant } : {}) };
}

/** Atalho para a forma "produto": z = x · y (resolve z, x, y). */
export function productSolvers(z: string, x: string, y: string, sym: { z: string; x: string; y: string }): SolverDef[] {
  return [
    s(z, [x, y], `${sym.z} = ${sym.x} · ${sym.y}`, (q) => req(q, x).mul(req(q, y))),
    s(x, [z, y], `${sym.x} = ${sym.z} / ${sym.y}`, (q) => req(q, z).div(req(q, y))),
    s(y, [z, x], `${sym.y} = ${sym.z} / ${sym.x}`, (q) => req(q, z).div(req(q, x))),
  ];
}

/** Atalho para a forma "quociente": z = x / y (resolve z, x, y). */
export function quotientSolvers(z: string, x: string, y: string, sym: { z: string; x: string; y: string }): SolverDef[] {
  return [
    s(z, [x, y], `${sym.z} = ${sym.x} / ${sym.y}`, (q) => req(q, x).div(req(q, y))),
    s(x, [z, y], `${sym.x} = ${sym.z} · ${sym.y}`, (q) => req(q, z).mul(req(q, y))),
    s(y, [z, x], `${sym.y} = ${sym.x} / ${sym.z}`, (q) => req(q, x).div(req(q, z))),
  ];
}

/** Lê uma entrada obrigatória (o motor já garantiu que existe). */
export function req<T>(x: Readonly<Record<string, T>>, id: string): T {
  const val = x[id];
  if (val === undefined) throw new Error(`Invariante: entrada ${id} em falta`);
  return val;
}
