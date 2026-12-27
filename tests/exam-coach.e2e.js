// Browser test for how the exam tools work together: node tests/exam-coach.e2e.js
// Quick Check's replayed questions and second round, a lecture-only topic, moved sessions and the forecast's pace, a plan too short for
// its exam, the exam's own day, a mock exam in each state (written, running, out of time, marked, sat again), what Listen can and
// can't say, Teach It Back's misses and drafts, and picture cards in lists. The AI is mocked (tests/exam-study-fixture.js).
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const flat = s => String(s || "").replace(/\s+/g, " ").trim();
const txt = async (page, sel) => flat(await page.evaluate(s => (document.querySelector(s) || {}).innerText || "", sel || "dialog[open]"));
const shut = page => page.evaluate(() => { const d = document.querySelector("#dlg"); if (d.open) d.close(); });
const verdict = (page, id) => page.evaluate(t => { const v = SBPREP.verdicts("ex1").find(x => x.t.id === t); return {lvl: v.lvl, score: v.score, basis: v.basis}; }, id);
const pool = page => page.evaluate(() => SBPREP.pool("ex1"));
const fc = page => page.evaluate(() => SBPREP.forecast(window.__sbProStudy.state().tasks.ex1));
const undo = async page => { await page.click("#toastUndo"); await page.waitForTimeout(250); };
const reload = async page => { await page.reload(); await page.waitForSelector("#view", {state: "attached"}); await page.waitForFunction(() => window.__sbProStudy && window.SBPREP && window.SBMOCK && window.SBPRO && document.readyState === "complete"); await page.waitForTimeout(1500); };
const edit = async (page, fn, arg) => { await page.evaluate(([f, a]) => { const s = JSON.parse(localStorage.getItem("coursework:v2")); (0, eval)("(" + f + ")")(s, a); localStorage.setItem("coursework:v2", JSON.stringify(s)); Storage.prototype.setItem = () => {}; }, [fn.toString(), arg]); await reload(page); };   // (and the page being left can't save its own copy over it)

const single = (stem, i) => ({type: "single", stem, options: [`Right ${i}`, `Slip ${i}`, `Sign error ${i}`, `Unit error ${i}`], correct: [0], answer: "", rationale: "Because. [1]", optionNotes: ["", "", "", ""], topic: "", source: "[1]", hint: ""});
const WAVES = ["What sets the pitch of a sound?", "What does a wave carry from place to place?", "Which wave needs a material to travel in?", "How are period and frequency linked?", "What happens to wavelength when frequency doubles?", "Which wave travels fastest in air?", "What is amplitude a measure of?"];
const FORCES = ["What does the net force on an object set?", "Two equal and opposite forces act on a box. What happens?", "Which force acts at right angles to a surface?", "What does friction oppose?", "A heavier cart gets the same push. What changes?", "Which pair of forces is a Newton's third law pair?", "What keeps a satellite in orbit?"];
// (a second round gets two of these again, which must not be asked, and the rest new)
const MORE = FORCES.slice(0, 2).concat(["Why does a falling skydiver reach a steady speed?", "What is the resultant of two forces at right angles?", "Which way does air resistance act?", "What does a spring's force depend on?", "Why do seat belts help in a crash?"]);
const T = ["Kinematics", "Forces", "Kinematics", "Forces", "Waves", "Forces", "Kinematics", "Waves", "Forces", "Waves"];
const paper = () => ({blueprint: "Even.", format: "", questions: T.map((topic, i) => i === 9 ? {type: "short", stem: "What is the unit of frequency?", options: [], correct: [], answer: "hertz", rationale: "Cycles per second.", optionNotes: [], topic, source: "", hint: ""}
  : Object.assign(single(`${topic} question ${i + 1}: which statement is correct?`, i), {topic}))});
const TEACH = {right: [{point: "Force causes acceleration.", source: "S1"}], missed: [{point: "Inertia resists a change in motion.", kind: "missed", source: "S1", front: "What is inertia?", back: "An object's resistance to a change in its motion"}, {point: "Weight is a force.", kind: "wrong", source: "S1", front: "Is weight a mass or a force?", back: "A force: mass times gravity"}],
  confidence: "ok", reason: "The main idea is there.", fit: "yes", about: ""};
