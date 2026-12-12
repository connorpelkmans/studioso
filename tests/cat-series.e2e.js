// From the semester simulation: a category weight ("Quizzes 25%") is split over the items it will have by the end of the term,
// not just the ones added so far, when the items are a series. A number run into a word ("Quiz wk2", "HW 2b") marks a series,
// and so does "Lab Report 1" on its own: the first of a series is not the whole category. Labs and quizzes recur by nature,
// even named by topic ("Lab Report: Stoichiometry").
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2027, 0, 20, 21, 0, 0);
const SEED = {v: 2, updated: 1, notes: [], decks: [], files: [], events: [],
  courses: [
    {id: "calc", name: "AP Calculus BC", code: "AP CALC", color: "#3B6FE0", classDates: {from: "2027-01-11", until: "2027-04-23"},
      grading: {cats: [{cat: "Assignment", w: 15, by: "eq"}, {cat: "Quiz", w: 25, by: "eq"}, {cat: "Exam", w: 45, by: "eq"}, {cat: "Final", w: 15, by: "eq"}]}},
    {id: "bio", name: "AP Biology", code: "AP BIO", color: "#E0563B", classDates: {from: "2027-01-11", until: "2027-04-23"},
      grading: {cats: [{cat: "Assignment", w: 15, by: "eq"}, {cat: "Lab", w: 25, by: "eq"}, {cat: "Exam", w: 45, by: "eq"}, {cat: "Final", w: 15, by: "eq"}]}},
    {id: "gov", name: "US Government", code: "GOV", color: "#2E9E6A", classDates: {from: "2027-01-11", until: "2027-04-23"},
      grading: {cats: [{cat: "Assignment", w: 30, by: "eq"}, {cat: "Project", w: 70, by: "eq"}]}},
    {id: "chem", name: "AP Chemistry", code: "AP CHEM", color: "#8E5BD0", classDates: {from: "2027-01-11", until: "2027-04-23"},
      grading: {cats: [{cat: "Assignment", w: 20, by: "eq"}, {cat: "Lab", w: 20, by: "eq"}, {cat: "Exam", w: 60, by: "eq"}]}},
    {id: "eng", name: "English 11 Honors", code: "ENG 11", color: "#C98A1B", classDates: {from: "2027-01-11", until: "2027-04-23"},
      grading: {cats: [{cat: "Assignment", w: 20, by: "eq"}, {cat: "Quiz", w: 10, by: "eq"}, {cat: "Project", w: 50, by: "eq"}, {cat: "Final", w: 20, by: "eq"}]}},
    {id: "hist", name: "World History", code: "HIST", color: "#5B8E3B", classDates: {from: "2027-01-11", until: "2027-04-23"},
      grading: {cats: [{cat: "Assignment", w: 40, by: "eq"}, {cat: "Exam", w: 60, by: "eq"}]}}],
  tasks: [
    {id: "q2", title: "Calc Quiz wk2", courseId: "calc", type: "Quiz", due: "2027-01-22", time: "08:00", status: "todo"},
    {id: "hw", title: "Calc HW 2b", courseId: "calc", type: "Assignment", due: "2027-01-21", time: "08:00", status: "todo"},
    {id: "fin", title: "Calc Semester Final", courseId: "calc", type: "Exam", due: "2027-04-26", time: "08:00", status: "todo"},
    {id: "lab", title: "AP Bio Lab Report 1", courseId: "bio", type: "Lab", due: "2027-01-25", time: "09:00", status: "todo"},
    {id: "civ", title: "Civic Action Project", courseId: "gov", type: "Project", due: "2027-04-08", time: "12:30", status: "todo"},
    {id: "stoi", title: "Lab Report: Stoichiometry", courseId: "chem", type: "Lab", due: "2027-01-27", time: "08:50", status: "todo"},
    {id: "gat", title: "Gatsby Literary Analysis Essay", courseId: "eng", type: "Project", due: "2027-02-26", time: "11:45", status: "todo"},
    {id: "mid", title: "World History Midterm", courseId: "hist", type: "Exam", due: "2027-02-26", time: "09:00", status: "todo"}],
  settings: {capacity: 15, dailyHours: 3}};

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const ctx = await browser.newContext({viewport: {width: 1280, height: 860}});
    await ctx.clock.install({time: NOW});
    await ctx.addInitScript(seed => {
      window.__SB_TEST = true;
      try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("coursework:v2", JSON.stringify(seed)); } catch (e) {}
    }, SEED);
    const page = await ctx.newPage(), errs = [];
    page.on("pageerror", e => errs.push(e.message));
    await page.goto(FILE);
    await page.waitForFunction(() => window.__sbSync && window.SBGRADES && window.SBGRADES.catPlan);
    await page.waitForTimeout(300);
    const W = await page.evaluate(() => Object.fromEntries(["q2", "hw", "fin", "lab", "civ", "stoi", "gat", "mid"].map(id => [id, window.SBGRADES.catPlan(window.__sbSync.state.tasks[id])])));
    ok(W.q2 && W.q2.est && W.q2.w <= 8, "\"Calc Quiz wk2\", the first quiz added, is not the whole 25% quiz category: " + JSON.stringify(W.q2));
    ok(W.hw && W.hw.est && W.hw.w <= 4, "\"Calc HW 2b\" is one of many homework sets: " + JSON.stringify(W.hw));
    ok(W.lab && W.lab.est && W.lab.w <= 8, "\"AP Bio Lab Report 1\" is the first of a series of labs: " + JSON.stringify(W.lab));
    ok(W.stoi && W.stoi.est && W.stoi.w <= 8, "\"Lab Report: Stoichiometry\", a lab named by topic, is one of the term's labs: " + JSON.stringify(W.stoi));
    ok(W.fin && !W.fin.est && W.fin.w === 15, "the final keeps its own category: " + JSON.stringify(W.fin));
    ok(W.civ && !W.civ.est && W.civ.w === 70, "a one-off project with no number keeps the whole category: " + JSON.stringify(W.civ));
    // (but the only project entered so far, due in week 7 of 15, in a 50% "Project" category, is likely the first of several)
    ok(W.gat && W.gat.est && W.gat.w <= 25, "a lone essay in a big category, due mid-term, isn't the whole 50%: " + JSON.stringify(W.gat));
    ok(W.mid && !W.mid.est && W.mid.w === 60, "a midterm on its own is the whole of its category: " + JSON.stringify(W.mid));
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
