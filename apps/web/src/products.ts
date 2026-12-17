/**
 * Produtos STS e seletor entre eles. Os endereços vêm de config.js, gerado no build
 * para cada ambiente (live / staging), para nunca misturar Live com Staging.
 */
import { h } from "./dom.js";
import { getSettings } from "./store.js";

export interface ProductLink {
  id: string;
  name: string;
  description: { pt: string; en: string };
  url: string;
}

interface Config {
  env?: "live" | "staging";
  products?: ProductLink[];
}

export function config(): Config {
  return ((globalThis as { STS_CONFIG?: Config }).STS_CONFIG ?? {}) as Config;
}

export const CURRENT_PRODUCT = "calculate";

export function productSwitcher(): HTMLElement {
  const lang = getSettings().lang;
  const products = (config().products ?? []).filter((p) => typeof p.url === "string" && /^https:\/\//.test(p.url));
  const env = config().env;
  const grid = h("span", { class: "grid-ic", "aria-hidden": "true" }, h("i", {}), h("i", {}), h("i", {}), h("i", {}));
  return h("details", { class: "switcher" },
    h("summary", { "aria-label": lang === "pt" ? "Mudar de produto STS" : "Switch STS product" },
      grid,
      h("span", { class: "switcher-name" }, "STS Calculate"),
      h("span", { class: "chev", "aria-hidden": "true" }, "▾"),
    ),
    h("ul", { class: "switcher-menu" },
      h("li", {}, h("span", { class: "switcher-item current", "aria-current": "true" },
        h("b", {}, "STS Calculate"), h("small", {}, lang === "pt" ? "Conversões e cálculos técnicos" : "Conversions and technical calculations"))),
      products.filter((p) => p.id !== CURRENT_PRODUCT).map((p) =>
        h("li", {}, h("a", { class: "switcher-item", href: p.url, rel: "noopener" }, h("b", {}, p.name), h("small", {}, p.description[lang])))),
    ),
  );
}

/** Etiqueta de ambiente, igual à do STS Cold: âmbar = Staging, verde = Live. */
export function envBadge(): HTMLElement | null {
  const env = config().env;
  if (env !== "staging" && env !== "live") return null;
  return h("span", { class: "env-badge " + env, title: env === "staging" ? "Ambiente de testes" : "Ambiente de produção" },
    h("i", { "aria-hidden": "true" }), env === "staging" ? "Staging" : "Live");
}
