// Builds the exact request Teach It Back's check() sends for each answer set in answers.js: sources() order (study guide,
// then the topic's cards, then notes), questions and answers put together by compose(), SYS + QNOTE with the point limit
// for 3 questions, and the on-device variant (no 'fit') that the app sends Gemma.
const fs = require("fs"), path = require("path");
const SUF = process.argv[2] ? "-" + process.argv[2] : ""; // a second prompt version goes beside the first
const SRC = fs.readFileSync(path.join(__dirname, "../../src/js/99-teach-back.js"), "utf8");
const grab = re => { const m = SRC.match(re); if (!m) throw new Error("not found: " + re); return m[0]; };
// the app no longer grades with the AI on this device (it checks yourself instead); the on-device request is kept here as it was
// tested: the same prompt without the fit rule and field
const {SCHEMA, SYS, noFit, QNOTE} = new Function([grab(/const SCHEMA = [\s\S]*?Return JSON only\.";/), grab(/const noFit = .*;/), grab(/const QNOTE = .*;/)].join("\n") + "\nreturn {SCHEMA, SYS, noFit, QNOTE};")();
const FIT_SYS = SYS.match(/ Set 'fit' to 'no' only when[^"]*isn't counted\./)[0], SCHEMA_DEV = noFit(SCHEMA);
const DEV_TAIL = JSON.parse((fs.readFileSync(path.join(__dirname, "../../src/js/01-ai-device.js"), "utf8").match(/const DEV_TAIL = (".*?");/) || [])[1]);
const clip = (s, n) => { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, "") + "…" : s; };
const toJson = s => { if (!s || typeof s !== "object") return s; const o = {}; for (const [k, v] of Object.entries(s)) { if (k === "type") o.type = String(v).toLowerCase(); else if (k === "properties") { o.properties = {}; for (const [p, x] of Object.entries(v)) o.properties[p] = toJson(x); } else if (k === "items") o.items = toJson(v); else o[k] = v; } return o; };
const data = require("./sample-data.js"), A = require("./answers.js");
const M = 8; // pointsFor(3)
const sys = (SYS + QNOTE).replace(/At most 8 right and 8 missed points/g, `At most ${M} right and ${M} missed points`);
const runs = [];
for (const [cid, sets] of Object.entries(A)) {
  const cs = data.cases.find(c => c.id === cid);
  const qs = JSON.parse(fs.readFileSync(path.join(__dirname, "results/haiku2", cid + "@3.json"), "utf8")).questions.map(q => q.q);
  const items = [];
  if (cs.guide) items.push(`Study guide for this exam:\n${cs.guide.slice(0, 8000)}`);
  cs.cards.forEach(c => items.push(`Flashcard in deck "${cs.deck}". Front: ${clip(c.front, 300)} Back: ${clip(c.back, 500)}`));
  cs.notes.forEach(n => items.push(`Note "${n.title}":\n${n.text.slice(0, 6000)}`));
  const src = items.map((t, i) => `[S${i + 1}] ${t}`).join("\n\n");
  for (const [kind, ans] of Object.entries(sets)) {
    const text = qs.map((q, i) => `Question ${i + 1}: ${q}\nAnswer: ${ans[i] || "(no answer)"}`).join("\n\n");
    runs.push({id: `${cid}.${kind}`, case: cid, kind, system: sys, systemDev: sys.replace(FIT_SYS, ""), schema: toJson(SCHEMA), schemaDev: toJson(SCHEMA_DEV),
      user: `Course: ${cs.course}\nExam: ${cs.exam}\nTopic: ${cs.topic}\n\n<sources>\n${src}\n</sources>\n\n<explanation>\n${text}\n</explanation>`, maxTokens: 5000, temperature: 0.2});
  }
}
fs.writeFileSync(path.join(__dirname, "results", `grading-prompts${SUF}.json`), JSON.stringify({devTail: DEV_TAIL, runs}, null, 1));
fs.mkdirSync(path.join(__dirname, "results", `req-grading${SUF}`), {recursive: true});
for (const r of runs) fs.writeFileSync(path.join(__dirname, "results", `req-grading${SUF}`, r.id + ".txt"), `=== SYSTEM INSTRUCTIONS ===\n${r.system}\n\n=== RESPONSE JSON SCHEMA ===\n${JSON.stringify(r.schema)}\n\n=== USER MESSAGE ===\n${r.user}\n`);
console.log(runs.length, "grading runs");
