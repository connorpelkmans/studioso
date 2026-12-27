/* ===== module: 93-ledger.js: Planned vs Happened ===== */
/* Today's Plan gives each task a time ("Lab Report 4:00 to 5:00"), but those times are worked out again from "now" on every
   redraw, so a block that goes by leaves no trace. This keeps the trace: each block as it was planned, and what happened to it.
   - A block is written down as soon as the plan shows it. Once its start has passed it stays as planned (the plan may slide the
     task later; the record doesn't). 15 minutes after its end it has "passed".
   - What happened is read from what the app already sees, before anyone is asked: the task ticked off (school sync does that
     too), focus or logged time on it during the block, a checklist tick or more of it done, or its material opened during the
     block (likely worked on). Each of those belongs to one block only: the latest one that had started by then, up to 45
     minutes after its end. Time typed in later the same day goes to the latest blocks still unanswered.
   - What can't be read is asked once, and only when it matters: one chip a day at most ("Did you get to …?" Done / Did Some /
     Not Yet), and only when Did Some would change Do This Next, what fits today, or the task's time today (01-board.js planIf).
     Not Yet and blocks nobody answered count as slips; after two or three in a row on one task, Do This Next offers another
     way in (Just 10 Minutes, Break It Down, or the time of day blocks actually get done).
   - Blocks that passed show on the day strip where they were planned, and Wrap Up Today lists the ones still unanswered, with
     the best guess filled in (01-wrap-up.js). A reminder can ask at a block's end too (60-reminders.js, kind "checkin").
   - How much to trust silence comes from the student's own habit: someone who finishes most work without tracking any time
     has an unanswered block widen the "time left" range (01-board.js leftInfo) and count for less as a slip, instead of
     counting as not done.
   The record is kept on this device (studyboard:ledger, four weeks). Settings > Study Plan > Check-Ins turns it off.
   The pure part sits between LEDGER-START and LEDGER-END so tests/ledger.test.js can run it in Node. */
