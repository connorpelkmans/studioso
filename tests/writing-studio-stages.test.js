// node tests/writing-studio-stages.test.js
// Writing Studio's stages (STAGE: the length asked for, the stage a paper is at, its line and progress) and Rubric Check's likely
// score, fixes order, saved runs and the change since the last run (the pure parts)
const assert = require("assert");
const s = require("../scripts/app-files").source();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const between = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert(i >= 0 && j > i, "marker " + a); return s.slice(i + a.length, j); };
const STAGE = new Function(between("/*STAGE-START*/", "/*STAGE-END*/") + ";return STAGE;")();
const RBC = new Function(between("/*RUBRIC-START*/", "/*RUBRIC-END*/") + ";return RBC;")();
const lines = new Function("DAYMS", between("/*GXP-START*/", "/*GXP-END*/") + ";return GXP.rubricLines;")(864e5);

/* The length the assignment asks for */
const g = t => JSON.stringify(STAGE.goal(t));
ok(g("Write a 1,500 word essay on urban heat.") === JSON.stringify({lo: 1350, hi: 1650, aim: 1500, how: "about"}), "\"1,500 word\": about 1,500 (within 10%): " + g("Write a 1,500 word essay"));
ok(g("Final draft (900-1100 words). Rubric: ...") === JSON.stringify({lo: 900, hi: 1100, aim: 900, how: "range"}), "a range: " + g("(900-1100 words)"));
ok(STAGE.goal("between 1,200 and 1,500 words").how === "range" && STAGE.goal("1200 to 1500 words").lo === 1200, "between ... and ..., and ... to ...");
ok(g("at least 1200 words") === JSON.stringify({lo: 1200, hi: 0, aim: 1200, how: "min"}) && STAGE.goal("Minimum of 2,000 words").lo === 2000, "a minimum");
ok(g("no more than 800 words") === JSON.stringify({lo: 0, hi: 800, aim: 800, how: "max"}) && STAGE.goal("Max 500 words.").hi === 500, "a maximum");
ok(STAGE.goal("a 2000-word research paper").aim === 2000, "a 2000-word paper");
ok(STAGE.goal("Cite at least 4 sources. Due Friday.") === null && STAGE.goal("Read pages 100-200") === null && STAGE.goal("Chapter 12 words") === null, "no length: nothing made up");
ok(STAGE.given(1500).aim === 1500 && STAGE.given(-1) === null && STAGE.given(0) === null && STAGE.given(50) === null, "a length the student gave");
ok(STAGE.goalTxt(STAGE.goal("1,500 words")) === "1,500" && STAGE.goalTxt(STAGE.goal("900-1100 words")) === "900 to 1,100" && STAGE.goalTxt(STAGE.goal("at least 1200 words")) === "at least 1,200", "said plainly");
ok(STAGE.inRange(1480, STAGE.goal("1,500 words")) && !STAGE.inRange(1200, STAGE.goal("1,500 words")) && !STAGE.inRange(900, STAGE.goal("no more than 800 words")) && STAGE.inRange(5000, STAGE.goal("at least 1200 words")), "in range");
ok(STAGE.pct(820, STAGE.goal("1,500 words")) === 55 && STAGE.pct(3000, STAGE.goal("1,500 words")) === 95 && STAGE.pct(0, STAGE.goal("1,500 words")) === null && STAGE.pct(800, null) === null, "progress from words: never 100, nothing without a length");

/* The stage */
const G = STAGE.goal("1,500 words");
let x = STAGE.of({});
ok(x.key === "research" && x.line === "Research: no sources yet" && x.steps.map(s => s.state).join() === "now,todo,todo,todo,todo", "nothing yet: Research");
x = STAGE.of({src: 2, min: 5, q: 1});
ok(x.key === "research" && x.line === "Research: 2 of 5 sources", "sources short of what the assignment asks for: " + x.line);
x = STAGE.of({src: 5, min: 5, q: 3});
ok(x.key === "outline" && x.steps[0].state === "done" && x.line === "Outline: no outline yet", "enough sources: Outline");
x = STAGE.of({src: 5, secs: 3, placed: 0, filled: 0});
ok(x.key === "outline" && x.line === "Outline: 3 sections, 0 quotes placed", "an empty outline is still the outline: " + x.line);
x = STAGE.of({src: 5, secs: 3, placed: 2, filled: 2});
ok(x.key === "draft" && x.line === "Draft: not started", "an outline with quotes placed: Draft");
x = STAGE.of({src: 5, secs: 3, placed: 2, words: 820, goal: G});
ok(x.key === "draft" && x.line === "Draft: 820 of 1,500 words" && x.steps.map(s => s.state).join() === "done,done,now,todo,todo", "the draft against its length: " + x.line);
x = STAGE.of({words: 820, goal: STAGE.goal("no more than 800 words")});
ok(x.sub.draft === "820 words, at most 800" && x.key === "check", "a maximum is said as one, and past 90% of it the draft is ready to check: " + x.sub.draft);
x = STAGE.of({words: 600});
ok(x.key === "draft" && x.line === "Draft: 600 words" && x.steps[0].state === "todo", "no length: words alone, and an earlier stage skipped isn't shown done");
x = STAGE.of({src: 5, words: 1420, goal: G});
ok(x.key === "check" && x.line === "Check: citations not checked yet", "long enough: Check");
x = STAGE.of({src: 5, words: 1420, goal: G, chk: {err: 2}});
ok(x.key === "check" && x.line === "Check: 2 citations to fix", "citations to fix");
x = STAGE.of({src: 5, words: 1420, goal: G, chk: {err: 0}, rub: true});
ok(x.key === "check" && x.line === "Check: Rubric Check next", "the rubric still to check");
x = STAGE.of({src: 5, words: 1420, goal: G, chk: {err: 0}, rub: true, rubRun: true});
ok(x.key === "submit" && x.line === "Submit: ready to hand in" && x.steps[3].state === "done", "both checks done: Submit");
x = STAGE.of({words: 600, chk: {err: 0}});
ok(x.key === "submit", "no length and no rubric: a clean check of the draft is enough");
x = STAGE.of({done: true, words: 1400});
ok(x.key === "done" && x.line === "Submitted" && x.steps.every(s => s.state === "done"), "done: Submitted");

