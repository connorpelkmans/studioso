// A day-plan card's time: it only breaks after its dash (never between a time and its AM or PM), and only when it doesn't fit
const dtlWhen = w => esc(w).replace(/ (AM|PM)\b/g, "\u00A0$1").replace(/([–-])/g, "$1<wbr>");
/* ===== module: 01-board.js: the app's core, the Board, the focus engine and what the planner knows ===== */
/* Board */
function card(t){
  const c = courseOf(t.courseId);
  const nf = filesOfTask(t.id).length;
  const late = t.status !== "done" && t.due && t.due < todayISO();
  const p = progress(t);
  // The details keep one order on every card: due date, type, hours, then High and At Risk, then what's attached
  return `<div class="card ${c ? "has-tab" : ""} ${t.status === "done" ? "is-done" : ""}" role="button" tabindex="0" data-act="edit-task" data-id="${esc(t.id)}" style="--c:${esc(colorOf(t.courseId))}">
    ${c ? `<div class="card-course"><span class="cc-ic" aria-hidden="true">${courseRingHtml(c)}</span>${esc(courseLabel(c))}</div>` : ""}
    <div class="card-title"><button type="button" class="check card-check" data-act="toggle" data-id="${esc(t.id)}" aria-label="${t.status === "done" ? "Mark not done" : "Mark complete"}: ${esc(t.title)}" aria-pressed="${t.status === "done"}">${CHECK}</button><span>${esc(t.title)}</span><span class="card-grip" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span></div>
    ${Number(t.pages) >= 1 && !MILESTONE(t.type) ? `<div class="card-sub card-pages">${esc([t.reading, pagesText(t)].filter(Boolean).join(" · "))}</div>` : (t.reading && t.type === "Reading") || (t.location && (MILESTONE(t.type) || t.type === "Lab")) ? `<div class="card-sub">${esc(t.type === "Reading" ? t.reading : t.location)}</div>` : ""}
    <div class="card-foot">${(() => { if (!t.due) return ""; if (late) return `<span class="soon late">${esc(relDue(t))}</span>`; const sb = soonBadge(t); return sb ? sb + (t.time && !/Due in \d+h/.test(sb) ? `<span>${esc(fmtTime(t.time))}</span>` : "") : `<span>${esc(relDue(t).replace(/^Due /, ""))}</span>`; })()}<span>${esc(t.type || "Task")}</span>${MILESTONE(t.type) && t.status !== "done" && !remoteOf(t).v ? `<button type="button" class="rx-q" data-act="edit-task" data-edit="1" data-id="${esc(t.id)}" title="Not sure if this can be taken from home. Open it to say where it is taken." aria-label="Not sure where ${esc(t.title)} is taken. Open it to set that">?</button>` : ""}${isNum(t.hours) && !MILESTONE(t.type) ? `<span>${fmtHM(Number(t.hours))}</span>` : ""}${t.priority && t.priority !== "med" ? prioBadge(t.priority) : ""}${statusBadges(t)}${t.seriesId ? `<span title="Repeats">${REPEAT}</span>` : ""}${nf ? `<span title="${nf} attached file${nf === 1 ? "" : "s"}">${CLIP}${nf}</span>` : ""}${(nn => nn ? `<span class="note-count" title="${nn} sticky note${nn === 1 ? "" : "s"}">${NOTE_ICON}${nn}</span>` : "")(notesOfTask(t.id).length)}${t.pomos ? `<span class="pomo-count" title="${t.pomos} focus session${t.pomos === 1 ? "" : "s"}, ${fmtMins(t.focusMin)}">${TOMATO}${t.pomos}</span>` : ""}${window.SBWRITE ? SBWRITE.chip(t) : ""}${lmsGoBtn(t)}</div>
    ${t.breakdownOf && window.SBBREAK ? `<div class="card-sub">${SBBREAK.rowMeta(t)}</div>` : ""}
    ${p.prep ? (t.status !== "done" ? `<div class="prog"><span class="track"><i style="width:${(p.frac * 100).toFixed(0)}%"></i></span>${Math.round(p.frac * 100)}% prepared</div>` : "") : p.total ? `<div class="prog"><span class="track"><i style="width:${(p.frac * 100).toFixed(0)}%"></i></span>${p.done}/${p.total}</div>` : (t.status !== "done" && p.frac > 0 ? `<div class="prog"><span class="track"><i style="width:${(p.frac * 100).toFixed(0)}%"></i></span>${Math.round(p.frac * 100)}%</div>` : "")}
  </div>`;
}
function backupNudge(){
  if (inPreview() || !tasksArr().length) return "";
  // a brand-new planner isn't nagged in its first 3 days: the welcome setup and Getting Started offer backups already
  try { const at = window.SBOB && SBOB.setupAt ? SBOB.setupAt() : 0; if (at && Date.now() - at < 3 * 864e5) return ""; } catch (e) {}
  if (FSB.status === "paused") return `<div class="nudge"><span>Automatic backups to “${esc(FSB.where)}” are paused until you allow access again.</span><button class="btn small" data-act="fsb-resume">Resume Backups</button></div>`;
  if (FSB.status === "on") return "";
  const last = Number(localStorage.getItem("studioso:lastExport") || 0), later = Number(localStorage.getItem("studioso:nudge") || 0);
  const week = 7 * 864e5;
  if (Date.now() - last < week || Date.now() - later < 5 * 864e5) return "";
  const days = last ? Math.floor((Date.now() - last) / 864e5) : 0;
  return `<div class="nudge"><span>${last ? `Last backup: ${days} days ago.` : "No backup saved to this device yet."}</span><button class="btn small" data-act="export">Download Backup</button><button class="btn small" data-act="nudge-later">Later</button></div>`;
}
const COL_MAX = 5;
// Group project tasks assigned to me, shown on the Task Board in the column for their status
// the group's own colour, as on its card in Groups
const groupRowColor = r => { let c = ""; try { c = window.SBGROUPS && SBGROUPS.rowColor ? SBGROUPS.rowColor(r) : ""; } catch (e) {} return c || "#C9702B"; };
const groupBoardRows = status => window.SBGROUPTASKS ? window.SBGROUPTASKS.boardRows(status) : [];
// a group task's course here (matched by its course code)
const groupRowCourse = r => { const k = String(r && r.courseCode || "").replace(/\s+/g, "").toLowerCase(); const c = k ? coursesArr().find(x => (x.code || "").replace(/\s+/g, "").toLowerCase() === k) : null; return c ? c.id : ""; };
const groupBoardShown = status => groupBoardRows(status).filter(r => ui.filter === "all" || groupRowCourse(r) === ui.filter);
// A group project's task wears a group icon where a course task wears its course's (styled like the course icons: white lines, soft fills)
const GROUP_CARD_ICONS = {
  pair: `<svg class="ci-svg" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle class="a" cx="9" cy="8" r="3.4"/><path class="a" d="M2.8 19.5c.6-3.4 3.1-5.4 6.2-5.4s5.6 2 6.2 5.4z"/><circle class="b" cx="16.6" cy="9" r="2.8"/><path d="M15.4 14.2c.4-.1.8-.1 1.2-.1 2.6 0 4.5 1.7 5 4.6"/></svg>`,
  trio: `<svg class="ci-svg" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="5.2" cy="9.6" r="2.3"/><circle cx="18.8" cy="9.6" r="2.3"/><path d="M1.6 18.6c.3-2.4 1.8-3.8 3.6-3.8 1 0 1.8.3 2.4.9M22.4 18.6c-.3-2.4-1.8-3.8-3.6-3.8-1 0-1.8.3-2.4.9"/><circle class="a" cx="12" cy="8" r="3.2"/><path class="a" d="M6.6 20c.5-3.4 2.7-5.3 5.4-5.3s4.9 1.9 5.4 5.3z"/></svg>`,
  board: `<svg class="ci-svg" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect class="a" x="3" y="3.5" width="18" height="12.5" rx="2"/><path d="M8 20.5l4-4.5 4 4.5"/><path d="M7 8h6M7 11.5h4"/><circle class="b" cx="16.5" cy="9.5" r="1.8"/></svg>`
};
const GROUP_CARD_ICON = () => GROUP_CARD_ICONS[window.__sbGroupIcon] || GROUP_CARD_ICONS.trio;
function groupBoardCard(r){
  const p = {id: r.id, due: r.due, status: r.status, time: ""}, today = todayISO(), late = r.status !== "done" && r.due && r.due < today, sb = soonBadge(p);
  const prio = r.priority && r.priority !== "med" && r.priority !== "" ? prioBadge(r.priority) : "";
  return `<div class="card has-tab gcard ${r.status === "done" ? "is-done" : ""}" role="button" tabindex="0" data-act="grp-pt-open" data-g="${esc(r.gid)}" data-l="${esc(r.listId)}" data-id="${esc(r.id)}" data-gt="${esc(r.id)}" style="--c:${esc(groupRowColor(r))}">
    <div class="card-course"><span class="cc-ic" aria-hidden="true">${GROUP_CARD_ICON()}</span>${esc(r.groupName || "Group project")}</div>
    <div class="card-title">${esc(r.title)}</div>
    <div class="card-foot">${r.due ? (late ? `<span class="soon late">${esc(relDue(p))}</span>` : sb || `<span>${esc(relDue(p).replace(/^Due /, ""))}</span>`) : ""}<span>Group Task</span>${prio}</div></div>`;
}
// Has this column been rearranged by hand
const boardManual = k => !!((state.settings && state.settings.boardManual) || {})[k];
function setBoardManual(k, on){
  const m = Object.assign({}, (state.settings && state.settings.boardManual) || {});
  if (!!m[k] === !!on) return;
  if (on) m[k] = true; else delete m[k];
  state.settings = Object.assign({}, state.settings, {boardManual: m}); saveSettings();
}
const doneAtOf = x => Number(x && (x.doneAt || x.updated || x.created)) || 0;
function autoBoardOrder(k){
  if (k === "done") return (a, b) => (doneAtOf(b) - doneAtOf(a)) || sortTasks(a, b);
  return sortTasks;
}
// One column of the Task Board
function mergeBoardCol(list, gRows, k){
  if (k && !boardManual(k)) {
    const cmp = autoBoardOrder(k), gDue = r => String(r.due || "9999-99-99");
    if (k === "done") return list.map(t => ({t})).concat(gRows.map(r => ({r})));
    return list.map(t => ({t, d: t.due ? t.due : "9999-99-99"})).concat(gRows.map(r => ({r, d: gDue(r)})))
      .sort((a, b) => a.t && b.t ? cmp(a.t, b.t) : a.d !== b.d ? (a.d < b.d ? -1 : 1) : a.t ? -1 : b.t ? 1 : String(a.r.title).localeCompare(String(b.r.title)));
  }
  const num = x => typeof x.order === "number" ? x.order : Infinity;
  return list.map(t => ({t, o: num(t)})).concat(gRows.map(r => ({r, o: num(r)}))).sort((a, b) => a.o !== b.o ? (a.o < b.o ? -1 : 1) : a.t && b.t ? sortTasks(a.t, b.t) : a.t ? -1 : b.t ? 1 : String(a.r.due || "9999").localeCompare(String(b.r.due || "9999")) || String(a.r.title).localeCompare(String(b.r.title)));
}
// Give every card in a column a clean position (10, 20, 30...), in the order shown
function renumberBoardCol(ids, status){
  const rest = tasksArr().filter(x => x.status === status && !ids.includes(x.id)).sort(boardOrder).map(x => x.id).concat(groupBoardRows(status).filter(r => !ids.includes(r.id)).map(r => r.id));
  const changes = [], gOrd = {};
  ids.concat(rest).forEach((id, k) => { const x = state.tasks[id], o = (k + 1) * 10; if (x) { if (x.order !== o) changes.push({kind: "task", id, after: Object.assign(clone(x), {order: o})}); } else gOrd[id] = o; });
  if (window.SBGROUPTASKS) window.SBGROUPTASKS.setOrders(gOrd);
  return changes;
}
// On a computer the mouse wheel scrolls the row of note boards sideways
document.addEventListener("wheel", e => { const r = e.target.closest && e.target.closest(".nb-boards"); if (!r || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY) || r.scrollWidth <= r.clientWidth) return; r.scrollLeft += e.deltaY; e.preventDefault(); }, {passive: false});
let boardRefreshT = 0;
function boardRefresh(){ if (ui.tab !== "board" || boardRefreshT) return; boardRefreshT = setTimeout(() => { boardRefreshT = 0; if (ui.tab === "board") scheduleRender(); }, 60); }
ui.colOpen = {};
document.addEventListener("toggle", e => { const d = e.target; if (d && d.classList && d.classList.contains("col-more")) ui.colOpen[d.dataset.col] = d.open; if (d && d.id === "planExtra") ui.planExtraOpen = d.open; if (d && d.classList && d.classList.contains("deck-archived")) ui.decksArchOpen = d.open; }, true);
function viewBoard(){
  const hasAny = tasksArr().length || coursesArr().length;
  const banner = coursesArr().length ? "" : `<div class="empty tb-setup${hasAny ? "" : " sb-es"}">${hasAny ? "" : emptyArt("board")}<span class="tb-setup-t"><strong>${hasAny ? "Color-Code by Class" : "Let's Set Up Your Term"}</strong>Sync your school site to bring in your courses and deadlines, or import a syllabus PDF, or add a course yourself.</span><div class="row-actions"><button class="btn primary small" data-act="lms-open">Sync School Site</button><button class="btn small" data-act="import-syllabus">Import a Syllabus</button><button class="btn small" data-act="new-course">Add a Course</button></div></div>`;
  const ts = visibleTasks();
  const colsFor = (tsx, laneId) => STATUSES.map(([k, label, col]) => {
    let list = tsx.filter(t => t.status === k).sort(boardManual(k) ? boardOrder : autoBoardOrder(k));
    const gRows = laneId == null || laneId === "" ? groupBoardShown(k) : [];
    const merged = mergeBoardCol(list, gRows, k), shown = x => x.t ? card(x.t) : groupBoardCard(x.r);
    const nArch = k === "done" ? allTasks().filter(t => autoArchived(t) && !t.archivedTerm && inFilter(t) && matchesQ(t) && (laneId == null || (laneId ? t.courseId === laneId : !(state.courses[t.courseId] && !state.courses[t.courseId].archived)))).length : 0;
    return `<section class="col" data-status="${k}" ${laneId != null ? `data-course="${esc(laneId)}"` : ""} style="--sc:${col}" aria-label="${label}">
      <div class="col-head"><span class="sd"></span>${label}<span class="n">${list.length + gRows.length}</span>${boardManual(k) ? `<button type="button" class="col-resort" data-act="board-resort" data-id="${k}" title="${k === "done" ? "Put the most recently completed first again" : "Order by due date again"}">${k === "done" ? "Newest First" : `<span class="cr-l">Sort by Due</span><span class="cr-s">Sort</span>`}</button>` : ""}</div>
      <div class="col-list"${merged.length ? "" : ` data-empty="${k === "todo" ? "Nothing to do here" : k === "doing" ? "Drag a card here when you start it" : nArch ? "Nothing finished in the last 2 weeks" : "Finished work lands here"}"`}>${merged.slice(0, COL_MAX).map(shown).join("")}</div>
      ${merged.length > COL_MAX ? (() => { const key = (laneId == null ? "all" : laneId || "none") + ":" + k, more = merged.length - COL_MAX; return `<details class="col-more" data-col="${esc(key)}" ${ui.colOpen[key] ? "open" : ""}><summary><span class="cm-open">Show ${more} more</span><span class="cm-close">Show less</span></summary><div class="col-list">${merged.slice(COL_MAX).map(shown).join("")}</div></details>`; })() : ""}
      ${nArch ? `<button class="arch-link" data-act="archive-open">${ARCHIVE_SM}${nArch} finished more than 2 weeks ago ${nArch === 1 ? "is" : "are"} in the Archive</button>` : ""}
    </section>`;
  }).join("");
  // With no tasks and no courses there is nothing to group, so the empty Task Board leaves out Group By (as the course filter already is)
  const groupCtl = !hasAny && ui.groupBy !== "course" ? "" : `<div class="board-ctl"><span class="mini">Group By</span><div class="segb" role="group" aria-label="Group board"><button data-act="group" data-id="none" aria-pressed="${ui.groupBy !== "course"}">None</button><button data-act="group" data-id="course" aria-pressed="${ui.groupBy === "course"}">Course</button></div></div>`;   // (no Recently Deleted button here: it's in Settings and the other pages)
  let boardHtml;
  if (ui.groupBy === "course") {
    const lanes = [...coursesArr().filter(c => inFilterCourse(c.id)).map(c => ({id: c.id, name: c.name, code: c.code, color: c.color})), {id: "", name: "No Course", color: "#8A94A6"}];
    // Tasks of an archived or deleted course go in the No Course lane, so carried-over work never disappears
    const live = new Set(coursesArr().map(c => c.id)), laneOf = t => live.has(t.courseId) ? t.courseId : "";
    boardHtml = lanes.map(l => {
      const lt = ts.filter(t => laneOf(t) === l.id);
      if (!lt.length && !l.id && !groupBoardShown().length) return "";
      const done = lt.filter(t => t.status === "done").length;
      return `<section class="lane" style="--c:${esc(l.color)}"><h3 class="lane-head"><span class="sd"></span>${esc(l.name)}<span class="n">${done}/${lt.length} complete</span></h3><div class="board lane-board">${colsFor(lt, l.id)}</div></section>`;
    }).join("");
  } else boardHtml = `<div class="board" id="board">${colsFor(ts, null)}</div>`;
  const bv = ui.bview || (() => { try { return localStorage.getItem("studyboard:bview") || "plan"; } catch(e) { return "plan"; } })();
  PLAN_HOURS = "";
  // (Start a New Term puts every task away, so the term's recap card goes above the empty plan too)
  const planPane = hasAny && tasksArr().length ? (window.SBEXAM ? SBEXAM.todayHtml() : "") + focusHtml() : `${window.SBPRO && SBPRO.recapHtml ? SBPRO.recapHtml() : ""}<div class="empty bview-empty sb-es">${emptyArt("today")}<strong>Nothing Planned Yet</strong>Add tasks with due dates and Today's Plan will line up what to work on.${firstStepBtns()}</div>`;
  const tabs = `<div class="bview-tabs" role="tablist" aria-label="Board view"><button role="tab" data-act="bview" data-id="plan" aria-selected="${bv === "plan"}">Today's Plan</button><button role="tab" data-act="bview" data-id="board" aria-selected="${bv === "board"}">Task Board</button></div>`, wideBoard = boardWide(),
    tabRow = `<div class="bview-row">${tabs}${bv === "board" ? (wideBoard ? groupCtl.replace('<div class="board-ctl">', `<div class="board-ctl">${coursePickHtml()}`) : groupCtl) : PLAN_HOURS ? `<div class="bv-hours">${PLAN_HOURS}</div>` : ""}</div>`;
  return backupNudge() + (window.SBCRUNCH ? SBCRUNCH.cardHtml() : "") + (window.SBOFFERS ? SBOFFERS.noticeHtml() : "") + `<div class="qa-wrap">${qaBarHtml()}</div>` + tabRow + `<div class="bview" data-bview="${bv}"><div class="bpane-plan">${planPane}</div><div class="bpane-board">` + banner + `<section class="board-sec" aria-label="Task Board">
    <div class="board-sec-head"><h2>Task Board</h2></div>
    ${wideBoard && bv === "board" ? "" : chipsHtml(groupCtl)}${searchNote()}${boardHtml}
    ${ts.length ? `<p class="hint-line tip-everyday">Drag cards between columns to change status.</p>` : ""}</section></div></div>`;
}

