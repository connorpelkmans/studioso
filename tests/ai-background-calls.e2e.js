// node tests/ai-background-calls.e2e.js
// The AI is only asked when the student asks for something:
// - Today's Plan uses the app's own ranking for Do This Next: nothing goes to the AI when it renders, when tasks change or as time
//   passes. Tapping Ask AI on the card asks once, and that pick is kept until the task list changes.
// - The companion's chatter (when the student is idle, after a task, on a tap) is its own built-in lines: no AI request.
// - The companion chat sends what the companion is wearing, but its wardrobe (what it owns, and the prices of the rest) only
//   when the talk is about clothes.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json"};
  res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"});
  if (p === "/index.html" || /^\/bundle\/[^/]+\.js$/.test(p)) { res.end((/\.html$/.test(p) ? csp.apply : String)(fs.readFileSync(f, "utf8").replace("const PRO_ENFORCED = true;", "const PRO_ENFORCED = false;"))); return; }
  fs.createReadStream(f).pipe(res);
});
// (MEASURE=1 reports every check without stopping, to see the numbers on older code)
let n = 0; const ok = (c, m) => { n++; if (process.env.MEASURE) { console.log(c ? "ok -" : "NOT OK -", m); return; } assert(c, m); console.log("ok -", m); };
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addD = k => { const d = new Date(); d.setDate(d.getDate() + k); return iso(d); };
const SEED = {v: 2, updated: 1, notes: [], files: [], decks: [],
  // (the weekly review is a separate background job that only runs on some weekdays: off here so the counts don't depend on the day)
  settings: {dailyHours: 4, autoFeat: {weekly: false}},
  courses: [{id: "c1", name: "Biology", code: "BIO101", color: "#3B6FE0"}, {id: "c2", name: "Statistics", code: "STAT200", color: "#E0663B"}],
  tasks: [
    {id: "t1", title: "Lab report on enzyme kinetics", courseId: "c1", type: "Assignment", due: addD(2), hours: 3, status: "todo", priority: "high", difficulty: "med", checklist: [], created: Date.now() - 864e5},
    {id: "t2", title: "Problem set 5: hypothesis tests", courseId: "c2", type: "Assignment", due: addD(4), hours: 2, status: "todo", priority: "med", difficulty: "med", checklist: [], created: Date.now() - 864e5},
    {id: "t3", title: "Read chapter 7 on cell signalling", courseId: "c1", type: "Reading", due: addD(6), hours: 1.5, status: "todo", priority: "low", difficulty: "easy", checklist: [], created: Date.now() - 864e5}]};
