import { NONNEG, POS, req, s, t, v } from "../build.js";
import { n } from "../../mathx.js";
import type { FormulaDef, VariableDef } from "../types.js";

const num = (id: string, symbol: string, pt: string, en: string, constraint?: VariableDef["constraint"]) =>
  v(id, symbol, t(pt, en), "number", "number.one", constraint);
const pct = (id: string, symbol: string, pt: string, en: string, constraint?: VariableDef["constraint"]) =>
  v(id, symbol, t(pt, en), "ratio", "ratio.pct", constraint);

const percent: FormulaDef = {
  id: "day.percent",
  category: "everyday",
  name: t("Percentagem", "Percentage"),
  aliases: ["percentagem de", "que percentagem", "por cento", "porcento", "percent of", "what percent", "%"],
  display: "R = p · B",
  variables: [
    num("R", "R", "resultado (parte)", "result (part)"),
    pct("p", "p", "percentagem", "percentage"),
    num("B", "B", "valor base (todo)", "base value (whole)"),
  ],
  solvers: [
    s("R", ["p", "B"], "R = p · B", (x) => req(x, "p").mul(req(x, "B"))),
    s("p", ["R", "B"], "p = R / B", (x) => req(x, "R").div(req(x, "B"))),
    s("B", ["R", "p"], "B = R / p", (x) => req(x, "R").div(req(x, "p"))),
  ],
  checks: [{ terms: [{ R: 1 }, { p: 1, B: 1 }] }],
  conditions: [t("15 % de 80 = 12 · 12 é 15 % de 80 · 12 são 15 % de quanto? 80.", "15 % of 80 = 12 · 12 is 15 % of 80 · 12 is 15 % of what? 80.")],
};

const change: FormulaDef = {
  id: "day.change",
  category: "everyday",
  name: t("Variação percentual", "Percentage change"),
  aliases: ["variacao", "crescimento", "subida", "descida", "growth", "percent change", "diferenca percentual"],
  display: "Δ% = (V₂ − V₁) / V₁",
  variables: [
    pct("d", "Δ%", "variação percentual", "percentage change"),
    num("V1", "V₁", "valor inicial", "initial value", POS),
    num("V2", "V₂", "valor final", "final value"),
  ],
  solvers: [
    s("d", ["V1", "V2"], "Δ% = (V₂ − V₁) / V₁", (x) => req(x, "V2").sub(req(x, "V1")).div(req(x, "V1"))),
    s("V2", ["V1", "d"], "V₂ = V₁ · (1 + Δ%)", (x) => req(x, "V1").mul(n(1).add(req(x, "d")))),
    s("V1", ["V2", "d"], "V₁ = V₂ / (1 + Δ%)", (x) => req(x, "V2").div(n(1).add(req(x, "d")))),
  ],
  checks: [{ terms: [{ d: 1 }, { V1: 1 }, { V2: 1 }] }],
  conditions: [
    t("Variação relativa, não pontos percentuais: de 10 % para 12 % são +2 p.p., mas +20 %.", "Relative change, not percentage points: from 10 % to 12 % is +2 p.p., but +20 %."),
    t("O valor inicial tem de ser positivo.", "The initial value must be positive."),
  ],
};

const adjSolvers = (variant: "increase" | "decrease") => {
  const sign = variant === "increase" ? "+" : "−";
  const factor = (p: ReturnType<typeof n>) => (variant === "increase" ? n(1).add(p) : n(1).sub(p));
  return [
    s("Vf", ["V0", "p"], `V = V₀ · (1 ${sign} p)`, (x) => req(x, "V0").mul(factor(req(x, "p"))), variant),
    s("V0", ["Vf", "p"], `V₀ = V / (1 ${sign} p)`, (x) => req(x, "Vf").div(factor(req(x, "p"))), variant),
    s("p", ["V0", "Vf"], variant === "increase" ? "p = (V − V₀) / V₀" : "p = (V₀ − V) / V₀", (x) =>
      variant === "increase" ? req(x, "Vf").sub(req(x, "V0")).div(req(x, "V0")) : req(x, "V0").sub(req(x, "Vf")).div(req(x, "V0")), variant),
  ];
};

const adjust: FormulaDef = {
  id: "day.adjust",
  category: "everyday",
  name: t("Aumento, desconto e valor original", "Increase, discount and original value"),
  aliases: ["iva", "vat", "imposto", "tax", "desconto", "discount", "sem iva", "tirar iva", "preco original", "original price", "aumento", "markdown"],
  display: "V = V₀ · (1 ± p)",
  variables: [
    num("Vf", "V", "valor final", "final value", NONNEG),
    num("V0", "V₀", "valor original", "original value", POS),
    pct("p", "p", "percentagem", "percentage", NONNEG),
  ],
  variants: [
    { id: "increase", name: t("Aumento (ex.: IVA)", "Increase (e.g. VAT)"), display: "V = V₀ · (1 + p)", variables: ["Vf", "V0", "p"] },
    { id: "decrease", name: t("Desconto", "Discount"), display: "V = V₀ · (1 − p)", variables: ["Vf", "V0", "p"] },
  ],
  solvers: [...adjSolvers("increase"), ...adjSolvers("decrease")],
  checks: [{ terms: [{ Vf: 1 }, { V0: 1 }, { V0: 1, p: 1 }] }],
  conditions: [
    t("Tirar o IVA: escolha Aumento e calcule V₀ (123 € com IVA de 23 % → 100 €). Descontar 23 % a 123 € daria 94,71 €, o que está errado.", "Removing VAT: choose Increase and solve for V₀ (123 € with 23 % VAT → 100 €). Taking 23 % off 123 € would give 94.71 €, which is wrong."),
    t("A taxa (IVA, desconto…) é sempre indicada pelo utilizador.", "The rate (VAT, discount…) is always entered by the user."),
  ],
};

