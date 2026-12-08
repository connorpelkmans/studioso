// Unit tests for Fix This Grade's pure rules (between FIXG-START and FIXG-END in src/js/99-fix-grade.js).
// Run: node tests/fix-grade.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const s = fs.readFileSync(path.join(__dirname, "..", "src", "js", "99-fix-grade.js"), "utf8");
const X = new Function(s.slice(s.indexOf("/*FIXG-START*/"), s.indexOf("/*FIXG-END*/")) + ";return FIXG;")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const near = (a, b) => Math.abs(a - b) < 1e-6;
const T = "2026-12-07";   // a Monday

/* 2. Why: grouped by type, largest first; missed work on its own */
const W = X.why([
  {id: "q1", cat: "Quiz", pts: 1.2}, {id: "m1", cat: "Exam", pts: 5.5}, {id: "q2", cat: "Quiz", pts: 0.8},
  {id: "l1", cat: "Lab", pts: 3}, {id: "a9", cat: "Assignment", pts: 4, missed: true}, {id: "z", cat: "Quiz", pts: 0}]);
ok(W.groups.map(g => g.key).join() === "Exam,missed,Lab,Quiz", "groups largest first: " + W.groups.map(g => g.key + " " + g.pts).join(", "));
ok(near(W.groups[3].pts, 2) && W.groups[3].items.map(x => x.id).join() === "q1,q2", "a group's items add up and come largest first; nothing lost, nothing listed");
ok(near(W.total, 14.5), "total points lost");
ok(X.why([]).groups.length === 0 && X.why(null).total === 0, "nothing lost: no groups");

/* 3. Habits: needs 2 on each side and early at least 5 points better */
const mk = (pct, lead) => ({pct, lead});
ok(X.habit([mk(90, 4), mk(70, 0)]) === null, "1 on each side: left out");
ok(X.habit([mk(90, 4), mk(86, 3), mk(70, 0), mk(30, null), mk(99, 2)]) === null, "2 early but 1 late (no-start-date and 2-day leads don't count): left out");
const h = X.habit([mk(90, 4), mk(86, 3), mk(70, 0), mk(74, 1), mk(60, 2)]);
ok(h && near(h.early, 88) && near(h.late, 72) && h.ne === 2 && h.nl === 2, "2 on each side: early 88% vs late 72%");
ok(X.habit([mk(80, 4), mk(78, 3), mk(77, 0), mk(76, 1)]) === null, "a gap under 5 points: left out");
ok(X.habit([mk(60, 4), mk(62, 3), mk(80, 0), mk(84, 1)]) === null, "early went with worse marks: left out, not turned into advice");

/* 4a. What to work on: payoff = share x room; top 3, then by due date; sessions 1 to 3, less what it has */
const P = X.pick([
  {id: "mid2", title: "Midterm 2", type: "Exam", due: "2026-12-16", share: 25, expect: 78},     // 25 x 22% = 5.5 -> 3 sessions
  {id: "lab3", title: "Lab 3", type: "Lab", due: "2026-12-11", share: 10, expect: 80},          // 10 x 20% = 2 -> 1
  {id: "q4", title: "Quiz 4", type: "Quiz", due: "2026-12-09", share: 2, expect: 70},           // 0.6 -> dropped (4th)
  {id: "ps5", title: "Problem Set 5", type: "Assignment", due: "2026-12-10", share: 15, expect: 85, have: 1},  // 2.25 -> 1, has 1 -> 0
  {id: "far", title: "Final", type: "Exam", due: "2027-01-20", share: 40, expect: 70},          // past 3 weeks: not now
  {id: "old", title: "Old", type: "Exam", due: "2026-12-07", share: 40, expect: 70}], T);       // due today: not plannable
ok(P.map(x => x.id).join() === "ps5,lab3,mid2", "the 3 biggest payoffs, in due-date order: " + P.map(x => x.id + " " + x.payoff.toFixed(2)).join(", "));
const mid = P.find(x => x.id === "mid2");
ok(near(mid.payoff, 5.5) && mid.want === 3 && mid.k === 3, "Midterm 2: 25% of the course x 22 points of room = 5.5, 3 sessions");
ok(P.find(x => x.id === "lab3").k === 1 && P.find(x => x.id === "ps5").k === 0, "Lab 3 gets 1; Problem Set 5 already has its 1");
ok(X.pick([{id: "a", due: "2026-12-10", share: 10, expect: 100}], T).length === 0, "no room above full marks: nothing to plan");

