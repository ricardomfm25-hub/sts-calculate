import { POS, req, s, t, v } from "../build.js";
import { FormulaError, PI, n, sqrt, type Q } from "../../mathx.js";
import type { FormulaDef } from "../types.js";

const L = (id: string, symbol: string, pt: string, en: string) => v(id, symbol, t(pt, en), "length", "length.mm", POS);

function heron(a: Q, b: Q, c: Q): Q {
  if (a.cmp(b.add(c)) >= 0 || b.cmp(a.add(c)) >= 0 || c.cmp(a.add(b)) >= 0) throw new FormulaError("TRIANGLE_INEQUALITY");
  const sp = a.add(b).add(c).div(n(2));
  return sqrt(sp.mul(sp.sub(a)).mul(sp.sub(b)).mul(sp.sub(c)));
}

function innerSmaller(D: Q, d: Q): void {
  if (d.cmp(D) >= 0) throw new FormulaError("INNER_NOT_SMALLER", { inner: "d", outer: "D" });
}

const area: FormulaDef = {
  id: "geo.area",
  category: "geometry",
  name: t("Área e perímetro", "Area and perimeter"),
  aliases: ["area", "perimetro", "circulo", "retangulo", "triangulo", "coroa", "circle", "rectangle", "triangle", "annulus"],
  display: "A, P",
  variables: [
    v("A", "A", t("área", "area"), "area", "area.mm2", POS),
    v("P", "P", t("perímetro", "perimeter"), "length", "length.mm", POS),
    L("a", "a", "lado a", "side a"),
    L("b", "b", "lado b / base", "side b / base"),
    L("c", "c", "lado c", "side c"),
    L("h", "h", "altura", "height"),
    L("D", "D", "diâmetro (exterior)", "diameter (outer)"),
    L("d", "d", "diâmetro interior", "inner diameter"),
  ],
  variants: [
    { id: "rectangle", name: t("Retângulo", "Rectangle"), display: "A = a·b · P = 2(a + b)", variables: ["A", "P", "a", "b"] },
    { id: "circle", name: t("Círculo", "Circle"), display: "A = π·D²/4 · P = π·D", variables: ["A", "P", "D"] },
    { id: "triangle_bh", name: t("Triângulo (base e altura)", "Triangle (base and height)"), display: "A = b·h/2", variables: ["A", "b", "h"] },
    { id: "triangle_sides", name: t("Triângulo (3 lados)", "Triangle (3 sides)"), display: "A = √(s(s−a)(s−b)(s−c)) · P = a + b + c", variables: ["A", "P", "a", "b", "c"] },
    { id: "annulus", name: t("Coroa circular", "Annulus"), display: "A = π·(D² − d²)/4", variables: ["A", "D", "d"] },
  ],
  solvers: [
    s("A", ["a", "b"], "A = a · b", (x) => req(x, "a").mul(req(x, "b")), "rectangle"),
    s("P", ["a", "b"], "P = 2(a + b)", (x) => n(2).mul(req(x, "a").add(req(x, "b"))), "rectangle"),
    s("b", ["A", "a"], "b = A / a", (x) => req(x, "A").div(req(x, "a")), "rectangle"),
    s("a", ["A", "b"], "a = A / b", (x) => req(x, "A").div(req(x, "b")), "rectangle"),
    s("A", ["D"], "A = π·D²/4", (x) => PI.mul(req(x, "D").sq()).div(n(4)), "circle"),
    s("P", ["D"], "P = π·D", (x) => PI.mul(req(x, "D")), "circle"),
    s("D", ["A"], "D = √(4A/π)", (x) => sqrt(n(4).mul(req(x, "A")).div(PI)), "circle"),
    s("D", ["P"], "D = P/π", (x) => req(x, "P").div(PI), "circle"),
    s("A", ["b", "h"], "A = b·h/2", (x) => req(x, "b").mul(req(x, "h")).div(n(2)), "triangle_bh"),
    s("b", ["A", "h"], "b = 2A/h", (x) => n(2).mul(req(x, "A")).div(req(x, "h")), "triangle_bh"),
    s("h", ["A", "b"], "h = 2A/b", (x) => n(2).mul(req(x, "A")).div(req(x, "b")), "triangle_bh"),
    s("A", ["a", "b", "c"], "A = √(s(s−a)(s−b)(s−c)), s = (a+b+c)/2", (x) => heron(req(x, "a"), req(x, "b"), req(x, "c")), "triangle_sides"),
    s("P", ["a", "b", "c"], "P = a + b + c", (x) => {
      heron(req(x, "a"), req(x, "b"), req(x, "c")); // valida a desigualdade triangular
      return req(x, "a").add(req(x, "b")).add(req(x, "c"));
    }, "triangle_sides"),
    s("A", ["D", "d"], "A = π·(D² − d²)/4", (x) => {
      innerSmaller(req(x, "D"), req(x, "d"));
      return PI.mul(req(x, "D").sq().sub(req(x, "d").sq())).div(n(4));
    }, "annulus"),
  ],
  checks: [
    { variant: "rectangle", terms: [{ A: 1 }, { a: 1, b: 1 }] },
    { variant: "rectangle", terms: [{ P: 1 }, { a: 1 }, { b: 1 }] },
    { variant: "circle", terms: [{ A: 1 }, { D: 2 }] },
    { variant: "circle", terms: [{ P: 1 }, { D: 1 }] },
    { variant: "triangle_bh", terms: [{ A: 1 }, { b: 1, h: 1 }] },
    { variant: "triangle_sides", terms: [{ A: 2 }, { a: 4 }] },
    { variant: "triangle_sides", terms: [{ P: 1 }, { a: 1 }, { b: 1 }, { c: 1 }] },
    { variant: "annulus", terms: [{ A: 1 }, { D: 2 }, { d: 2 }] },
  ],
};

