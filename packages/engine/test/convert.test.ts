import { test } from "node:test";
import assert from "node:assert/strict";
import { Rational, convert, convertInput, listGroups, roundToSignificant, type KindDef } from "../src/index.js";
import { R, assertRationalEq, expectError, unwrap } from "./helpers.js";

const val = (v: string, from: string, to: string) => unwrap(convert(R(v), from, to)).value;

test("exemplos do documento de planeamento", () => {
  assertRationalEq(val("1", "speed.kt", "speed.km_h"), R("1.852"));
  assertRationalEq(val("10000", "length.ft", "length.km"), R("3.048"));
  assertRationalEq(val("1", "force.lbf", "force.N"), R("4.4482216152605"));
  assertRationalEq(roundToSignificant(val("1", "pressure.bar", "pressure.psi"), 10), R("14.50377377"));
  assertRationalEq(val("1", "flow_volume.L_min", "flow_volume.m3_h"), R("0.06"));
  assertRationalEq(val("100", "temperature.C", "temperature.F"), R("212"));
});

test("temperaturas (afim) e diferenças (linear)", () => {
  assertRationalEq(val("-40", "temperature.C", "temperature.F"), R("-40"));
  assertRationalEq(val("37", "temperature.C", "temperature.F"), R("98.6"));
  assertRationalEq(val("0", "temperature.K", "temperature.F"), R("-459.67"));
  assertRationalEq(val("20", "temperature.C", "temperature.K"), R("293.15"));
  assertRationalEq(val("491.67", "temperature.R", "temperature.C"), R("0"));
  assertRationalEq(val("10", "temperature_diff.C", "temperature_diff.F"), R("18"));
  expectError(convert(R("-273.16"), "temperature.C", "temperature.K"), "BELOW_ABSOLUTE_ZERO");
  expectError(convert(R("-460"), "temperature.F", "temperature.C"), "BELOW_ABSOLUTE_ZERO");
  // diferenças podem ser negativas
  assertRationalEq(val("-5", "temperature_diff.C", "temperature_diff.K"), R("-5"));
  // temperatura ≠ diferença de temperatura
  expectError(convert(R("10"), "temperature.C", "temperature_diff.F"), "INCOMPATIBLE_UNITS");
});

test("pressão absoluta/relativa: exige referência explícita", () => {
  expectError(convert(R("30"), "pressure.psig", "pressure.psia"), "PRESSURE_REFERENCE_REQUIRED");
  const amb = R("101325");
  const r = unwrap(convert(R("30"), "pressure.psig", "pressure.psia", { ambientPressurePa: amb }));
  // 30 psig + 101325 Pa em psi
  const expected = R("30").add(amb.div(R("4.4482216152605").div(R("0.00064516"))));
  assertRationalEq(r.value, expected);
  assert.equal(r.pressureRef, "abs");
  assert.equal(r.usedAmbientPressure, true);
  // ida e volta
  assertRationalEq(unwrap(convert(r.value, "pressure.psia", "pressure.psig", { ambientPressurePa: amb })).value, R("30"));
  // 1 barg com 1 atm = 2,01325 bara
  assertRationalEq(unwrap(convert(R("1"), "pressure.barg", "pressure.bara", { ambientPressurePa: amb })).value, R("2.01325"));
  // vácuo além do possível
  expectError(convert(R("-20"), "pressure.psig", "pressure.psia", { ambientPressurePa: amb }), "NEGATIVE_ABSOLUTE_PRESSURE");
  expectError(convert(R("-1"), "pressure.psia", "pressure.Pa"), "NEGATIVE_ABSOLUTE_PRESSURE");
  expectError(convert(R("1"), "pressure.barg", "pressure.bara", { ambientPressurePa: R("0") }), "INVALID_AMBIENT_PRESSURE");
  // relativa pode ser negativa (vácuo parcial)
  assertRationalEq(val("-0.5", "pressure.barg", "pressure.kPa"), R("-50"));
  // sem referência marcada em ambos os lados: conversão de escala simples, mantém referência de origem
  const plain = unwrap(convert(R("2"), "pressure.bara", "pressure.psi"));
  assert.equal(plain.pressureRef, "abs");
});

test("grandezas com a mesma dimensão não se misturam", () => {
  expectError(convert(R("1"), "torque.Nm", "energy.J"), "INCOMPATIBLE_UNITS");
  expectError(convert(R("1"), "frequency.Hz", "rotational_speed.rpm"), "INCOMPATIBLE_UNITS");
  expectError(convert(R("1"), "length.m", "nope.x"), "UNKNOWN_UNIT");
});

