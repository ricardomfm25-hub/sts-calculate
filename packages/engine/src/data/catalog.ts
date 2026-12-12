/**
 * Catálogo de unidades do STS Calculate V1 — 17 grupos.
 *
 * Regras:
 * - Todos os fatores são exatos (definições legais/convencionais), escritos como expressão
 *   a partir das definições de base, nunca como valores arredondados.
 * - A única constante irracional é π (rotação); o motor sinaliza quando não se cancela.
 * - IDs estáveis "<grandeza>.<código>"; nunca renomear depois de publicado.
 */
import { dim } from "../dimension.js";
import type { GroupDef, KindDef, LocalizedText, UnitDef } from "./types.js";

// Definições de base (exatas). Constantes compostas vão sempre entre parênteses.
const FT = "0.3048"; // pé internacional (1959)
const IN = "0.0254"; // polegada internacional (1959)
const LB = "0.45359237"; // libra-massa (1959)
const GN = "9.80665"; // gravidade normal (3.ª CGPM, 1901)
const LBF = `(${LB}*${GN})`; // libra-força = 4,448 221 615 260 5 N
const GAL_US = `(231*${IN}*${IN}*${IN})`; // 231 in³ = 3,785 411 784 L
const GAL_IMP = "0.00454609"; // galão imperial (UK 1985)
const BTU = "1055.05585262"; // BTU (Tabela Internacional)
const CAL = "4.1868"; // caloria (Tabela Internacional)
const MMHG = `(13595.1*${GN}*0.001)`; // mmHg convencional = 133,322 387 415 Pa

type UnitInput = Omit<UnitDef, "id"> & { readonly code: string };
type KindExtra = Omit<KindDef, "id" | "name" | "dimension" | "siUnit" | "units">;

const t = (pt: string, en: string): LocalizedText => ({ pt, en });

function u(code: string, symbol: string, name: LocalizedText, factor: string, source: UnitDef["source"], extra: Partial<UnitInput> = {}): UnitInput {
  return { code, symbol, name, factor, source, ...extra };
}

function kind(id: string, name: LocalizedText, dimension: KindDef["dimension"], units: UnitInput[], extra: KindExtra = {}): KindDef {
  const first = units[0];
  if (!first) throw new Error(`Grandeza ${id} sem unidades`);
  return {
    id,
    name,
    dimension,
    siUnit: `${id}.${first.code}`,
    ...extra,
    units: units.map(({ code, ...rest }) => ({ id: `${id}.${code}`, ...rest })),
  };
}

// ───────────────────────────── 1. Velocidade
const speed = kind("speed", t("Velocidade", "Speed"), dim({ L: 1, T: -1 }), [
  u("m_s", "m/s", t("metro por segundo", "metre per second"), "1", "SI"),
  u("km_h", "km/h", t("quilómetro por hora", "kilometre per hour"), "1000/3600", "SI-ACCEPTED", { aliases: ["kph", "kmh"] }),
  u("kt", "kt", t("nó", "knot"), "1852/3600", "NIST-811", { aliases: ["kn", "kts", "knot", "knots", "no", "nos", "milha nautica por hora"] }),
  u("mph", "mph", t("milha por hora", "mile per hour"), "1609.344/3600", "INTL-1959", { aliases: ["mi/h"] }),
  u("ft_s", "ft/s", t("pé por segundo", "foot per second"), FT, "INTL-1959", { aliases: ["fps"] }),
  u("ft_min", "ft/min", t("pé por minuto", "foot per minute"), `${FT}/60`, "INTL-1959", { aliases: ["fpm", "razao de subida", "vertical speed"] }),
  u("m_min", "m/min", t("metro por minuto", "metre per minute"), "1/60", "SI-ACCEPTED"),
]);

