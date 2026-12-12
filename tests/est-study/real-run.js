// node tests/est-study/real-run.js: StudyBoard's estimate (for a new student) on real assignments found on the web, against the
// time students reported (tests/est-study/real.js). Scores: how far the estimate is from the reported middle (as a ratio), whether
// it falls inside the reported spread (when one is given), and whether StudyBoard's range overlaps it.
"use strict";
const {real} = require("./real");
const {start, estimates, task} = require("./app");
const f = x => (Math.round(x * 100) / 100).toFixed(2).padStart(6);
(async () => {
  const env = await start();
  try {
    const items = real.map(it => Object.assign({}, it, {course: String(it.course || "GEN").replace(/^(stanford|princeton|berkeley|uw|cmu|harvard|mit|cornell|uiuc|umich|brown)\s+/i, "").replace(/\s+/g, "")}));
    const tasks = items.map((it, i) => task("r" + i, it)), est = await estimates(env, tasks, tasks.map(t => t.id));
    let n = 0, inside = 0, nSpread = 0, overlap = 0, logs = [], rows = [], byKind = {};
    items.forEach((it, i) => {
      const e = est[i], E = e.E, mid = Number(it.took.mid), ms = it.type === "Exam" || it.type === "Quiz";
      if (!(mid > 0)) return;
      const q = E / mid, lo = ms ? E : e.lo, hi = ms ? E : e.hi, has = it.took.lo > 0 && it.took.hi > 0;
      n++; logs.push(Math.log(q));
      if (has) { nSpread++; if (E >= it.took.lo && E <= it.took.hi) inside++; if (hi >= it.took.lo && lo <= it.took.hi) overlap++; }
      const k = (e.basis.match(/^Typical for (an? )?([^,]+)/) || [])[2] || (ms ? "exam study" : "other");
      (byKind[k] = byKind[k] || []).push(Math.log(q));
      rows.push(`${it.title.slice(0, 34).padEnd(34)} ${String(it.course).slice(0, 10).padEnd(10)} took ${f(mid)}${has ? ` (${it.took.lo}-${it.took.hi})` : ""} n=${it.took.n || "?"}  app ${f(E)}${ms ? " (study)" : ` (${e.range})`}  x${q.toFixed(2)}${has ? (E >= it.took.lo && E <= it.took.hi ? " IN" : q < 1 ? " LOW" : " HIGH") : ""}  | ${ms ? "" : e.basis.slice(0, 80)}`);
    });
    rows.forEach(r => console.log(r));
    const gm = a => Math.exp(a.reduce((s, x) => s + x, 0) / a.length), ae = a => Math.exp(a.reduce((s, x) => s + Math.abs(x), 0) / a.length);
    console.log(`\n${n} assignments with a reported time. Typical bias x${gm(logs).toFixed(2)}, typical error x${ae(logs).toFixed(2)}; within x1.5 of the reported time: ${logs.filter(x => Math.abs(x) <= Math.log(1.5)).length} of ${n}`);
    if (nSpread) console.log(`${nSpread} with a reported spread: estimate inside it ${inside} (${Math.round(inside / nSpread * 100)}%), ranges overlap ${overlap} (${Math.round(overlap / nSpread * 100)}%)`);
    console.log("\nBy kind (typical bias, error, count):");
    Object.entries(byKind).sort((a, b) => b[1].length - a[1].length).forEach(([k, v]) => console.log(`  ${k.padEnd(28)} x${gm(v).toFixed(2)}  x${ae(v).toFixed(2)}  ${v.length}`));
  } finally { await env.close(); }
})();
