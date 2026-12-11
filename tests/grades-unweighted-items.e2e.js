// node tests/grades-unweighted-items.e2e.js
// A course weighted item by item, with quick-added items that have no weight ("Response paper 3"): their marks count, sharing the
// weight the other items leave; with no weight left they're listed but not counted. The mark sheet asks what an unweighted item is worth.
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
// PHIL: Essay 1 and 2 (25% each) and the Final (30%) weighted, unmarked; seven response papers quick-added with no weight and marked;
// "Response paper 8" not marked yet; "Email the TA" with no weight and nothing to do with the papers.
const papers = [80, 90, 70, 85, 95, 75, 88];
const SEED = {v: 2, updated: 1, settings: {}, courses: [
    {id: "ph", name: "Intro to Philosophy", code: "PHIL 101", color: "#7C3AED"},
    {id: "fu", name: "Statistics", code: "STAT 200", color: "#1E9E74"},
    {id: "ct", name: "Biology", code: "BIO 110", color: "#C79A12", grading: {cats: [{cat: "Quiz", w: 20}, {cat: "Exam", w: 80}]}}],
  tasks: [T("e1", "Essay 1", "ph", "2027-01-20", 25), T("e2", "Essay 2", "ph", "2027-02-20", 25), T("fx", "Final Exam", "ph", "2027-04-20", 30, null, "Exam"),
    ...papers.map((g, i) => T("r" + (i + 1), "Response paper " + (i + 1), "ph", "2026-11-" + String(10 + i).padStart(2, "0"), 0, g)),
    T("r8", "Response paper 8", "ph", "2027-01-10", 0), T("ta", "Email the TA", "ph", "2027-01-05", 0),
    // STAT: weights fill 100%, so a quick-added mark has no share left
    T("s1", "Midterm", "fu", "2026-11-01", 40, 70, "Exam"), T("s2", "Final", "fu", "2027-04-01", 60, null, "Exam"), T("s3", "Bonus worksheet", "fu", "2026-11-05", 0, 100),
    T("b1", "Quiz 1", "ct", "2026-11-01", 0, 90, "Quiz"), T("b2", "Lab report", "ct", "2027-01-15", 0)]};
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
    await ctx.addInitScript(seed => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, SEED);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbSync && window.SBGRADES && SBGRADES.math);
    const gr = cid => page.evaluate(cid => { const M = SBGRADES.math, g = M.courseGrade(__sbSync.state.courses[cid]); return {current: g.current, rest: g.rest, restW: g.restW, loose: g.loose.map(t => t.id), ts: g.ts.map(t => t.id), w: Object.fromEntries(g.ts.map(t => [t.id, M.wOf(t)])), open: g.open.map(t => t.id), unw: g.unw}; }, cid);

    // 1. the marks on unweighted items count
    let g = await gr("ph");
    const avg = papers.reduce((s, x) => s + x, 0) / papers.length;
    ok(g.current != null && Math.abs(g.current - avg) < 1e-6, `PHIL has a grade from its 7 response papers (${g.current && g.current.toFixed(2)}%, their average ${avg.toFixed(2)}%)`);
    ok(g.rest === 8 && Math.abs(g.restW - 20) < 1e-9, "the 7 marked papers and the unmarked Response paper 8 share the 20% the weights leave");
    ok(Math.abs(g.w.r1 - 2.5) < 1e-9 && Math.abs(g.w.r8 - 2.5) < 1e-9 && g.w.e1 === 25, "each paper counts 2.5%; the weighted items keep their own weight");
    ok(!g.ts.includes("ta") && g.open.includes("r8"), "an unrelated unweighted task (Email the TA) isn't pulled in; Response paper 8 is still to come");
    ok(g.loose.length === 0 && !g.unw, "no mark is left uncounted, and it isn't an unweighted average");
    // weights filling 100% leave no share: the mark is listed, not counted
    g = await gr("fu");
    ok(g.rest === 0 && g.loose.includes("s3") && Math.abs(g.current - 70) < 1e-9, "STAT's weights already add to 100%, so the unweighted worksheet stays listed, not counted");

    // the course card no longer says No marks yet, and the course's Grades tab says how the papers count
    await page.click('nav.tabs [data-tab="courses"]'); await page.waitForTimeout(200);
    const card = await page.evaluate(() => { const b = document.querySelector('.course-card[data-id="ph"]'); return b ? b.textContent : ""; });
    ok(/Grade/.test(card) && !/No marks yet/.test(card), "the PHIL card shows a grade, not No marks yet");
    await page.evaluate(() => { const ui = __sbSync.ui; ui.courseId = "ph"; ui.courseTab = "grades"; ui.courseTabFor = "ph"; __sbSync.render(); }); await page.waitForTimeout(250);
    const tab = await page.evaluate(() => document.querySelector("#view").textContent);
    ok(/8 items have no weight of their own\. Your other weights add up to 80%, so they share the 20% left, 2\.5% each\./.test(tab), "the Grades tab explains the share in one line");
    ok(/worth ~2\.5% \(a share of what's left\)/.test(tab), "each paper says it's worth ~2.5% (a share of what's left)");

    // 2. the mark sheet asks what an unweighted item is worth
    const sheet = id => page.evaluate(id => { SBGRADES.math.markSheet(id); const d = __sbSync.dlg; return {ask: !!d.querySelector("#gmW"), txt: d.textContent}; }, id);
    let s = await sheet("r8");
    ok(s.ask && /What's It Worth\?/.test(s.txt) && /Skip it if you don't know yet/.test(s.txt), "Response paper 8's mark sheet asks What's It Worth? (optional)");
    await page.fill("#gmIn", "40/50"); await page.fill("#gmW", "abc");
    await page.click("dialog [data-submit]"); await page.waitForTimeout(150);
    ok(await page.evaluate(() => __sbSync.dlg.open && !__sbSync.state.tasks.r8.mark), "a weight that can't be read isn't saved (the sheet stays open)");
    await page.fill("#gmW", "4");
    if (process.env.SHOT) await page.locator("#dlg").screenshot({path: process.env.SHOT + "/markw.png"});
    ok(/adds 3\.2 of the 4 points this is worth/.test(await page.evaluate(() => document.querySelector("#gmOut").textContent)), "the preview uses the weight typed in");
    await page.click("dialog [data-submit]"); await page.waitForTimeout(250);
    let t = await page.evaluate(() => __sbSync.state.tasks.r8);
    ok(t.weight === 4 && t.mark && t.mark.got === 40 && t.mark.outOf === 50, "Save keeps the mark and the weight (4%)");
    g = await gr("ph");
    ok(g.w.r8 === 4 && g.rest === 7 && Math.abs(g.restW - 16) < 1e-9, "with its own weight, Response paper 8 leaves the other 7 papers sharing 16%");
    // skipping it is fine
    s = await sheet("ta");
    await page.fill("#gmIn", "100"); await page.click("dialog [data-submit]"); await page.waitForTimeout(250);
    t = await page.evaluate(() => __sbSync.state.tasks.ta);
    ok(t.mark && t.mark.got === 100 && !t.weight, "leaving What's It Worth? blank saves just the mark");
    // not asked when the item has a weight, or its course weights it by type
    ok(!(await sheet("e1")).ask, "a weighted item's mark sheet doesn't ask");
    ok(!(await sheet("b1")).ask, "a quiz in a course that weights quizzes as a category doesn't ask");
    ok((await sheet("b2")).ask, "but an item whose type the course doesn't weight does");
    await page.evaluate(() => __sbSync.dlg.close());
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log("\ngrades-unweighted-items.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
