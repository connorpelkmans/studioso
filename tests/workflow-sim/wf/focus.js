// Focus timer: the student logs study with the Focus timer, started from a task's "Start Focus" button (act pomo-task).
// mode "routines" (Mateo): saves a custom routine on day 0 (60-minute blocks), logs practiceH hours a day on the current
//   lesson-prep task in back-to-back sessions, switches task part way through a session once a week, and once a week leaves a
//   session running when they close the app (credited on the next open).
// mode "pomodoro" (default): one or two 25-minute sessions on Do This Next.  mode "sprout": the same, and checks the sprout shows.
// The page clock is moved on with page.clock.fastForward so the timer really runs out; S.hour is moved on with it.
// Ledger: minutes the student focused, per task and per day, against task.focusMin / workLog and the Insights heatmap.
"use strict";
const U = require("./C-lib/util");
const WF = "focus";

const cfgOf = S => Object.assign({mode: "pomodoro", use: 0.5, practiceH: 1}, (S.p.wfp || {})[WF] || {});
const taskInfo = (S, id) => S.page.evaluate(i => { const t = window.__sbApp.state.tasks[i]; if (!t) return null;
  return {id: t.id, title: t.title, status: t.status, focusMin: Number(t.focusMin) || 0, log: (t.workLog || []).map(w => [w.d || w.day, w.m || w.min]), pomos: t.pomos || 0}; }, id);
const pomoState = S => S.page.evaluate(() => { const p = window.__sbPomo && window.__sbPomo.pomo; return p ? {running: p.running, mode: p.mode, taskId: p.taskId, endAt: p.endAt, preset: p.preset || 0, leftMin: p.running ? Math.round((p.endAt - Date.now()) / 60000) : 0, dlg: ((document.querySelector("#pomoDlg[open]") || {}).innerText || "").replace(/\s+/g, " ").slice(0, 120)} : null; });

async function target(S, cfg){
  const ts = (await S.tasks()).filter(t => t.status !== "done");
  if (cfg.mode === "routines") {
    const today = S.iso();
    const prep = ts.filter(t => /lesson|prep|practice/i.test(t.title) && t.due >= today).sort((a, b) => a.due < b.due ? -1 : 1)[0];
    if (prep) return {id: prep.id, title: prep.title};
  }
  const pl = await U.planNow(S);
  if (pl.next && pl.next.id) { const id = String(pl.next.id), r = pl.ranked.find(x => x.id === pl.next.id) || {}, host = ts.find(x => x.id === id.replace(/^study:/, "")) || {};
    return {id: id.replace(/^study:/, ""), title: r.title || pl.next.title || host.title || "", study: /^study:/.test(id)}; }
  return ts[0] ? {id: ts[0].id, title: ts[0].title} : null;
}

// one focus session of `mins` on task t; returns minutes credited to the task
async function session(S, t, mins, cfg){
  const st = S.store(WF), before = await taskInfo(S, t.id);
  await S.act("pomo-task", t.id, Object.assign({mins: String(mins)}, t.study ? {study: "1"} : {}));
  await S.page.waitForTimeout(300);
  let p = await pomoState(S);
  if (p && p.running && p.mode !== "focus") {
    // the break that started by itself after the last session is still running: Start Focus didn't start a focus session
    S.metric(WF, "startDuringBreak", 1);
    if (!st.breakEx) { st.breakEx = `${S.iso()} "${t.title}": tapped Start ${mins}m Focus, timer stayed on ${p.mode} (${p.leftMin} min left). Dialog: "${p.dlg}"`; S.journal(WF, "Tapped Start Focus for my next block but the timer stayed on the break; I had to wait for it to end and tap again."); }
    await S.page.clock.fastForward(Math.max(0, p.leftMin) * 60000 + 65000); await S.page.waitForTimeout(400); await S.clear();
    S.hour = Math.min(23.9, S.hour + (p.leftMin + 1) / 60);
    await S.act("pomo-task", t.id, Object.assign({mins: String(mins)}, t.study ? {study: "1"} : {})); await S.page.waitForTimeout(300);
    p = await pomoState(S);
  }
  if (!p || !p.running || p.mode !== "focus") { S.metric(WF, "notStarted", 1); S.finding(WF, "bug", 2, "Start Focus didn't start the timer", `${S.iso()} ${t.title}: pomo ${JSON.stringify(p)}`); return 0; }
  const len = p.leftMin;
  if (cfg.mode === "sprout" && !st.sproutChecked) {
    st.sproutChecked = true;
    const on = await S.page.evaluate(() => typeof window.SBSPROUT !== "undefined" || !!document.querySelector("#pomoDlg .sprout, #pomoDlg [class*=sprout]"));
    S.metric(WF, "sproutVisible", on ? 1 : 0, "set");
    if (!on) S.finding(WF, "missing", 1, "Focus Sprout is switched off, so the student who wanted it gets the plain timer", "01-focus-sprout.js:17-18 SPROUT_ON needs localStorage 'studyboard:focusSprout' = 'on'; there is no setting for it. Hailey's growing-plant motivation isn't available.");
  }
  await S.page.clock.fastForward(mins * 60000 + 3000);
  await S.page.waitForTimeout(500);
  S.hour = Math.min(23.9, S.hour + (mins + 0.1) / 60);
  await S.clear();
  const after = await taskInfo(S, t.id);
  const got = after && before ? after.focusMin - before.focusMin : 0;
  if (!t.study) st.exp[t.id] = (st.exp[t.id] || 0) + mins;
  st.day[S.iso()] = (st.day[S.iso()] || 0) + mins;
  S.metric(WF, "sessions", 1); S.metric(WF, "minutesFocused", mins); S.metric(WF, "minutesCredited", got);
  if (!t.study && Math.abs(got - mins) > 1) S.finding(WF, "bug", 2, "a finished focus session isn't credited to its task in full", `${S.iso()} "${t.title}": ${mins} min session, focusMin +${got} (timer length ${len} min)`);
  return got;
}

