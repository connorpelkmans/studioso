// Browser test for the offers on Today's Plan (99-offers.js): node tests/offers.e2e.js
// The exam trial card (3 to 10 days before an exam with a prep plan, while Quick Check has free uses), the exam upsell (one of the
// free plan's five Pro moments: an exam 5 to 10 days out with this term's free exam used on another), no follow-up or new-term card
// (Pro is sold at the five moments only), and when none of them show (Pro, a quiet period, within 2 days of the exam, once dismissed).
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
// the offer card sits above the board's Notices fold, never folded away (Notices can still be opened)
const card = page => page.evaluate(() => { const c = document.querySelector(".offer-card"); return c ? {kind: c.dataset.offer, text: c.innerText.replace(/\s+/g, " ").trim()} : null; });
const redraw = page => page.evaluate(() => { window.__sbProStudy.render(); });
// no topic marked Shaky, so the exam's one offer is the Quick Check card (a Shaky topic gets Teach It Back's card instead)
const noShaky = () => { const s = F.SEED(); s.tasks.forEach(t => { if (t.id === "ex1") { t.prep.topics.forEach(x => { if (x.conf === "weak") x.conf = "ok"; }); (t.planTopics || []).forEach(x => { if (x.conf === "weak") x.conf = "ok"; }); } }); return s; };
const setS = (page, patch) => page.evaluate(p => { const st = window.__sbProStudy.state(); st.settings = Object.assign({}, st.settings, p); window.__sbProStudy.render(); }, patch);

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // Free, with an AI key: the exam trial card
    {
      const {ctx, page} = await F.mk(browser, 390, 844, {free: true, ai: true, seed: noShaky()});
      await page.waitForTimeout(500);
      const c = await card(page);
      ok(c && c.kind === "ex" && /Check \w+, (your weakest topic|a topic you haven't checked yet)/.test(c.text) && /5 questions from your own notes/.test(c.text) && /1 free Quick Check left\. More on \w{3}, \w{3} \d{1,2}\./.test(c.text), "free: the exam trial card on Today's Plan: " + (c && c.text));
      ok(await page.locator(".tb-offer").count() === 0, "one offer for the exam: no Teach It Back card beside it");
      ok(await page.evaluate(() => { const c = document.querySelector(".offer-card"), qa = document.querySelector("#view > .qa-wrap"); return !!c && c.parentElement.id === "view" && !c.classList.contains("bn-shut") && c.offsetHeight > 0 && !!(c.compareDocumentPosition(qa) & Node.DOCUMENT_POSITION_FOLLOWING) && !c.closest(".focus"); }), "it shows above the add bar without opening Notices (never folded away), not inside Today's Plan");
      ok(await page.evaluate(() => { const c = document.querySelector(".offer-card"), r = c.getBoundingClientRect(); return document.querySelectorAll(".offer-card").length === 1 && r.top < innerHeight; }), "one offer at a time, on the first screen");
      ok(await F.noHScroll(page), "it fits at 390px");
      // every free count reads one way (PLAN.freeLabel): today is Sun, Oct 4 2026, the fortnight ends Mon, Oct 12, the month Sun, Nov 1
      const L = await page.evaluate(() => { const P = StudyboardPlan, f = (k, o) => P.freeLabel(k, o).replace(/ /g, " ");
        return {quiz: f("quiz"), rubric: f("rubric"), print: f("print"), smart: f("smart"), fix: f("fix", {id: "c1"}), short: f("wbpic", {as: "short"}), photo: f("photo", {as: "line", n: 2}), lecture: f("lecture", {as: "line"}),
          usedRubric: f("rubric", {as: "used", n: 0}), usedPrint: f("print", {as: "used", n: 0}), usedFix: f("fix", {as: "used", n: 0}), usedWb: f("wbpic", {as: "used", n: 1}), none: f("quiz", {as: "line", n: 0})}; });
      const want = {quiz: "1 free · next one Mon, Oct 12", rubric: "1 free this month, shared by all papers", print: "1 free this term", smart: "1 free", fix: "1 free this month", short: "2 free",
        photo: "2 free photo notes left. More on Sun, Nov 1.", lecture: "2 free captured classes left. More on Sun, Nov 1.", usedRubric: "That was your free Rubric Check. The next one comes Sun, Nov 1.",
        usedPrint: "That was your free print for this term. The next one comes next term.", usedFix: "That was your free Fix This Grade for this course. The next one comes Sun, Nov 1.",
        usedWb: "1 free whiteboard picture left this term.", none: "No free Quick Checks left. More on Mon, Oct 12."};
      for (const k of Object.keys(want)) ok(L[k] === want[k], `the free count reads one way (${k}): ${L[k]}`);
      ok(!Object.values(L).some(t => /until|for now/.test(t)), "never \"until\" a reset date, never \"for now\"");
      await page.waitForTimeout(300);
      ok(await page.evaluate(() => { const o = window.__sbProStudy.state().settings.offers; return !!(o && o.ex && o.ex.ex1 && o.ex.ex1.d); }), "it's remembered as shown today (in settings, so other devices know)");
      await redraw(page); await page.waitForTimeout(200);
      ok((await card(page) || {}).kind === "ex", "and it stays for the rest of today");
      await page.click('.offer-card [data-act="offer-go"]'); await page.waitForSelector(".qc-sheet", {timeout: 8000});
      ok(await page.evaluate(() => { const d = document.querySelector("dialog[open]"); return !!d && !!d.querySelector(".qc-sheet") && !(document.querySelector("#sxDlg") || {}).open; }), "the button opens Quick Check on the exam's topic directly, not Ask");
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await redraw(page); await page.waitForTimeout(200);
      ok(!(await card(page)), "once used, the card is gone");

      // the free sessions used up, the exam more than 3 days away: the follow-up, with the quarterly plan picked
      // (the Quick Check opened above may have used it already: the app no longer gives back an AI failure)
      await page.evaluate(async () => { if (StudyboardPlan.runsLeft("quiz") > 0) await StudyboardPlan.takeRun("quiz", null, {quiet: true}); }); await redraw(page); await page.waitForTimeout(200);
      // the app's other Pro suggestions are paced (99-pro-pace.js): one a day, so the follow-up waits for another day
      ok(!(await card(page)), "the same day as the trial card, the follow-up waits (one Pro suggestion a day)");
      await page.evaluate(() => { const k = "studyboard:pace", o = JSON.parse(localStorage.getItem(k) || "{}"); (o.seen || []).forEach(x => { x.d = "2000-01-01"; }); localStorage.setItem(k, JSON.stringify(o)); }); await redraw(page); await page.waitForTimeout(200);
      ok(!(await card(page)), "free Quick Checks used up: no follow-up card (E1: Pro is sold at the five moments only)");
      // this term's free exam used on another exam: the exam upsell, with the quarterly plan picked
      await page.evaluate(async ([d]) => { const st = window.__sbProStudy.state(); st.tasks.exB = {id: "exB", title: "Lab Exam", courseId: "c1", type: "Exam", due: d, start: d, status: "todo", priority: "med"}; await StudyboardPlan.takeRun("forecast", "exB", {quiet: true}); const k = "studyboard:pace", o = JSON.parse(localStorage.getItem(k) || "{}"); (o.seen || []).forEach(x => { x.d = "2000-01-01"; }); localStorage.setItem(k, JSON.stringify(o)); }, [F.plus(20)]); await redraw(page); await page.waitForTimeout(200);
      const f = await card(page);
      ok(f && f.kind === "up" && /Midterm in 10 days\./.test(f.text) && /free exam went to your PHYS 101 Lab Exam/.test(f.text), "the free exam used on another: the exam upsell: " + (f && f.text));
      await page.click('.offer-card [data-act="offer-go"]'); await page.waitForSelector("dialog[open] .plan-sheet");
      ok(await page.evaluate(() => { const b = document.querySelector('dialog[open] [data-act="plan-pick"][aria-checked="true"]'); return b ? b.dataset.id : ""; }) === "quarterly", "it opens the Pro sheet with Quarterly picked");
      ok(/Quarterly/.test(await page.textContent("dialog[open] .plan-go")), "and the buy button says Quarterly");
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await redraw(page); await page.waitForTimeout(200);
      ok(!(await card(page)), "the upsell shows once");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // A Shaky topic: Teach It Back's card is the exam's one offer, and the Quick Check card steps aside
    {
      const {ctx, page} = await F.mk(browser, 390, 844, {free: true, ai: true});
      await page.waitForTimeout(500);
      ok(await page.locator(".tb-offer").count() === 1 && !(await card(page)), "with a Shaky topic, only the Teach It Back card shows for the exam");
      await ctx.close();
    }
    // Not now: dismissed for good
    {
      const {ctx, page} = await F.mk(browser, 1280, 800, {free: true, ai: true, seed: noShaky()});
      await page.waitForSelector(".offer-card", {state: "attached"}); await page.click('.offer-card [data-act="offer-x"]'); await page.waitForTimeout(300);
      ok(!(await card(page)), "Not Now dismisses it");
      await ctx.close();
    }
    // When nothing shows
    {
      const {ctx, page} = await F.mk(browser, 1280, 800, {ai: true});
      ok(!(await card(page)), "Pro (paywall off here): no offers");
      await ctx.close();
    }
    {
      const {ctx, page} = await F.mk(browser, 1280, 800, {free: true, ai: true, seed: noShaky()});
      await page.evaluate(() => { localStorage.setItem("studyboard:reviewQuietUntil", String(Date.now() + 3 * 864e5)); window.__sbProStudy.render(); }); await page.waitForTimeout(200);
      ok(!(await card(page)), "not during a quiet period (after a limit, the paywall or the free weeks ending)");
      await page.evaluate(() => { localStorage.removeItem("studyboard:reviewQuietUntil"); const st = window.__sbProStudy.state(); st.settings = Object.assign({}, st.settings, {offers: {}}); const ex = st.tasks.ex1; const d = new Date(Date.parse(ex.due + "T12:00:00") - 0); }, null);
      await page.evaluate(([t]) => { const st = window.__sbProStudy.state(); st.tasks.ex1.due = t; st.tasks.ex1.start = t; st.updated = Date.now(); window.__sbProStudy.render(); }, [F.plus(2)]); await page.waitForTimeout(200);
      ok(!(await card(page)), "not within 2 days of the exam");
      await ctx.close();
    }
    // The first week of a new term: no card (E1: the new-term card is gone, Pro is sold at the five moments only)
    {
      const s = F.SEED(); s.tasks.forEach(t => { if (t.id === "ex1") Object.assign(t, {due: F.plus(30), start: F.plus(30)}); }); s.settings = Object.assign({}, s.settings, {scrap: {cur: {s: F.plus(-3)}}});
      const {ctx, page} = await F.mk(browser, 390, 844, {free: true, seed: s});
      const c = await card(page);
      ok(!c, "first week of term: no new-term card: " + (c && c.text));
      ok(page.errs.length === 0, "no page errors (term): " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\noffers.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
