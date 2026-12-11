// Course Credits from a screenshot without AI (src/js/90-credit-shot.js fromLines): the words read on the device, each course's
// code or name found, and the credits beside it; nothing filled in where it's unclear
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "../src/js/90-credit-shot.js"), "utf8");
const SB = new Function("window", src + "\nreturn SBCREDSHOT;")({});
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const C = [{id: "a", code: "BIO 101", name: "Intro Biology"}, {id: "b", code: "MATH 221", name: "Calculus II"}, {id: "c", code: "ENGL 102", name: "Academic Writing"}, {id: "d", code: "", name: "Psychology of Learning"}];

// a registration page's table, read line by line
let r = SB.fromLines(["Course Title Days Time Credits", "BIO 101 Intro Biology MWF 9:00-9:50 4.00", "MATH 221 Calculus II TR 10:30-11:45 3.00", "ENGL102 Academic Writing MW 1:00 3.0", "Psychology of Learning Online 3 credits"], C);
ok(r.a === 4 && r.b === 3 && r.c === 3 && r.d === 3, "a registration table: each course's credits, not its code, time or section: " + JSON.stringify(r));

// credits on the line after the course (a wrapped row), with a unit word
r = SB.fromLines(["BIO-101 Intro Biology", "Section 002 · 4 cr", "MATH 221", "Credits: 3", "Total 7"], C);
ok(r.a === 4 && r.b === 3 && r.c == null, "a wrapped row: the credits on the next line: " + JSON.stringify(r));

// a transcript: grades and percentages aren't credits
r = SB.fromLines(["BIO 101 Intro Biology A- 87% 4.0", "MATH 221 Calculus II B+ 3.0 9.9"], C);
ok(r.a === 4 && r.b === 3, "a transcript: the percentage and the grade points are left out: " + JSON.stringify(r));

// unclear: two equally likely values, or nothing that looks like credits
r = SB.fromLines(["BIO 101 4.00 3.00", "MATH 221 Calculus II"], C);
ok(r.a == null && r.b == null, "two values just as likely, or none: nothing filled in: " + JSON.stringify(r));

// half units, ECTS, and a course not in the picture
r = SB.fromLines(["ENGL 102 Academic Writing 0.5 units", "MATH 221 Calculus II 7.5 ECTS"], C);
ok(r.c === 0.5 && r.b === 7.5 && r.a == null, "half units and ECTS; a course not shown stays empty: " + JSON.stringify(r));
console.log(`credit-shot.test.js: ${n} checks passed`);