const volume: FormulaDef = {
  id: "geo.volume",
  category: "geometry",
  name: t("Volume e área de superfície", "Volume and surface area"),
  aliases: ["volume", "cilindro", "esfera", "cone", "paralelepipedo", "cylinder", "sphere", "box", "tanque", "tank", "capacidade"],
  display: "V, S",
  variables: [
    v("V", "V", t("volume", "volume"), "volume", "volume.L", POS),
    v("S", "S", t("área de superfície total", "total surface area"), "area", "area.m2", POS),
    v("a", "a", t("comprimento", "length"), "length", "length.mm", POS),
    v("b", "b", t("largura", "width"), "length", "length.mm", POS),
    v("c", "c", t("altura", "height"), "length", "length.mm", POS),
    v("D", "D", t("diâmetro", "diameter"), "length", "length.mm", POS),
    v("h", "h", t("altura", "height"), "length", "length.mm", POS),
  ],
  variants: [
    { id: "box", name: t("Paralelepípedo", "Rectangular box"), display: "V = a·b·c · S = 2(ab + bc + ac)", variables: ["V", "S", "a", "b", "c"] },
    { id: "cylinder", name: t("Cilindro", "Cylinder"), display: "V = π·D²·h/4 · S = π·D·h + π·D²/2", variables: ["V", "S", "D", "h"] },
    { id: "sphere", name: t("Esfera", "Sphere"), display: "V = π·D³/6 · S = π·D²", variables: ["V", "S", "D"] },
    { id: "cone", name: t("Cone", "Cone"), display: "V = π·D²·h/12 · S = π·r² + π·r·√(r² + h²)", variables: ["V", "S", "D", "h"] },
  ],
  solvers: [
    s("V", ["a", "b", "c"], "V = a·b·c", (x) => req(x, "a").mul(req(x, "b")).mul(req(x, "c")), "box"),
    s("S", ["a", "b", "c"], "S = 2(ab + bc + ac)", (x) => {
      const [a, b, c] = [req(x, "a"), req(x, "b"), req(x, "c")];
      return n(2).mul(a.mul(b).add(b.mul(c)).add(a.mul(c)));
    }, "box"),
    s("c", ["V", "a", "b"], "c = V / (a·b)", (x) => req(x, "V").div(req(x, "a").mul(req(x, "b"))), "box"),
    s("V", ["D", "h"], "V = π·D²·h/4", (x) => PI.mul(req(x, "D").sq()).mul(req(x, "h")).div(n(4)), "cylinder"),
    s("S", ["D", "h"], "S = π·D·h + π·D²/2", (x) => PI.mul(req(x, "D")).mul(req(x, "h")).add(PI.mul(req(x, "D").sq()).div(n(2))), "cylinder"),
    s("h", ["V", "D"], "h = 4V / (π·D²)", (x) => n(4).mul(req(x, "V")).div(PI.mul(req(x, "D").sq())), "cylinder"),
    s("V", ["D"], "V = π·D³/6", (x) => PI.mul(req(x, "D").sq().mul(req(x, "D"))).div(n(6)), "sphere"),
    s("S", ["D"], "S = π·D²", (x) => PI.mul(req(x, "D").sq()), "sphere"),
    s("V", ["D", "h"], "V = π·D²·h/12", (x) => PI.mul(req(x, "D").sq()).mul(req(x, "h")).div(n(12)), "cone"),
    s("S", ["D", "h"], "S = π·r² + π·r·√(r² + h²)", (x) => {
      const r = req(x, "D").div(n(2));
      return PI.mul(r.sq()).add(PI.mul(r).mul(sqrt(r.sq().add(req(x, "h").sq()))));
    }, "cone"),
    s("h", ["V", "D"], "h = 12V / (π·D²)", (x) => n(12).mul(req(x, "V")).div(PI.mul(req(x, "D").sq())), "cone"),
  ],
  checks: [
    { variant: "box", terms: [{ V: 1 }, { a: 1, b: 1, c: 1 }] },
    { variant: "box", terms: [{ S: 1 }, { a: 1, b: 1 }] },
    { variant: "cylinder", terms: [{ V: 1 }, { D: 2, h: 1 }] },
    { variant: "cylinder", terms: [{ S: 1 }, { D: 1, h: 1 }, { D: 2 }] },
    { variant: "sphere", terms: [{ V: 1 }, { D: 3 }] },
    { variant: "sphere", terms: [{ S: 1 }, { D: 2 }] },
    { variant: "cone", terms: [{ V: 1 }, { D: 2, h: 1 }] },
    { variant: "cone", terms: [{ S: 1 }, { D: 2 }, { D: 1, h: 1 }] },
  ],
  conditions: [t("Cone: reto, de base circular; S inclui a base.", "Cone: right circular; S includes the base.")],
};

