// node tests/theme-packs.e2e.js
// Pro content comes from the server as packs (THEME-PACKS.md, src/js/20-packs.js): a stand-in for the theme-pack edge function
// (tests/pack-server.js) follows the same rules as supabase-functions/theme-pack, and the plan comes from signed tokens
// (tests/ent-token-fixture.js). Checks a Pro student, a free student (with PLAN.isPro forced on, and with previews), a trial,
// offline use, Pro ending (here and in a second tab), another account signing in, server trouble of every kind, a slow server,
// the preview's clock, a full disk, and phone, dark and reduced-motion views.
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const ENT = require("./ent-token-fixture"), PS = require("./pack-server"), CSP = require("../scripts/csp");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2", ".mp3": "audio/mpeg"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  // the app page gets the website's own header policy too (scripts/build-site.js): the browser applies it as well as the page's,
  // so a pack's script must be allowed by both
  const head = {"content-type": MIME[path.extname(f)] || "application/octet-stream"};
  if (p === "/index.html") head["content-security-policy"] = CSP.appPolicy(CSP.strictHeaders(CSP.apply(fs.readFileSync(f, "utf8")), fs.readFileSync(path.join(root, "_headers"), "utf8")));
  res.writeHead(200, head);
  if (p === "/bundle/app.js") { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const results = [];
// TP_ONLY=pro,free,trial,trouble runs only those parts
const only = k => !process.env.TP_ONLY || process.env.TP_ONLY.split(",").includes(k);
const PAGES = new Set();
// page errors are reported with the step they happened in
const step = async (name, fn) => {
  try { await fn(); } catch (e) { results.push(["FAIL", name]); throw e; }
  const errs = [...PAGES].flatMap(p => p.errs.splice(0));
  if (errs.length) for (const p of PAGES) { try { if (!p.isClosed()) console.log("BAD", await p.evaluate(() => window.__sbComp && __sbComp.bad ? __sbComp.bad() : "?")); } catch (e) {} }
  if (errs.length) { results.push(["FAIL", name + ": page errors " + errs.join(" | ")]); throw new Error("page errors in " + name + ": " + errs.join(" | ")); }
  results.push(["pass", name]);
};
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
const day = 864e5, iso = ms => new Date(Date.now() + ms).toISOString();

// What the server knows: each account's plan, and the previews it has counted
const S = {rows: {}, fail: null, delay: 0, previews: {}, previewSecs: 300, calls: []};
function policy(c){
  if (S.fail) return typeof S.fail === "function" ? S.fail(c) : S.fail;
  const row = c.uid ? S.rows[c.uid] : null, pro = c.uid && ENT.tierOf(row) !== "free";
  const key = c.uid || "guest:" + c.device, pv = S.previews[key] || (S.previews[key] = {used: {}, n: 0});
  const now = Date.now(), running = Object.values(pv.used).filter(t => t > now);
  const out = (() => {
    if (pro) return {kind: "full", ttl: 86400};
    if (c.id === "sfx") return running.length ? {kind: "preview", ttl: Math.ceil((Math.max(...running) - now) / 1000)} : {status: 403, why: "pro"};
    if (!c.preview) return {status: 403, why: "pro"};
    if (pv.used[c.id]) return pv.used[c.id] > now ? {kind: "preview", ttl: Math.ceil((pv.used[c.id] - now) / 1000), left: 3 - pv.n} : {status: 403, why: "used", left: 3 - pv.n};
    if (pv.n >= 3) return {status: 403, why: "none", left: 0};
    pv.used[c.id] = now + S.previewSecs * 1000; pv.n++;
    return {kind: "preview", ttl: S.previewSecs, left: 3 - pv.n};
  })();
  return S.delay ? new Promise(r => setTimeout(() => r(out), S.delay)) : out;
}

const A = "11111111-2222-3333-4444-555555555555", B = "66666666-2222-3333-4444-555555555555";
let browser, base;
// A browser profile signed in as uid (or a guest), with the app's server stood in for
async function profile(uid, opts = {}){
  const o = Object.assign({viewport: {width: 1280, height: 860}, serviceWorkers: "block"}, opts.ctx || {});
  const ctx = await browser.newContext(o);
  const st = {uid};
  await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
  await PS.route(ctx, c => (st.offline ? "offline" : policy(c)), S.calls);
  await ctx.route(/supabase\.co/, async r => {
    const u = new URL(r.request().url()), H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-expose-headers": "X-Server-Time"};
    if (st.offline) return r.abort("internetdisconnected");
    if (u.pathname.startsWith("/functions/v1/theme-pack") || u.pathname.startsWith("/storage/")) return r.fallback();
    if (r.request().method() === "OPTIONS") return r.fulfill({status: 200, headers: H, body: "ok"});
    const USER = {id: st.uid, aud: "authenticated", role: "authenticated", email: `s-${String(st.uid).slice(0, 4)}@example.edu`, email_confirmed_at: new Date().toISOString(), app_metadata: {provider: "google"}, user_metadata: {}};
    const jwt = () => b64({alg: "HS256", typ: "JWT"}) + "." + b64({sub: st.uid, aud: "authenticated", role: "authenticated", email: USER.email, exp: Math.floor(Date.now() / 1000) + 3600}) + ".sig";
    if (u.pathname === "/auth/v1/authorize") return r.fulfill({status: 302, headers: {location: u.searchParams.get("redirect_to") + "#access_token=" + jwt() + "&refresh_token=rt&expires_in=3600&token_type=bearer"}});
    if (u.pathname === "/auth/v1/token") return r.fulfill({status: 200, contentType: "application/json", headers: H, body: JSON.stringify({access_token: jwt(), refresh_token: "rt", expires_in: 3600, token_type: "bearer", user: USER})});
    if (u.pathname === "/auth/v1/user") return r.fulfill({status: 200, contentType: "application/json", headers: H, body: JSON.stringify(USER)});
    if (u.pathname.startsWith("/functions/v1/entitlement-token")) return r.fulfill({status: 200, contentType: "application/json", headers: Object.assign({"x-server-time": String(Math.floor(Date.now() / 1000))}, H), body: JSON.stringify(ENT.token(st.uid, ENT.tierOf(S.rows[st.uid])))});
    if (u.pathname.startsWith("/rest/v1/studyboard_entitlements")) return r.fulfill({status: 200, contentType: "application/json", headers: H, body: JSON.stringify(S.rows[st.uid] ? Object.assign({user_id: st.uid}, S.rows[st.uid]) : null)});
    if (u.pathname.startsWith("/rest/") || u.pathname.startsWith("/functions/")) return r.fulfill({status: 200, contentType: "application/json", headers: H, body: "[]"});
    return r.abort();
  });
  await ctx.route(/ai\.studyboardapp\.com/, r => r.abort());
  await ctx.addInitScript(guest => { window.__SB_TEST = true; try { localStorage.setItem("studyboard:paywall-test", "1"); if (guest) { localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, !uid);
  return {ctx, st};
}
async function openPage(p, signIn){
  const page = await p.ctx.newPage(); page.errs = []; PAGES.add(page); page.on("pageerror", e => page.errs.push(e.message + " @ " + String(e.stack || "").split("\n").slice(1, 4).join(" ")));
  page.on("console", m => { if (/DIAG/.test(m.text())) console.log(m.text().slice(0, 1500)); });
  page.toasts = []; await page.exposeFunction("__toastSeen", t => page.toasts.push(t)).catch(() => {});
  await page.addInitScript(() => { new MutationObserver(() => { document.querySelectorAll(".toast, #toast, [role=status]").forEach(t => { const x = (t.innerText || "").trim(); if (x && t.__seen !== x) { t.__seen = x; try { window.__toastSeen(x); } catch (e) {} } }); }).observe(document, {subtree: true, childList: true, characterData: true}); });
  await page.goto(base);
  if (signIn) await signInOn(page);
  await settle(page);
  return page;
}
async function signInOn(page){
  {
    await page.waitForSelector('dialog[open] .sb-welc [data-sbm="signin"]', {timeout: 20000});
    await page.click('dialog[open] .sb-welc [data-sbm="signin"]');
    await page.waitForSelector("dialog[open] [data-oauth=google]", {timeout: 8000});
    await page.click("dialog[open] [data-oauth=google]");
    await page.waitForFunction(() => { const k = Object.keys(localStorage).find(x => /studioso-auth/.test(x)); return !!k && /access_token/.test(localStorage.getItem(k)); }, null, {timeout: 15000});
  }
}
// The app's own Sign Out (Settings), confirmed; the page reloads empty
async function signOut(page){
  await act(page, "sb-signout"); await page.waitForSelector("dialog[open] [data-submit]", {timeout: 10000});
  await Promise.all([page.waitForNavigation({timeout: 20000}), page.click("dialog[open] [data-submit]")]);
  await page.waitForTimeout(1500);
}
const settle = async page => { await page.waitForFunction(() => window.__sbPlanObj && window.__sbPlanObj() && window.SBPACKS, null, {timeout: 20000}); await page.waitForTimeout(3000); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); };
const act = (page, a, data) => page.evaluate(([a, data]) => { const b = document.createElement("button"); b.dataset.act = a; Object.assign(b.dataset, data || {}); document.body.appendChild(b); b.click(); b.remove(); }, [a, data]);
const skin = page => page.evaluate(() => document.documentElement.dataset.skin || "");
const wear = async (page, id) => { await act(page, "shop-use", {kind: "skin", id}); await page.waitForTimeout(300); };
const scene = page => page.evaluate(() => !!document.querySelector("#sceneArt canvas, #sceneArt svg"));
const kept = (page, uid) => page.evaluate(uid => new Promise(res => { const r = indexedDB.open("studyboard-packs", 1); r.onupgradeneeded = () => r.result.createObjectStore("p"); r.onsuccess = () => { const t = r.result.transaction("p", "readonly").objectStore("p").getAllKeys(); t.onsuccess = () => { res(t.result.filter(k => !uid || String(k).startsWith(uid + "|")).map(k => String(k).split("|")[1])); r.result.close(); }; }; r.onerror = () => res(null); }), uid);
// Two pictures of the scene a second apart differ: it animates
async function animates(page){
  await page.waitForFunction(() => document.querySelector("#sceneArt canvas") && getComputedStyle(document.querySelector("#sceneArt")).visibility !== "hidden", null, {timeout: 15000});
  await page.waitForTimeout(1200);
  const a = await page.screenshot({clip: {x: 0, y: 0, width: 600, height: 400}}); await page.waitForTimeout(1500);
  const b = await page.screenshot({clip: {x: 0, y: 0, width: 600, height: 400}});
  return !a.equals(b);
}
const plain = async page => !(await scene(page)) && (await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--bg") !== "" || true));
const packCalls = id => S.calls.filter(c => c.id === id).length;

(async () => {
  await new Promise(r => server.listen(0, r)); base = "http://localhost:" + server.address().port + "/";
  browser = await chromium.launch({executablePath});
  try {
    /* ---------- The shipped app carries no Pro content ---------- */
    await step("bundle has no Pro scenes, companions or sounds (see theme-packs-bundle.test.js too)", async () => {
      const app = fs.readFileSync(path.join(root, "bundle/app.js"), "utf8");
      ok(!/SCN20_LIB|function buildSceneAt/.test(app), "bundle/app.js has no scene library");
      ok(!fs.existsSync(path.join(root, "sounds/theme")) && !fs.existsSync(path.join(root, "sounds/ev")), "sounds/ has no Pro sounds");
    });

    if (only("pro")) {
    /* ---------- A Pro student ---------- */
    S.rows[A] = {plan: "pro", pro_until: iso(30 * day)};
    const pro = await profile(A, {ctx: {serviceWorkers: "allow"}});
    let p1 = await openPage(pro, true);
    await step("Pro picks a Pro theme and it animates", async () => {
      ok(await p1.evaluate(() => __sbPlanObj().isPro()), "signed in as Pro (a signed token)");
      ok(packCalls("ocean") === 0, "no pack is asked for until a Pro theme is worn");
      await wear(p1, "ocean");
      await p1.waitForFunction(() => SBPACKS.ready("ocean") && document.documentElement.dataset.skin === "ocean", null, {timeout: 15000});
      ok(await animates(p1), "Ocean is worn and its scene animates");
      ok(packCalls("ocean") === 1, "its pack was asked for once");
      await p1.waitForFunction(uid => new Promise(res => { const r = indexedDB.open("studyboard-packs", 1); r.onsuccess = () => { const q = r.result.transaction("p").objectStore("p").get(uid + "|ocean"); q.onsuccess = () => { res(!!q.result); r.result.close(); }; }; }), A, {timeout: 5000});
      ok((await kept(p1, A)).includes("ocean"), "and kept on this device for this account");
    });
    await step("Pro companion: drawn in full once its theme's pack is here", async () => {
      const ids = await p1.evaluate(() => { const t = (window.__sbComp ? __sbComp.themes() : []).find(x => x.theme === "ocean"); return t ? t.ids : null; });
      if (ids) ok(!(await p1.evaluate(id => __sbComp.stub(id), ids[0])), "Ocean's companions are drawn from the pack");
      else ok(await p1.evaluate(() => !!(SBPACKS.comp("ocean") && SBPACKS.comp("ocean").companions.length)), "Ocean's pack brings its companions");
    });
    await step("dark mode, phone size, reduced motion", async () => {
      await p1.emulateMedia({colorScheme: "dark"}); await p1.waitForTimeout(800);
      ok(await scene(p1), "dark: the scene is drawn");
      await p1.setViewportSize({width: 390, height: 844}); await p1.waitForTimeout(1200);
      ok(await scene(p1) && (await skin(p1)) === "ocean", "phone size: the scene is drawn");
      await p1.emulateMedia({reducedMotion: "reduce"}); await p1.waitForTimeout(1200);
      ok(await scene(p1), "reduced motion: the scene is still there");
      await p1.emulateMedia({colorScheme: "light", reducedMotion: "no-preference"}); await p1.setViewportSize({width: 1280, height: 860}); await p1.waitForTimeout(800);
    });
    await step("offline at start-up with a kept pack (service worker)", async () => {
      await p1.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, {timeout: 20000}).catch(() => {});
      const sw = await p1.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
      pro.st.offline = true; const before = packCalls("ocean");
      if (sw) { await pro.ctx.setOffline(true); await p1.reload(); }
      else await p1.reload();   // (no service worker on this run: Supabase and the pack server are unreachable, the page itself still loads)
      await p1.waitForFunction(() => window.SBPACKS && SBPACKS.ready("ocean") && document.documentElement.dataset.skin === "ocean", null, {timeout: 20000});
      ok(packCalls("ocean") === before, `offline${sw ? " (page from the service worker)" : ""}: Ocean comes from this device, no server asked`);
      ok(await scene(p1), "and its scene is drawn");
      if (sw) await pro.ctx.setOffline(false);
      pro.st.offline = false;
    });
    await step("the service worker updating while a pack is kept", async () => {
      const r = await p1.evaluate(async () => { const reg = await navigator.serviceWorker.getRegistration(); if (!reg) return "none"; await reg.update().catch(() => {}); return "ok"; }).catch(() => "none");
      await p1.reload(); await p1.waitForFunction(() => window.SBPACKS && SBPACKS.ready("ocean"), null, {timeout: 20000});
      ok((await kept(p1, A)).includes("ocean"), `the kept pack survives a service worker update (${r})`);
    });
    let p2;
    await step("two tabs; Pro ending mid-session drops what's kept, in both tabs", async () => {
      p2 = await pro.ctx.newPage(); p2.errs = []; PAGES.add(p2); p2.on("console", m => { if (/DIAG/.test(m.text())) console.log("P2 " + m.text().slice(0, 1500)); }); p2.on("pageerror", e => p2.errs.push(e.message + " @ " + String(e.stack || "").split("\n").slice(1, 5).join(" ")));
      await p2.goto(base); await settle(p2);
      await p2.waitForFunction(() => SBPACKS.ready("ocean"), null, {timeout: 15000});
      ok((await skin(p2)) === "ocean", "a second tab shows Ocean from the kept pack");
      S.rows[A] = {plan: "pro", pro_until: iso(-30 * day)};
      await p1.evaluate(() => __sbPlanObj().refresh()); await p1.waitForTimeout(1500);
      ok(!(await p1.evaluate(() => __sbPlanObj().isPro())), "the signed check says Pro ended");
      ok((await kept(p1, A)).length === 0, "what was kept for Pro is gone from this device");
      // the app's style grace keeps Ocean on for the rest of this session; a reload ends it
      await p1.reload(); await settle(p1); await p1.waitForTimeout(1500);
      ok((await skin(p1)) !== "ocean" && !(await p1.evaluate(() => SBPACKS.ready("ocean"))), "after a reload: the free theme, no pack");
      await p2.waitForTimeout(500);
      ok(!(await p2.evaluate(() => SBPACKS.ready("ocean") && SBPACKS.rec("ocean").kind === "full")) || (await p2.evaluate(() => __sbPlanObj().styleGrace && __sbPlanObj().styleGrace())), "the other tab let go of it too (or keeps it only for its own style grace)");
      await p2.close();
    });
    await step("Pro ending while offline: dropped at the next signed check", async () => {
      S.rows[A] = {plan: "pro", pro_until: iso(30 * day)};
      await p1.evaluate(() => __sbPlanObj().refresh()); await wear(p1, "galaxy");
      await p1.waitForFunction(() => SBPACKS.ready("galaxy"), null, {timeout: 15000}); await p1.waitForTimeout(800);
      ok((await kept(p1, A)).includes("galaxy"), "Galaxy kept");
      pro.st.offline = true; S.rows[A] = {plan: "free"};
      await p1.evaluate(() => __sbPlanObj().refresh()); await p1.waitForTimeout(800);
      ok((await kept(p1, A)).includes("galaxy") && (await skin(p1)) === "galaxy", "offline: no signed answer, so nothing changes yet");
      pro.st.offline = false; await p1.evaluate(() => __sbPlanObj().refresh()); await p1.waitForTimeout(1200);
      ok(!(await kept(p1, A)).includes("galaxy"), "back online: the signed check says free, and Galaxy goes");
    });
    await step("sign in as another account: nothing carries over", async () => {
      S.rows[A] = {plan: "pro", pro_until: iso(30 * day)};
      await p1.evaluate(() => __sbPlanObj().refresh()); await wear(p1, "ocean");
      await p1.waitForFunction(() => SBPACKS.ready("ocean"), null, {timeout: 15000}); await p1.waitForTimeout(800);
      // another account on the same device (B, free): the app's own sign-out wipes this device's copy, packs included
      await signOut(p1);
      ok((await kept(p1, null) || []).length === 0, "signing out removes the kept packs");
      pro.st.uid = B; S.rows[B] = {plan: "free"};
      await signInOn(p1); await settle(p1);
      ok(!(await p1.evaluate(() => SBPACKS.ready("ocean"))) && (await skin(p1)) !== "ocean", "account B (free) gets nothing of A's");
      ok(p1.errs.length === 0, "no page errors: " + p1.errs.join(" | "));
      await p1.close();
    });
    await pro.ctx.close();
    }

    if (only("free")) {
    /* ---------- A free student ---------- */
    S.rows[B] = {plan: "free"};
    const free = await profile(B);
    let f1 = await openPage(free, true);
    await step("a free student who sets PLAN.isPro to true is refused", async () => {
      const from = S.calls.length, mine = () => S.calls.slice(from).filter(c => c.id === "ocean");
      await f1.evaluate(() => { const P = __sbPlanObj(); P.isPro = () => true; });
      await wear(f1, "ocean"); await f1.waitForTimeout(2500 + 4500);   // (the note waits 4 s)
      ok(mine().length >= 1 && mine().every(c => c.uid === B && !c.preview), "the app asked the server, as this account: " + JSON.stringify(mine()));
      ok(!(await f1.evaluate(() => SBPACKS.ready("ocean"))) && !(await scene(f1)), "the server refused: no pack, no scene (the free theme shows)");
      ok(f1.toasts.some(t => /part of Studyboard Pro/.test(t)), "with a quiet note");
      await f1.reload(); await settle(f1);
    });
    await step("a free student previews a Pro collection: it animates, 3 to 2, ends with the free theme and no pack", async () => {
      S.previewSecs = 12;
      ok(await f1.evaluate(() => __sbCollPreview.left()) === 3, "3 previews");
      await act(f1, "cp-start", {id: "ocean"});
      await f1.waitForFunction(() => document.documentElement.dataset.skin === "ocean" && SBPACKS.ready("ocean"), null, {timeout: 15000});
      ok(await f1.evaluate(() => __sbCollPreview.left()) === 2, "the count goes 3 to 2 (the server's count)");
      ok(await animates(f1), "the preview animates");
      ok(!(await kept(f1, B)).includes("ocean"), "a preview's pack is never kept on the device");
      await f1.waitForFunction(() => !SBPACKS.ready("ocean") && document.documentElement.dataset.skin !== "ocean", null, {timeout: 20000});
      ok(!(await scene(f1)), "when the server's time is up: the free theme is back and the pack is gone");
      await f1.waitForTimeout(1500);
      ok(!(await f1.evaluate(() => !!__sbCollPreview.status().active)), "the preview is over");
    });
    await step("the preview timer across a reload (the server's end wins)", async () => {
      S.previewSecs = 20;
      await act(f1, "cp-start", {id: "galaxy"});
      await f1.waitForFunction(() => SBPACKS.ready("galaxy"), null, {timeout: 15000});
      const t0 = Date.now(); await f1.reload(); await settle(f1);
      await f1.waitForFunction(() => SBPACKS.ready("galaxy") && document.documentElement.dataset.skin === "galaxy", null, {timeout: 15000});
      ok(await f1.evaluate(() => __sbCollPreview.left()) === 1, "after a reload: the same preview, not counted again (1 left)");
      await f1.waitForFunction(() => !SBPACKS.ready("galaxy"), null, {timeout: 30000});
      ok(Date.now() - t0 < 24000, "and it still ends when the server said");
    });
    await step("the preview with the device's clock moved back (server expiry wins)", async () => {
      S.previewSecs = 8;
      await act(f1, "cp-start", {id: "forest"});
      await f1.waitForFunction(() => SBPACKS.ready("forest"), null, {timeout: 15000});
      await f1.evaluate(() => { const real = Date.now.bind(Date), off = -3600e3; Date.now = () => real() + off; });
      await f1.waitForFunction(() => !SBPACKS.ready("forest") && document.documentElement.dataset.skin !== "forest", null, {timeout: 20000});
      ok(true, "the clock moved an hour back: the preview still ended on time");
      await f1.reload(); await settle(f1);
      ok(await f1.evaluate(() => __sbCollPreview.left()) === 0, "all 3 previews used");
      await act(f1, "cp-start", {id: "sakura"}); await f1.waitForTimeout(800);
      ok(!(await f1.evaluate(() => SBPACKS.ready("sakura"))), "a fourth isn't given");
    });
    await f1.close(); await free.ctx.close();

    await step("the preview count when offline: a clear message", async () => {
      const g = await profile(null); const gp = await openPage(g, false);
      g.st.offline = true; await g.ctx.setOffline(true);
      await act(gp, "cp-start", {id: "japan"}); await gp.waitForTimeout(1200);
      ok(gp.toasts.some(t => /Previews need an internet connection/.test(t)), "offline: 'Previews need an internet connection'");
      await g.ctx.setOffline(false); g.st.offline = false;
      await act(gp, "cp-start", {id: "japan"});
      await gp.waitForFunction(() => SBPACKS.ready("japan"), null, {timeout: 15000});
      ok((await skin(gp)) === "japan" && await gp.evaluate(() => __sbCollPreview.left()) === 2, "a guest's preview works (counted by device on the server)");
      ok(gp.errs.length === 0, "no page errors: " + gp.errs.join(" | "));
      await g.ctx.close();
    });
    }

    if (only("trial")) {
    /* ---------- Trials ---------- */
    const C = "77777777-2222-3333-4444-555555555555";
    S.rows[C] = {plan: "free", trial_until: iso(14 * day), source: "welcome"};
    const trial = await profile(C); const t1 = await openPage(trial, true);
    await step("a trial student picks a Pro theme normally", async () => {
      await wear(t1, "sakura");
      await t1.waitForFunction(() => SBPACKS.ready("sakura") && document.documentElement.dataset.skin === "sakura", null, {timeout: 15000});
      ok(await scene(t1), "Sakura is drawn on the free weeks");
    });
    await step("a trial starting mid-session: packs without a reload", async () => {
      const D = "88888888-2222-3333-4444-555555555555"; S.rows[D] = {plan: "free"};
      trial.st.uid = D; await signOut(t1);
      const t2 = t1; await signInOn(t2); await settle(t2);
      await t2.evaluate(() => { const P = __sbPlanObj(); P.isPro = () => true; });   // the shop lets them pick it (the server decides)
      await wear(t2, "italy"); await t2.waitForTimeout(2000);
      ok(!(await t2.evaluate(() => SBPACKS.ready("italy"))), "free: refused");
      S.rows[D] = {plan: "free", trial_until: iso(14 * day), source: "welcome"};
      await t2.evaluate(() => __sbPlanObj().refresh());
      await t2.waitForFunction(() => SBPACKS.ready("italy") && document.documentElement.dataset.skin === "italy", null, {timeout: 15000});
      ok(true, "the trial began: Italy arrives without a reload");
      ok(t2.errs.length === 0, "no page errors: " + t2.errs.join(" | "));
    });
    await trial.ctx.close();
    }

    if (only("trouble")) {
    /* ---------- Server trouble ---------- */
    const E = "99999999-2222-3333-4444-555555555555"; S.rows[E] = {plan: "pro", pro_until: iso(30 * day)};
    const trouble = async (label, fail, why) => step(label, async () => {
      const pr = await profile(E); const pg = await openPage(pr, true);
      S.fail = fail; await wear(pg, "egypt" === why ? "egypt" : "ocean"); await pg.waitForTimeout((fail === "timeout" ? 17000 : 2500) + 4500);   // (the note waits 4 s, in case the theme comes after all)
      ok(!(await scene(pg)) && !(await pg.evaluate(() => SBPACKS.ready("ocean"))), `${label}: the free theme shows`);
      ok(pg.toasts.some(t => /plain theme is showing/.test(t)), `${label}: with one quiet note`);
      ok(pg.errs.length === 0, `${label}: no page errors ` + pg.errs.join(" | "));
      S.fail = null; await pr.ctx.close();
    });
    await trouble("the server function missing (404)", {status: 404, why: "missing"});
    await trouble("the server function failing (500)", {status: 500, why: "server"});
    await trouble("the server refusing (403)", {status: 403, why: "pro"});
    await trouble("the server timing out", "timeout");
    await trouble("a pack that fails verification", () => ({kind: "full", ttl: 3600, tamper: true}));
    await trouble("offline with nothing kept", "offline");

    await step("a theme that fails once and comes a moment later says nothing", async () => {
      const pr = await profile(E); const pg = await openPage(pr, true);
      let n = 0; S.fail = c => { if (c.id !== "ocean") { const f = S.fail; S.fail = null; const r = policy(c); S.fail = f; return r; } if (!n++) return {status: 403, why: "pro"}; S.fail = null; return policy(c); };
      await wear(pg, "ocean"); await pg.waitForTimeout(1000);
      await pg.evaluate(() => __sbPlanObj().refresh());   // the plan check that follows (as when signing in finishes) asks again
      await pg.waitForFunction(() => SBPACKS.ready("ocean") && document.documentElement.dataset.skin === "ocean", null, {timeout: 15000});
      await pg.waitForTimeout(5000);
      ok(n >= 2 && !pg.toasts.some(t => /plain theme is showing|couldn't load|part of Studyboard Pro/.test(t)), "the theme arrived a moment later, and no note said it couldn't load: " + JSON.stringify(pg.toasts));
      S.fail = null; await pr.ctx.close();
    });
    await step("a slow server: the free theme first, then the theme, with no layout jump", async () => {
      const pr = await profile(E); const pg = await openPage(pr, true);
      await pg.evaluate(() => { window.__skins = []; new MutationObserver(() => window.__skins.push(document.documentElement.dataset.skin)).observe(document.documentElement, {attributes: true, attributeFilter: ["data-skin"]}); });
      const box = () => pg.evaluate(() => { const e = document.querySelector("[data-tab]"); const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].join(","); });
      const before = await box();
      S.delay = 3000; await wear(pg, "aquarium");
      await pg.waitForFunction(() => SBPACKS.ready("aquarium") && document.documentElement.dataset.skin === "aquarium", null, {timeout: 20000});
      const seq = await pg.evaluate(() => window.__skins.filter((s, i, a) => s !== a[i - 1]));
      ok(seq[seq.length - 1] === "aquarium" && seq.filter(s => s === "aquarium").length === 1, `one switch to the theme once its pack came, no flicker (${seq.join(" > ")})`);
      ok(await box() === before, "the layout didn't move");
      S.delay = 0; await pr.ctx.close();
    });
    await step("switching themes: the theme on screen stays while the next one loads, with a loading note", async () => {
      const pr = await profile(E); const pg = await openPage(pr, true);
      await wear(pg, "ocean");
      await pg.waitForFunction(() => SBPACKS.ready("ocean") && document.documentElement.dataset.skin === "ocean", null, {timeout: 15000});
      await pg.evaluate(() => { window.__skins = []; new MutationObserver(() => window.__skins.push(document.documentElement.dataset.skin)).observe(document.documentElement, {attributes: true, attributeFilter: ["data-skin"]}); });
      S.delay = 3000; await wear(pg, "volcano");
      await pg.waitForTimeout(800);
      const mid = await pg.evaluate(() => { const n = document.getElementById("skinLoading"); return {skin: document.documentElement.dataset.skin, note: n ? n.textContent : "", shown: !!n && n.classList.contains("show") && getComputedStyle(n).opacity !== "0", eff: __sbCollPreview.shown()}; });
      ok(mid.skin === "ocean" && mid.eff === "ocean", "the old theme stayed on screen while the next one loaded: " + JSON.stringify(mid));
      ok(mid.shown && /Loading .+…/.test(mid.note), "a note says the theme is loading: " + JSON.stringify(mid.note));
      await pg.waitForFunction(() => SBPACKS.ready("volcano") && document.documentElement.dataset.skin === "volcano", null, {timeout: 20000});
      await pg.waitForFunction(() => !document.getElementById("skinLoading"), null, {timeout: 3000});
      const seq = await pg.evaluate(() => window.__skins.filter((s, i, a) => s !== a[i - 1]));
      ok(seq[seq.length - 1] === "volcano" && seq.every(s => s === "ocean" || s === "volcano"), `straight from the old theme to the new one, no plain theme between (${seq.join(" > ")})`);
      S.delay = 0; await pr.ctx.close();
    });
    await step("storage full: the pack still works now, just isn't kept", async () => {
      const pr = await profile(E); const pg = await openPage(pr, true);
      await pg.evaluate(() => { const put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function(){ if (this.name === "p") throw new DOMException("full", "QuotaExceededError"); return put.apply(this, arguments); }; });
      await wear(pg, "volcano");
      await pg.waitForFunction(() => SBPACKS.ready("volcano") && document.documentElement.dataset.skin === "volcano", null, {timeout: 15000});
      ok(!(await kept(pg, E)).includes("volcano"), "Volcano shows, and isn't kept");
      ok(pg.errs.length === 0, "no page errors " + pg.errs.join(" | "));
      await pr.ctx.close();
    });
    }
  } finally {
    await browser.close(); server.close();
    console.log("\n" + results.map(([r, s]) => `${r}  ${s}`).join("\n"));
  }
  console.log(`\ntheme-packs.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
