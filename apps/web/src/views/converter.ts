import { Rational, convert, errorMessage, getUnit, listGroups, parseUserNumber, type Conversion, type KindDef, type Result } from "@sts/calculate-engine";
import { h, icon, replace } from "../dom.js";
import { fmt, plain } from "../fmt.js";
import { L, t } from "../i18n.js";
import { getSettings, isFavorite, pushRecent, toggleFavorite } from "../store.js";
import { numberInput, screen, section, segmented, unitSelect } from "../ui.js";

/** Pares por defeito mais úteis por grandeza (de → para). */
const DEFAULT_PAIR: Record<string, [string, string]> = {
  speed: ["speed.kt", "speed.km_h"], length: ["length.ft", "length.m"], mass: ["mass.lb", "mass.kg"],
  force: ["force.lbf", "force.N"], pressure: ["pressure.bar", "pressure.psi"], temperature: ["temperature.C", "temperature.F"],
  temperature_diff: ["temperature_diff.C", "temperature_diff.F"], power: ["power.kW", "power.hp"], energy: ["energy.kWh", "energy.MJ"],
  torque: ["torque.Nm", "torque.lbfft"], area: ["area.m2", "area.ft2"], volume: ["volume.L", "volume.gal_us"],
  flow_volume: ["flow_volume.L_min", "flow_volume.m3_h"], flow_mass: ["flow_mass.kg_h", "flow_mass.lb_h"],
  frequency: ["frequency.Hz", "frequency.kHz"], rotational_speed: ["rotational_speed.rpm", "rotational_speed.rad_s"],
  time: ["time.h", "time.min"], acceleration: ["acceleration.gn", "acceleration.m_s2"], density: ["density.kg_m3", "density.lb_ft3"],
};

function pairFor(kind: KindDef): [string, string] {
  const p = DEFAULT_PAIR[kind.id];
  if (p) return p;
  return [kind.units[1]?.id ?? kind.siUnit, kind.siUnit];
}