test("π: sinaliza não exato só quando não se cancela", () => {
  const a = unwrap(convert(R("1"), "rotational_speed.rpm", "rotational_speed.rad_s"));
  assert.equal(a.exact, false);
  const b = unwrap(convert(R("1"), "rotational_speed.rpm", "rotational_speed.deg_s"));
  assert.equal(b.exact, true);
  assertRationalEq(b.value, R("6"));
  const c = unwrap(convert(R("1"), "rotational_speed.rps", "rotational_speed.rpm"));
  assert.equal(c.exact, true);
  assertRationalEq(c.value, R("60"));
});

test("grandezas não negativas", () => {
  expectError(convert(R("-1"), "mass.kg", "mass.lb"), "NEGATIVE_NOT_ALLOWED");
  expectError(convert(R("-1"), "volume.L", "volume.m3"), "NEGATIVE_NOT_ALLOWED");
  // altitude e velocidade vertical podem ser negativas
  assertRationalEq(val("-100", "length.ft", "length.m"), R("-30.48"));
});

test("convertInput lê texto PT e EN", () => {
  assertRationalEq(unwrap(convertInput("1,5", "pt", "length.km", "length.m")).value, R("1500"));
  assertRationalEq(unwrap(convertInput("1.5", "en", "length.km", "length.m")).value, R("1500"));
  expectError(convertInput("1.5", "pt", "length.km", "length.m"), "WRONG_DECIMAL_SEPARATOR");
});

// ── Propriedades em TODAS as unidades do catálogo
const SAMPLES = ["0", "1", "123.456", "0.000000001", "1000000000000", "-7.25"];

function samplesFor(kind: KindDef): string[] {
  if (kind.absoluteTemperature) return ["0", "1", "300", "1234.5678"]; // somados 500 abaixo: > 0 K em qualquer escala
  return kind.nonNegative ? SAMPLES.filter((s) => !s.startsWith("-")) : SAMPLES;
}

const amb = { ambientPressurePa: R("101325") };

for (const group of listGroups()) {
  for (const kind of group.kinds) {
    test(`ida e volta exata A→B→A e transitividade: ${kind.id} (${kind.units.length} unidades)`, () => {
      for (const a of kind.units) {
        for (const b of kind.units) {
          for (const s of samplesFor(kind)) {
            let v = R(s);
            if (kind.absoluteTemperature) v = v.add(R("500")); // garante > 0 K em qualquer escala
            if (kind.pressure && (a.pressureRef === "abs")) v = v.abs();
            const ab = convert(v, a.id, b.id, amb);
            if (!ab.ok) {
              // Únicos erros admissíveis: pressão absoluta negativa resultante de relativa
              assert.equal(ab.error.code, "NEGATIVE_ABSOLUTE_PRESSURE", `${a.id}→${b.id} (${s}): ${ab.error.code}`);
              continue;
            }
            const back = unwrap(convert(ab.value.value, b.id, a.id, amb));
            assertRationalEq(back.value, v, `${a.id}→${b.id}→${a.id} (${s})`);
            // transitividade via unidade SI (o Pa não fixa referência: só se aplica sem mudança abs↔rel)
            if (kind.pressure && a.pressureRef !== b.pressureRef) continue;
            const viaSi = unwrap(convert(unwrap(convert(v, a.id, kind.siUnit, amb)).value, kind.siUnit, b.id, amb));
            assertRationalEq(viaSi.value, ab.value.value, `${a.id}→SI→${b.id} (${s})`);
          }
        }
      }
    });
  }
}

test("identidade: converter para a própria unidade não altera o valor", () => {
  for (const g of listGroups()) for (const k of g.kinds) for (const u of k.units) {
    const v = k.absoluteTemperature ? R("300") : R("42.42");
    const r = unwrap(convert(v, u.id, u.id));
    assertRationalEq(r.value, v, u.id);
    assert.equal(r.exact, true);
  }
});

test("Rational.ONE converte para valor positivo em todas as unidades (fatores positivos)", () => {
  for (const g of listGroups()) for (const k of g.kinds) for (const u of k.units) {
    if (k.absoluteTemperature) continue;
    const r = unwrap(convert(Rational.ONE, u.id, k.siUnit));
    assert.equal(r.value.sign(), 1, u.id);
  }
});
