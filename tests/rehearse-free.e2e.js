// node tests/rehearse-free.e2e.js (Playwright + Chromium, fake microphone, speech recognition and AI stood in for)
// Rehearse on the free plan, from a presentation task (owner decision; the rules are in 99-present.js, the numbers in 10-plan.js):
// - FREE_PRESENTATIONS (1) a term: the first counted run of a talk claims it, bound to its task ({term, taskId, presentationId,
//   claimedAt, dueAtClaim}); that talk gets every Rehearse tool with unlimited runs: recording, stats, Since your last run,
//   coaching, Check Against Rubric and booking
// - a second talk keeps timing, the slide plan, the Ready card and booking; its recording stats, coaching, Since your last run and
//   Check Against Rubric are behind the shared locked look, over that run's real tile labels
// - a claimed talk can't be re-linked to another task; new slides for it are a new version ("New version: <date>"); slides that
//   look like another talk are asked about once ("Yes, Same Talk" / "It's a Different Talk"), at most 2 "same" answers
// - REHEARSE_FREE_BASICS false: a talk set up after the claim opens the locked look instead of the stage
// Screenshots: SHOTS=<folder> node tests/rehearse-free.e2e.js (deviceScaleFactor 2)
const assert = require("assert"), path = require("path"), fs = require("fs");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
const FX = path.join(__dirname, "fixtures"), SHOTS = process.env.SHOTS || "";
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const shot = async (page, name) => { if (SHOTS) { await page.evaluate(() => { const t = document.querySelector("#toast"); if (t) t.style.visibility = "hidden"; }); await page.waitForTimeout(100); fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, name + ".png")}); await page.evaluate(() => { const t = document.querySelector("#toast"); if (t) t.style.visibility = ""; }); } };
const txt = (page, q) => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, q);
const seed = () => { const s = F.SEED();
  s.tasks.push({id: "pr1", title: "Final Presentation", courseId: "c1", type: "Assignment", start: F.plus(0), due: F.plus(5), hours: 1, status: "todo", priority: "high",
    notes: "Talk on teen sleep, 5 to 7 minutes.", rubricText: "- A clear opening that says what the talk covers (5 points)\n- Uses evidence for each claim (10 points)"});
  s.tasks.push({id: "pr2", title: "Seminar Talk", courseId: "c1", type: "Assignment", start: F.plus(0), due: F.plus(8), hours: 1, status: "todo", priority: "med",
    notes: "Seminar presentation, 5 to 7 minutes.", rubricText: "- Clear structure (5 points)\n- Good evidence (5 points)"});
  return s; };
// a PDF of another talk entirely (three pages of text), for a file swap that doesn't look like the same talk
function otherPdf(){
  const pages = [["The Coral Reef Crisis", "BIO 110 seminar"], ["Ocean warming", "Warmer seas stress the coral"], ["Bleaching", "The coral turns white and can die"]];
  const objs = [], add = s => { objs.push(s); return objs.length; };
  const cat = add(""), pagesId = add(""), font = add("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>"), kids = [];
  for (const [a, b] of pages) {
    const st = `BT /F1 36 Tf 60 400 Td (${a}) Tj ET BT /F1 22 Tf 60 340 Td (${b}) Tj ET`;
    const c = add(`<< /Length ${st.length} >>\nstream\n${st}\nendstream`);
    kids.push(add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 960 540] /Contents ${c} 0 R /Resources << /Font << /F1 ${font} 0 R >> >> >>`));
  }
  objs[cat - 1] = `<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId - 1] = `<< /Type /Pages /Kids [${kids.map(k => k + " 0 R").join(" ")}] /Count ${kids.length} >>`;
  let out = "%PDF-1.4\n"; const offs = [];
  objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const x = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root ${cat} 0 R >>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(out, "latin1");
}
const SR = () => { window.SpeechRecognition = class { start(){ const me = this; me.iv = setInterval(() => { const k = (window.__srN = (window.__srN || 0) + 1); const res = [{0: {transcript: (k % 3 ? "" : "um ") + "teens sleep less than they need " + k}, isFinal: true, length: 1}]; me.onresult && me.onresult({resultIndex: 0, results: res}); }, 1200); } stop(){ clearInterval(this.iv); this.onend && this.onend(); } }; };
async function open(browser, w, h){
  const {ctx, page} = await F.mk(browser, w, h, {ai: true, free: true, seed: seed(), dsf: SHOTS ? 2 : 1});
  await ctx.grantPermissions(["microphone"]); await ctx.addInitScript(SR);
  await page.evaluate(() => localStorage.setItem("studyboard:pace", JSON.stringify({seen: [], no: {}})));
  await page.reload(); await page.waitForFunction(() => window.__sbProStudy && window.SBPRESENT && window.SBPRESENT.loaded(), null, {timeout: 20000});
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(600);
  return {ctx, page};
}
const run = async (page, ms) => {
  await page.click('#prStage [data-act="pr-play"]'); await page.waitForTimeout(ms);
  await page.evaluate(() => document.querySelector('#prStage .pr-th[data-i="5"]').click()); await page.waitForTimeout(300);
  await page.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 4000; });
  await page.evaluate(() => document.querySelector('#prStage [data-act="pr-end"]').click()); await page.waitForSelector(".pr-rrow", {timeout: 20000}); await page.waitForTimeout(900);
  await page.evaluate(() => document.querySelectorAll(".scr-rw").forEach(x => { try { x.hidePopover(); } catch (e) {} x.remove(); }));
};
const setup = async (page, taskId, file) => {
  await F.act(page, "pr-rehearse", taskId); await page.waitForSelector("#prFile", {state: "attached"});
  const note = await txt(page, "dialog[open] .pr-freenote");
  await page.setInputFiles("#prFile", file); await page.waitForSelector(".pr-picked", {timeout: 15000});
  await page.click('[data-act="pr-create"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(500);
  return note;
};
const closeStage = page => page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const x = document.querySelector('#prStage [data-act="pr-close"], #prStage .pr-ready-x'); if (x) x.click(); });
const prims = page => page.evaluate(() => [...document.querySelectorAll("#prStage .btn.primary, dialog[open] .btn.primary")].filter(b => b.offsetParent).map(b => b.textContent.trim()));
const presOf = (page, tid) => page.evaluate(tid => (window.SBPRESENT.list().find(p => p.taskId === tid) || {}).id || "", tid);

