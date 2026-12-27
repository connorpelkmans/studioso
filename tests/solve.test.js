// Unit tests for Solve a Problem's pure code (between SOLVE-START and SOLVE-END in src/js/99-solve.js).
// Run: node tests/solve.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const s = fs.readFileSync(path.join(__dirname, "..", "src", "js", "99-solve.js"), "utf8");
const X = new Function(s.slice(s.indexOf("/*SOLVE-START*/"), s.indexOf("/*SOLVE-END*/")) + ";return SOLVE;")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); }, eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };

const raw = {readable: true, subject: " Biology ", question: "Explain why enzymes stop working at high temperatures. ", kind: "concept", idea: "It asks for a cause.",
  steps: [{title: "Say what an enzyme needs", work: "Its active site must fit the substrate.", why: "Shape is what makes it work."}, {title: "", work: "", why: ""}, {title: "Link heat to shape", work: "Heat breaks the bonds holding the shape.", why: "No shape, no fit."}],
  answer: "The active site changes shape (denatures), so the substrate no longer fits.", check: "Does it mention the active site?", mistake: "Saying the enzyme is killed.",
  similar: {question: "Why does pH affect enzymes?", hint: "Think about the active site.", answer: "Extreme pH changes its shape too."}, note: ""};
const r = X.clean(raw);
ok(X.ok(r), "a full reply is usable");
eq(r.steps.length, 2, "an empty step is dropped");
eq([r.subject, r.kind], ["Biology", "concept"], "strings are trimmed; the kind is kept");
ok(r.similar && r.similar.question === "Why does pH affect enzymes?", "the similar question is kept");
// the calculations are filled in by the app
const filled = X.clean({question: "q", steps: [{title: "Multiply", work: "F = [[12*9.8]] N", why: "w"}], answer: "[[12*9.8]] N", similar: {question: "s [[2+2]]", hint: "h", answer: "[[2+2]]"}}, t => t.replace(/\[\[12\*9\.8\]\]/g, "117.6").replace(/\[\[2\+2\]\]/g, "4"));
eq([filled.steps[0].work, filled.answer, filled.similar.question, filled.similar.answer], ["F = 117.6 N", "117.6 N", "s 4", "4"], "working, answer and the similar question go through the calculator");
ok(X.clean({question: "q", steps: [{title: "t", work: "w", why: ""}], answer: "a"}, () => { throw new Error("x"); }).answer === "a", "a calculator that fails leaves the text as written");
// not usable: unreadable, no steps, no answer, junk
ok(!X.ok(X.clean({readable: false, question: "", steps: [], answer: "", note: "Too blurry."})), "unreadable is not usable");
ok(!X.ok(X.clean({question: "q", steps: [], answer: "a"})) && !X.ok(X.clean({question: "q", steps: [{title: "t", work: "w"}], answer: ""})), "no steps, or no answer: not usable");
ok(!X.ok(X.clean(null)) && !X.ok(X.clean("x")) && X.clean({kind: "weird"}).kind === "other", "junk is safe, and an unknown kind is other");
eq(X.clean({question: "q", answer: "a", steps: Array.from({length: 12}, (_, i) => ({title: "t" + i, work: "w", why: "y"}))}).steps.length, 8, "at most 8 steps");
ok(X.clean({question: "q", answer: "a", steps: [{title: "t", work: "w"}], similar: {question: "only a question"}}).similar === null, "a similar question without its answer is left out");
// the note
const note = X.noteText(r);
ok(note.startsWith("Solved: Explain why enzymes stop working at high temperatures.") && note.includes("How to think about it\nIt asks for a cause.") && note.includes("1. Say what an enzyme needs\nIts active site must fit the substrate.\nWhy: Shape is what makes it work.") && note.includes("2. Link heat to shape")
  && note.includes("Answer: The active site changes shape") && note.includes("Check: Does it mention the active site?") && note.includes("Watch out: Saying the enzyme is killed.") && note.includes("Try a similar one: Why does pH affect enzymes?"), "the note has the question, the thinking, each step with its why, the answer, the check and the similar one");
