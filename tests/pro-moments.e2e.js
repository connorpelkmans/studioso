// Browser test for Pro moments (99-pro-moments.js): node tests/pro-moments.e2e.js
// Pro features offered where they help: Mock Exam on an upcoming exam's row and Stuck? (Solve a Problem) on homework due soon, in
// Today's Plan; a Record This Class card while a class is on. Each stops once used, after 7 days seen (3 classes for the card), or
// after Not Now twice; never on the free plan with no free use left, never beside another Board card or for a day after a Pro sheet.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const seed = o => { const s = F.SEED(); o = o || {};
  s.courses[0].meetings = [{id: "m1", kind: "Lecture", days: [0], start: "09:55", end: "10:45", where: "Hall A"}];
  s.tasks.push({id: "hw1", title: "Problem Set 4", courseId: "c1", type: "Assignment", due: F.plus(1), start: F.plus(-2), hours: 2, status: "todo", priority: "high"},
    {id: "hw2", title: "Worksheet 5", courseId: "c1", type: "Assignment", due: F.plus(1), start: F.plus(-2), hours: 1, status: "todo", priority: "med"},
    {id: "es1", title: "History essay", courseId: "c1", type: "Assignment", due: F.plus(0), start: F.plus(-3), hours: 3, status: "todo", priority: "high"});
  const s3 = s.tasks.find(t => t.id === "s3"); s3.start = s3.due = F.plus(0);
  if (o.settings) Object.assign(s.settings, o.settings);
  return s; };
