// Exam Day Forecast simulation: simulated students study a real Prep Plan (EXAMPREP.plan), the app's forecast is worked out the
// way forecastOf() does it from EXAMPREP.readiness (or EXAMPREP.forecast, when the code under test has one), and compared with
// the mark the student actually gets from a hidden knowledge model the app never sees.
"use strict";
const E = require("./engine.js");
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")).map(([k, v]) => [k, v == null ? true : v]));
const N = +(args.n || 400), SEED = +(args.seed || 1), NEW = !!args.new; let SHIFT = 0;
let rs = SEED; const rnd = () => { rs = (rs * 1664525 + 1013904223) >>> 0; return rs / 4294967296; };
const nrm = () => { let u = 0, v = 0; while (!u) u = rnd(); while (!v) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const binom = (n, p) => { let k = 0; for (let i = 0; i < n; i++) if (rnd() < p) k++; return k; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// the truth model's knobs (varied in the report, to see what the result depends on)
const T = {gExam: +(args.gexam || 1.3), tau: +(args.tau || 150), forget: +(args.forget || 40)};
const QUAL = {learn: 1, recall: 1.1, questions: 1.2, teach: 1.2, cards: 0.8, past: 1.3, recap: 0.9, light: 0.5};
const add = (d, n) => E.add(d, n);

function student(i){
  const base = 0.1 + 0.45 * rnd(), g = 0.5 + rnd(), over = 0.1 + 0.1 * nrm();
  const habits = [
    {name: "does it all", c: 1, quiz: 0.9, mock: 0.9, cards: 0.7},
    {name: "steady", c: 0.8, quiz: 0.6, mock: 0.6, cards: 0.5},
    {name: "patchy", c: 0.5, quiz: 0.4, mock: 0.3, cards: 0.4},
    {name: "barely", c: 0.2, quiz: 0.2, mock: 0.1, cards: 0.3},
    {name: "sessions only", c: 0.85, quiz: 0, mock: 0, cards: 0},
  ][i % 5];
  return {i, base, g, over, habits};
}

function run(st){
  const today = "2026-03-01", days = 10 + Math.floor(rnd() * 12), due = add(today, days), nT = 4 + Math.floor(rnd() * 4);
  const k0 = [], topics = [];
  for (let t = 0; t < nT; t++) {
    const k = clamp(st.base + 0.15 * nrm(), 0.02, 0.9); k0.push(k);
    const felt = k + st.over + 0.12 * nrm();
    topics.push({id: "t" + t, name: "Topic " + t, conf: felt < 0.3 ? "weak" : felt > 0.6 ? "strong" : "ok", weight: null, done: false, links: []});
  }
  const P = E.plan({today, due, topics, intensity: 90, style: [], dayInfo: () => ({cap: 150, load: 0}), place: (w, items) => E.simplePlace(w, items)});
  const sess = P.sessions.map(s => Object.assign({}, s, {done: false, didOn: null}));
  const usesCards = rnd() < st.habits.cards;
  if (usesCards) topics.forEach(t => t.links.push({k: "deck", id: "d" + t.id}));
  const k = k0.slice(), last = topics.map(() => null), quiz = {}, decks = {}, meas = topics.map(() => []);
  const observe = [10, 5, 2].filter(d => d < days), snaps = {};
  for (let d = 0; d <= days; d++) {
    const date = add(today, d);
    if (observe.includes(days - d)) snaps[days - d] = forecast(topics, sess, decks, quiz, meas, date, due);
    if (d === days) break;
    sess.filter(s => s.date === date).forEach(s => {
      if (rnd() > st.habits.c) return;
      s.done = true; s.didOn = date;
      s.topicIds.forEach(id => {
        const t = +id.slice(1), e = s.min / s.topicIds.length * (QUAL[s.kind] || 1);
        k[t] = 1 - (1 - k[t]) * Math.exp(-st.g * e / T.tau); last[t] = d;
        // a practice-questions session makes a quiz (10 questions), taken after the session
        if ((s.kind === "questions" || s.kind === "past") && rnd() < st.habits.quiz) {
          const n = 10, got = binom(n, Math.pow(k[t], 1.0)); const qid = "q" + id + d;
          topics[t].links.push({k: "quiz", id: qid}); quiz[qid] = Math.round(got / n * 100); meas[t].push({pct: got / n * 100, n, at: date, kind: "quiz"});
        }
      });
    });
    // the Mock Exam, on the plan's paper day: ~4 questions a topic, exam-like
    if (P.summary.paper === date && rnd() < st.habits.mock) topics.forEach((tp, t) => {
      const n = 4, got = binom(n, Math.pow(k[t], (1 + T.gExam) / 2)); const qid = "mock:" + tp.id;
      tp.links.push({k: "quiz", id: qid}); quiz[qid] = Math.round(got / n * 100); meas[t].push({pct: got / n * 100, n, at: date, kind: "mock"});
    });
    if (usesCards) topics.forEach((tp, t) => { decks["d" + tp.id] = {mastery: clamp(Math.pow(k[t], 0.7) + 0.05 * nrm(), 0, 1)}; });
  }
  // exam day: what is still known (a topic not studied for a while slips back), then a 40-question paper
  const kx = k.map((v, t) => k0[t] + (v - k0[t]) * Math.exp(-(last[t] == null ? 0 : days - last[t]) / T.forget));
  const pTrue = kx.map(v => Math.pow(v, T.gExam)), exp = pTrue.reduce((a, b) => a + b, 0) / nT * 100;
  const per = Math.round(40 / nT); let got = 0; pTrue.forEach(p => { got += binom(per, p); });
  return {st, days, nT, exp, mark: got / (per * nT) * 100, snaps, done: sess.filter(s => s.done).length / sess.length};
}

// forecastOf(), with the pure parts it uses (readyFor's inputs), at a given date
function forecast(topics, sess, decks, quiz, meas, today, due){
  const ss = sess.map(s => ({topicIds: s.topicIds, min: s.min, done: s.done, kind: s.kind, due: s.date, date: s.date}));
  let now = E.readiness({topics: clone(topics), sessions: ss, decks, quiz});
  let full = E.readiness({topics: clone(topics), sessions: ss.map(s => Object.assign({}, s, {done: true})), decks, quiz});
  if (NEW) {
    // each source's latest: the latest quiz and the mock, per topic
    const measured = Object.fromEntries(topics.map((t, i) => { const q = meas[i].filter(m => m.kind === "quiz").slice(-1), mk = meas[i].filter(m => m.kind === "mock").slice(-1);
      return [t.id, q.concat(mk).map(m => ({right: Math.round(m.pct * m.n / 100), total: m.n, date: m.at}))]; }));
    const now0 = now;
    now = E.predict({topics, ready: now0, sessions: ss, measured});
    full = E.predict({topics, ready: full, sessions: ss.map(s => Object.assign({}, s, {done: true})), measured, shift: SHIFT});
    // the exam-day figures carry the student's own history; today's doesn't
    const nowS = E.predict({topics, ready: now0, sessions: ss, measured, shift: SHIFT});
    now.pctS = nowS.pct;
  }
  const dueSoFar = ss.filter(s => s.due < today), rate = dueSoFar.length ? dueSoFar.filter(s => s.done).length / dueSoFar.length : null;
  const n0 = now.pctS != null ? now.pctS : now.pct;
  const pace = rate == null || n0 == null || full.pct == null ? null : Math.round(n0 + rate * (full.pct - n0));
  const cap = v => v == null ? null : Math.min(95, v);
  return {now: now.pct, pace: cap(pace), full: cap(full.pct)};
}
const clone = x => JSON.parse(JSON.stringify(x));

const rows = [], first = [];
for (let i = 0; i < N; i++) { const st = student(i); SHIFT = 0; const a = run(st); first.push(a);
  const f = a.snaps[2] || a.snaps[5]; const fc = f ? (f.pace != null ? f.pace : f.full) : null;
  SHIFT = NEW && fc != null ? E.calibrate([{forecast: fc, got: a.mark}]) : 0; rows.push(args.first ? a : run(st)); }
const stats = (pairs) => {
  const n = pairs.length, mx = pairs.reduce((a, p) => a + p[0], 0) / n, my = pairs.reduce((a, p) => a + p[1], 0) / n;
  let sxy = 0, sxx = 0, syy = 0; pairs.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; });
  const err = pairs.map(([x, y]) => x - y);
  return {n, mae: +(err.reduce((a, e) => a + Math.abs(e), 0) / n).toFixed(1), bias: +(err.reduce((a, e) => a + e, 0) / n).toFixed(1), r: +(sxy / Math.sqrt(sxx * syy)).toFixed(2),
    within10: Math.round(err.filter(e => Math.abs(e) <= 10).length / n * 100), over15: Math.round(err.filter(e => e >= 15).length / n * 100)};
};
const out = {truth: T, all: {}, byHabit: {}};
[10, 5, 2].forEach(d => {
  const pr = rows.filter(r => r.snaps[d]).map(r => { const f = r.snaps[d]; const v = f.pace != null ? f.pace : f.full; return v == null ? null : [v, r.mark, r]; }).filter(Boolean);
  out.all["T-" + d] = stats(pr);
  if (d === 5) ["does it all", "steady", "patchy", "barely", "sessions only"].forEach(h => { const q = pr.filter(p => p[2].st.habits.name === h); if (q.length > 2) out.byHabit[h] = Object.assign(stats(q), {meanFc: Math.round(q.reduce((a, p) => a + p[0], 0) / q.length), meanMark: Math.round(q.reduce((a, p) => a + p[1], 0) / q.length)}); });
});
// "your forecast clears the mark you need": how often that's said wrongly, for a need of 60 and 70
out.clears = [60, 70].map(need => { const pr = rows.filter(r => r.snaps[5]).map(r => { const f = r.snaps[5]; return [f.pace != null ? f.pace : f.full, r.mark]; }).filter(p => p[0] != null);
  const said = pr.filter(p => p[0] >= need); return {need, said: said.length, wrong: Math.round(said.filter(p => p[1] < need).length / Math.max(1, said.length) * 100), missed: pr.filter(p => p[0] < need && p[1] >= need).length}; });
out.markSpread = (() => { const m = rows.map(r => r.mark).sort((a, b) => a - b); return {p10: Math.round(m[Math.floor(m.length * .1)]), p50: Math.round(m[Math.floor(m.length * .5)]), p90: Math.round(m[Math.floor(m.length * .9)])}; })();
if (args.json) console.log(JSON.stringify(out)); else console.log(JSON.stringify(out, null, 1));
