/* ===== module: 99-fix-grade.js ===== */
/* Fix This Grade (Pro; after the free weeks, one free use a month for each course: PLAN.runsLeft("fix", course id)).
   - Entry: a "Fix This Grade" button on a course's Grades tab, under Target Grade, while the course is under its goal (or needs better
     than its average so far on the rest to reach it). No AI: everything is worked out on the device from the student's own data.
   - The sheet says, in order:
     1. Where you are: the current grade and its letter, the goal, the average needed on what's left, and how much of the course is
        still to come. All from the Grades tab's own math (SBGRADES.math.courseGrade: weights, category weights, drop rules, bonus).
     2. Why: the course points lost so far (an item worth 25% marked 78% lost 25 × 22% = 5.5 of the course's 100 points), grouped by
        type (Exams, Quizzes, Labs, Assignments, and Missed work), largest first, each item with its weight and mark. The points are
        the ones Where Your Points Went counts (SBGINS.lostOf), so dropped marks are left out and kept ones carry their real weight.
     3. Habits, only when the data is there: marks on work started 3 or more days before it was due against work started the day
        before or on the day, from the start dates Studyboard records (first focus or logged minutes, or the first move out of To Do;
        the same as Your Patterns). This course's marks when each side has 2 or more, else all courses'; left out with fewer than 2
        on a side, or when starting early didn't go with marks at least 5 points better.
     4. A plan: study sessions for the graded work still to come in this course with the biggest payoff (its share of the course ×
        the room above the student's usual mark on that kind of work), at most 3 items, sooner due dates placed first. Each gets 1 to
        3 sessions of up to an hour (fewer when an Exam Prep plan or an earlier Fix This Grade already has sessions for it), spread
        over the 14 days before it's due, in free time inside the student's study hours (Availability > Study Time) with classes,
        events, availability blocks, days off and other pinned study around them (availFreeDay, as Today's Plan uses), within the
        day's study budget. "Add N Sessions to My Calendar" makes them Study tasks pinned at those times, in one step with Undo.
   - It never says how likely anything is: only the numbers above.
   - Upgrade prompts (C): on the free plan, after the course's free use this month, the Pro sheet opens by itself on that course's
     Grades tab (reason "goal"); and in the 14 days before a final exam (reason "finals"). Each at most once a day (settings.upPrompts,
     synced), never over another sheet, never in a guest preview or Exam Mode, and not within 30 minutes of another Pro sheet.
   The pure part is between FIXG-START and FIXG-END (tests/fix-grade.test.js). */
