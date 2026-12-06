// node tests/grades-stakes.e2e.js
// A big item's task sheet (worth 10% or more, no mark yet) says what the course grade becomes if it goes well (90%) or badly (60%).
// Not on small items, marked ones, Pass/Fail courses or unweighted ones.
const http = require("http"), fs = require("fs"), path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const csp = require("../scripts/csp");
const root = path.join(__dirname, "..");
const server = http.createServer((req, res) => {
  const u = new URL(req.url, "http://x"); let p = decodeURIComponent(u.pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  const mime = {".html": "text/html", ".js": "text/javascript", ".json": "application/json", ".css": "text/css"};
  res.writeHead(200, {"content-type": mime[path.extname(f)] || "application/octet-stream"});
  if (p === "/index.html") { res.end(csp.apply(fs.readFileSync(f, "utf8"))); return; }
  fs.createReadStream(f).pipe(res);
});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const T = (id, title, course, due, w, got, type) => Object.assign({id, title, courseId: course, type: type || "Assignment", due, status: got != null ? "done" : "todo", priority: "med", created: 1}, w ? {weight: w} : {}, got != null ? {mark: {got, outOf: 100}, doneAt: Date.parse(due + "T12:00:00")} : {});
const US = [["A+", 97], ["A", 93], ["A-", 90], ["B+", 87], ["B", 83], ["B-", 80], ["C+", 77], ["C", 73], ["C-", 70], ["D+", 67], ["D", 63], ["D-", 60], ["F", 0]];
const SEED = {v: 2, updated: 1, settings: {grades: {scale: US}}, courses: [
    {id: "hi", name: "World History", code: "HIST 110", color: "#1E9E74"},
    {id: "pf", name: "Seminar", code: "SEM 100", color: "#C79A12", grading: {pf: true}},
    {id: "un", name: "Drawing", code: "ART 120", color: "#7C3AED"},
    {id: "ca", name: "Biology", code: "BIO 110", color: "#4C78C8", grading: {cats: [{cat: "Exam", w: 60}, {cat: "Quiz", w: 40}]}}],
  tasks: [T("m", "Midterm", "hi", "2026-11-01", 30, 85, "Exam"), T("f", "Final Exam", "hi", "2027-04-20", 40, null, "Exam"), T("q", "Quiz 3", "hi", "2027-01-20", 5, null, "Quiz"),
    T("p1", "Reflection 1", "pf", "2026-11-01", 50, 80), T("p2", "Reflection 2", "pf", "2027-01-20", 50),
    T("u1", "Sketch 1", "un", "2026-11-01", 0, 80), T("u2", "Sketch 2", "un", "2027-01-20", 0),
    T("b1", "Exam 1", "ca", "2026-11-01", 0, 84, "Exam"), T("b2", "Exam 2", "ca", "2027-03-01", 0, null, "Exam"), T("bq", "Quiz 1", "ca", "2026-11-02", 0, 70, "Quiz")]};
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
    await ctx.addInitScript(seed => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, SEED);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbSync && window.__sbCourses && window.SBGRADES && SBGRADES.math);
    const sheet = id => page.evaluate(id => { __sbCourses.view(id); const s = __sbSync.dlg.querySelector(".gr-stakes"); return s ? s.textContent : ""; }, id);
    // HIST: Midterm 85% (30%). Final at 90%: (30x85 + 40x90) / 70 = 87.9 (B+); at 60%: (2550 + 2400) / 70 = 70.7 (C-). Now 85 is a B.
    let s = await sheet("f");
    if (process.env.SHOT) await page.locator("#dlg").screenshot({path: process.env.SHOT + "/stakes.png"});
    ok(s === "If this goes well (90%): B → B+. If it goes badly (60%): B → C−.", "the Final Exam's sheet: " + s);
    ok(await page.evaluate(() => { const g = SBGRADES.math.courseGrade(__sbSync.state.courses.hi); return Math.abs(g.current - 85) < 1e-9; }), "showing it leaves the course grade as it was");
    ok(await sheet("q") === "", "Quiz 3 (5%) has no line");
    ok(await sheet("m") === "", "the marked Midterm has no line");
    ok(await sheet("p2") === "", "nothing in a Pass/Fail course");
    ok(await sheet("u2") === "", "nothing in an unweighted course");
    // a category's share counts: Exam 2 is half of Exams 60% = 30%
    s = await sheet("b2");
    const want = await page.evaluate(() => { const M = SBGRADES.math, c = __sbSync.state.courses.ca, L = p => M.letterOf(p, M.gradingOf(c).scale).replace(/-$/, "−"); const now = L(M.courseGrade(c).current), a = L(M.courseGrade(c, null, {b2: 90}).current), b = L(M.courseGrade(c, null, {b2: 60}).current); M.courseGrade(c); return {now, a, b}; });
    ok(new RegExp(`If this goes well \\(90%\\): ${want.now === want.a ? "stays " + want.now : want.now + " → " + want.a}\\.`).test(s) && /If it goes badly \(60%\)/.test(s), "Exam 2, worth 30% as a share of Exams, gets the line too: " + s);
    await page.evaluate(() => __sbSync.dlg.close());
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log("\ngrades-stakes.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
