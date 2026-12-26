/* ===== module: 99-autopilot.js ===== */
/* Autopilot (Pro): once a day, on the first open of the day, the fixes the free planner offers one tap at a time are made for you,
   then Today's Plan says so once ("Autopilot moved 3 things last night. See What Changed · Undo"):
   - missed Exam Prep sessions are re-spread over the days left (the same plan as Catch Up), and prep is re-planned when an exam moved
   - a passed step of a broken-down assignment goes to the next free day before the assignment is due
   - an overdue Study task of your own goes to your next free day
   Only things the app or you scheduled softly move. A real due date (assignments, exams, quizzes), anything from school sync or a
   calendar feed, classes and events never move. What can't fit before its deadline stays where it is and is named instead.
   Day Off (free): a day with no study time. Today's Plan plans nothing that day and the Gentle Streak counts it as a rest day.
   With Autopilot on, what was planned that day moves to other free days right away.
   Settings > Study: Autopilot On (default), Ask Me First (the same line, as a proposal), Off. Runs are marked in synced settings
   (settings.autopilot.run = {day, id}) before anything moves, and wait for the account's settings to arrive, so a second device
   that opens the same day sees the mark and doesn't run again. Undo uses the exact earlier copies, kept on the device that ran it. */
var SBAUTOPILOT = null;
/*AUTOPILOT-START*/
// The pure part: no DOM and no app state (tests/autopilot.test.js extracts this block)
const AUTOPILOT = (() => {
  const dn = s => { const [y, m, d] = String(s).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const fromDn = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const add = (s, n) => fromDn(dn(s) + n);
  const diff = (a, b) => dn(b) - dn(a);
  const isDate = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && fromDn(dn(s)) === s;
  const HORIZON = 14, NEED = 2;
  const open = t => !!t && t.status !== "done";
  const isMs = t => t.type === "Exam" || t.type === "Quiz";
  // From school sync, a calendar feed or a group: its dates belong to someone else
  const synced = t => !!(t.bs || t.cv || t.bb || t.md || t.sg || t.gc || t.synced || t.icsUid || t.src || t.gt);
  const hrs = t => Number(t.hours) > 0 ? Math.min(12, Number(t.hours)) : 1;
  // What may move: prep sessions (by re-planning that exam's prep), steps of a broken-down assignment, your own Study tasks
  const kindOf = t => !open(t) || !isDate(t.due) || synced(t) ? "" : t.prepFor ? (t.type === "Study" ? "prep" : "") : t.breakdownOf ? "step" : t.type === "Study" ? "study" : "";
  const q = s => "“" + String(s || "Untitled").slice(0, 60) + "”";
  const byDue = (a, b) => (a.due < b.due ? -1 : a.due > b.due ? 1 : 0) || (parseInt(a.step, 10) || 0) - (parseInt(b.step, 10) || 0) || String(a.id).localeCompare(String(b.id));
  const forward = (lo, hi) => { const r = []; for (let d = lo, i = 0; d <= hi && i < 120; d = add(d, 1), i++) r.push(d); return r; };
  // inp: {today, tasks, off: {date: 1}, cap: {date: free study hours; today's is what is left of today}, dh (hours on a day
  //   missing from cap), horizon, left(task) -> hours of work left on a real task (else its hours less its progress),
  //   only (a date: just what is planned that day, for Take a Day Off),
  //   replanExam(exam, why) -> {ok, changes: [{kind:"task", id, after}]} | {ok:false}: the app's own Catch Up plan. Autopilot never
  //   applies it: it only counts the sessions that plan would hold, and when that is more than the plan has now, asks (asked)}
  // out: {changes (one batch), moves: [{id, title, from, to, kind, why, g, gt, gk, h, sk, topic, tight (1: no day had room once
  //   real work is counted, so it went to the least full one)}], short: [{id, title, kind, text, g}],
  //   exams: [{id, why, missed}], asked: [{id, title, add, have, why}],
  //   groups: [{id, title, kind, n, missed, fits, until, perDay (minutes), days: [{d, b, a}] (soft minutes planned that day before → after this plan's moves)}]}
  // Autopilot only moves: a session that needs it (missed, on a day off, on or after a moved exam date) goes to the nearest day
  // with room, later first. Nothing else in a plan moves, nothing is added, and a session only goes earlier when no later day
  // before its deadline has room (its reason says so).
  function plan(inp){
    inp = inp || {};
    const today = inp.today, off = inp.off || {}, cap = inp.cap || {}, dh = inp.dh != null ? Math.max(0, Number(inp.dh) || 0) : 3;
    const horizon = inp.horizon || HORIZON, only = isDate(inp.only) ? inp.only : "";
    const out = {changes: [], moves: [], short: [], exams: [], asked: [], groups: []};
    if (!isDate(today)) return out;
    const T = {}; (inp.tasks || []).forEach(t => { if (t && t.id) T[t.id] = t; });
    const orig = Object.values(T);
    const isOff = d => !!off[d];
    const touched = d => only ? d === only : d < today || isOff(d);

    // Room left on each day: free study hours less the soft work already on it
    const used = {};
    const use = (t, sign) => { if (kindOf(t) && t.due >= today) used[t.due] = (used[t.due] || 0) + sign * hrs(t); };
    Object.values(T).forEach(t => use(t, 1));
    const used0 = Object.assign({}, used);
    const capOf = d => isOff(d) ? 0 : cap[d] != null ? Math.max(0, Number(cap[d]) || 0) : dh;
    // Real work (assignments and the like) takes its time first, so a moved step or study task doesn't push it out of a day.
    // It is counted as late as it can be left: on the day it's due, and what doesn't fit there on the days just before, back to
    // today (so 5 hours due tomorrow take today's time too). Overdue work counts today.
    const last0 = add(today, horizon), parents = new Set(orig.map(t => t.breakdownOf).filter(Boolean)), dueH = {}, firm = {};
    const left = t => { if (inp.left) { let v = NaN; try { v = Number(inp.left(t)); } catch (e) {} if (v >= 0) return v; } return hrs(t) * (1 - Math.min(100, Math.max(0, Number(t.pct) || 0)) / 100); };
    orig.filter(t => open(t) && isDate(t.due) && t.due <= last0 && !kindOf(t) && !isMs(t) && !t.breakdownParent && !parents.has(t.id))
      .forEach(t => { const d = t.due < today ? today : t.due; dueH[d] = (dueH[d] || 0) + left(t); });
    for (let d = last0, carry = 0; d >= today; d = add(d, -1)) { const need = (dueH[d] || 0) + carry; firm[d] = d === today ? need : Math.min(need, Math.max(0, capOf(d) - (used0[d] || 0))); carry = need - firm[d]; }
    // What doesn't fit in today either runs over into the next days, so they aren't as free as they look
    let over = Math.max(0, (firm[today] || 0) - Math.max(0, capOf(today) - (used0[today] || 0)));
    for (let d = add(today, 1); d <= last0 && over > 1e-9; d = add(d, 1)) { const k = Math.min(over, Math.max(0, capOf(d) - (used0[d] || 0) - (firm[d] || 0))); firm[d] = (firm[d] || 0) + k; over -= k; }
    const roomOf = f => d => capOf(d) - (used[d] || 0) - (f ? firm[d] || 0 : 0);
    const fitsIn = (room, h) => d => d >= today && !isOff(d) && room(d) >= Math.max(0.25, Math.min(h, NEED)) - 1e-9;
    const lightest = (list, room) => list.slice().sort((a, b) => room(b) - room(a) || (a < b ? -1 : 1))[0];
    // The first day it fits, or else the lightest day with at least half an hour free. When real work leaves no such day before
    // its deadline, the least full day of those it would otherwise fit on (TIGHT: said, rather than called a fit).
    let TIGHT = 0;
    const pick = (cands, h) => {
      const a = roomOf(true), b = roomOf(false); TIGHT = 0;
      const d = cands.find(fitsIn(a, h)) || lightest(cands.filter(fitsIn(a, 0.5)), a); if (d) return d;
      TIGHT = 1; return lightest(cands.filter(fitsIn(b, h)), a) || lightest(cands.filter(fitsIn(b, 0.5)), a);
    };
    const place = (t, d, kind, why, grp) => {
      const a = Object.assign({}, t, {due: d});
      if (kind === "step" || kind === "prep" || (a.start && a.start > d)) a.start = d;
      if (a.slot) a.slot = "";
      // a missed session keeps the day it was first planned for: the exam forecast's pace still counts the miss
      if (kind === "prep" && t.due < today && !a.planDue) a.planDue = t.due;
      use(t, -1); use(a, 1); T[t.id] = a;
      out.changes.push({kind: "task", id: t.id, after: a});
      out.moves.push(Object.assign({id: t.id, title: t.title, from: t.due, to: d, kind, why, h: hrs(t)}, grp, kind === "prep" ? {sk: t.kind || "", topic: t.topic || ""} : {}, TIGHT ? {tight: 1} : {}));
    };
    // Later days first (to `hi`), then earlier ones back to today: a session only goes earlier when nothing later has room
    const laterFirst = (c, hi, lo) => { lo = lo && lo > today ? lo : today; const r = forward(c < lo ? lo : add(c, 1), hi); for (let d = add(c > hi ? add(hi, 1) : c, -1), i = 0; d >= lo && i < 120; d = add(d, -1), i++) r.push(d); return r; };
    const offWhy = (from, to, what) => to > from ? "Your day off" : `Your day off. No later day before ${what} had room, so it moved earlier`;

    // 1. Exam prep: only the sessions that need it move
    orig.filter(ex => isMs(ex) && open(ex) && isDate(ex.due) && ex.due > today).sort(byDue).forEach(ex => {
      const ss = Object.values(T).filter(t => t.prepFor === ex.id && kindOf(t) === "prep").sort(byDue);
      if (!ss.length) return;
      const last = add(ex.due, -1), grp = {g: ex.id, gt: ex.title, gk: "exam"};
      const missed = ss.filter(s => s.due < today), late = ss.filter(s => s.due > last), offS = ss.filter(s => s.due >= today && s.due <= last && isOff(s.due));
      const moved = !only && !!(ex.prep && isDate(ex.prep.examDue) && ex.prep.examDue !== ex.due);
      const go = only ? ss.filter(s => s.due === only) : missed.concat(offS, late);
      if (!go.length && !moved) return;
      const why = moved ? "moved" : missed.length && !only ? "missed" : "dayoff";
      let stuck = 0;
      go.forEach(s => {
        const d = pick(laterFirst(s.due, last), hrs(s));
        if (!d) { stuck++; return; }
        const w = s.due > last ? "The exam is earlier now, so this moved to a free day before it"
          : s.due < today ? "Missed, moved to a free day before the exam"
          : offWhy(s.due, d, "the exam");
        place(s, d, "prep", w, grp);
      });
      if (stuck) out.short.push({id: ex.id, title: ex.title, kind: "prep", g: ex.id, text: `There's no free time left before the exam, so ${stuck === 1 ? "one session stays where it is" : stuck + " sessions stay where they are"}.`});
      // the plan now matches the exam's date, so it stops asking to re-plan
      if (moved && !stuck) { const a = Object.assign({}, T[ex.id], {prep: Object.assign({}, ex.prep, {examDue: ex.due})}); T[ex.id] = a; out.changes.push({kind: "task", id: ex.id, after: a}); }
      // A plan that would need more sessions to fit everything is a question, never a change
      if (!only && inp.replanExam) {
        let r = null; try { r = inp.replanExam(ex, why); } catch (e) { r = null; }
        const have = ss.length, size = r && r.ok ? (r.changes || []).filter(c => c && c.after && c.after.prepFor === ex.id && c.after.status !== "done").length : 0;
        if (size > have) out.asked.push({id: ex.id, title: ex.title, add: size - have, have, why});
      }
      out.exams.push({id: ex.id, why, missed: missed.length});
    });

    // 2. Steps of a broken-down assignment: in order, between the step before and the next one, and before the due date
    const groups = {};
    Object.values(T).filter(t => kindOf(t) === "step").forEach(k => { (groups[k.breakdownOf] = groups[k.breakdownOf] || []).push(k); });
    Object.keys(groups).sort().forEach(pid => {
      const list = groups[pid].sort(byDue), p = T[pid];
      const tg = list.filter(k => touched(k.due));
      if (!tg.length || !p || !open(p) || !isDate(p.due)) return;
      if (p.due < today) { out.short.push({id: p.id, title: p.title, kind: "step", g: pid, text: `${q(p.title)} was due before today, so its ${tg.length === 1 ? "step stays" : tg.length + " steps stay"} where ${tg.length === 1 ? "it is" : "they are"}.`}); return; }
      const lastOk = p.due > today ? add(p.due, -1) : p.due;
      tg.forEach(k0 => {
        const i = list.findIndex(x => x.id === k0.id), k = T[k0.id];
        const prev = i > 0 ? T[list[i - 1].id].due : today, lo = prev > today ? prev : today;
        const next = list.slice(i + 1).map(x => T[x.id]).find(x => !touched(x.due));
        const hi = next && next.due < lastOk ? next.due : lastOk;
        // (a step moved off a day off lands before the next step's day, not on it)
        const hiOff = next && next.due <= hi && add(next.due, -1) >= lo ? add(next.due, -1) : hi;
        const d = pick(k.due >= today ? laterFirst(k.due, hiOff, lo) : forward(lo, hi), hrs(k));
        if (!d) { out.short.push({id: k.id, title: k.title, kind: "step", g: pid, text: `There's no free time left before ${q(p.title)} is due, so this step stays where it is. A shorter version, or more study time, would help.`}); return; }
        place(k, d, "step", k.due < today ? `Missed step, moved to free time before ${q(p.title)} is due` : offWhy(k.due, d, next ? "the next step" : `${q(p.title)} is due`), {g: pid, gt: p.title, gk: "step"});
        list[i] = T[k.id];
      });
    });

    // 3. Your own Study tasks: the next free day
    Object.values(T).filter(t => kindOf(t) === "study" && touched(t.due)).sort(byDue).forEach(t => {
      const cands = t.due >= today ? laterFirst(t.due, add(t.due, horizon)) : forward(today, add(today, horizon - 1));
      const d = pick(cands, hrs(t));
      if (!d) { out.short.push({id: t.id, title: t.title, kind: "study", g: "own", text: `There's no free time in the next ${horizon} days, so it stays where it is.`}); return; }
      place(t, d, "study", t.due < today ? "Missed, moved to your next free time" : offWhy(t.due, d, "the next two weeks"), {g: "own", gt: "Your own study tasks", gk: "study"});
    });

    // One summary per exam or assignment: what moved, the minutes planned on the days it touched (before → after), and
    // for an exam, about how much a day its plan holds until the day before it
    const G = {};
    out.moves.forEach(m => { const g = G[m.g] || (G[m.g] = {id: m.g, title: m.gt, kind: m.gk, n: 0, missed: 0, fits: true, until: "", perDay: 0, dd: new Set(), dh: {}}); g.n++; if (m.tight) g.tight = 1; if (m.from && m.from < today) g.missed++; [m.from, m.to].forEach((d, i) => { if (isDate(d) && d >= today) { g.dd.add(d); g.dh[d] = (g.dh[d] || 0) + (i ? 1 : -1) * (Number(m.h) || 0); } }); });
    out.short.forEach(s => { if (G[s.g]) G[s.g].fits = false; });
    Object.values(G).forEach(g => {
      // this plan's own change on each day, on top of what that day held before Autopilot ran
      g.days = [...g.dd].sort().slice(0, 7).map(d => ({d, b: Math.round((used0[d] || 0) * 60), a: Math.max(0, Math.round(((used0[d] || 0) + (g.dh[d] || 0)) * 60))}));
      delete g.dd; delete g.dh;
      const ex = g.kind === "exam" ? T[g.id] : g.kind === "step" ? T[g.id] : null;
      if (ex && isDate(ex.due) && ex.due > today) {
        g.until = add(ex.due, -1);
        if (g.kind === "exam") {
          const mins = Object.values(T).filter(t => t.prepFor === ex.id && open(t) && isDate(t.due) && t.due >= today && t.due <= g.until).reduce((a, t) => a + hrs(t) * 60, 0);
          const days = forward(today, g.until).filter(d => !isOff(d)).length;
          g.perDay = days ? Math.round(mins / days) : 0;
        }
      }
      out.groups.push(g);
    });
    return out;
  }
  return {plan, kindOf, synced, add, diff, isDate, HORIZON};
})();
/*AUTOPILOT-END*/

(() => {
  const AP = AUTOPILOT;
  const LS_UNDO = "studyboard:autopilot:undo";
  const locked = () => !!(window.SBPRO && SBPRO.locked());
  const cfg = () => { const v = state.settings && state.settings.autopilot; return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };
  const mode = () => ({on: 1, ask: 1, off: 1})[cfg().mode] ? cfg().mode : "on";
  const setCfg = patch => { state.settings = Object.assign({}, state.settings, {autopilot: Object.assign({}, cfg(), patch)}); saveSettings(); };
  const offMap = () => { const v = state.settings && state.settings.daysOff; return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };
  const runRec = () => { const r = cfg().run; return r && typeof r === "object" && AP.isDate(r.day) ? r : null; };
  const lsGet = () => { try { const v = JSON.parse(localStorage.getItem(LS_UNDO) || "null"); return v && typeof v === "object" ? v : null; } catch (e) { return null; } };
  const lsSet = v => { try { if (v) localStorage.setItem(LS_UNDO, JSON.stringify(v)); else localStorage.removeItem(LS_UNDO); } catch (e) {} };
  const things = n => `${n} thing${n === 1 ? "" : "s"}`;
  // Autopilot is doing the Catch Up work itself, so the Today cards for it stay out of the way
  const handles = () => !locked() && mode() === "on";

  // What's left of today: Time Today, and no more than the free time from now to the end of the study day (at 10:30 pm that is half
  // an hour, not a full day)
  function todayLeft(){
    try {
      const av = availToday(), sd = av.sd; if (sd.date !== todayISO()) return Infinity;
      return Math.max(0, Math.min(todayHours(), (sd.night ? sd.end - sd.start : sd.left) / 60, av.res && isNum(av.res.total) ? av.res.total / 60 : Infinity));
    } catch (e) { return Infinity; }
  }
  // Free study hours per day, as Today's Plan counts them (availability, or daily hours less long class days); none on a day off
  function capMap(from, to){
    const out = {}, dh = dailyHours(); let AD = null, B = {m: {}};
    try { if (availActive()) AD = availDays(from, to); } catch (e) {}
    const keep = BUSY_CACHE; try { B = busyDays(from, to); } catch (e) {} finally { BUSY_CACHE = keep; }
    for (let d = from, i = 0; d <= to && i < 60; d = addDays(d, 1), i++) out[d] = dayIsOff(d) ? 0 : Math.min(dh * busyFactor(B.m[d] || 0), AD && AD[d] != null ? AD[d] : Infinity);
    const today = todayISO(); if (out[today]) out[today] = Math.min(out[today], todayLeft());
    return out;
  }
  // Past due with no late work taken (or the late window over): it gets no time in Today's Plan, so none is kept for it here
  const closed = t => { try { if (dueDate(t).getTime() > Date.now()) return false; const lu = lateUntilOf(t); return lateOf(t) === "none" || !!(lu && lu < nowStamp()); } catch (e) { return false; } };
  function compute(only){
    const today = todayISO(), off = {};
    Object.keys(offMap()).forEach(d => { if (d >= today && offMap()[d]) off[d] = 1; });
    return AP.plan({today, tasks: tasksArr(), off, cap: capMap(today, addDays(today, AP.HORIZON + 21)), dh: dailyHours(), only, left: t => closed(t) ? 0 : remainingOf(t),
      replanExam: ex => {
        const r = window.SBPREP && SBPREP.replanChanges ? SBPREP.replanChanges(ex.id) : null;
        if (!r) return {ok: false};
        const o = r.out || {};
        if (o.err || !r.changes.length) return {ok: false, warn: (o.warnings && o.warnings[0]) || ""};
        // Honest about a squeeze: the planner's own crash-plan and dropped-topic words
        return {ok: true, changes: r.changes, notes: (o.warnings || []).filter(w => /^Not enough time|crash plan/.test(w))};
      }});
  }
  // The fields that say whether an item was changed since Autopilot moved it
  const sig = t => t ? JSON.stringify(["due", "start", "status", "slot", "hours", "title", "prepFor", "breakdownOf", "type"].map(k => t[k] == null ? "" : t[k])) : "null";
  function apply(res){
    const before = [], seen = new Set();
    res.changes.forEach(c => { if (seen.has(c.id)) return; seen.add(c.id); before.push({kind: "task", id: c.id, after: clone(state.tasks[c.id] || null)}); });
    applyChanges(res.changes, "");
    const post = {}; before.forEach(b => { post[b.id] = sig(state.tasks[b.id]); });
    return {before, post};
  }
  const slim = m => ({id: m.id, k: m.kind || "", title: String(m.title || "Untitled").slice(0, 90), from: m.from || "", to: m.to || "", why: String(m.why || "").slice(0, 120), g: m.g || "", sk: m.sk || "", tp: String(m.topic || "").slice(0, 80), h: Number(m.h) || 0, tight: m.tight ? 1 : 0});
  const slimS = s => ({title: String(s.title || "Untitled").slice(0, 90), text: String(s.text || "").slice(0, 200), g: s.g || ""});
  const slimG = g => ({id: g.id, title: String(g.title || "").slice(0, 90), kind: g.kind, n: g.n, missed: g.missed, fits: !!g.fits, tight: g.tight ? 1 : 0, until: g.until || "", perDay: g.perDay || 0, days: (g.days || []).slice(0, 7)});
  // A bigger plan the student said Not Now to stays quiet for a week, unless it grows
  const declined = () => { const v = cfg().declined; return v && typeof v === "object" && !Array.isArray(v) ? v : {}; };
  const askable = a => { const d = declined()[a.id]; return !(d && AP.isDate(d.day) && d.day > addDays(todayISO(), -7) && a.add <= (Number(d.add) || 0)); };
  // The last two weeks of runs, for SBAUTO.week() (Weekly Review): per plan, how many moved and whether it still fit
  const histOf = () => (Array.isArray(cfg().hist) ? cfg().hist : []).filter(h => h && AP.isDate(h.day));
  const histFor = (r, res) => ({day: r.day, id: r.id, asked: (r.asked || []).length, g: (res.groups || []).slice(0, 12).map(g => ({id: g.id, k: g.kind, n: g.n, fits: g.fits ? 1 : 0, un: 0}))});
  function record(kind, res, extra){
    const asked = (res.asked || []).filter(askable).slice(0, 4).map(a => ({id: a.id, title: String(a.title || "").slice(0, 90), add: a.add, have: a.have}));
    const r = Object.assign({day: todayISO(), id: uid(), kind, n: res.moves.length, added: 0, moves: res.moves.slice(0, 60).map(slim), short: res.short.slice(0, 12).map(slimS), groups: (res.groups || []).slice(0, 12).map(slimG), asked, askDone: {}, undoneG: {}, seen: false, at: Date.now()}, extra || {});
    const patch = {run: r};
    if (kind === "done") patch.hist = histOf().filter(h => h.day > addDays(r.day, -14) && h.day !== r.day).concat([histFor(r, res)]);
    setCfg(patch);
    return r;
  }
  function moveNow(res){
    const r = record("done", res);
    if (res.changes.length) { const u = apply(res); lsSet({id: r.id, before: u.before, post: u.post}); } else lsSet(null);
    scheduleRender();
    return r;
  }
  // For Weekly Review: what Autopilot did in the last 7 days. moved: sessions and steps it moved; kept: plans (exams and
  // assignments) that still fit after it moved them; asked: plans it asked about growing. Undone moves don't count.
  function week(){
    const today = todayISO(), from = addDays(today, -6), kept = new Set(); let moved = 0, asked = 0;
    histOf().filter(h => h.day >= from && h.day <= today).forEach(h => {
      (h.g || []).forEach(x => { if (x.un) return; moved += Number(x.n) || 0; if (x.fits && x.k !== "study") kept.add(x.id); });
      asked += Number(h.asked) || 0;
    });
    return {moved, kept: kept.size, asked};
  }

  /* The daily run */
  let BOOT = Date.now(), BUSY = false;
  function tick(){
    if (BUSY) return;
    try {
      if (locked() || mode() === "off") return;
      const today = todayISO(), r = runRec();
      // Done for today (a proposal still waiting is applied once you switch to On)
      if (r && r.day === today && !(r.kind === "ask" && !r.seen && mode() === "on")) return;
      // Wait for the account's settings first, so a device that ran earlier today is seen
      const signedIn = typeof sbUser !== "undefined" && !!sbUser;
      // (and past the first seconds, when Pro can still be a remembered hint rather than the checked plan)
      if (signedIn && (Date.now() - BOOT < 12000 || (!(typeof cloud !== "undefined" && cloud.on) && Date.now() - BOOT < 45000))) return;
      BUSY = true;
      const res = compute("");
      if (mode() === "ask") { record("ask", res); scheduleRender(); }
      else moveNow(res);
    } catch (e) { console.warn("autopilot", e); } finally { BUSY = false; }
  }
  function applyProposal(){
    const res = compute("");
    if (!res.changes.length) { record("done", res, {seen: true}); lsSet(null); scheduleRender(); toast(res.short.length ? "Nothing can move right now without missing a deadline." : "Nothing needs moving now."); return; }
    const r = moveNow(res);
    if (dlg.open && dlg.querySelector(".ap-sheet")) dlg.close();
    toast(`Autopilot moved ${sessions(r.n, r.moves)}${toDays(r.moves)}.`, undo);
  }
  // Puts back what the run moved (all of it, or one exam's or assignment's part), except what the student changed since
  function putBack(ids){
    const u = lsGet(), back = [], kept = [];
    (u.before || []).filter(b => !ids || ids.has(b.id)).forEach(b => { if (sig(state.tasks[b.id] || null) === u.post[b.id]) back.push(b); else kept.push(b.id); });
    if (back.length) applyChanges(back, null);
    return kept;
  }
  const canUndo = r => { const u = lsGet(); return !!(u && r && u.id === r.id && !r.undone && r.kind === "done"); };
  function undo(){
    const r = runRec();
    if (!canUndo(r)) { toast("Undo isn't available on this device. Each change is listed in See What Changed."); return; }
    const kept = putBack(null);
    lsSet(null);
    setCfg({run: Object.assign({}, r, {undone: true, seen: true}), hist: histOf().map(h => h.id === r.id ? Object.assign({}, h, {g: (h.g || []).map(x => Object.assign({}, x, {un: 1}))}) : h)});
    if (dlg.open && dlg.querySelector(".ap-sheet")) dlg.close();
    scheduleRender();
    toast(kept.length ? `Undone, except ${things(kept.length)} you changed since.` : "Undone. Everything is back where it was.");
  }
  function undoGroup(gid){
    const r = runRec();
    if (!canUndo(r) || (r.undoneG || {})[gid]) { toast("Undo isn't available on this device. Each change is listed in See What Changed."); return; }
    const ids = new Set((r.moves || []).filter(m => m.g === gid).map(m => m.id)); ids.add(gid);
    const kept = putBack(ids), ug = Object.assign({}, r.undoneG, {[gid]: 1});
    const all = (r.groups || []).every(g => ug[g.id]);
    if (all) lsSet(null);
    setCfg({run: Object.assign({}, r, {undoneG: ug}, all ? {undone: true, seen: true} : {}), hist: histOf().map(h => h.id === r.id ? Object.assign({}, h, {g: (h.g || []).map(x => x.id === gid ? Object.assign({}, x, {un: 1}) : x)}) : h)});
    scheduleRender();
    const g = (r.groups || []).find(x => x.id === gid);
    toast(kept.length ? `Undone, except ${things(kept.length)} you changed since.` : `Undone. ${g && g.kind !== "study" ? `${cardTitle(g)} is` : "They're"} back as before.`);
    if (dlg.open && dlg.querySelector(".ap-sheet")) openChanges();
  }
  /* A plan that needs more sessions: asked, never done on its own */
  // "BIO210 Final Exam", not just "Final Exam": the course first, unless the title already has it
  const cardTitle = g => { const t = g.id && state.tasks[g.id], c = t && courseOf(t.courseId), L = c ? courseLabel(c) : "", T = String(g.title || ""); return L && !T.toLowerCase().includes(L.toLowerCase()) ? `${L} ${T}` : T; };
  const examLabel = id => { const ex = state.tasks[id], c = ex && courseOf(ex.courseId); return c ? courseLabel(c) : ex ? ex.title : "exam"; };
  const askText = a => `Your ${examLabel(a.id)} plan needs ${a.add} more session${a.add === 1 ? "" : "s"} to fit everything.`;
  const askBtn = a => `Add ${a.add} Session${a.add === 1 ? "" : "s"}`;
  const openAsks = r => r && r.day === todayISO() && !r.undone && !locked() ? (r.asked || []).filter(a => !(r.askDone || {})[a.id] && state.tasks[a.id] && state.tasks[a.id].status !== "done") : [];
  function addSessions(id){
    const ex = state.tasks[id], r = runRec();
    const rp = ex && window.SBPREP && SBPREP.replanChanges ? SBPREP.replanChanges(id) : null;
    if (!rp || !rp.changes || !rp.changes.length) { toast("Couldn't re-plan this exam right now. Open its Prep Plan to change it."); return; }
    const have = tasksArr().filter(t => t.prepFor === id && t.status !== "done").length;
    const now = rp.changes.filter(c => c.after && c.after.prepFor === id && c.after.status !== "done").length, k = Math.max(0, now - have);
    if (r) setCfg({run: Object.assign({}, r, {askDone: Object.assign({}, r.askDone, {[id]: "added"})})});
    applyChanges(rp.changes, k ? `${ex.title}: ${k} more session${k === 1 ? "" : "s"} added, and the plan re-spread over the days left` : `${ex.title}: the plan was re-spread over the days left`);
    if (dlg.open && dlg.querySelector(".ap-sheet")) openChanges(); else scheduleRender();
  }
  function notNow(id){
    const r = runRec(), a = r && (r.asked || []).find(x => x.id === id);
    if (r) setCfg({run: Object.assign({}, r, {askDone: Object.assign({}, r.askDone, {[id]: "later"})}), declined: Object.assign({}, declined(), a ? {[id]: {day: todayISO(), add: a.add}} : {})});
    if (dlg.open && dlg.querySelector(".ap-sheet")) openChanges(); else scheduleRender();
  }

  /* Today's Plan: one quiet line */
  // "2 sessions", "1 session and 1 step": what moved, in the student's words
  const sessions = (n, moves) => {
    const ms = moves || [], st = ms.filter(m => m.k === "step").length, se = ms.length ? ms.length - st : n;
    return [se ? `${se} session${se === 1 ? "" : "s"}` : "", st ? `${st} step${st === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and ") || things(n);
  };
  // A prep session's title in plain words: "BIO210 Final Exam: Osmoregulation (teach-back)" → "Teach It Back: Osmoregulation",
  // "BIO210 Final Exam: Timed practice" → "Timed practice". The session's own kind and topic when the run kept them; else its title.
  const KINDW = {learn: "Learn", cards: "Flashcards", flashcards: "Flashcards", questions: "Practice questions", "practice questions": "Practice questions", teach: "Teach It Back", "teach-back": "Teach It Back",
    recall: "Recall", recap: "Final recap", "final recap": "Final recap", past: "Timed practice", "timed practice": "Timed practice", light: "Light review", "light review": "Light review", practice: "Practice"};
  const cap1 = w => w.charAt(0).toUpperCase() + w.slice(1);
  const plainTitle = mv => {
    const t = String(mv.title || "Untitled"); if (mv.k !== "prep") return t;
    if (mv.sk === "past" || mv.sk === "light") return KINDW[mv.sk];
    if (mv.sk && KINDW[mv.sk] && mv.tp) return `${KINDW[mv.sk]}: ${mv.tp}`;
    const m = /^.+?: (.+) \(([a-z -]+)\)$/.exec(t);
    if (m) return `${KINDW[m[2]] || cap1(m[2])}: ${m[1]}`;
    const k = /^[^:]{2,90}: (Timed practice|Light review)\b/.exec(t);
    return k ? k[1] : t.replace(/^[^:]{2,90}: /, "");
  };
  // "Sun", "today", "Dec 14": a day near today by its weekday
  const dayWord = d => { const n = dayDiff(todayISO(), d); return n === 0 ? "today" : n === 1 ? "tomorrow" : n > 1 && n < 7 ? parse(d).toLocaleDateString(undefined, {weekday: "short"}) : fmtShort(d); };
  const andList = a => a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
  const mins = m => { m = Math.max(0, Math.round(m / 5) * 5); const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h}h ${r}m` : h ? `${h}h` : `${r}m`; };
  // " to today and Fri": where the moved sessions went, so the line answers it without opening anything (" to the next 5 days"
  // past three days)
  const toDays = moves => { const ds = [...new Set((moves || []).map(m => m.to).filter(AP.isDate))].sort(); return !ds.length ? "" : ds.length <= 3 ? " to " + andList(ds.map(dayWord)) : ` to ${ds.length} days by ${dayWord(ds[ds.length - 1])}`; };
  // Whether the next 7 days have time for the work due in them (the Time Cushion's own figures), so the line never says it all
  // fits beside a pill that says you're hours short
  const weekFits = () => { try { const c = window.SBCUSH && SBCUSH.now(); return !(c && (c.groups || []).some(g => g.dl <= 7 && g.mins < 0)); } catch (e) { return true; } };
  function lineHtml(){
    try {
      const today = todayISO(), parts = [], sep = ` <span aria-hidden="true">·</span> `;
      // A day off plans no study time, but what is really due today stays listed here rather than vanishing from the plan
      if (dayIsOff(today)) { const due = dueOn(today); parts.push(`<div class="ap-line ap-offday" role="status"><span class="ap-t"><b>Today is a day off.</b> ${due.length ? "No study time is planned today." : "Nothing is planned today."}</span> <span class="ap-a"><button type="button" class="link-btn" data-act="ap-dayoff" data-id="${esc(today)}">Undo Day Off</button></span>${due.length ? `<div class="ap-due"><span class="mini">Still due today</span><ul>${due.map(t => `<li><button type="button" class="link-btn" data-act="edit-task" data-id="${esc(t.id)}">${esc(t.title)}</button>${t.time ? ` <span class="mini">${esc(fmtTime(t.time))}</span>` : ""}</li>`).join("")}</ul></div>` : ""}</div>`); }
      const r = runRec();
      if (!locked() && r && r.day === today && !r.seen && !r.undone && (r.n || (r.short || []).length) && (r.kind === "ask" ? mode() === "ask" : true)) {
        const k = (r.short || []).length;
        let t, a;
        if (r.kind === "ask" && r.n) { t = `Autopilot can move ${sessions(r.n, r.moves)}${toDays(r.moves)}.`; a = `<button type="button" class="link-btn" data-act="ap-open">See What Changes</button>${sep}<button type="button" class="link-btn" data-act="ap-apply">Apply</button>${sep}<button type="button" class="link-btn" data-act="ap-dismiss">Not Now</button>`; }
        else if (r.n) { t = `Autopilot moved ${sessions(r.n, r.moves)}${toDays(r.moves)}. ${k ? `${k === 1 ? "One thing" : k + " things"} couldn't fit before ${k === 1 ? "its deadline" : "their deadlines"}.` : (r.moves || []).some(m => m.tight) ? "It's a tight fit." : weekFits() ? "Your week still fits." : ""}`.trim(); a = `<button type="button" class="link-btn" data-act="ap-open">See What Changed</button>${canUndo(r) ? `${sep}<button type="button" class="link-btn" data-act="ap-undo">Undo</button>` : ""}`; }
        else { t = `Autopilot couldn't find time for ${things(k)} before ${k === 1 ? "its deadline" : "their deadlines"}.`; a = `<button type="button" class="link-btn" data-act="ap-open">See Why</button>`; }
        parts.push(`<div class="ap-line" role="status" data-kind="${esc(r.kind)}"><span class="ap-t">${esc(t)}</span> <span class="ap-a">${a}${r.kind === "ask" && r.n ? "" : `<button type="button" class="icon-btn sm" data-act="ap-dismiss" aria-label="Dismiss">${CLOSE}</button>`}</span></div>`);
      }
      // A plan that would need more sessions: one question each, Add or Not Now
      openAsks(r).slice(0, 2).forEach(q => parts.push(`<div class="ap-line ap-ask" role="status" data-id="${esc(q.id)}"><span class="ap-t">${esc(askText(q))}</span> <span class="ap-a"><button type="button" class="btn small" data-act="ap-add" data-id="${esc(q.id)}">${esc(askBtn(q))}</button><button type="button" class="link-btn" data-act="ap-later" data-id="${esc(q.id)}">Not Now</button></span></div>`));
      parts.push(painHtml());
      return parts.join("");
    } catch (e) { console.warn("autopilot line", e); return ""; }
  }
  /* The free plan: when study sessions pile up (3 or more overdue), say Autopilot exists, paced like other automatic offers.
     After the free weeks, the free plan gets one Fix My Week a month (PLAN run "week"): one tap runs Autopilot once, now, with Undo.
     With this month's used, the row is one of the free plan's five Pro moments ("up:autopilot", 99-pro-pace.js). */
  const LS_PAIN = "studyboard:apPain";
  const weekLeft = () => { try { return typeof PLAN !== "undefined" && PLAN && PLAN.runsLeft ? PLAN.runsLeft("week") : 0; } catch (e) { return 0; } };
  const overdue = () => { const today = todayISO(); return tasksArr().filter(t => { const k = AP.kindOf(t); return (k === "prep" || k === "study") && t.due < today; }); };
  function painHtml(){
    if (!locked() || dayIsOff(todayISO())) return "";
    let no = ""; try { no = localStorage.getItem(LS_PAIN) || ""; } catch (e) {}
    if (no === todayISO()) return "";
    const over = overdue(); if (over.length < 3) return "";
    const free = weekLeft() > 0;
    if (window.SBPACE && !SBPACE.take(free ? "autopilot" : "up:autopilot")) return "";
    const ex = over.map(t => t.prepFor).find(id => id && state.tasks[id] && state.tasks[id].status !== "done" && state.tasks[id].due > todayISO());
    const fix = free
      ? `<button type="button" class="link-btn" data-act="ap-fixweek">Fix My Week</button> <span class="free-tag">${esc(PLAN.freeLabel("week"))}</span>`
      : `<button type="button" class="link-btn" data-act="ap-pain">Let Autopilot Fix It</button> ${PRO_BADGE}`;
    return `<div class="ap-line ap-pain" role="status" data-free="${free ? 1 : 0}"><span class="ap-t">${over.length} study sessions are overdue. Catch Up by hand, or let Autopilot fix it.</span> <span class="ap-a">${ex ? `<button type="button" class="link-btn" data-act="prep-catch" data-id="${esc(ex)}">Catch Up</button><span aria-hidden="true"> · </span>` : ""}${fix}</span><button type="button" class="icon-btn sm ap-x" data-act="ap-pain-no" aria-label="Not Now">${CLOSE}</button></div>`;
  }
  // Fix My Week: Autopilot once, now, on this month's free use (taken only when something can move), with Undo
  let fixing = false;
  async function fixWeek(){
    if (fixing) return; fixing = true;
    try {
      const res = compute("");
      if (!res.changes.length) { toast(res.short.length ? "Nothing can move right now without missing a deadline." : "Nothing needs moving now."); return; }
      const ok = await PLAN.takeRun("week", "", {quiet: true, why: "Fix My Week: Autopilot moves your overdue sessions into your free time before their deadlines."});
      if (!ok) return;
      try { localStorage.setItem(LS_PAIN, todayISO()); } catch (e) {}
      const r = moveNow(res);
      const left = weekLeft();
      toast(`Autopilot moved ${sessions(r.n, r.moves)}${toDays(r.moves)}. ${left > 0 ? PLAN.freeLabel("week", {as: "line", n: left}) : "That was this month's free Fix My Week."}`, undo);
    } catch (e) { console.warn("fix my week", e); } finally { fixing = false; }
  }
  function painSheet(){
    let n = 0; try { n = compute("").moves.filter(m => m.from && m.from < todayISO() && (m.kind === "prep" || m.kind === "study")).length; } catch (e) {}
    proSheet(n ? `Autopilot would move ${n === 1 ? "your overdue session" : `these ${n} overdue sessions`} into your free time before ${n === 1 ? "its deadline" : "their deadlines"}. It runs the first time you open Studyboard each day, and Today's Plan tells you what moved.` : "");
  }
  const offBtn = () => { const d = todayISO(), on = dayIsOff(d); return `<button type="button" class="pf-link ap-off-btn" data-act="ap-dayoff" data-id="${esc(d)}" aria-pressed="${on}">${on ? "Undo Day Off" : "Take Today Off"}</button>`; };
  // In the Calendar's day sheet (Crunch Forecast)
  function dayRow(date){
    if (!date || date < todayISO()) return "";
    const on = dayIsOff(date);
    return `<div class="ap-dayrow"><span class="mini">${on ? "A day off: no study time is planned, and it counts as a rest day." : "A day off plans no study time and counts as a rest day."}</span><button type="button" class="btn small" data-act="ap-dayoff" data-id="${esc(date)}" aria-pressed="${on}">${on ? "Undo Day Off" : "Take This Day Off"}</button></div>`;
  }

  /* See What Changed: one card per exam or assignment */
  const MODES = [["on", "On"], ["ask", "Ask Me First"], ["off", "Off"]];
  const UNIT = {exam: "session", step: "step", study: "study task"};
  function groupSummary(g, moves){
    const u = UNIT[g.kind] || "session", n = moves.length, to = [...new Set(moves.map(m => m.to).filter(Boolean))].sort().map(dayWord);
    const did = n ? `${n} ${g.missed === n ? "missed " : ""}${u}${n === 1 ? "" : "s"} moved to ${andList(to)}.` : "";
    const fit = g.kind === "exam" ? (g.fits ? `${g.tight ? "It's a tight fit" : "Your plan still fits"}${g.perDay ? `: about ${mins(g.perDay)} a day until ${fmtShort(g.until)}` : ""}.` : "Not everything fits before the exam.")
      : g.kind === "step" ? (g.fits && g.tight ? `It's a tight fit before it's due${g.until ? " " + fmtShort(addDays(g.until, 1)) : ""}.` : g.fits ? `Its steps still fit before it's due${g.until ? " " + fmtShort(addDays(g.until, 1)) : ""}.` : "A step couldn't fit before it's due.") : "";
    return [did, fit].filter(Boolean).join(" ");
  }
  // The minutes of study planned on each day it touched, before and after, as two small bars
  function daysHtml(days){
    if (!days || !days.length) return "";
    const top = Math.max(30, ...days.map(d => Math.max(d.b, d.a)));
    return `<ul class="ap-days" aria-label="Study time planned on the days it changed, before and after">${days.map(d => `<li><span class="ap-dn">${esc(cap1(dayWord(d.d)))}</span><span class="ap-bars" aria-hidden="true"><i class="b" style="width:${Math.round(d.b / top * 100)}%"></i><i class="a" style="width:${Math.round(d.a / top * 100)}%"></i></span><span class="ap-ba">${esc(mins(d.b))} → <b>${esc(mins(d.a))}</b></span></li>`).join("")}</ul>`;
  }
  const moveRow = m => `<li><b>${esc(plainTitle(m))}</b><span class="mini">${m.from && m.to ? `${esc(fmtDate(m.from))} → ${esc(fmtDate(m.to))}` : m.to ? `New on ${esc(fmtDate(m.to))}` : `Removed from ${esc(fmtDate(m.from))}`}</span><span class="mini">${esc(m.why)}</span></li>`;
  function openChanges(){
    if (locked()) { proSheet(); return; }
    const r = runRec(), today = todayISO(), cur = r && r.day === today ? r : null, ask = !!(cur && cur.kind === "ask" && !cur.seen);
    const moves = cur ? cur.moves || [] : [], short = cur ? cur.short || [] : [], undoOk = canUndo(cur), ug = (cur && cur.undoneG) || {};
    // Runs from before per-plan summaries: one card holds them all
    const groups = cur ? (cur.groups && cur.groups.length ? cur.groups : moves.length ? [{id: "", title: "Your plan", kind: "", n: moves.length, missed: 0, fits: !short.length, days: []}] : []) : [];
    const cards = cur && !cur.undone ? groups.map(g => {
      const ms = g.id ? moves.filter(m => m.g === g.id) : moves, sh = g.id ? short.filter(x => x.g === g.id) : [], gone = !!ug[g.id];
      return `<section class="ap-card${gone ? " undone" : ""}" data-g="${esc(g.id)}"><div class="ap-card-h"><h3>${esc(g.kind === "study" ? "Your own study tasks" : cardTitle(g))}</h3>${undoOk && g.id && !gone ? `<button type="button" class="btn small" data-act="ap-undo-g" data-id="${esc(g.id)}">Undo</button>` : ""}</div>
        <p class="ap-sum">${gone ? "Undone: back as it was." : esc(groupSummary(g, ms))}</p>
        ${gone ? "" : daysHtml(g.days)}
        ${sh.map(x => `<p class="mini ap-short">${esc(x.text)}</p>`).join("")}
        ${ms.length ? `<details class="ap-more"><summary>${ms.length === 1 ? "The move" : `All ${ms.length} moves`}</summary><ul class="ap-list">${ms.map(moveRow).join("")}</ul></details>` : ""}</section>`;
    }).join("") : "";
    const loose = cur && !cur.undone ? short.filter(x => !x.g || !groups.some(g => g.id === x.g)) : [];
    const asks = openAsks(cur).map(a => `<section class="ap-card ap-askcard"><p class="ap-sum">${esc(askText(a))}</p><p class="mini">Autopilot only moves sessions. Adding sessions changes how much your plan holds, so it's up to you.</p><div class="ap-row"><button type="button" class="btn small" data-act="ap-add" data-id="${esc(a.id)}">${esc(askBtn(a))}</button><button type="button" class="btn small" data-act="ap-later" data-id="${esc(a.id)}">Not Now</button></div></section>`).join("");
    // Nothing ran today: when it last ran, and what it would do now
    let lead = "", idle = "";
    if (!cur) {
      const last = histOf().filter(h => h.day < today).sort((a, b) => a.day < b.day ? 1 : -1)[0];
      const n = last ? (last.g || []).filter(x => !x.un).reduce((a, x) => a + (Number(x.n) || 0), 0) : 0;
      lead = mode() === "off" ? "Autopilot is off, so it hasn't run today." : "Autopilot hasn't run yet today. It runs the first time you open Studyboard each day.";
      if (last) lead += ` It last ran ${dayWord(last.day) === "today" ? "today" : "on " + fmtDate(last.day)}${n ? ` and moved ${n} thing${n === 1 ? "" : "s"}` : " and nothing needed moving"}.`;
      let pv = null; try { pv = compute(""); } catch (e) {}
      const k = pv ? pv.moves.length : 0;
      idle = `<section class="ap-card"><h3>If It Ran Now</h3><p class="ap-sum">${k ? `It would move ${esc(sessions(k, pv.moves.map(slim)))}: ${esc(andList([...new Set(pv.moves.map(m => m.gk === "study" ? "your own study tasks" : cardTitle({id: m.g, title: m.gt})))].slice(0, 3)))}.` : "Nothing needs moving right now. No study sessions are missed."}</p>${k ? `<div class="ap-row"><button type="button" class="btn small" data-act="ap-apply">Move Them Now</button></div>` : ""}</section>`;
    } else lead = cur.undone ? "Today's changes were undone." : ask ? "Nothing has moved yet. Apply to make these changes." : moves.length ? "Only missed sessions move. Real due dates, school sync and classes never do." : "Nothing needed moving today.";
    openSheet(`<div class="sheet ap-sheet">${head(ask ? "What Would Change" : "What Changed")}<div class="sheet-body">
      <p class="mini" style="margin:0 0 10px">${esc(lead)}</p>
      ${asks}${cards}${idle}
      ${loose.length ? `<h3 class="fsec">Couldn't Fit</h3><ul class="ap-list">${loose.map(x => `<li><b>${esc(x.title)}</b><span class="mini">${esc(x.text)}</span></li>`).join("")}</ul>` : ""}
      <div class="ap-mode"><span><b>Autopilot</b><span class="mini">On moves missed sessions for you. Ask Me First shows them here first.</span></span>${modeSeg()}</div>
    </div><div class="sheet-foot">${undoOk && moves.length && groups.length > 1 ? `<button type="button" class="btn" data-act="ap-undo">Undo All</button>` : ""}<span class="spacer"></span>${ask && moves.length ? `<button type="button" class="btn" data-act="ap-dismiss">Not Now</button><button type="button" class="btn primary" data-act="ap-apply">Apply</button>` : `<button type="button" class="btn primary" data-act="close">Done</button>`}</div></div>`);
    if (cur && cur.kind === "done" && !cur.seen) setCfg({run: Object.assign({}, cur, {seen: true})});
  }
  const modeSeg = () => `<div class="segb" role="group" aria-label="Autopilot">${MODES.map(([k, l]) => `<button type="button" data-act="ap-mode" data-id="${k}" aria-pressed="${mode() === k}">${l}</button>`).join("")}</div>`;
  const WHAT = "Autopilot runs the first time you open Studyboard each day. It moves missed study sessions and steps into your free time, warns you when a task needs more time than you have, and plans around your calendar. Due dates never move.";
  const proSheet = why => { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(why || `Autopilot is part of Studyboard Pro. ${WHAT}`); };

  /* Day Off */
  // What is really due that day (not the soft study items a day off moves)
  const dueOn = date => tasksArr().filter(t => t.status !== "done" && t.due === date && !t.prepFor && !AP.kindOf(t)).sort((a, b) => String(a.time || "99").localeCompare(String(b.time || "99")));
  function toggleOff(date, sure){
    const today = todayISO();
    if (!AP.isDate(date) || date < today) return;
    const cur = {}; Object.keys(offMap()).forEach(d => { if (d >= AP.add(today, -60) && offMap()[d]) cur[d] = 1; });
    const on = !cur[date];
    // Something is due that day: say so first, since a day off plans no time for it
    const due = on && !sure ? dueOn(date) : [];
    if (due.length) {
      const label = date === today ? "today" : fmtDate(date), nm = t => `“${String(t.title || "Untitled").slice(0, 60)}”${t.time ? " at " + fmtTime(t.time) : ""}`;
      const what = due.length === 1 ? `${nm(due[0])} is` : due.length === 2 ? `${nm(due[0])} and ${nm(due[1])} are` : `${nm(due[0])}, ${nm(due[1])} and ${due.length - 2} more are`;
      confirmSheet(date === today ? "Take Today Off?" : "Take This Day Off?", `${what} due ${label}. A day off plans no study time that day, but ${due.length === 1 ? "it stays due and stays" : "they stay due and stay"} listed on Today's Plan. Take the day off anyway?`, "Take the Day Off", () => toggleOff(date, true));
      return;
    }
    if (on) cur[date] = 1; else delete cur[date];
    state.settings = Object.assign({}, state.settings, {daysOff: cur}); saveSettings(); scheduleRender();
    try { offSaid(date, on); } finally { redrawDay(date); }
  }
  function offSaid(date, on){
    const today = todayISO(), label = date === today ? "Today" : fmtDate(date);
    if (!on) { toast(`${label} is a study day again.`); return; }
    const res = compute(date), n = res.moves.length;
    const here = res.moves.filter(m => m.from === date).length + res.short.length;
    const undoOff = () => toggleOff(date);
    if (!n && !res.short.length) { toast(`${label} is a day off. ${dueOn(date).length ? "No study time is planned that day." : "Nothing is planned that day."}`, undoOff); return; }
    if (!locked() && mode() === "on" && n) {
      const k = res.short.length;
      applyChanges(res.changes, `${label} is a day off. Moved ${things(n)} to other days.${k ? ` ${k === 1 ? `“${res.short[0].title}” couldn't move` : `${k} things couldn't move`} without missing a deadline.` : ""}`,
        // Undo puts the moved items back; Undo Day Off also turns the day off off again
        {label: "Undo Day Off", fn: () => { const st = undoStack[undoStack.length - 1]; if (st && st.label && st.label.indexOf(label + " is a day off.") === 0) st.undo(); toggleOff(date); }});
      return;
    }
    if (locked()) { toast(`${label} is a day off. ${things(here)} ${here === 1 ? "is" : "are"} still planned that day.`, undoOff, {label: here === 1 ? "Move It" : "Move Them", fn: () => proSheet()}); return; }
    if (mode() === "ask" && n) { toast(`${label} is a day off. ${things(here)} ${here === 1 ? "is" : "are"} planned that day.`, undoOff, {label: "Move Them", fn: () => { const r2 = compute(date); if (r2.changes.length) applyChanges(r2.changes, `Moved ${things(r2.moves.length)} to other days.`); redrawDay(date); }}); return; }
    toast(`${label} is a day off. ${things(here)} ${here === 1 ? "is" : "are"} still planned that day.`, undoOff);
  }
  // The day sheet reads Today's Plan's numbers, which refresh on the next render: redraw it then
  let REDRAW = "";
  function redrawDay(date){ REDRAW = date; scheduleRender(); }
  hook("render", () => { if (!REDRAW) return; const d = REDRAW; REDRAW = ""; redrawNow(d); });
  function redrawNow(date){
    try {
      if (!dlg.open || !dlg.querySelector(".cr-sheet")) return;
      const b = document.createElement("button"); b.type = "button"; b.hidden = true; b.dataset.act = "cr-day"; b.dataset.id = date;
      document.body.appendChild(b); b.click(); b.remove();
    } catch (e) {}
  }

  /* Settings > Autopilot: three switches, one line each (97-ui.js puts them on their own page) */
  const sw = (key, title, sub, on, extra, badge) => `<div class="cap-row sb-wide ap-set ap-sw-row" data-group="autopilot" data-us-key="ap-${key}"><span style="flex:1;font-weight:600;min-width:12rem">${title}${badge ? " " + PRO_BADGE : ""}<span class="sub">${sub}</span>${extra || ""}</span><label class="anim-tog"><input type="checkbox" role="switch" data-act="ap-sw" data-id="${key}" ${on ? "checked" : ""} aria-label="${esc(title)}"> On</label></div>`;
  hook("menu", () => {
    const L = locked(), m = mode(), S = window.SBSMART, C = window.SBPRO && SBPRO.calAround, tag = L || tagPro();
    const tight = S && S.state ? S.state() : {on: false, locked: L}, cal = C ? C.state() : {on: false, names: "", locked: L};
    return [
      sw("move", "Move Missed Sessions", "The first time you open Studyboard each day, missed study sessions and steps move to your next free time. Due dates never move.", !L && m !== "off",
        !L && m !== "off" ? `<label class="mi-check ap-askme"><input type="checkbox" data-act="ap-sw" data-id="ask" ${m === "ask" ? "checked" : ""}> Ask me first</label>` : "", tag),
      sw("tight", "Warn Me When Time Is Tight", tight.trialEnds ? `When a task needs more time than you have free before it's due, Today's Plan and a reminder say so. Free trial until ${esc(tight.trialEnds)}.` : "When a task needs more time than you have free before it's due, Today's Plan and a reminder say so.", tight.on && !tight.locked, "", tag && !tight.trialEnds),
      sw("cal", "Plan Around My Calendar", cal.names ? `Your ${esc(cal.names)} events come in, so study is never booked over them.` : "Connect Google Calendar or Outlook. Your classes and shifts come in, so study is never booked over them.", cal.on, "", tag && !cal.trial)
    ].join("");
  });
  function setSwitch(key, on, el){
    const back = () => { if (el) el.checked = !on; };
    if (key === "move" || key === "ask") {
      if (locked()) { back(); proSheet(); return; }
      const m = key === "move" ? (on ? (cfg().askMe ? "ask" : "on") : "off") : (on ? "ask" : "on");
      setCfg(key === "ask" ? {mode: m, askMe: on} : {mode: m});
      if (m === "on") setTimeout(tick, 0);
      toast(m === "on" ? "Autopilot will move missed sessions the first time you open Studyboard each day." : m === "ask" ? "Autopilot will ask before moving anything." : "Autopilot won't move missed sessions. Catch Up cards are back on Today's Plan.");
    } else if (key === "tight") {
      const S = window.SBSMART; if (!S || !S.set) { back(); return; }
      Promise.resolve(S.set(on)).then(ok => { if (!ok) back(); redrawSettings(); });
      return;
    } else if (key === "cal") {
      const C = window.SBPRO && SBPRO.calAround; if (!C) { back(); return; }
      if (!C.set(on)) back();
      return;
    }
    scheduleRender(); redrawSettings();
  }
  // Settings redraws itself in place (same page, same scroll), so Ask Me First shows or hides under its switch
  const redrawSettings = () => { if (dlg.open && dlg.querySelector(".us")) setTimeout(() => { if (dlg.open && dlg.querySelector(".us")) menuSheet(); }, 0); };
  // Settings > Autopilot, from anywhere (the Reminders sheet, Calendar Sync)
  function openSettings(){
    try { if (dlg.open) dlg.close(); } catch (e) {}
    try { localStorage.setItem("studyboard:setCat", "autopilot"); } catch (e) {}
    menuSheet();
    try { if (window.SBUI && SBUI.reveal) SBUI.reveal('[data-us-key="ap-move"]'); } catch (e) {}
  }
  hook("act", (act, el, id) => {
    if (!act || act.slice(0, 3) !== "ap-") return false;
    switch (act) {
      case "ap-open": openChanges(); return true;
      case "ap-undo-g": undoGroup((el && el.dataset.id) || id); return true;
      case "ap-add": if (locked()) { proSheet(); return true; } addSessions((el && el.dataset.id) || id); return true;
      case "ap-later": notNow((el && el.dataset.id) || id); return true;
      case "ap-sw": setSwitch((el && el.dataset.id) || id, !!(el && el.checked), el); return true;
      case "ap-settings": openSettings(); return true;
      case "ap-pain": painSheet(); return true;
      case "ap-fixweek": fixWeek(); return true;
      case "ap-pain-no": { try { localStorage.setItem(LS_PAIN, todayISO()); if (window.SBPACE) SBPACE.no(weekLeft() > 0 ? "autopilot" : "up:autopilot"); } catch (e) {} scheduleRender(); return true; }
      case "ap-pro": proSheet(); return true;
      case "ap-undo": undo(); return true;
      case "ap-apply": if (locked()) { proSheet(); return true; } applyProposal(); return true;
      case "ap-dismiss": { const r = runRec(); if (r) setCfg({run: Object.assign({}, r, {seen: true})}); if (dlg.open && dlg.querySelector(".ap-sheet")) dlg.close(); scheduleRender(); return true; }
      case "ap-dayoff": toggleOff((el && el.dataset.id) || id || todayISO()); return true;
      case "ap-mode": {
        if (locked()) { proSheet(); return true; }
        const m = (el && el.dataset.id) || id; if (!({on: 1, ask: 1, off: 1})[m]) return true;
        setCfg({mode: m});
        if (m === "on") setTimeout(tick, 0);
        document.querySelectorAll('[data-act="ap-mode"]').forEach(b => b.setAttribute("aria-pressed", String(b.dataset.id === m)));
        scheduleRender();
        toast(m === "on" ? "Autopilot is on. It runs the first time you open Studyboard each day." : m === "ask" ? "Autopilot will ask before moving anything." : "Autopilot is off. Catch Up cards are back on Today's Plan.");
        return true;
      }
    }
    return false;
  });
  hook("boot", () => {
    BOOT = Date.now();
    setTimeout(tick, 3000); setTimeout(tick, 13000);
    setInterval(tick, 60000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) setTimeout(tick, 1500); });
  });
  if (window.SBPRO) SBPRO.addFeature({id: "autopilot", name: "Autopilot", where: "Today's Plan: it runs the first time you open Studyboard each day. Settings, Autopilot.", act: "ap-open", icon: '<path d="M3 12h4l3-8 4 16 3-8h4"/>'});
  SBAUTOPILOT = {handles, lineHtml, offBtn, dayRow, open: openChanges, run: tick, compute, toggleOff, capMap, settings: openSettings, week, plainTitle, core: AP};
  window.SBAUTOPILOT = SBAUTOPILOT;
  // For Weekly Review and the Pro sheet: {moved, kept, asked} over the last 7 days
  window.SBAUTO = {week};
})();