const margin: FormulaDef = {
  id: "day.margin",
  category: "everyday",
  name: t("Margem e markup", "Margin and markup"),
  aliases: ["margem", "markup", "lucro", "profit", "preco de venda", "selling price", "custo", "cost"],
  display: "margem = (P − C) / P · markup = (P − C) / C",
  variables: [
    num("C", "C", "custo", "cost", POS),
    num("P", "P", "preço de venda", "selling price", POS),
    pct("m", "margem", "margem (sobre a venda)", "margin (on price)", { max: "1" }),
    pct("k", "markup", "markup (sobre o custo)", "markup (on cost)"),
  ],
  solvers: [
    s("m", ["C", "P"], "margem = (P − C) / P", (x) => req(x, "P").sub(req(x, "C")).div(req(x, "P"))),
    s("m", ["k"], "margem = markup / (1 + markup)", (x) => req(x, "k").div(n(1).add(req(x, "k")))),
    s("k", ["C", "P"], "markup = (P − C) / C", (x) => req(x, "P").sub(req(x, "C")).div(req(x, "C"))),
    s("k", ["m"], "markup = margem / (1 − margem)", (x) => req(x, "m").div(n(1).sub(req(x, "m")))),
    s("P", ["C", "m"], "P = C / (1 − margem)", (x) => req(x, "C").div(n(1).sub(req(x, "m")))),
    s("P", ["C", "k"], "P = C · (1 + markup)", (x) => req(x, "C").mul(n(1).add(req(x, "k")))),
    s("C", ["P", "m"], "C = P · (1 − margem)", (x) => req(x, "P").mul(n(1).sub(req(x, "m")))),
    s("C", ["P", "k"], "C = P / (1 + markup)", (x) => req(x, "P").div(n(1).add(req(x, "k")))),
  ],
  checks: [{ terms: [{ m: 1 }, { k: 1 }, { C: 1, P: -1 }] }],
  conditions: [
    t("Margem = lucro ÷ preço de venda; markup = lucro ÷ custo. Um markup de 25 % dá uma margem de 20 %.", "Margin = profit ÷ selling price; markup = profit ÷ cost. A 25 % markup gives a 20 % margin."),
    t("Valores negativos indicam venda com prejuízo.", "Negative values mean selling at a loss."),
  ],
};

const rule3Solvers = (variant: "direct" | "inverse") =>
  variant === "direct"
    ? [
        s("x", ["a", "b", "c"], "x = b · c / a", (q) => req(q, "b").mul(req(q, "c")).div(req(q, "a")), variant),
        s("a", ["b", "c", "x"], "a = b · c / x", (q) => req(q, "b").mul(req(q, "c")).div(req(q, "x")), variant),
        s("b", ["a", "c", "x"], "b = a · x / c", (q) => req(q, "a").mul(req(q, "x")).div(req(q, "c")), variant),
        s("c", ["a", "b", "x"], "c = a · x / b", (q) => req(q, "a").mul(req(q, "x")).div(req(q, "b")), variant),
      ]
    : [
        s("x", ["a", "b", "c"], "x = a · b / c", (q) => req(q, "a").mul(req(q, "b")).div(req(q, "c")), variant),
        s("a", ["b", "c", "x"], "a = c · x / b", (q) => req(q, "c").mul(req(q, "x")).div(req(q, "b")), variant),
        s("b", ["a", "c", "x"], "b = c · x / a", (q) => req(q, "c").mul(req(q, "x")).div(req(q, "a")), variant),
        s("c", ["a", "b", "x"], "c = a · b / x", (q) => req(q, "a").mul(req(q, "b")).div(req(q, "x")), variant),
      ];

const rule3: FormulaDef = {
  id: "day.rule3",
  category: "everyday",
  name: t("Regra de três simples", "Rule of three"),
  aliases: ["regra de tres", "proporcao", "proportion", "proporcional", "rule of three", "cross multiplication"],
  display: "a → b  ·  c → x",
  variables: [
    num("a", "a", "valor conhecido (1.º par)", "known value (1st pair)"),
    num("b", "b", "correspondente de a", "corresponding to a"),
    num("c", "c", "valor conhecido (2.º par)", "known value (2nd pair)"),
    num("x", "x", "correspondente de c", "corresponding to c"),
  ],
  variants: [
    { id: "direct", name: t("Diretamente proporcional", "Directly proportional"), display: "a/b = c/x", variables: ["a", "b", "c", "x"] },
    { id: "inverse", name: t("Inversamente proporcional", "Inversely proportional"), display: "a·b = c·x", variables: ["a", "b", "c", "x"] },
  ],
  solvers: [...rule3Solvers("direct"), ...rule3Solvers("inverse")],
  checks: [{ terms: [{ x: 1 }, { b: 1, c: 1, a: -1 }] }],
  conditions: [
    t("Direta: mais → mais (3 caixas custam 12 €, 7 custam 28 €).", "Direct: more → more (3 boxes cost 12 €, 7 cost 28 €)."),
    t("Inversa: mais → menos (4 pessoas fazem em 6 dias, 8 fazem em 3).", "Inverse: more → less (4 people take 6 days, 8 take 3)."),
  ],
};

export const EVERYDAY: readonly FormulaDef[] = [percent, change, adjust, margin, rule3];
