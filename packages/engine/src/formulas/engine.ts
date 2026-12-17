import { dimEq, dimMul, dimPow, DIMENSIONLESS, type Dimension } from "../dimension.js";
import { fail, ok, type EngineErrorCode, type Locale, type Result } from "../errors.js";
import { FormulaError, Q, RELIABLE_DIGITS } from "../mathx.js";
import { Rational } from "../rational.js";
import { getKind, getUnit, type ResolvedUnit } from "../registry.js";
import { resolveFactor } from "../factor.js";
import { fuzzyScore } from "../fuzzy.js";
import { normalize, queryTokens } from "../search.js";
import { getConstant } from "./constants.js";
import { AVIATION } from "./defs/aviation.js";
import { ELECTRICITY } from "./defs/electricity.js";
import { EVERYDAY } from "./defs/everyday.js";
import { GEOMETRY } from "./defs/geometry.js";
import { HYDRAULICS } from "./defs/hydraulics.js";
import { MECHANICS } from "./defs/mechanics.js";
import { MOTION } from "./defs/motion.js";
import { THERMODYNAMICS } from "./defs/thermodynamics.js";
import type { CategoryDef, FormulaDef, SolverDef, VariableDef } from "./types.js";

const t = (pt: string, en: string) => ({ pt, en });

export const CATEGORIES: readonly CategoryDef[] = [
  { id: "mechanics", name: t("Mecânica", "Mechanics"), formulas: MECHANICS },
  { id: "hydraulics", name: t("Hidráulica", "Hydraulics"), formulas: HYDRAULICS },
  { id: "electricity", name: t("Eletricidade", "Electricity"), formulas: ELECTRICITY },
  { id: "thermodynamics", name: t("Termodinâmica", "Thermodynamics"), formulas: THERMODYNAMICS },
  { id: "motion", name: t("Movimento e rotação", "Motion & rotation"), formulas: MOTION },
  { id: "geometry", name: t("Geometria", "Geometry"), formulas: GEOMETRY },
  { id: "aviation", name: t("Aviação", "Aviation"), formulas: AVIATION },
  { id: "everyday", name: t("Dia a dia", "Everyday"), formulas: EVERYDAY },
];

const FORMULAS = new Map<string, FormulaDef>();

// ───────────────────────────── Validação das definições (no arranque: falha cedo e alto)
/** Dimensão de uma variável ou constante, ignorando o ângulo (o radiano é adimensional no SI). */
function symbolDimension(f: FormulaDef, id: string): Dimension {
  const variable = f.variables.find((x) => x.id === id);
  const kindId = variable?.kind ?? getConstant(id)?.kind;
  const kind = kindId ? getKind(kindId) : undefined;
  if (!kind) throw new Error(`${f.id}: símbolo desconhecido na verificação dimensional: ${id}`);
  const d = [...kind.dimension];
  d[7] = 0;
  return d as unknown as Dimension;
}

function termDimension(f: FormulaDef, term: Readonly<Record<string, number>>): Dimension {
  return Object.entries(term).reduce<Dimension>((acc, [id, e]) => dimMul(acc, dimPow(symbolDimension(f, id), e)), DIMENSIONLESS);
}

