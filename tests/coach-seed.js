// A week of real activity for tests/coach.e2e.js (and its screenshots): three courses, BIOL's grade falling while it gets the
// least study time, CHEM studied most, PSYC with planned sessions missed and a midterm with no Prep Plan, focus sessions that run
// longest in the afternoon, a session tomorrow at 8:00, last week's applied Coach move, and this week's Pro activity (classes
// captured, cards made, Autopilot moves, Quick Checks, a forecast against a mark). The clock is Sunday Dec 13 2026, 4pm, New York.
const TZ = "America/New_York";
const NOW = "2026-12-13T16:00:00-05:00";
const T = (day, h = 12, m = 0) => new Date(`${day}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00-05:00`).getTime();
const idAt = (day, h, k) => T(day, h).toString(36) + k;
const mark = (id, title, cid, due, got, w, type) => ({id, title, courseId: cid, type: type || "Quiz", due, start: due, weight: w, status: "done", doneAt: T(due, 18), created: T("2026-09-01"), mark: {got, outOf: 100}, priority: "med"});
const wl = (d, m, h = 15) => ({id: "w" + d + h + m, d, m, k: "focus", at: T(d, h)});
function SEED(){
  const tasks = [
    // BIOL: falling marks
    mark("b1", "Quiz 1", "c1", "2026-10-02", 88, 10), mark("b2", "Quiz 2", "c1", "2026-10-23", 84, 10), mark("b3", "Lab 1", "c1", "2026-11-13", 76, 10, "Lab"), mark("b4", "Quiz 3", "c1", "2026-12-09", 71, 10),
    // CHEM: rising
    mark("h1", "Problem Set 1", "c2", "2026-10-05", 70, 10, "Assignment"), mark("h2", "Problem Set 2", "c2", "2026-11-02", 78, 10, "Assignment"), mark("h3", "Quiz 4", "c2", "2026-12-01", 86, 10),
    // PSYC: steady
    mark("p1", "Essay 1", "c3", "2026-10-20", 81, 20, "Assignment"), mark("p2", "Response Paper", "c3", "2026-11-20", 82, 20, "Assignment"),
    // this week's study time: CHEM 3h, BIOL 25m (task work logs); PSYC by focus timer with no task (focus log)
    {id: "w1", title: "Problem Set 5", courseId: "c2", type: "Assignment", due: "2026-12-16", start: "2026-12-08", hours: 4, status: "todo", priority: "med", weight: 5, created: T("2026-12-01"), workLog: [wl("2026-12-08", 60), wl("2026-12-10", 70), wl("2026-12-12", 50)]},
    {id: "w2", title: "Read chapter 9", courseId: "c1", type: "Reading", due: "2026-12-11", start: "2026-12-10", hours: 1, status: "done", doneAt: T("2026-12-11", 20), created: T("2026-12-01"), workLog: [wl("2026-12-11", 25, 19)]},
    // PSYC: 3 planned sessions this week, one done, two missed
    {id: "ps1", title: "PSYC 1100: Memory review", courseId: "c3", type: "Study", due: "2026-12-08", start: "2026-12-08", hours: 1, status: "done", doneAt: T("2026-12-08", 15), created: T("2026-12-01")},
    {id: "ps2", title: "PSYC 1100: Learning review", courseId: "c3", type: "Study", due: "2026-12-10", start: "2026-12-10", hours: 1, status: "todo", priority: "med", created: T("2026-12-01")},
    {id: "ps3", title: "PSYC 1100: Chapter 8 notes", courseId: "c3", type: "Study", due: "2026-12-11", start: "2026-12-11", hours: 1, status: "todo", priority: "med", created: T("2026-12-01")},
    // the CHEM final has a Prep Plan: its session tomorrow is at 8:00
    {id: "cx", title: "CHEM Final", courseId: "c2", type: "Exam", due: "2026-12-21", start: "2026-12-21", status: "todo", priority: "high", created: T("2026-11-01"),
      prep: {v: 1, topics: [{id: "tA", name: "Equilibrium", conf: "ok", links: []}, {id: "tB", name: "Kinetics", conf: "weak", links: []}], intensity: 90, examDue: "2026-12-21", createdAt: 1, updatedAt: 1},
      checks: {tA: {quick: {at: T("2026-12-10", 16), right: 4, total: 5}}, tB: {quick: {at: T("2026-12-12", 16), right: 2, total: 5}}}, tbChecks: {tB: {at: T("2026-12-11", 17), right: 3, total: 6, conf: "weak"}}},
    {id: "cs1", title: "CHEM Final: Kinetics (practice questions)", courseId: "c2", type: "Study", due: "2026-12-14", start: "2026-12-14", hours: 0.75, slot: "08:00", status: "todo", priority: "med", prepFor: "cx", kind: "questions", topic: "Kinetics", topicId: "tB", studyKind: "questions", created: T("2026-12-01")},
    {id: "cs2", title: "CHEM Final: Equilibrium (flashcards)", courseId: "c2", type: "Study", due: "2026-12-16", start: "2026-12-16", hours: 0.5, status: "todo", priority: "med", prepFor: "cx", kind: "cards", topic: "Equilibrium", topicId: "tA", studyKind: "cards", created: T("2026-12-01")},
    // the PSYC midterm has no Prep Plan
    {id: "px", title: "PSYC Midterm", courseId: "c3", type: "Exam", due: "2026-12-22", start: "2026-12-22", status: "todo", priority: "high", weight: 25, created: T("2026-11-01")},
    // a BIOL midterm last week, forecast against result
    {id: "bx", title: "BIOL Midterm", courseId: "c1", type: "Exam", due: "2026-12-09", start: "2026-12-09", status: "done", doneAt: T("2026-12-09", 12), weight: 20, created: T("2026-10-01"), mark: {got: 74, outOf: 100}, readySnap: {at: T("2026-12-09", 11), measured: 70, forecast: 78}},
    // last week's Coach move: 2 BIOL sessions, one done
    {id: "cb1", title: "Study BIOL 1200", courseId: "c1", type: "Study", due: "2026-12-02", start: "2026-12-02", hours: 0.75, status: "done", doneAt: T("2026-12-02", 17), created: T("2026-12-01"), coach: "course"},
    {id: "cb2", title: "Study BIOL 1200", courseId: "c1", type: "Study", due: "2026-12-04", start: "2026-12-04", hours: 0.75, status: "todo", priority: "med", created: T("2026-12-01"), coach: "course"},
    // more of this week, for What got done
    {id: "o1", title: "CHEM lab report", courseId: "c2", type: "Lab", due: "2026-12-11", start: "2026-12-09", hours: 2, status: "done", doneAt: T("2026-12-11", 14), created: T("2026-12-01")},
    {id: "o2", title: "PSYC discussion post", courseId: "c3", type: "Other", due: "2026-12-12", hours: 0.5, status: "done", doneAt: T("2026-12-12", 11), created: T("2026-12-01")}
  ];
  const focusLog = [];
  // afternoons run long, mornings short (last 30 days)
  [["2026-11-20", 15, 55, "c2"], ["2026-11-24", 14, 60, "c2"], ["2026-11-27", 16, 50, "c3"], ["2026-12-01", 9, 20, "c3"], ["2026-12-03", 10, 25, "c2"], ["2026-12-05", 8, 20, "c1"],
   ["2026-12-09", 14, 45, "c3"], ["2026-12-12", 15, 45, "c3"]].forEach(([d, h, m, c]) => focusLog.push({d, h, m, c, t: ""}));
  const focusDays = {}; focusLog.forEach(x => { focusDays[x.d] = (focusDays[x.d] || 0) + x.m; });
  tasks.forEach(t => (t.workLog || []).forEach(e => { focusDays[e.d] = (focusDays[e.d] || 0) + e.m; }));
  const cards = [];
  for (let i = 0; i < 12; i++) cards.push({id: idAt(i < 7 ? "2026-12-10" : "2026-12-12", 14 + (i % 3), "c" + i), front: "Term " + (i + 1), back: "Meaning " + (i + 1), box: 0, due: "", seen: 0, right: 0, wrong: 0});
  cards.push({id: idAt("2026-11-10", 14, "old"), front: "Old", back: "Card", box: 2, due: "", seen: 2, right: 2, wrong: 0});
  const files = [
    {id: "f1", name: "BIOL Lecture 22", courseId: "c1", folderId: "lectures", kind: "file", created: T("2026-12-08", 10), updated: T("2026-12-08", 11)},
    {id: "f2", name: "CHEM Lecture 21", courseId: "c2", folderId: "lectures", kind: "file", created: T("2026-12-10", 10), updated: T("2026-12-10", 11)},
    {id: "f3", name: "CHEM Lecture 20", courseId: "c2", folderId: "lectures", kind: "file", created: T("2026-11-30", 10), updated: T("2026-11-30", 11)}];
  return {v: 2, updated: 1,
    courses: [{id: "c1", name: "Biology", code: "BIOL 1200", color: "#1E9E74"}, {id: "c2", name: "Chemistry", code: "CHEM 1010", color: "#3B6FE0"}, {id: "c3", name: "Psychology", code: "PSYC 1100", color: "#B86A00"}],
    decks: [{id: "d1", name: "Chemistry terms", courseId: "c2", created: 1, cards, quizzes: []}],
    files,
    settings: {capacity: 15, dailyHours: 3, focusLog, focusDays,
      autopilot: {hist: [{day: "2026-12-10", id: "r1", asked: 0, g: [{id: "cx", k: "exam", n: 2, fits: 1, un: 0}]}, {day: "2026-12-12", id: "r2", asked: 0, g: [{id: "w1", k: "task", n: 1, fits: 1, un: 0}]}]},
      coach: {applied: [{key: "course:c1", k: "course", wk: "2026-11-30", day: "2026-12-01", at: T("2026-12-01", 18), cid: "c1", id: "", ids: ["cb1", "cb2"], title: "", base: {min: 20, mark: {id: "b3", title: "Lab 1", pct: 76, at: T("2026-11-13", 18)}, n: 2}, label: "Added 2 BIOL 1200 sessions, on Wed and Fri", mode: "add"}]}},
    tasks};
}
module.exports = {SEED, NOW, TZ, T};
