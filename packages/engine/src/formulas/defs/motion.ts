import { NONNEG, POS, productSolvers, quotientSolvers, req, s, t, v } from "../build.js";
import { n } from "../../mathx.js";
import type { FormulaDef } from "../types.js";

const speed: FormulaDef = {
  id: "mot.speed",
  category: "motion",
  name: t("Velocidade média", "Average speed"),
  aliases: ["velocidade", "distancia tempo", "speed distance time"],
  display: "v = d / t",
  variables: [
    v("v", "v", t("velocidade", "speed"), "speed", "speed.km_h"),
    v("d", "d", t("distância", "distance"), "length", "length.km"),
    v("t", "t", t("tempo", "time"), "time", "time.h", POS),
  ],
  solvers: quotientSolvers("v", "d", "t", { z: "v", x: "d", y: "t" }),
  checks: [{ terms: [{ v: 1 }, { d: 1, t: -1 }] }],
};

const accel: FormulaDef = {
  id: "mot.accel",
  category: "motion",
  name: t("Aceleração", "Acceleration"),
  aliases: ["travagem", "braking", "desaceleracao", "deceleration"],
  display: "a = Δv / Δt",
  variables: [
    v("a", "a", t("aceleração", "acceleration"), "acceleration", "acceleration.m_s2"),
    v("dv", "Δv", t("variação de velocidade", "change in speed"), "speed", "speed.km_h"),
    v("dt", "Δt", t("intervalo de tempo", "time interval"), "time", "time.s", POS),
  ],
  solvers: quotientSolvers("a", "dv", "dt", { z: "a", x: "Δv", y: "Δt" }),
  checks: [{ terms: [{ a: 1 }, { dv: 1, dt: -1 }] }],
  conditions: [t("Aceleração média. Negativa = desaceleração.", "Average acceleration. Negative = deceleration.")],
};

const uniformAccel: FormulaDef = {
  id: "mot.uniform_accel",
  category: "motion",
  name: t("Movimento uniformemente acelerado", "Uniformly accelerated motion"),
  aliases: ["mrua", "suvat", "distancia travagem", "braking distance"],
  display: "d = v₀·t + ½·a·t²  ·  v = v₀ + a·t",
  variables: [
    v("d", "d", t("distância", "distance"), "length", "length.m"),
    v("v", "v", t("velocidade final", "final speed"), "speed", "speed.m_s"),
    v("v0", "v₀", t("velocidade inicial", "initial speed"), "speed", "speed.m_s"),
    v("a", "a", t("aceleração", "acceleration"), "acceleration", "acceleration.m_s2"),
    v("t", "t", t("tempo", "time"), "time", "time.s", POS),
  ],
  solvers: [
    s("d", ["v0", "a", "t"], "d = v₀·t + ½·a·t²", (x) => req(x, "v0").mul(req(x, "t")).add(n("0.5").mul(req(x, "a")).mul(req(x, "t").sq()))),
    s("d", ["v0", "v", "t"], "d = (v₀ + v)/2 · t", (x) => req(x, "v0").add(req(x, "v")).div(n(2)).mul(req(x, "t"))),
    s("v", ["v0", "a", "t"], "v = v₀ + a·t", (x) => req(x, "v0").add(req(x, "a").mul(req(x, "t")))),
    s("v0", ["v", "a", "t"], "v₀ = v − a·t", (x) => req(x, "v").sub(req(x, "a").mul(req(x, "t")))),
    s("a", ["v0", "v", "t"], "a = (v − v₀) / t", (x) => req(x, "v").sub(req(x, "v0")).div(req(x, "t"))),
    s("t", ["v0", "v", "a"], "t = (v − v₀) / a", (x) => req(x, "v").sub(req(x, "v0")).div(req(x, "a"))),
  ],
  checks: [
    { terms: [{ d: 1 }, { v0: 1, t: 1 }, { a: 1, t: 2 }] },
    { terms: [{ v: 1 }, { v0: 1 }, { a: 1, t: 1 }] },
  ],
  conditions: [t("Aceleração constante, movimento retilíneo.", "Constant acceleration, straight-line motion.")],
};

const angular: FormulaDef = {
  id: "mot.angular",
  category: "motion",
  name: t("Velocidade angular", "Angular velocity"),
  aliases: ["omega", "rad/s", "rpm"],
  display: "ω = 2π · n / 60",
  variables: [
    v("omega", "ω", t("velocidade angular", "angular velocity"), "rotational_speed", "rotational_speed.rad_s", NONNEG),
    v("n", "n", t("rotação", "rotational speed"), "rotational_speed", "rotational_speed.rpm", NONNEG),
  ],
  solvers: [
    // O fator 2π/60 está nas unidades (rpm ↔ rad/s): no SI as duas grandezas coincidem.
    s("omega", ["n"], "ω = 2π · n / 60", (x) => req(x, "n")),
    s("n", ["omega"], "n = 60 · ω / 2π", (x) => req(x, "omega")),
  ],
  checks: [{ terms: [{ omega: 1 }, { n: 1 }] }],
};

const peripheral: FormulaDef = {
  id: "mot.peripheral",
  category: "motion",
  name: t("Velocidade periférica", "Peripheral speed"),
  aliases: ["velocidade de corte", "cutting speed", "tangencial", "tangential"],
  display: "v = ω · r",
  variables: [
    v("v", "v", t("velocidade periférica", "peripheral speed"), "speed", "speed.m_s", NONNEG),
    v("omega", "ω", t("rotação", "rotational speed"), "rotational_speed", "rotational_speed.rpm", NONNEG),
    v("r", "r", t("raio", "radius"), "length", "length.mm", POS),
  ],
  solvers: productSolvers("v", "omega", "r", { z: "v", x: "ω", y: "r" }),
  checks: [{ terms: [{ v: 1 }, { omega: 1, r: 1 }] }],
  conditions: [t("Indique o raio (metade do diâmetro).", "Enter the radius (half the diameter).")],
};

export const MOTION: readonly FormulaDef[] = [speed, accel, uniformAccel, angular, peripheral];
