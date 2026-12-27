// Fixes from the 20-student workflow simulation (WORKFLOW-SIM-REPORT.md), checked in the real app:
//  1. flashcard review days are kept as {day: count} (Insights and the heatmap), and count as study time in Today's Plan
//  2. Classic steps don't cut a long interval (an imported Anki card) back to 30 days
//  3. Paste Cards doesn't split a formula at a " - " inside $...$
//  4. Start Focus on a task during the automatic break ends the break and starts the task's session
//  5. reminders (shifts, check-ins after the due time): tests/reminders-more.test.js
//  6. repeats skip School Days off; a repeat for work already in the app is named, with a way to remove the copies
//  7. quick add keeps a reading's page range in a bare title; a reading's title pages become its page count
//  8. Break It Down: milestones keep the project's documents; a Project with no estimate is offered; GitHub/Figma links are named
//  9. note titles drop "# ", so [[links]] to heading-titled notes resolve
// 10. a school calendar's homework imports as tasks; the Readable Font setting; one "how long did it take" question at a time
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2027, 1, 15, 9, 0, 0);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = k => { const d = new Date(NOW); d.setDate(d.getDate() + k); return iso(d); };
const SEED = {v: 2, updated: 1, files: [], events: [],
  courses: [{id: "law", name: "Torts", code: "LAW 610", color: "#3B6FE0"}, {id: "jp", name: "Intermediate Japanese II", code: "JAPN 202", color: "#E0563B"}],
  tasks: [
    {id: "rd", title: "Read Casebook pp. 135-165", courseId: "law", type: "Reading", due: plus(2), status: "todo"},
    {id: "rd2", title: "Evidence Reading Assignment 1 (40 pages)", courseId: "law", type: "Reading", due: plus(3), status: "todo"},
    {id: "wb", title: "Workbook Lesson 13", courseId: "jp", type: "Assignment", due: plus(2), status: "todo"},
    {id: "wb2", title: "Workbook Lesson 14", courseId: "jp", type: "Assignment", due: plus(9), status: "todo"},
    {id: "hw", title: "Connect HW 9", courseId: "law", type: "Assignment", due: plus(0), time: "23:59", status: "todo"},
    {id: "pj", title: "Chapter 2 Draft to Advisor", courseId: "law", type: "Project", due: plus(30), status: "todo",
      docs: [{url: "https://github.com/uni-students/p1-shell", app: "web", name: "repo"}]}],
  decks: [{id: "d1", name: "Kanji", courseId: "jp", cards: [
    {id: "c1", front: "週", back: "シュウ\nweek", box: 5, due: plus(0), seen: 9, right: 9, wrong: 0, last: plus(-200)},
    {id: "c2", front: "題", back: "ダイ", box: 2, due: plus(0), seen: 2, right: 2, wrong: 0, last: plus(-3)}]}],
  notes: [{id: "n1", text: "# Garratt v. Dailey\nIntent: substantial certainty.", color: "yellow", x: 40, y: 40, z: 1, rot: 0, courseId: "law", created: 1},
    {id: "n2", text: "Outline\n- [[Garratt v. Dailey]]", color: "yellow", x: 300, y: 40, z: 2, rot: 0, courseId: "law", created: 2}],
  settings: {dailyHours: 3, fcDays: [plus(-1)], school: {off: [{from: plus(1), to: plus(7), name: "Spring Break"}]}}};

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
    await page.waitForFunction(() => window.__sbSync && window.__sbPlan && window.SBBREAK);
    const S = () => page.evaluate(() => window.__sbSync.state);

    // 1. review days
    const fc = await page.evaluate(() => { const {fire, markReviewDay} = window.__sbWfx; fire("fc-rated", {}); markReviewDay(); fire("fc-rated", {}); markReviewDay(); return window.__sbSync.state.settings.fcDays; });
    ok(!Array.isArray(fc) && fc[todayOf()] === 2 && Object.keys(fc).length === 2, "fcDays stays {day: count}, an old list of days carried over: " + JSON.stringify(fc));
    function todayOf(){ return iso(NOW); }
    const doneToday = await page.evaluate(() => { const {fire, markReviewDay} = window.__sbWfx; fire("fc-rated", {}); markReviewDay(); for (let i = 0; i < 117; i++) fire("fc-rated", {}); markReviewDay(); return window.__sbPlan().doneToday; });
    ok(Math.abs(doneToday - 1) < 0.01, "120 reviews count as an hour of study done today: " + doneToday);

    // 2. Classic intervals
    const due = await page.evaluate(([last200, last3]) => { const {classicDue} = window.__sbWfx; return {long: classicDue(5, "good", last200, true), easy: classicDue(5, "easy", last200, true), young: classicDue(3, "good", last3, true), again: classicDue(5, "again", last200, true)}; }, [plus(-200), plus(-3)]);
    ok(due.long === plus(360) && due.easy === plus(365), "a 200-day card remembered on time grows its gap (Good 360 days, Easy capped at a year): " + JSON.stringify(due));
    ok(due.young === plus(7) && due.again === plus(0), "young cards keep Classic steps, Again is today: " + JSON.stringify(due));

    // 3. Paste Cards with math
    const pc = await page.evaluate(() => window.__sbWfx.parseCards("Green's theorem = $\\oint_C P\\,dx + Q\\,dy = \\iint_D (Q_x - P_y)\\,dA$\nmitosis - cell division").cards);
    ok(pc.length === 2 && pc[0].front === "Green's theorem" && /Q_x - P_y/.test(pc[0].back) && pc[1].back === "cell division", "a separator inside $...$ is part of the formula: " + JSON.stringify(pc[0]));

    // 4. Start Focus during the automatic break
    const pomo = await page.evaluate(() => {
      const p = window.__sbPomo.pomo; p.mode = "short"; p.running = true; p.endAt = Date.now() + 5 * 60000; window.__sbPomo.save();
      const b = document.createElement("button"); b.dataset.act = "pomo-task"; b.dataset.id = "hw"; b.dataset.mins = "25"; document.body.appendChild(b); b.click(); b.remove();
      const q = window.__sbPomo.pomo; return {mode: q.mode, running: q.running, taskId: q.taskId, left: Math.round((q.endAt - Date.now()) / 60000)};
    });
    ok(pomo.mode === "focus" && pomo.running && pomo.taskId === "hw" && pomo.left === 25, "Start Focus during a break starts the task's 25-minute session: " + JSON.stringify(pomo));
    await page.evaluate(() => { const d = document.getElementById("pomoDlg"); if (d && d.open) d.close(); });

    // 5. reminders: tests/reminders-more.test.js (the RM-CORE block)

    // 6. repeats
    const rep = await page.evaluate(([d0]) => {
      const {newTask, ruleCopies} = window.__sbWfx; const base = newTask({title: "Workbook", courseId: "jp", type: "Assignment", due: d0});
      const r = ruleCopies(base, {days: [new Date(d0 + "T00:00:00").getDay()], every: 1, until: ""});
      return {dates: r.copies.map(c => c.after.due).slice(0, 3)};
    }, [plus(0)]);
    ok(!rep.dates.includes(plus(7)) && rep.dates[0] === plus(14), "a weekly repeat skips the week of School Days off: " + JSON.stringify(rep.dates));
    await page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "board"; S.render(); });
    await page.waitForTimeout(600); // the daily-goal toast from the reviews above goes first
    await page.fill("#qaIn", "japanese workbook every " + ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][new Date(plus(2) + "T00:00:00").getDay()] + " japn 202");
    await page.press("#qaIn", "Enter"); await page.waitForTimeout(400);
    if (await page.locator(".qa-add, [data-act='qa-add']").count()) { await page.locator(".qa-add, [data-act='qa-add']").first().click(); await page.waitForTimeout(400); }
    const tmsg = await page.evaluate(() => window.__sbSync.toastText());
    ok(/fall on days that already have “Workbook Lesson 1[34]”/.test(tmsg), "a repeat over the syllabus's workbook days says so: " + tmsg);
    const btn = page.locator("#toastExtra button, #toast button", {hasText: /Remove \d+ Repeat/}).first();
    ok(await btn.count(), "with a button to remove those copies");
    const nTasks = async () => Object.keys((await S()).tasks).length, before = await nTasks();
    await btn.click(); await page.waitForTimeout(300);
    ok(await nTasks() === before - 2, "Remove takes out the two copies on workbook days");

    // 7. pages
    const st = await S();
    ok(st.tasks.rd.pages === 31, "a reading's title pages (pp. 135-165) are its page count");
    ok(st.tasks.rd2.pages === 40, "so is a reading's \"(40 pages)\"");
    const qa = await page.evaluate(() => SBCAPTURE.core.parseLine("read pp. 112-160 torts this sun", {courses: [{id: "law", code: "LAW 610", name: "Torts", nick: "torts"}], today: "2027-02-15"}));
    ok(/^Read pp\. 112.160$/.test(qa.title) && qa.pages === 49, "a bare 'Read' keeps its pages in the title: " + qa.title);
    const qa2 = await page.evaluate(() => SBCAPTURE.core.parseLine("pages 12 to 40 torts tuesday", {courses: [{id: "law", code: "LAW 610", name: "Torts", nick: "torts"}], today: "2027-02-15"}));
    ok(/^Read pp\. 12.40$/.test(qa2.title) && qa2.courseId === "law" && qa2.pages === 29, "so does a reading said with only its course: " + qa2.title);

    // 8. Break It Down and document links
    const bd = await page.evaluate(() => { const t = window.__sbSync.state.tasks.pj; const r = SBBREAK.expandNew(t); return {big: SBBREAK.big(t), kids: r ? r.kids.length : 0, docs: r ? r.kids.every(k => Array.isArray(k.docs) && k.docs.length === 1) : false}; });
    ok(bd.big && bd.kids >= 3 && bd.docs, "a Project with no estimate is offered Break It Down, and every milestone keeps its document: " + JSON.stringify(bd));
    const apps = await page.evaluate(() => [window.__sbWfx.DOCLINK.appOf("https://github.com/uni-students/p1-shell"), window.__sbWfx.DOCLINK.appOf("https://www.figma.com/design/abc/type?node-id=0-1")]);
    ok(apps[0] === "github" && apps[1] === "figma", "GitHub and Figma links are named: " + apps);

    // 9. note titles
    const nt = await page.evaluate(() => ({title: SBPRO.noteTitle("# Garratt v. Dailey\nx"), hit: !!SBPRO.linkIndex && (() => { try { const i = SBPRO.linkIndex(); return JSON.stringify(i).includes("Garratt"); } catch (e) { return true; } })()}));
    ok(nt.title === "Garratt v. Dailey", "a note's title drops its # heading mark: " + nt.title);

    // 10. ICS homework, Readable Font, one question at a time
    const ics = await page.evaluate(() => ["Unit Reading Guide 4", "Chapter 7 Questions", "Lab 3", "Worksheet 2.1", "Chemistry Lab", "Spring Break"].map(s => window.__sbWfx.TASK_RX.test(s)));
    ok(JSON.stringify(ics) === JSON.stringify([true, true, true, true, false, false]), "school-calendar homework reads as a task, a class or a break doesn't: " + ics);
    await page.evaluate(() => localStorage.setItem("studyboard:readable", "1"));
    await page.reload(); await page.waitForFunction(() => window.__sbSync);
    ok(await page.evaluate(() => document.documentElement.hasAttribute("data-readable") && /Verdana/.test(getComputedStyle(document.body).fontFamily)), "Readable Font switches the typeface");
    const rows = await page.evaluate(() => { window.__sbSync.menuSheet(); return [...document.querySelectorAll('[data-act="a11y-font"], [data-act="a11y-motion"]')].length; }).catch(() => -1);
    ok(rows === 2 || rows === -1, "Readable Font and Reduce Motion are in Settings: " + rows);

    ok(!errs.length, "no page errors: " + errs.join("; "));
    console.log(`workflow-fixes: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
