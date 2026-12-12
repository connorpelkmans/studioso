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
// ordinary questions are left alone
for (const q of ["Why did Wilson win the 1912 election?", "Name the sources of error in the calorimetry lab.", "In 2Al + 3Cl2 -> 2AlCl3, why is Cl2 limiting?", "Why did unemployment rise in 1937-38?"]) eq(tidyQ(q), q, q);

// the same question twice
ok(!sameQ("Why does flipping a reaction in Hess's law flip the sign of ΔH?", "Why is ΔHf of an element in its standard state zero?"), "two ideas from the same topic are kept");
ok(sameQ("How do you calculate the theoretical yield?", "How do you find the theoretical yield when using a limiting reactant?"), "a reworded repeat is dropped");
ok(sameQ("Why is the sign of ΔH negative for an exothermic reaction?", "What is the sign for the ΔH of an exothermic reaction?"), "the same sign question is dropped");
ok(!sameQ("Why does velocity matter for a falling ball?", "Why does acceleration matter for a falling ball?"), "one word apart, different ideas");
ok(!sameQ("How did the Wagner Act change workers' bargaining power?", "How did the FDIC stop bank runs?"), "different questions");

console.log(`teach-back-tidy: ${n} checks passed`);
