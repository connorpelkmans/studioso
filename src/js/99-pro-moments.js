/* ===== module: 99-pro-moments.js ===== */
/* Pro moments: Pro features offered where the student already is, at the moment they'd help, instead of only in lists and menus.
   - On Today's Plan, in the row it helps with (or in Do This Next when that's where the task is) (a small button beside the row's own, like Teach It Back on a study session):
       Mock Exam on an exam with a Prep Plan, 2 to 14 days away, that hasn't had a mock yet (on the exam's row or one of its study
       sessions, whichever comes first in the plan)
       Solve on the first homework-like task due today or tomorrow (not an essay, reading or project), with AI available
   - A card at the top of the Board while a class on the student's schedule is on (from 10 minutes before it starts):
       "PHYS 101 is on now. Record it, and get a transcript and a summary when class ends."
   What keeps them from being pushy:
   - They are discovery, not ads: each stops for good once the feature has been used, or after it has been seen on 7 days
     (the lecture card after 3 classes), or when the student says Not Now (the card) twice. They never return after that.
   - Never to a free plan with no free use of that feature left (that would only be an ad), never with a price or a Get Pro button:
     each opens the feature itself. Free use left shows as "1 free" in the button's label for screen readers and its tooltip.
   - The card is the only card it adds, and it gives way to every other Board card (Getting Started, the semester and backups cards),
     to any open sheet or popup, and, on the free plan, for a day after any Pro sheet or pitch (studyboard:proShownAt, as offers do).
   - Not in a guest preview, Exam Mode or Essentials.
   Kept in settings (moments), so another device doesn't start over. The pure rules are between MOMENTS-START and MOMENTS-END
   and unit tested in tests/pro-moments.test.js; tests/pro-moments.e2e.js checks them in the app. */
