// node tests/sign-out.e2e.js (Playwright + Chromium; no network)
// Signing out, with a stand-in for the account and for this device's push subscription: notifications to the device are turned off
// while the sign-in still lasts, a server that never answers doesn't hold the sign-out up, the desktop app forgets every school
// site's sign-in, and a plain reload does none of that.
// Then with the real sign-in library and a stand-in for its server: whatever the network does, signing out (from Settings, by leaving
// your own server, or from the birthday question) takes a few seconds and the next start isn't signed in; online it still ends the
// sign-in on the server; and being offline without signing out signs nobody out.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const INDEX = path.resolve(process.env.INDEX || path.join(__dirname, "..", "index.html")), ROOT = path.dirname(INDEX);
const TYPES = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css"};
const web = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0]).replace(/^\/+$/, "/index.html")); fs.readFile(f.startsWith(ROOT) ? f : "/nonexistent", (e, b) => { r.writeHead(e ? 404 : 200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); r.end(e ? "" : b); }); });
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) bad++; console.log((c ? "ok - " : "NOT OK - ") + m); };

async function device(browser, base, o) {
  const ctx = await browser.newContext({viewport: {width: 1200, height: 900}, serviceWorkers: "block"}), log = [];
  await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
  await ctx.route(u => !/127\.0\.0\.1/.test(u.host) && !/^(blob|data):/.test(u.href), r => r.abort());
  await ctx.exposeFunction("__log", s => { log.push({s, at: Date.now()}); });
  await ctx.addInitScript(({hang, desk, sub}) => {
    window.__SB_TEST = true;
    if (!localStorage.getItem("seeded")) {
      ["seeded", "sb:onboarded", "studioso:welcomed", "in"].forEach(k => localStorage.setItem(k, "1")); ["studioso:tour", "studyboard:tour"].forEach(k => localStorage.setItem(k, "done"));
      if (sub) localStorage.setItem("studyboard:push", JSON.stringify({endpoint: "https://push.example/one", at: Date.now()}));
      localStorage.setItem("studyboard:remSnooze", JSON.stringify([{id: "x", at: Date.now() + 9e6, title: "Private essay"}]));
    }
    const never = () => new Promise(() => {});
    const query = table => { const chain = []; const b = new Proxy({}, {get: (_, m) => m === "then" ? (yes, no) => {
      const del = chain.find(c => c[0] === "delete"), ep = chain.find(c => c[0] === "eq" && c[1] === "endpoint");
      if (table === "push_subscriptions" && del) __log("subscription removed from the account: " + (ep && ep[2]) + (localStorage.getItem("in") ? "" : " (already signed out)"));
      return (hang && table === "push_subscriptions" ? never() : Promise.resolve({data: [], error: null})).then(yes, no);
    } : (...a) => { chain.push([m, ...a]); return b; }}); return b; };
    const user = {id: "u1", email: "student@example.com"};
    window.supabase = {createClient: () => ({
      auth: {getSession: async () => ({data: {session: localStorage.getItem("in") ? {user, access_token: "t"} : null}}), getUser: async () => ({data: {user}}), onAuthStateChange: () => ({data: {subscription: {unsubscribe() {}}}}),
        signOut: async () => { localStorage.removeItem("in"); __log("signed out"); return {error: null}; }},
      from: query, rpc: async () => ({data: null, error: {message: "Could not find the function", code: "PGRST202"}}), channel: () => { const c = {on: () => c, subscribe: () => c}; return c; }, removeChannel() {},
      storage: {from: () => ({upload: async () => ({error: {message: "none"}}), remove: async () => ({}), download: async () => ({error: {message: "none"}})})}, functions: {invoke: async () => ({data: null, error: {message: "none"}})}})};
    window.addEventListener("sb:signing-out", () => __log("told the rest of the app" + (localStorage.getItem("in") ? "" : " (already signed out)")));
    if (sub) navigator.serviceWorker.getRegistration = async () => ({pushManager: {getSubscription: async () => ({endpoint: "https://push.example/one", unsubscribe: () => { __log("unsubscribed"); return hang ? never() : Promise.resolve(true); }})}});
    if (desk) {
      const lms = {signOut: async id => { __log("school sign-in cleared: " + id); return true; }, connect: async () => null, sync: async () => null, ping: async () => null, prefs: async () => ({})};
      window.studiosoDesktop = new Proxy({lms, version: "1.0.0", platform: "win32", dataDir: async () => "C:\\Studyboard", read: async () => null, write: async () => true, exists: async () => false, mkdir: async () => true, list: async () => [], onFlush() {}, flushed() {}, getDesktopSettings: async () => ({}), getPower: async () => ({})},
        {get: (t, k) => k in t ? t[k] : k === "then" ? undefined : () => Promise.resolve(null)});
    }
  }, o);
  const page = await ctx.newPage(); page.on("pageerror", e => console.log("page error:", e.message));
  await page.goto(base); await page.waitForFunction(() => window.__sbSync && __sbSync.cloud.on === true, null, {timeout: 40000});
  return {ctx, page, log, out: async () => {
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "sb-signout"; document.body.appendChild(b); b.click(); b.remove(); });
    const go = page.locator("#dlg[open] [data-submit]", {hasText: "Sign Out"}); await go.waitFor({timeout: 15000});
    const again = page.waitForEvent("load", {timeout: 25000}), at = Date.now(); await go.click(); await again;   // signing out ends with a reload
    return at; }};
}

