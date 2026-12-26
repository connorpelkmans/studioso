// Browser test for Pro moments (99-pro-moments.js): node tests/pro-moments.e2e.js
// Pro features offered where they help: Mock Exam on an upcoming exam's study session and Stuck? (Solve a Problem) on homework
// (its doorway, on every problem set or homework row, Pro-marked once the free ones are used), in Today's Plan. Capture This Class's doorway: a class card first in Today's Plan (phone and desktop, free too) from 10 minutes
// before a class until it ends, with Record This Class, Add Photos and Add Slides or Notes; Not Now hides it for that class only, and the
// class's tile in today's timeline has Record then. Mock Exam stops once used, after 7 days seen, or after Not Now twice; never
// beside another Board card or for a day after a Pro sheet. With the free use spent, Mock Exam stays, marked Pro (E1), and the class
// card is the paced class moment (Record With Pro).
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
      // Stuck? is the doorway of a problem set or homework: on each such row, not paced, and never on the essay
      const sv = b.filter(x => x.k === "solve");
      ok(sv.length >= 1 && sv.every(x => /Problem Set 4|Worksheet 5/.test(x.row) && x.t === "Stuck?") && !b.some(x => x.k === "solve" && /essay/i.test(x.row)), "Stuck? on the homework rows, and not on the essay: " + JSON.stringify(sv));
      const tile = await page.evaluate(() => { const b = document.querySelector(".dtl-c.ev .dtl-act"); return b ? {t: b.textContent, card: b.closest(".dtl-c").innerText.replace(/\s+/g, " "), now: b.closest(".dtl-c").classList.contains("now")} : null; });
      const pc = await page.evaluate(() => { const c = document.querySelector(".pmo-card"); return c ? {t: c.innerText.replace(/\s+/g, " "), prim: [...c.querySelectorAll(".pmo-rec")].map(b => b.textContent.trim()), solid: c.querySelectorAll(".btn.primary").length} : null; });
      ok(pc && !pc.solid && /PHYS 101 Lecture \d+ is on now/.test(pc.t) && /Add Photos/.test(pc.t) && /Add Slides or Notes/.test(pc.t) && /Midterm/.test(pc.t) && pc.prim.length === 1 && /Lecture Capture/.test(pc.prim[0]), "on a phone, the class on now gets a card in Today's Plan: one Record This Class (outlined: the solid button is Do This Next's), Add Photos, Add Slides or Notes, and the exam it counts toward: " + JSON.stringify(pc));
      ok(!tile && await F.noHScroll(page), "while the card shows, the class's tile has no second Record, and it fits a phone");
      await page.click('.pmo-card [data-act="pm-no"]'); await page.waitForTimeout(300);
      const tile2 = await page.evaluate(() => { const b = document.querySelector(".dtl-c.ev .dtl-act"); return b ? {t: b.textContent, card: b.closest(".dtl-c").innerText.replace(/\s+/g, " "), now: b.closest(".dtl-c").classList.contains("now")} : null; });
      ok(await page.locator(".pmo-card").count() === 0 && tile2 && tile2.t === "Record" && /PHYS 101/.test(tile2.card) && tile2.now, "Not Now hides the card for this class; the class's tile keeps Record: " + JSON.stringify(tile2));
      let m = await moments(page);
      ok(m.mock.days.length === 1 && !(m.solve && m.solve.days && m.solve.days.length), "what was seen is remembered, once a day (Mock Exam; Stuck? is a doorway, not paced): " + JSON.stringify(m));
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
      await page.evaluate(() => { SBLEC.live = window.__live; const s = JSON.parse(localStorage.getItem("coursework:v2")); s.files = [{id: "lf1", name: "PHYS 101 Lecture", courseId: "c1", folderId: "lectures", kind: "file", created: Date.now(), updated: Date.now(), desc: "Recorded"}]; localStorage.setItem("coursework:v2", JSON.stringify(s)); Storage.prototype.setItem = () => {}; /* the page being left can't save its own copy over it */ });
      // (after the reload the tile can still be the first one drawn for a moment; a fixed 800 ms wait wasn't always enough)
      await page.reload(); await page.waitForSelector(".dtl-act", {state: "attached"}); await page.waitForFunction(() => document.querySelector(".dtl-act.rec-done"), null, {timeout: 10000}).catch(() => {});
      ok(await page.evaluate(() => document.querySelector(".dtl-act").textContent) === "✓ Transcript", "with a recording: ✓ Transcript");
      ok(await page.evaluate(() => { const b = document.querySelector(".dtl-act"), t = b.closest(".dtl-c"); return b.scrollWidth <= b.clientWidth + 1 && b.getBoundingClientRect().right <= t.getBoundingClientRect().right; }), "the button fits inside its tile");
      await page.click(".dtl-act.rec-done"); await page.waitForSelector(".cls-sheet");
      ok(/PHYS 101 Lecture/.test(await page.evaluate(() => document.querySelector(".cls-sheet").innerText)), "which opens the class with its recording");
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
      // used once: gone for good
      await page.evaluate(() => { SBMOMENT.used("solve"); const st = window.__sbProStudy.state(); st.tasks.s3.status = "todo"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      b = await btns(page);
      ok(b.some(x => x.k === "solve") && b.some(x => x.k === "mock"), "Stuck? stays on homework once it's been used (it's the way in); Mock Exam stays until it's used");
      // a week of being seen: gone
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings.moments.mock.days = ["2026-09-20", "2026-09-21", "2026-09-22", "2026-09-23", "2026-09-24", "2026-09-25", "2026-09-26"]; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(!(await btns(page)).some(x => x.k === "mock"), "seen on 7 days and not used: Mock Exam stops showing on the row (it's still in the Prep Plan)");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // desktop: the card in Today's Plan too, and only there: not on the Task Board view (49622c9). Not Now hides it for this class only
      const {ctx, page} = await F.mk(browser, 1280, 860, {ai: true, seed: seed()});
      await page.waitForSelector(".pmo-card");
      ok(await page.locator(".pmo-card .pmo-rec").count() === 1 && await page.locator(".dtl-act.rec").count() === 0, "a wide screen gets the card in Today's Plan, with one Record This Class (none on the tile as well)");
      await page.click('[data-act="bview"][data-id="board"]'); await page.waitForSelector('.bview[data-bview="board"]'); await page.waitForTimeout(300);
      ok(await page.evaluate(() => ![...document.querySelectorAll(".pmo-card")].some(e => e.getClientRects().length)), "the Task Board view doesn't have the card: it's in Today's Plan only");
      await page.click('[data-act="bview"][data-id="plan"]'); await page.waitForSelector(".pmo-card");
      const card = await page.evaluate(() => document.querySelector(".pmo-card").innerText.replace(/\s+/g, " "));
      ok(/PHYS 101 Lecture \d+ is on now/.test(card) && /Lecture Capture/.test(card) && /Not Now/.test(card) && !/\$|Get Pro|Pro\b/.test(card), "the class on now gets a Record This Class card, with no price or Get Pro: " + card);
      ok(await page.evaluate(() => [...document.querySelectorAll(".gs-card, .sem-card-b")].filter(e => e.getClientRects().length).length) === 1, "it's the only card on the Board");
      ok(!((((await F.store(page)).settings.moments || {}).lecture || {}).classes || []).length, "showing it counts nothing against it: there is no cap on classes");
      await page.click('.pmo-card [data-act="pm-no"]'); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 0, "Not Now hides the card for this class");
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings.moments.lecture.lastNo = "other"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 1, "it can show at the next class");
      await page.click('.pmo-card [data-act="pm-no"]'); await page.evaluate(() => { const st = window.__sbProStudy.state(); st.settings.moments.lecture.lastNo = "other"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 1, "saying Not Now again doesn't end it: every class gets its card");
      // once the class is captured, the card makes way: a class captured today with its summary gets the ready card
      await page.evaluate(() => { const H = window.__sbProStudy; H.applyChanges([{kind: "file", id: "lfr", after: {id: "lfr", name: "PHYS 101 Lecture 18, Oct 4", courseId: "c1", folderId: "lectures", kind: "file", revs: [], taskIds: [], created: Date.now(), updated: Date.now(), tr: {text: "Waves carry energy."}, lec: {sum: "## Waves\n- Waves carry energy\n- Speed is frequency times wavelength"}}}], ""); }); await page.waitForTimeout(400);
      const rc = await page.evaluate(() => { const c = document.querySelector(".pmo-card"); return c ? {ready: c.classList.contains("pmo-ready"), t: c.innerText.replace(/\s+/g, " "), prim: [...c.querySelectorAll(".pmo-main")].map(b => b.textContent.trim())} : null; });
      ok(rc && rc.ready && /PHYS 101 Lecture 18, Oct 4 is (almost )?ready/.test(rc.t) && rc.prim.join() === "Review Notes", "once the class is captured, the ready card takes its place, with Review Notes: " + JSON.stringify(rc));
      await page.click('.pmo-ready [data-act="pm-ready"]'); await page.waitForSelector("#dlg .lec-sumv");
      ok(/Waves carry energy/.test(await page.textContent("#dlg .lec-sumv")), "Review Notes opens the class with its summary inline");
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-ready").count() === 0, "once opened, the ready card is done");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // the free plan, on a wide screen (Today's Plan: the card isn't on the Task Board view since 49622c9): no card for a day after a Pro sheet
      const {ctx, page} = await F.mk(browser, 1280, 860, {ai: true, free: true, seed: seed()});
      await page.waitForSelector(".pmo-card");
      // (E1: Capture This Class is 2 free a month)
      // (its words, not innerText: Today's Plan shows the free tag in capitals)
      ok(/2 free this month/.test(await page.evaluate(() => document.querySelector(".pmo-card").textContent.replace(/\u00a0/g, " "))), "free plan: the card mentions this month's 2 free classes");
      await page.evaluate(() => { localStorage.setItem("studyboard:proShownAt", String(Date.now())); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".pmo-card").count() === 0, "for a day after a Pro sheet, no card");
      await ctx.close();
    }
    {
      // the free plan: only what still has free use left, and nothing for a day after a Pro sheet
      const {ctx, page} = await F.mk(browser, 390, 844, {ai: true, free: true, seed: seed()});
      await page.waitForSelector(".plan-row");
      let b = await btns(page);
      ok(b.some(x => x.k === "mock") && await page.locator('.pmo-card [data-act="pm-go"]').count() === 1, "free plan with free use left: the moments show, and the class card");
      ok(await page.evaluate(() => /1 free/.test(document.querySelector('.pm-btn[data-kind="mock"]').getAttribute("aria-label"))) && /2 free/.test(await page.evaluate(() => document.querySelector('.pmo-card [data-act="pm-go"]').getAttribute("aria-label"))), "and say how much is free, quietly");
      await page.evaluate(() => { const st = window.__sbProStudy.state(); st.tasks.es1.status = "done"; st.tasks.s3.status = "done"; window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.evaluate(() => /2 free/.test(document.querySelector('.pm-btn[data-kind="solve"]').getAttribute("aria-label"))), "Stuck? too, with its 2 free");
      await page.evaluate(async () => { const st = window.__sbProStudy.state(); st.tasks.s3.status = "todo"; await StudyboardPlan.takeRun("mock", "x", {quiet: true}); for (let i = 0; i < 3; i++) await StudyboardPlan.takeRun("solve", "y" + i, {quiet: true}); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      b = await btns(page);
      // (E1: Mock Exam and Stuck? behave the same once spent: visible, tagged PRO, opening the locked look)
      ok(b.some(x => x.k === "mock") && await page.evaluate(() => [...document.querySelectorAll('.pm-btn[data-kind="mock"]')].filter(b => b.offsetParent).every(b => /, Pro$/.test(b.getAttribute("aria-label")) && b.querySelector(".pro-badge"))), "with no free use left, Mock Exam stays, marked Pro, like Stuck?");
      ok(await page.evaluate(() => [...document.querySelectorAll('.pm-btn[data-kind="solve"]')].filter(b => b.offsetParent).every(b => /, Pro$/.test(b.getAttribute("aria-label")) && b.querySelector(".pro-badge"))) && b.some(x => x.k === "solve"), "Stuck? stays where it lives on homework, marked Pro, once the free ones are used");
      await page.evaluate(async () => { await StudyboardPlan.takeRun("lecture", "z", {quiet: true}); await StudyboardPlan.takeRun("lecture", "z2", {quiet: true}); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      ok(await page.locator(".dtl-act").count() === 0, "nor Record on the tile, with no free captured class left");
      await page.evaluate(() => { localStorage.removeItem("studyboard:proShownAt"); localStorage.removeItem("studyboard:pace"); if (document.querySelector("#dlg").open) document.querySelector("#dlg").close(); window.__sbProStudy.render(); }); await page.waitForTimeout(300);
      const fc = await page.evaluate(() => { const c = document.querySelector(".pmo-card"); return c ? c.innerText.replace(/\s+/g, " ") : ""; });
      // (E1: with this month's free classes used, the card is the class moment, one of the five, paced by SBPACE)
      ok(/Record With Pro/.test(fc) && /used this month's 2 free classes/.test(fc) && await page.evaluate(() => window.SBPACE.log().seen.some(x => x.k === "up:class")), "the class card still shows where the feature lives, as the paced class moment: " + fc);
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