export function validateFormula(f: FormulaDef): void {
  const fail = (msg: string) => {
    throw new Error(`Fórmula ${f.id}: ${msg}`);
  };
  const varIds = new Set(f.variables.map((x) => x.id));
  if (varIds.size !== f.variables.length) fail("variáveis duplicadas");
  for (const x of f.variables) {
    const kind = getKind(x.kind);
    if (!kind) fail(`grandeza desconhecida ${x.kind}`);
    const unit = getUnit(x.defaultUnit);
    if (!unit || unit.kind.id !== x.kind) fail(`unidade por defeito inválida para ${x.id}`);
    if (!x.name.pt || !x.name.en) fail(`nome PT/EN em falta em ${x.id}`);
    for (const lim of [x.constraint?.min, x.constraint?.max]) if (lim !== undefined) Rational.parse(lim);
  }
  const variantIds = new Set((f.variants ?? []).map((x) => x.id));
  for (const variant of f.variants ?? []) {
    for (const id of variant.variables) if (!varIds.has(id)) fail(`variante ${variant.id} usa variável desconhecida ${id}`);
    if (!f.solvers.some((sv) => sv.variant === variant.id)) fail(`variante ${variant.id} sem solvers`);
  }
  for (const sv of f.solvers) {
    if (f.variants && !sv.variant) fail(`solver para ${sv.target} sem variante`);
    if (sv.variant && !variantIds.has(sv.variant)) fail(`solver com variante desconhecida ${sv.variant}`);
    const allowed = sv.variant ? new Set(f.variants?.find((x) => x.id === sv.variant)?.variables) : varIds;
    for (const id of [sv.target, ...sv.requires]) if (!allowed.has(id)) fail(`solver ${sv.expression}: variável ${id} fora do âmbito`);
    if (sv.requires.includes(sv.target)) fail(`solver ${sv.expression} depende do próprio alvo`);
  }
  for (const c of f.constants ?? []) if (!getConstant(c)) fail(`constante desconhecida ${c}`);
  if (f.checks.length === 0) fail("sem verificação dimensional");
  for (const check of f.checks) {
    const [first, ...rest] = check.terms.map((term) => termDimension(f, term));
    if (!first) fail("verificação sem termos");
    for (const d of rest) if (first && !dimEq(first, d)) fail(`inconsistência dimensional em ${JSON.stringify(check.terms)}`);
  }
  // Cada variável participa em pelo menos uma verificação (nenhuma fica por validar).
  const checked = new Set(f.checks.flatMap((c) => c.terms.flatMap((term) => Object.keys(term))));
  for (const id of varIds) if (!checked.has(id)) fail(`variável ${id} sem verificação dimensional`);
}

for (const cat of CATEGORIES) {
  for (const f of cat.formulas) {
    if (f.category !== cat.id) throw new Error(`${f.id} na categoria errada`);
    if (FORMULAS.has(f.id)) throw new Error(`Fórmula duplicada: ${f.id}`);
    validateFormula(f);
    FORMULAS.set(f.id, f);
  }
}

export function getFormula(id: string): FormulaDef | undefined {
  return FORMULAS.get(id);
}

export function listFormulas(): readonly FormulaDef[] {
  return [...FORMULAS.values()];
}

// ───────────────────────────── Conversão de/para a base SI (sem restrições de sinal da grandeza)
function toBase(value: Rational, unit: ResolvedUnit): Q {
  const f = resolveFactor(unit.factor);
  return Q.of(value.mul(f.value).add(unit.offset), f.exact);
}

/** Converte um valor na base SI da grandeza para a unidade pedida. */
export function fromBase(value: Rational, unitId: string): Result<{ value: Rational; exact: boolean }> {
  const unit = getUnit(unitId);
  if (!unit) return fail("UNKNOWN_UNIT", { unit: unitId });
  const f = resolveFactor(unit.factor);
  return ok({ value: value.sub(unit.offset).div(f.value), exact: f.exact });
}

// ───────────────────────────── Resolução
export interface FormulaInput {
  readonly value: Rational | readonly Rational[];
  readonly unit: string;
}

export interface SolveRequest {
  readonly formula: string;
  readonly variant?: string;
  readonly target: string;
  readonly inputs: Readonly<Record<string, FormulaInput>>;
}

export interface SolveResult {
  readonly formula: string;
  readonly variant?: string;
  readonly target: string;
  /** Valor na base SI da grandeza do alvo (ver baseUnit). */
  readonly value: Rational;
  readonly baseUnit: string;
  readonly exact: boolean;
  /** Algarismos significativos garantidos quando não é exato. */
  readonly reliableDigits?: number;
  readonly expression: string;
  readonly usedInputs: readonly string[];
  /** Entradas indicadas mas não usadas por este solver (a UI deve avisar). */
  readonly ignoredInputs: readonly string[];
  readonly constants: readonly string[];
}

function checkConstraint(x: VariableDef, q: Q): EngineErrorCode | undefined {
  const c = x.constraint;
  if (!c) return undefined;
  if (c.positive && q.sign() <= 0) return "CONSTRAINT_POSITIVE";
  if (c.nonNegative && q.sign() < 0) return "CONSTRAINT_NON_NEGATIVE";
  if (c.min !== undefined && q.v.cmp(Rational.parse(c.min)) < 0) return "CONSTRAINT_RANGE";
  if (c.max !== undefined && q.v.cmp(Rational.parse(c.max)) > 0) return "CONSTRAINT_RANGE";
  return undefined;
}

