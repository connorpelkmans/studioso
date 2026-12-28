/* ===== module: 92-accuracy.js ===== */
/* Planning accuracy */
var SBACC = (() => {
/*ACC-START*/
// The accuracy model
const ACC = (() => {
  const pad = n => String(n).padStart(2, "0");
  const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const dayOf = ms => ymd(new Date(ms));
  const pd = s => { const [y, m, d] = String(s).split("-").map(Number); return new Date(y, m - 1, d); };
  const diff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const r2 = x => Math.round(x * 100) / 100;
  const r05 = x => Math.round(x * 20) / 20;
  const FOCUS_RX = /^Focus session:? (\d+)m/, LOG_RX = /^Logged time:? (\d+)m/;
  const FEEL = {q: 0.7, r: 1, l: 1.5};
  const isMs = t => t === "Exam" || t === "Quiz";
  // One history line -> {at, min, kind} or null
  function entry(h){
    if (!h || typeof h.text !== "string" || !Number.isFinite(Number(h.at))) return null;
    let m = FOCUS_RX.exec(h.text); if (m) return {at: Number(h.at), min: Number(m[1]), kind: "focus"};
    m = LOG_RX.exec(h.text); if (m) return {at: Number(h.at), min: Number(m[1]), kind: "logged"};
    return null;
  }
  // the task's day-by-day work log when it has one, else its history lines
  const entries = t => Array.isArray(t && t.workLog)
    ? t.workLog.filter(e => e && Number(e.m) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(e.d || "")).map(e => ({at: Number(e.at) || new Date(e.d + "T12:00").getTime(), min: Number(e.m), kind: e.k === "log" ? "logged" : "focus"}))
    : ((t && t.history) || []).map(entry).filter(Boolean);
  const bornDone = t => !!(t && t.created && t.doneAt && t.doneAt - t.created < 60000);
  // "90", "1h", "1.5h", "1.5", "1h30", "1h 30m", "45m", "1:30" -> minutes (0 when it isn't a time)
  function parseDur(s){
    s = String(s == null ? "" : s).trim().toLowerCase().replace(/,/g, ".");
    if (!s) return 0;
    let m = /^(\d{1,2}):(\d{2})$/.exec(s); if (m) return Number(m[1]) * 60 + Number(m[2]);
    m = /^(\d+(?:\.\d+)?)\s*(h|hr|hrs|hour|hours)\s*(?:(\d{1,2})\s*(m|min|mins|minute|minutes)?)?$/.exec(s); if (m) return Math.round(Number(m[1]) * 60 + (m[3] ? Number(m[3]) : 0));
    // a bare decimal is hours: nobody logs "1.5" minutes ("90" is still minutes)
    m = /^(\d*\.\d+)$/.exec(s); if (m) return Math.round(Number(m[1]) * 60);
    m = /^(\d+(?:\.\d+)?)\s*(m|min|mins|minute|minutes)?$/.exec(s); if (m) return Math.round(Number(m[1]));
    return 0;
  }
  // ratios of real time to estimated time
  function samples(tasks, now, o){
    o = o || {}; const hl = o.halfLife || 60, out = [];
    (tasks || []).forEach(t => {
      if (!t || t.status !== "done" || t.prepFor || isMs(t.type)) return;
      const est = Number(t.hours); if (!(est > 0)) return;
      const meas = Number(t.focusMin) || 0, act = Number(t.actualMin) || 0, ck = t.checklist || [];
      let mins = 0, w = 0, src = "";
      if (act > 0 && act >= meas) { mins = act; w = 0.6; src = "said"; }
      else if (meas >= 15 && (!ck.length || ck.every(i => i.done))) { mins = meas; w = 1; src = "timer"; }
      else if (!meas && FEEL[t.feel]) { mins = est * 60 * FEEL[t.feel]; w = 0.35; src = "feel"; }
      else return;
      const r = clamp(mins / 60 / est, 0.25, 4);
      if (src === "timer" && r < 0.35) w *= 0.4;
      const when = Number(t.doneAt) || Number(t.created) || now, age = Math.max(0, (now - when) / 864e5);
      w *= Math.max(0.15, Math.pow(0.5, age / hl));
      out.push({r, w, type: t.type || "Other", c: t.courseId || "", src, at: when, mins});
    });
    return out;
  }
  const wsum = a => a.reduce((s, x) => s + x.w, 0);
  /* Personal pace: how this student's real time compares with the starting estimate for the kind of work (prior(t) ->
     {h, g}). Every finished task with a measurement counts, hours typed or not: the time said ("it took 1h 20m"), the Focus
     timer or logged time, else a tap ("quicker / about right / longer") against the estimate shown when it was asked (estH).
     A timer that covers under half the estimate was likely left off for part of the work: it only says the task took at least
     that long (lb), so it can pull an estimate up but never down (see floors). */
  function paceSamples(tasks, now, prior, o){
    o = o || {}; const hl = o.halfLife || 90, out = [];
    (tasks || []).forEach(t => {
      if (!t || t.status !== "done" || t.prepFor || isMs(t.type) || Number(t.pages) >= 1 || bornDone(t)) return;
      let P = null; try { P = prior(t); } catch (e) { P = null; }
      if (!P || !(P.h > 0)) return;
      const meas = Number(t.focusMin) || 0, act = Number(t.actualMin) || 0, ck = t.checklist || [], allDone = !ck.length || ck.every(i => i.done);
      const ref = Number(t.estH) > 0 ? Number(t.estH) : Number(t.hours) > 0 ? Number(t.hours) : P.h, part = meas / 60 < 0.5 * ref;
      let mins = 0, w = 0;
      if (act > 0 && act >= meas) { mins = act; w = 0.8; }
      else if (meas >= 10 && allDone && !(part && FEEL[t.feel])) { mins = meas; w = part ? 0.5 : 1; }
      else if (FEEL[t.feel]) { mins = Math.max(meas, ref * 60 * FEEL[t.feel]); w = 0.4; }
      else return;
      const when = Number(t.doneAt) || Number(t.created) || now, age = Math.max(0, (now - when) / 864e5);
      w *= Math.max(0.2, Math.pow(0.5, age / hl));
      out.push({r: clamp(mins / 60 / P.h, 0.2, 5), w, g: P.g || "other", kk: P.kk || P.g || "other", c: t.courseId || "", at: when, lb: !(act > 0 && act >= meas) && !FEEL[t.feel] && part});
    });
    return out;
  }
  // A partial timer is a floor: it counts only where it says more than the rest of your history does (a slow student who forgets
  // to start the timer isn't taken to be fast); where it's below what's learned it adds nothing
  function floors(S){
    const full = (S || []).filter(x => !x.lb), part = (S || []).filter(x => x.lb);
    return full.concat(part.filter(x => x.r > paceFit(full, x.g, x.kk, x.c).f).map(x => Object.assign({}, x, {lb: false})));
  }
  // log factor of a group, pulled toward its parent's: {m, n weight}
  const LOGLIM = 1.4;
  const lfit = (a, prior, K) => { const n = a.reduce((s, x) => s + x.w, 0); return {m: (a.reduce((s, x) => s + x.w * clamp(Math.log(x.r), -LOGLIM, LOGLIM), 0) + K * prior) / (n + K), n}; };
  const FACTOR_LIM = [0.4, 2.5], PACE_SD = 0.3, PACE_TYPICAL = 2, PACE_PULL = 1.5;
  // The factor for one kind of work in a group (and a course), and how widely this student's tasks land around it:
  // all your work, then the group (writing, problem sets...), then the kind (lab reports), each pulled toward the one above
  // when it has little to go on; then how this course runs next to that. {f, n, level, lo, hi}
  function paceFit(S, g, kk, c){
    S = S || [];
    // the overall pace: each group (problem sets, writing...) has a vote of up to 3, with 3 more for "typical", so one kind of
    // work with many samples (a weekly online homework you're slow at) doesn't set the pace for everything else
    const groups = {}; S.forEach(x => { (groups[x.g] = groups[x.g] || []).push(x); });
    let gv = 0, gs = 0; Object.values(groups).forEach(a => { const f0 = lfit(a, 0, 1), c = Math.min(f0.n, 3); gv += c * f0.m; gs += c; });
    // (two votes for "typical" and a pull of 1.5 toward the level above: about 80% of the way to your own pace after two tasks
    // of a kind, which is what the spread of real paces against the scatter of single tasks supports)
    const G = {m: gs ? gv / (gs + PACE_TYPICAL) : 0, n: S.reduce((s, x) => s + x.w, 0)}, gm = {}, km = {};
    const grp = x => gm[x] != null ? gm[x] : (gm[x] = lfit(S.filter(y => y.g === x), G.m, PACE_PULL).m);
    const kin = (x, gx) => km[x] != null ? km[x] : (km[x] = lfit(S.filter(y => y.kk === x), grp(gx), PACE_PULL).m);
    const lg = x => clamp(Math.log(x.r), -LOGLIM, LOGLIM), fitOf = x => kin(x.kk, x.g);
    const inG = S.filter(x => x.g === g), inK = inG.filter(x => x.kk === kk), inC = c ? inG.filter(x => x.c === c) : [];
    const adj = inC.length >= 2 ? inC.reduce((s, x) => s + x.w * (lg(x) - fitOf(x)), 0) / (inC.reduce((s, x) => s + x.w, 0) + 3) : 0;
    const m = kin(kk, g) + adj, level = inC.length >= 2 ? "course" : inK.length ? "kind" : inG.length ? "group" : S.length ? "global" : "none";
    // spread: the scatter of each task around its own kind's factor, with a typical 0.3 (in log terms) until there's enough
    // to go on, plus what's still unsure about the factor itself
    const n = S.reduce((s, x) => s + x.w, 0), ss = S.reduce((s, x) => s + x.w * Math.pow(lg(x) - fitOf(x), 2), 0);
    const sd = Math.sqrt((ss + 3 * PACE_SD * PACE_SD) / (n + 3)), nG = inG.length ? inG.reduce((s, x) => s + x.w, 0) : G.n, unsure = PACE_SD * Math.sqrt(2 / (nG + 2));
    const sdT = Math.sqrt(sd * sd + unsure * unsure);
    return {f: r2(clamp(Math.exp(m), FACTOR_LIM[0], FACTOR_LIM[1])), n: S.length, nGroup: inG.length, level, lo: r2(clamp(Math.exp(-1.2 * sdT), 0.5, 0.9)), hi: r2(clamp(Math.exp(1.3 * sdT), 1.1, 2.2))};
  }

  function wmed(a){
    if (!a.length) return 1;
    const s = a.slice().sort((x, y) => x.r - y.r), half = wsum(s) / 2; let c = 0;
    for (const x of s) { c += x.w; if (c >= half) return x.r; }
    return s[s.length - 1].r;
  }
  // Pull a thin group's ratio toward its parent's, in log space
  const shrink = (m, n, prior, K) => Math.exp((n * Math.log(m) + K * Math.log(prior)) / (n + K));
  const GLOBAL_LIM = [0.7, 1.8], GROUP_LIM = [0.6, 2.2];
  function global(S){
    if (S.length < 3) return {r: 1, n: S.length, level: "none"};
    return {r: r05(clamp(shrink(wmed(S), wsum(S), 1, 1.5), GLOBAL_LIM[0], GLOBAL_LIM[1])), n: S.length, level: "global"};
  }
  // The ratio for one kind of task (and one course)
  function ratio(S, type, course){
    const g = global(S), ty = S.filter(x => x.type === type);
    let r = g.r, n = g.n, level = g.level;
    if (ty.length >= 2) {
      r = shrink(wmed(ty), wsum(ty), g.r, 3); n = ty.length; level = "type";
      const ct = course ? ty.filter(x => x.c === course) : [];
      if (ct.length >= 2) { r = shrink(wmed(ct), wsum(ct), r, 3); n = ct.length; level = "course"; }
      r = r05(clamp(r, GROUP_LIM[0], GROUP_LIM[1]));
    }
    return {r, n, level, global: g.r, nGlobal: g.n};
  }
  // how much you actually finish
  function velocity(tasks, now, dh, o){
    o = o || {}; const g = Number(o.ratio) > 0 ? Number(o.ratio) : 1, none = {scale: 1, wk: [1, 1, 1, 1, 1, 1, 1], n: 0, days: 0, perDay: 0, ok: false};
    if (!(dh > 0)) return none;
    const from = now - 28 * 864e5, done = (tasks || []).filter(t => t && t.status === "done" && t.doneAt >= from && t.doneAt <= now + 864e5 && !isMs(t.type) && !t.prepFor && !bornDone(t) && Number(t.hours) > 0);
    const days = new Set(done.map(t => dayOf(t.doneAt)));
    if (done.length < 6 || days.size < 5) return Object.assign({}, none, {n: done.length, days: days.size});
    const first = Math.min(...done.map(t => t.doneAt)), span = clamp(Math.ceil((now - first) / 864e5), 1, 28);
    if (now - first < 14 * 864e5) return Object.assign({}, none, {n: done.length, days: days.size});
    const real = t => { const m = Math.max(Number(t.focusMin) || 0, Number(t.actualMin) || 0); return m >= 15 ? m / 60 : Number(t.hours) * g; };
    const total = done.reduce((s, t) => s + real(t), 0), perDay = total / span;
    const scale = r2(clamp(1 + (perDay / dh - 1) / 3, 0.8, 1.2));
    let wk = none.wk.slice();
    if (done.length >= 12 && span >= 21) {
      const hrs = [0, 0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0, 0];
      done.forEach(t => { hrs[new Date(t.doneAt).getDay()] += real(t); });
      for (let i = 0; i < span; i++) cnt[new Date(now - i * 864e5).getDay()]++;
      const per = hrs.map((h, i) => cnt[i] ? h / cnt[i] : 0), mean = per.reduce((a, b) => a + b, 0) / 7;
      if (mean > 0) wk = per.map(p => r2(clamp(1 + 0.4 * (p / mean - 1), 0.85, 1.15)));
    }
    return {scale, wk, n: done.length, days: days.size, perDay: r2(perDay), ok: true};
  }
  // how close to the deadline you finish
  function lateness(tasks, now){
    const from = now - 90 * 864e5, leads = [];
    (tasks || []).forEach(t => {
      if (!t || t.status !== "done" || !t.due || !t.doneAt || t.doneAt < from || isMs(t.type) || t.prepFor || bornDone(t)) return;
      const lead = diff(dayOf(t.doneAt), t.due);
      if (lead < -7) return;
      leads.push(lead);
    });
    if (leads.length < 5) return {n: leads.length, share: 0, med: 0, nudge: 1};
    const share = leads.filter(l => l <= 0).length / leads.length, s = leads.slice().sort((a, b) => a - b);
    return {n: leads.length, share: r2(share), med: s[Math.floor(s.length / 2)], nudge: r2(1 + 0.08 * clamp((share - 0.5) / 0.4, 0, 1))};
  }
  // when you work
  function bins(tasks, ticks, now, o){
    o = o || {}; const b = new Array(24).fill(0), lim = now - 30 * 864e5; let ev = 0;
    (tasks || []).forEach(t => {
      if (!o.noHistory) entries(t).forEach(e => { if (e.kind === "focus" && e.at >= lim && e.at <= now + 36e5) b[new Date(e.at).getHours()] += e.min; });
      if (t && t.status === "done" && t.doneAt >= lim && t.doneAt <= now + 36e5 && !bornDone(t)) { b[new Date(t.doneAt).getHours()] += 25; ev++; }
    });
    (ticks || []).forEach(at => { if (at >= lim && at <= now + 36e5) { b[new Date(at).getHours()] += 8; ev++; } });
    return {bins: b, events: ev};
  }
  function peakOf(b, minTotal){
    const total = b.reduce((a, c) => a + c, 0); if (total < (minTotal || 90)) return null;
    let best = 0, bi = 0;
    for (let i = 0; i < 24; i++) { const s = b[i] + b[(i + 1) % 24] + b[(i + 2) % 24]; if (s > best) { best = s; bi = i; } }
    return {start: bi, text: `${pad(bi)}:00 to ${pad((bi + 3) % 24)}:00`, hours: [bi, (bi + 1) % 24, (bi + 2) % 24]};
  }
  // the worked-time reader (SBTIME)
  function minutesByDay(tasks, from, to){
    const out = {};
    (tasks || []).forEach(t => entries(t).forEach(e => { const d = dayOf(e.at); if (d >= from && d <= to) out[d] = (out[d] || 0) + e.min; }));
    return out;
  }
  function minutesByCourse(tasks, from, to){
    const out = {};
    (tasks || []).forEach(t => entries(t).forEach(e => { const d = dayOf(e.at); if (d >= from && d <= to) { const c = t.courseId || ""; out[c] = (out[c] || 0) + e.min; } }));
    return out;
  }
  function workedDays(tasks, from, to){
    const s = new Set();
    (tasks || []).forEach(t => {
      entries(t).forEach(e => { const d = dayOf(e.at); if (d >= from && d <= to && e.min > 0) s.add(d); });
      if (t && t.status === "done" && t.doneAt) { const d = dayOf(t.doneAt); if (d >= from && d <= to) s.add(d); }
    });
    return s;
  }
  /* One study-time record (SBTIME.study): every minute of study between two dates (inclusive), counted once, by course and by day.
     Sources: each task's work log (focus sessions and logged time; "" for a task with no course), focus timer sessions that were
     for a course but no task (the focus log, rows with no task), and the day's focus total (settings.focusDays), whose part that
     no task or course explains is "" (time not tied to a course). o: {tasks, focusLog, focusDays, from, to} */
  function study(o){
    const from = o.from, to = o.to, inR = d => !!d && d >= from && d <= to, byCourse = {}, byDay = {}, cells = {};
    const add = (d, c, m) => { if (!inR(d) || !(m > 0)) return; c = c || ""; byCourse[c] = (byCourse[c] || 0) + m; byDay[d] = (byDay[d] || 0) + m; const k = d + "|" + c; cells[k] = (cells[k] || 0) + m; };
    const ids = new Set();
    (o.tasks || []).forEach(t => {
      if (!t || typeof t !== "object") return; ids.add(t.id);
      if (Array.isArray(t.workLog)) t.workLog.forEach(e => { if (e && Number(e.m) > 0 && /^\d{4}-\d{2}-\d{2}$/.test(e.d || "")) add(e.d, t.courseId, Number(e.m)); });
      else entries(t).forEach(e => add(dayOf(e.at), t.courseId, e.min));
    });
    (o.focusLog || []).forEach(x => { if (x && (!x.t || !ids.has(x.t)) && Number(x.m) > 0) add(x.d, x.c, Number(x.m)); });
    const fd = o.focusDays || {};
    Object.keys(fd).forEach(d => { const extra = (Number(fd[d]) || 0) - (byDay[d] || 0); if (extra >= 1) add(d, "", extra); });
    let total = 0; Object.keys(byDay).forEach(d => { total += byDay[d]; });
    return {from, to, total: Math.round(total), byCourse, byDay, cells};
  }
  // Study the student planned in those dates: Study tasks (exam prep sessions, Fix This Grade and Coach sessions) dated then, by course
  function planned(tasks, from, to){
    const out = {};
    (tasks || []).forEach(t => {
      if (!t || t.type !== "Study" || !t.due || t.due < from || t.due > to || !(Number(t.hours) > 0)) return;
      const c = t.courseId || ""; out[c] = (out[c] || 0) + Math.round(Number(t.hours) * 60);
    });
    return out;
  }
  // Monday to Sunday, the week every study-time figure uses
  const weekOf = d => { const x = pd(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); const a = ymd(x); x.setDate(x.getDate() + 6); return {from: a, to: ymd(x)}; };
  /* Work left, as a range */
  const wq = (a, q) => { const s = a.slice().sort((x, y) => x.r - y.r), tot = wsum(s); let c = 0; for (const x of s) { c += x.w; if (c >= tot * q) return x.r; } return s.length ? s[s.length - 1].r : 1; };
  const SPREAD = {lo: 0.8, hi: 1.35, n: 0};
  // How far your tasks of this type land from the usual (relative to the middle): 20th and 80th percentile, else a typical spread
  function spread(S, type){
    const ty = (S || []).filter(x => x.type === type), use = ty.length >= 4 ? ty : (S || []).length >= 5 ? S : null;
    if (!use) return Object.assign({}, SPREAD);
    const m = wmed(use);
    return {lo: r2(clamp(wq(use, 0.2) / m, 0.6, 0.95)), hi: r2(clamp(wq(use, 0.8) / m, 1.1, 2)), n: use.length};
  }
  // Share done plus time spent: your pace on this task, mixed with the estimate. The more that's done, the more the pace counts
  function paced(E, h, p, wMin){
    const prior = E * (1 - p);
    if (!(p > 0) || !(h >= 0.25)) return prior;
    const pace = Math.min(h * (1 - p) / p, 3 * Math.max(prior, 0.25));
    // (the pace is only as good as the time tracked: with well under half the hours the share done implies, only part of the
    // time was tracked, and the estimate counts for more; "almost done" after 2 tracked hours of a 10-hour project isn't 15 minutes)
    const told = clamp(h / Math.max(0.25, p * E) / 0.5, 0, 1);
    const w = clamp(p, wMin || 0, 0.9) * told;
    return w * pace + (1 - w) * prior;
  }
  // Time spent with nothing marked done: up to the plan, the plan less the time; past it, the time left grows toward your long end and beyond
  function over(E, h, hi){
    if (h < E) return Math.max(E - h, 0.15 * E);
    return Math.max(E * hi - h, 0.25 * E + 0.3 * (h - E));
  }
  // The check-in's answers, as a share done
  const SAID = {almost: 0.9, half: 0.5, more: 0.25, barely: 0.1};
  // o: {E planned total hours, h hours spent, p share done, said: {h left when you answered, at: hours spent then} | null, lo, hi}
  // -> {h, lo, hi, how: "est" | "pace" | "over" | "said"}
  function left(o){
    const E = Math.max(0, Number(o.E) || 0), h = Math.max(0, Number(o.h) || 0), p = clamp(Number(o.p) || 0, 0, 1), lo = o.lo || SPREAD.lo, hi = o.hi || SPREAD.hi;
    let v, how, k = 1 - p;
    if (o.said) { const since = Math.max(0, h - o.said.at); v = over(o.said.h, since, Math.max(hi, 1.25)); how = since > o.said.h ? "over" : "said"; k = 0.6; }
    else if (p > 0) { v = paced(E, h, p); how = h >= 0.25 ? "pace" : "est"; }
    else if (h > 0) { v = over(E, h, hi); how = h > E ? "over" : "est"; }
    else { v = E; how = "est"; }
    k = clamp(k, 0.35, 1);
    return {h: v, lo: v * (1 - (1 - lo) * k), hi: v * (1 + (hi - 1) * k), how};
  }
  // What a check-in answer leaves: the share it means, at your pace so far (the pace counts at least 30%, since you're past most of the plan)
  const saidLeft = (E, h, p) => Math.min(3 * Math.max(E, 0.5), paced(E, h, p, 0.3));
  /* Reading pace: minutes a page, from finished readings that have pages */
  const PACE_LIM = [0.5, 20];
  // One finished reading -> {mpp, at} or null: the time you said it took, else its focus time (10 minutes or more)
  function pageSample(t){
    if (!t || t.status !== "done" || !(Number(t.pages) >= 1) || isMs(t.type) || t.prepFor) return null;
    const meas = Number(t.focusMin) || 0, act = Number(t.actualMin) || 0;
    const mins = act > 0 && act >= meas ? act : meas >= 10 ? meas : 0;
    if (!mins) return null;
    const mpp = mins / Number(t.pages);
    // a timer left running, or pages only skimmed: not a pace
    if (mpp < PACE_LIM[0] || mpp > PACE_LIM[1]) return null;
    return {mpp, at: Number(t.doneAt) || Number(t.created) || 0};
  }
  // A course's readings, oldest first ("" is the readings with no course; null is all of them)
  const pageSamples = (tasks, course) => (tasks || []).filter(t => t && (course == null || (t.courseId || "") === course)).map(pageSample).filter(Boolean).sort((a, b) => a.at - b.at);
  // Smoothed: each reading moves the pace 30% of the way toward its own, starting from the student's setting (else 3 min a page).
  // Once two readings count, one more than 2.5 times slower or faster than the pace so far is an outlier and is set aside.
  // since: only readings finished after the student last set the pace by hand. -> {mpp, n, skipped}
  function pace(S, prior, since){
    let p = Number(prior) > 0 ? Number(prior) : 3, n = 0, skipped = 0;
    (S || []).filter(x => !(since > 0) || x.at >= since).forEach(x => {
      if (n >= 2 && (x.mpp > p * 2.5 || x.mpp < p / 2.5)) { skipped++; return; }
      p += 0.3 * (x.mpp - p); n++;
    });
    return {mpp: Math.round(p * 10) / 10, n, skipped};
  }
  return {paceSamples, paceFit, floors, pageSample, pageSamples, pace, entry, entries, parseDur, samples, wmed, shrink, global, ratio, velocity, lateness, bins, peakOf, minutesByDay, minutesByCourse, workedDays, study, planned, weekOf, FEEL, clamp, dayOf, spread, paced, over, left, saidLeft, SAID, SPREAD};
})();
/*ACC-END*/

/* Settings and cached numbers */
const cfg = () => Object.assign({adjust: true}, (state.settings && state.settings.accuracy) || {});
const on = () => cfg().adjust !== false;
const LS_ASK = "studyboard:acc:ask", LS_TICKS = "studyboard:acc:ticks", LS_PEND = "studyboard:acc:pend";
const lsGet = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v == null ? d : v; } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
let MEMO = {k: "", S: [], P: [], vel: null, late: null, ratios: {}};
function memo(){
  const k = [state.updated || 0, todayISO(), on() ? 1 : 0, dailyHours()].join("|");
  if (MEMO.k !== k) {
    const now = Date.now(), tasks = allTasks(), S = on() ? ACC.samples(tasks, now) : [], g = ACC.global(S);
    const P0 = on() && typeof priorEstimate === "function" ? ACC.floors(ACC.paceSamples(tasks, now, priorEstimate)) : [];
    // a remembered "how long these usually take you" stands in until 3 measured times of that kind replace it
    const P = P0.concat(usualSamples().filter(u => P0.filter(x => x.kk === u.kk).length < 3));
    MEMO = {k, S, g, P, ratios: {}, vel: on() ? ACC.velocity(tasks, now, dailyHours(), {ratio: g.r}) : null, late: on() ? ACC.lateness(tasks, now) : null};
  }
  return MEMO;
}
function ratioInfo(t){
  const M = memo(); if (!on() || !t) return {r: 1, n: 0, level: "none", global: 1, nGlobal: 0};
  const key = (t.type || "") + "|" + (t.courseId || "");
  return M.ratios[key] || (M.ratios[key] = ACC.ratio(M.S, t.type || "Other", t.courseId || ""));
}
const ratioFor = t => ratioInfo(t).r;
// Your pace on work like this next to the starting estimate (see ACC.paceSamples): {f, n, level, lo, hi}
const PACE_NONE = {f: 1, n: 0, nGroup: 0, level: "none", lo: 0.65, hi: 1.5};
function paceFactor(t){
  if (!on() || !t || typeof paceGroup !== "function") return Object.assign({}, PACE_NONE);
  const M = memo(), g = paceGroup(t), kk = paceKind(t), key = "f|" + g + "|" + kk + "|" + (t.courseId || "");
  return M.ratios[key] || (M.ratios[key] = ACC.paceFit(M.P, g, kk, t.courseId || ""));
}
const typedHours = t => isNum(t.hours) && Number(t.hours) > 0 && !(Number(t.pages) >= 1);
// How far tasks like this one land from the usual, as a share (the default when there's too little history, or when learning is off)
function spreadFor(t){
  if (t && !t.xs && !t.prepFor && !typedHours(t) && !MILESTONE(t.type)) { const f = paceFactor(t); return {lo: f.lo, hi: f.hi, n: f.n}; }
  const M = memo(); if (!on() || !t) return Object.assign({}, ACC.SPREAD);
  const key = "s|" + (t.type || "Other");
  return M.ratios[key] || (M.ratios[key] = ACC.spread(M.S, t.type || "Other"));
}
const capScale = () => { const v = memo().vel; return on() && v && v.ok ? v.scale : 1; };
// You usually finish work after it's due (half or more of 10 or more), or nearly always on the day it's due or later (3 in 4
// of 6 or more): the hours the plan counts are more than you have
const behind = () => { const L = memo().late; return !!(on() && L && (L.n >= 10 && L.med < 0 || L.n >= 6 && L.share >= 0.75)); };
const wkScale = d => { const v = memo().vel; return on() && v && v.ok ? (v.wk[parse(d).getDay()] || 1) : 1; };
const startNudge = t => { const L = memo().late; return on() && L && L.nudge > 1 && t && !MILESTONE(t.type) ? L.nudge : 1; };
// "labs", "assignments", "BIO210 labs"
const TYPE_WORD = {Assignment: "assignments", Exam: "exams", Quiz: "quizzes", Reading: "readings", Project: "projects", Lab: "labs", Study: "study sessions", Other: "tasks"};
function whatOf(t, info){
  const w = TYPE_WORD[t.type] || "tasks", c = info.level === "course" ? courseOf(t.courseId) : null;
  if (info.level === "none" || info.level === "global") return tr("acc.whatAll", "your tasks");
  return c ? tr("acc.whatCourse", "{course} {kind}", {course: courseLabel(c), kind: w}) : w;
}
// "You usually take about 1.4x your estimate on lab reports."
function explain(t){
  const i = ratioInfo(t);
  if (!on() || i.n < 3 || Math.abs(i.r - 1) < 0.15) return "";
  return i.r > 1
    ? tr("acc.over", "You usually take about {x}× your estimate on {what}.", {x: i.r.toFixed(1), what: whatOf(t, i)})
    : tr("acc.under", "You usually finish {what} in about {x}× your estimate.", {x: i.r.toFixed(1), what: whatOf(t, i)});
}

// A course's reading pace: {mpp minutes a page, n readings it learned from, skipped outliers, set: the student's own number (0 if none)}
function paceFor(cid){
  const c = cid ? courseOf(cid) : null, own = c && Number(c.readPace) > 0 ? Number(c.readPace) : 0;
  if (!on()) return {mpp: own || 3, n: 0, skipped: 0, set: own};
  const M = memo(), key = "p|" + (cid || "");
  return M.ratios[key] || (M.ratios[key] = Object.assign(ACC.pace(ACC.pageSamples(allTasks(), cid || ""), own || 3, own ? Number(c.readPaceAt) || 0 : 0), {set: own}));
}

/* SBTIME: read-only tracked time */
const SBTIME = (() => {
  const T = () => allTasks();
  let SM = {k: "", v: {}};
  function studyMemo(a, b){
    const st = state.settings || {}, fl = Array.isArray(st.focusLog) ? st.focusLog : [], k = [state.updated || 0, Object.keys(state.tasks || {}).length, JSON.stringify(st.focusDays || {}), fl.length, JSON.stringify(fl[fl.length - 1] || 0), todayISO()].join("|");
    if (SM.k !== k) SM = {k, v: {}};
    return SM.v[a + "|" + b] || (SM.v[a + "|" + b] = ACC.study({tasks: T(), focusLog: Array.isArray(st.focusLog) ? st.focusLog : [], focusDays: st.focusDays || {}, from: a, to: b}));
  }
  return {
    minutesByDay: (a, b) => ACC.minutesByDay(T(), a, b),
    minutesByCourse: (a, b) => ACC.minutesByCourse(T(), a, b),
    workedDays: (a, b) => ACC.workedDays(T(), a, b),
    // The one study-time record (Weekly Review, Coach, Focus History and Grades all read it): {from, to, total, byCourse, byDay, cells}
    study: (a, b) => studyMemo(a, b),
    // minutes by course id ("" is time not tied to a course)
    byCourse: (a, b) => Object.assign({}, studyMemo(a, b).byCourse),
    planned: (a, b) => ACC.planned(T(), a, b),
    week: d => ACC.weekOf(d || todayISO()),
    ratioFor: t => ratioFor(t),
    ratioInfo: t => Object.assign({}, ratioInfo(t)),
    parse: h => ACC.entry(h)
  };
})();

/* Logging time */
function logTime(id, min, kind, label, at, day){
  const t = state.tasks[id]; min = Math.round(Number(min));
  if (!t || !(min > 0)) return false;
  const n = addWork(clone(t), min, kind === "focus" ? "focus" : "log", day || (at ? isoDay(at) : ""), at);
  // time you type in counts toward the day's study time, like a focus session (a focus session is already counted)
  const sd = day || (at ? isoDay(at) : ""), eid = (n.workLog[n.workLog.length - 1] || {}).id;
  if (kind !== "focus") { try { SBSTATS.addFocus(min, "log", false, sd); } catch (e) {} }
  // Undo takes typed-in time back off the day's study time too (Time Today, Focus's "focused today"), once its entry is really gone
  const onUndo = kind === "focus" ? null : () => { const c = state.tasks[id]; if (c && !(c.workLog || []).some(e => e.id === eid)) SBSTATS.takeFocus(min, sd); };
  applyChanges([{kind: "task", id, after: n}], label || tr("acc.loggedToast", "Logged {t} on {title}", {t: fmtMins(min), title: t.title.length > 28 ? t.title.slice(0, 27) + "…" : t.title}), undefined, onUndo ? {onUndo} : undefined);
  LEARN = null;
  return true;
}
const MIN_EARLY = 1;
// Called when a focus session is stopped
function early(min, taskId, why, courseId){
  min = Math.min(Math.round(Number(min) || 0), 180);
  if (min < MIN_EARLY) return false;
  try { SBSTATS.addFocus(min, "timer"); } catch (e) { }
  try { pomoToday(); pomo.minutes += min; pomoSave(); } catch (e) { }
  if (taskId && isGt(taskId)) return gtAddWork(taskId, min);
  if (taskId && state.tasks[taskId] && state.tasks[taskId].status !== "done") return logTime(taskId, min, "focus", tr("acc.earlyToast", "Logged {t} of focus on {title}", {t: fmtMins(min), title: state.tasks[taskId].title.slice(0, 28)}));
  // studying for a course in general (Focus's Studying For, with No particular task): the time is the course's, so there's no
  // "Which task was that for?" to ask
  if (courseId) return false;
  pending({min, at: Date.now(), why: why || "stop"});
  return false;
}

/* The small chip at the bottom */
let chip = null, chipT = 0;
function chipEl(){
  let el = document.getElementById("accChip");
  if (!el) {
    el = document.createElement("div"); el.id = "accChip"; el.className = "acc-chip"; el.hidden = true;
    el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite");
    document.body.appendChild(el);
  }
  return el;
}
function chipHide(){ clearTimeout(chipT); chip = null; const el = document.getElementById("accChip"); if (el) { el.hidden = true; el.innerHTML = ""; } }
const X_ICON = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
const short = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
function chipShow(c, timeoutMs){
  chip = c; const el = chipEl(); el.hidden = false; el.dataset.kind = c.kind === "took" && c.exact ? "exact" : c.kind;
  el.innerHTML = chipHtml(c);
  clearTimeout(chipT);
  if (timeoutMs) chipT = setTimeout(() => { if (el.contains(document.activeElement)) { chipT = setTimeout(() => chipDismiss(), timeoutMs); return; } chipDismiss(); }, timeoutMs);
}
function chipHtml(c){
  if (c.kind === "which") {
    // Other…: any open task, by course, soonest first
    if (c.other) {
      const open = tasksArr().filter(t => t.status !== "done").sort(sortTasks), by = new Map();
      open.forEach(t => { const k = t.courseId && courseOf(t.courseId) ? t.courseId : ""; if (!by.has(k)) by.set(k, []); by.get(k).push(t); });
      const grp = [...by.entries()].map(([k, ts]) => `<optgroup label="${esc(k ? courseLabel(courseOf(k)) : tr("acc.noCourse", "No course"))}">${ts.map(t => `<option value="${esc(t.id)}">${esc(short(t.title, 60))}${t.due ? " · " + esc(fmtShort(t.due)) : ""}</option>`).join("")}</optgroup>`).join("");
      return `<span class="acc-q">${esc(tr("acc.which", "Which task was that for?"))} <span class="mini">${esc(fmtMins(c.min))}</span></span><span class="acc-opts"><select id="accOther" class="acc-sel" aria-label="${esc(tr("acc.pick", "Pick a task"))}"><option value="">${esc(tr("acc.pick", "Pick a task"))}…</option>${grp}</select><button type="button" class="acc-opt" data-act="acc-other-back">${esc(tr("acc.back", "Back"))}</button></span><button type="button" class="acc-x" data-act="acc-dismiss" aria-label="${esc(tr("acc.dismiss", "Dismiss"))}">${X_ICON}</button>`;
    }
    const opts = c.opts.map(t => `<button type="button" class="acc-opt" data-act="acc-which" data-id="${esc(t.id)}" title="${esc(t.title)}"><i class="acc-dot" style="--c:${esc(colorOf(t.courseId))}" aria-hidden="true"></i><span class="acc-t">${esc(short(t.title, 60))}</span></button>`).join("")
      + (tasksArr().some(t => t.status !== "done" && !c.opts.some(o => o.id === t.id)) ? `<button type="button" class="acc-opt acc-other" data-act="acc-other">${esc(tr("acc.other", "Other…"))}</button>` : "");
    return `<span class="acc-q">${esc(tr("acc.which", "Which task was that for?"))} <span class="mini">${esc(fmtMins(c.min))}</span></span><span class="acc-opts">${opts}</span><button type="button" class="acc-x" data-act="acc-dismiss" aria-label="${esc(tr("acc.dismiss", "Dismiss"))}">${X_ICON}</button>`;
  }
  // "Did you get to …?" after a planned block passes (93-ledger.js)
  if (c.kind === "block") return window.SBLEDGER ? SBLEDGER.chipHtml(c) : "";
  if (c.kind === "left") return leftChipHtml(c);
  if (c.kind === "usual") return usualChipHtml(c);
  if (c.kind === "learned") return `<span class="acc-q acc-note">${esc(c.text)}</span><button type="button" class="acc-x" data-act="acc-dismiss" aria-label="${esc(tr("acc.dismiss", "Dismiss"))}">${X_ICON}</button>`;
  const t = state.tasks[c.id], title = short(t ? t.title : "", 30);
  const q = (k, en) => { const [a, b] = tr(k, en, {title: "\u0001"}).split("\u0001"); return b == null ? esc(a) : `${esc(a)}<span class="acc-t">${esc(title)}</span>${esc(b)}`; };
  const lbl = (k, en, ks, ens) => `<span class="acc-l">${esc(tr(k, en))}</span><span class="acc-s" aria-hidden="true">${esc(tr(ks, ens))}</span>`;
  if (c.exact) return `<span class="acc-q">${q("acc.exactQ", "How long did “{title}” take?")}</span><span class="acc-opts"><label class="acc-own"><span class="sr">${esc(tr("acc.exactLbl", "Time spent, like 45m or 1h 30m"))}</span><input type="text" id="accExact" inputmode="text" autocomplete="off" maxlength="12" placeholder="${esc(tr("acc.exactPh", "e.g. 1h 30m"))}" data-noenter></label><button type="button" class="acc-opt primary" data-act="acc-exact-save">${esc(tr("acc.save", "Save"))}</button><button type="button" class="acc-opt" data-act="acc-feel-back">${esc(tr("acc.back", "Back"))}</button></span><button type="button" class="acc-x" data-act="acc-dismiss" aria-label="${esc(tr("acc.dismiss", "Dismiss"))}">${X_ICON}</button>`;
  // the plan it's measured against, so "quicker" and "longer" mean the same thing to the student and to the app
  const planned = c.estH > 0 ? ` <span class="mini">${esc(tr("acc.planned", "Planned {h}", {h: fmtHM(Math.max(0.25, c.estH))}))}</span>` : "";
  return `<span class="acc-q">${q("acc.tookQ", "How long did “{title}” take?")}${planned}</span><span class="acc-opts"><button type="button" class="acc-opt" data-act="acc-feel" data-v="q">${lbl("acc.quicker2", "Quicker than planned", "acc.quickerShort", "Quicker")}</button><button type="button" class="acc-opt" data-act="acc-feel" data-v="r">${esc(tr("acc.right", "About right"))}</button><button type="button" class="acc-opt" data-act="acc-feel" data-v="l">${esc(tr("acc.longer", "Longer"))}</button><button type="button" class="acc-opt link" data-act="acc-exact">${lbl("acc.exact", "Exact Time", "acc.exactShort", "Exact")}</button></span><button type="button" class="acc-x" data-act="acc-dismiss" aria-label="${esc(tr("acc.dismiss", "Dismiss"))}">${X_ICON}</button>`;
}
function askState(){ return Object.assign({askedLast: false, streak: 0, skip: 0}, lsGet(LS_ASK, {})); }
function chipDismiss(){
  if (chip && chip.kind === "took") { const a = askState(); a.streak++; a.skip = a.streak >= 4 ? 6 : a.streak >= 2 ? 2 : 0; lsSet(LS_ASK, a); }
  if (chip && chip.kind === "which") lsSet(LS_PEND, null);
  chipHide();
}
// A focus session with no task
function pending(p){
  lsSet(LS_PEND, p); showPending();
}
function showPending(){
  const p = lsGet(LS_PEND, null);
  if (!p || Date.now() - p.at > 30 * 60000) { if (p) lsSet(LS_PEND, null); return; }
  let list = []; try { list = (FOCUS ? FOCUS.ranked.map(x => x.t) : []).filter(t => canDoNow(t) && !t.xs); } catch (e) { list = []; }
  if (list.length < 3) list = list.concat(tasksArr().filter(t => t.status !== "done" && canDoNow(t)).sort(sortTasks)).filter((t, i, a) => a.indexOf(t) === i);
  const opts = list.filter(t => t.status !== "done").slice(0, 3);
  if (!opts.length) { lsSet(LS_PEND, null); return; }
  chipShow({kind: "which", min: p.min, at: p.at, opts}, 0);
}
// A task was just finished with no tracked time, or a timer that ran for well under the estimate: how long did it take?
// Every time while there's little to go on (under 12 measured tasks), then every other time; dismissing it backs off.
function maybeAskTook(t, batch){
  if (!on() || batch > 1 || !t || MILESTONE(t.type) || t.prepFor) return;
  if (Number(t.actualMin) > 0 || t.feel) return;
  if (t.created && t.doneAt && t.doneAt - t.created < 60000) return;
  let E = 0; try { E = typeof effortOf === "function" ? effortOf(t) : Number(t.hours) || 0; } catch (e) { E = Number(t.hours) || 0; }
  if (!(E > 0)) return;
  const fm = Number(t.focusMin) || 0;
  if (fm >= MIN_EARLY && fm >= E * 60 * 0.6) return;
  const a = askState(), few = memo().P.length < 12;
  if (a.askedLast && !few) { a.askedLast = false; lsSet(LS_ASK, a); return; }
  if (a.skip > 0) { a.skip--; lsSet(LS_ASK, a); return; }
  if (chip && chip.kind === "which") return;
  // the task row's own "How long did it take?" bar (01-next-up.js askTimeTaken) is already asking: one question at a time
  { const ta = document.getElementById("timeAsk"); if (ta && !ta.hidden && ta.dataset.id === t.id) return; }
  a.askedLast = true; lsSet(LS_ASK, a);
  chipShow({kind: "took", id: t.id, estH: Math.round(E * 100) / 100}, 30000);
}
function answerTook(patch, msg){
  const c = chip, t = c && state.tasks[c.id]; if (!t) { chipHide(); return; }
  const a = askState(); a.streak = 0; a.skip = 0; lsSet(LS_ASK, a);
  chipHide();
  // the estimate shown when asked, so "quicker" or "longer" can be read against it later
  const ref = c.estH > 0 ? {estH: c.estH} : {};
  applyChanges([{kind: "task", id: t.id, after: Object.assign(clone(t), patch, ref)}], msg || tr("acc.noted", "Thanks, noted"));
  LEARN = null;
}

/* "How long do these usually take you?": asked once for a kind of work you have no history on, when you add one (an essay, a
   lab report, a problem set). The answer is a first, light sample of your pace on that kind (weight USUAL_W, a little over
   half a finished task's), so the first estimates start near your own time; finished tasks soon outweigh it. Once a day at
   most, never for small work, never when you typed the hours yourself. */
const LS_USUAL = "studyboard:acc:usual", USUAL_W = 0.6, USUAL_MULT = [0.5, 1, 1.5, 2.5];
const usualOf = () => Object.assign({}, (state.settings && state.settings.accuracy && state.settings.accuracy.usual) || {});
function usualSamples(){
  const u = usualOf(); return Object.keys(u).map(kk => u[kk]).filter(x => x && Number(x.r) > 0 && x.g).map(x => ({r: ACC.clamp(Number(x.r), 0.2, 5), w: USUAL_W, g: x.g, kk: x.kk, c: "", at: Number(x.at) || 0, said: true}));
}
const pluralKind = label => { const s = String(label || "").replace(/^(an?|the)\s+/i, ""); return /s$/i.test(s) ? s : s.replace(/\b(\w+)$/, w => /(s|x|ch|sh)$/i.test(w) ? w + "es" : /[^aeiou]y$/i.test(w) ? w.slice(0, -1) + "ies" : w + "s"); };
function maybeAskUsual(t){
  if (!on() || !t || chip || MILESTONE(t.type) || t.prepFor || t.xs || t.gt || t.breakdownParent || typedHours(t) || Number(t.pages) >= 1 || t.status === "done") return false;
  if (typeof priorEstimate !== "function") return false;
  let P = null; try { P = priorEstimate(t); } catch (e) { return false; }
  if (!P || !(P.h >= 0.5)) return false;
  const kk = P.kk || P.g, asked = lsGet(LS_USUAL, {});
  if (asked[kk] || usualOf()[kk] || asked._day === todayISO() || memo().P.some(x => x.kk === kk)) return false;
  asked[kk] = todayISO(); asked._day = todayISO(); lsSet(LS_USUAL, asked);
  chipShow({kind: "usual", id: t.id, kk, g: P.g, h: P.h, label: pluralKind(P.k ? P.k.label : t.type === "Other" ? "task" : t.type)}, 30000);
  return true;
}
function usualChipHtml(c){
  const x = `<button type="button" class="acc-x" data-act="acc-dismiss" aria-label="${esc(tr("acc.dismiss", "Dismiss"))}">${X_ICON}</button>`;
  const opts = USUAL_MULT.map((m, i) => { const h = Math.max(0.25, Math.round(c.h * m * 4) / 4); return `<button type="button" class="acc-opt" data-act="acc-usual" data-v="${i}">${esc(fmtHM(h))}${i === USUAL_MULT.length - 1 ? "+" : ""}</button>`; }).join("");
  return `<span class="acc-q">${esc(tr("acc.usualQ", "How long do {what} usually take you?", {what: c.label}))}</span><span class="acc-opts">${opts}<button type="button" class="acc-opt link" data-act="acc-dismiss">${esc(tr("acc.notSure", "Not Sure"))}</button></span>${x}`;
}
function answerUsual(i){
  const c = chip; if (!c || c.kind !== "usual" || !(USUAL_MULT[i] > 0)) { chipHide(); return; }
  chipHide();
  const u = usualOf(); u[c.kk] = {r: USUAL_MULT[i], g: c.g, kk: c.kk, at: Date.now()};
  state.settings = Object.assign({}, state.settings, {accuracy: Object.assign({}, state.settings.accuracy || {}, {usual: u})});
  saveSettings(); LEARN = null; MEMO.k = ""; scheduleRender();
  toast(tr("acc.usualToast", "Thanks. Estimates for {what} now start nearer your time, and learn from what you track.", {what: c.label}));
}

/* The check-in: most of the planned time is spent and the task isn't done, so how much is left? */
const LS_LEFT = "studyboard:acc:left";
const LEFT_OPTS = [["almost", "Almost Done", "Almost"], ["half", "About Half", "Half"], ["more", "More Than I Thought", "More"], ["barely", "Barely Started", "Barely"]];
// The whole task as the plan sees it now, in hours: your last answer's time plus what you said was left, else the estimate
function planTotal(t){ const sd = saidOf(t); return sd ? sd.at + sd.h : leftInfo(t).E; }
function leftDue(t){
  if (!t || t.status === "done" || MILESTONE(t.type) || t.prepFor || t.xs || t.breakdownParent || !state.tasks[t.id]) return false;
  const fm = Number(t.focusMin) || 0, plan = planTotal(t) * 60;
  if (!(plan >= 20) || fm < 0.8 * plan) return false;
  const asked = lsGet(LS_LEFT, {})[t.id];
  return asked == null || fm - Number(asked) >= 0.25 * plan;
}
function maybeAskLeft(t){
  if (!leftDue(t) || (chip && chip.kind !== "left" && chip.kind !== "learned")) return false;
  const m = lsGet(LS_LEFT, {}); m[t.id] = Number(t.focusMin) || 0;
  const ids = Object.keys(m); if (ids.length > 200) ids.slice(0, ids.length - 200).forEach(k => delete m[k]);
  lsSet(LS_LEFT, m);
  chipShow({kind: "left", id: t.id}, 60000);
  return true;
}
/* Big work due by tomorrow, or overdue, that the plan still thinks has a lot left: what's left is a guess when time isn't all
   tracked (most students track some of it), and it's when it matters most, since it decides what tonight goes to. So the
   question is asked there too, however little time is tracked: once a day for each task, and not after an answer in the last
   two days. Overdue work the plan thinks is nearly done but that's still open a day after an answer is asked about again.
   The task Do This Next leads with comes first. */
const LS_LEFT_DAY = "studyboard:acc:leftDay";
function leftCheckDue(t){
  if (!t || t.status === "done" || MILESTONE(t.type) || t.prepFor || t.xs || t.breakdownParent || t.gt || !state.tasks[t.id] || !t.due) return false;
  const dl = dayDiff(todayISO(), t.due), since = t.left ? Date.now() - (Number(t.left.at) || 0) : Infinity, L = leftInfo(t).h;
  if (dl > 1 || !(planTotal(t) >= 2)) return false;
  // (a lot thought left; or overdue a day or more, nearly used up and still open: how much is really left now?)
  const big = L >= 1.5 && since >= 2 * 864e5, stale = dl <= -1 && L < 0.75 && since >= 864e5;
  if (!big && !stale) return false;
  const asked = lsGet(LS_LEFT_DAY, {})[t.id];
  return asked !== todayISO();
}
// a class is on, or starts within 15 minutes: getting ready to capture it comes first (the question sat on Lecture Capture)
const classSoon = () => { try { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), T = s => { const [h, n] = String(s || "").split(":").map(Number); return h * 60 + (n || 0); };
  return schOccurrences(todayISO(), todayISO()).some(o => o.type === "meet" && !o.skipped && o.start && m >= T(o.start) - 15 && m < (o.end ? T(o.end) : T(o.start) + 50)); } catch (e) { return false; } };
