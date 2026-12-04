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
console.log(`solve.test: ${n} checks passed`);
