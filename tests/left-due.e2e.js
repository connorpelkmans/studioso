// From the semester simulation: a student who tracks only some of their time finished most of a 30% project, but the app
// still thought 8 of its 10 hours were left, so once it was overdue Do This Next gave the evening to something else. The
// app now asks "How much is left?" when big work is due by tomorrow or overdue, however little time is tracked, once a day.
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2027, 3, 8, 21, 0, 0), DAY = 864e5;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = k => iso(new Date(NOW.getTime() + k * DAY));
const seed = tasks => ({v: 2, updated: 1, notes: [], decks: [], files: [], events: [],
  courses: [{id: "gov", name: "Government", code: "GOV", color: "#3B6FE0"}, {id: "eng", name: "English", code: "ENGL 102", color: "#E0563B"}],
  tasks, settings: {capacity: 15, dailyHours: 2.5}});
const CIVIC = {id: "civic", title: "Civic Action Project", courseId: "gov", type: "Project", due: plus(-2), time: "12:30", hours: 10, weight: 30, late: "penalty", latePen: 10, status: "todo", focusMin: 120};
const PRES = {id: "pres", title: "Multimodal Presentation", courseId: "eng", type: "Project", due: plus(6), time: "17:30", hours: 6, weight: 20, late: "none", status: "todo"};
async function open(browser, s, time){
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}});
  await ctx.clock.install({time: time || NOW});
  await ctx.addInitScript(seed => { window.__SB_TEST = true; try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(seed)); } catch (e) {} }, s);
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(FILE);
  await page.waitForFunction(() => window.__sbSync && window.__sbPlan && window.__sbAcc);
  await page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "board"; S.ui.bview = "plan"; S.render(); }); await page.waitForTimeout(400);
  return {ctx, page, errs};
}
const chip = page => page.evaluate(() => { const c = window.__sbAcc.chip(); return c ? {kind: c.kind, id: c.id} : null; });
const R = (page, id) => page.evaluate(id => { const x = window.__sbPlan().ranked.find(y => y.id === id); return x ? x.R : null; }, id);
(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // 1. overdue 10h project with 2h tracked: asked on opening Today's Plan
    let {ctx, page, errs} = await open(browser, seed([CIVIC, PRES]));
    ok((await R(page, "civic")) >= 6, "the plan thinks most of it is left: " + await R(page, "civic"));
    let c = await chip(page);
    ok(c && c.kind === "left" && c.id === "civic", "asked how much of the overdue project is left: " + JSON.stringify(c));
    ok(await page.locator('[data-act="acc-left"][data-v="almost"]').isVisible(), "with the quick answers showing");
    await page.click('[data-act="acc-left"][data-v="almost"]'); await page.waitForTimeout(300);
    const r = await R(page, "civic");
    ok(r > 0 && r <= 1.5, "Almost Done: little left, and the plan follows: " + r);
    const nx = await page.evaluate(() => window.__sbPlan().next);
    ok(nx && nx.id === "civic", "Do This Next finishes the overdue project: " + JSON.stringify(nx && nx.id));
    ok(r >= 0.5, "but with 2 hours tracked of a 10-hour project, Almost Done isn't 15 minutes: " + r);
    // a day later it's still open and the plan thinks it's nearly done: asked again
    await page.evaluate(() => { window.__sbAcc.leftScan(true); }); await page.waitForTimeout(100);
    ok(!(await chip(page)), "not asked again right after the answer");
    await page.clock.fastForward(DAY + 3600000); await page.evaluate(() => { const S = window.__sbSync; S.render(); window.__sbAcc.leftScan(true); }); await page.waitForTimeout(200);
    c = await chip(page);
    ok(c && c.kind === "left" && c.id === "civic", "still open a day later: asked again: " + JSON.stringify(c));
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    await ctx.close();

    // 2. dismissed: not asked again the same day, asked again the next
    ({ctx, page, errs} = await open(browser, seed([CIVIC, PRES])));
    ok((await chip(page) || {}).kind === "left", "asked");
    await page.click('[data-act="acc-dismiss"]'); await page.waitForTimeout(200);
    await page.evaluate(() => { window.__sbAcc.leftScan(true); }); await page.waitForTimeout(100);
    ok(!(await chip(page)), "not again the same day");
    await page.clock.fastForward(DAY); await page.evaluate(() => { window.__sbAcc.leftScan(true); }); await page.waitForTimeout(100);
    ok((await chip(page) || {}).id === "civic", "asked again the next day");
    await ctx.close();

    // 3. not asked: big work due in 6 days, small work, an exam
    ({ctx, page, errs} = await open(browser, seed([PRES, {id: "hw", title: "Reading Response 10", courseId: "eng", type: "Assignment", due: plus(0), time: "23:59", hours: 0.75, weight: 2, status: "todo"},
      {id: "ex", title: "Gov Unit Test", courseId: "gov", type: "Exam", due: plus(1), time: "10:00", weight: 15, remote: "no", remoteSrc: "user", status: "todo"}])));
    ok(!(await chip(page)), "nothing to ask about: " + JSON.stringify(await chip(page)));
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    await ctx.close();

    // 4. a class starting in 10 minutes, or on now: the question waits until it's over (it sat on the Lecture Capture button)
    const s4 = seed([CIVIC, PRES]); s4.courses[1].meetings = [{id: "m1", kind: "Lecture", days: [NOW.getDay()], start: "21:10", end: "22:00", where: ""}];
    ({ctx, page, errs} = await open(browser, s4));
    ok(!(await chip(page)), "10 minutes before a class: not asked");
    const later = async ms => { await page.clock.fastForward(ms); await page.evaluate(() => window.__sbSync.render()); await page.waitForTimeout(200); };
    await later(40 * 60000); ok(!(await chip(page)), "during the class: not asked");
    await later(25 * 60000); ok((await chip(page) || {}).id === "civic", "after it: asked");
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    await ctx.close();
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
