// node tests/concept-source.e2e.js: a concept question on Studyboard AI Free ("how does osmosis work", "explain dialysis") is answered
// with its source, word for word: the part of the student's own notes that covers it, or Wikipedia's passage, after one line from the
// model leading into it (src/js/98-truth.js framed). The small model's own explanation drifted from the material; the material's own
// wording is what the student is tested on. A lead-in that adds a fact the passage doesn't have is dropped for a plain one.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http"), assert = require("assert");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp", ".wasm": "application/wasm"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const OSMO = "Osmosis is the movement of water across a semipermeable membrane from an area of low solute concentration to an area of high solute concentration.\nWater keeps moving until both sides are balanced, so a cell in salty water shrinks and a cell in pure water swells.";
const NOTE = `Cell Transport\nDiffusion: particles spread from high to low concentration.\n\nOsmosis\n${OSMO}\nQ: What is osmosis?\nA: Water moving across a membrane.`;
const DIAL = "Dialysis is the process of removing excess water, solutes, and toxins from the blood in people whose kidneys can no longer perform these functions naturally. In hemodialysis, blood is pumped through a filter called a dialyzer, where waste crosses a membrane into a cleansing fluid before the blood returns to the body.";
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"}), wiki = [];
    await ctx.route(/en\.wikipedia\.org\/w\/api\.php/, r => { const u = new URL(r.request().url()); wiki.push(u.searchParams.get("srsearch") || u.searchParams.get("titles"));
      const body = u.searchParams.get("list") === "search" ? {query: {search: [{title: "Dialysis"}]}} : {query: {pages: [{title: "Dialysis", extract: DIAL}]}};
      r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(body)}); });
    await ctx.route(/api\.openalex\.org|wiktionary\.org/, r => r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: "{}"}));
    await ctx.addInitScript(([note]) => { window.__SB_TEST = true; window.__SB_DEVICE_AI_TEST = true; window.__SB_WEB_TEST = true; window.__asked = []; window.__lead = "";
      // the model on the device: a lead-in line when asked for one, anything else gets an explanation in its own words
      window.LanguageModel = {availability: async () => "available", create: async c => { const sys = ((c && c.initialPrompts) || [])[0] ? c.initialPrompts[0].content : "";
        const m = {contextWindow: 9000, contextUsage: 100, destroy(){}, clone: async () => m,
          prompt: async input => { const text = input.map(x => x.content.map(y => y.value).join("\n")).join("\n"); window.__asked.push({sys, text});
            if (/leads into the passage/.test(sys + text)) return JSON.stringify({lead: window.__lead});
            return JSON.stringify({answer: "MODEL OWN WORDS: water just kind of moves around between cells for various reasons.", found: true, sure: true, followUps: [], actions: [], intent: "none"}); },
          promptStreaming: x => { const p = m.prompt(x); return {async *[Symbol.asyncIterator](){ yield await p; }}; }}; return m; }};
      localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:whatsNew", JSON.stringify({v: "9.9.9"}));
      localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, files: [], notes: [{id: "n1", text: note, x: 10, y: 10}], events: [], decks: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIO 110"}], tasks: []})); }, [NOTE]);
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBTRUTH && window.SBCOMPTAB && window.__sbDevAI, null, {timeout: 30000}); await p.waitForTimeout(500);
    const K = (q, lead) => p.evaluate(async ([q, lead]) => { window.__lead = lead; window.__asked = []; const k = await window.SBTRUTH.knowledge(q); return Object.assign({}, k, {asked: window.__asked.map(a => a.text)}); }, [q, lead]);

    // 1. from their notes: the lead-in, then the note's own lines, word for word
    let r = await K("how does osmosis work", "Water crosses the membrane toward the side with more solute until both sides balance.");
    ok(r.framed && r.fromNotes, "\"how does osmosis work\" with notes on it: answered with the note itself");
    ok(r.answer.startsWith("Water crosses the membrane toward the side with more solute until both sides balance. From your notes on Cell Transport:"), "one line from the model leads in, and says which note: " + r.answer.split("\n")[0]);
    ok(r.answer.includes(OSMO), "the note's passage is shown word for word");
    ok(!/Q: What is osmosis|A: Water moving|Diffusion: particles/.test(r.answer) && !/MODEL OWN WORDS/.test(r.answer), "only the passage on it: no flashcard lines, no other topic, no explanation in the model's words");
    ok(r.asked.length === 1 && r.asked[0].includes(OSMO), "one model call, for the lead-in, given the passage: " + r.asked.length);
    ok(r.notesSrc[0] === "Cell Transport", "the note is listed as the source");
    // 2. a lead-in with a fact that isn't in the passage is dropped for a plain one
    r = await K("explain osmosis", "Osmosis was first described by Jean-Antoine Nollet in 1748.");
    ok(r.answer.startsWith("Here's what your notes on Cell Transport say:") && r.answer.includes(OSMO) && !/1748|Nollet/.test(r.answer), "a lead-in adding a date or name the passage doesn't have is dropped: " + r.answer.split("\n")[0]);
    r = await K("why does osmosis happen", "");
    ok(r.answer.startsWith("Here's what your notes on Cell Transport say:") && r.answer.includes(OSMO), "no lead-in from the model: the plain one, and the passage still shows");
    // 3. not in their notes: Wikipedia's passage, word for word, with its link
    r = await K("how does dialysis work", "Dialysis filters waste and extra water out of the blood when the kidneys can't.");
    ok(r.framed && !r.fromNotes && r.answer.includes(DIAL), "\"how does dialysis work\", not in the notes: Wikipedia's passage, word for word");
    ok(/^Dialysis filters waste and extra water out of the blood when the kidneys can't\. From Wikipedia, Dialysis:/.test(r.answer), "led into by one line, saying it's Wikipedia: " + r.answer.split("\n")[0]);
    ok(r.sources.length === 1 && r.sources[0].url === "https://en.wikipedia.org/wiki/Dialysis", "the article is linked under it");
    // 4. what isn't a concept question keeps its answer: a definition, a comparison, asked simply, in detail
    for (const q of ["what is osmosis", "explain osmosis like i'm 5", "what's the difference between osmosis and diffusion", "explain osmosis in detail"]) {
      r = await K(q, "LEAD");
      ok(!r.framed, `"${q}" is answered as before, not with the passage`);
    }

    // 5. through the chat
    await p.evaluate(() => SBCOMPTAB.open()); await p.waitForSelector("#cptIn");
    await p.evaluate(() => { window.__lead = "Water crosses the membrane toward the side with more solute until both sides balance."; });
    const n0 = await p.evaluate(() => document.querySelectorAll(".cpt-a").length);
    await p.fill("#cptIn", "how does osmosis work?"); await p.click("#cptGo");
    await p.waitForFunction(n => document.querySelectorAll(".cpt-a").length > n && !window.__sbApp.ui.cpt.busy, n0, {timeout: 30000});
    const shown = await p.evaluate(() => [...document.querySelectorAll(".cpt-a")].pop().innerText);
    ok(/Water crosses the membrane/.test(shown) && shown.replace(/\s+/g, " ").includes(OSMO.replace(/\s+/g, " ")) && !/MODEL OWN WORDS/.test(shown), "in the chat: the lead-in and the note's own words: " + shown.replace(/\n/g, " ").slice(0, 160));
    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
    console.log(`concept-source.e2e.js: ${n} checks passed`);
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
