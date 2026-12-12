/**
 * Valores de referência publicados no NIST SP 811 (2008), Anexo B.8/B.9,
 * comparados ao número de algarismos significativos publicado.
 * Os valores marcados exact:true são definições e têm de coincidir EXATAMENTE.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Rational, convert, getUnit, roundToSignificant } from "../src/index.js";
import { R, assertRationalEq, unwrap } from "./helpers.js";

interface Ref {
  unit: string;
  si: string;
  expected: string;
  exact?: boolean;
}

const REFS: Ref[] = [
  // comprimento
  { unit: "length.ft", si: "length.m", expected: "0.3048", exact: true },
  { unit: "length.in", si: "length.m", expected: "0.0254", exact: true },
  { unit: "length.yd", si: "length.m", expected: "0.9144", exact: true },
  { unit: "length.mi", si: "length.m", expected: "1609.344", exact: true },
  { unit: "length.nmi", si: "length.m", expected: "1852", exact: true },
  // velocidade
  { unit: "speed.kt", si: "speed.m_s", expected: "5.144444E-01" },
  { unit: "speed.mph", si: "speed.m_s", expected: "0.44704", exact: true },
  { unit: "speed.km_h", si: "speed.m_s", expected: "2.777778E-01" },
  { unit: "speed.ft_min", si: "speed.m_s", expected: "0.00508", exact: true },
  // massa
  { unit: "mass.lb", si: "mass.kg", expected: "0.45359237", exact: true },
  { unit: "mass.oz", si: "mass.kg", expected: "2.834952E-02" },
  { unit: "mass.ton_us", si: "mass.kg", expected: "9.071847E+02" },
  { unit: "mass.ton_uk", si: "mass.kg", expected: "1.016047E+03" },
  { unit: "mass.slug", si: "mass.kg", expected: "1.459390E+01" },
  // força
  { unit: "force.lbf", si: "force.N", expected: "4.4482216152605", exact: true },
  { unit: "force.kgf", si: "force.N", expected: "9.80665", exact: true },
  { unit: "force.dyn", si: "force.N", expected: "0.00001", exact: true },
  // pressão
  { unit: "pressure.psi", si: "pressure.Pa", expected: "6.894757E+03" },
  { unit: "pressure.kgf_cm2", si: "pressure.Pa", expected: "98066.5", exact: true },
  { unit: "pressure.atm", si: "pressure.Pa", expected: "101325", exact: true },
  { unit: "pressure.bar", si: "pressure.Pa", expected: "100000", exact: true },
  { unit: "pressure.mmHg", si: "pressure.Pa", expected: "1.333224E+02" },
  { unit: "pressure.inHg", si: "pressure.Pa", expected: "3.386389E+03" },
  { unit: "pressure.Torr", si: "pressure.Pa", expected: "1.333224E+02" },
  // potência
  { unit: "power.hp", si: "power.W", expected: "7.456999E+02" },
  { unit: "power.PS", si: "power.W", expected: "735.49875", exact: true },
  { unit: "power.BTU_h", si: "power.W", expected: "2.930711E-01" },
  { unit: "power.kcal_h", si: "power.W", expected: "1.163", exact: true },
  { unit: "power.TR", si: "power.W", expected: "3.516853E+03" },
  { unit: "power.ftlbf_s", si: "power.W", expected: "1.355818E+00" },
  // energia
  { unit: "energy.BTU", si: "energy.J", expected: "1055.05585262", exact: true },
  { unit: "energy.cal", si: "energy.J", expected: "4.1868", exact: true },
  { unit: "energy.kWh", si: "energy.J", expected: "3600000", exact: true },
  { unit: "energy.ftlbf", si: "energy.J", expected: "1.355818E+00" },
  // binário
  { unit: "torque.lbfft", si: "torque.Nm", expected: "1.355818E+00" },
  { unit: "torque.lbfin", si: "torque.Nm", expected: "1.129848E-01" },
  { unit: "torque.kgfm", si: "torque.Nm", expected: "9.80665", exact: true },
  // área
  { unit: "area.in2", si: "area.m2", expected: "0.00064516", exact: true },
  { unit: "area.ft2", si: "area.m2", expected: "0.09290304", exact: true },
  { unit: "area.acre", si: "area.m2", expected: "4046.8564224", exact: true },
  // volume
  { unit: "volume.gal_us", si: "volume.m3", expected: "0.003785411784", exact: true },
  { unit: "volume.gal_imp", si: "volume.m3", expected: "0.00454609", exact: true },
  { unit: "volume.ft3", si: "volume.m3", expected: "2.831685E-02" },
  { unit: "volume.in3", si: "volume.m3", expected: "1.638706E-05" },
  { unit: "volume.floz_us", si: "volume.m3", expected: "2.957353E-05" },
  { unit: "volume.bbl", si: "volume.m3", expected: "1.589873E-01" },
  // caudal
  { unit: "flow_volume.gpm_us", si: "flow_volume.m3_s", expected: "6.309020E-05" },
  { unit: "flow_volume.cfm", si: "flow_volume.m3_s", expected: "4.719474E-04" },
  { unit: "flow_mass.lb_h", si: "flow_mass.kg_s", expected: "1.259979E-04" },
  // rotação (π)
  { unit: "rotational_speed.rpm", si: "rotational_speed.rad_s", expected: "1.047198E-01" },
  { unit: "rotational_speed.deg_s", si: "rotational_speed.rad_s", expected: "1.745329E-02" },
  // aceleração
  { unit: "acceleration.ft_s2", si: "acceleration.m_s2", expected: "0.3048", exact: true },
  { unit: "acceleration.gn", si: "acceleration.m_s2", expected: "9.80665", exact: true },
  { unit: "acceleration.Gal", si: "acceleration.m_s2", expected: "0.01", exact: true },
  // massa volúmica
  { unit: "density.lb_ft3", si: "density.kg_m3", expected: "1.601846E+01" },
  { unit: "density.lb_in3", si: "density.kg_m3", expected: "2.767990E+04" },
  { unit: "density.lb_galus", si: "density.kg_m3", expected: "1.198264E+02" },
];

function sigDigits(lit: string): number {
  const mantissa = lit.split(/[eE]/)[0] ?? "";
  return mantissa.replace(/[-+.]/g, "").replace(/^0+/, "").length;
}

for (const ref of REFS) {
  test(`NIST SP 811: 1 ${ref.unit} = ${ref.expected} (${ref.exact ? "exato" : sigDigits(ref.expected) + " alg. sig."})`, () => {
    assert.ok(getUnit(ref.unit), `unidade ${ref.unit} existe`);
    const r = unwrap(convert(Rational.ONE, ref.unit, ref.si));
    const expected = R(ref.expected);
    if (ref.exact) {
      assert.equal(r.exact, true);
      assertRationalEq(r.value, expected);
    } else {
      assertRationalEq(roundToSignificant(r.value, sigDigits(ref.expected)), expected);
    }
  });
}
