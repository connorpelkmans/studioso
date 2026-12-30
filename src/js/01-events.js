/* ===== module: 01-events.js: the app's core, events and dragging ===== */
/* Events */
const proBtns = where => { try { return window.SBPRO && SBPRO.tabBtns ? SBPRO.tabBtns(where) : ""; } catch (e) { return ""; } };
let suppressClick = false;
// A quick second click on a complete circle lands on whatever slid under the pointer once the done card left the list.
// A second pointer click in the same spot within 450ms is taken as part of the first one and ignored.
let lastToggle = null;
// extra: a toast button to offer once the task is done (e.g. Add Mark after "Did you take X?")
function toggleTask(id, el, extra){
  const t = state.tasks[id]; if (!t) return;
  const ev = window.event, ptr = ev && ev.type === "click" && ev.detail > 0 && el && el !== document.body, now = Date.now();
  if (ptr) {
    const l = lastToggle;
    if (l && now - l.at < 450 && Math.abs(ev.clientX - l.x) < 20 && Math.abs(ev.clientY - l.y) < 20) return;
    lastToggle = {at: now, x: ev.clientX, y: ev.clientY};
  }
  const n = clone(t);
  setTaskStatus(n, t.status === "done" ? "todo" : "done");
  n.order = nextOrder(n.status);
  if (n.status === "done") { celebrate("check", {sound: true}); popDone(el); if (ui.nextShown === id) { nufbAdd("accept", t); ui.nextShown = null; } }
  applyChanges([{kind:"task", id, after:n}], n.status === "done" ? `Completed ${t.title}` : `Moved ${t.title} back to To Do`, n.status === "done" ? extra : undefined, n.status === "done" ? {done: true} : undefined);
  if (n.status === "done") { try { if (!extra) setTimeout(() => askTimeTaken(id), 400); } catch (e) {} }
  else { const b = document.getElementById("timeAsk"); if (b && b.dataset.id === id) b.hidden = true; }
  if (n.status === "done") { const cleared = todayCleared(); sbHaptic(cleared ? "success" : "tap"); if (cleared) fire("good-moment", "plan"); }
}
// The course's next class after today ("" with no class times in the next four weeks)
function nextClassDay(courseId){
  const today = todayISO();
  try { const o = !courseId ? null : schOccurrences(addDays(today, 1), addDays(today, 28)).filter(o => o.type === "meet" && o.id === courseId && !o.skipped && o.m.kind !== "Office Hours").sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0)[0]; return o ? o.date : ""; } catch (e) { return ""; }
}
// "Did you take X?" → Move Date: a small picker (tomorrow, the course's next class, or any date) instead of the whole edit sheet
function moveDateSheet(id){
  const t = state.tasks[id]; if (!t) return;
  const today = todayISO(), tmr = addDays(today, 1), next = nextClassDay(t.courseId);
  const day = d => parse(d).toLocaleDateString(undefined, {weekday: "long", month: "short", day: "numeric"});
  const opt = (d, label, note) => `<button type="button" data-md="${d}"><span class="fm-t"><b>${label}</b><span class="sub">${note ? esc(parse(d).toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"})) + " · " + esc(note) : esc(day(d))}</span></span></button>`;
  // the quick picks: tomorrow, the next class, the coming weekend and next Monday, each date once and in order
  const dow = parse(today).getDay(), sat = addDays(today, ((6 - dow + 7) % 7) || 7), mon = addDays(today, ((8 - dow) % 7) || 7);
  const quick = [];
  [[tmr, "Tomorrow", next === tmr ? "next class" : ""], [next, "Next Class"], [sat, dow === 6 || dow === 0 ? "Next Weekend" : "This Weekend"], [mon, "Next Week"]].forEach(([d, l, n]) => { if (d && !quick.some(q => q[0] === d)) quick.push([d, l, n]); });
  quick.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
  const move = d => {
    const x = state.tasks[id]; if (!isDate(d) || !x) return;
    const n = clone(x); n.due = d; if (n.start && n.start > d) n.start = d;
    if (dlg.open) dlg.close();
    applyChanges([{kind: "task", id, after: n}], `${t.due ? "Moved" : "Dated"} ${t.title} to ${fmtShort(d)}`);
  };
  openSheet(`<form class="sheet md-sheet">${head((t.due ? "Move " : "Add a Date: ") + t.title)}<div class="sheet-body">
      <div class="menu-list md-list">${quick.map(([d, l, n]) => opt(d, l, n)).join("")}</div>
      <label class="f"><span class="lh">Or Pick a Date</span><input type="date" name="due" min="${today}"></label></div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Move</button></div></form>`, fd => {
    const d = String(fd.get("due") || "");
    if (!isDate(d)) { toast("Pick a date first"); const i = dlg.querySelector("input[name=due]"); if (i) i.focus(); return false; }
    move(d); return false;
  });
  dlg.querySelectorAll("[data-md]").forEach(b => b.addEventListener("click", () => move(b.dataset.md)));
}
// Today's Plan has nothing left to do: no planned work still open, nothing due today or earlier still open (99-review-ask.js)
function todayCleared(){
  try {
    const today = todayISO(), F = computeFocus();
    if ((F.ranked || []).some(x => (x.alloc > 0 || x.dl <= 0) && !x.t.xs && !x.dead && x.t.status !== "done")) return false;
    return !tasksArr().some(t => t.status !== "done" && t.due && t.due <= today && !t.deleted && !t.archived);
  } catch (e) { return false; }
}
if (window.__SB_TEST) window.__sbHaptic = {device: () => hapticDevice(), cleared: () => todayCleared(), del: id => deleteTask(id), task: id => clone(state.tasks[id] || null), today: () => todayISO(), apply: ch => applyChanges(ch, null)};
// Switching tabs draws the new page at once (no copy of the old page is left over it); a tab changed by hand fades its content
// in quickly as it lands (99-feel.js)
// (a tap that moves to another tab gives the same light tick as a page's own tabs, like Today's Plan and Task Board)
function tabSwap(changed, go){ if (changed) { sbHaptic("tick"); if (window.SBFEEL) SBFEEL.askFade("tab"); } go(); }
// Where a press on the screen began: a tap that starts inside the note being edited is a tap in the note, even when the note
// moves under the finger before it lifts (on a phone, tapping back in the text box hides the note's options at once, so the
// sheet shrinks and the end of the tap lands on the dimmed page behind it; that used to close the note)
let noteDownIn = 0, noteWasTyping = false;
["pointerdown", "touchstart", "mousedown"].forEach(t => document.addEventListener(t, e => {
  noteDownIn = e.target && e.target.closest && e.target.closest(".note.editing") ? Date.now() : 0;
  noteWasTyping = !!document.activeElement && document.activeElement.id === "noteText";
}, {capture: true, passive: true}));
document.addEventListener("click", e => {
  const downIn = noteDownIn && Date.now() - noteDownIn < 1500; noteDownIn = 0;
  if (suppressClick) { suppressClick = false; e.preventDefault(); e.stopPropagation(); return; }
  // a click on a Review card's own space, not on one of its buttons, opens the card
  if (!e.defaultPrevented && !e.target.closest("[data-act], button")) { const part = rvPart(e.target); if (part) { part.click(); return; } }
  const tab = e.target.closest("[data-tab]");
  if (tab) {
    if (tab.dataset.tab === "flashcards" && ui.tab === "flashcards") { ui.fc = null; ui.deckId = null; }
    let want = tab.dataset.tab;
    if (want === "plan" || want === "calendar") want = isPlanTab(ui.tab) ? ui.tab : ui.planView;
    if (want === "courses" && (ui.tab === "files" || ui.tab === "emails")) want = ui.tab;
    if (want === "timeline" && ui.tab !== "timeline") ui.tlJump = true;
    if (want === ui.tab && ui.tab === "courses") courseExit();
    // (moving to another page changes nothing in the plan: the one worked out this minute still stands, see renderKept)
    const go = () => { ui.tab = want; if (ui.tab !== "courses" && ui.courseId) courseExit(); renderKept(); window.scrollTo(0, 0); };
    tabSwap(want !== ui.tab && e.isTrusted, go); return;   // the app's own tab clicks switch at once, in step with what it does next
  }
  // The formatting toolbar and equation editor belong to the note being edited
  if (ui.tab === "notes" && !e.target.closest("dialog") && !e.target.closest(".rb-bar,.rb-eq")) {
    const nEl = e.target.closest(".note");
    if (e.target.closest(".note-rot")) return;
    if (nEl && !nEl.classList.contains("editing") && !e.target.closest(".note-task-tag") && !e.target.closest(".note-conflict") && !e.target.closest(".note-link") && !e.target.closest(".np-photos")) { if (noteEditing) saveNoteText(); noteEditing = nEl.dataset.note; render(); noteHold(); return; }   // the note opens with its options; typing starts with a second tap or Enter (no keyboard straight away on a phone)
    // A second tap or click on the open note, anywhere but one of its controls, puts the cursor in its text (a tap there while
    // typing does the opposite: it puts the keyboard away and shows the options)
    if (nEl && nEl.classList.contains("editing") && !noteWasTyping && !e.target.closest("button,a,select,summary,details,input,textarea,label,[data-act],[contenteditable],.stk,.np-photos")) { noteType(); return; }
    if (noteEditing && !e.target.closest(".note.editing") && !e.target.closest("[data-act^=note]")) {
      if (downIn && $(".note.editing")) return;   // began in the note: not a tap away from it
      saveNoteText();
    }
  }
  const el = e.target.closest("[data-act]");
  if (!el) return;
  const id = el.dataset.id, act = el.dataset.act;
  if (fire("act", act, el, id).some(Boolean)) return;
  if (AI_ACTS[act]) { AI_ACTS[act](el); return; }
  if (STYLE_ACTS[act]) { STYLE_ACTS[act](el); return; }
  if ((act.startsWith("ai-") || act === "fc-ai") && aiQuizAction(act, el)) return;
  if (act === "ai-setup") { aiSetupSheet(false); return; }
  // AI Settings itself (keys, models, Automatic AI): the Advanced of the Turn On AI sheet
  if (act === "ai-settings") { aiSetupSheet(false, {advanced: true}); return; }
  if (act.startsWith("fc-") && fcAction(act, el)) return;
  if (act.startsWith("pomo-") && pomoAction(act, el)) return;
  switch (act) {
    case "close": { const dd = el.closest("dialog") || dlg; if (dd === dlg) { keepAway = !!el.closest(".sheet-head"); dlgClose(); if (dlg.open) keepAway = false; } else dd.close(); break; }
    case "menu": menuSheet(); break;
    case "search": toggleSearch(true); break;
    case "search-close": toggleSearch(false); break;
    case "search-clear": ui.q = ""; $("#searchInput").value = ""; render(); break;
    case "fsb-choose": backupWhereSheet(); break;
    case "cbk-go": dlg.close(); cloudBackupGo(el.dataset.id); break;
    case "cbk-now": if (cloudBk()) cloudBk().run(); break;
    case "cbk-stop": dlg.close(); if (cloudBk()) cloudBk().stop(); break;
    case "desk-open": DESK && DESK.openDir(""); break;
    case "theme-toggle": setTheme(isDark() ? "light" : "dark"); break;
    case "theme-set": setTheme(id); $$('[data-act="theme-set"]').forEach(b => b.setAttribute("aria-pressed", b.dataset.id === id)); break;
    case "desk-choose": dlg.close(); deskChooseFolder(); break;
    case "storage-protect": storageProtect(true).then(r => { if (r === "app") { toast("Studyboard keeps your data on this device as an app. Nothing else to do."); scheduleRender(); return; } toast(r === "granted" ? "Done. This browser won't clear your Studyboard data to free up space." : r === "unsupported" ? "This browser can't promise to keep website data. Sign in or export a backup so you always have a copy." : "Your browser said not yet. Install Studyboard as an app (or add it to your Home Screen), then try again. Meanwhile, sign in or export a backup."); scheduleRender(); }); break;
    case "pwa-install": if (installEvt) { dlg.close(); installEvt.prompt(); installEvt.userChoice.then(() => { installEvt = null; }); } break;
    case "fsb-resume": dlg.close(); resumeFolderBackup(); break;
    case "fsb-stop": dlg.close(); stopFolderBackup(); break;
    case "export-full": dlg.close(); exportFullBackup(); break;
    case "export-json": dlg.close(); exportBackup({dataOnly: true}); break;
    case "sb-connect": dlg.close(); setTimeout(() => SB_HOSTED && !sbCustom() ? sbAsk() : sbSetupSheet(), 30); break;
    case "sb-signin": dlg.close(); setTimeout(sbAsk, 30); break;
    case "sb-signout": dlg.close(); setTimeout(sbSignOut, 30); break;
    case "sb-retry": sbRetryNow(); toast("Trying again…"); break;
    case "nudge-later": try { localStorage.setItem("studioso:nudge", String(Date.now())); } catch(err) {} render(); break;
    case "today-h": { const v = Math.max(0, Math.min(16, todayHours() + Number(id))); setTodayHours(v); render(); break; }
    case "today-set": { const v = Math.max(0, Math.min(16, Number(id) || 0)); setTodayHours(v); toast(`Today's study time is now ${fmtHM(v)}`); render(); break; }
    case "busy-hide": try { localStorage.setItem("studyboard:busyHide", todayISO()); if (id) localStorage.setItem("studyboard:crunchHide", todayISO() + "|" + id); } catch (err) {} render(); break;
    case "crunch-hide": try { localStorage.setItem("studyboard:crunchHide", todayISO() + "|" + id); } catch (err) {} render(); break;
    case "gap-hide": { try { const k = "studyboard:gapHide", o = JSON.parse(localStorage.getItem(k) || "{}") || {}; o[id] = todayISO(); localStorage.setItem(k, JSON.stringify(o)); } catch (err) {} render(); break; }
    case "closed-ok": { try { const k = "studyboard:closedSeen", o = JSON.parse(localStorage.getItem(k) || "{}") || {}; o[id] = Date.now(); Object.keys(o).forEach(x => { if (!state.tasks[x]) delete o[x]; }); localStorage.setItem(k, JSON.stringify(o)); } catch (err) {} render(); break; }
    case "focus-toggle": ui.focusOpen = !ui.focusOpen; render(); break;
    case "plan-rows": ui.planAllToday = !ui.planAllToday; render(); break;
    case "plan-tile": ui.planTile = id && ui.planTile !== id ? id : ""; render(); requestAnimationFrame(() => { const l = ui.planTile && document.querySelector("#view .plan .plan-past, #view .plan #planListLbl"); if (l && l.scrollIntoView) l.scrollIntoView({block: "nearest", behavior: "smooth"}); }); break;
    case "move-date": moveDateSheet(id); break;
    case "undated-open": undatedSheet(); break;
    case "plan-sec": {
      // one open at a time among the links under Today's Plan: opening this closes the other one and any Free Time / Calendar /
      // Flashcards / Exam Prep tab (92-estimates.js)
      const k = id === "how" ? "planHow" : "planMore", on = !ui[k];
      ui.planHow = id === "how" && on; ui.planMore = id !== "how" && on;
      [["more", ui.planMore], ["how", ui.planHow]].forEach(([s, o]) => { const p = document.getElementById("plan-" + s); if (p) p.hidden = !o; document.querySelectorAll(`[data-act="plan-sec"][data-id="${s}"]`).forEach(b => b.setAttribute("aria-expanded", String(o))); });
      if (on && ui.planTab) { ui.planTab = ""; document.querySelectorAll(".pt-tab").forEach(t => t.setAttribute("aria-expanded", "false")); document.querySelectorAll(".pt-panel").forEach(x => { x.hidden = true; }); }
      break; }
    case "plan-why": { ui.planWhy = ui.planWhy || {}; const on = !ui.planWhy[id]; if (on) ui.planWhy[id] = 1; else delete ui.planWhy[id]; const p = document.getElementById("pw-" + id); if (p) p.hidden = !on; el.setAttribute("aria-expanded", String(on)); const li = el.closest(".plan-row"); if (li) li.classList.toggle("why-open", on); break; }
    case "show-old": ui.showOldDone = true; render(); break;
    case "hide-old": ui.showOldDone = false; render(); break;
    case "new-task":
      taskForm(null, {courseId: el.dataset.course || (ui.tab === "courses" && ui.courseId) || undefined,
        due: el.dataset.due || (ui.tab === "timeline" && ui.tlMode === "calendar" ? ui.calDay : ""), status: el.dataset.status});
      break;
    case "edit-task": { const t = state.tasks[id]; if (t) (el.dataset.edit ? taskForm : taskView)(t); break; }
    // "Did you take X?" → Mark Done offers to add the score right away
    case "toggle": toggleTask(id, el, el.dataset.mark && window.SBGRADES && SBGRADES.offerMark ? SBGRADES.offerMark(id) : undefined); break;
    case "delete-task": deleteTask(id); break;
    case "archive-open": ui.tab = "archive"; dlg.open && dlg.close(); render(); window.scrollTo(0, 0); break;
    case "archive-back": ui.tab = "board"; render(); window.scrollTo(0, 0); break;
    case "arch-all": ui.archAll = true; render(); break;
    case "arch-restore": restoreTask(id, el.dataset.status); break;
    case "arch-course-restore": restoreCourse(id); break;
    case "drop-course": dropCourse(id); break;
    case "course-undrop": undropCourse(id); break;
    case "new-term": if (dlg.open) dlg.close(); setTimeout(newTermSheet, 30); break;
    case "sch-prev": case "sch-next": ui.schWeek = addDays(ui.schWeek || mondayOf(todayISO()), act === "sch-prev" ? -7 : 7); render(); break;
    case "sch-notices": openSheet(`<div class="sheet">${head(/sch-tiles/.test(schNoticeHtml) ? "This Week" : "Notices")}<div class="sheet-body sch-ntc-body">${schNoticeHtml}</div><div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn primary" data-act="close">Done</button></div></div>`); break;
    case "sch-today": ui.schWeek = mondayOf(todayISO()); ui.schDay = null; render(); break;
    case "sch-day": ui.schDay = Number(id); render(); break;
    case "sch-mode": {
      ui.schMode = id === "month" ? "month" : "week"; ui.schPeek = false;
      // the month opens on the week being looked at; the week opens on the day picked in the month
      if (ui.schMode === "month") { const w = ui.schWeek || mondayOf(todayISO()), t0 = todayISO(), d = w === mondayOf(t0) ? t0 : w; ui.schMonth = d.slice(0, 7) + "-01"; ui.schPick = d; }
      else if (ui.schPick) { ui.schWeek = mondayOf(ui.schPick); ui.schDay = (parse(ui.schPick).getDay() + 6) % 7; }
      try { localStorage.setItem("studyboard:schmode", ui.schMode); } catch (e) {}
      if (dlg.open) dlg.close(); render(); break;
    }
    case "sch-mprev": case "sch-mnext": { const m = parse(ui.schMonth || todayISO().slice(0, 7) + "-01"); m.setDate(1); m.setMonth(m.getMonth() + (act === "sch-mprev" ? -1 : 1)); ui.schMonth = iso(m); ui.schPick = null; render(); break; }
    case "sch-mtoday": ui.schMonth = todayISO().slice(0, 7) + "-01"; ui.schPick = todayISO(); render(); break;
    case "sch-mpick": ui.schPick = id; if (id.slice(0, 7) !== (ui.schMonth || "").slice(0, 7)) ui.schMonth = id.slice(0, 7) + "-01"; render(); break;
    case "sch-mweek": ui.schMode = "week"; ui.schPeek = true; ui.schWeek = mondayOf(id); ui.schDay = (parse(id).getDay() + 6) % 7; render(); window.scrollTo(0, 0); break;
    // a week day's "+2 more": that day on Due Dates' month, with everything due listed under it
    case "sch-dueday": ui.tab = "timeline"; ui.tlMode = "calendar"; ui.calDay = id; ui.calMonth = id.slice(0, 7) + "-01"; render(); window.scrollTo(0, 0); break;
    case "sch-occ": occView(el.dataset.type, id, el.dataset.key); break;
    case "sch-add": { if (el.dataset.date) { eventForm(null, {date: el.dataset.date}); break; } if (ui.schMode === "month" && ui.schPick) { eventForm(null, {date: ui.schPick < todayISO() && ui.schPick.slice(0, 7) === todayISO().slice(0, 7) ? todayISO() : ui.schPick}); break; } const wk = ui.schWeek || mondayOf(todayISO()); eventForm(null, {date: wk === mondayOf(todayISO()) ? todayISO() : wk}); break; }
    case "avail-add": if (dlg.open) dlg.close(); setTimeout(() => availForm(null), 30); break;
    case "avail-open": if (dlg.open) dlg.close(); setTimeout(availManager, 30); break;
    // Schedule Settings: Availability and School Schedule, as two tabs of one sheet
    case "sch-settings": if (dlg.open) dlg.close(); setTimeout(availManager, 30); break;
    case "sst-tab": schSetSwitch(el.dataset.id); break;
    case "avail-edit": { const b = availBlocks().find(x => x.id === id); if (b) { if (dlg.open) dlg.close(); setTimeout(() => availForm(b), 30); } break; }
    case "avail-dup": if (dlg.open) dlg.close(); availDuplicate(id); break;
    case "avail-del": if (dlg.open) dlg.close(); availDelete(id); break;
    case "avail-focus": availFocus(Number(el.dataset.s), Number(el.dataset.e)); break;
    case "daily-quote": if (dlg.open) dlg.close(); setTimeout(() => dailyQuote(true), 60); break;
    case "new-course": courseForm(null); break;
    case "edit-course": { const c = courseOf(id); if (c) courseForm(c); break; }
    case "course-more": { const c = courseOf(id); if (c) courseMoreSheet(c); break; }
    case "delete-course": {
      const c = courseOf(id); if (!c) break;
      const ts = allTasks().filter(t => t.courseId === id);
      confirmSheet("Delete Course?", `${c.name} and its ${ts.length} task${ts.length === 1 ? "" : "s"}${ts.length >= 5 ? ` (${ts.filter(t => t.status === "done").length} finished)` : ""} will be moved to Recently Deleted. You can undo right after, or restore it from Settings for ${TB.KEEP_DAYS} days.${(k => k ? ` Its ${k} stay${/^1 \w+$/.test(k) ? "s" : ""}, just without the course tag.` : "")([(n => n ? `${n} note${n === 1 ? "" : "s"}` : "")(notesArr().filter(n => n.courseId === id).length), (n => n ? `${n} deck${n === 1 ? "" : "s"}` : "")(deckListArr().filter(d => d.courseId === id).length)].filter(Boolean).join(" and "))}`, "Delete Course", () => {
        if (ui.filter === id) ui.filter = "all";
        ui.courseId = null;
        try { if (window.SBLMS_COURSE_GONE) SBLMS_COURSE_GONE(id); } catch (e) {}
        applyChanges([{kind:"course", id, after:null}, ...ts.map(t => ({kind:"task", id:t.id, after:null}))], `Deleted ${c.name}`);
      });
      break;
    }
    case "open-course": ui.courseId = id; ui.courseTab = ""; ui.courseFrom = ""; render(); window.scrollTo(0, 0); break;
    case "back": courseExit(); render(); break;
    case "filter": ui.filter = id; render(); break;
    case "tl-mode": ui.tlMode = id; ui.tlJump = true; try { localStorage.setItem("studyboard:tlmode", id); } catch(err) {} render(); break;
    case "note-new": if (noteEditing) saveNoteText(); newNoteAt(); break;
    case "board-max": boardMax(!boardMaxOn()); break;
    case "nb-zoom": if (id === "reset") nbZoomTo(nbHome()); else nbZoomStep(id === "in" ? 1 : -1); break;
    case "nb-pick": if (noteEditing) saveNoteText(); ui.noteBoard = el.dataset.id || ""; try { localStorage.setItem(NB_KEY, ui.noteBoard); } catch (e) {} render(); break;
    case "nb-new": if (noteEditing) saveNoteText(); noteBoardSheet(""); break;
    case "nb-edit": noteBoardSheet(el.dataset.id); break;
    case "note-done": { const nid = noteEditing; saveNoteText(); noteRefocus(nid); break; }
    case "note-undo": noteUndoRedo(-1); break;
    case "note-redo": noteUndoRedo(1); break;
    case "note-versions": noteVersionsSheet(id); break;
    case "note-export": if (noteEditing) { if (id) noteDraftCommit(); else saveNoteText(); } noteExportSheet(id || ""); break;
    case "note-color": { const n = state.notes[id]; if (!n) break; try { localStorage.setItem(NOTE_COLOR_KEY, el.dataset.color); } catch (err) {} applyChanges([{kind:"note", id, after: Object.assign(noteTyped(n), {color: el.dataset.color})}], ""); break; }
    case "note-archive": noteToArchive(id); break;
    case "note-trash": noteToTrash(id); break;
    case "note-archive-open": if (noteEditing) saveNoteText(); archiveSheet(); break;
    case "board-resort": setBoardManual(id, false); render(); toast(id === "done" ? "Most recently completed first" : "Sorted by due date"); break;
    case "group": ui.groupBy = id; try { localStorage.setItem("coursework:group", id); } catch(err){} render(); break;
    case "f-nav": ui.fCourse = el.dataset.c; ui.fFolder = el.dataset.f || ""; ui.fCls = ""; render(); break;
    case "f-go": ui.tab = "files"; ui.fCourse = el.dataset.c; ui.fFolder = el.dataset.f || ""; ui.fCls = ""; ui.courseId = null; render(); window.scrollTo(0, 0); break;
    case "f-open": { const f = state.files[id]; if (f) fileSheet(f); break; }
    case "f-preview": officePreview(id); break;
    case "f-view": fileViewer(id); break;
    case "f-save": { const f = state.files[id]; if (f) downloadFile(f); break; }
    case "f-upload": if (dlg.open) dlg.close(); $("#fUploadIn").click(); break;
    // signed out on the web: files need somewhere to live, so the free account first, saying why
    case "f-upload-in": if (dlg.open) dlg.close(); toast("Files from your computer are kept with your free account, so sign in first."); setTimeout(() => sbSignInSheet("signin"), 60); break;
    case "fab-course": fabMenu("Add Course", [["lms-open", "Sync Your School Site", "Canvas, Brightspace or Blackboard. Brings in your courses, due dates and grades", "school"], ["import-syllabus", "Import a Syllabus", "Upload a PDF to add the course and its deadlines", "syllabus"], ["new-course", "Add It Myself", "Name, code, color and class times", "course"]]); break;
    case "fab-file": fabMenu("Add File", [...(caps.assets ? [["f-upload", "Upload File", "PDFs, slides, documents and images", "upload"], ["f-quick", "Quick Add", "Drop files and let " + aiWho("Studyboard") + " sort them into the right course and folder", "", true]] : !inPreview() && sbConfig() ? [["f-upload-in", "Upload File", "Sign in (free) to keep files from your computer", "upload"]] : []), ...(inPreview() ? [] : [["f-sync", "Sync Drive", "Choose the Drive or OneDrive folders Studyboard uses. AI only reads files you've added", "sync"]]), ["f-link", "Add Link", "For files kept in OneDrive, Google Drive or Canvas", "link"]]); break;
    case "fab-note": if (noteEditing) saveNoteText(); newNoteAt(); break;
    case "fab-deck": fabMenu("Add Deck", [["fc-new", "New Deck", "Add cards yourself or paste a list", "deck"], ...(inPreview() ? [] : [["fc-ai-cards", "Create with " + aiWho("AI"), "Upload slides or notes and get flashcards", "", true]]), ["ia-open", "Import from Another App", "Anki, Quizlet, Knowt or Notion decks, read on this device", "upload"]]); break;
    case "qz-add": fabMenu("Add Quiz", [...(inPreview() ? [] : [["qz-ai", "From Slides or Notes", "Upload slides, notes or readings and get a practice quiz or case studies. No flashcards needed.", "", true]]), ["qz-from-deck", "From a Deck", aiReady() ? `${aiWho("AI")} writes questions from your flashcards` : "Questions from your flashcards", "deck"], ["qz-write", "Write Your Own", "Type your own questions and answers", "write"]]); break;
    case "qz-write": quizMaker(); break;
    case "qz-edit": quizMaker(id); break;
    case "qz-from-deck": quizSheet(ui.filter !== "all" ? decksArr().filter(d => d.courseId === ui.filter && d.cards.length).slice(0, 1).map(d => d.id) : []); break;
    case "qz-ai": aiStudySheet(null, "quiz"); break;
    case "fc-ai-cards": aiStudySheet(id || null, "cards"); break;
    case "rv-view": rvSet(id); ui.deckId = null; ui.fc = null; ui.qzOpen = null; render(); window.scrollTo(0, 0); break;
    case "qz-open": ui.qzOpen = id; render(); window.scrollTo(0, 0); break;
    case "qz-back": ui.qzOpen = null; render(); break;
    case "qz-archive": qzSetArchived(id, true); break;
    case "qz-unarchive": qzSetArchived(id, false); if (dlg.open) archivedQuizzesSheet(); break;
    case "qz-arch-open": archivedQuizzesSheet(); break;
    case "qz-arch-del": qzDelete(id); if (dlg.open) archivedQuizzesSheet(); break;
    case "fc-share": case "qz-share": toast(`Sharing ${act === "fc-share" ? "decks" : "quizzes"} is done through a study group. Open Groups to start or join one.`, null, {label: "Groups", fn: () => { const b = document.querySelector('nav [data-tab="groups"]'); if (b) b.click(); }}); break;
    case "fab-group": fabMenu("Add Group", [["grp-new", "Create Group", "Start a study group or a group project", "group"], ["grp-code", "Enter a Code", "Join a group a classmate invited you to", "code"]]); break;
    case "f-link": linkSheet(); break;
    case "f-newfolder": folderSheet(null); break;
    case "f-folder-edit": { const fo = foldersOf(ui.fCourse === "all" ? "" : ui.fCourse).find(x => x.id === ui.fFolder); if (fo) folderSheet(fo); break; }
    case "f-sort": ui.fSort = id; render(); break;
    case "tl-zoom": ui.tlZoom = id; ui.tlJump = true; try { localStorage.setItem("studyboard:tlzoom", id); } catch(err) {} render(); break;
    case "tl-edge": { const sc = el.closest(".tl-scroll"), r = el.closest(".tl-row"), lw = sc ? Number((sc.querySelector(".tl") || {dataset: {}}).dataset.lw || 0) : 0;
      if (sc && r) sc.scrollTo({left: Math.max(0, Number(r.dataset.x) - (sc.clientWidth - lw) / 2), behavior: "smooth"}); break; }
    case "tl-today": ui.tlJump = "smooth"; if (ui.tlMode !== "bars") ui.tlMode = "bars"; render(); break;
    case "pick-day": ui.calDay = id; if (id.slice(0, 7) !== ui.calMonth.slice(0, 7)) ui.calMonth = id.slice(0, 7) + "-01"; render(); break;
    case "cal-prev": case "cal-next": {
      const m = parse(ui.calMonth); m.setMonth(m.getMonth() + (act === "cal-prev" ? -1 : 1));
      ui.calMonth = iso(m); { const t0 = todayISO(); ui.calDay = t0.slice(0, 7) === ui.calMonth.slice(0, 7) ? t0 : ui.calMonth; } render(); break;
    }
    case "cal-today": ui.calDay = todayISO(); ui.calMonth = ui.calDay.slice(0, 7) + "-01"; render(); requestAnimationFrame(() => { const d = document.querySelector("#view .cal .is-today"); if (d && d.scrollIntoView) d.scrollIntoView({block: "nearest", behavior: "smooth"}); }); break;
    case "import-syllabus": importSheet(el.dataset.course || (ui.tab === "courses" ? ui.courseId : "") || ""); break;
    case "cal-export": calExportSheet(); break;
    case "backup-now":
      dlg.close();
      makeBackup().then(() => toast("Copy saved on this device")).catch(() => toast("Couldn't make a backup right now"));
      break;
    case "restore": restoreSheet(); break;
    case "export": dlg.close(); exportBackup(); break;
    case "import": dlg.close(); $("#importFile").click(); break;
    case "clear-all":
      confirmSheet("Clear All Data?", `This removes ${plural0(Object.keys(state.courses).length, "course")}, ${plural0(Object.keys(state.tasks).length, "task")}, ${plural0(Object.keys(state.notes).length, "note")}, ${plural0(Object.keys(state.decks || {}).length, "flashcard deck")}, ${plural0(Object.keys(state.files).length, "file")} and ${plural0(Object.keys(state.events || {}).length, "event")}. All of it goes to Recently Deleted for ${TB.KEEP_DAYS} days, you can undo right after, and weekly backups stay available.`, "Clear Everything", () => {
        ui.courseId = null; ui.filter = "all";
        backupBefore("Before clearing all data");
        applyReplaceAll(replaceAllChanges([], [], [], [], [], []), "All data cleared", () => availRestore(null));
      });
      break;
  }
});
// Note board: press and hold an empty spot to pin a new note there
let nbHold = null, nbLastTouch = 0;
document.addEventListener("pointerdown", e => {
  if (e.pointerType !== "mouse") nbLastTouch = Date.now();
  if (ui.tab !== "notes" || e.target.id !== "nbBoard" || (e.pointerType === "mouse" && e.button !== 0)) return;
  clearTimeout(nbHold && nbHold.t);
  const board = e.target, x0 = e.clientX, y0 = e.clientY;
  nbHold = {x0, y0, id: e.pointerId, t: setTimeout(() => {
    if (!nbHold || !board.isConnected) return;
    nbHold = null;
    sbHaptic("lift");
    nbHoldDone = Date.now();
    const r = board.getBoundingClientRect();
    newNoteAt((x0 - r.left) / nbZ() - NOTE_W() / 2, (y0 - r.top) / nbZ() - 20);
  }, 500)};
});
let nbHoldDone = 0;
const nbHoldCancel = e => { if (nbHold && (!e || e.pointerId === nbHold.id)) { clearTimeout(nbHold.t); nbHold = null; } };
document.addEventListener("pointermove", e => { if (nbHold && e.pointerId === nbHold.id && Math.hypot(e.clientX - nbHold.x0, e.clientY - nbHold.y0) > 8) nbHoldCancel(e); }, {passive: true});
document.addEventListener("pointerup", nbHoldCancel);
document.addEventListener("pointercancel", nbHoldCancel);
document.addEventListener("scroll", () => nbHoldCancel(), {passive: true, capture: true});
document.addEventListener("contextmenu", e => { if (ui.tab === "notes" && e.target.id === "nbBoard" && (nbHold || Date.now() - nbHoldDone < 800)) e.preventDefault(); });
document.addEventListener("dblclick", e => {
  if (ui.tab !== "notes" || e.target.id !== "nbBoard" || Date.now() - nbLastTouch < 1000 || Date.now() - nbHoldDone < 800) return;
  const r = e.target.getBoundingClientRect();
  newNoteAt((e.clientX - r.left) / nbZ() - NOTE_W() / 2, (e.clientY - r.top) / nbZ() - 20);
});
document.addEventListener("change", e => {
  if (e.target.classList && e.target.classList.contains("note-task")) {
    // what's typed so far is saved on its own first, so Undo here takes back only the task
    if (noteEditing === e.target.dataset.id) noteDraftCommit();
    const n = state.notes[e.target.dataset.id];
    const tk = state.tasks[e.target.value];
    if (n) applyChanges([{kind:"note", id: n.id, after: Object.assign(noteTyped(n), {taskId: e.target.value || "", courseId: tk && !n.courseId ? tk.courseId || "" : n.courseId})}], tk ? `Note attached to ${tk.title}` : "Note detached");
    return;
  }
  if (e.target.classList && e.target.classList.contains("note-course")) {
    const n = state.notes[e.target.dataset.id];
    if (n) applyChanges([{kind:"note", id: n.id, after: Object.assign(noteTyped(n), {courseId: e.target.value})}], "");
    return;
  }
  if (e.target.id === "fUploadIn") { const list = [...(e.target.files || [])]; e.target.value = ""; if (list.length) { if (ui.fFolder === "notes" && ui.fCls && ui.fCourse !== "all" && window.SBCLS && SBCLS.uploadTo) SBCLS.uploadTo(ui.fCourse, ui.fCls, list); else uploadFiles(list, Object.assign(uploadTarget(), {cloud: true})); } }
});
// Leaving a course page: a course's own Grades or Lectures tab shares ui.courseTab with the Courses / Grades switch, so
// "All Courses" landed on the Grades view; go back to where the course was opened from instead
function courseExit(){
  if (ui.courseFrom === "grades") ui.courseTab = "grades";
  else if (ui.courseId && ui.courseTabFor === ui.courseId && (ui.courseTab === "grades" || ui.courseTab === "lectures")) ui.courseTab = "";
  ui.courseFrom = ""; ui.courseId = null;
}
document.addEventListener("keydown", e => {
  if (e.target.id === "noteText" && (e.key === "Escape" || (e.key === "Enter" && (e.metaKey || e.ctrlKey)))) { e.preventDefault(); const nid = noteEditing; saveNoteText(); noteRefocus(nid); return; }
  // The open note, before its text has the cursor: Enter or Space (or simply typing) starts typing, Esc closes it. Esc also
  // closes it from its colour, task and other controls.
  if (noteEditing && ui.tab === "notes" && !e.defaultPrevented && !e.isComposing && !document.querySelector("dialog[open]")) {
    const open = e.target.closest && e.target.closest(".note.editing"), lost = e.target === document.body || e.target === document.documentElement;
    if (e.key === "Escape" && (open || lost || (e.target.closest && e.target.closest("#nbBoard")))) { e.preventDefault(); const nid = noteEditing; saveNoteText(); noteRefocus(nid); return; }
    if (open === e.target || lost) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); noteType(); return; }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { noteType(); return; }   // (not prevented: the letter lands in the text)
    }
  }
  const nf = e.target.matches && e.target.matches('.note[data-note]:not(.editing)') ? state.notes[e.target.dataset.note] : null;
  if (nf && (e.key === "[" || e.key === "]")) {
    e.preventDefault();
    const r = Math.round(((Number(nf.rot) || 0) + (e.key === "]" ? 5 : -5) + 540) % 360 - 180);
    applyChanges([{kind:"note", id: nf.id, after: Object.assign(clone(nf), {rot: r})}], "");
    setTimeout(() => { const el = $(`.note[data-note="${CSS.escape(nf.id)}"]`); if (el) el.focus(); }, 40); return;
  }
  if (nf) {
    const step = e.shiftKey ? 40 : 10, mv = {ArrowLeft:[-step,0], ArrowRight:[step,0], ArrowUp:[0,-step], ArrowDown:[0,step]}[e.key];
    if (mv) { e.preventDefault(); applyChanges([{kind:"note", id: nf.id, after: Object.assign(clone(nf), {x: Math.max(0, nf.x + mv[0]), y: Math.max(0, nf.y + mv[1])})}], ""); setTimeout(() => { const el = $(`.note[data-note="${CSS.escape(nf.id)}"]`); if (el) el.focus(); }, 40); return; }
    if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); noteToTrash(nf.id); return; }
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.target.click(); return; }
  }
  if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches('.card[role="button"]')) { e.preventDefault(); e.target.click(); }
});
// Month view: arrow keys move a day or a week, Home and End go to the week's start and end, Page Up and Page Down a month
// (as in a date picker); the day moved to is chosen, so its tasks show below
document.addEventListener("keydown", e => {
  const b = e.target.closest && e.target.closest('.cal .day[data-act="pick-day"], .cal .day[data-act="sch-mpick"]'); if (!b || e.altKey || e.ctrlKey || e.metaKey) return;
  const sch = b.dataset.act === "sch-mpick";
  const d = parse(b.dataset.id), k = e.key;
  if (k === "ArrowLeft" || k === "ArrowRight") d.setDate(d.getDate() + (k === "ArrowLeft" ? -1 : 1));
  else if (k === "ArrowUp" || k === "ArrowDown") d.setDate(d.getDate() + (k === "ArrowUp" ? -7 : 7));
  else if (k === "Home" || k === "End") d.setDate(d.getDate() + (k === "Home" ? -d.getDay() : 6 - d.getDay()));
  else if (k === "PageUp" || k === "PageDown") { const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + (k === "PageUp" ? -1 : 1)); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  else return;
  e.preventDefault();
  const id = iso(d); if (sch) { ui.schPick = id; ui.schMonth = id.slice(0, 7) + "-01"; } else { ui.calDay = id; ui.calMonth = id.slice(0, 7) + "-01"; } render();
  const n = $(`.cal .day[data-id="${id}"]`); if (n) try { n.focus({preventScroll: true}); n.scrollIntoView({block: "nearest"}); } catch (x) {}
});
function toggleSearch(open){
  const row = $("#searchRow");
  row.hidden = !open;
  if (open) $("#searchInput").focus();
  else { ui.q = ""; $("#searchInput").value = ""; render(); }
}
let qT;
$("#searchInput").addEventListener("input", e => { clearTimeout(qT); qT = setTimeout(() => { ui.q = e.target.value; render(); }, 120); });
$("#searchInput").addEventListener("keydown", e => { if (e.key === "Escape") toggleSearch(false); });

