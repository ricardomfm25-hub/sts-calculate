import { POS, productSolvers, req, s, t, v } from "../build.js";
import { FormulaError, n, sqrt, type Q } from "../../mathx.js";
import type { FormulaDef } from "../types.js";

const ohm: FormulaDef = {
  id: "elec.ohm",
  category: "electricity",
  name: t("Lei de Ohm", "Ohm's law"),
  aliases: ["ohm", "tensao corrente resistencia", "v=ri"],
  display: "V = I · R",
  variables: [
    v("V", "V", t("tensão", "voltage"), "voltage", "voltage.V"),
    v("I", "I", t("corrente", "current"), "current", "current.A"),
    v("R", "R", t("resistência", "resistance"), "resistance", "resistance.ohm", POS),
  ],
  solvers: productSolvers("V", "I", "R", { z: "V", x: "I", y: "R" }),
  checks: [{ terms: [{ V: 1 }, { I: 1, R: 1 }] }],
};

const powerDc: FormulaDef = {
  id: "elec.power_dc",
  category: "electricity",
  name: t("Potência DC", "DC power"),
  aliases: ["potencia eletrica", "electric power", "watts", "joule"],
  display: "P = V · I = I² · R = V² / R",
  variables: [
    v("P", "P", t("potência", "power"), "power", "power.W", POS),
    v("V", "V", t("tensão", "voltage"), "voltage", "voltage.V", POS),
    v("I", "I", t("corrente", "current"), "current", "current.A", POS),
    v("R", "R", t("resistência", "resistance"), "resistance", "resistance.ohm", POS),
  ],
  solvers: [
    s("P", ["V", "I"], "P = V · I", (x) => req(x, "V").mul(req(x, "I"))),
    s("P", ["I", "R"], "P = I² · R", (x) => req(x, "I").sq().mul(req(x, "R"))),
    s("P", ["V", "R"], "P = V² / R", (x) => req(x, "V").sq().div(req(x, "R"))),
    s("V", ["P", "I"], "V = P / I", (x) => req(x, "P").div(req(x, "I"))),
    s("V", ["I", "R"], "V = I · R", (x) => req(x, "I").mul(req(x, "R"))),
    s("V", ["P", "R"], "V = √(P · R)", (x) => sqrt(req(x, "P").mul(req(x, "R")))),
    s("I", ["P", "V"], "I = P / V", (x) => req(x, "P").div(req(x, "V"))),
    s("I", ["V", "R"], "I = V / R", (x) => req(x, "V").div(req(x, "R"))),
    s("I", ["P", "R"], "I = √(P / R)", (x) => sqrt(req(x, "P").div(req(x, "R")))),
    s("R", ["V", "I"], "R = V / I", (x) => req(x, "V").div(req(x, "I"))),
    s("R", ["P", "I"], "R = P / I²", (x) => req(x, "P").div(req(x, "I").sq())),
    s("R", ["V", "P"], "R = V² / P", (x) => req(x, "V").sq().div(req(x, "P"))),
  ],
  checks: [{ terms: [{ P: 1 }, { V: 1, I: 1 }, { I: 2, R: 1 }, { V: 2, R: -1 }] }],
  conditions: [t("Valores em módulo (positivos). Indique dois dados quaisquer.", "Magnitudes (positive). Enter any two values.")],
};

const SQRT3_NOTE = t("Trifásico: V é a tensão composta (entre fases).", "Three-phase: V is the line-to-line voltage.");
const kFactor = (variant: "single" | "three"): Q => (variant === "three" ? sqrt(n(3)) : n(1));

const acSolvers = (variant: "single" | "three") => {
  const kTxt = variant === "three" ? "√3 · " : "";
  return [
    s("P", ["V", "I", "cosphi"], `P = ${kTxt}V · I · cos φ`, (x) => kFactor(variant).mul(req(x, "V")).mul(req(x, "I")).mul(req(x, "cosphi")), variant),
    s("V", ["P", "I", "cosphi"], `V = P / (${kTxt}I · cos φ)`, (x) => req(x, "P").div(kFactor(variant).mul(req(x, "I")).mul(req(x, "cosphi"))), variant),
    s("I", ["P", "V", "cosphi"], `I = P / (${kTxt}V · cos φ)`, (x) => req(x, "P").div(kFactor(variant).mul(req(x, "V")).mul(req(x, "cosphi"))), variant),
    s("cosphi", ["P", "V", "I"], `cos φ = P / (${kTxt}V · I)`, (x) => req(x, "P").div(kFactor(variant).mul(req(x, "V")).mul(req(x, "I"))), variant),
  ];
};

