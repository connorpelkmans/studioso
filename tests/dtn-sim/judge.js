// node tests/dtn-sim/judge.js <out dir> [student,...] [--show]
// The ideal student's choice at every open of the app, from the truth the harness knows (real hours left, real weights,
// deadlines, late rules, the student's real free time over the next week), against what Do This Next put first.
//
// The ideal plan: work is scheduled earliest deadline first into the student's real free hours. When it can't all fit, the
// work that saves the fewest marks per hour is let go (or, when late work is accepted, done after its deadline) until the rest
// fits. Then:
//   - "must today": work in the plan that can't wait: skipping it today makes it (or something due after it) miss its deadline
//   - "fine": anything in the plan due within the next few deadlines when nothing must be done today
// A pick is judged:
//   OK         it's what must be done today (or, with nothing pressing, among the soonest work in the plan)
//   DROPPED    the ideal plan lets this go because better marks need the time
//   NOT-URGENT something else must be done today and this isn't it
//   NONE       the app had nothing to suggest while there was work
// Each mismatch is listed with the ideal choice, for a person to read with view.js and decide who is right.
"use strict";
const fs = require("fs"), path = require("path");
const args = process.argv.slice(2), show = args.includes("--show"), [dir, only] = args.filter(a => !a.startsWith("--"));
const ids = only ? only.split(",") : fs.readdirSync(dir).filter(f => f.endsWith(".json")).map(f => f.replace(/\.json$/, ""));
const STUDY_GAIN = 0.45, WORK_GAIN = 0.9, r2 = x => Math.round(x * 100) / 100;
const tmin = s => { const [h, m] = String(s || "23:59").split(":").map(Number); return h * 60 + m; };

// marks an hour of it saves, and what it costs to let it slip past its deadline
function value(t){
  const E = Math.max(0.25, t.E || t.rem || 1);
  if (t.study) return {perH: t.TW * STUDY_GAIN / E, slip: "lost", stake: t.TW * STUDY_GAIN};
  const perH = t.TW * WORK_GAIN / E;
  if (t.late === "penalty") return {perH, slip: "late", pen: (t.latePen || 10) / 100, stake: t.TW * Math.min(1, (t.latePen || 10) / 100 * 3)};
  if (t.late === "free") return {perH, slip: "free", stake: t.TW * 0.05};
  if (t.late === "none") return {perH, slip: "lost", stake: t.TW * WORK_GAIN};
  return {perH, slip: "late", pen: 0.1, stake: t.TW * 0.3};
}

function judgeOpen(o){
  const nowMin = tmin(o.time);
  // hours free by the end of day k (k = 0 today), from the student's real free time; past the week, the week's average
  const avg = o.next7.reduce((a, b) => a + b, 0) / 7, cap = k => o.hLeft + Array.from({length: Math.max(0, k)}, (_, i) => i < 7 ? o.next7[i] : avg).reduce((a, b) => a + b, 0);
  // the deadline of each piece of work, in days from now (fractional: due at 8 AM tomorrow is barely tomorrow)
  // (only work the student has put in the app: what isn't there, the app can't pick. ALLWORK=1 judges against all of it,
  // as the judge did before.)
  const work = o.truth.filter(t => t.rem > 0.01 && !t.markedDone && (process.env.ALLWORK || t.inApp !== false)).map(t => {
    const v = value(t), dueDay = t.over ? 0 : Math.max(0, t.dl);
    // by when it has to be done: the end of the day before for a morning deadline (classes all day), else its day
    const k = t.over ? 0 : t.dl === 0 ? 0 : tmin(t.time) < 15 * 60 ? dueDay - 1 : dueDay;
    return {t, v, k: Math.max(0, k), name: (t.study ? "Study for " : "") + t.title, over: t.over};
  }).filter(w => !(w.over && w.v.slip === "lost"));
  if (!work.length) return null;
  // Earliest deadline first; while something misses, the work that saves the fewest marks per hour gives up hours (all of
  // them if need be) until the rest fits. Partial work still counts: a half-studied exam or half a project earns part.
  const plan = work.slice().sort((a, b) => a.k - b.k || b.v.perH - a.v.perH);
  plan.forEach(w => { w.h = w.t.rem; });
  // late work that's accepted loses only a day or two of penalty: it goes last, it isn't lost
  // (study pays less the more of it is done, as the simulation scores exams: the score rises with the share of the study
  // needed that's done, to the power 0.6. So an hour of study is worth what the last hour kept adds: cheap to give up when
  // most is kept, dear when little is. Two exams short of time both get some, as the scores reward. LINEAR=1 prices every
  // hour of study the same, as the judge did before.)
  const CONCAVE = !process.env.LINEAR;
  const cost = w => {
    if (w.t.study && CONCAVE) { const E = Math.max(0.25, w.t.E || w.t.rem || 1), f0 = Math.max(0, 1 - w.t.rem / E), f = Math.max(0.02, f0 + w.h / E); return w.t.TW * STUDY_GAIN * 0.6 * Math.pow(f, -0.4) / E; }
    return w.v.slip === "free" ? w.v.perH * 0.05 : w.v.slip === "late" ? w.v.perH * Math.min(1, w.v.pen * 3) : w.v.perH;
  };
  for (let guard = 0; guard < 3000; guard++) {
    let load = 0, miss = null;
    for (const w of plan) { if (w.h <= 0) continue; load += w.h; if (load > cap(w.k) + 1e-6) { miss = w; break; } }
    if (!miss) break;
    const over = load - cap(miss.k), cand = plan.filter(w => w.h > 0 && w.k <= miss.k).sort((a, b) => cost(a) - cost(b));
    const c = cand[0]; c.h = Math.max(0, c.h - (c.t.study && CONCAVE ? Math.min(over, 0.25) : over)); if (c.h < 0.1) c.h = 0;
  }
  const kept = plan.filter(w => w.h > 0), out = plan.filter(w => w.h <= 0);
  // What must get time today: if it gets none of today's hours (today goes to the rest, soonest first), something misses
  const dayH = i => i === 0 ? o.hLeft : i <= 7 ? o.next7[i - 1] : avg;
  const feasible = (ban, first) => {
    const left = new Map(kept.map(w => [w, w.h])), last = kept.reduce((m, w) => Math.max(m, w.k), 0);
    for (let i = 0; i <= last; i++) {
      let h = dayH(i);
      for (const w of (i === 0 && first ? [first].concat(kept.filter(y => y !== first)) : kept)) { if (h <= 1e-9) break; if (i === 0 && w === ban) continue; const x = Math.min(h, left.get(w)); left.set(w, left.get(w) - x); h -= x; }
      for (const w of kept) if (w.k === i && left.get(w) > 0.05) return false;
    }
    return true;
  };
  const must = feasible(null) ? kept.filter(w => !feasible(w)) : kept.filter(w => w.k === 0);
  const soon = kept.slice(0, 3);
  // (work the ideal plan keeps that can go first today with every deadline still met, all of it before anything else: a
  // 15-minute quiz due the night before an exam takes nothing from the exam's study by being done first, since its time
  // comes before that deadline either way. Earliest deadline first is the ideal plan's own order.)
  const firstOk = w => !!w && kept.includes(w) && feasible(null, w);
  return {kept, out, must, soon, firstOk};
}

