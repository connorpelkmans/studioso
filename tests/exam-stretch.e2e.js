// node tests/exam-stretch.e2e.js (Playwright + Chromium): the free weeks, stretched once through an exam (10-plan.js stretchDue,
// stretchTry and welcomeNotes; supabase-plans.sql studyboard_extend_free_weeks_for_exam). Near the end of the free weeks, an
// account with an Exam due soon after them asks the server; when it says yes, a note names the exam, and the last-day note and
// the Pro sheet speak of it. Without such an exam on the device (or with the stretch switched off) the server isn't asked.
// The server's side of the rule is tests/exam-stretch.test.js.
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
const day = k => { const d = new Date(Date.now() + k * 864e5); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

// the day free Pro ends, `hours` from now: later today or tomorrow, by when this runs
const ends = hours => new Date(Date.now() + hours * 3600e3).toDateString() === new Date().toDateString() ? "today" : "tomorrow";

(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  // hours: when the free weeks end; mine: the welcome notes already on this device; prices: more of prices
  const open = async (hours, mine, prices) => {
    const ctx = await browser.newContext({serviceWorkers: "block", viewport: {width: 390, height: 900}, locale: "en-US"});
    await ctx.routeWebSocket(/supabase\.co/, ws => ws.close()); await ctx.route(/supabase\.co/, r => r.abort()); await ctx.route(/workers\.dev|studyboard-pro-ai/, r => r.abort());
    const ent = {plan: "free", source: "welcome", trial_until: new Date(Date.now() + hours * 3600e3).toISOString(), lite: true};
    await ctx.addInitScript(([UID, ent, mine, prices]) => { window.__SB_TEST = true; try { if (sessionStorage.getItem("seeded")) return; sessionStorage.setItem("seeded", "1");
      localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("sb:onboarded:more", JSON.stringify({at: Date.now() - 3600e3})); localStorage.setItem("sb:onboarded:at", String(Date.now() - 3600e3));
      localStorage.setItem("studyboard:plancfg", JSON.stringify({rows: {paywall: true, prices: Object.assign({monthly: "$6.99", quarterly: "$16.99", yearly: "$44.99", currency: "USD", trialDays: 14, trialStart: "setup"}, prices)}, at: Date.now()}));
      localStorage.setItem("studioso-auth", JSON.stringify({access_token: "x.y.z", refresh_token: "r", token_type: "bearer", expires_in: 3600, expires_at: Math.floor(Date.now() / 1000) + 3600, user: {id: UID, aud: "authenticated", role: "authenticated"}}));
      localStorage.setItem("studyboard:plan", JSON.stringify({uid: UID, ent, at: Date.now()}));
      localStorage.setItem("studyboard:welcomeWeek", JSON.stringify({[UID]: Object.assign({start: Date.now() - 12 * 864e5}, mine)}));
    } catch (e) {} }, [UID, ent, mine || {}, prices || {}]);
    const page = await ctx.newPage(); page.errs = []; page.on("pageerror", e => page.errs.push(e.message));
    await page.goto(base); await page.waitForFunction(() => window.StudyboardPlan && window.__sbStretch && window.__sbFreeWeeksTest && window.__sbProStudy && document.querySelector("#view"), null, {timeout: 40000});
    await page.waitForTimeout(1500);
    // the server: a stand-in that records each call and answers window.__srv.answer
    await page.evaluate(UID => { document.querySelectorAll("dialog[open]").forEach(d => d.close());
      window.__srv = {calls: [], answer: null};
      window.__sbFreeWeeksTest({rpc: async name => { window.__srv.calls.push(name); return {data: window.__srv.answer, error: null}; }}, {id: UID});
      window.__sbStretch.reset(); }, UID);
    return {ctx, page};
  };
  const exam = (page, id, due, more) => page.evaluate(([id, due, more]) => { const st = window.__sbProStudy.state();
    st.courses = Object.assign({}, st.courses, {c0: {id: "c0", name: "Biology", code: "BIO 110", color: "#2F6FDB"}});
    st.tasks[id] = Object.assign({id, title: "Midterm", courseId: "c0", type: "Exam", status: "todo", priority: "high", due, start: due}, more || {}); }, [id, due, more || null]);
  const notes = async page => { await page.evaluate(() => StudyboardPlan.welcomeNotes()); await page.waitForTimeout(1800); };
  const calls = page => page.evaluate(() => window.__srv.calls.length);
  const toastText = page => page.evaluate(() => { const t = document.getElementById("toast"); return t && t.classList.contains("show") ? t.innerText.replace(/\s+/g, " ").trim() : ""; });
  const mine = page => page.evaluate(UID => (JSON.parse(localStorage.getItem("studyboard:welcomeWeek") || "{}")[UID] || {}), UID);
  try {
    // a day and a bit left, an exam 5 days out: the server is asked, says yes, and the note names the exam
    {
      const {ctx, page} = await open(30);
      await notes(page);
      ok(await calls(page) === 0, "no exam on the device: the server isn't asked");
      await exam(page, "far", day(14));
      await notes(page);
      ok(await calls(page) === 0, "an exam more than 10 days after the end doesn't count either");
      await exam(page, "done", day(4), {status: "done"}); await exam(page, "quiz", day(4), {type: "Quiz"});
      await notes(page);
      ok(await calls(page) === 0, "nor a finished exam or a quiz");
      await exam(page, "ex1", day(5));
      await page.evaluate(d => { window.__srv.answer = {until: new Date(Date.parse(d + "T12:00:00Z") + 864e5).toISOString(), exam: "ex1", day: d}; }, day(5));
      await notes(page);
      ok(await calls(page) === 1 && await page.evaluate(() => window.__srv.calls[0]) === "studyboard_extend_free_weeks_for_exam", "with an exam 5 days out, the app asks the server once");
      const t = await toastText(page);
      ok(/^BIO 110 Midterm is on \w{3}, \w{3} \d+, so your free Pro now lasts through it\..*Good luck!/.test(t), "and the note names the exam and its day: " + t);
      const m = await mine(page);
      ok(m.exam && m.exam.id === "ex1" && m.exam.name === "BIO 110 Midterm" && m.exam.day === day(5) && !m.lastDay && !m.end, "the exam is remembered with the welcome notes: " + JSON.stringify(m.exam));
      await page.evaluate(() => window.__sbStretch.reset()); await notes(page);
      ok(await calls(page) === 1, "and the server isn't asked again");
      ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // the server says no (the exam hasn't synced, say): no note, the usual notes go on, and it's asked again only later
    {
      const {ctx, page} = await open(20);
      await exam(page, "ex1", day(4));
      await notes(page);
      ok(await calls(page) === 1, "the server is asked");
      const t = await toastText(page);
      ok(t.startsWith(`Your two free weeks of Pro end ${ends(20)}`), "it said no, so the usual last-day note shows: " + t);
      await notes(page);
      ok(await calls(page) === 1, "and it isn't asked again within 10 minutes");
      await page.clock.install(); await page.clock.fastForward(11 * 60e3);
      await page.evaluate(() => StudyboardPlan.welcomeNotes()); await page.waitForTimeout(300);
      ok(await calls(page) === 2, "ten minutes later it's asked again");
      await ctx.close();
    }
    // after the stretch: the last-day note and the Pro sheet speak of the exam
    {
      const {ctx, page} = await open(20, {exam: {id: "ex1", day: day(1), name: "BIO 110 Midterm"}});
      await exam(page, "ex2", day(3));
      await notes(page);
      ok(await calls(page) === 0, "once stretched, the server isn't asked again");
      const t = await toastText(page);
      ok(t.startsWith(`Your free Pro ends ${ends(20)}, after BIO 110 Midterm.`), "the last-day note names the exam: " + t);
      // the Pro sheet's heading (statusLine) reads this; a test can't sign an entitlement, so the account shows as free here
      ok(await page.evaluate(() => window.__sbStretch.stretchedFor()) === "BIO 110 Midterm", "the Pro sheet's heading has the exam's name to give");
      await ctx.close();
    }
    // too early, too late, switched off
    for (const [hours, prices, why] of [[24 * 5, {}, "five days before the end"], [-24 * 4, {}, "four days after the end"], [20, {examStretchDays: 0}, "examStretchDays 0"]]) {
      const {ctx, page} = await open(hours, {lastDay: Date.now(), end: Date.now()}, prices);
      await exam(page, "ex1", day(Math.max(2, Math.ceil(hours / 24) + 2)));
      await notes(page);
      ok(await calls(page) === 0, `${why}: the server isn't asked`);
      await ctx.close();
    }
    // a few days after the end, with the exam still ahead: asked before the free weeks' end popup
    {
      const {ctx, page} = await open(-40);
      await exam(page, "ex1", day(3));
      await page.evaluate(d => { window.__srv.answer = {until: new Date(Date.parse(d + "T12:00:00Z") + 864e5).toISOString(), exam: "ex1", day: d}; }, day(3));
      await notes(page);
      ok(await calls(page) === 1, "two days after the end, an exam still ahead: the server is asked");
      ok(!(await page.evaluate(() => !!document.querySelector("#qod .te-lead"))), "and the free weeks' end popup doesn't show over the good news");
      ok(/so your free Pro now lasts through it/.test(await toastText(page)), "the note says Pro is back through the exam");
      await ctx.close();
    }
    console.log(`\nexam-stretch.e2e: ${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
