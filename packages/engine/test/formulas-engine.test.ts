import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CATEGORIES, Rational, errorMessage, resultIn, getFormula, getKind, listFormulas, solvableTargets, solve, searchFormulas, validateFormula,
  type FormulaDef, type FormulaInput,
} from "../src/index.js";
import { R, expectError, unwrap } from "./helpers.js";

test("37 fichas em 8 categorias, conforme a lista fechada (REV01)", () => {
  assert.deepEqual(CATEGORIES.map((c) => [c.id, c.formulas.length]), [
    ["mechanics", 6], ["hydraulics", 6], ["electricity", 5], ["thermodynamics", 4], ["motion", 5], ["geometry", 3], ["aviation", 3], ["everyday", 5],
  ]);
  assert.equal(listFormulas().length, 37);
  for (const f of listFormulas()) {
    assert.ok(f.name.pt && f.name.en, f.id);
    for (const c of f.conditions ?? []) assert.ok(c.pt && c.en, `${f.id}: condição PT/EN`);
    for (const vr of f.variants ?? []) assert.ok(vr.name.pt && vr.name.en, `${f.id}/${vr.id}`);
  }
});

// ── A rede de segurança: definições erradas são recusadas no arranque
const base = getFormula("mech.force") as FormulaDef;

test("validação recusa definições inconsistentes", () => {
  assert.doesNotThrow(() => validateFormula(base));
  assert.throws(() => validateFormula({ ...base, checks: [{ terms: [{ F: 1 }, { m: 1 }] }] }), /inconsistência dimensional/);
  assert.throws(() => validateFormula({ ...base, checks: [] }), /sem verificação/);
  assert.throws(() => validateFormula({ ...base, solvers: [{ ...base.solvers[0]!, requires: ["x"] }] }), /fora do âmbito/);
  assert.throws(() => validateFormula({ ...base, variables: [...base.variables, base.variables[0]!] }), /duplicadas/);
  assert.throws(() => validateFormula({ ...base, variables: base.variables.map((x) => (x.id === "m" ? { ...x, defaultUnit: "length.m" } : x)) }), /unidade por defeito/);
  assert.throws(() => validateFormula({ ...base, variants: [{ id: "x", name: { pt: "x", en: "x" }, display: "", variables: ["F", "m", "a"] }] }), /sem solvers|sem variante/);
});

// ── API
const inp = (v: string, unit: string): FormulaInput => ({ value: R(v), unit });

test("erros de pedido: fórmula, variante, alvo, unidade", () => {
  expectError(solve({ formula: "x", target: "F", inputs: {} }), "UNKNOWN_FORMULA");
  expectError(solve({ formula: "mech.force", variant: "x", target: "F", inputs: {} }), "UNKNOWN_VARIANT");
  expectError(solve({ formula: "hyd.cylinder_force", variant: "x", target: "F", inputs: {} }), "UNKNOWN_VARIANT");
  expectError(solve({ formula: "mech.force", target: "zz", inputs: {} }), "UNKNOWN_TARGET");
  expectError(solve({ formula: "geo.area", variant: "circle", target: "a", inputs: {} }), "UNKNOWN_TARGET");
  expectError(solve({ formula: "mech.force", target: "F", inputs: { m: inp("1", "length.m"), a: inp("1", "acceleration.m_s2") } }), "WRONG_UNIT_KIND");
  expectError(solve({ formula: "mech.force", target: "F", inputs: { m: inp("1", "mass.zz"), a: inp("1", "acceleration.m_s2") } }), "UNKNOWN_UNIT");
  expectError(solve({ formula: "mech.force", target: "F", inputs: { m: { value: [R("1"), R("2")], unit: "mass.kg" }, a: inp("1", "acceleration.m_s2") } }), "INVALID_NUMBER");
});

test("fórmulas de pressão recusam unidades absolutas (nunca as tratam como relativas)", () => {
  expectError(solve({ formula: "hyd.cylinder_force", variant: "extend", target: "F", inputs: { p: inp("100", "pressure.bara"), D: inp("50", "length.mm") } }), "ABSOLUTE_PRESSURE_NOT_ALLOWED");
  const ok1 = unwrap(solve({ formula: "hyd.cylinder_force", variant: "extend", target: "F", inputs: { p: inp("100", "pressure.barg"), D: inp("50", "length.mm") } }));
  expectError(resultIn(unwrap(solve({ formula: "hyd.hydrostatic", target: "p", inputs: { rho: inp("1000", "density.kg_m3"), h: inp("10", "length.m") } })), "pressure.psia"), "ABSOLUTE_PRESSURE_NOT_ALLOWED");
  assert.equal(ok1.exact, false);
});

