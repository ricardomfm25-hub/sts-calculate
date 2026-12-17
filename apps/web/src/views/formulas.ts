import {
  CATEGORIES, Rational, errorMessage, getConstant, getFormula, getKind, getUnit, parseUserNumber, resultIn, solvableTargets, solve,
  type FormulaDef, type FormulaInput, type VariableDef,
} from "@sts/calculate-engine";
import { badgeIcon, h, replace } from "../dom.js";
import { fmt, plain } from "../fmt.js";
import { L, t } from "../i18n.js";
import { getSettings, isFavorite, pushRecent, toggleFavorite } from "../store.js";
import { icon } from "../dom.js";
import { numberInput, screen, section, segmented, unitSelect } from "../ui.js";

export function formulasView(): HTMLElement {
  return screen(t("formulas"), { tab: "formulas" },
    CATEGORIES.map((c) =>
      h("section", { class: "section" },
        h("h2", { class: "label with-ic" }, badgeIcon(`c-${c.id}`), L(c.name)),
        h("ul", { class: "list card" }, c.formulas.map((f) =>
          h("li", {}, h("a", { class: "list-item", href: `#/f/${f.id}` }, h("span", {}, L(f.name)), h("small", { class: "mono" }, f.display))))),
      )),
  );
}

interface FieldState { text: string; unit: string }

