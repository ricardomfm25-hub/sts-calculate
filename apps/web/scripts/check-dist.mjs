// Verificação estática do build: ficheiros essenciais, CSP, manifesto e todos os imports resolvem.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dist = join(dirname(fileURLToPath(import.meta.url)), "..", "dist");
const fail = (m) => { console.error("✗ " + m); process.exitCode = 1; };
const walk = (d) => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));

for (const f of ["index.html", "config.js", "styles.css", "manifest.webmanifest", "sw.js", "js/main.js", "engine/index.js", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png"]) {
  if (!existsSync(join(dist, f))) fail(`em falta: ${f}`);
}

if (process.exitCode) process.exit(1);
const html = readFileSync(join(dist, "index.html"), "utf8");
const im = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? "";
const hash = createHash("sha256").update(im).digest("base64");
if (!html.includes(`'sha256-${hash}'`)) fail("hash do import map não corresponde à CSP");
if (html.includes("__IMPORTMAP_HASH__")) fail("marcador da CSP por substituir");

const manifest = JSON.parse(readFileSync(join(dist, "manifest.webmanifest"), "utf8"));
for (const i of manifest.icons) if (!existsSync(join(dist, i.src))) fail(`ícone do manifesto em falta: ${i.src}`);

// Todos os imports relativos e o especificador do motor resolvem para ficheiros reais.
let imports = 0;
for (const f of walk(dist).filter((p) => p.endsWith(".js") && !p.endsWith("sw.js") && !p.endsWith("config.js"))) {
  const src = readFileSync(f, "utf8");
  for (const m of src.matchAll(/(?:import|export)[^"'`]*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
    const spec = m[1] ?? m[2];
    imports++;
    const target = spec === "@sts/calculate-engine" ? join(dist, "engine", "index.js") : spec.startsWith(".") ? resolve(dirname(f), spec) : null;
    if (!target) fail(`${relative(dist, f)}: import não suportado no browser: ${spec}`);
    else if (!existsSync(target)) fail(`${relative(dist, f)}: import não resolve: ${spec}`);
  }
}

// config.js: ambiente coerente — Live só aponta para Live, Staging só para Staging.
{
  const cfgSrc = readFileSync(join(dist, "config.js"), "utf8");
  const cfg = JSON.parse(cfgSrc.slice(cfgSrc.indexOf("{"), cfgSrc.lastIndexOf("}") + 1));
  if (!["live", "staging"].includes(cfg.env)) fail("config.js: ambiente inválido");
  for (const p of cfg.products ?? []) {
    if (!/^https:\/\//.test(p.url)) fail(`config.js: ${p.id} sem https`);
    const isStaging = /staging/.test(p.url);
    if (cfg.env === "live" && isStaging) fail(`config.js: Live aponta para staging (${p.url})`);
    if (cfg.env === "staging" && !isStaging) fail(`config.js: Staging aponta para Live (${p.url})`);
  }
}

const sw = readFileSync(join(dist, "sw.js"), "utf8");
for (const f of walk(dist).map((p) => "./" + relative(dist, p).split("\\").join("/")).filter((p) => p !== "./sw.js")) {
  if (!sw.includes(`"${f}"`)) fail(`service worker não guarda ${f}`);
}

if (!process.exitCode) console.log(`✓ build verificado: ${walk(dist).length} ficheiros, ${imports} imports resolvidos, CSP e manifesto corretos`);
