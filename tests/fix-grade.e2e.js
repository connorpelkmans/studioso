// node tests/fix-grade.e2e.js (Playwright + Chromium; see tests/pw.js)
// Fix This Grade on a course's Grades tab: the numbers against hand-worked values, the habit section (and leaving it out with too
// little data), sessions placed before due dates, inside study hours and around a fixed commitment, added in one step with Undo;
// free uses after the free weeks (once a month for each course, counted once, server-configurable); the upgrade prompts (once the
// free use is spent, and finals week) are never shown by themselves: the Grades tab says so and the Pro sheet opens on a tap.
// The clock is fixed at Tuesday 8 December 2026, 9:00 AM.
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
const NOW = new Date(2026, 11, 8, 9, 0), TODAY = "2026-12-08";
const p2 = x => String(x).padStart(2, "0");
const day = k => { const d = new Date(2026, 11, 8 + k); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; };
const at = (k, h) => new Date(2026, 11, 8 + k, h || 16, 0).getTime();
let seq = 0;
// a marked task; lead: the day work started, as days before it was due (a focus session that day), or null for none
const T = (id, title, type, due, w, mark, lead, extra) => Object.assign({id, title, courseId: "c1", type, due, start: due, status: mark != null ? "done" : "todo", priority: "med", weight: w, created: 1000 + seq++,
  mark: mark != null ? {got: mark, outOf: 100} : undefined, doneAt: mark != null ? at(Math.round((new Date(due + "T12:00") - NOW) / 864e5), 20) : undefined,
  workLog: lead != null ? [{id: id + "w", d: day(Math.round((new Date(due + "T12:00") - NOW) / 864e5) - lead), m: 60, k: "focus", at: at(Math.round((new Date(due + "T12:00") - NOW) / 864e5) - lead)}] : undefined}, extra || {});
/* PHYS101, goal 80%. Marked 70% of the course:
   Quiz 1 5% at 70, Quiz 2 5% at 80, Lab 1 10% at 90 (started 4 days early), Lab 2 10% at 86 (3 days early),
   Problem Set 1 10% at 72 (started the day before), Problem Set 2 10% at 70 (on the day), Midterm 20% at 75.
   Earned 3.5 + 4 + 9 + 8.6 + 7.2 + 7 + 15 = 54.3 of 70 -> current 77.571...% (77.6%, C+). To come: Problem Set 3 (10%, in 5 days)
   and the exam (20%, in 10 days): 30% of the course. Need (80 - 54.3) / 30 = 85.67% -> "85.7%".
   Points lost: Assignments 2.8 + 3.0 = 5.8, Exams 5.0, Quizzes 1.5 + 1.0 = 2.5, Labs 1.0 + 1.4 = 2.4; 15.7 in all.
   Habit: started early 90, 86 -> 88%; the day before or on the day 72, 70 -> 71%.
   Plan: Problem Set 3: 10% x (100 - 71, the usual on assignments) = 2.9 -> 1 session; the exam: 20% x (100 - 75) = 5 -> 3 sessions. */
