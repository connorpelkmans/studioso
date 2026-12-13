// node tests/est-study/learn.js [--policy=current|new] [--students=a,b]
// Does StudyBoard learn how long things take *this* student? Six realistic students, from very fast to slow, finish 60 tasks
// one at a time in the real app. Each tracks time the way real students do: some run the Focus timer (not always for the
// whole task), some log time afterwards, some type their own guess of the hours, some answer "How long did it take?" when
// the app asks (with a number, or just "quicker / about right / longer"), some never do anything.
// Before each task, the estimate StudyBoard shows is compared with the time it really takes this student; at checkpoints,
// the estimates for every catalogue item are compared with what each would take them.
// --policy says when the app asks "How long did it take?", mirroring the app's rules (current: only for tasks with hours
// you typed and no timer time; new: see 92-accuracy.js).
"use strict";
const {catalogue} = require("./catalogue");
const {start, task, NOW} = require("./app");
const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")));
const POLICY = args.policy || "current", N = Number(args.n || 60), CHECK = [0, 10, 25, 60].filter(c => c <= N);

function rng(seed){ let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const gauss = R => { let u = 0, v = 0; while (!u) u = R(); while (!v) v = R(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const mid = r => Math.sqrt(r[0] * r[1]);
const WRITING = /essay|paper|report|review|letter|bibliograph|thesis|response|discussion|reflection|narrative|analysis/i, MATHY = /hw|webassign|problem|connect|calc|precalc|excel|stat/i;
const kindOf = it => WRITING.test(it.title) ? "writing" : MATHY.test(it.title) ? "math" : "other";

// The students: speed (x the average student's time), per-kind speed, and how they track time
const STUDENTS = [
  {id: "fast-timer", blurb: "Fast (0.65x), runs the Focus timer on most tasks, answers when asked", s: 0.65, timer: 0.7, cover: [0.85, 1], log: 0, typed: 0.1, answer: 0.8, exact: 0.6},
  {id: "avg-rarely", blurb: "Average speed, rarely tracks anything, answers about half the time", s: 1, timer: 0.1, cover: [0.8, 1], log: 0, typed: 0.15, answer: 0.5, exact: 0.3},
  {id: "slow-typer", blurb: "Slow (1.5x), never uses the timer, types own hour guesses for some tasks, answers mostly with a tap", s: 1.5, timer: 0, cover: [1, 1], log: 0, typed: 0.35, answer: 0.7, exact: 0.3},
  {id: "slow-writer", blurb: "Average overall but slow at writing (1.6x) and quick at math (0.7x), timer sometimes, forgets to start it", s: 1, k: {writing: 1.6, math: 0.7}, timer: 0.4, cover: [0.55, 1], log: 0, typed: 0.1, answer: 0.6, exact: 0.5},
  {id: "very-fast-partial", blurb: "Very fast (0.6x), starts the timer then forgets it (covers half to 90%)", s: 0.6, timer: 0.5, cover: [0.5, 0.9], log: 0, typed: 0, answer: 0.3, exact: 0.5},
  {id: "slow-logger", blurb: "Slowish (1.3x), logs time afterwards with the +15m buttons on half the tasks", s: 1.3, timer: 0, cover: [1, 1], log: 0.5, typed: 0, answer: 0.5, exact: 0.4}
].filter(p => !args.students || args.students.split(",").includes(p.id));

const pool = catalogue.filter(it => it.type !== "Exam" && it.type !== "Quiz");
// small recurring work is most of a term: draw it three times as often
const draw = R => { const w = pool.map(it => mid(it.truth) <= 2 ? 3 : 1), tot = w.reduce((a, b) => a + b, 0); let x = R() * tot; for (let i = 0; i < pool.length; i++) { x -= w[i]; if (x <= 0) return pool[i]; } return pool[pool.length - 1]; };
const vary = (title, R) => title.replace(/\d+(\.\d+)?/, m => m.includes(".") ? `${1 + Math.floor(R() * 12)}.${1 + Math.floor(R() * 5)}` : String(1 + Math.floor(R() * 12)));

async function runStudent(env, P){
  const R = rng("est:" + P.id), speed = it => P.s * ((P.k && P.k[kindOf(it)]) || 1);
  const hist = Array.from({length: N}, (_, i) => { const it = draw(R); return Object.assign({}, it, {title: vary(it.title, R)}); });
  // what each really takes this student (with the usual task-to-task noise)
  const real = hist.map(it => mid(it.truth) * speed(it) * Math.exp(gauss(R) * 0.22));
  const typed = hist.map(it => R() < P.typed ? Math.max(0.25, Math.round(mid(it.truth) * Math.exp(gauss(R) * 0.25) * 4) / 4) : null);
  const H = hist.map((it, i) => task("h" + i, it, {hours: typed[i], created: NOW.getTime() - (N - i + 5) * 864e5, due: new Date(NOW.getTime() - (N - i - 2) * 864e5).toISOString().slice(0, 10)}));
  const T = pool.map((it, i) => task("t" + i, it));
  const seed = {v: 2, updated: 1, notes: [], decks: [], files: [], events: [], settings: {dailyHours: 3}, courses: [...new Set(H.concat(T).map(t => t.courseId))].map(id => ({id, name: id.slice(2).toUpperCase(), code: id.slice(2).toUpperCase(), color: "#3B6FE0"})), tasks: H.concat(T)};
  const ctx = await env.browser.newContext({timezoneId: "UTC", serviceWorkers: "block"});
  await ctx.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)/.test(u.toString()), r => r.fulfill({status: 503, body: ""}));
  await ctx.addInitScript(s => { window.__SB_TEST = true; localStorage.setItem("coursework:v2", s); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", '"local"'); }, JSON.stringify(seed));
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message));
  await pg.clock.install({time: NOW}); await pg.goto(env.base);
  await pg.waitForFunction(() => window.__sbEst && window.__sbSync, null, {timeout: 30000}); await pg.waitForTimeout(300);
  const testEst = async () => pg.evaluate(ids => ids.map(id => window.__sbEst(id)), T.map(t => t.id));
  const checks = {}, step = [];
  let askedLast = false, measured = 0, usualN = 0; const askedKinds = new Set();
  for (let i = 0; i <= N; i++) {
    if (CHECK.includes(i)) checks[i] = await testEst();
    if (i === N) break;
    // --usual=1: the first task of a kind asks "How long do these usually take you?" (maybeAskUsual in 92-accuracy.js); the student
    // answers from memory: their typical time for this kind, remembered loosely (x e^N(0, 0.35)) and on the short side (x0.85, the
    // planning fallacy), as the nearest of the four buttons
    if (args.usual === "1") {
      const q = await pg.evaluate(id => { const P = window.__sbPrior.priorEstimate(window.__sbSync.state.tasks[id]); const u = ((window.__sbSync.state.settings.accuracy || {}).usual) || {}; return {kk: P.kk || P.g, g: P.g, h: P.h, had: !!u[P.kk || P.g]}; }, H[i].id);
      if (!q.had && !askedKinds.has(q.kk) && !typed[i]) {
        askedKinds.add(q.kk);
        if (R() < P.answer) {
          const recall = mid(hist[i].truth) * speed(hist[i]) * Math.exp(gauss(R) * 0.35) * 0.85, M = [0.5, 1, 1.5, 2.5];
          const r = M.reduce((b, m) => Math.abs(Math.log(recall / q.h / m)) < Math.abs(Math.log(recall / q.h / b)) ? m : b, M[0]);
          await pg.evaluate(([kk, g, r]) => { const S = window.__sbSync, st = S.state; const u = Object.assign({}, (st.settings.accuracy || {}).usual || {}); u[kk] = {r, g, kk, at: Date.now()};
            st.settings = Object.assign({}, st.settings, {accuracy: Object.assign({}, st.settings.accuracy || {}, {usual: u})}); S.saveSettings(); if (window.SBACC.bust) window.SBACC.bust(); }, [q.kk, q.g, r]);
          usualN++;
        }
      }
    }
    const id = H[i].id, e = await pg.evaluate(id => window.__sbEst(id), id), it = hist[i], h = real[i];
    step.push({i, est: e.E, lo: e.lo, hi: e.hi, real: h});
    // how this student tracked it
    const p = {status: "done", doneAt: NOW.getTime() - (N - i) * 864e5 + 3600e3, pct: 100};
    const timer = R() < P.timer, logged = !timer && R() < P.log;
    if (timer) p.focusMin = Math.round(h * 60 * (P.cover[0] + R() * (P.cover[1] - P.cover[0])));
    if (logged) p.focusMin = Math.max(15, Math.round(h * 60 * (0.85 + R() * 0.3) / 15) * 15);
    // would the app ask "How long did it take?" (mirrors maybeAskTook in 92-accuracy.js)
    const fm = p.focusMin || 0, ref = POLICY === "new" ? e.E : typed[i];
    let ask;
    if (POLICY === "new") {
      ask = fm < 1 || fm < e.E * 60 * 0.6;
      if (ask && measured >= Number(args.askall != null ? args.askall : 12)) { if (askedLast) { ask = false; askedLast = false; } else askedLast = true; }
      else if (ask) askedLast = true;
    } else {
      ask = !!typed[i] && fm < 1;
      if (ask) { if (askedLast) { ask = false; askedLast = false; } else askedLast = true; }
    }
    if (ask && R() < P.answer) {
      if (R() < P.exact) p.actualMin = Math.round(h * 60 * (0.9 + R() * 0.25) / 5) * 5;
      else p.feel = h < ref * 0.8 ? "q" : h > ref * 1.25 ? "l" : "r";
      if (POLICY === "new") p.estH = e.E;
    }
    if (p.actualMin || p.feel || fm >= 10) measured++;
    await pg.evaluate(([id, p]) => { const S = window.__sbSync, t = S.clone(S.state.tasks[id]); S.applyChanges([{kind: "task", id, after: Object.assign(t, p)}], null); }, [id, p]);
    await pg.clock.fastForward(6000);
  }
  await ctx.close();
  if (errs.length) console.error(P.id, "page errors:", errs.slice(0, 3));
  // scores: against what each catalogue item takes this student
  const score = list => {
    const r = list.map((e, j) => { const it = pool[j], m = mid(it.truth) * speed(it); return {q: e.E / m, inR: m >= e.lo - 1e-9 && m <= e.hi + 1e-9}; });
    const lg = r.map(x => Math.log(x.q)), n = r.length;
    return {bias: Math.exp(lg.reduce((a, b) => a + b, 0) / n), err: Math.exp(lg.reduce((a, b) => a + Math.abs(b), 0) / n), inR: r.filter(x => x.inR).length / n};
  };
  const stepScore = (from, to) => { const s = step.slice(from, to), lg = s.map(x => Math.log(x.est / x.real)); return {err: Math.exp(lg.reduce((a, b) => a + Math.abs(b), 0) / s.length), bias: Math.exp(lg.reduce((a, b) => a + b, 0) / s.length), inR: s.filter(x => x.real >= x.lo && x.real <= x.hi).length / s.length, w15: s.filter(x => Math.abs(Math.log(x.est / x.real)) <= Math.log(1.5)).length / s.length}; };
  if (args.usual === "1") console.log(`  ${P.id}: answered the usual-time question for ${usualN} kinds`);
  return {P, checks: Object.fromEntries(Object.entries(checks).map(([k, v]) => [k, score(v)])), early: stepScore(0), first: stepScore(3, 13), late: stepScore(Math.floor(N / 2))};
}

(async () => {
  const env = await start(), f = x => x.toFixed(2), pc = x => Math.round(x * 100) + "%";
  try {
    console.log(`policy: ${POLICY}, ${N} finished tasks each\n`);
    const all = [];
    for (const P of STUDENTS) {
      const r = await runStudent(env, P); all.push(r);
      console.log(`## ${P.id}: ${P.blurb}`);
      console.log("   catalogue estimates after N tasks   " + Object.entries(r.checks).map(([k, v]) => `N=${k}: bias x${f(v.bias)} err x${f(v.err)} in-range ${pc(v.inR)}`).join(" | "));
      console.log(`   next-task estimate, 2nd half of term: bias x${f(r.late.bias)} err x${f(r.late.err)} real time in range ${pc(r.late.inR)} within x1.5 ${pc(r.late.w15)}`);
      console.log(`   next-task estimate, tasks 4-13:        bias x${f(r.first.bias)} err x${f(r.first.err)} real time in range ${pc(r.first.inR)} within x1.5 ${pc(r.first.w15)}`);
    }
    const last = all.map(r => r.checks[N] || r.checks[Math.max(...Object.keys(r.checks).map(Number))]);
    const gm = a => Math.exp(a.reduce((s, x) => s + Math.log(x), 0) / a.length);
    console.log(`\nAll students after ${N} tasks: typical error x${f(gm(last.map(x => x.err)))}, in range ${pc(last.reduce((s, x) => s + x.inR, 0) / last.length)}; next-task error (2nd half) x${f(gm(all.map(r => r.late.err)))}; next task within x1.5: tasks 4-13 ${pc(all.reduce((s, r) => s + r.first.w15, 0) / all.length)}, 2nd half ${pc(all.reduce((s, r) => s + r.late.w15, 0) / all.length)}`);
  } finally { await env.close(); }
})();
