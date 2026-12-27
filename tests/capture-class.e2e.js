// node tests/capture-class.e2e.js
// Capture This Class (99-pro.js, 99-class-sessions.js, 99-pro-moments.js, 01-ai-study.js): the three ways in (Record This Class, Add
// Photos, Add Slides or Notes) make the same saved class, and the class-to-exam chain runs on it by itself. The course header keeps
// Record This Class in sight on a phone; the saved class shows its summary right there, with Listen when that's in the app; the
// recorder's save sheet has no empty transcript box and keeps one primary; the free captured class lets the chain run too.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

const TR = "Today we look at waves. A wave carries energy from place to place without carrying matter. Wave speed equals frequency times wavelength. Transverse waves move at right angles to the direction of travel, and longitudinal waves move along it.";
const SUMMARY = {overview: "Waves carry energy without carrying matter.", sections: [{heading: "Wave basics", points: ["A wave carries energy without carrying matter", "Wave speed equals frequency times wavelength"]}], terms: [{term: "Frequency", def: "How many waves pass a point each second"}], takeaways: ["Speed equals frequency times wavelength"]};
// the AI's answer, by what was asked
function reply(body){
  const s = JSON.stringify(body || {});
  if (/Transcribe it/.test(s) || /inline_data/.test(s)) return {text: TR};
  if (/tidy the raw transcript/.test(s)) return {text: "## Waves\n\n" + TR};
  if (/detailed but compact summary/.test(s)) return SUMMARY;
  if (/lecture study notes into flashcards/.test(s)) return {cards: [
    {front: "What does a wave carry?", back: "Energy, not matter", quote: "A wave carries energy from place to place without carrying matter"},
    {front: "Wave speed equals?", back: "Frequency times wavelength", quote: "Wave speed equals frequency times wavelength"}]};
  if (/into a student's study notes/.test(s)) return {title: "Waves", summary: "Waves.", sections: [{heading: "Waves", points: ["Wave speed equals frequency times wavelength"]}]};
  return {};
}
// PHYS 101 meets Sun, Tue, Thu 9:55 to 10:45; the fixture's now is Sunday 10:00, so a class is on
const seed = () => { const s = F.SEED(); s.courses[0].meetings = [{id: "m1", kind: "Lecture", days: [0, 2, 4], start: "09:55", end: "10:45", where: "Hall A"}]; s.courses[0].classDates = {from: F.plus(-40), until: F.plus(40)}; return s; };
const mk = async (browser, w, h, o) => {
  const r = await F.mk(browser, w, h, Object.assign({seed: seed()}, o));
  r.ctx.aiReply = () => reply(r.ctx.aiCalls[r.ctx.aiCalls.length - 1]);
  await r.ctx.grantPermissions(["microphone"]);
  return r;
};
const S = page => page.evaluate(() => JSON.parse(JSON.stringify(window.__sbProStudy.state())));
const lectures = async page => Object.values((await S(page)).files).filter(f => f.folderId === "lectures");
const openClasses = async page => {
  await page.evaluate(() => { const H = window.__sbProStudy; if (document.querySelector("#dlg").open) document.querySelector("#dlg").close(); const u = H.ui || window.ui; u.tab = "courses"; u.courseId = "c1"; u.courseTab = "lectures"; u.courseTabFor = "c1"; H.render(); });
  await page.waitForSelector(".cls-tab");
};
const addSlides = async (page, text) => {
  await page.click('.cls-cap [data-act="lec-slides"]'); await page.waitForSelector("#lecAddText");
  await page.fill("#lecAddText", text); await page.click("#lecAddGo");
};

(async () => {
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"]});
  try {
    {
      // a phone, Pro, with AI
      const {ctx, page} = await mk(browser, 390, 844, {ai: true});
      await page.evaluate(() => { window.__heard = []; window.SBLISTEN = {open: o => { window.__heard.push(o); }}; });
      await openClasses(page);
      const head = await page.evaluate(() => { const b = document.querySelector('.c2-head [data-act="lec-open"]'); if (!b) return null; const r = b.getBoundingClientRect(); return {t: b.textContent.trim(), shown: r.width > 0 && r.height > 0 && !b.closest("details:not([open]), [hidden]")}; });
      ok(head && head.shown && /Lecture Capture/.test(head.t), "on a phone, the course header keeps Lecture Capture in sight, not under More: " + JSON.stringify(head));
      ok(/Your Midterm \(Oct 14\) covers \d+ class(es)?\./.test(await page.textContent(".cls-tab")), "the Classes tab says how many classes the next exam covers");
      await addSlides(page, TR);
      await page.waitForFunction(() => Object.values(window.__sbProStudy.state().files).some(f => f.folderId === "lectures" && f.lec && f.lec.note), null, {timeout: 15000});
      let L = (await lectures(page))[0];
      ok(L && L.lec.src === "paste" && L.courseId === "c1" && /^2026-10-04\|09:55\|/.test(L.cls || "") && L.tr.text === TR, "Add Slides or Notes saves a class entry for the class on now, with its text: " + JSON.stringify(L && {src: L.lec.src, cls: L.cls}));
      ok(/Waves carry energy/.test(L.lec.sum), "its summary is written");
      const st = await page.evaluate(id => window.SBLC.status(id), L.id);
      ok(st && st.note && st.exam && st.exam.title === "Midterm", "and the class-to-exam chain runs on it by itself, toward the Midterm: " + JSON.stringify(st && {note: !!st.note, cards: st.cards, exam: st.exam && st.exam.title}));
      await openClasses(page);
      const row = await page.evaluate(() => { const r = document.querySelector(".cls-row.is-today"); return r ? r.innerText.replace(/\s+/g, " ") : ""; });
      ok(/Notes/.test(row), "today's row in the Classes tab shows the class has notes: " + row);
      ok(await F.noHScroll(page), "the Classes tab fits a phone");
      // the saved class: summary inline, Listen, one primary, the rare actions under More
      await F.act(page, "lec-view", L.id); await page.waitForSelector("#dlg .lec-sumv");
      ok(/Waves carry energy/.test(await page.textContent("#dlg .lec-sumv")), "the class opens on its summary");
      ok(/Listen, 1 min/.test(await page.textContent("#dlg .lec-sumv [data-act=\"lec-listen\"]")), "with Listen, and about how long it takes");
      await page.click('#dlg [data-act="lec-listen"]'); await page.waitForTimeout(200);
      const heard = await page.evaluate(() => window.__heard);
      ok(heard.length === 1 && /Waves carry energy/.test(heard[0].text) && heard[0].title === L.name, "Listen hands the summary and the class's name to Listen");
      ok(await page.locator("#dlg .lec-vfoot .btn.primary").count() === 1 && await page.locator("#dlg .lec-vfoot > .btn:not(.primary)").count() === 0, "one primary in its footer (Done), nothing else beside it but More");
      await page.click("#dlg .lec-more > summary");
      ok(await page.locator('#dlg .lec-more [data-act="lec-ren"]').isVisible() && await page.locator('#dlg .lec-more [data-act="lec-del"]').isVisible(), "More holds Rename and Delete");
      ok(await page.locator("#dlg .btn.primary").count() === 1, "one primary on the whole page, the chain's steps included");
      ok(await F.dlgScroll(page), "the saved class fits a phone");
      // recording: Save is the primary, and with AI the transcript is written as soon as recording stops
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(300); await page.evaluate(() => window.SBPRO.openRecorder("c1"));
      await page.waitForSelector('[data-act="lec-start"]'); if (await page.locator("#lecCap").count()) await page.uncheck("#lecCap");
      await page.click('[data-act="lec-start"]'); await page.waitForSelector(".lec-live", {timeout: 8000}).catch(async e => { console.log("DBG", (await page.textContent("#dlg")).slice(0, 400), page.errs); throw e; }); await page.waitForTimeout(1500);
      await page.click('[data-act="lec-stop"]');
      await page.waitForFunction(() => { const t = document.getElementById("lecText"); return t && t.value.includes("Today we look at waves"); }, null, {timeout: 15000});
      const sheet = await page.textContent("#dlg");
      ok(!/Mochi|tidies/.test(sheet), "the save sheet speaks plainly (no mascot or jargon)");
      ok(await page.locator("#dlg .btn.primary").count() === 1 && /Save Class/.test(await page.textContent("#dlg .btn.primary")), "its one primary is Save Class");
      await page.evaluate(() => document.querySelector("#dlg").close());
      ok(!page.errs.length, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // without AI: no empty transcript box, and typing notes is one tap away
      const {ctx, page} = await mk(browser, 390, 844, {});
      await page.evaluate(() => window.SBPRO.openRecorder("c1"));
      await page.waitForSelector('[data-act="lec-start"]'); if (await page.locator("#lecCap").count()) await page.uncheck("#lecCap");
      await page.click('[data-act="lec-start"]'); await page.waitForSelector(".lec-live", {timeout: 8000}); await page.waitForTimeout(1200);
      await page.click('[data-act="lec-stop"]'); await page.waitForSelector("#lecName", {timeout: 8000});
      ok(await page.locator("#lecText").count() === 0 && /No transcript yet/.test(await page.textContent("#lecNoTr")), "with no transcript, there's no empty box: it says No transcript yet");
      await page.click('#lecNoTr [data-act="lec-type"]'); await page.waitForSelector("#lecText");
      ok(await page.evaluate(() => document.activeElement && document.activeElement.id === "lecText"), "Type Notes Instead opens the box, ready to type");
      await page.evaluate(() => document.querySelector("#dlg").close());
      ok(!page.errs.length, "no console errors (no AI): " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // the free plan, desktop: the free captured class runs the whole chain, and the Add Photos sheet is for this class
      const {ctx, page} = await mk(browser, 1280, 900, {ai: true, free: true});
      await page.waitForSelector(".pmo-card");
      ok(/2 free this month/.test(await page.textContent(".pmo-card")) && await page.locator('.pmo-card [data-act="lec-photos"]').count() === 1, "free: the class card shows, with how much is free, and Add Photos");
      await page.click('.pmo-card [data-act="lec-photos"]'); await page.waitForSelector("#dlg");
      ok(/Add Photos of This Class/.test(await page.textContent("#dlg")), "Add Photos opens the photo reader for this class");
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.waitForTimeout(200);
      await openClasses(page);
      // pasted notes alone: free and unlimited, kept as the class's notes (no AI summary, no free class used)
      await page.click('.cls-cap [data-act="lec-slides"]'); await page.waitForSelector("#lecAddText");
      ok(/pasted notes are saved free/.test(await page.textContent(".lec-add")), "free: the sheet says pasted notes are free and a slides file uses a free class");
      await page.fill("#lecAddText", TR); await page.click("#lecAddGo");
      await page.waitForFunction(() => Object.values(window.__sbProStudy.state().files).some(f => f.folderId === "lectures"), null, {timeout: 15000});
      await page.waitForTimeout(800);
      const P0 = (await lectures(page))[0];
      ok(P0.tr && P0.tr.text.includes("Wave speed") && !P0.lec.taste && !P0.lec.sum, "free: pasted notes are saved as the class's notes, without the AI summary");
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("lecture")) === 2, "and they use none of the 2 free classes this month");
      await openClasses(page);
      await addSlides(page, "Second class: " + TR);
      await page.waitForFunction(() => Object.values(window.__sbProStudy.state().files).filter(f => f.folderId === "lectures").length === 2, null, {timeout: 15000});
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("lecture")) === 2, "pasting notes again is still free");
      // a slides file (with notes): read into the summary, and it uses a free class as a recording does
      await openClasses(page);
      await page.click('.cls-cap [data-act="lec-slides"]'); await page.waitForSelector("#lecAddText");
      await page.setInputFiles('.lec-add input[type=file]', {name: "waves.txt", mimeType: "text/plain", buffer: Buffer.from(TR)});
      await page.fill("#lecAddText", TR); // the file's own text isn't read in this test, so notes go with it
      await page.click("#lecAddGo");
      await page.waitForFunction(() => Object.values(window.__sbProStudy.state().files).some(f => f.folderId === "lectures" && f.lec && f.lec.note), null, {timeout: 15000});
      const L = (await lectures(page)).find(f => f.lec.src === "slides");
      ok(L && L.lec.taste === true && L.lec.note, "free: a slides file makes a free captured class, marked as such, and its chain runs too");
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("lecture")) === 1, "and it used one of the 2 free captured classes this month");
      ok(!page.errs.length, "no console errors (free): " + page.errs.join(" | "));
      await ctx.close();
    }
  } finally { await browser.close(); }
  console.log(`\ncapture-class.e2e: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
