/** Criação de DOM segura: texto vai sempre como nó de texto (nunca innerHTML). */
export type Child = Node | string | number | null | undefined | false | Child[];
type Props = Record<string, unknown>;

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith("on") && typeof value === "function") {
      el.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    } else if (key === "class") {
      el.className = String(value);
    } else if (key === "value" && "value" in el) {
      (el as HTMLInputElement).value = String(value);
    } else if (key === "checked" && "checked" in el) {
      (el as HTMLInputElement).checked = Boolean(value);
    } else if (key === "selected" && "selected" in el) {
      (el as HTMLOptionElement).selected = Boolean(value);
    } else {
      el.setAttribute(key, value === true ? "" : String(value));
    }
  }
  append(el, children);
  return el;
}

function append(el: Node, children: Child[]): void {
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) append(el, c);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function replace(el: Element, ...children: Child[]): void {
  el.replaceChildren();
  append(el, children);
}

/** Ícones de traço (24×24), decorativos. */
const ICONS: Record<string, string> = {
  back: "M15 5l-7 7 7 7",
  swap: "M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5",
  convert: "M7 7h12l-3-3M17 17H5l3 3",
  formulas: "M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM9 8h6M9 12h2M13 12h2M9 16h2M13 16h2",
  library: "M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z",
  settings:
    "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  star: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z",
  copy: "M9 9h10v12H9zM5 15V3h10",
  arrow: "M5 12h14M13 6l6 6-6 6",
  // Grandezas (um símbolo por tipo de conversão)
  "g-speed": "M4 18a8 8 0 1 1 16 0M12 18l4.5-5.5M6.3 12.3l1.4.8M12 10v1.6M17.7 12.3l-1.4.8",
  "g-length": "M3 16.5L16.5 3 21 7.5 7.5 21zM7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2",
  "g-mass": "M6.5 8h11l3 12h-17zM9.5 5.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0",
  "g-force": "M3 12h12M11 7l5 5-5 5M20 4v16",
  "g-pressure": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 13l4-5M8.5 17h7M7 10.5h.01M12 7h.01",
  "g-temperature": "M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0zM12 9v7",
  "g-power": "M13 2L4.5 14H11l-1 8 8.5-12H12z",
  "g-energy": "M2 7h16v10H2zM22 11v2M10.5 9l-2 3h3l-2 3",
  "g-torque": "M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.8-.3-.3-2.8z",
  "g-area": "M4 4h16v16H4zM4 12l8-8M4 20L20 4M12 20l8-8",
  "g-volume": "M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 12l8-4.5M12 12L4 7.5M12 12v9",
  "g-flow": "M3 8c3-2 6 2 9 0s6-2 9 0M3 13c3-2 6 2 9 0s6-2 9 0M3 18c3-2 6 2 9 0s6-2 9 0",
  "g-rotation": "M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5",
  "g-time": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  "g-electricity": "M9 2v5M15 2v5M6 7h12v4a6 6 0 0 1-12 0zM12 17v5",
  "g-acceleration": "M3 6l6 6-6 6M11 6l6 6-6 6M20 5v14",
  "g-density": "M9 3h6M10 3v6l-5 10a1.5 1.5 0 0 0 1.3 2h11.4a1.5 1.5 0 0 0 1.3-2L14 9V3M7.5 15h9",
  "g-currency": "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15 9.3a3.2 3.2 0 0 0-5.6 1.2M15 14.7a3.2 3.2 0 0 1-5.6-1.2M8 11h5.5M8 13h5.5",
  // Categorias de fichas
  "c-mechanics": "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1",
  "c-hydraulics": "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z",
  "c-electricity": "M13 2L4.5 14H11l-1 8 8.5-12H12z",
  "c-thermodynamics": "M12 22a7 7 0 0 0 7-7c0-5-7-12-7-12s-1 4-4 7a7 7 0 0 0 4 12zM12 22a3 3 0 0 0 3-3c0-2-3-5-3-5s-3 3-3 5a3 3 0 0 0 3 3z",
  "c-motion": "M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5",
  "c-geometry": "M3 21L12 3l9 18zM7.5 12h9",
  "c-aviation": "M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z",
  "c-everyday": "M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM8 6h8v4H8zM8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01M16 18h.01",
};

/** Símbolo numa pastilha turquesa (mosaicos, resultados de pesquisa, categorias). */
export function badgeIcon(name: string): HTMLSpanElement {
  const span = document.createElement("span");
  span.className = "ic";
  span.appendChild(icon(name));
  return span;
}

export function icon(name: keyof typeof ICONS | string, filled = false): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "22");
  svg.setAttribute("height", "22");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("fill", filled ? "currentColor" : "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "2");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  const path = document.createElementNS(ns, "path");
  path.setAttribute("d", ICONS[name] ?? "");
  svg.appendChild(path);
  return svg;
}
