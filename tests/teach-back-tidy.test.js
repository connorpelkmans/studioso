// Teach It Back: question text as the student sees it. Real cases from Gemma 4 E2B and Claude Haiku runs
// (docs/teach-back-question-quality.md): source ids, LaTeX, and the same question twice.
const assert = require("assert"), fs = require("fs"), path = require("path");
const SRC = fs.readFileSync(path.join(__dirname, "..", "src/js/99-teach-back.js"), "utf8");
const {tidyQ, sameQ} = new Function(SRC.match(/const TEX = [\s\S]*?const sameQ = .*;/)[0] + "\nreturn {tidyQ, sameQ};")();
let n = 0; const eq = (a, b, m) => { assert.strictEqual(a, b, m); n++; }, ok = (v, m) => { assert.ok(v, m); n++; };

// source ids never reach the student
eq(tidyQ("How does PTH affect blood calcium levels based on S2?"), "How does PTH affect blood calcium levels?");
eq(tidyQ("What does PTH do to raise blood calcium, according to S2?"), "What does PTH do to raise blood calcium?");
eq(tidyQ("What is the function of canaliculi in compact bone, based on S8 and S13?"), "What is the function of canaliculi in compact bone?");
eq(tidyQ("How does tetanus differ from a single muscle twitch, per S9?"), "How does tetanus differ from a single muscle twitch?");
eq(tidyQ("How does recruitment affect muscle force, as mentioned in S10?"), "How does recruitment affect muscle force?");
eq(tidyQ("How does an EPSP differ from an IPSP in terms of membrane potential change? (S3)"), "How does an EPSP differ from an IPSP in terms of membrane potential change?");
eq(tidyQ("How did the Wagner Act change worker rights, using the source's example?"), "How did the Wagner Act change worker rights?");
eq(tidyQ("How did the FDIC stop bank runs, as mentioned in the source?"), "How did the FDIC stop bank runs?");
// LaTeX becomes plain text, including "\text" that JSON turned into a tab
eq(tidyQ("How do you use Hess's law to find the $\\Delta H$ of a reaction?"), "How do you use Hess's law to find the ΔH of a reaction?");
eq(tidyQ("When calculating $q$ using $q = mc\\Delta T$, what does $c$ represent?"), "When calculating q using q = mcΔT, what does c represent?");
eq(tidyQ("Find $\\Delta H_f$ for water."), "Find ΔHf for water.");
eq(tidyQ("How does the $\\text{Na}^+$ pump work?"), "How does the Na+ pump work?");
eq(tidyQ("How does the \text{Na}+/\text{K}+ pump keep the resting potential?"), "How does the Na+/K+ pump keep the resting potential?");
// powers, subscripts, fractions and roots keep their meaning
eq(tidyQ("Why is the speed of light, $3 \\times 10^8$ m/s, the same for every observer?"), "Why is the speed of light, 3 × 10⁸ m/s, the same for every observer?");
eq(tidyQ("Why does a pH of 3 mean $[H^+] = 10^{-3}$ M?"), "Why does a pH of 3 mean [H+] = 10⁻³ M?");
eq(tidyQ("Why does $Ca^{2+}$ leave the $H_2O$ shell?"), "Why does Ca²⁺ leave the H₂O shell?");
eq(tidyQ("How do you find $\\frac{dy}{dx}$ of $x^2$?"), "How do you find dy/dx of x²?");
eq(tidyQ("Why is $\\frac{x+1}{2}$ not $\\sqrt{x}$?"), "Why is (x+1)/2 not √x?");
eq(tidyQ("What does $e^{kt}$ mean for $V_{max}$?"), "What does e^(kt) mean for Vmax?");
// prices aren't maths
for (const q of ["If bread costs $5 and butter costs $10, what is the opportunity cost of bread?", "Why does the unit rate rise from $20 to $30?", "Why would a firm sell at $4.50?"]) eq(tidyQ(q), q, q);
eq(tidyQ("A pen costs $5 and $x$ pens cost $20. What is $x$?"), "A pen costs $5 and x pens cost $20. What is x?");
// S1 and S2 are heart sounds and spinal nerves too: kept when the student's own material has them, unless it's plainly a citation
{ const own = new Set(["S1", "S2"]);
  for (const q of ["Why is the pause longer from S2 to the next S1?", "What nerve root is tested in S1 radiculopathy?", "Which valves close to make the first heart sound (S1)?"]) eq(tidyQ(q, own), q, q);
  eq(tidyQ("What makes the first heart sound, according to S2?", own), "What makes the first heart sound?");
  eq(tidyQ("What does PTH do in S3?", own), "What does PTH do?"); }
