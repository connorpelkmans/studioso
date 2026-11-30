// node tests/yearly-intro.e2e.js (Playwright + Chromium): the yearly plan's first-year price in the Pro sheet.
// With prices.yearlyIntro set on the server (and the matching Stripe coupon, see create-checkout), the yearly tile shows the
// regular price struck through, the first-year price, and what it renews at; the button and the renewal terms say the same.
// Without it, the regular yearly price shows as before.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const cfgWith = prices => ({rows: {paywall: true, prices: Object.assign({monthly: "$4.99", quarterly: "$11.99", yearly: "$44.99", currency: "USD", trialDays: 14}, prices)}, at: Date.now()});

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const sheet = async (cfg, W) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: W, height: 900}});
    await ctx.addInitScript(cfg => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:plancfg", JSON.stringify(cfg)); } catch (e) {} }, cfg);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.StudyboardPlan.openSheet, null, {timeout: 40000});
    await page.evaluate(() => StudyboardPlan.openSheet("")); await page.waitForSelector(".plan-sheet .plan-prices");
    const get = () => page.evaluate(() => {
      const y = document.querySelector('.plan-price[data-id="yearly"]'), go = document.querySelector(".plan-go"), legal = document.querySelector("#planLegal");
      return {tile: y ? y.innerText.replace(/\s+/g, " ") : "", was: y && y.querySelector("s") ? y.querySelector("s").textContent : "", go: go ? go.textContent.replace(/\s+/g, " ") : "", legal: legal ? legal.textContent.replace(/\s+/g, " ") : "",
        flat: document.documentElement.scrollWidth <= innerWidth + 1};
    });
    return {ctx, page, get};
  };
  try {
    for (const W of [390, 1100]) {
      const {ctx, page, get} = await sheet(cfgWith({yearlyIntro: "$39.99"}), W);
      const s = await get();
      ok(s.was === "$44.99" && /\$39\.99 \/ first year/.test(s.tile) && /then \$44\.99 a year/.test(s.tile), `${W}px: the yearly tile shows $44.99 struck through, $39.99 for the first year, then $44.99 a year: ` + s.tile);
      ok(/Save 33%/.test(s.tile) && /Just \$3\.33 a month/.test(s.tile), `${W}px: what it saves and costs a month is for the first year`);
      ok(/Yearly, \$39\.99 for the first year/.test(s.go), `${W}px: the button says the first-year price: ` + s.go);
      ok(/\$39\.99 for the first year, then \$44\.99 per year/.test(s.legal), `${W}px: the renewal terms say what it renews at`);
      ok(s.flat, `${W}px: nothing scrolls sideways`);
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      const {ctx, page, get} = await sheet(cfgWith({}), 390);
      const s = await get();
      ok(!s.was && /\$44\.99 \/ year/.test(s.tile) && /Yearly, \$44\.99/.test(s.go) && /\$44\.99 per year/.test(s.legal) && !/first year/.test(s.legal), "without yearlyIntro: the regular $44.99 a year, as before");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\nyearly-intro.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
