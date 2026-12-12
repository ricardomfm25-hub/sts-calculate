import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ERROR_CODES, dimDiv, dimEq, dimMul, dimPow, errorMessage, getKind, getUnit, listGroups, listUnits, parseFactor, searchUnits,
  type Dimension,
} from "../src/index.js";
import { R, assertRationalEq } from "./helpers.js";

test("17 grupos, pela ordem do documento", () => {
  assert.deepEqual(listGroups().map((g) => g.id), [
    "speed", "length", "mass", "force", "pressure", "temperature", "power", "energy", "torque",
    "area", "volume", "flow", "rotation", "time", "electricity", "acceleration", "density",
  ]);
});

test("integridade: IDs, unidade SI, textos PT/EN, fontes", () => {
  const ids = new Set<string>();
  for (const g of listGroups()) {
    assert.ok(g.name.pt && g.name.en, g.id);
    assert.ok(g.kinds.length > 0, g.id);
    for (const k of g.kinds) {
      assert.ok(k.name.pt && k.name.en, k.id);
      assert.ok(k.units.length >= 2, `${k.id} tem pelo menos 2 unidades`);
      const si = k.units[0];
      assert.ok(si);
      assert.equal(si.id, k.siUnit, `${k.id}: 1.ª unidade é a SI`);
      assert.equal(si.factor, "1", `${k.id}: SI com fator 1`);
      assert.equal(si.offset, undefined, `${k.id}: SI sem offset`);
      const symbols = new Set<string>();
      for (const u of k.units) {
        assert.ok(u.id.startsWith(`${k.id}.`), `${u.id} com prefixo da grandeza`);
        assert.ok(!ids.has(u.id), `${u.id} único`);
        ids.add(u.id);
        assert.ok(!symbols.has(u.symbol), `${u.id}: símbolo único na grandeza`);
        symbols.add(u.symbol);
        assert.ok(u.name.pt.trim() && u.name.en.trim(), `${u.id}: nome PT/EN`);
        assert.ok(u.source, `${u.id}: fonte`);
        if (u.note) assert.ok(u.note.pt && u.note.en, `${u.id}: nota PT/EN`);
        const f = parseFactor(u.factor);
        assert.equal(f.r.sign(), 1);
        if (f.piExp !== 0) assert.equal(k.id, "rotational_speed", `${u.id}: π só na rotação`);
        if (u.offset) assert.equal(k.id, "temperature", `${u.id}: offset só em temperatura`);
        if (u.pressureRef) assert.equal(k.pressure, true, `${u.id}: referência só em pressão`);
      }
      if (k.note) assert.ok(k.note.pt && k.note.en);
    }
  }
  assert.equal(ids.size, listUnits().length);
});

test("mensagens de erro completas em PT e EN, com os mesmos parâmetros", () => {
  const placeholders = (txt: string) => [...txt.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const code of ERROR_CODES) {
    const rawPt = errorMessage({ code, params: {} }, "pt");
    const rawEn = errorMessage({ code, params: {} }, "en");
    assert.deepEqual(placeholders(rawPt), placeholders(rawEn), `${code}: mesmos parâmetros PT/EN`);
    const params = Object.fromEntries(placeholders(rawPt).map((k) => [k as string, "X"]));
    const pt = errorMessage({ code, params }, "pt");
    const en = errorMessage({ code, params }, "en");
    assert.ok(pt.length > 10 && en.length > 10, code);
    assert.ok(!/\{\w+\}/.test(pt) && !/\{\w+\}/.test(en), `${code}: parâmetros resolvidos`);
  }
});

// ── Consistência: unidades compostas = composição das unidades simples
const f = (id: string) => {
  const u = getUnit(id);
  assert.ok(u, id);
  return u.factor.r;
};

test("consistência de unidades compostas", () => {
  assertRationalEq(f("pressure.psi"), f("force.lbf").div(f("area.in2")), "psi = lbf/in²");
  assertRationalEq(f("pressure.kgf_cm2"), f("force.kgf").div(f("area.cm2")), "kgf/cm² = kgf/cm²");
  assertRationalEq(f("torque.lbfft"), f("force.lbf").mul(f("length.ft")), "lbf·ft");
  assertRationalEq(f("torque.kgfm"), f("force.kgf").mul(f("length.m")), "kgf·m");
  assertRationalEq(f("energy.ftlbf"), f("torque.lbfft"), "ft·lbf (energia) = lbf·ft (binário) numericamente");
  assertRationalEq(f("power.hp"), R("550").mul(f("power.ftlbf_s")), "hp = 550 ft·lbf/s");
  assertRationalEq(f("power.BTU_h"), f("energy.BTU").div(f("time.h")), "BTU/h");
  assertRationalEq(f("power.TR"), R("12000").mul(f("power.BTU_h")), "TR = 12000 BTU/h");
  assertRationalEq(f("energy.kWh"), f("power.kW").mul(f("time.h")), "kWh");
  assertRationalEq(f("volume.gal_us"), R("231").mul(f("volume.in3")), "gal US = 231 in³");
  assertRationalEq(f("volume.ft3"), f("length.ft").powInt(3), "ft³");
  assertRationalEq(f("flow_volume.gpm_us"), f("volume.gal_us").div(f("time.min")), "gal/min");
  assertRationalEq(f("flow_volume.cfm"), f("volume.ft3").div(f("time.min")), "ft³/min");
  assertRationalEq(f("flow_volume.L_min"), f("volume.L").div(f("time.min")), "L/min");
  assertRationalEq(f("speed.kt"), f("length.nmi").div(f("time.h")), "kt = NM/h");
  assertRationalEq(f("speed.km_h"), f("length.km").div(f("time.h")), "km/h");
  assertRationalEq(f("density.lb_ft3"), f("mass.lb").div(f("volume.ft3")), "lb/ft³");
  assertRationalEq(f("density.lb_galus"), f("mass.lb").div(f("volume.gal_us")), "lb/gal");
  assertRationalEq(f("mass.slug"), f("force.lbf").div(f("acceleration.ft_s2")), "slug = lbf·s²/ft");
  assertRationalEq(f("force.kgf"), f("acceleration.gn"), "kgf = 1 kg × gₙ");
  assertRationalEq(f("force.lbf"), f("mass.lb").mul(f("acceleration.gn")), "lbf = 1 lb × gₙ");
  assertRationalEq(f("charge.Ah"), f("current.A").mul(f("time.h")), "A·h");
  assertRationalEq(f("pressure.inHg"), f("pressure.mmHg").mul(R("25.4")), "inHg = 25,4 mmHg");
  assertRationalEq(f("pressure.atm"), R("760").mul(f("pressure.Torr")), "atm = 760 Torr");
});