eq(tidyQ("How does sound intensity change with distance from the source?"), "How does sound intensity change with distance from the source?");
eq(tidyQ("How did the FDIC stop bank runs, from the source?"), "How did the FDIC stop bank runs?");
// ordinary questions are left alone
for (const q of ["Why did Wilson win the 1912 election?", "Name the sources of error in the calorimetry lab.", "In 2Al + 3Cl2 -> 2AlCl3, why is Cl2 limiting?", "Why did unemployment rise in 1937-38?"]) eq(tidyQ(q), q, q);

// the same question twice
ok(!sameQ("Why does flipping a reaction in Hess's law flip the sign of ΔH?", "Why is ΔHf of an element in its standard state zero?"), "two ideas from the same topic are kept");
ok(sameQ("How do you calculate the theoretical yield?", "How do you find the theoretical yield when using a limiting reactant?"), "a reworded repeat is dropped");
ok(sameQ("Why is the sign of ΔH negative for an exothermic reaction?", "What is the sign for the ΔH of an exothermic reaction?"), "the same sign question is dropped");
ok(!sameQ("Why does velocity matter for a falling ball?", "Why does acceleration matter for a falling ball?"), "one word apart, different ideas");
ok(!sameQ("How did the Wagner Act change workers' bargaining power?", "How did the FDIC stop bank runs?"), "different questions");

// the AI on this device isn't asked whether the material fits the topic: no fit field, and no rule about one
// (the replace below would silently stop working if the prompt's wording changed). It doesn't grade answers at all.
{
  const grab = re => { const m = SRC.match(re); assert.ok(m, "not found: " + re); return m[0]; };
  const X = new Function([grab(/const noFit = .*;/), grab(/const QSCHEMA = [\s\S]*?required: \["fit", "questions"\]\};/), grab(/const QFIT_SYS = [\s\S]*?Return JSON only\.";/), grab(/const qsysFor = .*;/)].join("\n")
    + "\nreturn {noFit, QSCHEMA, QFIT_SYS, qsysFor};")();
  for (const N of [3, 5]) {
    const q = X.qsysFor(N);
    ok(q.includes(X.QFIT_SYS) && !/'fit'|'about'/.test(q.replace(X.QFIT_SYS, "")), `questions (${N}): the fit rule comes out on this device`);
  }
  const qd = X.noFit(X.QSCHEMA);
  ok(!("fit" in qd.properties) && !("about" in qd.properties) && !qd.required.includes("fit") && qd.required.includes("questions"), "on this device the question schema has no fit, and still needs questions");
}
// checking yourself: the part of a note that answers the question
{
  const grab = re => { const m = SRC.match(re); assert.ok(m, "not found: " + re); return m[0]; };
  const {passage} = new Function(["const clip = (s, n) => String(s).slice(0, n);", SRC.match(/const QSAME = [\s\S]*?const qWords = .*;/)[0], grab(/function passage\(text, q\)\{[\s\S]*?\n\}/)].join("\n") + "\nreturn {passage};")();
  const note = "## Bone cells\nOsteoblasts build new bone matrix. Osteoclasts break bone down.\n\n## Calcium\nPTH raises blood calcium by making osteoclasts break down bone. Calcitonin lowers it.";
  ok(/PTH raises blood calcium/.test(passage(note, "How does PTH raise blood calcium?")), "the paragraph about the question");
  eq(passage(note, "Why did the New Deal fail?"), "", "nothing that matches: nothing");
}
console.log(`teach-back-tidy: ${n} checks passed`);
