/* ===== module: 99-pro-moments.js ===== */
/* Pro moments: Pro features offered where the student already is, at the moment they'd help, instead of only in lists and menus.
   - On Today's Plan, in the row it helps with (or in Do This Next when that's where the task is) (a small button beside the row's own, like Teach It Back on a study session):
       Mock Exam on an exam with a Prep Plan, 2 to 14 days away, that hasn't had a mock yet (on the exam's row or one of its study
       sessions, whichever comes first in the plan)
       Stuck? on every problem set or homework row (not an essay, reading, project or talk): the doorway of Stuck?, so it isn't paced
   - Around each class on today's timeline (phones), on the class's own tile: Recording while it records, Add Recording in the 3
     hours after, and Transcript once it has one (classBtn below)
   - Capture This Class's doorway, the class card, in Today's Plan on phone and desktop (at the top of the Board where the plan isn't
     showing) from 10 minutes before a class until it ends: "PHYS 101 Lecture 7 is on now", with one primary Record This Class, and
     Add Photos and Add Slides or Notes beside it. It is how the feature is reached, so it isn't paced like the others: it shows for
     every class, on the free plan too (with its free-use line), and Not Now hides it for that class only.
   - After class, one card: a class captured today, once it's processed: "PHYS 101 Lecture 7 is ready: 6 key points, 8 card drafts",
     the exam it counts toward and its topic, with Review Notes (which opens the class on its summary). It goes once it's opened.
   What keeps them from being pushy:
   - They are discovery, not ads: each stops for good once the feature has been used, or after it has been seen on 7 days
     (the lecture card after 3 classes), or when the student says Not Now (the card) twice. They never return after that.
   - Each opens the feature itself, never with a price. Free use left shows as "1 free" in the button's label for screen readers and
     its tooltip. With the free use spent, Mock Exam's button stays, tagged PRO, and opens the locked look (its free one on the
     term's free exam, PLAN.unlocked, needs no count). The class card with this month's free classes used is one of the free plan's
     five Pro moments ("up:class", 99-pro-pace.js): paced, with Record With Pro in place of Record This Class.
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
  // the class card: a class on now (from 10 minutes before to its end). It's the feature's doorway, so it shows for every class;
  // Not Now hides it for that class only
  const mins = s => { const [h, m] = String(s || "").split(":").map(Number); return (h || 0) * 60 + (m || 0); };
  const classOn = (o, nowMin) => !!o && !!o.start && nowMin >= mins(o.start) - 10 && nowMin < mins(o.end || o.start) + (o.end ? 0 : 50);
  function lectureCard(rec, key){
    rec = rec || {};
    return !(rec.lastNo && rec.lastNo === key);
  }
  const shownClass = (rec, key) => { rec = Object.assign({}, rec); const k = Array.isArray(rec.classes) ? rec.classes.slice() : []; if (!k.includes(key)) k.push(key); rec.classes = k.slice(-10); return rec; };
  // a class on today's timeline, by the minute: "before" (15 minutes to go), "on", "after" (up to 3 hours after; 10 minutes of
  // grace count as "on", for a class that runs over), or ""
  function classPhase(now, s, e){
    if (!(e > s)) return "";
    if (now >= s - 15 && now < s) return "before";
    if (now >= s && now < e + 10) return "on";
    if (now >= e + 10 && now <= e + 180) return "after";
    return "";
  }
  return {SEEN_DAYS, CLASSES, NOT_NOW, daysTo, open, seen, solveLike, solveDue, mockDue, classOn, lectureCard, shownClass, classPhase, T_MIN: mins};
})();
/*MOMENTS-END*/

