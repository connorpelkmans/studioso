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
  // inp: {today, tasks, off: {date: 1}, cap: {date: free study hours}, dh (hours on a day missing from cap), horizon,
  //   only (a date: just what is planned that day, for Take a Day Off),
  //   replanExam(exam, why) -> {ok, changes: [{kind:"task", id, after}]} | {ok:false}: the app's own Catch Up plan. Autopilot never
  //   applies it: it only counts the sessions that plan would hold, and when that is more than the plan has now, asks (asked)}
  // out: {changes (one batch), moves: [{id, title, from, to, kind, why, g, gt, gk, h, sk, topic}], short: [{id, title, kind, text, g}],
  //   exams: [{id, why, missed}], asked: [{id, title, add, have, why}],
  //   groups: [{id, title, kind, n, missed, fits, until, perDay (minutes), days: [{d, b, a}] (soft minutes planned that day before → after)}]}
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
    // Real work due sooner (overdue, today or tomorrow) takes its time first, so a moved step or study task doesn't push
    // it out of the day (Today's Plan ranks a moved item as due that day, ahead of what is really due). Only when no day
    // before its deadline has room after that work does it go where it would otherwise.
    const tmr = add(today, 1), firm = {};
    orig.filter(t => open(t) && isDate(t.due) && t.due <= tmr && !kindOf(t) && !isMs(t) && !t.breakdownParent && !orig.some(x => x.breakdownOf === t.id))
      .forEach(t => { const d = t.due < today ? today : t.due; firm[d] = (firm[d] || 0) + hrs(t) * (1 - Math.min(100, Math.max(0, Number(t.pct) || 0)) / 100); });
    const capOf = d => isOff(d) ? 0 : cap[d] != null ? Math.max(0, Number(cap[d]) || 0) : dh;
    const roomOf = f => d => capOf(d) - (used[d] || 0) - (f ? firm[d] || 0 : 0);
    // The first day it fits, or else the lightest day with at least half an hour free
    const pickBy = (room, cands, h) => cands.find(d => d >= today && !isOff(d) && room(d) >= Math.max(0.25, Math.min(h, NEED)) - 1e-9) || cands.filter(d => d >= today && !isOff(d) && room(d) >= 0.5 - 1e-9).sort((a, b) => room(b) - room(a) || (a < b ? -1 : 1))[0];
    const pick = (cands, h) => pickBy(roomOf(true), cands, h) || pickBy(roomOf(false), cands, h);
    const place = (t, d, kind, why, grp) => {
      const a = Object.assign({}, t, {due: d});
      if (kind === "step" || kind === "prep" || (a.start && a.start > d)) a.start = d;
      if (a.slot) a.slot = "";
      use(t, -1); use(a, 1); T[t.id] = a;
      out.changes.push({kind: "task", id: t.id, after: a});
      out.moves.push(Object.assign({id: t.id, title: t.title, from: t.due, to: d, kind, why, h: hrs(t)}, grp, kind === "prep" ? {sk: t.kind || "", topic: t.topic || ""} : {}));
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
        const d = pick(k.due >= today ? laterFirst(k.due, hi, lo) : forward(lo, hi), hrs(k));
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
    out.moves.forEach(m => { const g = G[m.g] || (G[m.g] = {id: m.g, title: m.gt, kind: m.gk, n: 0, missed: 0, fits: true, until: "", perDay: 0, dd: new Set()}); g.n++; if (m.from && m.from < today) g.missed++; [m.from, m.to].forEach(d => { if (isDate(d) && d >= today) g.dd.add(d); }); });
    out.short.forEach(s => { if (G[s.g]) G[s.g].fits = false; });
    Object.values(G).forEach(g => {
      g.days = [...g.dd].sort().slice(0, 7).map(d => ({d, b: Math.round((used0[d] || 0) * 60), a: Math.round((used[d] || 0) * 60)}));
      delete g.dd;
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

  // Free study hours per day, as Today's Plan counts them (availability, or daily hours less long class days); none on a day off
  function capMap(from, to){
    const out = {}, dh = dailyHours(); let AD = null, B = {m: {}};
    try { if (availActive()) AD = availDays(from, to); } catch (e) {}
    const keep = BUSY_CACHE; try { B = busyDays(from, to); } catch (e) {} finally { BUSY_CACHE = keep; }
    for (let d = from, i = 0; d <= to && i < 60; d = addDays(d, 1), i++) out[d] = dayIsOff(d) ? 0 : Math.min(dh * busyFactor(B.m[d] || 0), AD && AD[d] != null ? AD[d] : Infinity);
    return out;
  }
  function compute(only){
    const today = todayISO(), off = {};
    Object.keys(offMap()).forEach(d => { if (d >= today && offMap()[d]) off[d] = 1; });
    return AP.plan({today, tasks: tasksArr(), off, cap: capMap(today, addDays(today, AP.HORIZON + 21)), dh: dailyHours(), only,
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
  const slim = m => ({id: m.id, k: m.kind || "", title: String(m.title || "Untitled").slice(0, 90), from: m.from || "", to: m.to || "", why: String(m.why || "").slice(0, 120)});
  const slimS = s => ({title: String(s.title || "Untitled").slice(0, 90), text: String(s.text || "").slice(0, 200)});
  function record(kind, res, extra){
    const r = Object.assign({day: todayISO(), id: uid(), kind, n: res.moves.length, added: res.moves.filter(m => !m.from && m.to).length, moves: res.moves.slice(0, 60).map(slim), short: res.short.slice(0, 12).map(slimS), seen: false, at: Date.now()}, extra || {});
    setCfg({run: r});
    return r;
  }
  function moveNow(res){
    const r = record("done", res);
    if (res.changes.length) { const u = apply(res); lsSet({id: r.id, before: u.before, post: u.post}); } else lsSet(null);
    scheduleRender();
    return r;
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
    toast(`Autopilot moved ${things(r.n)}.`, undo);
  }
  function undo(){
    const u = lsGet(), r = runRec();
    if (!u || !r || u.id !== r.id || r.undone) { toast("Undo isn't available on this device. Each change is listed in See What Changed."); return; }
    const back = [], kept = [];
    (u.before || []).forEach(b => { if (sig(state.tasks[b.id] || null) === u.post[b.id]) back.push(b); else kept.push(b.id); });
    if (back.length) applyChanges(back, null);
    lsSet(null);
    setCfg({run: Object.assign({}, r, {undone: true, seen: true})});
    if (dlg.open && dlg.querySelector(".ap-sheet")) dlg.close();
    scheduleRender();
    toast(kept.length ? `Undone, except ${things(kept.length)} you changed since.` : "Undone. Everything is back where it was.");
  }

  /* Today's Plan: one quiet line */
  // "rescheduled 4 things and added 3 study sessions": new sessions aren't counted as moves
  const didText = r => { const add = Math.min(r.n, Number(r.added) || 0), mv = r.n - add;
    return [mv ? `rescheduled ${things(mv)}` : "", add ? `added ${add} study session${add === 1 ? "" : "s"}` : ""].filter(Boolean).join(" and "); };
  // when it ran, in the student's words (it runs on the first open of the day, so usually "this morning")
  const whenText = at => { const h = new Date(at || 0).getHours(); return h < 5 ? "last night" : h < 12 ? "this morning" : h < 17 ? "this afternoon" : "this evening"; };
  // A prep session's title in plain words: "BIOL 1200 Midterm Exam: Cardiovascular system (learn)" → "Learn: Cardiovascular system"
  const KINDW = {learn: "Learn", cards: "Flashcards", questions: "Practice questions", recall: "Recall", recap: "Recap", practice: "Practice"};
  const plainTitle = mv => { const t = String(mv.title || "Untitled"); if (mv.k !== "prep") return t; const m = /^.+?: (.+) \(([a-z ]+)\)$/.exec(t); return m ? `${KINDW[m[2]] || m[2].charAt(0).toUpperCase() + m[2].slice(1)}: ${m[1]}` : t.replace(/^[^:]{3,80}: (?=Light review)/, ""); };
  function lineHtml(){
    try {
      const today = todayISO(), parts = [];
      // A day off plans no study time, but what is really due today stays listed here rather than vanishing from the plan
      if (dayIsOff(today)) { const due = dueOn(today); parts.push(`<div class="ap-line ap-offday" role="status"><span class="ap-t"><b>Today is a day off.</b> ${due.length ? "No study time is planned today." : "Nothing is planned today."}</span> <span class="ap-a"><button type="button" class="link-btn" data-act="ap-dayoff" data-id="${esc(today)}">Undo Day Off</button></span>${due.length ? `<div class="ap-due"><span class="mini">Still due today</span><ul>${due.map(t => `<li><button type="button" class="link-btn" data-act="edit-task" data-id="${esc(t.id)}">${esc(t.title)}</button>${t.time ? ` <span class="mini">${esc(fmtTime(t.time))}</span>` : ""}</li>`).join("")}</ul></div>` : ""}</div>`); }
      const r = runRec();
      if (!locked() && r && r.day === today && !r.seen && !r.undone && (r.n || (r.short || []).length) && (r.kind === "ask" ? mode() === "ask" : true)) {
        const k = (r.short || []).length, sep = ` <span aria-hidden="true">·</span> `;
        let t, a;
        if (r.kind === "ask" && r.n) { t = `Autopilot can move ${things(r.n)} to fit your plan.`; a = `<button type="button" class="link-btn" data-act="ap-open">See What Changes</button>${sep}<button type="button" class="link-btn" data-act="ap-apply">Apply</button>${sep}<button type="button" class="link-btn" data-act="ap-dismiss">Not Now</button>`; }
        else if (r.n) { t = `Autopilot ${didText(r)} ${whenText(r.at)}.`; a = `<button type="button" class="link-btn" data-act="ap-open">See What Changed</button>${lsGet() && lsGet().id === r.id ? `${sep}<button type="button" class="link-btn" data-act="ap-undo">Undo</button>` : ""}`; }
        else { t = `Autopilot couldn't find time for ${things(k)} before ${k === 1 ? "its deadline" : "their deadlines"}.`; a = `<button type="button" class="link-btn" data-act="ap-open">See Why</button>`; }
        parts.push(`<div class="ap-line" role="status" data-kind="${esc(r.kind)}"><span class="ap-t">${esc(t)}</span> <span class="ap-a">${a}${r.kind === "ask" && r.n ? "" : `<button type="button" class="icon-btn sm" data-act="ap-dismiss" aria-label="Dismiss">${CLOSE}</button>`}</span></div>`);
      }
      return parts.join("");
    } catch (e) { console.warn("autopilot line", e); return ""; }
  }
  const offBtn = () => { const d = todayISO(), on = dayIsOff(d); return `<button type="button" class="pf-link ap-off-btn" data-act="ap-dayoff" data-id="${esc(d)}" aria-pressed="${on}">${on ? "Undo Day Off" : "Take Today Off"}</button>`; };
  // In the Calendar's day sheet (Crunch Forecast)
  function dayRow(date){
    if (!date || date < todayISO()) return "";
    const on = dayIsOff(date);
    return `<div class="ap-dayrow"><span class="mini">${on ? "A day off: no study time is planned, and it counts as a rest day." : "A day off plans no study time and counts as a rest day."}</span><button type="button" class="btn small" data-act="ap-dayoff" data-id="${esc(date)}" aria-pressed="${on}">${on ? "Undo Day Off" : "Take This Day Off"}</button></div>`;
  }

  /* See What Changed */
  const MODES = [["on", "On"], ["ask", "Ask Me First"], ["off", "Off"]];
  const modeSeg = () => `<div class="segb" role="group" aria-label="Autopilot">${MODES.map(([k, l]) => `<button type="button" data-act="ap-mode" data-id="${k}" aria-pressed="${mode() === k}">${l}</button>`).join("")}</div>`;
  function openChanges(){
    if (locked()) { proSheet(); return; }
    const r = runRec(), today = todayISO(), cur = r && r.day === today ? r : null, ask = !!(cur && cur.kind === "ask" && !cur.seen);
    const when = d => d ? fmtDate(d) : "";
    const moves = cur ? cur.moves || [] : [], short = cur ? cur.short || [] : [];
    const canUndo = !!(cur && cur.kind === "done" && !cur.undone && lsGet() && lsGet().id === cur.id);
    const lead = !cur ? "Nothing has run yet today. Autopilot runs once a day, the first time you open Studyboard." : cur.undone ? "Today's changes were undone." : ask ? "Nothing has moved yet. Apply to make these changes." : moves.length ? "Each change, and why. Real due dates, school sync and classes never move." : "Nothing needed moving today.";
    const rows = moves.map(m => `<li><b>${esc(plainTitle(m))}</b><span class="mini">${m.from && m.to ? `${esc(when(m.from))} → ${esc(when(m.to))}` : m.to ? `New on ${esc(when(m.to))}` : `Removed from ${esc(when(m.from))}`}</span><span class="mini">${esc(m.why)}</span></li>`).join("");
    const shorts = short.map(s => `<li><b>${esc(s.title)}</b><span class="mini">${esc(s.text)}</span></li>`).join("");
    openSheet(`<div class="sheet ap-sheet">${head(ask ? "What Would Change" : "What Changed")}<div class="sheet-body">
      <p class="mini" style="margin:0 0 10px">${esc(lead)}</p>
      ${rows && !(cur && cur.undone) ? `<ul class="ap-list">${rows}</ul>` : ""}
      ${shorts ? `<h3 class="fsec">Couldn't Fit</h3><ul class="ap-list">${shorts}</ul>` : ""}
      <div class="ap-mode"><span><b>Autopilot</b><span class="mini">On moves things for you. Ask Me First shows them here first.</span></span>${modeSeg()}</div>
    </div><div class="sheet-foot"><button type="button" class="btn" data-act="close">Close</button><span class="spacer"></span>${canUndo && moves.length ? `<button type="button" class="btn" data-act="ap-undo">Undo All</button>` : ""}${ask && moves.length ? `<button type="button" class="btn" data-act="ap-dismiss">Not Now</button><button type="button" class="btn primary" data-act="ap-apply">Apply</button>` : ""}</div></div>`);
    if (cur && cur.kind === "done" && !cur.seen) setCfg({run: Object.assign({}, cur, {seen: true})});
  }
  const proSheet = () => { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet("Autopilot is part of Studyboard Pro: missed study sessions and steps move to your next free time overnight, and Today's Plan tells you once."); };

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
    if (locked()) { toast(`${label} is a day off. ${things(here)} ${here === 1 ? "is" : "are"} still planned that day.`, undoOff, {label: "Move Them", fn: proSheet}); return; }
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

  /* Settings > Study */
  hook("menu", () => {
    if (locked()) return `<button type="button" data-act="ap-pro" data-group="study"><span>Autopilot ${PRO_BADGE}<span class="sub">Moves missed study sessions and steps into your next free time overnight, then tells you once.</span></span></button>`;
    return `<div class="cap-row sb-wide ap-set" data-group="study"><span style="flex:1;font-weight:600;min-width:12rem">Autopilot${tagPro() ? " " + PRO_BADGE : ""}<span class="sub">Reschedules missed study sessions into your free time. Due dates never move.</span></span>${modeSeg()}</div>`;
  });
  hook("act", (act, el, id) => {
    if (!act || act.slice(0, 3) !== "ap-") return false;
    switch (act) {
      case "ap-open": openChanges(); return true;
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
        toast(m === "on" ? "Autopilot is on. It runs once a day, the first time you open Studyboard." : m === "ask" ? "Autopilot will ask before moving anything." : "Autopilot is off. Catch Up cards are back on Today's Plan.");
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
  if (window.SBPRO) SBPRO.addFeature({id: "autopilot", name: "Autopilot", where: "On Today's Plan: missed sessions and steps move overnight. Settings, Study.", act: "ap-open", icon: '<path d="M3 12h4l3-8 4 16 3-8h4"/>'});
  SBAUTOPILOT = {handles, lineHtml, offBtn, dayRow, open: openChanges, run: tick, compute, toggleOff, core: AP};
  window.SBAUTOPILOT = SBAUTOPILOT;
})();
