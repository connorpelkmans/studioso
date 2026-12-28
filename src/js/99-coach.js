/* ===== module: 99-coach.js ===== */
/* Coach (was Insights): "3 Moves for Next Week" in the Weekly Review, the same time-against-grade finding in Grades' Your Patterns,
   what happened to the moves the student applied ("It reports back"), and the Pro This Week line.
   Every sentence is built from the student's own data: study time from the one study-time record (SBTIME.study, Monday to Sunday),
   grade trends from the Grade Tracker's maths (SBPRO.trend), the starting-early pattern from Your Patterns (SBGINS.habitsOf),
   focus sessions from the focus log, Prep Plans from SBPREP. A move shows only when its evidence exists; the list is never padded.
   Each move has one Apply button that changes the plan in one undoable batch (Plan My Prep opens the planner, which saves its own
   batch). Free users see the first move in full and the rest as a blurred peek of their own moves.
   Applied moves are kept in state.settings.coach.applied (synced) with what was true when they were applied, so the next review
   can say what happened. Readiness snapshots for "readiness gained" are kept on this device (localStorage), one a day per exam. */
(() => {
  const S = () => state.settings || {};
  const cfg = () => { const c = S().coach; return c && typeof c === "object" && !Array.isArray(c) ? c : {}; };
  const setCfg = patch => { state.settings = Object.assign({}, state.settings, {coach: Object.assign({}, cfg(), patch)}); saveSettings(); };
  const RS = () => window.SBREVIEW && SBREVIEW.RS;
  const isPro = () => !!(window.SBPRO && SBPRO.isPro());
  const locked = () => !!(window.SBPRO && SBPRO.locked());
  const M = () => window.SBGRADES && SBGRADES.math;
  const T = () => window.SBTIME;
  const dur = m => fmtMins(Math.round(Number(m) / 5) * 5 || Math.round(Number(m)));
  const cname = id => { const c = courseOf(id); return c ? courseLabel(c) : ""; };
  const cut = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s; };
  const pctTxt = v => Math.round(Number(v)) + "%";
  const dayName = d => parse(d).toLocaleDateString(undefined, {weekday: "short"});
  const plural = (n, one, many) => `${n} ${n === 1 ? one : many || one + "s"}`;
  const markOf = t => { try { return M() ? M().markPct(t) : null; } catch (e) { return null; } };
  const markAtOf = t => { try { return window.SBGINS && SBGINS.markAt ? SBGINS.markAt(t) : Number(t.doneAt) || 0; } catch (e) { return Number(t.doneAt) || 0; } };
  const studyOf = (a, b) => { try { return T() && T().study ? T().study(a, b) : {total: 0, byCourse: {}, byDay: {}, cells: {}}; } catch (e) { return {total: 0, byCourse: {}, byDay: {}, cells: {}}; } };
  const plannedOf = (a, b) => { try { return T() && T().planned ? T().planned(a, b) : {}; } catch (e) { return {}; } };
  const liveCourses = () => coursesArr().filter(c => !c.archived && !c.archivedTerm);
  const hhmm = min => { try { return typeof availMin === "function" ? availMin(min) : `${Math.floor(min / 60)}:00`; } catch (e) { return `${Math.floor(min / 60)}:00`; } };

  /* When the coming days have room: from tomorrow (or `from`), lightest first (the Crunch Forecast's load), earliest on a tie. Never a
     day off or a day past `until`; days with less than `min` minutes of free study time come last, not first. */
  function roomDays(n, from, o){
    o = o || {};
    const start = from || addDays(todayISO(), 1), m = (() => { try { return window.SBCRUNCH ? SBCRUNCH.model() : null; } catch (e) { return null; } })(), days = [];
    const info = (() => { try { return SBFIX.dayInfo(start, addDays(start, 6)); } catch (e) { return null; } })();
    for (let i = 0; i < 7; i++) {
      const d = addDays(start, i); if ((o.until && d > o.until) || dayIsOff(d)) continue;
      const D = m && (m.days || []).find(x => x.date === d); let full = 0;
      try { if (info && info(d).room < (o.min || 45)) full = 10; } catch (e) {}
      days.push({date: d, ratio: (D ? D.ratio : 0) + full});
    }
    const R = RS(), extra = o.extra || {}, out = [];
    for (let k = 0; k < n && days.length; k++) {
      const left = days.filter(x => !out.includes(x.date)), c = left.length ? left : days, d = R ? R.pickDay(c, extra) : c[0].date;
      if (!d) break; out.push(d); extra[d] = (extra[d] || 0) + 0.5;
    }
    return out.sort();
  }
  // What an added session is for: the course's deck with the least of it known, so the session says what to study and opens it
  function weakDeck(cid){
    try {
      return decksArr().filter(d => d.courseId === cid && !d.archived && !isQuizHolder(d)).map(d => ({d, s: deckStats(d)})).filter(x => x.s.total >= 3 && x.s.known < 90)
        .sort((x, y) => x.s.known - y.s.known || y.s.total - x.s.total)[0] || null;
    } catch (e) { return null; }
  }
  const sessionTask = (cid, day, min, k) => {
    const w = weakDeck(cid), n = cname(cid) || "for your course";
    return normTask(Object.assign({id: uid(), title: `Study ${n}${w ? ": " + w.d.name : ""}`.slice(0, 190), type: "Study", courseId: cid, start: day, due: day, hours: Math.round(min / 60 * 100) / 100, priority: "med", status: "todo", created: Date.now(), coach: k}, w ? {studyDecks: [w.d.id]} : {}));
  };

  /* The focus log by part of the day, last 30 days */
  const PARTS = [["morning", "morning", 9 * 60, h => h >= 5 && h < 12], ["afternoon", "afternoon", 14 * 60, h => h >= 12 && h < 17], ["evening", "evening", 18 * 60, h => h >= 17 && h < 21], ["late", "late evening", 21 * 60, h => h >= 21 || h < 5]];
  function bestHours(){
    const from = addDays(todayISO(), -30), log = (window.SBPRO && SBPRO.focusLog ? SBPRO.focusLog() : []).filter(x => x.d >= from);
    if (log.length < 5) return null;
    const by = PARTS.map(() => ({n: 0, m: 0}));
    log.forEach(x => { const i = PARTS.findIndex(p => p[3](Number(x.h) || 0)); if (i >= 0) { by[i].n++; by[i].m += Number(x.m); } });
    const avg = by.map((b, i) => ({i, a: b.n ? b.m / b.n : 0, n: b.n})).filter(b => b.n >= 2).sort((a, b) => b.a - a.a);
    if (avg.length < 2) return null;
    const top = avg[0], low = avg[avg.length - 1];
    // a real difference only: the best part's sessions last at least a quarter longer than the shortest part's
    if (!(top.a >= low.a * 1.25 && top.a - low.a >= 10)) return null;
    return {part: PARTS[top.i], a: top.a, n: top.n, low: PARTS[low.i], lowA: low.a, total: log.length};
  }
  const pinStart = (t, day) => { const p = (Array.isArray(t.pins) ? t.pins : []).filter(x => x && x.date === day && x.e > x.s).sort((a, b) => a.s - b.s)[0]; if (p) return p.s; const m = /^(\d{1,2}):(\d{2})$/.exec(t.slot || ""); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

  // The last day a session can go to: the day before the exam or assignment it's for ("" when that has passed or is done)
  const untilOf = t => { const id = t.prepFor || t.breakdownOf; if (!id) return "9999-12-31"; const p = state.tasks[id]; return !p || p.status === "done" ? "" : p.due ? addDays(p.due, -1) : "9999-12-31"; };

  /* ===== The moves ===== */
  // Free time for `min` minutes on a day inside a part of the day (PARTS), nearest its usual start: clear of classes, events, busy
  // times and other pinned study. null when there is none, and then the move isn't offered.
  const SPAN = {morning: [300, 720], afternoon: [720, 1020], evening: [1020, 1260], late: [1260, 1740]};
  function freeStart(day, part, min){
    let W = null; try { W = SBFIX.dayInfo(day, day)(day).windows; } catch (e) { return null; }
    const [lo, hi] = SPAN[part[0]], best = [];
    (W || []).forEach(w => {
      const a = Math.ceil(Math.max(w.s, lo) / 15) * 15, b = Math.min(w.e - min, hi - 15); if (a > b) return;
      const at = Math.max(a, Math.min(part[2], Math.floor(b / 15) * 15)); best.push(at);
    });
    return best.length ? best.sort((x, y) => Math.abs(x - part[2]) - Math.abs(y - part[2]))[0] : null;
  }
  // period: the Weekly Review's {weekStart, weekEnd}. -> [{key, k, say, btn, ...}] at most 3, strongest evidence first
  function movesFor(period){
    const out = [], used = new Set(), today = todayISO();
    const a = period.weekStart, b = period.weekEnd < today ? period.weekEnd : today, st = studyOf(a, b), when = period.weekEnd < today ? "last week" : "this week";
    // moves already applied this week are shown as done (appliedFor), and count toward the 3
    const done = appliedFor(period.weekStart), max = Math.max(0, 3 - done.length);
    done.forEach(r => used.add(r.key));
    const push = m => { if (out.length < max && !used.has(m.key)) { used.add(m.key); out.push(m); } };
    const courses = liveCourses();
    // 1. The course whose grade needs it most (the biggest drop, and under its goal counts for more), least study time on a tie:
    //    add 2 sessions. A drop under 2 points on a course that is meeting its goal is ordinary marking, not a trend.
    try {
      const m = M(), under = c => { try { const g = m && m.courseGrade(c); return g && window.SBFIX && SBFIX.fixable(g) ? g : null; } catch (e) { return null; } };
      const rows = courses.map(c => ({c, min: Math.round(st.byCourse[c.id] || 0), tr: window.SBPRO && SBPRO.trend ? SBPRO.trend(c) : null}));
      const down = rows.filter(r => r.tr && r.tr.dir === "down" && r.tr.n >= 2).map(r => Object.assign(r, {drop: r.tr.from - r.tr.cur, u: under(r.c)})).filter(r => r.drop >= 2 || r.u)
        .sort((x, y) => (y.drop + (y.u ? 5 : 0)) - (x.drop + (x.u ? 5 : 0)) || x.min - y.min);
      if (rows.length >= 2 && down.length) {
        const r = down[0], least = rows.every(o => o.c.id === r.c.id || o.min >= r.min), name = courseLabel(r.c), goal = r.u && Number(r.u.g && r.u.g.goal) > 0 ? Number(r.u.g.goal) : 0;
        const say = `${name} got ${r.min ? dur(r.min) + " of" : "no"} study time ${when}${least ? ", the least of your courses" : ""}, and its grade has gone from ${pctTxt(r.tr.from)} to ${pctTxt(r.tr.cur)}${goal ? `, under your goal of ${pctTxt(goal)}` : ""}.`;
        push({key: "course:" + r.c.id, k: "course", cid: r.c.id, min: r.min, say, btn: `Add 2 ${name} Sessions`, tr: r.tr});
      }
    } catch (e) { console.warn("coach: course", e); }
    // 2. The starting-early pattern: start the next graded task today
    try {
      const m = M(), H = m && window.SBGINS && SBGINS.habitsOf ? SBGINS.habitsOf(courses.map(c => m.courseGrade(c))) : null, h = H && H.list.find(x => x.key === "lead" && x.gap > 0);
      if (h) {
        const nx = tasksArr().filter(t => t.status !== "done" && !t.prepFor && !t.breakdownOf && !MILESTONE(t.type) && t.due && t.due > today && Number(t.weight) > 0 && (!t.start || t.start > today) && !(typeof workEntries === "function" && workEntries(t).length)).sort((x, y) => x.due.localeCompare(y.due))[0];
        if (nx) push({key: "early:" + nx.id, k: "early", id: nx.id, say: `Work you started 3 or more days before it was due averaged ${pctTxt(h.a)} (${plural(h.na, "mark")}). Work started the day before averaged ${pctTxt(h.b)} (${plural(h.nb, "mark")}). ${nx.title} is due ${fmtShort(nx.due)}.`, btn: `Start ${cut(nx.title, 32)} Today`});
      }
    } catch (e) { console.warn("coach: early", e); }
    // 3. An exam within 3 weeks with no Prep Plan
    try {
      if (window.SBPREP) {
        const ex = tasksArr().filter(t => MILESTONE(t.type) && !t.prepFor && t.status !== "done" && t.due && t.due >= today && t.due <= addDays(today, 21) && !SBPREP.sessions(t.id).length).sort((x, y) => x.due.localeCompare(y.due))[0];
        if (ex) { const n = dayDiff(today, ex.due); push({key: "prep:" + ex.id, k: "prep", id: ex.id, say: `${ex.title} is ${n === 0 ? "today" : n === 1 ? "tomorrow" : `in ${n} days, on ${fmtShort(ex.due)}`}, and it has no Prep Plan yet.`, btn: "Plan My Prep"}); }
      }
    } catch (e) { console.warn("coach: prep", e); }
    // 4. Best focus hours: move tomorrow's session into them
    try {
      const bh = bestHours(), tmr = addDays(today, 1);
      if (bh) {
        const s = tasksArr().filter(t => t.status !== "done" && t.type === "Study" && t.due === tmr).sort((x, y) => (Number(y.hours) || 0) - (Number(x.hours) || 0))[0];
        const at = s ? pinStart(s, tmr) : null, inBest = at != null && bh.part[3](Math.floor(at / 60));
        const free = s && !inBest ? freeStart(tmr, bh.part, Math.max(15, Math.round((Number(s.hours) || 0.75) * 60))) : null;
        if (s && !inBest && free != null) push({key: "hours:" + s.id, k: "hours", id: s.id, at: free, part: bh.part[1], say: `Your focus sessions in the ${bh.part[1]} last about ${dur(bh.a)}, against ${dur(bh.lowA)} in the ${bh.low[1]} (${plural(bh.total, "session")} in the last 30 days). Tomorrow you have ${s.title}.`, btn: `Move It to ${hhmm(free)} Tomorrow`});
      }
    } catch (e) { console.warn("coach: hours", e); }
    // 5. Planned against actual study time, per course
    try {
      const pl = plannedOf(a, b), rows = Object.keys(pl).filter(c => c && courseOf(c) && !used.has("course:" + c)).map(c => ({c, plan: pl[c], did: Math.round(st.byCourse[c] || 0)}))
        .filter(r => r.plan >= 60 && r.did < r.plan * 0.6).sort((x, y) => (y.plan - y.did) - (x.plan - x.did));
      const r = rows[0];
      if (r) {
        const missed = tasksArr().filter(t => t.status !== "done" && t.type === "Study" && (t.courseId || "") === r.c && t.due && t.due >= a && t.due < today && untilOf(t) >= today);
        const short = Math.min(90, Math.max(30, Math.round((r.plan - r.did) / 15) * 15)), name = cname(r.c);
        push({key: "planned:" + r.c, k: "planned", cid: r.c, ids: missed.map(t => t.id), add: missed.length ? 0 : short,
          say: `You planned ${dur(r.plan)} of ${name} study ${when} and did ${r.did ? dur(r.did) : "none"}.${missed.length ? ` ${plural(missed.length, "session")} ${missed.length === 1 ? "is" : "are"} still open from earlier days.` : ""}`,
          btn: missed.length ? `Move ${missed.length === 1 ? "It" : `${missed.length} Sessions`} to This Week` : `Add a ${fmtMins(short)} ${name} Session`});
      }
    } catch (e) { console.warn("coach: planned", e); }
    return out;
  }

  /* ===== Apply: one undoable batch ===== */
  const applied = () => (Array.isArray(cfg().applied) ? cfg().applied : []).filter(r => r && r.key && r.wk);
  // Plan My Prep opens the planner, and the student may close it again: it counts as applied only once the exam has a Prep Plan
  const made = r => r.k !== "prep" || !!(window.SBPREP && state.tasks[r.id] && SBPREP.sessions(r.id).length);
  const appliedFor = wk => applied().filter(r => r.wk === wk && made(r));
  let UNDO = null;   // {key, wk, changes}
  function lastMark(cid){
    const ts = allTasks().filter(t => (t.courseId || "") === cid && !t.prepFor && markOf(t) != null).sort((x, y) => markAtOf(y) - markAtOf(x));
    return ts[0] ? {id: ts[0].id, title: String(ts[0].title).slice(0, 90), pct: Math.round(markOf(ts[0]) * 10) / 10, at: markAtOf(ts[0])} : null;
  }
  function changesFor(mv){
    const today = todayISO();
    if (mv.k === "course") { const ds = roomDays(2); if (!ds.length) return null; const ts = ds.map(d => sessionTask(mv.cid, d, 45, "course")); return {changes: ts.map(t => ({kind: "task", id: t.id, after: t})), ids: ts.map(t => t.id), days: ds, label: `Added ${plural(ts.length, `${cname(mv.cid)} session`)}, on ${ds.map(dayName).join(" and ")}`}; }
    if (mv.k === "early") { const t = state.tasks[mv.id]; if (!t) return null; const n = clone(t); n.start = today; return {changes: [{kind: "task", id: t.id, after: n}], ids: [t.id], label: `${cut(t.title, 36)} now starts today`}; }
    if (mv.k === "hours") {
      const t = state.tasks[mv.id]; if (!t) return null; const n = clone(t), day = n.due, min = Math.max(15, Math.round((Number(t.hours) || 0.75) * 60));
      n.pins = (Array.isArray(t.pins) ? t.pins : []).filter(p => p && p.date !== day).concat({date: day, s: mv.at, e: mv.at + min});
      if (n.slot) n.slot = `${String(Math.floor(mv.at / 60)).padStart(2, "0")}:${String(mv.at % 60).padStart(2, "0")}`;
      return {changes: [{kind: "task", id: t.id, after: n}], ids: [t.id], label: `${cut(t.title, 36)} moved to ${hhmm(mv.at)} tomorrow`};
    }
    if (mv.k === "planned") {
      if (mv.ids && mv.ids.length) {
        // soonest deadline first, each to a day with room before the exam or assignment it's for
        const ch = [], extra = {};
        mv.ids.map(id => state.tasks[id]).filter(Boolean).sort((x, y) => untilOf(x).localeCompare(untilOf(y))).forEach(t => {
          const d = roomDays(1, today, {until: untilOf(t), min: Math.round((Number(t.hours) || 0.75) * 60), extra})[0]; if (!d) return;
          const n = clone(t); n.due = d; n.start = d; if (n.slot) n.slot = ""; if (t.prepFor && t.due && t.due < today && !n.planDue) n.planDue = t.due; n.pins = (n.pins || []).filter(p => p && p.date >= today); ch.push({kind: "task", id: t.id, after: n});
        });
        return ch.length ? {changes: ch, ids: ch.map(c => c.id), label: `Moved ${plural(ch.length, `${cname(mv.cid)} session`)} into this week`} : null;
      }
      const d = roomDays(1, "", {min: mv.add})[0]; if (!d) return null; const t = sessionTask(mv.cid, d, mv.add, "planned"); return {changes: [{kind: "task", id: t.id, after: t}], ids: [t.id], label: `Added a ${fmtMins(mv.add)} ${cname(mv.cid)} session on ${dayName(d)}`};
    }
    return null;
  }
  function record(mv, wk, ids, extra){
    const rec = Object.assign({key: mv.key, k: mv.k, wk, day: todayISO(), at: Date.now(), cid: mv.cid || (state.tasks[mv.id] || {}).courseId || "", id: mv.id || "", ids: ids || [], title: String((state.tasks[mv.id] || {}).title || "").slice(0, 90)}, extra || {});
    setCfg({applied: applied().filter(r => !(r.key === rec.key && r.wk === wk)).concat([rec]).slice(-24)});
  }
  function apply(key, wk){
    const R = RS(); if (!R) return false;
    const period = {weekStart: wk, weekEnd: R.add(wk, 6)}, mv = movesFor(period).find(m => m.key === key);
    if (!mv) { toast("That move no longer fits your plan."); return false; }
    if (mv.k === "prep") {
      record(mv, wk, [mv.id], {label: `Made a Prep Plan for ${cut(state.tasks[mv.id] ? state.tasks[mv.id].title : "your exam", 40)}`});
      if (dlg.open) dlg.close();
      setTimeout(() => { try { SBPREP.open(mv.id); } catch (e) {} }, 30);
      return true;
    }
    const c = changesFor(mv); if (!c || !c.changes.length) { toast("That move no longer fits your plan."); return false; }
    // what was true when it was applied, for "It reports back"
    const base = {min: mv.min != null ? mv.min : undefined, mark: mv.cid ? lastMark(mv.cid) : null, days: c.days, part: mv.part || "", n: c.ids.length};
    // however it's undone (the notice, Ctrl+Z or this sheet), Coach forgets it too: it can be applied again and isn't reported on
    const forget = () => { setCfg({applied: applied().filter(r => !(r.key === key && r.wk === wk))}); if (UNDO && UNDO.key === key && UNDO.wk === wk) UNDO = null; };
    applyChanges(c.changes, c.label, null, {onUndo: forget}); const step = applyChanges.last;
    record(mv, wk, c.ids, {base, label: c.label, mode: mv.k === "planned" && mv.ids && mv.ids.length ? "move" : "add"});
    UNDO = {key, wk, step, label: c.label};
    return true;
  }
  function undoLast(){
    const u = UNDO; if (!u) return;
    UNDO = null; u.step.undo();
    toast("Put back the way it was.");
  }

  /* ===== It reports back ===== */
  function reportLine(r, period){
    const today = todayISO(), cn = cname(r.cid);
    if (r.k === "course" || r.k === "planned") {
      const ts = (r.ids || []).map(id => state.tasks[id]).filter(Boolean), dn = ts.filter(t => t.status === "done").length;
      if (!ts.length) return `The ${cn} sessions from Coach are no longer in your plan.`;
      let s = `You ${r.mode === "move" ? "moved" : "added"} ${plural(ts.length, `${cn} session`)}`;
      s += dn ? ` and did ${dn === ts.length ? (ts.length === 1 ? "it" : ts.length === 2 ? "both" : "all of them") : `${dn} of them`}.` : ", and none is done yet.";
      const now = Math.round(studyOf(period.weekStart, period.weekEnd < today ? period.weekEnd : today).byCourse[r.cid] || 0);
      if (r.base && r.base.min != null) s += ` ${cn} got ${now ? dur(now) + " of" : "no"} study time ${period.weekEnd < today ? "last week" : "this week"}${now > r.base.min ? `, up from ${r.base.min ? dur(r.base.min) : "none"}` : now < r.base.min ? `, down from ${dur(r.base.min)}` : ", the same as before"}.`;
      const nm = allTasks().filter(t => (t.courseId || "") === r.cid && !t.prepFor && markOf(t) != null && markAtOf(t) > r.at).sort((x, y) => markAtOf(x) - markAtOf(y))[0];
      if (nm) { const p = markOf(nm), b = r.base && r.base.mark; s += ` ${nm.title}: ${pctTxt(p)}${b ? `, ${p > b.pct + 0.5 ? "up" : p < b.pct - 0.5 ? "down" : "level"} ${p > b.pct + 0.5 || p < b.pct - 0.5 ? "from" : "with"} ${pctTxt(b.pct)} on ${b.title}` : ""}.`; }
      else s += ` No new ${cn} mark yet, so it is too early to tell for your grade.`;
      return s;
    }
    if (r.k === "early") {
      const t = state.tasks[r.id]; if (!t) return `${r.title || "That task"} is no longer in your plan.`;
      const first = (typeof workEntries === "function" ? workEntries(t) : []).map(e => e.d).sort()[0];
      let s = `You set ${t.title} to start ${fmtShort(r.day)}.`;
      s += first ? ` Your first work on it was ${fmtShort(first)}, ${dayDiff(first, t.due)} ${Math.abs(dayDiff(first, t.due)) === 1 ? "day" : "days"} before it was due.` : t.status === "done" ? "" : " No time is logged on it yet.";
      const p = markOf(t);
      s += p != null ? ` It got ${pctTxt(p)}.` : t.status === "done" ? " It is done, with no mark yet, so it is too early to tell." : " It is not marked yet, so it is too early to tell.";
      return s;
    }
    if (r.k === "hours") {
      const t = state.tasks[r.id]; if (!t) return `${r.title || "That session"} is no longer in your plan.`;
      const fm = (typeof workEntries === "function" ? workEntries(t) : []).filter(e => e.d === t.due).reduce((x, e) => x + e.min, 0);
      return `You moved ${t.title} to the ${(r.base && r.base.part) || "time you focus best"}. ${t.status === "done" ? `You finished it${fm ? `, with ${dur(fm)} of focus` : ""}.` : t.due < today ? "It is still open." : "It is still ahead."}`;
    }
    if (r.k === "prep") {
      const ex = state.tasks[r.id]; if (!ex) return "";
      const ss = window.SBPREP ? SBPREP.sessions(ex.id) : [], dn = ss.filter(t => t.status === "done").length;
      // opened and closed again: with the exam still ahead the move is offered again, so there is nothing to report
      if (!ss.length) return ex.due && ex.due >= today ? "" : `${ex.title} had no Prep Plan.`;
      let s = `You made a Prep Plan for ${ex.title}: ${dn} of ${ss.length} sessions done so far.`;
      const p = markOf(ex); if (p != null) s += ` It got ${pctTxt(p)}.`;
      return s;
    }
    return "";
  }
  function reportHtml(period){
    const R = RS(); if (!R) return "";
    const from = R.add(period.weekStart, -21), rows = applied().filter(r => r.wk < period.weekStart && r.wk >= from).slice(-5).map(r => reportLine(r, period)).filter(Boolean);
    if (!rows.length) return "";
    return `<div class="cch-back"><p class="cch-k">How your last moves went</p><ul class="cch-list">${rows.map(s => `<li><p>${esc(s)}</p></li>`).join("")}</ul></div>`;
  }

  /* ===== Pro This Week ===== */
  const READY = "studyboard:coach:ready";
  const readyGet = () => { try { const v = JSON.parse(localStorage.getItem(READY) || "{}"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
  function snapReady(){
    if (!window.SBPREP || !SBPREP.pct) return;
    const today = todayISO(), v = readyGet(); let ch = false;
    tasksArr().filter(t => MILESTONE(t.type) && !t.prepFor && t.status !== "done" && t.due && t.due >= today).forEach(t => {
      const p = SBPREP.pct(t); if (p == null) return;
      const o = v[t.id] || (v[t.id] = {}); if (o[today] !== p) { o[today] = p; ch = true; }
      Object.keys(o).filter(d => d < addDays(today, -30)).forEach(d => { delete o[d]; ch = true; });
    });
    Object.keys(v).forEach(id => { if (!state.tasks[id]) { delete v[id]; ch = true; } });
    if (ch) try { localStorage.setItem(READY, JSON.stringify(v)); } catch (e) {}
  }
  const idAt = id => { const n = parseInt(String(id || "").slice(0, 8), 36); return n > 1.5e12 && n < Date.now() + 864e5 ? n : 0; };
  // -> [string]: only real counts, zeros left out
  function proWeek(period){
    const a = period.weekStart, b = period.weekEnd, today = todayISO(), inR = ms => { if (!(ms > 0)) return false; const d = iso(new Date(ms)); return d >= a && d <= b; }, out = [];
    const caps = Object.values(state.files || {}).filter(f => f && f.folderId === "lectures" && inR(Number(f.created))).length;
    if (caps) out.push(`${plural(caps, "class", "classes")} captured`);
    let cards = 0; Object.values(state.decks || {}).forEach(d => (d.cards || []).forEach(c => { if (inR(idAt(c.id))) cards++; }));
    if (cards) out.push(`${plural(cards, "card")} made`);
    try { if (window.SBAUTO && SBAUTO.week) { const w = SBAUTO.week(); if (w.moved) out.push(`Autopilot moved ${plural(w.moved, "session")}${w.kept ? ` and kept ${plural(w.kept, "plan")} on track` : ""}`); } } catch (e) {}
    let qc = 0, tb = 0; const gained = [];
    const rd = readyGet();
    allTasks().filter(t => MILESTONE(t.type) && !t.prepFor).forEach(ex => {
      Object.values(ex.checks && typeof ex.checks === "object" ? ex.checks : {}).forEach(c => { if (c && c.quick && inR(Number(c.quick.at))) qc++; });
      Object.values(ex.tbChecks && typeof ex.tbChecks === "object" ? ex.tbChecks : {}).forEach(c => { if (c && inR(Number(c.at))) tb++; });
      const o = rd[ex.id]; if (!o || ex.status === "done" || !window.SBPREP) return;
      const days = Object.keys(o).filter(d => d >= a && d <= b && d < today).sort(); if (!days.length) return;
      const now = SBPREP.pct(ex), was = o[days[0]];
      if (now != null && now - was >= 1) gained.push(`${ex.title} readiness up from ${was}% to ${now}%`);
    });
    if (qc) out.push(`Quick Check on ${plural(qc, "topic")}`);
    if (tb) out.push(`Teach It Back on ${plural(tb, "topic")}`);
    out.push(...gained.slice(0, 2));
    try { if (window.SBPREP && SBPREP.proof) SBPREP.proof().filter(p => inR(p.at)).slice(0, 2).forEach(p => out.push(`${p.title}: forecast ${p.forecast}%, you got ${p.got}%`)); } catch (e) {}
    try { if (window.SBRUBRIC && SBRUBRIC.proof) SBRUBRIC.proof().filter(p => inR(p.at)).slice(0, 2).forEach(p => out.push(`${p.title}: Rubric Check said about ${p.estimate}%, you got ${p.got}%`)); } catch (e) {}
    return out;
  }
  function proWeekHtml(period){
    if (!isPro() || locked()) return "";
    const L = proWeek(period); if (!L.length) return "";
    return `<section class="wkr-sec cch-pro"><h3>Pro This Week</h3><p style="margin:0">${esc(L.join(". "))}.</p></section>`;
  }

  /* ===== In the Weekly Review ===== */
  const moveLi = (mv, wk) => `<li class="cch-mv"><p>${esc(mv.say)}</p><button type="button" class="btn small cch-apply" data-act="coach-apply" data-id="${esc(mv.key)}" data-wk="${esc(wk)}">${esc(mv.btn)}</button></li>`;
  const doneLi = (r, wk) => `<li class="cch-mv is-done"><p>${esc(String(r.label || "Applied").replace(/^Opened Plan My Prep for/, "Made a Prep Plan for").replace(/\.$/, ""))}.</p><p class="cch-done mini">Applied ${esc(fmtShort(r.day))}.${UNDO && UNDO.key === r.key && UNDO.wk === wk ? ` <button type="button" class="link-btn" data-act="coach-undo">Undo</button>` : ""}</p></li>`;
  function reviewHtml(period){
    const wk = period.weekStart, did = appliedFor(wk), mv = movesFor(period), back = reportHtml(period), n = did.length + mv.length;
    if (!n && !back) return "";
    const title = n ? `${n === 1 ? "1 Move" : `${n} Moves`} for Next Week` : "Coach";
    let list = "";
    if (n) {
      const doneH = did.map(r => doneLi(r, wk)).join("");
      if (locked() && mv.length > 1 && !did.length) list = `<ul class="cch-list">${moveLi(mv[0], wk)}</ul>` + SBPRO.lockedLook(`<ul class="cch-list">${mv.slice(1).map(m => `<li class="cch-mv"><p>${esc(m.say)}</p><span class="btn small">${esc(m.btn)}</span></li>`).join("")}</ul>`, {feature: "coach", say: `${mv.length - 1 === 1 ? "One more move" : `${mv.length - 1} more moves`} from your own week, with Coach in Studyboard Pro.`, why: "Coach is part of Studyboard Pro: moves for next week from your own study time, grades and focus, each one tap to apply."});
      else if (locked() && did.length) list = `<ul class="cch-list">${doneH}</ul>` + (mv.length ? SBPRO.lockedLook(`<ul class="cch-list">${mv.map(m => `<li class="cch-mv"><p>${esc(m.say)}</p><span class="btn small">${esc(m.btn)}</span></li>`).join("")}</ul>`, {feature: "coach", say: "More moves from your own week, with Coach in Studyboard Pro.", why: "Coach is part of Studyboard Pro: moves for next week from your own study time, grades and focus, each one tap to apply."}) : "");
      else list = `<ul class="cch-list">${doneH}${mv.map(m => moveLi(m, wk)).join("")}</ul>`;
    }
    return `<section class="wkr-sec cch" id="wkrCoach" tabindex="-1" aria-labelledby="cchH"><h3 id="cchH">${esc(title)}</h3>${n ? `<p class="mini cch-sub">From your own study time, grades and focus. Each one changes your plan in one step, and Undo puts it back.</p>` : ""}${list}${back}</section>`;
  }

  /* ===== In Grades: Your Patterns ===== */
  // The same time-against-grade finding as a row, with the same button, and Fix This Grade when the course is under its goal
  function patternRow(){
    const R = RS(); if (!R) return null;
    const wk = R.monday(todayISO()), did = appliedFor(wk).find(r => r.k === "course"), mv = did ? null : movesFor({weekStart: wk, weekEnd: R.add(wk, 6)}).find(m => m.k === "course");
    if (did) return `<li class="cch-row"><b>Study Time and Grade</b><span>${esc(did.label || "")}. Applied ${esc(fmtShort(did.day))} from Coach.</span></li>`;
    if (!mv) return null;
    let fix = "";
    try { const m = M(), c = courseOf(mv.cid), gr = m && c ? m.courseGrade(c) : null; if (gr && window.SBFIX && SBFIX.fixable(gr)) fix = `<button type="button" class="btn small" data-act="fix-grade" data-id="${esc(mv.cid)}">Fix This Grade</button>`; } catch (e) {}
    const btn = `<button type="button" class="btn small gi-hab-do" data-act="coach-apply" data-id="${esc(mv.key)}" data-wk="${esc(wk)}">${esc(mv.btn)}</button>`;
    return `<li class="cch-row"><b>Study Time and Grade</b><span>${esc(mv.say.replace(/ (this|last) week/, " this week"))}</span><span class="cch-acts">${btn}${fix}</span></li>`;
  }

  /* Opening Coach: the Weekly Review, at its Coach section */
  function open(){
    if (!window.SBREVIEW) return;
    if (dlg.open) dlg.close();
    SBREVIEW.open(true);
    // (at once, before the sheet is first drawn, so it doesn't open at its top and then jump; and again once it has settled)
    const toCoach = () => { const el = dlg.open && dlg.querySelector("#wkrCoach"); if (el) { try { el.scrollIntoView({block: "start"}); } catch (e) {} el.focus({preventScroll: true}); } };
    toCoach(); setTimeout(toCoach, 60);
  }

  hook("act", (a, el) => {
    if (a === "coach-apply") {
      const fromReview = !!(el && el.closest && el.closest(".wkr-sheet"));
      if (apply(el.dataset.id, el.dataset.wk) && fromReview && window.SBREVIEW && SBREVIEW.redraw) SBREVIEW.redraw();
      scheduleRender();
      return true;
    }
    if (a === "coach-undo") { undoLast(); if (window.SBREVIEW && SBREVIEW.redraw) SBREVIEW.redraw(); scheduleRender(); return true; }
    if (a === "coach-open") { open(); return true; }
    return false;
  });
  let snapDay = "";
  hook("render", () => { const d = todayISO(); if (snapDay === d) return; snapDay = d; setTimeout(() => { try { snapReady(); } catch (e) {} }, 1500); });
  dlg.addEventListener("close", () => { UNDO = null; });

  const css = document.createElement("style");
  css.textContent = `
.cch-list{list-style:none;margin:6px 0 0;padding:0;display:grid;gap:10px}
.cch-mv{display:grid;gap:6px;justify-items:start;border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--surface)}
.cch-mv p{margin:0}
.cch-mv .btn{max-width:100%;white-space:normal;text-align:left}
.cch-sub{margin:0}
.cch-done{margin:0}
.cch-back{margin-top:12px}
.cch-k{margin:0;font-weight:700}
.cch-back .cch-list li{border-left:3px solid var(--line);padding:2px 0 2px 10px}
.cch-back .cch-list p{margin:0}
.cch .pro-peek{margin-top:10px}
.cch-row .cch-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px}
`;
  document.head.appendChild(css);

  window.SBCOACH = {moves: movesFor, reviewHtml, proWeek, proWeekHtml, reportHtml, reportLine, patternRow, open, apply, applied};
})();
