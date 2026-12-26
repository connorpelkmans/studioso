/* ===== module: 99-fix-grade.js ===== */
/* Fix This Grade (Pro; after the free weeks, one free use a month for each course: PLAN.runsLeft("fix", course id)).
   - Entry: a "Fix This Grade" button on a course's Grades tab, under Target Grade, while the course is under its goal (or needs better
     than its average so far on the rest to reach it). No AI: everything is worked out on the device from the student's own data.
   - The sheet, in the order a student acts on it (see body()):
     1. The deal: now, the goal and how much is still to come, and the average needed on it, as a lift above the usual marks.
        From the Grades tab's own math (SBGRADES.math.courseGrade: weights, category weights, drop rules, bonus).
     2. Your Targets: a mark to aim for on every graded item still to come (FIXG.targets: the same lift above the student's usual
        mark on that kind of work, capped at 100), each with its plan: an exam's Prep Plan and topic map (or Make a Prep Plan),
        work's habit reason (marks on work started 3+ days early against the day before, from the start dates Studyboard records,
        this course's when each side has 2+, else all courses'; left out when there's too little or no gap of 5+ points), and the
        study sessions that fit before it's due (FIXG.pick and FIXG.place: the biggest payoffs in the next 3 weeks, 1 to 3 sessions
        of up to an hour in free time inside study hours, around classes, events and other pinned study).
     3. Where the points went, folded into one line (SBGINS.lostOf: dropped marks left out, kept ones at their real weight).
   - "Add N Sessions and Track" makes the sessions (Study tasks pinned at their times) and keeps the targets on the course (c.fix),
     in one step with Undo. The Grades tab then shows Your Fix in place of the button (trackHtml): each target against the mark that
     came in, the sessions done for the rest, and what's needed now; End takes it off.
   - It never says how likely anything is: only the numbers above.
   - Upgrade prompts (C): nothing opens by itself. On the free plan, once the course's free use this month is spent, the button's
     line on the Grades tab says so (and that finals are close, in the 14 days before a final exam); tapping it opens the Pro sheet
     with the reason ("finals" then, else the course's own), which studyboard_upgrade_stats counts.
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
  /* Targets. items: [{id, share (% of the course), expect (the usual mark on that kind of work, %)}], need: the average needed on
     them (%). The same lift d above each item's usual mark, capped at 100 (a capped item's shortfall goes to the others), solved so
     the weighted average is need. need above 100: full marks on everything (out of reach). Each target is rounded up to a whole %. */
  function targets(items, need){
    const L = (items || []).filter(x => x && Number(x.share) > 0).map(x => Object.assign({}, x, {expect: isN(x.expect) ? clamp(Number(x.expect), 0, 100) : 75}));
    const W = L.reduce((s, x) => s + Number(x.share), 0); if (!W || need == null) return {items: [], lift: 0, reach: true};
    const avg = d => L.reduce((s, x) => s + Number(x.share) * clamp(x.expect + d, 0, 100), 0) / W;
    if (need > 100) return {items: L.map(x => Object.assign(x, {target: 100})), lift: null, reach: false};
    let lo = -100, hi = 100; for (let i = 0; i < 50; i++) { const mid = (lo + hi) / 2; if (avg(mid) < need) lo = mid; else hi = mid; }
    const d = Math.max(0, hi);
    return {items: L.map(x => Object.assign(x, {target: Math.min(100, Math.ceil(clamp(x.expect + d, 0, 100) - 1e-9))})), lift: d, reach: true};
  }
  return {why, habit, pick, place, carve, fit, targets, HAB_MIN, HAB_GAP, LEAD, MIN_LEN};
})();
/*FIXG-END*/

const M = () => window.SBGRADES && SBGRADES.math;
const plan = () => (typeof PLAN !== "undefined" && PLAN ? PLAN : null);
const locked = () => !!(window.SBPRO && SBPRO.locked());
// (signed out it's the free allowance: opening it then asks them to sign in, rather than calling the free use spent)
const left = cid => { try { return plan().shownLeft ? plan().shownLeft("fix", cid) : plan().runsLeft("fix", cid); } catch (e) { return 0; } };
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

/* Upgrade prompts (C): never on their own. The Grades tab says, in the button's own line, when the free use is spent (and that
   finals are close); the Pro sheet, with the reason, opens only when the student taps it. */
