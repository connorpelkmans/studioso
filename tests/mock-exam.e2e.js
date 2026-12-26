// Browser test for Mock Exam (99-mock-exam.js): node tests/mock-exam.e2e.js
// From an exam's Prep Plan: a timed paper written from the material linked to its topics, optionally in the style of a past exam the
// student adds (kept as a format description for the course, never the file). No answers until it's handed in; then it's marked by
// topic, kept on the exam, and counted in readiness. One free a term on the free plan.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const txt = (page, q) => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, q);
const T = ["Kinematics", "Kinematics", "Kinematics", "Forces", "Forces", "Forces", "Forces", "Waves", "Waves", "Waves"];
const paper = () => ({format: "Mostly four-option multiple choice with a short scenario and given values in SI units, then two short written answers. Moderate difficulty.",
  questions: T.map((topic, i) => i === 9
    ? {type: "short", stem: `A wave question number ${i + 1}: name the unit of frequency used for periodic motion.`, options: [], correct: [], answer: "hertz", rationale: "Frequency is measured in hertz.", optionNotes: [], topic, source: "", hint: ""}
    : {type: "single", stem: STEMS[i], options: [`Right idea ${i + 1}`, `Common slip ${i + 1}`, `Sign error ${i + 1}`, `Unit error ${i + 1}`], correct: [0], answer: "", rationale: `Idea ${i + 1} follows from the definition.`, optionNotes: ["Yes", "No", "No", "No"], topic, source: "", hint: "peek"})});
