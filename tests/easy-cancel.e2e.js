// node tests/easy-cancel.e2e.js: Cancel Subscription sits inside Manage Plan (next to Change Plan or Billing) for a plan that renews, and goes straight to
// Stripe's cancel step (or the App Store / Google Play subscriptions page)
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
  const run = async (row, portal, keep, pause) => {
    const USER = {id: "11111111-2222-3333-4444-555555555555", aud: "authenticated", role: "authenticated", email: "eva@example.com", email_confirmed_at: new Date().toISOString(), app_metadata: {provider: "google"}, user_metadata: {}};
    const jwt = () => b64({alg: "HS256", typ: "JWT"}) + "." + b64({sub: USER.id, aud: "authenticated", role: "authenticated", email: USER.email, exp: Math.floor(Date.now() / 1000) + 3600}) + ".sig";
    const ctx = await browser.newContext({viewport: {width: 600, height: 1200}});
    const calls = [], opened = [];
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close());
    await ctx.route(/billing\.stripe\.com|apps\.apple\.com|play\.google\.com/, r => { opened.push(r.request().url()); return r.fulfill({status: 200, contentType: "text/html", body: "<title>outside</title>ok"}); });
    await ctx.route(/supabase\.co/, async r => {
      const u = new URL(r.request().url()), H = {"access-control-allow-origin": "*", "access-control-allow-headers": "*"};
      if (r.request().method() === "OPTIONS") return r.fulfill({status: 200, headers: H, body: "ok"});
      if (u.pathname === "/auth/v1/authorize") return r.fulfill({status: 302, headers: {location: u.searchParams.get("redirect_to") + "#access_token=" + jwt() + "&refresh_token=rt&expires_in=3600&token_type=bearer"}});
      if (u.pathname === "/auth/v1/user") return r.fulfill({status: 200, contentType: "application/json", body: JSON.stringify(USER)});
      if (u.pathname.startsWith("/functions/v1/entitlement-token")) return r.fulfill({status: 200, contentType: "application/json", headers: Object.assign({"access-control-expose-headers": "X-Server-Time", "x-server-time": String(Math.floor(Date.now() / 1000))}, H), body: JSON.stringify(ENT.token(USER.id, ENT.tierOf(row)))});
      if (u.pathname.startsWith("/functions/v1/create-portal-session")) {
        const q = JSON.parse(r.request().postData() || "{}"), J = o => r.fulfill({status: 200, contentType: "application/json", headers: H, body: JSON.stringify(o)});
        // (pause: the server says whether a pause is on offer; the check itself changes nothing, so it isn't counted as a call)
        if (q.flow === "pause" && q.check) return J(pause ? {can: true, paid_until: row.pro_until, resumes_at: pause} : {can: false});
        calls.push(q);
        if (q.flow === "pause") return J({ok: true, paused: true, ends_at: row.pro_until, resumes_at: pause});
        if (q.flow === "resume") return J({ok: true, resumed: true});
        const p = portal || {status: 200, body: {ok: true, canceled: true, ends_at: "2026-12-26T00:00:00Z"}}; return r.fulfill({status: p.status, contentType: "application/json", headers: H, body: JSON.stringify(p.body)}); 
      }
      if (u.pathname.startsWith("/rest/v1/studyboard_entitlements")) return r.fulfill({status: 200, contentType: "application/json", headers: H, body: JSON.stringify(row ? Object.assign({user_id: USER.id}, row) : null)});
      if (u.pathname.startsWith("/rest/") || u.pathname.startsWith("/functions/")) return r.fulfill({status: 200, contentType: "application/json", headers: H, body: "[]"});
      return r.abort();
    });
    await ctx.addInitScript(() => { try { localStorage.setItem("studyboard:paywall-test", "1"); } catch (e) {} });
    ctx.on("page", p => p.on("framenavigated", f => { if (f === p.mainFrame() && /^https:/.test(f.url())) opened.push(f.url()); }));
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
    // (E1: Cancel sits inside Manage Plan, which opens the plan's actions)
    const mo = await page.locator('dialog[open] [data-act="plan-manage-open"]').count();
    if (mo) { await page.click('dialog[open] [data-act="plan-manage-open"]'); await page.waitForTimeout(200); }
    const has = await page.locator('dialog[open] .plan-actions [data-act="plan-cancel"]:visible').count();
    const next = has ? await page.evaluate(() => { const b = document.querySelector('dialog[open] [data-act="plan-cancel"]'); return b.previousElementSibling && b.previousElementSibling.dataset.act; }) : "";
    let toast = "", confirmText = "", after = -1, altText = "", status = "", stillCancel = 0, resumeText = "", resumed = null, hasAlt = 0;
    if (has) {
      if (!portal) await page.screenshot({path: path.join(root, "tests-out", "easy-cancel.png")}).catch(() => {});
      await page.click('dialog[open] [data-act="plan-cancel"]'); await page.waitForTimeout(500);
      if (row.source === "stripe") {
        confirmText = await page.evaluate(() => (document.querySelector("#askDlg[open]") || {}).textContent || "");
        if (!portal && !keep) await page.screenshot({path: path.join(root, "tests-out", "easy-cancel-confirm.png")}).catch(() => {});
        if (keep === "pause") {
          altText = await page.evaluate(() => (document.querySelector("#askDlg[open] #askAlt") || {}).textContent || "");
          await page.screenshot({path: path.join(root, "tests-out", "pause-confirm.png")}).catch(() => {});
          await page.click("#askDlg[open] #askAlt"); await page.waitForTimeout(1200);
          toast = await page.evaluate(() => (document.querySelector("#toastMsg") || {}).textContent || "");
          status = await page.evaluate(() => window.StudyboardPlan.status().sub);
          await page.click('dialog[open] [data-act="plan-manage-open"]'); await page.waitForTimeout(200);
          await page.screenshot({path: path.join(root, "tests-out", "pause-paused.png")}).catch(() => {});
          stillCancel = await page.locator('dialog[open] .plan-actions [data-act="plan-cancel"]').count();
          await page.click('dialog[open] .plan-actions [data-act="plan-resume"]'); await page.waitForTimeout(400);
          resumeText = await page.evaluate(() => (document.querySelector("#askDlg[open]") || {}).textContent || "");
          await page.click('#askDlg[open] button[type="submit"]'); await page.waitForTimeout(1200);
          resumed = await page.evaluate(() => ({toast: (document.querySelector("#toastMsg") || {}).textContent || "", status: window.StudyboardPlan.status().sub, btn: document.querySelectorAll('dialog[open] [data-act="plan-resume"]').length}));
          await ctx.close(); return {has, calls, toast, confirmText, altText, status, stillCancel, resumeText, resumed};
        }
        hasAlt = await page.locator("#askDlg[open] #askAlt").count();
        await page.click(keep ? "#askDlg[open] #askNo" : '#askDlg[open] button[type="submit"]'); await page.waitForTimeout(1200);
        after = await page.locator('dialog[open] .plan-actions [data-act="plan-cancel"]').count();
      } else await page.waitForTimeout(1000);
      toast = await page.evaluate(() => (document.querySelector("#toastMsg") || {}).textContent || "");
    }
    await ctx.close(); return {has, next, calls, opened, toast, confirmText, after, hasAlt};
  };
  try {
    fs.mkdirSync(path.join(root, "tests-out"), {recursive: true});
    const later = new Date(Date.now() + 30 * 864e5).toISOString();
    const card = await run({plan: "pro", pro_until: later, source: "stripe", will_renew: true});
    ok(card.has === 1 && card.next === "plan-manage", "a card plan that renews: Cancel Subscription right next to Manage Plan");
    ok(/won't be charged again/.test(card.confirmText) && /aren't refunded/.test(card.confirmText) && /Keep Pro/.test(card.confirmText), "it confirms first, saying it only stops renewal and nothing is refunded: " + card.confirmText);
    ok(card.calls.length === 1 && card.calls[0].flow === "cancel", "then cancels on the server: " + JSON.stringify(card.calls));
    ok(!card.opened.length, "no Stripe page opens");
    ok(/Canceled\. You won't be charged again, and you keep Pro until /.test(card.toast) && card.after === 0, "says Pro stays until the paid-for date, and the button goes: " + card.toast);
    ok(card.hasAlt === 0, "no pause on offer (the server says no): just Keep Pro and Cancel Subscription");
    // Pause until September, when the server offers it
    const SEP = new Date(Date.now() + 100 * 864e5).toISOString();
    const pz = await run({plan: "pro", pro_until: later, source: "stripe", will_renew: true}, null, "pause", SEP);
    ok(/^Pause Until /.test(pz.altText) && /pause instead: nothing is charged until .*starts again at its usual price/.test(pz.confirmText), "the cancel step offers the pause and says when the card is charged again: " + pz.altText);
    ok(pz.calls[0] && pz.calls[0].flow === "pause" && !pz.calls[0].check, "choosing it pauses on the server (and cancels nothing): " + JSON.stringify(pz.calls));
    ok(/^Paused\. Nothing is charged until .* you keep Pro until /.test(pz.toast), "says so: " + pz.toast);
    ok(/Paused for the summer/.test(pz.status) && /card is charged, on /.test(pz.status), "the plan's status says it's paused and when it's charged: " + pz.status);
    ok(pz.stillCancel === 1, "a paused plan can still be cancelled");
    ok(/charged today/.test(pz.resumeText) && pz.calls[1] && pz.calls[1].flow === "resume", "Start Again Now confirms that the card is charged today, then starts it: " + JSON.stringify(pz.calls));
    ok(/on again/.test(pz.resumed.toast) && /^Renews /.test(pz.resumed.status) && pz.resumed.btn === 0, "then it's an ordinary renewing plan again: " + pz.resumed.status);
    const kept = await run({plan: "pro", pro_until: later, source: "stripe", will_renew: true}, null, true);
    ok(kept.calls.length === 0, "Keep Pro cancels nothing");
    const already = await run({plan: "pro", pro_until: later, source: "stripe", will_renew: true}, {status: 409, body: {error: "already_canceled", message: "Your plan is already canceled. You keep Pro until the end of the time you paid for."}});
    ok(/already canceled/.test(already.toast) && !already.opened.some(u => /stripe/.test(u)), "already canceled on Stripe: says so, opens nothing: " + already.toast);
    const ending = await run({plan: "pro", pro_until: later, source: "stripe", will_renew: false});
    ok(ending.has === 0, "a plan that won't renew has no Cancel button");
    const apple = await run({plan: "pro", pro_until: later, source: "apple", will_renew: true});
    ok(apple.has === 1 && apple.calls.length === 0 && apple.opened.some(u => u.startsWith("https://apps.apple.com/account/subscriptions")), "App Store plan: opens the App Store subscriptions page: " + JSON.stringify(apple.opened));
    const google = await run({plan: "pro", pro_until: later, source: "google", will_renew: true});
    ok(google.opened.some(u => u.startsWith("https://play.google.com/store/account/subscriptions?package=com.studyboardapp.studyboard")), "Google Play plan: opens this app's subscription in Google Play");
    const grant = await run({plan: "free", grant_until: later});
    ok(grant.has === 0, "Pro from a grant: nothing to cancel");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log(`easy-cancel.e2e: ${n} checks passed`);
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally { await browser.close(); server.close(); }
})();
