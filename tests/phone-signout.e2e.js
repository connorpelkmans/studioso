// node tests/phone-signout.e2e.js: signing out in the iPhone app, with stand-ins for its plugins and for the account server. Opening
// the Sign Out question and pressing Cancel leaves the widgets, Siri's copy and this phone's capture token as they are. Confirming it
// clears all three, revokes the token while the session is still good, and writes nothing back before the page reloads.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath}), errs = [], calls = [];
  const USER = {id: "11111111-2222-3333-4444-555555555555", aud: "authenticated", role: "authenticated", email: "eva@example.com", email_confirmed_at: new Date().toISOString(), app_metadata: {provider: "google"}, user_metadata: {}};
  const token = b64({alg: "HS256", typ: "JWT"}) + "." + b64({sub: USER.id, aud: "authenticated", role: "authenticated", email: USER.email, exp: Math.floor(Date.now() / 1000) + 3600}) + ".sig";
  try {
    const ctx = await browser.newContext({viewport: {width: 600, height: 1200}, serviceWorkers: "block"});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
    await ctx.route(/supabase\.co/, async r => {
      const u = new URL(r.request().url()), H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*"}, json = b => r.fulfill({status: 200, contentType: "application/json", headers: H, body: JSON.stringify(b)});
      if (r.request().method() === "OPTIONS") return r.fulfill({status: 200, headers: H});
      if (u.pathname === "/auth/v1/authorize") return r.fulfill({status: 302, headers: {location: u.searchParams.get("redirect_to") + "#access_token=" + token + "&refresh_token=rt&expires_in=3600&token_type=bearer"}});
      if (u.pathname === "/auth/v1/user") return json(USER);
      if (u.pathname === "/auth/v1/logout") { calls.push("logout"); return r.fulfill({status: 204, headers: H}); }
      if (u.pathname.endsWith("/rpc/capture_create_token")) return json({id: "tok-1", token: "secret"});
      if (u.pathname.endsWith("/rpc/capture_list_tokens")) return json([{id: "tok-1", revoked_at: null}]);
      // (a slow answer: the sign-out has to wait for it)
      if (u.pathname.endsWith("/rpc/capture_revoke_token")) { await new Promise(x => setTimeout(x, 400)); calls.push("revoke " + JSON.parse(r.request().postData()).p_id + (r.request().headers().authorization === "Bearer " + token ? " signed in" : "")); return json(null); }
      if (u.pathname.startsWith("/rest/") || u.pathname.startsWith("/functions/")) return json([]);
      return r.abort();
    });
    // what the phone holds outlives a reload, as it does in the app
    await ctx.addInitScript(() => {
      window.__SB_TEST = true;
      const get = () => { try { return JSON.parse(sessionStorage.getItem("phone")) || {log: []}; } catch (e) { return {log: []}; } }, put = f => { const p = get(); f(p); sessionStorage.setItem("phone", JSON.stringify(p)); return Promise.resolve(true); };
      const page = Math.random(), note = (what, f) => put(p => { p.log.push(what + (p.page && p.page !== page ? " after reload" : "")); f(p); });
      put(p => { p.page = p.page || page; }); window.__phone = get; window.__firstPage = () => get().page === page;
      window.StudyboardNative = {
        homeWidgets: {save: d => note("widgets saved", p => { p.widgets = d.day; }), clear: () => note("widgets cleared", p => { p.widgets = null; }), drain: async () => [], ack: async () => true},
        siriData: {save: () => note("siri saved", p => { p.siri = true; }), saveLibrary: () => note("library saved", p => { p.lib = true; }), clear: () => note("siri cleared", p => { p.siri = p.lib = null; }), drainUpdates: async () => [], ackUpdates: async () => true},
        saveCaptureToken: () => note("token saved", p => { p.token = true; }), captureTokenStatus: async () => !!get().token, clearCaptureToken: () => note("token cleared", p => { p.token = null; })};
    });
    const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
    await page.goto(base);
    await page.waitForSelector('dialog[open] .sb-welc [data-sbm="signin"]', {timeout: 15000}); await page.click('dialog[open] .sb-welc [data-sbm="signin"]');
    await page.waitForSelector("dialog[open] [data-oauth=google]", {timeout: 8000});
    // (signing in reloads the page, and from there on it's one page until the sign-out)
    await page.evaluate(() => sessionStorage.removeItem("phone")); await page.click("dialog[open] [data-oauth=google]");
    await page.waitForFunction(() => { const k = Object.keys(localStorage).find(x => /studioso-auth/.test(x)); return !!k && /access_token/.test(localStorage.getItem(k)); }, null, {timeout: 10000});
    await page.waitForFunction(() => window.__sbSiri && window.__firstPage && window.__firstPage(), null, {timeout: 15000});
    await page.waitForFunction(() => window.__phone().token && window.__phone().widgets && window.__phone().siri, null, {timeout: 45000});
    await page.evaluate(() => window.__sbSiri.lib()); await page.waitForFunction(() => window.__phone().lib, null, {timeout: 8000});
    ok(true, "signed in: the widgets, Siri's copies and this phone's token are there");
    const ask = async () => {
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.createElement("button"); b.dataset.act = "sb-signout"; document.body.appendChild(b); b.click(); b.remove(); });
      await page.waitForFunction(() => /Sign out\?|Not everything is saved/.test((document.querySelector("dialog[open]") || {}).textContent || ""), null, {timeout: 12000});
    };
    await ask(); await page.evaluate(() => [...document.querySelectorAll("dialog[open] button")].find(b => b.textContent.trim() === "Cancel").click()); await page.waitForTimeout(500);
    let p = await page.evaluate(() => window.__phone());
    ok(p.widgets && p.siri && p.lib && p.token && !p.log.some(x => /cleared/.test(x)) && !calls.length, "Sign Out then Cancel: nothing on the phone is cleared, and the token still works: " + JSON.stringify(p.log.slice(-3)));
    await ask(); await page.click("dialog[open] [data-submit]");
    await page.waitForFunction(() => window.__firstPage && !window.__firstPage(), null, {timeout: 20000}); await page.waitForTimeout(300);
    p = await page.evaluate(() => window.__phone());
    const mine = p.log.filter(x => !/after reload/.test(x)), from = mine.findIndex(x => /cleared/.test(x));
    ok(mine.slice(from).sort().join() === "siri cleared,token cleared,widgets cleared", "Sign Out confirmed: all three are cleared, and nothing is written back: " + JSON.stringify(mine.slice(from)));
    ok(calls.join() === "revoke tok-1 signed in,logout", "the token is revoked first, while the session is still good: " + calls.join());
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log(`phone-signout.e2e: ${n} checks passed`);
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { await browser.close(); server.close(); }
})();