const FINALS_REASON = "Finals week: Fix This Grade for all your courses, plus the Exam Day Forecast and Mock Exams for your finals, with Studyboard Pro.";
// A final exam (an exam with "final" in its title) in the next 14 days
function finalsSoon(){
  const today = todayISO(), end = addDays(today, 14);
  return tasksArr().some(t => t.type === "Exam" && !t.prepFor && t.status !== "done" && /\bfinal\b/i.test(t.title || "") && t.due && t.due >= today && t.due <= end);
}

/* The button on the Grades tab */
function btnHtml(gr){
  try {
    if (typeof inPreview === "function" && inPreview()) return "";
    const tr = trackHtml(gr); if (tr) return tr;
    if (!fixable(gr)) return "";
    const cid = gr.c.id, lk = locked(), n = lk ? left(cid) : Infinity, again = lk && usedToday(cid), gone = lk && n <= 0 && !again;
    const tag = !lk ? (typeof tagPro === "function" && tagPro() ? ` ${PRO_BADGE}` : "") : gone ? ` ${PRO_BADGE}` : again ? "" : ` <span class="mini fx-free free-tag">${esc(plan().freeLabel("fix", {id: cid, n}))}</span>`;
    const sub = gone ? `Your free Fix This Grade for ${esc(courseLabel(gr.c))} this month is used.${finalsSoon() ? " With finals close, Pro" : " Pro"} has it for every course, any time.` : "See where the points went, and get study sessions that fit your week.";
    return `<div class="fx-row" data-fix-cid="${esc(cid)}"${gone ? " data-fix-up" : ""}><button type="button" class="btn small fx-btn" data-act="fix-grade" data-id="${esc(cid)}">${ICON}<span>Fix This Grade</span>${tag}</button><span class="mini fx-sub">${sub}</span></div>`;
  } catch (e) { console.warn("fix-grade", e); return ""; }
}