// Wide enough for All Courses to sit on the tab line next to Group By (narrower, it keeps its own row)
const boardWide = () => !!(window.matchMedia && matchMedia("(min-width:760px)").matches);
{ let was = null; addEventListener("resize", () => { const w = boardWide(); if (was !== null && w !== was && typeof ui !== "undefined" && ui.tab === "board") scheduleRender(); was = w; }); }
/* Focus engine: what to work on today */
const TYPE_DEFAULTS = {Assignment:{w:5, h:3}, Project:{w:15, h:10}, Lab:{w:5, h:4}, Reading:{w:1, h:1.5}, Exam:{w:20, h:8}, Quiz:{w:3, h:2}, Study:{w:2, h:1}, Other:{w:2, h:1.5}};
const DIFF_M = {easy:0.7, med:1, hard:1.5};
const DIFF_LABEL = {easy:"Easy", med:"Medium", hard:"Hard"};
const PRIO_M = {low:0.8, med:1, high:1.25, urgent:1.6};
const LATE_M = {none:1.2, penalty:1, free:0.85, unknown:1};
const LATE_LABEL = {unknown:"Not sure", none:"Not accepted", penalty:"Accepted with a penalty", free:"Accepted, no penalty"};
const dailyHours = () => Math.max(0, Number(state.settings.dailyHours ?? 3));
// A day off (Take Today Off, or a day picked in the Calendar): no study time is planned that day. Synced in settings.daysOff.
const dayIsOff = d => !!(d && state.settings && state.settings.daysOff && state.settings.daysOff[d]);
function todayHours(){
  try { const o = JSON.parse(localStorage.getItem("coursework:today") || "null"); if (o && o.d === todayISO() && isNum(o.h)) return Number(o.h); } catch(e) {}
  return dailyHours();
}
function setTodayHours(h){ try { localStorage.setItem("coursework:today", JSON.stringify({d: todayISO(), h})); } catch(e) {} }
const typeDef = t => TYPE_DEFAULTS[t.type] || TYPE_DEFAULTS.Other;
const hasWeight = t => isNum(t.weight) && Number(t.weight) > 0;
// A weight the school-site sync worked out from points because the site showed none (not the course's real weighting)
const weightGuessed = t => hasWeight(t) && ["bs", "cv", "bb", "md", "sg", "gc"].some(f => t[f] && t[f].last && t[f].last.wPts && Number(t[f].last.weight) === Number(t.weight));
const WEIGHT_GUESS_TIP = "Your school site didn't show a weight for this, so Studyboard split the course by points. Check your syllabus and type in the real weight.";
// The note above a list of marks when some weights are estimates
const weightGuessNote = list => { const n = list.filter(weightGuessed).length; return n ? `<div class="w-est-note" role="note"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l9.5 17h-19z"/><path d="M12 10v4M12 17.5v.5"/></svg><span><b>${n === 1 ? "1 weight is an estimate" : n + " weights are estimates"}.</b> Your school site didn't show ${n === 1 ? "a weight for it" : "weights for them"}, so Studyboard split the course by points. Numbers in red may be wrong: check your syllabus and tap an item to type in the real weight.</span></div>` : ""; };
// Big written work that's worth starting early: an essay, paper, report or project (by type or title), not problem sets or readings
const BIG_WORK = t => t && (t.type === "Project" || /\b(essay|paper|report|project|thesis|dissertation|portfolio|proposal|research|presentation|capstone|business plan|case study|lit(erature)? review)\b/i.test(t.title || ""));
// An Exam Prep session (prepFor) whose exam is done, has passed or was deleted: there's nothing left to prepare for, so Today's Plan
// leaves it out (Exam Prep's Wrap Up tidies the sessions away). The exam's own day still counts: a session can be done that morning.
// The exam an Exam Prep session is for (null for anything else)
const prepExam = t => { const ex = t && t.prepFor ? state.tasks[t.prepFor] : null; return ex && !ex.prepFor && ex.due ? ex : null; };
const prepOver = (t, today) => { if (!t || !t.prepFor) return false; const ex = state.tasks[t.prepFor]; return !ex || ex.status === "done" || (!!ex.due && ex.due < (today || todayISO())); };
// An exam's study entry ranks by the exam's weight (rankW), but never shows it as its own: see shownWeight
// A share set by category in Grade Settings ("Quizzes 20%" shared by every quiz): the grades page's own number (SBGRADES.catShare,
// 90-grades.js), so Today's Plan ranks and labels category-weighted work as the Grades page counts it. null when the course has none.
const catW = t => { if (!t || t.prepFor || t.xs || !t.courseId) return null; try { const v = window.SBGRADES && SBGRADES.catShare ? SBGRADES.catShare(t) : null; return isNum(v) && v > 0 ? Number(v) : null; } catch (e) { return null; } };
const weightOf = t => t.xs && isNum(t.rankW) ? Number(t.rankW) : catW(t) != null ? catW(t) : hasWeight(t) && !(weightGuessed(t) && PTS_W[t.id]) ? Number(t.weight) : t.prepFor && state.tasks[t.prepFor] ? Math.max(typeDef(t).w, weightOf(state.tasks[t.prepFor]) * 0.5) : (PTS_W[t.id] || typeDef(t).w);
// The weight to tell the student: one typed in, from the syllabus or the school site, or split from the site's points (est).
// Never the type defaults above, which only help rank work. A study session says its exam's weight. {w, est, pts} or null.
function shownWeight(t){
  if (!t) return null;
  const ex = t.xs ? state.tasks[t.xs.id] : t.prepFor ? state.tasks[t.prepFor] : null;
  if (t.xs || t.prepFor) return ex && ex !== t && !ex.prepFor ? shownWeight(ex) : null;
  const cw = catW(t); if (cw != null) { const cp = window.SBGRADES && SBGRADES.catPlan ? SBGRADES.catPlan(t) : null; return {w: cw, est: !!(cp && cp.est), cat: true}; }
  if (hasWeight(t)) return weightGuessed(t) && PTS_W[t.id] ? {w: PTS_W[t.id], est: true} : {w: Number(t.weight), est: weightGuessed(t)};
  return PTS_W[t.id] ? {w: PTS_W[t.id], est: true, pts: true} : null;
}
// The same for the AI: "worth 20% of grade", "about 33% of grade (estimated from points, not from the school)", or ""
const weightForAi = t => { const s = shownWeight(t); return !s ? "" : `${s.est ? "about " : "worth "}${Math.round(s.w * 10) / 10}% of grade${s.est ? " (estimated from points, not from the school)" : ""}${t.xs || t.prepFor ? " (the exam's weight)" : ""}`; };

/* What the planner knows beyond the task itself (1.11) - School sync */
const lmsOf = t => (t && (t.bs || t.cv || t.bb || t.md || t.sg || t.gc)) || null;
// A school-site bonus item: it counts only toward the course's bonus, never as weighted work or by its points (95-lms.js)
const bonusItem = t => !!(lmsOf(t) && lmsOf(t).bonus);
// Difficulty: yours when you've set Easy or Hard
const diffOf = t => t.difficulty && t.difficulty !== "med" ? t.difficulty : autoPlanOn() && t.aiDiff && autoFresh(t.aiDiff, 14) ? t.aiDiff.level : (t.difficulty || "med");
// Late policy: yours if you set one, otherwise what the platform's submission window says
function lateOf(t){
  if (t.late && t.late !== "unknown") return t.late;
  const u = lateUntilOf(t); if (!u || !t.due) return "unknown";
  return u > t.due + " " + (t.time || "23:59") ? "penalty" : "none";
}
function lateUntilOf(t){ if (t.late && t.late !== "unknown") return ""; const L = lmsOf(t); return (L && typeof L.lateUntil === "string" && L.lateUntil) || ""; }
const nowStamp = () => { const d = new Date(); return todayISO() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes()); };
// Grade weight from points when a course's gradebook isn't weighted
let PTS_W = {};
function pointsWeights(){
  const by = {}, out = {};
  // weights that were themselves worked out from points (estimated) don't count as the course having weights: those were split over
  // the school site's Grades page alone, so the course is shared out by all the points known here instead (as on Grades, 90-grades.js)
  allTasks().forEach(t => { if (!t.courseId || t.prepFor || bonusItem(t)) return; const b = by[t.courseId] || (by[t.courseId] = {weighted: 0, guessed: 0, items: []}); if (hasWeight(t)) { if (weightGuessed(t)) b.guessed++; else b.weighted++; }
    const L = lmsOf(t), m = t.mark, o = L && Number(L.outOf) > 0 ? Number(L.outOf) : m && ["bs", "cv", "bb", "md", "sg", "gc"].includes(m.src) && Number(m.outOf) > 0 ? Number(m.outOf) : 0; if (o > 0) b.items.push([t.id, o]); });
  Object.values(by).forEach(b => { if (b.weighted || (b.items.length < 3 && !b.guessed)) return; const sum = b.items.reduce((s, x) => s + x[1], 0); if (sum > 0) b.items.forEach(([id, o]) => { out[id] = Math.max(0.5, Math.min(60, o / sum * 100)); }); });
  return out;
}
// Hours already taken up each day by classes, labs, placements, work shifts and events
const CLINICAL_RX = /clinical|practicum|placement|internship|co-?op|field ?work|preceptor|\bshift\b|practice (day|experience)|hospital|sim(ulation)? lab|site visit/i;
let BUSY_CACHE = {k: "", m: {}, what: {}};
function busyDays(from, to){
  const k = from + "|" + to + "|" + (state.updated || 0);
  if (BUSY_CACHE.k === k) return BUSY_CACHE;
  const m = {}, what = {}, mins = x => { const [h, mm] = String(x || "0:0").split(":").map(Number); return (h || 0) * 60 + (mm || 0); };
  try {
    schOccurrences(from, to).forEach(o => {
      if (o.skipped || (o.type === "meet" && o.m && o.m.kind === "Office Hours") || (o.type === "avail" && o.avail.kind === "protected")) return;
      const label = (o.label || "") + " " + (o.title || "");
      let h = 0;
      if (o.allDay || !o.start) { if (CLINICAL_RX.test(label) || o.type === "avail") h = 8; }
      else h = Math.max(0, (mins(o.end || o.start) - mins(o.start)) / 60);
      if (!h) return;
      m[o.date] = (m[o.date] || 0) + Math.min(h, 12);
      if (CLINICAL_RX.test(label) || h >= 4) (what[o.date] = what[o.date] || []).push(o.label || o.title);
    });
  } catch(e) {}
  BUSY_CACHE = {k, m, what};
  return BUSY_CACHE;
}
// A typical class day leaves your usual study time; a long day
const busyFactor = h => Math.max(0.3, Math.min(1, 1 - Math.max(0, h - 3) / 8));
const courseRisk = cid => { try { const g = window.__sbGrades && cid && courseOf(cid) ? window.__sbGrades.courseGrade(cid) : null; return g || null; } catch(e) { return null; } };
// Instructions that mention an earlier step with its own deadline
const EARLY_STEP_RX = /\b(draft|outline|proposal|pre-?lab|pre-?quiz|pre-?class|sign[- ]?up|peer[- ]review|topic approval|check-?in|reading quiz)\b[^.\n]{0,70}\b(due|by|before|submit|posted|complete)\b/i;
// Study an exam needs next to a midterm of the same weight: a quiz far less, a unit test less, a cumulative final more
function examScale(t){
  if (t.type === "Quiz") return 0.62;
  // a take-home exam is the work itself, written once, like an essay of its weight: not the study a sit-down final needs
  let home = false; try { home = t.remote === "yes" || (typeof remoteOf === "function" && remoteOf(t).v === "yes"); } catch (e) { home = t.remote === "yes"; }
  if (home) return 0.8;
  const n = String(t.title || "");
  if (/\b(final|cumulative|comprehensive)\b/i.test(n)) return 1.35;
  if (/\b(unit|chapter|ch\.?|module|section|lesson)\s*\d*[a-z]?\s*(test|exam|assessment)\b|\btest\s*\d+\b/i.test(n)) return 0.75;
  return 1;
}
// Total hours the task takes
function effortOf(t){
  const d = typeDef(t), dm = DIFF_M[diffOf(t)] || 1;
  if (MILESTONE(t.type)) return d.h * dm * Math.min(2, Math.sqrt(weightOf(t) / d.w)) * examScale(t);
  if (isNum(t.hours) && Number(t.hours) > 0) return Number(t.hours) * (t.prepFor ? 1 : accOf() ? accOf().ratioFor(t) : learned().ratio);
  // a reading with pages: the pages at the course's reading pace (localEstimate), before any AI guess
  return autoPlanOn() && t.aiHours && t.aiHours.h > 0 && !(Number(t.pages) >= 1) ? t.aiHours.h : localEstimate(t).hours;
}
// A big assignment that has been split into milestones
const bdHasKids = t => !!(t && t.breakdownParent) && allTasks().some(k => k.breakdownOf === t.id);
// Your check-in answer ("how much is left?"), while nothing it was based on has changed since
function saidOf(t){
  const c = t && t.left; if (!c || !(Number(c.h) >= 0) || !(Number(c.fm) >= 0)) return null;
  const done = (t.checklist || []).filter(i => i.done).length, fm = Number(t.focusMin) || 0;
  if (c.ck !== done || (Number(c.pct) || 0) !== (Number(t.pct) || 0) || Number(c.fm) > fm + 0.5 || Date.now() - (Number(c.at) || 0) > 45 * 864e5) return null;
  return {h: Number(c.h), at: Number(c.fm) / 60};
}
// Work left on a task, as a range: {h, lo, hi, how, E}. how: est (the estimate), pace (your pace on it), over (past the plan),
// said (your check-in), ai (Automatic AI's reading)
function leftInfo(t){
  const e = effortOf(t);
  if (t.status === "done") return {h: 0, lo: 0, hi: 0, how: "done", E: e};
  const A = accOf(), sp = A && A.spreadFor ? A.spreadFor(t) : {lo: 0.8, hi: 1.35};
  const M = A ? A.ACC : null, p = progress(t).frac, fm = (Number(t.focusMin) || 0) / 60, said = saidOf(t);
  const r = M ? M.left({E: e, h: fm, p, said, lo: sp.lo, hi: sp.hi}) : {h: p === 0 && fm > 0 ? Math.max(e * 0.15, e - fm) : e * (1 - p), lo: 0, hi: 0, how: "est"};
  if (!M) { r.lo = r.h * 0.8; r.hi = r.h * 1.35; }
  // Planned blocks that went by unanswered may have been worked on without being tracked (93-ledger.js): the low end of the
  // range allows for it. The middle, which is what gets planned, doesn't move on a guess.
  if (window.SBLEDGER && r.h > 0) { const u = SBLEDGER.unseen(t); if (u > 0) r.lo = Math.max(r.h * 0.25, Math.min(r.lo, r.h) - u); }
  // Automatic AI's reading of what's left, kept inside a sensible band (your own check-in answer comes first)
  if (!said && autoPlanOn() && t.aiLeft && t.aiLeft.sig === leftSig(t)) {
    const h = Math.max(r.lo * 0.6, Math.min(t.aiLeft.h, Math.max(e * 1.5, r.hi * 1.2))), k = r.h > 0 ? h / r.h : 1;
    return {h, lo: r.h > 0 ? r.lo * k : h * 0.8, hi: r.h > 0 ? r.hi * k : h * 1.35, how: "ai", E: e};
  }
  return Object.assign(r, {E: e});
}
function remainingOf(t){
  if (t.status === "done") return 0;
  if (bdHasKids(t)) return 0.25;
  if (MILESTONE(t.type) && planSessions(t.id).length) return 0;
  if (MILESTONE(t.type)) {
    const e = effortOf(t), left = e * (1 - progress(t).frac);
    // A take-home exam or quiz is worked on like an assignment, so the focus time logged on it comes off what's left
    // (an in-person one's study time counts through its "Study for" entry instead)
    const fm = (Number(t.focusMin) || 0) / 60;
    return fm > 0 && canDoNow(t) ? Math.max(Math.min(left, Math.max(0.25, e * 0.1)), left - fm) : left;
  }
  return leftInfo(t).h;
}
// What Today's Plan sets aside: the middle of the range, and toward the long end within 3 days of the due date
function planLeft(t, dl){
  const R = remainingOf(t);
  if (!(R > 0) || MILESTONE(t.type) || t.xs || t.prepFor || bdHasKids(t) || !(dl <= 3)) return R;
  // only when the range comes from your own finished tasks (a typical spread is a guess, not a reason to plan long)
  const A = accOf(), sp = A && A.spreadFor ? A.spreadFor(t) : null;
  if (!sp || !(sp.n > 0)) return R;
  const L = leftInfo(t);
  return R + Math.max(0, L.hi - L.h) * 0.5;
}
// "2h to 3h" (rounded to 15 minutes; "about 2h" only when both ends round to the same time)
const q15 = x => Math.max(0.25, Math.round(x * 4) / 4);
const rangeText = (lo, hi, mid) => q15(hi) > q15(lo) ? `${fmtHM(q15(lo))} to ${fmtHM(q15(hi))}` : `about ${fmtHM(q15(mid))}`;
function leftRange(t){ const L = leftInfo(t); return rangeText(L.lo, L.hi, L.h); }
// The whole task as a range that agrees with what's left: the time already focused plus the range left (before any focus
// time, the estimate's own range). Typed hours are a starting point: your pace on tasks you size yourself adjusts them.
function totalRange(t){
  const L = leftInfo(t), fm = (Number(t.focusMin) || 0) / 60;
  if (fm > 0) return {lo: fm + L.lo, hi: fm + L.hi, h: fm + L.h, text: rangeText(fm + L.lo, fm + L.hi, fm + L.h)};
  const A = accOf(), sp = A && A.spreadFor ? A.spreadFor(t) : {lo: 0.8, hi: 1.35}, E = L.E;
  return {lo: E * sp.lo, hi: E * sp.hi, h: E, text: rangeText(E * sp.lo, E * sp.hi, E)};
}
// Share of the due day you can still use
// (none before a deadline before 3 PM when you usually work in the evening (your busiest hours start at 3 PM or later): your
// time that day comes after it. Sofia's 1% prelab quiz due at noon lost the evening before to an essay already late at 5% a
// day, on the strength of a morning she never works in)
let EVE_WORKER = false;
function dueDayFrac(t){
  if (MILESTONE(t.type)) return 0.25;
  if (!t.time) return 0.75;
  return t.time < "12:00" ? 0 : t.time < "15:00" && EVE_WORKER ? 0 : t.time < "18:00" ? 0.4 : 0.75;
}
// Study hours available from now until the task is due. On the due day itself only the time before the due time counts
// (free time from your availability when there is some, else the clock).
function capacityUntil(t, today, dh, th, cum, day, now, freeBefore){
  const dl = dayDiff(today, t.due);
  if (dl < 0) return 0;
  if (dl === 0) {
    let c = th * (MILESTONE(t.type) ? 0.25 : 1);
    if (t.time && now) { const dm = dueDate(t).getTime(), left = Math.max(0, (dm - now.getTime()) / 36e5); c = Math.min(c, freeBefore ? Math.min(left, freeBefore(dm)) : left); }
    return c;
  }
  if (cum && dl < cum.length) return cum[dl] + day[dl] * dueDayFrac(t);
  return th + dh * (dl - 1) + dh * dueDayFrac(t);
}
// Late work: your penalty per day (a share of the item), else what late penalties in the course's marks have cost (Grades), else a typical 10%
const LATE_PEN_DEF = 0.1;
const hasLatePen = t => isNum(t.latePen) && Number(t.latePen) > 0;
const latePenOf = t => hasLatePen(t) ? Math.min(1, Number(t.latePen) / 100) : (window.SBGRADES && SBGRADES.latePenFor && SBGRADES.latePenFor(t.courseId)) || LATE_PEN_DEF;
// "YYYY-MM-DD HH:MM" as a time
const stampMs = s => { const d = parse(String(s).slice(0, 10)), [h, m] = (String(s).slice(11) || "23:59").split(":").map(Number); d.setHours(h || 0, m || 0, 0, 0); return d.getTime(); };
// Most marks you can keep from a set of tasks with the hours you have (each task done in full or not at all).
// items: [{h, v, g?}], cap in hours; returns the indexes kept. Items sharing a group g are sizes of the same piece of
// work, so at most one of them is kept.
function keepMost(items, cap){
  const U = 4, C = Math.max(0, Math.floor(cap * U + 1e-9)), w = items.map(x => Math.max(1, Math.ceil(x.h * U - 1e-9)));
  if (!items.length) return new Set();
  const groups = [], byG = {};
  items.forEach((x, i) => { if (x.g == null) groups.push([i]); else (byG[x.g] || (byG[x.g] = groups[groups.push([]) - 1])).push(i); });
  if (groups.reduce((s, g) => s + Math.max(...g.map(i => w[i])), 0) <= C) return new Set(groups.map(g => g.reduce((a, i) => w[i] > w[a] || (w[i] === w[a] && items[i].v > items[a].v) ? i : a)));
  let best = new Float64Array(C + 1);
  const take = groups.map(() => new Int32Array(C + 1).fill(-1));
  groups.forEach((g, k) => {
    const next = Float64Array.from(best);
    g.forEach(i => { for (let c = C; c >= w[i]; c--) { const v = best[c - w[i]] + items[i].v; if (v > next[c] + 1e-9) { next[c] = v; take[k][c] = i; } } });
    best = next;
  });
  const keep = new Set(); let c = C;
  for (let k = groups.length - 1; k >= 0; k--) { const i = take[k][c]; if (i >= 0) { keep.add(i); c -= w[i]; } }
  return keep;
}
/* In-person exams and quizzes: their study time is a plan entry of its own, "Study for <exam>" (id "study:<exam id>").
   Study starts one to two weeks before an exam (half that for a quiz): sooner when the course is near or below its pass
   mark, and sooner the less ready you are (measured from flashcards and quizzes first, how ready you feel second; see
   examReadiness). An exam with its own prep plan already has study sessions. */