test("indica as entradas em falta, com símbolos", () => {
  const r = solve({ formula: "mech.work", target: "W", inputs: { F: inp("1", "force.N") } });
  assert.equal(r.ok, false);
  if (!r.ok) {
    assert.equal(r.error.code, "MISSING_INPUT");
    assert.equal(r.error.params["missing"], "d, θ");
    assert.equal(errorMessage(r.error, "pt"), "Para calcular W indique: d, θ.");
  }
});

test("mensagens de restrição legíveis", () => {
  const r = solve({ formula: "thermo.efficiency", target: "eta", inputs: { Pout: inp("1200", "power.W"), Pin: inp("1000", "power.W") } });
  assert.equal(r.ok, false);
  if (!r.ok) assert.equal(errorMessage(r.error, "pt"), "η tem de estar entre 0 e 1. Verifique os dados.");
});

test("resultado: expressão, entradas usadas e ignoradas, exatidão, constantes", () => {
  const r = unwrap(solve({
    formula: "mot.uniform_accel", target: "d",
    inputs: { v0: inp("0", "speed.m_s"), a: inp("2", "acceleration.m_s2"), t: inp("3", "time.s"), v: inp("99", "speed.m_s") },
  }));
  assert.equal(r.expression, "d = v₀·t + ½·a·t²");
  assert.deepEqual([...r.usedInputs], ["v0", "a", "t"]);
  assert.deepEqual([...r.ignoredInputs], ["v"]);
  assert.equal(r.exact, true);
  assert.equal(r.reliableDigits, undefined);
  const m = unwrap(solve({ formula: "avi.mach", target: "a", inputs: { T: inp("15", "temperature.C") } }));
  assert.equal(m.exact, false);
  assert.equal(m.reliableDigits, 40);
  assert.deepEqual([...m.constants], ["gamma_air", "R_air"]);
  // o alvo indicado nas entradas é ignorado (nunca usado para se calcular a si próprio)
  const w = unwrap(solve({ formula: "mech.weight", target: "W", inputs: { W: inp("5", "force.N"), m: inp("1", "mass.kg") } }));
  assert.equal(w.value.eq(R("9.80665")), true);
});

test("alvos disponíveis por ficha e variante", () => {
  assert.deepEqual(solvableTargets("mech.force"), ["F", "m", "a"]);
  assert.deepEqual(solvableTargets("geo.area", "circle"), ["A", "P", "D"]);
  assert.deepEqual(solvableTargets("elec.power_dc"), ["P", "V", "I", "R"]);
});

test("pesquisa de fichas PT/EN e sinónimos", () => {
  const first = (q: string, l: "pt" | "en" = "pt") => searchFormulas(q, l)[0]?.formulaId;
  assert.equal(first("binário"), "mech.torque");
  assert.equal(first("torque", "en"), "mech.torque");
  assert.equal(first("ohm"), "elec.ohm");
  assert.equal(first("trifásico"), "elec.power_ac");
  assert.equal(first("mach"), "avi.mach");
  assert.equal(first("hipotenusa"), "geo.pythagoras");
  assert.equal(first("cilindro hidraulico"), "hyd.cylinder_force");
  assert.equal(first("rate of descent", "en"), "avi.climb_descent");
  assert.equal(first("iva"), "day.adjust");
  assert.equal(first("markup"), "day.margin");
  assert.equal(first("regra de três"), "day.rule3");
  assert.equal(first("percentagem"), "day.percent");
  assert.deepEqual(searchFormulas("", "pt"), []);
});

