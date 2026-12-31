// Founders and Early Supporters in the app (99-early.js): the offer, the member card, friend codes, theme suggestions, a kept theme
const fs = require("fs"), path = require("path"), http = require("http"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const PS = require("./pack-server"), ENT = require("./ent-token-fixture");
const ROOT = path.join(__dirname, "..");
const SB = "https://early.supabase.test";
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("  ok " + m); };

const web = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split("?")[0]); if (p === "/") p = "/index.html";
  const f = path.join(ROOT, p);
  if (!f.startsWith(ROOT)) { res.writeHead(404); res.end(); return; }
  // a Pro theme comes as a server pack (THEME-PACKS.md); its grant is signed with the tests' key (tests/ent-token-fixture.js)
  if (p === "/bundle/app.js") { res.writeHead(200, {"content-type": "text/javascript"}); res.end(ENT.patchApp(fs.readFileSync(f, "utf8"))); return; }
  fs.readFile(f, (e, b) => { if (e) { res.writeHead(404); res.end(); return; } res.writeHead(200, {"content-type": /\.html$/.test(p) ? "text/html" : /\.m?js$/.test(p) ? "text/javascript" : /\.css$/.test(p) ? "text/css" : "application/octet-stream"}); res.end(b); });
});

/* stand-in Supabase */
const b64 = o => Buffer.from(JSON.stringify(o)).toString("base64url");
const USER = {id: "22222222-2222-2222-2222-222222222222", aud: "authenticated", role: "authenticated", email: "me@example.com", app_metadata: {provider: "email"}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z"};
function mint(){
  const iat = Math.floor(Date.now() / 1000), exp = iat + 3600;
  return {access_token: b64({alg: "HS256", typ: "JWT"}) + "." + b64({sub: USER.id, exp, iat, role: "authenticated", aud: "authenticated"}) + ".sig", token_type: "bearer", expires_in: 3600, expires_at: exp, refresh_token: "rt", user: USER};
}
const S = {early: null, saves: []};
async function handle(route){
  const req = route.request(), u = new URL(req.url()), m = req.method();
  const send = (status, body) => route.fulfill({status, contentType: "application/json", headers: {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*"}, body: body === undefined ? "" : JSON.stringify(body)});
  if (m === "OPTIONS") return send(200);
  if (u.pathname === "/auth/v1/token") return send(200, mint());
  if (u.pathname === "/auth/v1/user") return send(200, USER);
  if (u.pathname === "/rest/v1/rpc/studyboard_my_early" || u.pathname === "/rest/v1/rpc/studyboard_early_status") return send(200, S.early);
  if (u.pathname === "/rest/v1/rpc/founder_theme_save") {
    const a = JSON.parse(req.postData() || "{}"); S.saves.push(a);
    const t = S.early.themes.filter(x => x.slot !== a.p_slot);
    if (a.p_name) t.push({slot: a.p_slot, name: a.p_name, description: a.p_description, status: "suggested", themeId: null});
    S.early.themes = t.sort((x, y) => x.slot - y.slot);
    return send(200, {ok: true});
  }
  if (u.pathname.startsWith("/rest/v1/rpc/")) return send(404, {code: "PGRST202", message: "Could not find the function"});
  if (u.pathname === "/rest/v1/studyboard_config") return send(200, [{key: "paywall", value: true}]);
  if (u.pathname.startsWith("/rest/v1/")) {
    if (m === "GET") return /vnd\.pgrst\.object/.test(req.headers()["accept"] || "") ? send(406, {code: "PGRST116", message: "0 rows"}) : send(200, []);
    return send(201, m === "POST" ? [{updated_at: new Date().toISOString()}] : []);
  }
  return send(404, {});
}
// pack: what the theme-pack server answers (as supabase-functions/theme-pack does), when the test needs a Pro theme
async function open(browser, early, settings, pack){
  S.early = early; S.saves = [];
  const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 844}});
  await ctx.route(SB + "/**", handle);
  if (pack) await PS.route(ctx, pack);
  await ctx.addInitScript(([sb, sess, settings]) => {
    window.__SB_TEST = true;   // (window.__sbOwns, for the Founder and Early Supporter themes)
    if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
    localStorage.setItem("studioso:sb", JSON.stringify({url: sb, key: "anon-key"}));
    localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
    localStorage.setItem("studyboard:paywall-test", "1");
    localStorage.setItem("studioso-auth", sess);
    localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, settings: settings || {}, tasks: [], courses: []}));
  }, [SB, JSON.stringify(mint()), settings]);
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.goto("http://127.0.0.1:" + web.address().port + "/");
  await page.waitForFunction(() => window.SBEARLY && window.PLAN !== undefined, null, {timeout: 15000}).catch(() => {});
  await page.waitForTimeout(2500);
  return {ctx, page, errs};
}
const act = (page, a, id) => page.evaluate(([a, id]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || ""]);
const sheet = page => page.evaluate(() => { const d = document.querySelector("#dlg"); return d && d.open ? d.innerText.replace(/\s+/g, " ") : ""; });
const closeAll = page => page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); document.querySelectorAll(".qod-pop,.qod").forEach(e => e.remove()); });

