// Typed answers: spelling is forgiven, meaning is not.  Run: node tests/grade-written.test.js
const assert = require("assert");
const s = require("../scripts/app-files").source();
const a = s.indexOf("const normAns"), b = s.indexOf("function buildQuiz(");
const gw = new Function(s.slice(a, b) + ";return gradeWritten")();
const T = [
["1866","1868",0],["every 15 minutes","every 5 minutes",0],["blood pressure will increase","blood pressure will decrease",0],["it is reversible","it is not reversible",0],["0.5 mg","0.4 mg",0],["15th Amendment","14th Amendment",0],["proactive interference","retroactive interference",0],["the inner membrane","the outer membrane",0],["hypotension","hypertension",0],["mitocondria","mitochondria",1],["Mitochondria","the mitochondria",1],["photosynthsis","photosynthesis",1],["recieve","receive",1],["hippocampus","the hippocampus",1],["hipocampus","hippocampus",1],["retroactive interferance","retroactive interference",1],["new information disrupts the recall of old information ok","New information disrupts recall of old information",1],["old information disrupts recall of new information","new information disrupts recall of old information",0],["it denies one of four elements","it denies all four elements of the claim",0],["demand falls when price rises","demand falls when price rises",1],["supply falls when price rises sharply","demand falls when price rises sharply",0],["ATP","ADP",0],["afferent","efferent",0],["abduction","adduction",0],["meiosis","mitosis",0],["Lincoln","Abraham Lincoln / Lincoln",1],["two","2",1],["3","three",1],["dont","don't",1],["H2O","H2O2",0],["Reconstruction ended in 1877","Reconstruction ended in 1877 with the Compromise",0]
];
let n = 0;
for (const [g, e, w] of T) { n++; assert.strictEqual(!!gw(g, e).correct, !!w, `"${g}" against "${e}" should be ${w ? "right" : "wrong"}`); }
assert.strictEqual(gw("mitocondria", "mitochondria").close, true); assert.strictEqual(gw("Mitochondria", "mitochondria").close, undefined); n += 2;
console.log(`grade-written: ${n} checks passed`);