(async () => {
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  const other = otherPdf();
  try {
    for (const [w, h, tag] of [[1280, 900, "desktop"], [390, 844, "phone"]]) {
      const {ctx, page} = await open(browser, w, h);
      ctx.aiReply = {summary: "A clear run with good evidence.", clarity: "Your opening said what the talk covers.", rushed: [{slide: 4, why: "The research slide went by fast."}], cuts: [{slide: 5, cut: "Drop the second example."}], tip: "Pause after each claim."};
      // ---------- the free talk ----------
      const note1 = await setup(page, "pr1", FX + "/present-deck.pptx");
      ok(/Your free presentation this term/.test(note1), `${tag}: setup says the first talk rehearsed all the way through is the free one: ${note1}`);
      ok(/becomes your free presentation this term/.test(await txt(page, "#prReady .pr-free-note")), `${tag}: the Ready card says so once`);
      await run(page, 14000);
      const p1 = await presOf(page, "pr1");
      const cl = await page.evaluate(() => window.SBPRESENT.free.claims());
      ok(cl.length === 1 && cl[0].taskId === "pr1" && cl[0].presentationId === p1 && cl[0].dueAtClaim === F_PLUS5, `${tag}: claimed on the task: ` + JSON.stringify(cl));
      await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play"); await page.waitForTimeout(400);
      ok(/every Rehearse tool until/.test(await txt(page, "#prReady .pr-free-note")) && /Book 2 Rehearsals/.test(await txt(page, "#prReady .pr-book")), `${tag}: the free talk's Ready card: every tool until its date, and booking: ` + await txt(page, "#prReady .pr-free-note"));
      await run(page, 14000);
      await page.click(".pr-coach-btn"); await page.waitForSelector("#prCoach:not([hidden]) .pr-coach-h", {timeout: 15000}); await page.waitForTimeout(400);
      const all = await page.evaluate(() => ({stats: [...document.querySelectorAll(".pr-stats .pr-stat > span:first-child")].map(x => x.textContent.trim()), since: !!document.querySelector(".pr-since:not(.pr-peek-since)"), coach: !!document.querySelector("#prCoach .pr-coach-h"), rub: !!document.querySelector(".pr-rub-btn"), book: !!document.querySelector(".pr-book"), peek: !!document.querySelector(".pr-rv-peek")}));
      ok(all.stats.includes("Pace") && all.stats.includes("Filler words") && all.since && all.coach && all.rub && !all.peek, `${tag}: the free talk's results: stats, Since your last run, coaching and Check Against Rubric: ` + JSON.stringify(all));
      ok((await prims(page)).length === 1 && await F.noHScroll(page), `${tag}: one primary button, nothing scrolls sideways`);
      await page.evaluate(() => { const s = document.querySelector("#prStage"); if (s) s.scrollTop = 0; });
      await shot(page, `rehearse-free-talk-results-${tag}`);
      await page.evaluate(() => { const e = document.querySelector(".pr-stats"); if (e) e.scrollIntoView({block: "start"}); }); await page.waitForTimeout(200);
      await shot(page, `rehearse-free-talk-results-tools-${tag}`);
      // bound to its task
      ok(await page.evaluate(id => window.SBPRESENT.relink(id, "pr2") === false && window.SBPRESENT.list().find(p => p.id === id).taskId === "pr1", p1), `${tag}: the free talk can't be re-linked to another task`);
      await closeStage(page); await page.waitForTimeout(300);
      // ---------- a second talk ----------
      const note2 = await setup(page, "pr2", FX + "/present-deck.pdf");
      ok(/Timing, the slide plan and booking rehearsals are free/.test(note2), `${tag}: the second talk's setup says what stays free: ${note2}`);
      ok(/PRO/.test(await txt(page, "#prReady .pr-tog:has(#prRecOn) b")) && await page.locator('#prReady [data-act="pr-plan"]').count() === 1 && /Book 2 Rehearsals/.test(await txt(page, "#prReady .pr-book")), `${tag}: Record Me is PRO; the plan and booking stay`);
      await shot(page, `rehearse-second-talk-ready-${tag}`);
      await run(page, 6000);
      await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play"); await page.waitForTimeout(400);
      await run(page, 6000);
      const lk = await page.evaluate(() => { const p = document.querySelector(".pr-rv-peek"); return p ? {btns: [...p.querySelectorAll(".pro-peek-cta button")].map(b => b.textContent.trim()), labels: [...p.querySelectorAll(".pr-stat > span:first-child, .pr-stat > b, .pr-since > b")].map(x => x.textContent.trim()), badge: !!p.querySelector(".pro-peek-cta .pro-badge, .pro-peek-cta [class*=badge]"), inert: p.querySelector(".pro-peek-in").hasAttribute("inert")} : null; });
      ok(lk && lk.inert && lk.btns.length === 1 && ["Pace", "Filler words", "Words", "Since your last run", "Coach Feedback", "Check Against Rubric"].every(l => lk.labels.includes(l)), `${tag}: the second talk's results: the shared locked look over its tiles, with one button: ` + JSON.stringify(lk));
      ok(await page.locator(".pr-rrow").count() === 6 && (await prims(page)).length === 1 && await F.noHScroll(page), `${tag}: the time on each slide stays, one primary button, it fits`);
      await page.evaluate(() => { const e = document.querySelector(".pr-rv-peek"); if (e) e.scrollIntoView({block: "start"}); }); await page.waitForTimeout(200);
      await shot(page, `rehearse-second-talk-locked-${tag}`);
      await closeStage(page); await page.waitForTimeout(300);
      // ---------- file swaps on the free talk ----------
      const b64 = other.toString("base64"), same = fs.readFileSync(FX + "/present-deck.pdf").toString("base64");
      const swap = (bytes, name) => page.evaluate(([b, nm, id]) => { const u8 = Uint8Array.from(atob(b), c => c.charCodeAt(0)); window.__swapRes = undefined; window.__swap = window.SBPRESENT.replaceSlides(window.SBPRESENT.list().find(p => p.id === id), u8, nm); window.__swap.then(r => { window.__swapRes = r; }); }, [bytes, name, p1]);
      // the question, or (when nothing is asked) the swap's result
      const asked = async () => { await page.waitForFunction(() => document.querySelector("#askDlg[open]") || window.__swapRes !== undefined, null, {timeout: 20000}); await page.waitForTimeout(300); return page.evaluate(() => document.querySelector("#askDlg[open]") ? "asked" : "result " + window.__swapRes + " " + ((document.querySelector("#toast") || {}).textContent || "")); };
      await swap(same, "Teen Sleep v2.pdf");
      const a0 = await asked();
      ok(a0.startsWith("result same"), `${tag}: a new version of the same talk: no question: ` + a0);
      await swap(b64, "Coral Reefs.pdf");
      const a1 = await asked(); ok(a1 === "asked", `${tag}: slides of another talk: asked (${a1})`);
      const q = await page.evaluate(() => ({t: document.querySelector("#askDlg .sheet-body").innerText.trim(), b: [...document.querySelectorAll("#askDlg button")].map(b => b.textContent.trim()), prim: [...document.querySelectorAll("#askDlg .btn.primary")].length}));
      ok(q.t === "This looks like a different talk from Final Presentation. Is it a new version of the same talk?" && q.b.join("|") === "It's a Different Talk|Yes, Same Talk" && q.prim === 1, `${tag}: a deck that looks like another talk is asked about: ` + JSON.stringify(q));
      await shot(page, `rehearse-different-talk-question-${tag}`);
      await page.click("#askDlg #askNo"); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(400);
      const nw = await page.evaluate(id => { const L = window.SBPRESENT.list(); return {n: L.length, newFree: window.SBPRESENT.free.isFree(L[0].id), task: L[0].taskId, oldFree: window.SBPRESENT.free.isFree(id)}; }, p1);
      ok(nw.n === 3 && !nw.newFree && nw.oldFree && nw.task === "", `${tag}: It's a Different Talk: a new presentation under the normal rules; the free talk stays free: ` + JSON.stringify(nw));
      await closeStage(page); await page.waitForTimeout(300);
      for (let k = 0; k < 2; k++) {
        // (the coral deck over the sleep talk, then the sleep deck over the coral one: low overlap each time)
        if (k === 0) await swap(b64, "Coral Reefs.pdf"); else await swap(same, "Teen Sleep.pdf");
        ok(await asked() === "asked", `${tag}: asked again (${k + 1})`);
        await page.click("#askDlg #askYes"); await page.waitForFunction(() => window.__swapRes !== undefined, null, {timeout: 20000}); await page.waitForTimeout(300);
      }
      const sw = await page.evaluate(() => window.SBPRESENT.free.claims()[0].swaps);
      ok(sw.length === 2 && sw.every(x => x.answeredSame && x.swapAt > 0 && typeof x.overlap === "number" && x.overlap < 0.2), `${tag}: Yes, Same Talk keeps it free and records {swapAt, overlap, answeredSame}: ` + JSON.stringify(sw));
      await swap(b64, "Coral Reefs.pdf");   // a third low-overlap deck
      ok(await asked() === "asked", `${tag}: asked a third time`);
      ok(/Start a New Presentation\?/.test(await txt(page, "#askDlg")), `${tag}: after 2 "same" answers, the student is asked to start a new presentation: ` + await txt(page, "#askDlg"));
      await page.click("#askDlg #askNo"); await page.waitForTimeout(400);
      ok(await page.evaluate(id => window.SBPRESENT.free.isFree(id), p1), `${tag}: the free talk is still free, with its history`);
      await page.evaluate(id => { const b = document.createElement("button"); b.dataset.act = "pr-hist"; b.dataset.id = id; document.body.appendChild(b); b.click(); b.remove(); }, p1); await page.waitForTimeout(600);
      ok(/New version: /.test(await txt(page, ".pr-hlist")) && (await page.locator(".pr-hlist [data-act=pr-hrun]").count()) === 2, `${tag}: the history keeps its runs, marked New version: <date>`);
      await shot(page, `rehearse-free-talk-history-${tag}`);
      await closeStage(page); await page.waitForTimeout(300);
      // ---------- REHEARSE_FREE_BASICS off ----------
      await page.evaluate(() => { window.__sbPlanObj().REHEARSE_FREE_BASICS = false; });
      const p2 = await presOf(page, "pr2");
      ok(await page.evaluate(id => { const p = window.SBPRESENT.list().find(x => x.id === id); p.created = Date.now(); return true; }, p2), "(the second talk set up after the claim)");
      await F.act(page, "pr-rehearse", "pr2"); await page.waitForTimeout(900);
      const st = await page.evaluate(() => ({stage: !!document.querySelector("#prStage .pr-play"), look: !!document.querySelector('dialog[open] .sb-locked[data-locked="rehearse-talk"]'), btns: [...document.querySelectorAll("dialog[open] .btn.primary")].map(b => b.textContent.trim())}));
      ok(!st.stage && st.look && st.btns.length === 1, `${tag}: with the free basics off, a talk set up after the claim opens the locked look: ` + JSON.stringify(st));
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      await F.act(page, "pr-rehearse", "pr1"); await page.waitForSelector("#prStage .pr-play", {timeout: 15000});
      ok(true, `${tag}: the free talk still opens its stage`);
      await closeStage(page);
      ok(!page.errs.length, `${tag}: no page errors: ` + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\nrehearse-free: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
const F_PLUS5 = F.plus(5);