const TQ = {questions: [{q: "Why does a heavier cart speed up less for the same push?", source: "S1"}, {q: "What is inertia, in your own words?", source: "S1"}, {q: "How do weight and mass differ?", source: "S1"}], fit: "yes", about: ""};
// one reply for each kind of call; ctx.last is the Quick Check's prompt
const answers = (ctx, o = {}) => { ctx.aiReply = () => { const t = JSON.stringify(ctx.aiCalls[ctx.aiCalls.length - 1]);
  if (/Write a mock exam/.test(t)) return paper(); if (/examiner who checks a mock exam/.test(t)) return {fixes: []}; if (/mark short exam answers by meaning/.test(t)) return {marks: [{n: 1, correct: true, note: ""}]};
  if (/Write exactly \d+ short/.test(t)) return TQ; if (/<explanation>/.test(t)) return TEACH;
  if (/high-quality practice exam questions/.test(t)) { ctx.last = t; const L = o.qs || (/just answered these/.test(t) ? MORE : FORCES); return {title: "Check", questions: L.map(single)}; }
  return {}; }; };
const calls = (ctx, re) => ctx.aiCalls.filter(c => re.test(JSON.stringify(c))).length;
const mk = async (b, w, h, o) => { const r = await F.mk(b, w, h, Object.assign({ai: true}, o || {})); answers(r.ctx, o); return r; };
const stem = page => txt(page, ".qc-stem");
const pick = async (page, words) => { await page.locator("#dlg[open] .qc-opt").filter({hasText: words}).click(); await page.waitForSelector(".qc-fb"); };
const next = async page => { await page.click('[data-qc="next"]'); await page.waitForTimeout(80); };

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    {
      console.log("== Quick Check");
      const {ctx, page} = await mk(browser, 390, 844);
      await F.act(page, "qc-open", "ex1", {topic: "t2"}); await page.waitForSelector(".qc-stem");
      const first = [];
      for (let i = 0; i < 5; i++) { first.push(await stem(page)); await pick(page, i === 1 ? "Slip" : "Right"); await next(page); }
      await page.waitForSelector('[data-qc="more"]');
      const P = await pool(page), miss = P.filter(x => x.missed);
      ok(miss.length === 1 && miss[0].q === first[1] && miss[0].type === "single" && miss[0].options.length === 4 && miss[0].options[miss[0].correct[0]] === miss[0].a, "the question missed is kept with its choices: " + JSON.stringify(miss[0]));
      ok(await page.locator('[data-qc="more"].primary').count() === 0 && /5 More Questions/.test(await txt(page, '[data-qc="more"]')), "5 More Questions is there, and it isn't the main button");
      await page.click('[data-qc="more"]'); await page.waitForSelector(".qc-stem"); await page.waitForTimeout(100);
      const second = await page.evaluate(() => SBQUICK._state().qs.map(q => q.stem));
      ok(second.length >= 4 && !second.some(q => first.includes(q)), "the second round asks none of the first one's questions: " + second.join(" | "));
      await page.click('[data-qc="end"]'); await page.waitForTimeout(200);
      ok(!(await page.evaluate(() => document.querySelector("#dlg").open)), "End Check with nothing answered just closes");
      await F.act(page, "qc-open", "ex1", {topic: "t2"}); await page.waitForSelector(".qc-stem");
      ok(await stem(page) === first[1] && /You missed this one before/.test(await txt(page)) && await page.locator("#dlg[open] .qc-opt").count() === 4, "next time the missed question comes back as it was, with its four choices: " + await stem(page));
      await pick(page, "Right"); await next(page); const v0 = await verdict(page, "t2");
      await pick(page, "Right"); await page.click('[data-qc="end"]'); await page.waitForTimeout(200);
      ok(/You stopped after 2 of 5/.test(await txt(page)) && JSON.stringify(await verdict(page, "t2")) === JSON.stringify(v0), "End Check after 2 answers shows how they went, and doesn't re-rate the topic");
      ok((await pool(page)).filter(x => x.missed).length === 0, "and the question answered right this time stops counting as missed");
      ok(await F.noHScroll(page) && await F.dlgScroll(page) && !page.errs.length, "it fits a phone, no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // a topic whose only material is a recorded lecture; then one whose only file can't be read
      const seed = F.SEED(); seed.files = [{id: "f9", name: "Lecture 9 Waves", folderId: "lectures", courseId: "c1", created: F.NOW.getTime() - 864e5, size: 10, type: "text/plain", tr: {text: "A wave carries energy and not matter. " + "Frequency times wavelength gives the speed of the wave. ".repeat(12)}, lec: {src: "paste", sum: ""}},
        {id: "f8", name: "Scan 12.png", folderId: "", courseId: "c1", created: F.NOW.getTime() - 864e5, size: 10, type: "image/png"}];
      const tp = seed.tasks[0].prep.topics; tp[2].links = [{k: "file", id: "f9", title: "Lecture 9 Waves", deckId: "", cardIds: null, total: 0}]; tp.push({id: "t4", name: "Optics", conf: "ok", weight: null, done: false, edited: true, links: [{k: "file", id: "f8", title: "Scan 12.png", deckId: "", cardIds: null, total: 0}]});
      const {ctx, page} = await mk(browser, 1280, 800, {seed, qs: WAVES});
      await F.act(page, "qc-open", "ex1", {topic: "t3"}); await page.waitForSelector(".qc-stem", {timeout: 15000});
      ok(/A wave carries energy and not matter/.test(ctx.last), "a topic with only a recorded lecture is checked from its transcript");
      await shut(page); await F.act(page, "qc-open", "ex1", {topic: "t4"}); await page.waitForTimeout(1500);
      ok(/Couldn't find any words to read in .*Scan 12\.png/.test(await txt(page)), "a topic with only a picture says it couldn't find words to read in it: " + (await txt(page)).slice(0, 260));
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // the free plan: the second round goes through the same count as a first one
      const {ctx, page} = await mk(browser, 1280, 800, {free: true});
      await F.act(page, "qc-open", "ex1", {topic: "t2"}); await page.waitForSelector(".qc-stem");
      for (let i = 0; i < 5; i++) { await pick(page, "Right"); await next(page); }
      await page.waitForSelector('[data-qc="more"]');
      const left = await page.evaluate(() => StudyboardPlan.runsLeft("quiz")), before = calls(ctx, /high-quality practice exam questions/);
      ok(left > 0 || await page.locator('[data-qc="more"] .pro-badge').count() === 1, "with the free check used, 5 More Questions carries the Pro tag");
      for (let i = 0; i < left; i++) await page.evaluate(() => StudyboardPlan.takeRun("quiz"));
      await page.click('[data-qc="more"]'); await page.waitForTimeout(600);
      ok(await page.locator(".qc-stem").count() === 0 && calls(ctx, /high-quality practice exam questions/) === before, "and opens Pro instead of writing more");
      await ctx.close();
    }
    {
      console.log("== The forecast");
      const seed = F.SEED(), st = k => seed.tasks.find(t => t.id === "s" + k);
      [1, 2, 3].forEach(k => Object.assign(st(k), {hours: 4, start: F.plus(-4 + k), due: F.plus(-4 + k)})); Object.assign(st(1), {status: "done", doneAt: F.NOW.getTime() - 3 * 864e5});
      const {ctx, page} = await mk(browser, 1280, 800, {seed});
      const f0 = await fc(page);
      ok(f0.dueSoFar === 3 && f0.doneSoFar === 1 && f0.size.k === 1, "three sessions came due and one was done: " + JSON.stringify({due: f0.dueSoFar, done: f0.doneSoFar, pace: f0.pace}));
      await F.act(page, "prep-catch", "ex1"); await page.waitForTimeout(400);
      const f1 = await fc(page);
      ok(f1.slipped === 0 && f1.moved === 2 && f1.dueSoFar === 3 && f1.doneSoFar === 1 && f1.pace <= f0.pace + 2, "Catch Up moves the missed ones, and the pace doesn't jump: " + JSON.stringify({before: f0.pace, after: f1.pace}));
      ok((await F.store(page)).tasks.filter(t => t.planDue).every(t => t.prepFor === "ex1" && t.planDue < t.due), "each moved session keeps the day it was first planned for");
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector(".pp-fc");
      ok(/you've done 1 of the 3 sessions so far \(2 moved to later days\)/.test(await txt(page, ".pp-fc")), "the forecast says some were moved: " + (await txt(page, ".pp-fc")).slice(0, 220));
      await shut(page); await undo(page);
      ok(!(await F.store(page)).tasks.some(t => t.planDue) && (await fc(page)).slipped === 2, "Undo puts the days back and drops the note of the first day");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // a plan with 1h 30m of sessions for an exam that needs far more, then the exam's own day
      const {ctx, page} = await mk(browser, 390, 844);
      const f = await fc(page);
      ok(f.size.k < 0.5 && f.full < 50, "finishing a plan much too short for its exam isn't forecast as ready: " + JSON.stringify({size: f.size, full: f.full}));
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector(".pp-fc");
      ok(/Your plan has 1h 30m of study and this exam needs about \d+h( 30m)?, so finishing it counts for part of that\./.test(await txt(page, ".pp-fc-size")) && await F.noHScroll(page) && await F.dlgScroll(page), "one line says why: " + await txt(page, ".pp-fc-size"));
      ok(await page.locator("#ppBody .pp-fc .btn.primary").count() === 1 && await page.locator("#ppFoot .btn.primary").count() === 0, "the plan has one main button: the topic to do next");
      await edit(page, (s, d) => { s.tasks.forEach(t => { if (t.id === "ex1") { t.due = t.start = d.today; t.time = "18:00"; t.prep.examDue = d.today; } if (t.prepFor === "ex1") t.due = t.start = d.past; }); }, {today: F.plus(0), past: F.plus(-1)});
      await F.act(page, "exam-plan", "ex1"); await page.waitForSelector(".pp-fc-dday");
      const t = await txt(page, ".pp-fc-dday");
      ok(/Exam Day/.test(t) && /Open Last Look/.test(t) && /Sessions you missed don't matter now/.test(t) && !/If you finish the plan|At your pace/.test(t), "on the day itself: what still helps, no plan left to finish: " + t);
      ok(await page.locator('#dlg [data-act="prep-catch"]').count() === 0, "and no Catch Up");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      console.log("== Mock Exam");
      const {ctx, page} = await mk(browser, 390, 844);
      const card = async () => { await shut(page); await F.act(page, "exam-plan", "ex1"); await page.waitForSelector(".pp-mock"); return txt(page, ".pp-mock"); };
      const go = async () => { await page.click('.pp-mock [data-act="mock-open"]'); };
      const AI = /Write a mock exam|examiner who checks a mock exam|mark short exam answers by meaning/;
      await F.act(page, "mock-open", "ex1"); await page.waitForSelector(".mock-setup"); await page.click('[data-mk-n="10"]'); await page.click("#mkGo"); await page.waitForSelector("#mkStart");
      ok(/stays in your Prep Plan until you sit it/.test(await txt(page)), "a paper just written says it can wait");
      const n0 = calls(ctx, AI);
      let c = await card();
      ok(/Your paper is written: 10 questions, 15 minutes/.test(c) && /Sit It Now/.test(c), "not sat yet: the Prep Plan offers it: " + c);
      await go(); await page.waitForSelector("#mkStart");
      ok(calls(ctx, AI) === n0 && /Write a New Paper Instead/.test(await txt(page)), "it opens the same paper, with a new one a tap away");
      await page.click("#mkStart"); await page.waitForSelector("form.mock-paper");
      await page.clock.runFor(15 * 60000 + 2000); await page.waitForFunction(() => !document.querySelector("#dlg").open);
      ok(/nothing answered, so this paper isn't counted/.test(await txt(page, "#toast")) && !(await F.exam(page)).mock && /Sit It Now/.test(await card()), "the time running out on a paper with nothing answered isn't a 0%: it's still there to sit");
      await go(); await page.waitForSelector("#mkStart"); await page.click("#mkStart"); await page.waitForSelector("form.mock-paper");
      for (const i of [0, 1, 2]) await page.locator(`#mkQ${i} .mock-opt`).filter({hasText: "Right"}).click();
      await page.fill("#mkQ9 .mock-in", "Hz");
      await shut(page); await page.waitForTimeout(200);
      ok(/clock is still running/.test(await txt(page, "#toast")) && /Go Back/.test(await txt(page, "#toast")), "closing it says the clock is still running");
      await page.evaluate(() => { const t = document.querySelector("#toastMsg"); if (t) t.textContent = ""; }); await F.act(page, "exam-plan", "ex1"); await page.waitForSelector(".pp-mock"); await shut(page); await page.waitForTimeout(200);
      ok(!/clock is still running/.test(await txt(page, "#toast")), "said once, not after every other sheet closed");
      c = await card(); ok(/clock is running: about 1[45] min left/.test(c) && /Go Back to It/.test(c), "running: " + c);
      // the time runs out with the app closed
      await page.evaluate(() => { const k = "studyboard:mock:run", r = JSON.parse(localStorage.getItem(k)); Object.values(r).forEach(x => { x.start -= 26 * 3600e3; }); localStorage.setItem(k, JSON.stringify(r)); });
      await reload(page);
      c = await card(); ok(/The time ran out on your paper\. Your answers are kept/.test(c) && /See How You Did/.test(c), "a day later the answers are still there: " + c);
      await go(); await page.waitForSelector(".mock-done");
      let t = await txt(page);
      ok(/30%/.test(t) && /3 of 10 correct/.test(t) && /Handed in when the 15 minutes ran out/.test(t) && calls(ctx, AI) === n0, "it's marked like any other, with no AI call nobody asked for");
      ok(/1 typed answer isn't worded like the answer key/.test(t) && await page.locator("#mkAi").count() === 1 && await F.dlgScroll(page), "the typed answer it couldn't match can go to the AI, by a tap");
      ok((await F.exam(page)).mock.pct === 30 && (await pool(page)).filter(x => x.missed).length === 7, "the result counts, and the 7 missed are kept for practice");
      await page.click("#mkAi"); await page.waitForFunction(() => /4 of 10 correct/.test(document.querySelector("#dlg").innerText));
      let ex = await F.exam(page), qz = Object.values((await F.store(page)).decks).flatMap(d => d.aiQuizzes || []).find(q => q.kind === "mock"), q9 = qz.questions[9];
      ok(ex.mock.pct === 40 && ex.mock.n === 1 && qz.results.length === 1 && qz.results[0].score === 4 && q9.tries === 1 && !q9.miss, "the AI's reading corrects the same result, once: " + JSON.stringify([ex.mock.pct, ex.mock.n, qz.results.length, q9.tries, q9.miss]));
      ok((await pool(page)).filter(x => x.missed).length === 6, "and that question stops counting as missed");
      c = await card(); ok(/Last one: 40% \(4 of 10\)/.test(c) && /See That Paper/.test(c) && /Sit Another/.test(c), "marked: " + c);
      await page.click('[data-act="mock-see"]'); await page.waitForSelector(".mock-done"); t = await txt(page);
      ok(/4 of 10 correct/.test(t) && await page.locator(".mock-rv").count() === 10 && /Correct\. Hz|hertz/.test(t) && !/Readiness \d/.test(t), "See That Paper shows it as it was marked");
      // the same paper again: practice, not fresh evidence
      const was = await page.evaluate(() => ({pct: SBPREP.pct("ex1"), v: SBPREP.verdicts("ex1").map(x => [x.lvl, x.score])}));
      await card(); await go(); await page.waitForSelector("#mkAgain"); await page.click("#mkAgain"); await page.waitForSelector("form.mock-paper");
      for (let i = 0; i < 9; i++) await page.locator(`#mkQ${i} .mock-opt`).filter({hasText: "Right"}).click(); await page.fill("#mkQ9 .mock-in", "hertz");
      await page.click("#mkHand"); await page.waitForSelector(".mock-done"); t = await txt(page);
      ok(/100%/.test(t) && /You'd seen this paper before, so this score is practice/.test(t) && !/Exam-ready/.test(t), "sat again: its score shows, as practice");
      ex = await F.exam(page);
      ok(ex.mock.pct === 40 && ex.mock.re.pct === 100 && JSON.stringify(await page.evaluate(() => ({pct: SBPREP.pct("ex1"), v: SBPREP.verdicts("ex1").map(x => [x.lvl, x.score])}))) === JSON.stringify(was), "readiness and every topic stay as the first sitting left them");
      ok((await pool(page)).filter(x => x.missed).length === 0, "but the questions got right this time come off the missed list");
      c = await card(); ok(/Last one: 40%/.test(c) && /Same paper again: 100%, for practice/.test(c), "the Prep Plan shows both: " + c);
      ok(await F.noHScroll(page) && !page.errs.length, "it fits a phone, no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      console.log("== Listen");
      const seed = F.SEED(), d1 = seed.decks[0]; d1.cards.forEach(c => { if (["k1", "k2", "k4", "k5"].includes(c.id)) Object.assign(c, {seen: 2, right: 2, box: 2, last: F.plus(-2), due: F.plus(3)}); });
      const tp = seed.tasks[0].prep.topics; tp[2].links = [{k: "deck", id: "d1", title: "Mechanics", deckId: "", cardIds: ["k1", "k2", "k4", "k5"], total: 4}]; tp[0].links = []; tp[1].links = [];
      const {ctx, page} = await mk(browser, 390, 844, {seed});
      await page.evaluate(() => { SBPREP.record("ex1", "t1", {src: "listen", right: 60, total: 60}); }); await page.waitForTimeout(200);
      const v = await verdict(page, "t1");
      ok(v.lvl === "ok" && v.score < 80 && /^Listen/.test(v.basis[0]) && (await F.exam(page)).prep.topics[0].conf === "ok", "60 of 60 cards heard and none marked: OK, never Strong, from Listen alone: " + JSON.stringify(v));
      await page.evaluate(() => { window.__said = []; Object.defineProperty(window, "speechSynthesis", {configurable: true, value: {speaking: false, pending: false, paused: false, getVoices: () => [], cancel(){}, pause(){}, resume(){}, speak(u){ window.__said.push(u.text); setTimeout(() => u.onend && u.onend({}), 5); }}}); window.SpeechSynthesisUtterance = function(t){ this.text = t; }; localStorage.setItem("studyboard:listen", JSON.stringify({set: "all", gap: 1})); });
      await page.evaluate(() => SBLISTEN.open({cards: ["k1", "k2", "k4", "k5"].map(id => ({deckId: "d1", id})), deckIds: ["d1"]})); await page.waitForSelector(".ls-body");
      await page.click('[data-act="ls-unsure"]'); await page.click('#dlg .sheet-foot [data-act="close"]'); await page.waitForTimeout(300);
      ok(/1 card you weren't sure of is due today/.test(await txt(page, "#toast")), "Done with a card marked brings it back today: " + await txt(page, "#toast"));
      const due = async () => (await F.deck(page, "d1")).cards.filter(c => c.due === F.plus(0)).length;
      ok(await due() === 1, "one card is due today"); await undo(page); ok(await due() === 0, "Undo puts it back");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      console.log("== Teach It Back");
      const {ctx, page} = await mk(browser, 390, 844);
      await F.act(page, "tb-open", "ex1", {topic: "t2"}); await page.waitForSelector(".tb-scope");
      ok(/Skip for Now/.test(await txt(page)), "What's on Your Midterm can be skipped"); await page.click("#tbSkip"); await page.waitForSelector("#tbA0");
      ok((await F.exam(page)).scope === undefined, "skipping saves nothing");
      await page.fill("#tbA0", "More mass needs more force for the same acceleration because force is mass times acceleration"); await page.fill("#tbA2", "They are the same thing"); await page.waitForTimeout(100); await page.clock.runFor(1000);
      await reload(page); const q0 = calls(ctx, /Write exactly \d+ short/);
      await F.act(page, "tb-open", "ex1", {topic: "t2"}); await page.waitForSelector("#tbA0");
      ok(/^More mass needs/.test(await page.inputValue("#tbA0")) && await page.inputValue("#tbA2") === "They are the same thing" && await page.locator(".tb-scope").count() === 0 && calls(ctx, /Write exactly \d+ short/) === q0, "after a restart the answers are there, on the same questions, and it doesn't ask what's on the exam again today");
      await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-map");
      const P = (await pool(page)).filter(x => x.src === "teach");
      ok(P.length === 2 && P.every(x => x.missed && x.type === "short" && x.topicId === "t2" && x.a), "the two points missed are kept as practice questions: " + P.map(x => x.q).join(" | "));
      ok(!/\(was/.test(await txt(page, ".tb-map-top")), "a first check has no earlier level to compare with");
      ok(await page.evaluate(() => JSON.parse(localStorage.getItem("studyboard:tbDraft") || "{}")["ex1|t2"]) === undefined, "and the draft is gone once it's checked");
      await shut(page); await F.act(page, "look-open", "ex1"); await page.waitForSelector(".lk-it");
      ok(/Missed in Teach It Back/i.test(await txt(page)) && /What is inertia\?/.test(await txt(page)), "Last Look lists them, and says where they were missed");
      await shut(page); await F.act(page, "qc-open", "ex1", {topic: "t2"}); await page.waitForSelector(".qc-stem");
      ok(/Is weight a mass or a force|What is inertia/.test(await stem(page)) && /You missed this in Teach It Back/.test(await txt(page)), "Quick Check asks one again: " + await stem(page));
      await shut(page); await F.act(page, "tb-open", "ex1", {topic: "t2"}); await page.waitForSelector('[data-tb="again"]'); await page.click('[data-tb="again"]'); await page.waitForTimeout(200); await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-map");
      ok((await pool(page)).filter(x => x.src === "teach").length === 2, "a second check replaces the first one's points");
      await undo(page); ok((await pool(page)).filter(x => x.src === "teach").length === 2 && (await F.exam(page)).tbChecks.t2, "and Undo goes back to the first check");
      // opened in the same moment another sheet closes: that sheet's close event comes after, and must not let go of this one
      await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "tb-open"; b.dataset.id = "ex1"; b.dataset.topic = "t2"; document.body.appendChild(b); const d = document.querySelector("#dlg"); if (!d.open) d.showModal(); d.close(); b.click(); b.remove(); });
      await page.waitForSelector('[data-tb="again"]'); await page.waitForTimeout(200); await page.click('[data-tb="again"]');
      ok(await page.waitForSelector('[data-tb="check"]', {timeout: 5000}).then(() => true, () => false), "opened as another sheet closes, its buttons work"); await shut(page);
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // a plan made today: its topics were just chosen, so the check starts at once
      const seed = F.SEED(); seed.tasks[0].prep.createdAt = F.NOW.getTime() - 3600e3;
      const {ctx, page} = await mk(browser, 1280, 800, {seed});
      await F.act(page, "tb-open", "ex1", {topic: "t2"}); await page.waitForSelector("#tbA0");
      ok(await page.locator(".tb-scope").count() === 0, "with a plan made today, Teach It Back goes straight to its questions");
      await ctx.close();
    }
    {
      console.log("== Picture cards");
      const seed = F.SEED(); seed.decks[0].cards.forEach(c => { if (c.img) Object.assign(c, {seen: 4, wrong: 3, right: 1, box: 0, last: F.plus(-1), due: F.plus(0)}); });
      const {ctx, page} = await mk(browser, 390, 844, {seed}); await F.putPicture(page);
      await F.act(page, "look-open", "ex1"); await page.waitForSelector(".lk-it");
      const L = await page.evaluate(() => [...document.querySelectorAll(".lk-it")].map(x => x.innerText.replace(/\s+/g, " ")).filter(x => /diagram/i.test(x)));
      ok(L.length === 1 && /Free-body diagram: 3 labels you keep missing/.test(L[0]) && /Weight/.test(L[0]) && /Practice Diagram/.test(L[0]) && !/Name the hidden label/.test(await txt(page)), "Last Look has one line for the diagram: " + L.join(" || "));
      await page.click(".lk-dp"); await page.waitForSelector(".dp-sheet"); ok(true, "and Practice Diagram opens on it"); await shut(page);
      await page.evaluate(() => { [...document.querySelectorAll("button,a")].find(b => /^Review/.test(b.innerText.trim()) && b.offsetParent).click(); }); await page.waitForTimeout(400); await F.act(page, "fc-open", "d1"); await page.waitForSelector(".dk-ws");
      const w = await txt(page, ".dk-ws");
      ok(/Free-body diagram: Weight/.test(w) && /Free-body diagram: Friction/.test(w) && /Make a Quiz on These/.test(w) && await page.locator(".ws-row").count() === 0, "the deck's Weak Spots name each label, once on the page: " + w);
      ok(await F.noHScroll(page) && !page.errs.length, "it fits a phone, no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`exam-coach.e2e.js: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