// ───────────────────────────── 2. Comprimento / altitude
const length = kind("length", t("Comprimento / altitude", "Length / altitude"), dim({ L: 1 }), [
  u("m", "m", t("metro", "metre"), "1", "SI"),
  u("km", "km", t("quilómetro", "kilometre"), "1000", "SI"),
  u("cm", "cm", t("centímetro", "centimetre"), "0.01", "SI"),
  u("mm", "mm", t("milímetro", "millimetre"), "0.001", "SI"),
  u("um", "µm", t("micrómetro", "micrometre"), "0.000001", "SI", { aliases: ["micron", "um", "micra"] }),
  u("in", "in", t("polegada", "inch"), IN, "INTL-1959", { aliases: ["\"", "pol"] }),
  u("ft", "ft", t("pé", "foot"), FT, "INTL-1959", { aliases: ["'", "pes", "feet"] }),
  u("yd", "yd", t("jarda", "yard"), "0.9144", "INTL-1959"),
  u("mi", "mi", t("milha terrestre", "statute mile"), "1609.344", "INTL-1959", { aliases: ["mile", "milha"] }),
  u("nmi", "NM", t("milha náutica", "nautical mile"), "1852", "NIST-811", { aliases: ["nmi", "nm", "milha nautica"] }),
]);

// ───────────────────────────── 3. Massa
const mass = kind("mass", t("Massa", "Mass"), dim({ M: 1 }), [
  u("kg", "kg", t("quilograma", "kilogram"), "1", "SI", { aliases: ["kilo", "quilo"] }),
  u("g", "g", t("grama", "gram"), "0.001", "SI"),
  u("mg", "mg", t("miligrama", "milligram"), "0.000001", "SI"),
  u("t", "t", t("tonelada (métrica)", "tonne (metric ton)"), "1000", "SI-ACCEPTED", { aliases: ["tonne", "ton metrica"] }),
  u("lb", "lb", t("libra", "pound"), LB, "INTL-1959", { aliases: ["lbs", "libra massa"] }),
  u("oz", "oz", t("onça (avoirdupois)", "ounce (avoirdupois)"), `${LB}/16`, "INTL-1959"),
  u("ton_us", "ton (US)", t("tonelada curta (EUA)", "short ton (US)"), `2000*${LB}`, "NIST-811", { aliases: ["short ton"] }),
  u("ton_uk", "ton (UK)", t("tonelada longa (RU)", "long ton (UK)"), `2240*${LB}`, "NIST-811", { aliases: ["long ton"] }),
  u("slug", "slug", t("slug", "slug"), `${LBF}/${FT}`, "NIST-811"),
], { nonNegative: true });

// ───────────────────────────── 4. Força
const force = kind("force", t("Força", "Force"), dim({ L: 1, M: 1, T: -2 }), [
  u("N", "N", t("newton", "newton"), "1", "SI"),
  u("kN", "kN", t("quilonewton", "kilonewton"), "1000", "SI"),
  u("daN", "daN", t("decanewton", "decanewton"), "10", "SI"),
  u("kgf", "kgf", t("quilograma-força", "kilogram-force"), GN, "CGPM-1901", { aliases: ["kp", "kilopond"] }),
  u("lbf", "lbf", t("libra-força", "pound-force"), LBF, "NIST-811"),
  u("dyn", "dyn", t("dina", "dyne"), "0.00001", "NIST-811"),
]);