let leftScanAt = 0;
function leftScan(force){
  if (!on() || chip || (!force && (classSoon() || Date.now() - leftScanAt < 5 * 60000))) return false;
  leftScanAt = Date.now();
  let list = []; try { list = FOCUS && FOCUS.ranked ? FOCUS.ranked.slice(0, 6).map(x => x.t) : []; } catch (e) { list = []; }
  const t = list.map(x => state.tasks[x && x.id]).find(leftCheckDue); if (!t) return false;
  const m = lsGet(LS_LEFT_DAY, {}); m[t.id] = todayISO();
  const ids = Object.keys(m); if (ids.length > 200) ids.slice(0, ids.length - 200).forEach(k => delete m[k]);
  lsSet(LS_LEFT_DAY, m);
  chipShow({kind: "left", id: t.id}, 60000);
  return true;
}
const leftFor = (t, p) => ACC.saidLeft(planTotal(t), (Number(t.focusMin) || 0) / 60, p);
const hm = h => fmtHM(Math.max(0.25, Math.round(h * 4) / 4));
function leftChipHtml(c){
  const t = state.tasks[c.id]; if (!t) return "";
  const title = short(t.title, 30), fm = Number(t.focusMin) || 0;
  const x = `<button type="button" class="acc-x" data-act="acc-dismiss" aria-label="${esc(tr("acc.dismiss", "Dismiss"))}">${X_ICON}</button>`;
  const q = `<span class="acc-q">${esc(tr("acc.leftQ1", "How much of"))}&nbsp;<span class="acc-t">“${esc(title)}”</span>&nbsp;${esc(tr("acc.leftQ2", "is left?"))}<span class="acc-sub">${esc(tr("acc.leftSub", "{t} in so far, planned about {p}", {t: fmtMins(fm), p: hm(planTotal(t))}))}</span></span>`;
  if (c.say) return `${q}<span class="acc-opts"><label class="acc-own acc-say"><span class="sr">${esc(tr("acc.sayLbl", "What's left, in your words"))}</span><input type="text" id="accSay" maxlength="160" autocomplete="off" placeholder="${esc(tr("acc.sayPh", "e.g. just the conclusion and references"))}" data-noenter${c.busy ? " disabled" : ""}></label><button type="button" class="acc-opt primary" data-act="acc-say-go"${c.busy ? " disabled" : ""}>${c.busy ? `<span class="ai-spin" aria-hidden="true"></span> ${esc(tr("acc.sayBusy", "Reading…"))}` : esc(tr("acc.save", "Save"))}</button><button type="button" class="acc-opt" data-act="acc-say-back">${esc(tr("acc.back", "Back"))}</button></span>${x}`;
  return `${q}<span class="acc-opts acc-left">${LEFT_OPTS.map(([k, l, sh]) => `<button type="button" class="acc-opt" data-act="acc-left" data-v="${k}"><span class="acc-l">${esc(tr("acc.left." + k, l))}</span><span class="acc-s" aria-hidden="true">${esc(tr("acc.leftS." + k, sh))}</span><span class="acc-tm">${esc(hm(leftFor(t, ACC.SAID[k])))}</span></button>`).join("")}${aiReady() ? `<button type="button" class="acc-opt link" data-act="acc-say">${AI_ICON} ${esc(tr("acc.say", "In My Words"))}</button>` : ""}</span>${x}`;
}
// Saves an answer as the time left (only you mark a task done)
function answerLeft(id, p, patch){
  const t0 = state.tasks[id]; if (!t0) { chipHide(); return; }
  const n = Object.assign(clone(t0), patch || {}), h = Math.round(leftFor(t0, p) * 20) / 20;
  n.left = {h, fm: Number(n.focusMin) || 0, ck: (n.checklist || []).filter(i => i.done).length, pct: Number(n.pct) || 0, p: Math.round(p * 100) / 100, at: Date.now()};
  chipHide();
  applyChanges([{kind: "task", id, after: n}], tr("acc.leftToast", "About {h} left on {title}. Today's Plan is updated.", {h: hm(h), title: short(t0.title, 28)}));
}
const SAY_SCHEMA = {type: "OBJECT", properties: {done: {type: "INTEGER", description: "Percent of the whole task that's done, 0 to 95"}, items: {type: "ARRAY", items: {type: "INTEGER"}, description: "Numbers of the checklist items that are now done"}}, required: ["done"]};
async function sayLeft(){
  const c = chip, t = c && state.tasks[c.id], i = document.getElementById("accSay"), text = String(i && i.value || "").trim();
  if (!t) { chipHide(); return; }
  if (text.length < 2) { if (i) i.focus(); return; }
  c.busy = true; chipShow(c, 0);
  const ck = t.checklist || [];
  try {
    const r = await aiCall({task: "estimate", fast: true, maxTokens: 400, temperature: 0.1, schema: SAY_SCHEMA,
      parts: [{text: `Task: ${t.title} (${t.type})\nInstructions: ${String(t.notes || "none").replace(/\s+/g, " ").slice(0, 700)}\nChecklist:\n${ck.map((x, k) => `${k + 1}. [${x.done ? "x" : " "}] ${x.text}`).join("\n") || "none"}\nTime spent so far: ${fmtMins(Number(t.focusMin) || 0)}. The plan expected about ${hm(planTotal(t))} in all.\nThe student says: "${text.slice(0, 160)}"`}],
      system: "A student describes what's left of a task. Judge what percent of the whole task is done (0 to 95; never 100, only they can finish it), and which checklist items their words say are now done. Return JSON only."});
    if (chip !== c) return;
    const d = r.data || {}, pct = Math.max(0, Math.min(95, Math.round(Number(d.done))));
    if (isNaN(pct)) throw new Error("bad");
    const ticks = (Array.isArray(d.items) ? d.items : []).map(Number).filter(k => k >= 1 && k <= ck.length && !ck[k - 1].done);
    answerLeft(t.id, Math.max(0.05, pct / 100), ticks.length ? {checklist: ck.map((x, k) => ticks.includes(k + 1) ? Object.assign({}, x, {done: true}) : x)} : null);
  } catch (e) {
    if (chip !== c) return;
    c.busy = false; c.say = false; chipShow(c, 0);
    toast(tr("acc.sayFail", "Couldn't read that just now. Pick one of the answers instead."));
  }
}
// After a finished task with tracked time: how it compared, and what the plan does with that next time
function maybeLearned(t){
  if (!on() || !t || MILESTONE(t.type) || t.prepFor || !(Number(t.hours) > 0) || (chip && chip.kind !== "learned")) return;
  // only for tracked time (an answer to "How long did it take?" already had its say)
  if (Number(t.actualMin) > 0 || t.feel) return;
  const mins = Number(t.focusMin) || 0, est = Number(t.hours) * 60;
  if (mins < 15 || Math.abs(mins / est - 1) < 0.25 || (t.checklist || []).some(i => !i.done)) return;
  MEMO.k = ""; const i = ratioInfo(t); if (i.n < 3) return;
  // what the plan allowed before this task counted
  const before = ACC.ratio(memo().S.filter(x => x.at !== Number(t.doneAt)), t.type || "Other", t.courseId || "").r;
  const what = whatOf(t, i), moved = Math.abs(i.r - before) >= 0.05;
  const text = tr("acc.learned", "“{title}” took {t}, against your {e} estimate.", {title: short(t.title, 30), t: fmtMins(mins), e: fmtHM(Number(t.hours))}) + " " +
    (Math.abs(i.r - 1) < 0.1 ? tr("acc.learnedOk", "Your {what} are usually close to your estimates.", {what}) : moved ? tr("acc.learnedNow", "Plans for {what} now allow about {x}× your estimate.", {what, x: i.r.toFixed(1)}) : tr("acc.learnedSame", "Plans for {what} already allow about {x}× your estimate.", {what, x: i.r.toFixed(1)}));
  chipShow({kind: "learned", id: t.id, text}, 9000);
}
const fmSeen = {};

