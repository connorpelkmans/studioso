// node tests/signup-colors.e2e.js (Playwright + Chromium; no network)
// Course colours when signing up: a new account starts on two free weeks of Pro, so the first run's course colour dot opens a
// picker for any colour (also while the account's plan is still loading). The colours picked stay after the free weeks end;
// after them, on the free plan, the course editor offers the standard colours only. With no account (no free weeks) or an
// account already past its free weeks, the first run offers the standard colours only (onboarding-flow.e2e.js covers no account).
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const UID = "00000000-0000-4000-8000-000000000002";
const STD = ["#DC2626", "#9F1239", "#D6386F", "#7A1F6E", "#9A4FD1", "#1E3A8A", "#3B6FE0", "#1D9BB8", "#0F766E", "#1E9E74", "#65A30D", "#CDB022", "#B7860B", "#E0673B", "#5E6B7E"];   // COURSE_COLORS, 01-calendar.js
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  // trialDays: the free weeks end that many days from now (negative: already over); null: the plan hasn't loaded yet
  const open = async trialDays => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}, locale: "en-US"});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co|ai\.studyboardapp\.com/, r => r.abort());
    await ctx.addInitScript(([UID, trialDays]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("studyboard:plancfg", JSON.stringify({rows: {paywall: true, prices: {monthly: "$4.99", yearly: "$44.99", currency: "USD", trialDays: 14}}, at: Date.now()}));
      localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: UID, aud: "authenticated", role: "authenticated"}}));
      if (trialDays !== null) localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent: {plan: "free", source: "welcome", trial_until: new Date(Date.now() + trialDays * 864e5).toISOString()}, at: Date.now()})); } catch (e) {} }, [UID, trialDays]);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base);
    await page.waitForFunction(() => window.SBOB && window.SBOB.T && window.SBOB.T.start && window.__sbApp, null, {timeout: 40000});
    await page.waitForTimeout(1500);
    // the first run as it opens once a new account's sync has started (no network here)
    await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.SBOB.T.start("first"); });
    await page.waitForSelector("dialog[open] .sheet.ob");
    await page.click(".ob-go"); await page.waitForSelector("#obCode");
    return {ctx, page};
  };
  const courses = page => page.evaluate(() => Object.values(JSON.parse(localStorage.getItem("coursework:v2")).courses || {}).map(c => ({name: c.name, color: c.color})));
  try {
    /* On the free weeks: any colour when signing up, kept after the free weeks end */
    {
      const {ctx, page} = await open(14);
      ok(await page.locator('.ob-code input[type="color"]').count() === 1 && await page.locator('.ob-colpick[data-ob="colors"]').count() === 0, "on the two free weeks, the first run's course colour dot picks any colour");
      await page.evaluate(() => { const i = document.querySelector('.ob-code input[type="color"]'); i.value = "#ff8800"; i.dispatchEvent(new Event("input", {bubbles: true})); i.dispatchEvent(new Event("change", {bubbles: true})); });
      await page.fill("#obCode", "BIO 101"); await page.fill("#obName", "Biology"); await page.press("#obName", "Enter"); await page.waitForTimeout(400);
      let cs = await courses(page);
      ok(cs.length === 1 && cs[0].color.toLowerCase() === "#ff8800", "the course gets the colour picked: " + JSON.stringify(cs));
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      // the free weeks end
      await page.evaluate(UID => { localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent: {plan: "free", source: "welcome", trial_until: new Date(Date.now() - 864e5).toISOString()}, at: Date.now()})); localStorage.setItem("sb:onboarded", "1"); }, UID);
      await page.reload(); await page.waitForFunction(() => window.__sbAnyColor && window.__sbApp, null, {timeout: 40000});
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      ok(await page.evaluate(() => window.__sbAnyColor.locked()), "after the free weeks, on the free plan, the Pro-only colours (concept maps, the companion's clothes) are locked again");
      cs = await courses(page);
      ok(cs[0].color.toLowerCase() === "#ff8800", "the course keeps the colour picked while signing up");
      await page.evaluate(() => { const c = Object.values(window.__sbApp.state.courses)[0]; window.__sbAnyColor.course(c); });
      await page.waitForSelector(".cc-custom");
      ok(await page.evaluate(() => document.querySelector("#ccRadio").checked && !document.querySelector("#ccPick").disabled && !document.querySelector(".cc-custom .pro-badge")), "the course editor shows it as the course's colour, and any colour stays free to pick on the free plan");
      ok(await page.evaluate(() => [...document.querySelectorAll('.cc-sw input[name="color"]:not(#ccRadio)')].every(r => !r.disabled)), "the standard colours stay free to pick");
      await page.click('#dlg button[type="submit"], #dlg .sheet-foot .primary'); await page.waitForTimeout(400);
      cs = await courses(page);
      ok(cs[0].color.toLowerCase() === "#ff8800", "saving the course without changing its colour keeps it");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Signed up, the plan still loading: any colour (a new account starts on the free weeks) */
    {
      const {ctx, page} = await open(null);
      ok(await page.locator('.ob-code input[type="color"]').count() === 1, "signed in with the plan still loading, the first run picks any colour too");
      await ctx.close();
    }
    /* An account past its free weeks, starting over: the standard colours only */
    {
      const {ctx, page} = await open(-3);
      ok(await page.locator('.ob-code input[type="color"]').count() === 0 && await page.locator('.ob-colpick[data-ob="colors"]').count() === 1, "an account past its free weeks gets the standard colours only");
      await page.click(".ob-colpick"); await page.waitForTimeout(150);
      const sw = await page.$$eval(".ob-colmenu:not([hidden]) .ob-colsw", b => b.map(x => x.dataset.id));
      ok(sw.length === 15 && sw.every(x => STD.includes(x)), "its dot opens the 15 standard course colours");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`signup-colors.e2e.js: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
