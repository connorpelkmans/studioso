// Browser test for Last Look (it grew out of the Formula and Diagram Sheet; its print path is the old sheet's):
// node tests/exam-sheet.e2e.js [screenshot dir]. The list itself is unit tested in tests/last-look.test.js.
const path = require("path"), fs = require("fs"), assert = require("assert"), os = require("os");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "sblook-"));
fs.mkdirSync(OUT, {recursive: true});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const txt = (page, sel) => page.locator(sel).first().innerText().then(t => t.replace(/\s+/g, " ").trim());

// the seed with some misses: cards got wrong (one a picture card, which Last Look leaves out) and a question missed in a Mock Exam
function seedWith(o = {}){
  const seed = F.SEED(), w = {k5: 2, k7: 3, k4: 1, k8: 4};
  seed.decks[0].cards.forEach(c => { if (w[c.id]) { c.wrong = w[c.id]; c.seen = 5; } });
  seed.tasks[0].pool = [{id: "p1", q: "What is the speed of a wave with frequency 5 Hz and wavelength 2 m?", a: "10 m/s", topicId: "t3", src: "mock", missed: true, at: 5}];
  if (o.due != null) { seed.tasks[0].due = seed.tasks[0].start = seed.tasks[0].prep.examDue = F.plus(o.due); }
  return seed;
}

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    for (const [W, H] of [[1280, 800], [390, 844]]) {
      console.log("== Pro, " + W + " wide");
      const {page} = await F.mk(browser, W, H, {seed: seedWith()});
      await F.putPicture(page);
      ok(page.errs.length === 0, "no page errors on load: " + page.errs.join("; "));
      // 10 days out: a link in Extra Practice, no row under the forecast yet
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(500);
      ok(await page.locator('#ppBody [data-act="xs-open"]').count() === 0 && await page.locator("#ppBody .pp-look").count() === 0, "10 days out: no Last Look row yet, and no Formula and Diagram Sheet");
      ok(await page.locator('#ppBody .lk-go[data-act="look-open"]').count() === 1 && await page.locator("#ppBody .lk-go .pro-badge, #ppBody .lk-go .free-tag").count() === 0, "Extra Practice has a Last Look button, with no PRO badge for Pro");
      await page.click("#ppBody .lk-go"); await page.waitForSelector(".lk-sheet");
      ok(/Last Look/.test(await txt(page, ".lk-sheet .band-head, .lk-sheet header, .lk-sheet")) && /PHYS 101 · Midterm in 10 days/.test(await txt(page, ".lk-sheet")), "it opens: Last Look, PHYS 101 · Midterm in 10 days");
      const title = await txt(page, ".lk-title"), N = +(/The (\d+) things/.exec(title) || [])[1];
      ok(N >= 5 && N <= 20 && await page.locator(".lk-it").count() === N, "the N things most likely to cost you marks, all listed: " + title);
      const groups = await page.locator(".lk-gh > span:first-child").allTextContents(), lv = await page.locator(".lk-gh .tm-lvl").allTextContents();
      ok(groups.length >= 2 && lv.slice(0, 2).every(l => /Shaky|Not checked/.test(l)), "grouped by topic, Shaky and Not checked first: " + groups.map((g, i) => g + " " + lv[i]).join(" | "));
      const items = await page.evaluate(() => [...document.querySelectorAll(".lk-it")].map(li => ({k: li.querySelector(".lk-k").innerText, q: li.querySelector(".lk-q").innerText, a: li.querySelector(".lk-a").innerText})));
      ok(items.every(x => x.q.trim() && x.a.trim()), "each item has a question and an answer");
      ok(items.some(x => /What is a vector/.test(x.q) && /missed twice/i.test(x.k)) && items.some(x => /Unit of force/.test(x.q) && /3 times/i.test(x.k)), "cards they keep missing, with how often: " + JSON.stringify(items));
      ok(items.some(x => /speed of a wave/.test(x.q) && /Mock Exam/i.test(x.k) && /10 m\/s/.test(x.a)), "a question missed in a Mock Exam, with its answer");
      ok(items.some(x => /formula/i.test(x.k) && /v = u \+ at/.test(x.a)) && items.some(x => /definition/i.test(x.k) && /Velocity/.test(x.q)), "formulas and definitions from the linked notes and decks");
      ok(!items.some(x => /hidden label/.test(x.q) || /Due date for lab|Draft formula/.test(x.q) || /whatever you think/.test(x.a)), "no picture cards, drafts or false definitions");
      ok(/Waves/.test(groups.join()) , "a topic with nothing linked still shows the question missed on it");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "the list fits, no sideways scroll");
      ok(await page.locator(".lk-sheet .btn.primary").count() === 1 && new RegExp(`Step Through ${N}`).test(await txt(page, '[data-lk="step"]')), "one primary button: Step Through " + N);
      await page.screenshot({path: path.join(OUT, `look-list-${W}.png`)});
      // step through: Show Answer, then Got It / Still Shaky
      await page.click('[data-lk="step"]'); await page.waitForTimeout(200);
      ok(/^1 of \d+/.test(await txt(page, ".lk-step-top")) && await page.locator(".lk-card .lk-a").count() === 0 && /Show Answer/.test(await txt(page, ".lk-sheet .btn.primary")), "one at a time, the answer hidden: Show Answer");
      await page.click('[data-lk="show"]'); await page.waitForTimeout(150);
      ok(await page.locator(".lk-card .lk-a").count() === 1 && /Got It/.test(await txt(page, ".lk-sheet .btn.primary")) && await page.locator('[data-lk="shaky"]').count() === 1, "Show Answer: Got It (primary) or Still Shaky");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "the step card fits");
      await page.screenshot({path: path.join(OUT, `look-step-${W}.png`)});
      const first = await txt(page, ".lk-card .lk-q");
      await page.click('[data-lk="got"]'); await page.waitForTimeout(150);
      ok(/^2 of /.test(await txt(page, ".lk-step-top")), "Got It moves on");
      await page.keyboard.press("Space"); await page.waitForTimeout(150);
      ok(await page.locator(".lk-card .lk-a").count() === 1, "Space shows the answer");
      const second = await txt(page, ".lk-card .lk-q");
      await page.keyboard.press("ArrowLeft"); await page.waitForTimeout(150);
      ok(/^3 of /.test(await txt(page, ".lk-step-top")), "ArrowLeft is Still Shaky");
      const marks = await page.evaluate(() => JSON.parse(localStorage.getItem("studyboard:look") || "{}").ex1);
      ok(marks && marks.got.length === 1 && marks.shaky.length === 1 && marks.day === "2026-10-04", "today's marks are kept on this device");
      await page.click('[data-lk="list"]'); await page.waitForTimeout(150);
      const after = await page.evaluate(() => [...document.querySelectorAll(".lk-it")].map(li => ({q: li.querySelector(".lk-q").innerText, c: li.className})));
      ok(after.find(x => x.q === second).c.includes("is-shaky") && after.find(x => x.q === first).c.includes("is-got"), "the list marks them: still shaky, got");
      ok(/Today: 1 got, 1 still shaky/.test(await txt(page, ".lk-prog")) && new RegExp(`Go Through the ${N - 1} Left`).test(await txt(page, '[data-lk="step"]')), "and offers the ones left");
      // print: the old sheet's print path, now titled Last Look
      await page.click(".lk-sheet .pr-btn"); await page.waitForTimeout(1000);
      ok(await page.locator("#dlg .pr-kind").count() === 5 && await page.locator('#dlg .pr-kind[data-id="sheet"][aria-checked="true"]').count() === 1 && /Last Look/.test(await txt(page, '#dlg .pr-kind[data-id="sheet"]')), "Print opens Print and PDF on its Last Look layout (5 layouts)");
      ok(await page.locator("#dlg [data-pr-exam]").inputValue() === "ex1", "for this exam");
      const pv = await txt(page, "#dlg .pr-prev .xs-page");
      ok(/Midterm: Last Look/.test(pv) && /PHYS 101/.test(pv) && /What is a vector/.test(pv) && /10 m\/s/.test(pv) && await page.locator("#dlg .pr-prev .xs-cols").count() === 1, "the preview: titled, grouped, in columns, questions with answers");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "no sideways scroll in Print and PDF");
      await page.evaluate(() => { window.__printed = 0; window.print = () => { window.__printed++; }; });
      await page.click('#dlg [data-act="pro-pr-go"]'); await page.waitForTimeout(500);
      const printed = await page.evaluate(() => { const b = document.getElementById("sbPrint"); return {n: window.__printed, html: b ? b.innerHTML : ""}; });
      ok(printed.n === 1 && /xs-page/.test(printed.html) && /Last Look/.test(printed.html) && /speed of a wave/.test(printed.html), "Print prints it");
      ok(page.errs.length === 0, "no console errors: " + page.errs.join(" | "));
      await page.context().close();
    }

    // 2 days before: a row under the forecast, and the Final recap session's Start opens it and is done after a full round
    {
      console.log("== 2 days out");
      const seed = seedWith({due: 2});
      seed.tasks = seed.tasks.filter(t => !t.prepFor);
      seed.tasks.push({id: "r1", title: "PHYS 101 Midterm: Final recap", type: "Study", courseId: "c1", start: F.plus(1), due: F.plus(1), hours: 0.5, status: "todo", priority: "med", prepFor: "ex1", kind: "recap", topic: "", studyKind: "recap", notes: "Final recap."});
      const {page} = await F.mk(browser, 390, 844, {seed});
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(500);
      ok(await page.locator("#ppBody .pp-look").count() === 1 && /The \d+ things most likely to cost you marks/.test(await txt(page, "#ppBody .pp-look")), "a Last Look row in the Prep Plan from 2 days before");
      ok(await page.evaluate(() => { const f = document.querySelector("#ppBody .pp-look"); let p = f && f.previousElementSibling; while (p && p.classList.contains("pp-mock")) p = p.previousElementSibling; return !!(p && /Exam Day Forecast/.test(p.innerText)); }), "right under the forecast");
      ok(await page.locator("#ppBody .lk-go").count() === 0, "and not again in Extra Practice");
      ok(/Start Last Look/.test(await txt(page, '#ppBody [data-act="prep-start"][data-id="r1"]')), "the Final recap session starts Last Look");
      await page.click('#ppBody [data-act="prep-start"][data-id="r1"]'); await page.waitForSelector(".lk-sheet");
      const N = +(/The (\d+) things/.exec(await txt(page, ".lk-title")) || [])[1];
      await page.click('[data-lk="step"]');
      for (let i = 0; i < N; i++) { await page.click('[data-lk="show"]'); await page.click(i ? '[data-lk="got"]' : '[data-lk="shaky"]'); }
      await page.waitForTimeout(300);
      ok(new RegExp(`${N - 1} got, 1 still shaky`).test(await txt(page, ".lk-end")) && /Go Through the 1 Again/.test(await txt(page, ".lk-sheet .btn.primary")), "a full round ends with what's left: Go Through the 1 Again");
      ok((await F.store(page)).tasks.find(t => t.id === "r1").status === "done", "and the recap session is done");
      await page.click('[data-lk="again"]'); await page.waitForTimeout(150);
      ok(/^1 of 1/.test(await txt(page, ".lk-step-top")), "the next round is just the shaky one");
      await page.screenshot({path: path.join(OUT, `look-plan-row-390.png`)});
      ok(page.errs.length === 0, "no console errors (2 days out): " + page.errs.join(" | "));
      await page.context().close();
    }

    // exam day: a card at the top of Today's Plan
    {
      console.log("== exam day");
      const {page} = await F.mk(browser, 390, 844, {seed: seedWith({due: 0})});
      await page.waitForTimeout(400);
      ok(await page.locator(".lk-today").count() === 1 && /Midterm at 9(:00)?\s?AM: your Last Look/i.test(await txt(page, ".lk-today")), "Today's Plan leads with the exam's Last Look: " + await txt(page, ".lk-today").catch(() => ""));
      await page.screenshot({path: path.join(OUT, `look-today-390.png`)});
      await page.click('.lk-today [data-act="look-open"]'); await page.waitForSelector(".lk-sheet");
      ok(/Midterm today/.test(await txt(page, ".lk-sheet")), "it opens for today's exam");
      ok(await F.noHScroll(page), "no sideways scroll on exam day");
      ok(page.errs.length === 0, "no console errors (exam day): " + page.errs.join(" | "));
      await page.context().close();
    }

    // nothing to show yet: says how it fills
    {
      console.log("== empty");
      const seed = F.SEED(); seed.tasks[0].prep.topics.forEach(t => { t.links = []; }); seed.decks.forEach(d => { d.cards = []; });
      const {page} = await F.mk(browser, 390, 844, {seed});
      await F.act(page, "look-open", "ex1"); await page.waitForSelector(".lk-sheet");
      const t = await txt(page, ".lk-empty");
      ok(/There isn't enough yet/.test(t) && /cards you get wrong/.test(t) && /Nothing is linked to its topics yet/.test(t), "empty: says what fills it and what to link");
      ok(/Open Prep Plan/.test(await txt(page, ".lk-sheet .btn.primary")), "with one button: Open Prep Plan");
      await F.act(page, "pro-pr-open", "sheet"); await page.waitForTimeout(500);
      ok(/Nothing is linked to this exam's topics yet/.test(await txt(page, "#dlg .pr-prev")), "the print preview says the same");
      ok(page.errs.length === 0, "no console errors (empty): " + page.errs.join(" | "));
      await page.context().close();
    }
    {
      const seed = F.SEED(); seed.tasks = seed.tasks.filter(t => t.id !== "ex1" && !t.prepFor);
      const {page} = await F.mk(browser, 1280, 800, {seed});
      await F.act(page, "pro-pr-open", "sheet"); await page.waitForTimeout(500);
      ok(/No upcoming exam has topics yet/.test(await txt(page, "#dlg .pr-body")), "no exam with topics: Print and PDF says how to add them");
      await page.context().close();
    }

    // the free plan: it follows Exam Day Forecast's rule (one exam a term)
    {
      console.log("== free");
      const {page} = await F.mk(browser, 390, 844, {free: true, seed: seedWith()});
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(500);
      ok(/Free on 1 exam/i.test(await txt(page, "#ppBody .lk-go")), "free: the button says it's free on one exam");
      await page.click("#ppBody .lk-go"); await page.waitForSelector(".lk-sheet");
      const N = await page.locator(".lk-it").count();
      ok(N > 3 && await page.locator(".lk-it:not(.lk-hid)").count() === 3 && await page.locator(".lk-locked .lk-hid").count() === N - 3, "free: the first 3 show, the rest are blurred");
      ok(/Try Free on This Exam/.test(await txt(page, ".lk-sheet .btn.primary")) && await page.locator(".lk-sheet .btn.primary").count() === 1 && await page.locator('[data-lk="step"], .lk-sheet .pr-btn').count() === 0, "one primary button: Try Free on This Exam; no stepping or printing yet");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "free: fits the phone");
      await page.screenshot({path: path.join(OUT, `look-free-390.png`)});
      // (E1: the rest sit in the shared locked look, SBPRO.lockedLook, and its button unlocks the exam: PLAN.unlock, "one of each")
      ok(await page.locator('.lk-sheet .sb-locked[data-locked="lastlook"] .pro-peek-in[inert] .lk-hid').count() === N - 3, "the blurred rest is the shared locked look");
      await page.click('.lk-sheet .sb-locked .sb-lock-btn'); await page.waitForSelector("#askYes");
      const ask = await page.evaluate(() => { const y = document.querySelector("#askYes"), d = y && (y.closest("dialog") || y.closest(".sheet")); return d ? d.innerText.replace(/\s+/g, " ") : ""; });
      ok(/Try Pro Free on This Exam\?/i.test(ask) && /one exam a term for every Pro tool/.test(ask), "it asks before using the free exam, and says it's the term's one exam for every Pro tool: " + ask);
      await page.click("#askYes"); await page.waitForSelector(".lk-sheet"); await page.waitForTimeout(300);
      ok(await page.locator(".lk-hid").count() === 0 && await page.locator('[data-lk="step"]').count() === 1, "then the whole list opens");
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("forecast") === 0), "the term's free forecast exam is used");
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      ok(await page.locator("#ppBody .pp-fc-lock").count() === 0 && /Exam Day Forecast/.test(await txt(page, "#ppBody")), "on this exam: its Exam Day Forecast is open too");
      ok(!/Free on 1 exam/.test(await txt(page, "#ppBody .lk-go")) && await page.locator("#ppBody .lk-go .pro-badge").count() === 0, "the button loses its tag on this exam");
      ok(page.errs.length === 0, "no console errors (free): " + page.errs.join(" | "));
      await page.context().close();
    }
    console.log(`\nexam-sheet.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
