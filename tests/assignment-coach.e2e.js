// node tests/assignment-coach.e2e.js (Playwright + Chromium, fake microphone, speech recognition and AI stood in for)
// The parts of an assignment working together: a typed draft and rubric are kept without a tap; a draft's progress isn't taken back by
// steps added later; work that isn't writing has no Writing Studio stage; a broken-down paper's steps say where the paper stands and
// Mark Step Done is only ever offered; Rubric Check shows a quote in the draft, checks a changed draft again at once and offers to tick
// the steps it meets; a talk with no slides can be rehearsed, its coach's tip comes back next time and its words go to Rubric Check;
// a worked question can be opened again; Fill In the Map asks for topics and ideas; every tab of Writing Studio fits a phone.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const txt = (page, q) => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, q);
const task = (page, id) => page.evaluate(id => window.__sbProStudy.state().tasks[id], id);
const RUBRIC = "- Thesis and argument (25 points)\n- Use of evidence, at least 4 sources (30 points)\n- Organization and flow (20 points)";
const BODY = "Sleep and Memory\n\nCollege students treat sleep as optional. Sleep helps memory because the brain replays what it learned during the night. " + "Every night of good sleep makes the day's learning easier to find again when an exam asks for it. ".repeat(12);
const DRAFT = BODY + "\n\nReferences\n\nDiekelmann, S., & Born, J. (2010). The memory function of sleep. Nature Reviews Neuroscience, 11(2), 114-126. https://doi.org/10.1038/nrn2762\n";
const CSL = {type: "article-journal", title: "The memory function of sleep", author: [{family: "Diekelmann", given: "Susanne"}, {family: "Born", given: "Jan"}], issued: {"date-parts": [[2010]]}, "container-title": "Nature Reviews Neuroscience", volume: "11", issue: "2", page: "114-126", DOI: "10.1038/nrn2762"};
const graded = better => ({summary: "A clear start.", criteria: [
  {n: 1, criterion: "Thesis and argument", status: "Strong", evidence: "College students treat sleep as optional.", suggestion: "Keep it."},
  {n: 2, criterion: "Use of evidence", status: better ? "OK" : "Weak", evidence: "the brain replays what it learned during the night", suggestion: "Cite a study here."},
  {n: 3, criterion: "Organization and flow", status: "Weak", evidence: "", suggestion: "Open each paragraph with its point."}]});
const COACH = {summary: "A clear run.", clarity: "Your opening said what the talk covers.", rushed: [{slide: 1, why: "It went by fast."}], cuts: [], tip: "Pause after each claim."};
const SOLVED = q => ({readable: true, subject: "Chemistry", question: q, kind: "calculation", idea: "Use the balanced equation.", steps: [{title: "Balance it", work: "CH4 + 2 O2", why: "Atoms are kept."}, {title: "Convert", work: "m = 32.9 g", why: "One for one."}], answer: "32.9 g", check: "", mistake: "", similar: null, note: ""});
const seed = () => { const s = F.SEED(), t = (id, title, o) => s.tasks.push(Object.assign({id, title, courseId: "c1", type: "Assignment", start: F.plus(0), due: F.plus(6), hours: 3, status: "todo", priority: "med", created: 1}, o));
  t("pap", "Research Paper: Sleep", {notes: "Write a 230 word paper. Cite at least 1 source."});
  t("big", "Term Essay", {notes: "At least 100 words, with sources.", breakdownParent: true}); t("b1", "Write the first draft", {type: "Project", breakdownOf: "big", step: "1/2", due: F.plus(2)}); t("b2", "Revise the argument and structure", {type: "Project", breakdownOf: "big", step: "2/2", due: F.plus(4)});
  t("hw1", "Chapter 5 Exercises", {notes: "Do 1 to 20."}); t("app", "Build the App Prototype", {type: "Project"}); t("refl", "Reflection on Clinical Day", {notes: "One page."});
  t("talk", "Persuasive Speech", {notes: "A 5 minute speech. No slides.", rubricText: "- Clear opening (5 points)\n- Evidence for each claim (10 points)"});
  s.notes.push({id: "krebs", text: "Krebs cycle\nSee [[Glycolysis]]", courseId: "c1", created: 1, updated: 1}, {id: "gly", text: "Glycolysis\nx", courseId: "c1", created: 1, updated: 1});
  return s; };
