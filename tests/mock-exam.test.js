// Unit tests for Mock Exam's pure code (between MOCK-START and MOCK-END in src/js/99-mock-exam.js).
// Run: node tests/mock-exam.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const s = fs.readFileSync(path.join(__dirname, "..", "src", "js", "99-mock-exam.js"), "utf8");
const X = new Function(s.slice(s.indexOf("/*MOCK-START*/"), s.indexOf("/*MOCK-END*/")) + ";return MOCK;")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); }, eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };

// the Prep Plan's exam format, as students type it
eq(X.parseFormat("20 questions, 45 minutes"), {n: 20, minutes: 45, asked: 20}, "20 questions, 45 minutes");
eq(X.parseFormat("60 questions, 2 hours"), {n: 40, minutes: 80, asked: 60}, "a longer real exam: 40 questions with their share of the time");
eq(X.parseFormat("1.5 hr"), {n: null, minutes: 90, asked: null}, "only a time");
eq(X.parseFormat("1 hour 30 min, 30 MCQ"), {n: 30, minutes: 90, asked: 30}, "hours and minutes together");
eq([X.parseFormat("25 questions, 1h15min").minutes, X.parseFormat("2h30m").minutes, X.parseFormat("2hrs30").minutes, X.parseFormat("1 hr 30").minutes, X.parseFormat("1h30").minutes, X.parseFormat("2 1/2 hours").minutes, X.parseFormat("2½ hours").minutes], [75, 150, 150, 90, 90, 150, 150], "hours and minutes run together, and a half hour");
eq(X.parseFormat("60 questions, 2h30m"), {n: 40, minutes: 100, asked: 60}, "a longer real exam in 2h30m: its share of the time");
eq([X.parseFormat("2 hours 40 questions").minutes, X.parseFormat("3 hours, 50 MCQ").minutes, X.parseFormat("1 hour").minutes], [120, 145, 60], "the question count isn't read as minutes");
eq(X.parseFormat("essays"), {n: null, minutes: null, asked: null}, "nothing to read");
eq(X.parseFormat(""), {n: null, minutes: null, asked: null}, "empty");
eq(X.parseFormat("12 questions"), {n: 10, minutes: null, asked: 12}, "the count snaps to one the app offers");
eq([X.defaultMinutes(10), X.defaultMinutes(20), X.defaultMinutes(40)], [15, 30, 60], "a minute and a half a question by default");

const topics = [{id: "t1", name: "Kinematics"}, {id: "t2", name: "Forces"}, {id: "t3", name: "Waves"}];
eq(X.topicOf("kinematics", topics), "t1", "a topic by name, any case");
eq(X.topicOf("Forces and Newton's laws", topics), "t2", "a longer name that contains the topic");
eq(X.topicOf("Thermodynamics", topics), "", "an unknown topic is none");
eq(X.topicOf("", topics), "", "no topic is none");

const q = (id, type, correct, topic, answer) => ({id, type, correct, topic, answer: answer || "", options: ["a", "b", "c", "d"]});
const same = (g, e) => g.trim().toLowerCase() === e.toLowerCase();
ok(X.isRight(q("1", "single", [2]), [2]) && !X.isRight(q("1", "single", [2]), [1]), "one best answer");
ok(X.isRight(q("1", "multiple", [0, 2]), [2, 0]) && !X.isRight(q("1", "multiple", [0, 2]), [0]) && !X.isRight(q("1", "multiple", [0, 2]), [0, 1, 2]), "select all: exactly the right ones");
ok(X.isRight(q("1", "truefalse", [1]), [1]), "true or false");
ok(X.isRight(q("1", "short", [], "", "Newton"), " newton ", same) && !X.isRight(q("1", "short", [], "", "Newton"), "joule", same), "a typed answer goes to the written check");
ok(!X.isRight(q("1", "single", [0]), undefined) && !X.isRight(q("1", "single", [0]), []) && !X.isRight(q("1", "short", [], "", "x"), "", same), "not answered is wrong");

const qs = [q("a", "single", [0], "Kinematics"), q("b", "single", [0], "Kinematics"), q("c", "single", [0], "Forces"), q("d", "single", [0], "Forces"), q("e", "single", [0], "Waves"), q("f", "single", [0], "Optics")];
const sc = X.score(qs, {a: true, b: true, c: true, d: false, e: false, f: true}, topics);
eq([sc.right, sc.total, sc.pct], [4, 6, 67], "the score");
eq(sc.byTopic.map(b => [b.name, b.right, b.total, b.pct]), [["Waves", 0, 1, 0], ["Forces", 1, 2, 50], ["Kinematics", 2, 2, 100], ["Other", 1, 1, 100]], "by topic, weakest first; an unlisted topic under Other");
eq(X.score([], {}, topics).pct, 0, "an empty paper scores 0");

