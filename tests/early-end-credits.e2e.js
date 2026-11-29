// node tests/early-end-credits.e2e.js: ending a study session early still shows the credits it earned (98-0study-credits.js):
// End Session part way through flashcards, Quit part way through a quiz (a credit for each right answer, no passing bonus), and a
// presentation practice run ended before its last slide (the slides finished on time).
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".png": "image/png", ".webp": "image/webp"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let fails = 0, n = 0; const ok = (c, m) => { n++; console.log((c ? "ok   " : "FAIL ") + m); if (!c) fails++; };
const today = new Date(), iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const at = k => { const d = new Date(today); d.setDate(d.getDate() - k); d.setHours(12, 0, 0, 0); return d.getTime(); };
// 100 cards reviewed (100 credits), a passed 10-question quiz at 8/10 (8 + 5 = 13), a perfect 5/5 (5 + 5 + 5 = 15), a failed 1/5 (1, its one right answer)
const cards = Array.from({length: 10}, (_, i) => ({id: "k" + i, front: "Q" + i, back: "A" + i, box: 2, due: iso(today), seen: 10}));
// tasks: an exam (40) and an assignment (12) on one day, a reading (6) on another, one not done (0), 12 small "Other" tasks on one day
// (only 8 count: 32), and a step of a broken-down task (3)
const tasks = [
  {id: "t1", title: "Bio Exam", type: "Exam", status: "done", doneAt: at(3), due: iso(today)},
  {id: "t2", title: "Lab report", type: "Assignment", status: "done", doneAt: at(3), due: iso(today)},
  {id: "t3", title: "Chapter 4", type: "Reading", status: "done", doneAt: at(2), due: iso(today)},
  {id: "t4", title: "Essay", type: "Assignment", status: "todo", due: iso(today)},
  {id: "t5", title: "Outline", type: "Other", status: "done", doneAt: at(5), breakdownOf: "t4", due: iso(today)}
].concat(Array.from({length: 12}, (_, i) => ({id: "o" + i, title: "Little thing " + i, type: "Other", status: "done", doneAt: at(1), due: iso(today)})));
const SEED = {v: 2, updated: 1, tasks, files: [], notes: [], events: [], courses: [],
  settings: {capacity: 15, focusDays: {[iso(new Date(at(2)))]: 50, [iso(new Date(at(1)))]: 30, [iso(new Date(at(6)))]: 300}, comp: {earned: {scarf: Date.UTC(2026, 9, 1), glasses: 1, crown: Date.UTC(2026, 10, 27, 8), phoenix: Date.UTC(2026, 9, 1)}, wear: {"plain-mochi": ["scarf", "crown"]}}},
  decks: [{id: "d1", name: "Cells", created: 1, cards, quizzes: [{score: 8, total: 10, at: 1}, {score: 5, total: 5, at: 2}, {score: 1, total: 5, at: 3}], aiQuizzes: []}]};

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = server.address().port, b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 1100, height: 900}, serviceWorkers: "block"});
    await ctx.addInitScript(s => { window.__SB_TEST = true; localStorage.setItem("studyboard:rewards-test", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
      localStorage.setItem("studyboard:whatsNew", JSON.stringify({v: "9.9.9"}));
      if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify(s)); }, SEED);
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${port}/index.html`);
    await p.waitForFunction(() => window.__sbSync && window.SBSC, null, {timeout: 30000});
    await p.waitForTimeout(3600); // the first quiet count
    await p.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    const screen = async () => { await p.waitForSelector(".scr-rw .scr-go", {timeout: 6000}).catch(() => null); return p.evaluate(() => { const o = document.querySelector(".scr-rw"); return o ? o.innerText.replace(/\s+/g, " ") : ""; }); };
    const closeScreen = async () => { await p.evaluate(() => { const b = document.querySelector(".scr-rw .scr-go"); if (b) b.click(); }); await p.waitForTimeout(700); };

    // 1. flashcards: rate 3 cards, then End Session
    await p.evaluate(() => { const S = window.__sbSync; S.ui.tab = "flashcards"; S.ui.rvView = ""; S.render(); });
    await p.click('[data-act="fc-review-start"]'); await p.waitForSelector(".flip");
    for (let k = 0; k < 3; k++) { if (!(await p.$(".rate-btn"))) await p.click('[data-act="fc-flip"]'); await p.click(".rate-btn.good"); await p.waitForTimeout(80); }
    await p.click('#view [data-act="fc-exit"]');
    const t1 = await screen();
    ok(/3 flashcards/.test(t1) && /credit/i.test(t1), "End Session part way shows the credits for the cards rated: " + t1.slice(0, 140));
    await closeScreen();

    // 2. a quiz quit part way: 2 right of 3 answered, out of 5
    await p.evaluate(() => { const S = window.__sbSync; S.ui.fc = {mode: "aiquiz", deckId: "d1", quizId: "qzx", qs: [1, 2, 3, 4, 5].map(i => ({id: "q" + i, type: "single", stem: "Q" + i, options: ["a", "b"], correct: [0]})), ans: [{correct: true}, {correct: false}, {correct: true}], i: 3}; });
    const before = await p.evaluate(() => SBSC.totals().by.quiz);
    await p.evaluate(() => { const x = document.createElement("button"); x.dataset.act = "fc-exit"; document.body.appendChild(x); x.click(); x.remove(); });
    await p.waitForSelector("dialog[open] [data-submit]");
    ok(/keep a credit for each right answer/.test(await p.locator("dialog[open]").textContent()), "Quit This Quiz? says the right answers still earn");
    await p.click("dialog[open] [data-submit]");
    const t2 = await screen();
    ok(/Quiz Ended Early/i.test(t2) && /3 of 5 questions answered/.test(t2) && /2 of 3 answers right/.test(t2) && !/For passing/.test(t2), "the quiz's screen: a credit per right answer, no passing bonus: " + t2.slice(0, 160));
    ok(await p.evaluate(() => SBSC.totals().by.quiz) - before === 2, "and those 2 credits are counted");
    await closeScreen();

    // 3. a presentation practice run ended on slide 3: slides 1 (on time) and 2 (far over) were finished
    const before3 = await p.evaluate(() => SBSC.totals().earned);
    await p.evaluate(() => { window.__sbFire("pr-early", {id: "p1", name: "Bio Talk"}, {id: "r1", times: [30000, 90000, 5000, 0], budgets: [30000, 30000, 30000, 30000], seg: [[0, 0, 30000], [1, 30000, 120000], [2, 120000, 125000]], early: true}); });
    const t3 = await screen();
    ok(/Practice Ended Early/i.test(t3) && /2 slides, 1 on time/.test(t3), "a presentation ended early shows the slides finished on time: " + t3.slice(0, 160));
    ok(await p.evaluate(() => SBSC.totals().earned) > before3, "and they're counted");
    await closeScreen();

    ok(!errs.length, "no page errors: " + errs.join(" | "));
  } finally { await b.close(); server.close(); }
  console.log(fails ? `early-end-credits: ${fails} of ${n} checks FAILED` : `early-end-credits: ${n} of ${n} checks passed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
