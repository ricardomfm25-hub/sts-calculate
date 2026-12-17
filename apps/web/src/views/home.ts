import { CURRENCIES, getFormula, listGroups, searchFormulas, searchUnits, getUnit, normalize } from "@sts/calculate-engine";
import { h, icon, replace } from "../dom.js";
import { L, t } from "../i18n.js";
import { getFavorites, getRecents, getSettings } from "../store.js";
import { screen, section } from "../ui.js";

const GROUP_HINTS: Record<string, string> = {
  speed: "kt · km/h", length: "ft · m · NM", mass: "kg · lb · t", force: "N · lbf · kgf", pressure: "bar · psi · Pa",
  temperature: "°C · °F · K", power: "kW · hp · TR", energy: "kWh · J · BTU", torque: "N·m · lbf·ft", area: "m² · ft² · ha",
  volume: "L · gal · m³", flow: "L/min · m³/h", rotation: "rpm · rad/s", time: "s · min · h", electricity: "V · A · Ω",
  acceleration: "m/s² · g", density: "kg/m³ · lb/ft³",
};

const CURRENCY_WORDS = ["moeda", "cambio", "currency", "exchange", "eur", "usd", "gbp", "dolar", "dollar", "euro", "libra", "pound"];

export function homeView(): HTMLElement {
  const results = h("div", { class: "search-results", "aria-live": "polite" });

  const runSearch = (q: string) => {
    if (!q.trim()) return replace(results);
    const lang = getSettings().lang;
    const items: { href: string; title: string; sub: string; score: number }[] = [];
    const nq = normalize(q);
    const currencyHit = nq.length >= 2 && (CURRENCY_WORDS.some((w) => w.startsWith(nq) || nq.startsWith(w)) || CURRENCIES.some((c) => c.code.toLowerCase() === nq));
    if (currencyHit) {
      items.push({ href: "#/currency", title: t("currency"), sub: t("currencyUnits"), score: 95 });
    }
    for (const hit of searchFormulas(q, lang, 5)) {
      const f = getFormula(hit.formulaId);
      if (f) items.push({ href: `#/f/${f.id}`, title: L(f.name), sub: f.display, score: hit.score });
    }
    for (const hit of searchUnits(q, lang, 8)) {
      const u = getUnit(hit.unitId);
      if (u) items.push({ href: `#/c/${u.group.id}?from=${encodeURIComponent(u.def.id)}`, title: `${u.def.symbol} · ${L(u.def.name)}`, sub: L(u.kind.name), score: hit.score });
    }
    items.sort((a, b) => b.score - a.score);
    replace(results, items.length
      ? h("ul", { class: "list" }, items.slice(0, 12).map((i) => h("li", {}, h("a", { class: "list-item", href: i.href }, h("span", {}, i.title), h("small", {}, i.sub)))))
      : h("p", { class: "muted" }, t("noResults")));
  };

  const favs = getFavorites();
  const recents = getRecents().filter((r) => !favs.some((f) => f.route === r.route));
  const chips = (items: { route: string; label: string }[]) =>
    h("div", { class: "chips" }, items.map((i) => h("a", { class: "chip", href: i.route }, i.label)));

  const tiles = [
    ...listGroups().map((g) => ({ href: `#/c/${g.id}`, name: L(g.name), hint: GROUP_HINTS[g.id] ?? "" })),
    { href: "#/currency", name: t("currency"), hint: t("currencyUnits") },
  ];

  return screen(t("homeTitle"), { tab: "convert", actions: h("a", { class: "pill", href: "#/settings" }, getSettings().lang.toUpperCase()) },
    h("label", { class: "search" },
      h("span", { class: "sr" }, t("search")),
      icon("search"),
      h("input", { type: "search", placeholder: t("searchPh"), autocomplete: "off", oninput: (e: Event) => runSearch((e.target as HTMLInputElement).value) }),
    ),
    results,
    favs.length ? section(t("favorites"), chips(favs)) : null,
    recents.length ? section(t("recents"), chips(recents)) : null,
    section(`${t("conversions")} · ${tiles.length}`,
      h("div", { class: "tiles" }, tiles.map((g) => h("a", { class: "tile", href: g.href }, h("span", {}, g.name), h("small", {}, g.hint)))),
    ),
  );
}
