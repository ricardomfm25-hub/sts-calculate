import { k } from "../constants.js";
import { NONNEG, POS, productSolvers, quotientSolvers, req, s, t, v } from "../build.js";
import { FormulaError, PI, n, sqrt, type Q } from "../../mathx.js";
import type { FormulaDef } from "../types.js";

const pressure: FormulaDef = {
  id: "hyd.pressure",
  category: "hydraulics",
  name: t("Pressão", "Pressure"),
  aliases: ["pressao", "forca area"],
  display: "p = F / A",
  variables: [
    v("p", "p", t("pressão", "pressure"), "pressure", "pressure.bar"),
    v("F", "F", t("força", "force"), "force", "force.N"),
    v("A", "A", t("área", "area"), "area", "area.cm2", POS),
  ],
  solvers: quotientSolvers("p", "F", "A", { z: "p", x: "F", y: "A" }),
  checks: [{ terms: [{ p: 1 }, { F: 1, A: -1 }] }],
  conditions: [t("Pressão relativa (diferença de pressão) gerada pela força.", "Gauge pressure (pressure difference) produced by the force.")],
};

/** Área útil do cilindro: avanço πD²/4; retorno π(D² − d²)/4. */
function cylArea(D: Q, d?: Q): Q {
  if (d && d.cmp(D) >= 0) throw new FormulaError("INNER_NOT_SMALLER", { inner: "d", outer: "D" });
  const D2 = D.sq();
  return PI.mul(d ? D2.sub(d.sq()) : D2).div(n(4));
}

const cylinderForce: FormulaDef = {
  id: "hyd.cylinder_force",
  category: "hydraulics",
  name: t("Força de cilindro", "Cylinder force"),
  aliases: ["cilindro hidraulico", "hydraulic cylinder", "macaco", "atuador"],
  display: "F = p · A",
  variables: [
    v("F", "F", t("força", "force"), "force", "force.kN", POS),
    v("p", "p", t("pressão relativa", "gauge pressure"), "pressure", "pressure.bar", POS),
    v("D", "D", t("diâmetro do êmbolo", "bore diameter"), "length", "length.mm", POS),
    v("d", "d", t("diâmetro da haste", "rod diameter"), "length", "length.mm", POS),
  ],
  variants: [
    { id: "extend", name: t("Avanço (lado do êmbolo)", "Extend (cap side)"), display: "F = p · π·D²/4", variables: ["F", "p", "D"] },
    { id: "retract", name: t("Retorno (lado da haste)", "Retract (rod side)"), display: "F = p · π·(D² − d²)/4", variables: ["F", "p", "D", "d"] },
  ],
  solvers: [
    s("F", ["p", "D"], "F = p · π·D²/4", (x) => req(x, "p").mul(cylArea(req(x, "D"))), "extend"),
    s("p", ["F", "D"], "p = F / (π·D²/4)", (x) => req(x, "F").div(cylArea(req(x, "D"))), "extend"),
    s("D", ["F", "p"], "D = √(4F / (π·p))", (x) => sqrt(n(4).mul(req(x, "F")).div(PI.mul(req(x, "p")))), "extend"),
    s("F", ["p", "D", "d"], "F = p · π·(D² − d²)/4", (x) => req(x, "p").mul(cylArea(req(x, "D"), req(x, "d"))), "retract"),
    s("p", ["F", "D", "d"], "p = F / (π·(D² − d²)/4)", (x) => req(x, "F").div(cylArea(req(x, "D"), req(x, "d"))), "retract"),
    s("D", ["F", "p", "d"], "D = √(4F / (π·p) + d²)", (x) => sqrt(n(4).mul(req(x, "F")).div(PI.mul(req(x, "p"))).add(req(x, "d").sq())), "retract"),
  ],
  checks: [
    { variant: "extend", terms: [{ F: 1 }, { p: 1, D: 2 }] },
    { variant: "retract", terms: [{ F: 1 }, { p: 1, D: 2 }, { p: 1, d: 2 }] },
  ],
  conditions: [
    t("Força teórica: não inclui atrito nem rendimento do cilindro.", "Theoretical force: excludes friction and cylinder efficiency."),
    t("Pressão relativa (manométrica).", "Gauge pressure."),
  ],
};