const XS_ID = "study:";
// "your results put you at 40% ready", or "you rate yourself 40% ready" when there is nothing measured yet
const readyWords = (from, p) => `${from === "results" ? "your flashcards and quizzes put you at" : from === "both" ? "you're about" : from === "feel" ? "you rate yourself" : "you're about"} ${Math.round(p * 100)}% ready`;
function examLead(ex){
  const p = progress(ex).frac, xr = examReadiness(ex), gr = courseRisk(ex.courseId), risk = gr && gr.risk;
  // (what readiness takes off the study, hedged by how much evidence there is; p is what's shown)
  const cut = ex.status === "done" ? 1 : xr ? xr.plan : 0;
  const byCourse = risk === "risk" || risk === "out" ? 4 : risk === "watch" ? 2 : 0, byPrep = cut < 0.25 ? 3 : cut < 0.5 ? 2 : cut < 0.75 ? 1 : 0;
  const quiz = ex.type === "Quiz", days = quiz ? Math.max(3, Math.ceil((7 + byCourse + byPrep) / 2)) : 7 + byCourse + byPrep;
  return {days, risk: byCourse ? risk : "", p, cut, quiz, from: xr ? xr.from : "none", at: ex.status === "done" || !xr ? 0 : xr.at || 0};
}
function examStudyTasks(today){
  const out = [];
  tasksArr().forEach(ex => {
    if (!MILESTONE(ex.type) || ex.status === "done" || !ex.due || ex.prepFor || canDoNow(ex) || dayDiff(today, ex.due) < 1 || planSessions(ex.id).length) return;
    const L = examLead(ex), eff = effortOf(ex) * (L.risk === "risk" || L.risk === "out" ? 1.2 : L.risk === "watch" ? 1.1 : 1), fm = (Number(ex.focusMin) || 0) / 60;
    // (Study logged counts toward it: with nothing else to go on, each hour logged is an hour less to plan. Readiness evidence (a
    // quiz, flashcards, how ready you feel) is a reading of what was known when it was taken: it moves what the study logged by
    // then would predict toward what it shows, as far as it can be trusted (readyForPlan), and study logged after it comes off on
    // top. When the evidence has no date, it is taken as read now. Readiness clearly below a typical start adds to the study)
    const xr = examReadiness(ex), logged = Math.min(1, fm / Math.max(eff, 0.25));
    const after = L.at > 0 ? Math.min(fm, workEntries(ex).filter(e => e.at > L.at).reduce((s, e) => s + e.min, 0) / 60) : 0;
    const cut = xr && xr.rp ? readyForPlan(xr.rp, Math.min(1, (fm - after) / Math.max(eff, 0.25))) : logged;
    const h = eff * (1 - cut) - after;
    L.cut = cut;
    if (!(h >= 0.25)) return;
    out.push({id: XS_ID + ex.id, title: "Study for " + ex.title, type: "Study", courseId: ex.courseId || "", due: ex.due, time: ex.time || "", start: addDays(ex.due, -L.days),
      status: "todo", priority: ex.priority || "med", hours: Math.round(h * 4) / 4, rankW: weightOf(ex), difficulty: ex.difficulty || "med", late: "unknown", notes: "",
      checklist: [], dependsOn: [], history: ex.history || [], focusMin: 0, pct: 0, prepFor: ex.id, xs: {id: ex.id, lead: L, eff, logged}});
  });
  return out;
}
// The real task behind a plan entry (an exam's study entry stands for the exam)
const planTaskId = t => t && t.xs ? t.xs.id : t ? t.id : "";
// A step with no due date that a dated task waits on is due early enough to leave time for the task after it
function prereqDue(open, today, dh){
  const have = {}; open.forEach(t => { have[t.id] = t; });
  for (let pass = 0, grew = true; grew && pass < 6; pass++) {
    grew = false;
    open.slice().sort((a, b) => dueDate(a) - dueDate(b)).forEach(t => (t.dependsOn || []).forEach(id => {
      const p = state.tasks[id];
      if (!p || p.status === "done" || p.due) return;
      let due = addDays(t.due, -Math.max(1, Math.ceil(remainingOf(t) / Math.max(0.5, dh))));
      if (due < today) due = today;
      const cur = have[id];
      if (cur && cur.due <= due) return;
      if (cur) { cur.due = due; cur.dueFor = t.id; grew = true; return; }
      const c = Object.assign({}, p, {due, time: "", dueFor: t.id});
      have[id] = c; open.push(c); grew = true;
    }));
  }
}
const fmtHM = h => { const m = Math.round(h * 60 / 15) * 15; const hh = Math.floor(m / 60), mm = m % 60; return hh && mm ? `${hh}h ${mm}m` : hh ? `${hh}h` : `${mm}m`; };
const fmtMins = n => { const m = Math.max(0, Math.round(Number(n) || 0)), hh = Math.floor(m / 60), mm = m % 60; return hh && mm ? `${hh}h ${mm}m` : hh ? `${hh}h` : `${mm}m`; };
// Deadline guard
function deadlineGuard(list, get, key){
  const near = list.filter(it => { const x = get(it); return x.dl >= 0 && x.dl <= 7 && !x.dead && (x.R > 0 || MILESTONE(x.t.type)); });
  if (!near.length) return;
  list.forEach(it => {
    const x = get(it);
    if (x.dl < 0 || (x.own || 0) >= 0.75) return;
    let cap = Infinity;
    near.forEach(n => { const y = get(n); if (n !== it && x.dl >= y.dl + 10) cap = Math.min(cap, n[key]); });
    if (cap < Infinity && it[key] >= cap) { it[key] = cap * 0.97; x.guarded = true; }
  });
}
let FOCUS = null;
// Splits today's study time over the ranked tasks
function splitToday(ranked, th, own){
  let left = Math.max(0, th); left = own ? Math.round(left * 4) / 4 : Math.floor(left * 4 + 1e-9) / 4;
  const q = h => Math.floor(h * 4 + 1e-9) / 4, BLOCK = 0.5, maxN = Math.max(1, Math.min(4, Math.round(left)));
  const urgent = x => x.dl <= 1 || (x.own || 0) >= 0.75 || (x.behind || 0) >= 0.5;
  // capToday: the most a task may have today (the day before an exam, studying for it is light review only)
  const give = (x, a) => { if (x.capToday != null) a = Math.min(a, x.capToday - x.alloc); a = q(Math.min(a, left)); if (a <= 0) return 0; x.alloc += a; left -= a; return a; };
  ranked.forEach(x => { x.moved = 0; x.alloc = 0; x.far = false; });
  // Work due well after the nearest deadline waits until the nearer work has its time, unless it's big enough to need steady time now
  const d0 = ranked.reduce((m, x) => x.need > 0 && x.dl >= 0 && !x.dead ? Math.min(m, x.dl) : m, Infinity);
  // needs early attention: a large share of the time left before it's due, a tight run of deadlines up to it, or simply a lot of work
  const ahead = x => (x.own || 0) >= 0.3 || (x.rho || 0) >= 0.6 || (x.R || 0) >= 6;
  ranked.forEach(x => { x.ahead = false; if (d0 < Infinity && x.dl > d0 + Math.max(5, d0) && !urgent(x)) { if (ahead(x)) x.ahead = true; else x.far = true; } });
  const picked = [];
  ranked.forEach(x => {
    if (!(x.need > 0) || left < 0.25 || x.far) return;
    const u = urgent(x);
    if (!u && picked.length >= maxN) return;
    const block = u ? x.need : Math.min(x.R || x.need, Math.max(x.need, BLOCK));
    if (!u && left + 1e-9 < Math.min(block, BLOCK)) return;
    if (give(x, block)) picked.push(x);
  });
  picked.forEach(x => { if (left >= 0.25 && x.R > x.alloc + 0.125) give(x, Math.round((x.R - x.alloc) * 4) / 4); });
  ranked.forEach(x => {
    if (left < BLOCK || picked.includes(x) || !(x.need > 0)) return;
    if (give(x, Math.min(x.R || x.need, Math.max(x.need, BLOCK)))) picked.push(x);
  });
  // time still left once the nearer work is covered: work ahead on what was held back
  picked.forEach(x => { if (x.far && left >= 0.25 && x.R > x.alloc + 0.125) give(x, Math.round((x.R - x.alloc) * 4) / 4); });
  return left;
}
/* Focus time on group project tasks. The group's server keeps no time spent, and its rows are rebuilt from the server, so
   your minutes on each one live in your own synced settings (gtWork: {rowId: {m, d: {date: minutes}, at}}). They count in
   Today's Plan like focus time on your own tasks: less work left, and "enough for today" once today's time is done. */
const isGt = id => /^gt:/.test(String(id || ""));
const gtWork = () => (state.settings && state.settings.gtWork && typeof state.settings.gtWork === "object" ? state.settings.gtWork : {});
function gtAddWork(id, min){
  const rid = String(id || "").replace(/^gt:/, ""), m = Math.round(Number(min) || 0); if (!rid || !(m > 0)) return false;
  const all = Object.assign({}, gtWork()), w = Object.assign({m: 0, d: {}}, all[rid]), day = todayISO();
  w.m = (Number(w.m) || 0) + m; w.d = Object.assign({}, w.d, {[day]: (Number(w.d[day]) || 0) + m}); w.at = Date.now();
  Object.keys(w.d).sort().slice(0, -60).forEach(k => delete w.d[k]);
  all[rid] = w;
  Object.keys(all).sort((a, b) => (all[b].at || 0) - (all[a].at || 0)).slice(300).forEach(k => delete all[k]);
  state.settings = Object.assign({}, state.settings, {gtWork: all}); saveSettings();
  return true;
}
// Group project tasks assigned to me, as plan entries
function groupPlanTasks(){
  let rows = []; try { rows = groupBoardRows(""); } catch (e) { return []; }
  return rows.filter(r => r && r.status !== "done" && /^\d{4}-\d{2}-\d{2}$/.test(r.due || "")).map(r => {
    const c = r.courseCode ? coursesArr().find(x => (x.code || "").replace(/\s+/g, "").toLowerCase() === String(r.courseCode).replace(/\s+/g, "").toLowerCase()) : null;
    return {id: "gt:" + r.id, title: r.title, due: r.due, time: "", type: "Assignment", status: r.status === "doing" ? "doing" : "todo", priority: r.priority || "med", courseId: c ? c.id : "", hours: Number(r.hours) > 0 ? Number(r.hours) : 1, notes: r.notes || "", checklist: [], taskIds: [],
      ...(w => w ? {focusMin: Number(w.m) || 0, workLog: Object.entries(w.d || {}).map(([day, m]) => ({id: "gt" + day, d: day, m: Number(m) || 0, k: "focus", at: 0}))} : {})(gtWork()[r.id]), gt: {color: groupRowColor(r), gid: r.gid, listId: r.listId, id: r.id, name: r.groupName || r.listTitle || "Group project"}};
  });
}
const gtOpenAttrs = t => t.gt ? `data-act="grp-pt-open" data-g="${esc(t.gt.gid)}" data-l="${esc(t.gt.listId)}" data-id="${esc(t.gt.id)}"` : `data-act="edit-task" data-id="${esc(planTaskId(t))}"`;
// What a focus button starts: the task itself, or study time for the exam a study entry stands for (none for group tasks)
const focusAttrs = t => t.gt ? `data-id="${esc(t.id)}"` : t.xs ? `data-id="${esc(t.xs.id)}" data-study="1"` : `data-id="${esc(t.id)}"`;
const LIGHT_EVE = 0.5;
/* The day before an exam you're not ready for, studying tonight is worth more than a 30-minute review: up to EVE_CRAM hours.
   Ready means EVE_READY of the study done (or measured readiness that high). STUDY_GAIN: the share of an exam's marks that
   study can still move, for weighing tonight's study against work due now. */
const EVE_WINDOW = 3, EVE_CRAM = 2.5, EVE_READY = 0.6, STUDY_GAIN = 0.6, EVE_RIVAL_W = 5;
// Big graded work short of time competes for tonight up to two weeks out (a 30% project 15 hours short 8 days before it's due
// can't sit out an evening that goes to a test's study)
const BIG_SHORT_DAYS = 14;
// What a share of an exam's study is worth: diminishing returns, so the last hours add less than the first (r: share done, 0..1)
const studyCurve = r => Math.pow(Math.max(0, Math.min(1, r)), 0.6);
// how long tonight's study can run: the full EVE_CRAM for a test worth 10% or more, less for a smaller one (a 5% quiz gets
// 1h 15m), so a small quiz doesn't take the evening from bigger work and tests later in the week
const cramOf = x => Math.max(0.5, Math.floor(Math.min(EVE_CRAM, EVE_CRAM * (Number(x.W) || 0) / 10) * 4 + 1e-9) / 4);
// (ready: what readiness counts as done, or the study planned for it already logged: the night before, hours put in beat a
// cram even when a quiz says there's more to learn)
const eveReady = x => { const s = x && x.t && x.t.xs; if (!s) return 1; const e = Number(s.eff) || 0; return Math.max((s.lead && (s.lead.cut != null ? s.lead.cut : s.lead.p)) || 0, Number(s.logged) || 0, e > 0 ? 1 - x.R / e : 0); };
/* Today's Plan is worked out once per change. Any save, any request to redraw, a new minute or a different copy of your data
   (another tab's, the app tour's example) works it out again; in between, everything that reads the plan (the redraw right
   after a tick, the widget feed, Do This Next) gets the same one instead of planning the whole term again. */
