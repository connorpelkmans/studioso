// Fixes from the one-term student simulation (STUDENT-SIM-TERM-REPORT.md), in the real app:
// 1. Missed Exam Prep sessions don't count as late work: homework due tonight gets today's time, ahead of them, and they're not "overdue"
// 2. The current grade says what it would be with missed and long-overdue work counted as 0
// 3. On the free plan with no AI here, Stuck? isn't offered on homework (it could only lead to Studyboard AI Pro); on Pro it is
// 4. The free Writing Studio paper: a bigger paper still to come this term is named when the free paper is offered
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2027, 1, 14, 18, 0, 0);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = k => { const d = new Date(NOW); d.setDate(d.getDate() + k); return iso(d); };
const study = (id, k, topic) => ({id, title: `BIO 201 Midterm: ${topic} (learn)`, type: "Study", courseId: "bio", start: plus(k), due: plus(k), hours: 0.75, priority: "med", status: "todo", prepFor: "ex1", kind: "learn", topic, studyKind: "learn", notes: ""});
const SEED = {v: 2, updated: 1, notes: [], decks: [], files: [], events: [],
  courses: [{id: "bio", name: "Cell Biology", code: "BIO 201", color: "#3B6FE0"}, {id: "chem", name: "Organic Chemistry", code: "CHEM 231", color: "#E0563B"},
    {id: "eng", name: "Composition", code: "ENGL 101", color: "#2E9E6A"}],
  tasks: [
    {id: "ex1", title: "Midterm", courseId: "bio", type: "Exam", due: plus(4), time: "09:00", weight: 30, remote: "no", remoteSrc: "user", status: "todo"},
    study("s1", -3, "Cells"), study("s2", -2, "Membranes"), study("s3", -1, "Enzymes"), study("s4", 0, "Key terms"),
    {id: "hw4", title: "Homework 4", courseId: "chem", type: "Assignment", due: plus(0), time: "23:59", hours: 2, weight: 1, status: "todo"},
    // grades: one mark in, one paper long overdue and never handed in
    {id: "q1", title: "Quiz 1", courseId: "eng", type: "Quiz", due: plus(-20), weight: 10, status: "done", mark: {got: 90, outOf: 100}},
    {id: "p1", title: "Reflection Paper", courseId: "eng", type: "Assignment", due: plus(-10), time: "23:59", weight: 6, status: "todo"},
    {id: "ps", title: "Problem Set 5", courseId: "chem", type: "Assignment", due: plus(1), time: "23:59", hours: 1, weight: 1, status: "todo"},
    {id: "p2", title: "Narrative Essay", courseId: "eng", type: "Assignment", due: plus(12), time: "23:59", weight: 6, status: "todo"},
    {id: "p3", title: "Research Paper", courseId: "eng", type: "Assignment", due: plus(40), time: "23:59", weight: 25, status: "todo"}],
  settings: {capacity: 15, dailyHours: 3}};

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 860}});
    await ctx.clock.install({time: NOW});
    await ctx.addInitScript(seed => {
      window.__SB_TEST = true;
      try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("coursework:v2", JSON.stringify(seed)); } } catch (e) {}
    }, SEED);
    const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.goto(FILE);
    await page.waitForFunction(() => window.__sbSync && window.__sbPlan && window.SBGRADES);
    await page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "board"; S.ui.bview = "plan"; S.render(); }); await page.waitForTimeout(300);

    // 1. the prep backlog
    const P = await page.evaluate(() => window.__sbPlan());
    const hw = P.ranked.find(x => x.id === "hw4"), past = P.ranked.filter(x => ["s1", "s2", "s3"].includes(x.id));
    ok(hw && hw.alloc >= 1.5, "homework due tonight gets today's time with three missed prep sessions waiting: " + (hw && hw.alloc));
    ok(past.every(x => x.score < hw.score), "missed prep sessions rank below it: " + past.map(x => x.id + " " + x.score).join(", ") + " vs " + hw.score);
    ok(past.every(x => !x.tier && x.late === "free"), "missed prep sessions aren't late work: " + past.map(x => x.id + " tier " + x.tier + " late " + x.late).join(", "));
    ok(P.next && P.next.id === "hw4", "Do This Next is the homework due tonight: " + JSON.stringify(P.next && P.next.id));
    const sum = await page.evaluate(() => (document.querySelector(".focus .focus-sum") || {}).innerText || "");
    ok(!/\b[3-9] overdue\b/.test(sum), "the missed prep sessions aren't counted as overdue: " + sum.replace(/\s+/g, " "));

    // 2. the grade with missed and overdue work as 0
    const lines = await page.evaluate(() => window.SBGRADES.lines());
    const eng = lines.find(l => /ENGL 101/.test(l)) || "";
    ok(/current 90/.test(eng) && /Counting 1 missed or overdue item \(.*\) as 0: 56\.3%/.test(eng), "the current grade says what it is with the overdue paper as 0: " + eng);
    const bio = lines.find(l => /BIO 201/.test(l)) || "";
    ok(!/Counting/.test(bio), "nothing said for a course with nothing missed: " + bio);

    // 3. Stuck? on the free plan, no AI here
    const free = await page.evaluate(() => !!(window.SBPRO && SBPRO.locked()));
    ok(free, "the account is on the free plan");
    ok(await page.evaluate(() => !document.querySelector('.pm-btn[data-kind="solve"]')), "no Stuck? button on homework: no AI here, no free way to it");
    await page.evaluate(() => { const P = window.__sbPlanObj(); P.isPro = () => true; window.__sbSync.render(); }); await page.waitForTimeout(300);
    ok(await page.evaluate(() => !!document.querySelector('.pm-btn[data-kind="solve"]')), "on Pro, Stuck? is on the homework");
    await page.reload();
    await page.waitForFunction(() => window.__sbSync && window.__sbPlan);
    await page.waitForTimeout(500);

    // 4. the free Writing Studio paper names the bigger paper still to come
    await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "ws-open"; b.dataset.id = "p2"; b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); });
    await page.waitForTimeout(500);
    const ask = await page.evaluate(() => { const d = document.querySelector("#askDlg[open]"); return d ? d.innerText.replace(/\s+/g, " ") : ""; });
    ok(/Use Your Free Paper/.test(ask) && /Research Paper \(25% of your grade, due .+\) is worth more and still to come/.test(ask), "the free paper offer names the bigger paper: " + ask.slice(0, 400));
    ok(await page.evaluate(() => !![...document.querySelectorAll("#askDlg[open] button")].find(b => b.textContent.trim() === "Save It")), "with a Save It button");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