const flow: FormulaDef = {
  id: "hyd.flow",
  category: "hydraulics",
  name: t("Caudal", "Flow rate"),
  aliases: ["caudal", "vazao", "velocidade escoamento", "flow velocity"],
  display: "Q = A · v",
  variables: [
    v("Q", "Q", t("caudal", "flow rate"), "flow_volume", "flow_volume.L_min"),
    v("A", "A", t("área da secção", "cross-section area"), "area", "area.cm2", POS),
    v("v", "v", t("velocidade média", "mean velocity"), "speed", "speed.m_s"),
  ],
  solvers: productSolvers("Q", "A", "v", { z: "Q", x: "A", y: "v" }),
  checks: [{ terms: [{ Q: 1 }, { A: 1, v: 1 }] }],
};

const strokeTime: FormulaDef = {
  id: "hyd.stroke_time",
  category: "hydraulics",
  name: t("Tempo de curso", "Stroke time"),
  aliases: ["enchimento", "fill time", "tempo enchimento"],
  display: "t = V / Q",
  variables: [
    v("t", "t", t("tempo", "time"), "time", "time.s", POS),
    v("V", "V", t("volume", "volume"), "volume", "volume.L", POS),
    v("Q", "Q", t("caudal", "flow rate"), "flow_volume", "flow_volume.L_min", POS),
  ],
  solvers: quotientSolvers("t", "V", "Q", { z: "t", x: "V", y: "Q" }),
  checks: [{ terms: [{ t: 1 }, { V: 1, Q: -1 }] }],
};

const hydrostatic: FormulaDef = {
  id: "hyd.hydrostatic",
  category: "hydraulics",
  name: t("Pressão hidrostática", "Hydrostatic pressure"),
  aliases: ["coluna de liquido", "liquid column", "profundidade", "depth"],
  display: "p = ρ · gₙ · h",
  variables: [
    v("p", "p", t("pressão relativa", "gauge pressure"), "pressure", "pressure.bar", NONNEG),
    v("rho", "ρ", t("massa volúmica do líquido", "liquid density"), "density", "density.kg_m3", POS),
    v("h", "h", t("altura da coluna", "column height"), "length", "length.m", NONNEG),
  ],
  solvers: [
    s("p", ["rho", "h"], "p = ρ · gₙ · h", (x) => req(x, "rho").mul(k("g_n")).mul(req(x, "h"))),
    s("rho", ["p", "h"], "ρ = p / (gₙ · h)", (x) => req(x, "p").div(k("g_n").mul(req(x, "h")))),
    s("h", ["p", "rho"], "h = p / (ρ · gₙ)", (x) => req(x, "p").div(req(x, "rho").mul(k("g_n")))),
  ],
  checks: [{ terms: [{ p: 1 }, { rho: 1, g_n: 1, h: 1 }] }],
  constants: ["g_n"],
  conditions: [
    t("Líquido em repouso, massa volúmica constante.", "Liquid at rest, constant density."),
    t("Usa gₙ; o resultado é pressão relativa (somar a atmosférica para absoluta).", "Uses gₙ; result is gauge pressure (add atmospheric for absolute)."),
  ],
};

const hydPower: FormulaDef = {
  id: "hyd.power",
  category: "hydraulics",
  name: t("Potência hidráulica", "Hydraulic power"),
  aliases: ["potencia bomba", "pump power"],
  display: "P = p · Q",
  variables: [
    v("P", "P", t("potência hidráulica", "hydraulic power"), "power", "power.kW"),
    v("p", "p", t("pressão (diferencial)", "pressure (differential)"), "pressure", "pressure.bar"),
    v("Q", "Q", t("caudal", "flow rate"), "flow_volume", "flow_volume.L_min"),
  ],
  solvers: productSolvers("P", "p", "Q", { z: "P", x: "p", y: "Q" }),
  checks: [{ terms: [{ P: 1 }, { p: 1, Q: 1 }] }],
  conditions: [t("Potência hidráulica útil; a potência do motor é P / η.", "Useful hydraulic power; motor power is P / η.")],
};

export const HYDRAULICS: readonly FormulaDef[] = [pressure, cylinderForce, flow, strokeTime, hydrostatic, hydPower];
