// node tests/lecture-chain.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = require("../scripts/app-files").source();
const a = src.indexOf("/*LECCHAIN-START*/"), b = src.indexOf("/*LECCHAIN-END*/");
assert(a > 0 && b > a, "the LECCHAIN block is in index.html");
const L = new Function(src.slice(a, b) + "; return LECCHAIN;")();
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };
const lec = ["2026-09-08", "2026-09-10", "2026-09-15", "2026-09-17", "2026-09-22", "2026-10-06", "2026-10-08", "2026-10-20"];

t("by default: from the previous exam up to this one", () => {
  assert.deepStrictEqual(L.coverage({due: "2026-10-14", prev: "2026-09-24", notes: "", lectureDates: lec}), {from: "2026-09-24", to: "2026-10-14", why: "since"});
  const c = L.coverage({due: "2026-10-14", prev: "", notes: "", lectureDates: lec});
  assert.strictEqual(c.from, ""); assert.strictEqual(c.to, "2026-10-14");
});
t("the exam day and later lectures are not covered", () => {
  const c = L.coverage({due: "2026-10-14", prev: "2026-09-24", lectureDates: lec});
  assert(L.inRange("2026-10-08", c)); assert(L.inRange("2026-09-24", c));
  assert(!L.inRange("2026-10-14", c)); assert(!L.inRange("2026-10-20", c)); assert(!L.inRange("2026-09-22", c)); assert(!L.inRange("", c));
});
t("cumulative covers everything before the exam", () => assert.deepStrictEqual(L.coverage({due: "2026-12-10", prev: "2026-10-14", notes: "Final exam, cumulative.", lectureDates: lec}), {from: "", to: "2026-12-10", why: "all"}));
t("weeks named in the notes, week 1 from the first lecture's Monday", () => {
  const c = L.coverage({due: "2026-10-14", prev: "", notes: "Covers weeks 2-3", lectureDates: lec});
  assert.deepStrictEqual(c, {from: "2026-09-14", to: "2026-09-28", why: "weeks"});
  assert(L.inRange("2026-09-22", c) && !L.inRange("2026-09-10", c) && !L.inRange("2026-10-06", c));
});
t("lectures by number", () => assert.deepStrictEqual(L.coverage({due: "2026-10-14", notes: "Lectures 3 to 5", lectureDates: lec}), {from: "2026-09-15", to: "2026-10-06", why: "lectures"}));
t("dates named in the notes", () => {
  assert.deepStrictEqual(L.coverage({due: "2026-10-14", notes: "Material from Sept 15 to Oct 6", lectureDates: lec}), {from: "2026-09-15", to: "2026-10-07", why: "dates"});
  assert.deepStrictEqual(L.coverage({due: "2026-10-14", prev: "2026-09-01", notes: "Everything since Oct 6", lectureDates: lec}), {from: "2026-10-06", to: "2026-10-14", why: "dates"});
  assert.deepStrictEqual(L.coverage({due: "2026-10-14", prev: "2026-09-12", notes: "up to 2026-09-22", lectureDates: lec}), {from: "2026-09-12", to: "2026-09-23", why: "dates"});
  assert.strictEqual(L.datesIn("Jan 3", "2026-02-01")[0].d, "2026-01-03");
  assert.strictEqual(L.datesIn("Dec 3", "2026-02-01")[0].d, "2025-12-03");
});
t("no exam date: nothing is covered", () => assert(!L.inRange("2026-10-01", L.coverage({due: ""}))));
t("origins: one per source, newest first, at most 20", () => {
  let o = [];
  for (let i = 0; i < 25; i++) o = L.addOrigin(o, {k: "lecture", id: "f" + i, at: "2026-10-01"});
  assert.strictEqual(o.length, 20); assert.strictEqual(o[0].id, "f24");
  o = L.addOrigin(o, {k: "lecture", id: "f10", at: "2026-10-02"});
  assert.strictEqual(o.length, 20); assert.strictEqual(o[0].id, "f10"); assert.strictEqual(o.filter(x => x.id === "f10").length, 1);
  assert.deepStrictEqual(Object.keys(o[0]), ["k", "id", "at"]);
});
t("count label", () => {
  assert.strictEqual(L.countLabel([{k: "lecture"}, {k: "lecture"}, {k: "lecture"}], 86), "3 classes (86 cards)");
  assert.strictEqual(L.countLabel([{k: "lecture"}, {k: "note"}], 1), "1 class and 1 note (1 card)");
});
t("what a summary holds: its key points, not its terms or its closing lists", () => {
  const sum = "Overview line about the class.\n\n## Membrane structure\n• The bilayer has two layers\n• Proteins sit in it\n\n## Transport\n• Diffusion needs no energy\n\n## Key Terms\n• Osmosis: water moving\n\n## Takeaways\n• Know the bilayer\n\n## Questions to Review\n• What is osmosis?";
  const p = L.sumParts(sum);
  assert.strictEqual(p.points, 3);
  assert.deepStrictEqual(p.heads.slice(0, 2), ["Membrane structure", "Transport"]);
  assert.strictEqual(L.sumParts("").points, 0); assert.deepStrictEqual(L.sumParts(null).heads, []);
});
t("the ready line counts what is there and never invents a number", () => {
  assert.strictEqual(L.readyLine({points: 6, drafts: 8, cards: 8}), "6 key points, 8 card drafts");
  assert.strictEqual(L.readyLine({points: 1, drafts: 1, cards: 1}), "1 key point, 1 card draft");
  assert.strictEqual(L.readyLine({points: 4, drafts: 0, cards: 5}), "4 key points, 5 cards");
  assert.strictEqual(L.readyLine({points: 3, drafts: 0, cards: 0}), "3 key points");
  assert.strictEqual(L.readyLine({points: 0, drafts: 0, cards: 0}), "");
});
// Is it already in the plan? One answer for Heard in Class, the study notes' announcements and Photo to Note
const PLAN = [["Midterm Exam", "Exam", "2026-10-23"], ["Lab Report: Cardiac Output", "Lab", "2026-10-21"], ["Read Chapter 19: The Heart", "Reading", "2026-10-16"], ["Lab Practical 1", "Exam", "2026-10-01", "done"], ["Quiz 3", "Quiz", "2026-10-19"], ["Problem Set 3", "Assignment", "2026-10-15"]]
  .map(([title, type, due, status], i) => ({id: "t" + i, title, type, due, status: status || "todo"}));
