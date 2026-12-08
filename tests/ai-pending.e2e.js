// node tests/ai-pending.e2e.js: subscribed, with the first charge still ahead (a locked-in offer waiting for free Pro to end).
// billing-webhook sets ai_included false while the Stripe subscription is trialing, so subscribing and cancelling before the charge
// gets no free Studyboard AI Pro. The app says Studyboard AI Pro starts with the first payment (on that date), and doesn't call it
// Studyboard Plus or ask the student to subscribe again.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const ENT = require("./ent-token-fixture");   // the plan comes from a signed token (a test key in place of the real one)
const root = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".webp": "image/webp", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); if (p === "/bundle/app.js") { res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; } fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const errs = [];
  const sheet = async row => {
    const USER = {id: "11111111-2222-3333-4444-555555555555", aud: "authenticated", role: "authenticated", email: "eva@example.com", email_confirmed_at: new Date().toISOString(), app_metadata: {provider: "google"}, user_metadata: {}};
    const jwt = () => b64({alg: "HS256", typ: "JWT"}) + "." + b64({sub: USER.id, aud: "authenticated", role: "authenticated", email: USER.email, exp: Math.floor(Date.now() / 1000) + 3600}) + ".sig";
    const ctx = await browser.newContext({viewport: {width: 600, height: 1200}});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
    await ctx.route(/supabase\.co/, async r => {
      const u = new URL(r.request().url()), H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*"};
      if (r.request().method() === "OPTIONS") return r.fulfill({status: 200, headers: H, body: "ok"});
      if (u.pathname === "/auth/v1/authorize") return r.fulfill({status: 302, headers: {location: u.searchParams.get("redirect_to") + "#access_token=" + jwt() + "&refresh_token=rt&expires_in=3600&token_type=bearer"}});
      if (u.pathname === "/auth/v1/user") return r.fulfill({status: 200, contentType: "application/json", body: JSON.stringify(USER)});
      if (u.pathname.startsWith("/functions/v1/entitlement-token")) return r.fulfill({status: 200, contentType: "application/json", headers: Object.assign({"access-control-expose-headers": "X-Server-Time", "x-server-time": String(Math.floor(Date.now() / 1000))}, H), body: JSON.stringify(ENT.token(USER.id, ENT.tierOf(row)))});
      if (u.pathname.startsWith("/rest/v1/studyboard_entitlements")) return r.fulfill({status: 200, contentType: "application/json", headers: H, body: JSON.stringify(Object.assign({user_id: USER.id}, row))});
      if (u.pathname.startsWith("/rest/") || u.pathname.startsWith("/functions/")) return r.fulfill({status: 200, contentType: "application/json", headers: H, body: "[]"});
      return r.abort();
    });
    await ctx.route(/ai\.studyboardapp\.com/, r => r.abort());
    await ctx.addInitScript(() => { try { localStorage.setItem("studyboard:paywall-test", "1"); } catch (e) {} });
    const page = await ctx.newPage(); page.on("pageerror", e => errs.push(e.message));
    await page.goto(base);
    await page.waitForSelector('dialog[open] .sb-welc [data-sbm="signin"]', {timeout: 15000});
    await page.click('dialog[open] .sb-welc [data-sbm="signin"]');
    await page.waitForSelector("dialog[open] [data-oauth=google]", {timeout: 8000});
    await page.click("dialog[open] [data-oauth=google]");
    await page.waitForFunction(() => { const k = Object.keys(localStorage).find(x => /studioso-auth/.test(x)); return !!k && /access_token/.test(localStorage.getItem(k)); }, null, {timeout: 10000});
    await page.waitForFunction(() => window.__sbPlanObj && window.__sbPlanObj(), null, {timeout: 10000}); await page.waitForTimeout(3200);
    await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await page.evaluate(() => window.__sbPlanObj().openSheet()); await page.waitForSelector("dialog[open] .plan-sheet", {timeout: 5000}); await page.waitForTimeout(400);
    const t = await page.evaluate(() => document.querySelector("dialog[open]").innerText.replace(/\s+/g, " "));
    const pending = await page.evaluate(() => { const P = window.__sbPlanObj(); return P.aiPending ? P.aiPending() : -1; });
    await ctx.close(); return {t, pending};
  };
  try {
    const start = Date.now() + 12 * 864e5, day = new Date(start).toLocaleDateString(undefined, {month: "short", day: "numeric"}), later = new Date(start + 365 * 864e5).toISOString();
    const a = await sheet({plan: "pro", pro_until: later, trial_until: new Date(start).toISOString(), source: "stripe", will_renew: true, ai_included: false, external_id: "cus_1"});
    ok(a.pending > 0, "subscribed, not charged yet: Studyboard AI Pro is pending");
    ok(new RegExp(`Studyboard AI Pro Starts ${day}`, "i").test(a.t) && /comes with your first payment/.test(a.t), "the Pro sheet says it starts with the first payment, on that date");
    ok(!/Studyboard Plus/.test(a.t) && !/Subscribe to Pro to add it/.test(a.t), "and doesn't call it Plus or ask them to subscribe again");
    const b = await sheet({plan: "pro", pro_until: later, source: "stripe", will_renew: true, ai_included: true, external_id: "cus_1"});
    ok(b.pending === 0 && !/Starts /.test(b.t), "once paid: nothing pending");
    ok(errs.length === 0, "no page errors: " + errs.join(" | "));
    console.log(`\nai-pending.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
