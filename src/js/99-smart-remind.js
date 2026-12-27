/* ===== module: 99-smart-remind.js ===== */
/* Tight on Time (Pro; was Smart Reminders): when a task due this week needs most of the free time left before it, Today's Plan
   says so on its row ("Needs about 3h, about 2h free before Thu", with Plan Time and Start Focus), and one nudge comes at the
   start of your next real free window with the same sentence. The plan is worked out here and handed to the reminders list
   (60-reminders.js, gather() → RM_CORE.compute input "smart"), so it goes out the same ways as every other reminder: in the app,
   the desktop app and the push queue. At most one per task per day and two a day in all, never in quiet hours, never on a task
   you've already worked on today. Its switch is in Settings > Autopilot ("Warn me when time is tight") and in Reminders.
   Free trial: on the free plan it can be tried once, for two weeks from the day Try Free is tapped (at the chip on Today's Plan
   or in Settings). The server keeps when it started (the free run "smart", supabase-free-runs.sql), so it follows the account
   and can't be started again. After that it's Pro again, and the row says the trial is over. */
var SBSMART = null;
/*@@SMR-CORE*/
// The pure part: no DOM and no app state (tests/smart-remind.test.js extracts this block)
const SMR_CORE = (() => {
  const MIN = 60000, HOUR = 36e5, GRACE = 10 * MIN;
  const AHEAD = 7, TIGHT = 0.7, MIN_WIN = 30, MIN_LEFT = 0.5, CAP = 2;
  const p2 = n => String(n).padStart(2, "0");
  const ymd = d => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;
  const pd = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ymd(d); };
  const isT = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || "");
  const isD = s => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);
  const mins = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  // A wall-clock minute of a day (past 1440 runs into the next day), DST-safe
  const atMin = (day, m) => { const d = pd(day); d.setHours(0, m, 0, 0); return d.getTime(); };
  const dayDiff = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
  // "2h", "1h 45m": to the nearest 15 minutes, never under 15
  const hm = m => { m = Math.max(15, Math.round(m / 15) * 15); const h = Math.floor(m / 60), r = m % 60; return h && r ? `${h}h ${r}m` : h ? `${h}h` : `${r}m`; };
  // Quiet hours as intervals, from the day before `from` to `to`
  function quietIv(c, from, to){
    if (!c.quiet || !isT(c.quietFrom) || !isT(c.quietTo) || c.quietFrom === c.quietTo) return [];
    const a = mins(c.quietFrom), b = mins(c.quietTo), out = [];
    for (let d = addD(from, -1); d <= to; d = addD(d, 1)) out.push([atMin(d, a), atMin(d, b <= a ? b + 1440 : b)]);
    return out;
  }
  const minus = (iv, cuts) => cuts.reduce((cur, [x, y]) => cur.flatMap(([a, b]) => y <= a || x >= b ? [[a, b]] : [x > a ? [a, x] : null, y < b ? [y, b] : null].filter(Boolean)), iv);
  const overlap = (a, b, x, y) => Math.max(0, Math.min(b, y) - Math.max(a, x));
  // The one sentence the chip on Today's Plan and the nudge both use
  const tightText = (need, free, by) => `Needs about ${hm(need)}, about ${hm(free)} free before ${by}.`;
  const partOfDay = ms => { const h = new Date(ms).getHours(); return h < 12 ? "this morning" : h < 17 ? "this afternoon" : "tonight"; };
  // in: {now, cfg (reminder settings), tasks: [{id, title, type, due, time, status, remind, rem (hours left), worked (today)}],
  //   mode: "avail" with free: {date: [{s, e}]} (a day's free windows, minutes from its midnight), or "daily" with
  //   daily: {h (hours a day), today (hours left today), start, end (study day, minutes)} and busy: {date: [{s, e}]} (classes and
  //   events, minutes from midnight; without it, the nudge time); sent: {"taskId|date": ms} what earlier
  //   plans scheduled (at or before now means it went out), fmtTime(hh:mm), fmtDay(iso), fmtWeekday(iso)}
  // out: [{id, at, title, body, taskId, key, kind: "smart"}]
  //   tight: true returns the tight tasks themselves, tightest first: [{id, need, free (minutes from now), dl, by, text}]
  function plan(inp){
    const c = inp.cfg || {}, now = inp.now, today = ymd(new Date(now)), last = addD(today, AHEAD);
    if (c.smart === false && !inp.tight) return [];
    const fT = inp.fmtTime || (t => t), fD = inp.fmtDay || (s => s), fW = inp.fmtWeekday || fD, sent = inp.sent || {}, cap = inp.cap || CAP;
    const q = quietIv(c, today, last), quiet = ms => q.some(([a, b]) => ms >= a && ms < b);
    // Free time as real moments, quiet hours taken out
    const slots = [], D = inp.daily || {}, B = inp.mode === "daily" && inp.busy && typeof inp.busy === "object" ? inp.busy : null;
    if (B) {
      // No Availability: the study day less classes and events (today from now, on the quarter hour), so a nudge never lands
      // in the middle of a lab
      const st = Number(D.start) || 420, en = Number(D.end) || 1380, nowM = Math.ceil((now - atMin(today, 0)) / MIN / 15) * 15;
      for (let d = today; d <= last; d = addD(d, 1)) {
        const lo = d === today ? Math.max(st, nowM) : st; if (lo >= en) continue;
        const cuts = (Array.isArray(B[d]) ? B[d] : []).filter(w => w && w.e > w.s).map(w => [atMin(d, w.s), atMin(d, w.e)]);
        minus([[atMin(d, lo), atMin(d, en)]], cuts.concat(q)).forEach(([a, b]) => { if (b - a >= MIN_WIN * MIN) slots.push({a, b, date: ymd(new Date(a))}); });
      }
    } else if (inp.mode === "daily") {
      const nt = isT(c.nudgeTime) ? c.nudgeTime : "16:00";
      for (let d = today; d <= last; d = addD(d, 1)) { const a = atMin(d, mins(nt)); if (!quiet(a)) slots.push({a, b: a + HOUR, date: d}); }
    } else {
      const free = inp.free || {};
      for (let d = today; d <= last; d = addD(d, 1)) (Array.isArray(free[d]) ? free[d] : []).forEach(w => {
        if (!(w && w.e > w.s)) return;
        minus([[atMin(d, w.s), atMin(d, w.e)]], q).forEach(([a, b]) => { if (b - a >= MIN_WIN * MIN) slots.push({a, b, date: ymd(new Date(a))}); });
      });
    }
    slots.sort((x, y) => x.a - y.a);
    const dueMs = t => isT(t.time) ? atMin(t.due, mins(t.time)) : atMin(t.due, 23 * 60 + 59);
    // Study time from `from` until the due moment: free windows, or the plan's daily hours
    function room(t, from){
      const dl = dueMs(t);
      if (inp.mode !== "daily") return slots.reduce((m, s) => m + overlap(s.a, s.b, from, dl), 0) / MIN;
      const h = Math.max(0, Number(D.h) || 0), st = Number(D.start) || 420, en = Number(D.end) || 1380, fd = ymd(new Date(from));
      let tot = 0;
      for (let d = fd; d <= t.due; d = addD(d, 1)) {
        let x = d === today ? Math.max(0, Number(D.today) || 0) : h;
        // the rest of the starting day is no more than its free time left (a nudge at 4 PM can't count the morning)
        if (B && d === fd) x = Math.min(x, slots.reduce((m, s) => m + (s.date === d ? overlap(s.a, s.b, from, dl) : 0), 0) / HOUR);
        else if (d === t.due && isT(t.time)) x *= Math.max(0, Math.min(1, (mins(t.time) - st) / Math.max(60, en - st)));
        tot += x;
      }
      return Math.min(tot * 60, Math.max(0, dl - from) / MIN);
    }
    // What went out already: per task per day, and per day in all
    // (one due in the last 10 minutes stays in the list, so the app can still show it)
    const gone = {}, recent = {}, perDay = {};
    Object.keys(sent).forEach(k => { const ms = Number(sent[k]); if (!(ms <= now)) return; if (ms > now - GRACE) recent[k] = ms; else gone[k] = 1; const d = k.split("|").pop(); perDay[d] = (perDay[d] || 0) + 1; });
    const cand = (inp.tasks || []).filter(t => t && t.id && isD(t.due) && t.status !== "done" && t.type !== "Study" && t.remind !== "off" && Number(t.rem) >= MIN_LEFT)
      .map(t => { const dl = dueMs(t), dd = dayDiff(today, t.due), free = room(t, now); return {t, dl, dd, free, need: Number(t.rem) * 60}; })
      .filter(x => x.dd >= 0 && x.dd <= AHEAD && x.dl > now + MIN_WIN * MIN && x.free > 0 && x.need >= TIGHT * x.free)
      .sort((x, y) => y.need / y.free - x.need / x.free || x.dl - y.dl);
    const byOf = (fd, t) => { const dd = dayDiff(fd, t.due), timed = isT(t.time);
      return dd === 0 ? (timed ? `${fT(t.time)} today` : "the end of today") : dd === 1 ? (timed ? `${fT(t.time)} tomorrow` : "tomorrow")
        : `${dd < 7 ? fW(t.due) : fD(t.due)}${timed ? ` at ${fT(t.time)}` : ""}`; };
    if (inp.tight) return cand.map(x => { const by = byOf(today, x.t); return {id: x.t.id, need: x.need, free: x.free, dl: x.dl, by, text: tightText(x.need, x.free, by)}; });
    const used = new Set(), out = [];
    // From the class schedule: the ordinary "due in 2h" reminder comes at this moment, so a smart nudge is only worth sending before it
    const lead = B && c.tasks !== false && c.hoursBefore !== false ? (Number(c.hours) > 0 ? Number(c.hours) : 2) * HOUR : 0;
    cand.forEach(x => {
      const t = x.t, lastAt = isT(t.time) && lead ? x.dl - lead : x.dl;
      const s = slots.find(s => {
        const k = t.id + "|" + s.date, r = recent[k];
        if (gone[k] || used.has(s.a) || (r != null ? s.a !== r : s.a < now) || (perDay[s.date] || 0) - (r === s.a ? 1 : 0) >= cap) return false;
        if (s.date === today && t.worked) return false;
        if (s.a > lastAt) return false;
        // from the class schedule, a later nudge must still leave the time the task needs (the first free moment is always worth it)
        if (B && s.a - now >= MIN_WIN * MIN && room(t, s.a) < Math.min(x.need, x.free) - 1) return false;
        return Math.min(s.b, x.dl) - s.a >= MIN_WIN * MIN;
      });
      if (!s) return;
      used.add(s.a); if (recent[t.id + "|" + s.date] !== s.a) perDay[s.date] = (perDay[s.date] || 0) + 1;
      const by = byOf(ymd(new Date(s.a)), t), left = room(t, s.a);
      // the same sentence as the chip on Today's Plan, then (from free windows) how long this free stretch is
      const body = `Tight on time: ${tightText(x.need, left, by).replace(/^N/, "n")}${inp.mode === "daily" ? "" : ` You have ${hm((Math.min(s.b, x.dl) - s.a) / MIN)} free ${partOfDay(s.a)}.`} Start now?`;
      out.push({id: `r:s:${t.id}:${s.date}`, at: s.a, title: t.title || "Task", body, taskId: t.id, key: t.id + "|" + s.date, kind: "smart"});
    });
    return out.sort((a, b) => a.at - b.at);
  }
  // Keep the record of what was planned: drop plans that never went out, keep a few days of what did
  function remember(sent, list, now){
    const o = {}, today = ymd(new Date(now)), old = addD(today, -3);
    Object.keys(sent || {}).forEach(k => { const ms = Number(sent[k]), d = k.split("|").pop(); if (ms <= now && d >= old) o[k] = ms; });
    (list || []).forEach(r => { if (r && r.kind === "smart" && r.key && !(o[r.key] <= now)) o[r.key] = r.at; });
    return o;
  }
  return {plan, remember, hm, tightText, AHEAD, TIGHT, MIN_WIN, CAP};
})();
/*@@SMR-CORE-END*/