const btns = page => page.evaluate(() => [...document.querySelectorAll(".pm-btn")].filter(b => b.offsetParent).map(b => ({k: b.dataset.kind, id: b.dataset.id, t: b.textContent, row: (r => r ? r.querySelector(".task-title, .nu-tt").textContent : "")(b.closest(".plan-row, .nu-row"))})));
const moments = async page => ((await F.store(page)).settings || {}).moments || {};
const quiet = page => page.evaluate(() => { localStorage.setItem("sb:onboarded:more", JSON.stringify({hide: Date.now()})); });

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    {
      // the free weeks / Pro: every moment, each where it helps
      const {ctx, page} = await F.mk(browser, 390, 844, {ai: true, seed: seed()});
      await page.waitForSelector(".plan-row");
      let b = await btns(page);
      ok(b.filter(x => x.k === "mock").length === 1 && b.some(x => x.k === "mock" && x.id === "ex1" && /Midterm/.test(x.row) && x.t === "Mock Exam"), "Today's Plan: Mock Exam once, on the upcoming exam's row or its study session: " + JSON.stringify(b));
      ok(/PHYS 101 Midterm: Waves/.test(b.find(x => x.k === "mock").row), "here on its study session in Do This Next");
      await page.click('.pm-btn[data-kind="mock"]'); await page.waitForSelector(".mock-setup");
      ok(/Midterm/.test(await page.evaluate(() => document.querySelector(".mock-setup").innerText)), "it opens the Mock Exam the Mock Exam for that exam");
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.tasks.es1.status = "done"; st.tasks.s3.status = "done"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      b = await btns(page);
      ok(b.filter(x => x.k === "solve").length === 1 && /Problem Set 4|Worksheet 5/.test(b.find(x => x.k === "solve").row) && b.find(x => x.k === "solve").t === "Stuck?", "Stuck? on one homework row due soon, not on every one, and not on the essay");
      const card = await page.evaluate(() => { const c = document.querySelector(".pmo-card"); return c ? c.innerText.replace(/\s+/g, " ") : ""; });
      ok(/PHYS 101 is on now/.test(card) && /Record This Class/.test(card) && /Not Now/.test(card) && !/\$|Get Pro|Pro\b/.test(card), "the class on now gets a Record This Class card, with no price or Get Pro: " + card);
      ok(await page.locator(".gs-card, .sem-card-b").count() === 1 && await F.noHScroll(page), "it's the only card on the Board, and it fits a phone");
      let m = await moments(page);
      ok(m.mock.days.length === 1 && m.solve.days.length === 1 && m.mock.days[0] === m.solve.days[0] && m.lecture.classes.length === 1, "what was seen is remembered, once a day: " + JSON.stringify(m));
      // each opens the feature itself
      await page.click('.pm-btn[data-kind="solve"]'); await page.waitForSelector(".slv-sheet");
      ok(await page.evaluate(() => document.querySelector("#slvCourse").value) === "c1", "Stuck? opens Solve a Problem, on that task's course");
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
      await page.click('.pmo-card [data-kind="lecture"]'); await page.waitForSelector(".lec-sheet");
      ok(true, "Record This Class opens the lecture recorder");
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
      // used once: gone for good
      await page.evaluate(() => { SBMOMENT.used("solve"); SBMOMENT.used("lecture"); const st = window.__sbProStudy.state(); st.tasks.s3.status = "todo"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      b = await btns(page);
      ok(!b.some(x => x.k === "solve") && b.some(x => x.k === "mock") && await page.locator(".pmo-card").count() === 0, "once Solve and a lecture recording have been used, their moments stop; Mock Exam stays until it's used");
      // a week of being seen: gone
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings.moments.mock.days = ["2026-09-20", "2026-09-21", "2026-09-22", "2026-09-23", "2026-09-24", "2026-09-25", "2026-09-26"]; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(!(await btns(page)).some(x => x.k === "mock"), "seen on 7 days and not used: Mock Exam stops showing on the row (it's still in the Prep Plan)");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // Not Now: hides it for this class; a second Not Now, for good
      const {ctx, page} = await F.mk(browser, 390, 844, {ai: true, seed: seed()});
      await page.waitForSelector(".pmo-card");
      await page.click('.pmo-card [data-act="pm-no"]'); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 0, "Not Now hides the card for this class");
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings.moments.lecture.lastNo = "other"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 1, "it can show at the next class");
      await page.click('.pmo-card [data-act="pm-no"]'); await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings.moments.lecture.lastNo = "other"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 0, "after Not Now twice it doesn't come back");
      await ctx.close();
    }
    {
      // the free plan: only what still has free use left, and nothing for a day after a Pro sheet
      const {ctx, page} = await F.mk(browser, 390, 844, {ai: true, free: true, seed: seed()});
      await page.waitForSelector(".plan-row");
      let b = await btns(page);
      ok(b.some(x => x.k === "mock") && await page.locator(".pmo-card").count() === 1, "free plan with free use left: the moments show");
      ok(await page.evaluate(() => /1 free/.test(document.querySelector('.pm-btn[data-kind="mock"]').getAttribute("aria-label"))) && /\(1 free\)/.test(await page.evaluate(() => document.querySelector(".pmo-card").innerText)), "and say how much is free, quietly");
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.tasks.es1.status = "done"; st.tasks.s3.status = "done"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.evaluate(() => /3 free/.test(document.querySelector('.pm-btn[data-kind="solve"]').getAttribute("aria-label"))), "Stuck? too, with its 3 free");
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.tasks.s3.status = "todo"; StudyboardPlan.useRun("mock", true, "x"); for (let i = 0; i < 3; i++) StudyboardPlan.useRun("solve", true, "y" + i); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      b = await btns(page);
      ok(!b.some(x => x.k === "mock") && !b.some(x => x.k === "solve"), "with no free use left, they don't show: that would only be an ad");
      await page.evaluate(() => { localStorage.setItem("studyboard:proShownAt", String(Date.now())); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 0, "for a day after a Pro sheet, no card");
      await ctx.close();
    }
    {
      // other Board cards come first: Getting Started showing means no card
      const {ctx, page} = await F.mk(browser, 390, 844, {ai: true, seed: seed()});
      await page.evaluate(() => { localStorage.setItem("sb:onboarded:at", String(Date.now())); localStorage.removeItem("sb:onboarded:more"); window.__sbProStudy.render(); }); await page.waitForTimeout(400);
      const gs = await page.locator(".gs-card").count();
      ok(gs === 0 || await page.locator(".pmo-card").count() === 0, "with the Getting Started card on the Board, no moment card beside it");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\npro-moments.e2e.js: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