export function converterView(groupId: string, params: URLSearchParams): HTMLElement | null {
  const group = listGroups().find((g) => g.id === groupId);
  if (!group) return null;
  const lang = () => getSettings().lang;

  const requested = params.get("from") ? getUnit(params.get("from") as string) : undefined;
  let kind: KindDef = group.kinds.find((k) => k.id === (requested?.kind.id ?? params.get("kind"))) ?? (group.kinds[0] as KindDef);
  let [from, to] = pairFor(kind);
  if (requested && requested.kind.id === kind.id) {
    const pair = pairFor(kind);
    from = requested.def.id;
    if (to === from) to = pair[0] !== from ? pair[0] : (kind.units.find((u) => u.id !== from)?.id ?? from);
  }
  const toParam = params.get("to");
  if (toParam && getUnit(toParam)?.kind.id === kind.id) to = toParam;
  const v = params.get("v");
  let value = v && v.length <= 40 ? v : "1";
  let ambient = "";
  let copied = false;

  const route = () => `#/c/${group.id}?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`;
  const label = () => `${getUnit(from)?.def.symbol} → ${getUnit(to)?.def.symbol}`;

  const resultBox = h("div", { class: "result", "aria-live": "polite" });
  const allBox = h("div", { class: "card list-card" });
  const ambientBox = h("div", {});
  const kindBox = h("div", {});
  const fromSel = h("div", { class: "unit-slot" });
  const toSel = h("div", { class: "unit-slot" });
  const favBtn = h("button", { type: "button", class: "icon-btn", "aria-label": t("addFav"), onclick: () => { toggleFavorite({ route: route(), label: label() }); update(); } });

  function compute(target: string): Result<Conversion> | undefined {
    const parsed = parseUserNumber(value, lang());
    if (!parsed.ok) return parsed;
    const amb = ambient.trim() ? parseUserNumber(ambient, lang()) : undefined;
    if (amb && !amb.ok) return amb;
    // A atmosfera é escrita em kPa (unidade mais comum para este valor) e passada ao motor em Pa.
    return convert(parsed.value, from, target, amb?.ok ? { ambientPressurePa: amb.value.mul(Rational.of(1000)) } : {});
  }

  function renderSelectors() {
    replace(fromSel, unitSelect(kind.id, from, (id) => { from = id; update(); }, t("from")));
    replace(toSel, unitSelect(kind.id, to, (id) => { to = id; update(); }, t("to")));
    replace(kindBox, group!.kinds.length > 1
      ? segmented(t("quantity"), group!.kinds.map((k) => [k.id, L(k.name)] as [string, string]), kind.id, (id) => {
          kind = group!.kinds.find((k) => k.id === id) as KindDef;
          [from, to] = pairFor(kind);
          renderSelectors();
          update();
        })
      : null);
  }

  function update() {
    copied = false;
    const r = compute(to);
    favBtn.replaceChildren(icon("star", isFavorite(route())));
    favBtn.setAttribute("aria-pressed", String(isFavorite(route())));

    const needsAmbient = r && !r.ok && (r.error.code === "PRESSURE_REFERENCE_REQUIRED" || r.error.code === "INVALID_AMBIENT_PRESSURE") || ambient.trim() !== "";
    const refs = [getUnit(from)?.def.pressureRef, getUnit(to)?.def.pressureRef];
    replace(ambientBox, needsAmbient || (refs[0] && refs[1] && refs[0] !== refs[1])
      ? h("label", { class: "field" }, h("span", {}, `${t("ambient")} · kPa`),
          numberInput(ambient, (v) => { ambient = v; refreshResult(); }, t("ambient"), { placeholder: lang() === "pt" ? "ex.: 101,325" : "e.g. 101.325" }))
      : null);
    refreshResult();
    if (r?.ok) pushRecent({ route: route(), label: label() });
  }

  function refreshResult() {
    const r = compute(to);
    if (!r) return;
    if (!r.ok) {
      replace(resultBox, h("p", { class: "error", role: "alert" }, errorMessage(r.error, lang())));
    } else {
      const f = fmt(r.value.value, r.value.exact ? undefined : 40);
      const exactNow = r.value.exact && f.exact;
      const text = `${f.text} ${r.value.to.def.symbol}`;
      const copyBtn: HTMLButtonElement = h("button", { type: "button", class: "btn", onclick: async () => {
        try { await navigator.clipboard.writeText(plain(text)); copied = true; copyBtn.textContent = t("copied"); } catch { /* sem permissão */ }
      } }, copied ? t("copied") : t("copy"));
      replace(resultBox,
        h("output", { class: "big" }, h("span", { class: "rel" }, exactNow ? "=" : "≈"), text),
        h("div", { class: "result-meta" }, h("span", { class: "badge" }, exactNow ? t("exact") : r.value.exact ? t("rounded") : t("approx")), copyBtn),
        r.value.pressureRef ? h("small", { class: "muted" }, r.value.pressureRef === "abs" ? "abs" : lang() === "pt" ? "relativa" : "gauge") : null,
        getUnit(to)?.def.note ? h("small", { class: "muted" }, L(getUnit(to)!.def.note!)) : null,
      );
    }
    replace(allBox, kind.units.map((u) => {
      const rr = compute(u.id);
      const txt = rr?.ok ? fmt(rr.value.value, rr.value.exact ? undefined : 40).text : "—";
      return h("button", { type: "button", class: "list-row" + (u.id === to ? " on" : ""), onclick: () => { to = u.id; renderSelectors(); update(); } },
        h("span", {}, L(u.name)), h("span", { class: "mono" }, `${txt} `, h("span", { class: "muted" }, u.symbol)));
    }));
  }

  const input = numberInput(value, (v) => { value = v; refreshResult(); }, t("value"), { class: "big-input" });

  renderSelectors();
  const view = screen(L(group.name), { icon: `g-${group.id}`, back: "#/", actions: favBtn, tab: "convert" },
    kindBox,
    h("div", { class: "card" },
      h("div", { class: "pair" }, h("label", { class: "field grow" }, h("span", {}, t("value")), input), h("div", { class: "field" }, h("span", {}, t("from")), fromSel)),
      h("div", { class: "swap-row" }, h("button", { type: "button", class: "icon-btn round", "aria-label": t("swap"), onclick: () => { [from, to] = [to, from]; renderSelectors(); update(); } }, icon("swap"))),
      h("div", { class: "field wide-select" }, h("span", {}, t("to")), toSel),
      h("div", { class: "field" }, h("span", {}, t("result")), resultBox),
      ambientBox,
      kind.note ? h("p", { class: "muted small" }, L(kind.note)) : null,
    ),
    section(t("allUnits"), allBox),
  );
  update();
  return view;
}