async function makeRoutine(S){
  await S.act("pomo-open"); await S.page.waitForTimeout(300);
  const ok = await S.page.evaluate(() => { const d = document.querySelector("#pomoSetD"); if (!d) return false; d.open = true;
    const f = document.querySelector("#psFocus"); f.value = "60"; f.dispatchEvent(new Event("input", {bubbles: true})); f.dispatchEvent(new Event("change", {bubbles: true})); return true; });
  if (!ok) { S.fail(WF, "routine: no timer settings", "#pomoSetD missing"); return; }
  await S.act("pro-rt-new"); await S.page.waitForTimeout(300);
  const inp = S.page.locator('dialog[open] input[name="name"]');
  if (!(await inp.count())) { S.fail(WF, "routine sheet", "no name field"); await S.clear(); return; }
  await inp.fill("Practice Block");
  await S.page.locator("dialog[open] [data-submit]").first().click(); await S.page.waitForTimeout(300);
  const r = await S.page.evaluate(() => (window.__sbApp.state.settings.routines || []).map(x => x.name + ":" + x.focus));
  S.metric(WF, "routinesSaved", r.length, "set");
  S.journal(WF, `Saved my routine: ${r.join(", ") || "nothing saved"}. A practice block is 60 minutes; I do three a day.`);
  await S.clear();
}

async function checkLeftRunning(S){
  const st = S.store(WF), lr = st.left; if (!lr) return;
  st.left = null;
  const after = await taskInfo(S, lr.id), got = after ? after.focusMin - lr.before : 0;
  const toast = await S.page.evaluate(() => (document.querySelector("#toast") || {}).innerText || "");
  S.metric(WF, "leftRunningChecks", 1);
  if (Math.abs(got - lr.mins) > 1) S.finding(WF, "bug", 2, "a focus session that ended while the app was closed isn't credited", `${lr.date} "${lr.title}": left a ${lr.mins} min session running; next open +${got} min`);
  else { S.metric(WF, "leftRunningCredited", 1); st.exp[lr.id] = (st.exp[lr.id] || 0) + lr.mins; st.day[lr.date] = (st.day[lr.date] || 0) + lr.mins; }
  if (after) { const day = after.log.find(x => x[0] === lr.date); if (!day && after.log.length) S.metric(WF, "leftRunningWrongDay", 1); }
  S.journal(WF, `Yesterday's session I left running was counted: +${got} min on "${lr.title}". ${toast.slice(0, 120)}`);
}

async function retaskCheck(S, t, cfg){
  if (t.study) return;
  const ts = (await S.tasks()).filter(x => x.status !== "done" && x.id !== t.id && x.due >= S.iso() && !/^(exam|quiz|test)$/i.test(x.type || "") && !/\b(quiz|test|exam|midterm|final)\b/i.test(x.title)).sort((a, b) => a.due < b.due ? -1 : 1);
  const other = ts[0]; if (!other) return;
  const bA = await taskInfo(S, t.id), bB = await taskInfo(S, other.id);
  await S.act("pomo-task", t.id, {mins: "50"}); await S.page.waitForTimeout(300);
  await S.page.clock.fastForward(20 * 60000); await S.page.waitForTimeout(300);
  await S.act("pomo-task", other.id, {mins: "30"}); await S.page.waitForTimeout(300);
  await S.page.clock.fastForward(30 * 60000 + 3000); await S.page.waitForTimeout(500);
  S.hour = Math.min(23.9, S.hour + 50.1 / 60);
  await S.clear();
  const aA = await taskInfo(S, t.id), aB = await taskInfo(S, other.id);
  const gA = aA.focusMin - bA.focusMin, gB = aB.focusMin - bB.focusMin;
  S.metric(WF, "retaskChecks", 1);
  const st = S.store(WF); st.exp[t.id] = (st.exp[t.id] || 0) + 20; st.exp[other.id] = (st.exp[other.id] || 0) + 30; st.day[S.iso()] = (st.day[S.iso()] || 0) + 50;
  if (Math.abs(gA - 20) > 1 || Math.abs(gB - 30) > 1) S.finding(WF, "bug", 2, "switching task part way through a focus session credits the wrong minutes", `${S.iso()}: 20 min on "${t.title}" then 30 on "${other.title}"; credited +${gA} / +${gB}`);
  S.journal(WF, `Switched from "${t.title}" to "${other.title}" 20 minutes in: credited ${gA} and ${gB} minutes.`);
}

