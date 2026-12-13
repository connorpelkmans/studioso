// Prints the answer-grading results as Markdown: the confidence each model gave each answer set, against what it should be,
// then every graded point. Runs: results/{haiku,gemma}-grading (first prompt) and -v2 (the question-mode note tightened).
const fs = require("fs"), path = require("path");
const R = path.join(__dirname, "results");
const RUNS = [["Haiku, first prompt", "haiku-grading"], ["Haiku, new prompt", "haiku-grading-v2"], ["Gemma, first prompt", "gemma-grading"], ["Gemma, new prompt", "gemma-grading-v2"]];
const CASES = ["bio-muscular", "chem-limiting", "hist-newdeal"], KINDS = ["strong", "partial", "misconception", "vague"];
const WANT = {strong: ["strong", "ok"], partial: ["ok", "weak"], misconception: ["weak"], vague: ["weak"]};
const load = (dir, id) => { try { return JSON.parse(fs.readFileSync(path.join(R, dir, id + ".json"), "utf8")); } catch (e) { return null; } };
const cell = j => { if (!j) return "(no result)"; const m = j.missed || [], w = m.filter(x => x.kind === "wrong").length; return `${j.confidence} · ${(j.right || []).length} right, ${m.length - w} missed, ${w} wrong`; };

console.log("| Answers | Should be | " + RUNS.map(r => r[0]).join(" | ") + " |\n|---|---|" + RUNS.map(() => "---").join("|") + "|");
for (const c of CASES) for (const k of KINDS) console.log(`| ${c} ${k} | ${WANT[k].join(" or ")} | ` + RUNS.map(([, d]) => cell(load(d, `${c}.${k}`))).join(" | ") + " |");
console.log("\n| | " + RUNS.map(r => r[0]).join(" | ") + " |\n|---|" + RUNS.map(() => "---").join("|") + "|");
const score = (d, f) => CASES.flatMap(c => KINDS.map(k => f(load(d, `${c}.${k}`), k))).filter(Boolean).length;
console.log("| Confidence as it should be (of 12) | " + RUNS.map(([, d]) => score(d, (j, k) => j && WANT[k].includes(j.confidence))).join(" | ") + " |");
console.log("| Strong answers rated strong (of 3) | " + RUNS.map(([, d]) => score(d, (j, k) => k === "strong" && j && j.confidence === "strong")).join(" | ") + " |");
console.log("| Misconception sets with every false claim marked 'wrong' (of 3) | " + RUNS.map(([, d]) => score(d, (j, k) => k === "misconception" && j && (j.missed || []).filter(x => x.kind === "wrong").length >= 3)).join(" | ") + " |");

if (process.argv[2] === "--all") for (const [name, d] of RUNS) {
  console.log(`\n### ${name}\n`);
  for (const c of CASES) for (const k of KINDS) {
    const j = load(d, `${c}.${k}`); if (!j) continue;
    console.log(`**${c} ${k}**: ${j.confidence}. ${j.reason || ""}\n`);
    (j.right || []).forEach(x => console.log(`- right: ${x.point}`));
    (j.missed || []).forEach(x => console.log(`- ${x.kind}: ${x.point}`));
    console.log("");
  }
}
