// node tests/planner-phrasings.e2e.js: a batch of the ways students really ask about their planner (tests/fixtures/planner-phrasings.js),
// answered by the app's own code (src/js/98-truth.js facts, 98-facts.js), never left to the AI. Each bug in the chat had been one
// phrasing the code didn't catch ("what classes do i have today" listed what was due; "what was my mark on lab 4" gave Lab 5;
// "what's due friday" on a Friday said nothing was due), so the whole batch is checked, the answers that went wrong are checked
// for what they say, subject questions ("what is a midterm", "what events led to the french revolution") are never taken for
// planner ones, and a sample goes through the chat itself with a model that would answer wrongly.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http"), assert = require("assert");
const {seed, asked, subject} = require("./fixtures/planner-phrasings");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"});
    await ctx.route(/wikipedia\.org|api\.openalex\.org|wiktionary\.org/, r => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: "{}"}));
    await ctx.addInitScript(s => { window.__SB_TEST = true; window.__SB_DEVICE_AI_TEST = true; window.__calls = 0;
      // the model on the device answers everything wrongly: an answer from it would show
      window.LanguageModel = {availability: async () => "available", create: async () => { const m = {contextWindow: 9000, contextUsage: 100, destroy(){}, clone: async () => m,
        prompt: async () => { window.__calls++; return JSON.stringify({answer: "MODEL ANSWER", found: true, followUps: [], actions: [], intent: "none"}); },
        promptStreaming: x => { const p = m.prompt(x); return {async *[Symbol.asyncIterator](){ yield await p; }}; }}; return m; }};
      localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("coursework:v2", JSON.stringify(s)); }, seed());
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBTRUTH && window.__sbSync && window.SBCOMPTAB && window.__sbDevAI, null, {timeout: 30000}); await p.waitForTimeout(500);
    const facts = qs => p.evaluate(qs => qs.map(q => { try { const r = window.SBTRUTH.facts(q); return r ? r.answer : null; } catch (e) { return "ERROR " + e.message; } }), qs);

    // the whole batch: every one answered by the app
    const all = await facts(asked), miss = asked.filter((q, i) => all[i] == null), err = asked.filter((q, i) => /^ERROR/.test(all[i] || ""));
    ok(!err.length, "no planner answer throws" + (err.length ? ": " + err.join(" | ") : ""));
    ok(!miss.length, `all ${asked.length} planner phrasings are answered by the app, none left to the AI` + (miss.length ? ":\n  " + miss.join("\n  ") : ""));
    // subject questions are never taken for planner ones
    const sub = await facts(subject), caught = subject.filter((q, i) => sub[i] != null);
    ok(!caught.length, `none of ${subject.length} subject questions is answered from the planner` + (caught.length ? ":\n  " + caught.map((q, i) => q + " -> " + String(sub[subject.indexOf(q)]).slice(0, 80)).join("\n  ") : ""));

    // what they say, for the ones that went wrong
    const A = async q => (await facts([q]))[0] || "";
    const today = await p.evaluate(() => { const x = new Date(); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; }), dow = new Date(today + "T12:00:00").getDay(), WDN = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][dow];
    let a = await A("what classes do i have today");
    ok(!/Problem Set|Reading|Lab 5|due/i.test(a) && /class(es)? today/.test(a), "\"what classes do i have today\" is the day's classes, not what's due: " + a.split("\n")[0]);
    a = await A("do i have class tomorrow");
    ok(!/Chapter 12 Reading|due/i.test(a) && /class(es)? tomorrow/.test(a), "\"do i have class tomorrow\": classes: " + a.split("\n")[0]);
    a = await A(`what's due ${WDN}`);
    ok(/Problem Set 7/.test(a), `"what's due ${WDN}" asked on a ${WDN} is today, and says what's due today: ` + a.split("\n")[0]);
    a = await A("what was my mark on lab 4");
    ok(/9\/10/.test(a) && /Lab 4/.test(a) && !/Lab 5/.test(a), "\"what was my mark on lab 4\" is Lab 4 (never Lab 5): " + a);
    a = await A("how did i do on quiz 1");
    ok(/17\/20/.test(a) && /Quiz 1/.test(a), "\"how did i do on quiz 1\" is Quiz 1, not Quiz 2: " + a);
    a = await A("when are office hours for bio");
    ok(/office hours/i.test(a) && /Office 5/.test(a) && !/Room 214/.test(a), "\"when are office hours for bio\": the office hours, not the lectures: " + a);
    a = await A("what room is english in");
    ok(/Humanities 310/.test(a), "\"what room is english in\": " + a);
    a = await A("when is lab 5 due");
    ok(/Lab 5: Special Senses/.test(a) && /2 days from now|Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday/.test(a), "\"when is lab 5 due\": " + a);
    a = await A("how long do i have until the essay is due");
    ok(/Argumentative Essay Draft/.test(a) && /6 days from now/.test(a), "\"how long until the essay is due\": days until it: " + a);
    a = await A("is the psych journal due this week");
    ok(/^Yes: Psych Journal 4/.test(a), "\"is the psych journal due this week\": yes or no about it: " + a);
    a = await A("what exams do i have coming up");
    ok(/A&P Midterm 2/.test(a) && /Calc Final Exam/.test(a), "\"what exams do i have coming up\" includes ones more than a week out: " + a.split("\n")[0]);
    a = await A("any exams this week");
    ok(/^No exams/.test(a) && /A&P Midterm 2/.test(a), "\"any exams this week\": none this week, and when the next one is: " + a);
    a = await A("when are my finals");
    ok(/Calc Final Exam/.test(a) && !/Midterm/.test(a), "\"when are my finals\": finals, not the midterm: " + a);
    a = await A("do i have a quiz this week");
    ok(!/quizze\b/.test(a), "no \"1 quizze\": " + a.split("\n")[0]);
    a = await A("what decks do i have");
    ok(/2 decks/.test(a) && /Cranial Nerves/.test(a), "\"what decks do i have\": " + a.split("\n")[0]);
    a = await A("what events do i have this week");
    ok(/Bio Study Group/.test(a) && !/Problem Set/.test(a), "\"what events do i have this week\": events, not tasks: " + a.split("\n")[0]);
    a = await A("when do i work next");
    ok(/Bookstore Shift/.test(a), "\"when do i work next\": the next shift: " + a);
    a = await A("when is my next appointment");
    ok(/Dentist Appointment/.test(a), "\"when is my next appointment\": " + a);
    a = await A("did i finish problem set 6");
    ok(/^Yes, Problem Set 6 is marked done/.test(a), "\"did i finish problem set 6\": " + a);
    a = await A("what essays do i have due");
    ok(/Argumentative Essay Draft/.test(a) && !/Problem Set/.test(a), "\"what essays do i have due\": only essays: " + a);
    a = await A("any labs due this week");
    ok(!/lab coat/i.test(a), "\"any labs due this week\" isn't \"Buy lab coat\": " + a.split("\n")[0]);
    a = await A("what do i need to get an a in psych");
    ok(/PSYC 1010/.test(a) && /weights/.test(a), "\"what do i need to get an a in psych\": the grade, and that the weights are needed to work it out: " + a);
    a = await A("what's my class schedule");
    ok(/BIOL 1200 lecture/.test(a) && /PSYC 1010 lecture/.test(a) && /ENGL 1101/.test(a), "\"what's my class schedule\": every course's class times");
    a = await A("what did i miss");
    ok(/Research Paper Outline/.test(a), "\"what did i miss\": what's overdue: " + a.split("\n")[0]);
    a = await A("what did i get on the a&p midterm");
    ok(/61/.test(a) && /Midterm 1/.test(a), "\"what did i get on the a&p midterm\": the marked one: " + a);

    // through the chat on the device: the app's answer, not the model's
    // the "how much is left" check-in chip (92-accuracy.js) can sit over the chat's Ask button: close it first
    await p.evaluate(() => { const x = document.querySelector("#accChip:not([hidden]) [data-act=acc-dismiss]"); if (x) x.click(); });
    await p.evaluate(() => SBCOMPTAB.open()); await p.waitForSelector("#cptIn");
    const last = () => p.evaluate(() => { try { const u = window.__sbApp.ui.cpt, c = SBCOMPTAB.chats().find(x => x.id === u.id), m = c && c.msgs[c.msgs.length - 1]; return m ? JSON.stringify([c.msgs.length, m.q, m.at, m.a && m.a.answer, m.err]) : ""; } catch (e) { return ""; } });
    const chat = async q => { const n0 = await last(); await p.fill("#cptIn", q); await p.click("#cptGo");
      await p.waitForFunction(n => (() => { try { const u = window.__sbApp.ui.cpt, c = SBCOMPTAB.chats().find(x => x.id === u.id), m = c && c.msgs[c.msgs.length - 1]; return m ? JSON.stringify([c.msgs.length, m.q, m.at, m.a && m.a.answer, m.err]) : ""; } catch (e) { return ""; } })() !== n && !window.__sbApp.ui.cpt.busy && !document.querySelector("#cptGo").disabled, n0, {timeout: 30000});
      return p.evaluate(() => { const u = window.__sbApp.ui.cpt, c = SBCOMPTAB.chats().find(x => x.id === u.id), m = c.msgs[c.msgs.length - 1]; return m.a ? m.a.answer : m.err; }); };
    // (the facts that must be in it: some go through the chat's own exact steps, like its flashcard step, worded their own way)
    for (const [q, want] of [["what classes do i have today", /class(es)? today/], ["what room is english in", /Humanities 310/], ["when is lab 5 due", /Lab 5: Special Senses/], ["what was my mark on lab 4", /9\/10/],
      ["when are office hours for bio", /Office 5/], ["what exams do i have coming up", /Calc Final Exam/], ["when do i work next", /Bookstore Shift/], ["what decks do i have", /Cranial Nerves/],
      ["did i finish problem set 6", /^Yes/], ["when am i free this weekend", /^Free this weekend|don't have an hour free/]]) {
      const got = await chat(q);
      ok(!/MODEL ANSWER/.test(got) && want.test(got), `chat: "${q}" gets the app's answer, not the model's: ${String(got).split("\n")[0]}`);
    }
    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
    console.log(`planner-phrasings.e2e.js: ${n} checks passed`);
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