// net: "on" answers, "off" fails at once as with no connection, "hang" never answers. An hour offline is played by moving the saved
// sign-in's end into the past
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url"), secs = () => Math.floor(Date.now() / 1000);
const account = {id: "u1", aud: "authenticated", role: "authenticated", email: "student@example.com", app_metadata: {provider: "email"}, user_metadata: {}};
const session = rt => ({access_token: b64({alg: "HS256", typ: "JWT"}) + "." + b64({sub: "u1", role: "authenticated", exp: secs() + 3600}) + ".sig", refresh_token: rt, expires_in: 3600, expires_at: secs() + 3600, token_type: "bearer", user: account});
async function realDevice(browser, base, way, o = {}) {
  const S = {net: "on", auth: [], slow: 0}, ctx = await browser.newContext({viewport: {width: 1200, height: 900}, serviceWorkers: "block"});
  await ctx.routeWebSocket(/supabase\.co|own\.example/, ws => ws.close());
  await ctx.route(u => !/127\.0\.0\.1/.test(u.host) && !/^(blob|data):/.test(u.href), async r => {
    const u = new URL(r.request().url()), post = r.request().method() === "POST", cors = {"access-control-allow-origin": "*"};
    if (S.net === "off" || !/supabase\.co|own\.example/.test(u.host)) return r.abort("internetdisconnected");
    if (S.net === "hang") return;
    const json = (b, status = 200) => r.fulfill({status, contentType: "application/json", headers: cors, body: JSON.stringify(b)});
    if (u.pathname.startsWith("/auth/v1/")) {
      const what = u.pathname.slice(9) + (u.searchParams.get("scope") ? " " + u.searchParams.get("scope") : "");
      if (S.slow) await new Promise(z => setTimeout(z, S.slow));
      S.auth.push(what);
      return u.pathname.endsWith("/token") ? json(session("rt2")) : u.pathname.endsWith("/user") ? json(account) : r.fulfill({status: 204, headers: cors});
    }
    if (u.pathname.endsWith("/rpc/my_age")) return json(way === "age" ? null : 20);
    if (/\/rpc\//.test(u.pathname)) return json({code: "PGRST202", message: "Could not find the function"}, 404);
    if (post && u.pathname.endsWith("/items")) { const b = JSON.parse(r.request().postData()), row = Array.isArray(b) ? b[0] : b; return json(/object/.test(r.request().headers().accept || "") ? row : [row], 201); }
    return json([]);
  });
  await ctx.addInitScript(({saved, own, phone}) => {
    window.__SB_TEST = true;
    if (phone) { const at = k => "keychain:" + k; window.StudyboardAuthStorage = {getItem: async k => localStorage.getItem(at(k)), setItem: async (k, v) => localStorage.setItem(at(k), v), removeItem: async k => localStorage.removeItem(at(k))}; }
    if (localStorage.getItem("seeded")) return;
    ["seeded", "sb:onboarded", "studioso:welcomed"].forEach(k => localStorage.setItem(k, "1")); ["studioso:tour", "studyboard:tour"].forEach(k => localStorage.setItem(k, "done"));
    localStorage.setItem((phone ? "keychain:" : "") + "studioso-auth", saved);
    if (own) localStorage.setItem("studioso:sb", JSON.stringify({url: "https://own.example", key: "sb_publishable_test"}));
  }, {saved: JSON.stringify(session("rt1")), own: way === "own", phone: !!o.phone});
  const page = await ctx.newPage(); page.on("pageerror", e => console.log("page error:", e.message));
  const key = (o.phone ? "keychain:" : "") + "studioso-auth";
  const synced = p => p.waitForFunction(() => window.__sbSync && __sbSync.cloud.on === true, null, {timeout: 40000});
  await page.goto(base);
  if (way === "age") await page.locator("#dlg[open] #bdLater").waitFor({timeout: 40000}); else await synced(page);
  const press = act => page.evaluate(a => { const b = document.createElement("button"); b.dataset.act = a; document.body.appendChild(b); b.click(); b.remove(); }, act);
  const d = {ctx, page, S, synced, act: press,
    hourOffline: () => { S.net = "off"; return page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.expires_at = Math.floor(Date.now() / 1000) - 600; localStorage.setItem(k, JSON.stringify(s)); }, key); },
    saved: (p = page) => p.evaluate(k => localStorage.getItem(k) !== null, key),
    press: async () => {
      let go = page.locator("#bdLater");
      if (way !== "age") { await press(way === "own" ? "sb-connect" : "sb-signout"); if (way === "own") await page.locator("#sbBack").click(); go = page.locator("#dlg[open] [data-submit]", {hasText: way === "own" ? "Switch" : "Sign Out"}); await go.waitFor({timeout: 15000}); }
      await go.click(); },
    out: async () => { S.auth.length = 0; const again = page.waitForEvent("load", {timeout: 45000}); await d.press(); const at = Date.now(); await again; return Date.now() - at; },
    // the next time Studyboard is opened: is anyone signed in?
    start: async net => { S.net = net; S.auth.length = 0; await page.reload(); await page.waitForFunction(() => !!window.__sbSync); await page.waitForTimeout(3500); return await d.saved() || S.auth.length > 0 || page.evaluate(() => __sbSync.cloud.on === true); }};
  return d;
}

