// node tests/dtn-sim.e2e.js (Playwright + Chromium; see tests/pw.js)
// Do This Next under a whole semester: five fictional students (tests/dtn-sim/personas.js) live a 15-week term day by day.
// Each day the student opens the app (or doesn't), adds the work announced that day, marks finished work done, enters returned
// marks, reads Do This Next and Today's Plan, and then spends that day's real free time the way they would: following the plan,
// or their own way. The harness knows the truth (real weights, real hours each item takes, what's done), so every open is saved
// with both what the app suggested and everything a careful advisor would weigh, for review (tests/dtn-sim/review.js).
// Env: DTN_STUDENTS (ids, comma separated), DTN_DAYS (default 105), DTN_OUT (default <tmp>/dtn-sim), DTN_PAR (default 5),
// DTN_HELDOUT=1 (run the held-out students of tests/dtn-sim/personas3.js instead)
// DTN_REAL=1 (each item's true hours drawn around its typical hours with the spread real students report, tests/dtn-sim/realtimes.js;
// the student still types estimates from the typical hours; DTN_REAL_SIGMA overrides the spread)
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), os = require("os");
const {chromium, executablePath} = require("./pw");
const {personas, heldOut, START, WEEKS} = require("./dtn-sim/personas");

const root = path.join(__dirname, "..");
const OUT = process.env.DTN_OUT || path.join(os.tmpdir(), "dtn-sim");
fs.mkdirSync(OUT, {recursive: true});
const DAYS = Math.min(WEEKS * 7, Number(process.env.DTN_DAYS) || WEEKS * 7);
const PAR = Math.max(1, Number(process.env.DTN_PAR) || 5);
const ONLY = (process.env.DTN_STUDENTS || "").split(",").map(s => s.trim()).filter(Boolean);
// Readiness evidence (see readyEvidence): how each student shows how ready they are for a test, if at all.
//   feel: rates how ready they feel (p each open, at most every 3 days), with a bias (+ is overconfident) and noise
//   quiz: takes a practice quiz of `size` questions (p each open), and retakes it straight away with chance `retake`
//   cards: keeps a deck of n flashcards linked to the test (updated with chance p each open)
const READY = process.env.DTN_READY !== "0";
// (DTN_FEEL_SD=2: self-ratings twice as noisy, closer to the weak link between how ready students feel and their marks that
// studies of exam predictions report; to see how much the app's choices depend on how good self-ratings are)
const FEEL_SD = Number(process.env.DTN_FEEL_SD) || 1;
const SNAP = process.env.DTN_SNAP || "";
const REAL = process.env.DTN_REAL === "1" ? require("./dtn-sim/realtimes") : null;
const READY_EV = {
  maya: {feel: {p: 0.5, bias: 0, sd: 0.12}, quiz: {p: 0.35, size: 10, retake: 0.2}, cards: {n: 50, p: 0.7}},
  priya: {feel: {p: 0.3, bias: -0.05, sd: 0.1}, quiz: {p: 0.3, size: 10, retake: 0.1}},
  marcus: {feel: {p: 0.5, bias: 0.08, sd: 0.15}},
  jake: {feel: {p: 0.5, bias: 0.2, sd: 0.15}, quiz: {p: 0.15, size: 5, retake: 0.5}},
  sofia: {feel: {p: 0.4, bias: 0.15, sd: 0.2}, cards: {n: 30, p: 0.4}},
  devon: {feel: {p: 0.3, bias: -0.05, sd: 0.1}, quiz: {p: 0.45, size: 10, retake: 0.3}, cards: {n: 60, p: 0.6}},
  lena: {feel: {p: 0.4, bias: 0.1, sd: 0.12}, quiz: {p: 0.2, size: 10, retake: 0.1}},
  tomas: {feel: {p: 0.3, bias: 0, sd: 0.12}},
  aisha: {feel: {p: 0.3, bias: 0.05, sd: 0.12}, quiz: {p: 0.3, size: 10, retake: 0.2}, cards: {n: 40, p: 0.6}},
  ben: {feel: {p: 0.5, bias: 0.15, sd: 0.2}, quiz: {p: 0.2, size: 5, retake: 0.5}},
  // held-out students (DTN_HELDOUT=1)
  odette: {feel: {p: 0.4, bias: -0.05, sd: 0.1}, quiz: {p: 0.25, size: 10, retake: 0.2}},
  kenji: {feel: {p: 0.4, bias: 0.05, sd: 0.12}, quiz: {p: 0.35, size: 10, retake: 0.3}, cards: {n: 80, p: 0.6}},
  wren: {feel: {p: 0.3, bias: 0.1, sd: 0.15}},
  mateo: {feel: {p: 0.2, bias: -0.1, sd: 0.12}},
  dana: {feel: {p: 0.4, bias: 0.1, sd: 0.15}, quiz: {p: 0.2, size: 5, retake: 0.4}, cards: {n: 40, p: 0.5}}};
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".css": "text/css", ".webmanifest": "application/manifest+json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".woff": "font/woff", ".wasm": "application/wasm", ".mp3": "audio/mpeg"};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p === "/") p = "/index.html";
  const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("no"); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