// ───────────────────────────── 5. Pressão
const pressure = kind("pressure", t("Pressão", "Pressure"), dim({ L: -1, M: 1, T: -2 }), [
  u("Pa", "Pa", t("pascal", "pascal"), "1", "SI"),
  u("hPa", "hPa", t("hectopascal", "hectopascal"), "100", "SI", { aliases: ["qnh", "qfe"] }),
  u("kPa", "kPa", t("quilopascal", "kilopascal"), "1000", "SI"),
  u("MPa", "MPa", t("megapascal", "megapascal"), "1000000", "SI", { aliases: ["N/mm2"] }),
  u("mbar", "mbar", t("milibar", "millibar"), "100", "NIST-811"),
  u("bar", "bar", t("bar", "bar"), "100000", "NIST-811"),
  u("bara", "bar (abs)", t("bar absoluto", "bar absolute"), "100000", "NIST-811", { pressureRef: "abs", aliases: ["bara", "bar a"] }),
  u("barg", "bar (rel)", t("bar relativo (manométrico)", "bar gauge"), "100000", "NIST-811", { pressureRef: "gauge", aliases: ["barg", "bar g"] }),
  u("psi", "psi", t("libra-força por polegada quadrada", "pound-force per square inch"), `${LBF}/${IN}/${IN}`, "NIST-811", { aliases: ["lbf/in2"] }),
  u("psia", "psia", t("psi absoluto", "psi absolute"), `${LBF}/${IN}/${IN}`, "NIST-811", { pressureRef: "abs" }),
  u("psig", "psig", t("psi relativo (manométrico)", "psi gauge"), `${LBF}/${IN}/${IN}`, "NIST-811", { pressureRef: "gauge" }),
  u("atm", "atm", t("atmosfera normal", "standard atmosphere"), "101325", "NIST-811"),
  u("kgf_cm2", "kgf/cm²", t("quilograma-força por cm²", "kilogram-force per cm²"), `${GN}/0.0001`, "CGPM-1901", { aliases: ["at", "kg/cm2"] }),
  u("mmHg", "mmHg", t("milímetro de mercúrio (convencional)", "millimetre of mercury (conventional)"), MMHG, "CONVENTION", {
    note: t("Convencional: ρ = 13,5951 g/cm³ e gₙ. Não depende da temperatura real.", "Conventional: ρ = 13.5951 g/cm³ and gₙ. Independent of actual temperature."),
  }),
  u("inHg", "inHg", t("polegada de mercúrio (convencional)", "inch of mercury (conventional)"), `${MMHG}*25.4`, "CONVENTION", {
    note: t("Convencional: ρ = 13,5951 g/cm³ e gₙ.", "Conventional: ρ = 13.5951 g/cm³ and gₙ."),
  }),
  u("Torr", "Torr", t("torr", "torr"), "101325/760", "NIST-811"),
], {
  pressure: true,
  note: t(
    "Unidades sem indicação (bar, psi…) mantêm a referência de origem. Entre absoluta e relativa é obrigatório indicar a pressão atmosférica.",
    "Units without a marker (bar, psi…) keep the source reference. Between absolute and gauge the atmospheric pressure is required.",
  ),
});

// ───────────────────────────── 6. Temperatura (valor) e diferença de temperatura
const temperature = kind("temperature", t("Temperatura", "Temperature"), dim({ Θ: 1 }), [
  u("K", "K", t("kelvin", "kelvin"), "1", "SI"),
  u("C", "°C", t("grau Celsius", "degree Celsius"), "1", "SI", { offset: "273.15", aliases: ["celsius", "centigrado", "graus"] }),
  u("F", "°F", t("grau Fahrenheit", "degree Fahrenheit"), "5/9", "NIST-811", { offset: "459.67*5/9", aliases: ["fahrenheit"] }),
  u("R", "°R", t("grau Rankine", "degree Rankine"), "5/9", "NIST-811", { aliases: ["rankine"] }),
], { absoluteTemperature: true });

const temperatureDiff = kind("temperature_diff", t("Diferença de temperatura", "Temperature difference"), dim({ Θ: 1 }), [
  u("K", "K", t("kelvin (diferença)", "kelvin (difference)"), "1", "SI"),
  u("C", "Δ°C", t("grau Celsius (diferença)", "degree Celsius (difference)"), "1", "SI", { aliases: ["delta c", "dt"] }),
  u("F", "Δ°F", t("grau Fahrenheit (diferença)", "degree Fahrenheit (difference)"), "5/9", "NIST-811", { aliases: ["delta f"] }),
  u("R", "Δ°R", t("grau Rankine (diferença)", "degree Rankine (difference)"), "5/9", "NIST-811"),
], {
  note: t("Para variações (ΔT): 10 Δ°C = 18 Δ°F. Não confundir com temperaturas.", "For changes (ΔT): 10 Δ°C = 18 Δ°F. Not to be confused with temperatures."),
});