const PLANNER = /expert study planner/, LINES = /voice of a small, cute study companion/;
const geminiReply = body => {
  if (PLANNER.test(body)) return {next: [{ref: "t1", why: "It is due first and is worth the most, so start it now.", step: "Write up the methods section", minutes: 40}]};
  return {lines: [{about: "tap", text: "Hi there!"}], mood: "calm", answer: "Hi!"};
};
(async () => {
  await new Promise(r => server.listen(0, r)); const base = "http://localhost:" + server.address().port + "/";
  const browser = await chromium.launch({executablePath});
  try {
    /* A free Gemini key, so automatic AI is on (the setup where the background calls used to happen) */
    {
      const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: "block"}); const sent = [];
      await ctx.route(/generativelanguage\.googleapis\.com/, route => {
        const body = route.request().postData() || ""; sent.push(body);
        if (process.env.MEASURE) console.log(`  request: ${PLANNER.test(body) ? "Do This Next plan" : LINES.test(body) ? "companion lines" : "other"}, ${body.length} characters`);
        route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({candidates: [{content: {parts: [{text: JSON.stringify(geminiReply(body))}]}, finishReason: "STOP"}]})});
      });
      await ctx.addInitScript(seed => {
        window.__SB_TEST = true; window.__SB_ADULT = true;
        try { if (!localStorage.getItem("sb:onboarded")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done");
          localStorage.setItem("studyboard:aiKeys", JSON.stringify({gemini: "AIzaTESTTESTTESTTESTTESTTEST12345"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({gemini: {v: 1, at: 1}})); } } catch (e) {}
      }, SEED);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.SBCOMP && SBCOMP.open && window.__sbSync && window.__sbAuto);
      ok(await page.evaluate(() => window.__sbAuto.on()), "automatic AI is on with a free Gemini key");
      // a companion on screen
      await page.evaluate(() => SBCOMP.open()); await page.waitForSelector("dialog[open] .cp-tile");
      await page.click('dialog[open] .cp-tile [data-act="comp-pick"]'); await page.waitForTimeout(400);
      await page.keyboard.press("Escape"); await page.waitForTimeout(500);
      ok(await page.evaluate(() => !!SBCOMP.el()), "a companion is on screen");
      await page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "today"; S.render(); });
      await page.waitForSelector(".next-up"); await page.waitForTimeout(6000);
      const planner = () => sent.filter(b => PLANNER.test(b)).length, lines = () => sent.filter(b => LINES.test(b)).length;
      ok(planner() === 0, `Today's Plan renders and waits with no AI request for Do This Next (${planner()})`);
      // the task list changes and the plan redraws: still the app's own ranking, nothing sent
      await page.evaluate(due => { const t = {id: "t4", title: "Quiz review sheet for stats", courseId: "c2", type: "Assignment", due, hours: 1, status: "todo", priority: "med", difficulty: "med", checklist: [], created: Date.now()}; window.__sbSync.applyChanges([{kind: "task", id: "t4", after: t}], null); }, addD(3));
      await page.waitForTimeout(4000);
      for (let i = 0; i < 3; i++) { await page.evaluate(() => { window.__sbSync.render(); document.dispatchEvent(new Event("visibilitychange")); window.__sbAuto.run(); }); await page.waitForTimeout(800); }
      ok(planner() === 0, `a change to the tasks, redraws and the background timer send nothing for Do This Next (${planner()})`);
      ok(!(await page.evaluate(() => document.querySelector(".next-up .nu-who:not([data-act])"))), "the card is the app's own pick");
      // the companion, idle, tapped, chatting by itself, after a task and a focus session: its own lines, no AI request
      await page.evaluate(async () => {
        SBCOMP.idle(30 * 60000);
        for (let i = 0; i < 12; i++) { SBCOMP.line(); SBCOMP.offer(); }
        SBCOMP.chatTick(); SBCOMP.chatTick(); SBCOMP.think();
        const S = window.__sbSync, t = S.clone(S.state.tasks.t3); t.status = "done"; t.doneAt = Date.now(); S.applyChanges([{kind: "task", id: "t3", after: t}], null);
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await page.waitForTimeout(5000);
      await page.evaluate(() => SBCOMP.think()); await page.waitForTimeout(1500);
      ok(lines() === 0, `the companion's chatter never asks the AI (${lines()} requests)`);
      ok(await page.evaluate(() => typeof SBCOMP.line() === "string" && SBCOMP.line().length > 0), "it still has lines to say");
      ok(sent.length === 0, `no AI request at all without the student asking (${sent.length})`);
      if (process.env.MEASURE && !(await page.$('.next-up [data-act="nu-ai"]'))) { console.log("  (no Ask AI button: skipped)"); await ctx.close(); } else {
      // Ask AI on Do This Next: one request, the pick shows, and it is kept while the task list stays the same
      await page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "today"; S.render(); });
      await page.waitForSelector('.next-up [data-act="nu-ai"]');
      await page.click('.next-up [data-act="nu-ai"]');
      await page.waitForSelector(".next-up .nu-who:not([data-act]):not([role=status])", {timeout: 10000});
      ok(planner() === 1, "tapping Ask AI asks once");
      ok(/Write up the methods/.test(await page.textContent(".next-up .nu-step")), "and Do This Next shows the AI's pick, with its first step");
      ok(!(await page.$('.next-up [data-act="nu-ai"]')), "the button goes while the pick is shown");
      for (let i = 0; i < 3; i++) { await page.evaluate(() => { window.__sbSync.render(); window.__sbAuto.run(); }); await page.waitForTimeout(600); }
      await page.reload(); await page.waitForFunction(() => window.__sbSync && window.__sbAuto); await page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "today"; S.render(); }); await page.waitForSelector(".next-up"); await page.waitForTimeout(3000);
      ok(planner() === 1 && !!(await page.$(".next-up .nu-who:not([data-act])")), "the pick is kept across redraws and a reload, with no new request");
      // a new task: the cached pick no longer applies, the app's ranking is back, and nothing is sent until they ask again
      await page.evaluate(due => { const t = {id: "t5", title: "Essay outline for writing seminar", courseId: "c1", type: "Assignment", due, hours: 1, status: "todo", priority: "med", difficulty: "med", checklist: [], created: Date.now()}; window.__sbSync.applyChanges([{kind: "task", id: "t5", after: t}], null); }, addD(5));
      await page.waitForTimeout(3500);
      ok(!(await page.$(".next-up .nu-who:not([data-act])")) && !!(await page.$('.next-up [data-act="nu-ai"]')), "after the task list changes, the app's own pick is back with Ask AI");
      ok(planner() === 1, `and no request was made for it (${planner()})`);
      ok(!errs.length, "no page errors: " + errs.join(" | "));
      await ctx.close(); }
    }
    /* Studyboard AI Pro mode (a Claude key here): the companion chat */
    {
      const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, serviceWorkers: "block"}); const sent = [];
      await ctx.route(/api\.anthropic\.com/, route => {
        if (/count_tokens/.test(route.request().url())) { route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({input_tokens: 2000})}); return; }
        const body = route.request().postData() || ""; sent.push(body);
        route.fulfill({status: 200, contentType: "application/json", body: JSON.stringify({content: [{type: "text", text: JSON.stringify({answer: "Hi! Lovely to see you."})}], stop_reason: "end_turn", usage: {input_tokens: 1500, output_tokens: 60}})});
      });
      await ctx.addInitScript(seed => {
        window.__SB_TEST = true; window.__SB_ADULT = true; window.__SB_OWN_KEYS = true;
        try { if (!localStorage.getItem("sb:onboarded")) { const s = JSON.parse(JSON.stringify(seed)); s.settings.ai = {provider: "anthropic", model: "studyboard"};
          localStorage.setItem("coursework:v2", JSON.stringify(s)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done");
          localStorage.setItem("studyboard:aiKeys", JSON.stringify({anthropic: "sk-ant-TESTTESTTESTTESTTEST"})); localStorage.setItem("studyboard:aiConsent", JSON.stringify({anthropic: {v: 1, at: 1}})); } } catch (e) {}
      }, SEED);
      const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
      await page.goto(base); await page.waitForFunction(() => window.SBCOMP && SBCOMP.open && window.SBCOMPTAB && window.__sbSync);
      await page.evaluate(() => SBCOMP.open()); await page.waitForSelector("dialog[open] .cp-tile");
      await page.click('dialog[open] .cp-tile [data-act="comp-pick"]'); await page.waitForTimeout(400);
      await page.keyboard.press("Escape"); await page.waitForTimeout(500);
      const ask = async q => {
        const before = sent.length;
        await page.evaluate(() => SBCOMPTAB.open()); await page.waitForSelector("#cptIn:not([disabled])");
        await page.fill("#cptIn", q); await page.click("#cptGo");
        for (let i = 0; i < 60 && sent.length === before; i++) await page.waitForTimeout(250);
        await page.waitForTimeout(1500);
        return sent.slice(before).map(b => JSON.parse(b)).find(b => /friendly study companion/.test(JSON.stringify(b.system || "")));
      };
      const sys = b => JSON.stringify((b && b.system) || "");
      const small = await ask("hi, how was your day?");
      ok(!!small, "a chat message goes to the AI");
      ok(/WEARING/.test(sys(small)), "it says what the companion is wearing now");
      ok(!/Prices:/.test(sys(small)) && !/Accessories you've unlocked/.test(sys(small)), `but not the wardrobe or its prices (${sys(small).length} characters of system prompt)`);
      const wear = await ask("can you put on a scarf?");
      ok(!!wear && /Prices:/.test(sys(wear)), `asked about clothes, the wardrobe goes with it (${sys(wear).length} characters)`);
      ok(sys(wear).length - sys(small).length > 500, `the wardrobe was ${sys(wear).length - sys(small).length} characters per message`);
      ok(!errs.length, "no page errors: " + errs.join(" | "));
      await ctx.close();
    }
    console.log("\nai-background-calls.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