/* Passive signals */
const tickSeen = {};
function tickScan(changes){
  (changes || []).forEach(c => {
    if (c.kind !== "task" || !c.after) return;
    const n = (c.after.checklist || []).filter(i => i.done).length, was = tickSeen[c.id];
    tickSeen[c.id] = n;
    if (was != null && n > was && c.after.status !== "done") { const a = lsGet(LS_TICKS, []).filter(x => Date.now() - x < 30 * 864e5); a.push(Date.now()); lsSet(LS_TICKS, a.slice(-300)); }
  });
}
function peak(now){
  const b = ACC.bins(allTasks(), lsGet(LS_TICKS, []), now || Date.now());
  return ACC.peakOf(b.bins, 90);
}
// Extra hours-of-day evidence for peakStudyHours() when you don't use the timer
function extraBins(now){
  const b = ACC.bins(allTasks(), lsGet(LS_TICKS, []), now || Date.now(), {noHistory: true});
  return b.events >= 6 ? b.bins : null;
}
// Do This Next: tasks you habitually under-estimate get a little more weight, and a reason
function underBoost(t){
  const i = ratioInfo(t);
  return on() && i.n >= 3 && i.r >= 1.25 ? Math.min(1.08, 1 + (i.r - 1) * 0.1) : 1;
}

