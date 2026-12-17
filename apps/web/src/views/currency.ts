import {
  CURRENCIES, convertWithEcb, convertWithManualRate, errorMessage, formatRational, getCurrency, parseEcbDailyXml, parseUserNumber,
  roundToMinorUnits, roundToSignificant, type CurrencyConversion, type RateTable, type Result,
} from "@sts/calculate-engine";
import { h, icon, replace } from "../dom.js";
import { plain } from "../fmt.js";
import { L, t } from "../i18n.js";
import { getSettings, pushRecent, readCache, writeCache } from "../store.js";
import { numberInput, screen, segmented } from "../ui.js";

interface Cached { payload: string; fetchedAt: string }

/** Endereço do serviço de taxas (config.js). Vazio = serviço ainda não ligado. */
function ratesUrl(): string {
  const cfg = (globalThis as { STS_CONFIG?: { ratesUrl?: string } }).STS_CONFIG;
  return typeof cfg?.ratesUrl === "string" ? cfg.ratesUrl : "";
}

function cachedTable(): RateTable | undefined {
  const c = readCache<Cached>("ecb");
  if (!c?.payload) return undefined;
  const r = parseEcbDailyXml(c.payload);
  return r.ok ? r.value.table : undefined;
}

export function currencyView(): HTMLElement {
  const lang = () => getSettings().lang;
  let table = cachedTable();
  let source: "ecb" | "manual" = table ? "ecb" : "manual";
  let amount = "100";
  let from = "EUR";
  let to = "USD";
  let manual = "";
  let status = "";
  pushRecent({ route: "#/currency", label: t("currency") });

  const sourceBox = h("div", {});
  const manualBox = h("div", {});
  const resultBox = h("div", { class: "result", "aria-live": "polite" });
  const infoBox = h("div", { class: "card soft" });

  const select = (value: string, onChange: (v: string) => void, label: string) => {
    const s = h("select", { "aria-label": label, onchange: (e: Event) => onChange((e.target as HTMLSelectElement).value) },
      CURRENCIES.map((c) => h("option", { value: c.code, selected: c.code === value }, `${c.code} · ${L(c.name)}`)));
    s.value = value;
    return s;
  };
  const fromSlot = h("div", { class: "unit-slot" });
  const toSlot = h("div", { class: "unit-slot" });

  async function refresh() {
    const url = ratesUrl();
    if (!url) { status = t("noService"); return paint(); }
    try {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      const body = (await res.json()) as { payload?: unknown };
      const payload = typeof body.payload === "string" ? body.payload : "";
      const parsed = payload ? parseEcbDailyXml(payload) : undefined;
      if (!res.ok || !parsed?.ok) throw new Error("invalid");
      writeCache("ecb", { payload, fetchedAt: new Date().toISOString() } satisfies Cached);
      table = parsed.value.table;
      source = "ecb";
      status = "";
    } catch {
      status = table ? t("fetchFailed") : t("noService");
    }
    paint();
  }

  function compute(): Result<CurrencyConversion> | undefined {
    const a = parseUserNumber(amount, lang());
    if (!a.ok) return a;
    if (source === "manual") {
      if (!manual.trim()) return undefined;
      const r = parseUserNumber(manual, lang());
      if (!r.ok) return r;
      return convertWithManualRate(a.value, from, to, r.value);
    }
    if (!table) return undefined;
    return convertWithEcb(a.value, from, to, table);
  }

  function paint() {
    replace(sourceBox, segmented(t("rateEcb"), [["ecb", t("rateEcb")], ["manual", t("rateManual")]], source, (s) => { source = s; paint(); }));
    replace(fromSlot, select(from, (v) => { from = v; paint(); }, t("from")));
    replace(toSlot, select(to, (v) => { to = v; paint(); }, t("to")));
    replace(manualBox, source === "manual"
      ? h("label", { class: "field" }, h("span", {}, t("manualRate", { from, to })), numberInput(manual, (v) => { manual = v; paintResult(); }, t("manualRate", { from, to }), { placeholder: lang() === "pt" ? "ex.: 1,0832" : "e.g. 1.0832" }))
      : null);
    paintResult();
  }

  function paintResult() {
    const r = compute();
    const minor = getCurrency(to)?.minorUnits ?? 2;
    if (!r) {
      replace(resultBox, h("p", { class: "muted" }, source === "manual" ? t("enterValues") : table ? "" : t("noTable")));
    } else if (!r.ok) {
      replace(resultBox, h("p", { class: "error", role: "alert" }, errorMessage(r.error, lang())));
    } else {
      // Limitar aos algarismos da taxa publicada e arredondar às casas da moeda.
      let v = r.value.value;
      if (r.value.significantDigits && !v.isZero()) v = roundToSignificant(v, r.value.significantDigits);
      v = roundToMinorUnits(v, to);
      const text = formatRational(v, { mode: "decimals", digits: minor, locale: lang(), group: true, trimZeros: false, scientific: "never" }).text + " " + to;
      replace(resultBox,
        h("output", { class: "big" }, text),
        h("div", { class: "result-meta" }, h("button", { type: "button", class: "btn", onclick: (e: Event) => {
          navigator.clipboard?.writeText(plain(text)).then(() => { (e.target as HTMLElement).textContent = t("copied"); }).catch(() => undefined);
        } }, t("copy"))),
      );
    }
    const lines: (string | HTMLElement)[] = [];
    if (r?.ok) {
      const rate = formatRational(r.value.rate, { mode: "significant", digits: Math.min(r.value.significantDigits ?? 10, 10), locale: lang(), group: true }).text;
      lines.push(h("b", { class: "mono" }, `1 ${from} = ${rate} ${to}`));
      if (r.value.source === "ECB") {
        lines.push(t("ecbSource", { date: r.value.date ?? "", age: r.value.ageDays ?? 0 }));
        if (r.value.stale) lines.push(h("span", { class: "error" }, t("stale")));
        if (r.value.significantDigits) lines.push(h("small", { class: "muted" }, t("rateDigits", { n: r.value.significantDigits })));
      } else lines.push(t("manualSource"));
    }
    if (status) lines.push(h("span", { class: "muted" }, status));
    lines.push(h("small", { class: "muted" }, t("currencyRules")));
    replace(infoBox, lines.map((l) => h("p", {}, l)));
  }

  const view = screen(t("currency"), { icon: "g-currency", back: "#/", tab: "convert", actions: h("button", { type: "button", class: "icon-btn", "aria-label": t("refresh"), onclick: () => void refresh() }, icon("convert")) },
    sourceBox,
    h("div", { class: "card" },
      h("div", { class: "pair" }, h("label", { class: "field grow" }, h("span", {}, t("amount")), numberInput(amount, (v) => { amount = v; paintResult(); }, t("amount"), { class: "big-input" })), h("div", { class: "field" }, h("span", {}, t("from")), fromSlot)),
      h("div", { class: "swap-row" }, h("button", { type: "button", class: "icon-btn round", "aria-label": t("swap"), onclick: () => { [from, to] = [to, from]; paint(); } }, icon("swap"))),
      h("div", { class: "field wide-select" }, h("span", {}, t("to")), toSlot),
      h("div", { class: "field" }, h("span", {}, t("result")), resultBox),
      manualBox,
    ),
    infoBox,
  );
  paint();
  if (ratesUrl()) void refresh();
  return view;
}
