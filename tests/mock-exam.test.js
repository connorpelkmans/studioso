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
ok(X.reused({stem: "Find the de Broglie wavelength of an electron moving at 4.0 × 10⁶ m/s."}, X.reuseIndex("Q2 (a) A free electron travels at 4.0 x 106 m/s. Calculate its wavelength in nm, please, quickly.", "wavelength = h / mv")), "a value in scientific notation, however it's written");
ok(!X.reused({stem: "An electron moves at 3.0 × 10⁶ m/s."}, X.reuseIndex("A free electron travels at 4.0 x 10^6 m/s.", "")), "a different value isn't reused");
console.log(`mock-exam.test.js: ${n} checks passed`);