(async () => {
  await new Promise(r => web.listen(0, "127.0.0.1", r));
  const base = "http://127.0.0.1:" + web.address().port + "/", browser = await chromium.launch({executablePath});
  const said = d => d.log.map(x => x.s), pos = (d, re) => said(d).findIndex(s => re.test(s));
  try {
    let d = await device(browser, base, {sub: true});
    await d.page.reload(); await d.page.waitForFunction(() => window.__sbSync && __sbSync.cloud.on === true, null, {timeout: 40000});
    ok(!d.log.length && await d.page.evaluate(() => !!localStorage.getItem("studyboard:push")), "a reload keeps this device's notifications on");
    await d.out();
    ok(pos(d, /^told the rest of the app$/) === 0, "the rest of the app hears it first, still signed in: " + said(d).join(" | "));
    ok(pos(d, /^unsubscribed/) >= 0 && pos(d, /^subscription removed from the account: https:\/\/push\.example\/one$/) >= 0 && pos(d, /removed from/) < pos(d, /^signed out/), "notifications are turned off before the sign-in ends");
    ok(await d.page.evaluate(() => ["push", "remFired", "remSnooze"].every(k => !localStorage.getItem("studyboard:" + k))), "nothing about them is left on the device");
    await d.ctx.close();

    d = await device(browser, base, {sub: true, hang: true});
    const at = await d.out(), took = d.log.find(x => x.s === "signed out").at - at;
    ok(took < 6000, `a push service that never answers doesn't hold it up (${took} ms)`);
    await d.ctx.close();

    d = await device(browser, base, {desk: true});
    await d.page.reload(); await d.page.waitForFunction(() => window.__sbSync && __sbSync.cloud.on === true, null, {timeout: 40000});
    ok(pos(d, /^school/) < 0, "desktop: a reload keeps the school sign-ins");
    await d.out();
    const cleared = said(d).filter(s => /^school/.test(s)).map(s => s.split(": ")[1]).sort().join();
    ok(cleared === "blackboard,brightspace,canvas,moodle", "desktop: signing out clears every school site's sign-in: " + cleared);
    await d.ctx.close();

    // the real library
    const FEW = 12000;   // (normally about 2 to 7 seconds; it was 20 to 27)
    d = await realDevice(browser, base, "normal");
    await d.hourOffline(); await d.page.reload(); await d.page.waitForFunction(() => !!window.__sbSync); await d.page.waitForTimeout(3500);
    ok(await d.saved(), "more than an hour offline, opened again, not signed out: the sign-in is kept");
    // (the library tries to renew it for up to half a minute, then gives up: nobody is signed in, but it's still their account)
    const row = async () => {
      await d.act("menu"); await d.page.locator("#dlg[open] .us-cats button", {hasText: /^\s*Account/}).first().click();
      const x = await d.page.evaluate(() => { const b = document.querySelector("#dlg [data-act=sb-signout]"), r = {t: b ? b.parentElement.textContent : "", no: !!document.querySelector("#dlg [data-act=sb-signin]")}; document.getElementById("dlg").close(); return r; });
      return x;
    };
    let rw = await row();
    ok(/Signed in as student@example\.com/.test(rw.t) && !rw.no, "Settings says whose account it is, with Sign Out: " + rw.t);
    await d.page.waitForTimeout(32000);
    ok(!await d.page.evaluate(() => document.getElementById("dlg").open), "no sign-in box over the planner, which couldn't work without a connection");
    rw = await row();
    ok(/Signed in as student@example\.com/.test(rw.t) && !rw.no, "and Settings still says so once renewing it has been given up");
    { const ms = await d.out(); ok(ms < FEW && !await d.start("off") && !await d.start("on"), `and Sign Out there signs out for good (${ms} ms)`); await d.ctx.close(); }
    d = await realDevice(browser, base, "normal");
    await d.hourOffline(); await d.page.reload(); await d.page.waitForFunction(() => !!window.__sbSync); await d.page.waitForTimeout(1500);
    d.S.net = "on"; await d.page.reload(); await d.synced(d.page);
    ok(await d.saved(), "and it's signed in and syncing once the connection is back");
    await d.hourOffline(); await d.page.evaluate(() => Object.defineProperty(navigator, "onLine", {get: () => false}));
    let ms = await d.out();
    ok(ms < FEW, `signing out then, still offline, takes a few seconds (${ms} ms)`);
    ok(!await d.start("off"), "the next start offline isn't signed in");
    ok(!await d.start("on"), "nor the next one online");
    await d.ctx.close();

    d = await realDevice(browser, base, "own");
    await d.hourOffline(); ms = await d.out();
    ok(ms < FEW && !await d.start("off") && !await d.start("on"), `leaving your own server after an hour offline: signed out in a few seconds, and still at the next starts (${ms} ms)`);
    await d.ctx.close();

    d = await realDevice(browser, base, "age", {phone: true});
    await d.hourOffline(); ms = await d.out();
    ok(ms < FEW && !await d.start("off") && !await d.start("on"), `Sign Out on the birthday question, on a phone (its own storage), the same (${ms} ms)`);
    await d.ctx.close();

    d = await realDevice(browser, base, "normal");
    d.S.net = "hang"; ms = await d.out().catch(() => 45000);
    ok(ms < FEW && !await d.start("on"), `a server that never answers: the same (${ms} ms)`);
    await d.ctx.close();

    for (const [way, old] of [["normal"], ["normal", true], ["own"], ["age"]]) {
      d = await realDevice(browser, base, way);
      if (old) await d.hourOffline();
      d.S.net = "on"; d.S.slow = 1500; ms = await d.out();
      ok(d.S.auth.filter(x => /^logout/.test(x)).join() === "logout global" && ms >= 1500, `online (${way}${old ? ", the sign-in just ran out" : ""}): the server is asked once to end the sign-in everywhere, and its answer is waited for: ${d.S.auth.join()}`);
      await d.ctx.close();
    }

    // the tab that signed out was closed before it finished: another open one finishes the job, the sign-in too
    d = await realDevice(browser, base, "normal");
    const other = await d.ctx.newPage(); await other.clock.install(); await other.goto(base); await d.synced(other);
    await d.hourOffline(); await d.press(); await other.waitForTimeout(300); await d.page.close();
    const done = other.waitForEvent("load", {timeout: 30000}); await other.clock.fastForward(21000); await other.clock.resume(); await done;
    ok(!await d.saved(other), "closed halfway, another open tab finishes signing out");
    await d.ctx.close();
  } finally { await browser.close(); web.close(); }
  console.log(`sign-out.e2e.js: ${n - bad} of ${n} checks passed`);
  assert(!bad, bad + " checks failed");
})().catch(e => { console.error(e.message || e); process.exit(1); });
