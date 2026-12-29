/* ===== module: 01-focus.js: the app's core, the Pomodoro focus timer ===== */
/* Pomodoro focus timer */
const POMO_HOW = `<ol><li><b>Pick one task</b> and start a 25-minute focus session (one "pomodoro").</li><li><b>Work only on that task</b> until the timer rings. If something else comes up, jot it down for later.</li><li><b>Take a 5-minute break.</b> Stand up, stretch, get water: anything but work.</li><li><b>After four sessions, take a longer break</b> of 15 to 30 minutes.</li></ol><p>Short, timed bursts make it easier to start and keep your focus fresh, and counting sessions shows how long things really take. Studyboard's Classic routine uses these times. The method was created by Francesco Cirillo in the late 1980s.</p>`;
const POMO_DEF = {focus: 25, short: 5, long: 15, every: 4, autoBreak: true, autoFocus: false, sound: "chime", volume: 0.8, notify: true};
const POMO_LS = "studioso:pomo";
const MODE_LABEL = {focus: "Focus", short: "Short Break", long: "Long Break"};
const TOMATO = '<svg class="tomato-ic" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 8.1c-2.3-1-5.7-.6-7.4 1.9-1.6 2.4-1.2 6.2 1.2 8.6 1.6 1.6 3.8 2.5 6.2 2.5s4.6-.9 6.2-2.5c2.4-2.4 2.8-6.2 1.2-8.6-1.7-2.5-5.1-2.9-7.4-1.9z" fill="currentColor"/><path d="M15.52 7.66C17.02 7.89 18.47 8.61 19.4 10C21 12.4 20.6 16.2 18.2 18.6C16.6 20.2 14.4 21.1 12 21.1C10.3 21.1 8.7 20.6 7.4 19.8C18.05 21.25 20.46 8.42 15.52 7.66Z" fill="#000" opacity=".18"/><path d="M6.9 11.6c.6-1.4 1.8-2.2 3-2.4" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/><path d="M12 11.4l-1.5-2-3.8 1.2 2.3-2.4-2-1.8 3.3.4L12 5.2l1.7 1.6 3.3-.4-2 1.8 2.3 2.4-3.8-1.2z" fill="var(--leaf,#2E9D5B)" stroke="var(--leaf-d,#1F7A44)" stroke-width=".8" stroke-linejoin="round"/><path d="M12 7.6c-.02-1.5.5-2.75 1.65-3.75" fill="none" stroke="var(--leaf-d,#1F7A44)" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="7.6" r=".9" fill="var(--leaf-d,#1F7A44)"/></svg>';
// Minutes for a focus session on a task: the timer length you chose, cut short only when that would
// run past the time the plan gives this task today (so the session ends as that work is done)
function focusMinsFor(taskId){
  const d = Math.round(Number(pomoCfg().focus) || 25), x = FOCUS && FOCUS.info && taskId ? FOCUS.info[taskId] : null;
  const a = x && x.alloc > 0 ? Math.round(x.alloc * 60 / 5) * 5 : 0;
  return a >= 5 && a < d ? a : d;
}
const pomoCfg = () => Object.assign({}, POMO_DEF, (state.settings && state.settings.pomo) || {});
function pomoLoad(){
  const base = {mode: "focus", running: false, endAt: 0, left: 0, cycle: 0, taskId: "", courseId: "", day: "", sessions: 0, minutes: 0};
  try { return Object.assign(base, JSON.parse(localStorage.getItem(POMO_LS) || "{}")); } catch(e) { return base; }
}
let pomo = pomoLoad(), pomoTimer = null;
// The course this focus time counts for: the task's course, or the course picked with No particular task (studying for the
// course in general). Focus events carry it, so the focus log (Coach, Focus History) and the Study Days heatmap count the time for that course
function pomoCourse(){
  const t = pomo.taskId && state.tasks[pomo.taskId];
  if (t) return t.courseId || "";
  return pomo.courseId && courseOf(pomo.courseId) ? pomo.courseId : "";
}
const modeMs = m => m === "focus" && Number(pomo.preset) > 0 ? Number(pomo.preset) * 60000 : Math.max(1, Number(pomoCfg()[m === "focus" ? "focus" : m === "short" ? "short" : "long"]) || 1) * 60000;
// The length of the session under way, kept from when it started (new timer settings apply to the next one)
const pomoLen = () => (pomo.running || pomo.left > 0) && Number(pomo.len) > 0 ? Number(pomo.len) : modeMs(pomo.mode);
const pomoLeft = () => pomo.running ? Math.max(0, pomo.endAt - Date.now()) : (pomo.left > 0 ? pomo.left : modeMs(pomo.mode));
const fmtClock = ms => { const s = Math.ceil(ms / 1000), m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, "0")}`; };
function pomoSave(){ try { localStorage.setItem(POMO_LS, JSON.stringify(pomo)); } catch(e) {} }
function pomoToday(){ if (pomo.day !== todayISO()) { pomo.day = todayISO(); pomo.sessions = 0; pomo.minutes = 0; } }
const inFrame = (() => { try { return window.self !== window.top; } catch(e) { return true; } })();
const notifySupported = () => "Notification" in window && !inFrame;

/* Sound: the alarm recordings (or tones) played through Web Audio */
let AC = null, alarmOsc = [], alarmGain = null, flashT = null;
function audio(){
  try {
    if (AC && AC.state === "closed") AC = null;
    if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); }
    // "suspended", or "interrupted" after iOS had the app in the background or took the sound for a call
    if (AC.state !== "running") AC.resume().catch(() => {});
  } catch(e) { AC = null; }
  return AC;
}
function tone(ac, dest, t, freq, dur, type, gain){
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05); alarmOsc.push(o);
}
// The alarms are recordings (sounds/alarm-*.mp3, public domain: sounds/CREDITS.md), loaded when the timer is opened or started and
// kept for offline use; the tones here stand in only when one can't be loaded
const synChime = (ac, d, t, v) => { [[1318.5, 0], [1046.5, .24], [1568, .48]].forEach(([f, o]) => { tone(ac, d, t + o, f, 1.3, "sine", .55 * v); tone(ac, d, t + o, f * 2, .7, "sine", .12 * v); }); return 2.0; };
const synGentle = (ac, d, t, v) => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(ac, d, t + i * .26, f, 1.5, "triangle", .38 * v)); return 2.6; };
const recAlarm = (file, syn) => (ac, d, t, v) => {
  const b = window.SBSFX && SBSFX.buffer ? SBSFX.buffer(file) : null;
  if (!b) return syn(ac, d, t, v);
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b; g.gain.value = v; s.connect(g); g.connect(d); s.start(t); alarmOsc.push(s);
  return b.duration;
};
const SOUNDS = {
  chime:      {label: "Chime",        file: "alarm-chime",      play: null, syn: synChime},
  bell:       {label: "School bell",  file: "alarm-bell",       play: null, syn: (ac, d, t, v) => { for (let i = 0; i < 10; i++) { tone(ac, d, t + i * .09, 1250, .08, "square", .12 * v); tone(ac, d, t + i * .09, 1870, .06, "triangle", .08 * v); } return 1.2; }},
  digital:    {label: "Alarm clock",  file: "alarm-clock",      play: null, syn: (ac, d, t, v) => { for (let i = 0; i < 4; i++) tone(ac, d, t + i * .17, 988, .1, "square", .2 * v); return 1.3; }},
  gentle:     {label: "Gentle rise",  file: "alarm-gentle",     play: null, syn: synGentle},
  bowl:       {label: "Singing bowl", file: "alarm-bowl",       play: null, syn: synGentle},
  windchimes: {label: "Wind chimes",  file: "alarm-windchimes", play: null, syn: synChime},
  musicbox:   {label: "Music box",    file: "alarm-musicbox",   play: null, syn: synGentle}
};
Object.values(SOUNDS).forEach(s => { s.play = recAlarm(s.file, s.syn); });
// Loads an alarm's recording (the one picked, by default); resolves when it's ready (or can't be had)
function alarmLoad(name){
  const s = SOUNDS[name || pomoCfg().sound]; if (!s || !window.SBSFX || !SBSFX.load) return Promise.resolve(null);
  return SBSFX.load(s.file);
}
function playAlarm(name, vol, repeats){
  stopAlarm();
  if (name === "none") return true;   // "No Sound": the on-screen alert and notification only
  const ac = audio(); if (!ac) return false;
  alarmGain = ac.createGain(); alarmGain.gain.value = 1; alarmGain.connect(ac.destination);
  let t = ac.currentTime + 0.05; const s = SOUNDS[name] || SOUNDS.chime;
  for (let r = 0; r < repeats; r++) t += s.play(ac, alarmGain, t, Math.max(0.05, Math.min(1, vol))) + 0.6;
  audioIdle((t - 0.6 - ac.currentTime) * 1000 + 300);   // (no wait for the gap after the last ring)
  return true;
}
// The sound system is switched off once a sound has played: left running, iOS counts the app as playing audio (a speaker
// in the Dynamic Island, squeezing the timer out of it). Switching it back on later needs no tap.
let audioIdleT = 0;
function audioIdle(ms){
  clearTimeout(audioIdleT);
  audioIdleT = setTimeout(() => {
    try { if (AC && AC.state === "running") AC.suspend().catch(() => {}); } catch(e) {}
  }, Math.max(0, ms));
}
function stopAlarm(){
  alarmOsc.forEach(o => { try { o.stop(); } catch(e) {} }); alarmOsc = [];
  if (alarmGain) { try { alarmGain.disconnect(); } catch(e) {} alarmGain = null; }
  audioIdle(150);
  clearInterval(flashT); flashT = null; setTitle();
}

/* Timer */
function pomoSchedule(){
  clearTimeout(pomoTimer);
  if (pomo.running) pomoTimer = setTimeout(() => pomoDue(pomoLate), Math.max(0, pomo.endAt - Date.now()) + 30);
}
function pomoStart(){
  audio(); audioIdle(400); alarmLoad();   // switched on with the tap, so the alarm can play later, then off again
  const cfg = pomoCfg();
  if (cfg.notify && notifySupported() && Notification.permission === "default") { try { Notification.requestPermission().then(() => renderPomo()); } catch(e) {} }
  pomoToday();
  nativeAlarm();
  if (!(pomo.left > 0) || !(Number(pomo.len) > 0)) { pomo.len = modeMs(pomo.mode); pomo.done = 0; }
  pomo.endAt = Date.now() + pomoLeft(); pomo.left = 0; pomo.running = true;
  if (pomo.mode === "focus") sbHaptic("lift");
  pomoSave(); pomoSchedule(); pomoUI(true);
  try {
    const t = pomo.mode === "focus" && pomo.taskId && state.tasks[pomo.taskId];
    if (t && t.status === "todo" && !MILESTONE(t.type)) applyChanges([{kind: "task", id: t.id, after: Object.assign(clone(t), {status: "doing", order: nextOrder("doing")})}], `${t.title} moved to ${STATUS_LABEL.doing}`);
  } catch (e) { console.warn(e); }
  fire("focus", {type: "start", mode: pomo.mode, endAt: pomo.endAt, taskId: pomo.taskId, courseId: pomoCourse()});
}
function pomoPause(){ if (!pomo.running) return; pomo.left = Math.max(1000, pomo.endAt - Date.now()); pomo.pausedAt = Date.now(); pomo.running = false; clearTimeout(pomoTimer); pomoSave(); pomoUI(true); fire("focus", {type: "pause", mode: pomo.mode}); }
// Minutes of a running or paused focus session already done
function pomoElapsedMin(){
  if (pomo.mode !== "focus" || !(pomo.running || pomo.left > 0)) return 0;
  const total = pomoLen(), left = Math.min(total, pomo.running ? Math.max(0, pomo.endAt - Date.now()) : pomo.left);
  return Math.max(0, (total - left) / 60000 - (Number(pomo.done) || 0));
}
// Stopping a focus session early
const pomoEarly = (min, why) => {
  const m = Math.min(180, Math.round(Number(min) || 0)); if (m < 1) return 0;
  const A = accOf();
  if (A) { try { A.early(m, pomo.taskId, why, pomoCourse()); } catch(e) { console.warn(e); } }
  else { try { if (typeof SBSTATS !== "undefined") SBSTATS.addFocus(m, "timer"); pomoToday(); pomo.minutes += m; pomoSave(); } catch(e) { console.warn(e); } }
  fire("focus", {type: "early", mode: "focus", minutes: m, taskId: pomo.taskId, courseId: pomoCourse(), why});
  return m;
};
// A focus session moved to another task part way: the minutes so far go to the task they were spent on, the rest to the new one.
// A task brings its course with it
function pomoRetask(id){
  id = id || "";
  if (id === (pomo.taskId || "")) return;
  pomoSplit();
  pomo.taskId = id;
  const t = id && state.tasks[id]; if (t && t.courseId) pomo.courseId = t.courseId;
  pomoSave();
}
// The same for the course: the minutes so far count for the course they were spent on. A task from another course is let go
// (No particular task), so the session is for the new course in general
function pomoRecourse(cid){
  cid = cid || "";
  if (cid === pomoCourse() && cid === (pomo.courseId || "")) return;
  const t = pomo.taskId && state.tasks[pomo.taskId], keepTask = !!t && !!cid && t.courseId === cid;
  if (cid !== pomoCourse()) pomoSplit();
  pomo.courseId = cid; if (!keepTask) pomo.taskId = "";
  pomoSave();
}
function pomoSplit(){ if (pomo.mode === "focus" && (pomo.running || pomo.left > 0)) { const m = pomoEarly(pomoElapsedMin(), "switch"); if (m) pomo.done = (Number(pomo.done) || 0) + m; } }
function pomoReset(){ const was = pomo.running, el = pomoElapsedMin(); pomo.preset = 0; pomo.len = 0; pomo.done = 0; pomo.running = false; pomo.left = 0; clearTimeout(pomoTimer); pomoSave(); pomoUI(true); pomoEarly(el, "reset"); if (was) fire("focus", {type: "stop", mode: pomo.mode, taskId: pomo.taskId, courseId: pomoCourse()}); }
function pomoSetMode(m){ const el = pomoElapsedMin(); if (el > 0) pomoEarly(el, m === pomo.mode ? "reset" : "skip"); pomo.mode = m; pomo.preset = 0; pomo.len = 0; pomo.done = 0; pomo.running = false; pomo.left = 0; clearTimeout(pomoTimer); pomoSave(); pomoUI(true); }
// Tapping a mode button: ending a focus session for a break asks first
function pomoPickMode(m){
  if (m === pomo.mode && (pomo.running || pomo.left > 0)) return;
  const el = pomoElapsedMin();
  if (pomo.mode !== "focus" || m === "focus" || el < 1) { pomoSetMode(m); return; }
  askBox({title: "End This Focus Session?", text: `You've focused for ${fmtMins(el)}. Switching to a break ends this session. The time you focused is kept.`, yes: `Start ${MODE_LABEL[m]}`, no: "Keep Focusing"})
    .then(ok => { if (ok) { pomoSetMode(m); pomoStart(); } });
}
function pomoSkip(){ const next = pomo.mode === "focus" ? ((pomo.cycle + 1) % pomoCfg().every === 0 ? "long" : "short") : "focus"; if (pomo.mode === "long") pomo.cycle = 0; pomoSetMode(next); }
// Only one tab or window finishes a session (credits it and rings): the first to claim its end time. The others take
// the finished timer from storage.
const POMO_FIN = "studioso:pomo-fin";
const pomoStored = () => { try { const raw = localStorage.getItem(POMO_LS); return raw ? pomoLoad() : null; } catch(e) { return null; } };
function pomoAdopt(p){ pomo = p; pomoSchedule(); pomoUI(true); }
// missed: it ended while the app was closed or the device slept. quiet: that was hours ago, so there's a note instead of the alarm
function pomoEnd(missed, quiet){
  if (!pomo.running) return;
  const end = pomo.endAt, go = () => {
    const cur = pomoStored();
    let fin = ""; try { fin = localStorage.getItem(POMO_FIN) || ""; } catch(e) {}
    if (cur && (fin === String(end) || !cur.running || cur.endAt !== end)) { pomoAdopt(cur); return; }
    try { localStorage.setItem(POMO_FIN, String(end)); } catch(e) {}
    if (!pomo.running || pomo.endAt !== end) return;
    if (!quiet) { pomoFinish(missed); return; }
    if (pomo.mode !== "focus") { pomo.running = false; pomo.left = 0; pomo.len = 0; pomo.mode = "focus"; pomoSave(); pomoUI(true); return; }
    const m = Math.max(1, Math.round(pomoLen() / 60000) - (Number(pomo.done) || 0));
    pomoFinish(true, true);
    // a moment later, so the reminders shown on opening or waking don't write over it
    setTimeout(() => toast(`Your ${m}-minute focus session from ${pomoWhen(end)} ended while you were away. It's counted.`), 6000);
  };
  try { if (navigator.locks && navigator.locks.request) { navigator.locks.request("studioso-pomo-finish", go).catch(e => console.warn(e)); return; } } catch(e) {}
  go();
}
// The timer is up. Noticed right away, it rings. Noticed later (the app was closed, or the laptop or phone slept through the end),
// the session counts on the day and at the time it ended, with no alarm and no break started late.
// (Two minutes' allowance: a browser runs the timers of a tab in the background only once a minute)
function pomoLate(){
  if (!pomo.running || Date.now() < pomo.endAt) return;
  const late = Date.now() - pomo.endAt;
  pomoEnd(late >= 2 * 60000, late >= 3 * 3600000);
}
// quiet: a session that ended long ago, counted without the alarm
function pomoFinish(missed, quiet){
  if (!pomo.running) return;
  // minutes already logged to another task when the session changed task part way (pomoRetask) aren't counted twice
  const cfg = pomoCfg(), done = pomo.mode, fm = done === "focus" ? Math.max(1, Math.round(pomoLen() / 60000) - (Number(pomo.done) || 0)) : 0;
  // a session that ended while Studyboard was closed or the device slept counts on the day it ended
  const endDay = missed && pomo.endAt ? isoDay(pomo.endAt) : todayISO(), endAt = missed && pomo.endAt ? pomo.endAt : 0;
  pomo.running = false; pomo.left = 0; pomo.preset = 0; pomo.len = 0; pomo.done = 0; clearTimeout(pomoTimer);
  pomoToday();
  if (done === "focus") {
    pomo.cycle++; if (endDay === todayISO()) { pomo.sessions++; pomo.minutes += fm; }
    const t = pomo.taskId && state.tasks[pomo.taskId];
    // A group project task: the minutes go to its own focus record (see gtAddWork)
    if (!t && isGt(pomo.taskId)) gtAddWork(pomo.taskId, fm);
    if (t) {
      const n = addWork(clone(t), fm, "focus", endDay, endAt); n.pomos = (Number(n.pomos) || 0) + 1;
      applyChanges([{kind: "task", id: t.id, after: n}], null);
      try { const x = FOCUS && FOCUS.info ? FOCUS.info[t.id] : null; if (x && enoughToday(state.tasks[t.id], x)) toast(`That's the time planned for “${t.title}” today. Moving on to the next thing.`); } catch (e) {}
    }
  }
  const next = done === "focus" ? (pomo.cycle % (Number(cfg.every) || 4) === 0 ? "long" : "short") : "focus";
  if (done === "long") pomo.cycle = 0;
  pomo.mode = next;
  const auto = !missed && ((next !== "focus" && cfg.autoBreak) || (next === "focus" && cfg.autoFocus));
  if (quiet) { pomo.mode = "focus"; if (done === "long") pomo.cycle = 0; }
  pomoSave();
  if (auto) { pomo.len = modeMs(next); pomo.endAt = Date.now() + pomo.len; pomo.running = true; pomoSave(); pomoSchedule(); }
  if (!quiet) pomoAlarm(done, next, auto, missed);
  pomoUI(true);
  fire("focus", {type: "end", mode: done, minutes: done === "focus" ? fm : 0, next: pomo.mode, auto, missed: !!missed, day: endDay, endAt: endAt || Date.now(), taskId: done === "focus" ? pomo.taskId : "", courseId: done === "focus" ? pomoCourse() : ""});
}
function pomoAlarm(done, next, auto, missed){
  const cfg = pomoCfg();
  const title = done === "focus" ? "Focus Session Complete" : "Break's Over";
  const body = done === "focus" ? `Nice work. ${auto ? "Your" : "Time for a"} ${next === "long" ? `${cfg.long}-minute long break` : `${cfg.short}-minute break`}${auto ? " has started" : ""}.` : `${auto ? "Your next focus session has started." : "Ready for the next focus session?"}`;
  if (!missed) {
    if (!ISLAND.ring) playAlarm(cfg.sound, Number(cfg.volume), 5);   // in the iPhone app, iOS rings it (see nativeAlarm)
    sbHaptic("success", {force: true});
    if (cfg.notify && notifySupported() && Notification.permission === "granted") {
      try { const n = new Notification(title, {body, icon: FAVICON, tag: "studioso-pomo", renotify: true, requireInteraction: true}); n.onclick = () => { try { window.focus(); } catch(e) {} n.close(); stopAlarm(); }; } catch(e) {}
    }
    if (document.hidden) { let on = false; clearInterval(flashT); flashT = setInterval(() => { on = !on; document.title = on ? `● ${title}` : "Studyboard"; }, 1000); }
  }
  const t = done === "focus" && pomo.taskId && state.tasks[pomo.taskId], task = t && t.status !== "done" ? t : null;
  const short = task ? (task.title.length > 30 ? task.title.slice(0, 29) + "…" : task.title) : "";
  const ad = $("#alarmDlg");
  // Focus Sprout: the plant this session grew (01-focus-sprout.js)
  const grown = done === "focus" && typeof SBSPROUT !== "undefined" ? SBSPROUT.alarmArt() : "", grownLine = grown ? SBSPROUT.alarmLine() : "";
  ad.innerHTML = `<div class="alarm-card ${done === "focus" ? "is-focus" : "is-break"}">
    <div class="alarm-ring${grown ? " sp-ring" : ""}" aria-hidden="true">${grown || TOMATO}</div>
    <h2>${missed ? "Your timer finished while you were away" : esc(title)}</h2>
    <p>${esc(body)}</p>${grownLine ? `<p class="sp-alarm-line">${esc(grownLine)}</p>` : ""}
    <div class="row-actions">${!auto ? `<button class="btn primary" id="alStart">Start ${esc(MODE_LABEL[next])}</button>` : ""}<button class="btn ${auto ? "primary" : ""}" id="alOk">${auto ? "Got It" : "Not Yet"}</button></div>
    ${task || (auto && next !== "focus") ? `<div class="row-actions alarm-more">${task ? `<button class="btn" id="alDone" data-act="toggle" data-id="${esc(task.id)}">Mark “${esc(short)}” Done</button><button class="btn" id="alAgain">Another Session on It</button>` : ""}${auto && next !== "focus" ? `<button class="btn" id="alSkip">Skip Break</button>` : ""}</div>` : ""}
  </div>`;
  if (!ad.open) { try { ad.showModal(); } catch(e) { ad.setAttribute("open", ""); } }
  const close = () => { stopAlarm(); try { ad.close(); } catch(e) { ad.removeAttribute("open"); } };
  const toFocus = () => { pomo.mode = "focus"; pomo.running = false; pomo.left = 0; pomo.preset = 0; pomo.len = 0; clearTimeout(pomoTimer); pomoSave(); };
  $("#alOk").addEventListener("click", close);
  const st = $("#alStart"); if (st) st.addEventListener("click", () => { close(); pomoStart(); });
  const dn = $("#alDone"); if (dn) dn.addEventListener("click", () => { close(); if (pomo.taskId === task.id) { pomo.taskId = ""; pomoSave(); pomoUI(true); } });
  const ag = $("#alAgain"); if (ag) ag.addEventListener("click", () => { close(); toFocus(); pomo.taskId = task.id; pomoStart(); });
  const sk = $("#alSkip"); if (sk) sk.addEventListener("click", () => { close(); toFocus(); pomoUI(true); openPomo(); });
  ad.oncancel = stopAlarm;   // set, not added, so repeated alarms don't pile up listeners
}
function setTitle(){
  if (flashT) return;
  document.title = pomo.running ? `${fmtClock(pomoLeft())} ${MODE_LABEL[pomo.mode]} · Studyboard` : "Studyboard";
}
// Light updates every half second; a full redraw only when something changes
let lastSig = "";
// Studyboard Credits this focus session has earned so far (98-0study-credits.js), inside the dial just above the time while a focus session is going
let pomoCrN = -1;
function pomoCreditsHtml(){
  if (typeof SBSC === "undefined" || !SBSC || pomo.mode !== "focus" || !(pomo.running || pomo.left > 0)) return "";
  const l = SBSC.focusLive(); pomoCrN = l.n;
  // nothing until the first credit (a "+0" at the start of every session is just noise)
  return l.n > 0 ? SBSC.liveHtml(l.n) : "";
}
function pomoUI(full){
  const left = pomoLeft(), total = pomoLen(), sig = [pomo.mode, pomo.running, pomo.taskId, pomo.cycle].join("|");
  if (full || sig !== lastSig) { lastSig = sig; renderPomoBits(); if ($("#pomoDlg").open) renderPomo(); }
  const clock = fmtClock(left), frac = Math.max(0, Math.min(1, left / total));
  $$("[data-pomo-time]").forEach(el => { el.textContent = clock; });
  // the credits chip changes once a minute (a little bump when it does)
  try { const box = document.querySelector("[data-pomo-cr]"); if (box && typeof SBSC !== "undefined" && SBSC) { const was = pomoCrN, html = pomoCreditsHtml(); if (pomoCrN !== was || !box.innerHTML !== !html) { box.innerHTML = html; const c = box.firstElementChild; if (c && was >= 0 && pomoCrN > was) c.classList.add("bump"); } } } catch (e) {}
  const ring = $("#pomoRing"); if (ring) ring.style.strokeDashoffset = String(ring.dataset.c * (1 - frac));
  setTitle();
}
function renderPomoBits(){
  const active = pomo.running || pomo.left > 0;
  const btn = $("#pomoBtn");
  btn.className = `pomo-btn ${active ? "active" : ""} ${pomo.running ? "run" : ""} m-${pomo.mode}`;
  btn.setAttribute("aria-label", active ? `${MODE_LABEL[pomo.mode]} timer, ${pomo.running ? "running" : "paused"}. Open focus timer` : tr("nav.focus.aria", "Open focus timer"));
  // its clock keeps the room this session's longest time needs, so the button (and the logo beside it on a phone) never changes size as it counts down
  const bt = $("#pomoBtnTime"); bt.hidden = !active; bt.style.setProperty("--tn", String(fmtClock(Math.max(pomoLen(), pomoLeft())).replace(/\D/g, "").length));
  // the header button (the phone's Focus button) wears the same tomato as everywhere else
  const ic = btn.querySelector("svg"); if (ic && !ic.classList.contains("tomato-ic")) ic.outerHTML = TOMATO;
  const nav = $("#navPomo");
  nav.className = `nav-focus m-${pomo.mode} ${active ? "active" : ""} ${pomo.running ? "run" : ""}`;
  nav.setAttribute("aria-label", btn.getAttribute("aria-label"));
  nav.innerHTML = `${TOMATO}<span class="nf-l" ${active ? "data-pomo-time" : ""}>${active ? fmtClock(pomoLeft()) : esc(tr("nav.focus", "Focus"))}</span>${active ? `<span class="nf-m">${pomo.running ? esc(MODE_LABEL[pomo.mode]) : "Paused"}</span>` : ""}`;
  try { islandSync(); } catch (e) {}
  // the timer started, paused, stopped or changed task (not every tick): the Home Screen widgets show it (70-widgets.js)
  try { const sig = [pomo.running, pomo.mode, pomo.endAt, pomo.left, pomo.taskId].join("|"); if (sig !== focusSig) { focusSig = sig; fire("focus-state"); } } catch (e) {}
}
let focusSig = "";
// the menu's Focus button is redrawn in a newly picked language like the rest of the menu
hook("lang", () => { try { renderPomoBits(); } catch (e) {} });
// iPhone app: while the timer runs, it shows in the Dynamic Island and on the Lock Screen
const ISLAND = {sig: "", on: false, ring: false, ready: false};
function islandSync(){
  if (ISLAND.hold) return;
  const FA = window.StudyboardNative && window.StudyboardNative.focusActivity;
  if (!FA) return;
  // presses on the card not heard of yet (the app may have been opened by one) come first: sent now, the timer as it was before a Pause
  // would set the card running again. pomoDue sends it once they're in
  if (typeof FA.take === "function" && (pomoTaking || !ISLAND.ready)) return;
  const active = pomo.running || pomo.left > 0;
  if (!active) { if (ISLAND.sig) { ISLAND.sig = ""; FA.end(); } islandOn(false); return; }
  const t = pomo.taskId && state.tasks[pomo.taskId];
  let accent = ""; try { accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim(); } catch (e) {}
  const st = {mode: pomo.mode, label: MODE_LABEL[pomo.mode], task: t ? t.title : "", running: pomo.running, endsAt: pomo.running ? pomo.endAt : 0,
    left: pomo.running ? 0 : Math.max(1, Math.floor(pomoLeft() / 1000)), total: Math.round(pomoLen() / 1000), accent: /^#[0-9a-f]{6}$/i.test(accent) ? accent : "",
    plan: pomoPlan(6), session: pomo.mode === "focus" ? pomoNth(pomo.cycle) : 0, sessions: Number(pomoCfg().every) || 4};
  const sig = JSON.stringify(st);
  if (sig === ISLAND.sig) return;
  ISLAND.sig = sig;
  FA.show(st).then(ok => { if (ISLAND.sig === sig) islandOn(!!ok); }, () => islandOn(false));
}
// What Skip moves through next, the same steps as the Skip button in the app (a skipped session doesn't count toward a long break)
// Which focus session before the long break ("Focus 2 of 4"), as the timer's dial counts them
const pomoNth = cycle => cycle % (Number(pomoCfg().every) || 4) + 1;
function pomoPlan(n){
  const cfg = pomoCfg(), every = Number(cfg.every) || 4, out = [];
  let m = pomo.mode, c = pomo.cycle;
  for (let i = 0; i < n; i++) {
    const next = m === "focus" ? ((c + 1) % every === 0 ? "long" : "short") : "focus";
    if (m === "long") c = 0;
    out.push({mode: next, label: MODE_LABEL[next], total: Math.max(1, Number(cfg[next]) || POMO_DEF[next]) * 60, session: next === "focus" ? pomoNth(c) : 0});
    m = next;
  }
  return out;
}
// The Lock Screen's Reset, Pause, Play and Skip, applied at the moment each was pressed (the card has already changed; this
// brings the app's own timer to the same place). Skip there starts the next step straight away.
function pomoTakeLock(){
  const FA = window.StudyboardNative && window.StudyboardNative.focusActivity;
  if (!FA || typeof FA.take !== "function") return Promise.resolve();
  return FA.take().then(list => {
    if (!list.length) return;
    ISLAND.hold = true; ISLAND.sig = "?";   // the card has changed since it was last sent
    try {
      // the card's exact result when it says it (left in seconds when paused, end in ms when running), so both show the same
      list.forEach(({a, t, left, end, task, mins, done}) => {
        // "Hey Siri, start studying for bio": a new focus session on the task Siri named (it opened the app for this)
        if (a === "start") {
          if (Date.now() - t > 10 * 60000) return;
          if (pomo.running || pomo.left > 0) pomoReset();
          // an exam's study time in the plan ("study:<exam id>") is a session on the exam
          const tid = typeof task === "string" && task.indexOf(XS_ID) === 0 ? task.slice(XS_ID.length) : task;
          // a plain timer ("start a 25-minute focus timer") is on no task, not on whatever the last session was on
          pomo.taskId = tid && state.tasks[tid] ? tid : "";
          pomo.mode = "focus"; pomo.left = 0; pomo.len = 0;
          pomo.preset = mins >= 5 && mins <= 180 ? Math.round(mins) : pomo.taskId ? focusMinsFor(pomo.taskId) : 0;
          pomoStart();
          return;
        }
        // Start Break (or Start Focus) on the card once the time ran out
        if (a === "skip" && (done || pomo.running && pomo.endAt <= t)) { pomoNextFrom(t); return; }
        if (pomo.running && pomo.endAt <= t) return; // the timer had already run out by then
        if (a === "pause" && pomo.running) { pomo.left = left > 0 ? left * 1000 : Math.max(1000, pomo.endAt - t); pomo.pausedAt = t; pomo.running = false; clearTimeout(pomoTimer); fire("focus", {type: "pause", mode: pomo.mode}); }
        else if (a === "play" && !pomo.running && pomo.left > 0) { pomo.endAt = end > t ? end : t + pomo.left; pomo.left = 0; pomo.running = true; fire("focus", {type: "start", mode: pomo.mode, endAt: pomo.endAt, taskId: pomo.taskId, courseId: pomoCourse()}); }
        else if (a === "reset" && (pomo.running || pomo.left > 0)) { if (pomo.running) { pomo.left = Math.max(1000, pomo.endAt - t); pomo.running = false; } pomoReset(); }
        else if (a === "skip" && (pomo.running || pomo.left > 0)) { pomoSkip(); pomo.len = modeMs(pomo.mode); pomo.endAt = t + pomo.len; pomo.left = 0; pomo.running = true; fire("focus", {type: "start", mode: pomo.mode, endAt: pomo.endAt, taskId: pomo.taskId, courseId: pomoCourse()}); }
      });
      pomoSave(); pomoSchedule();
    } finally { ISLAND.hold = false; }
    pomoUI(true);
  }, () => {});
}
// The session that ended counts in full, without the alarm sheet (iOS rang it, and it was answered on the card), and what comes
// next has been running since t. The app may have got there first: then it's already on the next mode, running (breaks start by
// themselves unless that's turned off) or waiting to be started
function pomoNextFrom(t){
  if (pomo.running && pomo.endAt <= t) {
    const was = pomo.mode;
    try { localStorage.setItem(POMO_FIN, String(pomo.endAt)); } catch(e) {}
    pomoFinish(true, true);
    pomo.mode = was !== "focus" ? "focus" : pomo.cycle % (Number(pomoCfg().every) || 4) === 0 ? "long" : "short";
  } else {
    const ad = $("#alarmDlg"); if (ad && ad.open) { stopAlarm(); ad.close(); }
    if (pomo.running || pomo.left > 0) return;
  }
  pomo.len = modeMs(pomo.mode); pomo.done = 0; pomo.left = 0; pomo.endAt = t + pomo.len; pomo.running = true;
  fire("focus", {type: "start", mode: pomo.mode, endAt: pomo.endAt, taskId: pomo.taskId, courseId: pomoCourse()});
}
// iPhone app: the alarm at the end of a session is rung by iOS (so it sounds with the app closed or the phone locked), with
// the sound and volume you picked, made here once as a short recording and saved in the app
function wavB64(name, vol, reps){
  return alarmLoad(SOUNDS[name] ? name : "chime").then(() => wavB64Now(name, vol, reps), () => wavB64Now(name, vol, reps));
}
function wavB64Now(name, vol, reps){
  const SR = 22050, s = SOUNDS[name] || SOUNDS.chime, C = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  if (!C) return Promise.resolve("");
  const ac = new C(1, SR * 24, SR), keep = alarmOsc; alarmOsc = [];   // the longest recording three times (iOS rings at most 30 s)
  let t = 0.05; for (let r = 0; r < (reps || 3); r++) t += s.play(ac, ac.destination, t, Math.max(0.05, Math.min(1, vol))) + 0.6;
  alarmOsc = keep;
  return ac.startRendering().then(buf => {
    const d = buf.getChannelData(0), n = Math.min(d.length, Math.ceil(t * SR)), out = new DataView(new ArrayBuffer(44 + n * 2));
    const w = (o, str) => { for (let i = 0; i < str.length; i++) out.setUint8(o + i, str.charCodeAt(i)); };
    w(0, "RIFF"); out.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
    out.setUint32(24, SR, true); out.setUint32(28, SR * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, "data"); out.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
    const bytes = new Uint8Array(out.buffer); let bin = "";
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  });
}
function nativeAlarm(){
  const FA = window.StudyboardNative && window.StudyboardNative.focusActivity;
  if (!FA || typeof FA.alarm !== "function") return;
  const cfg0 = pomoCfg();
  // No Sound: iOS shows the notification quietly and sets no alarm
  if (cfg0.sound === "none") { FA.alarm({name: "none"}).then(ok => { ISLAND.ring = !!ok; }, () => {}); return; }
  const cfg = cfg0, snd = SOUNDS[cfg.sound] ? cfg.sound : "chime", name = `sb2-${snd}-${Math.round(Math.max(0.05, Math.min(1, Number(cfg.volume) || 0.8)) * 100)}.wav`;
  FA.hasSound(name).then(has => has ? FA.alarm({name}) : wavB64(snd, Number(cfg.volume) || 0.8).then(wav => FA.alarm({name, wav}), () => FA.alarm({name})))
    .then(ok => { ISLAND.ring = !!ok; }, () => {});
}
function islandOn(on){ ISLAND.on = on; document.documentElement.classList.toggle("sb-island", on); }
function openPomo(taskId){
  alarmLoad();
  if (taskId === undefined && window.SBEXAM) SBEXAM.pomoDefault();
  if (taskId !== undefined) { pomoRetask(taskId); if (!pomo.running && pomo.mode !== "focus") { pomo.mode = "focus"; pomo.left = 0; } pomoSave(); }
  const d = $("#pomoDlg");
  renderPomo();
  if (!d.open) d.showModal();
}
// Today's totals come from the synced stats, so every device shows the same
function pomoTodayHtml(){
  const today = todayISO(), st = typeof SBSTATS !== "undefined" ? SBSTATS : null;
  const n = st ? st.focusSessions(today, today) : pomo.sessions, min = st ? st.focusMinutes(today, today) : pomo.minutes;
  return `Today: <b>${n}</b> focus session${n === 1 ? "" : "s"}, <b>${fmtMins(min)}</b> focused.${window.SBPRO && SBPRO.pomoHtml && (SBPRO.isPro() || (SBPRO.locked() && SBPRO.historyData && SBPRO.historyData("term").total > 0)) ? ` <button type="button" class="link-btn" data-act="pro-fh-open">Focus History${SBPRO.locked() ? " " + PRO_BADGE : ""}</button>` : ""}`;
}
// iPhone app: say why the timer isn't in the Dynamic Island when it isn't
function pomoIslandNote(){
  const N = window.StudyboardNative; if (!N || typeof N.islandStatus !== "function") return;
  N.islandStatus().then(st => {
    const p = $("#pomoDlg .pomo-island"); if (!p) return;
    const msg = st === "off" ? "The Dynamic Island timer is off. Turn on Live Activities in Settings > Studyboard." : st === "setup" ? "The Dynamic Island timer isn't in this build of the app yet." : "";
    p.textContent = msg; p.hidden = !msg;
  }, () => {});
}
hook("stats-focus", () => { const p = $("#pomoDlg .pomo-today"); if (p) p.innerHTML = pomoTodayHtml(); });
const POMO_IC = {
  play: '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="30" height="30" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.2" height="15" rx="1.5"/><rect x="13.8" y="4.5" width="4.2" height="15" rx="1.5"/></svg>',
  reset: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
  skip: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4.5l10 7.5-10 7.5z"/><path d="M19 5v14"/></svg>'
};
function renderPomo(){
  const cfg = pomoCfg(), d = $("#pomoDlg");
  pomoToday();
  const R = 92, C = 2 * Math.PI * R;
  const openTasks = (FOCUS ? FOCUS.ranked.map(x => x.t).filter(t => !t.xs) : []).concat(tasksArr().filter(t => t.status !== "done").sort(sortTasks)).filter((t, i, a) => a.indexOf(t) === i && t.status !== "done" && (canDoNow(t) || t.id === pomo.taskId));
  // first the course, then that course's tasks (No particular task logs the time for the course in general)
  const curCourse = pomoCourse(), pomoTasks = curCourse ? openTasks.filter(t => t.courseId === curCourse) : openTasks;
  const pomoCourses = allCourses().filter(c => (!c.archived && !c.dropped) || c.id === curCourse);
  const every = Number(cfg.every) || 4, inCycle = pomo.cycle % every;
  const fa = d.contains(document.activeElement) ? document.activeElement : null;
  const keep = !fa ? "" : fa.closest(".pomo-ctl .big") ? ".pomo-ctl .big" : fa.id ? "#" + fa.id : fa.dataset.act ? `[data-act="${fa.dataset.act}"]${fa.dataset.id ? `[data-id="${fa.dataset.id}"]` : ""}` : "";
  // a phone has no desktop and (in the installed app) no tabs: the help text says what happens there
  const phoneNow = !!(window.matchMedia && matchMedia("(max-width:639px)").matches) || !!window.StudyboardNative;
  const notifyNote = !notifySupported() ? "Notifications aren't available here, so the alarm sound and on-screen alert are used." : Notification.permission === "denied" ? "Notifications are blocked for this site in your browser settings." : Notification.permission === "default" ? "Your browser will ask to allow notifications when you start the timer." : "Notifications are allowed.";
  d.innerHTML = `<div class="sheet pomo-sheet">${bandHead("Focus Timer", TOMATO.replace('viewBox="0 0 24 24"', 'viewBox="2.14 2.4 19.72 19.72"'), pomo.mode === "focus" ? "#E5484D" : "#2F9E5F")}
    <div class="sheet-body">
      <div class="segb pomo-modes" role="group" aria-label="Timer mode">${["focus", "short", "long"].map(m => `<button data-act="pomo-mode" data-id="${m}" aria-pressed="${pomo.mode === m}">${MODE_LABEL[m]}</button>`).join("")}</div>
      <div class="pomo-dial m-${pomo.mode}">
        <svg viewBox="0 0 220 220" aria-hidden="true"><circle cx="110" cy="110" r="${R}" class="track"/><circle id="pomoRing" cx="110" cy="110" r="${R}" class="bar" data-c="${C}" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pomoLeft() / pomoLen())}"/></svg>
        <div class="pomo-read">${typeof SBSPROUT !== "undefined" ? SBSPROUT.dialHtml() : ""}<span class="pomo-cr" data-pomo-cr>${pomoCreditsHtml()}</span><span class="pomo-time" data-pomo-time role="timer" aria-live="off">${fmtClock(pomoLeft())}</span><span class="pomo-mode-lbl">${!pomo.running && pomo.left > 0 ? "Paused" : pomo.mode === "focus" ? `Session ${inCycle + 1} of ${every}` : esc(MODE_LABEL[pomo.mode])}</span></div>
      </div>
      ${typeof SBSPROUT !== "undefined" ? SBSPROUT.noteHtml() : ""}<p class="sr pomo-cycle">${inCycle} of ${every} focus sessions done before a long break</p>
      <div class="pomo-ctl">
        <button class="btn pomo-rd" data-act="pomo-reset" title="Reset" ${pomo.running || pomo.left > 0 ? "" : "disabled"}>${POMO_IC.reset}<span class="sr">Reset</span></button>
        <button class="btn primary big pomo-go" data-act="${pomo.running ? "pomo-pause" : "pomo-start"}">${pomo.running ? POMO_IC.pause : POMO_IC.play}<span class="sr">${pomo.running ? "Pause" : pomo.left > 0 ? "Resume" : pomo.mode === "focus" ? `Start ${esc(MODE_LABEL[pomo.mode])}` : esc(MODE_LABEL[pomo.mode])}</span></button>
        <button class="btn pomo-rd" data-act="pomo-skip" title="Skip">${POMO_IC.skip}<span class="sr">Skip</span></button>
      </div>
      ${window.SBPRO && SBPRO.pomoHtml ? SBPRO.pomoHtml() : ""}${window.SBEXAM ? SBEXAM.pomoHtml() : ""}
      <div class="two pomo-for">
        <label class="f">Studying For<select id="pomoCourse"><option value="">No particular course</option>${pomoCourses.map(c => `<option value="${esc(c.id)}" ${c.id === curCourse ? "selected" : ""}>${esc(courseLabel(c))}</option>`).join("")}</select></label>
        <label class="f">Working On<select id="pomoTask"><option value="">No particular task</option>${pomoTasks.slice(0, 40).map(t => { const c = courseOf(t.courseId); return `<option value="${esc(t.id)}" ${t.id === pomo.taskId ? "selected" : ""}>${esc(t.title)}${c && !curCourse ? " · " + esc(courseLabel(c)) : ""}</option>`; }).join("")}</select></label>
      </div>
      <p class="pomo-today">${pomoTodayHtml()}</p><p class="mini pomo-island" hidden></p>${typeof SBSPROUT !== "undefined" ? SBSPROUT.gardenHtml() : ""}
      <details class="adv" ${ui.pomoSet ? "open" : ""} id="pomoSetD"><summary>Timer Settings</summary>
        <div class="adv-body">
          <div class="three">
            <label class="f"><span class="lh">Focus <span class="hint">min</span></span><input type="number" id="psFocus" min="1" max="120" value="${esc(cfg.focus)}"></label>
            <label class="f"><span class="lh">Short Break <span class="hint">min</span></span><input type="number" id="psShort" min="1" max="60" value="${esc(cfg.short)}"></label>
            <label class="f"><span class="lh">Long Break <span class="hint">min</span></span><input type="number" id="psLong" min="1" max="90" value="${esc(cfg.long)}"></label>
          </div>
          <label class="f"><span class="lh">Long Break After <span class="hint">focus sessions</span></span><input type="number" id="psEvery" min="2" max="8" value="${esc(cfg.every)}"></label>
          <label class="mi-check"><input type="checkbox" id="psAutoBreak" ${cfg.autoBreak ? "checked" : ""}> Start breaks automatically</label>
          <label class="mi-check"><input type="checkbox" id="psAutoFocus" ${cfg.autoFocus ? "checked" : ""}> Start the next focus session automatically</label>
          <div class="two">
            <label class="f">Alarm Sound<select id="psSound">${Object.entries(SOUNDS).map(([k, v]) => `<option value="${k}" ${k === cfg.sound ? "selected" : ""}>${v.label}</option>`).join("")}<option value="none" ${cfg.sound === "none" ? "selected" : ""}>No Sound</option></select></label>
            <label class="f">Volume<input type="range" id="psVol" min="0.1" max="1" step="0.1" value="${esc(cfg.volume)}"></label>
          </div>
          <button type="button" class="btn small" data-act="pomo-test">Play Test Sound</button>
          <label class="mi-check"><input type="checkbox" id="psNotify" ${cfg.notify ? "checked" : ""} ${notifySupported() ? "" : "disabled"}> Show a notification</label>
          <p class="mini" style="margin:0">${notifyNote} ${phoneNow ? "Keep Studyboard open so the alarm can ring; the phone pauses it when the screen turns off." : "Keep Studyboard open in a tab so the alarm can ring. On phones, the browser pauses pages when the screen turns off."}</p>
          ${typeof SBSPROUT !== "undefined" ? SBSPROUT.settingsHtml() : ""}
        </div>
      </details>
      <details class="adv pomo-how"><summary>How the Pomodoro Method Works</summary><div class="pomo-how-b">${POMO_HOW}</div></details>
    </div></div>`;
  pomoIslandNote();
  $("#pomoTask").addEventListener("change", e => { pomoRetask(e.target.value); pomoUI(true); });
  $("#pomoCourse").addEventListener("change", e => { pomoRecourse(e.target.value); pomoUI(true); });
  $("#pomoSetD").addEventListener("toggle", e => { ui.pomoSet = e.target.open; });
  // a number past the range is taken as the nearest it allows (500 minutes is 120), not the default; an empty box is the default
  const num = (id, lo, hi, def) => { const raw = String($(id).value).trim(), v = Math.round(Number(raw)); return raw && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def; };
  const saveCfg = () => {
    const c = {focus: num("#psFocus", 1, 120, 25), short: num("#psShort", 1, 60, 5), long: num("#psLong", 1, 90, 15), every: num("#psEvery", 2, 8, 4),
      autoBreak: $("#psAutoBreak").checked, autoFocus: $("#psAutoFocus").checked, sound: $("#psSound").value, volume: Number($("#psVol").value), notify: $("#psNotify").checked};
    state.settings = Object.assign({}, state.settings, {pomo: c}); saveSettings();
    if (c.notify && notifySupported() && Notification.permission === "default") { try { Notification.requestPermission().then(() => renderPomo()); } catch(e) {} }
    // after the browser has moved focus on (change fires as a field loses focus): drawn now, the field Tab or a click was
    // going to would be gone, and focus would drop to the page
    if (!pomo.running && !pomo.left) setTimeout(() => pomoUI(true), 0);
  };
  $$("#pomoSetD input, #pomoSetD select", d).forEach(el => el.addEventListener("change", saveCfg));
  if (keep) { const k = d.querySelector(keep); if (k) k.focus(); }
}
// The timer's end is only acted on after any Lock Screen presses are in (a pause there may mean it hasn't ended)
let pomoTaking = null, pomoAgain = false;
function pomoDue(then){
  // pressed while the last presses are being fetched: looked at again after, or it would be missed
  if (pomoTaking) { pomoAgain = true; return; }
  const FA = window.StudyboardNative && window.StudyboardNative.focusActivity;
  if (!FA || typeof FA.take !== "function") { then(); return; }
  const done = () => {
    pomoTaking = null;
    if (pomoAgain) { pomoAgain = false; pomoDue(then); return; }
    ISLAND.ready = true;
    try { then(); } finally { try { islandSync(); } catch (e) {} }
  };
  pomoTaking = pomoTakeLock().then(done, done);
}
setInterval(() => { if (pomo.running) { if (Date.now() >= pomo.endAt) pomoDue(pomoLate); else pomoUI(false); } }, 500);
// Another tab or window changed the timer: show the same
window.addEventListener("storage", e => { if (e.key === POMO_LS && e.newValue) { const p = pomoStored(); if (p) pomoAdopt(p); } });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { clearInterval(flashT); flashT = null; setTitle(); pomoDue(pomoLate); } });
// "3:40 PM", "yesterday at 3:40 PM" or "Tue, Nov 24 at 3:40 PM"
function pomoWhen(ms){
  const d = new Date(ms), day = isoDay(ms), t = d.toLocaleTimeString(undefined, {hour: "numeric", minute: "2-digit"});
  return day === todayISO() ? t : day === addDays(todayISO(), -1) ? `yesterday at ${t}` : `${d.toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"})} at ${t}`;
}
function pomoBoot(){
  if (pomo.running) nativeAlarm();
  const FA = window.StudyboardNative && window.StudyboardNative.focusActivity;
  if (FA && typeof FA.onAction === "function") FA.onAction(() => pomoDue(() => {}));
  pomoDue(() => {
    if (pomo.running && Date.now() >= pomo.endAt) pomoEnd(true, Date.now() - pomo.endAt >= 3 * 3600000);
    pomoSchedule(); pomoUI(true);
  });
}
function pomoAction(act, el){
  switch (act) {
    case "pomo-open": openPomo(); return true;
    case "pomo-start": pomoStart(); return true;
    case "pomo-pause": pomoPause(); return true;
    case "pomo-reset": pomoReset(); return true;
    case "pomo-skip": pomoSkip(); return true;
    case "pomo-mode": pomoPickMode(el.dataset.id); return true;
    case "pomo-test": {
      const cfg = pomoCfg(), snd = $("#psSound") ? $("#psSound").value : cfg.sound, vol = $("#psVol") ? Number($("#psVol").value) : cfg.volume;
      if (snd === "none") { toast("The alarm is set to No Sound"); return true; }
      const web = () => { alarmLoad(snd).then(() => { if (!playAlarm(snd, vol, 1)) toast("Sound isn't available in this browser"); }); };
      // iPhone app: the page's own sound is muted while the phone is on silent, so the test plays through iOS, the way the real alarm rings
      const FA = window.StudyboardNative && window.StudyboardNative.focusActivity;
      if (FA && typeof FA.preview === "function") wavB64(SOUNDS[snd] ? snd : "chime", Number(vol) || 0.8, 1).then(w => w ? FA.preview(w) : false).then(ok => { if (!ok) web(); }, web);
      else web();
      return true;
    }
    case "pomo-task": { const tk = state.tasks[el.dataset.id]; if (tk && !canDoNow(tk) && !el.dataset.study) { toast(`“${tk.title}” is taken in person, so it can't be started as a focus session. Start one of its study sessions instead.`); return true; } } if (ui.nextShown && ui.nextShown === el.dataset.id) { nufbAdd("accept", state.tasks[el.dataset.id]); ui.nextShown = null; } if (dlg.open) dlg.close(); const prevTask = pomo.taskId;
      // Start Focus during a break (the one that starts by itself after a session) ends the break: the student is ready now
      if (pomo.mode !== "focus" && (pomo.running || pomo.left > 0)) pomoSetMode("focus");
      // Start on another task while a focus session runs: the time so far goes to the first task (pomoRetask), and a new session starts
      if (prevTask !== el.dataset.id && pomo.mode === "focus" && (pomo.running || pomo.left > 0)) { pomoRetask(el.dataset.id); pomo.running = false; pomo.left = 0; pomo.len = 0; pomo.done = 0; clearTimeout(pomoTimer); pomoSave(); }
      openPomo(el.dataset.id);
      // A new session starts at the length asked for (or the default for a different task), never from an older paused one, whose
      // minutes are kept (paused on this same task; another task's were kept above)
      { let m = Math.round(Number(el.dataset.mins)); if (!(m >= 5 && m <= 180) && !el.dataset.study && el.dataset.id) m = focusMinsFor(el.dataset.id); const ok = m >= 5 && m <= 180; if (!pomo.running) { if (ok) { if (pomo.mode === "focus" && pomo.left > 0) { pomoEarly(pomoElapsedMin(), "reset"); pomo.len = 0; pomo.done = 0; } pomo.mode = "focus"; pomo.left = 0; pomo.preset = m; pomoSave(); renderPomo(); } else if (prevTask !== el.dataset.id && pomo.mode === "focus") { pomo.left = 0; pomo.preset = 0; pomoSave(); renderPomo(); } } }
      if (!pomo.running) pomoStart(); return true;
  }
  return false;
}

// Test handle (only when a test page sets window.__SB_TEST)
if (window.__SB_TEST) window.__sbPomo = {get pomo(){ return pomo; }, save: pomoSave, render: renderPomo, finish: pomoFinish};
