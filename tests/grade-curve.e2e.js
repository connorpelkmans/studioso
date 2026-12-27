// Curved courses on the Grades page, in the real app:
//  1. a curve on one exam's mark (the mark sheet's Curve section): the grade counts the curved mark, the row says both
//  2. a course curve of points added to the final grade (Grade Settings): every number moves, "what you need" too, raw kept
//  3. a course curve that lowers the letter cutoffs and the pass mark
//  4. a curve to a class average: an estimate shown with the projection, counted only after Count It
//  5. the syllabus's curve sentence shown in Grade Settings; exports with raw and curved columns
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2027, 2, 1, 9, 0, 0);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = k => { const d = new Date(NOW); d.setDate(d.getDate() + k); return iso(d); };
const T = (id, title, type, due, o) => Object.assign({id, title, courseId: "chem", type, start: plus(-40), due, time: "", priority: "med", status: "todo", notes: "", hours: 2, checklist: [], pct: 0, dependsOn: [], history: [], created: 1, order: 10}, o || {});
const SCALE = [["A", 90], ["B", 80], ["C", 70], ["D", 60], ["F", 0]];
const SEED = {v: 2, updated: 1, files: [], events: [], notes: [], decks: [],
  courses: [{id: "chem", name: "Organic Chemistry", code: "CHEM 241", color: "#3B6FE0", grading: {scale: SCALE, pass: 60}},
    {id: "phys", name: "Physics", code: "PHYS 101", color: "#E0563B", grading: {scale: SCALE, pass: 60, curveHint: "Final grades may be curved at the instructor's discretion"}}],
  tasks: [T("mid", "Midterm", "Exam", plus(-14), {weight: 30, status: "done", mark: {got: 62, outOf: 100}}),
    T("qz", "Quiz 1", "Quiz", plus(-20), {weight: 20, status: "done", mark: {got: 80, outOf: 100}}),
    T("fin", "Final Exam", "Exam", plus(40), {weight: 50})],
  settings: {dailyHours: 3}};

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 900}});
    await ctx.clock.install({time: NOW});
    await ctx.addInitScript(seed => {
      window.__SB_TEST = true;
      try { if (!sessionStorage.getItem("seeded")) { sessionStorage.setItem("seeded", "1"); localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("coursework:v2", JSON.stringify(seed)); } } catch (e) {}
    }, SEED);
    const page = await ctx.newPage(); const errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.goto(FILE);
    await page.waitForFunction(() => window.__sbSync && window.SBGRADES && window.SBGRADES.math && window.__sbWfx);
    const G = cid => page.evaluate(c => { const M = window.SBGRADES.math, co = window.__sbSync.state.courses[c], gr = M.courseGrade(co), r = x => x == null ? x : Math.round(x * 100) / 100;
      return {cur: r(gr.current), raw: r(gr.rawCurrent), min: r(gr.minFinal), max: r(gr.maxFinal), need80: r(gr.need(80)), L: M.letterOf(gr.current, gr.g.scale), pass: gr.g.pass, rawPass: M.gradingOf(co, true).pass, est: gr.curveEst, curve: gr.curve}; }, cid);
    const gradesTab = () => page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "courses"; S.ui.courseId = "chem"; S.ui.courseTab = "grades"; S.ui.courseTabFor = "chem"; S.render(); });
    const cardText = () => page.evaluate(() => { const el = document.querySelector(".gr-card"); return el ? el.innerText.replace(/\s+/g, " ") : ""; });

    let g = await G("chem");
    ok(g.cur === 69.2 && !g.curve, "no curve: (62×30 + 80×20) / 50 = 69.2%: " + JSON.stringify(g));

    // 1. the midterm was curved to 71
    await gradesTab();
    await page.click('[data-act="g-mark"][data-id="mid"]'); await page.waitForSelector("#gmCvK", {state: "attached"});
    await page.click(".gr-curve-mk summary");
    await page.selectOption("#gmCvK", "to"); await page.fill("#gmCvV", "71");
    const prev = await page.textContent("#gmOut");
    ok(/71%.*after the curve, from 62% as marked/.test(prev), "the preview says the curved and the raw mark: " + prev);
    await page.click("dialog[open] [data-submit]"); await page.waitForTimeout(250);
    const mk = await page.evaluate(() => window.__sbSync.state.tasks.mid.mark);
    ok(mk.got === 62 && mk.curve && mk.curve.k === "to" && mk.curve.v === 71, "the mark stays 62/100, with its curve: " + JSON.stringify(mk));
    g = await G("chem");
    ok(g.cur === 74.6, "the grade counts the curved 71: (71×30 + 80×20) / 50 = 74.6%: " + g.cur);
    let txt = await cardText();
    ok(/62% \(curved to 71%\)/.test(txt), "the midterm's row says 62% (curved to 71%)");
    // the curve round-trips through the sheet
    await page.click('[data-act="g-mark"][data-id="mid"]'); await page.waitForSelector("#gmCvK", {state: "attached"});
    ok(await page.inputValue("#gmIn") === "62%" && await page.inputValue("#gmCvK") === "to" && await page.inputValue("#gmCvV") === "71", "the sheet opens with the raw mark and its curve");
    await page.evaluate(() => document.querySelector("dialog[open]").close());
    // typed after the mark works too
    const typed = await page.evaluate(() => { const M = window.SBGRADES.math, t = Object.assign({}, window.__sbSync.state.tasks.qz, {mark: {got: 31, outOf: 50, curve: {k: "top", v: 44}}}); return Math.round(M.markPct(t) * 100) / 100; });
    ok(typed === 70.45, "a top-score curve: 31/50 with a top score of 44 counts as 31/44: " + typed);

    // 2. three points added to the final grade, from Grade Settings
    await page.click('.gr-card [data-act="g-course-set"][data-id="chem"]'); await page.waitForSelector("#gsCvK");
    await page.selectOption("#gsCvK", "add"); await page.fill('input[name="cvn"]', "3");
    await page.click("dialog[open] [data-submit]"); await page.waitForTimeout(250);
    g = await G("chem");
    ok(g.cur === 77.6 && g.raw === 74.6, "3 points on the final grade: 77.6%, and 74.6% without it: " + JSON.stringify([g.cur, g.raw]));
    // earned so far 37.3 of 50 marked; for 80 with the curve you need 77 without it: (77 − 37.3) / 50 = 79.4%
    ok(g.need80 === 79.4, "What do I need for 80% counts the curve: 79.4% on the final: " + g.need80);
    ok(g.min === 40.3 && g.max === 90.3, "the possible range moves by 3 too: " + JSON.stringify([g.min, g.max]));
    txt = await cardText();
    ok(/Curved/.test(txt) && /Curve: 3% added to your final grade/.test(txt) && /without it you're at 74\.6%/.test(txt), "the card says it's curved, and what it's at without the curve: " + (txt.match(/Curve:[^.]*\.[^.]*\./) || [""])[0]);

    // 3. letter cutoffs 6 points lower
    await page.click('.gr-card [data-act="g-course-set"][data-id="chem"]'); await page.waitForSelector("#gsCvK");
    ok(await page.inputValue("#gsCvK") === "add" && await page.inputValue('input[name="cvn"]') === "3", "Grade Settings opens with the course's curve");
    await page.selectOption("#gsCvK", "cut"); await page.fill('input[name="cvn"]', "6");
    await page.click("dialog[open] [data-submit]"); await page.waitForTimeout(250);
    g = await G("chem");
    ok(g.cur === 74.6 && g.L === "B" && g.pass === 54 && g.rawPass === 60, "cutoffs 6 lower: 74.6% is a B (B from 74%), and the pass mark is 54%: " + JSON.stringify([g.cur, g.L, g.pass, g.rawPass]));

    // 4. curved to a class average of 80, with 71 typed in as the average so far
    await page.click('.gr-card [data-act="g-course-set"][data-id="chem"]'); await page.waitForSelector("#gsCvK");
    await page.selectOption("#gsCvK", "mean"); await page.fill('input[name="cvto"]', "80"); await page.fill('input[name="cvavg"]', "71");
    await page.click("dialog[open] [data-submit]"); await page.waitForTimeout(250);
    g = await G("chem");
    ok(g.cur === 74.6 && g.est && g.est.pts === 9, "a class-average curve isn't in the grade, it's an estimate of +9: " + JSON.stringify([g.cur, g.est]));
    txt = await cardText();
    ok(/Curve Expected/.test(txt) && /Expected curve: about \+9 points, from a class average of 71% curved to 80%/.test(txt) && /isn't in your grade yet/.test(txt), "the card shows the expected curve as an estimate");
    await page.click('[data-act="g-curve-count"][data-id="chem"]'); await page.waitForTimeout(250);
    g = await G("chem");
    ok(g.curve && g.curve.k === "add" && g.curve.n === 9 && g.cur === 83.6, "Count It turns it into 9 points on the grade: " + JSON.stringify([g.curve, g.cur]));

    // 5. exports keep both
    const csv = await page.evaluate(() => { const S = window.__sbSync.state, f = window.__sbWfx.TB.toCsvFiles({courses: Object.values(S.courses), tasks: Object.values(S.tasks)}, {grades: true, live: true}); return [f["grades.csv"], f["grades-summary.csv"]]; });
    const gl = csv[0].split(/\r?\n/), head = gl[0].split(","), mid = gl.find(l => /Midterm/.test(l)).split(",");
    ok(mid[head.indexOf("percent")] === "62" && mid[head.indexOf("curved_score")] === "71" && mid[head.indexOf("curved_percent")] === "71", "grades.csv: the midterm as marked (62) and curved (71)");
    const sl = csv[1].split(/\r?\n/), sh = sl[0].split(","), chem = sl.find(l => /Organic/.test(l)).split(",");
    ok(chem[sh.indexOf("current_percent")] === "83.6" && chem[sh.indexOf("raw_current_percent")] === "69.2" && /,9 points added to the final grade,/.test(sl.find(l => /Organic/.test(l))), "grades-summary.csv: 83.6% with the curves, 69.2% with none, and the curve named: " + sl.find(l => /Organic/.test(l)));

    // the syllabus's curve sentence, offered in Grade Settings
    await page.evaluate(() => { const S = window.__sbSync; S.ui.courseId = "phys"; S.ui.courseTabFor = "phys"; S.render(); });
    await page.click('[data-act="g-course-set"][data-id="phys"]'); await page.waitForSelector("#gsCvK");
    ok(/Your syllabus mentions a curve: “Final grades may be curved/.test(await page.textContent("dialog[open] .gr-curve")) && await page.inputValue("#gsCvK") === "", "Grade Settings shows the syllabus's curve sentence, with no curve set");
    await page.evaluate(() => document.querySelector("dialog[open]").close());

    await page.reload(); await page.waitForFunction(() => window.__sbSync && window.SBGRADES && window.SBGRADES.math);
    g = await G("chem");
    ok(g.cur === 83.6, "the curves survive a reload: " + g.cur);
    ok(!errs.length, "no page errors: " + errs.join("; "));
    console.log(`\ngrade-curve: ${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