/* Pomodoro early stop, abandoned sessions */
function staleScan(){
  try {
    if (pomo.mode === "focus" && !pomo.running && pomo.left > 0 && pomo.pausedAt && Date.now() - pomo.pausedAt > 2 * 3600000) {
      const done = pomoElapsedMin(), tid = pomo.taskId;
      pomo.left = 0; pomo.preset = 0; pomo.len = 0; pomo.done = 0; pomo.pausedAt = 0; pomoSave(); pomoUI(true);
      early(done, tid, "abandoned");
    }
  } catch (e) { }
}

/* Log time on a task */
const logHtml = t => `<div class="acc-log" id="accLog" data-id="${esc(t.id)}"><span class="lbl">${esc(tr("acc.logTime", "Log Time"))}</span>
  <span class="acc-log-btns" role="group" aria-label="${esc(tr("acc.logAria", "Add time you spent on this task"))}"><button type="button" class="btn small" data-act="acc-log" data-id="${esc(t.id)}" data-min="15">+15m</button><button type="button" class="btn small" data-act="acc-log" data-id="${esc(t.id)}" data-min="30">+30m</button><button type="button" class="btn small" data-act="acc-log" data-id="${esc(t.id)}" data-min="60">+1h</button><button type="button" class="btn small" data-act="acc-log-custom" data-id="${esc(t.id)}">${esc(tr("acc.custom", "Custom"))}</button></span>
  <span class="mini acc-log-tot" aria-live="polite">${logTotal(t)}</span>${workDaysHtml(t, 5)}</div>`;
