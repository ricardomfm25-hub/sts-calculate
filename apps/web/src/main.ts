import { h, replace } from "./dom.js";
import { t } from "./i18n.js";
import { getSettings, onSettingsChange } from "./store.js";
import { screen } from "./ui.js";
import { converterView } from "./views/converter.js";
import { currencyView } from "./views/currency.js";
import { formulaView, formulasView } from "./views/formulas.js";
import { homeView } from "./views/home.js";
import { libraryView } from "./views/library.js";
import { settingsView } from "./views/settings.js";

const root = document.getElementById("app") as HTMLElement;

function applyTheme() {
  const s = getSettings();
  document.documentElement.lang = s.lang;
  document.documentElement.dataset["theme"] = s.theme;
  document.title = t("appName");
}

/** Rotas (hash): #/ · #/c/<grupo>?from=&to= · #/currency · #/formulas · #/f/<ficha> · #/library · #/settings */
function route(): HTMLElement {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [path = "/", query = ""] = raw.split("?");
  const params = new URLSearchParams(query);
  const parts = path.split("/").filter(Boolean);
  let view: HTMLElement | null = null;
  if (parts.length === 0) view = homeView();
  else if (parts[0] === "c" && parts[1]) view = converterView(decodeURIComponent(parts[1]), params);
  else if (parts[0] === "currency") view = currencyView();
  else if (parts[0] === "formulas") view = formulasView();
  else if (parts[0] === "f" && parts[1]) view = formulaView(decodeURIComponent(parts[1]));
  else if (parts[0] === "library") view = libraryView();
  else if (parts[0] === "settings") view = settingsView();
  return view ?? screen(t("appName"), { back: "#/" }, h("p", { class: "muted" }, t("notFound")));
}

function render() {
  applyTheme();
  replace(root, route());
  const main = document.getElementById("main");
  main?.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", render);
onSettingsChange(() => {
  // As definições mudam a apresentação de todos os ecrãs: redesenhar mantendo a rota.
  render();
});
render();

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js").catch(() => undefined);
}
