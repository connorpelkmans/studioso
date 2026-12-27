// Browser test for the exam spine: node tests/exam-spine.e2e.js [screenshot dir]
// The shared contracts (SBNEED.for, SBPREP.record / examFor / topicFor / pool / poolAdd / start / proof, SBQUICK.open), the one
// readiness record (ex.checks read by the topic map), Quick Check (Pro and free), sessions as launchers, the need line, the
// forecast line, the readiness chip, forecast against result, and one offer per exam. The Gemini endpoint is mocked
// (tests/exam-study-fixture.js).
const path = require("path"), fs = require("fs"), assert = require("assert"), os = require("os");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "sbspine-"));
fs.mkdirSync(OUT, {recursive: true});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

// Quick Check's questions (the quiz writer), and Teach It Back's three questions when it asks for them
const QUIZ = {title: "Kinematics", questions: [
  {type: "single", stem: "What does acceleration measure?", options: ["How fast velocity changes", "Distance", "Mass", "Force"], correct: [0], rationale: "Acceleration is the rate of change of velocity [2].", source: "[2]"},
  {type: "truefalse", stem: "A vector has size and direction.", options: ["True", "False"], correct: [0], rationale: "That's what makes it a vector [1].", source: "[1]"},
  {type: "short", stem: "Write the final velocity formula.", answer: "v = u + at", rationale: "From the card [1].", source: "[1]"},
  {type: "single", stem: "Which is a vector?", options: ["Speed", "Velocity", "Time", "Mass"], correct: [1], rationale: "Velocity has a direction.", source: "[1]"},
  {type: "truefalse", stem: "Displacement and distance are always equal.", options: ["True", "False"], correct: [1], rationale: "Not when the path turns.", source: "[2]"},
  {type: "single", stem: "Extra question", options: ["a", "b", "c", "d"], correct: [0], rationale: "", source: ""}]};