const DAY = 864e5;
const S = () => (state.settings && state.settings.moments && typeof state.settings.moments === "object") ? state.settings.moments : {};
const put = (id, rec) => { state.settings = Object.assign({}, state.settings, {moments: Object.assign({}, S(), {[id]: rec})}); try { saveSettings(); } catch (e) {} };
const plan = () => (typeof PLAN !== "undefined" && PLAN ? PLAN : null);
const locked = () => { try { return !!(window.SBPRO && SBPRO.locked()); } catch (e) { return false; } };
const freeLeft = kind => { try { return plan() && plan().runsLeft ? plan().runsLeft(kind) : 0; } catch (e) { return 0; } };
const num = k => { try { return Number(localStorage.getItem(k)) || 0; } catch (e) { return 0; } };
const aiHere = () => { try { const t = typeof aiProGet === "function" ? aiProGet() : null; return !!(t && t.on && t.tier === "trial") || aiReady("solve"); } catch (e) { return false; } };
// With no AI on and no free way to it here (aiFreeWay, 01-ai.js), a free student's Stuck? could only open Turn On AI,
// whose one recommendation is Studyboard AI Pro: an ad in a doorway's clothes, tapped again and again (its free uses never spent,
// so it never retired: one student saw it 20 times). It isn't shown then. Mock Exam stays: it's a once-a-term teaser, tagged PRO.
const aiDoor = () => !locked() || aiHere() || (typeof aiFreeWay === "function" && aiFreeWay());
// not now: a guest preview, Exam Mode, Essentials
function quiet(){
  try { if (typeof inPreview === "function" && inPreview()) return true; } catch (e) {}
  try { if (window.SBEXAM && SBEXAM.current && SBEXAM.current()) return true; } catch (e) {}
  try { if (window.SBESS && SBESS.on()) return true; } catch (e) {}
  return false;
}
// the term's free exam ("one of each"): every Pro tool open on it
const examOpen = id => { try { return !!(plan() && plan().unlocked && plan().unlocked(id)); } catch (e) { return false; } };
// may this feature be offered: on Pro or the free weeks, or with free use of it left
const offerable = kind => !locked() || freeLeft(kind) > 0;
// the free count, in the one format every free count uses (PLAN.freeLabel): ", 1 free · next one Mon, Nov 23"
const freeWords = kind => { try { return plan() && plan().freeLabel ? plan().freeLabel(kind, {n: freeLeft(kind)}) : `${freeLeft(kind)} free`; } catch (e) { return ""; } };
const freeTag = kind => locked() ? `, ${freeWords(kind)}` : "";

/* the buttons on Today's Plan rows: at most one Mock Exam and one Solve on a render */
let shownMock = false, pend = {};
function rowBtn(t){
  if (!t || quiet()) return "";
  const today = todayISO(), M = S();
  try {
    // on the exam's row, or on one of its study sessions (where students are most days before it), unless that session already has a button
    const ex = typeof MILESTONE === "function" && MILESTONE(t.type) && !t.prepFor ? t : t.prepFor && t.status !== "done" ? state.tasks[t.prepFor] : null;
    // Mock Exam and Stuck? behave the same once their free use is spent: the button stays, tagged PRO, and opens the feature's
    // locked look (SBPRO.lockedLook). On the term's free exam (PLAN.unlocked) it's open, with no count.
    if (!shownMock && ex && window.SBMOCK && !(t.prepFor && window.SBPREP && SBPREP.matBtn(t)) && MOMENTS.open(M.mock, today)
      && MOMENTS.mockDue(ex, today, allTasks().some(s => s.prepFor === ex.id))) {
      shownMock = true; pend.mock = true;
      const open = !locked() || examOpen(ex.id), tag = open ? "" : freeLeft("mock") > 0 ? freeTag("mock") : ", Pro";
      return `<button type="button" class="btn small pp-open pm-btn" data-act="pm-go" data-kind="mock" data-id="${esc(ex.id)}" title="Sit a timed mock exam for ${esc(ex.title)}, marked by topic${esc(tag)}" aria-label="Mock Exam for ${esc(ex.title)}${esc(tag)}">Mock Exam${!open && !(freeLeft("mock") > 0) ? " " + PRO_BADGE : ""}</button>`;
    }
    // Stuck? is the doorway of the problem it's for, not a paced offer: on every problem set or homework row, free or Pro
    // (on the free plan with what's left, or PRO once it's used, so the student can see what it does where it lives)
    if (window.SBSOLVE && aiDoor() && MOMENTS.solveLike(t)) {
      const tag = locked() ? (freeLeft("solve") > 0 ? freeTag("solve") : ", Pro") : "";
      return `<button type="button" class="btn small pp-open pm-btn" data-act="pm-go" data-kind="solve" data-id="${esc(t.id)}" title="Stuck on a question? Photograph it and get it worked step by step${esc(tag)}" aria-label="Stuck on ${esc(t.title)}? Get a question worked step by step${esc(tag)}">Stuck?${locked() && !(freeLeft("solve") > 0) ? " " + PRO_BADGE : ""}</button>`;
    }
  } catch (e) {}
  return "";
}