const MIN_STAKE = Number(process.env.MIN_STAKE || 0.5);
const norm = s => String(s || "").replace(/^Study for /, "");
for (const id of ids) {
  const L = JSON.parse(fs.readFileSync(path.join(dir, id + ".json"), "utf8"));
  const tally = {OK: 0, "OK~": 0, DROPPED: 0, "NOT-URGENT": 0, NONE: 0}, rows = [];
  for (const day of L.opens) for (const o of day.opens) {
    const J = judgeOpen(o); if (!J) continue;
    const nu = o.app.nu, pick = nu && nu.title ? nu.title : null;
    let verdict;
    if (!pick) verdict = "NONE";
    else {
      // (an Exam Prep session, "NURS 320 Pharm Final Exam: Timed practice", is study for that exam)
      // (it's a task of its own, not a study card, so it counts whichever way the card shows it)
      const isStudy = !!(nu && nu.study), match = w => norm(w.name) === norm(pick) && !!w.t.study === isStudy || w.name === pick || w.t.study && pick.includes(w.t.title + ":");
      const gone = J.out.find(match);
      if (gone && gone.v.slip !== "late" && !J.kept.some(match)) verdict = "DROPPED";
      else if (J.must.length && !J.must.some(match) && !(!process.env.NOFIRST && J.firstOk(J.kept.find(match)))) verdict = "NOT-URGENT";
      else verdict = "OK";
    }
    // marks at stake: the most the ideal choices could lose by waiting, against the app's pick
    const pw = J.kept.concat(J.out).find(w => norm(w.name) === norm(pick) || pick && w.t.study && pick.includes(w.t.title + ":")), pickStake = pw ? pw.v.stake : 0;
    const idealStake = Math.max(0, ...(J.must.length ? J.must : J.soon).map(w => w.v.stake * Math.min(1, w.h / Math.max(0.25, w.t.rem))));
    if (verdict !== "OK" && idealStake - pickStake < MIN_STAKE && verdict !== "NONE") verdict = "OK~";
    tally[verdict] = (tally[verdict] || 0) + 1;
    if (!verdict.startsWith("OK")) rows.push(`  d${day.d} ${day.dow} ${o.time} [${verdict}] app: ${pick || "-"} ${nu && nu.alloc ? "(" + nu.alloc + ")" : ""} | ideal: ${(J.must.length ? J.must : J.soon).slice(0, 3).map(w => `${w.name} (${w.t.TW}%, ${r2(w.h)}/${r2(w.t.rem)}h, dl ${w.t.over ? "over" : w.t.dl})`).join("; ")}${J.out.length ? " | let go: " + J.out.slice(0, 3).map(w => w.name).join(", ") : ""}`);
  }
  const n = Object.values(tally).reduce((a, b) => a + b, 0);
  console.log(`### ${L.name}: ${tally.OK + tally["OK~"]}/${n} OK (${tally["OK~"]} close calls), dropped ${tally.DROPPED}, not urgent ${tally["NOT-URGENT"]}, none ${tally.NONE}`);
  if (show) rows.forEach(r => console.log(r.slice(0, 330)));
}
