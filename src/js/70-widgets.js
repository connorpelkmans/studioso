/* ===== module: 70-widgets.js ===== */
/* 1.11 Widgets and Desktop - Feeds the desktop Today widget */
(() => {
  const params = new URLSearchParams(location.search);
  const WV = params.get("widget") === "today";
  const DESK_OK = !!(DESK && typeof DESK.setWidgetData === "function");
  const LIST_MAX = 12;
  const isDoneToday = t => t.status === "done" && t.doneAt && iso(new Date(t.doneAt)) === todayISO();

  /* What's on today */
  function dayList(){
    const today = todayISO(), F = computeFocus(), seen = new Set(), out = [];
    const add = (t, x) => { if (!t || seen.has(t.id)) return; seen.add(t.id); out.push({t, x}); };
    (F.ranked || []).filter(x => (x.alloc > 0 || x.dl <= 0) && !x.t.xs && !x.dead).forEach(x => add(x.t, x));
    tasksArr().filter(t => t.status !== "done" && t.due && t.due <= today).sort((a, b) => (a.due + (a.time || "")).localeCompare(b.due + (b.time || ""))).forEach(t => add(t, null));
    tasksArr().filter(isDoneToday).sort((a, b) => a.doneAt - b.doneAt).forEach(t => add(t, null));
    return {F, list: out};
  }
  function metaOf(t, x){
    const today = todayISO();
    if (t.status === "done") return "Done";
    if (t.due && t.due < today) return `Overdue since ${fmtShort(t.due)}`;
    if (t.due === today) return `${MILESTONE(t.type) ? t.type : "Due"} ${t.time ? fmtTime(t.time) : "Today"}`;
    if (x && x.alloc > 0) return `${fmtHM(x.alloc)} today${t.due ? `, due ${fmtShort(t.due)}` : ""}`;
    return t.due ? `Due ${fmtShort(t.due)}` : "";
  }
  function themeVars(){
    const cs = getComputedStyle(document.documentElement), v = n => cs.getPropertyValue(n).trim();
    return {dark: isDark(), bg: v("--bg") || v("--paper"), surface: v("--surface"), ink: v("--ink"), muted: v("--muted"), line: v("--line"), soft: v("--soft"),
      accent: v("--accent"), accentInk: v("--accent-ink"), late: v("--late"), spine: v("--spine"), spineInk: v("--spine-ink"), tomato: v("--tomato"),
      font: getComputedStyle(document.body).fontFamily, display: v("--display")};
  }
  function widgetData(){
    const {F, list} = dayList();
    let n = null; try { n = nextUp(F); } catch(e) {}
    const s = streakOf(), c = t => courseOf(t.courseId);
    const item = ({t, x}) => ({id: t.id, title: t.title, course: c(t) ? courseLabel(c(t)) : "", color: colorOf(t.courseId), meta: metaOf(t, x), done: t.status === "done", late: t.status !== "done" && !!t.due && t.due < todayISO()});
    return {
      v: 1, day: todayISO(), dateLabel: new Date().toLocaleDateString(undefined, {weekday: "long", month: "long", day: "numeric"}),
      next: n ? {id: planTaskId(n.x.t), title: n.label || n.x.t.title, course: c(n.x.t) ? courseLabel(c(n.x.t)) : "", color: colorOf(n.x.t.courseId), why: n.why[0] || "", mins: n.mins} : null,
      tasks: list.slice(0, LIST_MAX).map(item), more: Math.max(0, list.length - LIST_MAX), moreDone: list.slice(LIST_MAX).filter(o => o.t.status === "done").length,
      cards: allDueCount(), streak: {cur: s.cur, today: s.last === todayISO()}, theme: themeVars()
    };
  }

  // Background App Refresh (iPhone and iPad app: MainViewController.swift, StudyboardBackgroundRefresh): iOS wakes the app now and
  // then while it's in the background; the app asks the page for what changed on other devices, then sends the widgets the day
  // again, so a task added on a laptop reaches the Home Screen without opening Studyboard. Done within iOS's ~30 seconds.
  window.__sbBgRefresh = async () => {
    const wait = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), new Promise(r => setTimeout(r, ms))]);
    try { if (typeof cloud !== "undefined" && cloud.on && cloud.refresh) await wait(cloud.refresh(), 15000); } catch (e) {}
    await new Promise(r => setTimeout(r, 300));   // what came in is applied before the day is worked out
    phoneSent = ""; push();
    try { localStorage.setItem("studyboard:bgRefreshAt", String(Date.now())); } catch (e) {}
    return true;
  };
  if (window.__SB_TEST) window.__sbPhoneWidgets = {data: () => phoneData(widgetData()), drain: () => drainPhone(), push: () => { phoneSent = ""; push(); }};
  /* Sending it to the widgets */
  let lastSent = "", pushT = null;
  // Where a widget can take the feed: the desktop app's Today widget, or the Windows 11 Widgets board (through the service
  // worker, from the website in Edge or Chrome on Windows). Anywhere else (a phone's browser, the iPhone and Android apps,
  // a Mac's browser) nothing receives it, so it isn't built: on a phone with a full term that was a whole re-plan of the day
  // after every change. The Today view added to a phone's Home Screen (?widget=today) draws its own data (todayCard) and
  // the phone apps' Siri and Shortcuts data has its own feed (96-siri.js), so neither depends on this.
  const winBoard = () => !DESK && !inPreview() && "serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost");
  const WIN_OK = /Windows/.test(navigator.userAgent || "") && !/Android|iPhone|iPad|iPod/.test(navigator.userAgent || "");
  // (the iPhone and iPad app's Home Screen and Lock Screen widgets take it too, through StudyboardNative.homeWidgets: they were
  // left out here, so the app never sent them the day and they stayed on "Open Studyboard to start")
  const deskFeed = () => DESK_OK || (WIN_OK && winBoard());
  const feedOk = () => deskFeed() || !!phoneNative();
  function push(){
    clearTimeout(pushT); pushT = null;
    if (!feedOk()) return;
    let d; try { d = widgetData(); } catch(e) { console.warn("widget data", e); return; }
    // the phone widgets also show a running Focus, Exam Mode and the week ahead, so they keep their own check for changes
    pushPhone(d);
    if (!deskFeed()) return;
    const sig = JSON.stringify(d);
    if (sig === lastSent) return;
    lastSent = sig;
    if (DESK_OK) { try { DESK.setWidgetData(d); } catch(e) {} }
    pushWindows(d);
  }
  const pushSoon = () => { if (!pushT && feedOk()) pushT = setTimeout(push, 500); };

  /* iPhone and iPad Home Screen and Lock Screen widgets (ios-wrapper/native/HomeWidgets): the same day as the desktop widget,
     plus what the widget needs to stay right without the app open: the time each task is due, the week ahead (for the iPad's
     Extra Large size and for after midnight), Exam Mode, a Day Off and a running Focus. Written to the App Group on each change. */
  const HEX = /^#[0-9a-f]{6}$/i;
  const hex = (c, d) => { c = String(c || "").trim(); if (/^#[0-9a-f]{3}$/i.test(c)) c = "#" + c.slice(1).split("").map(x => x + x).join(""); return HEX.test(c) ? c.toUpperCase() : d; };
  const cut = (v, n) => String(v == null ? "" : v).slice(0, n);
  const phoneNative = () => { const n = window.StudyboardNative; return n && n.homeWidgets && typeof n.homeWidgets.save === "function" ? n.homeWidgets : null; };
  // The rest of today's plan as blocks with real times: the widget shows the one on now (or the next) and moves on by itself, so Do
  // This Next stays right through the day without the app running. Back-to-back sessions of one task are one block.
  function planSlots(){
    let F = null, list = [];
    try { const r = dayList(); F = r.F; list = r.list; } catch (e) { return []; }
    const sd = (F && F.sd) || studyDay(), sb = (F && F.slotsBy) || {}, [y, mo, da] = String(sd.date || todayISO()).split("-").map(Number);
    // minutes count from the plan day's midnight (past 1440 after midnight, for a late end of day)
    const at = m => new Date(y, mo - 1, da, 0, Math.round(m)).getTime(), now = Date.now(), rows = [];
    list.forEach(({t}) => { if (!t || t.status === "done") return; (sb[t.id] || []).forEach(sl => { if (sl && sl.e - sl.s >= 10) rows.push({s: sl.s, e: sl.e, t}); }); });
    rows.sort((p, q) => p.s - q.s || p.e - q.e);
    const merged = [];
    rows.forEach(r => { const last = merged[merged.length - 1]; if (last && last.t.id === r.t.id && r.s - last.e <= 15) { last.e = Math.max(last.e, r.e); last.min += r.e - r.s; } else merged.push(Object.assign({min: r.e - r.s}, r)); });
    return merged.map(r => { const c = courseOf(r.t.courseId); return {from: at(r.s), to: at(r.e), id: cut(r.t.id, 80), title: cut(r.t.title, 90), course: cut(c ? courseLabel(c) : "", 24), color: hex(colorOf(r.t.courseId), "#8A94A6"), mins: Math.max(1, Math.round(r.min))}; })
      .filter(x => x.to > now).slice(0, 16);
  }
  function phoneData(d){
    const today = todayISO(), byId = id => state.tasks[id];
    const item = t => { const x = byId(t.id) || {}; return {id: cut(t.id, 80), title: cut(t.title, 90), course: cut(t.course, 24), color: hex(t.color, "#8A94A6"), meta: cut(t.meta, 48),
      done: !!t.done, late: !!t.late, due: x.due || "", time: x.time || "", exam: MILESTONE(x.type || "")}; };
    const tasks = d.tasks.map(item);
    let exam = null;
    try {
      const em = window.SBEXAM && SBEXAM.current && SBEXAM.current();
      if (em && em.exam) { const t = em.exam, xr = typeof examReadiness === "function" ? examReadiness(t) : null, r = xr ? (xr.measured != null ? xr.measured : xr.self) : null;
        exam = {id: cut(t.id, 80), title: cut(t.title, 60), course: cut(courseOf(t.courseId) ? courseLabel(courseOf(t.courseId)) : "", 24), color: hex(colorOf(t.courseId), "#8A94A6"),
          due: t.due || "", time: t.time || "", days: Math.round(Math.max(0, Number(em.days) || 0)), ready: r == null ? null : Math.max(0, Math.min(100, Math.round(r)))}; }
    } catch (e) {}
    // the next six days: what's due each day (exams first), for the week view and for showing tomorrow after midnight
    const days = [];
    for (let i = 1; i <= 6; i++) {
      const day = addDays(today, i), due = tasksArr().filter(t => t.status !== "done" && t.due === day && !t.prepFor)
        .sort((a, b) => (MILESTONE(b.type) ? 1 : 0) - (MILESTONE(a.type) ? 1 : 0) || (a.time || "99").localeCompare(b.time || "99"));
      days.push({date: day, off: !!dayIsOff(day), items: due.slice(0, 4).map(t => ({id: cut(t.id, 80), title: cut(t.title, 60), course: cut(courseOf(t.courseId) ? courseLabel(courseOf(t.courseId)) : "", 24),
        color: hex(colorOf(t.courseId), "#8A94A6"), time: t.time || "", exam: MILESTONE(t.type)})), more: Math.max(0, due.length - 4)});
    }
    let focus = null;
    try { if (typeof pomo !== "undefined" && pomo && (pomo.running || pomo.left > 0)) {
      const t = pomo.taskId && byId(pomo.taskId);
      focus = {mode: pomo.mode === "focus" ? "focus" : "break", running: !!pomo.running, endsAt: pomo.running ? Number(pomo.endAt) || 0 : 0,
        left: pomo.running ? 0 : Math.round((Number(pomo.left) || 0) / 1000), task: t ? cut(t.title, 60) : ""};
    } } catch (e) {}
    // Time Cushion: minutes to spare (or short, below 0) at the tightest deadline in the next 14 days
    let cushion = {mins: 0, by: "", state: "none"};
    try { const c = window.SBCUSH && SBCUSH.now(); if (c && c.state !== "none") cushion = {mins: Math.round(Number(c.mins) || 0), by: c.by || "", state: c.state}; } catch (e) {}
    const th = d.theme || {};
    return {v: 1, day: today, at: Date.now(), dateLabel: cut(d.dateLabel, 40),
      next: d.next ? {id: cut(d.next.id, 80), title: cut(d.next.title, 90), course: cut(d.next.course, 24), color: hex(d.next.color, "#8A94A6"), why: cut(d.next.why, 60), mins: Math.round(Math.max(5, Math.min(180, Number(d.next.mins) || 25))),
        due: (byId(d.next.id) || {}).due || "", time: (byId(d.next.id) || {}).time || ""} : null,
      // (whole numbers: the widget reads these as Int, and a fraction would make it refuse the whole day)
      tasks, more: Math.max(0, Math.round(Number(d.more) || 0)), moreDone: Math.max(0, Math.round(Number(d.moreDone) || 0)), cards: Math.max(0, Math.round(Number(d.cards) || 0)), dayOff: !!dayIsOff(today), exam, focus, days, cushion,
      theme: {accent: hex(th.accent, "#2C55D6"), accentInk: hex(th.accentInk, "#FFFFFF"), late: hex(th.late, "#C8352E")}, plan: planSlots()};
  }
  let phoneSent = "", phoneGone = false;
  function pushPhone(d){
    const N = phoneNative(); if (!N || phoneGone) return;
    let j; try { j = phoneData(d); } catch (e) { console.warn("phone widget data", e); return; }
    const sig = JSON.stringify(Object.assign({}, j, {at: 0}));
    if (sig === phoneSent) return;
    phoneSent = sig;
    Promise.resolve().then(() => N.save(j)).catch(() => {});
  }
  // Signing out, once it's confirmed (Cancel leaves the widgets as they are): nothing of the student's stays on the Home Screen, and
  // nothing is sent again before the page reloads (the next save after sign-in fills it again)
  window.addEventListener("sb:signing-out", () => { const N = phoneNative(); if (N && N.clear) { phoneGone = true; N.clear(); } });
  // Tasks checked off on a widget while the app was closed or in the background: done here (with the time they were ticked), then
  // acknowledged so the widget's queue empties. A task that is already done, or gone, is just acknowledged.
  let draining = false;
  function drainPhone(){
    const N = phoneNative(); if (!N || typeof N.drain !== "function" || draining) return;
    draining = true;
    Promise.resolve().then(() => N.drain()).then(list => {
      const ids = [];
      (Array.isArray(list) ? list : []).forEach(a => {
        ids.push(a.id);
        const t = a.kind === "done" && state.tasks[a.task];
        if (!t || t.status === "done") return;
        const n = clone(t); setTaskStatus(n, "done", Number(a.at) > 0 && a.at <= Date.now() ? Number(a.at) : 0);
        n.order = nextOrder("done");
        applyChanges([{kind: "task", id: t.id, after: n}], `Completed ${t.title} (from the widget)`);
      });
      if (ids.length && typeof N.ack === "function") return N.ack(ids);
    }).catch(() => {}).then(() => { draining = false; });
  }

  // Windows 11 Widgets board (the installed web app from Edge)
  function cardData(d){
    const open = d.tasks.filter(t => !t.done);
    return {
      date: d.dateLabel, hasNext: !!d.next,
      next: d.next ? {id: d.next.id, title: d.next.title, sub: [d.next.course, d.next.why].filter(Boolean).join(" · ")} : {id: "", title: "", sub: ""},
      hasTasks: open.length > 0, left: open.length ? `Today's List · ${open.length + d.more} left` : "",
      tasks: open.slice(0, 5).map(t => ({id: t.id, title: t.title, sub: [t.course, t.meta].filter(Boolean).join(" · ")})),
      hasMore: open.length + d.more > 5, moreText: `${open.length + d.more - 5} more in Studyboard`,
      empty: d.tasks.length ? "Everything on today's list is done. Nice work!" : "Nothing planned for today.",
      hasCards: d.cards > 0, cards: `${d.cards} flashcard${d.cards === 1 ? "" : "s"} due`,
      hasStreak: d.streak.cur > 0, streak: `${d.streak.cur}-day streak`
    };
  }
  function pushWindows(d){
    if (!WIN_OK || !winBoard()) return;
    const msg = {type: "sb-widget-data", data: cardData(d)};
    navigator.serviceWorker.ready.then(r => { if (r.active) r.active.postMessage(msg); }).catch(() => {});
  }

  /* Doing what a shortcut, the tray, a widget or a reminder asks */
  function runAct(act, id){
    const b = document.createElement("button");
    b.dataset.act = act; if (id) b.dataset.id = id; b.hidden = true;
    document.body.appendChild(b);
    try { b.click(); } finally { b.remove(); }
  }
  function goTab(tab){ if (dlg.open) dlg.close(); ui.tab = tab; if (tab !== "courses") ui.courseId = null; if (tab === "flashcards") { ui.fc = null; ui.deckId = null; } render(); window.scrollTo(0, 0); }
  function openTaskById(id){
    const t = state.tasks[id];
    if (!t) { toast("That task isn't in Studyboard any more"); return; }
    if (dlg.open && dlg.querySelector(`[data-id="${CSS.escape(id)}"]`)) return;
    taskForm(t);
  }
  // Desktop app: the new version is downloaded; the app saves, closes, and opens again as the new one
  function updateNow(){ try { toast("Restarting to update…"); DESK.setDesktopSetting("installUpdate", true); } catch (e) {} }
  function doAction(a, arg){
    if (a === "update-ready") { if (DESK_OK && /^\d+\.\d+\.\d+$/.test(String(arg))) toast("Studyboard " + arg + " is ready", null, {label: "Restart to Update", fn: updateNow}, {close: true}); return; }
    if (WV && !["toggle", "done", "task"].includes(a)) { location.href = location.pathname + (a === "task" ? "?task=" + encodeURIComponent(arg) : "?action=" + encodeURIComponent(a)); return; }
    switch (a) {
      case "quickadd":
        goTab("board");
        setTimeout(() => { const i = $("#qaIn"); if (i) { i.scrollIntoView({block: "center"}); i.focus(); } else runAct("new-task"); }, 60);
        break;
      case "today": goTab("board"); ui.focusOpen = true; render(); break;
      case "flashcards": goTab("flashcards"); break;
      case "focus": if (dlg.open) dlg.close(); openPomo(); break;
      case "focus-task": if (state.tasks[arg]) { if (dlg.open) dlg.close(); runAct("pomo-task", arg); } else openPomo(); break;
      case "search": if (dlg.open) dlg.close(); if (!fire("search-open").length) toggleSearch(true); break;
      case "settings": menuSheet(); break;
      case "toggle": if (state.tasks[arg]) { runAct("toggle", arg); push(); } break;
      case "done": if (state.tasks[arg] && state.tasks[arg].status !== "done") { runAct("toggle", arg); push(); } break;
      case "task": openTaskById(arg); break;
      default: fire("desk-action", a, arg);
    }
  }
  const ACTIONS = ["quickadd", "today", "focus", "search", "flashcards", "done", "settings"];
  function handleUrl(){
    const a = params.get("action"), task = params.get("task");
    if (!a && !task) return;
    try { history.replaceState(null, "", location.pathname + (WV ? "?widget=today" : "") + location.hash); } catch(e) {}
    if (a === "done" && task) doAction("done", task);
    else if (a === "focus" && task) doAction("focus-task", task);
    else if (task) doAction("task", task);
    else if (ACTIONS.includes(a)) doAction(a);
  }

  /* ?widget=today */
  // The top of the card is in the theme's sidebar colour, like the desktop widget (widget.js applyHero): what's drawn on it is moved
  // towards white, or towards the theme's own sidebar text on a light sidebar, until it stands out (WCAG contrast)
  function heroLook(th){
    const rgb = c => { c = hex(c, ""); return c ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : null; };
    const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
    const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const css = c => `rgb(${c.map(Math.round).join(",")})`, white = [255, 255, 255], dark = [10, 16, 32];
    const bg = rgb(th.spine) || [14, 42, 86], own = rgb(th.spineInk);
    const ink = contrast(white, bg) >= 4.5 ? white : own && contrast(own, bg) >= 4.5 ? own : dark;
    const on = c => { let x = rgb(c) || ink; for (let i = 0; i < 14 && contrast(x, bg) < 3; i++) x = x.map((v, k) => v + (ink[k] - v) * .14); return css(x); };
    const go = rgb("#FF6B55"), goOk = contrast(go, bg) >= 3;
    return {on, style: `--hero:${css(bg)};--hero-ink:${css(ink)};--hero-done:${on("#3CC794")};--flame:${on("#FF9F5A")};--go:${css(goOk ? go : ink)};--go-ink:${css(goOk ? dark : bg)}`};
  }
  // How much of the day is done, as a ring with the number left (or a tick) in it
  function ringOf(done, total){
    const all = done >= total, len = 2 * Math.PI * 20;
    return `<div class="sbw-ring" role="img" aria-label="${done} of ${total} done"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="sbw-ring-track" cx="24" cy="24" r="20"/>${done ? `<circle class="sbw-ring-fill" cx="24" cy="24" r="20"${all ? "" : ` stroke-dasharray="${(len * done / total).toFixed(1)} ${len.toFixed(1)}"`}/>` : ""}</svg><span class="sbw-ring-mid">${all ? CHECK : `<strong>${total - done}</strong><small>left</small>`}</span></div>`;
  }
  const FLAME = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2c.6 3.6-1 5.3-2.7 7.2-.5-.9-.8-1.6-.8-2.6C6.8 8.7 5 11.5 5 14.5 5 18.6 8.1 22 12 22s7-3.3 7-7.400C19 9.3 15.8 5 13 2zm-.9 17.700c-1.8 0-3.1-1.3-3.1-3.1 0-1.8 1.3-2.8 2.5-4.6 1.9 1.3 3.7 2.7 3.7 4.7 0 1.8-1.3 3-3.1 3z"/></svg>';
  const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.6v12.8a1 1 0 0 0 1.5.86l10.6-6.4a1 1 0 0 0 0-1.72L9.5 4.74A1 1 0 0 0 8 5.6z"/></svg>';
  function todayCard(){
    const d = widgetData(), n = d.next, look = heroLook(d.theme);
    // (what didn't fit in the list counts too)
    const total = d.tasks.length + d.more, done = d.tasks.filter(t => t.done).length + d.moreDone;
    const row = t => `<li class="sbw-row ${t.done ? "is-done" : ""} ${t.late ? "is-late" : ""}" style="--c:${esc(t.color)}">
        <button class="check" data-act="toggle" data-id="${esc(t.id)}" role="checkbox" aria-checked="${t.done}" aria-label="${t.done ? "Mark not done" : "Mark done"}: ${esc(t.title)}">${CHECK}</button>
        <button class="sbw-main" data-act="edit-task" data-id="${esc(t.id)}"><span class="sbw-title">${esc(t.title)}</span>${t.course || t.meta ? `<span class="sbw-meta">${esc([t.course, t.meta].filter(Boolean).join(" · "))}</span>` : ""}</button></li>`;
    return `<section class="sbw" aria-label="Today" style="${look.style}">
      <header class="sbw-head">
        <div class="sbw-hl"><h1>Today</h1></div>
        ${d.streak.cur && !STREAK_HIDDEN && !(window.SBSTREAK && SBSTREAK.on()) ? `<button class="streak-chip ${d.streak.today ? "" : "sbw-dim"}" data-act="daily-quote" title="${esc(streakLine())}" aria-label="${esc(streakLine())}">${FLAME}${d.streak.cur}</button>` : ""}
        <a class="icon-btn" href="${esc(location.pathname)}" aria-label="Open Studyboard" title="Open Studyboard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>
      </header>
      ${n ? `<div class="sbw-next" style="--c:${look.on(n.color)}">
        <div class="sbw-ntop"><div class="sbw-ntext"><span class="sbw-lbl">Do This Next</span>
        <button class="sbw-ntitle" data-act="edit-task" data-id="${esc(n.id)}">${esc(n.title)}</button>
        ${n.course || n.why ? `<span class="sbw-meta sbw-dot">${esc([n.course, n.why].filter(Boolean).join(" · "))}</span>` : ""}</div>${total ? ringOf(done, total) : ""}</div>
        <button class="btn sbw-start" data-act="pomo-task" data-id="${esc(n.id)}" data-mins="${n.mins}">${PLAY}Start a ${n.mins}m Focus</button>
      </div>` : total && done >= total ? `<div class="sbw-next sbw-ntop">${ringOf(done, total)}<div class="sbw-ntext"><strong class="sbw-ntitle">All Done for Today</strong><span class="sbw-meta">${total} task${total === 1 ? "" : "s"} finished. Nice work!</span></div></div>` : ""}
      <h2 class="sbw-h">Today's List${total ? `<span>${done} of ${total} done</span>` : ""}</h2>
      ${d.tasks.length ? `<ul class="sbw-list">${d.tasks.map(row).join("")}</ul>${d.more ? `<a class="sbw-more" href="${esc(location.pathname)}?action=today">${d.more} more in Studyboard</a>` : ""}`
        : `<div class="sbw-empty"><span>Nothing planned for today.</span><a class="btn small" href="${esc(location.pathname)}?action=quickadd">Add a Task</a></div>`}
      <footer class="sbw-foot">
        ${d.cards ? `<a class="sbw-chip" href="${esc(location.pathname)}?action=flashcards">${FC_ICON}<span>${d.cards} flashcard${d.cards === 1 ? "" : "s"} due</span></a>` : ""}
        ${d.tasks.length ? `<a class="sbw-chip" href="${esc(location.pathname)}?action=quickadd">+ Quick Add</a>` : ""}
      </footer>
    </section>`;
  }
  if (WV) {
    VIEWS.sbtoday = todayCard;
    ui.tab = "sbtoday";
    document.body.classList.add("sb-wv");
    document.title = "Studyboard Today";
    const at = document.querySelector('meta[name="apple-mobile-web-app-title"]'); if (at) at.setAttribute("content", "Today");
    // No daily quote pop-up over the little card
    dailyQuote = function(force){ if (force && !STREAK_HIDDEN) { if (dlg.open) dlg.close(); openSheet(`<div class="sheet">${head("Your Streak")}<div class="sheet-body"><p>${esc(streakLine())}</p></div></div>`); } };
    // Its own Home Screen icon
    const origPwa = pwaBoot;
    pwaBoot = function(){ const r = origPwa.apply(this, arguments); const l = document.querySelector('link[rel="manifest"]'); if (l) l.href = "today.webmanifest"; return r; };
    // Changes made in another tab or window of Studyboard show up here too
    window.addEventListener("storage", e => { if ((e.key === LS2 || e.key === LS2_IDB) && e.newValue) { spillLoad().then(() => { loadLocal(); scheduleRender(); }); } });
  }

  /* Settings: Widgets and Desktop */
  const ua = navigator.userAgent || "";
  const IOS = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const ANDROID = /Android/.test(ua);
  const WINDOWS = /Windows/.test(ua);
  const installed = () => !!(window.matchMedia && (window.matchMedia("(display-mode: standalone)").matches || window.matchMedia("(display-mode: window-controls-overlay)").matches)) || navigator.standalone === true;
  let deskCfg = null;
  const tog = (key, on, label) => `<label class="anim-tog"><input type="checkbox" data-act="sbw-set" data-key="${key}" ${on ? "checked" : ""} aria-label="${esc(label)}"> On</label>`;
  function deskRows(){
    const c = deskCfg || {}, mac = DESK.platform === "darwin", where = mac ? "menu bar" : "notification area";
    const paused = c.pausedUntil && c.pausedUntil > Date.now();
    const fsRow = DESK.fullscreen ? `<div class="cap-row"><span style="flex:1;font-weight:600">Full Screen<span class="sub">Fill the whole screen with Studyboard. Press ${mac ? "Ctrl+Cmd+F" : "F11"} to switch any time.</span></span><button class="btn small" data-act="sbw-fs">${document.body.classList.contains("fs") ? "Exit Full Screen" : "Full Screen"}</button></div>` : "";
    const up = c.update && c.update.version ? `<div class="cap-row"><span style="flex:1;font-weight:600">Update Available<span class="sub">Version ${esc(c.update.version)} is out (you have ${esc(c.update.current || "")}). Download it and open it to update; your things stay where they are.</span></span><button class="btn small" data-act="sbw-update">Download</button></div>` : "";
    if (c.update && c.update.version && c.update.ready) return upReady(c.update) + rest();
    return up + rest();
    function upReady(u){ return `<div class="cap-row"><span style="flex:1;font-weight:600">Update Ready<span class="sub">Version ${esc(u.version)} is downloaded (you have ${esc(u.current || "")}). Restart Studyboard to finish; your things stay where they are.</span></span><button class="btn small primary" data-act="sbw-update-now">Restart to Update</button></div>`; }
    function rest(){
    return `${fsRow}<div class="cap-row"><span style="flex:1;font-weight:600">Keep Running in the Background<span class="sub">${c.tray === false ? "The tray icon isn't available on this computer, so closing the window closes Studyboard." : `Closing the window keeps Studyboard in the ${where}, so reminders and the Today widget keep working. Choose Quit Studyboard from its icon to close it all the way.`}</span></span>${c.tray === false ? "" : tog("background", c.background !== false, "Keep Running in the Background")}</div>
      ${c.canLogin ? `<div class="cap-row"><span style="flex:1;font-weight:600">Start When I Sign In to My Computer<span class="sub">Studyboard starts quietly in the ${where}, ready with your reminders.</span></span>${tog("openAtLogin", !!c.openAtLogin, "Start When I Sign In to My Computer")}</div>` : ""}
      ${c.startupSettings && DESK.openStartupSettings ? `<div class="cap-row"><span style="flex:1;font-weight:600">Start When I Sign In to My Computer<span class="sub">Windows decides this for apps from the Microsoft Store. Turn Studyboard on under Settings, Apps, Startup.</span></span><button class="btn small" data-act="sbw-startup">Open Startup Settings</button></div>` : ""}
      <div class="cap-row"><span style="flex:1;font-weight:600">Today Widget<span class="sub">A small window with Do This Next, today's list, flashcards due and your streak. Drag it by the top, resize it from the edges.</span></span>${tog("widget", !!c.widget, "Show Today Widget")}</div>
      <div class="cap-row"><span style="flex:1;font-weight:600">Keep the Widget on Top<span class="sub">The widget stays above other windows.</span></span>${tog("widgetPinned", !!c.widgetPinned, "Keep the Widget on Top")}</div>
      <div class="cap-row"><span style="flex:1;font-weight:600">Reminders<span class="sub">${paused ? `Paused until ${esc(new Date(c.pausedUntil).toLocaleTimeString([], {hour: "numeric", minute: "2-digit"}))}. Reminders that come up meanwhile are shown when the pause ends.` : c.notifications === false ? "This computer doesn't allow notifications from Studyboard. Turn them on in your system settings." : `Shown as ${mac ? "Mac" : "Windows"} notifications, even with the window closed. You can pause them for an hour from the ${where} icon.`}</span></span>${paused ? `<button class="btn small" data-act="sbw-resume">Resume</button>` : `<button class="btn small" data-act="sbw-pause">Pause 1 Hour</button>`}</div>`;
    }
  }
  // Inside the App Store / Google Play apps (Capacitor) the web-only steps
  const NATIVE_APP = (() => { try { const C = window.Capacitor; return !!(C && typeof C.isNativePlatform === "function" && C.isNativePlatform()); } catch (e) { return false; } })();
  function nativeRows(){
    if (CAPTURE_OFF) return IOS ? "" : `<div class="cap-row"><span style="flex:1;font-weight:600">App Shortcuts<span class="sub">Press and hold the Studyboard icon on your Home screen for Quick Add.</span></span></div>`;
    const share = `<div class="cap-row"><span style="flex:1;font-weight:600">Share to Studyboard<span class="sub">In any app, tap Share and choose Studyboard to turn text, a link or a photo into a task.</span></span></div>`;
    if (IOS) return share + `<div class="cap-row"><span style="flex:1;font-weight:600">Siri and Shortcuts<span class="sub">Say "Add a task to Studyboard" or "Take a photo for Studyboard". Both are also in the Shortcuts app, ready to put on your Home Screen or Action button.</span></span></div>`;
    return share + `<div class="cap-row"><span style="flex:1;font-weight:600">Quick Capture Tile<span class="sub">Swipe down twice, tap the pencil to edit your Quick Settings, and drag Quick capture in. One tap opens Studyboard ready to add a task.</span></span></div>
      <div class="cap-row"><span style="flex:1;font-weight:600">App Shortcuts<span class="sub">Press and hold the Studyboard icon on your Home screen for Quick Add.</span></span></div>`;
  }
  function webRows(){
    if (NATIVE_APP) return nativeRows();
    const today = `<a class="btn small" href="${esc(location.pathname)}?widget=today" target="_blank" rel="noopener">Open Today View</a>`;
    let how;
    if (IOS) how = `Open the Today view, tap Share, then Add to Home Screen. It gets its own icon that opens straight to today's list.`;
    else if (ANDROID) how = `Open the Today view, then choose Add to Home screen (or Install) from Chrome's menu. It gets its own icon.`;
    else how = `Open the Today view in a narrow window and keep it beside your work, or install it from the browser's address bar as its own small app.`;
    const shortcuts = IOS ? "iPhone doesn't offer app shortcuts for web apps yet, so use the Today icon." : `${installed() ? "Press and hold" : "Once Studyboard is installed, press and hold"} ${ANDROID ? "its icon on your Home screen" : WINDOWS ? "or right-click its icon in the Start menu or taskbar" : "its icon"} for Quick Add, Today, Focus Timer and Search.`;
    return `<div class="cap-row" style="flex-wrap:wrap"><span style="flex:1;min-width:200px;font-weight:600">Today on Your Home Screen<span class="sub">${how}</span></span>${today}</div>
      <div class="cap-row"><span style="flex:1;font-weight:600">App Shortcuts<span class="sub">${shortcuts}</span></span></div>
      ${WINDOWS && !IOS ? `<div class="cap-row"><span style="flex:1;font-weight:600">Windows 11 Widgets Board<span class="sub">Install Studyboard from Microsoft Edge, then press Windows + W, choose Add Widgets (+), and pick Studyboard Today. It updates whenever Studyboard is open.</span></span></div>` : ""}
      <div class="cap-row"><span style="flex:1;font-weight:600">Real Home Screen Widgets<span class="sub">Home Screen widgets aren't available yet. The Today icon and shortcuts are the closest thing for now.${WINDOWS || /Mac/.test(ua) ? " The Studyboard desktop app for Windows and Mac has a Today widget that sits on your desktop." : ""}</span></span></div>`;
  }
  async function widgetsSheet(){
    if (DESK_OK && DESK.getDesktopSettings) { try { deskCfg = await DESK.getDesktopSettings(); } catch(e) { deskCfg = null; } }
    const intro = DESK_OK ? `Studyboard for ${DESK.platform === "darwin" ? "Mac" : "Windows"} has a tray icon, a Today widget for your desktop, and reminders that work with the window closed.`
      : NATIVE_APP ? `Here's what the Studyboard app adds on this ${IOS ? "iPhone" : "phone"}.` : `Here's what works on this ${IOS || ANDROID ? "phone" : "device"}.`;
    openSheet(`<div class="sheet">${head("Widgets and Desktop")}<div class="sheet-body">
      <p class="status-msg" style="margin-top:0">${esc(intro)}</p>
      <div class="menu-list sbw-set">${DESK_OK ? deskRows() : webRows()}</div>
      ${DESK_OK || NATIVE_APP ? "" : `<p class="mini">More in the setup guide, under Widgets and Shortcuts.</p>`}
    </div></div>`);
  }
  async function setDesk(key, value){
    if (!DESK_OK || !DESK.setDesktopSetting) return;
    try { deskCfg = await DESK.setDesktopSetting(key, value); } catch(e) { toast("Couldn't change that setting. Try again."); return; }
    const box = dlg.open && dlg.querySelector(".sbw-set"); if (box && deskCfg) box.innerHTML = deskRows();
  }

  /* Hooks */
  hook("menu", () => inPreview() ? "" : `<button data-act="sbw-open"><span>Widgets and Desktop<span class="sub">${DESK_OK ? "Tray icon, Today widget, reminders and starting with your computer" : "Today on your Home Screen, app shortcuts and widgets"}</span></span></button>`);
  hook("act", (act, el) => {
    if (act === "sbw-open") { if (dlg.open) dlg.close(); setTimeout(widgetsSheet, 30); return true; }
    if (act === "sbw-set") { setDesk(el.dataset.key, !!el.checked); return true; }
    if (act === "sbw-pause") { setDesk("pauseReminders", 60); toast("Reminders paused for 1 hour"); return true; }
    if (act === "sbw-resume") { setDesk("pauseReminders", 0); toast("Reminders are back on"); return true; }
    if (act === "sbw-startup") { try { DESK.openStartupSettings(); } catch (e) {} return true; }
    if (act === "sbw-fs") { try { DESK.fullscreen(); } catch (e) {} return true; }
    if (act === "sbw-update-now") { updateNow(); return true; }
    if (act === "sbw-update") { const u = deskCfg && deskCfg.update; if (u && u.url) window.open(u.url, "_blank"); return true; }
    return false;
  });
  hook("render", pushSoon);
  hook("changed", pushSoon);
  hook("focus-state", pushSoon);
  hook("boot", () => {
    if (DESK_OK) {
      if (DESK.onAction) DESK.onAction((a, arg) => doAction(a, arg));
      if (DESK.onOpenTask) DESK.onOpenTask(id => setTimeout(() => openTaskById(id), 0));
    }
    if ("serviceWorker" in navigator && !DESK && !inPreview()) navigator.serviceWorker.addEventListener("message", e => {
      const m = e.data; if (!m || m.type !== "sb-widget-click" || typeof m.id !== "string") return;
      if (m.verb === "done") doAction("done", m.id); else if (m.verb === "task") doAction("task", m.id); else if (ACTIONS.includes(m.verb)) doAction(m.verb);
    });
    try { new MutationObserver(pushSoon).observe(document.documentElement, {attributes: true, attributeFilter: ["data-theme", "data-skin", "style", "class"]}); } catch(e) {}
    if (window.matchMedia) window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", pushSoon);
    setInterval(push, 5 * 60000);
    handleUrl();
    push();
    drainPhone();
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { drainPhone(); pushSoon(); } });
    // The phone apps' native-bridge.js hands deep links and reminder taps here once the app is running, so open quizzes and unsaved text survive.
    // Returns false for anything it can't open in place (the bridge then reloads with the link, as on a cold start).
    window.SBOPEN = q => {
      try {
        const a = q.get("action"), task = q.get("task") || q.get("sbtask"), dk = q.get("deck"), gp = q.get("group");
        if (q.get("hub") && window.SBHUBS) return SBHUBS.open(q.get("hub"), q.get("from"));
        if (dk || gp) {
          const N = window.SBGROUPS && SBGROUPS.share && SBGROUPS.share.normCode, code = N && N(dk || gp).code;
          if (!code) return false;
          localStorage.setItem("sb:grpPending", JSON.stringify({kind: dk ? "deck" : "group", code, at: Date.now()}));   // 80-groups.js picks this up within seconds
          return true;
        }
        if (a === "focus" && task) { doAction("focus-task", task); return true; }
        if (task) { doAction("task", task); return true; }
        if (ACTIONS.includes(a) && a !== "done") { doAction(a); return true; }
      } catch (e) {}
      return false;
    };
  });
})();


