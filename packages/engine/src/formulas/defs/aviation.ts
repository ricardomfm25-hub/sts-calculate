import { k } from "../constants.js";
import { POS, productSolvers, req, s, t, v } from "../build.js";
import { sqrt, type Q } from "../../mathx.js";
import type { FormulaDef } from "../types.js";

const dst: FormulaDef = {
  id: "avi.dst",
  category: "aviation",
  name: t("Distância · Tempo · Velocidade", "Distance · Time · Speed"),
  aliases: ["navegacao", "navigation", "ground speed", "gs", "eta", "tempo de voo", "flight time"],
  display: "d = GS · t",
  variables: [
    v("d", "d", t("distância", "distance"), "length", "length.nmi", POS),
    v("gs", "GS", t("velocidade em relação ao solo", "ground speed"), "speed", "speed.kt", POS),
    v("t", "t", t("tempo", "time"), "time", "time.min", POS),
  ],
  solvers: productSolvers("d", "gs", "t", { z: "d", x: "GS", y: "t" }),
  checks: [{ terms: [{ d: 1 }, { gs: 1, t: 1 }] }],
  conditions: [t("Usa a velocidade em relação ao solo (GS), não a TAS.", "Uses ground speed (GS), not TAS.")],
};

const climbDescent: FormulaDef = {
  id: "avi.climb_descent",
  category: "aviation",
  name: t("Subida / descida", "Climb / descent"),
  aliases: ["razao de subida", "razao de descida", "rate of climb", "rate of descent", "roc", "rod", "vs", "tod", "gradiente", "gradient", "descida"],
  display: "ROC/ROD = Δh / t · dist = (Δh / ROD) · GS · grad = ROC / GS",
  variables: [
    v("dh", "Δh", t("variação de altitude", "altitude change"), "length", "length.ft", POS),
    v("t", "t", t("tempo", "time"), "time", "time.min", POS),
    v("vs", "ROC/ROD", t("razão de subida/descida", "rate of climb/descent"), "speed", "speed.ft_min", POS),
    v("gs", "GS", t("velocidade em relação ao solo", "ground speed"), "speed", "speed.kt", POS),
    v("dist", "dist", t("distância horizontal", "horizontal distance"), "length", "length.nmi", POS),
    v("grad", "grad", t("gradiente", "gradient"), "gradient", "gradient.ft_nm", POS),
  ],
  solvers: [
    s("vs", ["dh", "t"], "ROC = Δh / t", (x) => req(x, "dh").div(req(x, "t"))),
    s("vs", ["grad", "gs"], "ROC = grad · GS", (x) => req(x, "grad").mul(req(x, "gs"))),
    s("t", ["dh", "vs"], "t = Δh / ROC", (x) => req(x, "dh").div(req(x, "vs"))),
    s("dh", ["vs", "t"], "Δh = ROC · t", (x) => req(x, "vs").mul(req(x, "t"))),
    s("dh", ["grad", "dist"], "Δh = grad · dist", (x) => req(x, "grad").mul(req(x, "dist"))),
    s("dist", ["dh", "vs", "gs"], "dist = (Δh / ROC) · GS", (x) => req(x, "dh").div(req(x, "vs")).mul(req(x, "gs"))),
    s("dist", ["dh", "grad"], "dist = Δh / grad", (x) => req(x, "dh").div(req(x, "grad"))),
    s("grad", ["vs", "gs"], "grad = ROC / GS", (x) => req(x, "vs").div(req(x, "gs"))),
    s("grad", ["dh", "dist"], "grad = Δh / dist", (x) => req(x, "dh").div(req(x, "dist"))),
  ],
  checks: [
    { terms: [{ vs: 1 }, { dh: 1, t: -1 }] },
    { terms: [{ dist: 1 }, { dh: 1, vs: -1, gs: 1 }] },
    { terms: [{ grad: 1 }, { vs: 1, gs: -1 }, { dh: 1, dist: -1 }] },
  ],
  conditions: [
    t("Valores positivos, tanto para subida como para descida.", "Positive values, for both climb and descent."),
    t("Razão e GS constantes; sem vento vertical.", "Constant rate and GS; no vertical wind."),
  ],
};

const soundSpeed = (T: Q): Q => sqrt(k("gamma_air").mul(k("R_air")).mul(T));

const mach: FormulaDef = {
  id: "avi.mach",
  category: "aviation",
  name: t("Número de Mach", "Mach number"),
  aliases: ["mach", "velocidade do som", "speed of sound", "tas"],
  display: "M = TAS / a · a = √(γ · R · T)",
  variables: [
    v("M", "M", t("número de Mach", "Mach number"), "mach_number", "mach_number.M", POS),
    v("tas", "TAS", t("velocidade verdadeira", "true airspeed"), "speed", "speed.kt", POS),
    v("T", "T", t("temperatura do ar exterior (OAT)", "outside air temperature (OAT)"), "temperature", "temperature.C", POS),
    v("a", "a", t("velocidade do som", "speed of sound"), "speed", "speed.kt", POS),
  ],
  solvers: [
    s("a", ["T"], "a = √(γ · R · T)", (x) => soundSpeed(req(x, "T"))),
    s("M", ["tas", "T"], "M = TAS / √(γ · R · T)", (x) => req(x, "tas").div(soundSpeed(req(x, "T")))),
    s("tas", ["M", "T"], "TAS = M · √(γ · R · T)", (x) => req(x, "M").mul(soundSpeed(req(x, "T")))),
    s("T", ["M", "tas"], "T = (TAS / M)² / (γ · R)", (x) => req(x, "tas").div(req(x, "M")).sq().div(k("gamma_air").mul(k("R_air")))),
  ],
  checks: [
    { terms: [{ a: 2 }, { gamma_air: 1, R_air: 1, T: 1 }] },
    { terms: [{ M: 1 }, { tas: 1, a: -1 }] },
  ],
  constants: ["gamma_air", "R_air"],
  conditions: [
    t("Usa a temperatura real do ar (OAT), não a ISA.", "Uses actual air temperature (OAT), not ISA."),
    t("Ar seco como gás ideal (γ = 1,4; R = 287,052 87 J/(kg·K), ICAO Doc 7488).", "Dry air as an ideal gas (γ = 1.4; R = 287.052 87 J/(kg·K), ICAO Doc 7488)."),
  ],
};

export const AVIATION: readonly FormulaDef[] = [dst, climbDescent, mach];
