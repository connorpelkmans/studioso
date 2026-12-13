// The presentation review's notes check (NOTES in src/js/99-present.js, between /*NOTES-START*/ and /*NOTES-END*/): does it tell a
// point the speaker made, in their own words, from one they didn't make?  Run: node tests/notes-check.test.js
// Four sets of note points and what was said (tests/notes-check-*.js). The first three were used to improve the checker and must stay
// right; the blind set was written afterwards and is reported as the honest measure, with a floor so it can't quietly get worse.
// Saying a point is made when it wasn't is the worse mistake (the student skips practising it), so false "made" verdicts have a cap.
const assert = require("assert");
const s = require("fs").readFileSync(require("path").join(__dirname, "../src/js/99-present.js"), "utf8");
const N = new Function(s.slice(s.indexOf("/*NOTES-START*/"), s.indexOf("/*NOTES-END*/")) + ";return NOTES;")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const score = cases => { let right = 0, falseMade = 0; const wrong = []; cases.forEach(c => { const r = N.check(c.n, c.s)[0]; const made = !!(r && r.ok); if (made === c.y) right++; else { if (made) falseMade++; wrong.push(`${c.y ? "missed" : "wrongly made"}: ${c.n}`); } }); return {right, all: cases.length, pct: right / cases.length, falseMade, wrong}; };
const sets = {tuned: require("./notes-check-cases"), holdout: require("./notes-check-holdout"), rambling: require("./notes-check-final"), blind: require("./notes-check-blind")};
const out = {};
for (const [k, v] of Object.entries(sets)) { out[k] = score(v); console.log(`${k}: ${out[k].right}/${out[k].all} (${Math.round(out[k].pct * 100)}%), ${out[k].falseMade} wrongly made${out[k].wrong.length ? "\n  " + out[k].wrong.join("\n  ") : ""}`); }
ok(out.tuned.pct === 1, "the tuned set stays all right");
ok(out.holdout.pct === 1, "the holdout set stays all right");
ok(out.rambling.pct >= 0.95, "the rambling set stays at 95% or better");
ok(out.blind.pct >= 0.8 && out.blind.falseMade === 0, "the blind set at 80% or better, with nothing wrongly made");
ok(N.CLASH.length === 0, "no word is in two synonym groups: " + N.CLASH.join(", "));

// Splitting notes into points: sentences, lines, bullets, numbered lists
{
  const p = N.points("Intro the topic.\n- Sales grew 25%\n• Costs fell by half\n2) Ask for questions\nThank everyone");
  ok(p.map(x => x.pt).join("|") === "Intro the topic.|Sales grew 25%|Costs fell by half|Ask for questions|Thank everyone", "points: " + p.map(x => x.pt).join("|"));
  ok(N.points("Hi. Ok.").length === 0, "points with one key word or none are left out");
}
// Numbers said as words
{
  const w = t => N.words(t).join(" ");
  ok(w("twenty five percent") === "25 percent", w("twenty five percent"));
  ok(w("a hundred and twenty people") === "120 people", w("a hundred and twenty people"));
  ok(w("seventeen eighty nine") === "1789" && w("nineteen oh four") === "1904" && w("twenty twenty four") === "2024", "years in pairs");
  ok(w("two thousand and seven") === "2007" && w("sixteen hundred") === "1600" && w("twenty thousand") === "20000", "hundreds and thousands");
  ok(w("the nineteen twenties") === "the 1920", "decades");
  ok(w("$5,000") === "5000 dollar" && w("25%") === "25 percent" && w("1990s") === "1990", "digits tidied");
  ok(w("one of them") === "one of them", "a lone 'one' stays a word");
  ok(N.words("the WHO says", true).includes("whoorg") && N.words("the world health organization").includes("whoorg") && N.words("w h o").includes("whoorg"), "WHO, said or spelled");
}
// Statuses: part (what wasn't heard), flip (the other way round)
{
  const r = N.check("Sales grew 25% in the third quarter", "sales went up a lot this year")[0];
  ok(r.st === "part" && r.miss.includes("25"), "partly: " + JSON.stringify(r));
  ok(N.check("Exercise improves memory", "exercise did not improve memory")[0].st === "flip", "said the other way round");
  ok(N.check("Prices increased", "prices decreased a lot")[0].st !== "ok", "an opposite claim isn't made");
  ok(N.check("Electric cars produce zero tailpipe emissions", "evs don't produce any emissions from the tailpipe")[0].ok, "a note that is itself negative");
}
console.log(`notes-check: ${n} checks passed`);
