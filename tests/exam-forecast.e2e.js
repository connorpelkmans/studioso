// Browser test for the Exam Day Forecast (Pro) in an exam's Prep Plan: node tests/exam-forecast.e2e.js
// It's worked out with the plan's own readiness math: "If you do every session" counts every session still to come as done, and
// "At your pace" counts the same share of them as of the sessions due so far. Free plan: a locked card that opens the Pro sheet.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const fc = page => page.evaluate(() => window.SBPREP.forecast(window.__sbProStudy.state().tasks.ex1));
const dlgText = page => page.evaluate(() => (document.querySelector("dialog[open]") || {}).innerText || "");

// s1 came due yesterday; done or not. The sessions are long enough for the plan to hold the study this exam needs (a shorter plan
// counts for its share of it: tests/exam-coach.e2e.js)
const seedWith = done => {
  const s = F.SEED(), s1 = s.tasks.find(t => t.id === "s1");
  s.tasks.forEach(t => { if (t.prepFor === "ex1") t.hours = 4; });
  Object.assign(s1, {start: F.plus(-1), due: F.plus(-1)}, done ? {status: "done", doneAt: Date.parse(F.plus(-1) + "T18:00:00")} : {});
  return s;
};

const planAsItCloses = page => page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const b = document.createElement("button"); b.dataset.act = "exam-plan"; b.dataset.id = "ex1"; b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); });

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // Pro, nothing due yet: every-session forecast only, and the topic to work on next
    for (const [W, H] of [[1280, 800], [390, 844]]) {
      const {ctx, page} = await F.mk(browser, W, H);
      const f = await fc(page);
      ok(f && f.pace == null && f.full > 0 && f.left === 3 && f.days > 0, `${W}px: with no session due yet, a forecast for doing every session, and no pace yet: ` + JSON.stringify({pace: f && f.pace, full: f && f.full, left: f && f.left}));
      ok(f.full >= (f.now || 0) && f.full <= 95, "doing every session never forecasts less than now, and never more than 95%");
      ok(f.thin === true, "with no flashcards or quizzes in the evidence yet, it says the forecast could be sharper");
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector("#ppBody .pp-fc");
      const t = await dlgText(page);
      ok(/Exam Day Forecast/.test(t) && new RegExp("~" + f.full + "%").test(t) && /If you do all 3 sessions in your plan/.test(t), "with no pace yet, one exam-day number: if you do every session in the plan");
      ok(await page.locator("#ppBody .pp-fc .pp-fc-n").count() === 1 + (f.now != null ? 1 : 0), "one exam-day number (beside today's, once there is one)");
      const nx = await page.evaluate(() => { const v = SBPREP.mapOf("ex1").next; return v ? (v.t ? v.t.name : v.name) || "" : ""; });
      ok(await page.locator('#ppBody .pp-fc [data-act="tb-open"], #ppBody .pp-fc [data-act="qc-open"]').count() <= 1 && (!nx || new RegExp("Do Next[\\s\\S]*" + nx).test(t)), "then the best next move, the topic map's Do Next, with one button: " + nx);
      ok(await F.noHScroll(page) && await F.dlgScroll(page), `${W}px: nothing scrolls sideways`);
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }

    // What it rests on: from the plan's progress alone until questions are answered; a Mock Exam's marks then lead; and a student whose
    // last forecasts ran high gets a lower one
    {
      const {ctx, page} = await F.mk(browser, 1280, 800, {seed: seedWith(true)});
      const f0 = await fc(page);
      ok(f0.answered === 0 && f0.shift === 0, "nothing answered and no past exams: " + JSON.stringify({answered: f0.answered, shift: f0.shift}));
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector("#ppBody .pp-fc");
      ok(/from your plan's progress alone/.test(await page.textContent("#ppBody .pp-fc-basis")), "with nothing answered it says the forecast is the plan's progress alone");
      await ctx.close();
      // the same student, after a Mock Exam: 2 of 10 right on every topic
      const s = seedWith(true), ex = s.tasks.find(t => t.id === "ex1"), at = Date.parse(F.plus(-1) + "T20:00:00");
      ex.checks = {}; (ex.prep.topics || []).forEach(t => { ex.checks[t.id] = {mock: {at, right: 2, total: 10}}; });
      const m = await F.mk(browser, 1280, 800, {seed: s}), f1 = await fc(m.page);
      ok(f1.answered === 10 * ex.prep.topics.length && f1.full <= f0.full - 15 && f1.now < f0.now, "a Mock Exam at 20% pulls the forecast well down: " + JSON.stringify({before: f0.full, after: f1.full, nowBefore: f0.now, nowAfter: f1.now, answered: f1.answered}));
      await F.act(m.page, "exam-plan", "ex1"); await m.page.waitForSelector("#ppBody .pp-fc");
      ok(await m.page.locator("#ppBody .pp-fc-basis").count() === 0, "with questions answered, no note about the plan's progress");
      await m.ctx.close();
      // a past exam where the forecast said 85% and the mark was 55%: this one comes down by half the miss
      const s2 = seedWith(true), old = Object.assign(JSON.parse(JSON.stringify(s2.tasks.find(t => t.id === "ex1"))), {id: "exOld", title: "PHYS 101 Quiz 1", status: "done", due: F.plus(-30), prep: undefined,
        readySnap: {felt: null, measured: null, at: Date.parse(F.plus(-30) + "T12:00:00"), forecast: 85}, mark: {got: 55, outOf: 100}});
      s2.tasks.push(old);
      const h = await F.mk(browser, 1280, 800, {seed: s2}), f2 = await fc(h.page);
      ok(f2.shift === -15 && f2.full === f0.full - 15, "last time 30 points under: this forecast is 15 lower: " + JSON.stringify({shift: f2.shift, before: f0.full, after: f2.full}));
      await F.act(h.page, "exam-plan", "ex1"); await h.page.waitForSelector("#ppBody .pp-fc");
      ok(/Moved down 15 points for how your last forecasts compared with your marks/.test(await h.page.textContent("#ppBody .pp-fc-basis")), "it says it was moved, and why");
      ok(h.page.errs.length === 0, "no page errors: " + h.page.errs.join(" | "));
      await h.ctx.close();
    }

    // Pro, one session came due and was done: at your pace = every session
    {
      const {ctx, page} = await F.mk(browser, 1280, 800, {seed: seedWith(true)});
      const f = await fc(page);
      ok(f.rate === 1 && f.pace === f.full, "everything due so far done: at your pace equals doing every session: " + JSON.stringify({rate: f.rate, pace: f.pace, full: f.full}));
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector("#ppBody .pp-fc");
      ok(/At your pace: you've done 1 of the 1 session so far/.test(await dlgText(page)) && new RegExp("~" + f.pace + "%").test(await dlgText(page)), "the exam-day number is at your pace, and says why");
      ok(await page.locator("#ppBody .pp-fc-tip").count() === 0, "no tip when the pace already gets there");
      await ctx.close();
    }
    // Pro, one session came due and was missed: at your pace stays where it is now
    {
      const {ctx, page} = await F.mk(browser, 1280, 800, {seed: seedWith(false)});
      const f = await fc(page);
      ok(f.rate === 0 && (f.pace == null ? f.now == null : f.pace === f.now) && (f.pace || 0) < f.full, "nothing due so far done: at your pace stays at today's readiness, below doing every session: " + JSON.stringify({now: f.now, pace: f.pace, full: f.full}));
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector("#ppBody .pp-fc");
      ok(/haven't done a session yet/.test(await dlgText(page)), "with nothing done yet, it says so plainly");
      await ctx.close();
    }
    // Free: the student's real forecast behind the one locked look (SBPRO.lockedLook: blurred, never readable, selectable or read
    // aloud), with one button: Try Free on This Exam (this term's free exam, PLAN.unlock) or, with it used, Unlock with Pro
    // (E1: the locked look and "one of each" replace the card's own free-forecast button and its "1 free this term")
    {
      const {ctx, page} = await F.mk(browser, 390, 844, {free: true});
      const f = await fc(page), day = f.pace != null ? f.pace : f.full;
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector("#ppBody .pp-fc");
      ok(await page.locator("#ppBody .pp-fc-lock").count() === 1 && await page.locator("#ppBody .pp-fc-tip").count() === 0 && await page.locator('#ppBody .pp-fc [data-act="tb-open"]').count() === 0, "free: a locked Exam Day Forecast card, with no tip or Teach It Back");
      const lk = await page.evaluate(() => { const e = document.querySelector('#ppBody .pp-fc-lock .sb-locked[data-locked="forecast"]'); if (!e) return null; const i = e.querySelector(".pro-peek-in"), cs = getComputedStyle(i);
        return {t: i.textContent, blur: /blur\(\s*[4-9]|blur\(\s*\d\d/.test(cs.filter), sel: cs.userSelect === "none" || cs.webkitUserSelect === "none", hidden: i.getAttribute("aria-hidden") === "true" && i.hasAttribute("inert"), btns: [...e.querySelectorAll(".pro-peek-cta button")].map(b => b.textContent.trim())}; });
      ok(lk && new RegExp("~" + day + "%").test(lk.t), "free: the blurred exam-day number is the student's real forecast: " + JSON.stringify(lk));
      ok(lk.blur && lk.sel && lk.hidden, "free: the blurred part is blurred, can't be selected and isn't read aloud");
      ok(await page.locator("#ppBody .pp-fc-lock .pro-peek-in .pp-fc-now").count() === 0 && await page.locator("#ppBody .pp-fc-lock .pp-fc-next").count() === 0, "free: only the exam-day figures are blurred; ready today stays clear, and the locked card has no Do Next");
      ok(/Your forecast for .* is ready/.test(await page.textContent("#ppBody .pp-fc-lock .pro-peek-cta")), "free: one line says what's behind it, without the number");
      ok(JSON.stringify(lk.btns) === '["Try Free on This Exam"]', "free: one button, Try Free on This Exam: " + JSON.stringify(lk.btns));
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "free: nothing scrolls sideways");
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("forecast") === 1), "free: this term's free exam is unused");
      ok(/Free on 1 exam a term/.test(await page.textContent("#ppBody .pp-fc-h")) && await page.locator("#ppBody .pp-fc-h .pro-badge").count() === 0, "free: the card's header says it's free on 1 exam a term (the PRO badge is the locked look's)");
      // asked first: it's the term's only one
      await page.click('#ppBody .sb-locked [data-act="sb-unlock"]'); await page.waitForSelector("#askDlg[open]");
      ok(/Try Pro Free on This Exam\?/.test(await page.textContent("#askDlg")) && /Use it on PHYS 101 Midterm\?/.test(await page.textContent("#askDlg")), "free: it asks first: " + (await page.textContent("#askDlg .sheet-body")).trim());
      await page.click("#askNo"); await page.waitForTimeout(300);
      ok(await page.locator("#ppBody .pp-fc-lock").count() === 1 && await page.evaluate(() => StudyboardPlan.runsLeft("forecast") === 1), "free: Not Now spends nothing");
      await page.click('#ppBody .sb-locked [data-act="sb-unlock"]'); await page.waitForSelector("#askDlg[open]");
      await page.click("#askAlt"); await page.waitForTimeout(400);
      ok(await page.locator("dialog[open] .plan-sheet").count() === 1 && /Exam Day Forecast is part of Studyboard Pro/.test(await dlgText(page)), "free: See Pro opens the Pro sheet with the reason");
      // opened in the same moment the Pro sheet closes: that sheet's close event comes after, and the plan must keep working
      await planAsItCloses(page); await page.waitForSelector("#ppBody .pp-fc"); await page.waitForTimeout(200);
      await page.click('#ppBody .sb-locked [data-act="sb-unlock"]'); await page.waitForSelector("#askDlg[open]"); await page.click("#askYes"); await page.waitForTimeout(600);
      ok(/This exam is unlocked: Pro tools free until /.test(await page.evaluate(() => (document.querySelector("#toast.show") || {}).textContent || "")), "free: a toast says the exam is unlocked");
      ok(await page.locator("#ppBody .pp-fc-lock").count() === 0 && await page.locator("#ppBody .sb-locked").count() === 0 && new RegExp("~" + day + "%").test(await dlgText(page)) && /Free on This Exam/.test(await dlgText(page)), "free: unlocking shows this exam's whole forecast, marked as the free one");
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("forecast") === 0), "free: none left this term");
      // opened in the same moment the Pro sheet closes: that sheet's close event comes after, and the plan must keep working
      await planAsItCloses(page); await page.waitForSelector("#ppBody .pp-fc"); await page.waitForTimeout(200);
      ok(await page.locator("#ppBody .pp-fc-lock").count() === 0, "free: it stays open for this exam");
      ok(page.errs.length === 0, "no page errors (free): " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\nexam-forecast.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
