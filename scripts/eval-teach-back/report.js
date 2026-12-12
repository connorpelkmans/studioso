// Prints the scores and every question asked (with its rating) as Markdown, for docs/teach-back-question-quality.md.
//   node scripts/eval-teach-back/report.js > /tmp/appendix.md
const fs = require("fs"), path = require("path");
const R = require("./ratings.js"), data = require("./sample-data.js");
const SRC = fs.readFileSync(path.join(__dirname, "../../src/js/99-teach-back.js"), "utf8");
const {tidyQ, sameQ} = new Function(SRC.match(/const TEX = [\s\S]*?const sameQ = .*;/)[0] + "\nreturn {tidyQ, sameQ};")();
const RUNS = {haiku: "prompts-v1.json", gemma: "prompts-v1.json", haiku2: "prompts-v2.json", gemma2: "prompts-v2.json"};
const NAME = {haiku: "Claude Haiku, old prompt", gemma: "Gemma 4 E2B, old prompt", haiku2: "Claude Haiku, new prompt", gemma2: "Gemma 4 E2B, new prompt"};
const LABEL = {U: "useful", P: "partly", W: "weak", X: "wrong"};
const load = (m, id) => JSON.parse(fs.readFileSync(path.join(__dirname, "results", m, id + ".json"), "utf8"));
// what the student would see: old code believed any fit "no"; new code only with no questions or a stated 'about'
const shown = (m, d) => d.fit !== "no" ? true : /2$/.test(m) ? !((d.questions || []).length < 2 || d.about) : false;
const out = [];
const score = {};
for (const m of Object.keys(RUNS)) {
  const P = require(path.join(__dirname, "results", RUNS[m]));
  const s = score[m] = {U: 0, P: 0, W: 0, X: 0, n: 0, lost: 0, falseFit: 0, mis: ""};
  for (const r of P.runs) {
    const d = load(m, r.id), cs = data.cases.find(c => c.id === r.case);
    if (cs.expectMismatch) { s.mis = shown(m, d) ? "showed off-topic questions" : "caught it"; continue; }
    const rt = R[m][r.id] || "";
    if (d.fit === "no") s.falseFit++;
    if (!shown(m, d)) s.lost++;
    [...rt].forEach(c => { s[c]++; s.n++; });
  }
}
out.push("| Run | Questions | Useful | Partly | Weak | Wrong | `fit: no` on a right topic | Runs the student saw no questions | Mislinked topic |", "|---|---|---|---|---|---|---|---|---|");
for (const m of Object.keys(RUNS)) { const s = score[m], pc = k => `${s[k]} (${Math.round(100 * s[k] / s.n)}%)`; out.push(`| ${NAME[m]} | ${s.n} | ${pc("U")} | ${pc("P")} | ${pc("W")} | ${pc("X")} | ${s.falseFit} of 14 | ${s.lost} of 14 | ${s.mis} |`); }
out.push("");
for (const cs of data.cases) {
  out.push(`### ${cs.course}, ${cs.exam}: ${cs.topic}${cs.expectMismatch ? " (material wrongly linked: nervous-system cards)" : ""}`, "", `Assignments: ${cs.assignments.join("; ")}`, "");
  for (const N of [3, 10]) {
    const id = `${cs.id}@${N}`; if (!fs.existsSync(path.join(__dirname, "results", "haiku", id + ".json"))) continue;
    for (const m of Object.keys(RUNS)) {
      const d = load(m, id), rt = R[m][id] || "", seen = [];
      out.push(`**${NAME[m]}, ${N} asked** — fit: ${d.fit}${d.about ? ` (about: ${d.about})` : ""}${shown(m, d) ? "" : " → the app shows the \"looks like it's about another topic\" box, not these questions"}`, "");
      (d.questions || []).forEach((q, i) => {
        const t = /2$/.test(m) ? tidyQ(q.q) : q.q, dup = /2$/.test(m) && seen.some(w => sameQ(w, t)); seen.push(t);
        out.push(`${i + 1}. ${rt[i] ? `*${LABEL[rt[i]]}*` : ""} ${t}${dup ? " *(dropped as a repeat)*" : ""}`);
      });
      if (!(d.questions || []).length) out.push("(no questions)");
      out.push("");
    }
  }
}
console.log(out.join("\n"));