eq([X.clock(0), X.clock(65), X.clock(3600), X.clock(5400 + 9), X.clock(-4)], ["0:00", "1:05", "1:00:00", "1:30:09", "0:00"], "the clock");
eq([X.spent(20), X.spent(1500), X.spent(4500)], ["1 min", "25 min", "1h 15m"], "time used");

// the time limit follows the real exam: its own length, or its share when the mock has fewer questions than the real one
eq([X.minutesFor(20, "4 questions, 85 minutes"), X.minutesFor(10, "4 questions, 85 minutes")], [85, 85], "a short paper of long problems keeps the real 85 minutes");
eq(X.minutesFor(40, "60 questions, 2 hours"), 80, "a smaller mock gets its share of the real time");
eq(X.minutesFor(20, "1.5 hr"), 90, "only a time: that time");
eq(X.minutesFor(20, ""), 30, "nothing to read: the default");
eq(X.parseFormat("4 questions, 85 minutes"), {n: 10, minutes: 85, asked: 4}, "the real count and time");

// a fair share of the material budget
eq(X.share([100, 200], 70000), [100, 200], "everything fits: all of it");
eq(X.share([50000, 50000, 10], 70000), [34995, 34995, 10], "a short piece whole, the long ones split the rest");
eq(X.share([90000, 1000, 1000, 1000], 70000), [67000, 1000, 1000, 1000], "a long first file can't starve the rest");
eq(X.share([], 100), [], "nothing to share");

// questions reused from the past exam
const idx = X.reuseIndex("Q5 The ionization energy of a Li 2s electron is 8.64 x 10-19 J. Use h = 6.626 x 10-34. An electron moves at 4.0 x 10^6 m/s through the field of a charged plate and is deflected upward.\nConstants: RH = 2.1799 x 10-18 J, NA = 6.022 x 1023", "Planck constant h = 6.626 x 10-34 J s.");
ok(X.reused({stem: "A 2s electron in Li needs 8.64 x 10^-19 J to remove."}, idx), "a number with 3 figures from the past exam");
ok(!X.reused({stem: "Using h = 6.626 x 10^-34 J s, find the energy of a 500 nm photon"}, idx), "a constant from the material is fine");
ok(X.reused({stem: "Why? An electron moves at 4.0 x 10^6 m/s through the field of a charged plate and is deflected."}, idx), "a 10-word run from the past exam");
ok(!X.reused({stem: "A beam passes through the field of a charged plate. Which way does it bend?"}, idx), "a shorter shared phrase is the subject's own wording");
ok(!X.reused({stem: "Find the ionization energy of He+ in n = 2. Use RH = 2.1799 x 10^-18 J and NA = 6.022 x 10^23."}, idx), "the constants the past exam lists can be used");
ok(!X.reused({stem: "An electron is accelerated through a potential of 150 V. Find its speed."}, idx), "a new problem passes");
ok(!X.reused({stem: "x"}, X.reuseIndex("", "")), "no past exam: nothing is reused");
{ const ix = X.reuseIndex("Q3 A consumer has utility 120 minus the price she pays, and buys at most one unit from the store.", "");
  ok(!X.reused({stem: "Five bidders have values uniform on [0, 120]. Find the expected revenue."}, ix), "a lone 3-digit whole number from the past exam isn't a copy");
  ok(X.reused({stem: "Values are uniform on [0, 120]; utility is 120 minus 4375 per unit."}, X.reuseIndex("utility 120 minus 4375 per unit of the good bought today", "")), "a 4-digit one is"); }
ok(X.reused({stem: "Find the de Broglie wavelength of an electron moving at 4.0 × 10⁶ m/s."}, X.reuseIndex("Q2 (a) A free electron travels at 4.0 x 106 m/s. Calculate its wavelength in nm, please, quickly.", "wavelength = h / mv")), "a value in scientific notation, however it's written");
ok(!X.reused({stem: "An electron moves at 3.0 × 10⁶ m/s."}, X.reuseIndex("A free electron travels at 4.0 x 10^6 m/s.", "")), "a different value isn't reused");

