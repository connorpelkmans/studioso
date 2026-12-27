// Browser test for Teach It Back (Pro, AI): node tests/teach-back.e2e.js [screenshot dir]
// The Gemini endpoint is mocked (see tests/exam-study-fixture.js).
const path = require("path"), fs = require("fs"), assert = require("assert"), os = require("os");
const {chromium, executablePath} = require("./pw");
const F = require("./exam-study-fixture");
const OUT = process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "sbteach-"));
fs.mkdirSync(OUT, {recursive: true});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Kinematics links three cards of Mechanics (S1 to S3) and the note "Motion definitions" (S4)
const REPLY = {right: [{point: "Final velocity is the starting velocity plus acceleration times time.", source: "S1"}, {point: "Mass and energy are linked by E = mc².", source: "S9"}],
  missed: [{point: "A vector has both a size and a direction; you described velocity as just speed.", kind: "wrong", source: "S3", front: "What makes a quantity a vector?", back: "It has both a size and a direction."},
    {point: "Acceleration is the rate of change of velocity over time.", kind: "missed", source: "S4", front: "What is acceleration?", back: "The rate of change of velocity over time."}],
  confidence: "weak", reason: "You have the main equation but mixed up speed and velocity."};
const EXPLAIN = "Kinematics is about how things move. Velocity is just how fast something goes, its speed. If something speeds up, the final velocity is the starting velocity plus acceleration times time, so v equals u plus a t.";
// Teach It Back first asks "What's on your Midterm?" once per exam, then writes 3 questions from the material (its own AI call);
// answers go in the three boxes (#tbA0..2), or the one box when there are no questions
const QREPLY = {questions: [{q: "Why is velocity a vector when speed isn't?", source: "S1"}, {q: "How do you find final velocity from starting velocity, acceleration and time?", source: "S2"}, {q: "What does acceleration measure?", source: "S3"}]};
const isQ = ctx => /Write exactly 3 short/.test(JSON.stringify(ctx.aiCalls[ctx.aiCalls.length - 1] || {}));
const mk = async (...a) => { const r = await F.mk(...a), c = r.ctx; let v; Object.defineProperty(c, "aiReply", {configurable: true, get: () => () => isQ(c) ? QREPLY : (typeof v === "function" ? v() : v), set: x => { v = x; }}); return r; };
const pass = async page => { await page.waitForTimeout(250); for (let i = 0; i < 3 && await page.locator(".tb-scope [data-submit]").count(); i++) { await page.click(".tb-scope [data-submit]").catch(() => {}); await page.waitForTimeout(400); } };
const box = async page => { await page.waitForFunction(() => !document.querySelector(".tb-qwait"), null, {timeout: 8000}).catch(() => {}); return (await page.locator("#tbA0").count()) ? "#tbA0" : "#tbText"; };
const say = async (page, t) => { const b = await box(page); await page.fill(b, t); if (b === "#tbA0") { await page.fill("#tbA1", ""); await page.fill("#tbA2", ""); } };
const said = async page => page.locator(await box(page)).inputValue();
const dlgText = page => page.evaluate(() => (document.querySelector("dialog[open]") || {}).innerText || "");
// Shaky topics carry a Teach It Back link on the map; the others get Quick Check's "Check It", so Teach It Back opens through its act
const tbTopic = async (page, tid) => { const l = page.locator(`#ppBody .tm-list [data-act="tb-open"][data-topic="${tid}"]`); if (await l.count()) await l.first().click(); else { await F.act(page, "tb-open", "ex1", {topic: tid}); await page.waitForSelector(".tb-scope [data-submit], #tbText, #tbA0, .tb-a", {timeout: 5000}).catch(() => {}); await page.waitForTimeout(600); } };
const openTopic = async (page, tid) => { await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400); await tbTopic(page, tid); await pass(page); };
// Other AI features may call on load; only count Teach It Back's own calls
const tbCalls = ctx => ctx.aiCalls.filter(c => /<explanation>/.test(JSON.stringify(c)));
const topicConf = async (page, tid) => (await F.exam(page)).prep.topics.find(t => t.id === tid).conf;

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // Happy path, at both widths
    for (const [W, H] of [[1280, 800], [390, 844]]) {
      console.log("== " + W + " wide");
      const {ctx, page} = await mk(browser, W, H, {ai: true});
      ctx.aiReply = REPLY;
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      ok(await page.locator('#ppBody .tm-list [data-act="tb-open"][data-topic="t2"]').count() === 1 && await page.locator('#ppBody .tm-list [data-act="tb-open"], #ppBody .tm-list [data-act="qc-open"]').count() === 3, "each topic in the Prep Plan has a quiet check link: Teach It Back for the Shaky one, Check It for the rest");
      ok(await page.locator('#ppBody [data-act="tb-open"] .pro-badge').count() === 0, "no PRO badge for Pro");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "no horizontal scroll in the Prep Plan");
      await page.screenshot({path: path.join(OUT, `prep-${W}.png`)});
      await tbTopic(page, "t1"); await pass(page);
      ok(/Teach It Back/.test(await page.locator("#dlg .sheet-head h2").textContent()) && /Kinematics/.test(await dlgText(page)), "the sheet opens on the topic");
      ok(/Deck: Mechanics \(3 cards\)/.test(await dlgText(page)) && /Note: Motion definitions/.test(await dlgText(page)), "it says what the explanation is checked against");
      await say(page, "Kinematics is motion."); await page.click('[data-tb="check"]'); await page.waitForTimeout(200);
      ok(/Say a bit more/.test(await page.locator("#tbStatus").textContent()) && tbCalls(ctx).length === 0, "a one-liner asks for more, without calling the AI");
      await say(page, EXPLAIN); await page.click('[data-tb="check"]');
      await page.waitForSelector(".tb-sug", {timeout: 8000});
      ok(tbCalls(ctx).length === 1, "one AI call");
      const sent = JSON.stringify(tbCalls(ctx)[0]);
      ok(/Topic: Kinematics/.test(sent) && /\[S1\] Flashcard in deck [^[]*v = u \+ at/.test(sent) && /\[S4\] Note/.test(sent) && sent.includes("Velocity is just how fast"), "the call carries the topic, the numbered sources and the explanation");
      ok(!/F = ma/.test(sent), "only the topic's own linked cards are sent (not the whole deck)");
      const t = await dlgText(page);
      ok(/2 points right, 2 points to fix/.test(t), "a summary line (an unknown source id still counts the point): " + t.slice(0, 200));
      ok(await page.locator(".tb-ok li").count() === 2 && await page.locator(".tb-miss li").count() === 2, "what was right and what was missed are listed");
      ok(await page.locator(".tb-ok li").nth(1).locator(".tb-src").count() === 0, "a point citing a source that wasn't sent has no source link");
      const srcs = await page.locator(".tb-src").allTextContents();
      ok(srcs.some(s => /^Card: Final velocity/.test(s)) && srcs.some(s => /^Card: What is a vector/.test(s)) && srcs.some(s => /^Note: Motion definitions/.test(s)), "each point names its source: " + srcs.join(" | "));
      ok(await page.locator(".tb-k.wrong").count() === 1, "a wrong point is marked Wrong");
      // the check is evidence: the topic moves on the exam's topic map, and its confidence follows (with Undo)
      ok(await topicConf(page, "t1") === "weak" && (await F.exam(page)).planTopics.find(x => x.name === "Kinematics").conf === "weak", "the topic is now Shaky (and planTopics follow)");
      const chk = ((await F.exam(page)).tbChecks || {}).t1;
      ok(chk && chk.right === 2 && chk.total === 4 && chk.conf === "weak", "the check is kept on the exam");
      ok(/Kinematics on your Midterm topics\s*Shaky\s*You have the main equation/.test(await dlgText(page)) && /1 of 3 topics checked/.test(await dlgText(page)), "the result shows the topic's place on the exam's topics");
      ok(await page.locator('.tb-map [data-tb="next"][data-topic="t2"]').count() === 1, "and the topic to check next (Forces, Shaky by guess, before Waves)");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "no horizontal scroll in the result");
      await page.screenshot({path: path.join(OUT, `result-${W}.png`)});
      ok(/Kinematics: Shaky on your Midterm topics/.test(await page.locator("#toastMsg").textContent()), "a toast offers Undo");
      await page.click("#toastUndo"); await page.waitForTimeout(300);
      ok(await topicConf(page, "t1") === "ok" && !((await F.exam(page)).tbChecks || {}).t1, "Undo takes the check off and puts the topic back to OK");
      // draft cards from what was missed
      await page.click('[data-tb="cards"]'); await page.waitForTimeout(500);
      const d1 = await F.deck(page, "d1"), made = d1.cards.filter(c => c.src === "Teach It Back");
      ok(made.length === 2 && made.every(c => c.draft && c.ai) && made.some(c => c.front === "What is acceleration?"), "two draft cards in the topic's linked deck");
      ok(await page.locator("#dlg .lc-check").count() === 1 && await page.locator("#dlg .lc-card").count() >= 2, "Check Draft Cards opens on them");
      await page.click("#lcKeepGo"); await page.waitForTimeout(400);
      const kept = (await F.deck(page, "d1")).cards.filter(c => c.src === "Teach It Back");
      ok(kept.length === 2 && kept.every(c => !c.draft), "keeping them makes them real cards");
      // reopening shows the last result; Try Again keeps the words
      await openTopic(page, "t1");
      ok(await page.locator(".tb-sug").count() === 1, "reopening the topic shows the last check");
      await page.click('[data-tb="again"]'); await page.waitForTimeout(200);
      ok((await said(page)) === EXPLAIN, "Try Again starts from the same explanation");
      // a source opens
      await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-sug", {timeout: 8000});
      await page.locator(".tb-src", {hasText: "Note: Motion definitions"}).click(); await page.waitForTimeout(500);
      ok(!(await page.evaluate(() => document.querySelector("#dlg").open)) && await page.locator('.note[data-note="n1"]').count() === 1, "a note source opens the note");
      // a teach-back session's own sheet offers it; a flashcard session doesn't
      await F.act(page, "edit-task", "s1", {edit: "1"}); await page.waitForTimeout(400);
      ok(await page.locator('#dlg [data-act="tb-open"][data-topic="t1"]').count() === 1, "a teach-back session's sheet offers Teach It Back");
      await F.act(page, "close"); await page.waitForTimeout(200);
      await F.act(page, "edit-task", "s2", {edit: "1"}); await page.waitForTimeout(400);
      ok(await page.locator('#dlg [data-act="tb-open"]').count() === 0, "a flashcard session's sheet doesn't");
      await F.act(page, "close"); await page.waitForTimeout(200);
      ok(page.errs.length === 0, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }

    // A teach-back session's main button is Teach It Back, and a check counts as doing the session
    {
      const {ctx, page} = await mk(browser, 1280, 800, {ai: true});
      ctx.aiReply = REPLY;
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      const sb = page.locator('#ppBody .pp-sess [data-act="tb-open"][data-sess="s1"]');
      ok(await sb.count() === 1 && /Teach It Back/.test(await sb.textContent()), "in the Prep Plan, the teach-back session's button is Teach It Back");
      ok(await page.locator('#ppBody .pp-sess [data-act="prep-start"][data-id="s1"]').count() === 0 && await page.locator('#ppBody .pp-sess [data-act="prep-start"][data-id="s2"]').count() === 1, "it replaces the launcher there; a flashcards session keeps its own Start button");
      ok(await page.evaluate(() => /data-sess="s1"/.test(SBPREP.matBtn(SBPREP.sessions("ex1").find(t => t.id === "s1")))), "the same button wherever the session shows (Today's Plan, Next Up)");
      // opened from a topic link, a check doesn't tick a session that isn't due yet
      await tbTopic(page, "t1"); await pass(page);
      await say(page, EXPLAIN); await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-sug", {timeout: 8000});
      ok((await F.store(page)).tasks.find(t => t.id === "s1").status === "todo", "from a topic link, tomorrow's session stays to do");
      await page.keyboard.press("Escape"); await page.waitForTimeout(300);
      // from the session itself, the check completes it
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      await page.click('#ppBody .pp-sess [data-act="tb-open"][data-sess="s1"]'); await pass(page);
      if (await page.locator('[data-tb="again"]').count()) { await page.click('[data-tb="again"]'); await page.waitForTimeout(200); }
      await say(page, EXPLAIN); await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-sug", {timeout: 8000}); await page.waitForTimeout(300);
      ok((await F.store(page)).tasks.find(t => t.id === "s1").status === "done", "opened from the session, a check marks it done");
      ok(/Completed/.test(await page.locator("#toastMsg").textContent()) && await page.locator("#toastUndo").count() === 1, "with the usual Completed toast and Undo");
      ok(page.errs.length === 0, "no console errors: " + page.errs.join(" | "));
      await ctx.close();
    }

    // A topic with nothing linked: link it, or check against general knowledge (labelled)
    {
      const {ctx, page} = await mk(browser, 390, 844, {ai: true});
      ctx.aiReply = {right: [{point: "Waves carry energy without carrying matter along.", source: ""}], missed: [{point: "Frequency is how many waves pass a point each second.", kind: "missed", source: "", front: "What is frequency?", back: "How many waves pass a point each second."}], confidence: "ok", reason: "The main idea is there."};
      await openTopic(page, "t3");
      ok(/No material for Waves yet/.test(await dlgText(page)) && await page.locator('[data-tb="check"][disabled]').count() === 1, "it asks to link material first; Check is off");
      await page.click('[data-tb="link"]'); await page.waitForTimeout(400);
      ok(/Exam Prep/i.test(await page.locator("#ppTitle").textContent()) && await page.locator('[data-pn="t3"]').count() === 1, "Link Material opens the topic editor");
      await F.act(page, "close"); await page.waitForTimeout(200);
      await openTopic(page, "t3");
      await page.check('[data-tb="general"]'); await page.waitForTimeout(100);
      await say(page, "Waves move energy from one place to another. The particles wiggle back and forth but stay roughly where they started, and the wave keeps going.");
      await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-sug", {timeout: 8000});
      ok(/no course material linked/.test(JSON.stringify(tbCalls(ctx)[0])), "the AI is told there's no material");
      ok(/Checked against general knowledge, not your course's material/.test(await dlgText(page)), "the result says plainly it's general knowledge");
      await page.click('[data-tb="cards"]'); await page.waitForTimeout(500);
      const s = await F.store(page), nd = (Array.isArray(s.decks) ? s.decks : Object.values(s.decks)).find(d => d.name === "Waves Cards");
      ok(nd && nd.cards.length === 1 && nd.cards[0].draft && s.tasks.find(t => t.id === "ex1").prep.topics.find(t => t.id === "t3").links.some(l => l.k === "deck" && l.id === nd.id), "with no deck linked, the cards go to a new Waves Cards deck that's linked to the topic");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "no horizontal scroll (390)");
      ok(page.errs.length === 0, "no console errors (general): " + page.errs.join(" | "));
      await ctx.close();
    }

    // No AI key: says so, opens AI setup, keeps the words
    {
      const {ctx, page} = await mk(browser, 1280, 800);
      await openTopic(page, "t1");
      ok(/Checking uses AI/.test(await dlgText(page)), "without AI it says checking needs AI");
      // (AI setup waits up to a second, the first time, for the check of which free AI this computer can run)
      await say(page, EXPLAIN); await page.click('[data-tb="check"]'); await page.waitForSelector("dialog[open] .ai-on-sheet", {timeout: 5000}).catch(() => {});
      // (AI setup with no AI on is the Turn On AI sheet, its keys behind Advanced)
      ok(await page.locator("dialog[open] .ai-on-sheet").count() === 1 && tbCalls(ctx).length === 0, "Check opens AI setup (Turn On AI) and calls nothing");
      await F.act(page, "close"); await page.waitForTimeout(200);
      await openTopic(page, "t1");
      ok((await said(page)) === EXPLAIN, "the explanation is still there afterwards");
      ok(page.errs.length === 0, "no console errors (no key): " + page.errs.join(" | "));
      await ctx.close();
    }

    // AI errors and bad replies
    {
      const {ctx, page} = await mk(browser, 1280, 800, {ai: true});
      await openTopic(page, "t2");
      await say(page, EXPLAIN);
      const tryWith = async (reply, re, what) => {
        ctx.aiReply = reply; const before = await topicConf(page, "t2");
        await page.click('[data-tb="check"]');
        await page.waitForFunction(() => !document.querySelector('[data-tb="check"][disabled]') || document.querySelector(".tb-sug"), null, {timeout: 15000});
        const msg = await page.locator("#tbStatus").textContent().catch(() => "");
        ok(re.test(msg) && await page.locator(".tb-sug").count() === 0, what + ": " + msg);
        ok((await said(page)) === EXPLAIN && await topicConf(page, "t2") === before, "the explanation is kept and nothing changed");
      };
      await tryWith({raw: "this is not json"}, /garbled/, "a garbled reply says so");
      await tryWith({right: "yes", missed: null}, /didn't make sense/, "a reply in the wrong shape says so");
      await tryWith({right: [], missed: [], confidence: "strong", reason: ""}, /didn't find anything/, "an empty reply asks for more");
      await tryWith({status: 500, body: {error: {message: "internal"}}}, /busy/, "a server error says the AI is busy");
      ctx.aiReply = Object.assign({}, REPLY, {confidence: "excellent"});
      await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-sug", {timeout: 15000});
      ok(/on your Midterm topics\s*(Shaky|OK)/.test(await dlgText(page)), "an unknown confidence falls back to one worked out from the points");
      ok(page.errs.length === 0, "no console errors (errors): " + page.errs.join(" | "));
      await ctx.close();
    }

    // Free account with Pro switched on: one free check for each exam, offered on Today's Plan; after it, Try Again and the
    // exam's other topics are Pro
    {
      const {ctx, page} = await mk(browser, 390, 844, {ai: true, free: true});
      await page.waitForTimeout(400);
      const offer = await page.locator(".tb-offer").textContent().catch(() => "");
      ok(/Free check/i.test(offer) && /Do you really know Forces\?/.test(offer) && /marked Forces as Shaky/.test(offer), "free: Today's Plan offers the exam's free check on its weakest topic");
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      ok(/1 free/.test(await page.locator('#ppBody [data-act="tb-open"]').first().textContent()), "free: Teach It Back on the Prep Plan says it's free");
      await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); }); await page.waitForTimeout(300);
      await page.click(".tb-offer-go"); await pass(page); await page.waitForSelector("#tbText, .tb-a");
      ok(/Free check for this exam/i.test(await dlgText(page)), "free: the sheet says this is the exam's free check");
      ctx.aiReply = REPLY;
      await say(page, EXPLAIN); await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-sug", {timeout: 15000});
      ok(tbCalls(ctx).length === 1, "free: the free check runs the AI once");
      ok(/1 of 3 topics checked/.test(await page.locator(".tb-more").textContent()) && await page.locator('.tb-more [data-tb="next"] .pro-badge').count() === 1, "free: the result shows how much of the exam is checked, with Pro to check the next topic");
      ok(await page.locator('#tbFoot [data-tb="again"] .pro-badge').count() === 1, "free: Try Again carries a PRO badge");
      await page.click('[data-tb="again"]'); await page.waitForTimeout(600);
      ok(/used your free Teach It Back check for this exam/.test(await dlgText(page)) && await page.locator("#tbText, .tb-a").count() === 0, "free: Try Again opens the Pro sheet with the reason");
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      ok(await page.locator('#ppBody [data-act="tb-open"]').count() >= 2 && await page.locator('#ppBody [data-act="tb-open"]:not(:has(.pro-badge))').count() === 0, "free: with the exam's free check used, each Teach It Back (the Shaky topic and the teach-back session) shows a PRO badge");
      await tbTopic(page, "t1"); await page.waitForTimeout(600);
      // the Pro sheet comes once a week for the same reason; a second tap that week gets a short note with See Pro
      ok(/used your free Teach It Back check for this exam/.test(await page.evaluate(() => document.body.innerText)) && await page.locator("#tbText, .tb-a").count() === 0, "free: another topic says the free check is used, with Pro");
      ok(tbCalls(ctx).length === 1, "free: no more AI calls");
      await page.evaluate(() => { const d = document.querySelector("dialog[open]"); if (d) d.close(); }); await page.waitForTimeout(300);
      ok(await page.locator(".tb-offer").count() === 0, "free: the offer goes once the exam's check is used");
      ok(page.errs.length === 0, "no console errors (free): " + page.errs.join(" | "));
      await ctx.close();
    }

    // What's on the exam: confirmed once; decks of the exam's course studied in the two weeks before it, and Studyboard quizzes
    // taken then, count without being linked; three questions are written from them; unticking leaves them out
    {
      const seed = F.SEED(), when = new Date(F.NOW.getTime() - 864e5).getTime();
      seed.decks.push({id: "d3", name: "Waves Review", courseId: "c1", created: 3, cards: [
        {id: "w1", front: "What do waves carry?", back: "Energy, not matter", box: 1, due: "", seen: 2, right: 1, wrong: 1, last: F.plus(-2)},
        {id: "w2", front: "Wave frequency", back: "How many waves pass a point each second", box: 0, due: "", seen: 3, right: 0, wrong: 3, last: F.plus(-1)},
        {id: "w3", front: "Old card on gravity", back: "9.8 m/s²", box: 2, due: "", seen: 1, right: 1, wrong: 0, last: F.plus(-1)}]});
      seed.decks.find(d => d.id === "d2").aiQuizzes = [{id: "q1", title: "Waves Quiz", created: when, sources: [], results: [{at: when, score: 1, total: 2}],
        questions: [{id: "qa", type: "single", stem: "What does the amplitude of a wave tell you?", options: ["Its energy", "Its speed"], correct: [0], miss: 2, topic: "Waves"},
          {id: "qb", type: "single", stem: "Unit of momentum?", options: ["kg·m/s", "N"], correct: [0], topic: "Momentum"}]}];
      const {ctx, page} = await mk(browser, 1280, 800, {ai: true, seed});
      ctx.aiReply = REPLY;
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(400);
      await tbTopic(page, "t3"); await page.waitForTimeout(400);
      const sheet = await dlgText(page);
      ok(await page.locator(".tb-scope").count() === 1 && /What's on Your Midterm\?/.test(sheet), "the first time, it asks what's on the exam");
      ok(/Waves Review[\s\S]*studied in the last 2 weeks/.test(sheet) && await page.locator('.tb-scope [data-sc="deck:d3"]').isChecked(), "a deck of the course studied in the last two weeks is listed and ticked");
      ok(await page.locator(".tb-sc-guide").count() === 1, "with a place to paste the study guide");
      await page.click(".tb-scope [data-submit]"); await page.waitForTimeout(500);
      ok(!!(await F.exam(page)).scope, "Looks Right saves it on the exam");
      await page.waitForSelector("#tbA2", {timeout: 8000});
      const mat = await page.locator(".tb-mat").textContent();
      ok(/Waves Review/.test(mat) && /studied lately/.test(mat) && /Quiz: Waves Quiz/.test(mat), "Waves, with nothing linked, is checked against the deck studied lately and the quiz taken lately: " + mat);
      const qCall = JSON.stringify(ctx.aiCalls.find(c => /Write exactly 3 short/.test(JSON.stringify(c))) || {});
      ok(/Wave frequency/.test(qCall) && /amplitude of a wave/.test(qCall) && !/Old card on gravity/.test(qCall) && !/Unit of momentum/.test(qCall), "the questions are written from the cards and quiz questions about the topic only");
      ok(await page.locator(".tb-q").count() === 3 && /Why is velocity a vector/.test(await page.locator(".tb-q").first().textContent()), "three questions, each with its own answer box");
      await page.fill("#tbA0", EXPLAIN); await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-sug", {timeout: 8000});
      const sent = JSON.stringify(tbCalls(ctx)[0]);
      ok(/Wave frequency/.test(sent) && /practice quiz/.test(sent) && /Question 1: Why is velocity/.test(sent) && /\(no answer\)/.test(sent), "the check carries the studied material, each question with its answer, and the empty ones as unanswered");
      const before = ctx.aiCalls.filter(c => /Write exactly 3 short/.test(JSON.stringify(c))).length;
      await page.click('[data-tb="again"]'); await page.waitForSelector("#tbA0", {timeout: 8000});
      ok(ctx.aiCalls.filter(c => /Write exactly 3 short/.test(JSON.stringify(c))).length === before && (await page.locator("#tbA0").inputValue()) === EXPLAIN, "Try Again reuses the saved questions and keeps the answers");
      // untick the deck: it's left out
      await page.click('[data-tb="scope"]'); await page.waitForTimeout(400);
      await page.uncheck('.tb-scope [data-sc="deck:d3"]'); await page.click(".tb-scope [data-submit]"); await page.waitForTimeout(500);
      ok(((await F.exam(page)).scope.off || []).includes("deck:d3"), "unticking saves it as not on the exam");
      await openTopic(page, "t3");
      ok(!/Waves Review/.test(await dlgText(page)), "and Teach It Back no longer uses it");
      ok(page.errs.length === 0, "no console errors (scope): " + page.errs.join(" | "));
      await ctx.close();
    }

    // A free account whose exam has no material in the course: the offer asks for the study guide instead of a check
    {
      const seed = F.SEED(); seed.decks = []; seed.notes = []; seed.tasks.find(t => t.id === "ex1").prep.topics.forEach(t => { t.links = []; });
      const {ctx, page} = await mk(browser, 390, 844, {ai: true, free: true, seed});
      await page.waitForTimeout(400);
      const offer = await page.locator(".tb-offer").textContent().catch(() => "");
      ok(/What's on your Midterm\?/.test(offer) && await page.locator('.tb-offer [data-act="tb-scope"]').count() === 1, "free, no material: the offer asks for the study guide");
      await page.click('.tb-offer [data-act="tb-scope"]'); await page.waitForTimeout(400);
      ok(await page.locator(".tb-sc-guide[open] #tbGuide").count() === 1, "Paste Study Guide opens the sheet on the paste box");
      await page.fill("#tbGuide", "Midterm covers: kinematics (v = u + at), Newton's laws, forces and free-body diagrams, waves and frequency.");
      await page.click(".tb-scope [data-submit]"); await page.waitForTimeout(600);
      ok(/kinematics/.test((await F.exam(page)).scope.guide), "the study guide is saved on the exam");
      ok(/Do you really know/.test(await page.locator(".tb-offer").textContent().catch(() => "")), "with the guide in, the free check is offered");
      ok(page.errs.length === 0, "no console errors (guide): " + page.errs.join(" | "));
      await ctx.close();
    }

    // A new deck guesses its course from its name, so it counts toward that course's exams
    {
      const {ctx, page} = await mk(browser, 1280, 800);
      await F.act(page, "fc-new"); await page.waitForTimeout(400);
      await page.fill('#dlg input[name="name"]', "PHYS 101 waves review"); await page.waitForTimeout(200);
      ok(await page.locator('#dlg select[name="courseId"]').inputValue() === "c1" && /guessed from the name/.test(await page.locator("#dkCHint").textContent()), "a new deck named after the course is put in it");
      await page.selectOption('#dlg select[name="courseId"]', ""); await page.fill('#dlg input[name="name"]', "PHYS 101 waves"); await page.waitForTimeout(200);
      ok(await page.locator('#dlg select[name="courseId"]').inputValue() === "", "once the student picks a course themselves, the guess stops");
      ok(page.errs.length === 0, "no console errors (deck course): " + page.errs.join(" | "));
      await ctx.close();
    }

    // The topic map on the Prep Plan: every topic, one rating from evidence, in the order to work on them, with the next step
    {
      const {ctx, page} = await mk(browser, 1280, 800, {ai: true});
      ctx.aiReply = REPLY;
      await F.act(page, "exam-plan", "ex1"); await page.waitForTimeout(500);
      const rows = page.locator(".tm-row");
      ok(await rows.count() === 3 && /0 of 3 topics checked/.test(await page.locator(".tm-sum").textContent()), "the map lists every topic, and how many are checked");
      ok(await page.locator(".tm-row.l-none").count() === 3 && /Not checked/.test(await rows.first().textContent()), "with no checks, quiz scores or reviewed cards, a topic is Not checked (not a guess)");
      ok(/Forces/.test(await rows.first().textContent()) && await page.locator(".tm-row.is-next").count() === 1 && /Forces/.test(await page.locator(".tm-row.is-next").textContent()), "the topic you said is Shaky comes first, marked Do Next");
      ok(/you said Shaky/.test(await rows.first().textContent()), "your own guess is shown as just that");
      ok(/nothing to study it with yet/.test(await page.locator(".tm-row", {hasText: "Waves"}).textContent()) && await page.locator('.tm-row', {hasText: "Waves"}).locator('[data-pp="gen"]').count() === 1, "a topic with no material offers to make flashcards");
      ok(/Add the study guide/.test(await page.locator(".tm-from").textContent()), "it says the list is from the plan, and asks for the study guide");
      // a check moves the topic
      ok(await page.locator('.tm [data-act="qc-open"][data-topic="t1"]').count() === 1 && await page.locator('.tm [data-act="tb-open"][data-topic="t2"]').count() === 1, "Kinematics (not Shaky) gets Check It; Forces (you said Shaky) gets Teach It Back");
      await F.act(page, "tb-open", "ex1", {topic: "t1"}); await page.waitForTimeout(600); await pass(page);
      await say(page, EXPLAIN); await page.click('[data-tb="check"]'); await page.waitForSelector(".tb-map", {timeout: 8000});
      await page.click('[data-tb="map"]'); await page.waitForTimeout(600);
      const k = page.locator(".tm-row", {hasText: "Kinematics"});
      ok(await k.evaluate(e => e.classList.contains("l-weak")) && /Teach It Back on .* \(2 of 4 points\)/.test(await k.textContent()), "See All Topics opens the map: Kinematics is Shaky, based on the check");
      ok(/1 of 3 topics checked · 1 Shaky/.test(await page.locator(".tm-sum").textContent()) && /Kinematics/.test(await rows.first().textContent()), "the count follows, and the Shaky topic moves to the top");
      ok(await k.locator('[data-pp="deck"]').count() === 1, "a Shaky topic with a deck offers to review it");
      // the study guide adds the topics that are missing
      await page.click('.tm-from [data-pp="scope"]'); await page.waitForTimeout(400);
      await page.fill("#tbGuide", "Midterm covers: kinematics, forces and Newton's laws, momentum and impulse, waves.\nKnow: free-body diagrams");
      await page.waitForTimeout(500);
      const sug = await page.locator("[data-st]").evaluateAll(es => es.map(e => e.dataset.st));
      ok(sug.join("|") === "Momentum and impulse|Free-body diagrams", "the guide's topics not in the plan are suggested, not ones it already has: " + sug.join("|"));
      await page.uncheck('[data-st="Free-body diagrams"]'); await page.click(".tb-scope [data-submit]"); await page.waitForTimeout(800);
      const names = (await F.exam(page)).prep.topics.map(t => t.name);
      ok(names.includes("Momentum and impulse") && !names.includes("Free-body diagrams") && names.length === 4, "a ticked one is added to the plan, an unticked one isn't");
      ok(await page.locator(".tm-row").count() === 4 && /From your study guide/.test(await page.locator(".tm-from").textContent()), "the map now has it, from the study guide");
      ok(/1 topic has no sessions yet/.test(await dlgText(page)) && await page.locator('#ppBody [data-pp="replan"]').count() >= 1, "and offers to re-plan to fit it in");
      ok(await F.noHScroll(page) && await F.dlgScroll(page), "no horizontal scroll (map)");
      await page.screenshot({path: path.join(OUT, "map-1280.png")});
      ok(page.errs.length === 0, "no console errors (map): " + page.errs.join(" | "));
      await ctx.close();
    }

    // Speak Instead (a stand-in for the browser's speech to text): the words show in the answer box as they're said, and stay after Stop
    {
      const init = [() => { window.__sr = []; window.SpeechRecognition = function(){ const r = this; window.__sr.push(r); r.start = () => {}; r.stop = () => { setTimeout(() => { if (r.onend) r.onend(); }, 0); }; };
        window.__say = (t, fin) => { const r = window.__sr[window.__sr.length - 1]; r.onresult({resultIndex: 0, results: [Object.assign([{transcript: t}], {isFinal: fin})]}); }; }, null];
      const {ctx, page} = await mk(browser, 390, 844, {ai: true, init});
      ctx.aiReply = REPLY;
      await openTopic(page, "t1"); await page.waitForSelector("#tbA1", {timeout: 8000});
      await page.fill("#tbA0", "Typed first.");
      await page.click("#tbA1"); await page.click('[data-tb="mic"]'); await page.waitForTimeout(200);
      ok(/Stop Listening/.test(await page.locator('[data-tb="mic"]').textContent()), "Speak Instead starts listening");
      await page.evaluate(() => window.__say("velocity has a direction", false)); await page.waitForTimeout(100);
      ok(/velocity has a direction/.test(await page.locator("#tbA1").inputValue()), "the words show in the answer box as they're said");
      await page.evaluate(() => window.__say("velocity has a direction and speed does not", true)); await page.waitForTimeout(100);
      await page.click('[data-tb="mic"]'); await page.waitForTimeout(300);
      ok((await page.locator("#tbA1").inputValue()) === "velocity has a direction and speed does not" && (await page.locator("#tbA0").inputValue()) === "Typed first.", "after Stop the spoken answer is still in its box, next to what was typed: " + await page.locator("#tbA1").inputValue());
      ok(/Speak Instead/.test(await page.locator('[data-tb="mic"]').textContent()) && !(await page.locator("#tbA1").getAttribute("readonly")), "and the box can be typed in again");
      ok(page.errs.length === 0, "no console errors (speaking): " + page.errs.join(" | "));
      await ctx.close();
    }

    // On a phone, a deck or note with a long name: its chip is cut short, and the sheet keeps to the screen's width
    {
      const seed = F.SEED();
      seed.decks.find(d => d.id === "d1").name = "PHYS 101 Chapter 4 and 5 Mechanics and Motion Review Deck";
      seed.notes.find(x => x.id === "n1").text = "Motion definitions and the equations of constant acceleration for the midterm\n" + seed.notes.find(x => x.id === "n1").text;
      const {ctx, page} = await mk(browser, 390, 844, {ai: true, seed});
      ctx.aiReply = REPLY;
      await openTopic(page, "t1"); await page.waitForSelector("#tbA2", {timeout: 8000});
      const inView = sel => page.evaluate(s => { const es = [...document.querySelectorAll(s)]; return es.length > 0 && es.every(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth + 1; }); }, sel);
      ok(await page.locator(".tb-mchip").count() === 2 && await inView(".tb-mchip") && await inView(".tb-mchip .tb-mx"), "long names (390): each chip fits the screen, with its × to take it off");
      ok(await inView(".tb-hero") && await inView(".tb-scope-btn") && await inView(".tb-qc-b") && await inView(".tb-a") && await inView(".tb-q"), "long names (390): the topic, What's on the exam?, the question counts and the answer boxes all fit the screen");
      await page.screenshot({path: path.join(OUT, "long-names-390.png")});
      ok(page.errs.length === 0, "no console errors (long names): " + page.errs.join(" | "));
      await ctx.close();
    }
    console.log(`\nteach-back.e2e: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