let FOCUS_REV = 0, FOCUS_FOR = null;
const focusStale = () => { FOCUS_REV++; memoClear(); };
function computeFocus(){
  const rev = FOCUS_REV, st = state, min = Math.floor(Date.now() / 6e4), k = FOCUS_FOR;
  if (FOCUS && k && k.F === FOCUS && k.rev === rev && k.st === st && k.min === min) return FOCUS;
  const F = memoDuring(() => computeFocusNow());
  FOCUS_FOR = {F, rev, st, min};
  return F;
}
// The plan as it would be with one task changed: what leads, what gets time today and how much. A check-in is only asked when its
// answer would change this (93-ledger.js). Nothing is saved, and the plan in use is put back. No arguments: the plan as it is.
function planIf(id, after){
  const keepF = FOCUS, keepFor = FOCUS_FOR, real = id ? state.tasks[id] : null;
  let top = null; try { top = localStorage.getItem(TOP_LS); } catch (e) {}
  try {
    if (id) { state.tasks[id] = after; memoClear(); }
    const F = id ? memoDuring(() => computeFocusNow()) : computeFocus(), alloc = {};
    F.ranked.forEach(x => { if (x.alloc > 0) alloc[x.t.id] = x.alloc; });
    return {lead: nuLead(F), today: Object.keys(alloc).sort().join("|"), moved: F.ranked.some(x => x.moved > 0.05), alloc};
  } finally {
    if (id) { state.tasks[id] = real; memoClear(); FOCUS = keepF; FOCUS_FOR = keepFor; try { if (top == null) localStorage.removeItem(TOP_LS); else localStorage.setItem(TOP_LS, top); } catch (e) {} }
  }
}
// Do This Next shouldn't flip between two close calls from one day to the next: that reads as the app changing its mind, and work
// started yesterday gets left half done. Yesterday's top pick, still open with work left, stays on top today unless the new one
// scores 15% more or is due by tomorrow (or yesterday's is now due-now work's to lose: it never jumps ahead of anything in the
// due-now tier). Kept per device (studyboard:topPick: today's date, today's pick and yesterday's).
const TOP_LS = "studyboard:topPick";
function keepTop(ranked, today){
  if (!ranked.length) return;
  let rec = null; try { rec = JSON.parse(localStorage.getItem(TOP_LS) || "null"); } catch (e) { rec = null; }
  const y = rec && rec.d === today ? rec.y : rec && rec.d && rec.d >= addDays(today, -2) ? rec.id : "";
  const top = ranked[0];
  if (y && top.t.id !== y && !top.tier && !(top.t.due && top.t.due <= addDays(today, 1))) {
    const i = ranked.findIndex(x => x.t.id === y), p = ranked[i];
    if (p && !p.dead && p.R > 0 && p.t.status !== "done" && !p.drop && p.score >= top.score * 0.85) { ranked.splice(i, 1); ranked.unshift(p); p.kept = true; }
  }
  if (!rec || rec.d !== today || rec.id !== ranked[0].t.id) try { localStorage.setItem(TOP_LS, JSON.stringify({d: today, id: ranked[0].t.id, y: y || ""})); } catch (e) {}
}
function computeFocusNow(){
  const today = todayISO(), dh0 = dailyHours(), thSet = todayHours(), now = new Date();
  const dh = dh0 * (accOf() ? accOf().capScale() : 1);
  try { const pk = accOf() && accOf().peak ? accOf().peak(now.getTime()) : null; EVE_WORKER = !!(pk && pk.start >= 15); } catch (e) { EVE_WORKER = false; }
  let doneToday = 0; try { if (typeof SBSTATS !== "undefined") doneToday = SBSTATS.focusMinutes(today, today) / 60; } catch(e) {}
  // flashcard reviews are study time too: half a minute a card, as on the Study Heatmap
  try { doneToday += (Number(fcDayMap(state.settings && state.settings.fcDays)[today]) || 0) * 0.5 / 60; } catch(e) {}
  // the time left in your study day (it may end after midnight); before the day starts, the whole coming day
  const sd = studyDay(now), leftH = (sd.night ? sd.end - sd.start : sd.left) / 60;
  const th0 = Math.max(0, Math.min(thSet - doneToday, leftH));
  let av = null; try { av = availToday(now); } catch(e) {}
  const th = dayIsOff(today) ? 0 : av && av.active ? Math.min(th0, av.res.total / 60) : th0;
  PTS_W = pointsWeights();
  // Past-due work from a course whose term is over isn't planned (or counted by Crunch): the term-over card says so instead
  let overF = null; try { overF = typeof SBCLS !== "undefined" && SBCLS && SBCLS.overOf ? SBCLS.overOf(today) : null; } catch(e) { overF = null; }
  const over = [];
  // a study session whose exam is done, past or deleted has nothing left to prepare for (prepOver): it isn't planned
  const open = tasksArr().filter(t => { if (t.status === "done" || !t.due || prepOver(t, today)) return false; if (overF && overF(t)) { over.push(t); return false; } return true; }).concat(groupPlanTasks(), examStudyTasks(today));
  prereqDue(open, today, dh);
  const info = {};
  const horizon = Math.min(90, Math.max(14, open.reduce((m, t) => Math.max(m, dayDiff(today, t.due)), 0) + 1));
  const B = busyDays(today, addDays(today, horizon));
  const day = [th], cum = [0];
  let AD = null; if (av && av.active) { try { AD = availDays(addDays(today, 1), addDays(today, horizon)); } catch(e) {} }
  for (let i = 1; i <= horizon; i++) { const d = addDays(today, i); day.push(dayIsOff(d) ? 0 : Math.min(dh * (accOf() ? accOf().wkScale(d) : 1) * busyFactor(B.m[d] || 0), AD && AD[d] != null ? AD[d] : Infinity)); }
  // Just after midnight, before a late end, day[0] is only the rest of the evening's study day: today's own hours are still to come
  const tailRes = sd.tail && av && av.active ? availFreeDay(today, null) : null;
  const tailDay = sd.tail && !dayIsOff(today) ? Math.min(dh * (accOf() ? accOf().wkScale(today) : 1) * busyFactor(B.m[today] || 0), tailRes ? tailRes.total / 60 : Infinity) : 0;
  for (let i = 1; i <= horizon; i++) cum.push(cum[i - 1] + day[i - 1] + (i === 1 ? tailDay : 0));
  const stamp = nowStamp(), nowMs = now.getTime(), nowMin = now.getHours() * 60 + now.getMinutes();
  // Free hours from now until a time later today, from today's free windows when there are some
  const freeBefore = sd.tail ? (tailRes ? ms => { const d = new Date(ms), e = d.getHours() * 60 + d.getMinutes(); return Math.min(th + tailDay, th + tailRes.windows.reduce((s, w) => s + Math.max(0, Math.min(w.e, e) - w.s), 0) / 60); } : null)
    : av && av.res && av.res.windows ? ms => { const d = new Date(ms), e = d.getHours() * 60 + d.getMinutes(); return Math.min(th, av.res.windows.reduce((s, w) => s + Math.max(0, Math.min(w.e, e) - Math.max(w.s, nowMin)), 0) / 60); } : null;
  // When each task really has to be in. Past its due time: when late work closes, or now when every late day costs marks.
  // Work that is past due with no late work accepted (or the late window closed) is closed: it gets no time.
  const when = t => {
    // A missed Exam Prep session costs no marks: it's still worth doing until the exam starts, so it waits like free late work
    // (never in "due now" with graded work, which it used to outrank with half the exam's weight) and closes when the exam does
    const ex = prepExam(t);
    if (ex && dueDate(t).getTime() <= nowMs) { const dueMs = dueDate(t).getTime(), exMs = dueDate(ex).getTime(); return {lu: "", lp: "free", dueMs, past: true, dead: exMs <= nowMs, eff: Math.max(nowMs, exMs)}; }
    const lu = lateUntilOf(t), lp = lateOf(t), dueMs = dueDate(t).getTime(), past = dueMs <= nowMs;
    const dead = past && (lp === "none" || !!(lu && lu < stamp));
    let eff = dueMs;
    if (past && !dead) eff = lp === "free" ? (lu ? stampMs(lu) : nowMs + 3 * 864e5) : lu ? Math.min(stampMs(lu), nowMs) : nowMs;
    return {lu, lp, dueMs, past, dead, eff};
  };
  const W0 = {}; open.forEach(t => { W0[t.id] = when(t); });
  const byDue = open.slice().sort((a, b) => W0[a.id].eff - W0[b.id].eff || W0[a.id].dueMs - W0[b.id].dueMs);
  // load counts everything due first; loadW leaves out exam study, for Exam Mode's choice between work and studying
  let load = 0, loadW = 0;
  byDue.forEach(t => {
    const w = W0[t.id], fx = MILESTONE(t.type) && !canDoNow(t);
    const R = fx ? 0 : planLeft(t, dayDiff(today, t.due));
    if (!w.dead) { load += R; if (!t.xs) loadW += R; }
    const freeLate = w.past && !w.dead && w.lp === "free";
    const A = w.past ? (freeLate ? Math.max(0, (w.eff - nowMs) / 864e5) * dh : 0) : capacityUntil(t, today, dh, th + tailDay, cum, day, now, freeBefore);
    const dl = dayDiff(today, t.due), edl = w.past && !w.dead ? Math.max(0, dayDiff(today, iso(new Date(w.eff)))) : Math.max(0, dl);
    info[t.id] = {t, R, L: load, A, rho: load / Math.max(A, 0.25), behind: Math.max(0, load - A), behindW: Math.max(0, loadW - A), rhoW: loadW / Math.max(A, 0.25), dl, edl, late: w.lp, lateUntil: w.lu, dead: w.dead, past: w.past, eff: w.eff, dueMs: w.dueMs, fixed: fx};
  });
  Object.values(info).forEach(x => {
    const t = x.t, W = weightOf(t), p = progress(t).frac, ms = MILESTONE(t.type), on = !x.past;
    const dd = Math.max(0, (x.eff - nowMs) / 864e5);
    x.dd = dd;
    const T = 1 / Math.pow(1 + dd / 2, 1.6);
    x.own = x.R > 0 ? x.R / Math.max(x.A, 0.25) : 0;
    const S = x.own >= 1 ? 1 : 0.6 * Math.pow(x.own, 2.5);
    let urg = 1 - (1 - T) * (1 - S);
    if (x.dead) urg = 0.12;
    else if (x.past && x.late !== "free") urg = 1.15 * (1 + latePenOf(t));
    const I = Math.max(0.6, Math.min(1.9, 0.6 + 0.35 * Math.log(1 + W / 3)));
    let score = urg * I;
    const m = [];
    const mul = (f, why) => { score *= f; if (why) m.push(why); };
    mul(PRIO_M[t.priority] || 1);
    if (on) mul(x.late === "none" ? 1.15 : x.late === "free" ? 0.85 : 1);
    if (x.own >= 1 && on) mul(1.15, "fit");
    x.early = !ms && x.dl >= 1 && EARLY_STEP_RX.test(t.notes || "");
    if (x.early) mul(1.06);
    const fullDay = [1, 2].map(i => addDays(today, i)).find(d => d <= t.due && (B.m[d] || 0) >= 7);
    if (fullDay && x.dl >= 1 && x.dl <= 4 && x.R > 0) { mul(1.12); x.fullDay = fullDay; }
    if (ms && x.dl >= 0 && x.dl <= 7) mul(1.1);
    if (t.status === "doing") mul(1.05);
    if (!ms && p >= 0.7) mul(1.08);
    if (!ms && x.R > 0 && x.R <= 0.5 && on && x.dl <= 2) { mul(1.08); x.quick = true; }
    if (diffOf(t) === "hard" && on && x.dl <= 5) mul(1.06);
    const hl = t.history || [];
    x.stale = !t.xs && t.status === "doing" && hl.length && Date.now() - hl[hl.length - 1].at > 5 * 864e5;
    if (x.stale && on && x.dl <= 14) mul(1.05);
    // Big written work (an essay, paper or project worth 15% or more, with 3 hours or more left) gets started early instead of crammed:
    // over its last 3 weeks it rises with the pace it needs (hours left over the days left before the day it's due), so it gets time
    // from the start, and Do This Next says why ("Start your 30% project: 11 hours left over 8 days")
    if (!ms && on && !t.xs && !t.prepFor && W >= 15 && x.R >= 3 && x.dl >= 2 && x.dl <= 21 && BIG_WORK(t)) {
      const pace = x.R / Math.max(1, x.dl - 1); mul(1 + Math.min(0.6, 0.25 + pace * 0.35)); x.bigStart = {W, R: x.R, days: x.dl, p};
    }
    if (accOf() && x.dl >= 1 && x.dl <= 6 && x.R > 0 && p === 0 && !(Number(t.focusMin) > 0)) { const nz = accOf().startNudge(t); if (nz > 1) { mul(nz); x.nudged = true; } }
    x.score = score * 100;
    x.W = W; x.p = p;
  });
  /* Due now: what is due later today, and late work that loses marks for every day it waits (or whose late window closes today).
     It all comes before anything due later. When it doesn't all fit in today's time, what is kept is what saves the most marks,
     and among what is kept, the earliest cut-off goes first. */
  const endToday = new Date(now); endToday.setHours(23, 59, 59, 999);
  // (an Exam Prep session dated today isn't due: it has no late penalty of its own, so it plans like other study)
  // (work due tomorrow morning on a day of classes, before there's any free time, is due tonight in all but name: a homework
  // due at 8:00 AM, or a 5% assignment due at 1:00 PM on a school day. It's in the contest for tonight with everything else
  // due now, so a test in three days doesn't quietly take its last evening.)
  const tmrw = addDays(today, 1), schoolDay = (B.m[tmrw] || 0) >= 3;
  const dueMorning = x => x.dl === 1 && schoolDay && !!x.t.time && x.t.time < "15:00" && !x.t.xs && !x.t.prepFor && !MILESTONE(x.t.type);
  const tier = Object.values(info).filter(x => x.R > 0 && !x.dead && !x.fixed && !(x.t.prepFor && !x.past) && (x.past ? x.late !== "free" || x.eff <= endToday.getTime() : x.dl === 0 || dueMorning(x)));
  tier.forEach(x => {
    const W = x.W, pen = latePenOf(x.t), daysLate = Math.max(1, Math.ceil((nowMs - x.dueMs) / 864e5));
    const closesToday = !!x.lateUntil && stampMs(x.lateUntil) <= endToday.getTime();
    x.tier = true;
    x.stake = !x.past ? (x.late === "none" ? W : x.late === "penalty" ? W * pen : x.late === "free" ? W * 0.05 : W * 0.5)
      : closesToday ? W * Math.max(0.1, 1 - (x.late === "free" ? 0 : pen * daysLate)) : W * pen * (x.late === "unknown" ? 0.5 : 1);
    // (overdue work whose late rule isn't known: as with work not yet due, half the marks are at stake, since it may not be taken)
    // The next moment it costs marks: its due time, the next late day, or when late work closes
    let cut = x.past ? x.dueMs + daysLate * 864e5 : x.dueMs;
    if (x.lateUntil) cut = Math.min(cut, stampMs(x.lateUntil));
    x.cut = cut; x.closesToday = closesToday;
  });
  /* What else loses marks unless it's done tonight weighs in too, on the same scale (marks lost by waiting a day), so a small
     late item can't take tonight from a test tomorrow you haven't studied for:
     - studying for an exam tomorrow you aren't ready for: the marks tonight's study can still win (its share of the study left)
     - work due tomorrow that can't be finished in the time before it's due tomorrow: what it loses for being late */
  //   (only an exam worth EVE_RIVAL_W% or more: a small quiz doesn't take the evening from homework)
  // Work that won't all fit tonight still takes what does fit, for that share of its marks.
  const cap4 = Math.floor(th * 4 + 1e-9) / 4;
  // (only when something is due now: with nothing due now there's nothing to choose between, and the usual order stands)
  // (the hours of due-now work, and what of it tonight could take)
  const tierR = tier.reduce((s, x) => s + x.R, 0), tierTonight = Math.min(tierR, cap4);
  const rivals = !tier.length ? [] : Object.values(info).map(x => {
    const t = x.t;
    if (x.tier || !(x.R > 0) || x.dead || x.fixed || x.past) return null;
    // a test in the next few days whose study won't fit before it once tonight goes to the due-now work (with everything else
    // due before it): tonight's hours are part of the little time it has, so it weighs in like a test tomorrow, for the study
    // hours that would be squeezed out. (Overdue work counts in what's due before it, so this also covers a pile of late work
    // that would push out the study for a test two days away.)
    const squeezed = t.xs && x.dl >= 2 && x.dl <= EVE_WINDOW ? (x.own >= 1 ? Infinity : x.L - tierR + tierTonight - x.A) : 0;
    // So does big graded work due this week that is already short of time once tonight goes to the due-now work: the hours
    // squeezed out of it are never made up, so they cost their share of its marks (less when late work is taken). A 20%
    // presentation 12 hours short doesn't wait behind a 0.4% homework due tomorrow.
    const bigShort = !t.xs && !t.prepFor && !MILESTONE(t.type) && x.dl >= 2 && x.dl <= BIG_SHORT_DAYS && x.W >= EVE_RIVAL_W && !!shownWeight(t) ? x.L - tierR + tierTonight - x.A : 0;
    if (bigShort > 0.01) {
      const h = Math.min(Math.floor(x.R * 4 + 1e-9) / 4, cap4), E = Math.max(x.R, effortOf(t) || 0, 0.25);
      const keep = x.late === "none" ? 1 : x.late === "penalty" ? Math.min(1, latePenOf(t) * 3) : x.late === "free" ? 0.05 : 0.5;
      return h >= 0.25 ? {x, h, v: y => x.W * Math.min(y, bigShort) / E * keep, kind: "short"} : null;
    }
    if (x.dl !== 1 && !(squeezed > 0.01)) return null;
    if (t.xs) {
      if (eveReady(x) >= EVE_READY || !(x.W >= EVE_RIVAL_W)) return null;
      const h = Math.min(Math.floor(Math.min(x.R, cramOf(x)) * 4 + 1e-9) / 4, cap4);
      // (study pays less the closer it is to done: the hours at stake are its last ones, and once most of it is done they add less
      // than the first ones did, so they're worth what the last hours add on a curve of diminishing returns, never more than
      // their even share)
      const E = Math.max(h, Number(t.xs.eff) || x.R), S = Math.min(x.R, squeezed > 0.01 ? squeezed : x.R), r0 = Math.max(0, 1 - S / E);
      const gain = y => Math.min(Math.min(y, S) / E, studyCurve(r0 + Math.min(y, S) / E) - studyCurve(r0));
      return h >= 0.25 ? {x, h, v: y => x.W * gain(y) * STUDY_GAIN, kind: "exam"} : null;
    }
    // (an online quiz due tomorrow is work like the rest: one taken in class is fixed, and was left out above)
    if (t.prepFor) return null;
    // the time before it's due tomorrow: none before an afternoon deadline on a day of classes
    const before = t.time && t.time < "15:00" && schoolDay ? 0 : Math.max(0, x.A - th);
    const need = Math.min(x.R, Math.ceil((x.R - before) * 4 - 1e-9) / 4), h = Math.min(need, cap4);
    const v = x.late === "none" ? x.W : x.late === "penalty" ? x.W * latePenOf(t) : x.late === "free" ? x.W * 0.05 : x.W * 0.5;
    return h >= 0.25 ? {x, h, v: y => v * y / need, kind: "work"} : null;
  }).filter(Boolean);
  /* Against tonight's exam study (or tomorrow's work), work due now that can't be finished tonight takes what fits, for what
     those hours are worth:
     - when the week ahead has room to finish it afterwards, only the late days they save (an hour now is an hour less of it
       later), so a project that's late either way doesn't outbid studying for tomorrow's test
     - when it doesn't, what hasn't been done by the end is never handed in: those hours earn their share of its marks
     Work that does fit tonight is valued as before, the marks lost by waiting a day. With nothing else wanting tonight, the
     due-now work is ranked as it always was. */
  // Due-now work put off for an exam's study a few days away doesn't come back tomorrow: tomorrow is the same contest, so it waits
  // until the exam is past (the exam day itself goes to the exam), and loses a late day for each day until then (Ben's 5% photo assignment, due the Monday before a
  // Wednesday midterm, went 4 days late a day at a time)
  const exDl = rivals.reduce((m, r) => r.kind === "exam" ? Math.max(m, r.x.dl) : m, 0);
  if (exDl >= 2) tier.forEach(x => {
    const days = exDl - Math.max(0, x.dl) + 1, pen = latePenOf(x.t);
    if (days < 2 || x.closesToday || !(x.late === "penalty" || x.late === "unknown") || !(pen > 0)) return;
    x.stake = Math.min(x.W * (x.late === "unknown" ? 0.5 : 1), x.stake * days);
  });
  const after7 = cum[Math.min(8, cum.length - 1)] - day[0] - tailDay, perDay = Math.max(0.25, after7 / 7);
  const fitR = tier.reduce((s, x) => s + (x.R <= cap4 ? x.R : 0), 0), partH = Math.floor(Math.max(0.25, cap4 - fitR) * 4 + 1e-9) / 4;
  const loadWeek = Object.values(info).reduce((s, y) => s + (!y.dead && !y.fixed && y.R > 0 && (y.past || y.dl <= 7) ? y.R : 0), 0);
  const part = x => {
    if (!rivals.length || x.R <= cap4) return {x, h: x.R, v: x.stake};
    const h = Math.min(partH, cap4), E = Math.max(x.R, effortOf(x.t) || 0, 0.25), even = x.stake * h / x.R;
    if (x.late === "free") return {x, h, v: even};
    if (x.late === "none") return {x, h, v: Math.max(even, x.W * h / E)};
    const finishes = after7 - (loadWeek - x.R) >= x.R - h;
    return {x, h, v: Math.max(even, finishes ? x.W * latePenOf(x.t) * h / perDay : x.W * h / E)};
  };
  // (tonight's share of a rival can be any number of quarter hours up to what it could take, so a 15-minute post due
  // tonight still fits beside a few hours of study or of a big piece of work that's short of time)
  const sizes = [];
  rivals.forEach((r, j) => { for (let y = 0.25; y <= r.h + 1e-9; y += 0.25) sizes.push({x: r.x, h: y, v: r.v(y), g: j, r}); });
  const pool = tier.map(part).concat(sizes);
  const keep = keepMost(pool, th);
  sizes.forEach((p, k) => { if (!keep.has(tier.length + k)) return; const x = p.x; x.tier = true; x.rival = p.r.kind; x.stake = p.v; x.cut = x.dueMs; });
  // what tonight was weighed for is what each kept task gets tonight: the first one doesn't take the time the rest won it with
  if (rivals.length) pool.forEach((p, i) => { if (keep.has(i)) p.x.keepH = p.h; });
  // (what tonight finishes goes first, earliest cut-off first; a slice of overdue or due-today work that tonight can't finish
  // doesn't beat its cut-off whatever the order, so it waits behind the rest that was kept)
  const keptP = pool.filter((p, i) => keep.has(i)), fin = p => p.h >= p.x.R - 0.01, late = p => !fin(p) && (p.x.past || p.x.dl === 0);
  // (when neither piece's deadline, or next late day, comes in the next few hours, doing one first loses nothing on the other:
  // both are in by then. So the one that saves the most marks for its hours goes first, in case the evening runs short. Jake's
  // 0.8% reading notes went ahead of a workbook worth twice as much that loses 20% a day, and a 0.3% homework due at 10 AM
  // ahead of a 12.5% paper already late, only because their deadlines fell a few hours apart. A deadline later tonight still
  // goes first.)
  const nextCut = x => x.cut > nowMs ? x.cut : x.cut + Math.ceil((nowMs - x.cut) / 864e5 + 1e-9) * 864e5;
  const perH = p => p.v / Math.max(0.25, p.h), calm = (a, b) => fin(a) === fin(b) && Math.min(nextCut(a.x), nextCut(b.x)) > nowMs + 3 * 36e5;
  const kept = keptP.sort((a, b) => (late(a) - late(b)) || (fin(b) - fin(a)) || (calm(a, b) ? perH(b) - perH(a) : 0) || a.x.cut - b.x.cut).map(p => p.x), left0 = tier.filter((x, i) => !keep.has(i)).sort((a, b) => b.stake - a.stake);
  // the due-now work that tonight's exam study (or tomorrow's work) left out, for Do This Next to say why
  const rivalKept = kept.filter(x => x.rival);
  if (rivalKept.length) left0.forEach(x => { x.lostTo = rivalKept[0]; });
  const tierShort = left0.length > 0;
  // Scores: 3000 + a place for what is kept, 2000 + a place for the rest due now (Do This Next reads these bands)
  kept.forEach((x, i) => { x.score = 3000 + Math.max(1, 900 - i * 10 + Math.min(9, x.score / 100)); x.tierKeep = tierShort; });
  left0.forEach((x, i) => { x.score = 2000 + Math.max(1, 900 - i * 10 + Math.min(9, x.score / 100)); x.tierSkip = true; });
  /* Short of time: when the work due by some date can't all fit before it, the tasks that give the fewest marks for the time
     go last, and the plan says which */
  let drop = null;
  // (When you usually finish work after it's due, there's less time than the plan's daily hours say: what's been getting done
  // is what there is. Then the week's work is weighed against half those hours, and when it doesn't fit, what's let go is
  // the work that saves the fewest marks for its hours, until the rest fits. It's still on the list, after the rest of the week's work, so a 0.5% problem set
  // that takes two hours doesn't take the evening from a 1% quiz that takes half an hour.)
  const tight = !!(accOf() && accOf().behind && accOf().behind()), TIGHT_F = 0.5;
  if (tight) {
    const wk = byDue.map(t => info[t.id]).filter(x => x.R > 0 && !x.dead && !x.fixed && (x.past || x.dl <= 7));
    const crs = wk.filter(x => !x.past && x.L - x.A * TIGHT_F >= 0.5), cr = crs[crs.length - 1];
    if (cr) {
      // (late rules don't make work cheap to let go here: work handed in late still needs its hours, later, when the week is no
      // emptier. The hours that can be freed are those of work given up, and giving it up costs all its marks)
      const win = wk.filter(x => x.eff <= cr.eff), keepOf = () => 1;
      const val = x => x.W * keepOf(x) / Math.max(0.25, x.R);
      // (work due later today is weighed too: when the week can't all be done, a 0.5% set due tonight that takes an hour and a
      // half is the one to give up for a 1% quiz due in two days. Not overdue work, nor what was kept over it for tonight)
      // (an online quiz that can be taken now is work like the rest; one in class isn't in the week's list at all)
      const work = win.filter(x => !x.t.xs && !x.t.prepFor && !x.past && !x.rival && !!shownWeight(x.t));
      const avg = work.reduce((s2, x) => s2 + x.W * keepOf(x), 0) / Math.max(0.25, work.reduce((s2, x) => s2 + x.R, 0)), out = [];
      let over = cr.L - cr.A * TIGHT_F;
      work.filter(x => val(x) < avg * 0.75).sort((a, b) => val(a) - val(b)).forEach(x => { if (over > 0.01) { out.push(x); over -= x.R; } });
      const rest = win.filter(x => !x.tier && !out.includes(x) && !(x.t.xs && x.score < 1)).reduce((m, x) => Math.min(m, x.score), Infinity);
      out.forEach(x => {
        if (x.tier) { x.tier = false; x.tierKeep = x.tierSkip = false; x.keepH = undefined; x.score = 1; }
        x.score = Math.min(x.score * 0.75, rest < Infinity ? rest * 0.9 : x.score); x.drop = true;
      });
      if (out.length) drop = {by: cr.t.due, short: cr.L - cr.A * TIGHT_F, items: out};
    }
  }
  if (!tight) {
    const cr = byDue.map(t => info[t.id]).find(x => x.behind >= 0.5 && !x.past && !x.dead);
    if (cr) {
      // Leave for last the work worth clearly fewer marks per hour than the rest, lowest first, until the rest fits
      const win = byDue.map(t => info[t.id]).filter(x => x.R > 0 && !x.dead && !x.fixed && x.eff <= cr.eff);
      // Exam study is an estimate, not a piece of work with marks of its own, so it isn't weighed against the rest
      const work = win.filter(x => !x.t.xs), avg = work.reduce((s2, x) => s2 + x.W, 0) / Math.max(0.25, work.reduce((s2, x) => s2 + x.R, 0)), out = [];
      let over = win.reduce((s2, x) => s2 + x.R, 0) - cr.A;
      work.filter(x => !x.tier && x.W / x.R < avg * 0.6).sort((a, b) => a.W / a.R - b.W / b.R).forEach(x => { if (over > 0.01) { out.push(x); over -= x.R; } });
      out.forEach(x => { x.score *= 0.75; x.drop = true; });
      if (out.length) drop = {by: cr.t.due, short: cr.behind, items: out};
    }
  }
  // Work due before an exam, or later on the exam day, comes before studying for it (as Exam Mode says), so a big study
  // estimate can't take all of today
  // (Exam Prep's own sessions too: a session for an exam doesn't outrank graded work due before that exam)
  // (Not tonight's study that already won its place among the work due now, and not by work worth far less than an exam
  // you're behind on: a 2% lab report doesn't hold back studying for a 15% test you haven't started. Work whose weight
  // isn't known isn't taken to be small.)
  // (Due in the next 3 days, or later but needing most of the time there is before it: a take-home exam due the day before
  // a final, with hours of work, can't wait behind the final's study.)
  // (Work let go because you usually finish after the due date and the week is short doesn't hold the study back either. Work
  // that only looks short of time still does: Dana's 3% no-late quiz lost its hour to final-exam study, and wasn't taken.)
  Object.values(info).forEach(x => {
    const exT = x.t.xs ? x.t : prepExam(x.t);
    if (!exT || x.R <= 0 || x.rival) return;
    const exEnd = dueDate(Object.assign({}, exT, {time: ""})).getTime(), gap = x.t.xs ? 1 - eveReady(x) : 0;
    const cap = Object.values(info).filter(y => !y.t.xs && !prepExam(y.t) && !y.dead && !y.fixed && y.R > 0 && (y.dl <= 3 || (y.own || 0) >= 0.75) && y.dueMs <= exEnd && !(y.drop && tight) && !(gap > 0 && shownWeight(y.t) && y.W * 3 < x.W * gap)).reduce((m, y) => Math.min(m, y.score), Infinity);
    if (x.score >= cap) { x.score = cap * 0.97; x.afterWork = true; }
  });
  for (let pass = 0; pass < 3; pass++) {
    Object.values(info).forEach(x => (x.t.dependsOn || []).forEach(id => {
      const d = info[id];
      // A step that work due now waits on is due now too, just ahead of it
      if (d && x.tier && !d.dead && (!d.tier || d.score <= x.score)) { d.tier = true; d.tierSkip = x.tierSkip; d.tierKeep = x.tierKeep; d.score = x.score + 0.5; d.unblocks = x.t; }
      else if (d && d.score < x.score * 0.9) { d.score = x.score * 0.9; d.unblocks = x.t; }
    }));
  }
  const ranked = [], blocked = [], later = [];
  Object.values(info).forEach(x => {
    if (blockers(x.t).length) blocked.push(x);
    else if ((MILESTONE(x.t.type) && !x.fixed ? remoteOpens(x.t) : x.t.start) > today && x.t.status === "todo" && x.rho < 0.9 && !x.unblocks) later.push(x);
    else ranked.push(x);
  });
  // With nothing else to work on today, studying for the next exam doesn't wait for its planned start: it's a head start
  if (!ranked.some(x => x.R > 0 && !x.dead && !x.fixed)) {
    const next = later.filter(x => x.t.xs && x.R > 0 && x.dl <= 21).sort((a, b) => a.dueMs - b.dueMs)[0];
    if (next) { later.splice(later.indexOf(next), 1); next.headStart = true; ranked.push(next); }
  }
  ranked.sort((a, b) => b.score - a.score);
  deadlineGuard(ranked, x => x, "score");
  ranked.sort((a, b) => b.score - a.score);
  keepTop(ranked, today);
  ranked.forEach(x => {
    const t = x.t, R = x.R;
    let n = 0, flat = 0;
    x.capToday = null; x.lightEve = false;
    if (R > 0 && !x.dead && t.xs && x.dl <= 1 && (eveReady(x) >= EVE_READY || !(x.W >= EVE_RIVAL_W))) {
      // The day before an exam you're ready for (or a small quiz): light review only, then sleep (sleep after studying helps you remember it; a late night costs more than it gains)
      n = flat = Math.min(R, LIGHT_EVE); x.capToday = LIGHT_EVE; x.lightEve = true;
    }
    else if (R > 0 && !x.dead && t.xs && x.dl <= 1) {
      // ...and one you aren't: tonight is the last chance to study, so it gets real time (still stopping in time to sleep)
      n = flat = Math.min(R, cramOf(x)); x.capToday = cramOf(x); x.cramEve = true;
    }
    else if (R > 0 && !x.dead && t.xs) {
      // Studying for an exam is spread over the days before the day before it, which is kept light
      const days = Math.max(1, x.dl - 1), eve = x.dl - 1;
      let fut = 0; for (let i = 1; i < eve && i < day.length; i++) fut += day[i];
      if (eve >= 1) fut += Math.min(LIGHT_EVE, day[eve] || 0);
      n = flat = R / days;
      n = Math.max(n, R - Math.max(0, fut - Math.max(0, x.L - R - th)));
      if (diffOf(t) === "hard") { n *= 1.3; flat *= 1.3; }
      n = Math.min(R, n); flat = Math.min(R, flat);
    }
    else if (R > 0 && !x.dead) {
      if (x.edl <= 0) n = flat = R;
      else if (MILESTONE(t.type)) n = flat = x.edl > 7 ? 0 : R / Math.min(x.edl, 7);
      else {
        const days = x.edl + (!x.past && dueDayFrac(t) >= 0.4 ? 1 : 0);
        n = flat = R / Math.max(1, days);
        flat = Math.max(flat, R - dh * Math.max(0, days - 1));
        // Today's share from the free hours really left before it's due (long class, shift and placement days count less),
        // less the work due before it that today's time doesn't cover
        n = Math.max(n, R - Math.max(0, Math.max(0, x.A - th) - Math.max(0, x.L - R - th)));
        if (diffOf(t) === "hard") { n *= 1.3; flat *= 1.3; }
      }
      n = Math.min(R, n); flat = Math.min(R, flat);
    }
    if (x.keepH > 0) x.capToday = x.capToday == null ? x.keepH : Math.min(x.capToday, x.keepH);
    x.need = n > 0 ? Math.max(0.25, Math.ceil(n * 4) / 4) : 0;
    x.needFlat = flat > 0 ? Math.max(0.25, Math.ceil(flat * 4) / 4) : 0;
  });
  // A task moved to tomorrow (Move To… Tomorrow, or Wrap Up) gets no time today, so today's time goes to the next tasks instead of sitting empty
  if (av) { try { const pd = av.sd ? av.sd.date : today, pn = av.sd ? av.sd.now : now.getHours() * 60 + now.getMinutes(), xsHosts = new Set(ranked.filter(x => x.t.xs).map(x => x.t.xs.id));
    ranked.forEach(x => { const p = planPinsFor(x, pd, pn, xsHosts); if (p && p.off) x.capToday = 0; }); } catch (e) { } }
  const left = splitToday(ranked, th, th >= thSet - doneToday - 0.001);
  // A task you have done enough on today (or said was enough) has no time left today anywhere: not in the plan, the schedule or Do This Next
  ranked.forEach(x => { if (x.alloc > 0 && enoughToday(x.t, x)) { x.enough = true; x.alloc = 0; x.need = 0; } });
  const needToday = ranked.reduce((s, x) => s + x.need, 0);
  // Busy days coming up: they push more of the work into today than your usual pace would. When that is more than today's time, the plan offers to add it.
  let busyAhead = null;
  {
    const flatToday = ranked.reduce((s, x) => s + (x.enough ? 0 : x.needFlat), 0), extra = needToday - Math.max(flatToday, th);
    // the most today can hold: the free time left before your end of day, around classes, shifts and events still to come
    // (a library shift tonight means "Make Today 8h" can't be offered at 3 PM)
    const freeLeft = av && av.res && isNum(av.res.total) ? av.res.total / 60 : Infinity;
    const dayLeft = Math.min(Math.max(0, 24 - now.getHours() - now.getMinutes() / 60 - 0.5), leftH, freeLeft), add = Math.min(Math.ceil(extra * 2) / 2, Math.max(1, Math.ceil(thSet)), Math.floor(Math.max(0, Math.min(10, dayLeft + doneToday) - thSet) * 2) / 2);
    if (extra >= 0.5 && add >= 0.5 && !dayIsOff(today)) {
      const low = []; for (let i = 1; i <= 7 && low.length < 3; i++) { if (day[i] < dh * 0.6) { const d = addDays(today, i); low.push({d, what: (B.what[d] || [])[0] || ""}); } }
      if (low.length) busyAhead = {add, to: thSet + add, days: low, all: add + 0.01 >= Math.ceil(extra * 2) / 2};
    }
  }
  const crunch = byDue.map(t => info[t.id]).find(x => x.behind >= 0.5 && !x.past && !x.dead);
  // Time Cushion (92-cushion.js): the study time left over, or missing, at the tightest deadline in the next 14 days, from the numbers above
  let cushion = null; if (window.SBCUSH) { try { cushion = SBCUSH.fromPlan({byDue, info, today, th, thSet, doneToday, leftH, av, dh}); } catch(e) { console.warn("cushion", e); } }
  const pct = n => Math.round(n * 10) / 10;
  Object.values(info).forEach(x => {
    const t = x.t, r = [], sw = shownWeight(t), SW = sw && !(t.xs || t.prepFor) ? sw.w : 0;
    const luD = x.lateUntil ? x.lateUntil.slice(0, 10) : "", luT = x.lateUntil ? x.lateUntil.slice(11) : "";
    const pd = Math.round(latePenOf(t) * 100), typ = hasLatePen(t) ? "" : ` (at a typical ${pd}% a day)`;
    const penTxt = hasLatePen(t) ? `Loses ${pd}% a day${SW ? `, about ${pct(SW * latePenOf(t))}% of your grade` : ""}` : SW ? `Each day late costs about ${pct(SW * latePenOf(t))}% of your grade${typ}` : `Late work loses about ${pd}% a day`;
    if (x.dead) r.push([100, `Past due, and late work isn't accepted. It isn't in today's plan: talk to your instructor if you still want to hand it in`]);
    else if (x.past && x.dl === 0 && t.time) r.push([100, `Was due at ${fmtTime(t.time)} today${x.late === "free" ? ", and late work is accepted" : ""}`]);
    else if (x.past) r.push([100, luD ? `Overdue. Late submissions close ${fmtDate(luD)}${luT && luT !== "23:59" ? " at " + fmtTime(luT) : ""}` : `Overdue by ${-x.dl} day${x.dl === -1 ? "" : "s"}`]);
    else if (!t.dueFor && !t.xs) r.push([x.dl <= 1 ? 90 : 60 - x.dl, x.dl === 0 ? (t.time ? `Due at ${fmtTime(t.time)} today` : "Due today") : x.dl === 1 ? "Due tomorrow" : `Due in ${x.dl} days`]);
    if (x.past && !x.dead && x.late !== "free" && x.R > 0) r.push([97, penTxt]);
    if (x.rival === "exam") { if (x.tierKeep) r.push([96, "Not everything due now fits in today's time, and studying tonight saves more marks"]); }
    else if (x.rival === "work") r.push([96, "It won't fit in the time before it's due tomorrow, so it needs time tonight"]);
    else if (x.rival === "short") r.push([96, "It's already short of time before it's due, and it's worth more than what's due now, so it gets tonight"]);
    else if (x.tierKeep) r.push([96, "Not everything due now fits in today's time, and finishing this saves the most marks"]);
    if (x.tierSkip) r.push([96, x.lostTo ? `Not everything fits in today's time, and ${x.lostTo.t.xs ? x.lostTo.t.title.replace(/^Study for /, "studying for ") + (x.lostTo.dl === 1 ? " tomorrow" : ` (${x.lostTo.dl} days away)`) : x.lostTo.t.title} saves more marks` : x.R > th + 0.01 ? "It can't be finished today, so what can be finished today comes first" : "Not everything due now fits in today's time, and the others save more marks"]);
    if (x.lightEve) {}
    else if (x.behind >= 0.5 && !x.past && !x.tier) r.push([95, `About ${fmtHM(x.behind)} short of time before this is due, counting everything due first`]);
    else if (x.own >= 1 && !x.past) r.push([93, x.dl === 0 && t.time ? `It needs more time than is left before ${fmtTime(t.time)}, so start now` : "It needs more time than you have left before it's due, so start now"]);
    else if (x.rho >= 0.75 && !x.past && x.dl <= 14 && !x.tier) r.push([70, "Little spare time before it's due"]);
    if (x.drop) r.push([94, `You're short of time before ${fmtDate(drop.by)}, and this gives the fewest marks for the time, so it comes after the rest`]);
    if (x.own >= 0.5 && x.own < 1 && x.dl > 7) r.push([66, "Big enough that it needs steady time every day until it's due"]);
    else if (x.ahead && x.alloc > 0) r.push([66, (x.rho || 0) >= 0.6 && (x.own || 0) < 0.3 ? "Due later, but there's little spare time before it once everything due first is done, so it helps to start now" : `Due later, but about ${fmtHM(x.R)} of work, so it helps to start well ahead`]);
    if (x.quick) r.push([44, "Quick to clear, and due soon"]);
    if (x.stale) r.push([33, "Started a while ago and hasn't moved since"]);
    if (t.xs) {
      const ex = state.tasks[t.xs.id] || {}, L = t.xs.lead, why = [L.risk ? (L.risk === "watch" ? "the course is close to its pass mark" : "the course is below its pass mark") : "", L.p < 0.75 ? readyWords(L.from, L.p) : ""].filter(Boolean);
      r.push([85, `${ex.type || "Exam"} ${x.dl === 1 ? "tomorrow" : `in ${x.dl} days`}${ex.time ? " at " + fmtTime(ex.time) : ""}, in person. Study starts ${L.days} days before it${why.length ? " because " + why.join(" and ") : ""}${x.dl < L.days ? ", so it's already under way" : ""}`]);
      // (readiness that says more than the plan takes from it: say why the study is still there)
      if (L.p >= 0.6 && L.cut != null && L.p - L.cut >= 0.25) {
        const w = readyWords(L.from, L.p);
        r.push([83, w.charAt(0).toUpperCase() + w.slice(1) + (L.from === "feel" ? ", but how ready you feel is a rough guide, so most of the study stays planned until a practice quiz or flashcards show it"
          : ", but that's from a little practice so far, so some of the study stays planned until more quizzes or flashcards show the same")]);
      }
      if (x.headStart) r.push([87, "Nothing else needs your time today, so this is a head start on studying"]);
      if (x.lightEve) r.push([86, "Light review only today (30 minutes at most), then stop early and sleep: a good night's sleep helps you remember more than a late night"]);
      if (x.cramEve) r.push([86, x.alloc > 0 ? `You're behind on studying for it, so tonight counts: up to ${fmtHM(Math.min(x.R, cramOf(x)))} of study, then get some sleep`
        : "You're behind on studying for it, but tonight goes to work due now: this week has no room to finish it later, so it saves more marks"]);
      if (x.afterWork) r.push([84, "Work due before the exam (or later that day) comes first, then the rest of today's time goes to studying"]);
    }
    { const xr = MILESTONE(t.type) ? examReadiness(t) : t.xs && state.tasks[t.xs.id] ? examReadiness(state.tasks[t.xs.id]) : null;
      if (xr && xr.gap) r.push([88, xr.gap > 0 ? `You feel ${xr.self}% ready, but your flashcards and quizzes say about ${xr.measured}%` : `Your flashcards and quizzes say about ${xr.measured}%, more than the ${xr.self}% you feel`]); }
    if (t.dueFor) { const d = state.tasks[t.dueFor] || info[t.dueFor] && info[t.dueFor].t; r.push([85, `No due date, but ${d ? d.title : "another task"} needs it first, so aim to finish by ${fmtDate(t.due)}`]); }
    // Only a real weight is said as "% of your grade" ("About" when split from points); the type defaults behind x.W only rank.
    // Big work with no weight says so, so a student isn't led by a number the app made up.
    if (x.bigStart && x.dl >= 2) { const b = x.bigStart, kind = t.type === "Project" || /project/i.test(t.title || "") ? "project" : /presentation/i.test(t.title || "") ? "presentation" : /report/i.test(t.title || "") ? "report" : /paper/i.test(t.title || "") ? "paper" : "essay";
      r.push([79, `${b.p > 0 ? "Keep going on" : "Start"} your ${Math.round(b.W)}% ${kind}: ${fmtHM(b.R)} left over ${b.days} days`]); }
    if (sw) r.push([50 + x.W, `${sw.est ? "About " : ""}${Math.round(sw.w * 10) / 10}% of your grade${sw.pts ? " (from its points)" : ""}${t.xs || t.prepFor ? ", the exam this is for" : ""}`]);
    else if (!t.xs && !t.prepFor && t.courseId && x.W >= 10) r.push([48, "No grade weight yet: open the task to add one"]);
    if (x.fullDay) r.push([72, `${dayDiff(today, x.fullDay) === 1 ? "Tomorrow" : parse(x.fullDay).toLocaleDateString(undefined, {weekday: "long"})} is a full day${(B.what[x.fullDay] || [])[0] ? ` (${B.what[x.fullDay][0]})` : ""}, so it helps to get ahead`]);
    if (x.early) r.push([68, "The instructions mention an earlier step (like a draft or pre-lab). Check for a sooner deadline"]);
    const pr = MILESTONE(t.type) ? progress(t) : null;
    if (pr && pr.ai) r.push([56, `About ${pr.ai.pct}% ready${pr.ai.note ? ": " + pr.ai.note : ""}`]);
    else if (x.fixed) r.push([55, `${remoteOf(t).v === "no" ? "Taken in person" : "Not confirmed as take-home"}, so it is a fixed event, not a task to do now${x.p > 0 ? ` (${Math.round(x.p * 100)}% prepared)` : ""}`]);
    else if (MILESTONE(t.type)) r.push([55, progress(t).plan ? `${Math.round(x.p * 100)}% prepared, following your study plan` : `${Math.round(x.p * 100)}% prepared, about ${fmtHM(x.R)} of study left`]);
    else if (x.R > 0 && t.xs) r.push([40, `About ${fmtHM(x.R)} of study left`]);
    else if (x.R > 0) { const L = leftInfo(t), rng = leftRange(t); r.push([40, `${/^about/.test(rng) ? "About " + rng.slice(6) : rng} of work left${x.R > L.h + 0.05 ? ", planned for the longer end since it's due soon" : ""}`]); if (L.how === "over") r.push([62, "Taking longer than planned"]); }
    if (accOf() && x.R > 0 && isNum(t.hours) && !MILESTONE(t.type) && !t.xs) { const ex = accOf().explain(t); if (ex) r.push([39, ex + " " + tr("acc.planAllows", "Today's Plan allows for it.")]); }
    if (x.nudged) r.push([36, tr("acc.startSooner", "You often finish close to the deadline, so starting a little early helps")]);
    if (x.unblocks && !t.dueFor) r.push([80, `Needed before ${x.unblocks.title}`]);
    if (x.late === "none" && !x.past) r.push([45, t.late === "none" ? "No late work accepted" : "Submissions close at the due time"]);
    else if (luD && !x.past && t.late !== "penalty" && t.late !== "free") r.push([25, `Late submissions accepted until ${fmtDate(luD)}`]);
    if (!MILESTONE(t.type) && x.p >= 0.7) r.push([42, "Almost done"]);
    if (t.status === "doing") r.push([30, "Already in progress"]);
    if (diffOf(t) === "hard") r.push([35, t.difficulty === "hard" ? "Hard, so it helps to start early" : "Looks demanding, so it helps to start early"]);
    if (t.priority === "urgent" || t.priority === "high") r.push([38, `You marked it ${PRIO[t.priority]}`]);
    const b = blockers(t); if (b.length) r.push([99, `Waiting on ${b.map(y => y.title).join(", ")}`]);
    if (t.start && t.start > today && !MILESTONE(t.type)) r.push([20, `Starts ${fmtDate(t.start)}`]);
    x.reasons = r.sort((a, b) => b[0] - a[0]).map(y => y[1]);
  });
  let avail = null; if (av) { try { avail = availPlan(av, ranked, th0, needToday, day, today, now, nuLead({ranked, info})); } catch(e) { console.warn(e); } }
  const lateCap = thSet - doneToday > leftH + 0.01;
  FOCUS = {sd, info, ranked, blocked, later, today, over, overAll: !!(overF && overF.all), overEnded: overF ? overF.ended : [], th, thSet, doneToday, dh: dh0, planned: avail && avail.active ? avail.planned : th - Math.max(0, left), needToday, crunch, cushion, drop, busyAhead, busy: B, day, avail, slotsBy: avail ? avail.by : {}, av, th0, now, lateCap};
  FOCUS.gapWhy = planGapWhy(FOCUS);
  return FOCUS;
}
// Why today's suggested times don't add up to the "Time Today" you set, when they don't
// Time Today's value: once some focus is logged today, a thin ring around it fills with what's done
function hcValue(F, title){
  const set = F.thSet || 0, done = F.doneToday || 0, txt = fmtHM(set) || "0m";
  if (done < 0.25 || set <= 0) return `<b${title ? ` title="${esc(title)}"` : ""}>${txt}</b>`;
  const f = Math.min(1, done / set), C = 2 * Math.PI * 15.5, lbl = `${fmtHM(Math.min(done, set))} done of ${txt}`;
  // inside the ring, half hours read 3½h so the value stays on one line
  const h = Math.floor(set + 1e-6), m = Math.round((set - h) * 60), short = m === 0 ? `${h}h` : m === 30 ? (h ? `${h}½h` : "30m") : txt;
  return `<b class="hc-ring${f >= 1 ? " full" : ""}${short.length > 3 || /m$/.test(short) ? " long" : ""}" title="${esc(lbl)}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15.5"/><circle class="hc-arc" cx="18" cy="18" r="15.5" stroke-dasharray="${(C * f).toFixed(1)} ${C.toFixed(1)}"/></svg><span aria-hidden="true">${short}</span><span class="pt-sr">${txt}, ${esc(lbl)}</span></b>`;
}
function planGapWhy(F){
  const q = h => Math.round(h * 4) / 4, planned = F.ranked.reduce((t, x) => t + (x.alloc || 0), 0), why = [];
  const gap = q(F.thSet) - q(planned);
  if (gap < 0.25) return why;
  let rest = gap;
  // each reason also gets a short chip (shown) next to its full sentence (tooltip and screen readers)
  why.chips = [];
  if (F.doneToday >= 0.25) { const d = Math.min(rest, q(F.doneToday)); why.push(tr("plan.gap.done", "{time} of focus is already done today, so it comes off the {set} you set.", {time: fmtHM(d), set: fmtHM(F.thSet)})); why.chips.push({k: "done", t: tr("plan.chip.done", "{time} done of {set}", {time: fmtHM(d), set: fmtHM(F.thSet)})}); rest -= d; }
  if (F.lateCap && rest >= 0.25) { const end = F.sd ? fmtTime(AVAIL.toT(F.sd.end % 1440)) : "1:00 AM", over = F.sd && F.sd.past && !F.sd.night; why.push(over ? tr("plan.gap.over", "Your study day ended at {end}, so today's plan is done.", {end}) : tr("plan.gap.late", "It's late, so today's plan stops at {end}, your end of day.", {end})); why.chips.push({k: "end", t: over ? tr("plan.chip.over", "Day ended {end}", {end}) : tr("plan.chip.late", "Ends {end}", {end})}); rest = 0; }
  if (F.avail && F.avail.active && F.avail.note) rest = 0;
  // nothing left to plan: "All done" says it, so no line about the free time
  if (rest >= 0.25 && planned >= 0.25) why.push(tr("plan.gap.free", "That's all the work there is to do today, so {time} of the {set} you set is free.", {time: fmtHM(q(rest)), set: fmtHM(F.thSet)}));
  return why;
}
// For tests: the plan as the app sees it right now
// For tests: a task's estimate, what's left, the range shown and where the estimate came from
window.__sbEst = id => { const t = state.tasks[id]; if (!t) return null; const L = leftInfo(t), le = localEstimate(t); return {E: effortOf(t), h: L.h, lo: L.lo, hi: L.hi, range: leftRange(t), local: le.hours, basis: le.basis}; };
window.__sbPlan = () => { focusStale(); const F = computeFocus(), n = nextUp(F); const pick = x => ({id: x.t.id, title: x.t.title, due: x.t.due, start: x.t.start || "", score: Math.round(x.score), alloc: x.alloc, need: x.need, R: x.R, W: x.W, late: x.late, dead: !!x.dead, past: !!x.past, fixed: !!x.fixed, tier: !!x.tier, drop: !!x.drop, reasons: x.reasons});
  const first = Object.entries(F.slotsBy || {}).map(([id, l]) => ({id, s: Math.min(...l.map(z => z.s))})).sort((a, b) => a.s - b.s)[0];
  return {th: F.th, thSet: F.thSet, doneToday: F.doneToday, gapWhy: F.gapWhy, day: F.day.slice(0, 5), ranked: F.ranked.map(pick), later: F.later.map(x => x.t.id), laterRows: F.later.map(pick), blocked: F.blocked.map(x => x.t.id), firstSlot: first ? first.id : "", busyAhead: F.busyAhead, drop: F.drop ? {by: F.drop.by, ids: F.drop.items.map(x => x.t.id)} : null, next: n ? {id: n.x.t.id, why: n.why, mins: n.mins, ai: n.ai, study: !!n.study} : null, est: id => localEstimate(state.tasks[id])}; };
