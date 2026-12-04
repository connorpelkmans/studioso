// node tests/plan-local-currency.e2e.js (Playwright + Chromium): the Pro sheet's prices are in the person's own currency.
// In the store apps: the App Store / Google Play prices RevenueCat gives (StudyboardNative.storePrices), exactly what's charged.
// On the website: prices.local for their country's currency; with none set, US dollar prices say "US$", never a bare "$".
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
const CFG = {rows: {paywall: true, prices: {monthly: "$4.99", quarterly: "$11.99", yearly: "$44.99", trialDays: 14, storeQuarterly: "$11.99",
  local: {CAD: {monthly: "CA$6.99", quarterly: "CA$15.99", yearly: "CA$59.99"}}}}, at: Date.now()};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const sheet = async (locale, native) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 900}, locale});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(([cfg, native]) => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:plancfg", JSON.stringify(cfg)); } catch (e) {}
      if (native) { window.Capacitor = {isNativePlatform: () => true, getPlatform: () => "ios", isPluginAvailable: () => false, Plugins: {}}; window.StudyboardNative = native; } }, [CFG, native || null]);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.StudyboardPlan.openSheet, null, {timeout: 40000});
    await page.evaluate(() => StudyboardPlan.openSheet("")); await page.waitForSelector(".plan-sheet .plan-prices");
    const get = () => page.evaluate(() => ({tiles: [...document.querySelectorAll(".plan-price")].map(t => t.innerText.replace(/\s+/g, " ")).join(" | "), go: (document.querySelector(".plan-go") || {}).textContent || "", legal: ((document.querySelector("#planLegal") || {}).textContent || "").replace(/\s+/g, " ")}));
    return {ctx, page, get};
  };
  try {
    // the iPhone app, a UK App Store account: the store's own pound prices
    {
      const {ctx, page, get} = await sheet("en-GB", {purchasesAvailable: true, storefront: "GBR", externalPurchase: false, storePrices: {monthly: "£4.99", quarterly: "£11.99", yearly: "£44.99", currency: "GBP", amounts: {monthly: 4.99, quarterly: 11.99, yearly: 44.99}}});
      const s = await get();
      ok(/£4\.99 \/ month/.test(s.tiles) && /£44\.99 \/ year/.test(s.tiles) && /£11\.99 \/ 3 months/.test(s.tiles) && !/\$/.test(s.tiles), "iPhone app, UK account: the App Store's pound prices: " + s.tiles);
      ok(/Just £3\.75 a month/.test(s.tiles) && /About £4\.00 a month/.test(s.tiles), "and its cost a month is in pounds too");
      ok(/£44\.99/.test(s.go) && /£4\.99 per month/.test(s.legal) && !/\$/.test(s.legal), "the button and the renewal terms say the same prices: " + s.go);
      // prices that come in after the sheet opened (RevenueCat answers a moment later) redraw it
      await page.evaluate(() => { window.StudyboardNative.storePrices = {monthly: "€5,49", yearly: "€49,99", quarterly: "€12,99", currency: "EUR", amounts: {}}; window.dispatchEvent(new CustomEvent("studyboard:store-prices")); });
      await page.waitForTimeout(300);
      const s2 = await get();
      ok(/€5,49 \/ month/.test(s2.tiles) && /Just €4,17 a month/.test(s2.tiles), "prices arriving later redraw the open sheet, written the store's way (€5,49; €4,17 a month): " + s2.tiles);
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // the website from Canada: the Canadian prices set in prices.local
    {
      const {ctx, page, get} = await sheet("en-CA");
      const s = await get();
      ok(/CA\$6\.99 \/ month/.test(s.tiles) && /CA\$59\.99 \/ year/.test(s.tiles) && /CA\$15\.99 \/ 3 months/.test(s.tiles), "website, Canada: the Canadian dollar prices: " + s.tiles);
      ok(/Just CA\$5\.00 a month/.test(s.tiles), "and its cost a month in Canadian dollars");
      await ctx.close();
    }
    // the website from Germany, with no euro prices set: US dollars, said plainly
    {
      const {ctx, page, get} = await sheet("de-DE");
      const s = await get();
      ok(/US\$4\.99 \/ month/.test(s.tiles) && /US\$44\.99 \/ year/.test(s.tiles) && /US\$44\.99/.test(s.go), "website, Germany with no euro prices set: they say US$, not a bare $: " + s.tiles);
      await ctx.close();
    }
    // the United States: as before
    {
      const {ctx, page, get} = await sheet("en-US");
      const s = await get();
      ok(/(^|[^A-Z])\$4\.99 \/ month/.test(s.tiles) && !/US\$/.test(s.tiles), "United States: plain $4.99");
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`plan-local-currency.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