export function formulaView(id: string): HTMLElement | null {
  const f: FormulaDef | undefined = getFormula(id);
  if (!f) return null;
  const lang = () => getSettings().lang;
  let variant: string | undefined = f.variants?.[0]?.id;
  let target = solvableTargets(f.id, variant)[0] as string;
  const fields: Record<string, FieldState> = Object.fromEntries(f.variables.map((x) => [x.id, { text: "", unit: x.defaultUnit }]));
  let outUnit = f.variables.find((x) => x.id === target)?.defaultUnit ?? "";
  const route = `#/f/${f.id}`;
  pushRecent({ route, label: L(f.name) });

  const variantBox = h("div", {});
  const targetBox = h("div", {});
  const fieldsBox = h("div", { class: "fields" });
  const resultBox = h("div", { class: "result card accent", "aria-live": "polite" });
  const varOf = (vid: string) => f.variables.find((x) => x.id === vid) as VariableDef;
  const varsInScope = () => (variant ? f.variants?.find((v) => v.id === variant)?.variables ?? [] : f.variables.map((x) => x.id));

  const favBtn = h("button", { type: "button", class: "icon-btn", "aria-label": t("addFav"),
    onclick: () => { toggleFavorite({ route, label: L(f.name) }); paintFav(); } });
  const paintFav = () => { favBtn.replaceChildren(icon("star", isFavorite(route))); favBtn.setAttribute("aria-pressed", String(isFavorite(route))); };

  function renderControls() {
    replace(variantBox, f!.variants
      ? segmented(t("variant"), f!.variants.map((v) => [v.id, L(v.name)] as [string, string]), variant as string, (v) => {
          variant = v;
          const targets = solvableTargets(f!.id, variant);
          if (!targets.includes(target)) target = targets[0] as string;
          outUnit = varOf(target).defaultUnit;
          renderControls();
          compute();
        })
      : null);
    const targets = solvableTargets(f!.id, variant);
    replace(targetBox, h("div", { class: "section" },
      h("h2", { class: "label" }, t("calculate")),
      h("div", { class: "chips", role: "group", "aria-label": t("calculate") }, targets.map((tg) =>
        h("button", { type: "button", class: "chip toggle mono", "aria-pressed": String(tg === target), title: L(varOf(tg).name),
          onclick: () => { target = tg; outUnit = varOf(tg).defaultUnit; renderControls(); compute(); } }, varOf(tg).symbol)))));
    replace(fieldsBox,
      h("p", { class: "muted small" }, t("leaveEmpty")),
      varsInScope().filter((vid) => vid !== target).map((vid) => {
        const x = varOf(vid);
        const st = fields[vid] as FieldState;
        const units = getKind(x.kind)?.units ?? [];
        return h("label", { class: "field" },
          h("span", {}, h("b", { class: "mono" }, x.symbol), " · ", L(x.name)),
          h("span", { class: "pair" },
            numberInput(st.text, (v) => { st.text = v; compute(); }, `${x.symbol} — ${L(x.name)}`, { class: "grow", ...(x.list ? { placeholder: t("listHint"), inputmode: "text" } : {}) }),
            units.length > 1 ? unitSelect(x.kind, st.unit, (u) => { st.unit = u; compute(); }, `${x.symbol} — ${t("unit")}`) : (units[0]?.symbol ? h("span", { class: "unit-tag" }, units[0].symbol) : null),
          ),
          x.note ? h("small", { class: "muted" }, L(x.note)) : null,
        );
      }),
    );
  }

  function compute() {
    const inputs: Record<string, FormulaInput> = {};
    for (const vid of varsInScope()) {
      if (vid === target) continue;
      const x = varOf(vid);
      const st = fields[vid] as FieldState;
      if (!st.text.trim()) continue;
      if (x.list) {
        const parts = st.text.split(";").map((p) => p.trim()).filter(Boolean);
        const values: Rational[] = [];
        for (const p of parts) {
          const r = parseUserNumber(p, lang());
          if (!r.ok) return replace(resultBox, h("p", { class: "error", role: "alert" }, `${x.symbol}: ${errorMessage(r.error, lang())}`));
          values.push(r.value);
        }
        inputs[vid] = { value: values, unit: st.unit };
      } else {
        const r = parseUserNumber(st.text, lang());
        if (!r.ok) return replace(resultBox, h("p", { class: "error", role: "alert" }, `${x.symbol}: ${errorMessage(r.error, lang())}`));
        inputs[vid] = { value: r.value, unit: st.unit };
      }
    }
    const tv = varOf(target);
    if (Object.keys(inputs).length === 0) {
      return replace(resultBox, h("p", { class: "muted" }, t("enterValues")), expressionHint());
    }
    const res = solve({ formula: f!.id, ...(variant ? { variant } : {}), target, inputs });
    if (!res.ok) {
      const soft = res.error.code === "MISSING_INPUT";
      return replace(resultBox, h("p", { class: soft ? "muted" : "error", role: soft ? "status" : "alert" }, errorMessage(res.error, lang())), expressionHint());
    }
    const conv = resultIn(res.value, outUnit);
    if (!conv.ok) return replace(resultBox, h("p", { class: "error", role: "alert" }, errorMessage(conv.error, lang())));
    const out = fmt(conv.value.value, conv.value.exact ? undefined : res.value.reliableDigits ?? 40);
    const exactNow = conv.value.exact && out.exact;
    const unit = getUnit(outUnit);
    const text = `${out.text}${unit?.def.symbol ? " " + unit.def.symbol : ""}`;
    const units = getKind(tv.kind)?.units ?? [];
    replace(resultBox,
      h("span", { class: "label light" }, `${tv.symbol} · ${L(tv.name)}`),
      h("output", { class: "big light" }, h("span", { class: "rel" }, exactNow ? "=" : "≈"), text),
      units.length > 1 ? h("label", { class: "field light-field" }, h("span", {}, t("unit")), unitSelect(tv.kind, outUnit, (u) => { outUnit = u; compute(); }, t("unit"))) : null,
      h("span", { class: "mono light-muted" }, res.value.expression),
      h("span", { class: "light-muted small" }, exactNow ? t("exact") : conv.value.exact ? t("rounded") : t("approx")),
      res.value.ignoredInputs.length ? h("span", { class: "light-muted small" }, `${t("ignored")}: ${res.value.ignoredInputs.map((i) => varOf(i).symbol).join(", ")}`) : null,
      h("button", { type: "button", class: "btn light", onclick: (e: Event) => {
        navigator.clipboard?.writeText(plain(text)).then(() => { (e.target as HTMLElement).textContent = t("copied"); }).catch(() => undefined);
      } }, t("copy")),
    );
  }

  const expressionHint = () => {
    const v = f!.variants?.find((x) => x.id === variant);
    return h("span", { class: "mono light-muted" }, v ? v.display : f!.display);
  };

  renderControls();
  paintFav();
  const view = screen(L(f.name), { icon: `c-${f.category}`, back: "#/formulas", actions: favBtn, tab: "formulas" },
    variantBox, targetBox, fieldsBox, resultBox,
    f.conditions?.length ? section(t("conditions"), h("ul", { class: "bullets" }, f.conditions.map((c) => h("li", {}, L(c))))) : null,
    f.constants?.length ? section(t("constants"), h("ul", { class: "bullets" }, f.constants.map((cid) => {
      const c = getConstant(cid);
      return c ? h("li", {}, `${c.symbol} = ${c.value.replace(".", lang() === "pt" ? "," : ".")} ${getUnit(c.unit)?.def.symbol ?? ""} — ${L(c.name)} (${c.source})`) : null;
    }))) : null,
  );
  compute();
  return view;
}
