// Browser test for Pro moments (99-pro-moments.js): node tests/pro-moments.e2e.js
// Pro features offered where they help: Mock Exam on an upcoming exam's study session and Stuck? (Solve a Problem) on homework due
// soon, in Today's Plan; Record on a class's tile in today's timeline, or a Record This Class card where that isn't showing. Each stops once used, after 7 days seen (3 classes for the card), or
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
      const tile = await page.evaluate(() => { const b = document.querySelector(".dtl-c.ev .dtl-act"); return b ? {t: b.textContent, card: b.closest(".dtl-c").innerText.replace(/\s+/g, " "), now: b.closest(".dtl-c").classList.contains("now")} : null; });
      ok(tile && tile.t === "Record" && /PHYS 101/.test(tile.card) && tile.now, "on a phone, the class on now has Record on its own tile in today's timeline: " + JSON.stringify(tile));
      ok(await page.locator(".pmo-card").count() === 0 && await F.noHScroll(page), "so there's no card as well, and it fits a phone");
      let m = await moments(page);
      ok(m.mock.days.length === 1 && m.solve.days.length === 1 && m.mock.days[0] === m.solve.days[0], "what was seen is remembered, once a day: " + JSON.stringify(m));
      // each opens the feature itself
      await page.click('.pm-btn[data-kind="solve"]'); await page.waitForSelector(".slv-sheet");
      ok(await page.evaluate(() => document.querySelector("#slvCourse").value) === "c1", "Stuck? opens Solve a Problem, on that task's course");
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
      await page.click('.dtl-act[data-kind="lecture"]'); await page.waitForSelector(".lec-sheet");
      ok(true, "Record opens the lecture recorder");
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
      // while it records, the tile says so; once there's a recording, it opens the class
      await page.evaluate(() => { window.__live = SBLEC.live; SBLEC.live = () => ({cid: "c1", t0: Date.now() - 12 * 60000}); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.evaluate(() => document.querySelector(".dtl-act").textContent) === "Rec · 12m", "while it records: Rec · 12m on the tile");
      await page.evaluate(() => { SBLEC.live = window.__live; const s = JSON.parse(localStorage.getItem("coursework:v2")); s.files = [{id: "lf1", name: "PHYS 101 Lecture", courseId: "c1", folderId: "lectures", kind: "file", created: Date.now(), updated: Date.now(), desc: "Recorded"}]; localStorage.setItem("coursework:v2", JSON.stringify(s)); });
      await page.reload(); await page.waitForSelector(".dtl-act", {state: "attached"}); await page.waitForTimeout(800);
      ok(await page.evaluate(() => document.querySelector(".dtl-act").textContent) === "✓ Transcript", "with a recording: ✓ Transcript");
      ok(await page.evaluate(() => { const b = document.querySelector(".dtl-act"), t = b.closest(".dtl-c"); return b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= t.getBoundingClientRect().right; }), "the button fits inside its tile");
      await page.click(".dtl-act.rec-done"); await page.waitForSelector(".cls-sheet");
      ok(/PHYS 101 Lecture/.test(await page.evaluate(() => document.querySelector(".cls-sheet").innerText)), "which opens the class with its recording");
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
      // used once: gone for good
      await page.evaluate(() => { SBMOMENT.used("solve"); const st = window.__sbProStudy.state(); st.tasks.s3.status = "todo"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      b = await btns(page);
      ok(!b.some(x => x.k === "solve") && b.some(x => x.k === "mock"), "once Solve has been used, its moment stops; Mock Exam stays until it's used");
      // a week of being seen: gone
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings.moments.mock.days = ["2026-09-20", "2026-09-21", "2026-09-22", "2026-09-23", "2026-09-24", "2026-09-25", "2026-09-26"]; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(!(await btns(page)).some(x => x.k === "mock"), "seen on 7 days and not used: Mock Exam stops showing on the row (it's still in the Prep Plan)");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // where the timeline isn't showing (the Task Board view): the card. Not Now hides it for this class; a second, for good
      const {ctx, page} = await F.mk(browser, 1280, 860, {ai: true, seed: seed()});
      ok(await page.locator(".dtl-act.rec").count() === 1 && await page.locator(".pmo-card").count() === 0, "a wide screen shows today's timeline too, with Record on the class's tile, and no card");
      await page.click('[data-act="bview"][data-id="board"]'); await page.waitForSelector(".pmo-card");
      const card = await page.evaluate(() => document.querySelector(".pmo-card").innerText.replace(/\s+/g, " "));
      ok(/PHYS 101 is on now/.test(card) && /Record This Class/.test(card) && /Not Now/.test(card) && !/\$|Get Pro|Pro\b/.test(card), "the class on now gets a Record This Class card, with no price or Get Pro: " + card);
      ok(await page.locator(".gs-card, .sem-card-b").count() === 1, "it's the only card on the Board");
      ok((((await F.store(page)).settings.moments || {}).lecture || {}).classes.length === 1, "the class it showed for is remembered");
      await page.click('.pmo-card [data-act="pm-no"]'); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 0, "Not Now hides the card for this class");
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings.moments.lecture.lastNo = "other"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 1, "it can show at the next class");
      await page.click('.pmo-card [data-act="pm-no"]'); await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings.moments.lecture.lastNo = "other"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 0, "after Not Now twice it doesn't come back");
      await ctx.close();
    }
    {
      // the free plan, Task Board view: no card for a day after a Pro sheet
      const {ctx, page} = await F.mk(browser, 1280, 860, {ai: true, free: true, seed: seed()});
      await page.click('[data-act="bview"][data-id="board"]'); await page.waitForSelector(".pmo-card");
      ok(/1 free · next one \w{3}, \w{3} \d{1,2}/.test(await page.evaluate(() => document.querySelector(".pmo-card").innerText.replace(/\u00a0/g, " "))), "free plan: the card mentions the 1 free lecture, and when the next one comes");
      await page.evaluate(() => { localStorage.setItem("studyboard:proShownAt", String(Date.now())); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 0, "for a day after a Pro sheet, no card");
      await ctx.close();
    }
    {
      // the free plan: only what still has free use left, and nothing for a day after a Pro sheet
      const {ctx, page} = await F.mk(browser, 390, 844, {ai: true, free: true, seed: seed()});
      await page.waitForSelector(".plan-row");
      let b = await btns(page);
      ok(b.some(x => x.k === "mock") && await page.locator(".dtl-act.rec").count() === 1, "free plan with free use left: the moments show");
      ok(await page.evaluate(() => /1 free/.test(document.querySelector('.pm-btn[data-kind="mock"]').getAttribute("aria-label"))) && /1 free/.test(await page.evaluate(() => document.querySelector(".dtl-act.rec").getAttribute("aria-label"))), "and say how much is free, quietly");
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.tasks.es1.status = "done"; st.tasks.s3.status = "done"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.evaluate(() => /2 free/.test(document.querySelector('.pm-btn[data-kind="solve"]').getAttribute("aria-label"))), "Stuck? too, with its 2 free");
      await page.evaluate(async () => { const st = window.__sbProStudy.state(); st.tasks.s3.status = "todo"; await StudyboardPlan.takeRun("mock", "x", {quiet: true}); for (let i = 0; i < 3; i++) await StudyboardPlan.takeRun("solve", "y" + i, {quiet: true}); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      b = await btns(page);
      ok(!b.some(x => x.k === "mock") && !b.some(x => x.k === "solve"), "with no free use left, they don't show: that would only be an ad");
      await page.evaluate(async () => { await StudyboardPlan.takeRun("lecture", "z", {quiet: true}); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".dtl-act").count() === 0, "nor Record, with no free lecture left");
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