// Pick the one reason a row shows up front
function planLead(rs){
  rs = rs || [];
  let k = 0;
  if (/% of your grade/.test(rs[0] || "")) { const d = rs.findIndex(r => /^(Due |Overdue|Past due)/.test(r)); if (d > 0) k = d; }
  return k;
}
// A phone-only rail above Do This Next: today in order, with classes and calendar events, the tasks the plan
// puts in your free time, and the gaps left open
function dayTimelineHtml(F, todayList, heroId){
  // Your study day: its end may be after midnight; once it's over (or before it starts) nothing is put in it
  const sd = (F && F.sd) || studyDay(), atT = m => fmtTime(AVAIL.toT(m % 1440));
  // "Day ends 11:00 PM" as a quiet link to Schedule Settings, where the study day's start and end are set
const eodLink = label => `<button type="button" class="link-btn dtl-eod" data-act="sch-settings" title="Change when your study day ends">${esc(label)}</button>`;
// (after "Your day hasn't started yet" the time reads "It starts at 7:00 AM", not "Your day" a second time)
// Before the day starts: nearer last night's end it's "past your end of day", nearer the morning's start it "hasn't started yet"
  const early = sd.night && sd.now >= (sd.end - 1440 + sd.start) / 2;
  if (sd.past) return `<div class="dtl dtl-over" role="group" aria-label="Today's schedule"><div class="dtl-rail"><div class="dtl-c fr dtl-end" data-anchor><span>${early ? "Your day hasn't started yet" : "Past your end of day"}</span><b>${esc(sd.night ? `${early ? "It starts" : "Your day starts"} at ${atT(sd.start)}` : `Your day ended at ${atT(sd.end)}`)}</b>${eodLink("Change")}</div></div></div>`;
  const sb = (F && F.slotsBy) || {}, a = F && F.avail, items = [];
  (todayList || []).forEach(x => (sb[x.t.id] || []).forEach(sl => { if (sl && sl.e - sl.s >= 10) items.push({k: "tk", s: sl.s, e: sl.e, t: x.t, pin: !!sl.pin}); }));
  try {
    // just after midnight, today's calendar is the late part of the evening's day
    const off = sd.tail ? 1440 : 0;
    schOccurrences(todayISO(), todayISO()).forEach(o => {
      // work, shifts and other availability blocks show too, so the strip never calls a shift Free (protected time stays as Free)
      if ((o.type !== "meet" && o.type !== "event" && !(o.type === "avail" && o.avail && o.avail.kind !== "protected")) || o.skipped || o.allDay || !o.start || !o.end) return;
      const s = toMin(o.start) + off, e = toMin(o.end) + off; if (e > s) items.push({k: "ev", s, e, title: o.title, label: o.label || (o.type === "meet" ? "Class" : "Event"), color: o.color || "var(--accent)", where: o.where || "", cid: o.type === "meet" && o.c && !off ? o.c.id : "", st: o.start});
    });
    // A timed exam or quiz sat in person today is on the strip too (the plan keeps that time clear)
    if (!sd.tail) tasksArr().forEach(t => {
      if ((t.type !== "Exam" && t.type !== "Quiz") || t.status === "done" || t.prepFor || t.remote === "yes" || t.due !== todayISO() || !/^\d\d:\d\d$/.test(t.time || "")) return;
      const s = toMin(t.time), e = Math.min(1439, s + (t.type === "Exam" ? 120 : 60)), c = courseOf(t.courseId);
      items.push({k: "ev", s, e, title: t.title, label: t.type + (c ? " · " + courseLabel(c) : ""), color: colorOf(t.courseId), where: t.location || ""});
    });
  } catch (e) {}
  // Do This Next always has a card: when the plan found it no slot, it starts right now for one session
  // ...for the time Today's Plan gives it today (the same as Do This Next says), up to your end of day
  const nowMin = Math.max(sd.now, sd.start);
  if (heroId && !items.some(x => x.k === "tk" && x.t.id === heroId)) {
    const hx = F && F.info ? F.info[heroId] : null, want = hx && hx.alloc > 0 ? Math.round(hx.alloc * 60) : focusMinsFor(heroId);
    if (hx && hx.t) items.push({k: "tk", s: nowMin, e: Math.min(sd.end, nowMin + Math.max(5, want)), t: hx.t});
  }
  // Blocks that have passed stay where they were planned, with what happened to them (93-ledger.js)
  if (items.length && window.SBLEDGER) { try { SBLEDGER.pastBlocks(sd).forEach(x => { if (!items.some(y => y.s < x.e && y.e > x.s)) items.push(x); }); } catch (e) { console.warn("check-in", e); } }
  if (!items.length) return "";
  // The short breaks between one task's back-to-back sessions are not shown: those sessions read as one card
  items.sort((p, q) => p.s - q.s || p.e - q.e);
  for (let i = items.length - 1; i > 0; i--) {
    const cur = items[i], prev = items[i - 1];
    if (cur.k === "tk" && prev.k === "tk" && cur.t.id === prev.t.id && cur.s - prev.e <= 15 && !cur.pin && !prev.pin) { prev.mn = (prev.mn || prev.e - prev.s) + (cur.mn || cur.e - cur.s); prev.e = Math.max(prev.e, cur.e); items.splice(i, 1); }
  }
  // Anything between the day's start and end with no task, class or event in it is shown as Free
  const dayS = sd.start, dayE = sd.end;
  { const busy = items.map(x => [Math.max(dayS, x.s), Math.min(dayE, x.e)]).filter(([s0, e0]) => e0 > s0).sort((p, q) => p[0] - q[0]);
    let cur = dayS; const gaps = [];
    busy.concat([[dayE, dayE]]).forEach(([s0, e0]) => { if (s0 - cur >= 10) gaps.push([cur, s0]); cur = Math.max(cur, e0); });
    gaps.forEach(([s0, e0]) => { if (e0 > nowMin) { if (e0 - Math.max(s0, nowMin) >= 10) items.push({k: "fr", s: Math.max(s0, nowMin), e: e0}); } else if (s0 > dayS) items.push({k: "fr", s: s0, e: e0}); });
  }
  items.sort((p, q) => p.s - q.s || p.e - q.e);
  // Back-to-back sessions of one task (split by short breaks) read as a single card
  const rows = [];
  items.forEach(x => {
    const last = rows[rows.length - 1];
    if (x.k === "tk" && last && last.k === "tk" && last.t.id === x.t.id && x.s - last.e <= 15 && !x.pin && !last.pin) { last.e = Math.max(last.e, x.e); last.min += x.e - x.s; }
    else { if (x.k === "tk") x.min = x.mn || x.e - x.s; rows.push(x); }
  });
  const nowM = sd.now;
  const anchor = rows.findIndex(x => x.e > nowM);
  const cards = rows.map((x, i) => {
    const past = x.e <= nowM, on = x.s <= nowM && nowM < x.e, when = availRange(x.s, x.e), len = fmtMins(x.k === "tk" ? x.min : x.e - x.s) || "";
    const cls = " dtl-c" + (past ? " past" : "") + (on ? " now" : ""), at = i === anchor ? " data-anchor" : "";
    // data-s/data-e: each card's times, so a block dragged along the strip (01-plan-move.js) knows the time under it
    // the day's last free block says when the day ends, as a link to change it (Schedule Settings > Study Time): 11 PM until it's set
    if (x.k === "fr") return `<div class="dtl-c fr${past ? " past" : ""}" data-s="${x.s}" data-e="${x.e}" style="--m:${x.e - x.s}"${at}><span>Free</span><b>${esc(when)}</b>${x.e === dayE && !past ? eodLink(`Day\u00a0ends ${atT(dayE)}`) : ""}</div>`;
    if (x.k === "pb") return SBLEDGER.pastCard(x, {when, at, date: sd.date});
    if (x.k === "ev") return `<div class="${cls.trim()} ev" data-s="${x.s}" data-e="${x.e}" style="--c:${esc(x.color)};--m:${x.e - x.s}"${at}><span class="dtl-t">${dtlWhen(when)}</span><b class="dtl-n">${esc(x.title)}</b><span class="dtl-s">${esc(x.label)}${x.where ? " · " + esc(x.where) : ""}</span>${x.cid && window.SBMOMENT ? SBMOMENT.classBtn(x.cid, x.st, x.s, x.e, nowM) : ""}</div>`;
    const hero = x.t.id === heroId;
    // A study block still to come can be moved: dragged along the strip, or with its Move To… menu (01-plan-move.js)
    if (!past && typeof planMoveCard === "function" && planPinHost(x.t)) return planMoveCard(x, {cls: cls.trim(), hero, on, when, len, at});
    return `<button type="button" class="${cls.trim()} tk${hero ? " next" : ""}" ${gtOpenAttrs(x.t)} style="--c:${esc(colorOf(x.t.courseId))};--cb:${esc(courseSolid(colorOf(x.t.courseId)))};--m:${x.e - x.s}"${at} aria-label="${esc(x.t.title)}, ${esc(when)}"><span class="dtl-t">${dtlWhen(when)}</span><b class="dtl-n">${esc(x.t.title)}</b><span class="dtl-m"><span>${esc(len)}</span>${on ? `<span class="dtl-badge">Now</span>` : hero ? `<span class="dtl-badge">Next</span>` : ""}</span></button>`;
  }).join("");
  return `<div class="dtl" role="group" aria-label="Today's schedule"><div class="dtl-rail">${cards}</div></div>`;
}
// Scroll the rail so what is happening now (or next) starts at the left edge
// Late in the day the cards still to come can be narrower than the strip, leaving empty space on the right once the strip is
// scrolled to now: they're widened to fill it, each by its share of the time. On computers the strip fills itself while the whole day
// fits; once it doesn't, it's filled the same way, or it could only scroll part of the way and opened on half a card
function dtlFill(r){
  const cs = [...r.children], t = r.querySelector("[data-anchor]"); cs.forEach(c => { if (c.dataset.fill) { c.style.width = ""; c.style.maxWidth = ""; c.style.flex = ""; delete c.dataset.fill; } });
  if (!t || r.closest(".dtl-over") || (matchMedia("(min-width:900px)").matches && r.scrollWidth <= r.clientWidth + 1)) return;
  const rest = cs.slice(cs.indexOf(t)); if (!rest.length) return;
  const last = rest[rest.length - 1], used = last.offsetLeft + last.offsetWidth - t.offsetLeft, spare = r.clientWidth - 16 - used;
  if (spare < 8) return;
  const ws = rest.map(c => c.offsetWidth), mins = rest.map(c => Math.max(1, Number(c.style.getPropertyValue("--m")) || 60)), tot = mins.reduce((a, b) => a + b, 0);
  rest.forEach((c, i) => { c.style.width = (ws[i] + spare * mins[i] / tot) + "px"; c.style.maxWidth = "none"; c.style.flex = "none"; c.dataset.fill = "1"; });
}
hook("render", () => { document.querySelectorAll(".dtl-rail").forEach(r => { dtlFill(r); const t = r.querySelector("[data-anchor]"); if (t) r.scrollLeft = Math.max(0, t.offsetLeft - r.offsetLeft - 8); dtlEdges(r); if (!r.dataset.edges) { r.dataset.edges = "1"; r.addEventListener("scroll", () => dtlEdges(r), {passive: true}); } }); });
// The rail fades softly at an edge that has more cards past it, so the card cut off there reads as "scroll for more"
function dtlEdges(r){ const max = r.scrollWidth - r.clientWidth; r.classList.toggle("dtl-more-l", max > 1 && r.scrollLeft > 1); r.classList.toggle("dtl-more-r", max > 1 && r.scrollLeft < max - 1); }
addEventListener("resize", () => document.querySelectorAll(".dtl-rail").forEach(r => { dtlFill(r); const t = r.querySelector("[data-anchor]"); if (t) r.scrollLeft = Math.max(0, t.offsetLeft - r.offsetLeft - 8); dtlEdges(r); }));
// The hover card on a plan row's title: the reasons sorted into what they are. Notes (why it's placed here now) come first, then
// the plain facts on their own labelled lines: when it's due, what it's worth, how much is left. Read by the tooltip in 102-qol.js.
function planWhyData(rs){
  const notes = [], facts = [];
  (rs || []).forEach(r => {
    let m;
    if ((m = r.match(/^Due (today|tomorrow)$/))) facts.push(["Due", m[1] === "today" ? "Today" : "Tomorrow", "soon"]);
    else if ((m = r.match(/^Due at (.+) today$/))) facts.push(["Due", "Today at " + m[1], "soon"]);
    else if ((m = r.match(/^Due in (.+)$/))) facts.push(["Due", "In " + m[1], ""]);
    else if (/^(Overdue|Past due|Was due)/.test(r)) facts.push(["Due", r, "late"]);
    else if ((m = r.match(/^((?:About )?[\d.]+%) of your grade(.*)$/))) facts.push(["Worth", m[1] + " of your grade" + m[2], ""]);
    else if (/^No grade weight yet/.test(r)) facts.push(["Worth", r, ""]);
    else if ((m = r.match(/^(.+) of work left(.*)$/))) facts.push(["Left", m[1].replace(/^About /, "about ") .replace(/^./, c => c.toUpperCase()) + " of work" + m[2], ""]);
    else if ((m = r.match(/^(\d+)% prepared, about (.+) of study left$/))) facts.push(["Left", "About " + m[2] + " of study (" + m[1] + "% prepared)", ""]);
    else if ((m = r.match(/^About (.+) of study left$/))) facts.push(["Left", "About " + m[1] + " of study", ""]);
    else notes.push(r);
  });
  return {notes, facts};
}
function planRow(x, i, showScore, noRank){
  const t = x.t, c = courseOf(t.courseId);
  // a short reason shows on the row; a long one would be cut off, so the row says "Why" and the reasons open below
  // (in Full Ranking the row ends in its due date, so "Due tomorrow" isn't also given as a reason)
  const rs = (x.reasons || []).filter(r => !showScore || !/^(Due (today|tomorrow|in \d+ days)|Overdue by \d+ days?)$/.test(r)), li = planLead(rs), lead0 = rs[li] || "", short = lead0.length <= 30, lead = short ? lead0 : rs.length ? "Why" : "", rest = short ? rs.filter((r, k) => k !== li) : rs;
  const key = (showScore ? (noRank ? "w" : "r") : "t") + "-" + t.id, open = !!(ui.planWhy && ui.planWhy[key]);
  const side = showScore ? `<span class="alloc rk-due${t.due && t.due < todayISO() ? " late" : ""}" title="${esc(relDue(t))}">${esc(dueShort(t))}</span>`
    : x.alloc > 0 ? `<span class="alloc" title="Time Today's Plan suggests for this today">${fmtHM(x.alloc)}<small class="alloc-l"> today</small></span>` : `<span class="alloc idle">Later</span>`;
  return `<li class="plan-row${open ? " why-open" : ""}" style="--c:${esc(colorOf(t.courseId))}">
    ${t.gt || t.xs ? `<span class="check gt-dot" aria-hidden="true"></span>` : `<button class="check" data-act="toggle" data-id="${esc(t.id)}" aria-label="Mark complete: ${esc(t.title)}">${CHECK}</button>`}
    <button class="plan-main" ${gtOpenAttrs(t)}${rs.length ? ` data-why="${esc(JSON.stringify(planWhyData(rs)))}"` : ""}><span class="task-title">${esc(t.title)}</span>${t.gt ? `<span class="pr-chip gt-chip" style="--c:${esc(t.gt.color)}" title="Group project: ${esc(t.gt.name)}">${GROUP_CARD_ICON()}<span>${esc(t.gt.name)}</span></span>` : ""}${c ? `<span class="pr-chip">${esc(courseLabel(c))}</span>` : ""}${MILESTONE(t.type) && window.SBPREP && SBPREP.chip ? SBPREP.chip(t) : ""}</button>${c ? `<span class="pr-chip pr-chip-out">${esc(courseLabel(c))}</span>` : ""}
    ${lead ? rest.length ? `<button class="pr-why${/^(Overdue|Past due)/.test(lead) ? " late" : ""}" data-act="plan-why" data-id="${esc(key)}" aria-expanded="${open}" aria-controls="pw-${esc(key)}" title="${short ? esc(lead) + ". " : ""}Show all ${rs.length} reasons"><span class="pr-lead">${esc(lead)}</span>${short ? `<span class="pr-n" aria-hidden="true">+${rest.length} more</span>` : `<svg class="pf-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>`}</button>` : `<span class="pr-why${/^(Overdue|Past due)/.test(lead) ? " late" : ""}"><span class="pr-lead">${esc(lead)}</span></span>` : `<span class="pr-why"></span>`}
    <span class="plan-side">${lmsGoBtn(t)}${!showScore ? (window.SBPRO && SBPRO.readBtn ? SBPRO.readBtn(t, "row") : "") || (window.SBPRESENT && SBPRESENT.rowBtn ? SBPRESENT.rowBtn(t) : "") : ""}${window.SBPREP ? SBPREP.matBtn(t) : ""}${!showScore && window.SBMOMENT ? SBMOMENT.rowBtn(t) : ""}${side}${showScore || !canDoNow(t) ? "" : `<button class="focus-go" data-act="pomo-task" ${focusAttrs(t)} aria-label="Start a focus session on ${esc(t.title)}" title="Start a focus session">${TOMATO}</button>`}${showScore || t.gt ? "" : `<button class="focus-go lt-go" data-act="log-time" data-id="${esc(planTaskId(t))}" aria-label="Log time on ${esc(t.title)}" title="Log time you worked on this">${CLOCK_IC}</button>`}</span>
    ${((sl, ws) => !showScore && ((sl && sl.length) || x.moved > 0.05 || ws) ? `<span class="pr-slot">${sl && sl.length ? `<b>${esc(availSlotText(sl))}</b>` : ""}${x.moved > 0.05 ? `${sl && sl.length ? " " : ""}<span class="mini">${esc(fmtHM(x.moved))} moved to a lighter day</span>` : ""}${ws}</span>` : "")(FOCUS && FOCUS.slotsBy ? FOCUS.slotsBy[t.id] : null, !showScore && window.SBWRITE && SBWRITE.planLine ? SBWRITE.planLine(t, x) : "")}
    ${!showScore && window.SBSMART && SBSMART.chipHtml ? SBSMART.chipHtml(t) : ""}
    ${rest.length ? `<ul class="pr-more" id="pw-${esc(key)}"${open ? "" : " hidden"}>${rest.map(r => `<li>${esc(r)}</li>`).join("")}</ul>` : ""}
  </li>`;
}
/* Today's Plan: the next two weeks */
const RB_DAYS = 14;
function weekAhead(F, inView){
  const today = todayISO(), all = Object.values(F.info).filter(x => inView(x) && x.t.status !== "done" && !x.t.xs && !x.t.dueFor);
  return Array.from({length: RB_DAYS}, (_, i) => {
    const iso = addDays(today, i), rows = all.filter(x => x.t.due === iso).sort((a, b) => dueDate(a.t) - dueDate(b.t));
    return {i, iso, rows, hours: rows.reduce((s, x) => s + (x.R || 0), 0)};
  });
}
// Deadline ribbon: a pin per thing due, spaced by day, labels on two rows that never overlap
function ribbonHtml(week, pick, late){
  const S = 1.5, pct = c => (c / RB_DAYS * 100).toFixed(3) + "%", at = (c, off) => `${pct(c)} + ${off}px`;
  const days = week.map(w => {
    const d = parse(w.iso), wd = d.getDay() === 0 || d.getDay() === 6, n = w.rows.length;
    const said = `${w.i === 0 ? "Today, " : ""}${fmtDate(w.iso)}: ${n ? `${n} due${fmtHM(w.hours) ? `, ${fmtHM(w.hours)} of work` : ""}` : "nothing due"}. Show only that day`;
    return `<li class="rb-col${w.i === 0 ? " is-today" : ""}${wd ? " is-wkend" : ""}"><button type="button" class="rb-day" data-act="plan-tile" data-id="d:${w.iso}" aria-pressed="${pick === "d:" + w.iso}" aria-label="${esc(said)}">${esc(w.i === 0 ? "Today" : d.toLocaleDateString(undefined, {weekday: "short"}))}<b>${d.getDate()}</b></button></li>`;
  }).join("");
  // x is in day columns from Today's left edge; same-day pins are nudged apart by off px
  const items = late.n ? [{late: true, x: -0.4, left: "var(--lead) / -2", aLeft: "var(--lead) / -2", lane: 1}] : [];
  week.forEach(w => w.rows.forEach((r, k, a) => { const off = Math.round((k - (a.length - 1) / 2) * Math.min(10, 36 / Math.max(1, a.length - 1))); items.push({r, w, x: w.i + 0.5, off, left: at(w.i + 0.5, off)}); }));
  // Two label rows: each label needs S columns clear, exams and quizzes get first pick, and near the right edge a label hangs left of its pin
  const rows = [[], []], more = {}, big = o => !o.late && MILESTONE(o.r.t.type);
  [...items].sort((p, q) => !!q.late - !!p.late || big(q) - big(p) || p.x - q.x).forEach(o => {
    o.flip = !o.late && o.x > RB_DAYS - S; o.a = o.flip ? o.x - S : o.x;
    o.lane = o.late ? 1 : [0, 1].find(l => rows[l].every(p => Math.abs(p.a - o.a) >= S));
    if (o.lane == null) { more[o.w.i] = (more[o.w.i] || 0) + 1; return; }
    o.aLeft = o.flip ? at(o.a, o.off) : o.left; rows[o.lane].push(o);
  });
  rows.forEach(l => l.sort((p, q) => p.a - q.a).forEach((o, k) => { const nx = l[k + 1]; o.maxw = o.flip ? `calc(${pct(S)} - 8px)` : `min(calc(${nx ? nx.aLeft : "100%"} - (${o.aLeft}) - 8px), 16rem)`; }));
  const pin = (o, cls, c) => `<i class="rb-dot${cls}" style="left:calc(${o.left});--c:${c}"></i>`;
  const stem = (o, c) => `<i class="rb-stem r${o.lane}" style="left:calc(${o.left});--c:${c}"></i>`;
  const pins = items.map(o => {
    if (o.late) return pin(o, " rb-late", "var(--late)") + stem(o, "var(--late)") + `<button type="button" class="rb-lb rb-late r1" data-act="plan-tile" data-id="late" aria-pressed="${pick === "late"}" style="left:calc(${o.left});max-width:${o.maxw}" aria-label="${esc(`${late.n} overdue. Show only the overdue`)}"><span class="rb-t"><b>${late.n}</b> late</span>${late.title ? `<small>${esc(late.title)}</small>` : ""}</button>`;
    const t = o.r.t, c = esc(colorOf(t.courseId)), big = MILESTONE(t.type), co = courseOf(t.courseId), h = fmtHM(o.r.R || 0);
    const sub = big || !h ? (co ? courseLabel(co) : t.type || "") : h;
    if (o.lane == null) return pin(o, big ? " rb-big" : "", c);
    return pin(o, big ? " rb-big" : "", c) + stem(o, c) + `<button type="button" class="rb-lb r${o.lane}${big ? " rb-big" : ""}${o.flip ? " rb-flip" : ""}" ${gtOpenAttrs(t)} style="left:calc(${o.left});max-width:${o.maxw};--c:${c}" title="${esc(t.title)}"><span class="rb-t">${esc(t.title)}</span>${sub ? `<small>${esc(sub)}</small>` : ""}</button>`;
  }).join("") + Object.entries(more).map(([i, n]) => { const iso = week[i].iso; return `<button type="button" class="rb-more" data-act="plan-tile" data-id="d:${iso}" style="left:${pct(+i + 0.5)}" aria-label="${esc(`${n} more due ${fmtDate(iso)}. Show only that day`)}">+${n}</button>`; }).join("");
  return `<div class="rb${late.n ? " has-late" : ""}${Object.keys(more).length ? " has-more" : ""}" role="group" aria-label="The next two weeks"><ol class="rb-days">${days}</ol><i class="rb-line" aria-hidden="true"></i><div class="rb-pins">${pins}</div></div>`;
}
/* Heads Up: everything Today's Plan wants you to know, in one block instead of a stack of cards.
   - Busy days ahead: they push more of the work into today than your usual pace, so it offers to add the difference.
   - Short of time before a deadline, and which work gives the fewest marks for the time (Not Today hides it for the day).
   - The gap between how ready you feel for your next exam and what your flashcards and quizzes say.
   - How an exam went: a short reflection once its mark is in (from any source: the mark sheet, school sync, Paste Grades).
   - Closed work (past due, late work not accepted): it gets no time, and is mentioned until you mark it done or tap Got It. */