function logTotal(t){
  const m = Number(t.focusMin) || 0;
  return m ? esc(tr("acc.logTotal", "{t} tracked so far", {t: fmtMins(m)})) : esc(tr("acc.logNone", "Nothing tracked yet"));
}
function refreshLog(id){
  const box = document.getElementById("accLog"); if (!box || box.dataset.id !== id || !state.tasks[id]) return;
  const tot = box.querySelector(".acc-log-tot"); if (tot) tot.innerHTML = logTotal(state.tasks[id]);
  const old = box.querySelector(".tw-days"), h = document.createElement("div"); h.innerHTML = workDaysHtml(state.tasks[id], 5);
  if (old) old.replaceWith(...h.childNodes); else box.append(...h.childNodes);
}
/* Time worked, day by day */
const twDay = d => d === todayISO() ? tr("tw.today", "Today") : d === addDays(todayISO(), -1) ? tr("tw.yesterday", "Yesterday") : parse(d).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"});
// one line per day: when, how long, and how (focus or typed in); typed-in time can be taken back
function workDaysHtml(t, max, edit){
  const days = workByDay(t); if (!days.length) return "";
  const shown = max ? days.slice(0, max) : days;
  return `<ul class="tw-days" aria-label="${esc(tr("tw.aria", "Time worked by day"))}">${shown.map(r => `<li><span class="tw-d">${esc(twDay(r.d))}</span><b class="tw-m">${fmtMins(r.min)}</b><span class="tw-how mini">${r.focus && r.logged ? tr("tw.focus", "{t} focus", {t: fmtMins(r.focus)}) + " · " + tr("tw.logged", "{t} typed in", {t: fmtMins(r.logged)}) : r.focus ? tr("tw.focusOnly", "focus sessions") : tr("tw.loggedOnly", "typed in")}</span>${edit ? r.items.filter(e => e.kind === "logged" && e.id).map(e => `<button type="button" class="tw-x" data-act="tw-del" data-id="${esc(t.id)}" data-e="${esc(e.id)}" aria-label="${esc(tr("tw.delAria", "Remove {t} typed in for {day}", {t: fmtMins(e.min), day: twDay(r.d)}))}" >${esc(tr("tw.del", "Remove {t}", {t: fmtMins(e.min)}))}</button>`).join("") : ""}</li>`).join("")}</ul>${max && days.length > max ? `<p class="mini tw-more">${esc(tr("tw.more", "and {n} earlier days", {n: days.length - max}))}</p>` : ""}`;
}
// Takes back time typed in by mistake
function removeWork(id, eid){
  const t = state.tasks[id]; if (!t || !Array.isArray(t.workLog)) return false;
  const e = t.workLog.find(x => x && x.id === eid && x.k === "log"); if (!e) return false;
  const n = clone(t);
  n.workLog = n.workLog.filter(x => x.id !== eid);
  n.focusMin = Math.max(0, (Number(n.focusMin) || 0) - Number(e.m));
  let gone = false; n.history = (n.history || []).filter(h => { if (!gone && h.at === e.at && h.text === `Logged time: ${e.m}m`) { gone = true; return false; } return true; });
  try { SBSTATS.takeFocus(e.m, e.d); } catch (x) {}
  // Undo puts it back on the day's study time too, once its entry is really back
  const onUndo = () => { const c = state.tasks[id]; if (c && (c.workLog || []).some(x => x && x.id === eid)) SBSTATS.addFocus(e.m, "log", false, e.d); };
  applyChanges([{kind: "task", id, after: n}], tr("tw.removed", "Removed {t} from {title}", {t: fmtMins(e.m), title: short(t.title, 28)}), undefined, {onUndo});
  LEARN = null;
  return true;
}
// Log Time: how long you worked on a task, on which day
function logTimeSheet(id){
  const t = state.tasks[id]; if (!t) return;
  const c = courseOf(t.courseId), today = todayISO(), yest = addDays(today, -1);
  const chips = [[15, "15m"], [30, "30m"], [45, "45m"], [60, "1h"], [90, "1h 30m"], [120, "2h"]];
  openSheet(`<form class="sheet lt-sheet">${head(tr("tw.title", "Log Time"))}
    <div class="sheet-body">
      <p class="lt-task"><b>${esc(t.title)}</b>${c ? ` <span class="tag">${esc(courseLabel(c))}</span>` : ""}</p>
      <fieldset class="lt-f"><legend>${esc(tr("tw.howLong", "How long did you work on it?"))}</legend>
        <div class="lt-chips" role="group">${chips.map(([m, l]) => `<button type="button" class="btn small lt-chip" data-lt="${m}" aria-pressed="false">${l}</button>`).join("")}</div>
        <label class="lt-type"><span>${esc(tr("tw.orType", "Or type it"))}</span><input type="text" name="ltMin" id="ltMin" maxlength="12" autocomplete="off" placeholder="${esc(tr("acc.exactPh", "e.g. 1h 30m"))}" autofocus></label></fieldset>
      <fieldset class="lt-f"><legend>${esc(tr("tw.when", "When?"))}</legend>
        ${seg("ltDay", [["today", esc(tr("tw.today", "Today"))], ["yest", esc(tr("tw.yesterday", "Yesterday"))], ["other", esc(tr("tw.earlier", "Earlier"))]], "today")}
        <label class="f lt-date" hidden><span class="lh">${esc(tr("tw.day", "Day"))}</span><input type="date" name="ltDate" id="ltDate" max="${today}" value="${addDays(today, -2)}"></label></fieldset>
      <section class="lt-past" id="ltPast">${ltPastHtml(t)}</section>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">${esc(tr("cancel", "Cancel"))}</button><button type="button" class="btn primary" data-submit>${esc(tr("tw.save", "Log Time"))}</button></div>
  </form>`, fd => {
    const m = ACC.parseDur(fd.get("ltMin"));
    if (!(m > 0 && m <= 1440)) { const i = $("#ltMin"); if (i) { i.setAttribute("aria-invalid", "true"); i.focus(); } toast(tr("acc.badTime", "Try a time like 45m or 1h 30m")); return false; }
    const w = fd.get("ltDay"), day = w === "yest" ? yest : w === "other" ? String(fd.get("ltDate") || "") : today;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day > today) { toast(tr("tw.badDay", "Pick a day up to today")); return false; }
    return logTime(id, m, "log", tr("tw.logged.toast", "Logged {t} on {title}{when}", {t: fmtMins(m), title: short(t.title, 28), when: day === today ? "" : " (" + twDay(day) + ")"}), null, day);
  });
  const f = dlg.querySelector(".lt-sheet"), inp = $("#ltMin");
  f.addEventListener("click", e => { const b = e.target.closest("[data-lt]"); if (!b) return; inp.value = fmtMins(Number(b.dataset.lt)); inp.removeAttribute("aria-invalid"); f.querySelectorAll("[data-lt]").forEach(x => x.setAttribute("aria-pressed", String(x === b))); });
  inp.addEventListener("input", () => f.querySelectorAll("[data-lt]").forEach(x => x.setAttribute("aria-pressed", "false")));
  f.addEventListener("change", e => { if (e.target.name === "ltDay") f.querySelector(".lt-date").hidden = e.target.value !== "other"; });
}
function ltPastHtml(t){
  const tot = Number(t.focusMin) || 0, list = workDaysHtml(t, 0, true);
  return `<h3 class="fsec">${esc(tr("tw.worked", "Time Worked"))}<span class="spacer"></span><span class="mini">${tot ? esc(tr("tw.total", "{t} in all", {t: fmtMins(tot)})) : ""}</span></h3>${list || `<p class="mini" style="margin:0">${esc(tr("tw.none", "Nothing logged yet. Focus sessions and time you log show up here, day by day."))}</p>`}`;
}
function customLog(el){
  const box = el.closest(".acc-log"); if (!box) return;
  const id = el.dataset.id;
  box.innerHTML = `<label class="lbl" for="accLogIn">${esc(tr("acc.logCustomLbl", "Time to add (like 45m or 1h 30m)"))}</label><span class="acc-log-btns"><input type="text" id="accLogIn" maxlength="12" autocomplete="off" inputmode="text" data-noenter placeholder="${esc(tr("acc.exactPh", "e.g. 1h 30m"))}"><button type="button" class="btn small primary" data-act="acc-log-add" data-id="${esc(id)}">${esc(tr("acc.add", "Add"))}</button></span><span class="mini acc-log-tot" aria-live="polite"></span>`;
  const i = box.querySelector("input"); i.focus();
}

