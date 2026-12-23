// node tests/ai-truth.e2e.js: the on-device AI's Ask doesn't make things up and handles several things at once (src/js/98-truth.js,
// 98-assist.js, 01-ai-device.js). Chrome's model and Wikipedia are stood in for.
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp", ".wasm": "application/wasm"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
// Chrome's model answers with window.__replies (in order, the last repeats) and logs what it was asked
function fake(){
  window.__asked = []; window.__replies = [];
  window.LanguageModel = {availability: async () => "available", create: async c => { const sys = ((c && c.initialPrompts) || [])[0] ? c.initialPrompts[0].content : "";
    const s = {contextWindow: 9000, contextUsage: 100, destroy(){}, clone: async () => s,
      prompt: async (input) => { const text = input.map(m => m.content.map(x => x.value).join("\n")).join("\n"); window.__asked.push({sys, text}); if (/plan a web look-up/.test(sys)) return JSON.stringify({queries: ["osmosis", "water transport plants"], papers: /study|research/.test(text), define: ""}); const r = window.__replies.length > 1 ? window.__replies.shift() : window.__replies[0]; if (r && r.__wiki) return JSON.stringify({answer: /Osmosis is the spontaneous/.test(text) ? "According to Wikipedia, osmosis is the net movement of water through a selectively permeable membrane." : "No source.", show: [], changes: [], newTasks: []}); return JSON.stringify(r); }};
    return s; }};
}
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port, b = await chromium.launch({executablePath});
  const ctx = await b.newContext({viewport: {width: 1100, height: 850}, serviceWorkers: "block"}), wiki = [];
  await ctx.route(/en\.wikipedia\.org\/w\/api\.php/, r => { const u = new URL(r.request().url()); wiki.push(u.searchParams.get("srsearch") || u.searchParams.get("titles"));
    const body = u.searchParams.get("list") === "search" ? {query: {search: [{title: "Osmosis"}]}} : {query: {pages: [{title: "Osmosis", extract: "Osmosis is the spontaneous net movement of water molecules through a selectively permeable membrane from a region of high water potential to a region of low water potential. It was described by Jean-Antoine Nollet in 1748."}]}};
    r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify(body)}); });
  const oa = [];
  await ctx.route(/api\.openalex\.org\/works/, r => { oa.push(new URL(r.request().url()).searchParams.get("search"));
    r.fulfill({status: 200, contentType: "application/json", headers: {"access-control-allow-origin": "*"}, body: JSON.stringify({results: [{id: "https://openalex.org/W1", title: "Aquaporins speed water transport in plant roots", publication_year: 2019,
      abstract_inverted_index: {"Aquaporins": [0], "are": [1], "membrane": [2], "channels": [3], "that": [4], "speed": [5], "osmosis": [6], "in": [7, 20], "root": [8], "cells,": [9], "raising": [10], "water": [11], "uptake": [12], "by": [13], "about": [14], "40": [15], "percent": [16], "under": [17], "drought": [18], "conditions": [19], "our": [21], "trials.": [22]},
      open_access: {oa_url: "https://example.org/aquaporins"}, cited_by_count: 120}]})}); });
  await ctx.addInitScript(([f, T]) => { window.__SB_TEST = true; window.__SB_DEVICE_AI_TEST = true; window.__SB_WEB_TEST = true; (0, eval)(`(${f})`)();
    localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:whatsNew", JSON.stringify({v: "9.9.9"}));
    // (the local date, like the app's own "today": the UTC date is tomorrow's in the evening west of Greenwich)
    const d = n => { const x = new Date(); x.setDate(x.getDate() + n); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };
    localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, files: [], notes: [{id: "n1", text: "Diffusion lab\nDye spreads from high to low concentration until even.", x: 10, y: 10}], events: [], decks: [], settings: {}, courses: [{id: "c1", name: "Biology", code: "BIO 110", color: "#3B6FE0"}],
      tasks: [{id: "t1", title: "Bio Lab Report", due: d(1), status: "todo", type: "Lab", courseId: "c1"}, {id: "t2", title: "History Essay", due: d(4), status: "todo", type: "Assignment"}, {id: "t3", title: "Chem Problem Set", due: d(-2), status: "todo", type: "Assignment"}]})); }, [fake.toString()]);
  const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.goto(`http://127.0.0.1:${port}/index.html`); await p.waitForFunction(() => window.SBASSIST && window.SBTRUTH && window.__sbDevAI, null, {timeout: 30000}); await p.waitForTimeout(500);
  const ask = (q, replies) => p.evaluate(async ([q, r]) => { window.__replies = r; window.__asked = []; const x = await window.SBASSIST.ask(q); return {answer: x.answer, changes: (x.changes || []).map(c => c.t.kind + ":" + (c.t.task ? c.t.task.title : c.field)), timer: x.timer || 0, asked: window.__asked.length, sources: x.sources || null, prompts: window.__asked.map(a => a.text)}; }, [q, replies]);
  const NONE = [{answer: "should not be used", show: [], changes: [], newTasks: []}];

  // 1. planner facts come from the app, exactly, and the model isn't asked
  let r = await ask("what's due tomorrow?", NONE);
  ok(/1 task due tomorrow/.test(r.answer) && /Bio Lab Report/.test(r.answer) && r.asked === 0, "what's due tomorrow: from the app, exact, no model: " + r.answer.replace(/\n/g, " "));
  r = await ask("anything overdue?", NONE);
  ok(/Chem Problem Set/.test(r.answer) && /overdue/.test(r.answer) && r.asked === 0, "what's overdue: " + r.answer.replace(/\n/g, " "));
  r = await ask("when is my history essay due?", NONE);
  ok(/History Essay/.test(r.answer) && r.asked === 0, "when one task is due: " + r.answer);
  // 2. a made-up specific is caught: asked again strictly, then replaced if it's still made up
  r = await ask("is my bio course hard?", [{answer: "Dr. Patel teaches it in Room 210.", show: [], changes: [], newTasks: []}, {answer: "Professor Nguyen in Hall 9.", show: [], changes: [], newTasks: []}]);
  ok(r.asked === 2 && /couldn't find that in your Studyboard/.test(r.answer), "an answer with names and numbers that aren't anywhere is retried, then replaced: " + r.answer);
  r = await ask("is my bio course hard?", [{answer: "Dr. Patel teaches it in Room 210.", show: [], changes: [], newTasks: []}, {answer: "Your Biology course doesn't list an instructor yet.", show: [], changes: [], newTasks: []}]);
  ok(r.asked === 2 && /doesn't list an instructor/.test(r.answer), "and a corrected answer is kept: " + r.answer);
  // 3. several things at once
  r = await ask("add bio quiz on friday and then start a 15 minute focus timer", [{answer: "Here it is to check.", show: [], changes: [], newTasks: [{title: "Bio quiz", type: "Quiz", due: "2030-01-04"}]}, {answer: "Starting!", show: [], changes: [], newTasks: [], focusMinutes: 15}]);
  ok((r.changes.some(c => /newtask:Bio quiz/i.test(c)) || await p.evaluate(() => Object.values(window.__sbSync.state.tasks).some(t => /bio quiz/i.test(t.title)))) && r.timer === 15, "two things in one request: the task is proposed and the timer runs: " + JSON.stringify({changes: r.changes, timer: r.timer}));
  // 4. a general question: Wikipedia is looked up and given as a source; the answer says where it's from
  r = await ask("what is osmosis?", [{__wiki: true}]);
  ok(wiki.length >= 2 && r.prompts.some(t => /FROM THE WEB/.test(t) && /Osmosis is the spontaneous/.test(t)), "a general question: Wikipedia is searched with the question, the passages go to the model: " + wiki.join(", "));
  r = await ask("what does research say about how plants take up water?", [{__wiki: true}]);
  ok(oa.length >= 1 && r.prompts.some(t => /Research paper: Aquaporins speed water transport in plant roots \(2019\)/.test(t) && /about 40 percent/.test(t)), "a research question also searches scholarly papers (OpenAlex) and gives their findings as sources: " + oa.join(", "));
  ok(/osmosis/i.test(r.answer) && !/according to|wikipedia|from the web|your notes/i.test(r.answer) && r.sources && r.sources[0].url === "https://en.wikipedia.org/wiki/Osmosis", "the answer comes from it, with the link listed under it, not named in the answer: " + r.answer);
  // 5. an on-device request that wants the web: the model writes a query, Wikipedia is searched, the result is a source
  const w = await p.evaluate(async () => { window.__asked = []; window.__replies = [{query: "osmosis definition"}, {answer: "ok"}]; const x = await window.__sbDevAI.call({system: "Answer the question.", parts: [{text: "What is osmosis?"}], schema: {type: "OBJECT", properties: {answer: {type: "STRING"}}}, search: true}); return {data: x.data, prompts: window.__asked.map(a => a.text)}; });
  ok(w.prompts.length === 2 && /WEB SOURCES/.test(w.prompts[1]) && /Osmosis is the spontaneous/.test(w.prompts[1]), "a web request on the device: a query first, then the answer from what Wikipedia found");
  // 6. the Companion tab's chat: the same rules
  await p.evaluate(() => SBCOMPTAB.open()); await p.waitForSelector("#cptIn");
  // (the answers are counted before sending: an answer from the app comes at once, and counted after the click it was already there,
  //  so the wait was for one more answer than would come and ran out every time, 20 seconds a message)
  const chat = async (q, replies) => { const had = await p.evaluate(r => { window.__replies = r; window.__asked = []; return document.querySelectorAll(".cpt-a:not(.cpt-wait)").length; }, replies); await p.fill("#cptIn", q); await p.click("#cptGo");
    await p.waitForFunction(n => document.querySelectorAll(".cpt-a:not(.cpt-wait)").length > n && !document.querySelector(".cpt-a.cpt-wait"), had, {timeout: 20000}).catch(() => {});
    await p.waitForTimeout(300); return p.evaluate(() => ({last: [...document.querySelectorAll(".cpt-a")].pop() ? [...document.querySelectorAll(".cpt-a")].pop().innerText : "", asked: window.__asked.map(a => ({sys: a.sys.slice(0, 80), text: a.text}))})); };
  let c = await chat("what's due tomorrow?", NONE);
  ok(/Bio Lab Report/.test(c.last) && c.asked.length === 0, "Companion tab: what's due, from the app, no model: " + c.last.replace(/\n/g, " ").slice(0, 120));
  c = await chat("explain osmosis", [{__wiki: true}]);
  ok(c.asked.length >= 1 && c.asked.length <= 2 && /Osmosis is the spontaneous/.test(c.asked[0].text) && /THE STUDENT ASKS: explain osmosis/.test(c.asked[0].text), "a general question in the chat: Wikipedia as the source, and a fuller try only if the first answer is too thin: " + c.asked.length + " call(s)");
  // making things from the Companion tab: done by the app, not just talked about
  c = await chat("add homework 3 due friday at 2pm", NONE);
  ok(c.asked.length === 0 && /Added Homework 3/.test(c.last) && /undo/.test(c.last), "add a task: added at once from the words (say undo to take it back), no model: " + c.last.replace(/\n/g, " ").slice(0, 160));
  await p.waitForTimeout(300);
  ok(await p.evaluate(() => Object.values(window.__sbState ? window.__sbState.tasks : JSON.parse(localStorage.getItem("coursework:v2")).tasks || {}).some(t => /Homework 3/.test(t.title))) && /Added/.test(await p.evaluate(() => [...document.querySelectorAll(".cpt-a")].pop().innerText)), "and Add Task adds it right there, no detour");
  c = await chat("start a 5 minute focus timer", NONE);
  ok(c.asked.length === 0 && /5-minute focus timer is running/.test(c.last) && (await p.evaluate(() => JSON.parse(localStorage.getItem("studioso:pomo") || "{}").running)), "start a timer: it runs, no model");
  await p.evaluate(() => { const S = window.__sbSync; if (S && S.state) { S.state.notes = S.state.notes || {}; } });
  c = await chat("make flashcards on the bio lab report", NONE);
  // (asked for in so many words, the cards are made at once; when the AI gives nothing usable, the button with the material is offered)
  ok(/Make Flashcards|Made \d+ flashcards?/.test(c.last), "make flashcards: made at once, or the Make Flashcards button with material gathered from their stuff: " + c.last.replace(/\n/g, " ").slice(0, 160));
  c = await chat("save a note: lab partners are Sam and Priya", NONE);
  ok(c.asked.length === 0 && /put the note on/.test(c.last), "save a note: made at once: " + c.last.slice(0, 100));
  c = await chat("create a note in my board, put text Hi! in it", NONE);
  ok(c.asked.length === 0 && await p.evaluate(() => Object.values(JSON.parse(localStorage.getItem("coursework:v2")).notes || {}).some(n => String(n.text).trim() === "Hi!")), "a note with the words they gave (\"Hi!\"), not the last reply");
  // concept maps from the chat: built at once from the sentences, no model
  c = await chat("Create me a photosynthesis concept map, where the main idea is connected to sunlight, water, and dirt ideas", NONE);
  const mp = await p.evaluate(() => { const cs = JSON.parse(localStorage.getItem("coursework:v2")).courses; const g = (Array.isArray(cs) ? cs : Object.values(cs)).find(x => x.id === "general"); const m = g && g.maps && g.maps[g.maps.length - 1]; return m ? {name: m.name, add: (m.add || []).map(a => a.label || a.name || a.text)} : null; });
  ok(c.asked.length === 0 && mp && /Photosynthesis/.test(mp.name) && /Open Map/.test(c.last), "a concept map asked for in the chat is made, with an Open Map button: " + JSON.stringify(mp) + " | " + c.last.slice(0, 100));
  c = await chat("I want a map with photosynthesis in center, connected to three ideas, sunlight, water, and soil", [{answer: "What colors would you like?", followUps: ["What colors would you like to use?"], sources: []}]);
  ok(c.asked.length === 0 && /Open Map/.test(c.last), "the dialog's wording works in the chat too");
  c = await chat("tell me about concept maps for photosynthesis", [{answer: "A concept map links ideas.", followUps: ["What colors would you like to use for each element?", "Explain the light reactions"], sources: []}]);
  const chips = await p.evaluate(() => [...document.querySelectorAll(".cpt-chips.fu .chip")].map(x => x.innerText));
  ok(!chips.some(x => /would you like/i.test(x)), "follow-up chips are things to ask, never questions for the student: " + JSON.stringify(chips));
  c = await chat("make me a concept map of the water cycle with evaporation, condensation and precipitation, please", NONE);
  ok(/Open Map/.test(c.last), "a map with a list after with");
  c = await chat("make a concept map of cell parts", [{answer: "Sure, what should be on it?", followUps: [], sources: []}]);
  c = await chat("do it then", [{center: "Cell Parts", concepts: [{name: "Nucleus"}, {name: "Mitochondria"}], links: [{from: "Cell Parts", to: "Nucleus"}, {from: "Cell Parts", to: "Mitochondria"}]}]);
  ok(/Open Map/.test(c.last), "\"do it\" after a map request makes it: " + c.last.slice(0, 90));
  c = await chat("find my notes on diffusion", NONE);
  // (asked to find them, it then goes to Notes and picks the first out; the answer stays in the chat)
  await p.waitForFunction(() => window.__sbSync.ui.tab === "notes", null, {timeout: 5000}).catch(() => {});
  const fd = await p.evaluate(() => { const cs = JSON.parse(localStorage.getItem("studyboard:comp:chats") || "[]"), m = cs[0] && cs[0].msgs.slice(-1)[0]; return {tab: window.__sbSync.ui.tab, last: m && m.a ? m.a.answer : ""}; });
  ok(c.asked.length === 0 && /diffusion/i.test(fd.last) && /Dye spreads/.test(fd.last), "find my notes on a topic: the notes themselves, no model: " + fd.last.replace(/\n/g, " ").slice(0, 120));
  ok(fd.tab === "notes", "and it goes to Notes to show them");
  await p.evaluate(() => SBCOMPTAB.open()); await p.waitForSelector("#cptIn");
  r = await ask("which notes talk about mitochondria?", NONE);
  ok(r.asked === 0 && /couldn't find a note about mitochondria/.test(r.answer), "and says so plainly when there's none: " + r.answer);
  c = await chat("Start a new 5 min timer, I'm working on my bio lab report", NONE);
  ok(/for Bio Lab Report/.test(c.last) && (await p.evaluate(() => JSON.parse(localStorage.getItem("studioso:pomo") || "{}").taskId)) === "t1", "a timer for the task named is linked to that task: " + c.last.slice(0, 90));
  c = await chat("who wrote my bio syllabus?", [{answer: "Professor Hensley wrote it in 2019.", followUps: [], sources: []}, {answer: "Professor Hensley wrote it in 2019.", followUps: [], sources: []}]);
  ok(/couldn't find a (reliable|clear) answer/.test(c.last) && !/Hensley/.test(c.last), "Companion tab: a made-up name and year are caught: " + c.last.slice(0, 120));
  ok(!errs.length, "no page errors: " + errs.join(" | "));
  await b.close(); server.close();
  console.log(`\nai-truth.e2e: ${n - fails}/${n} passed`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