// the app's own checks of a written paper (the examiner's review is told what they find)
{
  const S = (stem, answer, topic, x) => Object.assign({type: "short", stem, answer, options: [], correct: [], topic}, x || {});
  const C = (stem, options, k, topic, x) => Object.assign({type: "single", stem, options, correct: [k], answer: "", topic}, x || {});
  const why = (r, w) => r.flags.filter(f => f.why === w).map(f => f.n);
  let r = X.check([S("Which organelle, the mitochondrion, makes most of a cell's ATP?", "mitochondrion", "Waves")], topics);
  eq(why(r, "giveaway"), [1], "a typed answer in its own stem");
  r = X.check([C("Which force keeps a satellite in orbit?", ["gravitational attraction", "friction", "tension", "lift"], 0, "Forces"), S("Gravitational attraction between the Earth and the Moon causes what?", "tides", "Forces")], topics);
  eq(why(r, "giveaway"), [2], "a correct option's words in another question's stem");
  r = X.check([S("An object falls from rest for 3.00 s. How far does it fall? Give metres to 3 s.f.", "44.1 m", "Kinematics"), S("A stone dropped from a 44.1 m cliff: how long does it fall?", "3.00 s", "Kinematics")], topics);
  ok(why(r, "giveaway").includes(2), "a number with 3 significant figures given away in another stem");
  r = X.check([S("What year did the war end?", "1865", "Forces"), S("In 1865, which amendment was ratified?", "The 13th", "Forces")], topics);
  eq(why(r, "giveaway"), [], "a year in another stem is not a giveaway");
  r = X.check([{type: "truefalse", stem: "True, false or uncertain: a body at constant velocity has no forces on it.", options: ["True", "False"], correct: [1], topic: "Forces"}], topics);
  eq(why(r, "tfu"), [1], "true, false or uncertain asked as True/False");
  eq(why(X.check([S("True, false or uncertain? Explain: higher prices always cut demand.", "Uncertain: ...", "Forces")], topics), "tfu"), [], "as a typed answer it's right");
  eq(why(X.check([S("Using the equation E = hc/λ, find the energy of a 500 nm photon.", "3.98e-19 J", "Waves")], topics), "formula"), [1], "a stem that hands over the formula");
  eq(why(X.check([S("Recall that v = fλ. A wave of 50 Hz has wavelength 2 m: what is its speed?", "100 m/s", "Waves")], topics), "formula"), [1], "\"recall that …=\" hands it over too");
  eq(why(X.check([S("Use R_H = 2.18 × 10⁻¹⁸ J. Find the energy of the n = 3 to n = 2 photon.", "3.03e-19 J", "Waves")], topics), "formula"), [], "a constant to use is data, not a formula");
  r = X.check([S("A hydrogen atom's electron falls from the n = 5 state to the n = 2 state. Find the emitted photon's wavelength.", "434 nm", "Waves"), S("A hydrogen atom's electron falls from the n = 4 state to the n = 2 state. Find the emitted photon's wavelength.", "486 nm", "Waves")], topics);
  eq(r.flags.filter(f => f.why === "duplicate"), [{n: 2, why: "duplicate", with: 1}], "the same skill on different numbers is a duplicate");
  r = X.check([S("Let f(x) = x³. Find f'(2). Give the exact value.", "12", "Kinematics"), S("Let g(x) = sin x. Find g'(0). Give the exact value.", "1", "Kinematics")], topics);
  eq(why(r, "duplicate"), [], "instruction words alone don't make a duplicate");
  r = X.check([S("How fast is it moving at 5 s?", "10 m/s", "Kinematics", {scen: "A car…"}), S("How fast is it moving at 8 s?", "16 m/s", "Kinematics", {scen: "A car…"})], topics);
  eq(why(r, "duplicate"), [], "parts of one scenario aren't duplicates of each other");
  eq(X.check([S("q", "a", "Kinematics"), S("r", "b", "Forces")], topics).missing, ["Waves"], "the topics no question is on");
}
// a past exam's length, from its own text
eq(X.pastShape("PHYS 101 Final\nTime allowed: 50 minutes.\n\n1. First\n2. Second\n   1. a list inside\n3. Third\n4) Fourth\nQ5. Fifth"), {asked: 5, minutes: 50}, "numbered questions in order, and the header's time");
eq(X.pastShape("Midterm (2 hours)\nProblem 1 (20 points): ...\nProblem 2 (30 points): ...\nProblem 3: ..."), {asked: 3, minutes: 120}, "problems numbered, hours");
eq(X.pastShape("Answer 40 questions in this booklet.\n1. a\n2. b"), {asked: null, minutes: null}, "two numbered lines are too few to count, and a count isn't a time");
eq(X.pastShape(""), {asked: null, minutes: null}, "no text");
console.log(`mock-exam.test.js: ${n} checks passed`);