/* Words for Today's Plan */
function howHtml(){
  if (!on()) return `<p>${esc(tr("acc.howOff", "Learning from your own pace is turned off in Settings, so the plan uses your estimates exactly as you typed them."))}</p>`;
  return `<p>${esc(tr("acc.how", "It also learns your pace from tasks you finish. You can turn this off in Settings."))}</p>`;
}

/* Wiring */
// Other…: picking a task from the list logs the time to it
document.addEventListener("change", e => { const s = e.target; if (!s || s.id !== "accOther" || !s.value) return; const b = document.createElement("button"); b.dataset.act = "acc-which"; b.dataset.id = s.value; fire("act", "acc-which", b, s.value); });
hook("act", (a, el) => {
  if (!a || (a.slice(0, 4) !== "acc-" && a !== "log-time" && a !== "tw-del")) return false;
  if (a === "acc-dismiss") { chipDismiss(); return true; }
  if (a === "acc-other" || a === "acc-other-back") { if (chip && chip.kind === "which") { chip.other = a === "acc-other"; chipShow(chip, 0); const i = document.getElementById(chip.other ? "accOther" : ""); if (i) i.focus(); } return true; }
  if (a === "acc-which") {
    const p = lsGet(LS_PEND, null), id = el.dataset.id; lsSet(LS_PEND, null); chipHide();
    if (p && id && isGt(id)) { gtAddWork(id, p.min); toast(tr("acc.whichToast", "Added {t} to {title}", {t: fmtMins(p.min), title: "your group task"})); }
    else if (p && id) logTime(id, p.min, "focus", tr("acc.whichToast", "Added {t} to {title}", {t: fmtMins(p.min), title: short((state.tasks[id] || {}).title, 28)}), p.at);
    return true;
  }
  if (a === "acc-left") { if (chip && chip.kind === "left" && ACC.SAID[el.dataset.v]) answerLeft(chip.id, ACC.SAID[el.dataset.v]); return true; }
  if (a === "acc-say") { if (chip && chip.kind === "left") { chip.say = true; chipShow(chip, 0); const i = document.getElementById("accSay"); if (i) i.focus(); } return true; }
  if (a === "acc-say-back") { if (chip && chip.kind === "left") { chip.say = false; chipShow(chip, 60000); } return true; }
  if (a === "acc-say-go") { sayLeft(); return true; }
  if (a === "acc-feel") { answerTook({feel: el.dataset.v}); return true; }
  if (a === "acc-usual") { answerUsual(Number(el.dataset.v)); return true; }
  if (a === "acc-exact") { if (chip) { chip.exact = true; chipShow(chip, 0); const i = document.getElementById("accExact"); if (i) i.focus(); } return true; }
  if (a === "acc-feel-back") { if (chip) { chip.exact = false; chipShow(chip, 30000); } return true; }
  if (a === "acc-exact-save") {
    const i = document.getElementById("accExact"), m = ACC.parseDur(i && i.value);
    if (!(m > 0 && m <= 1440)) { if (i) { i.setAttribute("aria-invalid", "true"); i.focus(); } toast(tr("acc.badTime", "Try a time like 45m or 1h 30m")); return true; }
    answerTook({actualMin: m}); return true;
  }
  if (a === "log-time") { logTimeSheet(el.dataset.id); return true; }
  if (a === "tw-del") { if (removeWork(el.dataset.id, el.dataset.e)) { const p = document.getElementById("ltPast"); if (p && state.tasks[el.dataset.id]) p.innerHTML = ltPastHtml(state.tasks[el.dataset.id]); refreshLog(el.dataset.id); } return true; }
  if (a === "acc-log") { if (logTime(el.dataset.id, Number(el.dataset.min))) refreshLog(el.dataset.id); return true; }
  if (a === "acc-log-custom") { customLog(el); return true; }
  if (a === "acc-log-add") {
    const i = document.getElementById("accLogIn"), m = ACC.parseDur(i && i.value);
    if (!(m > 0 && m <= 1440)) { if (i) { i.setAttribute("aria-invalid", "true"); i.focus(); } toast(tr("acc.badTime", "Try a time like 45m or 1h 30m")); return true; }
    const id = el.dataset.id;
    if (logTime(id, m)) { const box = el.closest(".acc-log"); if (box) { const t = state.tasks[id]; const h = document.createElement("div"); h.innerHTML = logHtml(t); box.replaceWith(h.firstElementChild); } }
    return true;
  }
  if (a === "acc-toggle") {
    state.settings = Object.assign({}, state.settings, {accuracy: Object.assign({}, state.settings.accuracy || {}, {adjust: !!el.checked})});
    saveSettings(); LEARN = null; MEMO.k = ""; scheduleRender();
    toast(el.checked ? tr("acc.onToast", "Plans will allow for your own pace") : tr("acc.offToast", "Plans will use your estimates as typed"));
    return true;
  }
  return false;
});
document.addEventListener("keydown", e => {
  if (e.key !== "Enter" || !e.target || !e.target.id) return;
  if (e.target.id === "accSay") { e.preventDefault(); sayLeft(); return; }
  if (e.target.id === "accExact") { e.preventDefault(); const b = document.querySelector('[data-act="acc-exact-save"]'); if (b) b.click(); }
  else if (e.target.id === "accLogIn") { e.preventDefault(); const b = document.querySelector('[data-act="acc-log-add"]'); if (b) b.click(); }
}, true);
hook("changed", changes => {
  if (!Array.isArray(changes)) return;
  tickScan(changes);
  const fresh = changes.filter(c => c.kind === "task" && c.after && c.after.status === "done" && c.after.doneAt && Date.now() - c.after.doneAt < 4000);
  changes.forEach(c => { if (chip && chip.kind === "took" && c.kind === "task" && c.id === chip.id && c.after && c.after.status !== "done") chipHide(); });
  if (fresh.length) {
    const t = fresh[0].after;
    // a newer finish: the question about the earlier task goes, so it never sits beside a "Completed" for another task
    if (chip && chip.kind === "took" && chip.id !== t.id) chipHide();
    maybeAskTook(t, fresh.length);
    if (fresh.length === 1 && !(chip && chip.kind === "took")) setTimeout(() => maybeLearned(state.tasks[t.id]), 0);
  }
  // one task just added by hand, of a kind there's no history on: how long do these usually take you?
  const added = changes.filter(c => c.kind === "task" && c.after && !c.before && Number(c.after.created) > 0 && Date.now() - Number(c.after.created) < 5000);
  if (added.length === 1 && changes.length === 1) setTimeout(() => maybeAskUsual(state.tasks[added[0].id]), 400);
  // more time on a task that's past most of its plan: ask how much is left
  changes.forEach(c => {
    if (c.kind !== "task" || !c.after) return;
    const fm = Number(c.after.focusMin) || 0, was = fmSeen[c.id]; fmSeen[c.id] = fm;
    if (was != null && fm > was && c.after.status !== "done") setTimeout(() => maybeAskLeft(state.tasks[c.id]), 0);
    if (chip && chip.kind === "left" && c.id === chip.id && c.after.status === "done") chipHide();
  });
});
hook("render", () => { if (typeof ui !== "undefined" && ui.tab === "board") setTimeout(() => leftScan(false), 0); });
hook("menu", () => {
  return `<div class="cap-row" data-group="study"><span style="flex:1;font-weight:600">${esc(tr("acc.setTitle", "Learn My Pace"))}<span class="sub">${esc(tr("acc.setSub2", "Adjust plans to how long your work really takes using time you track."))}</span></span><label class="anim-tog"><input type="checkbox" data-act="acc-toggle" ${on() ? "checked" : ""}> ${esc(tr("acc.on", "On"))}</label></div>`;
});
// The task sheet's hint under Hours Needed
function formHint(){
  const el = document.getElementById("accHint"), f = el && el.closest("form"); if (!el || !f) return;
  const g = n => { const x = f.querySelector(`[name="${n}"]`); return x ? x.value : ""; };
  const h = Number(g("hours")), t = {type: g("type") || "Other", courseId: g("courseId") || ""}, i = ratioInfo(t), s = explain(t);
  const sp = spreadFor(t), q = x => fmtHM(Math.max(0.25, Math.round(x * 4) / 4));
  const say = !s || !(h > 0) || MILESTONE(t.type) ? "" : `${s} ${tr("acc.hintRange", "Today's Plan counts this as about {h} ({lo} to {hi}).", {h: q(h * i.r), lo: q(h * i.r * sp.lo), hi: q(h * i.r * sp.hi)})}`;
  el.hidden = !say;
  if (el.textContent !== say) el.textContent = say;
}
{
  const d = document.getElementById("dlg");
  if (d) new MutationObserver(() => formHint()).observe(d, {childList: true, subtree: true});
  ["input", "change"].forEach(ev => document.addEventListener(ev, e => { if (e.target && e.target.closest && e.target.closest("form") && document.getElementById("accHint")) formHint(); }, true));
}
hook("boot", () => {
  allTasks().forEach(t => { tickSeen[t.id] = (t.checklist || []).filter(i => i.done).length; fmSeen[t.id] = Number(t.focusMin) || 0; });
  staleScan(); showPending();
  setInterval(staleScan, 10 * 60000);
});
// A focus session with no task
hook("focus", e => {
  if (e && e.type === "end" && e.mode === "focus" && !e.taskId && !e.courseId && e.minutes && !e.missed) pending({min: e.minutes, at: Date.now(), why: "end"});
});
const api = {showChip: chipShow, hideChip: chipHide, bust: () => { LEARN = null; MEMO.k = ""; }, maybeAskUsual, usualSamples, ACC, time: SBTIME, paceFor, paceFactor, ratioInfo, ratioFor, spreadFor, memo, capScale, wkScale, behind, startNudge, peak, extraBins, underBoost, explain, logTime, early, askState, maybeAskTook, maybeAskLeft, leftDue, leftScan, leftCheckDue, chip: () => chip, on, howHtml, logHtml, formHint, sig: () => (on() ? 1 : 0) + "|" + capScale(), global: () => memo().g};
window.__sbAcc = Object.assign({state: () => state, showChip: (c, ms) => chipShow(c, ms)}, api);
return api;
})();
var SBTIME = SBACC.time;
window.SBACC = SBACC; window.SBTIME = SBTIME;

