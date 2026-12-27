// Curves (90-grades.js GCURVE, 01-syllabus.js curveHint): a mark's curve, a course's curve and the class-average estimate,
// read from the source so they're tested on their own.
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = f => fs.readFileSync(path.join(__dirname, "..", "src", "js", f), "utf8");
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert(i >= 0 && j > i, "marker " + a); return s.slice(i + a.length, j); };
const G = new Function(between(src("90-grades.js"), "/*GCURVE-START*/", "/*GCURVE-END*/") + "; return GCURVE;")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ": " + JSON.stringify(a));

// typed after a mark
eq(G.split("62/100 curved to 71"), {rest: "62/100", curve: {k: "to", v: 71}}, "curved to");
eq(G.split("62/100 -> 71"), {rest: "62/100", curve: {k: "to", v: 71}}, "an arrow");
eq(G.split("62/100, curve +8"), {rest: "62/100", curve: {k: "add", v: 8}}, "curve +8");
eq(G.split("62/100 +8 curve"), {rest: "62/100", curve: {k: "add", v: 8}}, "+8 curve");
eq(G.split("62/100 curved by 8 points"), {rest: "62/100", curve: {k: "add", v: 8}}, "curved by 8 points");
eq(G.split("31/50 top score 44"), {rest: "31/50", curve: {k: "top", v: 44}}, "top score");
eq(G.split("17/20 - 10% late, curved to 19"), {rest: "17/20 - 10% late", curve: {k: "to", v: 19}}, "after a late penalty");
ok(G.split("88%") === null && G.split("B+") === null && G.split("43/50") === null, "a plain mark has no curve");

// a mark's curved score
ok(G.got({got: 62, outOf: 100, curve: {k: "to", v: 71}}) === 71, "curved score posted");
ok(G.got({got: 62, outOf: 100, curve: {k: "add", v: 8}}) === 70, "points added");
ok(Math.abs(G.got({got: 31, outOf: 50, curve: {k: "top", v: 44}}) - 35.2273) < 1e-3, "top score becomes full marks: 31/44 of 50");
ok(G.got({got: 80, outOf: 100, curve: {k: "to", v: 70}}) === 80, "a curve never lowers a mark");
ok(G.got({got: 95, outOf: 100, curve: {k: "add", v: 70}}) === 150, "it stops at 150%");
ok(G.got({got: 62, outOf: 100}) === null && G.got({got: 100, outOf: 100, pf: "pass", curve: {k: "add", v: 5}}) === null, "no curve, or a Pass mark: none");
ok(G.normMark({k: "add", v: -3}) === null && G.normMark({k: "top", v: 0}) === null && G.normMark({k: "zz", v: 3}) === null, "bad curves are dropped");

// a course's curve
eq(G.norm({k: "add", n: 3}), {k: "add", n: 3, src: "user"}, "points on the final grade");
eq(G.norm({k: "cut", n: "4", src: "syllabus"}), {k: "cut", n: 4, src: "syllabus"}, "cutoffs lower");
eq(G.norm({k: "mean", to: 80, avg: 71}), {k: "mean", to: 80, avg: 71, src: "user"}, "to a class average");
ok(G.norm({k: "add", n: 0}) === null && G.norm({k: "cut", n: 60}) === null && G.norm({k: "mean"}) === null && G.norm(null) === null, "bad course curves are dropped");
const sc = [["A", 93], ["B", 83], ["C", 73], ["D", 63], ["F", 0]];
eq(G.scaleWith(sc, {k: "cut", n: 4}), [["A", 89], ["B", 79], ["C", 69], ["D", 59], ["F", 0]], "every cutoff 4 lower, F stays at 0");
eq(G.scaleWith(sc, {k: "add", n: 4}), sc, "an added-points curve leaves the scale alone");
ok(G.passWith(60, {k: "cut", n: 4}) === 56 && G.passWith(60, {k: "add", n: 4}) === 60 && G.passWith(2, {k: "cut", n: 4}) === 0, "the pass mark moves with a cut");
ok(G.sure({k: "add", n: 3}) === 3 && G.sure({k: "cut", n: 3}) === 0 && G.sure({k: "mean", to: 80}) === 0 && G.sure(null) === 0, "only added points are certain");

// the class-average estimate
eq(G.estimate({k: "mean", to: 80, avg: 71}, []), {pts: 9, avg: 71, from: "typed", n: 0}, "from a typed class average");
eq(G.estimate({k: "mean", to: 80, avg: 71}, [{w: 10, mean: 70}, {w: 30, mean: 74}]), {pts: 7, avg: 73, from: "school", n: 2}, "the school site's class means win, weighted like the grade");
eq(G.estimate({k: "mean", to: 70, avg: 75}, []), {pts: 0, avg: 75, from: "typed", n: 0}, "a class already over the target gets no curve");
ok(G.estimate({k: "mean", to: 80}, []) === null && G.estimate({k: "add", n: 3}, []) === null, "no average, or not a mean curve: no estimate");

// a syllabus that says it's curved
const sy = src("01-syllabus.js"), hi = sy.indexOf("function curveHint("), hj = sy.indexOf("\n  }\n", hi);
assert(hi > 0 && hj > hi, "curveHint in 01-syllabus.js");
const hint = new Function(sy.slice(hi, hj + 4) + "; return curveHint;")();
ok(/curved/.test(hint("Grading\nFinal grades may be curved at the instructor's discretion.\nAttendance is required.")), "a grading sentence with 'curved' is found");
ok(/curve/.test(hint("The midterm average will be curve adjusted to a B-.")), "an exam curve");
ok(hint("We study the learning curve of new skills. The demand curve slopes down. Grades: A 93.") === "", "a learning curve or a demand curve isn't a grading curve");
ok(hint("No curves are drawn here.") === "", "curves with nothing about grades");

console.log(`grade-curve.test: ${n} checks passed`);
