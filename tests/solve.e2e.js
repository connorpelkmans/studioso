// Browser test for Solve a Problem (99-solve.js): node tests/solve.e2e.js
// A typed or photographed question, in any subject, comes back as: the question as read, how to think about it, steps that open one
// at a time (each with its why, and "explain this step more simply"), the answer, a check, the common mistake and a similar one
// to try. It can be saved as a note. On the free plan there are a few every two weeks.
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const BIO = {readable: true, subject: "Biology", question: "Explain why enzymes stop working at high temperatures.", kind: "concept",
  idea: "\"Explain why\" wants a cause and its effect. The idea that unlocks it: an enzyme only works if its active site has the right shape.",
  steps: [{title: "Say what an enzyme needs to work", work: "The substrate has to fit the enzyme's active site, like a key in a lock.", why: "Every enzyme question comes back to this fit."},
    {title: "Say what heat does to the enzyme", work: "High temperature breaks the weak bonds that hold the enzyme in shape.", why: "The shape is held by bonds, and bonds break with enough energy."},
    {title: "Link the changed shape to the result", work: "The active site changes shape, so the substrate no longer fits. The enzyme is denatured.", why: "No fit means no reaction."}],
  answer: "High temperatures break the bonds holding the enzyme's shape. The active site changes shape (it denatures), so the substrate can no longer fit and the reaction stops.",
  check: "Does your answer name the active site and say its shape changes?", mistake: "Writing that the enzyme is \"killed\". Enzymes aren't alive: say denatured.",
  similar: {question: "Explain why enzymes work slowly at low temperatures.", hint: "Think about how fast the molecules are moving.", answer: "The molecules move slowly, so the substrate meets the active site less often. The enzyme is not denatured."}, note: ""};