const inPlan = (title, type, due, moved, tasks) => { const m = L.inPlan({title, type, due, moved}, tasks || PLAN, {today: "2026-10-14"}); return m ? m.k + " " + m.t.title : ""; };
t("in the plan: the same thing on the same day, by another name for it", () => {
  assert.strictEqual(inPlan("Midterm", "Exam", "2026-10-23"), "same Midterm Exam");
  assert.strictEqual(inPlan("the test", "Exam", "2026-10-23"), "same Midterm Exam");
  assert.strictEqual(inPlan("Lab report on cardiac output", "Lab", "2026-10-21"), "same Lab Report: Cardiac Output");
  assert.strictEqual(inPlan("PS3", "Assignment", "2026-10-15"), "same Problem Set 3");
  assert.strictEqual(inPlan("problem set three", "Assignment", "2026-10-15"), "same Problem Set 3");
  assert.strictEqual(inPlan("Quiz", "Quiz", "2026-10-19"), "same Quiz 3");
  assert.strictEqual(inPlan("Midterm", "Exam", ""), "same Midterm Exam", "named with no date");
});
t("a date that moved: the task there is offered the new date", () => {
  assert.strictEqual(inPlan("Midterm", "Exam", "2026-10-26", true), "move Midterm Exam");
  assert.strictEqual(inPlan("Midterm", "Exam", "2026-10-26"), "move Midterm Exam");
  assert.strictEqual(inPlan("exam", "Exam", "2026-10-26", true), "move Midterm Exam", "the only exam ahead, said to have moved");
  assert.strictEqual(inPlan("Lab report", "Lab", "2026-10-22"), "move Lab Report: Cardiac Output");
});
t("not in the plan: another number, the final, a different thing of the same kind on the same day", () => {
  assert.strictEqual(inPlan("Problem Set 4", "Assignment", "2026-10-22"), "");
  assert.strictEqual(inPlan("Quiz 4", "Quiz", "2026-10-19"), "");
  assert.strictEqual(inPlan("Final", "Exam", "2026-12-14"), "");
  assert.strictEqual(inPlan("Lab practical 2", "Lab", "2026-10-21"), "", "the lab report is due that day too");
  assert.strictEqual(inPlan("Chapter 19 worksheet", "Assignment", "2026-10-16"), "", "the reading is due that day too");
  assert.strictEqual(inPlan("Midterm review sheet", "Assignment", "2026-10-23"), "");
  assert.strictEqual(inPlan("Midterm", "Exam", "2026-10-23", false, PLAN.map(x => Object.assign({}, x, {type: "Study"}))), "", "a study session for it isn't it");
});
t("not sure: both are shown, and no date is moved by itself", () => {
  assert.strictEqual(inPlan("exam", "Exam", "2026-11-26"), "maybe Midterm Exam");
  assert.strictEqual(inPlan("Midterm 2", "Exam", "2026-11-20"), "maybe Midterm Exam");
  assert.strictEqual(inPlan("Quiz", "Quiz", "2026-10-26"), "maybe Quiz 3");
  assert.strictEqual(inPlan("Lab", "Lab", "2026-10-21"), "maybe Lab Report: Cardiac Output");
  const two = [["a", "2026-10-20"], ["b", "2026-10-27"]].map(([id, due]) => ({id, title: "Reading Response", type: "Assignment", due, status: "todo"}));
  assert.strictEqual(inPlan("Reading response", "Assignment", "2026-10-22", true, two), "maybe Reading Response", "two it could be");
});
t("dates heard by the captions and by the AI are one list", () => {
  const rows = [{title: "Lab", type: "Lab", due: "2026-10-21", t: 9, q: "Lab practical 2 is next Wednesday, bring your coat."}, {title: "Quiz", type: "Quiz", due: "2026-10-19", t: 10, q: "Quiz on Monday."}, {title: "Essay", type: "Assignment", due: "2026-10-30", t: 20, q: "The essay is due the 30th.", task: "t9"}];
  const ai = [{title: "Midterm", type: "Exam", due: "2026-10-26", moved: 1, ai: 1}, {title: "Lab practical 2", type: "Lab", due: "2026-10-21", ai: 1}, {title: "Essay", type: "Assignment", due: "2026-10-30", ai: 1}];
  const M = L.mergeHeard(rows, ai);
  assert.deepStrictEqual(M.map(x => x.title), ["Lab practical 2", "Quiz", "Essay", "Midterm"]);
  assert.strictEqual(M[0].t, 9, "it keeps the moment it was said"); assert.strictEqual(M[2].task, "t9", "what was added stays added"); assert.strictEqual(M[3].moved, 1);
  assert.strictEqual(L.mergeHeard(M, ai).length, 4, "writing the summary again adds nothing twice");
  assert.deepStrictEqual(L.mergeHeard(rows, []), rows, "an AI answer without any changes nothing");
  assert.deepStrictEqual(L.mergeHeard(undefined, undefined), []);
});
t("only words count as a transcript, not the moments marked", () => {
  assert.strictEqual(L.spoken("★ 0:42\n★ 12:30"), ""); assert.strictEqual(L.spoken("Blood flows.\n\n★ 0:42"), "Blood flows."); assert.strictEqual(L.spoken(null), "");
});
console.log(`lecture-chain: ${n} checks passed`);
