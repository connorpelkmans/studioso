// node tests/rehearse.e2e.js (Playwright + Chromium, fake microphone, speech recognition and AI stood in for)
// Rehearse, from the task: a presentation task's one primary button (its sheet and its Today's Plan row) opens practice setup with
// the task, its course and the time limit from its notes; two rehearsals can be booked before it's due (one undoable batch) and a
// counted run ticks one off; a run under a quarter of its target doesn't count; results say what changed since the last run, and
// with a rubric, Check Against Rubric sends what was said to Rubric Check. On the free plan, with this term's free presentation
// used, Record Me is PRO, the phone remote is in view on a phone and free, and a run shows the shared locked look over its tiles.
// Stuck?: on homework (its sheet and its row), opening on the task's course; the worked question and the similar one go to the
// exam's practice pool (missed when the student couldn't do it). The whiteboard's tidy notes offer Save to <Topic>.
// Screenshots: SHOTS=<folder> node tests/rehearse.e2e.js (deviceScaleFactor 2)
const assert = require("assert"), path = require("path"), fs = require("fs");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
const FX = path.join(__dirname, "fixtures"), SHOTS = process.env.SHOTS || "";
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const shot = async (page, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, {recursive: true}); await page.screenshot({path: path.join(SHOTS, name + ".png")}); } };
const txt = (page, q) => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, q);
const seed = () => { const s = F.SEED();
  s.tasks.push({id: "pr1", title: "Final Presentation", courseId: "c1", type: "Assignment", start: F.plus(0), due: F.plus(5), hours: 1, status: "todo", priority: "high",
    notes: "Group talk on renewable energy, 5 to 7 minutes, then questions.", rubricText: "- A clear opening that says what the talk covers (5 points)\n- Uses evidence for each claim (10 points)"});
  s.tasks.push({id: "hw1", title: "Problem Set 4", courseId: "c1", type: "Assignment", start: F.plus(0), due: F.plus(1), hours: 1, status: "todo", priority: "med"});
  s.notes.push({id: "wb1", text: "Waves", wb: {v: 1, tpl: "blank"}, courseId: "c1", created: 1, updated: 1, wbItems: [{id: "i1", k: "t", x: 400, y: 400, s: "wavelength = distance between crests", c: "blue", f: 80, at: 1}]});
  return s; };
// speech recognition, stood in for: "um" now and then, so filler words have something to count
const SR = () => { window.__SB_TEST = true; window.SpeechRecognition = class { start(){ const me = this; me.iv = setInterval(() => { const k = (window.__srN = (window.__srN || 0) + 1); const res = [{0: {transcript: (k % 4 ? "" : "um ") + "the sun gives us energy " + k}, isFinal: true, length: 1}]; me.onresult && me.onresult({resultIndex: 0, results: res}); }, 1500); } stop(){ clearInterval(this.iv); this.onend && this.onend(); } }; };
const PHYS = {readable: true, subject: "Physics", question: "A 12 kg box rests on the floor. What is its weight? (g = 9.8 m/s²)", kind: "calculation", idea: "Weight is the force of gravity on a mass: W = mg.",
  steps: [{title: "Write the formula", work: "$W = mg$", why: "Weight is mass times gravitational field strength."}, {title: "Put in the numbers", work: "W = 12 × 9.8 = [[12*9.8]] N", why: "The units give newtons."}],
  answer: "[[12*9.8]] N", check: "About ten times the mass.", mistake: "Giving the mass as the weight.", similar: {question: "What is the weight of a 5 kg bag?", hint: "Use W = mg.", answer: "[[5*9.8]] N"}};
const pace = page => page.evaluate(() => localStorage.setItem("studyboard:pace", JSON.stringify({seen: Date.now(), at: Date.now()})));
async function open(browser, w, h, o){
  const {ctx, page} = await F.mk(browser, w, h, Object.assign({ai: true, seed: seed(), dsf: SHOTS ? 2 : 1}, o));
  await ctx.grantPermissions(["microphone"]); await ctx.addInitScript(SR);
  await pace(page); await page.reload(); await page.waitForFunction(() => window.__sbSync && window.SBPRESENT && window.SBPRESENT.loaded() && window.SBSOLVE && window.SBPREP, null, {timeout: 20000});
  await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close())); await page.waitForTimeout(600);
  return {ctx, page};
}
// a test run is seconds long: the target is made small just before the end, so the run counts (or left, to see it not count)
const run = async (page, ms, small) => {
  await page.click('#prStage [data-act="pr-play"]'); await page.waitForTimeout(ms);
  await page.click('#prStage .pr-th[data-i="5"]'); await page.waitForTimeout(300);
  if (small) await page.evaluate(() => { const s = window.SBPRESENT.px.stage(); if (s) s.tgt = 4000; });
  await page.click('#prStage [data-act="pr-end"]'); await page.waitForSelector(".pr-rrow", {timeout: 15000}); await page.waitForTimeout(700);
  await page.evaluate(() => document.querySelectorAll(".scr-rw").forEach(x => { try { x.hidePopover(); } catch (e) {} x.remove(); }));
};
const closeAll = page => page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); const x = document.querySelector('#prStage [data-act="pr-close"], #prStage .pr-ready-x'); if (x) x.click(); });

