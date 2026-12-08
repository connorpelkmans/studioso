// Browser test for the Prep Plan's booked Mock Exams and the Topic Map view: node tests/topic-map.e2e.js [screenshot dir]
// (the booking rules themselves are unit tested in tests/examprep.test.js)
const path = require("path"), fs = require("fs"), assert = require("assert"), os = require("os");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "sbtmap-"));
fs.mkdirSync(OUT, {recursive: true});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const txt = (page, sel) => page.locator(sel).first().innerText().then(t => t.replace(/\s+/g, " ").trim());
const auto = async page => { if (await page.locator('#ppBody [data-pp="pick-auto"]').count()) { await page.click('#ppBody [data-pp="pick-auto"]'); await page.waitForTimeout(300); } };
const replan = async page => {
  await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
  const rp = page.locator('#dlg [data-pp="replan"]').last(); if (await rp.count()) { await rp.click(); await page.waitForTimeout(400); }
  await auto(page);
  await page.click("#ppCreate"); await page.waitForTimeout(600);
  await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
};
const mocks = async page => (await F.store(page)).tasks.filter(t => t.prepFor === "ex1" && t.kind === "past" && t.status !== "done").map(t => t.due).sort();
// the element right before the Mock Exam card is the forecast
const underForecast = page => page.evaluate(() => { const m = document.querySelector("#ppBody .pp-mock"), p = m && m.previousElementSibling; return !!(p && /Exam Day Forecast/.test(p.innerText)); });

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // a midterm 10 days out: one Mock Exam, 5 days before
    {
      console.log("== Mock Exam booked (midterm)");
      const {page} = await F.mk(browser, 1280, 900);
      await replan(page);
      ok(JSON.stringify(await mocks(page)) === JSON.stringify([F.plus(5)]), "re-planning 10 days out books one Mock Exam, 5 days before: " + (await mocks(page)).join());
      const s = (await F.store(page)).tasks.find(t => t.prepFor === "ex1" && t.kind === "past");
      ok(s.type === "Study" && s.hours >= 40 / 60, "a timed practice session of 40 minutes or more: " + s.hours + "h");
      ok(await page.locator("#ppBody .pp-mock").count() === 1 && await underForecast(page), "the Mock Exam card sits directly under the forecast: " + await page.evaluate(() => { const m = document.querySelector("#ppBody .pp-mock"), p = m && m.previousElementSibling; return p ? p.className + " " + p.innerText.slice(0, 80) : String(!!m); }));
      const card = await txt(page, "#ppBody .pp-mock");
      ok(/Booked/i.test(card) && /Fri, Oct 9/.test(card) && /\d+ min/.test(card), "it shows the booking: Booked, its day and length: " + card);
      ok(!/Mock Exam/.test(await page.evaluate(() => { const x = document.querySelector("#ppBody .pp-extra"); return x ? x.innerText : ""; })) && await page.locator('#ppBody .pp-extra [data-act="mock-open"]').count() === 0, "and not under Extra Practice");
      ok(await page.locator('#ppBody .pp-mock [data-act="mock-book"]').count() === 0, "no Book link once one is booked");
      ok(await page.locator("#ppBody .pp-mock .btn.primary").count() === 0, "the card adds no primary button (Re-Plan stays the one)");
      ok(/Mock Exam/.test(await page.evaluate(d => { const r = [...document.querySelectorAll("#ppBody .pp-day, #ppBody li")].find(x => x.querySelector(`[data-id]`) && /Mock Exam/.test(x.innerText)); return r ? r.innerText : ""; })), "the agenda names the session Mock Exam");
      await page.screenshot({path: path.join(OUT, "mock-card-1280.png")});
      ok(page.errs.length === 0, "no console errors: " + page.errs.join(" | "));
      await page.context().close();
    }
    // a final: a second one 2 days before; nothing booked: a Book link; 5 days out: none
    {
      console.log("== Mock Exams booked (final)");
      const seed = F.SEED(); seed.tasks[0].title = "Final Exam";
      const {page} = await F.mk(browser, 390, 844, {seed});
      await replan(page);
      ok(JSON.stringify(await mocks(page)) === JSON.stringify([F.plus(5), F.plus(8)]), "a final gets two: 5 days before and 2 days before: " + (await mocks(page)).join());
      ok((await page.locator("#ppBody .pp-mock-run").count()) === 2, "the card lists both");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "fits the phone");
      await page.screenshot({path: path.join(OUT, "mock-card-final-390.png")});
      await page.context().close();
    }
    {
      const seed = F.SEED(); seed.tasks[0].weight = 30;
      seed.tasks.forEach(t => { if (t.id === "ex1") { t.due = t.start = t.prep.examDue = F.plus(5); } });
      seed.tasks = seed.tasks.filter(t => !t.prepFor);
      const {page} = await F.mk(browser, 1280, 900, {seed});
      await replan(page);
      ok((await mocks(page)).length <= 1 && (await mocks(page)).every(d => d > F.plus(0) && d < F.plus(5)), "5 days out: at most one Mock Exam, never today and before the exam: " + (await mocks(page)).join());
      await page.context().close();
    }
    {
      console.log("== Book one");
      const {page} = await F.mk(browser, 1280, 900);
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      ok(await page.locator('#ppBody .pp-mock [data-act="mock-book"]').count() === 1 && /Book One 5 Days Before/.test(await txt(page, '#ppBody .pp-mock [data-act="mock-book"]')), "a plan with none booked offers: Book One 5 Days Before");
      await page.click('#ppBody .pp-mock [data-act="mock-book"]'); await page.waitForTimeout(400);
      ok(JSON.stringify(await mocks(page)) === JSON.stringify([F.plus(5)]) && /Mock Exam booked for/.test(await txt(page, "#toast")), "it books one 5 days before and says so: " + await txt(page, "#toast"));
      ok(/Booked/i.test(await txt(page, "#ppBody .pp-mock")), "the card shows it");
      await page.context().close();
    }
    // free: the card says what's free
    {
      const {page} = await F.mk(browser, 390, 844, {free: true});
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      ok(/1 free this term/i.test(await txt(page, "#ppBody .pp-mock")), "free: the Mock Exam card says one is free this term: " + await txt(page, "#ppBody .pp-mock"));
      await page.context().close();
    }

    // the Topic Map: List / Map
    for (const [W, H] of [[1280, 900], [390, 844]]) {
      console.log("== Topic Map, " + W + " wide");
      // cards studied, some missed, so Kinematics and Forces have a level; Waves has nothing
      const seed = F.SEED(); seed.decks[0].cards.forEach(c => { if (!c.img && !c.draft) { c.seen = 4; c.wrong = ["k5", "k7"].includes(c.id) ? 3 : 0; c.right = ["k5", "k7"].includes(c.id) ? 1 : 4; c.box = ["k5", "k7"].includes(c.id) ? 0 : 3; } });
      const {page} = await F.mk(browser, W, H, {seed});
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      ok(await page.locator('#ppBody .tm-sw [data-v="list"][aria-pressed="true"]').count() === 1 && await page.locator("#ppBody .tm-list").count() === 1, "What's on Your Midterm starts as the list, with a List / Map switch");
      await page.click('#ppBody .tm-sw [data-v="map"]'); await page.waitForTimeout(300);
      ok(await page.locator("#ppBody .tm-svg").count() === 1 && await page.locator("#ppBody .tm-list").count() === 0, "Map draws the map instead");
      const nodes = await page.evaluate(() => [...document.querySelectorAll("#ppBody .tm-node")].map(g => ({id: g.dataset.topic, cls: g.getAttribute("class"), sats: g.querySelectorAll(".tm-sat").length, label: g.getAttribute("aria-label")})));
      ok(nodes.length === 3 && /Midterm/.test(await page.textContent("#ppBody .tm-exam")), "a node for each topic, round the exam");
      const lvOf = id => (/l-(\w+)/.exec(nodes.find(x => x.id === id).cls) || [])[1];
      ok(lvOf("t3") === "none" && ["weak", "ok", "strong"].includes(lvOf("t1")) && ["weak", "ok", "strong"].includes(lvOf("t2")), "coloured by level (Waves, with nothing checked, is Not checked): " + nodes.map(x => x.id + " " + lvOf(x.id)).join(", "));
      ok(nodes.find(x => x.id === "t1").sats === 2 && nodes.find(x => x.id === "t2").sats === 1 && nodes.find(x => x.id === "t3").sats === 0, "linked decks and notes are satellites (Kinematics: a deck and a note)");
      ok(nodes.every(x => /linked/.test(x.label)) && await page.locator('#ppBody .tm-node[role="button"][tabindex="0"]').count() === 3, "each topic is a button with a spoken label");
      const next = await page.locator("#ppBody .tm-node.is-next").getAttribute("data-topic");
      ok(next && await page.locator("#ppBody .tm-pick .tm-nexttag").count() === 1, "the Do Next topic is ringed and shown under the map first");
      ok(/Based on|No checks yet/.test(await txt(page, "#ppBody .tm-pick .tm-basis")) && await page.locator("#ppBody .tm-pick .tm-acts button").count() >= 1, "with its basis line and its next step");
      await page.click('#ppBody .tm-node[data-topic="t3"]'); await page.waitForTimeout(250);
      ok(/^Waves/.test(await txt(page, "#ppBody .tm-pick .tm-name")) && /No checks yet/.test(await txt(page, "#ppBody .tm-pick .tm-basis")) && /nothing to study it with yet/.test(await txt(page, "#ppBody .tm-pick .tm-basis")), "tapping Waves shows its basis line: " + await txt(page, "#ppBody .tm-pick .tm-basis"));
      ok(await page.locator('#ppBody .tm-node[data-topic="t3"][aria-pressed="true"]').count() === 1, "and marks it picked");
      await page.focus('#ppBody .tm-node[data-topic="t2"]'); await page.keyboard.press("Enter"); await page.waitForTimeout(250);
      ok(/^Forces/.test(await txt(page, "#ppBody .tm-pick .tm-name")) && await page.evaluate(() => document.activeElement && document.activeElement.dataset.topic === "t2"), "Enter on a topic picks it, and keeps the focus there");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "the map fits, no sideways scroll");
      const box = await page.locator("#ppBody .tm-svg").boundingBox();
      ok(box.width <= W && box.height < box.width * 1.1, "the map is no taller than it is wide: " + Math.round(box.width) + "x" + Math.round(box.height));
      await page.screenshot({path: path.join(OUT, `topic-map-${W}.png`)});
      // the choice is kept
      await F.act(page, "close"); await page.waitForTimeout(200);
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      ok(await page.locator("#ppBody .tm-svg").count() === 1 && await page.locator('#ppBody .tm-sw [data-v="map"][aria-pressed="true"]').count() === 1, "the Map choice is kept the next time");
      await page.click('#ppBody .tm-sw [data-v="list"]'); await page.waitForTimeout(250);
      ok(await page.locator("#ppBody .tm-list .tm-row").count() === 3, "and List brings the rows back");
      ok(page.errs.length === 0, "no console errors: " + page.errs.join(" | "));
      await page.context().close();
    }
    console.log(`\ntopic-map.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