const reply = ctx => () => { const last = JSON.stringify(ctx.aiCalls[ctx.aiCalls.length - 1] || {}); return /practice exam questions/i.test(last) ? QUIZ : /check a student's short answer/.test(last) ? {correct: false, feedback: "The formula is v = u + at."} : {questions: []}; };
const dlgText = page => page.evaluate(() => (document.querySelector("dialog[open]") || {}).innerText || "");
const st = page => page.evaluate(() => window.__sbProStudy.state());
// a graded course: Physics with a goal of 80%, a quiz marked 70% (20% of the grade) and the midterm worth 30%
const graded = () => { const s = F.SEED(); s.courses[0].grading = {goal: 80}; s.tasks[0].weight = 30;
  s.tasks.push({id: "q1", title: "Quiz 1", courseId: "c1", type: "Quiz", due: F.plus(-10), start: F.plus(-10), status: "done", weight: 20, mark: {got: 70, outOf: 100}, readySnap: {felt: 60, measured: 55, forecast: 81, at: 1}});
  // a Practice questions session on Kinematics today, and a light review the day before the exam
  s.tasks.push({id: "s4", title: "PHYS 101 Midterm: Kinematics (practice questions)", type: "Study", courseId: "c1", start: F.plus(0), due: F.plus(0), hours: 0.5, status: "todo", priority: "med", prepFor: "ex1", kind: "questions", topic: "Kinematics", topicId: "t1", studyKind: "questions", notes: "Practice questions."});
  s.tasks.push({id: "s5", title: "PHYS 101 Midterm: Light review + sleep", type: "Study", courseId: "c1", start: F.plus(9), due: F.plus(9), hours: 0.5, status: "todo", priority: "high", prepFor: "ex1", kind: "light", topic: "", topicId: "", studyKind: "light", notes: "Light review."});
  s.decks[0].cards[3].wrong = 4; s.decks[0].cards[3].seen = 4; s.decks[0].cards[0].wrong = 2; s.decks[0].cards[0].seen = 3;
  return s; };

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    for (const [W, H] of [[1280, 900], [390, 844]]) {
      console.log("== Pro, " + W + " wide");
      const {ctx, page} = await F.mk(browser, W, H, {ai: true, seed: graded(), dsf: 2});
      ctx.aiReply = reply(ctx);
      // the contracts
      const c = await page.evaluate(() => ({need: SBNEED.for("ex1"), q1: SBNEED.for("q1"), none: SBNEED.for("s1"), ex: SBPREP.examFor("c1", "2026-10-04"), after: SBPREP.examFor("c1", "2026-12-30"), nc: SBPREP.examFor("", ""),
        tf: SBPREP.topicFor("ex1", "What does acceleration measure in kinematics?"), tfx: SBPREP.topicFor("ex1", "the price of tea"), fns: ["record", "examFor", "topicFor", "pool", "poolAdd", "start", "proof", "verdicts", "mapOf"].every(k => typeof SBPREP[k] === "function") && typeof SBQUICK.open === "function"}));
      ok(c.fns, "SBPREP and SBQUICK export every contract");
      ok(c.need && c.need.need === 83 && c.need.goalPct === 80 && c.need.goalLabel === "B-" && c.need.weightPct === 30 && c.need.courseId === "c1", "SBNEED.for: the mark the midterm needs for the course goal, from the Grades maths: " + JSON.stringify(c.need));
      ok(c.q1 === null && c.none === null, "SBNEED.for: null for marked work and for a task with no weight");
      ok(c.ex === "ex1" && c.after === "" && c.nc === "", "SBPREP.examFor: the next exam in the course on or after a day, or nothing");
      ok(c.tf === "t1" && c.tfx === "", "SBPREP.topicFor: the topic a text is about by name, or nothing");
      // the practice pool: newest kept, no repeats, at most 60
      const pl = await page.evaluate(() => { for (let i = 0; i < 64; i++) SBPREP.poolAdd("ex1", {q: "Question number " + i + "?", a: "A" + i, topicId: "t3", src: "mock"}); SBPREP.poolAdd("ex1", {q: "Question number 63?", a: "again", topicId: "t3", src: "mock", missed: true}); return SBPREP.pool("ex1"); });
      ok(pl.length === 60 && pl[0].q === "Question number 4?" && pl[59].a === "again" && pl[59].missed === true && pl.filter(x => x.q === "Question number 63?").length === 1, "SBPREP.pool keeps the newest 60, and the same question once");
      // one readiness record: a Quick Check result on the exam moves its topic, with a plain Based on
      const rec = await page.evaluate(() => { const r = SBPREP.record("ex1", "t3", {src: "quick", right: 1, total: 5}); const ex = window.__sbProStudy.state().tasks.ex1; const v = SBPREP.verdicts("ex1").find(x => x.t.id === "t3"); return {r, c: ex.checks.t3.quick, lvl: v.lvl, basis: v.basis.join(", "), conf: ex.prep.topics.find(t => t.id === "t3").conf}; });
      ok(rec.r && rec.r.was === "none" && rec.r.lvl === "weak" && rec.c.right === 1 && rec.c.total === 5 && rec.c.at > 0, "SBPREP.record keeps ex.checks[topic].quick and says the level before and after: " + JSON.stringify(rec.r));
      ok(rec.lvl === "weak" && /^Quick Check on .+ \(1 of 5\)$/.test(rec.basis) && rec.conf === "weak", "the topic map reads it (Shaky, 'Based on Quick Check on … (1 of 5)'), and the plan's confidence follows");
      ok(await page.evaluate(() => SBPREP.record("ex1", "nope", {src: "quick", right: 1, total: 2}) === null && SBPREP.record("ex1", "t1", {src: "other", right: 1, total: 2}) === null), "record ignores an unknown topic or source");
      await page.evaluate(() => { const T = window.__sbProStudy; T.undo && T.undo(); });

      // the Prep Plan: need line, last time, the forecast line, the check rule, Check It on a topic that isn't Shaky
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector("#ppBody .pp-hero");
      let t = await dlgText(page);
      ok(/You need 83% on this for your B- in PHYS 101\./.test(t), "the need line, in the hero");
      ok(/Your forecast (is \d+ points? short|clears it)\./.test(t), "with the gap to the forecast said plainly");
      ok(/Last time \(Quiz 1\): forecast 81%, you got 70%\./.test(t), "last time's forecast against the mark, from the same course");
      const figs = await page.$$eval("#ppBody .pp-fc .pp-fc-n small", e => e.map(x => x.textContent));
      ok(figs.includes("If you finish the plan") && (figs.includes("At your pace") || /Your pace shows once a session has come due/.test(t)), "the forecast line: the figures there are, and why one is missing: " + figs.join(" | "));
      ok(await page.locator("#ppBody .pp-fc-next .btn").count() === 1 && /Do Next: /.test(await page.textContent("#ppBody .pp-fc-next")), "then the best next move, with its button");
      ok(/Shaky topics get Teach It Back, the deeper check\. The rest get a Quick Check: 5 questions\./.test(t), "the topic map says the one rule");
      ok(await page.locator('#ppBody .tm-list [data-act="qc-open"][data-topic="t1"]').count() === 1 && await page.locator('#ppBody .tm-list [data-act="tb-open"][data-topic="t2"]').count() >= 1 && await page.locator('#ppBody .tm-list [data-act="qc-open"][data-topic="t2"]').count() === 0, "Kinematics (OK) gets Check It; Forces (you said Shaky) gets Teach It Back");
      ok(await page.evaluate(() => /data-act="prep-start" data-id="s4" data-kind="quick">Start Quick Check/.test(SBPREP.matBtn(SBPREP.sessions("ex1").find(t => t.id === "s4")))), "a practice questions session's Start says Start Quick Check");
      ok(await page.evaluate(() => /data-kind="cards">Study \d+ Cards?</.test(SBPREP.matBtn(SBPREP.sessions("ex1").find(t => t.id === "s2")))), "a flashcards session's Start says how many cards");
      ok(await page.evaluate(() => /data-kind="weak">Review Weak Spots</.test(SBPREP.matBtn(SBPREP.sessions("ex1").find(t => t.id === "s5")))), "a light review opens the exam's Weak Spots");
      ok(await page.evaluate(() => /data-kind="note">Open Note</.test(SBPREP.matBtn(Object.assign({}, SBPREP.sessions("ex1").find(t => t.id === "s3"), {topicId: "t1", topic: "Kinematics", matKind: ""})))), "a learn session opens the topic's reading or note");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "no sideways scroll in the Prep Plan");
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `prep-pro-${W}.png`)});
      await page.evaluate(() => { const f = document.querySelector("#ppBody .pp-fc"); if (f) f.scrollIntoView({block: "start"}); }); await page.waitForTimeout(150);
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `prep-forecast-pro-${W}.png`)});
      await page.evaluate(() => { const f = document.querySelector("#ppBody .tm"); if (f) f.scrollIntoView({block: "start"}); }); await page.waitForTimeout(150);
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `prep-map-pro-${W}.png`)});

      // Quick Check from a practice questions session: five questions, one at a time
      await page.click('#ppBody [data-act="prep-start"][data-id="s4"]');
      await page.waitForSelector(".qc-sheet .qc-stem", {timeout: 8000});
      ok(/Quick Check/.test(await page.textContent(".qc-sheet .sheet-head h2")) && /Kinematics/.test(await dlgText(page)) && /Question 1 of 5/.test(await dlgText(page)), "Quick Check opens in its own sheet on the topic, question 1 of 5");
      const sent = JSON.stringify(ctx.aiCalls.filter(x => /practice exam questions/i.test(JSON.stringify(x))).slice(-1)[0] || {});
      ok(/v = u \+ at/.test(sent) && /Motion definitions/.test(sent) && !/Newton's second law/.test(sent), "it asks from the topic's own linked cards and note");
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `qc-question-${W}.png`)});
      await page.click('.qc-sheet [data-qc="opt"]:has-text("How fast velocity changes")'); await page.waitForSelector(".qc-fb.ok");
      ok(/Right\./.test(await page.textContent(".qc-fb")) && /From /.test(await page.textContent(".qc-fb")), "a right answer says so, with where it came from");
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `qc-feedback-${W}.png`)});
      await page.click('.qc-sheet [data-qc="next"]');
      await page.click('.qc-sheet [data-qc="opt"][data-k="1"]'); await page.waitForSelector(".qc-fb.no");
      ok(/Not quite\. The answer is True\./.test(await page.textContent(".qc-fb")), "a wrong answer gives the right one");
      await page.click('.qc-sheet [data-qc="next"]'); await page.waitForSelector("#qcIn");
      await page.fill("#qcIn", "velocity goes up"); await page.press("#qcIn", "Enter"); await page.waitForSelector(".qc-fb.no", {timeout: 8000});
      ok(/v = u \+ at/.test(await page.textContent(".qc-fb")), "a typed answer is checked, and explained");
      await page.click('.qc-sheet [data-qc="next"]'); await page.click('.qc-sheet [data-qc="opt"]:has-text("Velocity")'); await page.waitForSelector(".qc-fb.ok");
      await page.click('.qc-sheet [data-qc="next"]'); await page.click('.qc-sheet [data-qc="opt"][data-k="1"]'); await page.waitForSelector(".qc-fb.ok");
      await page.click('.qc-sheet [data-qc="next"]'); await page.waitForSelector(".qc-sheet .tb-score");
      t = await dlgText(page);
      ok(/3 of 5 right\./.test(t) && /Kinematics is (OK|Shaky|Strong) on your Midterm topics \(was Not checked\)\./.test(t), "the score, and the topic's new level with what it was: " + t.slice(0, 300));
      ok(await page.locator(".qc-sheet .tb-miss li").count() === 2 && /saved to your Midterm practice/.test(t), "what was missed, saved to the exam's practice");
      ok(await page.locator(".qc-sheet .sheet-foot .btn.primary").count() === 1, "one primary button for the next step: " + (await page.textContent(".qc-sheet .sheet-foot .btn.primary")));
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `qc-result-${W}.png`)});
      await page.waitForTimeout(300);
      const s = await st(page);
      ok(s.tasks.ex1.checks.t1.quick.right === 3 && s.tasks.ex1.checks.t1.quick.total === 5, "the result is kept on the exam (ex.checks)");
      ok(s.tasks.ex1.pool.filter(x => x.missed && x.src === "quick" && x.topicId === "t1").length === 2, "the missed questions are in the exam's pool, marked missed");
      ok(s.tasks.s4.status === "done", "the session it was started from is done");
      ok(await page.evaluate(() => SBPREP.verdicts("ex1").find(v => v.t.id === "t1").basis.some(b => /^Quick Check on .+ \(3 of 5\)$/.test(b))), "Kinematics' Based on names the Quick Check");
      await page.click('.qc-sheet [data-qc="end"], .qc-sheet .sheet-head [data-act="close"]').catch(() => {}); await page.keyboard.press("Escape"); await page.waitForTimeout(200);

      // Today's Plan and the course: the readiness chip
      await page.evaluate(() => { const T = window.__sbProStudy; if (document.querySelector("dialog[open]")) document.querySelector("dialog[open]").close(); T.ui.tab = "board"; T.render(); }); await page.waitForTimeout(300);
      const pct = await page.evaluate(() => SBPREP.pct(window.__sbProStudy.state().tasks.ex1));
      ok(pct != null && await page.evaluate(p => SBPREP.chip(window.__sbProStudy.state().tasks.ex1) === `<span class="pr-chip pp-chip" title="Readiness from your checks, sessions and cards">${p}% ready</span>`, pct), "the readiness chip says today's readiness: " + pct + "% ready");
      await page.evaluate(() => { const T = window.__sbProStudy; T.ui.tab = "courses"; T.ui.courseId = "c1"; T.render(); }); await page.waitForTimeout(400);
      ok(new RegExp(pct + "% ready").test(await page.evaluate(() => (document.querySelector(".pp-exams") || {}).innerText || "")), "and in the course's exam list");
      await page.evaluate(() => { const e = document.querySelector(".pp-exams"); if (e) e.scrollIntoView({block: "center"}); }); await page.waitForTimeout(150);
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `course-exams-${W}.png`)});

      // a flashcards session: Start studies the topic's cards, and finishing them marks it done
      await page.evaluate(() => SBPREP.start("s2")); await page.waitForTimeout(400);
      ok(await page.evaluate(() => window.__sbProStudy.ui.fc && window.__sbProStudy.ui.fc.mode === "study"), "Start on a flashcards session opens the study round");
      for (let i = 0; i < 40 && await page.evaluate(() => { const f = window.__sbProStudy.ui.fc; return !!(f && f.q && f.i < f.q.length); }); i++) {
        await page.evaluate(() => { const b = document.querySelector('[data-act="fc-flip"]'); if (b && !b.classList.contains("is-flipped")) b.click(); }); await page.waitForTimeout(60);
        await page.evaluate(() => { const b = document.querySelector('[data-act="fc-rate"][data-id="good"], [data-act="fc-rate"][data-rate="good"], [data-rate="good"]'); if (b) b.click(); }); await page.waitForTimeout(80);
      }
      // (on a busy machine the last card's save and redraw take longer than a fixed 300 ms)
      await page.waitForFunction(() => window.__sbProStudy.state().tasks.s2.status === "done", null, {timeout: 8000}).catch(() => {});
      ok((await st(page)).tasks.s2.status === "done", "finishing the round marks the session done");

      // forecast against result: marking the exam done keeps its forecast, and proof() lists it with the mark
      await page.evaluate(() => { const T = window.__sbProStudy; T.ui.fc = null; T.ui.tab = "board"; T.render(); });
      await F.act(page, "toggle", "ex1"); await page.waitForTimeout(300);
      const snap = (await st(page)).tasks.ex1.readySnap;
      ok(snap && Number.isFinite(snap.forecast), "marking the exam done keeps its exam-day forecast beside the readiness: " + JSON.stringify(snap));
      await page.evaluate(() => { const s = window.__sbProStudy.state(); s.tasks.ex1.mark = {got: 84, outOf: 100}; });
      const pr = await page.evaluate(() => SBPREP.proof());
      ok(pr.length === 2 && pr.some(p => p.examId === "ex1" && p.got === 84 && p.forecast === snap.forecast && p.courseId === "c1" && p.title === "Midterm") && pr.some(p => p.examId === "q1" && p.forecast === 81 && p.got === 70), "SBPREP.proof() lists forecast against result: " + JSON.stringify(pr));
      ok(page.errs.length === 0, "no console errors: " + page.errs.join("; "));
      await ctx.close();
    }

    // free plan: Quick Check is visible where it lives, metered by the free-use rule; the exam's one offer opens it on the weakest topic
    for (const [W, H] of [[1280, 900], [390, 844]]) {
      console.log("== free, " + W + " wide");
      // (a goal the course already meets, so Fix This Grade's own offer doesn't take the day's one automatic offer)
      const seed = graded(); seed.courses[0].grading = {goal: 65}; seed.tasks.forEach(t => { if (t.id === "ex1") { t.due = F.plus(6); t.start = t.due; t.prep.topics[1].conf = "ok"; t.planTopics[1].conf = "ok"; } });
      const {ctx, page} = await F.mk(browser, W, H, {ai: true, free: true, seed, dsf: 2});
      ctx.aiReply = reply(ctx);
      await page.evaluate(() => { const T = window.__sbProStudy; T.ui.tab = "board"; T.render(); }); await page.waitForTimeout(500);
      const of = await page.evaluate(() => { const o = SBPREP.offerFor("ex1"); return o && {kind: o.kind, topic: o.v.t.id}; });
      ok(of && of.kind === "quick", "one offer for the exam: its weakest topic isn't Shaky, so the free Quick Check: " + JSON.stringify(of));
      const card = await page.evaluate(() => (document.querySelector('.offer-card[data-offer="ex"]') || {}).innerText || "");
      ok(/Check .+, a topic you haven't checked yet: 5 questions from your own notes\. 1 free Quick Check left/.test(card), "the offer card names the topic and the free check: " + card);
      ok(await page.locator(".tb-offer").count() === 0, "and Teach It Back's free check card isn't shown for it the same day");
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `today-offer-free-${W}.png`)});
      await page.click('.offer-card[data-offer="ex"] [data-act="offer-go"]');
      await page.waitForSelector(".qc-sheet .qc-stem", {timeout: 8000});
      ok(/Question 1 of 5/.test(await dlgText(page)) && await page.evaluate(() => StudyboardPlan.runsLeft("quiz") === 0), "it opens Quick Check on that topic directly, spending the free check");
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `qc-free-${W}.png`)});
      await page.keyboard.press("Escape"); await page.waitForTimeout(200);
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector("#ppBody .pp-hero");
      ok(await page.locator('#ppBody .tm-list [data-act="qc-open"] .pro-badge').count() >= 1, "with the free check used, Check It shows the PRO badge (still visible)");
      ok(await page.locator("#ppBody .pp-fc-lock").count() === 1 && !/Your forecast (is|clears)/.test(await dlgText(page)) && /You need [\d.]+% on this for your D in PHYS 101/.test(await dlgText(page)), "free: the need line shows, the forecast gap stays with the Pro forecast");
      await page.waitForTimeout(500); await page.screenshot({path: path.join(OUT, `prep-free-${W}.png`)});
      await page.click('#ppBody .tm-list [data-act="qc-open"]'); await page.waitForTimeout(500);
      ok(/Quick Check/.test(await dlgText(page)) && /every two weeks|with Pro/.test(await dlgText(page)), "and opens the Pro sheet with the reason");
      ok(page.errs.length === 0, "no console errors: " + page.errs.join("; "));
      await ctx.close();
    }
    console.log(`\nexam-spine.e2e: ${n} checks passed. Screenshots in ${OUT}`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