const SEED = o => ({v: 2, updated: 1, settings: Object.assign({grades: {prompt: false},
  // study hours 9:00 AM to 9:00 PM, with work every day 3:00 to 6:00 PM
  avail: {v: 1, cfg: {dayStart: "09:00", dayEnd: "21:00", set: true}, blocks: [{id: "wk", type: "work", title: "Work", start: "15:00", end: "18:00", days: [0, 1, 2, 3, 4, 5, 6]}]}}, (o && o.settings) || {}),
  courses: [{id: "c1", name: "Physics", code: "PHYS101", color: "#3B6FE0", grading: {goal: 80}}, {id: "c2", name: "Art", code: "ART100", color: "#C79A12", grading: {goal: 70}}],
  tasks: [
    T("q1", "Quiz 1", "Quiz", day(-40), 5, 70), T("q2", "Quiz 2", "Quiz", day(-25), 5, 80),
    T("l1", "Lab 1", "Lab", day(-35), 10, 90, 4), T("l2", "Lab 2", "Lab", day(-20), 10, 86, 3),
    T("p1", "Problem Set 1", "Assignment", day(-30), 10, 72, 1), T("p2", "Problem Set 2", "Assignment", day(-15), 10, 70, 0),
    T("mid", "Midterm", "Exam", day(-10), 20, 75),
    T("p3", "Problem Set 3", "Assignment", day(5), 10, null, null, {hours: 3}),
    T("fin", (o && o.finalName) || "Exam 2", "Exam", day((o && o.finalIn) || 10), 20, null),
    {id: "a1", title: "Essay 1", courseId: "c2", type: "Assignment", due: day(-20), status: "done", priority: "med", weight: 50, mark: {got: 92, outOf: 100}, created: 5},
    {id: "a2", title: "Essay 2", courseId: "c2", type: "Assignment", due: day(30), status: "todo", priority: "med", weight: 50, created: 6}].map(t => (o && o.noLeads ? Object.assign(t, {workLog: undefined}) : t))});
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  const mkCtx = async (o = {}) => {
    const ctx = await browser.newContext({viewport: {width: o.w || 1280, height: o.h || 900}, serviceWorkers: "block"});
    await ctx.addInitScript(([seed, o]) => {
      window.__sbTrackSink = [];
      window.__SB_TEST = true;   // free uses counted on the device, the way the server does (signed out, there'd be none)
      try {
        if (!localStorage.getItem("coursework:v2")) {
          localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done");
          if (o.cfg) localStorage.setItem("studyboard:plancfg", JSON.stringify({rows: o.cfg, at: 1}));
        }
      } catch (e) {}
    }, [SEED(o), {prompts: !!o.prompts, cfg: o.cfg || null}]);
    return ctx;
  };
  const open = async (ctx, when) => {
    const page = await ctx.newPage(); page.errs = [];
    page.on("pageerror", e => page.errs.push(e.message)); page.on("console", m => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) page.errs.push(m.text()); });
    await page.clock.setFixedTime(when || NOW);
    await page.goto(base); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.SBFIX && window.__sbPlanObj && window.__sbPlanObj());
    await page.waitForTimeout(800); return page;
  };
  const goCourse = async (page, id, tab) => {
    await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
    await page.click('nav.tabs [data-tab="courses"]'); await page.waitForTimeout(150);
    await page.evaluate(() => { const b = document.querySelector('[data-act="cf-view"][data-id="courses"]'); if (b) b.click(); });
    await page.click(`.course-card[data-act="open-course"][data-id="${id}"]`); await page.waitForTimeout(200);
    if (tab) { await page.click(`[data-act="course-tab"][data-id="${tab}"]`); await page.waitForTimeout(250); }
  };
  const st = page => page.evaluate(() => JSON.parse(localStorage.getItem("coursework:v2")));
  const sheetText = page => page.innerText("dialog[open] .fx-sheet");
  const proOpen = page => page.locator("dialog[open] .plan-sheet").count();
  const closeDlg = page => page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); });
  const mins = s => { const [h, m] = s.split(":").map(Number); return h * 60 + m; };
  try {
    /* 1. The free weeks (Pro): unlimited, the numbers, the plan, Add with Undo */
    {
      const ctx = await mkCtx(), page = await open(ctx);
      await page.evaluate(() => { window.__sbPlanObj().isPro = () => true; });
      await goCourse(page, "c1", "grades");
      const btn = page.locator('.gr-card [data-act="fix-grade"][data-id="c1"]');
      ok(await btn.count() === 1, "a course under its goal shows Fix This Grade on its Grades tab");
      ok(!/\bPro\b|free/i.test(await btn.textContent()), "in the free weeks it has no PRO badge and no count");
      await goCourse(page, "c2", "grades");
      ok(await page.locator('[data-act="fix-grade"]').count() === 0, "a course above its goal doesn't");
      await goCourse(page, "c1", "grades");
      await btn.click(); await page.waitForSelector("dialog[open] .fx-sheet");
      const tx = (await sheetText(page)).replace(/\s+/g, " ");
      ok(/Now 77\.6% \(C\+\) → Goal 80% \(B-\) Still to Come 30%/.test(tx), "the deal at the top: now 77.6% (C+), goal 80% (B-), 30% still to come: " + tx.slice(0, 200));
      ok(/To finish with 80% \(B-\), you need 85\.7% on the 30% of PHYS101 still to come: about 12 points above your usual marks on each\./.test(tx), "the average needed (85.7%), as a lift above the usual marks");
      const tg = await page.$$eval("dialog[open] .fx-tg-it", ls => ls.map(l => ({t: l.querySelector(".fx-tg-h b").textContent, aim: l.querySelector(".fx-tg-n").innerText.replace(/\s+/g, " ").trim(), tx: l.innerText.replace(/\s+/g, " ")})));
      ok(tg.map(x => x.t + "=" + x.aim).join("|") === "Problem Set 3=Aim for 83%|Exam 2=Aim for 87%", "a target for each item still to come, the same lift above the usual mark (71% on assignments, 75% on exams): " + tg.map(x => x.t + "=" + x.aim).join("|"));
      ok(/12 above your usual 71% on assignments/.test(tg[0].tx) && /12 above your usual 75% on exams/.test(tg[1].tx), "each says how far above the usual mark it is");
      ok(/Start early: your work started 3 or more days before it was due averaged 88%, against 71%/.test(tg[0].tx) && !/Start early/.test(tg[1].tx), "the habit is the reason on the assignment, from this course's start dates (88% vs 71%)");
      ok(/No Prep Plan yet/.test(tg[1].tx) && await page.locator('dialog[open] .fx-tg [data-act="exam-plan"][data-id="fin"]').count() === 1, "the exam points to its Prep Plan");
      ok(/Sessions: Thu, Dec 10/.test(tg[0].tx) && (tg[1].tx.match(/PM/g) || []).length === 3, "sessions under each: Problem Set 3 (1), the exam (3)");
      ok(/You've lost 15\.7 pts so far, most on assignments \(5\.8 pts\)/.test(tx), "the points lost, in one line");
      const groups = await page.$$eval("dialog[open] .fx-why > li", ls => ls.map(l => l.querySelector(".fx-why-h").textContent.replace(/\s+/g, " ").trim()));
      ok(groups.join("|").replace(/\s/g, "") === "Assignments5.8pts|Exams5pts|Quizzes2.5pts|Labs2.4pts", "folded under it, grouped by type, largest first: " + groups.join(" | "));
      ok(!/likely|chance|probab|\d+% sure/i.test(tx), "no probabilities");
      const add = page.locator("dialog[open] [data-fx-add]");
      ok((await add.textContent()).trim() === "Add 4 Sessions and Track", "the button says how many");
      await add.click(); await page.waitForTimeout(500);
      ok(await page.locator("dialog[open]").count() === 0, "the sheet closes");
      ok(/Added 4 Fix This Grade sessions for PHYS101/.test(await page.textContent("#toast")), "a toast confirms it, with Undo");
      const made = Object.values((await st(page)).tasks).filter(t => t.fixFor);
      ok(made.length === 4 && made.every(t => t.type === "Study" && t.courseId === "c1" && t.status === "todo"), "4 Study tasks in the course");
      const dueOf = {p3: day(5), fin: day(10)};
      ok(made.every(t => t.due >= TODAY && t.due < dueOf[t.fixFor] && t.start === t.due), "every session is before its due date: " + made.map(t => t.fixFor + "@" + t.due).join(", "));
      ok(made.every(t => t.pins && t.pins.length === 1 && t.pins[0].date === t.due && t.pins[0].s >= mins("09:00") && t.pins[0].e <= mins("21:00")), "pinned inside study hours (9 AM to 9 PM)");
      ok(made.every(t => t.pins[0].e <= mins("15:00") || t.pins[0].s >= mins("18:00")), "never over the 3 to 6 PM work block: " + made.map(t => t.slot).join(", "));
      ok(new Set(made.map(t => t.due)).size === 4, "one a day");
      ok(made.every(t => t.hours === 1), "an hour each");
      await page.click("#toastUndo"); await page.waitForTimeout(500);
      ok(Object.values((await st(page)).tasks).filter(t => t.fixFor).length === 0, "Undo takes all 4 back");
      ok(!((await st(page)).settings.freeRuns || {}).fix, "no free use is counted in the free weeks");
      // tracking: the targets stay on the Grades tab, and follow the marks that come in
      await btn.click(); await page.waitForSelector("dialog[open] .fx-sheet"); await add.click(); await page.waitForTimeout(500);
      const fx = (await st(page)).courses.find ? (await st(page)).courses.find(c => c.id === "c1").fix : (await st(page)).courses.c1.fix;
      ok(fx && fx.goal === 80 && fx.targets.map(x => x.id + ":" + x.target).join() === "p3:83,fin:87", "the targets are kept on the course");
      const tr = page.locator(".gr-card .fx-track");
      ok(await tr.count() === 1 && await page.locator('.gr-card .fx-btn').count() === 0, "the Grades tab shows Your Fix in place of the button");
      ok(/Your Fix: 80%/.test(await tr.textContent()) && /Problem Set 3\s*Aim 83%\s*due Dec 13 · 0 of 1 sessions done/.test(await tr.innerText()) && /Now you need 85\.7% on what's left/.test(await tr.textContent()), "each target with its sessions done, and what's needed now: " + (await tr.innerText()).replace(/\s+/g, " "));
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("coursework:v2")); const t = (Array.isArray(s.tasks) ? s.tasks : Object.values(s.tasks)).find(x => x.id === "p3"); t.mark = {got: 90, outOf: 100}; t.status = "done"; t.doneAt = Date.now(); s.updated = Date.now(); localStorage.setItem("coursework:v2", JSON.stringify(s)); });
      await page.reload(); await page.waitForTimeout(1200); await goCourse(page, "c1", "grades");
      ok(/Problem Set 3\s*Aim 83%\s*Got 90% ✓/.test(await tr.innerText()) && /Now you need 83\.5% on what's left, down from 85\.7%/.test(await tr.textContent()), "a mark that hits its target is ticked, and the need on the rest drops: " + (await tr.innerText()).replace(/\s+/g, " "));
      await page.click('.fx-track [data-act="fix-end"]'); await page.waitForTimeout(400);
      ok(await tr.count() === 0 && await page.locator('.gr-card [data-act="fix-grade"]').count() === 1, "End takes the fix off, and the button comes back");
      ok(!page.errs.length, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }

    /* 2. Too little data: no habit section */
    {
      const ctx = await mkCtx({noLeads: true}), page = await open(ctx);
      await page.evaluate(() => { window.__sbPlanObj().isPro = () => true; });
      await goCourse(page, "c1", "grades");
      await page.click('[data-act="fix-grade"][data-id="c1"]'); await page.waitForSelector("dialog[open] .fx-sheet");
      const tx = await sheetText(page);
      ok(!/Start early|started 3 or more days/.test(tx) && /Your Targets/.test(tx) && /lost 15\.7 pts/.test(tx), "with no start dates the habit reason is left out, the rest stays");
      ok(!page.errs.length, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }

    /* 3. After the free weeks: once a month for each course */
    {
      const ctx = await mkCtx(), page = await open(ctx);
      await goCourse(page, "c1", "grades");
      const btn = page.locator('.gr-card [data-act="fix-grade"][data-id="c1"]');
      ok(/1 Free This Month/.test(await btn.textContent()), "free plan: the button says 1 Free This Month");
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("fix", "c1") === 1 && StudyboardPlan.runsLeft("fix", "c2") === 1), "one free use for each course");
      // asked first, so a curious tap doesn't spend the month
      await btn.click(); await page.waitForSelector("#askDlg[open]");
      ok(/Use Your Free Fix This Grade\?/.test(await page.textContent("#askDlg")) && /Use this month's on PHYS101\?/.test(await page.textContent("#askDlg")), "tapping it asks first: " + (await page.textContent("#askDlg .sheet-body")).trim());
      await page.click("#askNo"); await page.waitForTimeout(300);
      ok(await page.locator("dialog[open] .fx-sheet").count() === 0 && !((await st(page)).settings.freeRuns || {}).fix, "Not Now: nothing opens and nothing is counted");
      await btn.click(); await page.waitForSelector("#askDlg[open]"); await page.click("#askYes"); await page.waitForSelector("dialog[open] .fx-sheet");
      ok(/This is your free Fix This Grade for PHYS101 this month/.test(await sheetText(page)), "the sheet says it's the free one");
      await page.waitForFunction(() => /That was your free Fix This Grade for this course\. The next one comes \w{3}, \w{3} \d{1,2}\./.test((document.querySelector("#toast.show") || {}).textContent || ""), null, {timeout: 3000}).catch(() => {});
      ok(/That was your free Fix This Grade for this course\. The next one comes/.test(await page.evaluate(() => (document.querySelector("#toast.show") || {}).textContent || "")), "and a toast says the free use is spent, and when the next one comes");
      let fr = (await st(page)).settings.freeRuns.fix;
      ok(fr.p === "m:2026-12" && fr.n === 1 && fr.ids.join() === "c1", "counted once, for this course, this month: " + JSON.stringify(fr));
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("fix", "c1") === 0 && StudyboardPlan.runsLeft("fix", "c2") === 1), "none left for PHYS101; ART100 still has its own");
      await closeDlg(page); await goCourse(page, "c1", "grades");
      await page.click('.gr-card [data-act="fix-grade"][data-id="c1"]'); await page.waitForSelector("dialog[open] .fx-sheet");
      ok(((await st(page)).settings.freeRuns.fix.n === 1), "opened again the same day: not counted again");
      await closeDlg(page);
      // the next day, the same month
      await page.evaluate(() => localStorage.removeItem("studyboard:fixDay")); await goCourse(page, "c1", "grades");
      ok(/\bPro\b/.test(await btn.textContent()) && /free Fix This Grade for PHYS101 this month is used/.test(await page.textContent(".fx-row")), "used: a PRO badge and a plain line beside it");
      await btn.click(); await page.waitForTimeout(400);
      ok(await page.locator("dialog[open] .fx-sheet").count() === 0 && await proOpen(page) === 1, "tapping it opens the Pro sheet instead");
      ok(/this month's free Fix This Grade for this course/.test(await page.textContent("dialog[open] .plan-reason")) && /Jan 1/.test(await page.textContent("dialog[open] .plan-reason")), "it says when the next one comes: " + (await page.textContent("dialog[open] .plan-reason")).trim());
      ok(await page.evaluate(() => window.__sbTrackSink.some(([e, r]) => e === "shown" && /Fix This Grade/.test(r))), "the upgrade stats get the reason");
      ok(!page.errs.length, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
      // next month: back
      const ctx3 = await mkCtx({settings: {freeRuns: {fix: {p: "m:2026-12", n: 1, ids: ["c1"]}}}}), p3 = await open(ctx3, new Date(2027, 0, 4, 9, 0));
      ok(await p3.evaluate(() => StudyboardPlan.runsLeft("fix", "c1")) === 1, "a new month: a new free use");
      await ctx3.close();
      // server config: studyboard_config free_runs
      const ctx4 = await mkCtx({cfg: {free_runs: {fix: 2, rubric: {n: 3}, quiz: "lots"}}}), p4 = await open(ctx4);
      ok(await p4.evaluate(() => StudyboardPlan.runsLeft("fix", "c1") === 2 && StudyboardPlan.runsLeft("rubric", "t1") === 3 && StudyboardPlan.runsLeft("quiz") === 1), "free_runs from the server sets the counts (and ignores what it can't read)");
      ok(await p4.evaluate(() => window.__sbPlanObj().runsRule("fix") === "2 free Fix This Grade plans a month for each course" && window.__sbPlanObj().runsRule("rubric") === "3 free Rubric Checks a month"), "and says them in words");
      await ctx4.close();
    }

    /* 4. Free use spent: the Grades tab says so in the button's line; the Pro sheet opens only on a tap, with the reason */
    {
      const spent = {freeRuns: {fix: {p: "m:2026-12", n: 1, ids: ["c1"]}}};
      const ctx = await mkCtx({prompts: true, settings: spent}), page = await open(ctx);
      await page.waitForTimeout(1600);
      ok(await page.locator("dialog[open]").count() === 0, "nothing on the board");
      await goCourse(page, "c1", "grades"); await page.waitForTimeout(1800);
      ok(await page.locator("dialog[open]").count() === 0, "on the Grades tab with the free use spent, nothing opens by itself");
      ok(/this month is used\. Pro has it for every course/.test(await page.textContent('[data-fix-cid="c1"] .fx-sub')), "the button's line says the free use is spent");
      await page.click('[data-act="fix-grade"][data-id="c1"]'); await page.waitForTimeout(600);
      ok(await proOpen(page) === 1 && /Fix This Grade shows where the points went/.test(await page.textContent("dialog[open] .plan-reason")), "tapping it opens the Pro sheet, with its reason");
      ok(await page.evaluate(() => window.__sbTrackSink.some(([e, r]) => e === "shown" && /^You.ve used this month.s free Fix This Grade/.test(r))), "recorded for the upgrade stats");
      ok(!page.errs.length, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }

    /* 5. Finals week: still nothing by itself; the line and the reason mention finals */
    {
      const spent = {freeRuns: {fix: {p: "m:2026-12", n: 1, ids: ["c1"]}}};
      const ctx = await mkCtx({prompts: true, finalName: "Final Exam", finalIn: 10, settings: spent}), page = await open(ctx);
      await page.waitForTimeout(1800);
      ok(await page.locator("dialog[open]").count() === 0, "a final in 10 days: no sheet opens by itself");
      await goCourse(page, "c1", "grades"); await page.waitForTimeout(1200);
      ok(/With finals close, Pro has it/.test(await page.textContent('[data-fix-cid="c1"] .fx-sub')), "the button's line mentions finals");
      await page.click('[data-act="fix-grade"][data-id="c1"]'); await page.waitForTimeout(600);
      ok(await proOpen(page) === 1 && /Finals week: Fix This Grade for all your courses/.test(await page.textContent("dialog[open] .plan-reason")), "a tap opens the Pro sheet with the finals-week reason");
      await ctx.close();
    }

    /* 6. Phone width: the sheet fits */
    {
      const ctx = await mkCtx({w: 390, h: 844}), page = await open(ctx);
      await page.evaluate(() => { window.__sbPlanObj().isPro = () => true; });
      await goCourse(page, "c1", "grades");
      await page.click('[data-act="fix-grade"][data-id="c1"]'); await page.waitForSelector("dialog[open] .fx-sheet");
      ok(await page.evaluate(() => [...document.querySelectorAll("dialog[open] .fx-sheet, dialog[open] .fx-why li, dialog[open] .fx-items li")].every(x => x.scrollWidth <= x.clientWidth + 1)), "nothing overflows on a phone");
      ok(!page.errs.length, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log("\nfix-grade.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