/* today's timeline (phones): each class's own tile carries what fits the moment
   - 15 minutes before and during it: "Record" (one tap opens the recorder for that course)
   - while recording it: "Rec · 12m" (the minutes so far), which opens the recorder again
   - in the 3 hours after it, not recorded: "Add Recording" (a voice memo made on the phone's own recorder works too)
   - once it has a recording: "Transcript", which opens the class with its recording, transcript and summary
   Recording is offered on the free plan only with a free lecture left; the finished class's link always shows. */
const MIC = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
function classBtn(cid, start, s, e, now){
  if (quiet() || !window.SBLEC) return "";
  const c = courseOf(cid); if (!c) return "";
  const ph = MOMENTS.classPhase(now, s, e), name = courseLabel(c);
  try {
    const live = SBLEC.live && SBLEC.live();
    if (live && live.cid === cid && (ph === "on" || ph === "before" || (ph === "after" && now <= e + 60))) {
      const m = Math.max(0, Math.round((Date.now() - live.t0) / 60000));
      return `<button type="button" class="dtl-act rec-live" data-act="pm-go" data-kind="lecture" data-id="${esc(cid)}" aria-label="Recording ${esc(name)}, ${m} minutes. Open the recorder"><i aria-hidden="true"></i>${live.paused ? "Paused" : "Rec"} · ${m}m</button>`;
    }
    const cls = window.SBCLS ? SBCLS.classesOf(c).find(y => y.date === todayISO() && y.start === start && !y.skipped) : null;
    const I = cls ? SBCLS.itemsOf(cid, cls.key) : null;
    if (I && I.recs.length) return `<button type="button" class="dtl-act rec-done" data-act="pm-cls" data-id="${esc(cid)}" data-key="${esc(cls.key)}" aria-label="Open today's ${esc(name)} class: its recording, transcript and summary">✓ Transcript</button>`;
    if (!ph || !offerable("lecture") || !(SBLEC.canAdd && SBLEC.canAdd())) return "";
    // from 10 minutes before and during the class, the class card above the timeline has Record This Class
    if (ph !== "after") { const x = classNow(); if (x && x.c.id === cid && x.start === start && MOMENTS.lectureCard(S().lecture, x.key)) return ""; }
    const free = freeTag("lecture");
    if (ph === "after") return `<button type="button" class="dtl-act" data-act="pm-up" data-id="${esc(cid)}" aria-label="Add a recording of today's ${esc(name)} class${esc(free)}">${MIC}<span>Add</span><span class="dtl-x">&nbsp;Recording</span></button>`;
    if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return "";
    return `<button type="button" class="dtl-act rec" data-act="pm-go" data-kind="lecture" data-go="rec" data-id="${esc(cid)}" aria-label="Record ${esc(name)}${ph === "before" ? ", starting soon" : ", on now"}${esc(free)}"><i aria-hidden="true"></i>Record</button>`;
  } catch (e) { return ""; }
}

