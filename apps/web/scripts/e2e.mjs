// Testes de ponta a ponta no browser (Chromium via Playwright). Uso: node scripts/e2e.mjs [pasta-de-capturas]
// Requer o pacote "playwright" e um Chromium instalado (não corre na CI por defeito).
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { startServer } from "./serve.mjs";

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require(process.env.PLAYWRIGHT_MODULE ?? "/opt/npm-tools/node_modules/playwright"); }

const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });
const PORT = 4173;
const BASE = `http://127.0.0.1:${PORT}/`;
const server = await startServer(PORT);
const browser = await playwright.chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "pt-PT", deviceScaleFactor: 2 });
const page = await context.newPage();
const problems = [];
page.on("console", (m) => { if (m.type() === "error") problems.push(m.text()); });
page.on("pageerror", (e) => problems.push(String(e)));

const results = [];
async function step(name, fn) {
  try { await fn(); results.push(["✓", name]); }
  catch (e) { results.push(["✗", name, e.message.split("\n")[0]]); }
}
const shot = async (name) => { if (shots) await page.screenshot({ path: `${shots}/${name}.png`, fullPage: true }); };
const text = (sel) => page.locator(sel).first().innerText();
const noOverflow = async () => {
  const w = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(w <= 390, `largura ${w}px > 390px`);
};

await step("Início: carrega, 18 grupos, sem overflow", async () => {
  await page.goto(BASE);
  await page.waitForSelector(".tile");
  assert.equal(await page.locator(".tile").count(), 18);
  assert.equal(await page.locator(".switcher-name").first().textContent(), "STS Calculate");
  await noOverflow();
  await shot("01-inicio");
});

await step("Seletor de produtos: STS Calculate → STS Cold do mesmo ambiente", async () => {
  await page.click(".switcher summary");
  const href = await page.locator('.switcher-menu a:has-text("STS Cold")').getAttribute("href");
  const env = await page.evaluate(() => window.STS_CONFIG.env);
  assert.ok(env === "live" ? href === "https://live.stsapp.pt/" : href === "https://sts-cold-staging.vercel.app/", `${env} → ${href}`);
  await shot("00-seletor");
  await page.click(".switcher summary");
});