test("consistência dimensional entre grandezas", () => {
  const d = (id: string): Dimension => {
    const k = getKind(id);
    assert.ok(k, id);
    return k.dimension;
  };
  const eq = (a: Dimension, b: Dimension, msg: string) => assert.ok(dimEq(a, b), msg);
  eq(d("speed"), dimDiv(d("length"), d("time")), "v = L/T");
  eq(d("acceleration"), dimDiv(d("speed"), d("time")), "a = v/T");
  eq(d("force"), dimMul(d("mass"), d("acceleration")), "F = m·a");
  eq(d("pressure"), dimDiv(d("force"), d("area")), "p = F/A");
  eq(d("energy"), dimMul(d("force"), d("length")), "E = F·d");
  eq(d("torque"), dimMul(d("force"), d("length")), "T = F·r");
  eq(d("power"), dimDiv(d("energy"), d("time")), "P = E/t");
  eq(d("area"), dimPow(d("length"), 2), "A = L²");
  eq(d("volume"), dimPow(d("length"), 3), "V = L³");
  eq(d("flow_volume"), dimDiv(d("volume"), d("time")), "Q = V/t");
  eq(d("flow_mass"), dimDiv(d("mass"), d("time")), "ṁ = m/t");
  eq(d("density"), dimDiv(d("mass"), d("volume")), "ρ = m/V");
  eq(d("frequency"), dimPow(d("time"), -1), "f = 1/T");
  eq(d("charge"), dimMul(d("current"), d("time")), "Q = I·t");
  eq(d("voltage"), dimDiv(d("power"), d("current")), "V = P/I");
  eq(d("resistance"), dimDiv(d("voltage"), d("current")), "R = V/I");
  eq(d("capacitance"), dimDiv(d("charge"), d("voltage")), "C = Q/V");
  eq(d("inductance"), dimDiv(dimMul(d("voltage"), d("time")), d("current")), "L = V·t/I");
  assert.ok(!dimEq(d("frequency"), d("rotational_speed")), "Hz ≠ rad/s (ângulo seguido)");
});

test("pesquisa PT/EN, sem acentos, por símbolo e sinónimo", () => {
  const first = (q: string, l: "pt" | "en" = "pt") => searchUnits(q, l)[0]?.unitId;
  assert.equal(first("kt"), "speed.kt");
  assert.equal(first("nós"), "speed.kt");
  assert.equal(first("knots", "en"), "speed.kt");
  assert.equal(first("psi"), "pressure.psi");
  assert.equal(first("Ω"), "resistance.ohm");
  assert.equal(first("m³/h"), "flow_volume.m3_h");
  assert.equal(first("°F"), "temperature.F");
  assert.equal(first("pe"), "length.ft");
  assert.ok(searchUnits("torque", "pt").some((h) => h.kindId === "torque"));
  const gal = searchUnits("galao", "pt").map((h) => h.unitId);
  assert.ok(gal.includes("volume.gal_us") && gal.includes("volume.gal_imp"), "galão mostra US e imperial");
  assert.deepEqual(searchUnits("   ", "pt"), []);
});

test("parseFactor: precedência, parênteses e π", () => {
  assertRationalEq(parseFactor("2/4/2").r, R("0.25"));
  assertRationalEq(parseFactor("2/(4/2)").r, R("1"));
  assertRationalEq(parseFactor("0.45359237/(231*0.0254*0.0254*0.0254)").r, R("0.45359237").div(R("0.003785411784")));
  const p = parseFactor("2*pi/60");
  assert.equal(p.piExp, 1);
  assertRationalEq(p.r, R("2").div(R("60")));
  assert.equal(parseFactor("pi/(2*pi)").piExp, 0);
  for (const bad of ["", "2*", "(2", "2)", "a", "2**3", "-1", "0"]) assert.throws(() => parseFactor(bad), bad);
});