var SBLEDGER = null;
/*LEDGER-START*/
const LEDGER = (() => {
  const GRACE = 15, MIN_BLOCK = 10, ASK_MIN = 20, NOTIFY_MIN = 30, KEEP = 28, CAP = 2, STUCK = 1.75, EARLY = 5, LATE = 45;
  // outcomes: "" (not known yet), likely (its material was opened), done, worked (tracked), some (said), no (said), none (never
  // answered by the end of the day), gone (the task isn't there any more)
  const WORK = {done: 1, worked: 1, some: 1};
  const isDay = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const dn = s => { const [y, m, d] = s.split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const len = b => b.e - b.s;
  const unanswered = b => !b.o || b.o === "likely";
  const passed = (b, nowMin) => nowMin >= b.e + GRACE;
  const keyOf = b => b.h + "@" + b.s;
  const okBlock = b => !!b && typeof b.h === "string" && !!b.h && Number.isFinite(b.s) && Number.isFinite(b.e) && b.e > b.s;

  // The saved record, cleaned: {v: 1, days: {date: {b: [block]}}}, the last four weeks only
  function norm(raw, today){
    const out = {v: 1, days: {}}, src = raw && typeof raw === "object" && raw.days && typeof raw.days === "object" ? raw.days : {};
    Object.keys(src).forEach(d => {
      if (!isDay(d) || (isDay(today) && (dn(today) - dn(d) > KEEP || d > today))) return;
      const b = (src[d] && Array.isArray(src[d].b) ? src[d].b : []).filter(okBlock);
      if (b.length) out.days[d] = {b};
    });
    return out;
  }
  // Back-to-back sessions of one task (split by a short break, none of them pinned) are one block, as on the day strip
  function merge(plan){
    const out = [];
    (plan || []).filter(okBlock).slice().sort((a, b) => a.s - b.s || a.e - b.e).forEach(p => {
      const last = out.filter(x => x.h === p.h).pop();
      if (last && !last.pin && !p.pin && p.s - last.e <= GRACE && p.s >= last.s) last.e = Math.max(last.e, p.e);
      else out.push(Object.assign({}, p));
    });
    return out;
  }
  /* One look at the plan. day: {b}, plan: the blocks Today's Plan shows now [{id, h (the task), s, e, pin}],
     nowMin: minutes into the plan day. A block that is answered or has started is kept as it was; blocks not started yet are
     replaced by the plan's. A planned block that is only the slid copy of one kept (same task, overlapping it or its 15
     minutes of grace) isn't written down again. */
  function observe(day, plan, nowMin, at){
    const prev = day && Array.isArray(day.b) ? day.b : [];
    const keep = prev.filter(b => b.o || b.s <= nowMin);
    const add = merge(plan).filter(p => len(p) >= MIN_BLOCK && p.e > nowMin && !keep.some(k => k.h === p.h && k.s < p.e && k.e + (k.o && k.o !== "likely" ? 0 : GRACE) > p.s))
      .map(p => ({h: p.h, id: p.id || p.h, s: p.s, e: p.e, pin: p.pin ? 1 : 0, at: at || 0, o: ""}));
    return {b: keep.concat(add).sort((a, b) => a.s - b.s || a.e - b.e)};
  }
  /* Which of a task's blocks a moment belongs to (m: minutes into the plan day): the latest one that had started by then (give
     or take 5 minutes), if the moment is no more than 45 minutes after its end. So a session never counts for two blocks. */
  function owner(blocks, m){
    const b = (blocks || []).filter(x => x.s - EARLY <= m).sort((a, c) => c.s - a.s)[0];
    return b && m <= b.e + LATE ? b : null;
  }
  /* What happened to a block, from what the app can see. ev: {done (the task is ticked off), fm (minutes tracked that belong to
     this block), tick (a checklist tick or more of it done, in this block), touch (its material was opened in this block)}, or
     null when the task is gone. Returns the block, changed when something is known. Tracked time counts as soon as there is
     half the block of it; the rest waits for the block to pass. */
  function settle(b, ev, nowMin){
    if (b.o && b.o !== "likely") return b;
    if (!ev) return Object.assign({}, b, {o: "gone"});
    if (ev.done) return Object.assign({}, b, {o: "done", how: "mark"});
    const fm = Math.round(Number(ev.fm) || 0), over = passed(b, nowMin);
    if (fm >= Math.max(5, len(b) * 0.5) || (over && fm >= 1)) return Object.assign({}, b, {o: "worked", m: fm, how: "time"});
    if (!over) return b;
    if (ev.tick) return Object.assign({}, b, {o: "worked", m: 0, how: "tick"});
    if (ev.touch && b.o !== "likely") return Object.assign({}, b, {o: "likely"});
    return b;
  }
  /* Time typed in later the same day ("Log Time +45m" in the evening): it goes to the task's latest blocks still unanswered,
     as many as the minutes cover. Returns the day, changed. */
  function credit2(day, host, min, nowMin){
    let left = Math.round(Number(min) || 0);
    const hit = new Set((day && day.b || []).filter(b => b.h === host && unanswered(b) && passed(b, nowMin)).sort((a, b) => b.s - a.s).filter(b => { if (left <= 0) return false; left -= len(b); return true; }));
    return hit.size ? {b: day.b.map(b => hit.has(b) ? Object.assign({}, b, {o: "worked", m: Math.min(len(b), Math.round(Number(min) || 0)), how: "log"}) : b)} : day;
  }
  // The day is over: what nobody answered stays that way
  const close = day => ({b: (day && day.b || []).map(b => b.o ? b : Object.assign({}, b, {o: "none"}))});

  // A task's blocks since it was last worked on, oldest first: [{b, date, state: "no" | "none" | "likely"}]
  // (today's unanswered blocks count once they have passed)
  function since(days, host, o){
    o = o || {}; let run = [];
    Object.keys(days || {}).sort().forEach(d => ((days[d] || {}).b || []).filter(b => b.h === host).sort((a, b) => a.s - b.s).forEach(b => {
      if (WORK[b.o]) { run = []; return; }
      if (b.o === "gone") return;
      if (!b.o && d === o.today && !passed(b, o.nowMin)) return;
      run.push({b, date: d, state: b.o === "no" ? "no" : b.o === "likely" ? "likely" : "none"});
    }));
    return run;
  }
  /* Slips: planned blocks on a task that went by without it being worked on. A "Not Yet" counts 1; a block nobody answered
     counts 1 less the chance it was worked on anyway (trust). {w (weight), n (blocks), days} */
  function slips(days, host, o){
    const u = o && o.trust != null ? o.trust : 0.3, run = since(days, host, o).filter(x => x.state !== "likely");
    return {w: run.reduce((t, x) => t + (x.state === "no" ? 1 : 1 - u), 0), n: run.length, days: new Set(run.map(x => x.date)).size};
  }
  const stuck = s => !!s && s.n >= 2 && s.w >= STUCK - 1e-9;

  /* The logging habit: of the work finished in the last 90 days, the share finished with next to no time tracked.
     {n (tasks counted), u (0..1)}. High means "no time tracked" says little about whether the work was done. */
  function habit(tasks, now){
    let n = 0, un = 0;
    (tasks || []).forEach(t => {
      if (!t || t.status !== "done" || t.prepFor || t.type === "Exam" || t.type === "Quiz") return;
      const est = Number(t.hours) || 0, at = Number(t.doneAt) || 0;
      if (!(est > 0) || !(at > 0) || now - at > 90 * 864e5 || (t.created && at - t.created < 60000)) return;
      n++; if ((Number(t.focusMin) || 0) < Math.max(5, est * 60 * 0.1)) un++;
    });
    return {n, u: n ? un / n : 0};
  }
  // How likely an unanswered block was worked on anyway: the habit once there are 4 finished tasks to go on, else a cautious 0.3
  const trust = h => h && h.n >= 4 ? Math.max(0, Math.min(0.9, h.u)) : 0.3;
  /* Hours that may have been worked on a task without the app knowing: blocks whose material was opened, and, for someone
     who mostly doesn't track time, blocks nobody answered. It widens the "time left" range; it never counts as done. */
  function unseen(days, host, o){
    const h = o && o.habit, loose = h && h.n >= 4 && h.u >= 0.5 ? h.u : 0, tr = trust(h);
    return since(days, host, o).reduce((t, x) => t + len(x.b) * (x.state === "likely" ? Math.max(0.5, tr) : x.state === "none" ? loose : 0), 0) / 60;
  }
  // The hour of the day planned blocks actually get done (the busiest hour, its neighbours counting half), or null with under 3 such blocks
  function bestHour(days){
    const bins = new Array(24).fill(0); let n = 0;
    Object.keys(days || {}).forEach(d => ((days[d] || {}).b || []).forEach(b => { if (WORK[b.o]) { bins[Math.floor(b.s / 60) % 24] += Math.max(len(b), Number(b.m) || 0); n++; } }));
    if (n < 3) return null;
    let best = 0, bi = 0;
    for (let i = 0; i < 24; i++) { const s = bins[i] + (bins[(i + 23) % 24] + bins[(i + 1) % 24]) / 2; if (s > best) { best = s; bi = i; } }
    return bi;
  }
  // Blocks worth a question now: passed, unanswered, not asked before, 20 minutes or longer; the latest first
  const askable = (day, nowMin) => (day && day.b || []).filter(b => unanswered(b) && passed(b, nowMin) && len(b) >= ASK_MIN && !b.asked).sort((a, b) => b.e - a.e);
  /* The check-in reminders for a day: 5 minutes after the end of the first blocks still unanswered (30 minutes or longer),
     two a day at most; a block already answered by hand or asked about takes one of the two. o: {date, cap, ok(b)} */
  function checkins(day, o){
    o = o || {};
    const all = day && day.b || [], used = all.filter(b => b.o === "some" || b.o === "no" || b.asked || (b.o === "done" && b.how === "said")).length;
    return all.filter(b => !b.o && !b.asked && len(b) >= NOTIFY_MIN && (!o.ok || o.ok(b))).sort((a, b) => a.s - b.s).slice(0, Math.max(0, (o.cap || CAP) - used))
      .map(b => ({id: `r:k:${b.h}:${o.date}:${b.s}`, h: b.h, s: b.s, e: b.e, atMin: b.e + 5}));
  }
  const parseId = id => { const m = /^r:k:(.+):(\d{4}-\d{2}-\d{2}):(\d+)$/.exec(String(id || "")); return m ? {h: m[1], date: m[2], s: Number(m[3])} : null; };
  // Wrap Up's guess for an unanswered block: Did Some when its material was opened, else nothing
  const guess = b => b && b.o === "likely" ? "some" : "";
  // The minutes "Did Some" logs for a block: its length, in 5s, 10 minutes to 2 hours
  const credit = b => Math.max(10, Math.min(120, Math.round(len(b) / 5) * 5));
  return {GRACE, MIN_BLOCK, ASK_MIN, NOTIFY_MIN, CAP, WORK, norm, merge, observe, owner, settle, logged: credit2, close, since, slips, stuck, habit, trust, unseen, bestHour, askable, checkins, parseId, guess, credit, unanswered, passed, keyOf, len};
})();
/*LEDGER-END*/

SBLEDGER = (() => {
  const LS = "studyboard:ledger", LS_TOUCH = "studyboard:ledger:touch", LS_ASKED = "studyboard:ledger:asked";
  const X = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v && typeof v === "object" ? v : d; } catch (e) { return d; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const cut = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const cfg = () => (state.settings && state.settings.checkIns) || {};
  const on = () => !cfg().off;
  // the app tour draws an example planner: nothing of it is written down
  const demo = () => { try { return !!(tourDemo || demoDrawing); } catch (e) { return false; } };
  const atMs = (date, m) => { const d = parse(date); d.setHours(0, m, 0, 0); return d.getTime(); };

  let MEM = null, REV = 0;
  const load = () => MEM || (MEM = LEDGER.norm(read(LS, null), todayISO()));
  function save(){ REV++; write(LS, MEM); }
  // another tab or window wrote the record
  addEventListener("storage", e => { if (e.key === LS) { MEM = null; REV++; } if (e.key === LS_TOUCH) TOUCH = null; });
  const dayOf = date => load().days[date] || {b: []};
  const find = (date, k) => dayOf(date).b.find(b => LEDGER.keyOf(b) === k) || null;
  function setBlock(date, k, patch){
    const L = load(), day = L.days[date]; if (!day) return null;
    const i = day.b.findIndex(b => LEDGER.keyOf(b) === k); if (i < 0) return null;
    day.b = day.b.slice(); day.b[i] = Object.assign({}, day.b[i], patch); save();
    return day.b[i];
  }

  /* -- Signs of work the app sees without a timer: a task's material opened (its reading, its page on the school site, its
        cards, a rehearsal, notes written on it), kind "t"; a checklist tick or more of it done, kind "p". The last time of each. */
  let TOUCH = null;
  const touches = () => { if (!TOUCH) { const v = read(LS_TOUCH, {}); TOUCH = {t: v.t && typeof v.t === "object" ? v.t : {}, p: v.p && typeof v.p === "object" ? v.p : {}}; } return TOUCH; };
  function touch(id, kind){
    if (!id || !state.tasks[id] || demo()) return;
    const T = touches(), m = T[kind === "p" ? "p" : "t"], now = Date.now(); m[id] = now;
    [T.t, T.p].forEach(x => Object.keys(x).forEach(k => { if (now - x[k] > 2 * 864e5) delete x[k]; }));
    write(LS_TOUCH, T);
  }
  const TOUCH_ACTS = {"pdr-task": 1, "pr-rehearse": 1, "fc-study-plan": 1, "prep-start": 1, "prep-open-mat": 1, "ws-open": 1, "ws-stage": 1, "lms-go": 1};
  document.addEventListener("click", e => {
    const el = e.target && e.target.closest ? e.target.closest("[data-act]") : null; if (!el || !TOUCH_ACTS[el.dataset.act]) return;
    try {
      if (el.dataset.id) touch(el.dataset.id);
      else if (el.dataset.url) { const t = tasksArr().find(x => x.link && safeUrl(x.link) === el.dataset.url); if (t) touch(t.id); }
    } catch (err) {}
  }, true);

  /* -- Looking at the plan */
  const ckDone = t => (t.checklist || []).filter(i => i.done).length;
  const minOf = (date, ms) => (ms - atMs(date, 0)) / 60000;
  // Today's Plan's blocks, as the record keeps them (an exam's "Study for" block belongs to the exam)
  function blocksOf(F){
    const out = [];
    Object.keys(F.slotsBy || {}).forEach(id => {
      const x = F.info && F.info[id]; if (!x || x.fixed || x.dead) return;
      const h = planPinHost(x.t); if (!h) return;
      (F.slotsBy[id] || []).forEach(sl => { if (sl && sl.e > sl.s) out.push({id, h: h.id, s: sl.s, e: sl.e, pin: !!sl.pin}); });
    });
    return out;
  }
  // What the app can see about one block: the tracked time, the tick and the opened material that belong to it and to no other
  function evOf(b, date, day){
    const t = state.tasks[b.h]; if (!t) return null;
    const mine = day.b.filter(x => x.h === b.h), T = touches(), is = ms => !!ms && LEDGER.owner(mine, minOf(date, ms)) === b;
    const lo = atMs(date, 0) - 864e5, hi = lo + 3 * 864e5;
    const fm = workEntries(t).reduce((n, e) => n + (e.at >= lo && e.at <= hi && is(e.at) ? e.min : 0), 0);
    return {done: t.status === "done", fm, tick: is(T.p[b.h]), touch: is(T.t[b.h])};
  }
  // The record brought up to date. F: the plan in use, or nothing to only read what happened to the blocks already written down
  function observe(F){
    if (!on() || demo()) return false;
    const sd = F && F.sd ? F.sd : studyDay(), date = sd.date, L = load();
    let changed = false;
    Object.keys(L.days).forEach(d => {
      if (d >= date || !L.days[d].b.some(b => !b.o || b.o === "likely")) return;
      L.days[d] = LEDGER.close({b: L.days[d].b.map(b => LEDGER.settle(b, evOf(b, d, L.days[d]), Infinity))}); changed = true;
    });
    const day = L.days[date] || {b: []};
    let next = F && F.sd && F.slotsBy ? LEDGER.observe(day, blocksOf(F), sd.now, Date.now()) : day;
    next = {b: next.b.map(b => LEDGER.settle(b, evOf(b, date, next), sd.now))};
    if (JSON.stringify(next) !== JSON.stringify(day)) { if (next.b.length) L.days[date] = next; else delete L.days[date]; changed = true; }
    if (changed) { save(); remindSoon(); }
    return changed;
  }
  let selfLog = false;
  function typedLater(x){
    const sd = studyDay(), L = load(), day = L.days[sd.date]; if (!day || !(x.min > 0) || selfLog) return;
    if (LEDGER.owner(day.b.filter(b => b.h === x.id), minOf(sd.date, x.at))) return;
    const next = LEDGER.logged(day, x.id, x.min, sd.now);
    if (next !== day) { L.days[sd.date] = next; save(); remindSoon(); focusStale(); scheduleRender(); }
  }
  // The check-in reminders follow the record (60-reminders.js works its list out again)
  let remT = 0, remSig = "";
  function remindSoon(){
    clearTimeout(remT);
    remT = setTimeout(() => { try { const sig = JSON.stringify(checkins(Date.now())); if (sig !== remSig && window.studyboardReminders) { remSig = sig; studyboardReminders.refresh(); } } catch (e) {} }, 1500);
  }

  /* -- What the record says */
  let HAB = {k: "", v: null};
  function habit(){
    const k = String(state.updated || 0) + "|" + Object.keys(state.tasks).length;
    if (HAB.k !== k) HAB = {k, v: LEDGER.habit(allTasks(), Date.now())};
    return HAB.v;
  }
  const ctx = () => { const sd = studyDay(); return {today: sd.date, nowMin: sd.now, habit: habit(), trust: LEDGER.trust(habit())}; };
  const slipsOf = id => LEDGER.slips(load().days, id, ctx());
  // Hours that may have been worked on a task without being tracked (01-board.js leftInfo), worked out once per change
  let UNS = {k: "", m: {}};
  function unseen(t){
    if (!t || !on()) return 0;
    try {
      const k = REV + "|" + HAB.k + "|" + Math.floor(Date.now() / 3e5);
      if (UNS.k !== k) {
        const days = load().days, c = ctx(), m = {};
        new Set(Object.values(days).flatMap(d => d.b.map(b => b.h))).forEach(h => { const v = LEDGER.unseen(days, h, c); if (v > 0) m[h] = v; });
        UNS = {k, m};
      }
      return UNS.m[t.xs ? t.xs.id : t.id] || 0;
    } catch (e) { return 0; }
  }
  const rangeOf = b => availRange(b.s, b.e);
  // An exam's "Study for" block is kept under the exam (blocksOf), but it isn't the exam: Done means the studying was done
  const isStudy = b => b.id === XS_ID + b.h;
  const nameOf = (b, t) => (isStudy(b) ? "Study for " : "") + t.title;
  const timerOn = id => { try { return pomo.taskId === id && (pomo.running || pomo.left > 0); } catch (e) { return false; } };

  /* -- Does the answer matter? "Did Some" on this block against the plan as it stands (01-board.js planIf) */
  const MAT = new Map();
  function matters(b){
    const t = state.tasks[b.h]; if (!t || t.status === "done") return false;
    const k = LEDGER.keyOf(b) + "|" + (state.updated || 0) + "|" + Math.floor(Date.now() / 3e5);
    if (MAT.has(k)) return MAT.get(k);
    let v = false;
    try {
      const was = planIf(), now = planIf(b.h, addWork(clone(t), LEDGER.credit(b), "log"));
      const a0 = was.alloc[b.id] || was.alloc[b.h] || 0, a1 = now.alloc[b.id] || now.alloc[b.h] || 0;
      v = was.lead !== now.lead || was.today !== now.today || was.moved !== now.moved || (a0 >= 0.4 && a1 <= a0 * 0.5);
    } catch (e) { console.warn("check-in", e); }
    if (MAT.size > 60) MAT.clear();
    MAT.set(k, v);
    return v;
  }

  /* -- The question: one chip a day at most, and only when the answer changes the plan */
  const acc = () => (typeof SBACC !== "undefined" && SBACC ? SBACC : null);
  function showChip(date, b){
    const A = acc(); if (!A || !A.showChip) return false;
    if (!b.asked) setBlock(date, LEDGER.keyOf(b), {asked: Date.now()});
    const sd = studyDay(); write(LS_ASKED, {day: sd.date, n: 1});   // however it came up, it is today's question
    A.showChip({kind: "block", date, k: LEDGER.keyOf(b)}, 90000);
    return true;
  }
  function maybeAsk(){
    try {
      const A = acc();
      if (!on() || demo() || !A || A.chip() || document.hidden || ui.tab !== "board" || dlg.open) return false;
      const sd = studyDay(), asked = read(LS_ASKED, {});
      if (asked.day === sd.date && asked.n >= 1) return false;
      const b = LEDGER.askable(dayOf(sd.date), sd.now).filter(x => !timerOn(x.h)).find(matters);
      if (!b) return false;
      return showChip(sd.date, b);
    } catch (e) { console.warn("check-in", e); return false; }
  }
  function chipHtml(c){
    const b = find(c.date, c.k), t = b && state.tasks[b.h]; if (!b || !t) return "";
    const today = c.date === studyDay().date;
    return `<span class="acc-q">Did you get to&nbsp;<span class="acc-t">“${esc(cut(nameOf(b, t), 30))}”</span>?<span class="acc-sub">Planned ${esc(rangeOf(b))}${today ? "" : " on " + esc(fmtDate(c.date))}</span></span>`
      + `<span class="acc-opts led-opts"><button type="button" class="acc-opt" data-act="led-ans" data-v="done">Done</button><button type="button" class="acc-opt" data-act="led-ans" data-v="some"><span class="acc-l">Did Some</span><span class="acc-tm">${esc(fmtMins(LEDGER.credit(b)))}</span></button><button type="button" class="acc-opt" data-act="led-ans" data-v="no">Not Yet</button></span>`
      + `<button type="button" class="acc-x" data-act="acc-dismiss" aria-label="Dismiss">${X}</button>`;
  }
  /* An answer. Done ticks the task off (the usual way, with its Undo); Did Some logs the block's length as time worked (so the
     plan's time left goes down the usual way, with Undo); Not Yet changes nothing and counts as a slip. */
  function answer(date, k, v, o){
    const b = find(date, k); if (!b) return false;
    const t = state.tasks[b.h], A = acc();
    if (A && A.chip() && A.chip().kind === "block") A.hideChip();
    if (!t) { setBlock(date, k, {o: "gone"}); return false; }
    if (v === "done" && !isStudy(b)) {
      setBlock(date, k, {o: "done", how: "said"});
      if (t.status !== "done") toggleTask(t.id, document.body);
    } else if (v === "some" || v === "done") {
      const m = LEDGER.credit(b);
      setBlock(date, k, v === "done" ? {o: "done", how: "said", m} : {o: "some", m});
      if (A) { selfLog = true; try { A.logTime(t.id, m, "log", `Logged ${fmtMins(m)} on ${cut(nameOf(b, t), 28)}, planned ${rangeOf(b)}`, Math.min(Date.now(), atMs(date, b.e)), date); } finally { selfLog = false; } }
    } else if (v === "no") {
      setBlock(date, k, {o: "no"});
      if (!(o && o.quiet)) toast(LEDGER.stuck(slipsOf(t.id)) ? `Okay. ${cut(t.title, 28)} keeps slipping, so Do This Next has another way to start it.` : `Okay. ${cut(t.title, 28)} stays in your plan.`);
    } else return false;
    remindSoon(); focusStale(); scheduleRender();
    return true;
  }
  // Ask about one block now (a tap on a passed block on the strip, or a check-in reminder): not held back by the once-a-day limit
  // (polite: a reminder that comes while a sheet is open waits; the chip never closes what you're doing)
  function ask(date, k, polite){
    const b = find(date, k); if (!b || !LEDGER.unanswered(b) || !state.tasks[b.h] || state.tasks[b.h].status === "done") return false;
    const A = acc(); if (polite && A && A.chip()) return false;   // never over another question
    try { if (dlg.open) { if (polite) return false; dlg.close(); } } catch (e) {}
    return showChip(date, b);
  }

  /* -- Passed blocks on the day strip (01-board.js dayTimelineHtml) */
  const LABEL = {done: "Done", some: "Did some", no: "Not done", none: "Not answered", likely: "Did you get to it?", "": "Did you get to it?"};
  function pastBlocks(sd){
    if (!on() || demo() || !sd) return [];
    return dayOf(sd.date).b.filter(b => b.e <= sd.now && b.o !== "gone" && state.tasks[b.h]).map(b => ({k: "pb", s: b.s, e: b.e, t: state.tasks[b.h], b}));
  }
  function pastCard(x, o){
    const b = x.b, t = x.t, open = LEDGER.unanswered(b) && t.status !== "done" && sdPassed(b);
    const label = b.o === "worked" ? (b.m > 0 ? `${fmtMins(b.m)} tracked` : "Worked on") : !b.o && !sdPassed(b) ? "Just ended" : LABEL[b.o || ""];
    const attrs = open ? `data-act="led-ask" data-day="${esc(o.date)}" data-k="${esc(LEDGER.keyOf(b))}"` : gtOpenAttrs(t);
    return `<button type="button" class="dtl-c past pb pb-${LEDGER.WORK[b.o] ? "yes" : b.o === "no" || b.o === "none" ? "no" : "ask"}" ${attrs} data-s="${b.s}" data-e="${b.e}" style="--c:${esc(colorOf(t.courseId))};--cb:${esc(courseSolid(colorOf(t.courseId)))};--m:${b.e - b.s}"${o.at} aria-label="${esc(nameOf(b, t))}, planned ${esc(o.when)}: ${esc(label)}"><span class="dtl-t">${dtlWhen(o.when)}</span><b class="dtl-n">${esc(nameOf(b, t))}</b><span class="dtl-m"><span class="pb-st">${esc(label)}</span></span></button>`;
  }
  const sdPassed = b => LEDGER.passed(b, studyDay().now);

  /* -- A task that keeps slipping: another way in, on Do This Next (01-next-up.js) */
  function peakHour(){
    const h = LEDGER.bestHour(load().days); if (h != null) return h;
    try { const A = acc(), p = A && A.peak ? A.peak(Date.now()) : null; return p ? p.start : null; } catch (e) { return null; }
  }
  // Where "Move to …" would put the task's block: the hour blocks get done, today when it's still ahead and fits, else tomorrow
  function moveOffer(id){
    try {
      const h = peakHour(), F = FOCUS || computeFocus(), sl = ((F.slotsBy || {})[id] || []).filter(s => s.e > F.sd.now)[0];
      if (h == null || !sl || !F.info[id] || !planPinHost(F.info[id].t)) return null;
      const want = h * 60 + (h * 60 < F.sd.start ? 1440 : 0), n = sl.e - sl.s;
      if (Math.abs(sl.s - want) < 90) return null;
      if (want >= F.sd.now + 30 && want + n <= F.sd.end) {
        const c = PLAN_MOVE.ctx(id), w = AVAIL.snap(want, n, c.fixed, c.lo, c.hi);
        if (w && Math.abs(w.s - want) <= 60) return {day: "today", s0: sl.s, e0: sl.e, s: w.s, e: w.e, label: `Move to ${availMin(w.s)}`};
      }
      return {day: "tomorrow", s0: sl.s, e0: sl.e, s: want % 1440, len: n, label: `Tomorrow at ${availMin(want % 1440)}`};
    } catch (e) { return null; }
  }
  function stuckHtml(t){
    try {
      if (!on() || !t || t.gt || t.status === "done") return "";
      const host = t.xs ? t.xs.id : t.id, s = slipsOf(host);
      if (!LEDGER.stuck(s) || timerOn(host)) return "";
      // Break It Down's own button (97-breakdown.js decides when a task is big enough to offer it)
      const big = !t.xs && window.SBBREAK && SBBREAK.rowBtn ? SBBREAK.rowBtn(t).replace('class="bd-row-btn"', 'class="btn small"') : "", mv = moveOffer(t.id);
      return `<span class="nu-stuck" role="note"><span class="ns-t">Planned ${s.n} times and not started yet. A small start counts.</span><span class="ns-acts">`
        + `<button type="button" class="btn small" data-act="pomo-task" data-id="${esc(host)}"${t.xs ? ' data-study="1"' : ""} data-mins="10">Just 10 Minutes</button>`
        + big
        + (mv ? `<button type="button" class="btn small" data-act="led-move" data-id="${esc(t.id)}">${esc(mv.label)}</button>` : "") + `</span></span>`;
    } catch (e) { console.warn("check-in", e); return ""; }
  }
  function move(id){
    const mv = moveOffer(id); if (!mv) return;
    const title = PLAN_MOVE.titleOf(id);
    if (mv.day === "today") PLAN_MOVE.moveTo(id, mv.s0, mv.e0, mv.s, mv.e, `Moved ${title} to ${availRange(mv.s, mv.e)}`);
    else PLAN_MOVE.tomorrow(id, mv.len, mv.s);
  }

  /* -- Wrap Up Today (01-wrap-up.js): today's unanswered blocks, one row per task, with the best guess */
  function wrapRows(date){
    if (!on()) return [];
    const sd = studyDay(), by = new Map();
    dayOf(date).b.forEach(b => {
      const t = state.tasks[b.h];
      if (!t || t.status === "done" || !LEDGER.unanswered(b) || (date === sd.date && !sd.past && b.e > sd.now) || timerOn(b.h)) return;
      const xs = isStudy(b), rk = xs ? b.id : b.h, r = by.get(rk) || {h: b.h, xs, title: nameOf(b, t), courseId: t.courseId || "", keys: [], ranges: [], min: 0, v: ""};
      r.keys.push(LEDGER.keyOf(b)); r.ranges.push(rangeOf(b)); r.min += LEDGER.credit(b); if (LEDGER.guess(b)) r.v = "some";
      by.set(rk, r);
    });
    return [...by.values()].map(r => Object.assign(r, {min: Math.min(180, r.min)}));
  }
  // The answers go into the record; returns what puts it back (Wrap Up's one Undo)
  function wrapCommit(date, rows){
    const L = load(), before = L.days[date] ? {b: L.days[date].b.slice()} : null;
    selfLog = true; setTimeout(() => { selfLog = false; }, 0);   // the time Wrap Up logs is these answers, not news
    rows.forEach(r => { if (!r.v) return; r.keys.forEach((k, i) => setBlock(date, k, r.v === "done" ? {o: "done", how: "said"} : r.v === "some" ? {o: "some", m: i ? 0 : r.min} : {o: "no"})); });
    remindSoon();
    return () => { const M = load(); if (before) M.days[date] = before; else delete M.days[date]; save(); remindSoon(); };
  }

  /* -- Check-in reminders (60-reminders.js): "Did you get to …?" five minutes after a planned block ends */
  function checkins(now){
    if (!on() || demo()) return [];
    const sd = studyDay(new Date(now)), date = sd.date;
    return LEDGER.checkins(dayOf(date), {date, ok: b => { const t = state.tasks[b.h]; return !!t && t.status !== "done" && t.remind !== "off" && !timerOn(b.h); }}).map(c => {
      const t = state.tasks[c.h], b = find(date, c.h + "@" + c.s) || c;
      return {id: c.id, at: atMs(date, c.atMin), title: `Did you get to ${cut(nameOf(b, t), 60)}?`, body: `Planned ${availRange(c.s, c.e)}. Tap to say how it went.`, taskId: c.h, kind: "checkin"};
    });
  }
  const isCheckin = rid => !!LEDGER.parseId(rid);
  const blockOfRid = rid => { const p = LEDGER.parseId(rid); return p ? {date: p.date, k: p.h + "@" + p.s, b: find(p.date, p.h + "@" + p.s)} : null; };
  // Is this reminder still worth showing? (not once the block is answered, the task done or the timer on it)
  function live(rid){ const r = blockOfRid(rid); return !!(r && r.b && LEDGER.unanswered(r.b) && state.tasks[r.b.h] && state.tasks[r.b.h].status !== "done" && !timerOn(r.b.h)); }
  function askRid(rid, polite){ const r = blockOfRid(rid); return !!(r && r.b && ask(r.date, r.k, polite)); }
  function answerRid(rid, v){ const r = blockOfRid(rid); observe(null); return !!(r && r.b && LEDGER.unanswered(r.b) && answer(r.date, r.k, v)); }
  // A check-in went out as a notification: it has been asked (so the chip doesn't ask again today)
  function sentRid(rid){ const r = blockOfRid(rid); if (r && r.b && !r.b.asked) setBlock(r.date, r.k, {asked: Date.now()}); }

  /* -- Wiring */
  hook("render", () => { try { if (ui.tab === "board" && FOCUS && FOCUS.sd && !demo()) { observe(FOCUS); setTimeout(maybeAsk, 0); } } catch (e) { console.warn("check-in", e); } });
  hook("changed", (changes, inverse) => {
    if (!Array.isArray(changes) || !on()) return;
    const late = [];
    changes.forEach((c, i) => {
      const before = inverse && inverse[i] && inverse[i].id === c.id ? inverse[i].after : null;   // the item as it was
      if (c.kind !== "task" || !before || !c.after || c.after.status === "done") return;
      // notes written on it, or set to In Progress: its material was open
      if ((c.after.notes || "") !== (before.notes || "") || (c.after.status === "doing" && before.status !== "doing")) touch(c.id);
      if (ckDone(c.after) > ckDone(before) || (Number(c.after.pct) || 0) > (Number(before.pct) || 0)) touch(c.id, "p");
      // time typed in (not a timer's): when it belongs to no block by its time, it's about earlier today
      const a = c.after.workLog, n0 = Array.isArray(before.workLog) ? before.workLog.length : 0, e = Array.isArray(a) && a.length > n0 ? a[a.length - 1] : null;
      if (e && e.k === "log" && !selfLog) late.push({id: c.id, min: Number(e.m) || 0, at: Number(e.at) || 0});
    });
    if (changes.some(c => c.kind === "task")) setTimeout(() => { try { observe(null); late.forEach(typedLater); } catch (e) {} }, 0);
  });
  hook("boot", () => {
    setInterval(() => { try { if (document.hidden || demo()) return; observe(ui.tab === "board" || new Date().getMinutes() % 5 === 0 ? computeFocus() : null); maybeAsk(); } catch (e) { console.warn("check-in", e); } }, 60000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(() => { try { observe(ui.tab === "board" ? computeFocus() : null); maybeAsk(); } catch (e) {} }, 400); });
  });
  hook("menu", () => `<div class="cap-row sb-wide" data-group="study" data-us-key="led-toggle"><span style="flex:1;font-weight:600;min-width:12rem">Check-Ins<span class="sub">Keeps what was planned next to what happened. Passed blocks stay on the day strip, and one quick question a day at most asks about a block only when your answer would change the plan.</span></span><label class="anim-tog"><input type="checkbox" data-act="led-toggle" ${on() ? "checked" : ""}> On</label></div>`);
  hook("act", (act, el) => {
    switch (act) {
      case "led-ans": { const A = acc(), c = A && A.chip(); if (c && c.kind === "block") answer(c.date, c.k, el.dataset.v); return true; }
      case "led-ask": ask(el.dataset.day, el.dataset.k); return true;
      case "led-move": move(el.dataset.id); return true;
      case "led-toggle": {
        const v = !!el.checked, set = x => { state.settings = Object.assign({}, state.settings, {checkIns: x ? {} : {off: true}}); saveSettings(); focusStale(); scheduleRender(); remindSoon(); };
        set(v);
        toast(v ? "Check-Ins are on" : "Check-Ins are off", () => { set(!v); const i = document.querySelector('[data-act="led-toggle"]'); if (i) i.checked = !v; });
        return true;
      }
    }
    return false;
  });
  const api = {on, observe, unseen, pastBlocks, pastCard, stuckHtml, chipHtml, ask, answer, maybeAsk, wrapRows, wrapCommit, checkins, isCheckin, live, askRid, answerRid, sentRid, touch, slipsOf, habit};
  if (window.__SB_TEST) window.__sbLedger = Object.assign({core: LEDGER, load, matters, reset: () => { MEM = null; REV++; TOUCH = null; }, left: id => leftInfo(state.tasks[id])}, api);
  return api;
})();
window.SBLEDGER = SBLEDGER;
