import {
  CURRENCIES, convert, getFormula, getUnit, listGroups, normalize, parseQuickQuery, searchFormulas, searchUnits,
} from "@sts/calculate-engine";
import { badgeIcon, h, icon, replace } from "../dom.js";
import { fmt } from "../fmt.js";
import { L, t } from "../i18n.js";
import { getFavorites, getRecents, getSettings } from "../store.js";
import { screen, section } from "../ui.js";

const GROUP_HINTS: Record<string, string> = {
  speed: "kt · km/h", length: "ft · m · NM", mass: "kg · lb · t", force: "N · lbf · kgf", pressure: "bar · psi · Pa",
  temperature: "°C · °F · K", power: "kW · hp · TR", energy: "kWh · J · BTU", torque: "N·m · lbf·ft", area: "m² · ft² · ha",
  volume: "L · gal · m³", flow: "L/min · m³/h", rotation: "rpm · rad/s", time: "s · min · h", electricity: "V · A · Ω",
  acceleration: "m/s² · g", density: "kg/m³ · lb/ft³",
};

const CURRENCY_WORDS = ["moeda", "moedas", "cambio", "currency", "exchange", "dinheiro", "money", "dolar", "dollar", "euro", "libra", "pound", "iene", "yen", "franco"];

/** Ícone de cada grupo de unidades e de cada categoria de fichas. */
export const groupIcon = (groupId: string) => `g-${groupId}`;
export const categoryIcon = (categoryId: string) => `c-${categoryId}`;

interface Item { href: string; title: string; sub: string; score: number; ic: string }

export function homeView(): HTMLElement {
  const results = h("div", { class: "search-results", "aria-live": "polite" });
  const tips = h("p", { class: "muted small search-tips" }, t("searchTips"));

  const quickCard = (q: string) => {
    const lang = getSettings().lang;
    const quick = parseQuickQuery(q, lang);
    if (!quick) return null;
    const from = getUnit(quick.fromId);
    if (!from) return null;
    const toId = quick.toId ?? defaultTarget(quick.fromId);
    const to = toId ? getUnit(toId) : undefined;
    const r = to ? convert(quick.value, quick.fromId, to.def.id) : undefined;
    const href = `#/c/${from.group.id}?from=${encodeURIComponent(quick.fromId)}${to ? `&to=${encodeURIComponent(to.def.id)}` : ""}&v=${encodeURIComponent(quick.valueText)}`;
    const f = r?.ok ? fmt(r.value.value, r.value.exact ? undefined : 40) : undefined;
    const value = r?.ok && f ? `${r.value.exact && f.exact ? "=" : "≈"} ${f.text} ${r.value.to.def.symbol}` : "";
    return h("a", { class: "quick card accent", href },
      badgeIcon(groupIcon(from.group.id)),
      h("span", { class: "quick-main" },
        h("small", {}, t("quickTitle"), " · ", L(from.kind.name)),
        h("b", { class: "mono" }, `${quick.valueText} ${from.def.symbol} `, value),
        h("small", { class: "muted" }, t("quickOpen")),
      ),
      icon("arrow"),
    );
  };

  const runSearch = (q: string) => {
    tips.hidden = q.trim() !== "";
    if (!q.trim()) return replace(results);
    const lang = getSettings().lang;
    const items: Item[] = [];
    const nq = normalize(q);

    for (const g of listGroups()) {
      const names = [g.name.pt, g.name.en].map(normalize);
      const score = names.includes(nq) ? 98 : nq.length >= 3 && names.some((n) => n.startsWith(nq)) ? 75 : 0;
      if (score) items.push({ href: `#/c/${g.id}`, title: L(g.name), sub: GROUP_HINTS[g.id] ?? "", score, ic: groupIcon(g.id) });
    }
    const currencyHit = nq.length >= 2 && (CURRENCY_WORDS.some((w) => w.startsWith(nq) || nq.startsWith(w)) || CURRENCIES.some((c) => c.code.toLowerCase() === nq));
    if (currencyHit) items.push({ href: "#/currency", title: t("currency"), sub: t("currencyUnits"), score: 95, ic: "g-currency" });
    for (const hit of searchFormulas(q, lang, 6)) {
      const f = getFormula(hit.formulaId);
      if (f) items.push({ href: `#/f/${f.id}`, title: L(f.name), sub: f.display, score: hit.score, ic: categoryIcon(f.category) });
    }
    for (const hit of searchUnits(q, lang, 10)) {
      const u = getUnit(hit.unitId);
      if (u) items.push({ href: `#/c/${u.group.id}?from=${encodeURIComponent(u.def.id)}`, title: `${u.def.symbol} · ${L(u.def.name)}`, sub: L(u.kind.name), score: hit.score, ic: groupIcon(u.group.id) });
    }
    items.sort((a, b) => b.score - a.score);
    const seen = new Set<string>();
    const unique = items.filter((i) => !seen.has(i.href) && seen.add(i.href));
    const quick = quickCard(q);
    replace(results,
      quick,
      unique.length
        ? h("ul", { class: "list card" }, unique.slice(0, 12).map((i) =>
            h("li", {}, h("a", { class: "list-item with-ic", href: i.href }, badgeIcon(i.ic), h("span", { class: "li-text" }, h("span", {}, i.title), h("small", {}, i.sub))))))
        : quick ? null : h("p", { class: "muted" }, t("noResults")));
  };

  const favs = getFavorites();
  const recents = getRecents().filter((r) => !favs.some((f) => f.route === r.route));
  const chips = (items: { route: string; label: string }[]) =>
    h("div", { class: "chips" }, items.map((i) => h("a", { class: "chip", href: i.route }, i.label)));

  const tiles = [
    ...listGroups().map((g) => ({ href: `#/c/${g.id}`, name: L(g.name), hint: GROUP_HINTS[g.id] ?? "", ic: groupIcon(g.id) })),
    { href: "#/currency", name: t("currency"), hint: t("currencyUnits"), ic: "g-currency" },
  ];

  const input = h("input", {
    type: "search", placeholder: t("searchPh"), autocomplete: "off", enterkeyhint: "go",
    oninput: (e: Event) => runSearch((e.target as HTMLInputElement).value),
    onkeydown: (e: KeyboardEvent) => {
      if (e.key === "Enter") {
        const first = results.querySelector<HTMLAnchorElement>("a[href]");
        if (first) { e.preventDefault(); location.hash = first.getAttribute("href") as string; }
      } else if (e.key === "Escape") {
        (e.target as HTMLInputElement).value = "";
        runSearch("");
      }
    },
  });

  return screen(t("homeTitle"), { tab: "convert", actions: h("a", { class: "pill", href: "#/settings" }, getSettings().lang.toUpperCase()) },
    h("label", { class: "search" }, h("span", { class: "sr" }, t("search")), icon("search"), input),
    tips,
    results,
    favs.length ? section(t("favorites"), chips(favs)) : null,
    recents.length ? section(t("recents"), chips(recents)) : null,
    section(`${t("conversions")} · ${tiles.length}`,
      h("div", { class: "tiles" }, tiles.map((g) => h("a", { class: "tile", href: g.href }, badgeIcon(g.ic), h("span", {}, g.name), h("small", {}, g.hint)))),
    ),
  );
}

/** Destino por defeito quando só se escreve a origem ("12 kt"): a unidade SI, ou a 2.ª da lista se a origem já for SI. */
function defaultTarget(fromId: string): string | undefined {
  const u = getUnit(fromId);
  if (!u) return undefined;
  if (u.kind.siUnit !== fromId) return u.kind.siUnit;
  return u.kind.units.find((x) => x.id !== fromId)?.id;
}
