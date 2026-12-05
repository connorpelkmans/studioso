// node tests/fix-grade.e2e.js (Playwright + Chromium; see tests/pw.js)
// Fix This Grade on a course's Grades tab: the numbers against hand-worked values, the habit section (and leaving it out with too
// little data), sessions placed before due dates, inside study hours and around a fixed commitment, added in one step with Undo;
// free uses after the free weeks (once a month for each course, counted once, server-configurable); the upgrade prompts (under goal
// once the free use is spent, finals week), each once a day and never over another sheet.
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
      window.__sbTrackSink = []; if (o.prompts) window.__SB_UPPROMPT_TEST = true;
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
      ok(!/PRO|free/i.test(await btn.textContent()), "in the free weeks it has no PRO badge and no count");
      await goCourse(page, "c2", "grades");
      ok(await page.locator('[data-act="fix-grade"]').count() === 0, "a course above its goal doesn't");
      await goCourse(page, "c1", "grades");
      await btn.click(); await page.waitForSelector("dialog[open] .fx-sheet");
      const tx = (await sheetText(page)).replace(/\s+/g, " ");
      ok(/You have 77\.6% \(C\+\) in PHYS101, on 70% of the course marked so far\. Your goal is 80% \(B-\), 2\.4 pts above where you are\./.test(tx), "Where You Are: 77.6% (C+), goal 80%, 2.4 pts: " + tx.slice(0, 200));
      ok(/you need an average of 85\.7% on what's left, and 30% of the course is still to come/.test(tx), "the average needed (85.7%) and what's still to come (30%)");
      ok(/you've lost 15\.7 pts of the course's 100/.test(tx), "points lost in all: 15.7");
      const groups = await page.$$eval("dialog[open] .fx-why > li", ls => ls.map(l => l.querySelector(".fx-why-h").textContent.replace(/\s+/g, " ").trim()));
      ok(groups.join("|").replace(/\s/g, "") === "Assignments5.8pts|Exams5pts|Quizzes2.5pts|Labs2.4pts", "grouped by type, largest first: " + groups.join(" | "));
      ok(/Problem Set 2 worth 10%, marked 70% −3/.test(tx) && /Midterm worth 20%, marked 75% −5/.test(tx) && /Quiz 1 worth 5%, marked 70% −1\.5/.test(tx), "each item with its weight, mark and points lost");
      ok(/In this course, work you started 3 or more days before it was due averaged 88% \(2 items\)\. Work you started the day before or on the day averaged 71% \(2 items\)\./.test(tx), "the habit section, from this course's start dates: 88% vs 71%");
      ok(!/likely|chance|probab|\d+% sure/i.test(tx), "no probabilities");
      const items = await page.$$eval("dialog[open] .fx-items > li", ls => ls.map(l => ({t: l.querySelector("b").textContent, ss: [...l.querySelectorAll(".fx-ss li")].map(x => x.textContent)})));
      ok(items.map(x => x.t).join() === "Problem Set 3,Exam 2" && items[0].ss.length === 1 && items[1].ss.length === 3, "plan: Problem Set 3 (1 session), then the exam (3 sessions): " + JSON.stringify(items));
      ok(/Every 10 points on it moves your final grade by 2/.test(tx), "the exam's swing: every 10 points moves the final grade by 2");
      const add = page.locator("dialog[open] [data-fx-add]");
      ok((await add.textContent()).trim() === "Add 4 Sessions to My Calendar", "the button says how many");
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
      ok(!/What Went With Your Better Marks|started 3 or more days/.test(tx) && /Where the Points Went/.test(tx), "with no start dates the habit section is left out, the rest stays");
      ok(!page.errs.length, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }

    /* 3. After the free weeks: once a month for each course */
    {
      const ctx = await mkCtx(), page = await open(ctx);
      await goCourse(page, "c1", "grades");
      const btn = page.locator('.gr-card [data-act="fix-grade"][data-id="c1"]');
      ok(/1 free this month/.test(await btn.textContent()), "free plan: the button says 1 free this month");
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("fix", "c1") === 1 && StudyboardPlan.runsLeft("fix", "c2") === 1), "one free use for each course");
      await btn.click(); await page.waitForSelector("dialog[open] .fx-sheet");
      ok(/This is your free Fix This Grade for PHYS101 this month/.test(await sheetText(page)), "the sheet says it's the free one");
      let fr = (await st(page)).settings.freeRuns.fix;
      ok(fr.p === "m:2026-12" && fr.n === 1 && fr.ids.join() === "c1", "counted once, for this course, this month: " + JSON.stringify(fr));
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("fix", "c1") === 0 && StudyboardPlan.runsLeft("fix", "c2") === 1), "none left for PHYS101; ART100 still has its own");
      await closeDlg(page); await goCourse(page, "c1", "grades");
      await page.click('.gr-card [data-act="fix-grade"][data-id="c1"]'); await page.waitForSelector("dialog[open] .fx-sheet");
      ok(((await st(page)).settings.freeRuns.fix.n === 1), "opened again the same day: not counted again");
      await closeDlg(page);
      // the next day, the same month
      await page.evaluate(() => localStorage.removeItem("studyboard:fixDay")); await goCourse(page, "c1", "grades");
      ok(/PRO/.test(await btn.textContent()) && /free Fix This Grade for PHYS101 this month is used/.test(await page.textContent(".fx-row")), "used: a PRO badge and a plain line beside it");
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
      ok(await p4.evaluate(() => StudyboardPlan.runsLeft("fix", "c1") === 2 && StudyboardPlan.runsLeft("rubric", "t1") === 3 && StudyboardPlan.runsLeft("quiz") === 2), "free_runs from the server sets the counts (and ignores what it can't read)");
      ok(await p4.evaluate(() => window.__sbPlanObj().runsRule("fix") === "2 free Fix This Grade plans a month for each course" && window.__sbPlanObj().runsRule("rubric") === "3 free Rubric Checks for each paper"), "and says them in words");
      await ctx4.close();
    }

    /* 4. Upgrade prompt under goal: once the free use is spent, once a day, never over another sheet */
    {
      const spent = {freeRuns: {fix: {p: "m:2026-12", n: 1, ids: ["c1"]}}};
      const ctx = await mkCtx({prompts: true, settings: spent}), page = await open(ctx);
      await page.waitForTimeout(1600);
      ok(await page.locator("dialog[open]").count() === 0, "nothing on the board (no final coming up)");
      await goCourse(page, "c1", "grades"); await page.waitForTimeout(1800);
      ok(await proOpen(page) === 1, "on the course's Grades tab, under goal with the free use spent, the Pro sheet opens");
      ok(/“PHYS101” is under your goal\. Fix This Grade shows where the points went/.test(await page.textContent("dialog[open] .plan-reason")), "with its reason");
      ok(await page.evaluate(() => window.__sbTrackSink.some(([e, r]) => e === "shown" && /^… is under your goal\. Fix This Grade shows where the points went/.test(r) && !/PHYS/.test(r))), "recorded for the upgrade stats under one reason (the course name left out)");
      ok((await st(page)).settings.upPrompts.goal === TODAY, "the day is kept in settings");
      await closeDlg(page);
      await page.evaluate(() => localStorage.setItem("studyboard:proShownAt", "0"));
      await goCourse(page, "c2", "grades"); await goCourse(page, "c1", "grades"); await page.waitForTimeout(1800);
      ok(await page.locator("dialog[open]").count() === 0, "not twice in a day");
      await ctx.close();
      // the next day, it can show again, but never over another sheet
      const ctx2 = await mkCtx({prompts: true, settings: Object.assign({upPrompts: {goal: day(-1)}}, spent)}), p2 = await open(ctx2);
      await goCourse(p2, "c1", "grades");
      await p2.click('.gr-card [data-act="g-course-set"][data-id="c1"]'); await p2.waitForTimeout(1800);
      ok(await p2.locator("dialog[open]").count() === 1 && await proOpen(p2) === 0, "another sheet (Grade Settings) is open: no prompt over it");
      await closeDlg(p2); await goCourse(p2, "c1", "grades"); await p2.waitForTimeout(1800);
      ok(await proOpen(p2) === 1, "once it's closed, the prompt can show (a new day)");
      ok(!p2.errs.length, "no console errors: " + p2.errs.join(" | "));
      await ctx2.close();
    }

    /* 5. Finals week */
    {
      const ctx = await mkCtx({prompts: true, finalName: "Final Exam", finalIn: 10}), page = await open(ctx);
      await page.waitForTimeout(1800);
      ok(await proOpen(page) === 1 && /^Finals week: Fix This Grade for all your courses/.test((await page.textContent("dialog[open] .plan-reason")).trim()), "a final in 10 days: the finals-week prompt");
      ok(await page.evaluate(() => window.__sbTrackSink.some(([e, r]) => e === "shown" && /^Finals week/.test(r))), "recorded for the upgrade stats");
      await closeDlg(page); await page.evaluate(() => localStorage.setItem("studyboard:proShownAt", "0"));
      await goCourse(page, "c1", "grades"); await page.waitForTimeout(1800);
      ok(await page.locator("dialog[open]").count() === 0, "not twice in a day");
      await ctx.close();
      const far = await mkCtx({prompts: true, finalName: "Final Exam", finalIn: 20}), pf = await open(far);
      await pf.waitForTimeout(1800);
      ok(await pf.locator("dialog[open]").count() === 0, "a final 20 days away: no prompt");
      await far.close();
      const pro = await mkCtx({prompts: true, finalName: "Final Exam", finalIn: 10}), pp = await pro.newPage();
      await pp.clock.setFixedTime(NOW);
      await pp.addInitScript(() => { const t = setInterval(() => { if (window.__sbPlanObj && window.__sbPlanObj()) { window.__sbPlanObj().isPro = () => true; clearInterval(t); } }, 5); });
      await pp.goto(base); await pp.waitForSelector("#view", {state: "attached"}); await pp.waitForTimeout(2200);
      ok(await pp.locator("dialog[open] .plan-sheet").count() === 0, "Pro or the free weeks: no prompt");
      await pro.close();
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