(() => {
/*FIXG-START*/
const FIXG = (() => {
  const isN = v => v != null && v !== "" && isFinite(Number(v));
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
  const dn = s => { const [y, m, d] = String(s).split("-").map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };
  const fromDn = n => new Date(n * 864e5).toISOString().slice(0, 10);
  const add = (s, n) => fromDn(dn(s) + n);
  const HAB_MIN = 2, HAB_GAP = 5, LEAD = 14, MAX_ITEMS = 3, MIN_LEN = 30, PREF = 15 * 60;

  /* 2. Why. rows: [{id, title, cat, w (share of the course, %), pct (mark, %), pts (course points lost), late (of them, to a late
     penalty), missed}] -> groups by type (missed work on its own), largest first, items largest first; total */
  function why(rows){
    const g = {};
    (rows || []).forEach(r => { if (!r || !(Number(r.pts) > 0)) return; const k = r.missed ? "missed" : r.cat || "Other"; (g[k] = g[k] || {key: k, pts: 0, items: []}); g[k].pts += Number(r.pts); g[k].items.push(r); });
    const groups = Object.values(g).filter(x => x.pts >= 0.05).map(x => Object.assign(x, {items: x.items.sort((a, b) => b.pts - a.pts)})).sort((a, b) => b.pts - a.pts);
    return {groups, total: groups.reduce((s, x) => s + x.pts, 0)};
  }

  /* 3. Habits. marks: [{pct, lead (days from first working on it to its due date, or null)}]. Null when either side has fewer
     than HAB_MIN, or starting early didn't go with marks at least HAB_GAP points better. */
  function habit(marks, o){
    o = o || {};
    const min = o.min || HAB_MIN, gap = o.gap == null ? HAB_GAP : o.gap;
    const L = (marks || []).filter(m => m && isN(m.pct) && isN(m.lead));
    const early = L.filter(m => Number(m.lead) >= 3), late = L.filter(m => Number(m.lead) <= 1);
    if (early.length < min || late.length < min) return null;
    const a = mean(early.map(m => Number(m.pct))), b = mean(late.map(m => Number(m.pct)));
    if (a - b < gap) return null;
    return {early: a, late: b, ne: early.length, nl: late.length, gap: a - b};
  }

  /* 4a. What to work on. cands: [{id, title, type, due, share (% of the course), expect (the usual mark on that kind of work, %),
     have (sessions it already has)}]. payoff: course points between the usual mark and full marks (share × room). The biggest
     payoffs (sooner due date on a tie) are kept, then put in due-date order, so sooner deadlines get the first free time. k: the
     sessions it gets, 1 for every 2 points of payoff, 1 to 3, less the ones it already has. */
  function pick(cands, today, o){
    o = o || {};
    const horizon = o.horizon || 21;
    return (cands || []).filter(c => c && c.due && c.due > today && dn(c.due) - dn(today) <= horizon && Number(c.share) > 0).map(c => {
      const expect = isN(c.expect) ? clamp(Number(c.expect), 0, 100) : 75, room = 100 - expect, payoff = Number(c.share) * room / 100;
      const want = clamp(Math.round(payoff / 2), 1, 3);
      return Object.assign({}, c, {expect, room, payoff, want, k: Math.max(0, want - (Number(c.have) || 0))});
    }).filter(c => c.payoff >= 0.1).sort((a, b) => b.payoff - a.payoff || a.due.localeCompare(b.due)).slice(0, o.max || MAX_ITEMS)
      .sort((a, b) => a.due.localeCompare(b.due) || b.payoff - a.payoff);
  }

  // free windows [{s, e}] (minutes) less the taken intervals and a break on each side
  function carve(windows, taken, brk){
    let out = (windows || []).map(w => [w.s, w.e]);
    (taken || []).forEach(t => { const a = t.s - brk, b = t.e + brk; out = out.flatMap(([x, y]) => b <= x || a >= y ? [[x, y]] : [[x, Math.min(y, a)], [Math.max(x, b), y]].filter(([p, q]) => q - p >= 5)); });
    return out.map(([s, e]) => ({s, e}));
  }
  // a time for a session of len minutes (down to MIN_LEN when the day's budget is short): the first start at or after PREF (after
  // class hours) that fits, else the earliest that fits. null when nothing fits.
  function fit(windows, len, room){
    const L = Math.min(len, Math.floor(room / 5) * 5);
    if (!(L >= MIN_LEN)) return null;
    const up5 = m => Math.ceil(m / 5) * 5;
    const ws = (windows || []).map(w => ({s: up5(w.s), e: w.e})).filter(w => w.e - w.s >= L);
    for (const w of ws) { const s = up5(Math.max(w.s, PREF)); if (s + L <= w.e) return {s, e: s + L, min: L}; }
    return ws.length ? {s: ws[0].s, e: ws[0].s + L, min: L} : null;
  }
  /* 4b. When. items: pick()'s, in order. o: {today, len (minutes), lead, day(date) -> {windows: [{s, e}], room (minutes left in
     the day's study budget)}}. Each item's sessions are spread over the days from `lead` days before it's due to the day before
     (today at the earliest), one Fix This Grade session a day at most. -> {sessions: [{id, date, s, e, min}], short: [{id, want, got}]} */
  function place(items, o){
    const len = o.len || 60, lead = o.lead || LEAD, taken = {}, sessions = [], short = [], cache = {};
    const dayOf = d => cache[d] || (cache[d] = o.day(d) || {windows: [], room: 0});
    (items || []).forEach(it => {
      if (!(it.k > 0)) return;
      const last = add(it.due, -1), first = [o.today, add(it.due, -lead)].sort()[1], days = [];
      for (let d = first; d <= last && days.length < 60; d = add(d, 1)) days.push(d);
      let got = 0; const mine = new Set();
      for (let i = 0; i < it.k && days.length; i++) {
        const at = Math.min(days.length - 1, Math.floor((i + 0.5) * days.length / it.k));
        for (let j = 0; j < days.length * 2; j++) {
          const idx = at + (j % 2 ? -Math.ceil(j / 2) : j / 2); if (idx < 0 || idx >= days.length) continue;
          const d = days[idx]; if (mine.has(d) || taken[d]) continue;
          const D = dayOf(d), sl = fit(D.windows, len, Number(D.room) || 0);
          if (!sl) continue;
          taken[d] = true; mine.add(d); got++;
          sessions.push({id: it.id, date: d, s: sl.s, e: sl.e, min: sl.min});
          break;
        }
      }
      if (got < it.k) short.push({id: it.id, want: it.k, got});
    });
    sessions.sort((a, b) => a.date.localeCompare(b.date) || a.s - b.s);
    return {sessions, short};
  }
  return {why, habit, pick, place, carve, fit, HAB_MIN, HAB_GAP, LEAD, MIN_LEN};
})();
/*FIXG-END*/

const M = () => window.SBGRADES && SBGRADES.math;
const plan = () => (typeof PLAN !== "undefined" && PLAN ? PLAN : null);
const locked = () => !!(window.SBPRO && SBPRO.locked());
const left = cid => { try { return plan().runsLeft("fix", cid); } catch (e) { return 0; } };
const r1 = v => Math.round(v * 10) / 10;
const ptsTxt = v => `${r1(v)} ${r1(v) === 1 ? "pt" : "pts"}`;
const WHY = "Fix This Grade shows where the points went and plans study sessions to close the gap.";
const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/></svg>';

// A course under its goal now, or needing better than its average so far on the rest to reach it (the goal note's own test)
function fixable(gr){
  const m = M(); if (!m || !gr || gr.g.pf || gr.unw || gr.done || gr.current == null || gr.g.goal == null || !gr.ts.length) return false;
  const n = gr.need(gr.g.goal); if (n == null || n <= 0) return false;
  return gr.current < gr.g.goal - 0.05 || !!(m.goalShort && m.goalShort(gr));
}

/* Daily-limited upgrade prompts (C): the Pro sheet with a reason, so studyboard_upgrade_stats counts it */
const UP_GAP = 30 * 60000;
const upSeen = () => (state.settings && state.settings.upPrompts && typeof state.settings.upPrompts === "object" ? state.settings.upPrompts : {});
function upAllowed(id){
  const L = plan(); if (!L || !L.paywall() || !L.settled() || L.isPro()) return false;
  if (typeof inPreview === "function" && inPreview()) return false;
  // a browser driven by a test never gets it (it would cover what the test taps), unless the test asks for it
  if (navigator.webdriver && !window.__SB_UPPROMPT_TEST) return false;
  try { if (window.SBEXAM && SBEXAM.current && SBEXAM.current()) return false; } catch (e) {}
  if (dlg.open || document.querySelector("dialog[open]")) return false;
  if (upSeen()[id] === todayISO()) return false;
  try { if (Date.now() - (Number(localStorage.getItem("studyboard:proShownAt")) || 0) < UP_GAP) return false; } catch (e) {}
  return true;
}
function upShow(id, reason){
  if (!upAllowed(id)) return false;
  state.settings = Object.assign({}, state.settings, {upPrompts: Object.assign({}, upSeen(), {[id]: todayISO()})}); saveSettings();
  plan().openSheet(reason);
  return true;
}
const goalReason = c => `“${courseLabel(c)}” is under your goal. ${WHY} Unlimited, for every course, with Studyboard Pro.`;
const FINALS_REASON = "Finals week: Fix This Grade for all your courses, plus the Exam Day Forecast and Mock Exams for your finals, with Studyboard Pro.";
// A final exam (an exam with "final" in its title) in the next 14 days
function finalsSoon(){
  const today = todayISO(), end = addDays(today, 14);
  return tasksArr().some(t => t.type === "Exam" && !t.prepFor && t.status !== "done" && /\bfinal\b/i.test(t.title || "") && t.due && t.due >= today && t.due <= end);
}
let upT = 0;
function upSoon(){
  clearTimeout(upT);
  upT = setTimeout(() => {
    try {
      // the course's Grades tab, under goal, its free use spent: on that tab only
      const el = document.querySelector("[data-fix-cid][data-fix-up]"), c = el && courseOf(el.dataset.fixCid);
      if (c && upShow("goal", goalReason(c))) return;
      if (finalsSoon()) upShow("finals", FINALS_REASON);
    } catch (e) { console.warn("fix-grade prompt", e); }
  }, 1200);
}
hook("render", () => { if (locked()) upSoon(); });

/* The button on the Grades tab */
function btnHtml(gr){
  try {
    if (!fixable(gr) || (typeof inPreview === "function" && inPreview())) return "";
    const cid = gr.c.id, lk = locked(), n = lk ? left(cid) : Infinity, again = lk && usedToday(cid), gone = lk && n <= 0 && !again;
    const tag = !lk ? (typeof tagPro === "function" && tagPro() ? ` ${PRO_BADGE}` : "") : gone ? ` ${PRO_BADGE}` : again ? "" : ` <span class="mini fx-free">1 free this month</span>`;
    const sub = gone ? `Your free Fix This Grade for ${esc(courseLabel(gr.c))} this month is used. Pro has it for every course, any time.` : "See where the points went, and get study sessions that fit your week.";
    return `<div class="fx-row" data-fix-cid="${esc(cid)}"${gone ? " data-fix-up" : ""}><button type="button" class="btn small fx-btn" data-act="fix-grade" data-id="${esc(cid)}">${ICON}<span>Fix This Grade</span>${tag}</button><span class="mini fx-sub">${sub}</span></div>`;
  } catch (e) { console.warn("fix-grade", e); return ""; }
}

/* Opening it: Pro and the free weeks always; the free plan once a month for each course (opened again the same day for free) */
const K_DAY = "studyboard:fixDay";
const usedToday = cid => { try { const o = JSON.parse(localStorage.getItem(K_DAY) || "{}") || {}; return o[cid] === todayISO(); } catch (e) { return false; } };
const markToday = cid => { try { const o = JSON.parse(localStorage.getItem(K_DAY) || "{}") || {}; o[cid] = todayISO(); Object.keys(o).forEach(k => { if (o[k] !== todayISO()) delete o[k]; }); localStorage.setItem(K_DAY, JSON.stringify(o)); } catch (e) {} };
function open(cid){
  const c = courseOf(cid), m = M(); if (!c || !m) return;
  let free = false;
  if (locked() && !usedToday(cid)) {
    if (!(left(cid) > 0)) { plan().runsGone("fix", WHY); return; }
    plan().useRun("fix", true, cid); markToday(cid); free = true;
  }
  sheet(cid, {free});
}

/* The numbers */
function data(cid){
  const m = M(), c = courseOf(cid), gr = m.courseGrade(c), g = gr.g, today = todayISO(), L = p => m.letterOf(p, g.scale);
  const need = gr.need(g.goal);
  const where = {cur: gr.current, letter: L(gr.current), goal: g.goal, goalLetter: L(g.goal), need, rem: gr.remaining, marked: gr.wMarked, maxFinal: gr.maxFinal, maxLetter: L(gr.maxFinal)};
  // 2. why: Where Your Points Went's own points, with each item's weight and mark
  const G = window.SBGINS, share = t => G && G.shareOf ? G.shareOf(gr, t) : m.wOf(t) / gr.D * 100;
  const lost = G && G.lostOf ? G.lostOf(gr) : {items: []};
  const rows = lost.items.map(x => { const t = state.tasks[x.id]; return t ? Object.assign({}, x, {w: x.missed ? m.wOf(t) / gr.D * 100 : share(t), pct: x.missed ? 0 : gr.pm.get(t.id)}) : null; }).filter(Boolean);
  const why = FIXG.why(rows);
  // 3. habits: this course's marks if there are enough, else every course's
  let hab = null, habAll = false;
  try {
    const marks = G && G.habitsOf ? G.habitsOf(m.grades()).marks : [];
    hab = FIXG.habit(marks.filter(x => x.gr && x.gr.c.id === cid));
    if (!hab) { hab = FIXG.habit(marks); habAll = !!hab; }
  } catch (e) { hab = null; }
  // 4. the plan: the usual mark on each kind of work in this course (weighted by share), else the course's grade
  const kind = {};
  gr.marked.forEach(t => { if (gr.dropped.has(t.id)) return; const k = t.type || "Other", w = share(t); (kind[k] = kind[k] || {w: 0, e: 0}); kind[k].w += w; kind[k].e += w * gr.pm.get(t.id); });
  const expectOf = t => kind[t.type || "Other"] && kind[t.type || "Other"].w > 0 ? kind[t.type || "Other"].e / kind[t.type || "Other"].w : gr.current;
  const haveOf = t => allTasks().filter(x => (x.prepFor === t.id || x.fixFor === t.id) && x.type === "Study" && x.status !== "done" && x.due && x.due >= today).length;
  const cands = gr.open.filter(t => t.status !== "done" && t.due && m.wOf(t) > 0 && !m.excused(t)).map(t => ({id: t.id, title: t.title, type: t.type, due: t.due, share: m.wOf(t) / gr.D * 100, expect: expectOf(t), have: haveOf(t)}));
  const items = FIXG.pick(cands, today);
  const cfg = availCfg(), len = Math.max(FIXG.MIN_LEN, Math.min(60, cfg.maxSession || 60));
  const out = FIXG.place(items, {today, len, day: dayInfo(today, items.length ? items[items.length - 1].due : today)});
  return {c, gr, where, why, hab, habAll, items, sessions: out.sessions, short: out.short, later: cands.filter(x => x.due > addDays(today, 21)).length};
}
// A day's free time for a session: study hours less classes, events, availability blocks and other pinned study (availFreeDay,
// as Today's Plan has it), and the minutes left in the day's study budget once the work already spread over it is counted
function dayInfo(from, to){
  let ext = {}; try { ext = availExtMap(from, to); } catch (e) {}
  let bd = {m: {}}; try { bd = busyDays(from, to); } catch (e) {}
  const open = tasksArr().filter(t => t.status !== "done");
  const load = workloadByDay(open), act = availActive(), dh = dailyHours(), sd = studyDay(), brk = availCfg().breakMin;
  return date => {
    if (dayIsOff(date)) return {windows: [], room: 0};
    const f = availFreeDay(date, date === sd.date ? sd.now : null, ext);
    // other study already at a set time that day: pinned blocks, and sessions with a time (Exam Prep's)
    const taken = [];
    open.forEach(t => {
      (Array.isArray(t.pins) ? t.pins : []).forEach(p => { if (p && p.date === date && p.e > p.s) taken.push({s: p.s, e: p.e}); });
      if (t.due === date && /^\d\d:\d\d$/.test(t.slot || "") && !(t.pins || []).some(p => p && p.date === date)) { const s = tToMin(t.slot); taken.push({s, e: s + Math.round((Number(t.hours) || 1) * 60)}); }
    });
    const windows = FIXG.carve(f.windows.map(w => ({s: w.s, e: w.e})), taken, brk);
    const budget = act ? Math.floor(f.total * 0.85) : Math.floor(dh * 60 * busyFactor((bd.m && bd.m[date]) || 0));
    return {windows, room: budget - Math.round((load[date] || 0) * 60)};
  };
}

/* The sheet */
const S = {cid: "", d: null, free: false};
const when = s => `${new Date(s.date + "T12:00:00").toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"})}, ${availRange(s.s, s.e)}`;
function body(D){
  const m = M(), w = D.where, c = D.c, nm = esc(courseLabel(c)), P = v => m.fmtP(v), lt = (p, l) => `<b>${P(p)}</b>${l ? ` (${esc(l)})` : ""}`;
  const parts = [];
  // 1. Where you are
  const needLine = w.need > 100
    ? `Your goal is out of reach now, even with full marks on everything left: the most you can still finish with is ${lt(w.maxFinal, w.maxLetter)}. Every mark from here still counts, and the plan below still lifts the grade you end with.`
    : `To reach it, you need an average of <b>${m.fmtN(w.need)}</b> on what's left, and <b>${m.fmtW(w.rem)}</b> of the course is still to come.`;
  parts.push(`<section class="fx-sec"><h3 class="fsec">Where You Are</h3><p>You have ${lt(w.cur, w.letter)} in ${nm}, on ${m.fmtW(w.marked)} of the course marked so far. Your goal is ${lt(w.goal, w.goalLetter)}${w.cur < w.goal ? `, ${ptsTxt(w.goal - w.cur)} above where you are` : ""}.</p><p>${needLine}</p></section>`);
  // 2. Why
  if (D.why.groups.length) {
    const name = k => k === "missed" ? "Missed work" : m.typePl(k);
    parts.push(`<section class="fx-sec"><h3 class="fsec">Where the Points Went</h3><p>So far you've lost <b>${ptsTxt(D.why.total)}</b> of the course's 100, out of the ${m.fmtW(w.marked)} marked. Largest first:</p>
      <ul class="fx-why">${D.why.groups.map(g => `<li><div class="fx-why-h"><b>${esc(name(g.key))}</b><span>${ptsTxt(g.pts)}</span></div><ul>${g.items.map(x => `<li><span>${esc(x.title)}</span><span class="mini">worth ${m.fmtW(x.w)}, ${x.missed ? "missed (counts as 0)" : `marked ${P(x.pct)}`}${x.late > 0.05 ? `, ${ptsTxt(x.late)} of it a late penalty` : ""}</span><b class="fx-lost">−${r1(x.pts)}</b></li>`).join("")}</ul></li>`).join("")}</ul></section>`);
  }
  // 3. Habits
  if (D.hab) {
    const h = D.hab;
    parts.push(`<section class="fx-sec"><h3 class="fsec">What Went With Your Better Marks</h3><p>${D.habAll ? "Across your courses, w" : "In this course, w"}ork you started 3 or more days before it was due averaged <b>${P(h.early)}</b> (${h.ne} ${h.ne === 1 ? "item" : "items"}). Work you started the day before or on the day averaged <b>${P(h.late)}</b> (${h.nl} ${h.nl === 1 ? "item" : "items"}).</p><p class="mini">From the start dates Studyboard records. It shows what went together, not what caused it, so starting early is worth a try, not a promise.</p></section>`);
  }
  // 4. The plan
  const it = id => D.items.find(x => x.id === id), ss = D.sessions;
  let pl = "";
  if (!D.items.length) pl = `<p>${D.later ? "Nothing graded in this course is due in the next 3 weeks. Come back closer to the next due date and the plan will fill in." : "There's no graded work left with a due date in this course, so there's nothing to plan yet."}</p>`;
  else {
    pl = `<p>The work below has the biggest payoff: it's worth the most, with the most room above your usual mark. Sessions go in your free time before each due date, around your classes and inside your study hours.</p>
      <ul class="fx-items">${D.items.map(x => { const mine = ss.filter(s => s.id === x.id), sh = D.short.find(s => s.id === x.id); return `<li><div class="fx-it-h"><b>${esc(x.title)}</b><span class="mini">worth ${m.fmtW(x.share)}, due ${esc(fmtShort(x.due))}. Every 10 points on it moves your final grade by ${r1(x.share / 10)}.</span></div>
        ${mine.length ? `<ul class="fx-ss">${mine.map(s => `<li>${esc(when(s))}</li>`).join("")}</ul>` : ""}
        ${x.k === 0 ? `<p class="mini">It already has ${x.have} study ${x.have === 1 ? "session" : "sessions"} planned.</p>` : sh ? `<p class="mini">${sh.got ? `Only ${sh.got} of ${sh.want} sessions fit` : "No session fits"} before it's due: your free time those days is already taken. Add study time in Availability, or move something.</p>` : ""}</li>`; }).join("")}</ul>`;
  }
  parts.push(`<section class="fx-sec"><h3 class="fsec">Your Plan</h3>${pl}</section>`);
  if (S.free) parts.push(`<p class="mini fx-freeline">This is your free Fix This Grade for ${nm} this month. It's unlimited, for every course, with Pro. <button type="button" class="link-btn" data-fx-pro>See Pro</button></p>`);
  return parts.join("");
}
function sheet(cid, o){
  const c = courseOf(cid); if (!c) return;
  S.cid = cid; S.free = !!(o && o.free); S.d = data(cid);
  const n = S.d.sessions.length;
  openSheet(`<div class="sheet fx-sheet">${bandHead("Fix This Grade", ICON, colorOf(cid), esc(courseLabel(c)))}<div class="sheet-body">${body(S.d)}</div>
    <div class="sheet-foot"><button type="button" class="btn" data-act="close">${n ? "Not Now" : "Close"}</button><span class="spacer"></span>${n ? `<button type="button" class="btn primary" data-fx-add>Add ${n} ${n === 1 ? "Session" : "Sessions"} to My Calendar</button>` : ""}</div></div>`);
  const el = dlg.querySelector(".fx-sheet"); if (!el) return;
  const a = el.querySelector("[data-fx-add]"); if (a) a.addEventListener("click", () => add(cid));
  const p = el.querySelector("[data-fx-pro]"); if (p) p.addEventListener("click", () => plan().openSheet(`${WHY} Unlimited, for every course, with Studyboard Pro.`));
}
// The sessions as Study tasks, pinned at their times, in one step with Undo
function sessionTasks(D){
  let order = nextOrder("todo");
  return D.sessions.map(s => {
    const x = D.items.find(i => i.id === s.id) || {}, exam = x.type === "Exam" || x.type === "Quiz";
    const hm = n => String(Math.floor((n % 1440) / 60)).padStart(2, "0") + ":" + String(n % 60).padStart(2, "0");
    const t = newTask({title: `${exam ? "Study for" : "Work on"} ${x.title || "this"}`.slice(0, 190), type: "Study", courseId: D.c.id, start: s.date, due: s.date, hours: Math.round(s.min / 60 * 100) / 100, priority: "high", status: "todo", order,
      notes: `Fix This Grade session for ${x.title} (worth ${r1(x.share)}% of ${courseLabel(D.c)}, due ${fmtShort(x.due)}). ${exam ? "Test yourself on what cost you points before: practice questions or flashcards, not rereading." : "Work through the parts worth the most marks first, and check it against the instructions or rubric."}`,
      fixFor: x.id, slot: hm(s.s), pins: [{date: s.date, s: s.s, e: s.e}]});
    order += 10;
    return {kind: "task", id: t.id, after: t};
  });
}
function add(cid){
  const D = S.cid === cid && S.d ? S.d : data(cid); if (!D.sessions.length) return;
  const ch = sessionTasks(D), n = ch.length;
  if (dlg.open) dlg.close();
  applyChanges(ch, `Added ${n} Fix This Grade ${n === 1 ? "session" : "sessions"} for ${courseLabel(D.c)}, starting ${fmtShort(D.sessions[0].date)}`);
}

hook("act", (act, el, id) => {
  if (act !== "fix-grade") return false;
  if (dlg.open) dlg.close();
  open(id);
  return true;
});
if (window.SBPRO) SBPRO.addFeature({id: "fixgrade", name: "Fix This Grade", free: "1 a month for each course", pro: "Unlimited", where: "On a course's Grades, when it's under your goal: where the points went, and study sessions that fit your week", icon: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>'});

const css = document.createElement("style");
css.textContent = `
.fx-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:10px 0 0}
.fx-btn svg{width:16px;height:16px}
.fx-sub{flex:1 1 14em;min-width:0}
.fx-sheet .sheet-body{display:grid;gap:12px}
.fx-sec p{margin:0 0 6px}
.fx-sec .fsec{margin:0 0 6px}
.fx-why,.fx-items{list-style:none;margin:0;padding:0;display:grid;gap:8px}
.fx-why>li,.fx-items>li{border:1px solid var(--line);border-radius:10px;padding:8px 10px;min-width:0}
.fx-why-h{display:flex;justify-content:space-between;gap:8px}
.fx-why ul{list-style:none;margin:4px 0 0;padding:0;display:grid;gap:4px}
.fx-why ul li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 8px;align-items:baseline}
.fx-why ul li .mini{grid-column:1}
.fx-why ul li .fx-lost{grid-row:1/3;grid-column:2;color:var(--late,#B42318);font-weight:600}
.fx-it-h{display:grid;gap:2px;min-width:0}
.fx-ss{margin:6px 0 0;padding-left:18px}
.fx-items p.mini{margin:4px 0 0}
`;
document.head.appendChild(css);

window.SBFIX = {btnHtml, open, fixable, data, FIXG, sessionTasks, finalsSoon, upAllowed, prompt: upSoon};
})();