const CLOSED_LS = "studyboard:closedSeen", BUSY_LS = "studyboard:busyHide", GAPHIDE_LS = "studyboard:gapHide", CRUNCH_LS = "studyboard:crunchHide";
const lsObj = k => { try { return JSON.parse(localStorage.getItem(k) || "{}") || {}; } catch (e) { return {}; } };
const pnIcon = k => ({warn: "!", late: "!", busy: "\u2191", ready: "%", wrap: "\u2713", ws: "\u270E", owl: "\u263E", ftg: "\u2197", finals: "\u2605"})[k] || "i";
// The busy days ahead, in words: "Tomorrow and Tuesday (Work)" (Heads Up and the Time Cushion sheet both say it)
function busyDaysTxt(b){
  const name = d => dayDiff(todayISO(), d.d) === 1 ? "Tomorrow" : parse(d.d).toLocaleDateString(undefined, {weekday: "long"});
  // days with the same reason say it once: "Monday and Wednesday (Shift at campus library)"
  const and = l => l.length > 1 ? l.slice(0, -1).join(", ") + " and " + l[l.length - 1] : l[0];
  const same = b.days.length > 1 && b.days[0].what && b.days.every(d => d.what === b.days[0].what);
  return {list: same ? and(b.days.map(name)) + ` (${b.days[0].what})` : and(b.days.map(d => name(d) + (d.what ? ` (${d.what})` : ""))), many: b.days.length > 1};
}
function planNotes(F, inView, crunchMain){
  const rows = [], today = todayISO();
  // Short of time comes first: it changes what to do today. Not Today hides it until tomorrow, or until another deadline is the short one
  const cid = F.crunch && F.crunch.t ? String(F.crunch.t.id) : "";
  if (crunchMain && cid && (() => { try { return localStorage.getItem(CRUNCH_LS) === today + "|" + cid; } catch (e) { return false; } })()) crunchMain = null;
  const b = F.busyAhead;
  // The Time Cushion pill beside Time Today is the one shortage figure on the page (92-cushion.js), and its dropdown makes room for it
  // (Make Today 8h, and what gives the fewest marks). While it says how short you are, this row doesn't say it a second way.
  const pillSays = !!(crunchMain && window.SBCUSH && SBCUSH.short && SBCUSH.short(F));
  const busy = b && !pillSays && (() => { try { return localStorage.getItem(BUSY_LS) !== today; } catch (e) { return true; } })() ? (() => {
    const w = busyDaysTxt(b);
    return {list: esc(w.list), many: w.many, acts: `<button class="btn small primary" data-act="today-set" data-id="${b.to}">Make Today ${fmtHM(b.to)}</button><button class="btn small" data-act="busy-hide"${crunchMain && cid ? ` data-id="${esc(cid)}"` : ""}>Not Today</button>`};
  })() : null;
  // Short of time and busy days ahead both ask for more time today: one row, one button
  if (pillSays) {}
  else if (crunchMain && busy) rows.push({k: "warn", main: `${crunchMain.head} ${busy.list} ${busy.many ? "are" : "is"} busy too, so add <b>${fmtHM(b.add)}</b> today.`, acts: busy.acts, cls: "pn-busy"});
  else if (crunchMain) rows.push({k: "warn", main: crunchMain.head + " " + crunchMain.tip, acts: cid ? `<button class="btn small" data-act="crunch-hide" data-id="${esc(cid)}">Not Today</button>` : ""});
  else if (busy) rows.push({k: "busy", main: `<b>Busy days ahead.</b> ${busy.list} ${busy.many ? "leave" : "leaves"} little study time, so add <b>${fmtHM(b.add)}</b> today.`, acts: busy.acts});
  // How ready you feel against your results, for the nearest exam with a clear gap (hidden for the day with Got It)
  const gh = lsObj(GAPHIDE_LS);
  const gap = Object.values(F.info).filter(x => MILESTONE(x.t.type) && !x.t.prepFor && x.t.status !== "done" && inView(x) && x.dl >= 0 && x.dl <= 14 && gh[x.t.id] !== today)
    .map(x => ({x, r: examReadiness(x.t)})).filter(o => o.r && o.r.gap).sort((a, z) => a.x.dl - z.x.dl)[0];
  if (gap) {
    const t = gap.x.t, r = gap.r, hasCards = t.courseId && deckListArr().some(d => d.courseId === t.courseId && d.cards.some(c => !c.draft && !c.suspended));
    rows.push({k: "ready", main: `<b>${esc(t.title)}</b> (${gap.x.dl === 0 ? "today" : gap.x.dl === 1 ? "tomorrow" : "in " + gap.x.dl + " days"}): ${r.gap > 0 ? `you feel ${r.self}% ready, but your results say about ${r.measured}%. Testing yourself on what you miss closes the gap fastest.` : `your results say about ${r.measured}%, more than the ${r.self}% you feel. You may be further along than you think.`}`,
      acts: `${hasCards && r.gap > 0 ? `<button class="btn small primary" data-act="fc-study-course" data-course="${esc(t.courseId)}">Test Yourself</button>` : ""}<button class="btn small" data-act="edit-task" data-id="${esc(t.id)}">Open</button><button class="btn small" data-act="gap-hide" data-id="${esc(t.id)}">Got It</button>`});
  }
  // A mark came in for an exam you haven't reflected on yet: asked on 3 days at most (SBWRAP.fresh)
  (window.SBWRAP && SBWRAP.pending ? SBWRAP.pending() : []).filter(t => inView({t}) && (!SBWRAP.fresh || SBWRAP.fresh(t))).slice(0, 2).forEach(t => {
    const m = SBWRAP.markOf(t);
    rows.push({k: "wrap", main: `<b>How did ${esc(t.title)} go?</b> You got ${m}%. A quick look back helps next time.`,
      acts: `<button class="btn small primary" data-act="ewr-open" data-id="${esc(t.id)}">Reflect</button><button class="btn small" data-act="ewr-skip" data-id="${esc(t.id)}">Skip</button>`});
  });
  const seen = lsObj(CLOSED_LS), closed = Object.values(F.info).filter(x => x.dead && !x.fixed && !x.t.gt && inView(x) && x.t.status !== "done" && !seen[x.t.id]).sort((a, z) => z.dueMs - a.dueMs);
  closed.slice(0, 2).forEach(x => { const t = x.t, c = courseOf(t.courseId);
    rows.push({k: "late", main: `<button class="link-btn" data-act="edit-task" data-id="${esc(t.id)}">${esc(t.title)}</button> is past due, and late work isn't accepted <span class="mini">(due ${esc(fmtDate(t.due))}${c ? " · " + esc(courseLabel(c)) : ""})</span>. It isn't in today's plan. Talk to your instructor if you still want to hand it in.`,
      acts: `<button class="btn small" data-act="toggle" data-id="${esc(t.id)}">Mark Done</button><button class="btn small" data-act="closed-ok" data-id="${esc(t.id)}">Got It</button>`}); });
  if (closed.length > 2) rows.push({k: "late", main: `${closed.length - 2} more past due with no late work accepted, on the Task Board.`});
  // A course well below its goal: Fix This Grade, while it can be used (99-fix-grade.js)
  { let f = null; try { f = window.SBFIX && SBFIX.planNote ? SBFIX.planNote() : null; } catch (e) { f = null; } if (f) rows.push(f); }
  // Night owls: opened in the last hour of the study day, or after it ended, on 3 days in two weeks, while the day ends by midnight
  { const o = owlNote(); if (o) rows.push(o); }
  // Writing Studio: a paper due soon whose saved draft hasn't been checked since it changed; else, on the free plan, this term's free
  // paper offered for an essay coming up (one row at most)
  { const w = window.SBWRITE && SBWRITE.planNote ? SBWRITE.planNote(t => inView({t})) : null; if (w) rows.push(w); }
  // Finals season on the free plan, once a term: the free Mock Exam, or Pro once it's spent (99-mock-exam.js)
  { let f = null; try { f = window.SBMOCK && SBMOCK.finalsNote ? SBMOCK.finalsNote(t => inView({t})) : null; } catch (e) { f = null; } if (f) rows.push(f); }
  return rows;
}
// The study day ends at 11 PM until it's changed (Schedule Settings > Study Time), so a student who studies late got plans for only part
// of their evening. Each open in the day's last hour or after its end (until 5 AM) is noted (studyboard:lateOpens, the evening's date and
// the minute); on 3 such days in 14, Heads Up offers once to move the end to an hour after their latest open (1:00 to 2:00 AM).
// Not Now keeps it quiet for 30 days (studyboard:owlAsked); an end already past midnight never asks.
const OWL_LS = "studyboard:lateOpens", OWL_ASK = "studyboard:owlAsked";
function owlNote(now){
  now = now || new Date();
  let sd; try { sd = studyDay(now); } catch (e) { return null; }
  if (!sd || sd.end > 1440) return null;
  const m = now.getHours() * 60 + now.getMinutes(), late = m >= sd.end - 60 || m < 300, day = m < 300 ? addDays(todayISO(), -1) : todayISO(), rel = m < 300 ? m + 1440 : m;
  let list = []; try { list = JSON.parse(localStorage.getItem(OWL_LS) || "[]") || []; } catch (e) { list = []; }
  list = Array.isArray(list) ? list.filter(x => x && typeof x === "object") : [];
  if (late) { const e = list.find(x => x.d === day); if (e) e.m = Math.max(e.m, rel); else list.push({d: day, m: rel}); }
  const from = addDays(todayISO(), -14); list = list.filter(x => x && x.d >= from);
  try { localStorage.setItem(OWL_LS, JSON.stringify(list)); } catch (e) {}
  if (list.length < 3) return null;
  try { const a = localStorage.getItem(OWL_ASK); if (a && a > addDays(todayISO(), -30)) return null; } catch (e) {}
  const to = Math.min(1560, Math.max(1500, Math.ceil((Math.max(...list.map(x => x.m)) + 60) / 60) * 60)), lbl = to === 1500 ? "1:00 AM" : "2:00 AM";
  return {k: "owl", main: `<b>You often study late.</b> Your day ends at ${owlClock(sd.end)}, so plans leave out your evening. Move the end of your day to ${lbl}?`,
    acts: `<button class="btn small primary" data-act="owl-move" data-id="${to}">Move to ${lbl}</button><button class="btn small" data-act="owl-hide">Not Now</button>`};
}
const owlClock = mins => { const h = Math.floor(mins / 60) % 24, mm = mins % 60; return `${h % 12 || 12}:${String(mm).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
hook("act", (act, el, id) => {
  if (act === "owl-move") { const a = availState(), to = Number(id) % 1440; availCommit({blocks: availBlocks(), cfg: Object.assign({}, a.cfg, {dayEnd: to})}, `Your day now ends at ${owlClock(Number(id))}`); try { localStorage.setItem(OWL_ASK, todayISO()); } catch (e) {} return true; }
  if (act === "owl-hide") { try { localStorage.setItem(OWL_ASK, todayISO()); } catch (e) {} scheduleRender(); toast("OK. You can change it any time in Schedule Settings."); return true; }
});
function planNotesHtml(F, inView, crunchMain){
  const rows = planNotes(F, inView, crunchMain); if (!rows.length) return "";
  // Heads Up suggests, so its buttons are all outlined: each row's own main button (some come from other files) loses its blue here
  rows.forEach(r => { if (r.acts) r.acts = r.acts.replace(/class="btn small primary"/g, 'class="btn small"'); });
  return `<section class="plan-notes" aria-label="Heads up"><h3 class="pn-h">Heads Up</h3><ul>${rows.map(r => `<li class="pn pn-${r.k}${r.cls ? " " + r.cls : ""}"><span class="pn-ic" aria-hidden="true">${pnIcon(r.k)}</span><span class="pn-main">${r.main}</span>${r.acts ? `<span class="pn-acts">${r.acts}</span>` : ""}</li>`).join("")}</ul></section>`;
}
// Short of time: which tasks give the fewest marks for the time
function dropTxt(F){
  const d = F.drop; if (!d || !d.items.length) return "";
  const its = d.items.slice(0, 2).map(x => { const sw = shownWeight(x.t); return `<b>${esc(x.t.title)}</b> (${sw ? `${sw.est ? "about " : ""}${Math.round(sw.w * 10) / 10}% of your grade` : "no grade weight yet"}, about ${fmtHM(x.R)} of work)`; });
  return `Fewest marks for the time: ${its.join(" and ")}. ${d.items.length === 1 ? "It's" : "They're"} planned last, so you could do a quick version, ask for an extension, or add study time.`;
}
// Time Today's control, for the row with Today's Plan / Task Board on wider screens (set by focusHtml; phones keep it in the plan box)
let PLAN_HOURS = "";
function focusHtml(){
  const F = FOCUS || computeFocus();
  const inView = x => inFilter(x.t) && matchesQ(x.t);
  const ranked = F.ranked.filter(inView);
  const workable = ranked.filter(x => !x.fixed);
  const todayList = workable.filter(x => x.alloc > 0);
  ui.focusOpen = true;
  const offToday = dayIsOff(todayISO());
  let hero = null; if (ui.focusOpen && !offToday) { try { hero = nextUp(F); } catch (e) { hero = null; } }
  const heroId = hero ? hero.x.t.id : "";
  const pastFixed = Object.values(F.info).filter(x => x.fixed && inView(x) && x.t.status !== "done" && x.dl < 0).sort((a, b) => b.dl - a.dl);
  // a missed Exam Prep session isn't late work (it costs no marks): it waits with the rest, not in the overdue count
  const lateRows = workable.filter(x => (x.dl < 0 || x.past) && !prepExam(x.t)), soonRows = workable.filter(x => !(x.alloc > 0));
  const overdue = lateRows.length + pastFixed.length, queued = soonRows.length;
  const week = weekAhead(F, inView), pickDay = /^d:/.test(ui.planTile || "") ? week.find(w => w.iso === ui.planTile.slice(2)) : null;
  if ((ui.planTile === "late" && !overdue) || (/^d:/.test(ui.planTile || "") && !pickDay) || (ui.planTile && ui.planTile !== "late" && !/^d:/.test(ui.planTile))) ui.planTile = "";
  const pick = ui.planTile || "";
  // when Do This Next is the only task with time today, the list shows what comes after it ("Then") instead of nothing
  const todayBase = todayList.some(x => x.t.id !== heroId);
  const base = pick === "late" ? lateRows : pickDay ? pickDay.rows : offToday ? [] : todayBase ? todayList : workable, rowsAll = pick ? base : base.filter(x => x.t.id !== heroId);
  const cap = pick || (todayBase && ui.planAllToday) ? rowsAll.length : todayBase ? 5 : 3;
  const show = rowsAll.slice(0, cap), hiddenToday = !pick && todayBase ? rowsAll.slice(show.length) : [];
  const sum = [];
  if (todayList.length) sum.push(`<b>${fmtHM(todayList.reduce((s, x) => s + x.alloc, 0))}</b> planned across ${todayList.length} task${todayList.length === 1 ? "" : "s"}`);
  if (overdue) sum.push(`<span class="late"><b>${overdue}</b> overdue</span>`);
  const pastHtml = pastFixed.length && (!pick || pick === "late") ? `<div class="plan-past" role="region" aria-label="Past exams and quizzes"><ul>${pastFixed.slice(0, 3).map(x => { const t = x.t, c = courseOf(t.courseId); return `<li style="--c:${esc(colorOf(t.courseId))}"><span class="pp-q">Did you take <button class="link-btn" data-act="edit-task" data-id="${esc(t.id)}">${esc(t.title)}<span class="pp-qm">?</span></button><span class="mini">${x.dl === -1 ? "Yesterday" : esc(fmtDate(t.due))}${c ? " · " + esc(courseLabel(c)) : ""}</span></span><span class="pp-acts"><button class="btn small primary" data-act="toggle" data-mark="1" data-id="${esc(t.id)}">Mark Done</button><button class="btn small" data-act="move-date" data-id="${esc(t.id)}">Move Date</button></span></li>`; }).join("")}</ul>${pastFixed.length > 3 ? `<p class="mini">${pastFixed.length - 3} more past ${pastFixed.length - 3 === 1 ? "exam or quiz is" : "exams or quizzes are"} on the <button type="button" class="link-btn" data-act="bview" data-id="board">Task Board</button>.</p>` : ""}</div>` : "";
  // After a term ends: one calm card in place of weeks-old work (CO4), with the way to wrap the term up
  const overN = (F.over || []).filter(t => inFilter(t) && matchesQ(t)).length, endC = F.overEnded || [];
  const termHtml = overN && !pick ? `<div class="plan-term" role="region" aria-label="Term over"><span class="pt-q"><b>${F.overAll ? "Looks like your term ended." : esc(endC.length === 1 ? `${courseLabel(endC[0])} has ended.` : `${endC.length} of your courses have ended.`)}</b><span class="mini">${overN} past-due item${overN === 1 ? "" : "s"} from ${F.overAll ? "it" : endC.length === 1 ? "it" : "them"} ${overN === 1 ? "is" : "are"} left out of your plan. ${F.overAll ? "Wrap it up to archive the old work and save the term's grades." : "They're still on the Task Board."}</span></span><span class="pp-acts">${F.overAll ? `<button class="btn small primary" data-act="new-term">Wrap Up This Term</button>` : ""}${endC[0] ? `<button class="btn small" data-act="cls-dates" data-cid="${esc(endC[0].id)}">Change Term Dates</button>` : ""}</span></div>` : "";
  const fixedEv = Object.values(F.info).filter(x => x.fixed && inView(x) && x.t.status !== "done" && x.dl >= 0 && x.dl <= 7).sort((a, b) => dueDate(a.t) - dueDate(b.t)).slice(0, 3);
  const fixedHtml = fixedEv.length ? `<div class="plan-fixed" role="region" aria-label="Exams and quizzes on the calendar"><h3 class="plan-sub">On the Calendar</h3><ul>${fixedEv.map(x => { const t = x.t, e = remoteOf(t), c = courseOf(t.courseId); return `<li style="--c:${esc(colorOf(t.courseId))}"><button class="plan-main" data-act="edit-task" data-id="${esc(t.id)}"><span class="task-title">${esc(t.title)}</span>${c ? `<span class="pf-course">${esc(courseLabel(c))}</span>` : ""}</button><span class="pf-when">${x.dl === 0 ? "Today" : x.dl === 1 ? "Tomorrow" : esc(fmtShort(t.due))}${t.time ? " " + esc(fmtTime(t.time)) : ""}</span><span class="rx-chip${e.v ? "" : " unk"}" title="${esc(e.v === "no" ? "Taken in person, so it is not suggested as something to do now." : "Not confirmed as take-home, so it is not suggested as something to do now. Open it to say where it is taken.")}">${e.v === "no" ? "In Person" : "Not Sure"}</span></li>`; }).join("")}</ul></div>` : "";
  if (queued) sum.push(`${queued} more lined up for the coming days`);
  const dropT = dropTxt(F);
  // a day off plans no study time on purpose: no "short of time" warning and no Time Today control that day
  // Short and to the point: "About 8h short for what's due by tomorrow at 4h a day." then what to do
  const warnBy = F.crunch ? (d => d === todayISO() ? "today" : d === addDays(todayISO(), 1) ? "by tomorrow" : "by " + esc(fmtDate(d)))(F.crunch.t.due) : "";
  const warn = F.crunch && inView(F.crunch) && !offToday ? {head: `About <b>${fmtHM(F.crunch.behind)}</b> short for what's due ${warnBy} ${Math.abs((F.thSet == null ? F.dh : F.thSet) - F.dh) < 0.01 ? `at ${fmtHM(F.dh)} a day` : `with ${fmtHM(F.thSet)} today and ${fmtHM(F.dh)} a day after`}.`, tip: dropT || "Add time, start sooner, or ask your instructor early."} : null;
  const nBlk = F.blocked.filter(inView).length, nLater = F.later.filter(inView).length;
  // Open tasks with no due date can't be ranked; Full Ranking ends with a line that lists them
  const nUndated = tasksArr().filter(t => t.status !== "done" && !t.due && inFilter(t) && matchesQ(t)).length;
  // Only work that starts later (a new student's first task, say): say so, rather than "nothing due yet"
  const laterOnes = !todayList.length && !overdue && !queued ? F.later.filter(inView).map(x => x.t).sort((a, b) => String(a.start || "").localeCompare(String(b.start || ""))) : [];
  const laterSum = !laterOnes.length ? "" : laterOnes.length === 1 && laterOnes[0].start ? `Nothing needs work today. ${esc(laterOnes[0].title)} starts ${esc(fmtDate(laterOnes[0].start))}${laterOnes[0].due ? ` (due ${esc(fmtDate(laterOnes[0].due))})` : ""}.`
    : `Nothing needs work today. ${laterOnes.length === 1 ? "Your task starts" : `${laterOnes.length} tasks start`} later: see Not Started Yet below.`;
  // Every task is ticked off: say so, not "Nothing due yet" (it read as if the tasks had vanished)
  const allDone = !laterSum && (all => all.length > 0 && all.every(t => t.status === "done"))(tasksArr().filter(t => inView({t})));
  const more = ranked.length > show.length + (heroId ? 1 : 0) || nBlk || nLater || nUndated;
  const listLabel = pick === "late" ? "Overdue" : pickDay ? (pickDay.i === 0 ? "Due Today" : "Due " + esc(fmtDate(pickDay.iso))) : heroId ? (show.some(x => x.alloc > 0) ? "Also Today" : "Then") : "";
  let spare = ""; if (ui.focusOpen && !offToday && !heroId && !show.length && !pick) { try { spare = nextUpSpare(F, inView); } catch (e) { spare = ""; } }
  const skipped = !heroId && ui.skipNext && ui.skipNext.day === todayISO() && ui.skipNext.ids.length ? `<p class="nu-skipped mini">You skipped every suggestion for now. <button class="link-btn" data-act="nu-back">Go Back</button></p>` : "";
  const foot = (k, label, open) => `<button class="pf-link" data-act="plan-sec" data-id="${k}" aria-expanded="${open}" aria-controls="plan-${k}">${label}<svg class="pf-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`;
  const moreOpen = !!ui.planMore, howOpen = !!ui.planHow;
  let extraHtml = "";
  if (ui.focusOpen) {
    const fcN = allDueCount(), parts = [];
    const prepH = window.SBPREP ? SBPREP.todayHtml() : "", presH = window.SBPRESENT && SBPRESENT.todayHtml ? SBPRESENT.todayHtml() : "", headH = headsHtml(), insH = insightsHtml();
    const fcH = fcN ? `<div class="plan-fc">${FC_ICON}<span><b>${fcN}</b> flashcard${fcN === 1 ? "" : "s"} due for review</span><button class="btn small" data-act="fc-review-all">Review</button></div>` : "";
    if (prepH) parts.push("Exam Prep"); if (presH) parts.push("Rehearse"); if (headH) parts.push("Heads Up"); if (insH) parts.push("Suggestions"); if (fcH) parts.push(fcN + " Flashcard" + (fcN === 1 ? "" : "s") + " Due");
    if (parts.length) extraHtml = `<details class="plan-extra" id="planExtra"${ui.planExtraOpen ? " open" : ""}><summary><span class="pe-t">More for Today<i class="pe-dot" aria-hidden="true" style="margin-left:7px"></i></span><span class="pe-s">${esc(parts.join(", "))}</span></summary><div class="pe-b">${fcH}${prepH}${presH ? `<div class="pp-today prg-todays">${presH}</div>` : ""}${headH}${insH}</div></details>`;
  }
  const planH = todayList.reduce((s, x) => s + x.alloc, 0), freeMin = F.avail && F.avail.show && F.avail.res ? (F.avail.res.windows || []).reduce((s, w) => s + (w.min || 0), 0) : null;
  const hoursTitle = F.doneToday >= 0.25 ? `${fmtMins(F.doneToday * 60)} done so far, ${fmtHM(F.th)} left` : planH && Math.abs(planH - F.thSet) >= 0.25 ? `${fmtHM(planH)} of tasks planned` : "";
  const planTile = offToday ? "" : `<div class="pt-stat pt-hours" role="group" aria-label="Study time today"><div class="pt-adj"><button class="icon-btn sm" data-act="today-h" data-id="-0.5" aria-label="Less time today">−</button>${hcValue(F, hoursTitle)}<button class="icon-btn sm" data-act="today-h" data-id="0.5" aria-label="More time today">+</button></div><span>Planned Today</span>${freeMin != null ? `<span class="pt-free">${esc(fmtHM(freeMin / 60) || "0m")} free left</span>` : ""}</div>`;
  const ptStats = todayList.length || overdue || queued ? `<div class="pt-stats">${planTile}${ribbonHtml(week, pick, {n: overdue, title: ((lateRows[0] || pastFixed[0]) || {t: {}}).t.title || ""})}</div>` : "";
  return `<section class="focus plan" aria-label="Today's Plan">
    ${ui.focusOpen && window.SBPRO && SBPRO.recapHtml ? SBPRO.recapHtml() : ""}
    ${ui.focusOpen && window.SBLOOK && SBLOOK.todayHtml ? SBLOOK.todayHtml() : ""}
    ${ui.focusOpen && window.SBTEACH && SBTEACH.offerHtml ? SBTEACH.offerHtml() : ""}
    <div class="focus-head"><div class="fh-txt"><h2><span>Today's Plan</span></h2>${ptStats}<div class="focus-sum${ptStats ? " pt-sr" : ""}">${sum.join(", ") || (fixedEv.length ? "No assignments due yet, just what's on the calendar below." : F.overAll && overN ? "Nothing left to plan this term." : laterSum || (allDone ? "All done. Everything on your list is ticked off." : "Nothing due yet. Add tasks with due dates to get a plan."))}</div>${F.gapWhy && F.gapWhy.length && !offToday ? ((F.gapWhy.chips || []).length === F.gapWhy.length ? `<span class="pt-sr">${F.gapWhy.map(esc).join(" ")}</span>` : `<p class="plan-gap">${F.gapWhy.map(esc).join(" ").replace(/your end of day|Your study day ended at [^.]+/, m => `<button type="button" class="link-btn" data-act="sch-settings" title="Change when your study day ends">${m}</button>`)}</p>`) : ""}</div>
      ${(hoursBar => { PLAN_HOURS = hoursBar; return `<div class="fh-ctl${ptStats ? " fh-chip has-stats" : ""}${autoChipHtml() ? "" : " fh-only-hours"}">${hoursBar}${autoChipHtml()}</div>`; })(offToday ? "" : `<div class="hours-ctl" role="group" aria-label="Study time available today"><span class="mini">Time Today</span><span class="hc-row"><button class="icon-btn sm" data-act="today-h" data-id="-0.5" aria-label="Less time today">−</button>${hcValue(F, hoursTitle)}<button class="icon-btn sm" data-act="today-h" data-id="0.5" aria-label="More time today">+</button></span></div>`)}</div>
    ${ui.focusOpen ? `${window.SBAUTOPILOT ? SBAUTOPILOT.lineHtml() : ""}${window.SBPRO ? SBPRO.todayHtml() : ""}${dayTimelineHtml(F, todayList, heroId)}${nextUpHtml(F, hero)}${skipped}${spare}${planNotesHtml(F, inView, warn)}${termHtml}${pastHtml}${availStripHtml(F)}
      ${show.length ? `${listLabel ? `<h3 class="plan-sub" id="planListLbl">${listLabel}</h3>` : ""}<ol class="plan-list"${listLabel ? ' aria-labelledby="planListLbl"' : ""}>${show.map((x, i) => planRow(x, i)).join("")}</ol>${ui.planAllToday && rowsAll.length > 5 ? `<button type="button" class="pf-link plan-rows" data-act="plan-rows" aria-expanded="true">${esc(tr("plan.fewerRows", "Show fewer"))}</button>` : ""}${hiddenToday.length ? `<button type="button" class="pf-link plan-rows" data-act="plan-rows" aria-expanded="false">${esc(trn("plan.moreRows", hiddenToday.length, "{n} more task today, {time} | {n} more tasks today, {time}", {time: fmtHM(hiddenToday.reduce((t, x) => t + x.alloc, 0))}))}</button>` : ""}` : pickDay ? `<p class="focus-sum" style="margin-top:10px">Nothing due that day.</p>` : heroId || spare || pick || offToday || termHtml || laterSum || allDone ? "" : `<p class="focus-sum" style="margin-top:10px">Nothing to work on right now.</p>`}${pick ? `<button type="button" class="pf-link plan-rows" data-act="plan-tile" data-id="">Back to Today's Plan</button>` : ""}
      ${fixedHtml}
      ${extraHtml}
      ${window.SBDAYWRAP && !pick ? SBDAYWRAP.rowHtml(F) : ""}
      <div class="plan-foot"><div class="pf-toggles">${more ? foot("more", `Full Ranking${nBlk ? `, Waiting <i class="pe-dot">${nBlk}</i>` : ""}${nLater ? `${nBlk ? "" : ","} Coming Up <i class="pe-dot">${nLater}</i>` : ""}`, moreOpen) : ""}${foot("how", "How This Is Ranked", howOpen)}</div>${window.SBAUTOPILOT ? SBAUTOPILOT.offBtn() : ""}</div>
      ${more ? `<div class="plan-more" id="plan-more" role="region" aria-label="Full Ranking"${moreOpen ? "" : " hidden"}>
        <p class="plan-cap">Everything open, in the order to do it, with when each one is due. A row's reasons say why it's there.</p>
        <ol class="plan-list">${ranked.map((x, i) => planRow(x, i, true)).join("")}</ol>
        ${nBlk ? `<h3 class="fsec">Waiting on Another Task</h3><ul class="plan-list">${F.blocked.filter(inView).map((x, i) => planRow(x, i, true, true)).join("")}</ul>` : ""}
        ${nLater ? `<h3 class="fsec">Not Started Yet</h3><ul class="plan-list">${F.later.filter(inView).map((x, i) => planRow(x, i, true, true)).join("")}</ul>` : ""}
        ${nUndated ? `<p class="plan-cap plan-undated"><button type="button" class="link-btn" data-act="undated-open">No Date Yet (${nUndated})</button> These aren't ranked until they have a due date.</p>` : ""}
      </div>` : ""}
      <div class="plan-how" id="plan-how" role="region" aria-label="How This Is Ranked"${howOpen ? "" : " hidden"}>
        <ul class="plan-how-list">
          <li><b>Soonest deadline first.</b> Big tasks start early.</li>
          <li><b>Due today and late work</b> jump ahead, most of all work that loses marks each day.</li>
          <li><b>Grade weight</b> breaks ties between similar deadlines.</li>
          <li><b>Then</b> your priority, tasks you've started, short or hard tasks, and tasks others wait on.</li>
          <li><b>Exams</b> get study time from 1 to 2 weeks before (half that for quizzes).</li>
          <li><b>Today's time</b> is spread over the free time left before each deadline.</li>
          <li><b>Do This Next</b> is the best fit for right now.</li>
        </ul>
        <p>Set your study hours in Settings.${aiWho() ? ` ${esc(aiWho())} uses this ranking for its suggestions.` : ""}${AUTO_ON ? " Automatic AI also reviews your list a few times a day." : ""}</p>
      ${accOf() ? accOf().howHtml() : ""}
      <${"!--"}plan-how-end--></div>` : ""}
  </section>`;
}
// A window left open overnight moves to the new day: Today's Plan, "due today" badges and the calendar redraw when the
// date changes (checked every minute, and when the app comes back to the front). Not while you're typing in the page.
{ let day = todayISO();
  const roll = () => {
    if (document.hidden || todayISO() === day) return;
    const a = document.activeElement;
    if (a && a.closest && a.closest("#view") && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return;
    const was = day; day = todayISO();
    if (ui.calDay === was) { ui.calDay = day; ui.calMonth = day.slice(0, 7) + "-01"; }
    scheduleRender();
  };
  setInterval(roll, 60000); document.addEventListener("visibilitychange", roll); addEventListener("focus", roll); }

