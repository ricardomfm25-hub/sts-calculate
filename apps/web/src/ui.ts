import { getKind } from "@sts/calculate-engine";
import { badgeIcon, h, icon, type Child } from "./dom.js";
import { L, t, type StringKey } from "./i18n.js";
import { envBadge, productSwitcher } from "./products.js";

export function screen(title: string, opts: { back?: string; actions?: Child; tab?: "convert" | "formulas" | "library" | "settings"; icon?: string } = {}, ...body: Child[]): HTMLElement {
  return h("div", { class: "screen" },
    h("header", { class: "bar" },
      opts.back
        ? h("a", { class: "icon-btn", href: opts.back, "aria-label": t("back") }, icon("back"))
        : h("span", { class: "logo-mark" }, h("img", { src: "./icons/sts-logo.png", alt: "STS", width: "57", height: "38" })),
      h("div", { class: "bar-main" },
        h("div", { class: "kicker" }, productSwitcher(), envBadge()),
        h("h1", { class: opts.icon ? "with-ic" : undefined }, opts.icon ? badgeIcon(opts.icon) : null, title),
      ),
      h("div", { class: "bar-actions" }, opts.actions ?? null),
    ),
    h("main", { class: "content", id: "main", tabindex: "-1" }, ...body),
    tabbar(opts.tab),
  );
}

export function tabbar(active?: string): HTMLElement {
  const item = (id: "convert" | "formulas" | "library" | "settings", href: string, label: StringKey, ic: string) =>
    h("a", { class: "tab" + (active === id ? " on" : ""), href, ...(active === id ? { "aria-current": "page" } : {}) }, icon(ic), t(label));
  return h("nav", { class: "tabs", "aria-label": "Menu" },
    item("convert", "#/", "convert", "convert"),
    item("formulas", "#/formulas", "formulas", "formulas"),
    item("library", "#/library", "library", "library"),
    item("settings", "#/settings", "settings", "settings"),
  );
}

export function section(title: string, ...body: Child[]): HTMLElement {
  return h("section", { class: "section" }, title ? h("h2", { class: "label" }, title) : null, ...body);
}

/** Controlo segmentado acessível (botões com aria-pressed). */
export function segmented<T extends string>(label: string, options: [T, string][], value: T, onPick: (v: T) => void): HTMLElement {
  return h("div", { class: "seg", role: "group", "aria-label": label },
    options.map(([v, text]) =>
      h("button", { type: "button", "aria-pressed": String(v === value), onclick: () => onPick(v) }, text),
    ),
  );
}

/** Seletor de unidade de uma grandeza (mostra símbolo e nome). */
export function unitSelect(kindId: string, value: string, onChange: (id: string) => void, label: string): HTMLSelectElement {
  const kind = getKind(kindId);
  const sel = h("select", { "aria-label": label, onchange: (e: Event) => onChange((e.target as HTMLSelectElement).value) },
    (kind?.units ?? []).map((u) => h("option", { value: u.id, selected: u.id === value }, !u.symbol || u.symbol === L(u.name) ? L(u.name) : `${u.symbol} · ${L(u.name)}`)),
  );
  sel.value = value;
  return sel;
}

/** Campo numérico com teclado decimal. */
export function numberInput(value: string, onInput: (v: string) => void, label: string, extra: Record<string, unknown> = {}): HTMLInputElement {
  return h("input", {
    type: "text", inputmode: "decimal", autocomplete: "off", spellcheck: "false",
    "aria-label": label, value, oninput: (e: Event) => onInput((e.target as HTMLInputElement).value), ...extra,
  });
}

export function switchRow(label: string, hint: string, on: boolean, onToggle: () => void): HTMLElement {
  return h("div", { class: "row" },
    h("span", { class: "row-text" }, h("span", {}, label), h("small", {}, hint)),
    h("button", { type: "button", role: "switch", "aria-checked": String(on), "aria-label": label, class: "switch", onclick: onToggle }, h("span", {})),
  );
}