/* 4b. When: before the due date, inside the windows, one a day, sooner deadlines first */
const day = d => d === "2026-12-12" || d === "2026-12-13" ? {windows: [], room: 0}            // a weekend away
  : d === "2026-12-09" ? {windows: [{s: 600, e: 700}], room: 200}                             // only a morning window
  : d === "2026-12-10" ? {windows: [{s: 960, e: 1380}], room: 20}                             // no study budget left
  : {windows: [{s: 480, e: 720}, {s: 840, e: 1380}], room: 180};
const items = [{id: "lab3", due: "2026-12-11", k: 1}, {id: "mid2", due: "2026-12-16", k: 3}];
const R = X.place(items, {today: T, len: 60, day});
ok(R.sessions.length === 4 && R.short.length === 0, "all 4 sessions fit: " + R.sessions.map(x => x.id + "@" + x.date + " " + x.s).join(", "));
ok(R.sessions.every(x => x.date < items.find(i => i.id === x.id).due && x.date >= T), "every session is before its due date, from today on");
ok(R.sessions.every(x => { const w = day(x.date).windows; return w.some(v => x.s >= v.s && x.e <= v.e); }), "every session is inside a free window (study hours less commitments)");
ok(new Set(R.sessions.map(x => x.date)).size === R.sessions.length, "one Fix This Grade session a day");
ok(!R.sessions.some(x => ["2026-12-10", "2026-12-12", "2026-12-13"].includes(x.date)), "no session on a day without budget or without free time");
ok(R.sessions.filter(x => x.date !== "2026-12-09").every(x => x.s === 900 && x.e === 960), "afternoon first: 3:00-4:00 PM when it fits");
const nine = R.sessions.find(x => x.date === "2026-12-09"); ok(!nine || (nine.s === 600 && nine.e === 660), "else the earliest time that fits");
const lab = R.sessions.find(x => x.id === "lab3"); ok(lab && lab.date < "2026-12-11", "the sooner deadline gets its session first: " + (lab && lab.date));
const tight = X.place([{id: "q", due: "2026-12-08", k: 2}], {today: T, len: 60, day: () => ({windows: [{s: 900, e: 1000}], room: 45})});
ok(tight.sessions.length === 1 && tight.sessions[0].min === 45 && tight.short[0].got === 1 && tight.short[0].want === 2, "a short day gives a shorter session (45 min), and what didn't fit is reported");
ok(X.place([{id: "q", due: "2026-12-08", k: 1}], {today: T, len: 60, day: () => ({windows: [{s: 900, e: 920}], room: 300})}).sessions.length === 0, "under 30 free minutes: no session");
ok(X.carve([{s: 480, e: 1380}], [{s: 600, e: 660}], 10).map(w => w.s + "-" + w.e).join() === "480-590,670-1380", "other pinned study is cut out with a break on each side");

// Targets: the same lift above each item's usual mark, capped at 100, solved for the average needed
{
  const T = X.targets([{id: "p3", share: 10, expect: 71}, {id: "fin", share: 20, expect: 75}], 2570 / 30);
  ok(T.reach && T.items.map(x => x.target).join() === "83,87" && Math.round(T.lift) === 12, "targets: 12 points above 71% and 75% -> 83%, 87%");
  const C = X.targets([{id: "a", share: 10, expect: 95}, {id: "b", share: 10, expect: 60}], 90);
  ok(C.items.find(x => x.id === "a").target === 100 && C.items.find(x => x.id === "b").target === 80, "a capped item's shortfall goes to the other: 100% and 80% average 90%");
  const K = X.targets([{id: "a", share: 10, expect: 90}], 80);
  ok(K.items[0].target === 90 && K.lift === 0, "the usual mark already gets there: aim for the usual");
  const O = X.targets([{id: "a", share: 10, expect: 70}], 104);
  ok(!O.reach && O.items[0].target === 100, "out of reach: full marks");
}
console.log(`\n${n} passed`);
