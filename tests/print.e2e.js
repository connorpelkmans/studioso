// node tests/print.e2e.js
// Print in context: the Print button on Schedule, Due Dates, Grades and a Prep Plan (free users too, with what's left), the Prep Plan
// printout (its own layout and exam preselected, finished sessions and topics ticked, no exam name repeated on every line), the exam
// picker naming the course, Save as PDF beside Print, a preview as large as the sheet allows, and the Progress Report's summary row.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

const seed = () => { const s = F.SEED();
  s.tasks.find(t => t.id === "s1").status = "done";
  s.tasks.find(t => t.id === "ex1").prep.topics[0].done = true;
  s.courses.push({id: "c2", name: "Calculus II", code: "MATH 1220", color: "#E0663B"});
  s.tasks.push({id: "g1", title: "Quiz 1", courseId: "c1", type: "Quiz", due: F.plus(-10), status: "done", weight: 10, mark: {got: 82, outOf: 100}});
  s.tasks.push({id: "g2", title: "Lab 1", courseId: "c1", type: "Assignment", due: F.plus(-5), status: "done", weight: 15, mark: {got: 91, outOf: 100}});
  s.tasks.push({id: "g3", title: "Problem Set 2", courseId: "c2", type: "Assignment", due: F.plus(-3), status: "done", weight: 20, mark: {got: 74, outOf: 100}});
  s.tasks.push({id: "w1", title: "Read chapter 4", courseId: "c2", type: "Reading", due: F.plus(1), status: "done"});
  s.tasks.push({id: "w2", title: "Problem Set 3", courseId: "c2", type: "Assignment", due: F.plus(2), status: "todo", weight: 20});
  s.tasks.push({id: "w3", title: "MATH 1220: Series review", courseId: "c2", type: "Study", due: F.plus(1), start: F.plus(1), hours: 0.75, status: "todo", pins: [{date: F.plus(1), s: 960, e: 1005}]});
  return s; };
