// node tests/yearly-intro.e2e.js (Playwright + Chromium): the back-to-school yearly price in the Pro sheet, and its popup.
// With prices.yearlyIntro set on the server and today (UTC) inside one of prices.yearlyIntroWindows (create-checkout adds the
// matching Stripe coupon by the same rule), the yearly tile shows the regular price struck through, the first-year price, its
// end date and what it renews at; the button and the renewal terms say the same. Outside a window, or without yearlyIntro, the
// regular yearly price shows. A signed-in free account gets the offer as a popup once per window.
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
// a window around today (UTC), and one that's months away
const md = ms => { const d = new Date(ms); return String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0"); };
const NOW_WIN = `${md(Date.now() - 3 * 864e5)}..${md(Date.now() + 3 * 864e5)}`, FAR_WIN = `${md(Date.now() + 100 * 864e5)}..${md(Date.now() + 110 * 864e5)}`;
const UNTIL = new Date(Date.now() + 3 * 864e5).toLocaleDateString("en-US", {month: "short", day: "numeric", timeZone: "UTC"});
const cfgWith = prices => ({rows: {paywall: true, prices: Object.assign({monthly: "$4.99", quarterly: "$11.99", yearly: "$44.99", currency: "USD", trialDays: 14}, prices)}, at: Date.now()});

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const sheet = async (cfg, W, signedIn) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: W, height: 900}, locale: "en-US"});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort());
    await ctx.addInitScript(([cfg, signedIn]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:plancfg", JSON.stringify(cfg));
      if (signedIn) localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated"}})); } catch (e) {} }, [cfg, !!signedIn]);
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
      const {ctx, page, get} = await sheet(cfgWith({yearlyIntro: "$39.99", yearlyIntroWindows: ["12-31..12-31", NOW_WIN]}), W);
      const s = await get();
      ok(s.was === "$44.99" && /\$39\.99 \/ first year/.test(s.tile) && /then \$44\.99 a year/.test(s.tile) && s.tile.includes("until " + UNTIL), `${W}px: in a window, the yearly tile shows $44.99 struck through, $39.99 for the first year until the window ends, then $44.99 a year: ` + s.tile);
      ok(/Back to School/.test(s.tile) && /Just \$3\.33 a month/.test(s.tile), `${W}px: it's marked Back to School, and its cost a month is for the first year`);
      ok(/Yearly, \$39\.99 for the first year/.test(s.go), `${W}px: the button says the first-year price: ` + s.go);
      ok(/\$39\.99 for the first year \(the back-to-school price, until /.test(s.legal) && /then \$44\.99 per year/.test(s.legal), `${W}px: the renewal terms say until when, and what it renews at`);
      ok(s.flat, `${W}px: nothing scrolls sideways`);
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // outside every window: the regular price
    {
      const {ctx, page, get} = await sheet(cfgWith({yearlyIntro: "$39.99", yearlyIntroWindows: [FAR_WIN]}), 390);
      const s = await get();
      ok(!s.was && /\$44\.99 \/ year/.test(s.tile) && !/first year/.test(s.legal), "outside the windows: the regular $44.99 a year");
      await ctx.close();
    }
    // on free Pro that outlasts the window (a campus card's free month): the price is locked in now and charged when it ends
    {
      const UID = "00000000-0000-4000-8000-000000000001", end = Date.now() + 20 * 864e5;
      const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 900}, locale: "en-US"});
      await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort());
      await ctx.addInitScript(([cfg, UID, end]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:plancfg", JSON.stringify(cfg));
        localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: UID, aud: "authenticated", role: "authenticated"}}));
        localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent: {plan: "free", source: "code", trial_until: new Date(end).toISOString(), lite: true}, at: Date.now()})); } catch (e) {} },
        [cfgWith({yearlyIntro: "$39.99", yearlyIntroWindows: [NOW_WIN]}), UID, end]);
      const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.StudyboardPlan.openSheet, null, {timeout: 40000});
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.evaluate(() => StudyboardPlan.openSheet("")); await page.waitForSelector(".plan-sheet .plan-prices");
      const day = new Date(end).toLocaleDateString("en-US", {month: "short", day: "numeric"});
      const t = await page.evaluate(() => ({tile: document.querySelector('.plan-price[data-id="yearly"]').innerText.replace(/\s+/g, " "), go: document.querySelector(".plan-go").textContent, legal: document.querySelector("#planLegal").textContent}));
      ok(t.tile.includes(`Nothing to pay until ${day}, when your free Pro ends`) && t.go.includes(`charged ${day}`) && t.legal.includes(`first charged on ${day}, when your free Pro ends`), "on a free month that outlasts the window: locked in now, nothing to pay until it ends: " + JSON.stringify(t));
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // just for you: a free month from a code ended 2 days ago, outside every window: its own popup and tile, until 14 days after
    {
      const UID = "00000000-0000-4000-8000-000000000001", ended = Date.now() - 2 * 864e5;
      const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 900}, locale: "en-US"});
      await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort());
      await ctx.addInitScript(([cfg, UID, ended]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:plancfg", JSON.stringify(cfg));
        localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: UID, aud: "authenticated", role: "authenticated"}}));
        localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent: {plan: "free", promo_until: new Date(ended).toISOString()}, at: Date.now()})); } catch (e) {} },
        [cfgWith({yearlyIntro: "$39.99", yearlyIntroWindows: [FAR_WIN], codeOfferDays: 14}), UID, ended]);
      const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.StudyboardPlan.openSheet, null, {timeout: 40000});
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.evaluate(() => { localStorage.removeItem("studyboard:proShownAt"); StudyboardPlan.backToSchool(); }); await page.waitForTimeout(500);
      const pop = await page.evaluate(() => { const q = document.querySelector("#qod.bts-pop"); return q ? q.innerText.replace(/\s+/g, " ") : ""; });
      const until = new Date(ended + 14 * 864e5).toLocaleDateString("en-US", {month: "short", day: "numeric"});
      ok(/Just for You/i.test(pop) && /Thanks for Trying Pro/.test(pop) && /Your free month is over/.test(pop) && pop.includes(`yours until ${until}`) && !/school/i.test(pop), "after a free month from a code: a thank-you offer, not a semester sale, until 14 days after: " + pop);
      await page.click('#qod [data-act="plan-open"]'); await page.waitForSelector(".plan-sheet");
      const tile = await page.evaluate(() => document.querySelector('.plan-price[data-id="yearly"]').innerText.replace(/\s+/g, " "));
      ok(/Just for You/.test(tile) && /\$39\.99 \/ first year/.test(tile) && tile.includes("until " + until), "the yearly tile: Just for You, $39.99 for the first year: " + tile);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.evaluate(() => { localStorage.removeItem("studyboard:proShownAt"); StudyboardPlan.backToSchool(); }); await page.waitForTimeout(400);
      ok(await page.locator("#qod").count() === 0, "it shows once");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // the popup: a signed-in free account, once per window; never signed out, never outside a window
    {
      const {ctx, page} = await sheet(cfgWith({yearlyIntro: "$39.99", yearlyIntroWindows: [NOW_WIN]}), 390, true);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.evaluate(() => { localStorage.removeItem("studyboard:proShownAt"); StudyboardPlan.backToSchool(); }); await page.waitForTimeout(500);
      const pop = await page.evaluate(() => { const q = document.querySelector("#qod.bts-pop"); return q ? q.innerText.replace(/\s+/g, " ") : ""; });
      ok(/Back to School/i.test(pop) && /\$44\.99 \$39\.99 for your first year, until /.test(pop) && /Then \$44\.99 a year/.test(pop), "signed in, free, in a window: the back-to-school popup: " + pop);
      ok(await page.evaluate(() => document.activeElement && document.activeElement.textContent === "Not Now"), "its first button, Not Now, has the focus");
      await page.click('#qod [data-act="plan-open"]'); await page.waitForSelector(".plan-sheet");
      ok(/Back to school: Pro Yearly is \$39\.99/.test(await page.textContent(".plan-sheet")) && await page.locator('.plan-price[data-id="yearly"][aria-checked="true"]').count() === 1, "See the Offer opens the Pro sheet on the yearly plan, saying why");
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.evaluate(() => { localStorage.removeItem("studyboard:proShownAt"); StudyboardPlan.backToSchool(); }); await page.waitForTimeout(400);
      ok(await page.locator("#qod").count() === 0, "it shows once per window");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      const {ctx, page} = await sheet(cfgWith({yearlyIntro: "$39.99", yearlyIntroWindows: [NOW_WIN]}), 390, false);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.evaluate(() => StudyboardPlan.backToSchool()); await page.waitForTimeout(400);
      ok(await page.locator("#qod").count() === 0, "signed out: no popup");
      await ctx.close();
    }
    {
      const {ctx, page} = await sheet(cfgWith({yearlyIntro: "$39.99", yearlyIntroWindows: [FAR_WIN]}), 390, true);
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await page.evaluate(() => StudyboardPlan.backToSchool()); await page.waitForTimeout(400);
      ok(await page.locator("#qod").count() === 0, "outside the windows: no popup");
      await ctx.close();
    }
    // the welcome price (prices.welcomeIntro): on the two free weeks, all year round, the first-year price for locking Yearly in
    // before they end, with nothing to pay until then. On the welcome popup, in the Pro sheet, and in a note near the end.
    {
      const UID = "00000000-0000-4000-8000-000000000001";
      const welcome = async (prices, daysLeft, seen) => {
        const end = Date.now() + daysLeft * 864e5;
        const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 900}, locale: "en-US"});
        await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort());
        await ctx.addInitScript(([cfg, UID, end, seen]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1"); localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:plancfg", JSON.stringify(cfg));
          localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: UID, aud: "authenticated", role: "authenticated"}}));
          if (seen) localStorage.setItem("studyboard:welcomeWeek", JSON.stringify({[UID]: seen}));
          localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent: {plan: "free", source: "welcome", trial_until: new Date(end).toISOString(), lite: true}, at: Date.now()})); } catch (e) {} },
          [cfgWith(prices), UID, end, seen || null]);
        const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
        await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.StudyboardPlan.openSheet, null, {timeout: 40000});
        // (with the server out of reach the app's own refresh never finishes, so the notes are asked for here)
        await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); localStorage.removeItem("studyboard:proShownAt"); StudyboardPlan.welcomeNotes(); });
        return {ctx, page, day: new Date(end).toLocaleDateString("en-US", {month: "short", day: "numeric"})};
      };
      const ON = {yearlyIntro: "$39.99", yearlyIntroWindows: [FAR_WIN], welcomeIntro: true};
      {
        const {ctx, page, day} = await welcome(ON, 13.9);
        await page.waitForSelector("#qod .wl-deal", {timeout: 15000});
        const pop = await page.evaluate(() => document.querySelector("#qod").innerText.replace(/\s+/g, " "));
        ok(/Welcome to Studyboard!/.test(pop) && /No card needed/.test(pop), "the welcome popup still gives the two free weeks with no card: " + pop);
        ok(/WELCOME PRICE/i.test(pop) && /Your first year of Pro for \$44\.99 \$39\.99, about \$3\.33 a month against \$4\.99 paid monthly/.test(pop) && pop.includes(`before your free weeks end on ${day}`), "and offers the welcome price beside it: the price, what that is a month, and when it ends");
        ok(pop.includes(`Nothing to pay until ${day}, and nothing at all if you cancel before then`), "with nothing to pay until the free weeks end, or at all if cancelled before then");
        ok(await page.evaluate(() => { const b = [...document.querySelectorAll("#qod .qod-foot .btn")].slice(-2); return b.length === 2 && b[0].textContent === "See the Welcome Price" && b[1].textContent === "Let's Go" && b[1].classList.contains("primary") && document.querySelector("#qod").scrollWidth <= innerWidth; }), "Let's Go stays the main button; the offer is the other one, and it fits a phone");
        await page.click('#qod [data-act="plan-open"]'); await page.waitForSelector(".plan-sheet .plan-prices");
        const t = await page.evaluate(() => ({all: document.querySelector(".plan-sheet").textContent, tile: document.querySelector('.plan-price[data-id="yearly"]').innerText.replace(/\s+/g, " "), was: (document.querySelector('.plan-price[data-id="yearly"] s') || {}).textContent, picked: document.querySelectorAll('.plan-price[data-id="yearly"][aria-checked="true"]').length, go: document.querySelector(".plan-go").textContent, fine: document.querySelector(".plan-fine").textContent, legal: document.querySelector("#planLegal").textContent}));
        ok(t.picked === 1 && t.all.includes(`Your welcome price: Pro Yearly is $39.99 for your first year if you lock it in by ${day}. Nothing to pay until ${day}.`), "it opens the Pro sheet on Yearly, saying why");
        ok(/Welcome Price/.test(t.tile) && !/Back to School/.test(t.tile) && t.was === "$44.99" && /\$39\.99 \/ first year/.test(t.tile) && t.tile.includes("until " + day) && t.tile.includes(`Nothing to pay until ${day}, when your free Pro ends`) && /then \$44\.99 a year/.test(t.tile), "the yearly tile: Welcome Price, $39.99 first year, nothing to pay until the free weeks end: " + t.tile);
        ok(t.go.includes(`charged ${day}`) && t.legal.includes(`(your welcome price, until ${day}; first charged on ${day}, when your free Pro ends), then $44.99 per year`), "the button and the terms say when it's charged and what it renews at");
        ok(t.fine.includes(`With Yearly, nothing is charged until ${day}: cancel before then and you pay nothing. Studyboard AI Pro starts with that first payment; Monthly and Quarterly start today.`), "the fine print says what waits and what doesn't: " + t.fine);
        await page.click('.plan-price[data-id="monthly"]');
        ok(!/charged/.test(await page.textContent(".plan-go")), "Monthly isn't said to wait");
        ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
        await ctx.close();
      }
      // three days left: one more note while there's still nothing to pay yet
      {
        const {ctx, page, day} = await welcome(ON, 3.2, {start: Date.now() - 10 * 864e5});
        await page.waitForFunction(() => /left on your welcome price/.test(document.body.innerText), null, {timeout: 15000});
        const txt = await page.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
        ok(txt.includes(`3 days left on your welcome price: $39.99 for your first year of Pro. Lock it in now and there's nothing to pay until ${day}.`), "with 3 days left: a note that the welcome price is ending, once");
        ok(await page.evaluate(uid => !!(JSON.parse(localStorage.getItem("studyboard:welcomeWeek") || "{}")[uid] || {}).lock3, UID), "and it's remembered, so it shows once");
        await ctx.close();
      }
      // the last day: the price is still on, but the charge can't wait (under the checkout's 48 hours), so nothing says it does
      {
        const {ctx, page} = await welcome(ON, 0.8, {start: Date.now() - 13 * 864e5});
        const ends = new Date(Date.now() + 0.8 * 864e5).toDateString() === new Date().toDateString() ? "today" : "tomorrow";
        await page.waitForFunction(d => document.body.innerText.includes(`end ${d}, and so does your welcome price`), ends, {timeout: 15000});
        await page.evaluate(() => StudyboardPlan.openSheet("")); await page.waitForSelector(".plan-sheet .plan-prices");
        const t = await page.evaluate(() => ({tile: document.querySelector('.plan-price[data-id="yearly"]').innerText.replace(/\s+/g, " "), fine: document.querySelector(".plan-fine").textContent}));
        ok(/Welcome Price/.test(t.tile) && /\$39\.99 \/ first year/.test(t.tile) && !/Nothing to pay/.test(t.tile) && !/nothing is charged/.test(t.fine), "on the last day: the last-day note names the welcome price, and nothing promises a later charge: " + t.tile);
        await ctx.close();
      }
      // welcomeIntro off: the welcome popup and the sheet as before
      {
        const {ctx, page} = await welcome({yearlyIntro: "$39.99", yearlyIntroWindows: [FAR_WIN]}, 13.9);
        await page.waitForFunction(() => /Welcome to Studyboard!/.test((document.querySelector("#qod") || {}).innerText || ""), null, {timeout: 15000});
        ok(await page.locator("#qod .wl-deal").count() === 0 && /See What's Included/.test(await page.textContent("#qod .qod-foot")), "welcomeIntro off: the welcome popup has no offer");
        await page.click('#qod [data-act="plan-open"]'); await page.waitForSelector(".plan-sheet .plan-prices");
        const tile = await page.evaluate(() => document.querySelector('.plan-price[data-id="yearly"]').innerText.replace(/\s+/g, " "));
        ok(/\$44\.99 \/ year/.test(tile) && !/first year/.test(tile), "and Yearly is the regular $44.99: " + tile);
        await ctx.close();
      }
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
