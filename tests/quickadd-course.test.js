// node tests/quickadd-course.test.js
// Quick add: which course a typed sentence means (initials, everyday nicknames, the start of a course's words), and a weekday
// typed on that same weekday (the capture core in 75-capture.js, between CAPTURE-START and CAPTURE-END). Today is Friday 4 December 2026.
const assert = require("assert");
const src = require("../scripts/app-files").source();
const CAP = new Function(src.slice(src.indexOf("/* CAPTURE-START"), src.indexOf("/* CAPTURE-END */")) + "; return CAP;")();
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };
const TODAY = "2026-12-04";
const courses = [
  {id: "os", code: "CS 3410", name: "Operating Systems"},
  {id: "dsa", code: "CMPT 225", name: "Data Structures and Algorithms"},
  {id: "oc", code: "CHM 2210", name: "Organic Chemistry I"},
  {id: "c1", code: "MATH 151", name: "Calculus I"},
  {id: "c2", code: "MATH 152", name: "Calculus II"},
  {id: "la", code: "MATH 221", name: "Linear Algebra"},
  {id: "de", code: "MATH 250", name: "Differential Equations"},
  {id: "ush", code: "HIST 11", name: "AP US History"},
  {id: "psy", code: "PSY 100", name: "Intro to Psychology"},
  {id: "ant", code: "ANT 101", name: "Cultural Anthropology"},
  {id: "gov", code: "PS 110", name: "American Government"}
];
const P = (s, cs) => CAP.parseLine(s, {today: TODAY, courses: cs || courses});
const row = (s, cs) => { const d = P(s, cs); return [d.courseId, d.title, d.due]; };

t("initials of a course's name", () => {
  assert.deepStrictEqual(row("os quiz friday"), ["os", "Quiz", "2026-12-11"], "os is Operating Systems, and friday on a Friday is next Friday");
  assert.deepStrictEqual(row("dsa hw 3 fri"), ["dsa", "Homework 3", "2026-12-11"], "dsa is Data Structures and Algorithms");
  assert.strictEqual(P("finish the os assignment mon").courseId, "os", "initials in the middle of the sentence");
  assert.strictEqual(CAP.matchCourse("os", [{id: "x", name: "Intro to Operating Systems"}]).course.id, "x", "Intro to is skipped");
  assert.strictEqual(CAP.matchCourse("oc quiz", [{id: "x", name: "Organic Chemistry"}]).course.id, "x");
});

t("everyday nicknames", () => {
  [["orgo exam mon", "oc"], ["ochem quiz fri", "oc"], ["o chem quiz fri", "oc"], ["lin alg pset fri", "la"], ["linalg pset fri", "la"], ["diffeq hw fri", "de"], ["diff eq hw fri", "de"],
   ["ode hw fri", "de"], ["apush essay fri", "ush"], ["psych reading fri", "psy"], ["anth paper fri", "ant"], ["anthro paper fri", "ant"], ["gov essay fri", "gov"], ["ds lab fri", "dsa"],
   ["data structures lab fri", "dsa"]].forEach(([s, id]) => assert.strictEqual(P(s).courseId, id, s));
  const more = [{id: "chem", code: "CH 101", name: "General Chemistry"}, {id: "bio", code: "LS 7A", name: "Cell Biology"}, {id: "eco", code: "EC 1", name: "Principles of Economics"},
    {id: "st", code: "MA 2", name: "Statistics for Scientists"}, {id: "cs", code: "COMP 110", name: "Intro to Computer Science"}, {id: "ph", code: "PY 205", name: "Physics I"},
    {id: "phil", code: "HUM 3", name: "Philosophy of Mind"}, {id: "soc", code: "SS 10", name: "Sociology"}];
  [["chem lab fri", "chem"], ["bio quiz fri", "bio"], ["econ pset fri", "eco"], ["stats hw fri", "st"], ["comp sci project fri", "cs"], ["compsci project fri", "cs"], ["cs project fri", "cs"],
   ["phys lab fri", "ph"], ["philo essay fri", "phil"], ["phil essay fri", "phil"], ["soc reading fri", "soc"]].forEach(([s, id]) => assert.strictEqual(P(s, more).courseId, id, s));
  assert.strictEqual(P("lin alg pset fri").title, "Problem Set", "a two-word nickname leaves the title");
  assert.strictEqual(P("apush essay fri").title, "Essay");
});

t("calc: one calculus course is matched, two need the level", () => {
  const one = [{id: "c2", code: "MATH 152", name: "Calculus II"}];
  assert.strictEqual(P("calc hw fri", one).courseId, "c2");
  const amb = CAP.matchCourse("calc hw", courses); assert.strictEqual(amb.course, null, "Calculus I and II: no guess"); assert.deepStrictEqual(amb.ambiguous.sort(), ["c1", "c2"]);
  assert.ok(P("calc hw fri").flags.includes("course") && !P("calc hw fri").confident, "and the student is asked");
  assert.deepStrictEqual(row("calc 2 hw fri"), ["c2", "Homework", "2026-12-11"], "calc 2 is Calculus II");
  assert.strictEqual(P("calc ii hw fri").courseId, "c2"); assert.strictEqual(P("calc 1 hw fri").courseId, "c1");
});