// ───────────────────────────── 7. Potência
const power = kind("power", t("Potência", "Power"), dim({ L: 2, M: 1, T: -3 }), [
  u("W", "W", t("watt", "watt"), "1", "SI"),
  u("kW", "kW", t("quilowatt", "kilowatt"), "1000", "SI"),
  u("MW", "MW", t("megawatt", "megawatt"), "1000000", "SI"),
  u("hp", "hp", t("cavalo-vapor mecânico (imperial)", "horsepower (mechanical)"), `550*${FT}*${LBF}`, "NIST-811", { aliases: ["bhp"], note: t("550 ft·lbf/s.", "550 ft·lbf/s.") }),
  u("PS", "cv", t("cavalo-vapor métrico", "metric horsepower"), `75*${GN}`, "NIST-811", { aliases: ["ps", "cv", "metric hp"], note: t("75 kgf·m/s.", "75 kgf·m/s.") }),
  u("BTU_h", "BTU/h", t("BTU por hora", "BTU per hour"), `${BTU}/3600`, "IT-1956", { aliases: ["btuh"] }),
  u("kcal_h", "kcal/h", t("quilocaloria por hora", "kilocalorie per hour"), `${CAL}*1000/3600`, "IT-1956"),
  u("TR", "TR", t("tonelada de refrigeração", "ton of refrigeration"), `12000*${BTU}/3600`, "CONVENTION", {
    aliases: ["rt", "tonelada refrigeracao", "ton refrigeration"],
    note: t("12 000 BTU/h (BTU IT).", "12 000 BTU/h (IT BTU)."),
  }),
  u("ftlbf_s", "ft·lbf/s", t("pé-libra-força por segundo", "foot pound-force per second"), `${FT}*${LBF}`, "NIST-811"),
]);

// ───────────────────────────── 8. Energia
const energy = kind("energy", t("Energia / trabalho / calor", "Energy / work / heat"), dim({ L: 2, M: 1, T: -2 }), [
  u("J", "J", t("joule", "joule"), "1", "SI"),
  u("kJ", "kJ", t("quilojoule", "kilojoule"), "1000", "SI"),
  u("MJ", "MJ", t("megajoule", "megajoule"), "1000000", "SI"),
  u("Wh", "Wh", t("watt-hora", "watt-hour"), "3600", "NIST-811"),
  u("kWh", "kWh", t("quilowatt-hora", "kilowatt-hour"), "3600000", "NIST-811"),
  u("cal", "cal", t("caloria (IT)", "calorie (IT)"), CAL, "IT-1956"),
  u("kcal", "kcal", t("quilocaloria (IT)", "kilocalorie (IT)"), `${CAL}*1000`, "IT-1956"),
  u("BTU", "BTU", t("unidade térmica britânica (IT)", "British thermal unit (IT)"), BTU, "IT-1956"),
  u("ftlbf", "ft·lbf", t("pé-libra-força", "foot pound-force"), `${FT}*${LBF}`, "NIST-811"),
], { note: t("Mesma dimensão que o binário, mas grandeza diferente: não se convertem entre si.", "Same dimension as torque but a different quantity: they do not convert into each other.") });

