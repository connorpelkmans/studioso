// Builds the exact request Teach It Back's makeQs() sends (src/js/99-teach-back.js), by pulling QSYS, qsysFor and
// QSCHEMA from the source itself, so the test runs the app's real prompt.
const fs = require("fs"), path = require("path");
const SRC = fs.readFileSync(path.join(__dirname, "../../src/js/", "99-teach-back.js"), "utf8");
const grab = re => { const m = SRC.match(re); if (!m) throw new Error("not found: " + re); return m[0]; };
const code = [grab(/const QSCHEMA = [\s\S]*?required: \["fit", "questions"\]\};/), grab(/const QFIT_SYS = [\s\S]*?Return JSON only\.";/), grab(/const qsysFor = .*;/)].join("\n");
const {QSCHEMA, qsysFor, QFIT_SYS} = new Function(code + "\nreturn {QSCHEMA, qsysFor, QFIT_SYS};")();
// what the app sends an on-device model (makeQs with qnDevice()): no fit question
const noFit = sc => { const p = Object.assign({}, sc.properties); delete p.fit; delete p.about; return Object.assign({}, sc, {properties: p, required: sc.required.filter(k => k !== "fit")}); };
const DEV_TAIL = JSON.parse((fs.readFileSync(path.join(__dirname, "../../src/js/", "01-ai-device.js"), "utf8").match(/const DEV_TAIL = (".*?");/) || [])[1]);
const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");
const clip = (s, n) => { s = String(s == null ? "" : s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s\S*$/, "") + "…" : s; };
// Gemini-style schema -> JSON schema (what toJsonSchema does in the app)
const toJson = s => { if (!s || typeof s !== "object") return s; const o = {}; for (const [k, v] of Object.entries(s)) { if (k === "type") o.type = String(v).toLowerCase(); else if (k === "properties") { o.properties = {}; for (const [p, x] of Object.entries(v)) o.properties[p] = toJson(x); } else if (k === "items") o.items = toJson(v); else o[k] = v; } return o; };

function build(cs, N){
  const cards = cs.cards.map((c, i) => ({c: {...c, id: cs.id + "-c" + i}, deck: {title: cs.deck}}));
  cards.sort((a, b) => (b.c.wrong || 0) - (a.c.wrong || 0) || (a.c.box || 0) - (b.c.box || 0));
  const P = {cards: cards.slice(0, Math.min(60, Math.max(12, N * 2))), notes: cs.notes, guide: cs.guide || ""};
  const items = [];
  P.cards.forEach(({c, deck}) => items.push({label: `From card: ${clip(c.front, 60)}`, text: `Flashcard in "${deck.title}"${c.wrong ? ` (missed ${plural(c.wrong, "time")})` : ""}. Front: ${clip(c.front, 300)} Back: ${clip(c.back, 400)}`}));
  P.notes.forEach(n => items.push({label: `From note: ${clip(n.title, 60)}`, text: `Note "${n.title}":\n${n.text.replace(/\[\[|\]\]/g, "").slice(0, 2500)}`}));
  if (P.guide) items.push({label: "From your study guide", text: `Study guide:\n${P.guide.slice(0, 4000)}`});
  items.forEach((it, i) => it.ref = "S" + (i + 1));
  const user = `Course: ${cs.course}\nExam: ${cs.exam}\nTopic: ${cs.topic}\n\n<sources>\n${items.map(i => `[${i.ref}] ${i.text}`).join("\n\n").replace(/<\/?sources>/gi, " ")}\n</sources>`;
  return {id: `${cs.id}@${N}`, case: cs.id, N, system: qsysFor(N), user, schema: toJson(QSCHEMA), systemDev: qsysFor(N).replace(QFIT_SYS, ""), schemaDev: toJson(noFit(QSCHEMA)), maxTokens: Math.max(1200, 300 + N * 140), refs: Object.fromEntries(items.map(i => [i.ref, i.label]))};
}

const data = require("./sample-data.js");
const runs = [];
for (const cs of data.cases) for (const N of [3, 10]) if (!(cs.expectMismatch && N === 10)) runs.push(build(cs, N));
fs.writeFileSync(path.join(__dirname, "results", "prompts-v2.json"), JSON.stringify({devTail: DEV_TAIL, runs}, null, 1));
console.log(runs.length, "runs;", runs.map(r => r.id).join(" "));