const STEMS = ["A cyclist speeds up steadily from rest along a straight road. Which graph shape shows her displacement?", "A ball is thrown straight upward. What is true at the highest point of its flight?", "Two runners finish a lap at different times. Which quantity is zero for both of them?",
  "A crate slides down a rough ramp at constant speed. What can be said about the resultant force?", "A rocket engine pushes exhaust gas backward. Why does the rocket move forward?", "An elevator accelerates upward while a passenger stands on a scale. How does the reading compare with her weight?", "A parachutist reaches terminal velocity. Which pair of forces is balanced then?",
  "A guitar string is tightened while its length stays fixed. What happens to the pitch of the note?", "Ripples pass from deep water into shallow water in a tank. Which property stays the same?", ""];

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    {
      const {ctx, page} = await F.mk(browser, 390, 844, {free: true, ai: true});
      await F.act(page, "prep-plan", "ex1"); await page.waitForSelector(".pp-mock");
      ok(/Mock Exam/.test(await txt(page, ".pp-mock")) && /1 free this term/i.test(await txt(page, ".pp-mock")) && /Sit a Mock Exam/.test(await txt(page, ".pp-mock")), "the Prep Plan offers a Mock Exam, with what's free: " + await txt(page, ".pp-mock"));
      await page.click('.pp-mock [data-act="mock-open"]'); await page.waitForSelector(".mock-setup");
      let t = await txt(page, ".mock-setup");
      ok(/Midterm/.test(t) && /across 3 topics/.test(t) && /No answers until you hand it in/.test(t) && /A Past Exam to Follow/i.test(t) && /uses your free Mock Exam for this term/.test(t), "the setup names the exam, its topics, the rules, the past exam option and the free one");
      ok(await page.locator('[data-mk-n="20"][aria-pressed="true"]').count() === 1 && await page.inputValue("#mkMin") === "30", "20 questions in 30 minutes by default");
      await page.click('[data-mk-n="10"]'); ok(await page.inputValue("#mkMin") === "15", "fewer questions scales the time: 10 in 15 minutes");
      // a past midterm to follow
      await page.setInputFiles("#mkFile", {name: "PHYS101 Midterm 2025.txt", mimeType: "text/plain", buffer: Buffer.from("PHYS 101 Midterm 2025\n1. A 2 kg trolley accelerates at 3 m/s². What is the resultant force?\nA 5 N  B 6 N  C 1.5 N  D 0.67 N\n2. State Newton's third law.")});
      await page.waitForSelector(".mock-past");
      ok(/PHYS101 Midterm 2025\.txt/.test(await txt(page, "#mkPast")) && /will be followed/.test(await txt(page, "#mkPast")), "a past midterm is added as the example to follow");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "the setup fits a phone");
      ctx.aiReply = paper();
      await page.click("#mkGo"); await page.waitForSelector("#mkStart");
      const sent = ctx.aiCalls.filter(c => /Write a mock exam/.test(JSON.stringify(c.contents))).pop(), body = JSON.stringify(sent.contents), sys = JSON.stringify(sent.system_instruction || sent.systemInstruction || "");
      ok(/## Topic: Kinematics/.test(body) && /Velocity/.test(body) && /Forces \(shaky\)/.test(body) && /exactly 10 questions for 15 minutes/.test(body), "the AI gets the material under each topic, the shaky topic marked, and the length");
      ok(/PAST EXAM FROM THIS COURSE \(an example of format only/.test(body) && /A 2 kg trolley/.test(body) && /FORMAT and WEIGHT ONLY/.test(sys) && /Do NOT reuse/.test(sys), "the past midterm goes along as a format and wording example, not to be reused");
      t = await txt(page, ".mock-setup");
      ok(/Your Mock Exam Is Ready/.test(t) && /10 questions · 15 minutes/.test(t) && /clock keeps running/.test(t), "ready: 10 questions, 15 minutes, and the rules");
      let st = await F.store(page);
      ok(st.settings.mockStyles && st.settings.mockStyles.c1 && st.settings.mockStyles.c1.name === "PHYS101 Midterm 2025.txt" && /four-option multiple choice/.test(st.settings.mockStyles.c1.notes) && !JSON.stringify(st.settings.mockStyles).includes("trolley"), "the past exam's format is kept for the course as a description, not the file");
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("mock")) === 0, "the free Mock Exam for the term is used");
      await page.click("#mkStart"); await page.waitForSelector("form.mock-paper");
      ok(await page.locator(".mock-q").count() === 10 && await txt(page, "#mkClock") === "15:00" && /0 of 10 answered/.test(await txt(page, "#mkCount")), "the paper: all 10 questions, the clock at 15:00");
      t = await txt(page, "form.mock-paper");
      ok(!/Idea 1 follows/.test(t) && !/peek/.test(t) && !/hertz/.test(t), "no answers, reasons or hints on the paper");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "the paper fits a phone");
      // answer: 3 Kinematics right; Forces 2 right, 1 wrong, 1 blank; Waves 1 right, 1 wrong, the typed one right by meaning
      for (const [i, k] of [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0], [5, 1], [7, 0], [8, 2]]) await page.locator(`#mkQ${i} .mock-opt`).filter({hasText: ["Right idea", "Common slip", "Sign error", "Unit error"][k]}).click();
      await page.fill("#mkQ9 .mock-in", "Hz");
      ok(/9 of 10 answered/.test(await txt(page, "#mkCount")), "the count of answered questions keeps up");
      // the installed clock also follows real time, so measure from what the clock shows now
      const secs = t => { const m = /^(\d+):(\d\d)$/.exec(t); return m ? +m[1] * 60 + +m[2] : NaN; };
      const c0 = secs(await txt(page, "#mkClock"));
      await page.clock.runFor(125000);
      const c1 = secs(await txt(page, "#mkClock"));
      ok(c0 <= 900 && c0 >= 880 && c0 - c1 >= 125 && c0 - c1 <= 128, "the clock runs: " + await txt(page, "#mkClock"));
      // leaving and coming back: the paper and the clock carry on
      await page.evaluate(() => document.querySelector("#dlg").close()); await page.clock.runFor(5000);
      await F.act(page, "mock-open", "ex1"); await page.waitForSelector("form.mock-paper");
      const c2 = secs(await txt(page, "#mkClock"));
      ok(c1 - c2 >= 5 && c1 - c2 <= 9 && await page.locator("#mkQ0 input:checked").count() === 1 && await page.inputValue("#mkQ9 .mock-in") === "Hz", "set aside and reopened: the answers are there and the clock kept running");
      ctx.aiReply = {marks: [{n: 1, correct: true, note: ""}]};
      await page.click("#mkHand"); await page.waitForTimeout(300);
      ok(/1 question isn't answered/.test(await page.evaluate(() => document.body.innerText)), "Hand In with a blank asks first");
      await page.click("#askYes");
      await page.waitForSelector(".mock-done");
      const grade = ctx.aiCalls[ctx.aiCalls.length - 1];
      ok(/Expected answer: hertz/.test(JSON.stringify(grade.contents)) && /Student's answer: Hz/.test(JSON.stringify(grade.contents)), "a typed answer the app's own check didn't accept is marked by meaning");
      t = await txt(page, ".mock-done");
      ok(/70%/.test(t) && /7 of 10 correct/.test(t) && /Handed in after 2 min of 15 minutes/.test(t), "marked: 70%, 7 of 10, and the time used");
      const tp = await page.evaluate(() => [...document.querySelectorAll(".mock-topics li")].map(li => li.innerText.replace(/\s+/g, " ").trim()));
      ok(/^Forces\b.* 2 of 4$/.test(tp[0]) && /^Waves\b.* 2 of 3$/.test(tp[1]) && /^Kinematics\b.* 3 of 3$/.test(tp[2]), "by topic, weakest first: " + tp.join(" | "));
      ok(/Work on next: Forces/.test(t) && /counts in Midterm's readiness and Exam Day Forecast/.test(t), "it names the topic to work on and says it counts in the forecast");
      ok(/Your answer: Common slip 6/.test(t) && /Answer: Right idea 6/.test(t) && /Idea 6 follows from the definition/.test(t) && /Not answered\./.test(t), "the review shows each missed question with the right answer and why");
      ok(await page.evaluate(() => { const r = [...document.querySelectorAll(".mock-rv")]; return r[0].classList.contains("no") && r[r.length - 1].classList.contains("ok"); }), "missed questions come first");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "the results fit a phone");
      // Explain on a missed question: Ask opens over the results on that question; closing it comes back to the results
      ok(await page.locator(".mock-rv.no [data-mock-exp]").count() === 3 && await page.locator(".mock-rv.ok [data-mock-exp]").count() === 0, "each missed question has Explain, the right ones don't");
      await page.click(".mock-rv.no [data-mock-exp] >> nth=0"); await page.waitForSelector("#sxDlg[open].is-ask");
      ok(/^Why is the answer to ".+" .+\?$/.test(await page.inputValue("#sxQ")) && await page.evaluate(() => document.querySelector("#dlg").open), "Explain asks Ask why, over the results: " + await page.inputValue("#sxQ"));
      await page.keyboard.press("Escape"); await page.waitForTimeout(250);
      ok(await page.evaluate(() => !document.querySelector("#sxDlg").open && !!document.querySelector("#dlg[open] .mock-done")), "closing Ask goes back to the results");
      // results lead with the score and how readiness moved, then one plan button for the weakest topic
      const mv = await txt(page, ".mock-move");
      ok(/^Readiness \d+%.*\d+%$/.test(mv.replace(/\s+/g, " ").trim()) || /Readiness is now \d+%/.test(mv), "readiness before and after: " + mv);
      ok(/Not checked/.test(tp[0]) && /Shaky/.test(tp[0]), "each topic shows the level it moved from and to: " + tp[0]);
      ok(await txt(page, "#mkPlanT") === "Plan Forces" && await page.locator("#mkPlanT.primary").count() === 1 && await page.locator(".mock-done .btn.primary").count() === 1, "Work on next is a card with one primary button: Plan Forces");
      ok(/Retry the 3 Missed/.test(await txt(page, "#mkRetry")) && await page.locator("#mkRetry.primary").count() === 0, "Retry the Missed is secondary");
      st = await F.store(page);
      {
        const e0 = st.tasks.find(x => x.id === "ex1"), pool = e0.pool || [];
        ok(e0.checks && e0.checks.t2 && e0.checks.t2.mock && e0.checks.t2.mock.right === 2 && e0.checks.t2.mock.total === 4 && e0.checks.t1.mock.total === 3, "each topic's score is saved as a mock check");
        ok(pool.filter(q => q.src === "mock" && q.missed).length === 3 && pool.some(q => q.topicId === "t2" && q.missed), "the missed questions join the exam's question pool, marked missed: " + pool.length);
      }
      const nBefore = st.tasks.filter(x => x.prepFor === "ex1").length;
      await page.click("#mkPlanT"); await page.waitForTimeout(300);
      const ps = await txt(page, "#mkPlanS");
      ok(/^Planned\. Forces: .+, then .+\. It's in your Prep Plan and Today's Plan\.$/.test(ps.replace(/\s+/g, " ").trim()), "it says what it planned: " + ps);
      ok(await page.locator("#mkPlanT").count() === 0 && await page.locator("#mkRetry.primary").count() === 1, "the button goes and Retry becomes the one primary button");
      st = await F.store(page);
      {
        const added = st.tasks.filter(x => x.prepFor === "ex1").slice(nBefore), ids = added.map(x => x.prepTopic || (x.topics || []).join());
        ok(st.tasks.filter(x => x.prepFor === "ex1").length === nBefore + 2 && added.every(x => x.type === "Study" && x.due > "2026-10-04" && x.due < "2026-10-14"), "a study session and a re-check are added before the exam: " + added.map(x => x.due + " " + x.kind).join(", "));
        ok(added.length === 2 && added[1].due > added[0].due, "the re-check comes after the study session");
      }
      ok(/Planned Forces/.test(await txt(page, "#toast")) && await page.locator("#toastUndo").count() === 1, "the toast says so, with Undo: " + await txt(page, "#toast")); await page.click("#toastUndo"); await page.waitForTimeout(200);
      ok((await F.store(page)).tasks.filter(x => x.prepFor === "ex1").length === nBefore, "one Undo takes both back");
      st = await F.store(page);
      const ex = st.tasks.find(x => x.id === "ex1"), decks = Array.isArray(st.decks) ? st.decks : Object.values(st.decks), qz = decks.flatMap(d => d.aiQuizzes || []).find(q => q.kind === "mock");
      ok(ex.mock && ex.mock.pct === 70 && ex.mock.byTopic.t1 === 100 && ex.mock.byTopic.t2 === 50 && ex.mock.byTopic.t3 === 67, "the result is kept on the exam, with each topic's score: " + JSON.stringify(ex.mock.byTopic));
      ok(qz && /Mock Exam: Midterm/.test(qz.title) && qz.questions.length === 10 && qz.results.length === 1 && qz.results[0].score === 7 && qz.questions.every(q => !q.hint), "the paper is saved as a quiz with its result");
      // it feeds readiness and the forecast
      await page.click("#mkPlan"); await page.waitForSelector(".pp-mock");
      ok(/Last one: 70% \(7 of 10\)/.test(await txt(page, ".pp-mock")) && /Sit Another/.test(await txt(page, ".pp-mock")), "the Prep Plan shows the last mock");
      const cov = await page.evaluate(() => [...document.querySelectorAll(".tm-row")].map(li => li.innerText.replace(/\s+/g, " ").trim()));
      ok(cov.some(c => /Mock Exam 100%/.test(c)) && cov.some(c => /Mock Exam 50%/.test(c)) && cov.some(c => /Mock Exam 67%/.test(c)) && /Mock Exam 50%/.test(cov[0]), "each topic on the map is rated from its mock score, the weakest first: " + cov.map(c => c.slice(0, 70)).join(" | "));
      // the free plan: sitting that paper again is free, a new one is Pro
      await page.click('.pp-mock [data-act="mock-open"]'); await page.waitForSelector(".mock-setup");
      ok(/Last mock: 70%/.test(await txt(page, ".mock-last")) && /Sitting your last paper again is free/.test(await txt(page, ".mock-setup")), "a second visit offers the last paper again, free");
      ok(/Following the format of PHYS101 Midterm 2025\.txt/.test(await txt(page, "#mkPast")), "and the course's past exam format is remembered");
      // (the search index embeds in the background with the student's own key: those aren't the Mock Exam's calls)
      const gen = () => ctx.aiCalls.filter(c => !(c && Array.isArray(c.requests) && c.requests.every(r => /embedding/.test(String(r && r.model))))).length;
      const nCalls = gen(); // (Explain above asked Ask, so the grading call is no longer the last)
      await page.click("#mkGo"); await page.waitForTimeout(500);
      ok(/Mock Exam/.test(await page.evaluate(() => document.querySelector("#dlg").innerText)) && await page.locator("form.mock-paper").count() === 0 && gen() === nCalls, "a new paper on the free plan opens Pro instead of writing one");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // Pro: the remembered format is sent as notes, and the time running out hands it in
      const {ctx, page} = await F.mk(browser, 1200, 800, {ai: true});
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("coursework:v2")); s.settings.mockStyles = {c1: {name: "Old Final.pdf", notes: "Short scenario stems with four options.", at: Date.now()}}; s.tasks.find(t => t.id === "ex1").prep.styleText = "60 questions, 2 hours"; localStorage.setItem("coursework:v2", JSON.stringify(s)); });
      await page.reload(); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(1500);
      await F.act(page, "mock-open", "ex1"); await page.waitForSelector(".mock-setup");
      ok(await page.locator('[data-mk-n="40"][aria-pressed="true"]').count() === 1 && await page.inputValue("#mkMin") === "80" && /real exam has 60 questions/.test(await txt(page, ".mock-setup")), "the Prep Plan's format (60 questions, 2 hours) sets the length: 40 in 80 minutes");
      await page.click('[data-mk-n="10"]'); await page.fill("#mkMin", "10");
      ctx.aiReply = paper(); await page.click("#mkGo"); await page.waitForSelector("#mkStart");
      ok(/FORMAT TO FOLLOW \(from a past exam in this course, \\"Old Final\.pdf\\"\)/.test(JSON.stringify(ctx.aiCalls.filter(c => /Write a mock exam/.test(JSON.stringify(c.contents))).pop().contents)), "the format remembered from an earlier past exam is followed without the file");
      await page.click("#mkStart"); await page.waitForSelector("form.mock-paper");
      await page.locator("#mkQ0 .mock-opt").filter({hasText: "Right idea"}).click();
      await page.clock.runFor(10 * 60000 + 2000); await page.waitForSelector(".mock-done");
      ok(/10%/.test(await txt(page, ".mock-score")) && /Handed in when the 10 minutes ran out/.test(await txt(page, ".mock-score")), "when the time is up it hands itself in and is marked");
      ok(/Retry the 9 Missed/.test(await txt(page, "#mkRetry")), "Retry the Missed is offered");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // a multi-part problem, a question on what the past exam covers and the notes don't, and the examiner's check that rewrites two
      const {ctx, page} = await F.mk(browser, 1200, 800, {ai: true});
      await F.act(page, "mock-open", "ex1"); await page.waitForSelector(".mock-setup");
      const pastQs = Array.from({length: 12}, (_, i) => `${i + 1}. Question ${i + 1} about motion, forces or waves.`).join("\n");
      await page.setInputFiles("#mkFile", {name: "Final 2024.txt", mimeType: "text/plain", buffer: Buffer.from(`PHYS 101 Final Exam 2024\nTime allowed: 50 minutes. Answer all questions.\n\n${pastQs}`)});
      await page.waitForSelector(".mock-fit");
      ok(/Set to its length: 10 questions, 40 minutes/.test(await txt(page, "#mkPast")) && await page.locator('[data-mk-n="10"][aria-pressed="true"]').count() === 1 && await page.inputValue("#mkMin") === "40", "a past exam's length (12 questions in 50 minutes) sets the paper: 10 questions in 40 minutes");
      const S1 = "A car starts from rest and speeds up steadily at 2.0 m/s² for 5.0 s, then brakes to a stop.";
      const sq = (stem, answer, topic, extra) => Object.assign({type: "short", stem, options: [], correct: [], answer, rationale: "Worked out.", optionNotes: [], topic, source: "", hint: ""}, extra || {});
      const sc = (stem, topic, extra) => Object.assign({type: "single", stem, options: ["Right", "Slip", "Sign error", "Unit error"], correct: [0], answer: "", rationale: "Because.", optionNotes: ["Yes", "No", "No", "No"], topic, source: "", hint: ""}, extra || {});
      const gen = {blueprint: "Kinematics problem in three parts; forces; waves.", format: "Short problems and four-option questions.", scenarios: [{id: "S1", text: S1}],
        questions: [sq("How fast is the car moving at 5.0 s? Give m/s.", "10 m/s", "Kinematics", {scenario: "S1"}), sq("How far does it travel in the 5.0 s? Give metres.", "25 m", "Kinematics", {scenario: "S1"}),
          sq("It then stops in 20 m. What is its deceleration? Give m/s².", "2.5 m/s²", "Kinematics", {scenario: "S1"}),
          sc("A satellite circles the Earth at a steady speed. What is the direction of the resultant force on it?", "Forces", {source: "Not in your notes"}),
          {type: "truefalse", stem: "True, false or uncertain: a body moving at constant velocity has no forces on it.", options: ["True", "False"], correct: [1], answer: "", rationale: "Balanced forces.", optionNotes: [], topic: "Forces", source: "", hint: ""},
          sc("A sound wave passes from air into water. Which property stays the same?", "Waves"), sc("Why does a gun recoil when it fires a bullet forward?", "Forces"), sq("A wave has period 0.25 s. What is its frequency in hertz?", "4 Hz", "Waves")]};
      const fix = {fixes: [{n: 5, why: "true/false/uncertain asked as True/False", question: sq("True, false or uncertain? A body moving at constant velocity has no forces acting on it. Explain.", "False: the forces on it can balance, so the net force is zero.", "Forces")},
        {n: 2, why: "a single step", question: sq("Over the whole trip, starting from rest and ending stopped, how far does the car travel? Give metres.", "45 m", "Kinematics")}]};
      let k = 0; ctx.aiReply = () => (k++ === 0 ? gen : fix);
      await page.click("#mkGo"); await page.waitForSelector("#mkStart");
      const chk = ctx.aiCalls.filter(c => /examiner who checks a mock exam/.test(JSON.stringify(c.system_instruction || c.systemInstruction || ""))).pop(), cb = chk ? JSON.stringify(chk.contents) : "";
      ok(chk && (cb.match(/SCENARIO for the questions that follow/g) || []).length === 1 && /Question 5: a true\/false\/uncertain question asked as a True\/False choice/.test(cb) && /COURSE MATERIAL/.test(cb) && /Kinematics problem in three parts/.test(cb), "the written paper goes to an examiner's check, with the scenario once, the plan, the material and what the app's own checks found");
      let t = await txt(page, ".mock-setup");
      ok(/Checked before you sit it: 2 questions were rewritten/.test(t) && /1 question tests what your past exam covered and your notes don't/.test(t) && /8 questions held up/.test(t), "ready: two questions rewritten, one on what the notes don't cover: " + t.slice(0, 300));
      await page.click("#mkStart"); await page.waitForSelector("form.mock-paper");
      ok(/Questions 1 to 3/.test(await txt(page, "#mkQ0 .mock-scen")) && /speeds up steadily/.test(await txt(page, "#mkQ0 .mock-scen")) && await page.locator("#mkQ1 .mock-scen, #mkQ2 .mock-scen").count() === 0, "the scenario is shown once, over its three parts");
      ok(/whole trip/.test(await txt(page, "#mkQ1 .mock-stem")) && await page.locator("#mkQ4 .mock-in").count() === 1 && /Explain/.test(await txt(page, "#mkQ4 .mock-stem")), "the rewritten questions take their places: the part stays in its scenario, the true/false/uncertain one is a typed answer");
      await page.fill("#mkQ0 .mock-in", "10.0 m/s");
      ctx.aiReply = {marks: []};
      await page.click("#mkHand"); await page.waitForTimeout(300); await page.click("#askYes"); await page.waitForSelector(".mock-done");
      t = await txt(page, ".mock-done");
      ok(/1 of 8 correct/.test(t) && await page.locator(".mock-done details.mock-scen").count() === 3 && /Not in your notes/.test(await txt(page, ".mock-done .mock-gap")), "marked: 10.0 m/s is right; each part shows its scenario in the review; the question beyond the notes is tagged");
      const st = await F.store(page), decks = Array.isArray(st.decks) ? st.decks : Object.values(st.decks), qz = decks.flatMap(d => d.aiQuizzes || []).find(q => q.kind === "mock");
      ok(qz && qz.questions.filter(q => q.scen === S1).length === 3 && qz.questions.filter(q => q.source === "Not in your notes").length === 1, "the saved paper keeps each part's scenario and the tag");
      await page.click("#mkRetry"); await page.waitForSelector(".q-card.ai-q");
      // (the retry is shuffled: the quiz is opened here on one missed part alone)
      const d1 = decks.find(d => (d.aiQuizzes || []).some(q => q.id === qz.id)), part = qz.questions.find(q => q.scen && /whole trip/.test(q.stem));
      await page.evaluate(([a, b, c]) => { const s = JSON.parse(localStorage.getItem("coursework:v2")), d = (Array.isArray(s.decks) ? s.decks : Object.values(s.decks)).find(x => x.id === a), q = d.aiQuizzes.find(x => x.id === b); q.questions = q.questions.filter(x => x.id === c); localStorage.setItem("coursework:v2", JSON.stringify(s)); }, [d1.id, qz.id, part.id]);
      await page.reload(); await page.waitForSelector("#view", {state: "attached"}); await page.waitForTimeout(1500);
      await F.act(page, "ai-quiz-start", qz.id, {deck: d1.id}); await page.waitForSelector(".q-card.ai-q");
      ok(/speeds up steadily/.test(await txt(page, ".q-card .mock-scen-q")), "Retry the Missed shows a part with its scenario");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    {
      // Where Claude runs the paper (here a student's own Claude key, so the app's own copy of the AI rules runs for real): the plan on
      // Sonnet, then Haiku writes the questions from it and checks the paper
      const {ctx, page} = await F.mk(browser, 1200, 800, {ai: true, seed: (() => { const S = F.SEED(); S.settings = Object.assign({}, S.settings, {ai: {provider: "anthropic", model: "studyboard"}}); return S; })()});
      await page.evaluate(() => { localStorage.setItem("studyboard:aiKeys", JSON.stringify({anthropic: "sk-ant-api03-TESTTESTTESTTESTTESTTESTTESTTEST"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({anthropic: {v: 1, at: 1}})); });
      await page.reload(); await page.waitForTimeout(1200);
      const plan = {blueprint: "Kinematics problems, forces applied, waves explained.", format: "", scenarios: [{id: "S1", text: "A cart of mass 2.0 kg starts from rest on a level track and is pushed with a constant 6.0 N force for 4.0 s."}],
        items: T.map((topic, i) => ({topic: i === 3 ? "forces " : i === 4 ? topic + " (shaky)" : i === 5 ? "Optics" : topic, kind: i < 2 ? "worked" : "application", type: i < 2 ? "short" : "single", skill: `skill ${i + 1}`, brief: `Ask about idea ${i + 1} with a new case.`, scenario: i < 2 ? "S1" : "", source: ""}))};
      const sq = (stem, answer) => ({type: "short", stem, options: [], correct: [], answer, rationale: "Worked out.", optionNotes: [], topic: "Waves", source: "", hint: ""});
      const gen = paper(); gen.questions[0] = Object.assign(sq("What is the cart's acceleration? Give m/s².", "3.0 m/s²"), {scenario: "S1"}); gen.questions[1] = Object.assign(sq("How far does it travel in the 4.0 s? Give metres.", "24 m"), {scenario: "S1"});
      gen.questions[9].stem = "A wave question: name the unit of frequency for any periodic motion.";
      const reqs = [], counts = []; let mode = "ok";
      await ctx.route(/api\.anthropic\.com/, async route => {
        const url = route.request().url(), b = JSON.parse(route.request().postData() || "{}");
        if (/count_tokens/.test(url)) { counts.push(b.model); return route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({input_tokens: mode === "long" && counts.length === 1 ? 40000 : 9000})}); }
        reqs.push(b); const sys = JSON.stringify(b.system || ""), isPlan = /plans a realistic mock exam/.test(sys), isCheck = /examiner who checks/.test(sys);
        if (isPlan && mode === "fail") return route.fulfill({status: 529, contentType: "application/json", body: JSON.stringify({type: "error", error: {type: "overloaded_error", message: "busy"}})});
        const out = isPlan ? plan : isCheck ? {fixes: []} : gen;
        return route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({id: "m", type: "message", role: "assistant", model: b.model, content: [{type: "text", text: JSON.stringify(out)}], stop_reason: "end_turn", usage: {input_tokens: 9000, output_tokens: 3000}})});
      });
      // (a paper written before and not sat yet opens first, so a new one is asked for)
      const run = async () => { await F.act(page, "prep-plan", "ex1"); await page.waitForSelector(".pp-mock"); await page.click('.pp-mock [data-act="mock-open"]'); await page.waitForSelector(".mock-setup"); if (await page.locator("#mkFresh").count()) await page.click("#mkFresh"); await page.click('[data-mk-n="10"]'); await page.click("#mkGo"); await page.waitForSelector("#mkStart", {timeout: 30000}); };
      await run();
      const [p1, w1, c1] = reqs, user = r => JSON.stringify(r.messages);
      ok(reqs.length === 3 && p1.model === "claude-sonnet-5-5" && p1.max_tokens === 5800 && w1.model === "claude-haiku-5-5" && c1.model === "claude-haiku-5-5", "three steps: the plan on Sonnet (at most 5,800 tokens out), the questions and the check on Haiku: " + reqs.map(r => r.model).join(", "));
      ok(/Plan a mock exam of exactly 10 questions/.test(user(p1)) && /COURSE MATERIAL/.test(user(p1)) && /THE PAPER'S PLAN/.test(user(w1)) && /Asks: Ask about idea 3 with a new case/.test(user(w1)) && /THE PAPER IS ALREADY PLANNED/.test(JSON.stringify(w1.system)) && /Tests: skill 1/.test(user(c1)), "the writer gets the material and the plan; the examiner's check gets the plan too");
      let st = await F.store(page), qz = (Array.isArray(st.decks) ? st.decks : Object.values(st.decks)).flatMap(d => d.aiQuizzes || []).find(q => q.kind === "mock");
      ok(qz && qz.questions.length === 10 && qz.questions.slice(0, 2).every(q => /6\.0 N force/.test(q.scen)) && qz.questions[0].topic === "Kinematics" && qz.questions[3].topic === "Forces" && qz.questions[4].topic === T[4] && qz.questions[5].topic === gen.questions[5].topic && qz.questions[9].topic === "Waves", "the paper keeps the plan's scenario on its parts and each item's topic, matched loosely (\"(shaky)\" copied from the prompt), else the writer's own: " + qz.questions.map(q => q.topic).join(", "));
      // a plan too long for its cap: asked once more with less material
      mode = "long"; reqs.length = 0; counts.length = 0; await page.click('[data-act="close"]').catch(() => {}); await page.keyboard.press("Escape").catch(() => {});
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("coursework:v2")); (Array.isArray(s.tasks) ? s.tasks : []).forEach(t => { if (t.id === "ex1") delete t.mock; }); localStorage.setItem("coursework:v2", JSON.stringify(s)); });
      await page.reload(); await page.waitForTimeout(1200); await run();
      ok(reqs.length === 3 && reqs[0].model === "claude-sonnet-5-5" && counts.filter(m => m === "claude-sonnet-5-5").length === 2, "a plan over its 21,000-token cap is sent again with less material, and runs");
      // the plan fails: the paper is written the usual way, with no message about it
      mode = "fail"; reqs.length = 0;
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem("coursework:v2")); (Array.isArray(s.tasks) ? s.tasks : []).forEach(t => { if (t.id === "ex1") delete t.mock; }); localStorage.setItem("coursework:v2", JSON.stringify(s)); });
      await page.reload(); await page.waitForTimeout(1200); await run();
      const w2 = reqs.find(r => r.model === "claude-haiku-5-5");
      ok(w2 && !/THE PAPER IS ALREADY PLANNED/.test(JSON.stringify(w2.system)) && !/THE PAPER'S PLAN/.test(JSON.stringify(w2.messages)) && await page.locator(".pro-sheet, .ai-pro-prompt").count() === 0, "when the plan can't run, Haiku plans and writes the paper itself, and nothing pops up");
      ok(!page.errs.length, "no errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\nmock-exam.e2e.js: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