const go = async (page, t) => {
  if (t !== "grades") { await F.act(page, "plan-view", t); await page.waitForTimeout(350); return; }
  await page.evaluate(() => { const b = document.querySelector('nav.tabs [data-tab="courses"]'); if (b) b.click(); }); await page.waitForTimeout(250);
  await page.evaluate(() => { const b = document.querySelector('[data-act="cf-view"][data-id="grades"]'); if (b) b.click(); }); await page.waitForTimeout(350);
};
const tabPrint = page => page.evaluate(() => [...document.querySelectorAll('#view [data-act="pro-pr-open"]')].map(b => ({id: b.dataset.id, text: (c => (c.querySelectorAll(".pr-ft-s").forEach(x => x.remove()), c.textContent))(b.cloneNode(true)).replace(/\s+/g, " ").trim(), badge: !!b.querySelector(".pro-badge")})));

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    /* Pro, desktop */
    {
      const {ctx, page} = await F.mk(browser, 1280, 900, {seed: seed()});
      for (const [t, kind] of [["schedule", "week"], ["timeline", "term"], ["grades", "grades"]]) {
        await go(page, t); const b = await tabPrint(page);
        ok(b.length === 1 && b[0].id === kind && b[0].text === "Print", `Pro: ${t} has one Print button for its own layout: ` + JSON.stringify(b));
      }
      await page.click('#view [data-act="pro-pr-open"]'); await page.waitForSelector("#dlg .pr-prev .pp-page");
      ok(await page.evaluate(() => document.querySelector("#dlg .pr-kind.on b").textContent) === "Progress Report", "Grades' Print opens on the Progress Report");
      const rep = await page.evaluate(() => ({h1: document.querySelector("#dlg .pr-prev h1").textContent, sum: [...document.querySelectorAll("#dlg .pr-prev .pp-gsum > div")].map(d => d.textContent)}));
      ok(rep.h1 === "Progress Report" && rep.sum.some(x => /Term average\s*80\.7%/.test(x)) && rep.sum.some(x => /Term GPA/.test(x)), "it's titled Progress Report, with a summary row (term average from the marks, GPA): " + JSON.stringify(rep));
      const fit = await page.evaluate(() => { const p = document.querySelector("#dlg .pr-prev").getBoundingClientRect(), s = document.querySelector("#dlg .pr-scale").getBoundingClientRect(); return {pw: p.width, sw: s.width, sh: s.height, dlg: document.querySelector("#dlg").getBoundingClientRect().width}; });
      ok(fit.dlg > 800 && fit.sw > 480 && fit.sw <= fit.pw, "a larger preview: a wide sheet with the page beside the choices: " + JSON.stringify(fit));
      ok(await page.evaluate(() => [...document.querySelectorAll("#dlg .sheet-foot .btn")].map(b => b.textContent).join("|")) === "Save as PDF|Print", "Save as PDF sits beside Print (Print is the primary)");
      await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
      await page.click('#dlg [data-act="pro-pr-save"]'); await page.waitForTimeout(400);
      ok(await page.evaluate(() => window.__printed) === 1 && /Save as PDF/.test(await page.textContent("#toastMsg")) && await page.locator("#sbPrint .pp-gsum").count() === 1, "Save as PDF prints the report and says to choose Save as PDF");
      await page.evaluate(() => document.body.classList.remove("sb-printing"));

      // the Prep Plan's own Print button
      await F.act(page, "prep-plan", "ex1"); await page.waitForSelector("#dlg .pp-sec-print");
      ok(await page.evaluate(() => { const b = document.querySelector('#dlg .pp-sec-print [data-act="pro-pr-open"]'); return !!b && b.dataset.id === "prep" && b.dataset.exam === "ex1" && b.textContent.trim() === "Print"; }), "the Prep Plan has a Print button at its sessions");
      await page.click('#dlg .pp-sec-print [data-act="pro-pr-open"]'); await page.waitForSelector("#dlg .pr-prev .pp-plan");
      const pp = await page.evaluate(() => ({kind: document.querySelector("#dlg .pr-kind.on b").textContent, exam: document.querySelector("#dlg [data-pr-exam] option:checked").textContent,
        lines: [...document.querySelectorAll("#dlg .pr-prev .pp-pd .pp-tk")].map(x => ({done: x.classList.contains("is-done"), tick: !!x.querySelector(".pp-cb.on"), text: x.textContent.trim()})),
        topics: [...document.querySelectorAll("#dlg .pr-prev .pp-box .pp-tk")].map(x => ({tick: !!x.querySelector(".pp-cb.on"), text: x.textContent.trim()}))}));
      ok(pp.kind === "Exam Prep Plan", "it opens on the Exam Prep Plan layout");
      ok(pp.exam === "Midterm · PHYS 101 · Oct 14", "the exam picker names the course: " + pp.exam);
      ok(pp.lines.length === 3 && pp.lines.every(l => !/Midterm/.test(l.text)) && /^✓\s*Kinematics \(teach-back\)/.test(pp.lines[0].text), "each session line says only what to do, not the exam's name again: " + JSON.stringify(pp.lines.map(l => l.text)));
      ok(pp.lines[0].tick && pp.lines[0].done && !pp.lines[1].tick && !pp.lines[2].tick, "the finished session prints ticked, the others empty");
      ok(pp.topics.length === 3 && pp.topics[0].tick && !pp.topics[1].tick, "a finished topic prints ticked too");
      // the week agenda ticks finished tasks
      await page.click('#dlg [data-act="pro-pr-kind"][data-id="week"]'); await page.waitForTimeout(250);
      await page.selectOption("#dlg [data-pr-week]", {index: 1}); await page.waitForTimeout(250);   // next week: the seed's tasks
      ok(await page.evaluate(() => { const r = [...document.querySelectorAll("#dlg .pr-prev .pp-day .pp-tk")]; const a = r.find(x => /Read chapter 4/.test(x.textContent)), b = r.find(x => /Problem Set 3/.test(x.textContent)); return !!a && !!a.querySelector(".pp-cb.on") && !!b && !b.querySelector(".pp-cb.on"); }), "the week agenda ticks a finished task and leaves an open one empty");
      const wk = await page.evaluate(() => [...document.querySelectorAll("#dlg .pr-prev .pp-day .pp-tk")].map(x => x.textContent.trim()));
      ok(wk.some(x => /^MATH 1220: Series review 4:00/.test(x)) && wk.some(x => /^Problem Set 3 MATH 1220$/.test(x)), "a study session prints the time it's booked for, and a title that already says its course doesn't say it twice: " + JSON.stringify(wk));
      ok(page.errs.length === 0, "no errors (Pro): " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Pro, a term that began more than six months ago (a year-long course, or no Start a New Term since January): the Term Calendar's six pages reach this month and what's still due */
    {
      const s = seed(); s.settings.scrap = {v: 1, cur: {id: "p1", n: "Year", s: "2026-01-12", g: {}, p: {}, d: [], pp: "cream"}, past: []};
      const {ctx, page} = await F.mk(browser, 1280, 900, {seed: s});
      await F.act(page, "pro-pr-open", "term"); await page.waitForSelector("#dlg .pr-prev .pp-cal");
      const cal = await page.evaluate(() => ({months: [...document.querySelectorAll("#dlg .pr-prev .pp-page h1")].map(x => x.textContent), items: [...document.querySelectorAll("#dlg .pr-prev .pp-ci")].map(x => x.textContent)}));
      ok(cal.months.includes("October 2026") && cal.months.length === 6 && !cal.months.includes("January 2026"), "a term past its sixth month: the Term Calendar's six pages reach this month, not only the six months gone by: " + cal.months.join(", "));
      ok(cal.items.includes("Problem Set 3"), "and the work still to come is on it: " + cal.items.join(", "));
      ok(page.errs.length === 0, "no errors (long term): " + page.errs.join(" | "));
      await ctx.close();
    }
    /* Free, phone */
    {
      const {ctx, page} = await F.mk(browser, 390, 844, {seed: seed(), free: true});
      for (const [t, kind] of [["schedule", "week"], ["timeline", "term"], ["grades", "grades"]]) {
        await go(page, t); const b = await tabPrint(page);
        ok(b.length === 1 && b[0].id === kind && b[0].text === "Print 1 Free This Term", `free: ${t} shows Print with "1 Free This Term": ` + JSON.stringify(b));
      }
      ok(await F.noHScroll(page), "390px: Grades with Print doesn't scroll sideways");
      await F.act(page, "prep-plan", "ex1"); await page.waitForSelector("#dlg .pp-sec-print");
      ok(/^Print\s*1 Free This Term$/.test((await page.$eval('#dlg .pp-sec-print [data-act="pro-pr-open"]', b => (c => (c.querySelectorAll(".pr-ft-s").forEach(x => x.remove()), c.textContent))(b.cloneNode(true)))).trim()), "free: the Prep Plan's Print says what's left");
      await page.click('#dlg .pp-sec-print [data-act="pro-pr-open"]'); await page.waitForSelector("#dlg .pr-prev .pp-plan");
      ok(/1 free print left this term/.test(await page.textContent("#dlg .pr-free")), "free: the sheet says one print is left");
      await page.waitForTimeout(600);   // the sheet slides up
      const ph = await page.evaluate(() => { const p = document.querySelector("#dlg .pr-prev").getBoundingClientRect(), s = document.querySelector("#dlg .pr-scale").getBoundingClientRect(), f = [...document.querySelectorAll("#dlg .sheet-foot .btn")].map(b => b.getBoundingClientRect()); return {sw: s.width, pw: p.width, foot: f.every(r => r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight), f: f.map(r => [r.left, r.right, r.bottom])}; });
      ok(ph.sw >= 300 && ph.sw <= ph.pw && ph.foot, "390px: the page fills the preview's width, and Save as PDF and Print are on screen: " + JSON.stringify(ph));
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "390px: the Print sheet doesn't scroll sideways");
      await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
      await page.click('#dlg [data-act="pro-pr-go"]'); await page.waitForTimeout(900);
      ok(await page.evaluate(() => window.__printed) === 1, "free: Print prints with the free one");
      await page.evaluate(() => document.body.classList.remove("sb-printing"));
      await go(page, "grades");
      const spent = await tabPrint(page);
      ok(spent.length === 1 && spent[0].badge && !/free/i.test(spent[0].text), "free, spent: Grades' Print stays, tagged PRO: " + JSON.stringify(spent));
      ok(page.errs.length === 0, "no errors (free): " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\nprint e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