const PHYS = {readable: true, subject: "Physics", question: "A 12 kg box rests on the floor. What is its weight? (g = 9.8 m/s²)", kind: "calculation", idea: "Weight is the force of gravity on a mass: W = mg.",
  steps: [{title: "Write the formula", work: "$W = mg$", why: "Weight is mass times gravitational field strength."}, {title: "Put in the numbers", work: "W = 12 × 9.8 = [[12*9.8]] N", why: "The units kg × m/s² give newtons."}],
  answer: "[[12*9.8]] N", check: "Weight in newtons should be about ten times the mass in kg.", mistake: "Giving the mass (12 kg) as the weight.", similar: {question: "What is the weight of a 5 kg bag?", hint: "Use W = mg.", answer: "[[5*9.8]] N"}};
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");
const txt = (page, q) => page.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, q);

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    {
      const {ctx, page} = await F.mk(browser, 390, 844, {free: true, ai: true});
      // its front doors: the companion's chat and search
      await page.evaluate(() => SBCOMPTAB.open()); await page.waitForTimeout(400);
      ok(/Stuck\? Solve a Question From a Photo/.test(await txt(page, ".cpt-solve")) && /2 free/.test(await txt(page, ".cpt-solve")), "the companion's chat offers Stuck? Solve a Question From a Photo, with what's free: " + await txt(page, ".cpt-solve"));
      const lay = await page.evaluate(() => { const b = document.querySelector(".cpt-solve"), t = b.querySelector(".cpt-solve-t").getBoundingClientRect(), m = b.querySelector(".mini").getBoundingClientRect(), r = b.getBoundingClientRect(), p = b.parentElement.getBoundingClientRect();
        return {below: m.top >= t.bottom - 1 && Math.abs(m.left - t.left) < 2, inside: t.bottom <= r.bottom && m.bottom <= r.bottom + 1 && t.top >= r.top, fits: r.left >= p.left - 1 && r.right <= p.right + 1, radius: getComputedStyle(b).borderRadius}; });
      ok(lay.below && lay.inside && lay.fits && lay.radius === "16px", "390px: the photo button is a rounded card, its name over what's free, all inside it: " + JSON.stringify(lay));
      await page.click(".cpt-solve"); await page.waitForSelector(".slv-sheet");
      ok(/Stuck\?/.test(await txt(page, ".slv-sheet")) && /Any subject/.test(await txt(page, ".slv-sheet")) && /2 free solved problems left\. More on \w{3}, \w{3} \d{1,2}\./.test(await txt(page, ".slv-free")), "the sheet takes a photo or a typed question, in any subject, and says what's free");
      await page.click("#slvGo"); ok(/Add a photo of the question, or type it/.test(await txt(page, "#slvStatus")), "with nothing given it asks for a photo or the question");
      // a typed biology question
      ctx.aiReply = BIO;
      await page.fill("#slvText", "Explain why enzymes stop working at high temperatures."); await page.click("#slvGo"); await page.waitForSelector(".slv-out .slv-steps");
      const sent = ctx.aiCalls[ctx.aiCalls.length - 1], sys = JSON.stringify(sent.system_instruction || sent.systemInstruction || "");
      ok(/any subject|biology/i.test(sys) && /why/.test(sys) && /The question: Explain why enzymes/.test(JSON.stringify(sent.contents)), "the AI is asked to teach the question, for any subject");
      let t = await txt(page, ".slv-out");
      ok(/BIOLOGY/i.test(t) && t.includes("Explain why enzymes stop working") && /How to think about it/i.test(t) && t.includes("an enzyme only works if its active site has the right shape"), "it shows the question as read, then how to think about it");
      ok(await page.locator(".slv-step").count() === 1 && /Say what an enzyme needs to work/.test(t) && /Why: Every enzyme question comes back to this fit/.test(t) && !/denatured/.test(t), "one step at a time: step 1 with its why, and the answer isn't given away yet");
      ok(/Show Step 2 of 3/.test(await txt(page, "#slvNext")) && /Try the next step yourself first/.test(t), "Show Step 2 of 3, with a nudge to try it first");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "it fits a phone");
      await page.click("#slvNext"); ok(await page.locator(".slv-step").count() === 2 && await page.locator(".slv-ans").count() === 0, "the next step opens; still no answer");
      // one step again, more simply
      ctx.aiReply = {text: "Think of a key that melts a little: it's still a key, but it no longer turns the lock."};
      await page.click('.slv-step[data-step="1"] [data-more]'); await page.waitForSelector(".slv-more");
      ok(/a key that melts a little/.test(await txt(page, ".slv-more")) && await page.locator('.slv-step[data-step="1"] [data-more]').count() === 0, "Explain this step more simply adds a second explanation under that step");
      await page.click("#slvNext"); await page.waitForSelector(".slv-ans");
      t = await txt(page, ".slv-out");
      ok(/ANSWER/i.test(t) && /it denatures/.test(t) && /Check it: Does your answer name the active site/.test(t) && /Watch out: Writing that the enzyme is "killed"/.test(t), "after the last step: the answer, how to check it and the common mistake");
      ok(/TRY A SIMILAR ONE/i.test(t) && /work slowly at low temperatures/.test(t) && !/meets the active site less often/.test(t), "then a similar one to try, its answer closed");
      await page.click("#slvHint"); ok(/Hint: Think about how fast the molecules are moving/.test(await txt(page, ".slv-sim")), "Show a Hint gives the hint");
      await page.click("#slvSimAns"); ok(/Answer: The molecules move slowly/.test(await txt(page, ".slv-sim")), "Show the Answer gives its answer");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "the whole solution fits a phone");
      // saved as a note
      await page.click("#slvSave"); await page.waitForTimeout(400);
      const notes = Object.values((await F.store(page)).notes).map(x => x.text || "");
      ok(notes.some(x => x.startsWith("Solved: Explain why enzymes") && x.includes("Why: No fit means no reaction.") && x.includes("Answer: High temperatures break")), "Save as a Note keeps the worked solution in Notes");
      ok(/Saved to Notes/.test(await txt(page, ".slv-sheet .sheet-foot")), "and says so");
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("solve")) === 1, "on the free plan it used one of the two");
      // a calculation, from a photo: the arithmetic is worked out by the app, and every step shows at once after Show All Steps
      await page.click("#slvNew"); await page.waitForSelector("#slvFile", {state: "attached"});
      await page.setInputFiles("#slvFile", {name: "q4.png", mimeType: "image/png", buffer: png}); await page.waitForSelector("#slvSrcs li");
      await page.fill("#slvText", "question 4"); ctx.aiReply = PHYS; await page.click("#slvGo"); await page.waitForSelector(".slv-out .slv-steps");
      const sent2 = JSON.stringify(ctx.aiCalls[ctx.aiCalls.length - 1].contents);
      ok(/inline_data|inlineData/.test(sent2) && /The student says: \\"question 4\\"/.test(sent2), "a photo is sent with what the student said about it");
      await page.click("#slvAll"); await page.waitForSelector(".slv-ans");
      t = await txt(page, ".slv-out");
      ok(await page.locator(".slv-step").count() === 2 && /W = 12 × 9\.8 = 117\.6 N/.test(t) && /ANSWER 117\.6 N/i.test(t) && !/\[\[/.test(t), "Show All Steps opens them all; the app works out each calculation: " + t.slice(0, 300));
      ok(await page.locator(".slv-step .mth").count() >= 1, "a formula is drawn as maths");
      // (both free ones are used now; the app can't give one back (only the AI Worker can), so the walk-through starts a new count)
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("solve")) === 0, "the second problem used the last free one");
      ok(await page.evaluate(() => window.__sbPlanObj().refundRun("solve")) === false && await page.evaluate(() => StudyboardPlan.runsLeft("solve")) === 0, "an AI-powered free use isn't given back from the app");
      await page.evaluate(() => { const fr = window.__sbProStudy.state().settings.freeRuns; fr.solve.n = 0; fr.solve.ids = []; });
      // unreadable: said plainly, and it can be tried again (a free use is only counted once a worked answer is back, so it costs nothing)
      await page.click("#slvNew"); await page.waitForSelector("#slvText"); const before = await page.evaluate(() => StudyboardPlan.runsLeft("solve"));
      ctx.aiReply = {readable: false, question: "", steps: [], answer: "", note: "The photo is too blurry to read. Retake it closer, with just the one question."};
      await page.fill("#slvText", "what about this one then"); await page.click("#slvGo"); await page.waitForFunction(() => /too blurry/.test((document.querySelector("#slvStatus") || {}).textContent || ""));
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("solve")) === before && await page.evaluate(() => !document.querySelector("#slvGo").disabled), "a question that can't be read says why, costs nothing, and can be tried again");
      // but not over and over: the second unusable answer in a row costs nothing too, and the third counts as the free problem
      const tryAgain = async () => { const n0 = ctx.aiCalls.length; await page.click("#slvGo"); for (let i = 0; i < 100 && ctx.aiCalls.length === n0; i++) await page.waitForTimeout(50); await page.waitForFunction(() => !document.querySelector("#slvGo").disabled); await page.waitForTimeout(200); };
      await tryAgain();
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("solve")) === before, "a second unusable answer in a row costs nothing too");
      ctx.aiReply = {readable: false, question: "", steps: [], answer: "", note: "Sorry, I can't solve that. " + "Here is everything I know about it instead. ".repeat(12)};
      await tryAgain();
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("solve")) === before - 1 && /counted as your free solved problem/.test(await txt(page, "#toast")), "the third in a row counts as the free problem, and says so");
      ok((await txt(page, "#slvStatus")).length < 200, "and the AI's own reason is cut short, so it can't carry an answer");
      await page.evaluate(() => { const fr = window.__sbProStudy.state().settings.freeRuns; fr.solve.n = 0; fr.solve.ids = []; });
      // Show All Steps is for the question on the screen: the next one starts at its first step again
      ctx.aiReply = BIO; await page.fill("#slvText", "Explain why enzymes stop working at high temperatures."); await page.click("#slvGo"); await page.waitForSelector(".slv-out .slv-steps");
      ok(await page.locator(".slv-step").count() === 1 && await page.locator(".slv-ans").count() === 0, "having chosen Show All Steps once, the next one still opens at its first step");
      // the free ones run out: the shared locked look, saying when the next comes (E1: in place of the Pro sheet)
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); });
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("solve")) === before - 1, "a worked answer uses one");
      await F.act(page, "solve-open"); await page.waitForSelector("#slvText");
      await page.fill("#slvText", "Explain why enzymes stop working when it gets cold."); await page.click("#slvGo"); await page.waitForSelector(".slv-out .slv-steps");
      await page.evaluate(() => { document.querySelectorAll("dialog[open]").forEach(d => d.close()); });
      ok(await page.evaluate(() => StudyboardPlan.runsLeft("solve")) === 0, "both used");
      await F.act(page, "solve-open"); await page.waitForSelector('dialog[open] .sb-locked[data-locked="solve"]');
      ok(/You've used your free problems\. More come /.test(await txt(page, '.sb-locked[data-locked="solve"] .pro-peek-cta')) && /Unlock with Pro/.test(await txt(page, '.sb-locked[data-locked="solve"] .pro-peek-cta')), "out of free ones: the locked look says so and when the next comes, with Unlock with Pro");
      await page.click('.sb-locked[data-locked="solve"] .sb-lock-btn'); await page.waitForSelector("dialog[open] .plan-sheet");
      ok(/Stuck\? Photograph or type any homework question/.test(await txt(page, ".plan-sheet")), "its button opens the Pro sheet with the reason");
      ok(page.errs.length === 0, "no page errors: " + page.errs.join(" | "));
      await ctx.close();
    }
    // without AI set up: the AI setup, not a dead end. Wide screen.
    {
      const {ctx, page} = await F.mk(browser, 1200, 800, {free: true});
      await F.act(page, "solve-open"); await page.waitForSelector("dialog[open]");
      ok(await page.locator(".slv-sheet").count() === 0 && /AI/.test(await txt(page, "dialog[open]")), "with no AI set up it opens AI setup");
      await ctx.close();
    }
    console.log(`\nsolve.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