// ───────────────────────────── 9. Binário
const torque = kind("torque", t("Binário (momento)", "Torque"), dim({ L: 2, M: 1, T: -2 }), [
  u("Nm", "N·m", t("newton-metro", "newton metre"), "1", "SI", { aliases: ["nm", "n.m"] }),
  u("kNm", "kN·m", t("quilonewton-metro", "kilonewton metre"), "1000", "SI"),
  u("Ncm", "N·cm", t("newton-centímetro", "newton centimetre"), "0.01", "SI"),
  u("kgfm", "kgf·m", t("quilograma-força-metro", "kilogram-force metre"), GN, "CGPM-1901", { aliases: ["mkg", "kgm"] }),
  u("lbfft", "lbf·ft", t("libra-força-pé", "pound-force foot"), `${LBF}*${FT}`, "NIST-811", { aliases: ["ft-lb", "lb-ft", "ftlb"] }),
  u("lbfin", "lbf·in", t("libra-força-polegada", "pound-force inch"), `${LBF}*${IN}`, "NIST-811", { aliases: ["in-lb", "lb-in"] }),
], { aliases: ["torque", "momento", "aperto"] });

// ───────────────────────────── 10. Área
const area = kind("area", t("Área", "Area"), dim({ L: 2 }), [
  u("m2", "m²", t("metro quadrado", "square metre"), "1", "SI"),
  u("km2", "km²", t("quilómetro quadrado", "square kilometre"), "1000000", "SI"),
  u("cm2", "cm²", t("centímetro quadrado", "square centimetre"), "0.0001", "SI"),
  u("mm2", "mm²", t("milímetro quadrado", "square millimetre"), "0.000001", "SI"),
  u("ha", "ha", t("hectare", "hectare"), "10000", "SI-ACCEPTED"),
  u("in2", "in²", t("polegada quadrada", "square inch"), `${IN}*${IN}`, "INTL-1959"),
  u("ft2", "ft²", t("pé quadrado", "square foot"), `${FT}*${FT}`, "INTL-1959"),
  u("yd2", "yd²", t("jarda quadrada", "square yard"), "0.9144*0.9144", "INTL-1959"),
  u("acre", "ac", t("acre (internacional)", "acre (international)"), `43560*${FT}*${FT}`, "NIST-811"),
], { nonNegative: true });

// ───────────────────────────── 11. Volume
const volume = kind("volume", t("Volume", "Volume"), dim({ L: 3 }), [
  u("m3", "m³", t("metro cúbico", "cubic metre"), "1", "SI"),
  u("L", "L", t("litro", "litre"), "0.001", "SI-ACCEPTED", { aliases: ["l", "dm3", "litro"] }),
  u("mL", "mL", t("mililitro", "millilitre"), "0.000001", "SI-ACCEPTED", { aliases: ["ml", "cc"] }),
  u("cm3", "cm³", t("centímetro cúbico", "cubic centimetre"), "0.000001", "SI"),
  u("in3", "in³", t("polegada cúbica", "cubic inch"), `${IN}*${IN}*${IN}`, "INTL-1959", { aliases: ["cu in"] }),
  u("ft3", "ft³", t("pé cúbico", "cubic foot"), `${FT}*${FT}*${FT}`, "INTL-1959", { aliases: ["cu ft"] }),
  u("gal_us", "gal (US)", t("galão americano", "US gallon"), GAL_US, "NIST-811", { aliases: ["galao", "gallon", "usg"] }),
  u("gal_imp", "gal (UK)", t("galão imperial", "imperial gallon"), GAL_IMP, "UK-1985", { aliases: ["galao", "gallon", "imperial"] }),
  u("floz_us", "fl oz (US)", t("onça fluida americana", "US fluid ounce"), `${GAL_US}/128`, "NIST-811"),
  u("bbl", "bbl", t("barril de petróleo", "oil barrel"), `42*${GAL_US}`, "NIST-811", { aliases: ["barril", "barrel"] }),
], {
  nonNegative: true,
  note: t("Galão americano ≠ galão imperial (≈ 20 % de diferença): confirme qual se aplica.", "US gallon ≠ imperial gallon (≈ 20 % difference): confirm which applies."),
});