function constraintParams(x: VariableDef): Record<string, string> {
  const base = getKind(x.kind)?.siUnit;
  const sym = base ? (getUnit(base)?.def.symbol ?? "") : "";
  const fmt = (v?: string) => (v === undefined ? "" : `${v}${sym && sym !== "1" ? " " + sym : ""}`);
  return { variable: x.symbol, min: fmt(x.constraint?.min ?? (x.constraint?.positive || x.constraint?.nonNegative ? "0" : undefined)), max: fmt(x.constraint?.max) };
}

function readInput(x: VariableDef, input: FormulaInput): Result<Q | Q[]> {
  const unit = getUnit(input.unit);
  if (!unit) return fail("UNKNOWN_UNIT", { unit: input.unit });
  if (unit.kind.id !== x.kind) return fail("WRONG_UNIT_KIND", { unit: unit.def.symbol, variable: x.symbol });
  // As fórmulas V1 trabalham com pressão relativa/diferencial: unidades absolutas são recusadas.
  if (unit.def.pressureRef === "abs") return fail("ABSOLUTE_PRESSURE_NOT_ALLOWED", { unit: unit.def.symbol });
  const isList = Array.isArray(input.value);
  const values = isList ? (input.value as readonly Rational[]) : [input.value as Rational];
  if (x.list && (!isList || values.length < 2)) return fail("LIST_TOO_SHORT", { variable: x.symbol, min: "2" });
  if (!x.list && isList) return fail("INVALID_NUMBER", { input: x.symbol });
  const out: Q[] = [];
  for (const raw of values) {
    const q = toBase(raw, unit);
    if (unit.kind.absoluteTemperature && q.sign() < 0) return fail("BELOW_ABSOLUTE_ZERO");
    const err = checkConstraint(x, q);
    if (err) return fail(err, constraintParams(x));
    out.push(q);
  }
  return ok(x.list ? out : (out[0] as Q));
}

export function solve(req: SolveRequest): Result<SolveResult> {
  const f = FORMULAS.get(req.formula);
  if (!f) return fail("UNKNOWN_FORMULA", { formula: req.formula });

  let variantVars: ReadonlySet<string> = new Set(f.variables.map((x) => x.id));
  if (f.variants) {
    if (!req.variant) return fail("VARIANT_REQUIRED", { variants: f.variants.map((x) => x.id).join(", ") });
    const variant = f.variants.find((x) => x.id === req.variant);
    if (!variant) return fail("UNKNOWN_VARIANT", { variant: req.variant });
    variantVars = new Set(variant.variables);
  } else if (req.variant) {
    return fail("UNKNOWN_VARIANT", { variant: req.variant });
  }

  const target = f.variables.find((x) => x.id === req.target);
  const candidates = f.solvers.filter((sv) => sv.target === req.target && (sv.variant ?? undefined) === (f.variants ? req.variant : undefined));
  if (!target || !variantVars.has(target.id) || candidates.length === 0) return fail("UNKNOWN_TARGET", { target: req.target });

  const provided = new Set(Object.keys(req.inputs).filter((id) => id !== req.target));
  const solver: SolverDef | undefined = candidates.find((sv) => sv.requires.every((id) => provided.has(id)));
  if (!solver) {
    const best = [...candidates].sort((a, b) => missing(a, provided).length - missing(b, provided).length)[0] as SolverDef;
    const sym = (id: string) => f.variables.find((x) => x.id === id)?.symbol ?? id;
    return fail("MISSING_INPUT", { target: target.symbol, missing: missing(best, provided).map(sym).join(", ") });
  }

  const scalars: Record<string, Q> = {};
  const lists: Record<string, Q[]> = {};
  for (const id of solver.requires) {
    const x = f.variables.find((vv) => vv.id === id) as VariableDef;
    const r = readInput(x, req.inputs[id] as FormulaInput);
    if (!r.ok) return r;
    if (Array.isArray(r.value)) lists[id] = r.value;
    else scalars[id] = r.value as Q;
  }

  let out: Q;
  try {
    out = solver.compute(scalars, lists);
  } catch (e) {
    if (e instanceof FormulaError) return fail(e.code, e.params);
    throw e;
  }

  if (getKind(target.kind)?.absoluteTemperature && out.sign() < 0) return fail("BELOW_ABSOLUTE_ZERO");
  const err = checkConstraint(target, out);
  if (err) return fail(err, constraintParams(target));

  const result: SolveResult = {
    formula: f.id,
    ...(req.variant ? { variant: req.variant } : {}),
    target: target.id,
    value: out.v,
    baseUnit: getKind(target.kind)?.siUnit as string,
    exact: out.exact,
    ...(out.exact ? {} : { reliableDigits: RELIABLE_DIGITS }),
    expression: solver.expression,
    usedInputs: solver.requires,
    ignoredInputs: [...provided].filter((id) => !solver.requires.includes(id)),
    constants: f.constants ?? [],
  };
  return ok(result);
}

