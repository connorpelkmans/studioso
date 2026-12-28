// node tests/collection-preview.e2e.js (Playwright + Chromium) Free plan
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const PS = require("./pack-server"), ENT = require("./ent-token-fixture");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".png": "image/png", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"});
  // a Pro collection's theme comes as a server pack (THEME-PACKS.md); its grant is signed with the tests' key (tests/ent-token-fixture.js)
  if (f === path.join(root, "bundle", "app.js")) { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res);
});
// the server counts previews (supabase-theme-packs.sql): 3 different collections, each once; the sounds come along with a running one
const srv = {used: new Set(), running: null};
const policy = c => {
  if (!c.preview) return srv.owned && srv.owned === c.id ? {kind: "full", ttl: 86400} : {status: 403, why: "pro"};
  if (c.id === "sfx") return srv.running ? {kind: "preview", ttl: 300} : {status: 403, why: "pro"};
  if (srv.running === c.id) return {kind: "preview", ttl: 300, left: 3 - srv.used.size};
  if (srv.used.has(c.id)) return {status: 403, why: "used"};
  if (srv.used.size >= 3) return {status: 403, why: "none", left: 0};
  srv.used.add(c.id); srv.running = c.id; return {kind: "preview", ttl: 300, left: 3 - srv.used.size};
};
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({serviceWorkers: "block"});
    await PS.route(ctx, policy);
    await ctx.addInitScript(() => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); /* Bucks on sale, for the last part */ localStorage.setItem("studyboard:plancfg", JSON.stringify({rows: {paywall: true, item_purchases: true, plus_plan: true, prices: {monthly: "$4.99", quarterly: "$11.99", yearly: "$39.99", plusMonthly: "$2.99", currency: "USD", trialDays: 14}}, at: Date.now()})); } catch (e) {} });
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.__sbCollPreview && window.__sbCollPreview.state && window.__sbCollPreview.state.settings, null, {timeout: 40000});
    const r = await page.evaluate(() => ({ok: !!window.__sbCollPreview}));
    ok(r.ok, "the preview hooks are present");
    const ids = await page.evaluate(() => {
      const T = window.SBTP; return T && T.ordered ? T.ordered().filter(id => { const rec = T.rec(id); return rec; }) : [];
    });
    ok(ids.length >= 5, "Theme Collections are loaded (" + ids.length + ")");
    const res = await page.evaluate(async ids => {
      const C = window.__sbCollPreview, out = {};
      const pro = ids.filter(id => !C.owns("skin", id));
      out.proCount = pro.length; if (pro.length < 4) return out;
      out.before = C.shown(); out.canFirst = C.canStart(pro[0]); out.left0 = C.left();
      await C.start(pro[0]);
      out.during = C.shown() === pro[0]; out.banner = !!document.getElementById("cpBanner"); out.left1 = C.left();
      out.secondBlockedWhileRunning = !C.canStart(pro[1]);
      const it = C.items(pro[0]); out.ownsPack = it.sticker.length ? C.owns("sticker", it.sticker[0]) : true; out.ownsPin = it.pin.length ? C.owns("pin", it.pin[0]) : true; out.ownsOther = C.owns("skin", pro[1]);
      C.state.settings.collPreview.active.until = Date.now() - 1; C.tick();
      out.afterEnd = C.shown(); out.bannerGone = !document.getElementById("cpBanner"); out.sameAgainBlocked = !C.canStart(pro[0]); out.ownsAfter = C.owns("skin", pro[0]);
      for (const i of [1, 2]) { await C.start(pro[i]); out["p" + i] = C.shown() === pro[i]; C.state.settings.collPreview.active.until = Date.now() - 1; C.tick(); }
      out.leftAfter3 = C.left(); out.fourthBlocked = !C.canStart(pro[3]); await C.start(pro[3]); out.fourthNotApplied = C.shown() !== pro[3]; out.restored = C.shown(); out.used = C.status().used.length;
      return out;
    }, ids);
    ok(res.proCount >= 4, "there are at least 4 Pro collections to try");
    ok(res.canFirst && res.left0 === 3, "a free account starts with 3 previews");
    ok(res.during && res.banner && res.left1 === 2, "a preview applies the collection and shows the countdown banner");
    ok(res.secondBlockedWhileRunning, "only one preview can run at a time");
    ok(res.ownsPack && res.ownsPin && !res.ownsOther, "during a preview only that collection's own pieces are unlocked");
    ok(res.afterEnd === res.before && res.bannerGone, "when the 5 minutes are up the earlier theme comes back and the banner goes");
    ok(res.sameAgainBlocked && !res.ownsAfter, "the same collection can't be previewed twice and locks again");
    ok(res.p1 && res.p2 && res.leftAfter3 === 0, "three different collections can each be previewed");
    ok(res.fourthBlocked && res.fourthNotApplied && res.restored === res.before && res.used === 3, "after 3 previews no more are possible");
    await page.evaluate(() => { const C = window.__sbCollPreview; C.state.settings.collPreview = {used: [], active: null}; }); srv.used.clear(); srv.running = null;
    const pro = await page.evaluate(ids => ids.find(id => !window.__sbCollPreview.owns("skin", id)), ids);
    await page.evaluate(id => window.__sbCollPreview.start(id), pro);
    await page.evaluate(() => { window.__sbCollPreview.state.settings.collPreview.active.until = Date.now() - 60000; });
    await page.waitForTimeout(1500);
    ok(await page.evaluate(() => window.__sbCollPreview.shown()) !== pro, "an expired preview is ended by the timer");
    // what the student chose for good while a preview was running stays when it ends: another theme picked in the shop, or this one bought
    const reset = () => { srv.used.clear(); srv.running = null; return page.evaluate(() => { window.__sbCollPreview.state.settings.collPreview = {used: [], active: null}; }); };
    const act = (a, d) => page.evaluate(([a, d]) => { const b = document.createElement("button"); b.type = "button"; b.dataset.act = a; Object.assign(b.dataset, d); document.body.appendChild(b); b.click(); b.remove(); }, [a, d]);
    const timeUp = async () => { await page.evaluate(() => { const C = window.__sbCollPreview; C.state.settings.collPreview.active.until = Date.now() - 1; C.tick(); }); await page.waitForTimeout(500); return page.evaluate(() => ({shown: window.__sbCollPreview.shown(), active: !!window.__sbCollPreview.status().active, banner: !!document.getElementById("cpBanner")})); };
    await reset(); await page.evaluate(id => window.__sbCollPreview.start(id), pro);
    await act("shop-tab", {id: "themes"}); await page.waitForSelector('dialog[open] [data-act="shop-use"][data-kind="skin"]');
    const other = await page.evaluate(was => { const b = [...document.querySelectorAll('dialog[open] [data-act="shop-use"][data-kind="skin"]')].find(x => x.dataset.id !== "classic" && x.dataset.id !== was); b.click(); return b.dataset.id; }, res.before);
    await page.waitForTimeout(300);
    let end = await timeUp(); ok(end.shown === other && !end.active && !end.banner, "a free theme picked during a preview stays when the preview ends: " + JSON.stringify([other, end]));
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await reset(); await page.evaluate(() => { const S = window.__crSrv = {balance: 500, owned: []}, prices = {skin: 300, sticker: 100, card: 100, pin: 50, note: 100};
      window.SBCREDITS.fake({rpc: async (fn, a) => fn === "studyboard_credits_me" ? {data: {on: true, balance: S.balance, bought: true, owned: S.owned.slice(), prices, packs: []}, error: null} : fn === "studyboard_buy_item" ? (S.balance -= prices[a.p_kind], S.owned.push([a.p_kind, a.p_item]), {data: {ok: true, balance: S.balance}, error: null}) : {data: null, error: {}}}, {id: "11111111-2222-4333-8444-555555555555", email: "a@b.co"}); });
    await page.waitForFunction(() => SBCREDITS.state(), null, {timeout: 10000});
    const buy = await page.evaluate(() => SBTP.ordered().find(id => !window.__sbCollPreview.owns("skin", id) && SBCREDITS.priceOf("skin", id)));
    await page.evaluate(id => window.__sbCollPreview.start(id), buy); srv.owned = buy;
    await act("shop-unlock", {kind: "skin", id: buy}); await page.locator('dialog[open] [data-act="sbc-buy"]').first().click();
    await page.waitForFunction(id => SBCREDITS.owns("skin", id), buy, {timeout: 10000});
    end = await timeUp(); // (its own copy of the theme's files comes from the server, in place of the preview's)
    await page.waitForFunction(id => window.__sbCollPreview.shown() === id, buy, {timeout: 8000}).catch(() => {}); end.shown = await page.evaluate(() => window.__sbCollPreview.shown());
    ok(end.shown === buy && !end.active && !end.banner, "a Collection bought during its preview stays on when the preview ends: " + JSON.stringify([buy, end]));
    ok(errs.length === 0, "no page errors" + (errs.length ? ": " + errs[0] : ""));
    console.log("\ncollection-preview: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