const pythagoras: FormulaDef = {
  id: "geo.pythagoras",
  category: "geometry",
  name: t("Pitágoras", "Pythagoras"),
  aliases: ["hipotenusa", "cateto", "hypotenuse", "diagonal", "esquadro"],
  display: "c² = a² + b²",
  variables: [
    L("c", "c", "hipotenusa", "hypotenuse"),
    L("a", "a", "cateto a", "leg a"),
    L("b", "b", "cateto b", "leg b"),
  ],
  solvers: [
    s("c", ["a", "b"], "c = √(a² + b²)", (x) => sqrt(req(x, "a").sq().add(req(x, "b").sq()))),
    s("a", ["c", "b"], "a = √(c² − b²)", (x) => sqrt(req(x, "c").sq().sub(req(x, "b").sq()))),
    s("b", ["c", "a"], "b = √(c² − a²)", (x) => sqrt(req(x, "c").sq().sub(req(x, "a").sq()))),
  ],
  checks: [{ terms: [{ c: 2 }, { a: 2 }, { b: 2 }] }],
  conditions: [t("Triângulo retângulo; c é o lado oposto ao ângulo reto.", "Right triangle; c is the side opposite the right angle.")],
};

export const GEOMETRY: readonly FormulaDef[] = [area, volume, pythagoras];