function missing(sv: SolverDef, provided: ReadonlySet<string>): string[] {
  return sv.requires.filter((id) => !provided.has(id));
}

/** Resultado convertido para uma unidade à escolha (mesma grandeza do alvo). */
export function resultIn(r: SolveResult, unitId: string): Result<{ value: Rational; exact: boolean }> {
  const unit = getUnit(unitId);
  const base = getUnit(r.baseUnit);
  if (!unit || !base) return fail("UNKNOWN_UNIT", { unit: unitId });
  if (unit.kind.id !== base.kind.id) return fail("INCOMPATIBLE_UNITS", { from: base.def.symbol, to: unit.def.symbol });
  if (unit.def.pressureRef === "abs") return fail("ABSOLUTE_PRESSURE_NOT_ALLOWED", { unit: unit.def.symbol });
  const conv = fromBase(r.value, unitId);
  if (!conv.ok) return conv;
  return ok({ value: conv.value.value, exact: r.exact && conv.value.exact });
}

/** Alvos que a ficha/variante consegue calcular (para a UI). */
export function solvableTargets(formulaId: string, variant?: string): string[] {
  const f = FORMULAS.get(formulaId);
  if (!f) return [];
  return [...new Set(f.solvers.filter((sv) => (sv.variant ?? undefined) === variant).map((sv) => sv.target))];
}

// ───────────────────────────── Pesquisa de fichas
export interface FormulaHit {
  readonly formulaId: string;
  readonly score: number;
}

export function searchFormulas(query: string, locale: Locale, limit = 10): FormulaHit[] {
  const q = normalize(query);
  if (!q) return [];
  const tokens = queryTokens(query);
  const hits: FormulaHit[] = [];
  for (const f of FORMULAS.values()) {
    const terms: FormulaTerms = {
      own: normalize(f.name[locale]),
      other: normalize(f.name[locale === "pt" ? "en" : "pt"]),
      aliases: (f.aliases ?? []).map(normalize),
      vars: f.variables.flatMap((x) => [normalize(x.name.pt), normalize(x.name.en)]),
      variants: (f.variants ?? []).flatMap((x) => [normalize(x.name.pt), normalize(x.name.en)]),
      words: [f.name.pt, f.name.en, ...(f.aliases ?? [])].flatMap((x) => x.split(/[\s/()–-]+/)).map(normalize).filter((x) => x.length >= 3),
    };
    let score = scoreFormula(q, terms);
    if (score === 0 && tokens.length > 1) {
      const each = tokens.map((tk) => scoreFormula(tk, terms));
      if (each.every((x) => x > 0)) score = Math.max(1, Math.floor(Math.min(...each) * 0.8));
    }
    if (score) hits.push({ formulaId: f.id, score });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}

interface FormulaTerms { own: string; other: string; aliases: string[]; vars: string[]; variants: string[]; words: string[] }

function scoreFormula(q: string, t: FormulaTerms): number {
  if (t.own === q || t.other === q || t.aliases.includes(q)) return 100;
  if (t.own.startsWith(q) || t.other.startsWith(q)) return 80;
  if (t.aliases.some((a) => a.startsWith(q))) return 70;
  if (t.own.includes(q) || t.other.includes(q) || t.aliases.some((a) => a.includes(q))) return 50;
  if (t.variants.some((x) => x.includes(q))) return 40;
  if (q.length >= 3 && t.vars.some((x) => x.includes(q))) return 20;
  // Gralhas: contra o nome inteiro e contra cada palavra do nome/sinónimos ("potensia" → potência).
  const fz = Math.max(0, ...[t.own, t.other, ...t.aliases, ...t.words].map((x) => fuzzyScore(q, x)));
  return fz ? 10 + fz : 0;
}
