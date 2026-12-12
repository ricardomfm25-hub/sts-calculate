import { getUnit, listGroups, resolveFactor, roundToSignificant } from "@sts/calculate-engine";
import { h } from "../dom.js";
import { fmt } from "../fmt.js";
import { L, t } from "../i18n.js";
import { screen, section } from "../ui.js";

/** Biblioteca técnica (base da F4): cada unidade com a definição em SI e a fonte. */
export function libraryView(): HTMLElement {
  return screen(t("library"), { tab: "library" },
    h("p", { class: "muted small" }, t("libraryIntro")),
    listGroups().map((g) =>
      h("details", { class: "card details" },
        h("summary", {}, L(g.name)),
        g.kinds.map((k) => {
          const si = getUnit(k.siUnit)?.def.symbol ?? "";
          return section(g.kinds.length > 1 ? L(k.name) : "",
            h("ul", { class: "defs" }, k.units.map((u) => {
              const ru = getUnit(u.id);
              if (!ru) return null;
              const f = resolveFactor(ru.factor);
              const val = fmt(roundToSignificant(f.value, 15), 15).text;
              const def = ru.offset.isZero()
                ? `1 ${u.symbol} = ${val} ${si}`
                : `${si} = ${u.symbol} × ${val} + ${fmt(roundToSignificant(ru.offset, 15), 15).text}`;
              return h("li", {},
                h("span", {}, h("b", { class: "mono" }, u.symbol), " ", L(u.name)),
                h("small", { class: "mono" }, def, " · ", f.exact ? t("exactDef") : t("approxDef"), " · ", u.source),
                u.note ? h("small", { class: "muted" }, L(u.note)) : null,
              );
            })),
            k.note ? h("p", { class: "muted small" }, L(k.note)) : null,
          );
        }),
      )),
  );
}