t("only an unambiguous match is kept", () => {
  const two = [{id: "a", code: "CS 3410", name: "Operating Systems"}, {id: "b", code: "CHEM 330", name: "Organic Synthesis"}];
  const m = CAP.matchCourse("os quiz", two); assert.strictEqual(m.course, null, "two courses with the same initials: no guess"); assert.deepStrictEqual(m.ambiguous.sort(), ["a", "b"]);
  const d = P("os quiz fri", two); assert.strictEqual(d.courseId, ""); assert.ok(d.flags.includes("course")); assert.ok(!d.confident);
  const ds = [{id: "a", code: "X 1", name: "Data Structures"}, {id: "b", code: "X 2", name: "Data Science"}];
  assert.strictEqual(CAP.matchCourse("ds hw", ds).course, null, "ds for Data Structures or Data Science: no guess");
  assert.strictEqual(CAP.matchCourse("data structures hw", ds).course.id, "a", "spelled out, it is clear");
});

t("a course code is matched first", () => {
  const cs = [{id: "os", code: "CS 3410", name: "Operating Systems"}, {id: "x", code: "OS 200", name: "Ocean Science"}];
  assert.strictEqual(CAP.matchCourse("os quiz", cs).course.id, "x", "the code's letters beat another course's initials");
  assert.strictEqual(P("cs3410 hw fri").courseId, "os"); assert.strictEqual(P("cs 3410 hw fri").courseId, "os");
  const both = [{id: "a", code: "MATH 151", name: "Calculus I"}, {id: "b", code: "MATH 152", name: "Calculus II"}];
  assert.strictEqual(P("math 152 calc hw fri", both).courseId, "b", "a full code settles it");
});

t("words that are part of the title are not taken", () => {
  ["buy milk fri", "lab report fri", "the art project fri", "read chapter 4 fri", "it is due fri", "call mom at 5pm fri", "ap review fri"].forEach(s => assert.strictEqual(P(s).courseId, "", s));
  const cs = [{id: "it", code: "X 1", name: "Information Technology"}, {id: "am", code: "X 2", name: "Applied Mathematics"}];
  ["it is due fri", "am i done fri"].forEach(s => assert.strictEqual(P(s, cs).courseId, "", "everyday words are not initials: " + s));
  assert.strictEqual(P("ode to joy essay fri", [{id: "e", code: "ENGL 2", name: "Romantic Poetry"}]).courseId, "", "a nickname only counts for a course it fits");
  assert.strictEqual(P("study for orgo final 3h", courses).title, "Study for Orgo Final", "a course word inside the title stays");
});

t("existing matching still works", () => {
  const cs = [{id: "c1", code: "BIO101", name: "Intro Biology", aliases: ["bio"]}, {id: "c2", code: "CHEM201", name: "Organic Chemistry"}, {id: "c3", code: "MATH 140", name: "Calculus II"}];
  [["bio quiz fri", "c1"], ["chem201 pset fri", "c2"], ["organic quiz fri", "c2"], ["calculus hw fri", "c3"], ["calc hw fri", "c3"], ["orgo hw fri", "c2"], ["math140 hw fri", "c3"]].forEach(([s, id]) => assert.strictEqual(P(s, cs).courseId, id, s));
});

t("a weekday typed on that weekday is a week out (this <weekday> is today); next <weekday> is a week out", () => {
  [["essay due friday", "2026-12-11"], ["essay due fri", "2026-12-11"], ["quiz Friday 2pm", "2026-12-11"], ["quiz this friday", TODAY], ["quiz next friday", "2026-12-11"], ["quiz next fri", "2026-12-11"],
   ["quiz sat", "2026-12-05"], ["quiz thursday", "2026-12-10"], ["quiz mon", "2026-12-07"], ["quiz next mon", "2026-12-07"]].forEach(([s, due]) => assert.strictEqual(P(s).due, due, s));
  assert.ok(!P("essay due this friday").flags.includes("past"));
  // every weekday on its own day
  ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05"].forEach(day => {
    const name = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"][CAP.dow(day)];
    assert.strictEqual(CAP.parseLine("hw this " + name, {today: day, courses: []}).due, day, "this " + name + " on a " + name);
    assert.strictEqual(CAP.parseLine("hw " + name.slice(0, 3), {today: day, courses: []}).due, CAP.addDays(day, 7), name.slice(0, 3) + " on a " + name + " is a week out");
    assert.strictEqual(CAP.parseLine("hw next " + name, {today: day, courses: []}).due, CAP.addDays(day, 7), "next " + name + " on a " + name);
  });
});

console.log(`quickadd-course.test: ${n} groups passed`);