/* Rubric Check: the likely score */
const rows = [{n: 1, t: "Thesis (20 points)", pts: 20, status: "Strong"}, {n: 2, t: "Sources", pts: 20, status: "Weak"}, {n: 3, t: "Counterargument", pts: 20, status: "Missing"}, {n: 4, t: "Organization", pts: 20, status: "OK"}, {n: 5, t: "Grammar", pts: 20, status: "Strong"}];
let sc = RBC.score(rows, []);
ok(sc.exact && sc.max === 100 && sc.lo === 61 && sc.hi === 78 && sc.mid === 70 && sc.pct.mid === 70, "points on every criterion: a number out of the total, with its range: " + JSON.stringify(sc));
sc = RBC.score(rows.map(r => Object.assign({}, r, {pts: null})), []);
ok(!sc.exact && !sc.pts && sc.lo === 61 && sc.hi === 78, "no points: only a range in percent");
sc = RBC.score(rows.slice(0, 4), [{t: "Grammar", pts: 20}]);
ok(!sc.exact && sc.pts && sc.lo === 43 && sc.hi === 78, "a criterion not checked widens the range and there is no single number: " + JSON.stringify(sc));
ok(RBC.score([], []) === null, "nothing checked: no score");
/* Fixes, most points at risk first */
const fx = RBC.fixes([{n: 1, t: "A", pts: 10, status: "Missing"}, {n: 2, t: "B", pts: 40, status: "Weak"}, {n: 3, t: "C", pts: 20, status: "Strong"}, {n: 4, t: "D", pts: 30, status: "OK"}]);
ok(fx.map(r => r.t).join() === "B,A,D", "fixes: most points at risk first, Strong left out: " + fx.map(r => r.t).join());
ok(RBC.fixes(rows.map(r => Object.assign({}, r, {pts: null}))).map(r => r.status).join() === "Missing,Weak,OK", "without points: Missing, then Weak, then OK");
ok(RBC.nameOf({t: "Thesis (20 points): clear", pts: 20}) === "Thesis: clear", "a criterion's name without its points");
/* Runs kept on the task, and what changed */
const r1 = RBC.pack({summary: "s", rows, skipped: 0}, {at: 1000, h: "a", words: 900, unchecked: []});
const better = rows.map(r => r.n === 3 ? Object.assign({}, r, {status: "OK", quote: "q", tip: "t"}) : r);
const r2 = RBC.pack({summary: "s2", rows: better, skipped: 0}, {at: 2000, h: "b", words: 1100, unchecked: []});
let runs = RBC.keep([], r1); runs = RBC.keep(runs, r2);
ok(runs.length === 2 && runs[1].rows[2].tip === "t" && runs[0].rows[0].tip === undefined && runs[0].sc.mid === 70, "the newest run is kept whole, older ones by level");
for (let i = 0; i < 6; i++) runs = RBC.keep(runs, Object.assign({}, r2, {at: 3000 + i}));
ok(runs.length === 5 && runs[4].at === 3005, "the last 5 are kept");
const d = RBC.delta(r1, r2);
ok(d.unit === "points" && d.d === 13 && d.up.length === 1 && d.up[0].t === "Counterargument" && d.up[0].from === "Missing" && d.up[0].to === "OK" && !d.down.length, "the change since the last run: " + JSON.stringify(d));
ok(RBC.unpack(r2).rows[2].status === "OK" && RBC.unpack(r2).summary === "s2", "a kept run comes back as a result");
ok(RBC.hash("abc") === RBC.hash("abc") && RBC.hash("abc") !== RBC.hash("abd"), "a draft's hash says whether it changed");
ok(RBC.looks("Rubric\n- Thesis is clear and arguable\n- Evidence from 3 sources", lines) && RBC.looks("- Thesis (20 points)\n- Evidence (30 points)", lines) && !RBC.looks("Write 1500 words about cities.\nUse MLA.", lines), "notes that read like a rubric");

console.log(`writing-studio-stages: ${n} checks passed`);
