// node tests/plan-fixes.e2e.js (Playwright + Chromium; see tests/pw.js)
// Fixes from the semester simulation, on Today's Plan:
// 1. Study sessions for an exam that's done, past or deleted aren't planned (prepOver).
// 2. Work weighted by a category in Grade Settings ranks and shows by that share ("30% of your grade"), not "No grade weight yet".
// 3. "How did X go?" in Heads Up is asked on 3 days at most.
// 4. Night owls: after opens late in the evening on 3 days, Heads Up offers once to move the end of the day; Move saves it.
// 5. A course well below its goal points to Fix This Grade (free plan, with the course's free use left); Not Now hides it.
// 6. The free Writing Studio paper is offered for the first real paper coming up (not a tiny weekly response).
// The clock starts on Tuesday 8 December 2026, 9:00 AM.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const ext = path.extname(f), mime = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[ext] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const p2 = x => String(x).padStart(2, "0");
const day = k => { const d = new Date(2026, 11, 8 + k); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const when = (k, h, m) => new Date(2026, 11, 8 + k, h == null ? 9 : h, m || 0);
const task = (id, title, courseId, type, due, extra) => Object.assign({id, title, courseId, type, due, status: "todo", priority: "med", created: 100 + id.length, hours: 2}, extra || {});
const SEED = () => ({v: 2, updated: 1, settings: {grades: {prompt: false}},
  courses: [
    {id: "bus", name: "Business", code: "BUS200", color: "#3B6FE0", grading: {cats: [{cat: "Project", w: 30}, {cat: "Quiz", w: 20}, {cat: "Exam", w: 50}]}},
    {id: "his", name: "History", code: "HIS110", color: "#C79A12", grading: {goal: 85}},
    {id: "eng", name: "English", code: "ENG101", color: "#2A9D6F"}],
  tasks: [
    // 1. Unit Test 1 was five days ago (not marked done); its review session is still To Do
    task("ut1", "Unit Test 1", "his", "Exam", day(-5), {weight: 10}),
    task("ut1s", "Unit Test 1 review", "his", "Study", day(-6), {prepFor: "ut1"}),
    // 2. the plan, worth its category (30%), with no weight of its own
    task("bp", "Business plan group project", "bus", "Project", day(6), {hours: 6}),
    task("bq", "Quiz 3", "bus", "Quiz", day(5)),
    task("bq2", "Quiz 4", "bus", "Quiz", day(12)),
    // 3. a marked exam two days ago, not reflected on
    task("mid", "Midterm", "his", "Exam", day(-2), {weight: 25, status: "done", mark: {got: 64, outOf: 100}}),
    task("h1", "Essay 1", "his", "Assignment", day(-20), {weight: 15, status: "done", mark: {got: 70, outOf: 100}}),
    task("h2", "Final paper", "his", "Assignment", day(30), {weight: 30}),
    task("h3", "Final exam", "his", "Exam", day(40), {weight: 30}),
    // 6. two papers: a 2% response due first, a 30% research essay later
    task("e1", "Response paper 4", "eng", "Assignment", day(4), {weight: 2}),
    task("e3", "Close reading essay", "eng", "Assignment", day(8), {weight: 10}),
    task("e2", "Research essay", "eng", "Assignment", day(15), {weight: 30})]});
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: "block"});
  await ctx.addInitScript(seed => {
    window.__SB_TEST = true;
    try {
      if (!localStorage.getItem("coursework:v2")) {
        localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done");
        localStorage.setItem("studyboard:paywall-test", "1"); localStorage.setItem("studyboard:comp:helloDay", "2099-01-01");
      }
    } catch (e) {}
  }, SEED());
  const errs = [];
  const open = async at => {
    const page = await ctx.newPage();
    page.on("pageerror", e => errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errs.push(m.text()); });
    await page.clock.setFixedTime(at);
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbPlan && window.__sbPlanObj && window.__sbPlanObj());
    await page.evaluate(() => { const P = window.__sbPlanObj(); P.isPro = () => false; });
    await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); window.__sbFire && window.__sbFire("render"); });
    await page.waitForTimeout(700); return page;
  };
  const notes = page => page.$$eval(".plan-notes li", ls => ls.map(l => ({k: [...l.classList].find(c => /^pn-/.test(c) && c !== "pn") || "", t: l.textContent.replace(/\s+/g, " ").trim()})));
  try {
    let page = await open(when(0));
    const plan = await page.evaluate(() => window.__sbPlan());
    const ids = plan.ranked.map(x => x.id).concat(plan.later);
    ok(!ids.includes("ut1s"), "a review session for an exam that's past isn't planned");
    const bp = plan.ranked.concat(plan.laterRows || []).find(x => x.id === "bp"); if (!bp) console.log(JSON.stringify(plan).slice(0, 1500));
    ok(bp && bp.W === 30, "the group project ranks by its category share, 30% (W " + (bp && bp.W) + ")");
    const sw = await page.evaluate(() => window.SBGRADES.catShare(JSON.parse(localStorage.getItem("coursework:v2")).tasks.find(t => t.id === "bq")));
    ok(Math.abs(sw - 10) < 0.01, "each of two quizzes shares Quizzes 20%: 10% (" + sw + ")");
    const body = await page.evaluate(() => document.body.innerText);
    ok(!/No grade weight yet[^\n]*\n?[^\n]*Business plan/.test(body) && !/Business plan group project \(no grade weight yet/.test(body), "the project isn't called unweighted");
    const why = await page.evaluate(() => { try { return (window.__sbPlan().ranked.find(x => x.id === "bp") || {}).why || ""; } catch (e) { return ""; } });
    ok(/Start your 30% project: 6h left over 6 days/.test(body + " " + why) || /Start your 30% project/.test(await page.evaluate(() => document.querySelector("#view").innerText)), "Do This Next says to start the 30% project early");
    // marking work done with no time logged asks how long it took, one tap
    // (the estimate chip can ask the same thing, and then the bar doesn't: one question at a time. It's kept quiet here, to check the bar)
    await page.evaluate(() => localStorage.setItem("studyboard:acc:ask", JSON.stringify({skip: 5})));
    const tg = await page.evaluate(() => { const b = document.querySelector('[data-act="toggle"][data-id="e1"]'); if (b) { b.click(); return true; } return [...document.querySelectorAll('[data-act="toggle"]')].map(x => x.dataset.id).join(","); });
    if (tg !== true) console.log("toggles:", tg);
    const asked = await page.waitForSelector("#timeAsk:not([hidden])", {timeout: 3000}).then(() => true, () => false);
    if (asked) {
      ok(/About how long did Response paper 4 take/.test(await page.innerText("#timeAsk")), "marking the response paper done asks how long it took");
      await page.click('#timeAsk [data-ta="60"]'); await page.waitForTimeout(300);
      const q = await page.evaluate(() => JSON.parse(localStorage.getItem("coursework:v2")).tasks.find(t => t.id === "e1"));
      ok(q.workLog && q.workLog.some(e => e.m === 60 && e.k === "log"), "one tap logs an hour on it");
      ok(await page.locator("#timeAsk:not([hidden])").count() === 0, "and the bar goes away");
    } else ok(false, "marking Quiz 3 done asks how long it took (no bar)");
    let N = await notes(page);
    ok(N.some(r => r.k === "pn-wrap" && /How did Midterm go/.test(r.t)), "Heads Up asks how the midterm went");
    const ftg = N.find(r => r.k === "pn-ftg");
    ok(ftg && /HIS110 is at/.test(ftg.t) && /under your goal of 85%/.test(ftg.t), "History, well under its goal, points to Fix This Grade: " + (ftg && ftg.t));
    ok(!N.some(r => r.k === "pn-ws"), "one Pro suggestion a day: the free paper waits while Fix This Grade shows");
    await page.click('.plan-notes [data-act="ftg-hide"]'); await page.waitForTimeout(300);
    N = await notes(page);
    ok(!N.some(r => r.k === "pn-ftg"), "Not Now hides the Fix This Grade row");
    ok(!N.some(r => r.k === "pn-ws"), "and a Not Now quiets the other suggestions too");
    const log = await page.evaluate(() => window.SBPACE.log());
    ok(log.seen.length === 1 && log.seen[0].k === "ftg" && log.no.ftg, "the pacing log has the one suggestion shown and its Not Now");
    await page.evaluate(() => localStorage.removeItem("studyboard:pace")); await page.close(); page = await open(when(0, 10));
    const ws = (await notes(page)).find(r => r.k === "pn-ws");
    ok(ws && /Close reading essay/.test(ws.t) && /worth 10% of your grade/.test(ws.t), "the free paper goes on the first real paper (10%), not the 2% response, leaving the 30% one for Pro: " + (ws && ws.t));
    await page.close();
    // 3 days on, the wrap question is gone from Heads Up
    page = await open(when(3, 9));
    N = await notes(page);
    ok(!N.some(r => r.k === "pn-wrap"), "after 3 days, 'How did Midterm go?' is no longer in Heads Up");
    ok(!N.some(r => r.k === "pn-ftg"), "Fix This Grade stays hidden after Not Now");
    ok(!N.some(r => r.k === "pn-owl"), "no night-owl offer yet");
    await page.close();
    // late opens: 10:30 PM, 11:15 PM, then 12:40 AM
    for (const [k, h, m] of [[3, 22, 30], [4, 23, 15], [6, 0, 40]]) { page = await open(when(k, h, m)); if (k !== 6) await page.close(); }
    N = await notes(page);
    const owl = N.find(r => r.k === "pn-owl");
    ok(owl && /You often study late/.test(owl.t) && /Move to 2:00 AM/.test(owl.t), "after three late evenings, Heads Up offers to move the day's end: " + (owl && owl.t));
    await page.click('.plan-notes [data-act="owl-move"]'); await page.waitForTimeout(300);
    const cfg = await page.evaluate(() => JSON.parse(localStorage.getItem("coursework:v2")).settings.avail.cfg);
    ok(cfg.dayEnd === 1560 || cfg.dayEnd === 120 || cfg.dayEnd === "02:00", "the day now ends at 2:00 AM (" + JSON.stringify(cfg.dayEnd) + ")");
    ok(!(await notes(page)).some(r => r.k === "pn-owl"), "and the offer is gone");
    await page.close();
    // finals season: the History final is 10 days out. The free Mock Exam, once a term (nothing once it's spent)
    page = await open(when(30, 10));
    const fin = await page.evaluate(() => { localStorage.removeItem("studyboard:pace"); localStorage.removeItem("studyboard:finalsRow"); localStorage.removeItem("studyboard:proShownAt"); return window.SBMOCK.finalsNote(); });
    ok(fin && fin.k === "finals" && !fin.up && /Final exam/.test(fin.main) && /is in 10 days/.test(fin.main) && /free Mock Exam this term is unused/.test(fin.main) && /data-act="mock-open" data-id="h3"/.test(fin.acts), "finals: the free Mock Exam is offered for the first final: " + (fin && fin.main));
    ok(await page.evaluate(() => window.SBPACE.log().seen.some(x => x.k === "finals")), "and it counts as the day's suggestion");
    ok(await page.evaluate(() => !!window.SBMOCK.finalsNote()), "it stays for the rest of that day");
    const up = await page.evaluate(() => { window.__rl = window.__sbPlanObj().runsLeft; window.__sbPlanObj().runsLeft = () => 0; localStorage.removeItem("studyboard:pace"); localStorage.removeItem("studyboard:finalsRow"); return window.SBMOCK.finalsNote(); });
    // (E1: Pro is sold at the free plan's five moments only, 99-pro-pace.js, and finals isn't one of them)
    ok(!up, "with the free mock spent, finals says nothing: it isn't one of the five Pro moments");
    ok(await page.evaluate(() => !window.SBPACE.log().seen.some(x => x.k === "up:finals") && !window.SBPACE.ok("up:finals")), "and SBPACE refuses an up:finals upsell");
    const again = await page.evaluate(() => { window.__sbPlanObj().runsLeft = window.__rl; localStorage.removeItem("studyboard:pace"); localStorage.setItem("studyboard:finalsRow", JSON.stringify({d: "2027-01-05"})); return window.SBMOCK.finalsNote(); });
    ok(!again, "once a term: shown on another day already, it doesn't come back");
    const close = await page.evaluate(() => { localStorage.removeItem("studyboard:finalsRow"); localStorage.setItem("studyboard:proShownAt", String(Date.now())); return window.SBMOCK.finalsNote(); });
    ok(!close, "not within 3 days of another Pro sheet");
    await page.close();
    // a locked feature tapped again in the same week: a short note with See Pro, not the full sheet again
    page = await open(when(31, 10));
    const g1 = await page.evaluate(() => { localStorage.removeItem("studyboard:goneAt"); window.__sbPlanObj().runsGone("writing", "Why."); return !!document.querySelector("dialog[open] .plan-sheet"); });
    ok(g1, "the first locked tap opens the Pro sheet");
    const g2 = await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); window.__sbPlanObj().runsGone("writing", "Why."); const t = document.querySelector("#toast"); return {sheet: !!document.querySelector("dialog[open] .plan-sheet"), toast: t ? t.innerText : ""}; });
    ok(!g2.sheet && /Writing Studio is unlimited with Pro/.test(g2.toast) && /See Pro/.test(g2.toast), "a second tap that week shows a short note with See Pro: " + g2.toast.replace(/\s+/g, " "));
    await page.close();
    page = await open(when(38, 10));
    ok(await page.evaluate(() => { localStorage.removeItem("studyboard:pace"); localStorage.removeItem("studyboard:finalsRow"); localStorage.removeItem("studyboard:proShownAt"); return !window.SBMOCK.finalsNote(); }), "never in exam week (the final 2 days away)");
    await page.close();
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
