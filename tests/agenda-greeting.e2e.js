// node tests/agenda-greeting.e2e.js: "Hi packy what's up?" is a hello, not a planner question (it got today's whole agenda), with the
// companion's name before or after "what's up"; "what's up today" and "what's on today" still get the day. The day's agenda is one
// line each under the day, what's due last, and a place already in the name isn't said twice (98-facts.js, 98-truth.js).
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
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch({executablePath});
  try {
    const ctx = await b.newContext({viewport: {width: 390, height: 844}, serviceWorkers: "block"});
    await ctx.addInitScript(() => { window.__SB_TEST = true; localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1");
      const x = new Date(), d = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`, wd = x.getDay();
      localStorage.setItem("coursework:v2", JSON.stringify({v: 2, updated: 1, files: [], notes: [], decks: [], settings: {},
        events: [{id: "e1", title: "Part-time Shift (Campus Bookstore)", date: d, start: "23:00", end: "23:30", where: "Bookstore"}, {id: "e2", title: "Math Help Centre", date: d, start: "23:31", end: "23:45", where: "Math 301"}],
        courses: [{id: "c1", name: "Psychology", code: "PSYC 1010", color: "#2E9E6E", meetings: [{id: "m1", kind: "Lecture", days: [wd], start: "23:46", end: "23:58", where: "Hall C 101"}]}],
        tasks: [{id: "t1", title: "Peer Review Workshop", due: d, status: "todo", type: "Assignment"}]})); });
    const p = await ctx.newPage(); const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.goto(`http://127.0.0.1:${server.address().port}/index.html`);
    await p.waitForFunction(() => window.SBTRUTH && window.__sbSync, null, {timeout: 30000}); await p.waitForTimeout(500);
    const ask = q => p.evaluate(q => { const r = window.SBTRUTH.facts(q); return r ? r.answer : null; }, q);

    for (const q of ["Hi packy what's up?", "hi packy what’s up", "what's up", "hey, what's up packy", "whats up mochi", "yo whats good"])
      ok(await ask(q) === null, `"${q}" is a hello, not a planner question`);
    for (const q of ["what's due today", "whats due this week", "what's on today", "what's up today"])
      ok(await ask(q) !== null, `"${q}" is still answered from the planner`);

    const a = await ask("what's on today");
    const L = a.split("\n");
    ok(L[0] === "Today:" && L.slice(1).filter(l => l.startsWith("- ")).length >= 4, "the day's agenda: \"Today:\", then one line each:\n" + a);
    ok(!/;/.test(a), "no run-on line of semicolons");
    ok(/- 11:00\s?PM–11:30\s?PM: Part-time Shift \(Campus Bookstore\)$/m.test(a) && !/\(Bookstore\)/.test(a), "a place already in the name isn't said twice");
    ok(/^- Due: Peer Review Workshop$/m.test(L[L.length - 1]), "what's due comes last, marked Due");
    ok(!errs.length, "no page errors" + (errs.length ? ": " + errs.join("; ") : ""));
    console.log(`agenda-greeting.e2e.js: ${n} checks passed`);
  } finally { await b.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