const powerAc: FormulaDef = {
  id: "elec.power_ac",
  category: "electricity",
  name: t("Potência AC", "AC power"),
  aliases: ["trifasico", "monofasico", "three phase", "single phase", "fator de potencia", "power factor"],
  display: "P = k · V · I · cos φ",
  variables: [
    v("P", "P", t("potência ativa", "active power"), "power", "power.kW", POS),
    v("V", "V", t("tensão", "voltage"), "voltage", "voltage.V", POS),
    v("I", "I", t("corrente", "current"), "current", "current.A", POS),
    v("cosphi", "cos φ", t("fator de potência", "power factor"), "ratio", "ratio.one", { positive: true, max: "1" }),
  ],
  variants: [
    { id: "single", name: t("Monofásico", "Single-phase"), display: "P = V · I · cos φ", variables: ["P", "V", "I", "cosphi"] },
    { id: "three", name: t("Trifásico", "Three-phase"), display: "P = √3 · V · I · cos φ", variables: ["P", "V", "I", "cosphi"] },
  ],
  solvers: [...acSolvers("single"), ...acSolvers("three")],
  checks: [{ terms: [{ P: 1 }, { V: 1, I: 1, cosphi: 1 }] }],
  conditions: [SQRT3_NOTE, t("Sistema equilibrado, regime sinusoidal.", "Balanced system, sinusoidal steady state.")],
};

const energy: FormulaDef = {
  id: "elec.energy",
  category: "electricity",
  name: t("Energia elétrica", "Electrical energy"),
  aliases: ["consumo", "kwh", "consumption"],
  display: "E = P · t",
  variables: [
    v("E", "E", t("energia", "energy"), "energy", "energy.kWh", { nonNegative: true }),
    v("P", "P", t("potência", "power"), "power", "power.kW", POS),
    v("t", "t", t("tempo", "time"), "time", "time.h", POS),
  ],
  solvers: productSolvers("E", "P", "t", { z: "E", x: "P", y: "t" }),
  checks: [{ terms: [{ E: 1 }, { P: 1, t: 1 }] }],
  conditions: [t("Potência constante durante o tempo indicado.", "Constant power over the given time.")],
};

function sumList(list: readonly Q[] | undefined): Q {
  if (!list) throw new FormulaError("LIST_TOO_SHORT", { variable: "R", min: "2" });
  return list.reduce((acc, r) => acc.add(r), n(0));
}

const resistors: FormulaDef = {
  id: "elec.resistors",
  category: "electricity",
  name: t("Resistências série / paralelo", "Resistors series / parallel"),
  aliases: ["associacao", "equivalente", "equivalent resistance"],
  display: "Série: ΣR · Paralelo: 1 / Σ(1/R)",
  variables: [
    v("Req", "R_eq", t("resistência equivalente", "equivalent resistance"), "resistance", "resistance.ohm", POS),
    v("R", "R", t("resistências", "resistors"), "resistance", "resistance.ohm", POS, { list: true }),
  ],
  variants: [
    { id: "series", name: t("Série", "Series"), display: "R_eq = R₁ + R₂ + …", variables: ["Req", "R"] },
    { id: "parallel", name: t("Paralelo", "Parallel"), display: "1/R_eq = 1/R₁ + 1/R₂ + …", variables: ["Req", "R"] },
  ],
  solvers: [
    s("Req", ["R"], "R_eq = ΣR", (_, l) => sumList(l["R"]), "series"),
    s("Req", ["R"], "R_eq = 1 / Σ(1/R)", (_, l) => n(1).div(sumList(l["R"]?.map((r) => n(1).div(r)))), "parallel"),
  ],
  checks: [{ terms: [{ Req: 1 }, { R: 1 }] }],
};

export const ELECTRICITY: readonly FormulaDef[] = [ohm, powerDc, powerAc, energy, resistors];