const SR = () => { window.__SB_TEST = true; window.SpeechRecognition = window.webkitSpeechRecognition = class { start(){ const me = this; me.iv = setInterval(() => { const k = (window.__srN = (window.__srN || 0) + 1); const res = [{0: {transcript: "campus should fund later library hours " + k}, isFinal: true, length: 1}]; if (me.onresult) me.onresult({resultIndex: 0, results: res}); }, 400); } stop(){ clearInterval(this.iv); if (this.onend) this.onend(); } abort(){ clearInterval(this.iv); } }; };

async function mk(browser, w, h){
  const {ctx, page} = await F.mk(browser, w, h, {ai: true, seed: seed()});
  await ctx.grantPermissions(["microphone"]); await ctx.addInitScript(SR);
  // the draft's DOI is looked up: answered here, so nothing leaves the test
  await ctx.route(/doi\.org|crossref\.org/, r => r.fulfill({status: 200, contentType: "application/vnd.citationstyles.csl+json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(CSL)}));
  await page.evaluate(() => localStorage.setItem("studyboard:pace", JSON.stringify({seen: Date.now(), at: Date.now()})));
  await page.reload(); await ready(page); return {ctx, page};
}
const ready = async page => { await page.waitForFunction(() => window.__sbProStudy && window.SBPRESENT && SBPRESENT.loaded() && window.SBWRITE && window.SBRUBRIC && window.SBCMAP, null, {timeout: 20000}); await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(500); };
const act = (page, a, id, extra) => page.evaluate(([a, id, extra]) => { const b = document.createElement("button"); b.dataset.act = a; if (id) b.dataset.id = id; Object.assign(b.dataset, extra || {}); b.style.display = "none"; document.body.appendChild(b); b.click(); b.remove(); }, [a, id || "", extra || {}]);
const close = async page => { await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(200); };
const tab = async (page, k) => { await page.click(`#dlg[open] [data-ws-tab="${k}"]`); await page.waitForTimeout(150); };
// what the app keeps by itself, a moment after the last key
const kept = (page, id, get, want) => page.waitForFunction(([id, get, want]) => { let x = window.__sbProStudy.state().tasks[id]; for (const k of get.split(".")) x = (x || {})[k]; return typeof x === "string" && x.includes(want); }, [id, get, want], {timeout: 8000}).then(() => true, () => false);
const until = (page, fn) => page.waitForFunction(fn, null, {timeout: 8000}).then(() => true, () => false);
const undo = async page => { await page.locator("#toast button", {hasText: "Undo"}).click(); await page.waitForTimeout(200); };

(async () => {
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  try {
    for (const [w, h] of [[1280, 900], [390, 844]]) {
      const {ctx, page} = await mk(browser, w, h), at = w + "px: ";
      /* what is writing */
      const st = await page.evaluate(() => Object.fromEntries(["hw1", "app", "refl", "pap"].map(id => { const t = window.__sbProStudy.state().tasks[id], l = SBWRITE.stageLine(t); return [id, l ? l.line : ""]; })));
      ok(!st.hw1 && !st.app && /^Draft: not started/.test(st.refl) && /^Research: /.test(st.pap), at + "exercises and builds have no writing stage, a reflection starts at Draft, a paper with sources at Research: " + JSON.stringify(st));
      /* a typed draft is kept */
      await act(page, "ws-open", "pap", {wsTo: "doc"}); await page.waitForSelector("[data-ws-draft]");
      await page.fill("[data-ws-draft]", DRAFT); await kept(page, "pap", "ws.draft.t", "the brain replays"); await page.waitForTimeout(100);
      ok(/^Check/.test(await txt(page, ".ws-stg-line")) && !/Research/.test(await txt(page, ".ws-stg-line")) && await page.evaluate(() => document.activeElement.matches("[data-ws-draft]")), at + "the line above says so at once, without leaving the box: " + await txt(page, ".ws-stg-line"));
      let t = await task(page, "pap");
      ok(t.ws.draft.t.includes("the brain replays") && !t.ws.chk && !(await page.locator("#toast button:visible", {hasText: "Undo"}).count()), at + "a pasted draft is saved after a moment, with no toast and no check");
      ok(/not counting References · saved/.test(await txt(page, "[data-ws-wc]")), at + "and says so, without counting the reference list: " + await txt(page, "[data-ws-wc]"));
      await page.locator("[data-ws-draft]").press("Control+Home"); await page.keyboard.type("My title. "); await tab(page, "outline"); ok((await task(page, "pap")).ws.draft.t.startsWith("My title. "), at + "what was typed last is saved on the way to another tab");
      // a newer draft from another device is never written over
      await tab(page, "doc"); await page.locator("[data-ws-draft]").press("Control+End"); await page.keyboard.type(" Typed here.");
      await page.evaluate(() => { const S = window.__sbProStudy.state(), x = "A newer draft from my laptop. ".repeat(10), c = JSON.parse(JSON.stringify(S.tasks.pap)); c.ws.draft = Object.assign({}, c.ws.draft, {t: x, h: SBWRITE.CITE.hash(x), at: Date.now() + 5}); S.tasks.pap = c; });
      await page.waitForFunction(() => /newer draft/.test((document.querySelector("#dlg[open] .ws-offer") || {}).textContent || ""), null, {timeout: 8000});
      ok((await task(page, "pap")).ws.draft.t.startsWith("A newer draft") && /newer draft/.test(await txt(page, "#dlg[open] .ws-offer")) && /Typed here\./.test(await page.inputValue("[data-ws-draft]")), at + "a newer draft from elsewhere stays, and so does what's in the box: the student picks");
      await page.click("[data-ws-boxmine]"); await page.waitForTimeout(200); ok(/Typed here\./.test((await task(page, "pap")).ws.draft.t), at + "Keep This One keeps the box");
      await page.evaluate(d => { const S = window.__sbProStudy.state(), c = JSON.parse(JSON.stringify(S.tasks.pap)); c.ws.draft = Object.assign({}, c.ws.draft, {t: d, h: SBWRITE.CITE.hash(d), at: Date.now() + 9}); S.tasks.pap = c; }, DRAFT); await close(page);
      /* the first check has nothing to compare with */
      await act(page, "ws-open", "pap", {wsTo: "check"}); await page.waitForSelector("#dlg[open] .ws-tabs"); await page.click("#dlg[open] [data-ws-check], #dlg[open] [data-ws-recheck]"); await page.waitForSelector(".ws-res"); await page.waitForTimeout(300);
      ok(!/Nothing changed/.test(await txt(page, "#dlg[open]")), at + "a first citation check doesn't say nothing changed since the last one");
      /* the tabs */
      if (w < 500) {
        const tb = await page.evaluate(() => { const x = document.querySelector("#dlg[open] .ws-tabs"), l = x.lastElementChild.getBoundingClientRect(); return {w: x.clientWidth, s: x.scrollWidth, last: l.right <= innerWidth}; });
        ok(await page.locator("#dlg[open] .ws-bar [data-ws-style]").count() === 0 && await page.locator("#dlg[open] .ws-body [data-ws-style]").count() === 1, at + "the citation style is on Citations, not in the tab row");
        ok(tb.s <= tb.w + 1 && tb.last, at + "so all seven tabs fit, ticks and all: " + JSON.stringify(tb));
      }
      /* Rubric Check: typed rubric kept, Show in Draft, steps, a changed draft, ticking */
      await tab(page, "rubric"); await page.waitForSelector("[data-rb-rub]"); await page.fill("[data-rb-rub]", RUBRIC);
      ok(await kept(page, "pap", "rubricText", RUBRIC), at + "a typed rubric is kept with the task");
      ctx.aiReply = graded(false); await page.click("[data-rb-go]"); await page.waitForSelector(".rbx-score");
      await page.locator("[data-rb-show]").first().click(); ok(/the brain replays what it learned during the night/.test(await txt(page, "#dlg[open] .ws-mark b")), at + "Show in Draft marks the quote where it is: " + await txt(page, "#dlg[open] .ws-mark b"));
      await page.click("[data-rb-save]"); await page.waitForTimeout(200); t = await task(page, "pap");
      const p0 = Number(t.pct); ok(t.checklist.length === 2 && t.checklist.every(c => c.rb) && p0 > 60, at + "the weak criteria become steps");
      await tab(page, "outline"); ok(/^Graded on: Use of evidence 30 · Thesis and argument 25 · Organization and flow 20/.test(await txt(page, ".ws-graded summary")), at + "the outline says what it's graded on: " + await txt(page, ".ws-graded summary"));
      ok(await page.evaluate(() => { const r = document.querySelector(".ws-graded summary").getBoundingClientRect(), b = document.querySelector("#dlg[open] .ws-body").getBoundingClientRect(); return r.height < 32 && r.right <= b.right + 1; }), at + "on one line");
      await tab(page, "submit"); ok(/2 criteria still weak or missing/.test(await txt(page, ".ws-ready")) && /See What to Fix/.test(await txt(page, ".ws-ready")), at + "Submit says what's still weak");
      await close(page); await act(page, "edit-task", "pap"); await page.waitForSelector("#dlg[open] .tv-prog");
      ok(new RegExp(p0 + "%").test(await txt(page, "#dlg[open] .tv-prog")) && /Progress comes from your draft/.test(await txt(page, "#dlg[open] .tv-prog")), at + "steps still to do don't take the draft's progress back: " + await txt(page, "#dlg[open] .tv-prog")); await close(page);
      await act(page, "ws-open", "pap", {wsTo: "doc"}); await page.waitForSelector("[data-ws-dedit]"); await page.click("[data-ws-dedit]"); await page.locator("[data-ws-draft]").press("Control+Home"); await page.keyboard.type("A better start. ");
      /* (not counting the study session the app tunes by itself in the background, which has nothing to do with the paper) */ const sent = () => ctx.aiCalls.filter(c => !/You tune one study session/.test(JSON.stringify(c))), calls = sent().length; ctx.aiReply = graded(true); await tab(page, "submit"); ok(sent().length === calls && /draft changed since Rubric Check/.test(await txt(page, ".ws-ready")), at + "a changed draft is never checked by itself: " + (sent().length - calls) + " calls, " + await txt(page, ".ws-ready"));
      await page.click("[data-ws-rbagain]"); await page.waitForSelector(".rbx-met"); ok(sent().length === calls + 1 && /1 step looks done now: Use of evidence/.test(await txt(page, ".rbx-met")), at + "Check Again checks it at once, and says which step looks done: " + await txt(page, ".rbx-met"));
      ok((await task(page, "pap")).checklist.every(c => !c.done), at + "nothing is ticked by itself");
      await page.click("[data-rb-tick]"); await page.waitForTimeout(200); ok((await task(page, "pap")).checklist.filter(c => c.done).length === 1, at + "Tick It ticks it"); await undo(page); ok(await until(page, () => window.__sbProStudy.state().tasks.pap.checklist.every(c => !c.done)), at + "with Undo: " + await txt(page, "#toast"));
      const c2 = ctx.aiCalls.length; await page.click('[data-rb-back="again"]'); await page.waitForSelector("[data-rb-go]"); ok(ctx.aiCalls.length === c2, at + "Check Again on the same draft opens the form instead of asking the AI");
      await close(page);
      /* a broken-down paper */
      await act(page, "edit-task", "b1"); await page.waitForSelector('#dlg[open] [data-act="ws-open"]'); ok(await page.getAttribute('#dlg[open] [data-act="ws-open"]', "data-ws-to") === "doc", at + "Write the First Draft opens My Doc"); await close(page);
      await act(page, "ws-open", "big", {wsTo: "doc"}); await page.waitForSelector("[data-ws-draft]"); await page.fill("[data-ws-draft]", BODY); await kept(page, "big", "ws.draft.t", "the brain replays"); await tab(page, "outline"); await tab(page, "doc"); await page.waitForSelector(".ws-stepdone");
      ok((await task(page, "b1")).status === "todo" && /Is Write the first draft done\?/.test(await txt(page, ".ws-stepdone")), at + "a draft long enough asks whether its step is done, and ticks nothing: " + await txt(page, ".ws-stepdone"));
      await page.click("[data-ws-stepdone]"); await page.waitForTimeout(200); ok((await task(page, "b1")).status === "done", at + "Mark Step Done"); await undo(page); ok(await until(page, () => window.__sbProStudy.state().tasks.b1.status === "todo"), at + "with Undo");
      await tab(page, "outline"); await tab(page, "doc"); await page.click("[data-ws-stepno]"); await tab(page, "outline"); await tab(page, "doc"); ok(await page.locator(".ws-stepdone").count() === 0, at + "Not Yet isn't asked again"); await close(page);
      /* Stuck? */
      ctx.aiReply = SOLVED("How many grams of CO2 form from 12 g of methane?"); await act(page, "solve-open", "hw1", {kind: "solve"}); await page.evaluate(() => { if (!document.querySelector("#slvText")) SBSOLVE.open({taskId: "hw1"}); }); await page.waitForSelector("#slvText");
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); SBSOLVE.open({taskId: "hw1"}); }); await page.waitForSelector("#slvText"); await page.fill("#slvText", "How many grams of CO2 form from 12 g of methane?"); await page.click("#slvGo"); await page.waitForSelector(".slv-step");
      ok(((await task(page, "hw1")).solved || []).length === 1, at + "a worked question is kept on its task"); await close(page); await page.reload(); await ready(page);
      await page.evaluate(() => SBSOLVE.open({taskId: "hw1"})); await page.waitForSelector("[data-slv-past]"); const c3 = ctx.aiCalls.filter(c => /tutor/.test(JSON.stringify(c))).length; await page.click("[data-slv-past]"); await page.waitForSelector(".slv-step");
      ok(/Balance it/.test(await txt(page, "#dlg[open]")) && ctx.aiCalls.filter(c => /tutor/.test(JSON.stringify(c))).length === c3, at + "and opens again after a reload, without asking the AI"); await close(page);
      /* Fill In the Map */
      await act(page, "cm-open", "c1", {kind: "course"}); await page.waitForSelector(".cm-node");
      const quiz = () => page.evaluate(() => { const o = document.querySelector('.cm-tools [data-cm="menu"][data-v="study"]'); if (o && !document.querySelector('[data-cm="quiz"]')) o.click(); document.querySelector('[data-cm="quiz"]').click(); });
      const topics = await page.evaluate(() => SBCMAP.state().g.nodes.filter(x => !x.root && x.deg > 0 && (x.kind === "topic" || x.kind === "idea")).length);
      await page.evaluate(() => { const S = window.__sbProStudy.state(), c = JSON.parse(JSON.stringify(S.courses.c1)); c.cmap = {add: [{id: "i1", label: "Krebs cycle"}, {id: "i2", label: "ATP"}, {id: "i3", label: "Pyruvate"}], links: [{a: "root", b: "idea:i1"}, {a: "idea:i1", b: "idea:i2"}, {a: "idea:i2", b: "idea:i3"}], hide: [], cut: [], names: {}, pos: {}, styles: {}}; window.__c1 = S.courses.c1; S.courses.c1 = c; });
      if (topics < 3) { await quiz(); await page.waitForSelector(".cm-err"); ok(/Add a few topics or ideas first\./.test(await txt(page, ".cm-err")), at + "too few topics to fill in: it says what to add"); }
      await close(page); await act(page, "cm-open", "c1", {kind: "course"}); await page.waitForSelector(".cm-node"); await quiz(); await page.waitForSelector(".cm-chip");
      const mp = await page.evaluate(() => { const Q = SBCMAP.state().quiz; return {kinds: [...new Set(Q.ids.map(x => x.split(":")[0]))], note: (document.querySelector('.cm-node[data-n="note:krebs"] .cm-lab') || {}).textContent, chips: document.querySelectorAll(".cm-chip").length}; });
      ok(mp.kinds.every(k => k === "topic" || k === "idea") && mp.chips >= 3 && mp.note === "…", at + "the blanks are topics and ideas, and a note with the same name doesn't give one away: " + JSON.stringify(mp));
      await page.evaluate(() => { window.__sbProStudy.state().courses.c1 = window.__c1; }); await close(page);
      /* a talk with no slides */
      await act(page, "pr-rehearse", "talk"); await page.waitForSelector('[data-act="pr-plain"]'); ok(await page.locator('[data-act="pr-create"]').isDisabled(), at + "Continue waits for slides, or for none"); await page.click('[data-act="pr-plain"]'); await page.waitForSelector("#prParts", {timeout: 15000});
      await page.selectOption("#prParts", "2"); await page.waitForFunction(() => { const e = document.querySelector(".pr-picked"); return e && /2 points/.test(e.textContent); }); await page.click('[data-act="pr-create"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000});
      ok(/Each part: 1:15 · 4 parts/.test(await txt(page, "#prReady .pr-card-sub")), at + "a page for each part, each with its share of the time: " + await txt(page, "#prReady .pr-card-sub"));
      await page.evaluate(() => { const P = SBPRESENT.px, p = P.stage().p; p.custom = [30, 1, 1, 1]; p.split = "custom"; p.target = 33; P.save(); P.refreshReady(); });
      await page.click('#prStage [data-act="pr-play"]'); await page.waitForTimeout(3000); for (let i = 0; i < 3; i++) { await page.keyboard.press("ArrowRight"); await page.waitForTimeout(1200); }
      await page.evaluate(() => { const s = SBPRESENT.px.stage(); if (s) s.tgt = 4000; }); await page.click('#prStage [data-act="pr-end"]'); await page.waitForSelector(".pr-rrow", {timeout: 15000}); await page.waitForTimeout(700);
      ok(/Rushed/.test(await txt(page, '.pr-rrow[data-i="0"]')) && await page.locator('.pr-rrow[data-i="0"] i.t-warn').count() === 1, at + "a part got through in well under its time is amber, and says Rushed: " + await txt(page, '.pr-rrow[data-i="0"]'));
      await page.evaluate(() => document.querySelectorAll(".scr-rw").forEach(x => { try { x.hidePopover(); } catch (e) {} x.remove(); }));
      ctx.aiReply = COACH; await page.click(".pr-coach-btn"); await page.waitForSelector(".pr-coach-tip"); await page.waitForTimeout(900);
      const cb = await page.evaluate(() => { const r = document.querySelector("#prCoach").getBoundingClientRect(); return {top: Math.round(r.top), h: innerHeight, live: document.querySelector("#prCoach").getAttribute("aria-live")}; });
      ok(cb.top >= -2 && cb.top < cb.h - 120 && cb.live === "polite", at + "the coach's feedback is brought into view and read out: " + JSON.stringify(cb));
      await page.click('#prStage [data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play"); ok(/^Last time: Pause after each claim\.$/.test(await txt(page, ".pr-lasttip")), at + "next time, the Ready card starts from its tip");
      await page.evaluate(() => { const x = document.querySelector('#prStage [data-act="pr-close"], #prStage .pr-ready-x'); if (x) x.click(); }); await page.waitForTimeout(300);
      await act(page, "rb-check", "talk"); await page.waitForSelector("[data-rb-draft]"); ok(/^campus should fund/.test(await page.inputValue("[data-rb-draft]")) && /Your recorded talk/.test(await txt(page, "[data-rb-draftsrc]")) && /doesn't keep a copy/.test(await txt(page, ".rbx-priv")) && !((await task(page, "talk")).ws || {}).draft, at + "Rubric Check from the talk's task starts from what was said, without keeping it as a paper");
      await close(page);
      ok(page.errs.length === 0, at + "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\nassignment-coach.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
