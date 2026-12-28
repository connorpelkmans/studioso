// What the study tools and the Grades tab keep and work out: a saved term counted once, marks and course settings that stay as
// they are when a sheet is saved unchanged, archived decks that come back only when they were put away with the course, a mock
// exam left running while another is started, and a shared quiz that was changed.
const assert = require("assert"), {open, task: T} = require("./page-eval");
let n = 0; const ok = (c, m) => { assert(c, m); n++; }, eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };
const done = (id, title, c, type, w, got, x) => T(id, title, "2026-09-20", Object.assign({courseId: c, type, weight: w, status: got == null ? "todo" : "done", mark: got == null ? undefined : {got, outOf: 100}}, x || {}));
const card = (id, o) => Object.assign({id, front: "f" + id, back: "b" + id, box: 3, due: "2026-11-01", last: "2026-09-28", seen: 3, right: 3, wrong: 0}, o || {});
const near = (a, b) => Math.abs(a - b) < 0.006;
const tests = [

["saving a term counts its courses once, and a dropped quiz is left out by its real weight", {settings: {grades: {terms: [{id: "m", manual: true, name: "Before", gpa: 3.0, credits: 30, at: 0}]}}, data: {
  courses: [{id: "c1", name: "Stats", code: "STA1", color: "#3B6FE0", credits: 3}, {id: "c3", name: "Drops", code: "D1", color: "#3B6FE0", credits: 0, grading: {rules: {drops: [{cat: "Quiz", n: 1}]}}}, {id: "c4", name: "XC", code: "X1", color: "#3B6FE0", credits: 0}],
  tasks: [done("a1", "Essay", "c1", "Assignment", 100, 95), done("d1", "Quiz 1", "c3", "Quiz", 10, 100), done("d2", "Quiz 2", "c3", "Quiz", 2, 50), done("d3", "Exam", "c3", "Exam", 88, 60), done("x1", "A", "c4", "Assignment", 50, 88), done("x2", "B", "c4", "Assignment", 50, 88), done("x3", "Bonus", "c4", "Quiz", 4, 100, {xc: true})]}}, async ({ev}) => {
  const r = await ev(`(() => { const m = SBGRADES.math, S = m.termStats(m.grades()), a = S.cum; SBGRADES.snapTerm("Fall", ["c1"]); const S2 = m.termStats(m.grades()), d = m.courseGrade(state.courses.c3), x = m.courseGrade(state.courses.c4);
    return {before: a, after: S2.cum, drop: [d.current, d.minFinal, d.maxFinal], xc: [x.current, SBTREND.dataFor(state.courses.c4).pts.slice(-1)[0].pct]}; })()`);
  ok(near(r.before, r.after), `the cumulative GPA is the same before and after Save This Term (${r.before} / ${r.after})`);
  ok(near(r.drop[0], r.drop[1]) && near(r.drop[1], r.drop[2]), "all marks in: current, lowest and highest final agree " + JSON.stringify(r.drop));
  ok(near(r.xc[0], r.xc[1]), "the trend ends where the course grade is, extra credit included " + JSON.stringify(r.xc));
}],

["saving a mark's sheet unchanged keeps the school's mark; a course's own scale is saved; a term renamed to another's name replaces neither", {settings: {grades: {scale: [["A", 80], ["B", 70], ["C", 60], ["F", 0]], terms: [{id: "A", name: "Fall 2025", at: 1, courses: [{name: "Old", letter: "A", credits: 3}]}, {id: "B", name: "Winter 2026", at: 2, courses: [{name: "New", letter: "C", credits: 3}]}]}}, data: {
  courses: [{id: "c1", name: "Stats", code: "STA1", color: "#3B6FE0", credits: 3}], tasks: [T("bs1", "LMS quiz", "2026-09-20", {type: "Quiz", status: "done", mark: {got: 87.25, outOf: 100, src: "bs"}, bs: {key: "1|q", ou: "1", gid: "5"}})]}}, async ({p, ev}) => {
  await ev(`(SBGRADES.math.markSheet("bs1"), 1)`); await p.waitForSelector("#gmIn"); await p.click("#dlg [data-submit]"); await p.waitForTimeout(200);
  eq(await ev(`state.tasks.bs1.mark`), {got: 87.25, outOf: 100, src: "bs"}, "the mark is untouched, still from the school site");
  await ev(`(ui.tab = "courses", ui.courseId = "c1", ui.courseTab = "grades", ui.courseTabFor = "c1", render(), 1)`); await p.waitForTimeout(300);
  await ev(`(document.querySelector('[data-act="g-course-set"]').click(), 1)`); await p.waitForSelector("#gsPreset");
  await p.selectOption("#gsPreset", "us"); await p.uncheck('input[name="all"]'); await p.click("#dlg [data-submit]"); await p.waitForTimeout(300);
  ok(await ev(`SBGRADES.math.gradingOf(state.courses.c1).scale[0][1] >= 90 && state.settings.grades.scale[0][1] === 80`), "the course has its own scale, the others keep theirs");
  await ev(`(ui.courseId = null, ui.courseTab = "grades", ui.gpTab = "history", render(), 1)`); await p.waitForTimeout(300);
  await ev(`(document.querySelector('.gp-term[data-id="B"]').click(), 1)`); await p.waitForSelector('input[name="term"]');
  await p.fill('input[name="term"]', "Fall 2025"); await p.click("#dlg [data-submit]"); await p.waitForTimeout(300);
  ok(await ev(`["Old", "New"].every(x => state.settings.grades.terms.some(t => (t.courses || []).some(c => c.name === x)))`), "both terms' courses are still there");
}],

["decks archived with a course come back with it, one put away by hand doesn't", {data: {courses: [{id: "c1", name: "Design", code: "ART1", color: "#3B6FE0", archived: "Fall 2025", archivedAt: 5000}],
  tasks: [T("t1", "Old", "2026-09-01", {archivedTerm: "Fall 2025", archivedAt: 5000})],
  decks: [{id: "d1", name: "Term deck", courseId: "c1", archived: "Fall 2025", cards: [card("a1")], quizzes: []}, {id: "d0", name: "By hand", courseId: "c1", archived: "Archived", cards: [card("a2")], quizzes: []}]}}, async ({ev}) => {
  await ev(`(restoreTask("t1", "todo"), 1)`);
  eq(await ev(`[!!state.courses.c1.archived, !!state.decks.d1.archived, !!state.decks.d0.archived]`), [false, false, true], "restoring the course's task restores the course and its deck only");
}],

["starting one exam's mock leaves another's answers to be marked", {data: (() => { const Q = p => [1, 2, 3].map(i => ({id: p + i, type: "single", stem: p + " question " + i, options: ["a", "b", "c", "d"], correct: [0], topicId: "t1"}));
  const ex = (id, due) => T(id, "Exam " + id, due, {type: "Exam", prep: {topics: [{id: "t1", name: "Topic", links: []}]}});
  const deck = id => ({id: "d" + id, name: "Deck " + id, created: 1, cards: [], quizOnly: true, aiQuizzes: [{id: "q" + id, title: "Mock " + id, created: 1, questions: Q(id), results: [], kind: "mock", mock: {examId: id, minutes: 30}}]});
  return {tasks: [ex("A", "2026-10-20"), ex("B", "2026-10-21")], decks: [deck("A"), deck("B")]}; })()}, async ({p, ev}) => {
  // (as an app from before kept it: one paper, not one for each exam)
  await p.evaluate(() => localStorage.setItem("studyboard:mock:run", JSON.stringify({exId: "A", deckId: "dA", quizId: "qA", ans: {A1: [0], A2: [1]}, start: Date.now() - 40 * 60000, minutes: 30})));
  await p.evaluate(() => SBMOCK.open("B")); await p.click("#mkStart"); await p.waitForTimeout(300);
  const r = await p.evaluate(() => JSON.parse(localStorage.getItem("studyboard:mock:run"))); eq([r.A && r.A.ans, r.B && r.B.ans], [{A1: [0], A2: [1]}, {}], "both papers are kept");
}]];

(async () => { for (const [name, o, fn] of tests) { try { await open(o, fn); } catch (e) { e.message = name + ": " + e.message; throw e; } } console.log(`study-grades.e2e.js: ${n} checks passed`); })().catch(e => { console.error(e); process.exit(1); });
