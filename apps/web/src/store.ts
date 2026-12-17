/** Estado local (só no dispositivo). Toda a leitura/escrita tolera falhas do armazenamento. */
import type { Locale } from "@sts/calculate-engine";

export interface Settings {
  lang: Locale;
  mode: "significant" | "decimals";
  digits: number;
  group: boolean;
  sci: boolean;
  theme: "system" | "light" | "dark";
}

export interface Shortcut {
  route: string;
  label: string;
}

const PREFIX = "sts-calc:v1:";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* armazenamento indisponível (modo privado, cheio): a App continua a funcionar sem guardar */
  }
}

const defaultLang = (): Locale => (typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("pt") ? "pt" : "en");

export const DEFAULT_SETTINGS: Settings = { lang: defaultLang(), mode: "significant", digits: 6, group: true, sci: true, theme: "dark" };

function sanitize(s: Partial<Settings>): Settings {
  const d = DEFAULT_SETTINGS;
  const mode = s.mode === "decimals" ? "decimals" : "significant";
  const max = mode === "significant" ? 15 : 12;
  const min = mode === "significant" ? 1 : 0;
  const digits = Number.isInteger(s.digits) ? Math.min(max, Math.max(min, s.digits as number)) : d.digits;
  return {
    lang: s.lang === "en" || s.lang === "pt" ? s.lang : d.lang,
    mode,
    digits,
    group: typeof s.group === "boolean" ? s.group : d.group,
    sci: typeof s.sci === "boolean" ? s.sci : d.sci,
    theme: s.theme === "light" || s.theme === "dark" || s.theme === "system" ? s.theme : d.theme,
  };
}

let settings: Settings = sanitize(read<Partial<Settings>>("settings", {}));
const listeners = new Set<() => void>();

export function getSettings(): Settings {
  return settings;
}

export function updateSettings(patch: Partial<Settings>): void {
  settings = sanitize({ ...settings, ...patch });
  write("settings", settings);
  listeners.forEach((fn) => fn());
}

export function onSettingsChange(fn: () => void): void {
  listeners.add(fn);
}

export function getFavorites(): Shortcut[] {
  const v = read<Shortcut[]>("favorites", []);
  return Array.isArray(v) ? v.filter((x) => typeof x?.route === "string" && typeof x?.label === "string") : [];
}

export function isFavorite(route: string): boolean {
  return getFavorites().some((f) => f.route === route);
}

export function toggleFavorite(item: Shortcut): boolean {
  const favs = getFavorites();
  const exists = favs.some((f) => f.route === item.route);
  write("favorites", exists ? favs.filter((f) => f.route !== item.route) : [item, ...favs].slice(0, 24));
  return !exists;
}

export function getRecents(): Shortcut[] {
  const v = read<Shortcut[]>("recents", []);
  return Array.isArray(v) ? v : [];
}

export function pushRecent(item: Shortcut): void {
  write("recents", [item, ...getRecents().filter((r) => r.route !== item.route)].slice(0, 8));
}

export function clearUserData(): void {
  write("favorites", []);
  write("recents", []);
}

export function readCache<T>(key: string): T | undefined {
  return read<T | undefined>("cache:" + key, undefined);
}

export function writeCache(key: string, value: unknown): void {
  write("cache:" + key, value);
}