(async () => {
  const browser = await chromium.launch({executablePath, args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"]});
  try {
    {
      // ---------- Pro, on a laptop ----------
      const {ctx, page} = await open(browser, 1280, 900, {});
      await page.waitForSelector(".plan-row, .nu-row");
      const rows = await page.evaluate(() => ({reh: [...document.querySelectorAll('.pr-reh-go[data-id="pr1"]')].filter(b => b.offsetParent).map(b => ({t: b.textContent.trim(), prim: b.classList.contains("primary")})),
        stuck: [...document.querySelectorAll('.pm-btn[data-kind="solve"][data-id="hw1"]')].filter(b => b.offsetParent).length}));
      ok(rows.reh.length >= 1 && rows.reh.every(b => b.t === "Rehearse" && b.prim), "the talk's row in Today's Plan has Rehearse as its primary button: " + JSON.stringify(rows));
      ok(rows.stuck >= 1, "the problem set's row has Stuck?");
      await shot(page, "01-pro-desk-board");
      // the task's sheet: Rehearse on top (its one primary), how rehearsing is going, the time limit
      await F.act(page, "edit-task", "pr1"); await page.waitForSelector("dialog .tv-next");
      const sh = await page.evaluate(() => ({go: document.querySelector("dialog .tv-next").innerText.trim(), prim: [...document.querySelectorAll("dialog[open] .btn.primary")].map(b => b.textContent.trim()), body: document.querySelector("dialog[open]").innerText.replace(/\s+/g, " ")}));
      ok(sh.go === "Rehearse" && sh.prim.length === 1 && sh.prim[0] === "Rehearse", "the task's sheet: Rehearse, its one primary button: " + JSON.stringify(sh.prim));
      ok(/Not set up yet/.test(sh.body) && /Time limit 5 to 7 minutes/.test(sh.body), "and a row: not set up yet, time limit 5 to 7 minutes");
      await shot(page, "02-pro-desk-task-sheet");
      // setup: the task, its course and the limit from the notes
      await page.click('dialog .tv-next [data-act="pr-rehearse"]'); await page.waitForSelector("#prFile", {state: "attached"});
      const su = await page.evaluate(() => ({h: document.querySelector("dialog[open] .sheet-head, dialog[open] h2, dialog[open] .bh-t") ? document.querySelector("dialog[open]").innerText.split("\n")[0] : "", task: (document.querySelector("#prTask") || {}).value, course: (document.querySelector("#prCourse") || {}).value, lim: (document.querySelector(".pr-limit") || {}).textContent || ""}));
      ok(/Rehearse Final Presentation/.test(await txt(page, "dialog[open]")) && su.task === "pr1" && su.course === "c1", "setup opens on the task and its course: " + JSON.stringify(su));
      ok(/5 to 7 minutes/.test(su.lim) && /6:00/.test(su.lim), "with the time limit from its notes, aiming for the middle: " + su.lim);
      await page.setInputFiles("#prFile", FX + "/present-deck.pptx"); await page.waitForSelector(".pr-picked", {timeout: 15000});
      await shot(page, "03-pro-desk-setup");
      await page.click('[data-act="pr-create"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(600);
      const p0 = await page.evaluate(() => { const p = window.SBPRESENT.list()[0]; return {task: p.taskId, target: p.target, limit: p.limit && p.limit.txt}; });
      ok(p0.task === "pr1" && p0.target === 360 && p0.limit === "5 to 7 minutes", "the presentation is linked to the task, with a 6:00 target and the limit: " + JSON.stringify(p0));
      // the Ready card: the remote beside Plan, booking
      ok(await page.locator('#prReady .pr-card-pair [data-act="pr-remote"]').isVisible() && /limit 5 to 7 minutes/.test(await txt(page, "#prReady .pr-card-sub")), "Ready: Use Your Phone as the Remote by Plan, and the limit");
      ok(/Book 2 Rehearsals/.test(await txt(page, "#prReady .pr-book")), "and an offer to book 2 rehearsals: " + await txt(page, "#prReady .pr-book"));
      await shot(page, "04-pro-desk-ready");
      await page.click('#prReady [data-act="pr-book"]'); await page.waitForTimeout(400);
      let ss = await page.evaluate(() => Object.values(window.__sbSync.state.tasks).filter(t => t.rehFor === "pr1").map(t => ({id: t.id, due: t.due, type: t.type, title: t.title, st: t.status})).sort((a, b) => a.due.localeCompare(b.due)));
      ok(ss.length === 2 && ss.every(s => s.type === "Study" && s.due < F.plus(5) && s.due >= F.plus(0) && s.title === "Rehearse Final Presentation") && /Booked 2 rehearsals for Final Presentation/.test(await txt(page, "#toast")), "Book Them adds two Rehearse sessions before it's due: " + JSON.stringify(ss));
      await page.click("#toastUndo"); await page.waitForTimeout(300);
      ok(await page.evaluate(() => !Object.values(window.__sbSync.state.tasks).some(t => t.rehFor === "pr1")), "one Undo takes both back");
      await page.click('#prReady [data-act="pr-book"]'); await page.waitForTimeout(400);
      ss = await page.evaluate(() => Object.values(window.__sbSync.state.tasks).filter(t => t.rehFor === "pr1").map(t => ({id: t.id, due: t.due})).sort((a, b) => a.due.localeCompare(b.due)));
      ok(ss.length === 2 && await page.locator("#prReady .pr-book").count() === 0, "booked again, the offer goes");
      // a run under a quarter of the target: not counted, no credits
      await run(page, 2600, false);   // (over the 2 seconds a run needs to show its summary, under a quarter of 6:00)
      ok(/too short to count/i.test(await txt(page, ".pr-eyebrow")) && /doesn't count/.test(await txt(page, ".pr-short-note")) && await page.evaluate(() => (window.SBPRESENT.list()[0].runs || []).length) === 0, "a run under a quarter of its target isn't counted: " + await txt(page, ".pr-eyebrow") + " / " + await txt(page, ".pr-short-note"));
      await shot(page, "05-pro-desk-too-short");
      await closeAll(page); await page.waitForTimeout(300);
      // from a booked session's row: a counted run ticks it off
      await F.act(page, "pr-rehearse", ss[1].id); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(400);
      await run(page, 24000, true);   // over 20 seconds of talk (fillRate needs more than 20s), with room for a slow start on a CI runner
      ok(await page.evaluate(id => window.__sbSync.state.tasks[id].status, ss[1].id) === "done" && await page.evaluate(id => window.__sbSync.state.tasks[id].status, ss[0].id) === "todo", "a counted run from a booked session ticks that session off");
      ok(/limit/.test(await txt(page, ".pr-rtop, .pr-rv-hero, .pr-review")), "results speak of the limit");
      // another run: what changed since the last one
      await page.click('[data-act="pr-again"]'); await page.waitForSelector("#prStage .pr-play"); await page.waitForTimeout(400);
      await run(page, 25000, true);
      const since = await txt(page, ".pr-since");
      ok(/Since your last run/i.test(since) && /Time \d+:\d\d → \d+:\d\d/.test(since) && /Fillers [\d.]+ a minute → [\d.]+ a minute/.test(since) && /Pace/.test(since), "results show the change since the last run: " + since);
      ok(/a minute/.test(await txt(page, ".pr-stats")), "filler words read as a rate");
      // Check Against Rubric: what was said goes to Rubric Check as the draft
      ok(await page.locator(".pr-rub-btn").count() === 1, "with a rubric and a transcript: Check Against Rubric");
      await shot(page, "06-pro-desk-results");
      await page.click(".pr-rub-btn"); await page.waitForSelector("dialog[open] [data-rb-draft]", {timeout: 8000}); await page.waitForTimeout(300);
      const rb = await page.evaluate(() => ({d: document.querySelector("[data-rb-draft]").value, src: (document.querySelector("[data-rb-draftsrc]") || {}).textContent || "", rub: (document.querySelector("[data-rb-rub]") || {}).value || ""}));
      ok(/the sun gives us energy/.test(rb.d) && /Your recorded talk/.test(rb.src) && /clear opening/i.test(rb.rub), "it opens Rubric Check with the talk's transcript as the draft and the task's rubric: " + JSON.stringify({src: rb.src, d: rb.d.slice(0, 60)}));
      await shot(page, "07-pro-desk-rubric");
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      // the task sheet now tells how it's going
      await F.act(page, "edit-task", "pr1"); await page.waitForSelector("dialog .tv-next");
      ok(/Rehearsed 2 times/.test(await txt(page, "dialog[open]")) && /next rehearsal/.test(await txt(page, "dialog[open]")), "the task's sheet: rehearsed 2 times, the next rehearsal: " + (await txt(page, "dialog[open]")).slice(0, 200));
      await page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
      // the whiteboard: Save to <Topic> for a board in a course with an exam coming
      ctx.aiReply = {title: "Waves", notes: "• Wavelength is the distance between two crests\n• Frequency is how many waves pass each second"};
      await page.evaluate(() => { const b = document.querySelector('nav.tabs [data-tab="notes"]'); b && b.click(); }); await page.waitForTimeout(500);
      await page.click('.nv-tabs [data-id="wb"]'); await page.waitForSelector(".wb-stage"); await page.waitForTimeout(400);
      await page.click('#view [data-act="wb-ai"]'); await page.waitForSelector("dialog[open] #wbaGo");
      await page.click("#wbaGo"); await page.waitForSelector("#wbaText", {timeout: 15000}); await page.waitForTimeout(200);
      ok(/Save to Waves/.test(await txt(page, "#wbaTopic")) && await page.locator("dialog[open] .sheet-foot .btn.primary").count() === 1, "the tidied notes offer Save to Waves, the primary button: " + await txt(page, "dialog[open] .sheet-foot"));
      await shot(page, "08-pro-desk-whiteboard-topic");
      await page.click("#wbaTopic"); await page.waitForTimeout(600);
      const ln = await page.evaluate(() => (window.__sbSync.state.tasks.ex1.prep.topics.find(t => t.id === "t3").links || []).filter(l => l.k === "note"));
      ok(ln.length === 1 && /Waves/.test(ln[0].title) && /Saved to Waves in your Midterm prep/.test(await txt(page, "#toast")), "it saves the note and links it under Waves in the Midterm's prep: " + JSON.stringify(ln));
      ok(!page.errs.length, "no page errors (Pro): " + page.errs.join(" | "));
      await ctx.close();
    }
    for (const [w, h, tag] of [[390, 844, "phone"], [1280, 900, "desk"]]) {
      // ---------- free plan ----------
      const {ctx, page} = await open(browser, w, h, {free: true});
      await page.waitForSelector(".plan-row, .nu-row");
      if (tag === "phone") await shot(page, "11-free-phone-board");
      await F.act(page, "edit-task", "pr1"); await page.waitForSelector("dialog .tv-next");
      ok(await txt(page, "dialog .tv-next") === "Rehearse" && await F.noHScroll(page) && await F.dlgScroll(page), `free (${tag}): Rehearse on the task's sheet too, and it fits`);
      if (tag === "phone") await shot(page, "12-free-phone-task-sheet");
      // this term's free presentation already went to another talk (tests/rehearse-free.e2e.js has the free talk itself)
      await page.evaluate(() => { const L = window.__sbPlanObj(), st = window.__sbSync.state, term = L.runTerm("present");
        st.settings = Object.assign({}, st.settings, {freeRuns: Object.assign({}, st.settings.freeRuns, {present: {p: term, n: 1, ids: ["old-talk"]}}),
          presClaims: [{term, taskId: "old-talk", presentationId: "old-talk", claimedAt: Date.now() - 864e5, dueAtClaim: "", swaps: [], counted: true}]}); });
      await page.click('dialog .tv-next [data-act="pr-rehearse"]'); await page.waitForSelector("#prFile", {state: "attached"});
      await page.setInputFiles("#prFile", FX + "/present-deck.pptx"); await page.waitForSelector(".pr-picked", {timeout: 15000});
      await page.click('[data-act="pr-create"]'); await page.waitForSelector("#prStage .pr-play", {timeout: 15000}); await page.waitForTimeout(600);
      const rd = await page.evaluate(() => { const r = document.querySelector("#prReady"), b = r.querySelector('[data-act="pr-remote"]'), c = r.querySelector(".pr-card"); const br = b.getBoundingClientRect(), cr = c.getBoundingClientRect();
        return {free: (r.innerText.match(/free/gi) || []).length, pro: /\bPro\b/.test(r.querySelector(".pr-tog:has(#prRecOn) b").textContent), remote: !!b.offsetParent && br.width > 0 && br.top >= cr.top - 1 && br.left >= cr.left - 1 && br.right <= cr.right + 1, remoteTxt: b.textContent.trim()}; });
      ok(rd.free === 0 && rd.pro && rd.remote && !/free|\bPro\b/i.test(rd.remoteTxt), `free (${tag}): this term's free talk used: Record Me is PRO, and Use Your Phone as the Remote is there, free: ` + JSON.stringify(rd));
      ok(await F.noHScroll(page), `free (${tag}): the Ready card fits`);
      await shot(page, `13-free-${tag}-ready`);
      // a run of a talk that isn't the free one: the shared locked look over what a recorded run shows, with one button
      await run(page, 3000, true);
      const pk = await page.evaluate(() => { const p = document.querySelector(".pr-rv-peek"); return p ? {inert: p.querySelector(".pro-peek-in").hasAttribute("inert"), btns: [...p.querySelectorAll(".pro-peek-cta button")].map(b => b.textContent.trim()), t: p.querySelector(".pro-peek-cta").innerText} : null; });
      ok(pk && pk.inert && pk.btns.length === 1 && pk.btns[0] === "Unlock with Pro" && /Rehearse every talk with Pro/.test(pk.t), `free (${tag}): its results show the locked look with one button: ` + JSON.stringify(pk));
      ok(await F.noHScroll(page), `free (${tag}): results fit`);
      await shot(page, `14-free-${tag}-results-peek`);
      await page.evaluate(() => document.querySelector(".pr-rv-peek").scrollIntoView({block: "center"})); await page.waitForTimeout(300);
      await shot(page, `14b-free-${tag}-results-peek-scrolled`);
      await page.click(".pr-rv-peek .pro-peek-cta button"); await page.waitForSelector("dialog[open] .plan-sheet", {timeout: 15000}); await page.waitForTimeout(300);
      ok(await page.locator("dialog[open] .plan-sheet").count() === 1, `free (${tag}): Unlock with Pro opens the Pro sheet`);
      await closeAll(page); await page.waitForTimeout(400);
      if (tag !== "phone") { ok(!page.errs.length, "no page errors (free, desk): " + page.errs.join(" | ")); await ctx.close(); continue; }
      // Stuck? from the homework's sheet, on its course; the solve goes to the Midterm's practice
      await F.act(page, "edit-task", "hw1"); await page.waitForSelector("dialog .slv-task");
      ok(/Stuck\?/.test(await txt(page, "dialog .slv-task")) && /2 free/i.test(await txt(page, "dialog .slv-task")), "free: the homework's sheet has Stuck?, with its 2 free: " + await txt(page, "dialog .slv-task"));
      await shot(page, "15-free-phone-homework-sheet");
      await page.click("dialog .slv-task"); await page.waitForSelector(".slv-sheet");
      ok(await page.inputValue("#slvCourse") === "c1", "Stuck? opens on the task's course");
      ctx.aiReply = PHYS;
      await page.fill("#slvText", "A 12 kg box rests on the floor. What is its weight?"); await page.click("#slvGo"); await page.waitForSelector(".slv-out .slv-steps");
      while (await page.locator("#slvNext").count()) { await page.click("#slvNext"); await page.waitForTimeout(150); }
      await page.waitForSelector(".slv-ans");
      ok(/Saved to your Midterm practice/.test(await txt(page, ".slv-pool")), "after the solve: Saved to your Midterm practice: " + await txt(page, ".slv-pool"));
      let pool = await page.evaluate(() => SBPREP.pool("ex1"));
      ok(pool.length === 1 && pool[0].src === "solve" && !pool[0].missed && /12 kg box/.test(pool[0].q), "the question and its answer are in the exam's practice pool: " + JSON.stringify(pool.map(x => ({q: x.q.slice(0, 30), src: x.src, missed: x.missed}))));
      await page.click("#slvSimAns"); await page.waitForSelector("[data-slv-got]");
      ok(await page.locator("[data-slv-got]").count() === 2, "after the similar one's answer: Could you do it on your own?");
      await page.click('[data-slv-got="no"]'); await page.waitForTimeout(300);
      pool = await page.evaluate(() => SBPREP.pool("ex1"));
      ok(pool.length === 2 && pool[1].missed === true && /5 kg bag/.test(pool[1].q) && /marked to try again/.test(await txt(page, ".slv-sim")), "I Couldn't saves the similar one as missed, to come back: " + await txt(page, ".slv-sim .slv-pool"));
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "Stuck? fits a phone");
      await shot(page, "16-free-phone-stuck-saved");
      ok(!page.errs.length, "no page errors (free, phone): " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`rehearse.e2e.js: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