const FOUNDER = {on: true, founders: 10, supporters: 100, foundersLeft: 7, supportersLeft: 80, member: true, founder: true, number: 4, founderNumber: 3, term: "yearly",
  codes: [{code: "SB-AAAA-BBBB-CCCC", used: false, off: false, until: "2027-10-28T00:00:00Z"}, {code: "SB-DDDD-EEEE-FFFF", used: true, off: false, until: "2027-10-28T00:00:00Z"}, {code: "SB-GGGG-HHHH-JJJJ", used: false, off: false, until: "2027-10-28T00:00:00Z"}],
  themes: [], keep: []};

(async () => {
  await new Promise(r => web.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({executablePath});
  try {
    // Not a member yet, on the free plan: the Pro sheet offers the places left
    let {ctx, page, errs} = await open(browser, {on: true, founders: 10, supporters: 100, foundersLeft: 7, supportersLeft: 80, member: false});
    await closeAll(page);
    await act(page, "plan-open"); await page.waitForTimeout(400);
    let t = await sheet(page);
    const tk = await page.evaluate(() => { const b = document.querySelector("dialog[open] .founder-claim"); return b ? b.getAttribute("aria-label") : ""; });
    ok(/With Yearly, claim Founder number 4/.test(tk) && /7 of 10 left/.test(tk), "the Pro sheet shows the Claim Founder ticket with the next number and the places left: " + tk);
    const more = await page.evaluate(() => [...document.querySelectorAll("dialog[open] .fc-more li")].map(l => l.textContent));
    ok(JSON.stringify(more) === JSON.stringify(["We build your theme idea", "Founder badge", "3 free months for friends*", "2 more themes"]) && /Yearly includes AI Pro \+ extra storage\. Friends' free months don't/.test(await page.textContent("dialog[open] .fc-note")), "under the ticket: the other things a Founder gets, and what the free months leave out: " + more.join(", "));
    ok(await page.evaluate(() => { const g = document.querySelector("dialog[open] .plan-go").getBoundingClientRect(), f = document.querySelector("dialog[open] .sheet-foot"); return g.bottom <= (f ? f.getBoundingClientRect().top : innerHeight); }), "and Get Pro is still in view on a phone without scrolling");
    ok(!/Become a Founder/.test(t) && !(await page.$("dialog[open] .early-offer")), "the old Founder offer box is gone while the ticket shows");
    await page.click('dialog[open] [data-act="plan-pick"][data-id="monthly"]'); await page.click("dialog[open] .founder-claim"); await page.waitForTimeout(200);
    ok(await page.evaluate(() => document.querySelector('dialog[open] [data-act="plan-pick"][data-id="yearly"]').getAttribute("aria-checked") === "true"), "tapping the ticket picks Yearly");
    ok(!errs.length, "no page errors: " + errs.join("; "));
    await ctx.close();

    // Every Founder place taken: the Early Supporter ticket, for any plan (it leaves the picked plan as it is)
    ({ctx, page, errs} = await open(browser, {on: true, founders: 10, supporters: 100, foundersLeft: 0, supportersLeft: 80, member: false}));
    await closeAll(page);
    await act(page, "plan-open"); await page.waitForTimeout(400);
    const es = await page.evaluate(() => { const b = document.querySelector("dialog[open] .founder-claim.es"); return b ? b.getAttribute("aria-label") : ""; });
    ok(/On any plan, claim Early Supporter number 21/.test(es) && !(await page.$("dialog[open] .fc-more")) && /80 of 100 left/.test(es) && !(await page.$("dialog[open] .early-offer")), "with the Founder places gone, the Early Supporter ticket shows instead: " + es);
    await page.click('dialog[open] [data-act="plan-pick"][data-id="monthly"]'); await page.click("dialog[open] .founder-claim.es"); await page.waitForTimeout(200);
    ok(await page.evaluate(() => document.querySelector('dialog[open] [data-act="plan-pick"][data-id="monthly"]').getAttribute("aria-checked") === "true"), "tapping the Early Supporter ticket keeps the picked plan");
    ok(!errs.length, "no page errors: " + errs.join("; "));
    await ctx.close();

    // Program off: nothing is shown
    ({ctx, page, errs} = await open(browser, {on: false, member: false}));
    await closeAll(page);
    await act(page, "plan-open"); await page.waitForTimeout(400);
    ok(!/Founder|Early Supporter/.test(await sheet(page)), "with the program off the Pro sheet says nothing about it");
    ok(await page.evaluate(() => !["cityofgold", "dragonpeak", "atlantis"].some(id => SBUI.themeRank(id) < 1e6 || __sbOwns("skin", id))), "someone who isn't a Founder or Early Supporter doesn't have their themes, even on Pro");
    await ctx.close();

    // Honorary (studyboard_early_honor): every theme, but no place, so no number, badge, card or welcome
    ({ctx, page, errs} = await open(browser, {on: true, founders: 10, supporters: 100, foundersLeft: 7, supportersLeft: 80, member: false, honorary: true}));
    ok(await page.evaluate(() => SBEARLY.kind() === null), "an honorary member doesn't take a place");
    ok(await page.evaluate(() => ["cityofgold", "dragonpeak", "atlantis"].every(id => SBUI.themeRank(id) < 1e6 && __sbOwns("skin", id))), "an honorary member has City of Gold, Dragon's Peak and Atlantis");
    ok(await page.evaluate(() => JSON.stringify([SBEARLY.plaque("cityofgold"), SBEARLY.plaque("atlantis")]) === JSON.stringify([{kind: "founder", no: "-"}, {kind: "early", no: "-"}])), "their plaques read - of 10 and - of 100");
    ok(!(await page.locator("#qod .wp-f, #qod .wp-e").count()), "no Founder or Early Supporter welcome");
    await ctx.close();

    // A Founder whose Pro has ended
    ({ctx, page, errs} = await open(browser, JSON.parse(JSON.stringify(FOUNDER))));
    ok(await page.evaluate(() => SBEARLY.kind()) === "founder", "the app knows this account is a Founder");
    await page.waitForSelector("#qod .wp-f", {timeout: 8000}).catch(() => {});
    ok(await page.evaluate(() => { const q = document.querySelector("#qod"); return !!q && /Dear Founder No\. 03,/.test(q.innerText) && /City of Gold Is Yours!/i.test(q.innerText) && /Oro, Ruby, Lucky/.test(q.innerText) && /5 Mythical Pieces/.test(q.innerText); }), "a one-time welcome opens the gates for Founder No. 03, with City of Gold, its companions and its pieces");
    // the Founder and Early Supporter themes: in the app for a Founder, theirs without Pro, with their number in the scene
    ok(await page.evaluate(() => ["cityofgold", "dragonpeak", "atlantis"].every(id => SBUI.themeRank(id) < 1e6 && __sbOwns("skin", id))), "a Founder has City of Gold, Dragon's Peak and Atlantis, without Pro");
    ok(await page.evaluate(() => JSON.stringify(SBEARLY.plaque("dragonpeak")) === JSON.stringify({kind: "founder", no: 3})), "their number goes in the scenes");
    await closeAll(page);
    await act(page, "plan-open"); await page.waitForTimeout(400);
    t = await sheet(page);
    ok(/Founder #3/.test(t) && /Show My Founder Badge in Groups/.test(t), "the Pro sheet has the Founder card with the badge switch");
    ok(/doesn't include Studyboard AI Pro or extra storage/.test(t), "the friend codes say they don't include Studyboard AI Pro");
    ok(await page.locator("#dlg .ec-codes li").count() === 3 && await page.locator('#dlg [data-act="early-copy"]').count() === 2 && /Used/.test(t), "the friend codes are listed, the used one marked Used");
    ok(!/Show My Badge in Groups/.test(t), "the plain Pro badge switch isn't shown twice");
    await page.click('#dlg [data-act="pro-badge"]'); await page.waitForTimeout(200);
    ok(await page.getAttribute('#dlg .early-card [data-act="pro-badge"]', "aria-checked") === "true", "the badge switch works without Pro");
    await act(page, "early-themes"); await page.waitForTimeout(300);
    ok(await page.locator("#earlyThemes fieldset").count() === 3, "the theme sheet has 3 suggestions");
    await page.fill('#earlyThemes [name="n1"]', "Ocean Glass");
    await page.fill('#earlyThemes [name="d1"]', "Sea glass greens and soft waves.");
    await page.fill('#earlyThemes [name="n2"]', "No description");
    await page.click("#ecSave"); await page.waitForTimeout(500);
    ok(/description for theme 2/.test(await page.locator("#ecMsg").innerText()), "a name without a description is caught before saving");
    await page.fill('#earlyThemes [name="n2"]', "");
    await page.click("#ecSave"); await page.waitForTimeout(900);
    ok(S.saves.length === 1 && S.saves[0].p_slot === 1 && S.saves[0].p_name === "Ocean Glass", "the suggestion is sent to the server: " + JSON.stringify(S.saves));
    ok(await page.evaluate(() => SBEARLY.mine().themes.length === 1), "the app reloads the saved suggestion");
    ok(!errs.length, "no page errors: " + errs.join("; "));
    await ctx.close();

    // A picked theme stays on for its Founder without Pro (here: Winter stands in for it)
    const kept = Object.assign(JSON.parse(JSON.stringify(FOUNDER)), {themes: [{slot: 1, name: "Snow Day", description: "x", status: "picked", themeId: "winter"}], keep: ["winter"]});
    // (the theme-pack server gives a Founder's picked theme in full, without Pro)
    ({ctx, page, errs} = await open(browser, kept, {style: {skin: "winter"}}, () => ({kind: "full"})));
    await page.waitForTimeout(1500);
    ok(await page.evaluate(() => document.documentElement.dataset.skin) === "winter", "the Founder keeps their picked theme without Pro");
    await ctx.close();
    ({ctx, page, errs} = await open(browser, Object.assign(JSON.parse(JSON.stringify(FOUNDER)), {keep: []}), {style: {skin: "winter"}}, () => ({status: 403, why: "pro"})));
    await page.waitForTimeout(11000);
    ok(await page.evaluate(() => document.documentElement.dataset.skin || "classic") === "classic", "a Pro theme that isn't theirs still needs Pro");
    await ctx.close();
    console.log("early e2e ok (" + n + " checks)");
  } finally { await browser.close(); web.close(); }
})().catch(e => { console.error(e); process.exit(1); });