module.exports = {
  id: WF,
  async init(S){
    const st = S.store(WF); st.exp = {}; st.day = {}; st.wk = -1;
    if (cfgOf(S).mode === "routines") await makeRoutine(S);
  },
  async day(S){
    const cfg = cfgOf(S), st = S.store(WF);
    await checkLeftRunning(S);
    if (S.R() > cfg.use) return;
    const t = await target(S, cfg); if (!t) return;
    const blk = cfg.mode === "routines" ? 60 : 25;
    let n = cfg.mode === "routines" ? Math.max(1, Math.round(cfg.practiceH * 60 / blk)) : 1 + (S.R() < 0.4 ? 1 : 0);
    n = Math.min(n, Math.floor((23.5 - S.hour) * 60 / (blk + 6)));
    if (n <= 0) { S.metric(WF, "tooLateToFocus", 1); return; }
    const wk = U.week(S.d), weekly = st.wk !== wk;
    if (weekly && n >= 2 && S.hour < 21) { st.wk = wk; await retaskCheck(S, t, cfg); n -= 1; }
    for (let i = 0; i < n; i++) await session(S, t, blk, cfg);
    // once a week (mid week) leave one running and close the app
    if (cfg.mode === "routines" && S.dow() === 4 && S.hour < 22.5) {
      const b = await taskInfo(S, t.id), q = await pomoState(S);
      if (q && q.running && q.mode !== "focus") { await S.page.clock.fastForward(Math.max(0, q.leftMin) * 60000 + 65000); await S.page.waitForTimeout(300); await S.clear(); }
      await S.act("pomo-task", t.id, {mins: "60"}); await S.page.waitForTimeout(300);
      st.left = {id: t.id, title: t.title, mins: 60, before: b.focusMin, date: S.iso()};
      S.journal(WF, `${S.iso()}: started one more hour on "${t.title}" and closed the app.`);
    }
    const info = await taskInfo(S, t.id);
    S.journal(WF, `${S.iso()} ${U.hm(Math.round(S.hour * 60))}: ${n} x ${blk} min on "${t.title}" (task now has ${info ? info.focusMin : "?"} focus min).`);
  },
  async end(S){
    const st = S.store(WF);
    // heatmap per day vs what was focused
    const hm = await S.page.evaluate(() => { try { return window.SBHEAT.data(); } catch (e) { return null; } });
    if (hm) {
      let under = 0, days = 0; const ex = [];
      Object.keys(st.day).forEach(d => { days++; const f = (hm[d] || {}).focus || 0; if (f + 2 < st.day[d]) { under++; if (ex.length < 4) ex.push(`${d}: focused ${st.day[d]} min, heatmap ${f}`); } });
      S.metric(WF, "heatDays", days, "set"); S.metric(WF, "heatDaysUnder", under, "set");
      if (under >= 2) S.finding(WF, "bug", 2, "Insights heatmap shows less focus than was logged", ex.join("; "));
    }
    // per-task totals
    const ids = Object.keys(st.exp); let short = 0; const ex = [];
    for (const id of ids) { const t = await taskInfo(S, id); if (t && t.focusMin + 2 < st.exp[id]) { short++; if (ex.length < 4) ex.push(`${t.title}: ${st.exp[id]} focused, focusMin ${t.focusMin}`); } }
    S.metric(WF, "tasksShort", short, "set");
    if (st.breakEx) S.finding(WF, "bug", 2, "Start Focus on a task does nothing while the automatic break is running", `${S.log.metrics[WF].startDuringBreak} times. e.g. ${st.breakEx}. 01-focus.js:556-557 pomo-task only sets the preset and calls pomoStart() when !pomo.running; autoBreak (on by default, :4) means a break is running right after every session.`);
    if (short) S.finding(WF, "bug", 2, "task focus totals are lower than the sessions logged on them", ex.join("; "));
  },
  summary(S){ return {}; }
};
