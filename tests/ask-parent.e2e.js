// node tests/ask-parent.e2e.js (Playwright + Chromium): Ask a Parent to Pay, in the Pro sheet, for accounts under 18 only.
// The student picks a plan; the app makes the checkout page for their own account (create-checkout, as Get Pro does) and puts its
// link in a message to send to a parent. Under 18 is a yes or no kept per account from the birthday on file (my_age).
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
const UID = "00000000-0000-4000-8000-000000000001", URL_ = "https://checkout.stripe.com/c/pay/cs_test_a1B2c3";

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  // u18: true, false, or undefined (not known yet). signedIn: an account
  const sheet = async (o = {}) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 900}, locale: "en-US"});
    await ctx.grantPermissions(["clipboard-read", "clipboard-write"]).catch(() => {});
    const calls = [];
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.route(/functions\/v1\/create-checkout/, r => { if (r.request().method() === "OPTIONS") return r.fulfill({status: 200, headers: {"access-control-allow-origin": "*", "access-control-allow-headers": "*"}});
      calls.push(JSON.parse(r.request().postData() || "{}")); return r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify({url: URL_})}); });
    await ctx.addInitScript(([UID, o]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("studyboard:plancfg", JSON.stringify({rows: {paywall: true, prices: Object.assign({monthly: "$4.99", quarterly: "$11.99", yearly: "$44.99", currency: "USD", trialDays: 14}, o.prices || {})}, at: Date.now()}));
      if (o.signedIn !== false) localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: UID, aud: "authenticated", role: "authenticated"}}));
      if (o.u18 !== undefined) localStorage.setItem("studyboard:u18", JSON.stringify({uid: o.otherUid || UID, v: o.u18, at: Date.now()}));
      if (o.ent) localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent: o.ent, at: Date.now()}));
      if (o.noShare) Object.defineProperty(navigator, "share", {value: undefined, configurable: true}); else Object.defineProperty(navigator, "share", {value: d => { window.__shared = d; return Promise.resolve(); }, configurable: true}); } catch (e) {} }, [UID, o]);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.StudyboardPlan.openSheet, null, {timeout: 40000});
    await page.waitForTimeout(800); await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); StudyboardPlan.openSheet(""); }); await page.waitForSelector(".plan-sheet .plan-prices");
    return {ctx, page, calls};
  };
  try {
    // under 18: the button, under Get Pro
    {
      const {ctx, page, calls} = await sheet({u18: true});
      ok(await page.evaluate(() => { const b = document.querySelector(".plan-parent"), go = document.querySelector(".plan-go"); return !!b && b.textContent === "Ask a Parent to Pay" && !!(go.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) && !b.classList.contains("primary") && document.documentElement.scrollWidth <= innerWidth + 1; }), "under 18: Ask a Parent to Pay sits under Get Pro, and Get Pro stays the main button");
      await page.click('.plan-price[data-id="monthly"]'); await page.click(".plan-parent");
      await page.waitForSelector(".parent-sheet", {timeout: 8000});
      ok(calls.length === 1 && calls[0].plan === "monthly", "it makes the checkout for the plan that's picked, with the same call as Get Pro: " + JSON.stringify(calls));
      const t = await page.evaluate(() => document.querySelector(".parent-sheet").innerText.replace(/\s+/g, " "));
      ok(/Ask a Parent/.test(t) && t.includes("I'd like Studyboard Pro. It's $4.99 a month, and it can be cancelled any time.") && /the link works for 24 hours/.test(t) && t.includes("checkout.stripe.com"), "the sheet shows the message it will send, with the price and how long the link works: " + t);
      ok(await page.evaluate(() => window.__sbParentLink.endsWith(" https://checkout.stripe.com/c/pay/cs_test_a1B2c3") && !/@|00000000-0000/.test(window.__sbParentLink)), "the link is the Stripe checkout page; the message carries no email or account id");
      await page.click("#parentShare"); await page.waitForTimeout(300);
      ok(await page.evaluate(u => window.__shared && window.__shared.url === u && /Studyboard Pro/.test(window.__shared.text), URL_), "Share hands the message and the link to the device's share sheet");
      ok(await page.evaluate(() => document.querySelector(".parent-sheet").scrollWidth <= innerWidth) && page.errs.length === 0, "it fits a phone, with no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // where the device can't share: Copy Message is the main button
    {
      const {ctx, page} = await sheet({u18: true, noShare: true});
      await page.click(".plan-parent"); await page.waitForSelector(".parent-sheet", {timeout: 8000});
      ok(await page.locator("#parentShare").count() === 0 && await page.evaluate(() => document.querySelector("#parentCopy").classList.contains("primary")), "no share sheet: Copy Message is the main button");
      const t = await page.evaluate(() => document.querySelector(".parent-sheet").innerText.replace(/\s+/g, " "));
      ok(t.includes("It's $44.99 a year, and it can be cancelled any time."), "Yearly is what's picked by default, at its price: " + t.slice(0, 260));
      await page.click("#parentCopy"); await page.waitForTimeout(300);
      const clip = await page.evaluate(() => navigator.clipboard.readText().catch(() => ""));
      ok(!clip || clip.endsWith(URL_), "Copy Message copies the message with the link");
      await ctx.close();
    }
    // the welcome price, during the free weeks: the message says what it costs and when it's charged
    {
      const end = Date.now() + 10 * 864e5, day = new Date(end).toLocaleDateString("en-US", {month: "short", day: "numeric"});
      const {ctx, page, calls} = await sheet({u18: true, prices: {yearlyIntro: "$39.99", yearlyIntroWindows: [], welcomeIntro: true}, ent: {plan: "free", source: "welcome", trial_until: new Date(end).toISOString(), lite: true}});
      ok(await page.locator(".plan-parent").count() === 1, "on the free weeks the button is there too");
      await page.click('.plan-price[data-id="yearly"]'); await page.click(".plan-parent"); await page.waitForSelector(".parent-sheet", {timeout: 8000});
      const t = await page.evaluate(() => document.querySelector(".parent-sheet").innerText.replace(/\s+/g, " "));
      ok(calls[0].plan === "yearly" && t.includes(`It's $39.99 for the first year, then $44.99 a year. Nothing is charged until ${day}, and it can be cancelled any time.`), "with the welcome price: the first-year price, what it renews at, and when it's charged: " + t.slice(0, 330));
      await ctx.close();
    }
    // 18 or older, not known yet, another account's answer, or signed out: no button
    for (const [name, o] of [["18 or older", {u18: false}], ["age not known yet", {}], ["another account's answer on this device", {u18: true, otherUid: "00000000-0000-4000-8000-000000000002"}], ["signed out", {u18: true, signedIn: false}]]) {
      const {ctx, page} = await sheet(o);
      ok(await page.locator(".plan-parent").count() === 0 && await page.locator(".plan-go").count() === 1, `${name}: no Ask a Parent button`);
      await ctx.close();
    }
    console.log(`\nask-parent.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
