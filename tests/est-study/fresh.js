// node tests/est-study/fresh.js: StudyBoard's estimate for every catalogue item for a brand-new student (no history), against
// the realistic range for an average student. Scores: the estimate's distance from the middle of the true range (as a ratio),
// whether the estimate falls inside the true range, and whether the two ranges overlap.
"use strict";
const {catalogue: cat0} = require("./catalogue"), {holdout} = require("./holdout");
const catalogue = process.argv.includes("--holdout") ? holdout : cat0;
const {start, estimates, task} = require("./app");
const mid = r => Math.sqrt(r[0] * r[1]);
const f = x => (Math.round(x * 100) / 100).toFixed(2).padStart(6);
(async () => {
  const env = await start();
  try {
    const tasks = catalogue.map((it, i) => task("k" + i, it)), ids = tasks.map(t => t.id);
    const est = await estimates(env, tasks, ids);
    let inside = 0, overlap = 0, logs = [], rows = [];
    catalogue.forEach((it, i) => {
      const e = est[i], E = e.E, q = E / mid(it.truth), ms = it.type === "Exam" || it.type === "Quiz";
      const lo = ms ? E : e.lo, hi = ms ? E : e.hi;
      const inR = E >= it.truth[0] && E <= it.truth[1], ov = hi >= it.truth[0] && lo <= it.truth[1];
      inside += inR; overlap += ov; logs.push(Math.log(q));
      rows.push(`${it.title.slice(0, 32).padEnd(32)} ${it.type.padEnd(10)} true ${f(it.truth[0])}-${f(it.truth[1]).trim().padEnd(5)}  app ${f(E)} (${ms ? "study" : e.range})  x${q.toFixed(2)} ${inR ? "IN" : q < 1 ? "LOW" : "HIGH"}${ms ? "" : "  | " + e.basis.slice(0, 90)}`);
    });
    rows.forEach(r => console.log(r));
    const n = catalogue.length, gm = Math.exp(logs.reduce((a, b) => a + b, 0) / n), mae = Math.exp(logs.reduce((a, b) => a + Math.abs(b), 0) / n);
    console.log(`\n${n} items: estimate inside the true range ${inside} (${Math.round(inside / n * 100)}%), ranges overlap ${overlap} (${Math.round(overlap / n * 100)}%)`);
    console.log(`typical bias x${gm.toFixed(2)} (1 = none), typical error x${mae.toFixed(2)} (geometric mean of how far off, either way)`);
  } finally { await env.close(); }
})();
