import { Rational, convert, listFormulas, listUnits } from "@sts/calculate-engine";
import { h, replace } from "../dom.js";
import { fmt } from "../fmt.js";
import { t } from "../i18n.js";
import { clearUserData, getSettings, updateSettings, type Settings } from "../store.js";
import { screen, section, segmented, switchRow } from "../ui.js";

export const APP_VERSION = "0.1.0";

export function settingsView(): HTMLElement {
  const body = h("div", { class: "stack" });
  let cleared = false;

  function paint() {
    const s = getSettings();
    const max = s.mode === "significant" ? 15 : 12;
    const min = s.mode === "significant" ? 1 : 0;
    const ex = [
      `1 bar = ${(() => { const r = convert(Rational.ONE, "pressure.bar", "pressure.psi"); return r.ok ? fmt(r.value.value).text : "—"; })()} psi`,
      `35000 ft = ${fmt(Rational.parse("10668")).text} m`,
      `1 µF = ${fmt(Rational.parse("0.000001")).text} F`,
    ];
    replace(body,
      section(t("general"),
        h("div", { class: "card" },
          h("div", { class: "field" }, h("span", {}, t("language")), segmented<Settings["lang"]>(t("language"), [["pt", "Português"], ["en", "English"]], s.lang, (lang) => updateSettings({ lang }))),
          h("div", { class: "field" }, h("span", {}, t("theme")), segmented<Settings["theme"]>(t("theme"), [["dark", t("dark")], ["light", t("light")], ["system", t("system")]], s.theme, (theme) => updateSettings({ theme }))),
          h("p", { class: "muted small flush" }, t("generalHint")),
        ),
      ),
      h("h2", { class: "label section-title" }, t("calcPrefs")),
      section(t("precision"),
        h("div", { class: "card" },
          segmented<Settings["mode"]>(t("precision"), [["significant", t("significant")], ["decimals", t("decimals")]], s.mode, (mode) => updateSettings({ mode })),
          h("div", { class: "row" },
            h("span", { class: "row-text" }, s.mode === "significant" ? t("digitsSig") : t("digitsDec")),
            h("button", { type: "button", class: "icon-btn round", "aria-label": t("less"), disabled: s.digits <= min, onclick: () => updateSettings({ digits: s.digits - 1 }) }, "−"),
            h("output", { class: "mono digits" }, String(s.digits)),
            h("button", { type: "button", class: "icon-btn round", "aria-label": t("more"), disabled: s.digits >= max, onclick: () => updateSettings({ digits: s.digits + 1 }) }, "+"),
          ),
          h("div", { class: "card soft mono" }, h("small", { class: "muted" }, t("example")), ex.map((e) => h("div", {}, e))),
        ),
      ),
      section("",
        h("div", { class: "card list-card" },
          switchRow(t("grouping"), t("groupingHint"), s.group, () => updateSettings({ group: !s.group })),
          switchRow(t("scientific"), t("scientificHint"), s.sci, () => updateSettings({ sci: !s.sci })),
        ),
      ),
      section(t("data"),
        h("button", { type: "button", class: "btn wide danger", onclick: () => { clearUserData(); cleared = true; paint(); } }, cleared ? t("cleared") : t("clear")),
        h("p", { class: "muted small" }, t("dataHint")),
      ),
      h("p", { class: "muted small mono" }, `STS Calculate ${APP_VERSION} · ${listUnits().length} · ${listFormulas().length} · offline`),
    );
  }
  paint();
  return screen(t("settings"), { tab: "settings" }, body);
}
