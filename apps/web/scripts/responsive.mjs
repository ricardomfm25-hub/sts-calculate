import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE ?? "/opt/npm-tools/node_modules/playwright");
const { startServer } = await import("./serve.mjs");
const PORT = 4789; const server = await startServer(PORT); const BASE = `http://127.0.0.1:${PORT}/`;
const sizes = [["telemóvel pequeno",320,568],["iPhone SE",375,667],["iPhone 15",393,852],["Android grande",412,915],["tablet vertical",768,1024],["tablet horizontal",1024,768],["portátil",1366,768],["desktop",1920,1080]];
const routes = ["#/","#/c/pressure","#/c/temperature","#/currency","#/formulas","#/f/hyd.cylinder_force","#/library","#/settings"];
const browser = await chromium.launch(); let fails = 0;
for (const [name,w,hgt] of sizes) {
  const ctx = await browser.newContext({ viewport:{width:w,height:hgt}, deviceScaleFactor:2, hasTouch: w<1024, isMobile: w<768 });
  const page = await ctx.newPage(); const bad = [];
  for (const r of [...routes, "search"]) {
    if (r === "search") { await page.goto(BASE+"#/"); await page.fill('input[type="search"]',"100 psi em bar"); await page.waitForSelector(".quick"); }
    else { await page.goto(BASE+r); await page.waitForSelector("main"); }
    await page.waitForTimeout(150);
    const res = await page.evaluate(() => {
      const vw = document.documentElement.clientWidth;
      const over = document.documentElement.scrollWidth > vw + 1;
      const offenders = [...document.querySelectorAll("main *, header *, nav *")].filter(e => { const b = e.getBoundingClientRect(); return b.width>0 && (b.right > vw + 1 || b.left < -1); }).slice(0,3).map(e => e.tagName+"."+e.className);
      const small = [...document.querySelectorAll("a, button, input, select")].filter(e => { const b = e.getBoundingClientRect(); return b.width>0 && b.height>0 && b.height < 32 && getComputedStyle(e).visibility!=="hidden"; }).length;
      return { over, offenders, small };
    });
    if (res.over || res.offenders.length) bad.push(`${r}: ${res.offenders.join(", ")}`);
    if (r === "#/" || r === "search") await page.screenshot({ path: `${process.env.RUNNER_TEMP ?? "/tmp"}/resp-${w}-${r==="search"?"s":"h"}.png` });
  }
  console.log(`${bad.length? "✗":"✓"} ${name} ${w}×${hgt}${bad.length? " → "+bad.join(" | "):""}`); fails += bad.length;
  await ctx.close();
}
await browser.close(); server.close(); console.log(fails? `${fails} problemas`:"sem transbordos em nenhum tamanho"); process.exit(fails?1:0);