await step("Pesquisa: 'psi' leva ao conversor de pressão", async () => {
  await page.fill('input[type="search"]', "psi");
  await page.locator(".search-results a").first().click();
  await page.waitForURL(/#\/c\/pressure/);
  await page.waitForSelector(".big-input");
  assert.equal(await text("h1"), "Pressão");
  assert.match(await text("output.big"), /0,0689476 bar/);
});

await step("Símbolos: cada mosaico tem ícone", async () => {
  await page.goto(BASE + "#/");
  await page.waitForSelector(".tile");
  const tiles = await page.locator(".tile").count();
  const withIcon = await page.locator(".tile .ic svg path[d]:not([d=''])").count();
  if (tiles !== withIcon) throw new Error(`${withIcon}/${tiles} mosaicos com ícone`);
});

await step("Pesquisa inteligente: '100 psi em bar' dá o resultado direto e abre o conversor preenchido", async () => {
  await page.goto(BASE + "#/");
  await page.fill('input[type="search"]', "100 psi em bar");
  const quick = await page.locator(".quick b").textContent();
  if (!/≈ 6,89476 bar/.test(quick ?? "")) throw new Error("resultado: " + quick);
  await noOverflow();
  await shot("01b-pesquisa-direta");
  await page.press('input[type="search"]', "Enter");
  await page.waitForURL(/#\/c\/pressure/);
  await page.waitForSelector(".big-input");
  if ((await page.inputValue(".big-input")) !== "100") throw new Error("valor não pré-preenchido");
});

await step("Pesquisa inteligente: gralhas ('fahrenhiet') e várias palavras ('pressao psi')", async () => {
  await page.goto(BASE + "#/");
  await page.fill('input[type="search"]', "fahrenhiet");
  const first = await page.locator(".search-results .list-item").first().textContent();
  if (!/°F/.test(first ?? "")) throw new Error("gralha: " + first);
  await page.fill('input[type="search"]', "pressao psi");
  const n = await page.locator(".search-results .list-item").count();
  if (n === 0) throw new Error("várias palavras sem resultados");
  await shot("01c-pesquisa-gralhas");
});

await step("Conversor: 1 bar → psi = 14,5038 (≈), 2,5 bar → 36,2594", async () => {
  await page.goto(BASE + "#/c/pressure");
  await page.waitForSelector("output.big");
  assert.match(await text("output.big"), /≈\s*14,5038 psi/);
  await page.fill(".big-input", "2,5");
  assert.match(await text("output.big"), /36,2594 psi/);
  await noOverflow();
  await shot("02-conversor");
});

await step("Conversor: ponto decimal em PT é recusado com mensagem clara", async () => {
  await page.fill(".big-input", "2.5");
  assert.match(await text(".result .error"), /vírgula/);
});

await step("Temperatura: 100 °C = 212 °F (exato)", async () => {
  await page.goto(BASE + "#/c/temperature");
  await page.waitForSelector(".big-input");
  await page.fill(".big-input", "100");
  assert.match(await text("output.big"), /=\s*212 °F/);
});

await step("Pressão psig → psia exige atmosfera indicada", async () => {
  await page.goto(BASE + "#/c/pressure?from=pressure.psig&to=pressure.psia");
  await page.waitForSelector(".result");
  assert.match(await text(".result"), /pressão atmosférica/);
  const amb = page.locator('input[aria-label^="Pressão atmosférica"]');
  await amb.fill("101,325");
  assert.match(await text("output.big"), /15,6959 psia/);
});

await step("Favorito: estrela no conversor aparece no Início", async () => {
  await page.goto(BASE + "#/c/speed");
  await page.waitForSelector(".big-input");
  await page.click('button[aria-label="Adicionar aos favoritos"]');
  await page.goto(BASE + "#/");
  await page.waitForSelector(".chip");
  assert.match(await text(".chips"), /kt → km\/h/);
});

await step("Ficha: força de cilindro p=100 bar, D=50 mm → ≈ 19,635 kN", async () => {
  await page.goto(BASE + "#/f/hyd.cylinder_force");
  await page.waitForSelector(".fields input");
  await page.locator('.fields input[aria-label^="p —"]').fill("100");
  await page.locator('.fields input[aria-label^="D —"]').fill("50");
  assert.match(await text(".result output"), /≈\s*19,635 kN/);
  await noOverflow();
  await shot("03-ficha-cilindro");
});

await step("Ficha: entradas em falta indicadas pelo motor", async () => {
  await page.locator('.fields input[aria-label^="D —"]').fill("");
  assert.match(await text(".result"), /Para calcular F indique: D/);
});

await step("Ficha: retorno com d ≥ D é recusado", async () => {
  await page.click('button[aria-pressed]:has-text("Retorno")');
  await page.locator('.fields input[aria-label^="p —"]').fill("100");
  await page.locator('.fields input[aria-label^="D —"]').fill("50");
  await page.locator('.fields input[aria-label^="d —"]').fill("60");
  assert.match(await text(".result .error"), /d tem de ser menor que D/);
});

await step("Dia a dia: tirar IVA de 123 com 23 % → 100", async () => {
  await page.goto(BASE + "#/f/day.adjust");
  await page.waitForSelector(".chip.toggle");
  await page.click('.chip.toggle:has-text("V₀")');
  await page.locator('.fields input[aria-label^="V —"]').fill("123");
  await page.locator('.fields input[aria-label^="p —"]').fill("23");
  assert.match(await text(".result output"), /=\s*100/);
  await shot("04-dia-a-dia-iva");
});

await step("Resistências em paralelo: 100; 200; 300 → 54,5455 Ω", async () => {
  await page.goto(BASE + "#/f/elec.resistors");
  await page.waitForSelector(".fields input");
  await page.click('button[aria-pressed]:has-text("Paralelo")');
  await page.locator(".fields input").first().fill("100; 200; 300");
  assert.match(await text(".result output"), /54,5455 Ω/);
});

await step("Moeda: taxa manual 1,0832 → 100 EUR = 108,32 USD", async () => {
  await page.goto(BASE + "#/currency");
  await page.waitForSelector(".big-input");
  await page.locator('input[aria-label^="Taxa: 1 EUR"]').fill("1,0832");
  assert.match(await text("output.big"), /108,32 USD/);
  assert.match(await text(".card.soft"), /determinístico/);
  await noOverflow();
  await shot("05-moeda");
});

await step("Biblioteca: definição exata do pé e fonte", async () => {
  await page.goto(BASE + "#/library");
  const det = page.locator('details:has(summary:has-text("Comprimento"))');
  await det.locator("summary").click();
  assert.match(await det.locator(".defs").innerText(), /1 ft = 0,3048 m · exato · INTL-1959/);
  await shot("08-biblioteca");
});

await step("Definições: precisão 3 algarismos muda o conversor", async () => {
  await page.goto(BASE + "#/settings");
  await page.waitForSelector(".digits");
  for (let i = 0; i < 3; i++) await page.click('button[aria-label="Menos"]');
  assert.equal(await text(".digits"), "3");
  await shot("06-definicoes");
  await page.goto(BASE + "#/c/pressure");
  await page.waitForSelector("output.big");
  assert.match(await text("output.big"), /14,5 psi/);
});

await step("Idioma EN: interface e separador decimal mudam", async () => {
  await page.goto(BASE + "#/settings");
  await page.click('button:has-text("English")');
  await page.goto(BASE + "#/c/pressure");
  await page.waitForSelector(".big-input");
  await page.fill(".big-input", "2.5");
  assert.match(await text("output.big"), /36\.3 psi/);
  assert.equal(await text("h1"), "Pressure");
  await page.goto(BASE + "#/settings");
  await page.click('button:has-text("Português")');
});

await step("Tema claro e escuro (escuro por defeito, como o Cold)", async () => {
  await page.goto(BASE + "#/settings");
  await page.click('button:has-text("Claro")');
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), "rgb(238, 247, 246)");
  await shot("07b-claro");
  await page.click('button:has-text("Escuro")');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert.equal(bg, "rgb(7, 11, 18)");
  await shot("07-escuro");
});

await step("Offline: depois da 1.ª visita, a App abre sem rede", async () => {
  await page.goto(BASE);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await context.setOffline(true);
  await page.goto(BASE + "#/f/mech.force");
  await page.waitForSelector(".fields input", { timeout: 5000 });
  await page.locator('.fields input[aria-label^="m —"]').fill("2");
  await page.locator('.fields input[aria-label^="a —"]').fill("3");
  assert.match(await text(".result output"), /=\s*6 N/);
  await context.setOffline(false);
});

await step("Sem erros na consola (incl. violações da CSP)", async () => {
  assert.deepEqual(problems, []);
});

await browser.close();
server.close();
for (const r of results) console.log(r.join(" "));
const failed = results.filter((r) => r[0] === "✗").length;
console.log(`\n${results.length - failed}/${results.length} cenários passaram`);
process.exit(failed ? 1 : 0);
