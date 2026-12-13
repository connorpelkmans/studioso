// node tests/est-study/real-run.js: StudyBoard's estimate (for a new student) on real assignments found on the web, against the
// time students reported (tests/est-study/real.js). Scores: how far the estimate is from the reported middle (as a ratio), whether
// it falls inside the reported spread (when one is given), and whether StudyBoard's range overlaps it.
// --set=real2: the second, held-out set (tests/est-study/real2.js). --workload=0 leaves out what the course's syllabus or
// catalog says about time (credits, hours a week, hours per assignment), which is otherwise read the way the app's syllabus
// import reads it (parseWorkload in src/js/01-next-up.js) and put on the course.
"use strict";
const ARGS = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")));
const real = ARGS.set === "real2" ? require("./real2").real2 : ARGS.set === "both" ? require("./real").real.concat(require("./real2").real2) : require("./real").real;
const WL_SRC = require("fs").readFileSync(ARGS.wlsrc || require("path").join(__dirname, "..", "..", "src", "js", "01-next-up.js"), "utf8");
const parseWorkload = new Function(WL_SRC.slice(WL_SRC.indexOf("const WL_WHAT ="), WL_SRC.indexOf("// The course's workload as the estimate uses it")) + ";return parseWorkload;")();
const {start, estimates, task} = require("./app");
const f = x => (Math.round(x * 100) / 100).toFixed(2).padStart(6);
(async () => {
  const env = await start();
  try {
    // each course as a student would name it in the app: the course's own name (minus the school), one course per name
    const items = real.map(it => Object.assign({}, it)), names = [...new Set(items.map(it => String(it.course || "General")))];
    const courses = names.map((nm, i) => { const short = nm.replace(/^(Rose-Hulman|SDSU|MIT|Yale|Harvard|MSU Denver|Stanford|UC Berkeley|Purdue)\s+/i, ""), m = short.match(/^([A-Z][A-Z/&]*\s?\d{2,4}[A-Z]?)\s*(.*)$/); const c = {id: "c" + i, name: m ? (m[2] || m[1]) : short, code: m ? m[1] : "", color: "#3B6FE0"};
      // what the course says about time, as a syllabus import would put it on the course
      const src = items.find(it => String(it.course || "General") === nm && (it.statedHours || it.credits));
      if (src && ARGS.workload !== "0") { const w = parseWorkload(src.statedHours || ""); if (src.credits) c.credits = src.credits; if (w.perWeek || w.perItem || w.credits) c.workload = Object.assign({src: "syllabus"}, w); }
      return c; });
    if (ARGS.workload !== "0") courses.filter(c => c.workload || c.credits).forEach(c => console.log(`workload ${c.code || c.name}: ${JSON.stringify(Object.assign({credits: c.credits}, c.workload || {}, {quote: undefined}))}`));
    const tasks = items.map((it, i) => Object.assign(task("r" + i, it), {courseId: "c" + names.indexOf(String(it.course || "General"))})), est = await estimates(env, tasks, tasks.map(t => t.id), null, courses);
    let n = 0, inside = 0, nSpread = 0, overlap = 0, logs = [], rows = [], byKind = {};
    items.forEach((it, i) => {
      const e = est[i], E = e.E, mid = Number(it.took.mid), ms = it.type === "Exam" || it.type === "Quiz";
      if (!(mid > 0)) return;
      const q = E / mid, lo = ms ? E : e.lo, hi = ms ? E : e.hi, has = it.took.lo > 0 && it.took.hi > 0;
      n++; logs.push(Math.log(q));
      if (has) { nSpread++; if (E >= it.took.lo && E <= it.took.hi) inside++; if (hi >= it.took.lo && lo <= it.took.hi) overlap++; }
      const k = (e.basis.match(/^Typical for (an? )?([^,]+)/) || [])[2] || (ms ? "exam study" : "other");
      (byKind[k] = byKind[k] || []).push(Math.log(q));
      rows.push(`${it.title.slice(0, 34).padEnd(34)} ${String(it.course).replace(/^(Rose-Hulman|SDSU|MIT|Yale|Harvard|MSU Denver|Stanford|UC Berkeley|Purdue)\s+/i, "").slice(0, 14).padEnd(14)} took ${f(mid)}${has ? ` (${it.took.lo}-${it.took.hi})` : ""} n=${it.took.n || "?"}  app ${f(E)}${ms ? " (study)" : ` (${e.range})`}  x${q.toFixed(2)}${has ? (E >= it.took.lo && E <= it.took.hi ? " IN" : q < 1 ? " LOW" : " HIGH") : ""}  | ${ms ? "" : e.basis.slice(0, 80)}`);
    });
    rows.forEach(r => console.log(r));
    const gm = a => Math.exp(a.reduce((s, x) => s + x, 0) / a.length), ae = a => Math.exp(a.reduce((s, x) => s + Math.abs(x), 0) / a.length);
    console.log(`\n${n} assignments with a reported time. Typical bias x${gm(logs).toFixed(2)}, typical error x${ae(logs).toFixed(2)}; within x1.5 of the reported time: ${logs.filter(x => Math.abs(x) <= Math.log(1.5)).length} of ${n}`);
    if (nSpread) console.log(`${nSpread} with a reported spread: estimate inside it ${inside} (${Math.round(inside / nSpread * 100)}%), ranges overlap ${overlap} (${Math.round(overlap / nSpread * 100)}%)`);
    console.log("\nBy kind (typical bias, error, count):");
    Object.entries(byKind).sort((a, b) => b[1].length - a[1].length).forEach(([k, v]) => console.log(`  ${k.padEnd(28)} x${gm(v).toFixed(2)}  x${ae(v).toFixed(2)}  ${v.length}`));
  } finally { await env.close(); }
})();
