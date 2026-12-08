// Ground truth for tests/student-sim.e2e.js: dates, the student's own (off-app) choices, scores, the oracle for "what should I do next".
const {rng} = require("./personas");

const isoOf = ms => new Date(ms).toISOString().slice(0, 10);
const addDaysIso = (iso, n) => isoOf(Date.parse(iso + "T00:00:00Z") + n * 864e5);
const isoDow = (startIso, d) => { const g = new Date(Date.parse(startIso + "T00:00:00Z") + d * 864e5).getUTCDay(); return g === 0 ? 7 : g; };   // 1 Mon .. 7 Sun
const MON = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WD = ["", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const WD3 = ["", "mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
// a normal-ish random number (mean 0, sd 1)
const gauss = r => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) / Math.sqrt(0.5); };

/* How a student says a due date in the quick-add bar, from the day it's announced (a) to the day it's due (d) */
function dayPhrase(r, startIso, a, d){
  const k = d - a, dow = isoDow(startIso, d), iso = addDaysIso(startIso, d), m = Number(iso.slice(5, 7)), dd = Number(iso.slice(8, 10));
  const x = r();
  if (k <= 0) return "today";
  if (k === 1) return x < 0.5 ? "tomorrow" : x < 0.8 ? "tmrw" : WD3[dow];
  if (k <= 6) return x < 0.45 ? WD[dow] : x < 0.75 ? WD3[dow] : x < 0.9 ? "this " + WD3[dow] : `${MON[m - 1]} ${dd}`;
  if (k <= 13) return x < 0.35 ? "next " + WD[dow] : x < 0.7 ? `${MON[m - 1]} ${dd}` : x < 0.85 ? `${m}/${dd}` : `in ${k} days`;
  return x < 0.6 ? `${MON[m - 1]} ${dd}` : `${m}/${dd}`;
}

/* Study need: well-prepared study hours for an exam = it.E. Score models. */
function assignmentScore(st, p, r){
  const c = Math.min(1, st.prog / Math.max(0.25, st.it.E));
  let q = p.prof.ability + 0.05 * gauss(r) - 0.55 * (1 - c);
  q -= 0.1 * (st.lateDays || 0);
  return Math.round(clamp(q, 0, 1) * 1000) / 10;
}
function examScore(st, p, r, sickToday){
  const prep = Math.min(1.15, st.studied / Math.max(0.5, st.it.E));
  let q = p.prof.ability - 0.17 + 0.2 * Math.min(1, prep) + 0.02 * Math.max(0, prep - 1) + (st.fc ? 0.02 : 0) + (st.prepPlan ? 0.015 : 0) + 0.045 * gauss(r);
  if (sickToday) q -= 0.08;
  if (st.gradeDrop) q -= st.gradeDrop;
  return Math.round(clamp(q, 0.25, 1) * 1000) / 10;
}

/* The student's own choice of what to work on (no app, or not following it): [{st, h}] within budget */
function ownPlan(p, sts, d, budget, r){
  const style = p.prof.style;
  const open = sts.filter(st => st.inApp !== "never" && !st.dropped && !st.submitted && (st.known || st.it.known === "syl") && st.due >= d - 3);
  const rem = st => st.it.exam ? Math.max(0, st.it.E - st.studied) : Math.max(0, st.it.E - st.prog);
  const out = [];
  let left = budget;
  const give = (st, h) => { h = Math.min(h, left, rem(st) + (st.it.exam ? st.it.E * 0.15 : 0)); h = Math.round(h * 4) / 4; if (h >= 0.25) { out.push({st, h}); left -= h; } };
  const dl = st => st.due - d;
  const byDue = open.slice().sort((a, b) => a.due - b.due || (b.it.wt || 0) - (a.it.wt || 0));
  let mode = style;
  if (style === "inconsistent") mode = r() < 0.5 ? "procrastinator" : r() < 0.6 ? "steady" : "crammer";
  if (mode === "planner" || mode === "steady") {
    // spread each piece of work over the days before it (exams: the 9 days before; quizzes: 3), earliest due first
    const lead = st => st.it.exam ? (st.it.type === "Quiz" ? 3 : 9) : Math.max(2, Math.ceil(st.it.E / (mode === "planner" ? 1.5 : 2)));
    byDue.forEach(st => { const L = dl(st); if (L < 0) { give(st, rem(st)); return; } if (L > lead(st)) return; const share = rem(st) / Math.max(1, st.it.exam ? L : L + (st.it.time && st.it.time < "12:00" ? 0 : 1)); give(st, Math.max(share, 0.5)); });
    if (left > 0.5) byDue.forEach(st => { if (dl(st) >= 0 && dl(st) <= lead(st) + 3) give(st, rem(st)); });
  } else if (mode === "procrastinator") {
    byDue.forEach(st => { const L = dl(st); if (L < 0 || L <= (st.it.exam ? (st.it.type === "Quiz" ? 0 : 1) : (st.it.E >= 6 ? 2 : 1))) give(st, rem(st)); });
    left = Math.min(left, budget * 0.7);
  } else if (mode === "crammer") {
    byDue.forEach(st => { const L = dl(st); if (L < 0 || (!st.it.exam && L <= 1) || (st.it.exam && L <= (st.it.type === "Quiz" ? 1 : 3))) give(st, rem(st)); });
  }
  return out;
}

/* Oracle: what a sensible planner with the same task list would do first right now. urgency x weight x remaining effort, against
   the time the student said they have before each due date. Returns [{st, score, why}] best first. */
function oracle(p, sts, d, nowHour, capByDay){
  const out = [];
  sts.forEach(st => {
    if (!st.appId || st.dropped || st.submitted || st.inApp === "deleted") return;
    const L = st.due - d;
    const isEx = st.it.exam;
    if (isEx && (L <= 0 || L > (st.it.type === "Quiz" ? 4 : 10))) return;
    if (!isEx && L < -3) return;
    if (!isEx && L === 0 && st.it.time && Number(st.it.time.slice(0, 2)) <= nowHour) return;
    const rem = isEx ? Math.max(0, st.it.E - st.studied) : Math.max(0, st.it.E - st.prog);
    if (rem < 0.25 && !(L <= 0 && !isEx)) return;
    let cap = 0; for (let i = 0; i < Math.max(1, isEx ? L - 1 : L + 1); i++) cap += capByDay(d + i);
    const pressure = L < 0 ? 1.6 : rem / Math.max(0.5, cap);
    const W = st.it.wt || 1;
    const Wf = 0.6 + 0.35 * Math.log(1 + W / 3);
    out.push({st, score: Math.min(pressure, 2) * Wf, L, rem, W});
  });
  return out.sort((a, b) => b.score - a.score);
}

module.exports = {isoOf, addDaysIso, isoDow, dayPhrase, assignmentScore, examScore, ownPlan, oracle, clamp, gauss, rng, WD, WD3, MON};
