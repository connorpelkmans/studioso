// node tests/chat-no-qa-dump.e2e.js: an explanation question whose only matches in the student's material are flashcards and
// practice questions (src/js/98-truth.js knowledge). "How does the mitochondria produce energy" was answered with one short sentence
// and then the matches' own lines listed under it: "- What molecule does the organelle in cells create for energy?", "- Q: What is
// the mitochondrion's role?", "- A: It generates the fuel for internal work.", and the web was never tried for a real explanation.
// Now no question-and-answer lines are listed, the explanation is looked up, and a reply that lists them back isn't kept.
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
const WIKI = "Mitochondria produce energy through cellular respiration. In the Krebs cycle and the electron transport chain, they break down glucose using oxygen and make ATP, the molecule that powers the cell's work.";
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"});
    const wiki = [];
    await ctx.route(/en\.wikipedia\.org\/w\/api\.php/, r => { const u = new URL(r.request().url()); wiki.push(u.searchParams.get("srsearch") || u.searchParams.get("titles"));
      const body = u.searchParams.get("list") === "search" ? {query: {search: [{title: "Mitochondrion"}]}} : {query: {pages: [{title: "Mitochondrion", extract: WIKI}]}};
      r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(body)}); });
    await ctx.route(/api\.openalex\.org|wiktionary\.org/, r => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: "{}"}));
    await ctx.addInitScript(() => { window.__SB_TEST = true; window.__SB_WEB_TEST = true; window.__SB_DEVICE_AI_TEST = true;
      // the on-device model (Chrome's stands in for Apple Intelligence): answers with window.__answer(system, text)
      window.__calls = [];
      window.LanguageModel = {availability: async () => "available", create: async c => { const sys = ((c && c.initialPrompts) || [])[0] ? c.initialPrompts[0].content : "";
        const s = {contextWindow: 9000, contextUsage: 100, destroy(){}, clone: async () => s,
          prompt: async input => { const text = input.map(m => m.content.map(x => x.value).join("\n")).join("\n"); window.__calls.push({sys, text}); return JSON.stringify(window.__answer(sys, text)); },
          promptStreaming: input => { const p = s.prompt(input); return {async *[Symbol.asyncIterator](){ yield await p; }}; }};
        return s; }}; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBTRUTH && window.SBSEARCH && window.__sbDevAI, null, {timeout: 30000}); await p.waitForTimeout(500);
    // what the search finds: two practice questions and a flashcard (worded as in the chat)
    const run = (modelLists) => p.evaluate(async ([WIKI, modelLists]) => {
      const rows = [
        {doc: {type: "question", id: "q1", title: "What molecule does the organelle in cells create for energy?"}, text: "What molecule does the organelle in cells create for energy?\nThis organelle produces the chemical that powers cellular work."},
        {doc: {type: "question", id: "q2", title: "How many cells make up"}, text: "Q: What is the mitochondrion's role?\nA: It generates the fuel for internal work."},
        {doc: {type: "card", id: "c1", title: "What is the mitochondrion's role?"}, text: "Q: What is the mitochondrion's role?\nA: They generate energy-rich compounds and breathable gas."}];
      window.SBSEARCH.retrieve = async () => ({text: rows.map((r, i) => `[${i + 1}] ${r.doc.type}: ${r.doc.title}\n${r.text}`).join("\n\n"), rows, src: ["Practice question", "Practice question", "Flashcard"]});
      window.__calls = [];
      window.__answer = (sys, text) => {
        if (/plan a web look-?up/i.test(sys)) return {queries: ["mitochondria energy"], papers: false, define: ""};
        if (/FROM THE WEB/.test(text)) return {answer: WIKI + " This is how the cell gets usable energy from food.", found: true};
        if (modelLists) return {answer: "The mitochondrion generates the fuel for internal work.\n- What molecule does the organelle in cells create for energy?\n- Q: What is the mitochondrion's role?\n- A: It generates the fuel for internal work.", found: true};
        return {answer: "The mitochondrion generates the fuel for internal work.", found: true};
      };
      const r = await window.SBTRUTH.knowledge("How does the mitochondria produce energy", {});
      return {answer: r.answer, calls: window.__calls.length, web: window.__calls.some(c => /FROM THE WEB/.test(c.text))};
    }, [WIKI, modelLists]);

    let r = await run(false);
    const qaLine = a => /(^|\n)\s*(?:[-•*]\s*)?(?:Q|A)\s*:/.test(a) || (a.match(/(^|\n)\s*[-•*][^\n]*\?\s*(?=\n|$)/g) || []).length > 0;
    ok(!qaLine(r.answer), "no flashcard or practice-question lines are listed under the answer:\n" + r.answer);
    // (the web's explanation goes through the AI, or is shown word for word with where it's from: 98-truth.js framed)
    ok((r.web || /Wikipedia/.test(r.answer)) && /ATP/.test(r.answer), "a short answer from the cards and questions looks up the real explanation (the web), and uses it");

    r = await run(true);
    ok(!qaLine(r.answer), "a reply that lists the questions and answers back isn't kept:\n" + r.answer);
    ok(/ATP/.test(r.answer), "and the explanation is still given");

    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
    console.log(`chat-no-qa-dump.e2e.js: ${n} checks passed`);
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