(() => {
  const LS_SENT = "studyboard:smartSent";
  // the two-week trial (see the top of this module)
  const TRIAL_DAYS = 14;
  // the day it started: from the server (PLAN.runSince("smart"), when the trial was taken there), never the device; tests keep it in settings
  const PL = () => typeof PLAN !== "undefined" && PLAN ? PLAN : null;
  const trialStart = () => {
    const L = PL();
    if (L && L.runsKnown && L.runsKnown()) { const t = L.runSince("smart"); if (!t) return ""; const d = new Date(t), p2 = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`; }
    if (sbUser || (!window.__SB_TEST && STORE.enforcedByApp)) return "";   // tests only (a test build, signed out)
    const s = state.settings && state.settings.smartTrial; return typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : "";
  };
  const trialEnds = () => trialStart() ? addDays(trialStart(), TRIAL_DAYS) : "";
  const inTrial = () => !!trialStart() && todayISO() < trialEnds();
  const paywalled = () => !!(SBPRO && SBPRO.locked());
  const locked = () => paywalled() && !inTrial();
  const endsWords = () => { const e = trialEnds(); return e ? parse(addDays(e, -1)).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"}) : ""; };
  async function startTrial(){
    if (!paywalled() || trialStart()) return false;
    const L = PL(); if (!L || !(await L.takeRun("smart", null, {quiet: true, why: "Tight on Time: Today's Plan and a nudge say so when a task needs more time than you have free before it's due."}))) return false;
    state.settings = Object.assign({}, state.settings, {smartTrial: todayISO(), reminders: Object.assign({}, (state.settings && state.settings.reminders) || {}, {smart: true})});
    saveSettings();
    toast(`Tight on Time is on, free until ${endsWords()}`);
    scheduleRender();
    return true;
  }
  const lsGet = () => { try { const v = JSON.parse(localStorage.getItem(LS_SENT) || "null"); return v && typeof v === "object" ? v : {}; } catch (e) { return {}; } };
  const lsSet = v => { try { localStorage.setItem(LS_SENT, JSON.stringify(v)); } catch (e) {} };
  const weekday = s => parse(s).toLocaleDateString(undefined, {weekday: "long"});
  // Free windows for the coming week, cached until something changes
  let FREE = {k: "", av: null, v: null};
  function freeMap(today){
    const last = addDays(today, SMR_CORE.AHEAD), av = availState(), k = today + "|" + (state.updated || 0);
    if (FREE.k === k && FREE.av === av) return FREE.v;
    const ext = availExtMap(today, last), v = {};
    for (let d = today; d <= last; d = addDays(d, 1)) v[d] = availFreeDay(d, null, ext).windows.map(w => ({s: w.s, e: w.e}));
    FREE = {k, av, v}; return v;
  }
  // Without Availability: the week's classes and events, so the nudge goes in time that is really free
  function busyMap(from, to){
    const v = {};
    try { schOccurrences(from, to).forEach(o => { if ((o.type !== "meet" && o.type !== "event") || o.skipped || o.allDay || !o.start || !o.end || !o.date) return; const s = toMin(o.start), e = toMin(o.end); if (e > s) (v[o.date] = v[o.date] || []).push({s, e}); }); } catch (e) {}
    return v;
  }
  function input(c, now){
    const today = todayISO(), wt = t => { try { return (typeof workedToday === "function" && workedToday(t) > 0) || (typeof markedEnough === "function" && markedEnough(t)); } catch (e) { return false; } };
    const last = addDays(today, SMR_CORE.AHEAD);
    const tasks = tasksArr().filter(t => t.due && t.due >= today && t.due <= last && t.status !== "done" && t.type !== "Study" && t.remind !== "off")
      .map(t => ({id: t.id, title: t.title, type: t.type, due: t.due, time: t.time, status: t.status, remind: t.remind, rem: remainingOf(t), worked: wt(t)}));
    if (!tasks.length) return null;
    const active = availActive(), inp = {now, cfg: c, tasks, sent: lsGet(), fmtTime, fmtDay: s => fmtDate(s), fmtWeekday: weekday, mode: active ? "avail" : "daily"};
    if (active) inp.free = freeMap(today);
    else { const sd = studyDay(new Date(now)), th = todayHours(); inp.daily = {h: dailyHours(), today: sd.date === today ? Math.min(th, (sd.night ? sd.end - sd.start : sd.left) / 60) : th, start: sd.start, end: sd.end}; inp.busy = busyMap(today, last); }
    return inp;
  }
  function list(c, now){
    if (!c || !c.smart || locked()) return [];
    const inp = input(c, now); return inp ? SMR_CORE.plan(inp) : [];
  }
  /* The chip on Today's Plan: the same calculation, worked out once a minute (or when something changes) */
  const rmc = () => (state.settings && state.settings.reminders) || {};
  const isOn = () => rmc().smart !== false;
  let TIGHT = {k: "", v: []};
  function tightList(){
    const now = Date.now(), k = `${todayISO()}|${Math.floor(now / 60000)}|${state.updated || 0}|${availState ? availState() : ""}`;
    if (TIGHT.k === k) return TIGHT.v;
    let v = []; try { const c = RM_CORE_CFG(), inp = input(c, now); if (inp) v = SMR_CORE.plan(Object.assign(inp, {tight: true})); } catch (e) { console.warn("tight on time", e); }
    TIGHT = {k, v}; return v;
  }
  const RM_CORE_CFG = () => { try { return window.studyboardReminders && studyboardReminders.core ? studyboardReminders.core.cfgOf(state.settings && state.settings.reminders) : rmc(); } catch (e) { return rmc(); } };
  function chipHtml(t){
    try {
      if (!t || t.status === "done" || t.type === "Study" || !t.id) return "";
      const all = tightList(), x = all.find(y => y.id === t.id); if (!x) return "";
      const L = locked();
      let btns;
      if (L) {
        // the free plan: the tightest task only, with the free trial (once, paced like other offers the app makes by itself)
        if (!paywalled() || trialStart() || all[0] !== x || (window.SBPACE && !SBPACE.take("tight"))) return "";
        btns = `<button type="button" class="btn small" data-act="smr-trial">Try Tight on Time Free</button>`;
      } else {
        if (!isOn()) return "";
        btns = `<button type="button" class="btn small" data-act="smr-plan" data-id="${esc(t.id)}">Plan Time</button><button type="button" class="btn small" data-act="smr-focus" data-id="${esc(t.id)}">Start Focus</button>`;
      }
      return `<span class="pr-tight"><span class="pr-tight-t"><b>Tight on time.</b> ${esc(x.text)}</span><span class="pr-tight-a">${btns}</span></span>`;
    } catch (e) { return ""; }
  }
  /* Plan Time: book the time it needs as work sessions on the free days before it's due (steps of the task, so Today's Plan
     counts them instead of the task's own hours, and Autopilot moves one that's missed). One undoable batch. */
  function planTime(id){
    const t = state.tasks[id]; if (!t || t.status === "done" || !t.due) return;
    if (locked()) { proSheet(); return; }
    const x = tightList().find(y => y.id === id), need = Math.round((x ? x.need / 60 : remainingOf(t)) * 4) / 4;
    const today = todayISO(), lastDay = t.due > today ? addDays(t.due, -1) : today;
    const kinds = window.SBAUTOPILOT && SBAUTOPILOT.core ? SBAUTOPILOT.core.kindOf : (() => "");
    let cap = {}; try { cap = SBAUTOPILOT.capMap(today, lastDay); } catch (e) {}
    const load = {}; tasksArr().forEach(o => { if (o.id !== id && kinds(o) && o.due >= today && o.due <= lastDay) load[o.due] = (load[o.due] || 0) + (Number(o.hours) > 0 ? Number(o.hours) : 1); });
    const plan = []; let left = need;
    for (let d = today, i = 0; d <= lastDay && left > 0.24 && i < 14; d = addDays(d, 1), i++) {
      const c = (cap[d] != null ? cap[d] : dailyHours()), room = (d === today ? Math.min(c, todayHours()) : c) - (load[d] || 0);
      const h = Math.floor(Math.min(1.5, room, left) * 4) / 4;
      if (h >= 0.5 || (h >= 0.25 && h >= left - 0.01)) { plan.push({d, h}); left = Math.round((left - h) * 4) / 4; }
    }
    if (!plan.length) { toast("There's no free time left before it's due to book. Start Focus now, or ask for more time."); return; }
    const n = plan.length; let order = nextOrder("todo");
    const kids = plan.map((p, i) => { const k = newTask({title: `${t.title}: work session ${i + 1} of ${n}`.slice(0, 190), type: "Study", courseId: t.courseId || "", start: p.d, due: p.d, hours: p.h, priority: t.priority || "med", breakdownOf: t.id, step: `${i + 1}/${n}`, notes: "Booked by Tight on Time", order, status: "todo"}); order += 10; return {kind: "task", id: k.id, after: k}; });
    const parent = Object.assign(clone(t), {breakdownParent: true, bdDue: t.due, bdKind: "tight", bdHours: Math.round(need * 4) / 4});
    const days = plan.map(p => { const dd = dayDiff(today, p.d); return dd === 0 ? "today" : dd === 1 ? "tomorrow" : parse(p.d).toLocaleDateString(undefined, {weekday: "short"}); });
    const andL = a => a.length <= 1 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
    applyChanges(kids.concat([{kind: "task", id: t.id, after: normTask(parent)}]), `Booked ${SMR_CORE.hm((need - left) * 60)} for ${t.title}: ${andL(days)}.${left > 0.24 ? ` About ${SMR_CORE.hm(left * 60)} doesn't fit before it's due.` : ""}`);
  }
  // Settings > Autopilot's switch ("Warn me when time is tight")
  const state0 = () => ({on: isOn() && !locked(), locked: locked(), trialEnds: inTrial() ? endsWords() : ""});
  async function set(on){
    if (locked()) {
      if (on && paywalled() && !trialStart()) return startTrial();
      if (on) proSheet();
      return false;
    }
    state.settings = Object.assign({}, state.settings, {reminders: Object.assign({}, rmc(), {smart: !!on})}); saveSettings();
    try { if (window.studyboardReminders) studyboardReminders.refresh(); } catch (e) {}
    scheduleRender();
    toast(on ? "Tight on Time is on. Today's Plan and a reminder say so when a task needs more time than you have free." : "Tight on Time is off.");
    return true;
  }
  const proSheet = () => { if (typeof PLAN !== "undefined" && PLAN) PLAN.openSheet(`${trialStart() ? "Your two free weeks of Tight on Time are over. It's" : "Tight on Time is"} part of Studyboard Pro: Today's Plan and a nudge say so when a task needs more time than you have free before it's due.`); };
  // The final reminders list, after quiet hours and duplicates: remember what is planned
  function seen(all){
    const prev = lsGet(), next = SMR_CORE.remember(prev, (all || []).filter(r => r.kind === "smart" && r.key), Date.now());
    if (JSON.stringify(next) !== JSON.stringify(prev)) lsSet(next);
  }
  // The in-app toast offers Start Focus (an exam taken in person opens instead)
  function action(r){
    const t = r && r.kind === "smart" && state.tasks[r.taskId];
    if (!t || t.status === "done") return null;
    let can = true; try { can = typeof canDoNow !== "function" || canDoNow(t); } catch (e) {}
    return can ? {label: "Start Focus", fn: () => { try { if (dlg.open) dlg.close(); } catch (e) {} openPomo(t.id); }} : null;
  }
  // Its row in Reminders and Notifications (inside Study Nudges: a fixed time, or when time is tight)
  function row(c){
    const what = "When a task due this week needs more time than you have free before it, Today's Plan says so and a nudge comes at the start of your next free time.";
    const link = `<button type="button" class="link-btn" data-act="ap-settings">Autopilot Settings</button>`;
    if (paywalled() && !trialStart()) return `<div class="rm-row smr-try"><span>When time is tight (Tight on Time)</span><button type="button" class="btn small" data-act="smr-trial">Try Free for 2 Weeks</button></div>
      <p class="mini" style="margin:0">${what} Free for two weeks, then part of Studyboard Pro.</p>`;
    if (locked()) return `<button type="button" class="pro-linkrow" data-act="smr-pro"><span>When time is tight (Tight on Time) <span class="mini" style="font-weight:400;color:var(--muted)">(your free two weeks are over)</span></span>${PRO_BADGE}</button>`;
    return `<div class="rm-row"><label class="mi-check"><input type="checkbox" data-rm="smart" ${c.smart ? "checked" : ""}> When time is tight (Tight on Time)${!inTrial() && tagPro() ? " " + PRO_BADGE : ""}</label></div>
      <p class="mini" style="margin:0">${what}${inTrial() ? ` <b>Free trial until ${esc(endsWords())}.</b>` : ""} Also in ${link}.</p>`;
  }
  hook("act", (act, el, id) => {
    if (act === "smr-pro") { proSheet(); return true; }
    if (act === "smr-plan") { planTime((el && el.dataset.id) || id); return true; }
    if (act === "smr-focus") { const tid = (el && el.dataset.id) || id; if (state.tasks[tid]) { try { if (dlg.open) dlg.close(); } catch (e) {} openPomo(tid); } return true; }
    return false;
  });
  if (SBPRO) SBPRO.addFeature({id: "smartremind", name: "Tight on Time", where: "Today's Plan: a task that needs more time than you have free says so, with Plan Time. Settings, Autopilot.", act: "ap-settings", icon: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="M12 2v1"/>'});
  SBSMART = window.SBSMART = {list, seen, action, row, startTrial, inTrial, chipHtml, planTime, tight: tightList, state: state0, set, core: SMR_CORE};
})();