// ── Propriedade: todos os solvers de uma ficha são coerentes entre si.
// Parte-se de valores independentes, completa-se o resto com os solvers, e verifica-se
// que CADA solver reproduz o valor das outras variáveis (deteta inversões mal escritas).
const SAMPLES: Record<string, Record<string, Record<string, string>>> = {
  "mech.force": { _: { m: "2", a: "3.5" } },
  "mech.weight": { _: { m: "5" } },
  "mech.work": { _: { F: "10", d: "5", theta: "45" } },
  "mech.power": { _: { W: "1000", t: "7" } },
  "mech.torque": { _: { F: "30", r: "0.25" } },
  "mech.rot_power": { _: { T: "12", n: "150" } },
  "hyd.pressure": { _: { F: "500", A: "0.002" } },
  "hyd.cylinder_force": { extend: { p: "16000000", D: "0.063" }, retract: { p: "16000000", D: "0.063", d: "0.036" } },
  "hyd.flow": { _: { A: "0.0005", v: "3" } },
  "hyd.stroke_time": { _: { V: "0.004", Q: "0.0005" } },
  "hyd.hydrostatic": { _: { rho: "850", h: "12" } },
  "hyd.power": { _: { p: "20000000", Q: "0.001" } },
  "elec.ohm": { _: { I: "1.5", R: "220" } },
  "elec.power_dc": { _: { V: "24", I: "3" } },
  "elec.power_ac": { single: { V: "230", I: "16", cosphi: "0.92" }, three: { V: "400", I: "32", cosphi: "0.87" } },
  "elec.energy": { _: { P: "3500", t: "7200" } },
  "thermo.sensible_heat": { _: { m: "3", c: "4186.8", dT: "-15" } },
  "thermo.efficiency": { _: { Pout: "7500", Pin: "9000" } },
  "thermo.linear_exp": { _: { alpha: "0.0000235", L0: "2.5", dT: "80" } },
  "thermo.volume_exp": { _: { beta: "0.00095", V0: "0.2", dT: "30" } },
  "mot.speed": { _: { d: "42195", t: "7299" } },
  "mot.accel": { _: { dv: "-27.5", dt: "4" } },
  "mot.uniform_accel": { _: { v0: "5", a: "1.5", t: "8" } },
  "mot.angular": { _: { n: "314.159" } },
  "mot.peripheral": { _: { omega: "120", r: "0.08" } },
  "geo.area": {
    rectangle: { a: "0.3", b: "0.12" }, circle: { D: "0.25" }, triangle_bh: { b: "0.4", h: "0.15" },
    triangle_sides: { a: "0.7", b: "0.5", c: "0.4" }, annulus: { D: "0.2", d: "0.15" },
  },
  "geo.volume": { box: { a: "1.2", b: "0.8", c: "0.5" }, cylinder: { D: "0.6", h: "1.5" }, sphere: { D: "0.3" }, cone: { D: "0.4", h: "0.9" } },
  "geo.pythagoras": { _: { a: "0.6", b: "1.1" } },
  "avi.dst": { _: { gs: "60", t: "1800" } },
  "avi.climb_descent": { _: { dh: "914.4", t: "360", gs: "61.73" } },
  "avi.mach": { _: { tas: "240", T: "230" } },
  "day.percent": { _: { p: "0.15", B: "80" } },
  "day.change": { _: { V1: "40", V2: "52" } },
  "day.adjust": { increase: { V0: "100", p: "0.23" }, decrease: { V0: "250", p: "0.15" } },
  "day.margin": { _: { C: "80", P: "100" } },
  "day.rule3": { direct: { a: "3", b: "12", c: "7" }, inverse: { a: "4", b: "6", c: "8" } },
};

const REL_TOL = R("1e-40");

function close(a: Rational, b: Rational): boolean {
  const diff = a.sub(b).abs();
  const scale = b.abs();
  return scale.isZero() ? diff.cmp(REL_TOL) <= 0 : diff.cmp(scale.mul(REL_TOL)) <= 0;
}

for (const f of listFormulas()) {
  if (f.id === "elec.resistors") continue; // lista: coberto pelos casos à mão
  const variants = f.variants ? f.variants.map((x) => x.id) : ["_"];
  for (const variant of variants) {
    test(`coerência entre todos os solvers: ${f.id}${variant !== "_" ? "/" + variant : ""}`, () => {
      const sample = SAMPLES[f.id]?.[variant];
      assert.ok(sample, `amostra em falta para ${f.id}/${variant}`);
      const vid = variant === "_" ? undefined : variant;
      const vars = f.variants ? (f.variants.find((x) => x.id === variant)?.variables ?? []) : f.variables.map((x) => x.id);
      const baseUnit = (id: string) => getKind(f.variables.find((x) => x.id === id)!.kind)!.siUnit;
      const point = new Map<string, Rational>(Object.entries(sample).map(([k, v]) => [k, R(v)]));
      const inputsFrom = (ids: Iterable<string>) => Object.fromEntries([...ids].map((id) => [id, { value: point.get(id)!, unit: baseUnit(id) }]));

      // completar o ponto
      for (let guard = 0; guard < 10 && point.size < vars.length; guard++) {
        for (const id of vars) {
          if (point.has(id)) continue;
          const r = solve({ formula: f.id, ...(vid ? { variant: vid } : {}), target: id, inputs: inputsFrom(point.keys()) });
          if (r.ok) point.set(id, r.value.value);
        }
      }
      assert.equal(point.size, vars.length, `não foi possível completar ${[...vars].filter((x) => !point.has(x))}`);

      // cada solver tem de reproduzir o ponto
      const solvers = f.solvers.filter((sv) => sv.variant === vid);
      for (const sv of solvers) {
        const r = solve({ formula: f.id, ...(vid ? { variant: vid } : {}), target: sv.target, inputs: inputsFrom(sv.requires) });
        if (!r.ok) assert.fail(`${sv.expression}: ${r.error.code}`);
        assert.equal(r.value.expression, sv.expression, "solver escolhido é o esperado");
        assert.ok(close(r.value.value, point.get(sv.target)!), `${sv.expression}: ${r.value.value.toNumber()} ≠ ${point.get(sv.target)!.toNumber()}`);
      }
    });
  }
}
