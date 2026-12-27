// node tests/sign-out.e2e.js (Playwright + Chromium; no network)
// Signing out, with a stand-in for the account and for this device's push subscription: notifications to the device are turned off
// while the sign-in still lasts, a server that never answers doesn't hold the sign-out up, the desktop app forgets every school
// site's sign-in, and a plain reload does none of that.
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
  } finally { await browser.close(); web.close(); }
  console.log(`sign-out.e2e.js: ${n - bad} of ${n} checks passed`);
  assert(!bad, bad + " checks failed");
})().catch(e => { console.error(e.message || e); process.exit(1); });
