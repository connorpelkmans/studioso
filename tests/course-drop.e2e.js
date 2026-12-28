// node tests/course-drop.e2e.js
// Drop Course keeps a course's tasks and marks, takes it and its open work out of the course lists, Today's Plan, Do This Next and
// quick-add matching, shows it as Dropped (W) on Grades and in Past Terms (left out of the GPA), and Restore Course undoes it.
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
const iso = d => { const x = new Date(); x.setDate(x.getDate() + d); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
const T = (id, title, course, due, w, got) => Object.assign({id, title, courseId: course, type: "Assignment", due, status: got != null ? "done" : "todo", priority: "med", created: 1, hours: 2, weight: w}, got != null ? {mark: {got, outOf: 100}, doneAt: Date.now() - 864e5} : {});
const SEED = {v: 2, updated: 1, settings: {}, courses: [
    {id: "ch", name: "Organic Chemistry", code: "CHEM 201", color: "#1E9E74", credits: 3},
    {id: "ec", name: "Microeconomics", code: "ECON 101", color: "#C79A12", credits: 3}],
  tasks: [T("c1", "Lab report 1", "ch", iso(-5), 20, 62), T("c2", "Problem set 4", "ch", iso(1), 20), T("c3", "Midterm", "ch", iso(3), 30),
    T("e1", "Essay", "ec", iso(-3), 40, 91), T("e2", "Market report", "ec", iso(2), 30)]};
(async () => {
  await new Promise(r => server.listen(0, r));
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
    await ctx.addInitScript(seed => { window.__SB_TEST = true; try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", JSON.stringify(seed)); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studyboard:tour", "done"); } } catch (e) {} }, SEED);
    const page = await ctx.newPage(); const errs = []; page.on("pageerror", e => errs.push(e.message));
    await page.goto("http://localhost:" + server.address().port + "/"); await page.waitForFunction(() => window.__sbSync && window.__sbCourses && window.SBGRADES && SBGRADES.math);
    const plan = () => page.evaluate(() => { const p = window.__sbPlan(); return {ids: p.ranked.map(x => x.id).concat(p.later), next: p.next ? p.next.id : ""}; });
    let p = await plan();
    ok(p.ids.includes("c2") && p.ids.includes("c3"), "before: CHEM's open work is in Today's Plan");
    ok(await page.evaluate(() => __sbCourses.qaCourse("chem 201 quiz friday")) === "ch", "before: quick add matches CHEM 201");

    // the Board and Flashcards are each filtered to CHEM 201 (every section keeps its own course filter)
    const filters = set => page.evaluate(v => { const ui = __sbSync.ui, was = ui.tab, out = ["board", "flashcards"].map(t => { ui.tab = t; if (v) ui.filter = v; return ui.filter; }); ui.tab = was; return out.join(); }, set);
    ok(await filters("ch") === "ch,ch", "before: the Board and Flashcards show only CHEM 201");

    // Drop Course from Edit Course, next to Delete
    await page.click('nav.tabs [data-tab="courses"]'); await page.waitForTimeout(200);
    await page.evaluate(() => { const ui = __sbSync.ui; ui.courseId = "ch"; ui.courseTab = ""; __sbSync.render(); }); await page.waitForTimeout(200);
    await page.evaluate(() => { const b = document.querySelector('[data-act="edit-course"][data-id="ch"]'); if (b) b.click(); else __sbAnyColor.course(__sbSync.state.courses.ch); }); await page.waitForTimeout(250);
    const foot = await page.evaluate(() => [...__sbSync.dlg.querySelectorAll(".sheet-foot button")].map(b => b.textContent.trim()));
    ok(foot.includes("Delete") && foot.includes("Drop Course"), "Edit Course has Drop Course next to Delete (" + foot.join(", ") + ")");
    await page.click('dialog [data-act="drop-course"]'); await page.waitForTimeout(200);
    const conf = await page.evaluate(() => __sbSync.dlg.textContent);
    ok(/Drop Course\?/.test(conf) && /tasks and 1 mark are kept/.test(conf) && /Dropped \(W\)/.test(conf) && /2 open tasks leave your board, plan and reminders/.test(conf), "the confirm says what's kept and what leaves");
    await page.click("dialog [data-submit]"); await page.waitForTimeout(300);
    const c = await page.evaluate(() => __sbSync.state.courses.ch);
    ok(/^\d{4}-\d\d-\d\d$/.test(c.dropped || ""), "the course is marked dropped with the date (" + c.dropped + ")");
    ok(await page.evaluate(() => ["c1", "c2", "c3"].every(id => __sbSync.state.tasks[id]) && __sbSync.state.tasks.c1.mark.got === 62), "its tasks and marks are all kept");
    ok(JSON.stringify(await page.evaluate(() => __sbCourses.active())) === '["ec"]' && JSON.stringify(await page.evaluate(() => __sbCourses.dropped())) === '["ch"]', "it leaves the active course list and is listed as dropped");
    ok(!(await page.evaluate(() => __sbCourses.open())).some(id => /^c/.test(id)), "its tasks are out of the open task list (board, reminders, widgets)");
    p = await plan();
    ok(!p.ids.some(id => /^c/.test(id)) && !/^c/.test(p.next), "its open work is out of Today's Plan and Do This Next");
    ok(await page.evaluate(() => __sbCourses.qaCourse("chem 201 quiz friday")) === "", "quick add no longer matches the dropped course");
    ok(await filters() === "all,all", "the sections that were filtered to it show All Courses, not nothing: " + await filters());
    // its own page still lists its work, with the Dropped note and Restore Course
    const pg = await page.evaluate(() => document.querySelector("#view").textContent);
    ok(/Dropped/.test(pg) && /Problem set 4/.test(pg) && /Restore Course/.test(pg), "the course's own page still shows its work, says it's dropped and offers Restore Course");
    await page.evaluate(() => { const ui = __sbSync.ui; ui.courseId = null; __sbSync.render(); }); await page.waitForTimeout(200);
    const list = await page.evaluate(() => document.querySelector("#view").textContent);
    ok(/Dropped/.test(list) && /CHEM 201/.test(list) && /\(W/.test(list), "Your Courses lists it under Dropped (W)");
    ok(!(await page.evaluate(() => !!document.querySelector('.course-card[data-id="ch"]'))), "and not as a course card");

    // Grades: Dropped (W), left out of the average and the GPA
    await page.evaluate(() => { const b = document.querySelector('[data-act="cf-view"][data-id="grades"]'); if (b) b.click(); }); await page.waitForTimeout(300);
    const gp = await page.evaluate(() => { const d = document.querySelector(".gp-drops"); return {d: d ? d.textContent : "", rows: [...document.querySelectorAll(".gp-list .gp-course")].map(x => x.textContent)}; });
    ok(/Dropped/.test(gp.d) && /Organic Chemistry/.test(gp.d) && /\bW\b/.test(gp.d) && /not in GPA/.test(gp.d) && /Lab report 1/.test(gp.d), "Grades lists it under Dropped as W, not in GPA, with its marks");
    ok(gp.rows.length === 1 && /Microeconomics/.test(gp.rows[0]), "the course rows (and so the average and GPA) are the active course only");
    const S = await page.evaluate(() => { const M = SBGRADES.math, S = M.termStats(M.grades()); return {n: S.n, gpa: S.gpaNow, avg: S.avg}; });
    ok(S.n === 1 && Math.abs(S.avg - 91) < 1e-6, `the term average and GPA leave it out (avg ${S.avg}, GPA ${S.gpa})`);
    // Past Terms: saved as W, which has no GPA points
    await page.evaluate(() => SBGRADES.snapTerm("Fall 2026", ["ch", "ec"]));
    const term = await page.evaluate(() => { const t = SBGRADES.math.terms()[0]; return t; });
    const w = term.courses.find(x => x.code === "CHEM 201");
    ok(w && w.letter === "W" && w.pct == null && w.dropped, "Past Terms keeps it as W (dropped)");
    const past = await page.evaluate(() => { const M = SBGRADES.math, S = M.termStats([]); return {gpa: S.pastGpa}; });
    ok(Math.abs(past.gpa - 3.7) < 1e-9, "and the past term's GPA counts only the graded course (3.70 from ECON's A-)");
    // the new-term sheet puts dropped courses away too
    await page.evaluate(() => __sbCourses.newTerm()); await page.waitForTimeout(200);
    ok(/Organic Chemistry[\s\S]*dropped \(W\)/.test(await page.evaluate(() => __sbSync.dlg.textContent)), "Start a New Term offers the dropped course to archive with the term");
    await page.evaluate(() => __sbSync.dlg.close());

    // Restore Course
    await page.click('.gp-tabs [data-id="history"]'); await page.waitForTimeout(100); // Dropped is in the History tab
    await page.click(".gp-drops .gp-dropped summary"); await page.waitForTimeout(100);
    await page.click('.gp-drops [data-act="course-undrop"][data-id="ch"]');
    await page.waitForTimeout(300);
    ok(!(await page.evaluate(() => __sbSync.state.courses.ch.dropped)), "Restore Course clears the dropped mark");
    ok((await page.evaluate(() => __sbCourses.active())).includes("ch") && (await page.evaluate(() => __sbCourses.open())).includes("c2"), "the course and its open work are back");
    p = await plan();
    ok(p.ids.includes("c2"), "and back in Today's Plan");
    ok(await page.evaluate(() => __sbSync.state.tasks.c1.mark.got === 62), "with its marks as they were");
    // deleted: the same, and in the sections that weren't open when it went
    await filters("ec"); await page.evaluate(() => { const b = document.createElement("button"); b.dataset.act = "delete-course"; b.dataset.id = "ec"; document.body.appendChild(b); b.click(); b.remove(); }); await page.waitForTimeout(200);
    await page.click("dialog [data-submit]"); await page.waitForTimeout(300);
    ok(!(await page.evaluate(() => __sbSync.state.courses.ec)) && await filters() === "all,all", "a deleted course doesn't leave a section filtered to it: " + await filters());
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log("\ncourse-drop.e2e: " + n + " checks passed");
  } finally { await browser.close(); server.close(); }
})().catch(e => { console.error(e); process.exit(1); });
