// node tests/hard-question-pro.e2e.js: on Studyboard AI Free (the model on the device), a worked problem, a question that takes
// several steps of reasoning, or a long, detailed explanation isn't given a weak answer: the reply says plainly that Studyboard AI Pro
// does these properly, with a button to it (src/js/98-truth.js hard/hardReply, the chat in 98-companion-tab.js, Ask in 98-assist.js).
// Quick questions, definitions, the planner and maths the app works out itself are answered as before.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const HARD = {
  work: ["prove that the square root of 2 is irrational", "derive the quadratic formula", "solve 3x^2 - 5x + 2 = 0 step by step", "find the derivative of x^3 sin x",
    "Explain step by step: how to solve 2 equations with 2 unknowns"],
  reason: ["compare and contrast mitosis and meiosis", "to what extent was the Treaty of Versailles responsible for WWII?", "analyze the themes of power in Macbeth",
    "what are the pros and cons of nuclear energy?", "walk me through how a bill becomes law and why each stage matters"],
  long: ["Explain in detail: how does the immune system work?", "explain photosynthesis in detail", "write an essay on the causes of the French Revolution",
    "give me a detailed explanation of the Krebs cycle", "tell me everything about the cardiac cycle"]};
const EASY = ["what is osmosis?", "who wrote Hamlet?", "define homeostasis", "what's the capital of brazil?", "explain osmosis", "what does ATP stand for?",
  "what's due this week?", "compare my grades", "how are my grades?", "what's on my schedule today?", "what's 15% of 80?", "hi mochi", "thanks!",
  "add a task to write my essay friday", "what's the difference between mitosis and meiosis?", "how many cards do I have?", "find my chemistry notes"];
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"});
    await ctx.route(/wikipedia\.org|api\.openalex\.org|wiktionary\.org/, r => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: "{}"}));
    await ctx.addInitScript(() => { window.__SB_TEST = true; window.__SB_WEB_TEST = true; window.__SB_DEVICE_AI_TEST = true; window.__calls = [];
      // the on-device model (Chrome's stands in for Apple Intelligence): a weak, short answer to anything
      window.LanguageModel = {availability: async () => "available", create: async c => { const s = {contextWindow: 9000, contextUsage: 100, destroy(){}, clone: async () => s,
          prompt: async input => { window.__calls.push(String(JSON.stringify(input)).slice(0, 300)); return JSON.stringify({answer: "WEAK MODEL ANSWER about it.", found: true, followUps: [], actions: []}); },
          promptStreaming: input => { const p = s.prompt(input); return {async *[Symbol.asyncIterator](){ yield await p; }}; }};
        return s; }};
      localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBTRUTH && window.SBCOMPTAB && window.__sbDevAI, null, {timeout: 30000}); await p.waitForTimeout(500);

    // the check itself
    const kinds = await p.evaluate(qs => qs.map(q => window.SBTRUTH.hard(q)), [].concat(...Object.values(HARD), EASY));
    let i = 0;
    for (const [kind, qs] of Object.entries(HARD)) for (const q of qs) { ok(kinds[i++] === kind, `"${q}" is a ${kind} question (got "${kinds[i - 1]}")`); }
    for (const q of EASY) { ok(!kinds[i++], `"${q}" is answered as usual (got "${kinds[i - 1]}")`); }

    // the chat
    await p.evaluate(() => SBCOMPTAB.open()); await p.waitForSelector("#cptIn");
    const lastMsg = () => p.evaluate(() => { try { const u = window.__sbApp.ui.cpt, c = SBCOMPTAB.chats().find(x => x.id === u.id), m = c && c.msgs[c.msgs.length - 1]; return m ? JSON.stringify([c.msgs.length, m.q, m.at, m.a && m.a.answer, m.err]) : ""; } catch (e) { return ""; } });
    const chat = async q => { const n0 = await lastMsg(); await p.fill("#cptIn", q); await p.click("#cptGo");
      await p.waitForFunction(n => (() => { try { const u = window.__sbApp.ui.cpt, c = SBCOMPTAB.chats().find(x => x.id === u.id), m = c && c.msgs[c.msgs.length - 1]; return m ? JSON.stringify([c.msgs.length, m.q, m.at, m.a && m.a.answer, m.err]) : ""; } catch (e) { return ""; } })() !== n && !window.__sbApp.ui.cpt.busy && !document.querySelector("#cptGo").disabled, n0, {timeout: 30000});
      return p.evaluate(() => { const l = [...document.querySelectorAll(".cpt-a, .cpt-err")].pop(); return {text: l ? l.innerText : "", pro: !!(l && l.querySelector('[data-act="pro-peek"]')), why: l && l.querySelector('[data-act="pro-peek"]') ? l.querySelector('[data-act="pro-peek"]').dataset.reason : "", calls: window.__calls.length}; }); };
    const c0 = await p.evaluate(() => window.__calls.length);
    let a = await chat("prove that the square root of 2 is irrational");
    ok(/Studyboard AI Pro/.test(a.text) && /weak answer/.test(a.text) && !/WEAK MODEL ANSWER/.test(a.text), "a worked problem says plainly that Pro does it properly:\n" + a.text);
    ok(a.pro && /step/.test(a.why), "with a See Pro button that opens the Pro sheet with why: " + a.why);
    ok(a.calls === c0, "and the model on the device isn't asked for a weak answer first");
    // Pro is named once: the next hard question says only that it's too much for the device, with no Pro and no button
    const c1 = a.calls;
    a = await chat("prove that the sum of two odd numbers is even");
    ok(/won't give you a weak answer/.test(a.text) && !/Studyboard AI Pro/.test(a.text) && !a.pro && !/WEAK MODEL ANSWER/.test(a.text) && a.calls === c1, "a second hard question the same week doesn't name Pro again:\n" + a.text);
    ok(/shorter question/.test(a.text), "and still says what it can answer here");
    // a week later it may be named again
    const again = () => p.evaluate(() => { localStorage.setItem("studyboard:hardPitchAt", String(Date.now() - 8 * 864e5)); localStorage.removeItem("studyboard:proShownAt"); localStorage.removeItem("studyboard:reviewQuietUntil"); });
    await again();
    a = await chat("compare and contrast mitosis and meiosis");
    ok(/several steps of reasoning/.test(a.text) && a.pro, "a week later, a question with several steps of reasoning names Pro, said for what it is:\n" + a.text);
    await again();
    a = await chat("explain photosynthesis in detail");
    ok(/detailed explanation/.test(a.text) && a.pro, "a long, detailed explanation: the same:\n" + a.text);
    // never within a day of a Pro sheet, or while the app is keeping quiet after a limit
    await again(); await p.evaluate(() => localStorage.setItem("studyboard:proShownAt", String(Date.now() - 3600e3)));
    a = await chat("prove that there are infinitely many primes");
    ok(!a.pro && !/Studyboard AI Pro/.test(a.text), "not within a day of a Pro sheet: " + a.text.split("\n")[0]);
    await again(); await p.evaluate(() => localStorage.setItem("studyboard:reviewQuietUntil", String(Date.now() + 864e5)));
    a = await chat("analyze the themes of power in Macbeth");
    ok(!a.pro && !/Studyboard AI Pro/.test(a.text), "nor while the app is keeping quiet after a limit: " + a.text.split("\n")[0]);
    await again();
    a = await chat("explain the Krebs cycle in detail");
    ok(a.pro, "then it's named again");
    a = await chat("what's 15% of 80?");
    ok(/\b12\b/.test(a.text) && !a.pro, "maths the app works out itself is still answered: " + a.text.split("\n")[0]);
    a = await chat("hi mochi");
    ok(!a.pro && !/Studyboard AI Pro/.test(a.text), "a hello isn't an upgrade: " + a.text.split("\n")[0]);

    // the button opens the Pro sheet
    await p.evaluate(() => { const bs = [...document.querySelectorAll('.cpt-a [data-act="pro-peek"]')]; bs[bs.length - 1].click(); });
    await p.waitForTimeout(400);
    ok(await p.evaluate(() => !!document.querySelector("dialog[open] .plan-sheet")), "See Pro opens the Pro sheet");
    await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));

    // Ask (the companion's bubble): the same count as the chat
    const q0 = await p.evaluate(async () => { const x = await window.SBASSIST.ask("write an essay on the causes of the French Revolution", {screen: false}); return {answer: x.answer, quiet: !!(x.pro && x.pro.quiet)}; });
    ok(q0.quiet && !/Studyboard AI Pro/.test(q0.answer) && /weak answer/.test(q0.answer), "Ask right after the chat named Pro doesn't name it again: " + q0.answer);
    await again();
    const r = await p.evaluate(async () => { const x = await window.SBASSIST.ask("write an essay on the causes of the French Revolution", {screen: false}); return {answer: x.answer, pro: x.pro}; });
    ok(/Studyboard AI Pro/.test(r.answer) && r.pro && !r.pro.quiet && r.pro.kind === "long", "Ask says the same, short: " + r.answer);

    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
    console.log(`hard-question-pro.e2e.js: ${n} checks passed`);
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