/* Drag: board cards and timeline bars (mouse, pen and touch) */
let drag = null;
document.addEventListener("pointerdown", e => {
  // a drag left open (its finger's end never came through) is finished by the next tap, so the page never stays stuck
  if (drag && e.pointerId !== drag.pid) { clearTimeout(drag.timer); if (drag.started) { endDrag(drag.kind === "card"); return; } dragLetGo(); }
  if (drag || (e.pointerType === "mouse" && e.button !== 0)) return;
  if (e.target.closest && e.target.closest(".lms-go, .card-check")) return;
  const rotEl = e.target.closest && e.target.closest(".note-rot");
  if (rotEl) {
    const nEl = rotEl.closest(".note");
    if (nEl) nEl.style.willChange = "translate, transform";
    drag = {kind: "rot", id: rotEl.dataset.rot, el: nEl, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, started: false, touch: e.pointerType !== "mouse", pid: e.pointerId};
    e.preventDefault(); return;
  }
  const noteEl = e.target.closest && e.target.closest(".note:not(.editing)");
  const cardEl = !noteEl && e.target.closest && e.target.closest(".board .card");
  const barEl = !noteEl && !cardEl && e.target.closest && e.target.closest(".tlbar, .ms");
  if (!cardEl && !barEl && !noteEl) return;
  const el = cardEl || barEl || noteEl;
  drag = {kind: noteEl ? "note" : cardEl ? "card" : "bar", id: noteEl ? noteEl.dataset.note : el.dataset.id, el, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, started: false, touch: e.pointerType !== "mouse", pid: e.pointerId};
  // a note gets its own layer the moment it's pressed, before it lifts: Safari on iPhone otherwise left the lifted note's shadow
  // painted where it started, a dark box that stayed behind while it was dragged (endDrag takes the layer away again)
  if (noteEl) noteEl.style.willChange = "translate, transform";
  if (barEl) {
    const r = barEl.getBoundingClientRect(), edge = Math.min(12, r.width / 3);
    drag.isMs = barEl.classList.contains("ms");
    drag.mode = drag.isMs ? (barEl.dataset.dueonly ? "end" : "move") : e.clientX - r.left < edge ? "start" : r.right - e.clientX < edge ? "end" : "move";
  }
  if (drag.touch && drag.kind !== "note") drag.timer = setTimeout(() => { if (drag && !drag.started) startDrag(); }, drag.kind === "card" ? 200 : 320);
});
document.addEventListener("pointermove", e => {
  if (!drag) {
    const b = e.pointerType === "mouse" && e.target.closest && e.target.closest(".tlbar");
    if (b) { const r = b.getBoundingClientRect(), edge = Math.min(12, r.width / 3); b.style.cursor = (e.clientX - r.left < edge || r.right - e.clientX < edge) ? "ew-resize" : "grab"; }
    return;
  }
  if (e.pointerId !== drag.pid) return;
  drag.x = e.clientX; drag.y = e.clientY;
  if (!drag.started) {
    const d = Math.hypot(drag.x - drag.x0, drag.y - drag.y0);
    if (drag.touch && drag.kind !== "note" && drag.kind !== "rot") { if (d > 10) { clearTimeout(drag.timer); drag = null; } }
    else if (d > (drag.kind === "rot" ? 1 : 5)) startDrag();
    return;
  }
  e.preventDefault();
}, {passive: false});
// a press that never became a drag (a tap) lets go of the layer the note was given for it
const dragLetGo = () => { if (drag && drag.el && (drag.kind === "note" || drag.kind === "rot")) drag.el.style.willChange = ""; drag = null; };
document.addEventListener("pointerup", e => { if (!drag || e.pointerId !== drag.pid) return; clearTimeout(drag.timer); if (drag.started) endDrag(true); else dragLetGo(); });
// On phones the browser can cancel a long-press drag part way
document.addEventListener("pointercancel", e => { if (!drag || e.pointerId !== drag.pid) return; clearTimeout(drag.timer); if (drag.started) endDrag(drag.kind === "card" && drag.touch); else dragLetGo(); });
document.addEventListener("touchend", () => { if (drag && drag.started && drag.touch && drag.kind === "card") { clearTimeout(drag.timer); endDrag(true); } });
// iOS can end a touch it took over with touchcancel instead of touchend: a drag still open then is finished, never left stuck
document.addEventListener("touchcancel", e => { if (drag && drag.started && drag.touch && !(e.touches && e.touches.length)) { clearTimeout(drag.timer); endDrag(drag.kind === "card"); } });
document.addEventListener("touchmove", e => { if (drag && drag.started) e.preventDefault(); }, {passive: false});
document.addEventListener("contextmenu", e => { if (drag) e.preventDefault(); });
window.addEventListener("keydown", e => { if (e.key === "Escape" && drag && drag.started) endDrag(false); });