// ───────────────────────────── 12. Caudal (volúmico e mássico)
const flowVolume = kind("flow_volume", t("Caudal volúmico", "Volumetric flow rate"), dim({ L: 3, T: -1 }), [
  u("m3_s", "m³/s", t("metro cúbico por segundo", "cubic metre per second"), "1", "SI"),
  u("m3_h", "m³/h", t("metro cúbico por hora", "cubic metre per hour"), "1/3600", "SI-ACCEPTED"),
  u("L_s", "L/s", t("litro por segundo", "litre per second"), "0.001", "SI-ACCEPTED"),
  u("L_min", "L/min", t("litro por minuto", "litre per minute"), "0.001/60", "SI-ACCEPTED", { aliases: ["lpm"] }),
  u("L_h", "L/h", t("litro por hora", "litre per hour"), "0.001/3600", "SI-ACCEPTED", { aliases: ["lph"] }),
  u("gpm_us", "gal/min (US)", t("galão americano por minuto", "US gallon per minute"), `${GAL_US}/60`, "NIST-811", { aliases: ["gpm"] }),
  u("gpm_imp", "gal/min (UK)", t("galão imperial por minuto", "imperial gallon per minute"), `${GAL_IMP}/60`, "UK-1985", { aliases: ["gpm", "igpm"] }),
  u("cfm", "ft³/min", t("pé cúbico por minuto", "cubic foot per minute"), `${FT}*${FT}*${FT}/60`, "INTL-1959", { aliases: ["cfm"] }),
], { aliases: ["caudal", "fluxo", "vazao", "flow"] });

const flowMass = kind("flow_mass", t("Caudal mássico", "Mass flow rate"), dim({ M: 1, T: -1 }), [
  u("kg_s", "kg/s", t("quilograma por segundo", "kilogram per second"), "1", "SI"),
  u("kg_h", "kg/h", t("quilograma por hora", "kilogram per hour"), "1/3600", "SI-ACCEPTED"),
  u("g_s", "g/s", t("grama por segundo", "gram per second"), "0.001", "SI"),
  u("t_h", "t/h", t("tonelada por hora", "tonne per hour"), "1000/3600", "SI-ACCEPTED"),
  u("lb_h", "lb/h", t("libra por hora", "pound per hour"), `${LB}/3600`, "INTL-1959", { aliases: ["pph"] }),
  u("lb_s", "lb/s", t("libra por segundo", "pound per second"), LB, "INTL-1959"),
], { aliases: ["caudal", "consumo", "fuel flow"] });

// ───────────────────────────── 13. Frequência / rotação
const frequency = kind("frequency", t("Frequência", "Frequency"), dim({ T: -1 }), [
  u("Hz", "Hz", t("hertz", "hertz"), "1", "SI"),
  u("kHz", "kHz", t("quilohertz", "kilohertz"), "1000", "SI"),
  u("MHz", "MHz", t("mega-hertz", "megahertz"), "1000000", "SI"),
  u("GHz", "GHz", t("giga-hertz", "gigahertz"), "1000000000", "SI"),
], { nonNegative: true });

const rotation = kind("rotational_speed", t("Velocidade de rotação", "Rotational speed"), dim({ T: -1, A: 1 }), [
  u("rad_s", "rad/s", t("radiano por segundo", "radian per second"), "1", "SI", { aliases: ["omega", "velocidade angular", "angular velocity"] }),
  u("rpm", "rpm", t("rotações por minuto", "revolutions per minute"), "2*pi/60", "CONVENTION", { aliases: ["r/min", "rot/min"], note: t("1 rotação = 2π rad.", "1 revolution = 2π rad.") }),
  u("rps", "rps", t("rotações por segundo", "revolutions per second"), "2*pi", "CONVENTION", { aliases: ["r/s"] }),
  u("deg_s", "°/s", t("grau por segundo", "degree per second"), "pi/180", "SI-ACCEPTED"),
], { aliases: ["rotacao", "rpm"] });