ok(X.noteText(X.clean({question: "q", answer: "a".repeat(9000), steps: [{title: "t", work: "w"}]})).length <= 7900, "the note fits a note");
// the app's own calculator for [[ ]] (98-math-ai.js): significant figures when asked for, and e-notation read as a power of ten
{
  const w = {}; new Function("window", fs.readFileSync(path.join(__dirname, "..", "src", "js", "98-math-ai.js"), "utf8"))(w);
  const F = t => w.SBMATHAI.fill(t).text;
  eq([F("P = [[(0.215+0.0850)*0.0821*300/2.50|3]] atm"), F("n = [[0.215+0.0850|3]] mol"), F("[[2/3|3]] and [[1/3|2]]")], ["P = 2.96 atm", "n = 0.300 mol", "0.667 and 0.33"], "[[expression|N]] rounds to N significant figures, trailing zeros kept");
  eq([F("[[6.022*10^23*2|4]]"), F("[[0.00001234*1|3]]"), F("[[1500*1|2]] m")], ["1.204 × 10^24", "1.23 × 10^-5", "1,500 m"], "very large and small values and whole numbers");
  eq([F("x = [[8/2]]"), F("$[[12.5*3]]"), F("[[0.0850/0.300]]")], ["x = 4", "$37.50", "0.283333"], "no bar: as before");
  eq([F("45 = 5 × 9, so 45/9 = [[45/9]]"), F("x² = 25 = 5², so x = [[sqrt(25)]]"), F("Given $a = 5$ and $b = 3$, a + b = [[5+3]]")], ["45 = 5 × 9, so 45/9 = 5", "x² = 25 = 5², so x = 5", "Given $a = 5$ and $b = 3$, a + b = 8"], "working around a filled-in number is left as written, and a formula keeps its closing $");
  eq([F("[[180/4]] = 45"), F("It costs $[[40*0.75]]"), F("[[45*2]] = 90 miles")], ["45", "It costs $30.00", "90 miles"], "a value said twice is still said once");
  eq(F("[[6.022e23*2]]"), "1.2044 × 10^24", "e-notation is a power of ten (it was read as the letter e: 752.996686)");
}
// a worked question kept on its task, to read again later: whole when it's short, small when it's long, the last 5
{
  const back = X.unpack(X.pack(r, 1000));
  ok(X.ok(back) && back.question === r.question && back.idea === r.idea && back.answer === r.answer && back.steps.length === 2 && back.steps[1].work === r.steps[1].work && back.steps[1].why === r.steps[1].why && back.similar.answer === r.similar.answer, "a kept question reads the same again");
  const long = X.clean({question: "Why? ".repeat(300), idea: "Think. ".repeat(200), steps: Array.from({length: 8}, (_, i) => ({title: "Step " + i, work: "Working and more working. ".repeat(80), why: "Because it is so. ".repeat(60)})), answer: "The answer. ".repeat(200), check: "c ".repeat(400), mistake: "m ".repeat(400), similar: {question: "q ".repeat(500), hint: "h ".repeat(400), answer: "a ".repeat(500)}});
  const p = X.pack(long, 2000), size = JSON.stringify(p).length;
  ok(size <= 3600 && X.ok(X.unpack(p)) && p.st.length === 8, "a long one is cut down but keeps every step and its answer: " + size + " characters");
  ok(!((X.cut("The slope is $\\frac{a+b+c+d+e}{f}$ exactly", 24).match(/\$/g) || []).length % 2), "a formula is never cut in half: " + X.cut("The slope is $\\frac{a+b+c+d+e}{f}$ exactly", 24));
  let l = []; for (let i = 1; i <= 7; i++) l = X.keep(l, X.pack(Object.assign({}, r, {question: "Q" + i}), i));
  eq(l.map(x => x.q), ["Q3", "Q4", "Q5", "Q6", "Q7"], "the last 5 are kept");
  l = X.keep(l, X.pack(Object.assign({}, r, {question: "Q4"}), 9)); eq([l.length, l[4].q, l[4].at], [5, "Q4", 9], "the same question worked again takes its own place");
  eq([X.kept(null), X.kept([null, {q: "x"}, 3])], [[], []], "anything else there is left out");
}
console.log(`solve.test: ${n} checks passed`);