/* The copy of a card carried by the finger or mouse stands outside its board, so the board's and the theme's own styles don't reach it: its title
   wrapped differently and its corners changed as it was picked up. It's given the look the card has right now, part by part. */
const LIFT_LOOK = ["display", "box-sizing", "flex-direction", "flex-wrap", "flex-grow", "flex-shrink", "flex-basis", "align-items", "align-self", "justify-content", "row-gap", "column-gap", "grid-template-columns", "order",
  "padding-top", "padding-right", "padding-bottom", "padding-left", "margin-top", "margin-right", "margin-bottom", "margin-left", "min-width", "max-width", "min-height",
  "border-top-width", "border-right-width", "border-bottom-width", "border-left-width", "border-top-style", "border-right-style", "border-bottom-style", "border-left-style", "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
  "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius", "background-color", "background-image", "background-size", "background-position", "background-repeat", "background-clip", "color", "opacity",
  "font-family", "font-size", "font-weight", "font-style", "line-height", "letter-spacing", "text-align", "text-transform", "text-decoration-line", "text-shadow", "text-wrap", "white-space", "overflow-wrap", "word-break", "overflow-x", "overflow-y", "text-overflow", "fill", "stroke", "stroke-width"];
function liftLook(from, copy){
  const a = [from, ...from.querySelectorAll("*")], b = [copy, ...copy.querySelectorAll("*")];
  const css = a.map((el, i) => { const cs = getComputedStyle(el); return LIFT_LOOK.map(k => { const v = (!i && /^margin|^opacity/.test(k)) ? "" : cs.getPropertyValue(k); return v ? k + ":" + v : ""; }).filter(Boolean).join(";"); });
  b.forEach((el, i) => { if (css[i]) el.style.cssText += ";" + css[i]; });
  // cards are slightly see-through: in hand it's the same colour with the page's behind it, so what it passes over doesn't show through its words
  const cs = getComputedStyle(from); if (cs.backgroundImage === "none") { copy.style.backgroundImage = `linear-gradient(${cs.backgroundColor},${cs.backgroundColor})`; copy.style.backgroundColor = "var(--paper)"; }
}
// A card's own box, without the slight shrink it has while it's pressed (measured with that, the copy and the gap it leaves came out too small)
function liftBox(el){
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el), px = k => parseFloat(cs[k]) || 0, border = cs.boxSizing === "border-box";
  const w = px("width") + (border ? 0 : px("paddingLeft") + px("paddingRight") + px("borderLeftWidth") + px("borderRightWidth")) || r.width;
  const h = px("height") + (border ? 0 : px("paddingTop") + px("paddingBottom") + px("borderTopWidth") + px("borderBottomWidth")) || r.height;
  return {left: r.left + (r.width - w) / 2, top: r.top + (r.height - h) / 2, width: w, height: h, mt: cs.marginTop, mb: cs.marginBottom};
}
function startDrag(){
  drag.started = true; renderBlocked = true;
  sbHaptic("lift");
  if (drag.kind === "rot") {
    const n = state.notes[drag.id];
    if (!n) { drag.started = false; renderBlocked = false; drag = null; return; }
    const r = drag.el.getBoundingClientRect();
    drag.cx = r.left + r.width / 2; drag.cy = r.top + r.height / 2;
    drag.a0 = Math.atan2(drag.y0 - drag.cy, drag.x0 - drag.cx); drag.rot0 = Number(n.rot) || 0; drag.rot = drag.rot0;
    drag.el.classList.add("rotating");
  } else if (drag.kind === "note") {
    const n = state.notes[drag.id];
    if (!n) { drag.started = false; renderBlocked = false; drag = null; return; }
    const br = $("#nbBoard").getBoundingClientRect();
    drag.dx = (drag.x0 - br.left) / nbZ() - n.x; drag.dy = (drag.y0 - br.top) / nbZ() - n.y;
    drag.nx = n.x; drag.ny = n.y;
    drag.el.classList.add("dragging"); drag.el.style.zIndex = 9500;
    document.body.classList.add("dragging-note");
    // Measured once for the whole drag: the note's size, and where the drop targets (boards, archive, trash) are. The note
    // then slides by translate, which needs no new layout, instead of left/top, which re-laid out the board every frame.
    drag.x0n = n.x; drag.y0n = n.y; drag.w = drag.el.offsetWidth; drag.h = drag.el.offsetHeight;
    drag.tgs = $$("[data-drop-note]").map(t => ({t, r: t.getBoundingClientRect(), nb: t.classList.contains("nb-target")}));
    drag.tgAt = [scrollX, scrollY];
  } else if (drag.kind === "card") {
    const el = drag.el, r = liftBox(el);
    drag.dx = drag.x - r.left; drag.dy = drag.y - r.top;
    const g = el.cloneNode(true);
    g.classList.add("ghost"); g.removeAttribute("tabindex"); g.setAttribute("aria-hidden", "true");
    liftLook(el, g);
    g.style.boxSizing = "border-box"; g.style.width = r.width + "px"; g.style.height = r.height + "px"; g.style.left = r.left + "px"; g.style.top = r.top + "px";
    drag.gl = r.left; drag.gt = r.top;
    document.body.appendChild(g); drag.ghost = g;
    const ph = document.createElement("div"); ph.className = "placeholder sm-skip"; ph.style.height = r.height + "px"; ph.style.marginTop = r.mt; ph.style.marginBottom = r.mb;
    el.after(ph); el.style.display = "none"; drag.ph = ph;
    drag.board = el.closest(".board"); if (drag.board) drag.board.classList.add("dragging");
  } else {
    const t = state.tasks[drag.id];
    if (!t) { drag.started = false; renderBlocked = false; drag = null; return; }
    const sc = drag.el.closest(".tl-scroll");
    drag.sc = sc; drag.dw = Number(sc.dataset.dw) || 22; drag.s0 = sc.scrollLeft;
    drag.start0 = startOf(t); drag.due0 = t.due; drag.start = drag.start0; drag.due = drag.due0;
    drag.left0 = parseFloat(drag.el.style.left); drag.w0 = parseFloat(drag.el.style.width);
    drag.el.classList.add("dragging");
    // the marker's old date label would sit on top of it while it moves
    if (drag.el.parentElement) drag.el.parentElement.classList.add("tl-dragging");
    const tip = document.createElement("div"); tip.className = "tl-tip"; document.body.appendChild(tip); drag.tip = tip;
  }
  drag.raf = requestAnimationFrame(tick);
}
// A dragged bar or marker says what changes: only the due date ("Due Nov 17"), only the start ("Start Nov 9"), or both
const barWords = (mode, s, d, f) => mode === "end" ? "Due " + f(d) : mode === "start" ? "Start " + f(s) : s === d ? f(d) : fmtShort(s) + " to " + fmtShort(d);
function tick(){
  if (!drag || !drag.started) return;
  if (drag.kind === "rot") {
    let r = drag.rot0 + (Math.atan2(drag.y - drag.cy, drag.x - drag.cx) - drag.a0) * 180 / Math.PI;
    r = ((r + 540) % 360) - 180;
    if (Math.abs(r) < 4) r = 0;
    else if (Math.abs(Math.abs(r) - 90) < 3) r = Math.sign(r) * 90;
    drag.rot = Math.round(r);
    drag.el.style.setProperty("--rot", drag.rot + "deg");
    drag.el.dataset.deg = drag.rot + "°";
    drag.raf = requestAnimationFrame(tick); return;
  }
  if (drag.kind === "note") {
    const sc = $("#nbScroll"), board = $("#nbBoard");
    // the page itself scrolled (a mouse wheel during the drag): the targets are measured again
    if (drag.tgAt[0] !== scrollX || drag.tgAt[1] !== scrollY) { drag.tgs.forEach(g => { g.r = g.t.getBoundingClientRect(); }); drag.tgAt = [scrollX, scrollY]; }
    const inR = (q, m) => drag.x >= q.left - m && drag.x <= q.right + m && drag.y >= q.top - m && drag.y <= q.bottom + m;
    const hit = drag.tgs.find(g => g.t.isConnected && inR(g.r, 0));
    const overT = !!hit || drag.tgs.some(g => g.nb && inR(g.r, 8));
    if (sc && board) {
      const r = sc.getBoundingClientRect();
      if (!overT) {
        if (drag.x < r.left + 40) sc.scrollLeft -= 10; else if (drag.x > r.right - 40) sc.scrollLeft += 10;
        if (drag.y < r.top + 40) sc.scrollTop -= 10; else if (drag.y > r.bottom - 40) sc.scrollTop += 10;
      }
      const br = board.getBoundingClientRect();
      drag.nx = Math.max(0, Math.min(6000, Math.round((drag.x - br.left) / nbZ() - drag.dx)));
      drag.ny = Math.max(0, Math.min(6000, Math.round((drag.y - br.top) / nbZ() - drag.dy)));
      const needW = drag.nx + drag.w + 28, needH = drag.ny + drag.h + 28;
      let grew = false;
      if (!overT && needW > board.offsetWidth) { board.style.width = needW + "px"; grew = true; }
      if (!overT && needH > board.offsetHeight) { board.style.height = needH + "px"; grew = true; }
      if (grew) nbZoomApply();
      drag.el.style.translate = (drag.nx - drag.x0n) + "px " + (drag.ny - drag.y0n) + "px";
    }
    const tgt = hit ? hit.t : null;
    drag.tgs.forEach(g => g.t.classList.toggle("hot", g.t === tgt));
    drag.el.classList.toggle("over-target", !!tgt);
    drag.target = tgt ? tgt.dataset.dropNote : null;
    drag.raf = requestAnimationFrame(tick);
    return;
  }
  if (drag.kind === "card") {
    const pm = drag.x !== drag.lx || drag.y !== drag.ly, moved = pm || window.scrollY !== drag.sy; drag.lx = drag.x; drag.ly = drag.y; drag.sy = window.scrollY;
    if (pm) drag.ghost.style.translate = (drag.x - drag.dx - drag.gl) + "px " + (drag.y - drag.dy - drag.gt) + "px";
    const edge = drag.y < 110 || drag.y > window.innerHeight - 120;
    if (!moved && !edge && !drag.hs) { drag.raf = requestAnimationFrame(tick); return; }
    const under = document.elementFromPoint(drag.x, drag.y);
    const b = (under && under.closest(".board")) || drag.board;
    drag.hs = false;
    if (b && b.scrollWidth > b.clientWidth) {
      const br = b.getBoundingClientRect(), paged = getComputedStyle(b).display === "flex";
      let dir = drag.x < br.left + (paged ? 56 : 40) ? -1 : drag.x > br.right - (paged ? 56 : 40) ? 1 : 0;
      // a phone's columns (a swipe pager): hovering the card over the column peeking in beside the one in view (or holding
      // it at the edge) glides the board over to that column, then on to the next if still held at the edge
      if (paged) {
        const cu = under && under.closest(".col"), cx = cu && cu.closest(".board") === b ? boardColX(b, cu) : null;
        const at = b._goTo != null && Math.abs(b.scrollLeft - b._goTo) > 2 ? b._goTo : b.scrollLeft;
        if (cx != null && Math.abs(cx - at) > 30) dir = cx > at ? 1 : -1;
      }
      if (dir && paged) {
        drag.hs = true; const now = performance.now();
        if (drag.edgeDir !== dir) { drag.edgeDir = dir; drag.edgeAt = now; drag.edgeN = 0; }
        else if (now - drag.edgeAt > (drag.edgeN ? 700 : 260)) { if (boardStep(b, dir)) drag.edgeN++; drag.edgeAt = now; }
      } else if (dir) { b.scrollLeft += dir * 10; drag.hs = true; }
      else drag.edgeDir = 0;
    }
    if (drag.y < 110) window.scrollBy(0, -9); else if (drag.y > window.innerHeight - 120) window.scrollBy(0, 9);
    placeAt(drag.x, drag.y);
  } else {
    const sc = drag.sc, r = sc.getBoundingClientRect();
    if (drag.x < r.left + 160 && sc.scrollLeft > 0) sc.scrollLeft -= 8; else if (drag.x > r.right - 40) sc.scrollLeft += 8;
    const n = Math.round((drag.x - drag.x0 + sc.scrollLeft - drag.s0) / drag.dw);
    let s = drag.start0, d = drag.due0;
    if (drag.mode === "move") { s = addDays(s, n); d = addDays(d, n); }
    else if (drag.mode === "start") { s = addDays(s, n); if (s > d) s = d; }
    else { d = addDays(d, n); if (d < s) { if (drag.isMs) s = d; else d = s; } }
    drag.start = s; drag.due = d;
    const shiftL = (drag.isMs ? dayDiff(drag.due0, d) : dayDiff(drag.start0, s)) * drag.dw, w = (dayDiff(s, d) + 1) * drag.dw;
    drag.el.style.left = (drag.left0 + shiftL) + "px"; if (!drag.isMs) drag.el.style.width = w + "px";
    drag.tip.textContent = barWords(drag.mode, s, d, fmtDate);
    drag.tip.style.left = Math.min(window.innerWidth - 170, Math.max(8, drag.x - 60)) + "px";
    drag.tip.style.top = Math.max(8, drag.y - 52) + "px";
  }
  drag.raf = requestAnimationFrame(tick);
}
/* Runs step() at a steady 60 steps a second whatever the screen's refresh rate */
function loop60(step){
  let last = 0, acc = 0;
  const run = now => {
    acc += Math.min(100, now - (last || now - 16.6)); last = now;
    let n = 0;
    while (acc >= 16.6 && n < 4) { acc -= 16.6; n++; if (!step()) return; }
    requestAnimationFrame(run);
  };
  requestAnimationFrame(run);
}
function fireworks(sfx){
  const snd = (n, x) => { try { if (sfx) sfx.play(n, x); } catch (e) {} };
  if (window.SBMotion && SBMotion.noParticles()) { SBMotion.flash(); snd("fwPop"); return; }
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.createElement("canvas");
  cv.className = "confetti"; cv.setAttribute("aria-hidden", "true");
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
  cv.width = W * dpr; cv.height = H * dpr; document.body.appendChild(cv);
  const g = cv.getContext("2d"); g.scale(dpr, dpr);
  const pal = [["#FF5A4E", "#FFB199"], ["#FFD23F", "#FFF1A8"], ["#3BA4FF", "#B9E0FF"], ["#34D399", "#B5F5DA"], ["#C084FC", "#EBD5FF"], ["#FF7AC6", "#FFD1EC"]];
  const rockets = [], sparks = [];
  const nR = reduce ? 2 : Math.max(5, Math.min(9, Math.round(W / 190)));
  for (let i = 0; i < nR; i++) {
    const x = W * (0.12 + 0.76 * (i + Math.random() * 0.6) / nR), ty = H * (0.12 + Math.random() * 0.33);
    rockets.push({x, y: H + 10, vx: (Math.random() - 0.5) * 1.6, vy: -Math.sqrt(2 * 0.18 * (H + 10 - ty)), c: pal[Math.floor(Math.random() * pal.length)], delay: Math.floor(i * (reduce ? 10 : 7) + Math.random() * 6), trail: [], i});
  }
  const burst = r => {
    const n = reduce ? 30 : 70 + Math.floor(Math.random() * 30), ring = Math.random() < 0.35;
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + Math.random() * 0.1, sp = ring ? 4.6 : 1.2 + Math.random() * 4.4;
      sparks.push({x: r.x, y: r.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 60 + Math.random() * 30, age: 0, c: Math.random() < 0.7 ? r.c[0] : r.c[1], tw: Math.random() < 0.3});
    }
  };
  let f = 0;
  const step = () => {
    g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = "lighter";
    let alive = 0;
    rockets.forEach(r => {
      if (r.done) return; alive++;
      if (f < r.delay) return;
      // heard as it goes up (the first few: more would blur into one hiss) and as it bursts
      if (f === r.delay && r.i < 3) snd("fwLaunch", {i: r.i});
      r.x += r.vx; r.y += r.vy; r.vy += 0.18;
      g.fillStyle = r.c[1]; g.beginPath(); g.arc(r.x, r.y, 2.2, 0, 6.3); g.fill();
      g.fillStyle = "rgba(255,220,160,.6)"; g.beginPath(); g.arc(r.x - r.vx, r.y - r.vy * 0.6, 1.6, 0, 6.3); g.fill();
      if (r.vy >= -0.6) { r.done = true; burst(r); snd("fwPop", {i: r.i}); }
    });
    sparks.forEach(p => {
      if (p.age > p.life) return; alive++;
      p.age++; p.vx *= 0.975; p.vy = p.vy * 0.975 + 0.055; p.x += p.vx; p.y += p.vy;
      const a = 1 - p.age / p.life;
      if (p.tw && Math.random() < 0.3) return;
      g.globalAlpha = Math.max(0, a); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, 1.1 + a * 1.6, 0, 6.3); g.fill(); g.globalAlpha = 1;
    });
    f++;
    if (alive && f < 260) return true;
    cv.style.transition = "opacity .3s"; cv.style.opacity = "0"; setTimeout(() => cv.remove(), 320); return false;
  };
  loop60(step);
}
function confetti(){
  if (window.SBMotion && SBMotion.noParticles()) { SBMotion.flash(); return; }
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cv = document.createElement("canvas");
  cv.className = "confetti"; cv.setAttribute("aria-hidden", "true");
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = window.innerWidth, H = window.innerHeight;
  cv.width = W * dpr; cv.height = H * dpr;
  document.body.appendChild(cv);
  const g = cv.getContext("2d"); g.scale(dpr, dpr);
  const cols = ["#E8483B", "#1E9E74", "#FFC933", "#3B82F6", "#9A4FD1", "#FF8A3D", "#23B5D3", "#F062A0"].concat(coursesArr().map(c => c.color));
  const N = reduce ? 40 : Math.min(320, Math.round(W * H / 5200));
  const bursts = [[0.12, 1.02], [0.88, 1.02], [0.5, 1.04], [0.3, 0.2], [0.7, 0.2]];
  const P = [];
  for (let i = 0; i < N; i++) {
    const [bx, by] = bursts[i % bursts.length], up = by > 0.5;
    const a = up ? (-Math.PI / 2 + (Math.random() - 0.5) * 1.1 + (bx < 0.4 ? 0.35 : bx > 0.6 ? -0.35 : 0)) : Math.random() * Math.PI * 2;
    const sp = up ? (H * 0.028 + Math.random() * H * 0.018) : (3 + Math.random() * 7);
    P.push({x: bx * W, y: by * H, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: 6 + Math.random() * 7, h: 4 + Math.random() * 6, r: Math.random() * 6.3, vr: (Math.random() - 0.5) * 0.35,
      c: cols[Math.floor(Math.random() * cols.length)], shape: Math.random() < 0.25 ? 1 : 0, wob: Math.random() * 6.3, delay: up ? 0 : 6 + Math.floor(Math.random() * 10)});
  }
  let f = 0;
  const step = () => {
    g.clearRect(0, 0, W, H);
    let alive = 0;
    for (const p of P) {
      if (f < p.delay) { alive++; continue; }
      p.vy += 0.32; p.vx *= 0.985; p.vy *= 0.985; p.x += p.vx + Math.sin(p.wob) * 0.8; p.y += p.vy; p.r += p.vr; p.wob += 0.1;
      if (p.y > H + 30) continue;
      alive++;
      const fade = f > 150 ? Math.max(0, 1 - (f - 150) / 50) : 1;
      g.save(); g.globalAlpha = fade; g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c;
      if (p.shape) { g.beginPath(); g.arc(0, 0, p.h / 1.6, 0, 6.3); g.fill(); } else { g.scale(1, Math.cos(p.wob)); g.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); }
      g.restore();
    }
    f++;
    if (alive && f < 200) return true;
    cv.remove(); return false;
  };
  loop60(step);
}
/* Task Board motion: when cards change places they slide there instead of jumping (measure, move, then animate from the
   old spot). While dragging, the other cards make room smoothly; on drop, the card glides from your finger into its slot. */
