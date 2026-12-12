import { k } from "../constants.js";
import { NONNEG, POS, productSolvers, quotientSolvers, req, s, t, v } from "../build.js";
import { cosDeg } from "../../mathx.js";
import type { FormulaDef } from "../types.js";

const force: FormulaDef = {
  id: "mech.force",
  category: "mechanics",
  name: t("Força", "Force"),
  aliases: ["newton", "segunda lei", "second law", "f=ma"],
  display: "F = m · a",
  variables: [
    v("F", "F", t("força", "force"), "force", "force.N"),
    v("m", "m", t("massa", "mass"), "mass", "mass.kg", POS),
    v("a", "a", t("aceleração", "acceleration"), "acceleration", "acceleration.m_s2"),
  ],
  solvers: productSolvers("F", "m", "a", { z: "F", x: "m", y: "a" }),
  checks: [{ terms: [{ F: 1 }, { m: 1, a: 1 }] }],
};

const weight: FormulaDef = {
  id: "mech.weight",
  category: "mechanics",
  name: t("Peso", "Weight"),
  aliases: ["gravidade", "gravity"],
  display: "W = m · gₙ",
  variables: [
    v("W", "W", t("peso", "weight"), "force", "force.N", POS),
    v("m", "m", t("massa", "mass"), "mass", "mass.kg", POS),
  ],
  solvers: [
    s("W", ["m"], "W = m · gₙ", (x) => req(x, "m").mul(k("g_n"))),
    s("m", ["W"], "m = W / gₙ", (x) => req(x, "W").div(k("g_n"))),
  ],
  checks: [{ terms: [{ W: 1 }, { m: 1, g_n: 1 }] }],
  constants: ["g_n"],
  conditions: [t("Usa a gravidade normal gₙ = 9,806 65 m/s² (não a gravidade local).", "Uses standard gravity gₙ = 9.806 65 m/s² (not local gravity).")],
};

const theta = v("theta", "θ", t("ângulo entre força e deslocamento", "angle between force and displacement"), "angle", "angle.deg", { min: "0", max: "180" });

const work: FormulaDef = {
  id: "mech.work",
  category: "mechanics",
  name: t("Trabalho", "Work"),
  aliases: ["energia mecanica", "mechanical work"],
  display: "W = F · d · cos θ",
  variables: [
    v("W", "W", t("trabalho", "work"), "energy", "energy.J"),
    v("F", "F", t("força", "force"), "force", "force.N", NONNEG),
    v("d", "d", t("deslocamento", "displacement"), "length", "length.m", NONNEG),
    theta,
  ],
  solvers: [
    s("W", ["F", "d", "theta"], "W = F · d · cos θ", (x) => req(x, "F").mul(req(x, "d")).mul(cosDeg(req(x, "theta")))),
    s("F", ["W", "d", "theta"], "F = W / (d · cos θ)", (x) => req(x, "W").div(req(x, "d").mul(cosDeg(req(x, "theta"))))),
    s("d", ["W", "F", "theta"], "d = W / (F · cos θ)", (x) => req(x, "W").div(req(x, "F").mul(cosDeg(req(x, "theta"))))),
  ],
  checks: [
    { terms: [{ W: 1 }, { F: 1, d: 1 }] },
    { terms: [{ theta: 1 }, {}] }, // argumento do cosseno: adimensional
  ],
  conditions: [t("θ = 0° quando a força tem a direção do movimento.", "θ = 0° when the force is in the direction of motion.")],
};

const power: FormulaDef = {
  id: "mech.power",
  category: "mechanics",
  name: t("Potência", "Power"),
  aliases: ["potencia mecanica", "mechanical power"],
  display: "P = W / t",
  variables: [
    v("P", "P", t("potência", "power"), "power", "power.W"),
    v("W", "W", t("trabalho / energia", "work / energy"), "energy", "energy.J"),
    v("t", "t", t("tempo", "time"), "time", "time.s", POS),
  ],
  solvers: quotientSolvers("P", "W", "t", { z: "P", x: "W", y: "t" }),
  checks: [{ terms: [{ P: 1 }, { W: 1, t: -1 }] }],
};

const torque: FormulaDef = {
  id: "mech.torque",
  category: "mechanics",
  name: t("Binário", "Torque"),
  aliases: ["torque", "momento", "aperto", "moment"],
  display: "T = F · r",
  variables: [
    v("T", "T", t("binário", "torque"), "torque", "torque.Nm"),
    v("F", "F", t("força perpendicular ao braço", "force perpendicular to the arm"), "force", "force.N"),
    v("r", "r", t("braço", "lever arm"), "length", "length.m", POS),
  ],
  solvers: productSolvers("T", "F", "r", { z: "T", x: "F", y: "r" }),
  checks: [{ terms: [{ T: 1 }, { F: 1, r: 1 }] }],
  conditions: [t("A força tem de ser perpendicular ao braço.", "The force must be perpendicular to the arm.")],
};

const rotPower: FormulaDef = {
  id: "mech.rot_power",
  category: "mechanics",
  name: t("Potência rotacional", "Rotational power"),
  aliases: ["potencia motor", "shaft power", "rpm binario"],
  display: "P = T · ω   (ω = 2π · n / 60)",
  variables: [
    v("P", "P", t("potência", "power"), "power", "power.kW"),
    v("T", "T", t("binário", "torque"), "torque", "torque.Nm"),
    v("n", "n", t("velocidade de rotação", "rotational speed"), "rotational_speed", "rotational_speed.rpm"),
  ],
  solvers: productSolvers("P", "T", "n", { z: "P", x: "T", y: "ω" }),
  checks: [{ terms: [{ P: 1 }, { T: 1, n: 1 }] }],
};

export const MECHANICS: readonly FormulaDef[] = [force, weight, work, power, torque, rotPower];
