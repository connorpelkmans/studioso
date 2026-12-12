// Browser test: a topic's material in Teach It Back and the Prep Plan (node tests/teach-back-topics.e2e.js)
// - the Prep Plan sorts the course's material into topics by meaning (search-by-meaning vectors, mocked here)
// - "Not about this topic" takes a source off a topic for good
// - material about another topic: no questions, no score, and a way to fix it (from the question writer or the check)
// - a topic with no material offers Make Cards, Paste Study Guide and Link Material
// - how many questions: 3 to 30, remembered, and changing it after answering asks first
const assert = require("assert");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };

const QREPLY = {fit: "yes", questions: [{q: "Why is velocity a vector when speed isn't?", source: "S1"}, {q: "How do you find final velocity?", source: "S2"}, {q: "What does acceleration measure?", source: "S3"}]};
const REPLY = {fit: "yes", right: [{point: "Final velocity is the starting velocity plus acceleration times time.", source: "S1"}],
  missed: [{point: "Acceleration is the rate of change of velocity over time.", kind: "missed", source: "S4", front: "What is acceleration?", back: "The rate of change of velocity."}],
  confidence: "weak", reason: "You have the main equation."};
const EXPLAIN = "Kinematics is about how things move. Velocity is how fast something goes in a direction, and the final velocity is the starting velocity plus acceleration times time.";
const isQ = ctx => /short exam-style questions/.test(JSON.stringify(ctx.aiCalls[ctx.aiCalls.length - 1] || {}));
// the question writer and the check each get their own reply; search-by-meaning vectors come from the words in each text
async function mk(browser, o = {}){
  const r = await F.mk(browser, o.w || 1280, o.h || 800, {ai: true, seed: o.seed, free: !!o.free}), c = r.ctx;
  c.qReply = QREPLY; c.reply = REPLY; c.embeds = 0;
  Object.defineProperty(c, "aiReply", {configurable: true, get: () => () => isQ(c) ? c.qReply : c.reply, set: () => {}});
  await c.route(/batchEmbedContents/, route => {
    const body = JSON.parse(route.request().postData() || "{}"), reqs = body.requests || [];
    c.embeds += reqs.length;
    const vec = t => { const v = new Array(512).fill(0); t = t.toLowerCase(); v[/crest|trough|wave/.test(t) ? 1 : /kinematic|velocity|accelerat/.test(t) ? 0 : /force|newton|push/.test(t) ? 2 : 3] = 1; v[4] = 0.01; return v; };
    route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({embeddings: reqs.map(q => ({values: vec(((q.content || {}).parts || [{}])[0].text || "")}))})});
  });
  return r;
}
const dlgText = page => page.evaluate(() => (document.querySelector("dialog[open]") || {}).innerText || "");
const pass = async page => { await page.waitForTimeout(250); for (let i = 0; i < 3 && await page.locator(".tb-scope [data-submit]").count(); i++) { await page.click(".tb-scope [data-submit]").catch(() => {}); await page.waitForTimeout(400); } };
const openTopic = async (page, tid) => {
  await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
  await F.act(page, "tb-open", "ex1", {topic: tid}); await page.waitForTimeout(600); await pass(page);
  await page.waitForFunction(() => !document.querySelector(".tb-qwait"), null, {timeout: 8000}).catch(() => {});
};
const topic = async (page, tid) => (await F.exam(page)).prep.topics.find(t => t.id === tid);

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // 1. Sorting by meaning: "Crest and trough" shares no word with "Waves", but its meaning is closest to it
    {
      const seed = F.SEED(), ex = seed.tasks.find(t => t.id === "ex1");
      ex.prep.topics.find(t => t.id === "t3").edited = false;
      seed.decks.push({id: "d9", name: "Misc", courseId: "c1", created: 9, cards: [
        {id: "m1", front: "Crest and trough", back: "The highest and lowest points", box: 0, due: "", seen: 0, right: 0, wrong: 0},
        {id: "m2", front: "Office hours", back: "Room 312 on Tuesdays", box: 0, due: "", seen: 0, right: 0, wrong: 0}]});
      const {ctx, page} = await mk(browser, {seed});
      await openTopic(page, "t3");
      await page.waitForFunction(() => { try { const s = JSON.parse(localStorage.getItem("coursework:v2")), e = s.tasks.find(t => t.id === "ex1"); return !!(e.prep && e.prep.sorted); } catch (e) { return false; } }, null, {timeout: 10000});
      const t3 = await topic(page, "t3"), l = (t3.links || []).find(x => x.id === "d9");
      ok(ctx.embeds > 0, "the material was put through search by meaning");
      ok(l && Array.isArray(l.cardIds) && l.cardIds.join() === "m1", "the card about waves is linked to Waves by its meaning, and only that card: " + JSON.stringify(t3.links));
      ok(!(await topic(page, "t1")).links.some(x => x.id === "d9"), "a topic the student edited keeps its own links");
      ok(/Deck: Misc \(1 card\)/.test(await dlgText(page)), "Teach It Back checks Waves against it");
      const before = ctx.embeds;
      await page.evaluate(() => SBPREP.sortMaterial("ex1"));
      ok(ctx.embeds === before, "nothing is sorted again while the topics and material stay the same");
      ok(page.errs.length === 0, "no console errors (sort): " + page.errs.join(" | "));
      await ctx.close();
    }
    // 2. "Not about this topic": the note comes off Kinematics for good, and the Prep Plan doesn't put it back
    {
      const {ctx, page} = await mk(browser, {w: 390, h: 844});
      await openTopic(page, "t1");
      ok(await page.locator('.tb-mat [data-tb="drop"][data-k="note:n1"]').count() === 1, "each source has a way to take it off the topic");
      await page.click('.tb-mat [data-tb="drop"][data-k="note:n1"]'); await page.waitForTimeout(500);
      const t1 = await topic(page, "t1");
      ok(!t1.links.some(l => l.id === "n1") && (t1.unlinked || []).includes("note:n1"), "it's off the topic's links and remembered as not about it");
      ok(!/Note: Motion definitions/.test(await page.locator(".tb-mat").textContent()), "the sheet no longer lists it");
      ok(/Took Motion definitions off Kinematics/.test(await page.locator("#toastMsg").textContent()), "a toast says so (with Undo)");
      ok(page.errs.length === 0, "no console errors (drop): " + page.errs.join(" | "));
      await ctx.close();
    }
    // 3. The question writer finds the material is about something else: no questions, nothing to check until it's fixed
    {
      const {ctx, page} = await mk(browser);
      ctx.qReply = {fit: "no", about: "thermodynamics", questions: []};
      await openTopic(page, "t1");
      const t = await dlgText(page);
      ok(/looks like it's about thermodynamics/.test(t) && await page.locator(".tb-mis").count() === 1, "it says the material looks like another topic: " + t.slice(0, 300));
      ok(await page.locator(".tb-q").count() === 0 && await page.locator("#tbText").count() === 0 && await page.locator('[data-tb="check"][disabled]').count() === 1, "no questions and Check is off");
      ok(await page.locator('.tb-mis [data-tb="link"]').count() === 1 && await page.locator('.tb-mis [data-tb="mk"]').count() === 1, "with Fix Material and Make Cards");
      await page.check('.tb-mis [data-tb="general"]'); await page.waitForTimeout(300);
      ok(await page.locator("#tbText").count() === 1 && await page.locator('[data-tb="check"]:not([disabled])').count() === 1, "general knowledge is still an option");
      ok(page.errs.length === 0, "no console errors (question mismatch): " + page.errs.join(" | "));
      await ctx.close();
    }
    // 4. The check finds the material is about something else: no score, and the topic's confidence isn't touched
    {
      const {ctx, page} = await mk(browser);
      ctx.reply = Object.assign({}, REPLY, {fit: "no", about: "optics"});
      await openTopic(page, "t1");
      await page.fill("#tbA0", EXPLAIN); await page.click('[data-tb="check"]');
      await page.waitForSelector(".tb-mis", {timeout: 8000});
      ok(/looks like it's about optics/.test(await dlgText(page)) && await page.locator(".tb-sug, .tb-score").count() === 0, "no score, and it says why");
      const e = await F.exam(page);
      ok(!(e.tbChecks && e.tbChecks.t1) && e.prep.topics.find(t => t.id === "t1").conf === "ok", "nothing is recorded: the topic stays OK");
      ok(page.errs.length === 0, "no console errors (check mismatch): " + page.errs.join(" | "));
      await ctx.close();
    }
    // 5. A topic with no material: ways to add some
    {
      const {ctx, page} = await mk(browser, {w: 390, h: 844});
      await openTopic(page, "t3");
      const t = await dlgText(page);
      ok(/No material for Waves yet/.test(t), "it says the topic has no material");
      ok(await page.locator('.tb-none [data-tb="mk"]').count() === 1 && await page.locator('.tb-none [data-tb="guide"]').count() === 1 && await page.locator('.tb-none [data-tb="link"]').count() === 1, "Make Cards, Paste Study Guide and Link Material");
      await page.click('.tb-none [data-tb="guide"]'); await page.waitForTimeout(400);
      ok(await page.locator(".tb-scope details.tb-sc-guide[open]").count() === 1, "Paste Study Guide opens the study guide box");
      ok(page.errs.length === 0, "no console errors (empty): " + page.errs.join(" | "));
      await ctx.close();
    }
    // 6. How many questions
    {
      const {ctx, page} = await mk(browser, {w: 390, h: 844});
      await openTopic(page, "t1");
      ok(await page.locator('.tb-qc [data-tb="qn"]').count() === 6 && await page.locator('.tb-qc [data-n="3"][aria-pressed="true"]').count() === 1, "a picker for 3 to 30 questions, 3 to start");
      const KIN = ["velocity", "acceleration", "displacement", "projectiles", "free fall", "graphs", "vectors", "friction", "momentum", "orbits"];
      ctx.qReply = {fit: "yes", questions: KIN.map(w => ({q: `Why does ${w} matter for a falling ball?`, source: "S1"}))};
      await page.click('.tb-qc [data-n="10"]'); await page.waitForSelector("#tbA9", {timeout: 8000});
      const qCall = JSON.stringify(ctx.aiCalls.filter(c => /short exam-style questions/.test(JSON.stringify(c))).pop() || {});
      ok(/Write 10 short/.test(qCall), "the AI is asked for 10 questions");
      ok(await page.locator(".tb-q").count() === 10 && /10 questions from your material/.test(await dlgText(page)), "ten questions, each with an answer box");
      ok(await page.evaluate(() => localStorage.getItem("studyboard:tbQn")) === "10", "the choice is remembered");
      await page.fill("#tbA0", "An answer."); await page.click('.tb-qc [data-n="5"]'); await page.waitForTimeout(200);
      ok(/Your answers so far will be cleared/.test(await dlgText(page)), "after answering, changing it asks first");
      await page.click('[data-tb="qn-keep"]'); await page.waitForTimeout(200);
      ok(await page.locator(".tb-q").count() === 10 && await page.inputValue("#tbA0") === "An answer.", "Keep These keeps the questions and the answer");
      ok(await F.noHScroll(page), "no horizontal scroll at 390");
      ok(page.errs.length === 0, "no console errors (count): " + page.errs.join(" | "));
      await ctx.close();
    }
    // 7. On the free plan's one free check, at most 5 questions: more is Pro
    {
      const {ctx, page} = await mk(browser, {w: 390, h: 844, free: true});
      await page.evaluate(() => localStorage.setItem("studyboard:tbQn", "30"));
      await openTopic(page, "t1");
      ok(await page.locator(".tb-qc").count() === 1, "the picker shows on the free check");
      ok(await page.locator('.tb-qc [data-tb="qn"]').count() === 2 && await page.locator(".tb-qc .tb-qc-pro").count() === 4, "3 and 5 can be picked; 10 to 30 are Pro");
      ok(await page.locator('.tb-qc [data-n="5"][aria-pressed="true"]').count() === 1, "a saved 30 from before comes down to 5");
      ok(/Up to 5 on your free AI/.test(await dlgText(page)), "it says why");
      const qCall = JSON.stringify(ctx.aiCalls.filter(c => /short exam-style questions/.test(JSON.stringify(c))).pop() || {});
      ok(/Write 5 short/.test(qCall), "the AI is asked for 5, not 30");
      ok(await F.noHScroll(page), "no horizontal scroll at 390 (free)");
      ok(page.errs.length === 0, "no console errors (free): " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`teach-back-topics: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
