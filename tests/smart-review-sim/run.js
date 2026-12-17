// Runs the term simulation for every student (in parallel, one process each) and prints how Smart Review did.
// node tests/smart-review-sim/run.js [--classic] [--json] [--seeds=3]
"use strict";
const {fork} = require("child_process");
const {run, PERSONAS, avg} = require("./sim");
const args = process.argv.slice(2), classic = args.includes("--classic"), json = args.includes("--json");
const nSeeds = Number((args.find(a => a.startsWith("--seeds=")) || "--seeds=3").slice(8));
const SEEDS = ["", "b", "c", "d", "e", "f", "g", "h"].slice(0, nSeeds);

function summarize(p, rs){
  const ex = k => avg(rs.flatMap(r => r.exams.filter(e => e.kind === k).map(e => e.result.all)));
  const exSeen = k => avg(rs.flatMap(r => r.exams.filter(e => e.kind === k).map(e => e.result.seen)));
  const fc = rs.flatMap(r => r.exams.filter(e => e.forecast != null && e.forecastTrue != null).map(e => e.forecast - e.forecastTrue));
  const cal = rs.flatMap(r => r.log.calib);
  const kn = rs.flatMap(r => r.log.known);
  return {id: p.id, who: p.who, mid: ex("mid"), fin: ex("fin"), midSeen: exSeen("mid"), finSeen: exSeen("fin"), hours: avg(rs.map(r => r.log.sec)) / 3600, reviews: avg(rs.map(r => r.log.reviews)),
    dueMax: avg(rs.map(r => r.log.dueMax)), unseenFinal: avg(rs.map(r => r.exams.filter(e => e.kind === "fin").reduce((s, e) => s + e.result.n - e.result.seenN, 0))),
    fcErr: avg(fc), fcAbs: avg(fc.map(Math.abs)), calPred: avg(cal.map(x => x[0])), calAct: avg(cal.map(x => x[1])), knErr: avg(kn.map(x => x[0] - x[1])), knAbs: avg(kn.map(x => Math.abs(x[0] - x[1]))), k: avg(rs.map(r => r.log.k || 1)), cards: rs[0].cards};
}

if (process.send) {   // a worker: one student
  process.on("message", m => { const p = PERSONAS.find(x => x.id === m.id); const rs = m.seeds.map(s => run(p, {classic: m.classic, seed: s})); process.send(summarize(p, rs)); process.exit(0); });
} else {
  Promise.all(PERSONAS.map(p => new Promise((ok, no) => { const w = fork(__filename); w.on("message", ok); w.on("error", no); w.on("exit", c => c && no(new Error("worker " + p.id + " exited " + c))); w.send({id: p.id, seeds: SEEDS, classic}); }))).then(rows => {
    if (json) { console.log(JSON.stringify(rows)); return; }
    const pc = x => (x * 100).toFixed(0) + "%", sg = x => (x >= 0 ? "+" : "") + pc(x);
    console.log(`Smart Review term simulation (${classic ? "Classic" : "Smart"} timing), ${SEEDS.length} runs each, ${rows[0].cards} cards a term`);
    console.log("student | midterm final | unseen@final | hours reviews | peak due | forecast err | pred/actual recall | %known err");
    rows.forEach(r => console.log(`${r.id.padEnd(7)} | ${pc(r.mid).padStart(6)} ${pc(r.fin).padStart(5)} | ${String(Math.round(r.unseenFinal)).padStart(12)} | ${r.hours.toFixed(1).padStart(5)} ${String(Math.round(r.reviews)).padStart(7)} | ${String(Math.round(r.dueMax)).padStart(8)} | ${sg(r.fcErr).padStart(12)} | ${(pc(r.calPred) + " / " + pc(r.calAct)).padStart(18)} | ${sg(r.knErr)} | k ${r.k.toFixed(2)}`));
    const all = k => avg(rows.map(r => r[k]));
    console.log(`AVERAGE | ${pc(all("mid")).padStart(6)} ${pc(all("fin")).padStart(5)} | ${String(Math.round(all("unseenFinal"))).padStart(12)} | ${all("hours").toFixed(1).padStart(5)} ${String(Math.round(all("reviews"))).padStart(7)} | ${String(Math.round(all("dueMax"))).padStart(8)} | ${sg(all("fcErr")).padStart(12)} | ${(pc(all("calPred")) + " / " + pc(all("calAct"))).padStart(18)} | ${sg(all("knErr"))}`);
  }).catch(e => { console.error(e); process.exit(1); });
}