const COLORS = ["#3B6FE0", "#E0563B", "#2E9E6A", "#8A4FD6", "#D69A2E", "#2BA3B5"];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const r2 = x => Math.round(x * 100) / 100;
const iso = d => new Date(Date.parse(START + "T00:00:00Z") + d * 864e5).toISOString().slice(0, 10);
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
function rng(seed){ let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h += 0x6D2B79F5; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const hm = h => { const m = Math.round(h * 60); return String(Math.floor(m / 60) % 24).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0"); };
const tmin = s => { const [h, m] = String(s || "23:59").split(":").map(Number); return h * 60 + m; };

async function simulate(browser, base, p){
  const R = rng("dtn:" + p.id), P = p.prof;
  const EVH = READY_EV[p.id] || null;
  let wlog = 0;
  const log = {id: p.id, name: p.name, blurb: p.blurb, opens: [], errors: [], fails: [], outcomes: null};
  const byCode = new Map(p.courses.map((c, i) => [c.code, Object.assign(c, {id: "c" + (i + 1)})]));
  // the true weight of each item: its own, or its category's share split over every item of that type in the term
  const catW = it => {
    if (it.w != null) return it.w;
    const c = byCode.get(it.c), cats = new Map(c.cats || []), finalCat = cats.has("Final") && it.final;
    const k = finalCat ? "Final" : it.type, share = cats.get(k) || 0;
    const n = p.items.concat(p.extra || []).filter(x => x.c === it.c && (finalCat ? x.final : x.type === it.type && !(cats.has("Final") && x.final))).length;
    return share / Math.max(1, n);
  };
  // DTN_REAL: what this student truly takes on each item, around the typical hours (E0, which typed estimates still come from)
  const realE = it => { if (!REAL || it.E0 != null) return it; const E0 = it.E; return Object.assign(it, {E0, E: Math.round(E0 * REAL.factor(rng("real:" + p.id + ":" + (it.key || it.title))) * 100) / 100}); };
  const sts = p.items.map(realE).map(it => ({it, due: it.d, known: it.known === "syl", appId: null, prog: 0, studied: 0, completeDay: null, submitted: null, lateDays: 0, score: null, returnDay: null, markEntered: false, markedDone: false, added: false, TW: catW(it)}));
  const byKey = new Map(sts.map(s => [s.it.key, s]));
  const byApp = new Map();
  const surprises = (p.surprises || []).map(s => Object.assign({}, s));
  const sick = d => surprises.find(s => s.kind === "sick" && d >= s.from && d <= s.to);
  const bad = {}; // Sofia's bad days, drawn once
  const availH = d => { let h = P.hours[d % 7]; const s = sick(d); if (s) h *= s.f; if (Math.floor(d / 7) + 1 === 9) h *= 0.4; if (P.badDay && (bad[d] ??= rng("bad:" + p.id + ":" + d)() < P.badDay)) h *= 0.3; return r2(h); };
  // What a student already knows before studying for a test (a share of what it needs), by test: some of it was covered in
  // class, some of it they knew. The app can't see this; it can only read it from practice quizzes, flashcards and how ready
  // the student says they feel (READY_EV below). DTN_READY=0 turns this off (everything starts from nothing, as before).
  // A test's hours (E) are what a typical student needs, starting from what a typical student knows; this student knows more
  // of some tests and less of others (prior, around that typical level), so on average E is right and the app's estimate,
  // made for a typical student, is too. The whole of the test is E / (1 - typical).
  const typical = READY ? 0.25 * (0.6 + 0.5 * P.ability) : 0;
  const prior = st => st.prior ??= (READY && st.it.exam && st.it.remote !== "yes" ? (0.05 + 0.4 * rng("prior:" + p.id + ":" + st.it.key)()) * (0.6 + 0.5 * P.ability) : 0);
  const whole = st => st.it.E / (1 - (st.it.exam && st.it.remote !== "yes" ? typical : 0));
  const known = st => Math.min(1.2, prior(st) + st.studied / whole(st));
  const remTrue = st => st.it.exam && st.it.remote !== "yes" ? Math.max(0, whole(st) * (1 - prior(st)) - st.studied) : Math.max(0, st.it.E - st.prog);
  // in-person exams and quizzes are studied for; take-home ones are done like assignments
  const isStudy = st => st.it.exam && st.it.remote !== "yes";
  // the last moment work counts: a morning deadline needs it done the night before
  const lastDay = st => tmin(st.it.time) < 15 * 60 ? st.due - 1 : st.due;

  // the seed: the syllabus as imported on day 0
  const taskOf = (st, k) => {
    const it = st.it, c = byCode.get(it.c);
    let hours = null;
    if (!st.it.exam || st.it.remote === "yes") {
      const T = rng("own:" + p.id + ":" + it.key);
      if (P.ownBias && T() < 0.85) hours = Math.max(0.5, Math.round((it.E0 || it.E) * P.ownBias * (0.85 + 0.3 * T()) * 2) / 2);
      else if (P.careful && T() < P.careful * 0.5) hours = Math.max(0.5, Math.round((it.E0 || it.E) * (0.75 + 0.5 * T()) * 2) / 2);
    }
    const t = {id: "t-" + it.key, title: it.title, courseId: c.id, type: it.type, due: iso(st.due), time: it.time || "", start: "", priority: "med", status: "todo", notes: it.notes || "", hours,
      weight: it.w != null ? it.w : null, checklist: [], pct: 0, dependsOn: it.dep ? ["t-" + it.dep] : [], history: [], created: 1 + (k || 0), order: 10 * ((k || 0) + 1)};
    if (it.late) t.late = it.late;
    if (it.latePen) t.latePen = it.latePen;
    if (it.remote) { t.remote = it.remote; t.remoteSrc = "user"; t.remoteWhy = "You set this"; t.remoteAt = 1; }
    return t;
  };
  const seedTasks = sts.filter(s => s.known).map((s, k) => { const t = taskOf(s, k); s.appId = t.id; s.added = true; byApp.set(t.id, s); return t; });
  const seed = {v: 2, updated: 1, notes: [], decks: [], files: [], events: [],
    settings: Object.assign({dailyHours: P.stated, grades: {prompt: true}}, p.avail ? {avail: p.avail} : {}),
    courses: p.courses.map((c, i) => Object.assign({id: c.id, name: c.name, code: c.code, color: COLORS[i % COLORS.length],
      meetings: c.meet.map((m, j) => ({id: c.id + "m" + j, kind: m.kind, days: m.days, start: m.start, end: m.end})), links: [], classDates: {from: START, until: iso(WEEKS * 7 - 8)}},
      c.cats ? {grading: {cats: c.cats.map(([cat, w]) => ({cat, w, by: "eq"}))}} : {})),
    tasks: seedTasks};

  const ctx = await browser.newContext({viewport: p.device === "phone" ? {width: 390, height: 844} : {width: 1366, height: 900}, isMobile: p.device === "phone", hasTouch: p.device === "phone", timezoneId: "UTC", locale: "en-US", serviceWorkers: "block"});
  await ctx.route(url => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(url.toString()), route => route.fulfill({status: 503, body: ""}));
  await ctx.routeWebSocket(/./, ws => ws.close());
  await ctx.addInitScript(([seedS]) => {
    window.__SB_TEST = true;
    try { if (!localStorage.getItem("coursework:v2")) { localStorage.setItem("coursework:v2", seedS); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } } catch (e) {}
  }, [JSON.stringify(seed)]);
  const page = await ctx.newPage(); page.setDefaultTimeout(8000);
  let curDay = 0;
  page.on("pageerror", e => log.errors.push({d: curDay, kind: "pageerror", msg: String(e.message).slice(0, 300)}));
  page.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_|503/.test(m.text())) log.errors.push({d: curDay, kind: "console", msg: m.text().slice(0, 300)}); });
  const at = (d, h) => new Date(Date.parse(iso(d) + "T00:00:00Z") + Math.round(h * 60) * 60000);
  let installed = false;
  const closeDialogs = () => page.evaluate(() => document.querySelectorAll("dialog[open]").forEach(x => { try { x.close(); } catch (e) {} })).catch(() => {});
  // changes go through the app's own applyChanges, so they're saved, synced and planned exactly like a tap would be
  const apply = (changes, label) => page.evaluate(([ch, l]) => { const S = window.__sbProStudy; S.applyChanges(ch, l); }, [changes, label || "sim"]);
  const getTask = id => page.evaluate(i => { const t = window.__sbProStudy.state().tasks[i]; return t ? JSON.parse(JSON.stringify(t)) : null; }, id);
  const allTasks = () => page.evaluate(() => Object.values(window.__sbProStudy.state().tasks).map(t => ({id: t.id, title: t.title, type: t.type, due: t.due, time: t.time, status: t.status, prepFor: t.prepFor || "", hours: t.hours, focusMin: t.focusMin || 0})));
  const workEntry = (t, min, nowMs) => {
    const day = new Date(nowMs).toISOString().slice(0, 10);
    t.workLog = (Array.isArray(t.workLog) ? t.workLog : []).concat({id: "w" + (++wlog).toString(36), d: day, m: min, k: "focus", at: nowMs});
    t.focusMin = (Number(t.focusMin) || 0) + min;
    t.history = (t.history || []).concat({at: nowMs, text: `Focus session: ${min}m`}).slice(-30);
    return t;
  };

  async function openAt(d, hour){
    curDay = d;
    const when = at(d, hour);
    if (!installed) { await page.clock.install({time: when}); installed = true; await page.goto(base); }
    else { await page.clock.setSystemTime(when); await page.reload(); }
    await page.waitForFunction(() => window.__sbPlan && window.__sbProStudy && document.querySelector(".focus, #view"), null, {timeout: 60000});
    if (p.pro) await page.evaluate(() => { const P = window.__sbPlanObj && window.__sbPlanObj(); if (P) { P.isPro = () => true; P.takeRun = async () => true; P.runsLeft = () => Infinity; P.freeLabel = () => ""; } });
    await sleep(350); await closeDialogs();
    return when.getTime();
  }

  // What the app shows now, and the plan behind it
  async function snap(){
    await page.evaluate(() => { try { window.__sbProStudy.render(); } catch (e) {} }); await sleep(250);
    return page.evaluate(() => {
      const txt = el => el ? el.innerText.replace(/\s+/g, " ").trim() : "";
      const nu = document.querySelector(".focus .next-up");
      const nuId = nu ? ((nu.querySelector('[data-act="toggle"]') || nu.querySelector(".nu-title[data-id]") || nu.querySelector("[data-act=pomo-task]") || nu.querySelector("[data-act=exam-plan]") || {}).dataset || {}).id || "" : "";
      let P = null; try { P = window.__sbPlan(); } catch (e) { P = {err: String(e && e.message || e)}; }
      let exm = null; try { const m = window.SBEXAM && SBEXAM.current(); exm = m ? {exam: m.exam.title, days: m.days} : null; } catch (e) {}
      const rows = [...document.querySelectorAll(".focus .plan-list li.plan-row")].filter(li => !li.closest("#plan-more")).map(li => txt(li.querySelector(".task-title")) + " | " + txt(li.querySelector(".alloc")));
      return {nu: nu ? {id: nuId, title: txt(nu.querySelector(".nu-tt")), alloc: txt(nu.querySelector(".nu-alloc")), why: txt(nu.querySelector(".nu-why")).slice(0, 300), step: txt(nu.querySelector(".nu-step")).slice(0, 200), study: nu.classList.contains("nu-nochk")} : null,
        exm, rows: rows.slice(0, 12), gap: txt(document.querySelector(".focus .plan-gap")).slice(0, 200),
        plan: P && !P.err ? {th: P.th, thSet: P.thSet, doneToday: P.doneToday, next: P.next, firstSlot: P.firstSlot, drop: P.drop,
          ranked: P.ranked.slice(0, 30).map(x => ({id: x.id, t: x.title.slice(0, 60), due: x.due, a: x.alloc, R: r(x.R), W: r(x.W), s: x.score, tier: x.tier, past: x.past, dead: x.dead, fixed: x.fixed, drop: x.drop, why: (x.reasons || []).slice(0, 3)})),
          later: P.later.slice(0, 10)} : P};
      function r(x){ return Math.round(x * 100) / 100; }
    });
  }

  // The truth at this moment: what an advisor sitting with the student would know
  const truth = (d, nowMs) => sts.filter(s => s.known && !s.dropped && s.submitted == null && !(isStudy(s) && s.due < d)).map(s => ({key: s.it.key, appId: s.appId, title: s.it.title, c: s.it.c, type: s.it.type, due: iso(s.due), time: s.it.time, dl: s.due - d,
    TW: r2(s.TW), E: s.it.E, rem: r2(remTrue(s)), study: isStudy(s), late: s.it.late || "", latePen: s.it.latePen || 0, inApp: !!s.appId, markedDone: s.markedDone, over: s.due < d || (s.due === d && tmin(s.it.time) < (nowMs % 864e5) / 6e4)}))
    .sort((a, b) => a.due.localeCompare(b.due) || tmin(a.time) - tmin(b.time));

  // an app task (or a plan entry) -> the true item it stands for
  const stOfApp = id => { if (!id) return null; const k = String(id).replace(/^study:/, ""); return byApp.get(k) || null; };
  const prepTo = {}; // prep session id -> exam appId
  async function refreshPrep(){ (await allTasks()).forEach(t => { if (t.prepFor) prepTo[t.id] = t.prepFor; }); }

  // a day of work: hours spent, in the student's own order or the app's
  function work(d, h, order, nowMs, changes){
    let left = h; const spent = [];
    const give = (st, amt, viaId) => {
      if (!st || left < 0.1) return;
      const a = Math.min(left, amt, Math.max(0.25, remTrue(st) + (isStudy(st) ? 2 : 0)));
      if (a < 0.1) return;
      if (isStudy(st)) st.studied += a; else { st.prog += a; if (st.prog >= st.it.E - 1e-6 && st.completeDay == null) st.completeDay = d; }
      left -= a; spent.push({k: st.it.key, h: r2(a), via: viaId || ""});
    };
    order.forEach(o => give(o.st, o.h, o.via));
    // the rest of the time: the student's own way (soonest due first, within what they look ahead at)
    const own = sts.filter(s => s.known && !s.dropped && s.submitted == null && remTrue(s) > 0.05 && lastDay(s) >= d && (isStudy(s) ? s.due - d <= P.examLead && s.due > d : s.due - d <= P.horizon))
      .sort((a, b) => lastDay(a) - lastDay(b) || b.TW - a.TW);
    own.forEach(s => give(s, remTrue(s)));
    if (left > 0.25) {
      // with time to spare, a careful student gets ahead on the next big thing
      const ahead = sts.filter(s => s.known && !s.dropped && s.submitted == null && remTrue(s) > 0.05 && s.due > d && s.due - d <= 21).sort((a, b) => (b.TW / Math.max(1, b.due - d)) - (a.TW / Math.max(1, a.due - d)));
      const extra = left * P.ownHours; ahead.slice(0, 2).forEach(s => give(s, extra / 2));
    }
    return spent;
  }
  // write the hours into the app as Focus time (when this student logs), mark finished work done, tick prep sessions
  async function record(d, spent, nowMs, logs){
    const ch = [];
    for (const sp of spent) {
      const st = byKey.get(sp.k); if (!st || !st.appId) continue;
      if (sp.via && prepTo[sp.via]) {
        const t = await getTask(sp.via); if (t && t.status !== "done") { workEntry(t, Math.round(sp.h * 60), nowMs); t.status = "done"; t.doneAt = nowMs; ch.push({kind: "task", id: t.id, after: t}); }
        continue;
      }
      if (!logs) continue;
      const t = await getTask(st.appId); if (!t || t.status === "done") continue;
      workEntry(t, Math.round(sp.h * 60), nowMs); ch.push({kind: "task", id: t.id, after: t});
    }
    if (ch.length) await apply(ch, "Logged");
  }
  async function markDoneAll(d, nowMs){
    const ch = [];
    for (const st of sts) {
      if (!st.appId || st.markedDone) continue;
      const finished = isStudy(st) ? st.due < d : (st.completeDay != null || st.submitted != null);
      if (!finished || rng("mark:" + p.id + ":" + st.it.key + ":" + d)() > P.markP) continue;
      const t = await getTask(st.appId); if (!t) continue;
      if (t.status !== "done") { t.status = "done"; t.doneAt = nowMs; t.pct = 100; ch.push({kind: "task", id: t.id, after: t}); }
      st.markedDone = true;
    }
    if (ch.length) await apply(ch, "Marked done");
    // Ticked off in the app, one at a time: "How long did it take?" may come up. The student answers about half the time,
    // mostly with a tap read against the planned time it shows, sometimes with the time itself (roughly).
    for (const c of ch) {
      const st = stOfApp(c.id); if (!st || isStudy(st)) continue;
      const A = rng("ans:" + p.id + ":" + st.it.key), real = st.it.E;
      const answer = A() < (P.answerP != null ? P.answerP : 0.5) ? (A() < 0.25 ? {min: Math.round(real * 60 * (0.85 + 0.3 * A()))} : {ratio: real}) : null;
      await page.evaluate(([id, ans]) => {
        const S = window.__sbAcc, t = S && S.state().tasks[id]; if (!t || !S.maybeAskTook || !S.chip) return;
        S.maybeAskTook(t, 1); const c = S.chip(); if (!c || c.kind !== "took" || c.id !== id) return;
        const click = sel => { const b = document.querySelector(sel); if (b) b.click(); };
        if (!ans) { click('[data-act="acc-dismiss"]'); return; }
        if (ans.min) { click('[data-act="acc-exact"]'); const i = document.getElementById("accExact"); if (i) { i.value = (ans.min >= 60 ? Math.floor(ans.min / 60) + "h " : "") + (ans.min % 60) + "m"; click('[data-act="acc-exact-save"]'); } return; }
        const r = ans.ratio / Math.max(0.1, c.estH || 1);
        click(`[data-act="acc-feel"][data-v="${r < 0.8 ? "q" : r > 1.25 ? "l" : "r"}"]`);
      }, [c.id, answer && answer.ratio ? {ratio: answer.ratio} : answer]);
    }
  }
  // "How much is left?" on big work due by tomorrow or overdue (the app asks when Today's Plan shows): answered about as often as
  // "How long did it take?", with the bucket nearest the truth (Almost Done 90%, About Half 50%, More Than I Thought 25%, Barely 10%)
  // The evidence a student leaves about a test they're getting ready for, from what they really know (k: the share of what the
  // test needs): how ready they say they feel (with their own bias and noise), practice quizzes (each question right with a
  // chance that rises with k; some retake the same quiz, which they then do better on from memory), and a flashcard deck
  // linked to the test (cards studied and their boxes follow k, with the deck's own slant: cards test recall, not exam
  // problems). Written into the app the way the app stores them.
  const gauss = R => Math.sqrt(-2 * Math.log(Math.max(1e-9, R()))) * Math.cos(2 * Math.PI * R());
  const cl = (x, a, b) => Math.max(a, Math.min(b, x));
  async function readyEvidence(d, nowMs){
    if (!READY || !EVH) return;
    for (const st of sts) {
      if (!isStudy(st) || !st.appId || st.submitted != null || st.due <= d || st.due - d > 10 || st.prepPlan) continue;
      const R = rng("ev:" + p.id + ":" + st.it.key + ":" + d), k = Math.min(1, known(st));
      const E0 = rng("evx:" + p.id + ":" + st.it.key), ev = st.ev ??= {feelAt: -99, deck: null, cardBias: 0.05 + 0.12 * gauss(E0), qBias: 0.1 * gauss(E0), quizzes: 0};
      const t = await getTask(st.appId); if (!t || t.status === "done") continue;
      const ch = []; let tChanged = false;
      if (EVH.feel && d - ev.feelAt >= 3 && R() < EVH.feel.p) { t.pct = Math.round(cl(k + EVH.feel.bias + EVH.feel.sd * FEEL_SD * gauss(R), 0.05, 1) * 100); t.pctAt = nowMs - 90000; ev.feelAt = d; tChanged = true; }
      const wantCards = EVH.cards && R() < EVH.cards.p, wantQuiz = EVH.quiz && R() < EVH.quiz.p;
      if ((wantCards || wantQuiz) && !ev.deck) {
        ev.deck = "dk-" + st.it.key;
        t.readyDecks = [ev.deck]; tChanged = true;
        ch.push({kind: "deck", id: ev.deck, after: {id: ev.deck, name: st.it.title + " review", courseId: byCode.get(st.it.c).id, cards: [], quizzes: [], aiQuizzes: [], created: nowMs}});
      }
      if (ev.deck && (wantCards || wantQuiz)) {
        const dk = await page.evaluate(id => { const x = window.__sbProStudy.state().decks; const o = x && (Array.isArray(x) ? x.find(y => y.id === id) : x[id]); return o ? JSON.parse(JSON.stringify(o)) : null; }, ev.deck)
          || (ch.find(c => c.kind === "deck") || {}).after;
        if (dk) {
          if (wantCards) {
            const N = EVH.cards.n, seenN = Math.round(N * cl(0.15 + 1.1 * k, 0, 1)), today = iso(d);
            dk.cards = Array.from({length: N}, (_, i) => {
              const C = rng("card:" + p.id + ":" + st.it.key + ":" + i), kc = cl(k + ev.cardBias + 0.25 * gauss(C), 0, 1), seen = i < seenN;
              return {id: ev.deck + "c" + i, front: "Term " + (i + 1), back: "Definition " + (i + 1), box: seen ? Math.round(kc * 5) : 0, seen: seen ? 3 : 0, right: seen ? Math.round(3 * kc) : 0, wrong: seen ? 3 - Math.round(3 * kc) : 0, last: seen ? today : "", due: seen ? iso(d + 1 + Math.round(kc * 6)) : ""};
            });
          }
          if (wantQuiz) {
            const n = EVH.quiz.size, q = cl(0.2 + 0.75 * k + ev.qBias, 0.05, 0.97), qid = ev.deck + "q" + (ev.quizzes++);
            const take = qq => { let r = 0; for (let i = 0; i < n; i++) if (R() < qq) r++; return r; };
            dk.quizzes = (dk.quizzes || []).concat({at: nowMs - 60000, score: take(q), total: n, ai: true, qz: qid});
            if (R() < EVH.quiz.retake) dk.quizzes.push({at: nowMs - 30000, score: take(Math.min(0.97, q + 0.3)), total: n, ai: true, qz: qid});
          }
          const i = ch.findIndex(c => c.kind === "deck"); if (i >= 0) ch[i].after = dk; else ch.push({kind: "deck", id: ev.deck, after: dk});
        }
      }
      if (tChanged) ch.push({kind: "task", id: t.id, after: t});
      if (ch.length) await apply(ch, "Ready evidence");
    }
  }
  async function answerLeftQ(d){
    for (let i = 0; i < 3; i++) {
      const id = await page.evaluate(() => { const S = window.__sbAcc; if (!S || !S.leftScan || !S.chip) return null; if (!S.chip()) S.leftScan(true); const c = S.chip(); return c && c.kind === "left" ? c.id : null; });
      if (!id) return;
      const st = stOfApp(id), A = rng("left:" + p.id + ":" + (st ? st.it.key : id) + ":" + d);
      let v = null;
      if (st && !isStudy(st) && A() < (P.answerP != null ? P.answerP : 0.5)) { const f = 1 - remTrue(st) / Math.max(0.1, st.it.E); v = f >= 0.7 ? "almost" : f >= 0.375 ? "half" : f >= 0.175 ? "more" : "barely"; }
      await page.evaluate(v => { const b = document.querySelector(v ? `[data-act="acc-left"][data-v="${v}"]` : '[data-act="acc-dismiss"]'); if (b) b.click(); }, v);
      await sleep(150);
    }
  }
  async function addAnnounced(d){
    const ch = [];
    sts.forEach((st, k) => {
      if (!st.known || st.added || st.dropped || st.submitted != null) return;
      const A = rng("add:" + p.id + ":" + st.it.key + ":" + d);
      if (A() > P.addP && !(st.due - d <= 1 && A() < 0.5)) return;
      const t = taskOf(st, 500 + k); st.appId = t.id; st.added = true; byApp.set(t.id, st); ch.push({kind: "task", id: t.id, after: t});
    });
    if (ch.length) await apply(ch, "Added");
  }
  async function enterMarks(d){
    const ch = [];
    for (const st of sts) {
      if (!st.appId || st.markEntered || st.score == null || st.returnDay == null || st.returnDay > d || rng("ent:" + p.id + ":" + st.it.key + ":" + d)() > P.markP * 0.85) continue;
      const t = await getTask(st.appId); if (!t) continue;
      t.mark = {got: Math.round(st.score), outOf: 100}; if (t.status !== "done") { t.status = "done"; t.doneAt = Date.now(); t.pct = 100; }
      st.markEntered = true; st.markedDone = true; ch.push({kind: "task", id: t.id, after: t});
    }
    if (ch.length) await apply(ch, "Marks");
  }
  async function moves(d){
    const ch = [];
    for (const s of surprises.filter(x => x.kind === "move" && x.on === d)) {
      const st = byKey.get(s.key); if (!st || st.submitted != null) continue;
      st.due = Math.max(d + 1, st.due + s.by); s.done = true;
      if (st.appId) { const t = await getTask(st.appId); if (t) { t.due = iso(st.due); ch.push({kind: "task", id: t.id, after: t}); } }
    }
    if (ch.length) await apply(ch, "Moved");
  }
  async function examPrep(d){
    // a few days to a week before a big in-person exam, with no plan yet, run Plan My Prep
    const ex = sts.find(s => isStudy(s) && s.appId && s.it.type === "Exam" && s.due - d >= 4 && s.due - d <= 8 && !s.prepPlan && !s.prepTried);
    if (!ex) return null;
    ex.prepTried = true;
    const rec = {d, exam: ex.it.title};
    try {
      await page.evaluate(id => { const b = document.createElement("button"); b.dataset.act = "exam-plan"; b.dataset.id = id; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); }, ex.appId); await sleep(500);
      if (await page.locator('#ppBody [data-pp="pick-auto"]').count()) { await page.click('#ppBody [data-pp="pick-auto"]'); await sleep(350); }
      if (await page.locator("#ppAdd").count()) {
        await page.fill("#ppAdd", ["Unit review", "Key terms", "Practice problems", "Past lecture notes"].join("\n")); await page.click("[data-pp=add]"); await sleep(200);
        if (await page.locator("#ppCreate").count()) { await page.click("#ppCreate"); await sleep(600); }
        const n = (await allTasks()).filter(x => x.prepFor === ex.appId).length; rec.sessions = n; if (n) ex.prepPlan = true;
      } else rec.blocked = "no topic box";
    } catch (e) { rec.err = String(e.message || e).slice(0, 160); }
    await closeDialogs(); await refreshPrep();
    return rec;
  }

  // truth bookkeeping at the end of each day
  function endOfDay(d){
    sts.forEach(st => {
      if (st.dropped || st.submitted != null || !st.known && st.due > d) return;
      const it = st.it;
      // grading noise is tied to the item, not the shared stream: a change in what the app suggests
      // must not reshuffle the luck on every later item, or runs can't be compared.
      const N = st.noise || (st.noise = rng("grade:" + p.id + ":" + it.key));
      if (isStudy(st)) {
        if (st.due !== d) return;
        const ratio = known(st), s = sick(d);
        let sc = 100 * (0.42 + 0.5 * P.ability * Math.pow(Math.min(1, ratio), 0.6)) + (N() - 0.5) * 10 + (ratio > 1 ? 3 : 0) - (s ? 8 : 0);
        const adj = surprises.find(x => x.kind === "score" && x.title === it.title); if (adj) sc += adj.by;
        st.submitted = d; st.score = Math.max(20, Math.min(100, sc)); st.returnDay = d + 4 + Math.floor(N() * 5); st.ratio = r2(ratio);
        return;
      }
      const qual = () => 100 * (0.62 + 0.36 * P.ability) + (N() - 0.5) * 10;
      if (st.completeDay != null && st.completeDay <= lastDay(st)) { st.submitted = Math.min(d, st.due); st.score = Math.min(100, qual()); st.returnDay = st.submitted + 4 + Math.floor(N() * 6); return; }
      if (st.due === d) {
        const frac = st.prog / it.E;
        if (it.late === "none" || !it.late && it.exam) { st.submitted = d; st.partial = frac < 1; st.missed = frac < 0.3; st.score = st.missed ? 0 : Math.min(100, qual() * Math.min(1, frac * 1.1)); st.returnDay = d + 5; }
        else st.lateFrom = d;
      } else if (st.due < d) {
        st.lateDays = d - st.due;
        if (st.completeDay != null || st.lateDays >= 4) {
          const frac = Math.min(1, st.prog / it.E), pen = it.late === "free" ? 0 : (it.latePen || 10) / 100 * st.lateDays;
          st.submitted = d; st.late = true; st.missed = frac < 0.3; st.score = st.missed ? 0 : Math.max(0, qual() * Math.min(1, frac * 1.1) * (1 - pen)); st.returnDay = d + 5;
        }
      }
    });
  }

  for (let d = 0; d < DAYS; d++) {
    // what happens to the student today
    sts.forEach(st => { if (!st.known && typeof st.it.known === "number" && d >= st.it.known) st.known = true; });
    surprises.filter(s => s.kind === "extra" && s.on === d && !s.done).forEach(s => {
      s.done = true; const it = {key: p.id + "-x" + d, c: s.c, title: s.title, type: s.type, d: s.d, time: s.time, w: s.w, E: s.E, known: d, remote: s.remote, exam: s.type === "Exam" || s.type === "Quiz"}; realE(it);
      p.extra = (p.extra || []).concat(it); const st = {it, due: it.d, known: true, appId: null, prog: 0, studied: 0, completeDay: null, submitted: null, lateDays: 0, score: null, returnDay: null, markEntered: false, markedDone: false, added: false, TW: catW(it)};
      sts.push(st); byKey.set(it.key, st);
    });
    const h = availH(d), wkend = d % 7 >= 5;
    // the student's own day: drawn from the day alone, so what the app suggests can't change whether or when they open it
    const DR = rng("day:" + p.id + ":" + d);
    const opens = DR() < (P.openP * (sick(d) ? 0.7 : 1));
    const eve = opens && P.eveP && DR() < P.eveP;
    const day = {d, date: iso(d), dow: DOW[d % 7], h, sick: !!sick(d), opens: []};
    if (!opens) { day.spent = work(d, h, [], 0); }
    else {
      try {
        const parts = eve ? [0.5, 0.5] : [1];
        for (let k = 0; k < parts.length; k++) {
          const span = k === 0 ? (wkend && P.wkendHour ? P.wkendHour : P.openHour) : P.eveHour;
          const hour = span[0] + DR() * Math.max(0.1, span[1] - span[0]);
          const nowMs = await openAt(d, hour);
          const o = {hour: r2(hour), time: hm(hour)};
          if (k === 0) { await moves(d); await addAnnounced(d); await markDoneAll(d, nowMs); await enterMarks(d); }
          if (k === 0 && P.prep && (o.prep = await examPrep(d)) === null) delete o.prep;
          if (k === 0) await readyEvidence(d, nowMs);
          await answerLeftQ(d);
          await refreshPrep();
          const S = await snap();
          // (DTN_SNAP=<dir>: the app's saved state at this open, to replay it with tests/dtn-sim/replay.js)
          if (SNAP) { const ls = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)]))); fs.mkdirSync(SNAP, {recursive: true}); fs.writeFileSync(path.join(SNAP, `${p.id}-d${d}-${k}.json`), JSON.stringify({at: nowMs, pro: !!p.pro, ls})); }
          o.app = S; o.truth = truth(d, nowMs); o.hLeft = r2(h * parts.slice(k).reduce((a, b) => a + b, 0)); o.next7 = [1, 2, 3, 4, 5, 6, 7].map(i => availH(d + i));
          // spend this part of the day
          const hh = h * parts[k], follow = DR() < P.comply, order = [];
          if (follow && S.plan && S.plan.ranked) {
            const nextId = S.plan.next ? S.plan.next.id : null, rk = S.plan.ranked;
            const mapId = id => prepTo[id] ? byApp.get(prepTo[id]) : stOfApp(id);
            if (nextId) { const x = rk.find(y => y.id === nextId); const st = mapId(nextId); order.push({st, h: x && x.a > 0 ? x.a : (S.plan.next.mins || 25) / 60, via: nextId}); }
            rk.filter(y => y.a > 0 && y.id !== nextId).forEach(y => order.push({st: mapId(y.id), h: y.a, via: y.id}));
          }
          o.follow = follow;
          o.spent = work(d, hh, order, nowMs);
          await record(d, o.spent, nowMs, DR() < P.logP);
          // finished today? tick it off now (a student who uses the app does it right away, most of the time)
          await markDoneAll(d, nowMs);
          day.opens.push(o);
        }
      } catch (e) { log.fails.push({d, err: String(e && e.stack || e).slice(0, 400)}); }
    }
    endOfDay(d);
    log.opens.push(day);
  }
  // outcomes
  log.outcomes = sts.map(st => ({key: st.it.key, title: st.it.title, c: st.it.c, type: st.it.type, due: iso(st.due), TW: r2(st.TW), E: st.it.E, study: isStudy(st), prog: r2(st.prog), studied: r2(st.studied), ratio: st.ratio, prior: r2(prior(st)),
    submitted: st.submitted, late: !!st.late, lateDays: st.lateDays, partial: !!st.partial, missed: !!st.missed, score: st.score == null ? null : Math.round(st.score), added: st.added}));
  await ctx.close();
  fs.writeFileSync(path.join(OUT, p.id + ".json"), JSON.stringify(log));
  return log;
}

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${server.address().port}/`;
  const browser = await chromium.launch(executablePath ? {executablePath} : {});
  const list = (process.env.DTN_HELDOUT === "1" ? heldOut : personas).filter(p => !ONLY.length || ONLY.includes(p.id));
  list.forEach(p => { if (p.id === "maya" || p.id === "priya") p.pro = true; });
  const queue = list.slice(), done = [];
  const t0 = Date.now();
  await Promise.all(Array.from({length: Math.min(PAR, queue.length)}, async () => {
    while (queue.length) {
      const p = queue.shift();
      try { const l = await simulate(browser, base, p); done.push(l); console.log(`${p.id}: ${l.opens.filter(x => x.opens.length).length} open days, ${l.errors.length} errors, ${l.fails.length} fails (${Math.round((Date.now() - t0) / 1000)}s)`); }
      catch (e) { console.error(p.id, e); }
    }
  }));
  await browser.close(); server.close();
  console.log("written to " + OUT);
})();