// ───────────────────────────── 14. Tempo
const time = kind("time", t("Tempo", "Time"), dim({ T: 1 }), [
  u("s", "s", t("segundo", "second"), "1", "SI"),
  u("ms", "ms", t("milissegundo", "millisecond"), "0.001", "SI"),
  u("us", "µs", t("microssegundo", "microsecond"), "0.000001", "SI"),
  u("min", "min", t("minuto", "minute"), "60", "SI-ACCEPTED"),
  u("h", "h", t("hora", "hour"), "3600", "SI-ACCEPTED"),
  u("d", "d", t("dia", "day"), "86400", "SI-ACCEPTED"),
  u("wk", "sem", t("semana", "week"), "604800", "CONVENTION", { aliases: ["week", "wk"] }),
], { note: t("Mês e ano não são incluídos: não têm duração fixa.", "Month and year are not included: they have no fixed duration.") });

// ───────────────────────────── 15. Eletricidade (uma grandeza por dimensão)
const voltage = kind("voltage", t("Tensão elétrica", "Voltage"), dim({ L: 2, M: 1, T: -3, I: -1 }), [
  u("V", "V", t("volt", "volt"), "1", "SI"),
  u("mV", "mV", t("milivolt", "millivolt"), "0.001", "SI"),
  u("kV", "kV", t("quilovolt", "kilovolt"), "1000", "SI"),
], { aliases: ["tensao", "voltagem", "ddp"] });

const current = kind("current", t("Corrente elétrica", "Electric current"), dim({ I: 1 }), [
  u("A", "A", t("ampere", "ampere"), "1", "SI", { aliases: ["amp", "amperes"] }),
  u("mA", "mA", t("miliampere", "milliampere"), "0.001", "SI"),
  u("uA", "µA", t("microampere", "microampere"), "0.000001", "SI"),
  u("kA", "kA", t("quiloampere", "kiloampere"), "1000", "SI"),
]);

const resistance = kind("resistance", t("Resistência elétrica", "Electrical resistance"), dim({ L: 2, M: 1, T: -3, I: -2 }), [
  u("ohm", "Ω", t("ohm", "ohm"), "1", "SI", { aliases: ["ohm", "ohms"] }),
  u("mohm", "mΩ", t("miliohm", "milliohm"), "0.001", "SI"),
  u("kohm", "kΩ", t("quilo-ohm", "kilohm"), "1000", "SI"),
  u("Mohm", "MΩ", t("mega-ohm", "megohm"), "1000000", "SI"),
], { nonNegative: true });

const charge = kind("charge", t("Carga elétrica", "Electric charge"), dim({ T: 1, I: 1 }), [
  u("C", "C", t("coulomb", "coulomb"), "1", "SI"),
  u("mAh", "mA·h", t("miliampere-hora", "milliampere hour"), "3.6", "SI-ACCEPTED", { aliases: ["mah"] }),
  u("Ah", "A·h", t("ampere-hora", "ampere hour"), "3600", "SI-ACCEPTED", { aliases: ["ah", "bateria", "battery"] }),
]);

const capacitance = kind("capacitance", t("Capacidade elétrica", "Capacitance"), dim({ L: -2, M: -1, T: 4, I: 2 }), [
  u("F", "F", t("farad", "farad"), "1", "SI"),
  u("mF", "mF", t("milifarad", "millifarad"), "0.001", "SI"),
  u("uF", "µF", t("microfarad", "microfarad"), "0.000001", "SI", { aliases: ["uf", "mfd"] }),
  u("nF", "nF", t("nanofarad", "nanofarad"), "0.000000001", "SI"),
  u("pF", "pF", t("picofarad", "picofarad"), "0.000000000001", "SI"),
], { nonNegative: true, aliases: ["condensador", "capacitor"] });

const inductance = kind("inductance", t("Indutância", "Inductance"), dim({ L: 2, M: 1, T: -2, I: -2 }), [
  u("H", "H", t("henry", "henry"), "1", "SI"),
  u("mH", "mH", t("milihenry", "millihenry"), "0.001", "SI"),
  u("uH", "µH", t("micro-henry", "microhenry"), "0.000001", "SI"),
], { nonNegative: true, aliases: ["bobina", "coil"] });

