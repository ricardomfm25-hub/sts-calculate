// Build da PWA sem dependências: tsc + cópia de ficheiros + service worker com lista de ficheiros e versão.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const web = join(here, "..");
const engine = join(web, "..", "..", "packages", "engine");
const dist = join(web, "dist");

function run(args) {
  const r = spawnSync("tsc", args, { stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

rmSync(dist, { recursive: true, force: true });
run(["-p", join(engine, "tsconfig.json")]);
run(["-p", join(web, "tsconfig.json")]);

// estáticos e motor (só o código de produção, sem testes nem mapas)
cpSync(join(web, "static"), dist, { recursive: true });
mkdirSync(join(dist, "engine"), { recursive: true });
for (const f of walk(join(engine, "dist", "src"))) {
  if (!f.endsWith(".js")) continue;
  const out = join(dist, "engine", relative(join(engine, "dist", "src"), f));
  mkdirSync(dirname(out), { recursive: true });
  cpSync(f, out);
}
for (const f of walk(join(dist, "js"))) if (f.endsWith(".map")) rmSync(f);

// CSP: hash do import map em linha
const indexPath = join(dist, "index.html");
let html = readFileSync(indexPath, "utf8");
const importmap = /<script type="importmap">([\s\S]*?)<\/script>/.exec(html)?.[1];
if (!importmap) throw new Error("import map em falta no index.html");
html = html.replace("__IMPORTMAP_HASH__", createHash("sha256").update(importmap).digest("base64"));
writeFileSync(indexPath, html);

// Service worker: pré-cache de todos os ficheiros, versão = hash do conteúdo
const files = walk(dist).map((f) => relative(dist, f).split("\\").join("/")).filter((f) => f !== "sw.js").sort();
const version = createHash("sha256").update(files.map((f) => f + readFileSync(join(dist, f)).toString("base64")).join("|")).digest("hex").slice(0, 12);
const sw = readFileSync(join(here, "sw.template.js"), "utf8")
  .replace("__VERSION__", version)
  .replace("__FILES__", JSON.stringify(["./", ...files.map((f) => "./" + f)], null, 2));
writeFileSync(join(dist, "sw.js"), sw);

if (!existsSync(join(dist, "js", "main.js"))) throw new Error("main.js em falta");
console.log(`PWA construída: ${files.length + 1} ficheiros · versão ${version}`);