(() => {
/*MOMENTS-START*/
const MOMENTS = (() => {
  const DAY = 864e5, SEEN_DAYS = 7, CLASSES = 3, NOT_NOW = 2;
  const dayNum = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ""); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / DAY : NaN; };
  const daysTo = (due, today) => dayNum(due) - dayNum(today);
  // still being discovered: not used, not turned off, and seen on fewer than SEEN_DAYS days (today counts once)
  function open(rec, today, max){
    rec = rec || {}; if (rec.used || rec.off) return false;
    const days = Array.isArray(rec.days) ? rec.days : [];
    return days.includes(today) || days.length < (max || SEEN_DAYS);
  }
  // the day it was seen, added once
  const seen = (rec, today) => { rec = Object.assign({}, rec); const d = Array.isArray(rec.days) ? rec.days.slice() : []; if (!d.includes(today)) d.push(today); rec.days = d.slice(-30); return rec; };
  // a task that's worked as problems: not an essay, a reading, a project or a talk
  const NOT = /\b(essay|paper|report|presentation|present|reading|read|draft|poster|reflection|journal|portfolio|proposal|outline|bibliography|interview|video|discussion post|forum|survey|attendance)\b/i;
  const YES = /\b(homework|hw\d*|problems?|problem set|p-?set|ps\s?\d+|worksheet|exercises?|questions?|practice|assignment|lab|tutorial|calc\w*|equations?|chapter \d+|ch\.? ?\d+|section \d+|webassign|mastering|aleks|connect)\b/i;
  function solveLike(t){
    if (!t || t.status === "done" || t.prepFor || !t.due) return false;
    if (!["Assignment", "Lab", "Other"].includes(t.type)) return false;
    const s = String(t.title || "") + " " + String(t.notes || "").slice(0, 200);
    return !NOT.test(t.title || "") && YES.test(s);
  }
  const solveDue = (t, today) => { const n = daysTo(t.due, today); return n >= 0 && n <= 1; };
  // an exam with a plan, 2 to 14 days away, with no mock yet
  const mockDue = (t, today, hasPlan) => !!t && t.status !== "done" && !t.prepFor && !t.mock && hasPlan && (n => n >= 2 && n <= 14)(daysTo(t.due, today));
  // the lecture card: a class on now (from 10 minutes before to its end), not answered for this class, and fewer than CLASSES shown
  const mins = s => { const [h, m] = String(s || "").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
  const classOn = (o, nowMin) => !!o && !!o.start && nowMin >= mins(o.start) - 10 && nowMin < mins(o.end || o.start) + (o.end ? 0 : 50);
  function lectureCard(rec, key){
    rec = rec || {}; if (rec.used || rec.off || (Number(rec.no) || 0) >= NOT_NOW) return false;
    const ks = Array.isArray(rec.classes) ? rec.classes : [];
    if (rec.no && rec.lastNo === key) return false;
    return ks.includes(key) || ks.length < CLASSES;
  }
  const shownClass = (rec, key) => { rec = Object.assign({}, rec); const k = Array.isArray(rec.classes) ? rec.classes.slice() : []; if (!k.includes(key)) k.push(key); rec.classes = k.slice(-10); return rec; };
  return {SEEN_DAYS, CLASSES, NOT_NOW, daysTo, open, seen, solveLike, solveDue, mockDue, classOn, lectureCard, shownClass};
})();
/*MOMENTS-END*/

const DAY = 864e5;
const S = () => (state.settings && state.settings.moments && typeof state.settings.moments === "object") ? state.settings.moments : {};
const put = (id, rec) => { state.settings = Object.assign({}, state.settings, {moments: Object.assign({}, S(), {[id]: rec})}); try { saveSettings(); } catch (e) {} };
const plan = () => (typeof PLAN !== "undefined" && PLAN ? PLAN : null);
const locked = () => { try { return !!(window.SBPRO && SBPRO.locked()); } catch (e) { return false; } };
const freeLeft = kind => { try { return plan() && plan().runsLeft ? plan().runsLeft(kind) : 0; } catch (e) { return 0; } };
const num = k => { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } };
const aiHere = () => { try { const t = typeof aiProGet === "function" ? aiProGet() : null; return !!(t && t.on && t.tier === "trial") || aiReady(); } catch (e) { return false; } };
// not now: a guest preview, Exam Mode, Essentials
function quiet(){
  try { if (typeof inPreview === "function" && inPreview()) return true; } catch (e) {}
  try { if (window.SBEXAM && SBEXAM.current && SBEXAM.current()) return true; } catch (e) {}
  try { if (window.SBESS && SBESS.on()) return true; } catch (e) {}
  return false;
}
// may this feature be offered: on Pro or the free weeks, or with free use of it left
const offerable = kind => !locked() || freeLeft(kind) > 0;
const freeTag = kind => locked() ? `, ${freeLeft(kind)} free` : "";

/* the buttons on Today's Plan rows: at most one Mock Exam and one Solve on a render */
let shownMock = false, shownSolve = false, pend = {};
function rowBtn(t){
  if (!t || quiet()) return "";
  const today = todayISO(), M = S();
  try {
    // on the exam's row, or on one of its study sessions (where students are most days before it), unless that session already has a button
    const ex = typeof MILESTONE === "function" && MILESTONE(t.type) && !t.prepFor ? t : t.prepFor && t.status !== "done" ? state.tasks[t.prepFor] : null;
    if (!shownMock && ex && window.SBMOCK && !(t.prepFor && window.SBPREP && SBPREP.matBtn(t)) && offerable("mock") && MOMENTS.open(M.mock, today)
      && MOMENTS.mockDue(ex, today, allTasks().some(s => s.prepFor === ex.id))) {
      shownMock = true; pend.mock = true;
      return `<button type="button" class="btn small pp-open pm-btn" data-act="pm-go" data-kind="mock" data-id="${esc(ex.id)}" title="Sit a timed mock exam for ${esc(ex.title)}, marked by topic${esc(freeTag("mock"))}" aria-label="Mock Exam for ${esc(ex.title)}${esc(freeTag("mock"))}">Mock Exam</button>`;
    }
    if (!shownSolve && window.SBSOLVE && MOMENTS.solveLike(t) && MOMENTS.solveDue(t, today) && aiHere() && offerable("solve") && MOMENTS.open(M.solve, today)) {
      shownSolve = true; pend.solve = true;
      return `<button type="button" class="btn small pp-open pm-btn" data-act="pm-go" data-kind="solve" data-id="${esc(t.id)}" title="Stuck on a question? Photograph it and get it worked step by step${esc(freeTag("solve"))}" aria-label="Stuck on ${esc(t.title)}? Solve a problem from a photo${esc(freeTag("solve"))}">Stuck?</button>`;
    }
  } catch (e) {}
  return "";
}

