// Browser test for the offers on Today's Plan (99-offers.js): node tests/offers.e2e.js
// The exam trial card (3 to 10 days before an exam with a prep plan, while Quiz Me has free sessions), the follow-up once they're used,
// the new-term card, and when none of them show (Pro, a quiet period, within 2 days of the exam, once dismissed).
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
// the offer card sits above the board's Notices fold, never folded away (Notices can still be opened)
const card = page => page.evaluate(() => { const c = document.querySelector(".offer-card"); return c ? {kind: c.dataset.offer, text: c.innerText.replace(/\s+/g, " ").trim()} : null; });
const redraw = page => page.evaluate(() => { window.__sbProStudy.render(); });
const setS = (page, patch) => page.evaluate(p => { const st = window.__sbProStudy.state(); st.settings = Object.assign({}, st.settings, p); window.__sbProStudy.render(); }, patch);

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // Free, with an AI key: the exam trial card
    {
      const {ctx, page} = await F.mk(browser, 390, 844, {free: true, ai: true});
      await page.waitForTimeout(500);
      const c = await card(page);
      ok(c && c.kind === "ex" && /Midterm in \d+ days\. Try Quiz Me on it\. 1 free Quiz Me session left\. More on \w{3}, \w{3} \d{1,2}\./.test(c.text) && /Quiz Me on/.test(c.text), "free: the exam trial card on Today's Plan: " + (c && c.text));
      ok(await page.evaluate(() => { const c = document.querySelector(".offer-card"), qa = document.querySelector("#view > .qa-wrap"); return !!c && c.parentElement.id === "view" && !c.classList.contains("bn-shut") && c.offsetHeight > 0 && !!(c.compareDocumentPosition(qa) & Node.DOCUMENT_POSITION_FOLLOWING) && !c.closest(".focus"); }), "it shows above the add bar without opening Notices (never folded away), not inside Today's Plan");
      ok(await page.evaluate(() => { const c = document.querySelector(".offer-card"), r = c.getBoundingClientRect(); return document.querySelectorAll(".offer-card").length === 1 && r.top < innerHeight; }), "one offer at a time, on the first screen");
      ok(await F.noHScroll(page), "it fits at 390px");
      // every free count reads one way (PLAN.freeLabel): today is Sun, Oct 4 2026, the fortnight ends Mon, Oct 12, the month Sun, Nov 1
      const L = await page.evaluate(() => { const P = StudyboardPlan, f = (k, o) => P.freeLabel(k, o).replace(/ /g, " ");
        return {quiz: f("quiz"), rubric: f("rubric"), print: f("print"), smart: f("smart"), fix: f("fix", {id: "c1"}), short: f("wbpic", {as: "short"}), photo: f("photo", {as: "line", n: 2}), lecture: f("lecture", {as: "line"}),
          usedRubric: f("rubric", {as: "used", n: 0}), usedPrint: f("print", {as: "used", n: 0}), usedFix: f("fix", {as: "used", n: 0}), usedWb: f("wbpic", {as: "used", n: 1}), none: f("quiz", {as: "line", n: 0})}; });
      const want = {quiz: "1 free · next one Mon, Oct 12", rubric: "1 free this month, shared by all papers", print: "1 free this term", smart: "1 free", fix: "1 free this month", short: "2 free",
        photo: "2 free photo notes left. More on Sun, Nov 1.", lecture: "1 free recorded lecture left. More on Mon, Oct 12.", usedRubric: "That was your free Rubric Check. The next one comes Sun, Nov 1.",
        usedPrint: "That was your free print for this term. The next one comes next term.", usedFix: "That was your free Fix This Grade for this course. The next one comes Sun, Nov 1.",
        usedWb: "1 free whiteboard picture left this term.", none: "No free Quiz Me sessions left. More on Mon, Oct 12."};
      for (const k of Object.keys(want)) ok(L[k] === want[k], `the free count reads one way (${k}): ${L[k]}`);
      ok(!Object.values(L).some(t => /until|for now/.test(t)), "never \"until\" a reset date, never \"for now\"");
      await page.waitForTimeout(300);
      ok(await page.evaluate(() => { const o = window.__sbProStudy.state().settings.offers; return !!(o && o.ex && o.ex.ex1 && o.ex.ex1.d); }), "it's remembered as shown today (in settings, so other devices know)");
      await redraw(page); await page.waitForTimeout(200);
      ok((await card(page) || {}).kind === "ex", "and it stays for the rest of today");
      await page.click('.offer-card [data-act="offer-go"]'); await page.waitForTimeout(800);
      ok(await page.evaluate(() => { const d = document.querySelector("#sxDlg"); return !!(d && d.open && d.classList.contains("is-ask")); }) && /What do I need to know for Midterm/.test(await page.evaluate(() => document.querySelector("#sxQ").value)), "the button opens Ask Your Course on the exam, to start Quiz Me on the answer");
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await redraw(page); await page.waitForTimeout(200);
      ok(!(await card(page)), "once used, the card is gone");

      // the free sessions used up, the exam more than 3 days away: the follow-up, with the quarterly plan picked
      await page.evaluate(async () => { await StudyboardPlan.takeRun("quiz", null, {quiet: true}); }); await redraw(page); await page.waitForTimeout(200);
      // the app's other Pro suggestions are paced (99-pro-pace.js): one a day, so the follow-up waits for another day
      ok(!(await card(page)), "the same day as the trial card, the follow-up waits (one Pro suggestion a day)");
      await page.evaluate(() => { const k = "studyboard:pace", o = JSON.parse(localStorage.getItem(k) || "{}"); (o.seen || []).forEach(x => { x.d = "2000-01-01"; }); localStorage.setItem(k, JSON.stringify(o)); }); await redraw(page); await page.waitForTimeout(200);
      const f = await card(page);
      ok(f && f.kind === "fu" && /Pro through the end of term/.test(f.text), "free runs used up: the follow-up card: " + (f && f.text));
      await page.click('.offer-card [data-act="offer-go"]'); await page.waitForSelector("dialog[open] .plan-sheet");
      ok(await page.evaluate(() => { const b = document.querySelector('dialog[open] [data-act="plan-pick"][aria-checked="true"]'); return b ? b.dataset.id : ""; }) === "quarterly", "it opens the Pro sheet with Quarterly picked");
      ok(/Quarterly/.test(await page.textContent("dialog[open] .plan-go")), "and the buy button says Quarterly");
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await redraw(page); await page.waitForTimeout(200);
      ok(!(await card(page)), "the follow-up shows once");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // Not now: dismissed for good
    {
      const {ctx, page} = await F.mk(browser, 1280, 800, {free: true, ai: true});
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
      const {ctx, page} = await F.mk(browser, 1280, 800, {free: true, ai: true});
      await page.evaluate(() => { localStorage.setItem("studyboard:reviewQuietUntil", String(Date.now() + 3 * 864e5)); window.__sbProStudy.render(); }); await page.waitForTimeout(200);
      ok(!(await card(page)), "not during a quiet period (after a limit, the paywall or the free weeks ending)");
      await page.evaluate(() => { localStorage.removeItem("studyboard:reviewQuietUntil"); const st = window.__sbProStudy.state(); st.settings = Object.assign({}, st.settings, {offers: {}}); const ex = st.tasks.ex1; const d = new Date(Date.parse(ex.due + "T12:00:00") - 0); }, null);
      await page.evaluate(([t]) => { const st = window.__sbProStudy.state(); st.tasks.ex1.due = t; st.tasks.ex1.start = t; st.updated = Date.now(); window.__sbProStudy.render(); }, [F.plus(2)]); await page.waitForTimeout(200);
      ok(!(await card(page)), "not within 2 days of the exam");
      await ctx.close();
    }
    // The first week of a new term: the quarterly plan
    {
      const s = F.SEED(); s.tasks.forEach(t => { if (t.id === "ex1") Object.assign(t, {due: F.plus(30), start: F.plus(30)}); }); s.settings = Object.assign({}, s.settings, {scrap: {cur: {s: F.plus(-3)}}});
      const {ctx, page} = await F.mk(browser, 390, 844, {free: true, seed: s});
      const c = await card(page);
      ok(c && c.kind === "term" && /New term, fresh start\./.test(c.text) && /Pro for the whole term: \$11\.99 every 3 months \(renews, cancel any time\)\./.test(c.text), "first week of term: the new-term card: " + (c && c.text));
      await page.click('.offer-card [data-act="offer-go"]'); await page.waitForSelector("dialog[open] .plan-sheet");
      ok(await page.evaluate(() => (document.querySelector('dialog[open] [data-act="plan-pick"][aria-checked="true"]') || {dataset: {}}).dataset.id) === "quarterly", "it opens the Pro sheet with Quarterly picked");
      ok(page.errs.length === 0, "no page errors (term): " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\noffers.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
