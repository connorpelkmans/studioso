// node tests/free-weeks-setup.e2e.js (Playwright + Chromium): the two free weeks of Pro start at set-up (10-plan.js freeWeeksWait
// and freeWeeksTry; supabase-plans.sql studyboard_begin_free_weeks; prices.trialStart "setup"). A new account with no course and
// deadlines is on the free plan and is told when the weeks start (the Getting Started card and the Pro sheet). Once a course
// and three real deadlines are in, the app asks the server, which starts them. With "signup" (or nothing) set, none of this shows.
// The server's side of the rule is tests/free-weeks-setup.test.js.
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
const UID = "00000000-0000-4000-8000-000000000001";

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  // start: prices.trialStart; ent: a plan row already on the device (the weeks started). The server is a stand-in
  // (window.__sbFreeWeeksTest, test builds only): window.__srv = {calls, until}, where until is set once it should say yes
  const open = async (start, ent) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 900}, locale: "en-US"});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort()); await ctx.route(/workers\.dev|studyboard-pro-ai/, r => r.abort());
    await ctx.addInitScript(([UID, start, ent]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("sb:onboarded:more", JSON.stringify({at: Date.now() - 3600e3})); localStorage.setItem("sb:onboarded:at", String(Date.now() - 3600e3));
      localStorage.setItem("studyboard:plancfg", JSON.stringify({rows: {paywall: true, prices: Object.assign({monthly: "$6.99", quarterly: "$16.99", yearly: "$44.99", currency: "USD", trialDays: 14}, start ? {trialStart: start} : {})}, at: Date.now()}));
      localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: UID, aud: "authenticated", role: "authenticated"}}));
      if (ent) localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent, at: Date.now()}));
    } catch (e) {} }, [UID, start, ent || null]);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.SBGS && window.__sbFreeWeeksTest && document.querySelector("#view"), null, {timeout: 40000});
    await page.waitForTimeout(1500);
    if (!ent) { await page.evaluate(UID => { document.querySelectorAll("dialog[open]").forEach(d => d.close());
      window.__srv = {calls: 0, until: ""};
      window.__sbFreeWeeksTest({rpc: async name => { if (name !== "studyboard_begin_free_weeks") return {data: null, error: {message: "unexpected " + name}}; window.__srv.calls++; return {data: window.__srv.until || null, error: null}; }}, {id: UID}); }, UID); }
    return {ctx, page};
  };
  const add = (page, items) => page.evaluate(items => { const st = window.__sbProStudy.state();
    if (items.course) st.courses = Object.assign({}, st.courses, {c0: {id: "c0", name: "History", code: "HIS100", color: "#2F6FDB"}});
    const d = new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10);
    (items.tasks || []).forEach(([id, type, due]) => { st.tasks[id] = Object.assign({id, title: id, courseId: "c0", type, status: "todo", priority: "med"}, due === false ? {} : {due: d, start: d}); });
    window.__sbProStudy.render(); }, items);
  const wait = page => page.evaluate(() => { try { return StudyboardPlan.freeWeeksWait(); } catch (e) { return "err " + e.message; } });
  const weeks = page => page.evaluate(() => { const p = document.querySelector(".gs-weeks"); return p ? p.innerText.replace(/\s+/g, " ").trim() : ""; });
  try {
    // "setup": a new account with nothing in it
    {
      const {ctx, page} = await open("setup");
      const calls = () => page.evaluate(() => window.__srv.calls);
      await add(page, {course: true}); await page.waitForTimeout(300);
      let w = await wait(page);
      ok(w && w.course && w.deadlines === 0 && w.need === 3 && !w.done, "with a course and no deadlines, the free weeks are still to come: " + JSON.stringify(w));
      ok(await page.evaluate(() => !StudyboardPlan.isPro()), "and the account is on the free plan until then");
      ok(/Your two free weeks of Pro start when 3 deadlines are in\. No card needed\./.test(await weeks(page)), "the Getting Started card says when they start: " + await weeks(page));
      await page.evaluate(() => StudyboardPlan.openSheet("")); await page.waitForSelector("dialog[open] .plan-sheet");
      const sheet = await page.evaluate(() => document.querySelector("dialog[open] .plan-sheet").innerText.replace(/\s+/g, " "));
      ok(/Your two free weeks of Pro start once a course and 3 deadlines are in \(0 of 3 deadlines so far\)/.test(sheet), "and so does the Pro sheet: " + sheet.slice(0, 220));
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));

      // two deadlines, a Study session and a task with no date: not yet, and the server isn't asked
      await add(page, {tasks: [["t1", "Quiz"], ["t2", "Lab"], ["s1", "Study"], ["n1", "Other", false]]}); await page.waitForTimeout(300);
      w = await wait(page); ok(w && w.deadlines === 2 && !w.done, "a Study session and a task with no due date don't count: " + JSON.stringify(w));
      ok(/start when 1 more deadline is in/.test(await weeks(page)), "the card counts down: " + await weeks(page));
      await page.evaluate(() => StudyboardPlan.freeWeeksTry()); await page.waitForTimeout(300);
      ok(await calls() === 0, "the server isn't asked before the app's own copy is set up");

      // the third deadline: the app asks; the server hasn't caught up the first time, then says yes
      await add(page, {tasks: [["t3", "Assignment"]]}); await page.waitForTimeout(200);
      await page.evaluate(() => StudyboardPlan.freeWeeksTry()); await page.waitForTimeout(300);
      ok(await calls() === 1 && (await wait(page)).done, "set up: the app asks once; a no from the server (not synced yet) changes nothing");
      ok(!(await weeks(page)), "set up, so the card's line has nothing left to ask for");
      await page.evaluate(() => StudyboardPlan.freeWeeksTry()); await page.waitForTimeout(300);
      ok(await calls() === 1, "and it doesn't ask again straight away");
      await page.clock.install(); await page.clock.fastForward(25000);
      await page.evaluate(() => { window.__srv.until = new Date(Date.now() + 14 * 864e5).toISOString(); return StudyboardPlan.freeWeeksTry(); }); await page.waitForTimeout(300);
      ok(await calls() === 2, "a little later it asks again, and the server starts the weeks");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // the weeks have started: nothing says they're still to come, and the welcome popup says they start now
    {
      const {ctx, page} = await open("setup", {plan: "free", source: "welcome", trial_until: new Date(Date.now() + 14 * 864e5).toISOString(), lite: true});
      await page.waitForSelector("#qod .qod-eyebrow", {timeout: 15000});
      const pop = await page.evaluate(() => document.querySelector("#qod").innerText.replace(/\s+/g, " "));
      ok(/You're Set Up!/.test(pop) && /your two free weeks of Pro start now/.test(pop) && /No card needed/.test(pop), "the welcome popup says they start now: " + pop.slice(0, 200));
      ok((await wait(page)) === null && !(await weeks(page)), "on the free weeks, nothing says they're still to come");
      await ctx.close();
    }
    // an account the server never says yes to (its email address had the weeks before): asked a few times, then left alone
    {
      const {ctx, page} = await open("setup");
      await add(page, {course: true, tasks: [["t1", "Quiz"], ["t2", "Lab"], ["t3", "Exam"]]}); await page.waitForTimeout(300);
      await page.clock.install();
      for (let k = 0; k < 8; k++) { await page.evaluate(() => StudyboardPlan.freeWeeksTry()); await page.clock.fastForward(1900e3); }
      const c = await page.evaluate(() => window.__srv.calls);
      ok(c === 6, "the server is asked six times over about an hour, no more: " + c);
      ok((await wait(page)) === null, "after that the app stops saying the weeks are coming");
      await ctx.close();
    }
    // "signup" (or nothing set): the rule before. Nothing is said and the server isn't asked
    for (const start of ["signup", ""]) {
      const {ctx, page} = await open(start);
      await add(page, {course: true, tasks: [["t1", "Quiz"], ["t2", "Lab"]]}); await page.waitForTimeout(300);
      await page.evaluate(() => StudyboardPlan.freeWeeksTry()); await page.waitForTimeout(300);
      ok((await wait(page)) === null && !(await weeks(page)) && await page.evaluate(() => window.__srv.calls) === 0, `trialStart ${start || "not set"}: no line, and the server isn't asked`);
      await ctx.close();
    }
    console.log(`\nfree-weeks-setup.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