/* the lecture card: a class on the schedule is on now */
function classNow(){
  try {
    const today = todayISO(), d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    const o = schOccurrences(today, today).filter(x => x.type === "meet" && !x.skipped && x.c).find(x => MOMENTS.classOn(x, m));
    return o ? {c: o.c, key: `${o.c.id}|${today}|${o.start}`, title: o.title || ""} : null;
  } catch (e) { return null; }
}
function cardHtml(){
  if (quiet() || !window.SBPRO || !offerable("lecture")) return "";
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return "";
  if (locked() && Date.now() - num("studyboard:proShownAt") < DAY) return "";
  const x = classNow(); if (!x || !MOMENTS.lectureCard(S().lecture, x.key)) return "";
  pend.lecture = x.key;
  const name = courseLabel(x.c);
  return `<section class="sem-card-b pmo-card" aria-labelledby="pmT" style="--c:${esc(colorOf(x.c.id))}"><div class="sem-cb-t"><b id="pmT">${esc(name)} is on now</b><span>Record it, and get a transcript and a summary when class ends${locked() ? ` (${freeLeft("lecture")} free)` : ""}.</span></div>
    <div class="sem-cb-b"><button type="button" class="btn primary" data-act="pm-go" data-kind="lecture" data-id="${esc(x.c.id)}">Record This Class</button><button type="button" class="link-btn" data-act="pm-no" data-kind="lecture">Not Now</button></div></section>`;
}

hook("render", tab => {
  // what showed on this render is remembered (once a day), then the next render starts over
  const today = todayISO(), M = S();
  try {
    if (pend.mock) put("mock", MOMENTS.seen(M.mock, today));
    if (pend.solve) put("solve", MOMENTS.seen(S().solve, today));
  } catch (e) {}
  pend = {}; shownMock = false; shownSolve = false;
  if (tab !== "board") return;
  const v = $("#view"); if (!v || v.querySelector(".gs-card, .sem-card-b") || dlg.open) return;
  const h = cardHtml(); if (!h) return;
  v.insertAdjacentHTML("afterbegin", h);
  const key = pend.lecture; pend = {};
  if (key && !(S().lecture && (S().lecture.classes || []).includes(key))) put("lecture", MOMENTS.shownClass(S().lecture, key));
});

// a feature used is a feature found: its moment stops
function used(kind){ const r = S()[kind] || {}; if (r.used) return; put(kind, Object.assign({}, r, {used: Date.now()})); }
hook("act", (act, el) => {
  if (act !== "pm-go" && act !== "pm-no") return false;
  const kind = el && el.dataset ? el.dataset.kind : "", id = el && el.dataset ? el.dataset.id || "" : "";
  if (act === "pm-no") { const r = S().lecture || {}, x = classNow(); put("lecture", Object.assign({}, r, {no: (Number(r.no) || 0) + 1, lastNo: x ? x.key : ""})); render(); return true; }
  if (kind === "mock") fire("act", "mock-open", el, id);
  else if (kind === "solve") { const t = state.tasks[id]; SBSOLVE.open({courseId: t ? t.courseId : ""}); }
  else if (kind === "lecture") { const b = document.createElement("button"); b.dataset.course = id; fire("act", "lec-open", b, ""); }
  return true;
});
window.SBMOMENT = {rowBtn, used, T: {MOMENTS, classNow}};

const css = document.createElement("style");
css.textContent = `.pmo-card{border-left:4px solid var(--c,var(--accent))}`;
document.head.appendChild(css);
})();