/* Capture This Class's doorway: the class card, from 10 minutes before a class until it ends */
function classNow(){
  try {
    const today = todayISO(), d = new Date(), m = d.getHours() * 60 + d.getMinutes();
    const o = schOccurrences(today, today).filter(x => x.type === "meet" && !x.skipped && x.c).find(x => MOMENTS.classOn(x, m));
    if (!o) return null;
    const cls = window.SBCLS ? SBCLS.classesOf(o.c).find(y => y.date === today && y.start === o.start && !y.skipped) : null;
    return {c: o.c, key: `${o.c.id}|${today}|${o.start}`, cls: cls ? cls.key : "", title: cls ? cls.title : o.title || "", start: o.start, end: o.end || "", on: m >= MOMENTS.T_MIN(o.start)};
  } catch (e) { return null; }
}
const CAM = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>';
const DOC = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5"/></svg>';
// the exam a class today counts toward: the Exam spine's answer, else the chain's own coverage
function examToday(cid){
  try {
    const id = window.SBPREP && SBPREP.examFor ? SBPREP.examFor(cid, todayISO()) : "", t = id && state.tasks[id];
    if (t) return t;
    return window.SBLC && SBLC.examOf ? SBLC.examOf(cid, todayISO()) : null;
  } catch (e) { return null; }
}
function cardHtml(){
  if (quiet() || !window.SBPRO || !window.SBLEC) return "";
  // on the free plan, a day of quiet after any Pro sheet or pitch (as offers do)
  if (locked() && Date.now() - num("studyboard:proShownAt") < DAY) return "";
  const x = classNow(); if (!x || !MOMENTS.lectureCard(S().lecture, x.key)) return "";
  const live = SBLEC.live && SBLEC.live();
  // once this class is captured, the ready card takes over
  if (!(live && live.cid === x.c.id) && (window.SBCLS && SBCLS.itemsOf ? (SBCLS.itemsOf(x.c.id, x.cls) || {recs: []}).recs.length : Object.values(state.files || {}).some(f => f && f.folderId === "lectures" && f.cls === x.cls && f.courseId === x.c.id))) return "";
  // this month's free classes used: the card is the class moment upsell, paced with the app's other ones
  const spent = locked() && !(freeLeft("lecture") > 0) && !(live && live.cid === x.c.id);
  if (spent && window.SBPACE && !SBPACE.take("up:class")) return "";
  pend.lecture = x.key;
  const name = `${courseLabel(x.c)}${x.title ? " " + x.title : ""}`, ex = examToday(x.c.id), free = locked() && !spent ? freeWords("lecture") : "";
  if (spent) {
    const n = (plan() && plan().runRule ? (plan().runRule("lecture") || {}).n : 0) || 2;
    return `<section class="sem-card-b pmo-card pmo-up" aria-labelledby="pmT" style="--c:${esc(colorOf(x.c.id))}"><div class="sem-cb-t"><b id="pmT">${esc(name)} ${x.on ? "is on now" : `starts at ${esc(fmtTime(x.start))}`}</b><span>You've used this month's ${n} free classes. With Pro, every class becomes a summary, study notes and cards${ex ? ` for your ${esc(ex.title)}` : ""}.</span></div>
    <div class="sem-cb-b pmo-acts"><button type="button" class="btn" data-act="pm-class-pro" data-id="${esc(x.c.id)}">Record With Pro</button><button type="button" class="link-btn" data-act="pm-no" data-kind="lecture">Not Now</button></div></section>`;
  }
  const rec = live && live.cid === x.c.id
    ? `<button type="button" class="btn primary pmo-rec" data-act="pm-go" data-kind="lecture" data-id="${esc(x.c.id)}"><i class="pmo-dot" aria-hidden="true"></i>Recording · Open</button>`
    : navigator.mediaDevices && navigator.mediaDevices.getUserMedia ? `<button type="button" class="btn primary pmo-rec" data-act="pm-go" data-kind="lecture" data-id="${esc(x.c.id)}" aria-label="Lecture Capture${locked() ? ", " + esc(freeWords("lecture")) : ""}"><i class="pmo-dot" aria-hidden="true"></i>Lecture Capture</button>` : "";
  const at = `data-course="${esc(x.c.id)}" data-key="${esc(x.cls)}" data-title="${esc(`${x.c.code || x.c.name} ${x.title || "Class"}, ${fmtShort(todayISO())}`)}"`;
  const why = ex ? `Get a summary, study notes and cards for your ${ex.title}, ${fmtShort(ex.due)}.` : "Get a summary, study notes and cards from it.";
  return `<section class="sem-card-b pmo-card" aria-labelledby="pmT" style="--c:${esc(colorOf(x.c.id))}"><div class="sem-cb-t"><b id="pmT">${esc(name)} ${x.on ? "is on now" : `starts at ${esc(fmtTime(x.start))}`}</b><span>${esc(why)}${free ? ` <span class="free-tag">${esc(free)}</span>` : ""}</span></div>
    <div class="sem-cb-b pmo-acts">${rec}<button type="button" class="btn" data-act="lec-photos" ${at}>${CAM}Add Photos</button><button type="button" class="btn" data-act="lec-slides" ${at}>${DOC}Add Slides or Notes</button><button type="button" class="link-btn" data-act="pm-no" data-kind="lecture">Not Now</button></div></section>`;
}
/* After class, one card: a class captured today, once its summary is written, until it's opened */
const READY_KEY = "studyboard:classReady";
const readySeen = () => { try { const a = JSON.parse(localStorage.getItem(READY_KEY) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
const readyMark = id => { try { localStorage.setItem(READY_KEY, JSON.stringify(readySeen().concat(id).slice(-60))); } catch (e) {} };
function readyHtml(){
  if (quiet() || !window.SBLC || !SBLC.status) return "";
  const today = todayISO(), seen = new Set(readySeen());
  const f = Object.values(state.files || {}).filter(x => x && x.folderId === "lectures" && x.lec && String(x.lec.sum || "").trim() && !seen.has(x.id) && iso(new Date(x.created || 0)) === today).sort((a, b) => (b.created || 0) - (a.created || 0))[0];
  if (!f) return "";
  const st = SBLC.status(f.id); if (!st) return "";
  const busy = st.busy ? (st.busy === "notes" ? "Writing its study notes…" : st.busy === "cards" ? "Making its cards…" : "Adding it to exam prep…") : "";
  const lines = [];
  if (st.exam) lines.push(`Counts toward your ${st.exam.title}, ${fmtShort(st.exam.due)}${st.topic ? `, under ${st.topic}` : ""}.`);
  if (st.exam && !st.topic && st.idea) lines.push(`Suggested topic to add: ${st.idea}.`);
  const pull = st.exam && !st.linked && st.cards && !busy ? `<button type="button" class="btn" data-act="lc-pull" data-id="${esc(st.exam.id)}" data-f="${esc(f.id)}">Add to ${esc(st.exam.title)} Prep</button>` : "";
  return `<section class="sem-card-b pmo-card pmo-ready" aria-labelledby="pmR" style="--c:${esc(colorOf(f.courseId))}"><div class="sem-cb-t"><b id="pmR">${esc(f.name)} ${busy ? "is almost ready" : `is ready${st.line ? ": " + esc(st.line) : ""}`}</b><span>${busy ? `<span class="ai-spin" aria-hidden="true"></span> ${esc(busy)} ` : ""}${esc(lines.join(" "))}</span></div>
    <div class="sem-cb-b pmo-acts"><button type="button" class="btn primary" data-act="pm-ready" data-id="${esc(f.id)}">Review Notes</button>${pull}<button type="button" class="link-btn" data-act="pm-ready-no" data-id="${esc(f.id)}">Not Now</button></div></section>`;
}
// A recording that was never saved (the app closed during it, or before Save): one line until it's finished, above any class card
function unsavedHtml(){
  const L = window.SBLEC && SBLEC.unsaved ? SBLEC.unsaved() : []; if (!L.length) return "";
  const d = L[0], c = courseOf(d.cid), min = Math.round((d.dur || 0) / 60000);
  return `<section class="sem-card-b pmo-card pmo-unsaved" aria-labelledby="pmU" style="--c:${esc(colorOf(d.cid))}"><div class="sem-cb-t"><b id="pmU">Unsaved recording${c ? ` from ${esc(courseLabel(c))}` : ""}${min > 0 ? `, ${min} min` : ""}</b><span>It's only on this device until you save it.${L.length > 1 ? ` ${L.length - 1} more after this one.` : ""}</span></div>
    <div class="sem-cb-b pmo-acts"><button type="button" class="btn" data-act="lec-draft-open" data-id="${esc(d.id)}">Finish</button></div></section>`;
}
// first in Today's Plan (SBPRO.recapHtml opens the plan's section): the class on now, else a class captured today that's ready.
// It's time-bound (the class is on now), so it comes before the plan's other cards
const classCard = () => { try { return unsavedHtml() + (cardHtml() || readyHtml()); } catch (e) { console.warn("class card", e); return ""; } };
if (window.SBPRO) { const prev = SBPRO.recapHtml; SBPRO.recapHtml = () => { let a = ""; try { a = prev ? prev() : ""; } catch (e) {} return classCard() + a; }; }

hook("render", tab => {
  // what showed on this render is remembered (once a day), then the next render starts over
  const today = todayISO(), M = S();
  try {
    if (pend.mock) put("mock", MOMENTS.seen(M.mock, today));
  } catch (e) {}
  pend = {}; shownMock = false;
  // the class card shows in Today's Plan only: never on the Task Board view (it used to sit at the top of the Board there)
});
// the class card follows its class through the chain (notes, cards, exam prep)
let chainT = 0;
window.addEventListener("sb-class-chain", () => { clearTimeout(chainT); chainT = setTimeout(() => { if (ui.tab === "board" && !dlg.open && document.querySelector(".pmo-ready, #view .focus.plan")) render(); }, 120); });

// a feature used is a feature found: its moment stops
function used(kind){ const r = S()[kind] || {}; if (r.used) return; put(kind, Object.assign({}, r, {used: Date.now()})); }
hook("act", (act, el) => {
  if (act === "pm-up") { if (window.SBLEC && SBLEC.upload) { const L = plan(); if (locked() && !(freeLeft("lecture") > 0)) { if (L) L.runsGone("lecture", "Capture This Class: record a class, or add photos or slides, then get a summary, study notes, cards and exam prep from it."); return true; } SBLEC.upload(el.dataset.id || ""); } return true; }
  if (act === "pm-class-pro") { const L = plan(); if (L) L.openSheet("Capture This Class for every class: a summary, study notes, cards and exam prep from each one, with Studyboard Pro."); return true; }
  if (act === "pm-ready" || act === "pm-ready-no") { const id = el.dataset.id || ""; readyMark(id); render(); if (act === "pm-ready" && window.SBLEC && SBLEC.open) SBLEC.open(id); return true; }
  if (act === "pm-cls") { if (window.SBCLS) SBCLS.open(el.dataset.id, el.dataset.key); return true; }
  if (act !== "pm-go" && act !== "pm-no") return false;
  const kind = el && el.dataset ? el.dataset.kind : "", id = el && el.dataset ? el.dataset.id || "" : "";
  if (act === "pm-no") { const r = S().lecture || {}, x = classNow(); try { if (window.SBPACE && locked() && !(freeLeft("lecture") > 0)) SBPACE.no("up:class"); } catch (e) {} put("lecture", Object.assign({}, r, {lastNo: x ? x.key : ""})); render(); return true; }
  if (kind === "mock") fire("act", "mock-open", el, id);
  else if (kind === "solve") { const t = state.tasks[id]; SBSOLVE.open({courseId: t ? t.courseId : "", taskId: t ? t.id : ""}); }
  else if (kind === "lecture") { const b = document.createElement("button"); b.dataset.course = id; if (el && el.dataset.go) b.dataset.go = el.dataset.go; fire("act", "lec-open", b, ""); }
  return true;
});
window.SBMOMENT = {rowBtn, classBtn, used, cardHtml: classCard, T: {MOMENTS, classNow}};

const css = document.createElement("style");
css.textContent = `.pmo-card{border-left:4px solid var(--c,var(--accent))}
.focus.plan .pmo-card{margin:10px 0 12px}
.pmo-acts{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.pmo-acts .btn{display:inline-flex;align-items:center;gap:6px}
.pmo-acts .link-btn{margin-left:auto}
.pmo-dot{width:9px;height:9px;border-radius:50%;background:#E5484D;flex:none;box-shadow:0 0 0 2px color-mix(in srgb,#fff 70%,transparent)}
.pmo-ready .ai-spin{vertical-align:-2px}
@media (max-width:600px){.pmo-acts .btn{flex:1 1 auto;justify-content:center}.pmo-acts .btn.primary{flex-basis:100%}.pmo-acts .link-btn{margin:0 auto}}
.dtl-act{grid-column:1/-1;justify-self:start;max-width:100%;display:inline-flex;align-items:center;gap:5px;margin-top:4px;min-height:24px;padding:3px 10px;position:relative;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:700 .78rem/1 var(--display);cursor:pointer;white-space:nowrap}
/* a thin pill, with a taller invisible tap area so it's still easy to hit */
.dtl-act::after{content:"";position:absolute;inset:-4px 0 -8px}
.dtl-act i{width:7px;height:7px;border-radius:50%;background:#E5484D;flex:none}
.dtl-act.rec{background:#E5484D;border-color:#E5484D;color:#fff}.dtl-act.rec i{background:#fff}
.dtl-act.rec-live{border-color:#E5484D;color:#C62828}
.dtl-act.rec-done{color:var(--leaf,#2E9E6E)}
@media (prefers-reduced-motion:no-preference){.dtl-act.rec-live i{animation:pmo-pulse 1.4s ease-in-out infinite}}
@keyframes pmo-pulse{50%{opacity:.25}}
.dtl-act:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.dtl-act svg{flex:none}
/* a short class's tile is narrow: its button says just "Add" beside the mic and spans the tile (the full name stays its aria-label) */
.dtl-c:has(> .dtl-act){container:dtlc / inline-size}
@container dtlc (max-width:142px){.dtl-act{justify-self:stretch;justify-content:center;padding-inline:6px}.dtl-act .dtl-x{display:none}}
.dtl-c:has(> .dtl-act){min-width:132px}.dtl-c.past:has(.dtl-act){opacity:1}.dtl-c.past:has(.dtl-act) > :not(.dtl-act){opacity:.5}`;
document.head.appendChild(css);
})();