const BF_MS = 260, BF_EASE = "cubic-bezier(.2,.8,.2,1)";
const bfStill = () => (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) || (window.SBMotion && SBMotion.noParticles && SBMotion.noParticles());
const bfCards = () => [...document.querySelectorAll(".board .card[data-id]:not(.ghost)")];
function bfRects(){ const m = new Map(); if (bfStill()) return m; bfCards().forEach(c => { const r = c.getBoundingClientRect(); if (r.width) m.set(c.dataset.id, r); }); return m; }
function bfPlay(before, skip){
  if (!before.size) return;
  bfCards().forEach(c => {
    const a = before.get(c.dataset.id); if (!a || c.dataset.id === skip || !c.animate) return;
    c.getAnimations().forEach(x => { if (x.id === "bf") x.cancel(); });
    const b = c.getBoundingClientRect(); if (!b.width) return;
    const dx = a.left - b.left, dy = a.top - b.top; if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    c.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: "none"}], {duration: BF_MS, easing: BF_EASE}).id = "bf";
  });
}
let bfLand = null;
hook("render", () => {
  const L = bfLand; if (!L) return; bfLand = null;
  queueMicrotask(() => bfLanded(L));   // once the redraw has finished settling the page (scroll, focus), before it paints
});
function bfLanded(L){
  const g = L.ghost, gr = g.isConnected ? g.getBoundingClientRect() : null;
  bfPlay(L.before, L.id);
  const el = bfCards().find(c => c.dataset.id === L.id);
  g.remove();
  if (!el || !gr || !el.animate || bfStill() || performance.now() - L.at > 1500) return;
  const f = el.getBoundingClientRect(); if (!f.width) return;
  const dx = gr.left + gr.width / 2 - (f.left + f.width / 2), dy = gr.top + gr.height / 2 - (f.top + f.height / 2);
  el.style.zIndex = 5; el.style.position = el.style.position || "relative";
  const a = el.animate([{transform: `translate(${dx}px,${dy}px) rotate(2deg) scale(1.03)`, boxShadow: "0 14px 30px rgba(0,0,0,.28)"}, {transform: "none", boxShadow: getComputedStyle(el).boxShadow}],
    {duration: Math.round(Math.min(420, 220 + Math.hypot(dx, dy) * 0.35)), easing: "cubic-bezier(.22,.9,.25,1)"});
  a.id = "bf"; a.onfinish = a.oncancel = () => { el.style.zIndex = ""; if (el.style.position === "relative") el.style.position = ""; };
}
function placeAt(x, y){
  const under = document.elementFromPoint(x, y);
  const col = under && under.closest(".col");
  $$(".col.over").forEach(c => { if (c !== col) c.classList.remove("over"); });
  if (!col) return;
  if (drag.hCol && drag.hCol !== col) sbHaptic("tick");
  drag.hCol = col;
  col.classList.add("over");
  const shown = el => el.checkVisibility ? el.checkVisibility() : !!el.getClientRects().length;
  const lists = [...col.querySelectorAll(".col-list")].filter(shown);
  const list = lists[lists.length - 1] || col.querySelector(".col-list");
  const cards = [...col.querySelectorAll(".card")].filter(c => c !== drag.el && shown(c));
  let before = null;
  for (const c of cards) { const r = c.getBoundingClientRect(); if (y < r.top + r.height / 2) { before = c; break; } }
  const moves = before ? drag.ph.nextElementSibling !== before : list.lastElementChild !== drag.ph; if (!moves) return;
  const was = bfRects(), fresh = !drag.ph.parentNode;
  if (before) before.parentNode.insertBefore(drag.ph, before); else list.appendChild(drag.ph);
  bfPlay(was);
  if (!fresh && drag.ph.animate && was.size) drag.ph.animate([{opacity: 0, transform: "scaleY(.6)"}, {opacity: 1, transform: "none"}], {duration: 180, easing: BF_EASE});
}
function endDrag(ok){
  cancelAnimationFrame(drag.raf);
  const d = drag; drag = null; renderBlocked = false;
  if (ok && d.started) sbHaptic(d.kind === "note" && d.target === "trash" ? "warning" : "drop", {force: true});
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 400);
  if (d.kind === "rot") {
    d.el.classList.remove("rotating"); d.el.style.willChange = "";
    const n = state.notes[d.id];
    if (!ok || !n || d.rot === n.rot) { render(); return; }
    applyChanges([{kind:"note", id: n.id, after: Object.assign(clone(n), {rot: d.rot})}], "");
    return;
  }
  if (d.kind === "note") {
    // where it was let go, from what is really under the pointer (the highlight above came from positions measured at the start)
    if (ok) { const u = document.elementFromPoint(d.x, d.y), t = u && u.closest("[data-drop-note]"); d.target = t ? t.dataset.dropNote : null; }
    d.el.style.translate = ""; d.el.style.willChange = ""; d.el.style.left = d.nx + "px"; d.el.style.top = d.ny + "px";
    document.body.classList.remove("dragging-note");
    $$("[data-drop-note]").forEach(t => t.classList.remove("hot"));
    const n = state.notes[d.id];
    if (!ok || !n) { render(); return; }
    if (d.target === "trash") { noteToTrash(n.id); return; }
    if (d.target === "archive") { noteToArchive(n.id); return; }
    if (d.target && d.target.startsWith("board:")) { noteToBoard(n.id, d.target.slice(6)); return; }
    const z = notesArr().reduce((m, x) => Math.max(m, x.z || 0), 0) + (n.z === notesArr().reduce((m, x) => Math.max(m, x.z || 0), 0) ? 0 : 1);
    if (d.nx === n.x && d.ny === n.y && z === n.z) { render(); return; }
    applyChanges([{kind:"note", id: n.id, after: Object.assign(clone(n), {x: d.nx, y: d.ny, z})}], "");
    return;
  }
  const t = state.tasks[d.id];
  if (d.kind === "bar") {
    d.tip.remove(); d.el.classList.remove("dragging"); if (d.el.parentElement) d.el.parentElement.classList.remove("tl-dragging");
    if (!ok || !t || (d.start === d.start0 && d.due === d.due0)) { render(); return; }
    const n = Object.assign(clone(t), {start: d.start, due: d.due});
    const label = `${t.title}: ${barWords(d.start !== d.start0 && d.due !== d.due0 ? "move" : d.due !== d.due0 ? "end" : "start", d.start, d.due, fmtShort)}`;
    const inv = applyChanges([{kind:"task", id: t.id, after: n}], "");
    const redo = () => { applyChanges(inv, null); toast("Undone"); };
    toast(label, redo, shiftOffer(t.id));
    return;
  }
  // the ghost stays where it was let go until the board redraws, then the card glides from there (see bfLand)
  bfLand = {id: (d.el && d.el.dataset && d.el.dataset.id) || d.id, ghost: d.ghost, before: bfRects(), at: performance.now()};
  { const g = d.ghost; setTimeout(() => { if (g.isConnected) g.remove(); if (bfLand && bfLand.ghost === g) bfLand = null; }, 1500); }
  // a phone's column pager glides to a column after the redraw rather than snapping now (see restoreBoards)
  ui.boardSettle = true;
  if (d.board) { d.board.classList.add("panning"); d.board.classList.remove("dragging"); }
  $$(".col.over").forEach(c => c.classList.remove("over"));
  if (d.el && d.el.dataset && d.el.dataset.gt) {
    const colEl = ok && d.ph && d.ph.parentNode ? d.ph.closest(".col") : null;
    if (colEl && window.SBGROUPTASKS) {
      const status = colEl.dataset.status, gid = d.el.dataset.gt;
      const fromCol = d.el.closest && d.el.closest(".col"); if (fromCol && fromCol.dataset.status === status) setBoardManual(status, true);
      const ids = [...colEl.querySelectorAll(".col-list > *")].filter(n => n === d.ph || (n.classList.contains("card") && n !== d.el)).map(n => n === d.ph ? gid : n.dataset.id);
      const changes = renumberBoardCol(ids, status);
      if (changes.length) applyChanges(changes, "");
      window.SBGROUPTASKS.setStatus(gid, status);
    }
    render(); return;
  }
  if (!ok || !t || !d.ph.parentNode || !d.ph.closest(".col")) { render(); return; }
  const colEl = d.ph.closest(".col");
  const status = colEl.dataset.status;
  const laneCourse = colEl.hasAttribute("data-course") ? colEl.dataset.course : null;
  const seq = [...d.ph.closest(".col").querySelectorAll(".col-list > *")].filter(n => n === d.ph || (n.classList.contains("card") && n !== d.el));
  const i = seq.indexOf(d.ph);
  const prev = seq[i - 1] ? state.tasks[seq[i - 1].dataset.id] : null, next = seq[i + 1] ? state.tasks[seq[i + 1].dataset.id] : null;
  const num = x => x && typeof x.order === "number";
  const changes = [];
  let order;
  const gNeighbour = (seq[i - 1] && seq[i - 1].dataset.gt) || (seq[i + 1] && seq[i + 1].dataset.gt);
  // (a column still in due-date order: the numbers are from when each task was made, so the order on screen is written down first)
  if (gNeighbour || (t.status === status && !boardManual(status)) || (prev && !num(prev)) || (next && !num(next)) || (num(prev) && num(next) && Math.abs(next.order - prev.order) < 1e-6)) {
    const colTasks = tasksArr().filter(x => x.status === status && x.id !== t.id).sort(boardManual(status) ? boardOrder : autoBoardOrder(status));
    const ids = seq.map(n => n === d.ph ? t.id : n.dataset.id);
    const rest = colTasks.filter(x => !ids.includes(x.id)).map(x => x.id).concat(groupBoardRows(status).filter(r => !ids.includes(r.id)).map(r => r.id)), gOrd = {};
    [...ids, ...rest].forEach((tid, k) => {
      if (tid === t.id) { order = (k + 1) * 10; return; }
      const x = state.tasks[tid]; if (!x) { gOrd[tid] = (k + 1) * 10; return; }
      if (x.order !== (k + 1) * 10) changes.push({kind:"task", id: tid, after: Object.assign(clone(x), {order: (k + 1) * 10})});
    });
    if (window.SBGROUPTASKS && Object.keys(gOrd).length) window.SBGROUPTASKS.setOrders(gOrd);
  } else if (num(prev) && num(next)) order = (prev.order + next.order) / 2;
  else if (num(prev)) order = prev.order + 10;
  else if (num(next)) order = next.order - 10;
  else order = 10;
  const n = Object.assign(clone(t), {status, order});
  if (t.status === status) setBoardManual(status, true);
  if (status !== t.status) { setTaskStatus(n, status); if (status === "todo" && !MILESTONE(t.type)) n.pct = 0; }
  // (a task of an archived or dropped course is shown under No Course: moving it inside that lane keeps its course)
  const laneFrom = d.el.closest && d.el.closest(".col") && d.el.closest(".col").hasAttribute("data-course") ? d.el.closest(".col").dataset.course : coursesArr().some(c => c.id === t.courseId) ? t.courseId : "";
  const movedCourse = laneCourse !== null && laneCourse !== laneFrom && laneCourse !== (t.courseId || "");
  if (movedCourse) n.courseId = laneCourse;
  changes.push({kind:"task", id: t.id, after: n});
  const cName = movedCourse ? (courseOf(laneCourse) ? courseLabel(courseOf(laneCourse)) : "No Course") : "";
  if (status === "done" && t.status !== "done") celebrate("drag", {sound: true});
  ui.boardFocus = {status, course: laneCourse};
  applyChanges(changes, movedCourse ? `Moved ${t.title} to ${cName}${t.status !== status ? ", " + STATUS_LABEL[status] : ""}` : t.status !== status ? `Moved ${t.title} to ${STATUS_LABEL[status]}` : "Card moved");
}


