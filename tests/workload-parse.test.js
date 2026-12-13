// node tests/workload-parse.test.js
// What a syllabus says about time (parseWorkload in src/js/01-next-up.js): credits, hours a week out of class, hours per item.
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "src", "js", "01-next-up.js"), "utf8");
const parseWorkload = new Function(src.slice(src.indexOf("const WL_WHAT ="), src.indexOf("// The course's workload as the estimate uses it")) + ";return parseWorkload;")();
let n = 0;
const eq = (text, want) => {
  const got = parseWorkload(text); delete got.quote; n++;
  assert.deepStrictEqual(got, want, `${text}\n  got ${JSON.stringify(got)}\n  want ${JSON.stringify(want)}`);
};
eq("Students should expect to spend 10-20 hours per assignment.", {perItem: {lo: 10, hi: 20, what: "assign"}});
eq("Expect to spend 6 to 9 hours per week outside of class on readings and assignments.", {perWeek: {lo: 6, hi: 9}});
eq("Course: CS 107, Units: 5. Problem sets typically take 8-12 hours.", {credits: 5, perItem: {lo: 8, hi: 12, what: "pset"}});
eq("This is a 4-credit course. For every credit hour, students should expect to spend 2 hours outside of class.", {credits: 4, perWeek: {lo: 8, hi: 8}});
eq("Each lab report should take about 3 hours to write.", {perItem: {lo: 3, hi: 3, what: "lab"}});
eq("The class meets 3 hours per week in Room 201.", {});
eq("Up to 2% extra credit is available. Plan on approximately 12 hours/week.", {perWeek: {lo: 12, hi: 12}});
eq("Credits: 3. Homework assignments will take you about 4 hours each.", {credits: 3, perItem: {lo: 4, hi: 4, what: "hw"}});
eq("You can earn 3 extra credit points.", {});
eq("Each problem set will take approximately 10 hours.", {perItem: {lo: 10, hi: 10, what: "pset"}});
eq("3 credit hours. Students typically spend 5-7 hrs a week on this course.", {credits: 3, perWeek: {lo: 5, hi: 7}});
// forms met in real syllabi (tests/est-study/real2.js)
eq("There will be 6 programming assignments requiring a median over all students of between 6 and 9 hours per week.", {perWeek: {lo: 6, hi: 9}});
eq("There will be 5 assignments requiring an average of 6-9 hours per week (or an average of 15-25 hours per C assignment, somewhat less per non-C assignment).", {perItem: {lo: 15, hi: 25, what: "assign"}, perWeek: {lo: 6, hi: 9}});
eq("8.01 Physics I. 3-2-7 units.", {credits: 4, perWeek: {lo: 7, hi: 7}});
eq("Genetics, 4-0-8 units, REST", {credits: 4, perWeek: {lo: 8, hi: 8}});
eq("Plan on 9 hours per week assignments included.", {perWeek: {lo: 9, hi: 9}});
console.log(`workload-parse: ${n} checks passed`);
