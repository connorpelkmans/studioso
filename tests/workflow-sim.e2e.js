// node tests/workflow-sim.e2e.js (Playwright + Chromium; see tests/pw.js)
// A workflow simulation: 20 fictional students (tests/workflow-sim/personas.js), each with their own way of studying, live through a
// whole term in the real app, one day at a time. Each student runs a combination of workflows (tests/workflow-sim/wf/<id>.js):
// importing from Anki, Notion or Todoist, a school calendar feed, reading pace, notes and links, flashcards, Exam Prep, shifts,
// Focus, breakdowns, grades and more. AI answers come from a fake Gemini that answers in the shape each feature asks for.
// Each workflow records findings (bugs, missing features, poor integration, low usefulness) and how well it served the student.
// Env: WSIM_DAYS (days, default the whole 105-day term), WSIM_STUDENTS (ids separated by commas, or a cluster letter A-E),
//      WSIM_PAR (students at once, default 3), WSIM_OUT (logs; default <tmp>/workflow-sim), WSIM_STRICT=1 (fail on any page error)
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const {personas, CLUSTER_STUDENTS, OWNERS} = require("./workflow-sim/personas");
const core = require("./workflow-sim/core");
const report = require("./workflow-sim/report");

const OUT = process.env.WSIM_OUT || path.join(os.tmpdir(), "workflow-sim");
fs.mkdirSync(OUT, {recursive: true});
const FULL = 15 * 7;
const DAYS = Math.max(3, Math.min(FULL, Number(process.env.WSIM_DAYS) || FULL));
const PAR = Math.max(1, Number(process.env.WSIM_PAR) || 3);

(async () => {
  const all = personas();
  let pick = all;
  const want = (process.env.WSIM_STUDENTS || "").trim();
  if (want) {
    const ids = /^[A-E]$/.test(want) ? CLUSTER_STUDENTS[want] : want.split(",").map(s => s.trim());
    pick = all.filter(p => ids.includes(p.id));
  }
  const {server, base} = await core.startServer();
  const browser = await chromium.launch({executablePath});
  const t0 = Date.now(), logs = [];
  console.log(`workflow-sim: ${pick.length} students, ${DAYS} days each, ${PAR} at a time -> ${OUT}`);
  try {
    const queue = pick.slice();
    await Promise.all(Array.from({length: Math.min(PAR, queue.length)}, async () => {
      while (queue.length) {
        const p = queue.shift(), s0 = Date.now();
        let lg;
        try { lg = await core.simulateStudent(browser, base, p, {days: DAYS, out: OUT}); }
        catch (e) { lg = {id: p.id, name: p.name, workflows: p.workflows, crashed: String(e && e.stack || e).slice(0, 1200), days: [], findings: [], metrics: {}, journal: [], errors: [{kind: "harness", msg: String(e.message || e)}], actionsFailed: []}; }
        lg.wallMs = Date.now() - s0;
        fs.writeFileSync(path.join(OUT, p.id + ".json"), JSON.stringify(lg, null, 1));
        logs.push(lg);
        const opens = lg.days.filter(x => x.open).length, pe = lg.errors.filter(e => e.kind === "pageerror").length;
        console.log(`  ${p.id.padEnd(8)} ${String(lg.days.length).padStart(3)} days, ${String(opens).padStart(3)} opens, ${Math.round(lg.wallMs / 1000)}s, ${lg.findings.length} findings, ${pe} page errors, ${lg.actionsFailed.length} failed actions${(lg.missingWorkflows || []).length ? ", no module yet: " + lg.missingWorkflows.join(",") : ""}${lg.crashed ? " CRASHED: " + lg.crashed.slice(0, 160) : ""}`);
      }
    }));
  } finally { await browser.close(); server.close(); }
  const wall = Date.now() - t0;
  const agg = report.aggregate(logs, {days: DAYS, wallMs: wall, owners: OWNERS});
  fs.writeFileSync(path.join(OUT, "aggregate.json"), JSON.stringify(agg, null, 1));
  fs.writeFileSync(path.join(OUT, "report.md"), report.markdown(agg, logs));
  console.log("\n" + report.summary(agg));
  let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
  ok(logs.length === pick.length && logs.every(l => !l.crashed), `every student was simulated (${logs.length}/${pick.length})`);
  ok(logs.every(l => l.days.length === DAYS), `each student lived all ${DAYS} days`);
  ok(logs.every(l => !l.errors.some(e => e.kind === "harness" && /!= simulated/.test(e.msg))), "the app's today matched the simulated day every time");
  if (process.env.WSIM_STRICT === "1") { const pe = logs.reduce((s, l) => s + l.errors.filter(e => e.kind === "pageerror").length, 0); ok(pe === 0, `no page errors (${pe})`); }
  console.log(`\n${n} checks passed in ${Math.round(wall / 1000)}s`);
})().catch(e => { console.error(e); process.exit(1); });
