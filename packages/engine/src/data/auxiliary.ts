/**
 * Grandezas auxiliares, usadas só nas fórmulas (não aparecem no conversor dos 17 grupos).
 */
import { dim, DIMENSIONLESS } from "../dimension.js";
import type { GroupDef, KindDef, LocalizedText } from "./types.js";

const t = (pt: string, en: string): LocalizedText => ({ pt, en });
const BTU = "1055.05585262";
const LB = "0.45359237";

const angle: KindDef = {
  id: "angle",
  name: t("Ângulo", "Angle"),
  dimension: dim({ A: 1 }),
  // Exceção documentada: a base interna é o grau (permite cos exato de 0°, 60°, 90°…).
  siUnit: "angle.deg",
  note: t("Base interna em graus para cálculo exato de ângulos notáveis.", "Internal base in degrees for exact notable angles."),
  units: [
    { id: "angle.deg", symbol: "°", name: t("grau", "degree"), factor: "1", source: "SI-ACCEPTED" },
    { id: "angle.rad", symbol: "rad", name: t("radiano", "radian"), factor: "180/pi", source: "SI" },
  ],
};

const ratio: KindDef = {
  id: "ratio",
  name: t("Razão (adimensional)", "Ratio (dimensionless)"),
  dimension: DIMENSIONLESS,
  siUnit: "ratio.one",
  units: [
    { id: "ratio.one", symbol: "1", name: t("fração decimal", "decimal fraction"), factor: "1", source: "SI" },
    { id: "ratio.pct", symbol: "%", name: t("percentagem", "percent"), factor: "0.01", source: "SI" },
  ],
};

const mach: KindDef = {
  id: "mach_number",
  name: t("Número de Mach", "Mach number"),
  dimension: DIMENSIONLESS,
  siUnit: "mach_number.M",
  units: [{ id: "mach_number.M", symbol: "M", name: t("Mach", "Mach"), factor: "1", source: "SI" }],
};

const specificHeat: KindDef = {
  id: "specific_heat",
  name: t("Calor específico", "Specific heat capacity"),
  dimension: dim({ L: 2, T: -2, Θ: -1 }),
  siUnit: "specific_heat.J_kgK",
  units: [
    { id: "specific_heat.J_kgK", symbol: "J/(kg·K)", name: t("joule por quilograma-kelvin", "joule per kilogram kelvin"), factor: "1", source: "SI" },
    { id: "specific_heat.kJ_kgK", symbol: "kJ/(kg·K)", name: t("quilojoule por quilograma-kelvin", "kilojoule per kilogram kelvin"), factor: "1000", source: "SI" },
    { id: "specific_heat.kcal_kgK", symbol: "kcal/(kg·K)", name: t("quilocaloria por quilograma-kelvin", "kilocalorie per kilogram kelvin"), factor: "4186.8", source: "IT-1956" },
    { id: "specific_heat.BTU_lbF", symbol: "BTU/(lb·°F)", name: t("BTU por libra-grau Fahrenheit", "BTU per pound degree Fahrenheit"), factor: `${BTU}/${LB}/(5/9)`, source: "IT-1956" },
  ],
};

const expansion: KindDef = {
  id: "expansion_coeff",
  name: t("Coeficiente de dilatação", "Expansion coefficient"),
  dimension: dim({ Θ: -1 }),
  siUnit: "expansion_coeff.per_K",
  units: [
    { id: "expansion_coeff.per_K", symbol: "1/K", name: t("por kelvin", "per kelvin"), factor: "1", source: "SI" },
    { id: "expansion_coeff.per_C", symbol: "1/°C", name: t("por grau Celsius", "per degree Celsius"), factor: "1", source: "SI" },
    { id: "expansion_coeff.per_F", symbol: "1/°F", name: t("por grau Fahrenheit", "per degree Fahrenheit"), factor: "9/5", source: "NIST-811" },
    { id: "expansion_coeff.um_mK", symbol: "µm/(m·K)", name: t("micrómetro por metro-kelvin", "micrometre per metre kelvin"), factor: "0.000001", source: "SI" },
  ],
};

const gradient: KindDef = {
  id: "gradient",
  name: t("Gradiente", "Gradient"),
  dimension: DIMENSIONLESS,
  siUnit: "gradient.m_m",
  units: [
    { id: "gradient.m_m", symbol: "m/m", name: t("metro por metro", "metre per metre"), factor: "1", source: "SI" },
    { id: "gradient.pct", symbol: "%", name: t("percentagem", "percent"), factor: "0.01", source: "SI" },
    { id: "gradient.m_km", symbol: "m/km", name: t("metro por quilómetro", "metre per kilometre"), factor: "0.001", source: "SI" },
    { id: "gradient.ft_nm", symbol: "ft/NM", name: t("pé por milha náutica", "foot per nautical mile"), factor: "0.3048/1852", source: "NIST-811" },
  ],
};

const number: KindDef = {
  id: "number",
  name: t("Valor (número)", "Value (number)"),
  dimension: DIMENSIONLESS,
  siUnit: "number.one",
  note: t("Valores sem unidade física: preços, quantidades, contagens.", "Values without a physical unit: prices, quantities, counts."),
  units: [{ id: "number.one", symbol: "", name: t("número", "number"), factor: "1", source: "SI" }],
};

export const AUX_GROUP: GroupDef = {
  id: "aux",
  name: t("Auxiliares de fórmulas", "Formula auxiliaries"),
  kinds: [angle, ratio, mach, specificHeat, expansion, gradient, number],
};