/* Opening it: Pro and the free weeks always; the free plan once a month for each course (opened again the same day for free) */
const K_DAY = "studyboard:fixDay";
const usedToday = cid => { try { const o = JSON.parse(localStorage.getItem(K_DAY) || "{}") || {}; return o[cid] === todayISO(); } catch (e) { return false; } };
const markToday = cid => { try { const o = JSON.parse(localStorage.getItem(K_DAY) || "{}") || {}; o[cid] = todayISO(); Object.keys(o).forEach(k => { if (o[k] !== todayISO()) delete o[k]; }); localStorage.setItem(K_DAY, JSON.stringify(o)); } catch (e) {} };
// The server keeps the count (PLAN.takeRun): opened again within a day it isn't counted again (the server's 24 hours)
async function open(cid){
  const c = courseOf(cid), m = M(); if (!c || !m) return;
  let free = false;
  if (locked()) {
    // signed out: their free use needs an account, so say that straight away (takeRun asks them to sign in)
    if (plan().signedOut && plan().signedOut()) { await plan().takeRun("fix", cid); return; }
    const why = finalsSoon() ? FINALS_REASON : WHY, again = usedToday(cid);
    if (!(left(cid) > 0) && !again) { plan().runsGone("fix", why); return; }
    // asked first, so a curious tap doesn't spend the course's month (opened again the same day it's free, so no question then)
    if (!again) {
      const a = await askBox({title: "Use Your Free Fix This Grade?", text: `The free plan has one Fix This Grade a month for each course. Use this month's on ${courseLabel(c)}? You can open it again today for free.`, yes: "Fix This Grade", alt: "See Pro", no: "Not Now"});
      if (a === "alt") { plan().openSheet(why); return; }
      if (a !== true) return;
    }
    if (!(await plan().takeRun("fix", cid, {quiet: true, why}))) return;
    markToday(cid); free = true; if (!again) plan().freeUsed("fix", cid);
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
  const tg = FIXG.targets(cands.map(x => ({id: x.id, title: x.title, type: x.type, due: x.due, share: x.share, expect: x.expect})), need);
  tg.items.sort((a, b) => a.due.localeCompare(b.due));
  return {c, gr, where, why, hab, habAll, items, tg, sessions: out.sessions, short: out.short, later: cands.filter(x => x.due > addDays(today, 21)).length};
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
/* The sheet, in the order a student acts on it:
   1. The deal: the grade to finish with and the average that takes on what's left
   2. Your Targets: a mark to aim for on each graded item still to come (the same lift above the usual mark on that kind of work),
      each with its plan: its Prep Plan and topics for an exam, when to start for work (from the habit, when there is one), and the
      sessions that fit before it's due
   3. Where the points went, folded into one line (it explains the targets; it can't be changed)
   "Add Sessions and Track" puts the sessions in the calendar and keeps the targets on the course (c.fix): the Grades tab then shows
   each target against the mark that comes in, and what's needed on the rest. */
const isTest = t => t === "Exam" || t === "Quiz";
function prepLine(id){
  const ex = state.tasks[id]; if (!ex || !window.SBPREP) return "";
  const has = ex.prep && SBPREP.sessions(id).length, M = has && SBPREP.mapOf ? SBPREP.mapOf(ex) : null;
  return has ? `<p class="fx-tg-plan">Prep Plan: ${esc(M && M.total ? SBPREP.mapLine(M) : "planned")}. <button type="button" class="link-btn" data-act="exam-plan" data-id="${esc(id)}">Open Prep Plan</button></p>`
    : `<p class="fx-tg-plan">No Prep Plan yet: it spreads review over the days before and checks every topic. <button type="button" class="link-btn" data-act="exam-plan" data-id="${esc(id)}">Make a Prep Plan</button></p>`;
}
function body(D){
  const m = M(), w = D.where, c = D.c, nm = esc(courseLabel(c)), P = v => m.fmtP(v), lt = (p, l) => `<b>${P(p)}</b>${l ? ` (${esc(l)})` : ""}`;
  const parts = [], T = D.tg, ss = D.sessions;
  // 1. the deal
  const deal = w.need > 100
    ? `Your goal of ${lt(w.goal, w.goalLetter)} is out of reach now: the most you can still finish with is ${lt(w.maxFinal, w.maxLetter)}. Every mark from here still counts, so aim high on what's left.`
    : T.lift > 0.5 ? `To finish with ${lt(w.goal, w.goalLetter)}, you need <b>${m.fmtN(w.need)}</b> on the <b>${m.fmtW(w.rem)}</b> of ${nm} still to come: about <b>${Math.round(T.lift)} points</b> above your usual marks on each.`
    : `To finish with ${lt(w.goal, w.goalLetter)}, you need <b>${m.fmtN(w.need)}</b> on the <b>${m.fmtW(w.rem)}</b> of ${nm} still to come. Your usual marks get you there: keep them up.`;
  parts.push(`<div class="fx-deal"><div class="fx-chips"><span><small>Now</small>${lt(w.cur, w.letter)}</span><span class="fx-arrow" aria-hidden="true">→</span><span><small>Goal</small>${lt(w.goal, w.goalLetter)}</span><span><small>Still to Come</small><b>${m.fmtW(w.rem)}</b></span></div><p>${deal}</p></div>`);
  // 2. targets, each with its plan
  if (T.items.length) {
    const kindPl = t => m.typePl(t || "Other").toLowerCase() + (/^(Other|Study)$/.test(t || "Other") ? " work" : "");   // "on other work", as on the Grades page (not "on other")
    const rows = T.items.map(x => {
      const mine = ss.filter(s => s.id === x.id), sh = D.short.find(s => s.id === x.id), pk = D.items.find(i => i.id === x.id), up = x.target - x.expect;
      const hab = !isTest(x.type) && D.hab ? `<p class="fx-tg-why">Start early: your work started 3 or more days before it was due averaged ${P(D.hab.early)}, against ${P(D.hab.late)} for work started the day before.</p>` : "";
      const sess = mine.length ? `<p class="fx-tg-ss"><b>Sessions:</b> ${mine.map(s => esc(when(s))).join(" · ")}</p>`
        : pk && pk.k === 0 ? `<p class="mini">It already has ${pk.have} study ${pk.have === 1 ? "session" : "sessions"} planned.</p>`
        : sh ? `<p class="mini">${sh.got ? `Only ${sh.got} of ${sh.want} sessions fit` : "No session fits"} before it's due: your free time those days is taken. Add study time in Availability.</p>`
        : !pk ? `<p class="mini">${x.due > addDays(todayISO(), 21) ? "Sessions for it come closer to the date." : "Small enough that your usual plan covers it."}</p>` : "";
      return `<li class="fx-tg-it"><div class="fx-tg-h"><b>${esc(x.title)}</b><span class="mini">worth ${m.fmtW(x.share)} · due ${esc(fmtShort(x.due))}</span></div>
        <div class="fx-tg-aim"><span class="fx-tg-n"><small>Aim for</small>${x.target}%</span><span class="mini">${up >= 1 ? `${Math.round(up)} above` : "the same as"} your usual ${Math.round(x.expect)}% on ${esc(kindPl(x.type))}</span>
          <span class="fx-tg-bar" aria-hidden="true"><i class="u" style="width:${Math.round(x.expect)}%"></i><i class="t" style="left:${x.target}%"></i></span></div>
        ${isTest(x.type) ? prepLine(x.id) : hab}${sess}</li>`;
    }).join("");
    parts.push(`<section class="fx-sec"><h3 class="fsec">Your Targets</h3><ul class="fx-tg">${rows}</ul></section>`);
  } else parts.push(`<p>There's no graded work left with a due date in ${nm}, so there's nothing to aim for yet.</p>`);
  // 3. where the points went, as one line
  if (D.why.groups.length) {
    const name = k => k === "missed" ? "Missed work" : m.typePl(k), top = D.why.groups[0];
    parts.push(`<details class="fx-why-d"><summary>You've lost <b>${ptsTxt(D.why.total)}</b> so far, most on ${esc(name(top.key).toLowerCase())} (${ptsTxt(top.pts)}). See where</summary>
      <ul class="fx-why">${D.why.groups.map(g => `<li><div class="fx-why-h"><b>${esc(name(g.key))}</b><span>${ptsTxt(g.pts)}</span></div><ul>${g.items.map(x => `<li><span>${esc(x.title)}</span><span class="mini">worth ${m.fmtW(x.w)}, ${x.missed ? "missed (counts as 0)" : `marked ${P(x.pct)}`}</span><span class="fx-lost">−${r1(x.pts)}</span></li>`).join("")}</ul></li>`).join("")}</ul></details>`);
  }
  if (S.free) parts.push(`<p class="mini fx-freeline">This is your free Fix This Grade for ${nm} this month. It's unlimited, for every course, with Pro. <button type="button" class="link-btn" data-fx-pro>See Pro</button></p>`);
  return parts.join("");
}
function sheet(cid, o){
  const c = courseOf(cid); if (!c) return;
  S.cid = cid; S.free = !!(o && o.free); S.d = data(cid);
  const n = S.d.sessions.length;
  openSheet(`<div class="sheet fx-sheet">${bandHead("Fix This Grade", ICON, colorOf(cid), esc(courseLabel(c)))}<div class="sheet-body">${body(S.d)}</div>
    <div class="sheet-foot"><button type="button" class="btn" data-act="close">Not Now</button><span class="spacer"></span>${S.d.tg.items.length ? `<button type="button" class="btn primary" data-fx-add>${n ? `Add ${n} ${n === 1 ? "Session" : "Sessions"} and Track` : "Track These Targets"}</button>` : ""}</div></div>`);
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
  const D = S.cid === cid && S.d ? S.d : data(cid); if (!D.tg.items.length) return;
  const ch = sessionTasks(D), n = ch.length, c = state.courses[cid];
  // the targets, kept on the course for the Grades tab to follow
  if (c) { const nc = clone(c); nc.fix = {at: Date.now(), goal: D.where.goal, need: D.where.need, targets: D.tg.items.map(x => ({id: x.id, target: x.target}))}; ch.push({kind: "course", id: cid, after: nc}); }
  if (dlg.open) dlg.close();
  applyChanges(ch, n ? `Added ${n} Fix This Grade ${n === 1 ? "session" : "sessions"} for ${courseLabel(D.c)}, starting ${fmtShort(D.sessions[0].date)}. Your targets are on its Grades tab.` : `Your ${courseLabel(D.c)} targets are on its Grades tab`);
}
/* On the Grades tab while a fix is on: each target against the mark that came in, the sessions done for the ones still to come,
   and what the rest now needs */
function trackHtml(gr){
  const c = gr && gr.c, F = c && c.fix; if (!F || !Array.isArray(F.targets) || !F.targets.length) return "";
  const m = M(), rows = F.targets.map(x => ({x, t: state.tasks[x.id]})).filter(r => r.t);
  if (!rows.length) return "";
  const markOf = id => gr.pm && gr.pm.get(id) != null ? gr.pm.get(id) : null, open = rows.filter(r => markOf(r.t.id) == null);
  // a fix whose targets are all marked stays two weeks, then goes
  if (!open.length && Date.now() - Math.max(...rows.map(r => Number(r.t.doneAt) || 0), Number(F.at) || 0) > 14 * 864e5) return "";
  const need = gr.need(F.goal), P = v => m.fmtP(v);
  const li = rows.map(({x, t}) => {
    const got = markOf(t.id);
    const ses = allTasks().filter(s => s.fixFor === t.id && s.type === "Study"), dn = ses.filter(s => s.status === "done").length;
    const st = got != null ? (got >= x.target - 0.05 ? `<span class="fx-st ok">Got ${P(got)} ✓</span>` : `<span class="fx-st miss">Got ${P(got)}, ${r1(x.target - got)} under</span>`)
      : `<span class="mini">due ${esc(fmtShort(t.due))}${ses.length ? ` · ${dn} of ${ses.length} sessions done` : ""}</span>`;
    return `<li><span class="fx-tr-t">${esc(t.title)}</span><span class="fx-tr-aim">Aim ${x.target}%</span>${st}</li>`;
  }).join("");
  const now = !open.length ? (gr.current >= F.goal - 0.05 ? `You reached your goal of ${P(F.goal)}.` : `Every target is marked. You finished the fix at ${P(gr.current)}.`)
    : need == null ? "" : need > 100 ? `Your goal is out of reach now; the most you can finish with is ${P(gr.maxFinal)}.` : `Now you need ${m.fmtN(need)} on what's left${need > F.need + 0.5 ? ", up from " + m.fmtN(F.need) : need < F.need - 0.5 ? ", down from " + m.fmtN(F.need) : ""}.`;
  return `<div class="fx-track" data-fix-track="${esc(c.id)}"><div class="fx-tr-h">${ICON}<b>Your Fix: ${P(F.goal)}</b><span class="spacer"></span><button type="button" class="link-btn" data-act="fix-grade" data-id="${esc(c.id)}">Update</button><button type="button" class="link-btn" data-act="fix-end" data-id="${esc(c.id)}">End</button></div>
    <ul class="fx-tr">${li}</ul>${now ? `<p class="mini fx-tr-now">${esc(now)}</p>` : ""}</div>`;
}

hook("act", (act, el, id) => {
  if (act === "fix-end") { const c = state.courses[id]; if (!c || !c.fix) return true; const nc = clone(c); delete nc.fix; applyChanges([{kind: "course", id, after: nc}], `Ended the fix for ${courseLabel(c)}`); return true; }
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
.fx-deal{display:grid;gap:8px;padding:12px 14px;border-radius:14px;background:color-mix(in srgb,var(--accent) 7%,var(--surface));border:1px solid color-mix(in srgb,var(--accent) 25%,var(--line))}
.fx-deal p{margin:0}
.fx-chips{display:flex;flex-wrap:wrap;align-items:flex-end;gap:6px 14px}
/* each figure's letter, "(B-)", sits beside it rather than on a line of its own, so the three figures and their labels line up */
.fx-chips>span{display:grid;grid-template-columns:auto auto;justify-content:start;align-items:baseline;column-gap:4px}
.fx-chips>span>small{grid-column:1/-1}
.fx-chips small{font-size:.72rem;color:var(--muted);font-weight:600}
.fx-chips b{font-size:1.15rem}
.fx-arrow{align-self:center;color:var(--muted)}
.fx-tg{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.fx-tg-it{display:grid;gap:6px;border:1px solid var(--line);border-radius:12px;padding:10px 12px;min-width:0}
.fx-tg-h{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px}
.fx-tg-aim{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:2px 12px}
.fx-tg-n{display:grid;grid-row:1/3;font:800 1.5rem var(--display);line-height:1}
.fx-tg-n small{font:600 .7rem var(--body,inherit);color:var(--muted)}
.fx-tg-bar{position:relative;height:8px;border-radius:4px;background:var(--field);border:1px solid var(--line)}
.fx-tg-bar .u{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:color-mix(in srgb,var(--accent) 35%,var(--line))}
.fx-tg-bar .t{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;border-radius:2px;background:var(--accent)}
.fx-tg p{margin:0}
.fx-tg-plan,.fx-tg-why,.fx-tg-ss{font-size:.9rem}
.fx-why-d{border:1px solid var(--line);border-radius:12px;padding:8px 12px}
.fx-why-d summary{cursor:pointer}
.fx-why-d .fx-why{margin-top:8px}
.fx-track{margin:10px 0 0;padding:10px 12px;border-radius:12px;border:1px solid color-mix(in srgb,var(--accent) 30%,var(--line));background:color-mix(in srgb,var(--accent) 5%,var(--surface));display:grid;gap:6px}
.fx-tr-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.fx-tr-h svg{width:16px;height:16px;color:var(--accent)}
.fx-tr-h .spacer{flex:1}
.fx-tr{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.fx-tr li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 10px;align-items:baseline}
.fx-tr-t{overflow-wrap:anywhere}
.fx-tr-aim{font-weight:700}
.fx-tr li>:nth-child(3){grid-column:1/-1}
.fx-st.ok{color:var(--leaf);font-weight:600;font-size:.85rem}
.fx-st.miss{color:var(--late,#B42318);font-weight:600;font-size:.85rem}
.fx-tr-now{margin:0}
`;
document.head.appendChild(css);

window.SBFIX = {btnHtml, open, fixable, data, FIXG, sessionTasks, finalsSoon, trackHtml, dayInfo};
/* Today's Plan (Heads Up): a course well below its goal (5 points or more under, with at least 15% of the course marked and 20% still
   to come, so there's something to fix it with) is pointed at Fix This Grade once, the course furthest under first. Only while it can be
   used: Pro, or this month's free use for that course not spent (never an ad). Not Now hides that course for 21 days
   (studyboard:ftgHide); a course that opened Fix This Grade this month isn't asked again. */
const FTG_HIDE = "studyboard:ftgHide";
function planNote(){
  const m = M(); if (!m || !plan()) return null;
  let hide = {}; try { hide = JSON.parse(localStorage.getItem(FTG_HIDE) || "{}") || {}; } catch (e) { hide = {}; }
  const today = todayISO(), since = addDays(today, -21);
  const best = coursesArr().map(c => { try { return {c, gr: m.courseGrade(c)}; } catch (e) { return null; } })
    .filter(o => o && (hide[o.c.id] == null || hide[o.c.id] < since))
    .filter(o => fixable(o.gr) && o.gr.current <= o.gr.g.goal - 5 && o.gr.wMarked >= 15 && (o.gr.remaining == null || o.gr.remaining >= 20))
    .sort((a, z) => (z.gr.g.goal - z.gr.current) - (a.gr.g.goal - a.gr.current))[0];
  if (!best) return null;
  const c = best.c, gr = best.gr, L = p => m.letterOf(p, gr.g.scale), lbl = c.code || c.name || "This course";
  const head = `<b>${esc(lbl)} is at ${m.fmtP(gr.current)}${L(gr.current) ? " (" + esc(L(gr.current)) + ")" : ""}, under your goal of ${m.fmtP(gr.g.goal)}.</b>`;
  const notNow = `<button class="btn small" data-act="ftg-hide" data-id="${esc(c.id)}">Not Now</button>`;
  // on the free plan with this month's use for the course spent: Pro, once in a while (99-pro-pace.js), never a locked button
  if (locked() && !(left(c.id) > 0)) {
    if (window.SBPACE && !SBPACE.take("up:ftg")) return null;
    return {k: "ftg", main: `${head} You've used this month's free Fix This Grade for it. With Pro, plan as many fixes as you need, for every course.`,
      acts: `<button class="btn small" data-act="ftg-pro" data-id="${esc(c.id)}">See Pro</button>${notNow}`, cid: c.id, up: true};
  }
  if (window.SBPACE && !SBPACE.take("ftg")) return null;
  const free = locked() ? " Your free one for this course this month is ready." : "";
  return {k: "ftg", main: `${head} Fix This Grade shows where the points went and plans sessions to close the gap.${free}`,
    acts: `<button class="btn small primary" data-act="fix-grade" data-id="${esc(c.id)}">Fix This Grade</button>${notNow}`, cid: c.id};
}
hook("act", (act, el, id) => {
  if (act === "ftg-pro") { try { plan().openSheet(`Fix This Grade, unlimited: plans for every course, every month, with Studyboard Pro.`); } catch (e) {} return true; }
  if (act === "ftg-hide") { try { if (window.SBPACE) SBPACE.no(locked() && !(left(id) > 0) ? "up:ftg" : "ftg"); } catch (e) {} try { const o = JSON.parse(localStorage.getItem(FTG_HIDE) || "{}") || {}; o[id] = todayISO(); localStorage.setItem(FTG_HIDE, JSON.stringify(o)); } catch (e) {} scheduleRender(); return true; }
  if (act === "fix-grade" && id) { try { const o = JSON.parse(localStorage.getItem(FTG_HIDE) || "{}") || {}; o[id] = todayISO(); localStorage.setItem(FTG_HIDE, JSON.stringify(o)); } catch (e) {} }
  return undefined;
});
window.SBFIX.planNote = planNote;
})();
