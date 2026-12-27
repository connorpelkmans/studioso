// node tests/make-cards.e2e.js
// Make Cards (99-make-cards.js and aiStudySheet in 01-ai.js): SBCARDS.make opens it with "What's it for?" filled in, the source tabs,
// Customise folded away, one destination (the course's main deck, never a "Lectures" deck), drafts with Approve All / Review, the
// exam topic's links get the new cards, "N drafts to approve" on the course page, the Prep Plan's Make Cards step, a new file's prompt.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const CARDS = {deckTitle: "Waves", cards: [
  {front: "What is a wavelength?", back: "The distance between two crests", source: "[1]"},
  {front: "What is frequency?", back: "The number of waves that pass a point each second", source: "[1]"},
  {front: "What do waves carry?", back: "Energy, not matter", source: "[1]"}]};
const NOTES = "Waves carry energy, not matter. Wavelength is the distance between two crests. Frequency is the number of waves that pass a point each second.";
(async () => {
  const browser = await chromium.launch({executablePath});

  /* Pro, desktop */
  {
    const {ctx, page} = await F.mk(browser, 1280, 900, {ai: true});
    ctx.aiReply = () => CARDS;
    ok(await page.evaluate(() => SBCARDS.mainDeck("c1").id === "d1"), "the course's main deck is its biggest deck, not the PHYS 101 Lectures deck");
    await page.evaluate(() => SBCARDS.make({courseId: "c1", examId: "ex1", topicId: "t3"}));
    await page.waitForSelector("dialog[open] .mk-sheet");
    ok(/^Make Cards/.test(await page.textContent("dialog[open] .sheet-head h2")), "the sheet is called Make Cards");
    ok(JSON.stringify(await page.$$eval("[data-mk-tab]", bs => bs.map(b => b.textContent.trim()))) === JSON.stringify(["Files", "Paste", "Link", "Photo"]), "source tabs Files, Paste, Link, Photo");
    ok(await page.$eval("#aiCourse", s => s.value) === "c1" && /Cards go to Mechanics/.test(await page.textContent(".mk-dest")), "What's it for: PHYS 101, and the cards go to its main deck");
    ok(/For your Midterm/.test(await page.textContent(".mk-ex")) && JSON.stringify(await page.$$eval('.mk-topic[aria-pressed="true"]', bs => bs.map(b => b.textContent))) === '["Waves"]', "the Midterm with its topics as chips, Waves ticked");
    ok(!(await page.$eval("#mkCust", d => d.open)) && (await page.locator("dialog[open] .sheet-foot .btn.primary").count()) === 1, "Customise is folded away, and there's one primary button");
    await page.click("#mkCust summary");
    await page.click('#aiQuiz');
    // (the sheet redraws a moment after the tap: wait for it rather than reading straight away)
    ok(await page.waitForFunction(() => { const f = document.querySelector(".ai-fmts-f"), q = document.querySelector('[data-mkc="quiz"]'); return !!(f && q && f.hidden && q.hidden); }, null, {timeout: 3000}).then(() => true, () => false), "with no quiz, Question Formats and the quiz count are hidden");
    await page.click('[data-mk-tab="paste"]');
    ok(!(await page.$eval("#mkPane-paste", e => e.hidden)) && await page.$eval("#mkPane-files", e => e.hidden), "the Paste tab shows the paste box");
    await page.fill("#aiPaste", NOTES);
    await page.click("#aiGo");
    await page.waitForFunction(() => { const s = JSON.parse(localStorage.getItem("coursework:v2")); const ds = Array.isArray(s.decks) ? s.decks : Object.values(s.decks); const d1 = ds.find(x => x.id === "d1"); return d1 && d1.cards.length >= 15; }, null, {timeout: 20000});
    await page.waitForSelector(".ai-live-bar.done", {timeout: 20000});
    let d1 = await F.deck(page, "d1"), made = d1.cards.slice(12);
    ok(made.length === 3 && made.every(c => c.draft), "the 3 new cards are in Mechanics, as drafts");
    const ex = await F.exam(page), waves = ex.prep.topics.find(t => t.id === "t3"), link = waves.links.find(l => l.k === "deck" && l.id === "d1");
    ok(link && made.every(c => link.cardIds.includes(c.id)), "Waves links the new cards, so its readiness counts them");
    ok(/drafts/.test(await page.textContent(".ai-live-bar.done")) && await page.locator('.ai-live-bar [data-act="mk-approve"]').count() === 1 && await page.locator('.ai-live-bar [data-act="mk-review"]').count() === 1, "the finished bar offers Approve All and Review");
    await page.click('.ai-live-bar [data-act="mk-approve"]');
    await page.waitForTimeout(300);
    d1 = await F.deck(page, "d1");
    ok(d1.cards.slice(12).every(c => !c.draft) && d1.cards.find(c => c.id === "k11").draft, "Approve All approves the new ones (an older draft is left alone)");
    ok(/Approved 3 cards/.test(await page.textContent("#toast")), "and says so, with Undo");
    await page.click("#toastUndo"); await page.waitForTimeout(300);
    ok((await F.deck(page, "d1")).cards.slice(12).every(c => c.draft), "Undo puts them back as drafts");
    // the deck page and the course page
    await page.evaluate(() => { const T = window.__sbProStudy; T.ui.tab = "flashcards"; T.ui.deckId = "d1"; T.render(); });
    ok(await page.locator(".ai-live-bar .mk-approve-row").isVisible() && !(await page.locator(".lc-drafts").first().isVisible()), "while the finished bar offers Approve All, the deck page doesn't repeat it");
    await page.click(".ai-live-bar [data-live-ok]"); await page.waitForTimeout(200);
    await page.waitForSelector('.lc-drafts [data-act="mk-approve"]');
    ok(/4 draft/.test(await page.textContent(".lc-drafts")), "the deck page says how many drafts there are, with Approve All");
    await page.evaluate(() => { const T = window.__sbProStudy; T.ui.tab = "courses"; T.ui.courseId = "c1"; T.render(); });
    await page.waitForSelector(".mk-drafts.mk-course");
    ok(/4 drafts to approve/.test(await page.textContent(".mk-course")), "the course page: 4 drafts to approve");
    await page.click('.mk-course [data-act="mk-review"]');
    await page.waitForSelector("dialog[open] .lc-check");
    ok(true, "Review opens Check Draft Cards");
    await page.evaluate(() => document.querySelector("#dlg").close());
    ok(!page.errs.length, "no page errors: " + page.errs.join(" | "));
    await ctx.close();
  }

  /* The Prep Plan's Make Cards step, a new file's prompt, phone */
  {
    const {ctx, page} = await F.mk(browser, 390, 844, {ai: true});
    await page.evaluate(() => SBPREP.open("ex1"));
    await page.waitForSelector('dialog[open] [data-pp="gen"]');
    await page.click('dialog[open] [data-pp="gen"]');
    await page.waitForSelector("dialog[open] .mk-sheet");
    ok(JSON.stringify(await page.$$eval('.mk-topic[aria-pressed="true"]', bs => bs.map(b => b.textContent))) === '["Waves"]', "the Prep Plan's Make Cards on Waves opens Make Cards on Waves");
    ok(await F.dlgScroll(page) && await F.noHScroll(page), "no sideways scrolling at 390px");
    ok(await page.$eval(".mk-kind", l => l.scrollWidth <= l.clientWidth + 1), "the Flashcards label isn't clipped");
    await page.evaluate(() => document.querySelector("#dlg").close());
    // a new reading in the course
    await page.evaluate(() => { const st = window.__sbProStudy.state(); st.files.fx = {id: "fx", name: "Week 6 Waves slides.pptx", courseId: "c1", folderId: "other", kind: "file", taskIds: [], desc: "", url: "", revs: [{assetId: "a-x", name: "Week 6 Waves slides.pptx", size: 1000, type: "application/vnd.openxmlformats-officedocument.presentationml.presentation", at: 1}]}; window.__sbProStudy.render(); });
    await page.waitForFunction(() => /Make Cards for the Midterm/.test((document.querySelector("#toastMsg") || {}).textContent || ""), null, {timeout: 5000});
    ok(/New slides in PHYS 101\. Make Cards for the Midterm\?/.test(await page.textContent("#toastMsg")), "a new file in the course: New slides in PHYS 101. Make Cards for the Midterm?");
    ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
    await ctx.close();
  }

  /* Free */
  {
    const {ctx, page} = await F.mk(browser, 1280, 900, {ai: true, free: true});
    await page.evaluate(() => SBCARDS.make({courseId: "c1"}));
    await page.waitForSelector("dialog[open] .mk-sheet");
    ok(await page.locator('[data-mk-tab="link"] .pro-badge, [data-mk-tab="link"] .free-tag').count() === 1, "free: the Link tab carries its free or Pro tag");
    ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
    await ctx.close();
  }
  await browser.close(); console.log(n + " checks passed");
})().catch(e => { console.error(e); process.exit(1); });
