import { NONNEG, POS, req, s, t, v } from "../build.js";
import type { FormulaDef } from "../types.js";

const DT_NOTE = t("ΔT é uma diferença de temperatura (K ou Δ°C), não uma temperatura. Negativa = arrefecimento.", "ΔT is a temperature difference (K or Δ°C), not a temperature. Negative = cooling.");

const sensibleHeat: FormulaDef = {
  id: "thermo.sensible_heat",
  category: "thermodynamics",
  name: t("Calor sensível", "Sensible heat"),
  aliases: ["aquecimento", "arrefecimento", "heating", "cooling", "q=mcdt", "energia termica"],
  display: "Q = m · c · ΔT",
  variables: [
    v("Q", "Q", t("calor", "heat"), "energy", "energy.kJ"),
    v("m", "m", t("massa", "mass"), "mass", "mass.kg", POS),
    v("c", "c", t("calor específico", "specific heat"), "specific_heat", "specific_heat.kJ_kgK", POS),
    v("dT", "ΔT", t("variação de temperatura", "temperature change"), "temperature_diff", "temperature_diff.K"),
  ],
  solvers: [
    s("Q", ["m", "c", "dT"], "Q = m · c · ΔT", (x) => req(x, "m").mul(req(x, "c")).mul(req(x, "dT"))),
    s("m", ["Q", "c", "dT"], "m = Q / (c · ΔT)", (x) => req(x, "Q").div(req(x, "c").mul(req(x, "dT")))),
    s("c", ["Q", "m", "dT"], "c = Q / (m · ΔT)", (x) => req(x, "Q").div(req(x, "m").mul(req(x, "dT")))),
    s("dT", ["Q", "m", "c"], "ΔT = Q / (m · c)", (x) => req(x, "Q").div(req(x, "m").mul(req(x, "c")))),
  ],
  checks: [{ terms: [{ Q: 1 }, { m: 1, c: 1, dT: 1 }] }],
  conditions: [DT_NOTE, t("Sem mudança de fase; c constante no intervalo.", "No phase change; c constant over the range.")],
};

const efficiency: FormulaDef = {
  id: "thermo.efficiency",
  category: "thermodynamics",
  name: t("Rendimento", "Efficiency"),
  aliases: ["eficiencia", "perdas", "losses"],
  display: "η = P_útil / P_absorvida",
  variables: [
    v("eta", "η", t("rendimento", "efficiency"), "ratio", "ratio.pct", { nonNegative: true, max: "1" }),
    v("Pout", "P_útil", t("potência útil", "output power"), "power", "power.kW", NONNEG),
    v("Pin", "P_abs", t("potência absorvida", "input power"), "power", "power.kW", POS),
  ],
  solvers: [
    s("eta", ["Pout", "Pin"], "η = P_útil / P_abs", (x) => req(x, "Pout").div(req(x, "Pin"))),
    s("Pout", ["eta", "Pin"], "P_útil = η · P_abs", (x) => req(x, "eta").mul(req(x, "Pin"))),
    s("Pin", ["eta", "Pout"], "P_abs = P_útil / η", (x) => req(x, "Pout").div(req(x, "eta"))),
  ],
  checks: [{ terms: [{ eta: 1 }, { Pout: 1, Pin: -1 }] }],
  conditions: [t("O rendimento nunca pode exceder 100 %.", "Efficiency can never exceed 100 %.")],
};

const linearExp: FormulaDef = {
  id: "thermo.linear_exp",
  category: "thermodynamics",
  name: t("Dilatação linear", "Linear expansion"),
  aliases: ["dilatacao", "expansao termica", "thermal expansion", "alfa"],
  display: "ΔL = α · L₀ · ΔT",
  variables: [
    v("dL", "ΔL", t("variação de comprimento", "change in length"), "length", "length.mm"),
    v("alpha", "α", t("coeficiente de dilatação linear", "linear expansion coefficient"), "expansion_coeff", "expansion_coeff.um_mK"),
    v("L0", "L₀", t("comprimento inicial", "initial length"), "length", "length.m", POS),
    v("dT", "ΔT", t("variação de temperatura", "temperature change"), "temperature_diff", "temperature_diff.K"),
  ],
  solvers: [
    s("dL", ["alpha", "L0", "dT"], "ΔL = α · L₀ · ΔT", (x) => req(x, "alpha").mul(req(x, "L0")).mul(req(x, "dT"))),
    s("alpha", ["dL", "L0", "dT"], "α = ΔL / (L₀ · ΔT)", (x) => req(x, "dL").div(req(x, "L0").mul(req(x, "dT")))),
    s("L0", ["dL", "alpha", "dT"], "L₀ = ΔL / (α · ΔT)", (x) => req(x, "dL").div(req(x, "alpha").mul(req(x, "dT")))),
    s("dT", ["dL", "alpha", "L0"], "ΔT = ΔL / (α · L₀)", (x) => req(x, "dL").div(req(x, "alpha").mul(req(x, "L0")))),
  ],
  checks: [{ terms: [{ dL: 1 }, { alpha: 1, L0: 1, dT: 1 }] }],
  conditions: [DT_NOTE, t("α constante no intervalo de temperatura.", "α constant over the temperature range.")],
};

const volumeExp: FormulaDef = {
  id: "thermo.volume_exp",
  category: "thermodynamics",
  name: t("Dilatação volumétrica", "Volumetric expansion"),
  aliases: ["dilatacao volume", "beta", "expansao liquido"],
  display: "ΔV = β · V₀ · ΔT",
  variables: [
    v("dV", "ΔV", t("variação de volume", "change in volume"), "volume", "volume.L"),
    v("beta", "β", t("coeficiente de dilatação volumétrica", "volumetric expansion coefficient"), "expansion_coeff", "expansion_coeff.per_K"),
    v("V0", "V₀", t("volume inicial", "initial volume"), "volume", "volume.L", POS),
    v("dT", "ΔT", t("variação de temperatura", "temperature change"), "temperature_diff", "temperature_diff.K"),
  ],
  solvers: [
    s("dV", ["beta", "V0", "dT"], "ΔV = β · V₀ · ΔT", (x) => req(x, "beta").mul(req(x, "V0")).mul(req(x, "dT"))),
    s("beta", ["dV", "V0", "dT"], "β = ΔV / (V₀ · ΔT)", (x) => req(x, "dV").div(req(x, "V0").mul(req(x, "dT")))),
    s("V0", ["dV", "beta", "dT"], "V₀ = ΔV / (β · ΔT)", (x) => req(x, "dV").div(req(x, "beta").mul(req(x, "dT")))),
    s("dT", ["dV", "beta", "V0"], "ΔT = ΔV / (β · V₀)", (x) => req(x, "dV").div(req(x, "beta").mul(req(x, "V0")))),
  ],
  checks: [{ terms: [{ dV: 1 }, { beta: 1, V0: 1, dT: 1 }] }],
  conditions: [DT_NOTE, t("β constante no intervalo de temperatura.", "β constant over the temperature range.")],
};

export const THERMODYNAMICS: readonly FormulaDef[] = [sensibleHeat, efficiency, linearExp, volumeExp];
