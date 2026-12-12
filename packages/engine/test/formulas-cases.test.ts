/**
 * Casos resolvidos à mão (≥3 por ficha: normal, limite/unidades, erro).
 * Valores irracionais calculados de forma independente em Python decimal (70 dígitos).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { Rational, listFormulas, resultIn, roundToSignificant, solve, type FormulaInput } from "../src/index.js";
import { R, assertRationalEq } from "./helpers.js";

type In = Record<string, [string | string[], string]>;
interface Case {
  f: string;
  variant?: string;
  target: string;
  in: In;
  /** Unidade do resultado e valor esperado. */
  out?: [string, string];
  /** Se definido: resultado comparado a este nº de algarismos significativos (valores irracionais). */
  sig?: number;
  error?: string;
}

const CASES: Case[] = [
  // ── Mecânica
  { f: "mech.force", target: "F", in: { m: ["2", "mass.kg"], a: ["3", "acceleration.m_s2"] }, out: ["force.N", "6"] },
  { f: "mech.force", target: "F", in: { m: ["1", "mass.lb"], a: ["1", "acceleration.gn"] }, out: ["force.lbf", "1"] },
  { f: "mech.force", target: "m", in: { F: ["10", "force.N"], a: ["0", "acceleration.m_s2"] }, error: "DIVISION_BY_ZERO" },
  { f: "mech.force", target: "F", in: { m: ["-1", "mass.kg"], a: ["3", "acceleration.m_s2"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "mech.weight", target: "W", in: { m: ["1", "mass.kg"] }, out: ["force.N", "9.80665"] },
  { f: "mech.weight", target: "m", in: { W: ["1", "force.kgf"] }, out: ["mass.kg", "1"] },
  { f: "mech.weight", target: "W", in: { m: ["0", "mass.kg"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "mech.work", target: "W", in: { F: ["10", "force.N"], d: ["5", "length.m"], theta: ["0", "angle.deg"] }, out: ["energy.J", "50"] },
  { f: "mech.work", target: "W", in: { F: ["10", "force.N"], d: ["5", "length.m"], theta: ["60", "angle.deg"] }, out: ["energy.J", "25"] },
  { f: "mech.work", target: "W", in: { F: ["10", "force.N"], d: ["5", "length.m"], theta: ["90", "angle.deg"] }, out: ["energy.J", "0"] },
  { f: "mech.work", target: "W", in: { F: ["10", "force.N"], d: ["5", "length.m"], theta: ["45", "angle.deg"] }, out: ["energy.J", "35.355339059327376220"], sig: 20 },
  { f: "mech.work", target: "W", in: { F: ["10", "force.N"], d: ["5", "length.m"], theta: ["1.0471975511965976313", "angle.rad"] }, out: ["energy.J", "25"], sig: 15 },
  { f: "mech.work", target: "F", in: { W: ["10", "energy.J"], d: ["5", "length.m"], theta: ["90", "angle.deg"] }, error: "DIVISION_BY_ZERO" },
  { f: "mech.work", target: "W", in: { F: ["10", "force.N"], d: ["5", "length.m"], theta: ["200", "angle.deg"] }, error: "CONSTRAINT_RANGE" },
  { f: "mech.power", target: "P", in: { W: ["1000", "energy.J"], t: ["10", "time.s"] }, out: ["power.W", "100"] },
  { f: "mech.power", target: "P", in: { W: ["550", "energy.ftlbf"], t: ["1", "time.s"] }, out: ["power.hp", "1"] },
  { f: "mech.power", target: "t", in: { W: ["1000", "energy.J"], P: ["0", "power.W"] }, error: "DIVISION_BY_ZERO" },
  { f: "mech.power", target: "P", in: { W: ["1000", "energy.J"], t: ["0", "time.s"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "mech.torque", target: "T", in: { F: ["100", "force.N"], r: ["0.5", "length.m"] }, out: ["torque.Nm", "50"] },
  { f: "mech.torque", target: "T", in: { F: ["1", "force.lbf"], r: ["1", "length.ft"] }, out: ["torque.lbfft", "1"] },
  { f: "mech.torque", target: "F", in: { T: ["50", "torque.Nm"], r: ["0", "length.m"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "mech.rot_power", target: "P", in: { T: ["10", "torque.Nm"], n: ["100", "rotational_speed.rad_s"] }, out: ["power.W", "1000"] },
  { f: "mech.rot_power", target: "P", in: { T: ["100", "torque.Nm"], n: ["3000", "rotational_speed.rpm"] }, out: ["power.W", "31415.926535897932385"], sig: 20 },
  { f: "mech.rot_power", target: "T", in: { P: ["1000", "power.W"], n: ["0", "rotational_speed.rpm"] }, error: "DIVISION_BY_ZERO" },

  // ── Hidráulica
  { f: "hyd.pressure", target: "p", in: { F: ["1000", "force.N"], A: ["0.01", "area.m2"] }, out: ["pressure.bar", "1"] },
  { f: "hyd.pressure", target: "p", in: { F: ["1", "force.lbf"], A: ["1", "area.in2"] }, out: ["pressure.psi", "1"] },
  { f: "hyd.pressure", target: "p", in: { F: ["1000", "force.N"], A: ["0", "area.m2"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "hyd.cylinder_force", variant: "extend", target: "F", in: { p: ["100", "pressure.bar"], D: ["50", "length.mm"] }, out: ["force.N", "19634.954084936207740"], sig: 20 },
  { f: "hyd.cylinder_force", variant: "retract", target: "F", in: { p: ["100", "pressure.bar"], D: ["50", "length.mm"], d: ["28", "length.mm"] }, out: ["force.N", "13477.432483900212993"], sig: 20 },
  { f: "hyd.cylinder_force", variant: "extend", target: "D", in: { F: ["19634.954084936207740", "force.N"], p: ["100", "pressure.bar"] }, out: ["length.mm", "50"], sig: 18 },
  { f: "hyd.cylinder_force", variant: "retract", target: "F", in: { p: ["100", "pressure.bar"], D: ["50", "length.mm"], d: ["50", "length.mm"] }, error: "INNER_NOT_SMALLER" },
  { f: "hyd.cylinder_force", target: "F", in: { p: ["100", "pressure.bar"], D: ["50", "length.mm"] }, error: "VARIANT_REQUIRED" },
  { f: "hyd.flow", target: "Q", in: { A: ["0.01", "area.m2"], v: ["2", "speed.m_s"] }, out: ["flow_volume.m3_h", "72"] },
  { f: "hyd.flow", target: "v", in: { Q: ["60", "flow_volume.L_min"], A: ["1", "area.cm2"] }, out: ["speed.m_s", "10"] },
  { f: "hyd.flow", target: "v", in: { Q: ["60", "flow_volume.L_min"], A: ["0", "area.cm2"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "hyd.stroke_time", target: "t", in: { V: ["10", "volume.L"], Q: ["20", "flow_volume.L_min"] }, out: ["time.s", "30"] },
  { f: "hyd.stroke_time", target: "V", in: { t: ["1", "time.min"], Q: ["1", "flow_volume.gpm_us"] }, out: ["volume.gal_us", "1"] },
  { f: "hyd.stroke_time", target: "Q", in: { V: ["10", "volume.L"], t: ["0", "time.s"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "hyd.hydrostatic", target: "p", in: { rho: ["1000", "density.kg_m3"], h: ["10", "length.m"] }, out: ["pressure.Pa", "98066.5"] },
  { f: "hyd.hydrostatic", target: "h", in: { p: ["1", "pressure.bar"], rho: ["1000", "density.kg_m3"] }, out: ["length.m", "10.197162129779282426"], sig: 20 },
  { f: "hyd.hydrostatic", target: "rho", in: { p: ["1", "pressure.bar"], h: ["0", "length.m"] }, error: "DIVISION_BY_ZERO" },
  { f: "hyd.power", target: "P", in: { p: ["100", "pressure.bar"], Q: ["60", "flow_volume.L_min"] }, out: ["power.kW", "10"] },
  { f: "hyd.power", target: "Q", in: { P: ["10", "power.kW"], p: ["0", "pressure.bar"] }, error: "DIVISION_BY_ZERO" },
  { f: "hyd.power", target: "p", in: { P: ["10", "power.kW"], Q: ["60", "flow_volume.L_min"] }, out: ["pressure.bar", "100"] },

  // ── Eletricidade
  { f: "elec.ohm", target: "V", in: { I: ["2", "current.A"], R: ["6", "resistance.ohm"] }, out: ["voltage.V", "12"] },
  { f: "elec.ohm", target: "I", in: { V: ["5", "voltage.V"], R: ["1", "resistance.kohm"] }, out: ["current.mA", "5"] },
  { f: "elec.ohm", target: "R", in: { V: ["12", "voltage.V"], I: ["0", "current.A"] }, error: "DIVISION_BY_ZERO" },
  { f: "elec.ohm", target: "I", in: { V: ["12", "voltage.V"], R: ["0", "resistance.ohm"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "elec.power_dc", target: "P", in: { V: ["12", "voltage.V"], I: ["2", "current.A"] }, out: ["power.W", "24"] },
  { f: "elec.power_dc", target: "I", in: { P: ["24", "power.W"], R: ["6", "resistance.ohm"] }, out: ["current.A", "2"] },
  { f: "elec.power_dc", target: "V", in: { P: ["2", "power.W"], R: ["1", "resistance.ohm"] }, out: ["voltage.V", "1.41421356237309504880168872420969807856967188"], sig: 40 },
  { f: "elec.power_dc", target: "R", in: { V: ["12", "voltage.V"], P: ["24", "power.W"] }, out: ["resistance.ohm", "6"] },
  { f: "elec.power_dc", target: "V", in: { P: ["10", "power.W"], R: ["0", "resistance.ohm"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "elec.power_dc", target: "P", in: { V: ["12", "voltage.V"] }, error: "MISSING_INPUT" },
  { f: "elec.power_ac", variant: "single", target: "P", in: { V: ["230", "voltage.V"], I: ["10", "current.A"], cosphi: ["0.9", "ratio.one"] }, out: ["power.W", "2070"] },
  { f: "elec.power_ac", variant: "single", target: "P", in: { V: ["230", "voltage.V"], I: ["10", "current.A"], cosphi: ["90", "ratio.pct"] }, out: ["power.W", "2070"] },
  { f: "elec.power_ac", variant: "three", target: "P", in: { V: ["400", "voltage.V"], I: ["10", "current.A"], cosphi: ["0.85", "ratio.one"] }, out: ["power.W", "5888.9727457341827980"], sig: 20 },
  { f: "elec.power_ac", variant: "single", target: "cosphi", in: { P: ["2070", "power.W"], V: ["230", "voltage.V"], I: ["10", "current.A"] }, out: ["ratio.one", "0.9"] },
  { f: "elec.power_ac", variant: "single", target: "cosphi", in: { P: ["3000", "power.W"], V: ["230", "voltage.V"], I: ["10", "current.A"] }, error: "CONSTRAINT_RANGE" },
  { f: "elec.power_ac", variant: "single", target: "P", in: { V: ["230", "voltage.V"], I: ["10", "current.A"], cosphi: ["1.2", "ratio.one"] }, error: "CONSTRAINT_RANGE" },
  { f: "elec.energy", target: "E", in: { P: ["2", "power.kW"], t: ["3", "time.h"] }, out: ["energy.MJ", "21.6"] },
  { f: "elec.energy", target: "P", in: { E: ["1", "energy.kWh"], t: ["30", "time.min"] }, out: ["power.kW", "2"] },
  { f: "elec.energy", target: "t", in: { E: ["6", "energy.kWh"], P: ["0", "power.kW"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "elec.resistors", variant: "series", target: "Req", in: { R: [["100", "200", "300"], "resistance.ohm"] }, out: ["resistance.ohm", "600"] },
  { f: "elec.resistors", variant: "parallel", target: "Req", in: { R: [["100", "100"], "resistance.ohm"] }, out: ["resistance.ohm", "50"] },
  { f: "elec.resistors", variant: "parallel", target: "Req", in: { R: [["100", "200", "300"], "resistance.ohm"] }, out: ["resistance.ohm", "PARALLEL_600_11"] },
  { f: "elec.resistors", variant: "series", target: "Req", in: { R: [["100"], "resistance.ohm"] }, error: "LIST_TOO_SHORT" },
  { f: "elec.resistors", variant: "parallel", target: "Req", in: { R: [["100", "0"], "resistance.ohm"] }, error: "CONSTRAINT_POSITIVE" },

  // ── Termodinâmica
  { f: "thermo.sensible_heat", target: "Q", in: { m: ["1", "mass.kg"], c: ["4.1868", "specific_heat.kJ_kgK"], dT: ["10", "temperature_diff.K"] }, out: ["energy.J", "41868"] },
  { f: "thermo.sensible_heat", target: "Q", in: { m: ["1", "mass.kg"], c: ["1", "specific_heat.BTU_lbF"], dT: ["18", "temperature_diff.F"] }, out: ["energy.J", "41868"] },
  { f: "thermo.sensible_heat", target: "dT", in: { Q: ["-41868", "energy.J"], m: ["1", "mass.kg"], c: ["1", "specific_heat.kcal_kgK"] }, out: ["temperature_diff.K", "-10"] },
  { f: "thermo.sensible_heat", target: "m", in: { Q: ["1000", "energy.J"], c: ["1", "specific_heat.kJ_kgK"], dT: ["0", "temperature_diff.K"] }, error: "DIVISION_BY_ZERO" },
  { f: "thermo.sensible_heat", target: "Q", in: { m: ["0", "mass.kg"], c: ["1", "specific_heat.kJ_kgK"], dT: ["5", "temperature_diff.K"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "thermo.efficiency", target: "eta", in: { Pout: ["750", "power.W"], Pin: ["1000", "power.W"] }, out: ["ratio.pct", "75"] },
  { f: "thermo.efficiency", target: "Pin", in: { eta: ["80", "ratio.pct"], Pout: ["800", "power.W"] }, out: ["power.W", "1000"] },
  { f: "thermo.efficiency", target: "eta", in: { Pout: ["1200", "power.W"], Pin: ["1000", "power.W"] }, error: "CONSTRAINT_RANGE" },
  { f: "thermo.efficiency", target: "Pin", in: { eta: ["0", "ratio.pct"], Pout: ["800", "power.W"] }, error: "DIVISION_BY_ZERO" },
  { f: "thermo.linear_exp", target: "dL", in: { alpha: ["12", "expansion_coeff.um_mK"], L0: ["1", "length.m"], dT: ["100", "temperature_diff.K"] }, out: ["length.mm", "1.2"] },
  { f: "thermo.linear_exp", target: "dT", in: { dL: ["1.2", "length.mm"], alpha: ["12", "expansion_coeff.um_mK"], L0: ["1", "length.m"] }, out: ["temperature_diff.C", "100"] },
  { f: "thermo.linear_exp", target: "dL", in: { alpha: ["1", "expansion_coeff.per_F"], L0: ["1", "length.m"], dT: ["1", "temperature_diff.K"] }, out: ["length.m", "1.8"] },
  { f: "thermo.linear_exp", target: "L0", in: { dL: ["1", "length.mm"], alpha: ["0", "expansion_coeff.per_K"], dT: ["10", "temperature_diff.K"] }, error: "DIVISION_BY_ZERO" },
  { f: "thermo.volume_exp", target: "dV", in: { beta: ["0.00021", "expansion_coeff.per_K"], V0: ["1", "volume.m3"], dT: ["10", "temperature_diff.K"] }, out: ["volume.L", "2.1"] },
  { f: "thermo.volume_exp", target: "dV", in: { beta: ["0.00021", "expansion_coeff.per_K"], V0: ["1", "volume.m3"], dT: ["-10", "temperature_diff.K"] }, out: ["volume.L", "-2.1"] },
  { f: "thermo.volume_exp", target: "dV", in: { beta: ["0.00021", "expansion_coeff.per_K"], V0: ["0", "volume.m3"], dT: ["10", "temperature_diff.K"] }, error: "CONSTRAINT_POSITIVE" },

  // ── Movimento
  { f: "mot.speed", target: "v", in: { d: ["100", "length.km"], t: ["2", "time.h"] }, out: ["speed.km_h", "50"] },
  { f: "mot.speed", target: "t", in: { d: ["1", "length.nmi"], v: ["1", "speed.kt"] }, out: ["time.h", "1"] },
  { f: "mot.speed", target: "v", in: { d: ["100", "length.km"], t: ["0", "time.h"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "mot.accel", target: "a", in: { dv: ["100", "speed.km_h"], dt: ["10", "time.s"] }, out: ["acceleration.m_s2", "ACCEL_25_9"] },
  { f: "mot.accel", target: "a", in: { dv: ["-36", "speed.km_h"], dt: ["2", "time.s"] }, out: ["acceleration.m_s2", "-5"] },
  { f: "mot.accel", target: "a", in: { dv: ["10", "speed.m_s"], dt: ["0", "time.s"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "mot.uniform_accel", target: "d", in: { v0: ["0", "speed.m_s"], a: ["2", "acceleration.m_s2"], t: ["3", "time.s"] }, out: ["length.m", "9"] },
  { f: "mot.uniform_accel", target: "v", in: { v0: ["0", "speed.m_s"], a: ["2", "acceleration.m_s2"], t: ["3", "time.s"] }, out: ["speed.m_s", "6"] },
  { f: "mot.uniform_accel", target: "d", in: { v0: ["0", "speed.m_s"], v: ["6", "speed.m_s"], t: ["3", "time.s"] }, out: ["length.m", "9"] },
  { f: "mot.uniform_accel", target: "t", in: { v0: ["0", "speed.m_s"], v: ["6", "speed.m_s"], a: ["2", "acceleration.m_s2"] }, out: ["time.s", "3"] },
  { f: "mot.uniform_accel", target: "t", in: { v0: ["0", "speed.m_s"], v: ["6", "speed.m_s"], a: ["0", "acceleration.m_s2"] }, error: "DIVISION_BY_ZERO" },
  { f: "mot.uniform_accel", target: "t", in: { v0: ["6", "speed.m_s"], v: ["0", "speed.m_s"], a: ["2", "acceleration.m_s2"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "mot.angular", target: "omega", in: { n: ["60", "rotational_speed.rpm"] }, out: ["rotational_speed.rad_s", "6.2831853071795864769"], sig: 20 },
  { f: "mot.angular", target: "n", in: { omega: ["360", "rotational_speed.deg_s"] }, out: ["rotational_speed.rpm", "60"], sig: 40 },
  { f: "mot.angular", target: "omega", in: { n: ["-1", "rotational_speed.rpm"] }, error: "CONSTRAINT_NON_NEGATIVE" },
  { f: "mot.peripheral", target: "v", in: { omega: ["10", "rotational_speed.rad_s"], r: ["500", "length.mm"] }, out: ["speed.m_s", "5"] },
  { f: "mot.peripheral", target: "v", in: { omega: ["3000", "rotational_speed.rpm"], r: ["100", "length.mm"] }, out: ["speed.m_s", "31.415926535897932385"], sig: 20 },
  { f: "mot.peripheral", target: "r", in: { v: ["5", "speed.m_s"], omega: ["0", "rotational_speed.rpm"] }, error: "DIVISION_BY_ZERO" },

  // ── Geometria
  { f: "geo.area", variant: "rectangle", target: "A", in: { a: ["3", "length.m"], b: ["4", "length.m"] }, out: ["area.m2", "12"] },
  { f: "geo.area", variant: "rectangle", target: "P", in: { a: ["3", "length.m"], b: ["4", "length.m"] }, out: ["length.m", "14"] },
  { f: "geo.area", variant: "circle", target: "A", in: { D: ["2", "length.m"] }, out: ["area.m2", "3.1415926535897932385"], sig: 20 },
  { f: "geo.area", variant: "circle", target: "D", in: { A: ["3.14159265358979323846264338327950288419716939937510", "area.m2"] }, out: ["length.m", "2"], sig: 40 },
  { f: "geo.area", variant: "triangle_bh", target: "A", in: { b: ["6", "length.m"], h: ["4", "length.m"] }, out: ["area.m2", "12"] },
  { f: "geo.area", variant: "triangle_sides", target: "A", in: { a: ["3", "length.m"], b: ["4", "length.m"], c: ["5", "length.m"] }, out: ["area.m2", "6"] },
  { f: "geo.area", variant: "triangle_sides", target: "P", in: { a: ["3", "length.m"], b: ["4", "length.m"], c: ["5", "length.m"] }, out: ["length.m", "12"] },
  { f: "geo.area", variant: "triangle_sides", target: "A", in: { a: ["1", "length.m"], b: ["1", "length.m"], c: ["3", "length.m"] }, error: "TRIANGLE_INEQUALITY" },
  { f: "geo.area", variant: "annulus", target: "A", in: { D: ["10", "length.m"], d: ["6", "length.m"] }, out: ["area.m2", "50.265482457436691815"], sig: 20 },
  { f: "geo.area", variant: "annulus", target: "A", in: { D: ["10", "length.m"], d: ["10", "length.m"] }, error: "INNER_NOT_SMALLER" },
  { f: "geo.volume", variant: "box", target: "V", in: { a: ["2", "length.m"], b: ["3", "length.m"], c: ["4", "length.m"] }, out: ["volume.m3", "24"] },
  { f: "geo.volume", variant: "box", target: "S", in: { a: ["2", "length.m"], b: ["3", "length.m"], c: ["4", "length.m"] }, out: ["area.m2", "52"] },
  { f: "geo.volume", variant: "box", target: "c", in: { V: ["24", "volume.m3"], a: ["2", "length.m"], b: ["3", "length.m"] }, out: ["length.m", "4"] },
  { f: "geo.volume", variant: "cylinder", target: "V", in: { D: ["2", "length.m"], h: ["3", "length.m"] }, out: ["volume.m3", "9.4247779607693797154"], sig: 20 },
  { f: "geo.volume", variant: "cylinder", target: "S", in: { D: ["2", "length.m"], h: ["3", "length.m"] }, out: ["area.m2", "25.132741228718345908"], sig: 20 },
  { f: "geo.volume", variant: "sphere", target: "V", in: { D: ["2", "length.m"] }, out: ["volume.m3", "4.1887902047863909846"], sig: 20 },
  { f: "geo.volume", variant: "sphere", target: "S", in: { D: ["2", "length.m"] }, out: ["area.m2", "12.566370614359172954"], sig: 20 },
  { f: "geo.volume", variant: "cone", target: "V", in: { D: ["6", "length.m"], h: ["4", "length.m"] }, out: ["volume.m3", "37.699111843077518862"], sig: 20 },
  { f: "geo.volume", variant: "cone", target: "S", in: { D: ["6", "length.m"], h: ["4", "length.m"] }, out: ["area.m2", "75.398223686155037723"], sig: 20 },
  { f: "geo.volume", variant: "sphere", target: "V", in: { D: ["0", "length.m"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "geo.pythagoras", target: "c", in: { a: ["3", "length.m"], b: ["4", "length.m"] }, out: ["length.m", "5"] },
  { f: "geo.pythagoras", target: "a", in: { c: ["5", "length.m"], b: ["4", "length.m"] }, out: ["length.m", "3"] },
  { f: "geo.pythagoras", target: "c", in: { a: ["1", "length.m"], b: ["1", "length.m"] }, out: ["length.m", "1.41421356237309504880168872420969807856967188"], sig: 40 },
  { f: "geo.pythagoras", target: "a", in: { c: ["3", "length.m"], b: ["4", "length.m"] }, error: "NO_REAL_SOLUTION" },
  { f: "geo.pythagoras", target: "a", in: { c: ["4", "length.m"], b: ["4", "length.m"] }, error: "CONSTRAINT_POSITIVE" },

  // ── Aviação
  { f: "avi.dst", target: "d", in: { gs: ["120", "speed.kt"], t: ["30", "time.min"] }, out: ["length.nmi", "60"] },
  { f: "avi.dst", target: "gs", in: { d: ["60", "length.nmi"], t: ["0.5", "time.h"] }, out: ["speed.kt", "120"] },
  { f: "avi.dst", target: "t", in: { d: ["100", "length.nmi"], gs: ["0", "speed.kt"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "avi.climb_descent", target: "vs", in: { dh: ["3000", "length.ft"], t: ["6", "time.min"] }, out: ["speed.ft_min", "500"] },
  { f: "avi.climb_descent", target: "dist", in: { dh: ["3000", "length.ft"], vs: ["500", "speed.ft_min"], gs: ["120", "speed.kt"] }, out: ["length.nmi", "12"] },
  { f: "avi.climb_descent", target: "grad", in: { vs: ["500", "speed.ft_min"], gs: ["120", "speed.kt"] }, out: ["gradient.ft_nm", "250"] },
  { f: "avi.climb_descent", target: "grad", in: { dh: ["3000", "length.ft"], dist: ["12", "length.nmi"] }, out: ["gradient.ft_nm", "250"] },
  { f: "avi.climb_descent", target: "vs", in: { grad: ["250", "gradient.ft_nm"], gs: ["120", "speed.kt"] }, out: ["speed.ft_min", "500"] },
  { f: "avi.climb_descent", target: "t", in: { dh: ["3000", "length.ft"], vs: ["0", "speed.ft_min"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "avi.climb_descent", target: "dist", in: { dh: ["3000", "length.ft"] }, error: "MISSING_INPUT" },
  { f: "avi.mach", target: "a", in: { T: ["15", "temperature.C"] }, out: ["speed.m_s", "340.29398802608899455"], sig: 20 },
  { f: "avi.mach", target: "a", in: { T: ["15", "temperature.C"] }, out: ["speed.m_s", "340.294"], sig: 6 }, // ICAO Doc 7488: a₀
  { f: "avi.mach", target: "a", in: { T: ["-56.5", "temperature.C"] }, out: ["speed.m_s", "295.07"], sig: 5 }, // ICAO: tropopausa (tabela com 5 alg.)
  { f: "avi.mach", target: "M", in: { tas: ["480", "speed.kt"], T: ["-56.5", "temperature.C"] }, out: ["mach_number.M", "0.83686500558466473769"], sig: 20 },
  { f: "avi.mach", target: "T", in: { M: ["0.8", "mach_number.M"], tas: ["460", "speed.kt"] }, out: ["temperature.C", "-55.417768558427023771"], sig: 20 },
  { f: "avi.mach", target: "a", in: { T: ["-300", "temperature.C"] }, error: "BELOW_ABSOLUTE_ZERO" },
  { f: "avi.mach", target: "M", in: { tas: ["480", "speed.kt"], T: ["-273.15", "temperature.C"] }, error: "CONSTRAINT_POSITIVE" },

  // ── Dia a dia
  { f: "day.percent", target: "R", in: { p: ["15", "ratio.pct"], B: ["80", "number.one"] }, out: ["number.one", "12"] },
  { f: "day.percent", target: "p", in: { R: ["12", "number.one"], B: ["80", "number.one"] }, out: ["ratio.pct", "15"] },
  { f: "day.percent", target: "B", in: { R: ["12", "number.one"], p: ["15", "ratio.pct"] }, out: ["number.one", "80"] },
  { f: "day.percent", target: "p", in: { R: ["12", "number.one"], B: ["0", "number.one"] }, error: "DIVISION_BY_ZERO" },
  { f: "day.change", target: "d", in: { V1: ["10", "number.one"], V2: ["12", "number.one"] }, out: ["ratio.pct", "20"] },
  { f: "day.change", target: "V2", in: { V1: ["100", "number.one"], d: ["-25", "ratio.pct"] }, out: ["number.one", "75"] },
  { f: "day.change", target: "V1", in: { V2: ["50", "number.one"], d: ["-100", "ratio.pct"] }, error: "DIVISION_BY_ZERO" },
  { f: "day.change", target: "d", in: { V1: ["0", "number.one"], V2: ["12", "number.one"] }, error: "CONSTRAINT_POSITIVE" },
  { f: "day.adjust", variant: "increase", target: "Vf", in: { V0: ["100", "number.one"], p: ["23", "ratio.pct"] }, out: ["number.one", "123"] },
  { f: "day.adjust", variant: "increase", target: "V0", in: { Vf: ["123", "number.one"], p: ["23", "ratio.pct"] }, out: ["number.one", "100"] },
  { f: "day.adjust", variant: "decrease", target: "Vf", in: { V0: ["123", "number.one"], p: ["23", "ratio.pct"] }, out: ["number.one", "94.71"] },
  { f: "day.adjust", variant: "decrease", target: "p", in: { V0: ["123", "number.one"], Vf: ["94.71", "number.one"] }, out: ["ratio.pct", "23"] },
  { f: "day.adjust", variant: "increase", target: "p", in: { V0: ["100", "number.one"], Vf: ["90", "number.one"] }, error: "CONSTRAINT_NON_NEGATIVE" },
  { f: "day.adjust", variant: "decrease", target: "V0", in: { Vf: ["50", "number.one"], p: ["100", "ratio.pct"] }, error: "DIVISION_BY_ZERO" },
  { f: "day.adjust", variant: "increase", target: "Vf", in: { V0: ["100", "number.one"], p: ["-5", "ratio.pct"] }, error: "CONSTRAINT_NON_NEGATIVE" },
  { f: "day.margin", target: "m", in: { C: ["80", "number.one"], P: ["100", "number.one"] }, out: ["ratio.pct", "20"] },
  { f: "day.margin", target: "k", in: { C: ["80", "number.one"], P: ["100", "number.one"] }, out: ["ratio.pct", "25"] },
  { f: "day.margin", target: "m", in: { k: ["25", "ratio.pct"] }, out: ["ratio.pct", "20"] },
  { f: "day.margin", target: "P", in: { C: ["80", "number.one"], m: ["20", "ratio.pct"] }, out: ["number.one", "100"] },
  { f: "day.margin", target: "C", in: { P: ["100", "number.one"], k: ["25", "ratio.pct"] }, out: ["number.one", "80"] },
  { f: "day.margin", target: "P", in: { C: ["80", "number.one"], m: ["100", "ratio.pct"] }, error: "DIVISION_BY_ZERO" },
  { f: "day.margin", target: "P", in: { C: ["80", "number.one"], m: ["120", "ratio.pct"] }, error: "CONSTRAINT_RANGE" },
  { f: "day.rule3", variant: "direct", target: "x", in: { a: ["3", "number.one"], b: ["12", "number.one"], c: ["7", "number.one"] }, out: ["number.one", "28"] },
  { f: "day.rule3", variant: "inverse", target: "x", in: { a: ["4", "number.one"], b: ["6", "number.one"], c: ["8", "number.one"] }, out: ["number.one", "3"] },
  { f: "day.rule3", variant: "direct", target: "a", in: { b: ["12", "number.one"], c: ["7", "number.one"], x: ["0", "number.one"] }, error: "DIVISION_BY_ZERO" },
  { f: "day.rule3", target: "x", in: { a: ["3", "number.one"], b: ["12", "number.one"], c: ["7", "number.one"] }, error: "VARIANT_REQUIRED" },
];

const SPECIAL: Record<string, Rational> = {
  PARALLEL_600_11: Rational.of(600, 11),
  ACCEL_25_9: Rational.of(250, 90),
};

function toInputs(i: In): Record<string, FormulaInput> {
  return Object.fromEntries(
    Object.entries(i).map(([k, [val, unit]]) => [k, { value: Array.isArray(val) ? val.map(R) : R(val), unit }]),
  );
}

for (const c of CASES) {
  const label = `${c.f}${c.variant ? `/${c.variant}` : ""} → ${c.target} ${JSON.stringify(Object.fromEntries(Object.entries(c.in).map(([k, [v, u]]) => [k, `${v} ${u.split(".")[1]}`])))}`;
  test(label, () => {
    const r = solve({ formula: c.f, ...(c.variant ? { variant: c.variant } : {}), target: c.target, inputs: toInputs(c.in) });
    if (c.error) {
      assert.equal(r.ok, false, `esperado erro ${c.error}`);
      if (!r.ok) assert.equal(r.error.code, c.error);
      return;
    }
    if (!r.ok) assert.fail(`erro inesperado ${r.error.code} ${JSON.stringify(r.error.params)}`);
    assert.ok(c.out);
    const conv = resultIn(r.value, c.out[0]);
    assert.ok(conv.ok);
    if (!conv.ok) return;
    const expected = SPECIAL[c.out[1]] ?? R(c.out[1]);
    if (c.sig) {
      assertRationalEq(roundToSignificant(conv.value.value, c.sig), roundToSignificant(expected, c.sig));
    } else {
      assert.equal(conv.value.exact, true, "resultado deve ser exato");
      assertRationalEq(conv.value.value, expected);
    }
  });
}

test("cobertura dos casos: ≥3 por ficha, incluindo pelo menos um erro", () => {
  for (const f of listFormulas()) {
    const mine = CASES.filter((c) => c.f === f.id);
    assert.ok(mine.length >= 3, `${f.id}: ${mine.length} casos`);
    assert.ok(mine.some((c) => c.error), `${f.id}: falta caso de erro`);
    assert.ok(mine.some((c) => !c.error), `${f.id}: falta caso normal`);
  }
});
