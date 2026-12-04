// Unit tests for Pro moments' rules (between MOMENTS-START and MOMENTS-END in src/js/99-pro-moments.js).
// Run: node tests/pro-moments.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const s = fs.readFileSync(path.join(__dirname, "..", "src", "js", "99-pro-moments.js"), "utf8");
const X = new Function(s.slice(s.indexOf("/*MOMENTS-START*/"), s.indexOf("/*MOMENTS-END*/")) + ";return MOMENTS;")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const T = "2026-10-04";

// discovery: until used, turned off, or seen on 7 days
ok(X.open(undefined, T) && X.open({}, T), "new: open");
ok(!X.open({used: 1}, T) && !X.open({off: 1}, T), "used or turned off: closed for good");
const six = ["2026-09-01", "2026-09-02", "2026-09-03", "2026-09-04", "2026-09-05", "2026-09-06"];
ok(X.open({days: six}, T) && !X.open({days: six.concat("2026-09-07")}, T), "seen on 7 days: closed");
ok(X.open({days: six.slice(0, 5).concat(T, "2026-09-09")}, T), "a day it was already seen on today stays open");
let r = X.seen({}, T); r = X.seen(r, T); ok(r.days.length === 1, "a day is counted once");

// Solve: homework-like tasks, not essays, readings or projects
const t = (title, type, extra) => Object.assign({id: "x", title, type: type || "Assignment", due: T, status: "todo"}, extra || {});
ok(X.solveLike(t("Problem Set 4")) && X.solveLike(t("Calc HW 7")) && X.solveLike(t("Chem worksheet")) && X.solveLike(t("Lab 3", "Lab")) && X.solveLike(t("WebAssign 2.3")), "problem-like work: yes");
ok(!X.solveLike(t("History essay")) && !X.solveLike(t("Read chapter 4", "Reading")) && !X.solveLike(t("Group project", "Project")) && !X.solveLike(t("Lab report", "Lab")) && !X.solveLike(t("Presentation slides")), "essays, readings, projects, reports and talks: no");
ok(!X.solveLike(t("Problem Set 4", "Assignment", {status: "done"})) && !X.solveLike(t("Problem Set 4", "Study", {prepFor: "ex1"})) && !X.solveLike(t("Problem Set 4", "Assignment", {due: ""})), "done, a study session or no due date: no");
ok(X.solveDue(t("x", "Assignment", {due: "2026-10-04"}), T) && X.solveDue(t("x", "Assignment", {due: "2026-10-05"}), T) && !X.solveDue(t("x", "Assignment", {due: "2026-10-06"}), T) && !X.solveDue(t("x", "Assignment", {due: "2026-10-03"}), T), "due today or tomorrow");

// Mock Exam: an exam with a plan, 2 to 14 days out, with no mock yet
const ex = (due, extra) => Object.assign({id: "e", title: "Midterm", type: "Exam", due, status: "todo"}, extra || {});
ok(X.mockDue(ex("2026-10-06"), T, true) && X.mockDue(ex("2026-10-18"), T, true), "2 and 14 days out: yes");
ok(!X.mockDue(ex("2026-10-05"), T, true) && !X.mockDue(ex("2026-10-19"), T, true), "1 and 15 days out: no");
ok(!X.mockDue(ex("2026-10-10"), T, false) && !X.mockDue(ex("2026-10-10", {mock: {pct: 70}}), T, true) && !X.mockDue(ex("2026-10-10", {status: "done"}), T, true), "no plan, a mock already, or done: no");

// the lecture card: a class on now, up to 3 classes, Not Now twice ends it
ok(X.classOn({start: "10:00", end: "10:50"}, 9 * 60 + 50) && X.classOn({start: "10:00", end: "10:50"}, 10 * 60 + 49) && !X.classOn({start: "10:00", end: "10:50"}, 9 * 60 + 49) && !X.classOn({start: "10:00", end: "10:50"}, 10 * 60 + 50), "from 10 minutes before to its end");
ok(X.lectureCard({}, "a") && X.lectureCard({classes: ["a", "b"]}, "c") && !X.lectureCard({classes: ["a", "b", "c"]}, "d") && X.lectureCard({classes: ["a", "b", "c"]}, "c"), "three classes, and the one showing stays");
ok(!X.lectureCard({no: 1, lastNo: "a"}, "a") && X.lectureCard({no: 1, lastNo: "a"}, "b") && !X.lectureCard({no: 2}, "c"), "Not Now hides it for that class; twice, for good");
ok(!X.lectureCard({used: 1}, "a") && !X.lectureCard({off: 1}, "a"), "used: never again");
// a class's tile on today's timeline: 15 minutes before, during (with 10 minutes' grace), and 3 hours after
const P = m => X.classPhase(m, 600, 650);
ok(P(584) === "" && P(585) === "before" && P(599) === "before" && P(600) === "on" && P(659) === "on" && P(660) === "after" && P(830) === "after" && P(831) === "", "before, on, after, and nothing outside them");
ok(X.classPhase(600, 600, 600) === "", "a class with no length: nothing");
console.log(`pro-moments.test.js: ${n} checks passed`);