// ───────────────────────────── 16. Aceleração
const acceleration = kind("acceleration", t("Aceleração", "Acceleration"), dim({ L: 1, T: -2 }), [
  u("m_s2", "m/s²", t("metro por segundo quadrado", "metre per second squared"), "1", "SI"),
  u("ft_s2", "ft/s²", t("pé por segundo quadrado", "foot per second squared"), FT, "INTL-1959"),
  u("gn", "gₙ", t("gravidade normal (g)", "standard gravity (g)"), GN, "CGPM-1901", { aliases: ["g", "g0", "gforce", "forca g"] }),
  u("Gal", "Gal", t("gal", "gal"), "0.01", "NIST-811"),
]);

// ───────────────────────────── 17. Massa volúmica (densidade)
const density = kind("density", t("Massa volúmica (densidade)", "Density"), dim({ L: -3, M: 1 }), [
  u("kg_m3", "kg/m³", t("quilograma por metro cúbico", "kilogram per cubic metre"), "1", "SI"),
  u("g_cm3", "g/cm³", t("grama por centímetro cúbico", "gram per cubic centimetre"), "1000", "SI"),
  u("kg_L", "kg/L", t("quilograma por litro", "kilogram per litre"), "1000", "SI-ACCEPTED"),
  u("g_L", "g/L", t("grama por litro", "gram per litre"), "1", "SI-ACCEPTED"),
  u("lb_ft3", "lb/ft³", t("libra por pé cúbico", "pound per cubic foot"), `${LB}/${FT}/${FT}/${FT}`, "INTL-1959"),
  u("lb_in3", "lb/in³", t("libra por polegada cúbica", "pound per cubic inch"), `${LB}/${IN}/${IN}/${IN}`, "INTL-1959"),
  u("lb_galus", "lb/gal (US)", t("libra por galão americano", "pound per US gallon"), `${LB}/${GAL_US}`, "NIST-811", { aliases: ["ppg"] }),
], { nonNegative: true, aliases: ["densidade", "peso especifico"] });

// ───────────────────────────── Grupos (ordem da UI)
export const GROUPS: readonly GroupDef[] = [
  { id: "speed", name: t("Velocidade", "Speed"), kinds: [speed] },
  { id: "length", name: t("Comprimento / altitude", "Length / altitude"), kinds: [length] },
  { id: "mass", name: t("Massa", "Mass"), kinds: [mass] },
  { id: "force", name: t("Força", "Force"), kinds: [force] },
  { id: "pressure", name: t("Pressão", "Pressure"), kinds: [pressure] },
  { id: "temperature", name: t("Temperatura", "Temperature"), kinds: [temperature, temperatureDiff] },
  { id: "power", name: t("Potência", "Power"), kinds: [power] },
  { id: "energy", name: t("Energia", "Energy"), kinds: [energy] },
  { id: "torque", name: t("Binário", "Torque"), kinds: [torque] },
  { id: "area", name: t("Área", "Area"), kinds: [area] },
  { id: "volume", name: t("Volume", "Volume"), kinds: [volume] },
  { id: "flow", name: t("Caudal", "Flow rate"), kinds: [flowVolume, flowMass] },
  { id: "rotation", name: t("Frequência / rotação", "Frequency / rotation"), kinds: [frequency, rotation] },
  { id: "time", name: t("Tempo", "Time"), kinds: [time] },
  { id: "electricity", name: t("Eletricidade", "Electricity"), kinds: [voltage, current, resistance, charge, capacitance, inductance] },
  { id: "acceleration", name: t("Aceleração", "Acceleration"), kinds: [acceleration] },
  { id: "density", name: t("Massa volúmica", "Density"), kinds: [density] },
];
