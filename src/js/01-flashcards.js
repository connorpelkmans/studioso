/* ===== module: 01-flashcards.js: the app's core, flashcards: decks, spaced repetition, quizzes ===== */
/* Flashcards: decks, spaced-repetition study and auto-generated quizzes */
const BOX_DAYS = [0, 1, 3, 7, 14, 30];
const FC_ICON = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="6" width="14" height="12" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v10"/></svg>';
function normDeck(d){
  d = Object.assign({name: "Untitled Deck", courseId: "", cards: [], quizzes: []}, d);
  // a blank name (from an import) would leave the deck's card with no title
  if (typeof d.name !== "string" || !d.name.trim()) d.name = "Untitled Deck";
  if (!Array.isArray(d.cards)) d.cards = [];
  d.cards.forEach(c => { if (!c || typeof c !== "object") return; if (c.due != null && typeof c.due !== "string") c.due = ""; if (c.last != null && typeof c.last !== "string") c.last = ""; });
  // the counts are numbers whatever a file brought in (they're drawn into the page as they are; a backup made elsewhere could
  // hold text there): a real number stays exactly as it is
  const num0 = v => typeof v === "number" && isFinite(v) ? v : (isFinite(Number(v)) && v !== null && typeof v !== "object" && typeof v !== "boolean" ? Number(v) : 0);
  const scored = r => { if (r && typeof r === "object") { if ("score" in r) r.score = num0(r.score); if ("total" in r) r.total = num0(r.total); } return r; };
  d.cards = d.cards.filter(c => c && c.id).map(c => { c = Object.assign({front: "", back: "", box: 0, due: "", seen: 0, right: 0, wrong: 0}, c); c.box = num0(c.box); c.seen = num0(c.seen); c.right = num0(c.right); c.wrong = num0(c.wrong); return c; });
  // copied: the card's text came straight from a course file (a PDF highlight); AI writing from the deck won't repeat it (kept when the card is edited)
  d.cards.forEach(c => { if ("copied" in c) { if (c.copied) c.copied = true; else delete c.copied; } });
  if (!Array.isArray(d.quizzes)) d.quizzes = [];
  d.quizzes = d.quizzes.filter(q => q && typeof q === "object").map(scored);
  if (!Array.isArray(d.aiQuizzes)) d.aiQuizzes = [];
  d.aiQuizzes = d.aiQuizzes.filter(q => q && q.id && Array.isArray(q.questions)).map(q => Object.assign({title: "Practice Quiz", style: "", results: [], sources: []}, q, {results: (Array.isArray(q.results) ? q.results : []).filter(r => r && typeof r === "object").map(scored), questions: q.questions.filter(x => x && x.id).map(x => Object.assign({type: "single", stem: "", options: [], correct: [], answer: "", rationale: "", notes: [], topic: "", source: ""}, x))}));
  return d;
}
// Your own order (set by dragging) comes first; decks never moved follow, oldest first
const hasOrd = x => typeof (x && x.order) === "number";
const byOrd = (a, b) => (hasOrd(a) && hasOrd(b) ? a.order - b.order : 0);
const decksArr = () => Object.values(state.decks || {}).filter(d => !d.archived).sort((a, b) => (hasOrd(b) - hasOrd(a)) || byOrd(a, b) || ((a.created || 0) - (b.created || 0)) || a.name.localeCompare(b.name));
// A quiz made straight from slides or notes is kept in a holder deck with no cards
const isQuizHolder = d => !!(d && d.quizOnly && !(d.cards || []).length);
const quizFrom = (d, qz) => isQuizHolder(d) ? ((qz && qz.sources || []).filter(Boolean).map(srcWords).slice(0, 2).join(", ") || "your material") : d.name;
// one figure in a deck or quiz header's stat strip: the number big, what it counts small beneath (the space keeps "85% known" as text)
const dStat = (v, label, cls, extra) => `<span class="ds${cls ? " " + cls : ""}"${extra || ""}><b>${v}</b> <small>${label}</small></span>`;
// a source file's name as words: "Key_Conclusions_Batch1.pdf" reads "Key Conclusions Batch1"
const srcWords = x => String(x).replace(/\.[a-z0-9]{2,5}$/i, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
const deckListArr = () => decksArr().filter(d => !isQuizHolder(d));
/* Exams and flashcards. Review helps most close to a test (the gap since the last review should be short next to how long
   until the exam), so every card that counts toward an exam coming up is reviewed in the week before it, unless it doesn't need to be.
   - A card counts toward its course's nearest exam that matters (an Exam, or anything worth 10% or more: a weekly 2% quiz doesn't
     pull the whole deck in), or toward a nearer exam whose Prep Plan topic links its deck. Its deck's exam (deckExam) is the nearer one.
   - A card already reviewed in that last week is left alone, and so is one whose next review already comes before the exam. With Smart
     Review, so is a card the scheduler expects you to still remember on the day as well as the deck's target (recall on the exam day
     at least 90%, from its own memory model): another review would be work that doesn't change the exam.
   - The rest are pulled in to a day in the week before (7 to 2 days out). Each card keeps the same day (from its id), the weakest
     cards get first claim on a day, and the days share the cards evenly (at least 30 a day each exam can hold), so the reviews come
     spread over the week instead of in one pile on the night before.
   The card's own schedule isn't changed; the exam only pulls the date in. */
const EXAM_WIN = 7, EXAM_LAST = 2, PULL_CAP = 30;
let FC_EXAMS = {k: "", m: {}};
// The nearest exam that matters still to come in each course: {courseId: {id, title, due, days}}
function fcExams(){
  const today = todayISO(), k = today + "|" + (state.updated || 0);
  if (FC_EXAMS.k === k) return FC_EXAMS.m;
  const m = {};
  Object.values(state.tasks || {}).forEach(t => {
    if (!t || !t.courseId || t.status === "done" || t.prepFor || !(t.type === "Exam" || t.type === "Quiz") || !t.due || t.due <= today) return;
    if (t.type !== "Exam" && !(weightOf(t) >= 10)) return;
    if (!m[t.courseId] || t.due < m[t.courseId].due) m[t.courseId] = {id: t.id, title: t.title, due: t.due, days: dayDiff(today, t.due), type: t.type};
  });
  FC_EXAMS = {k, m}; return m;
}
let FC_CARD_COURSE = {k: "", m: {}};
const cardCourse = c => {
  const k = String(state.updated || 0);
  if (FC_CARD_COURSE.k !== k) { const m = {}; Object.values(state.decks || {}).forEach(d => (d.cards || []).forEach(x => { m[x.id] = d.courseId || ""; })); FC_CARD_COURSE = {k, m}; }
  return FC_CARD_COURSE.m[c.id] || "";
};
const cardHash = id => { let h = 2166136261; for (const ch of String(id)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
// Whether a card still needs a review before an exam: seen before, not reviewed in its last week, next review after the day before,
// and (Smart Review) not already expected to be remembered on the day as well as its deck's target (SBPRO.examSafe)
const needsPull = (c, ex, d) => c.seen > 0 && !c.draft && !c.suspended && !(c.last && c.last >= addDays(ex.due, -EXAM_WIN)) && !(c.due && c.due <= addDays(ex.due, -1))
  && !(d && window.SBPRO && SBPRO.examSafe && SBPRO.examSafe(d, c, ex.due));
/* A course with no exam entered: its Last Class date stands in for one, so cards that would be forgotten by then come back the week
   before classes end instead of after the course is over. Only a date that was set (SBCLS.endOf set), never the guess from the last
   deadline known, which early in a term can be next week. Not once the course's final is behind you. {courseId: {id, due, days, end}} */
let FC_ENDS = {k: "", m: {}};
function fcEnds(){
  const today = todayISO(), k = today + "|" + (state.updated || 0);
  if (FC_ENDS.k === k) return FC_ENDS.m;
  const m = {}, sat = new Set();
  Object.values(state.tasks || {}).forEach(t => { if (t && t.courseId && t.type === "Exam" && !t.prepFor && /\bfinal\b/i.test(t.title || "") && (t.status === "done" || (t.due && t.due <= today))) sat.add(t.courseId); });
  if (window.SBCLS && SBCLS.endOf) coursesArr().forEach(c => {
    if (c.archived || c.dropped || sat.has(c.id)) return;
    const e = SBCLS.endOf(c);
    if (e && e.set && e.until > today) m[c.id] = {id: "end:" + c.id, title: "", due: e.until, days: dayDiff(today, e.until), end: true};
  });
  FC_ENDS = {k, m}; return m;
}
// The exam a deck's cards are reviewed for: its course's nearest exam that matters, or a nearer one whose Prep Plan links the deck;
// with neither, the end of its course (fcEnds)
function deckExam(d){
  if (!d) return null;
  const a = d.courseId ? fcExams()[d.courseId] : null, b = fcTopicExam(d.id);
  if (!a && !b) return (d.courseId && fcEnds()[d.courseId]) || null;
  return !a ? b : !b ? a : b.due < a.due ? b : a;
}
// The day each pulled card comes due: {cardId: date}
let FC_PULL = {k: "", m: {}};
function fcPulls(){
  const today = todayISO(), k = today + "|" + (state.updated || 0);
  if (FC_PULL.k === k) return FC_PULL.m;
  const m = {}, groups = new Map();
  Object.values(state.decks || {}).forEach(d => {
    if (!d || d.archived) return;
    const e = deckExam(d); if (!e) return;
    if (!groups.has(e.id)) groups.set(e.id, {e, cards: []});
    (d.cards || []).forEach(c => { if (needsPull(c, e, d)) groups.get(e.id).cards.push(c); });
  });
  groups.forEach(({e, cards}) => {
    const last = addDays(e.due, -1), first = addDays(e.due, -EXAM_WIN), span = EXAM_WIN - EXAM_LAST + 1, used = {};
    cards.sort((a, b) => (a.box || 0) - (b.box || 0) || cardHash(a.id) - cardHash(b.id));
    // every day a pulled card may land on: the week before (7 to 2 days out), then the day before; never before today
    const days = []; for (let d = first; d <= last; d = addDays(d, 1)) if (d >= today) days.push(d);
    if (!days.length) return;
    // at least PULL_CAP a day, more when the exam has more cards than that over its days, so none is left out
    const cap = Math.max(PULL_CAP, Math.ceil(cards.length / days.length));
    cards.forEach(c => {
      let want = addDays(first, cardHash(c.id) % span); if (want < today) want = today;
      const order = days.filter(d => d >= want && d < last).concat(days.filter(d => d < want).reverse(), [last]);
      const day = order.find(d => (used[d] || 0) < cap);
      if (day) { used[day] = (used[day] || 0) + 1; m[c.id] = day; }
    });
  });
  FC_PULL = {k, m}; return m;
}
// A due date more than a year after the card's last review (saved before Smart Review's one-year limit) counts as a year after it
const DUE_MAX = 365;
const dueHeld = c => { const due = c.due; if (!due || !c.last) return due; const mx = addDays(c.last, DUE_MAX); return due > mx ? mx : due; };
const cardDueOn = c => { const p = fcPulls()[c.id], due = dueHeld(c); return p && (!due || p < due) ? p : due; };
/* Exam-aware review: a deck an exam's Prep Plan topic links counts toward that exam (deckExam), so its cards are pulled in to the
   week before it like a course exam's (fcPulls), spread over the days rather than all on the day before. */
let FC_TOPIC_EX = {k: "", m: {}};
// The nearest exam still to come whose topics link this deck: {id, title, due, days} or null
function fcTopicExam(deckId){
  const today = todayISO(), k = today + "|" + (state.updated || 0);
  if (FC_TOPIC_EX.k !== k) {
    const m = {};
    Object.values(state.tasks || {}).forEach(t => {
      if (!t || t.status === "done" || !t.due || t.due <= today || !t.prep || !Array.isArray(t.prep.topics)) return;
      t.prep.topics.forEach(tp => (tp.links || []).forEach(l => { if (l && l.k === "deck" && l.id && (!m[l.id] || t.due < m[l.id].due)) m[l.id] = {id: t.id, title: t.title, due: t.due, days: dayDiff(today, t.due)}; }));
    });
    FC_TOPIC_EX = {k, m};
  }
  return FC_TOPIC_EX.m[deckId] || null;
}
// For the rating buttons: the next review date after rating today, pulled in when the deck's exam needs it (the same day fcPulls
// would give it: before the exam's last week, a card is pulled in unless Smart Review expects it to be remembered on the day anyway)
function examDueCap(due, d, c, rating){
  const ex = deckExam(d), today = todayISO(); if (!ex || !due) return due;
  if (today >= addDays(ex.due, -EXAM_WIN) || due <= addDays(ex.due, -1)) return due;
  if (window.SBPRO && SBPRO.examSafe && SBPRO.examSafe(d, c, ex.due, rating)) return due;
  const p = fcPulls()[c.id], span = EXAM_WIN - EXAM_LAST + 1, want = addDays(ex.due, -EXAM_WIN + (cardHash(c.id) % span));
  return p && p < due ? p : want < due ? want : due;
}
// The last day a deck's course needs its cards: the Last Class date set for it, or an exam still to come after that (finals), or with no
// date set, its final exam. "" when neither is known, or when it has passed (the cards are being kept up for something else)
function courseLastDay(d){
  const c = d && d.courseId && state.courses[d.courseId], e = c && window.SBCLS && SBCLS.endOf ? SBCLS.endOf(c) : null;
  const set = e && e.set && e.until ? e.until : "", today = todayISO();
  const last = Object.values(state.tasks || {}).reduce((m, t) => t && c && t.courseId === c.id && t.type === "Exam" && !t.prepFor && t.due && t.due > m && (set || /\bfinal\b/i.test(t.title || "")) ? t.due : m, set);
  return last >= today ? last : "";
}
// The next review for each rating, as the buttons say it. Near an exam the cap can land Hard, Good and Easy on the same
// pre-exam day, which makes the choice look meaningless: then they're spread over the days left (Hard tomorrow, Good on its
// pre-exam day, Easy on the last day of the pre-exam window), every one still before the exam. spread: the rating's day was moved this way.
function rateDues(d, c){
  const today = todayISO(), out = {};
  ["again", "hard", "good", "easy"].forEach(r => { const due0 = (window.SBPRO && SBPRO.cardPreview ? SBPRO.cardPreview(d, c, r) : "") || classicDue(boxAfter(c, r), r, c.last, c.seen > 0 && cardDue(c)); out[r] = {due0, due: examDueCap(due0, d, c, r)}; });
  // the spread stays inside the pre-exam window the cap uses (the last slot is EXAM_LAST days before the exam)
  const ex = deckExam(d), n = ex ? dayDiff(today, addDays(ex.due, -EXAM_LAST)) : 0;
  const off = r => dayDiff(today, out[r].due), cap = r => out[r].due < out[r].due0, H = off("hard"), G = off("good"), E = off("easy");
  if (ex && n >= 2 && (cap("hard") || cap("good") || cap("easy")) && !(H < G && G < E)) {
    const h = cap("hard") ? Math.min(H, 1) : H, g = Math.min(n, Math.max(G, h + 1)), e = Math.min(n, Math.max(cap("easy") ? n : E, g + 1));
    [["hard", h], ["good", g], ["easy", e]].forEach(([r, k]) => { const due = addDays(today, k); if (due !== out[r].due) out[r] = {due0: out[r].due0, due, spread: true}; });
  }
  return out;
}
const cardDue = c => !c.suspended && c.seen > 0 && (!c.due || cardDueOn(c) <= todayISO());
const cardNew = c => !c.suspended && !c.seen;
/* % known: how much of a deck you know now (0 to 100), from every card that isn't a draft, with forgetting. The one mastery figure,
   used on the deck tile, the deck page, its stats and a Prep Plan topic's basis line (97-examprep.js readyFor) */
/*DR-START*/
const DR = (() => {
  const BASE = [0.15, 0.4, 0.55, 0.7, 0.85, 0.95], GAP = [1, 1, 3, 7, 14, 30];
  const num = s => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || "")); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; };
  function lastDay(c){
    if (Number.isFinite(num(c.last))) return num(c.last);
    if (Number.isFinite(num(c.due))) return num(c.due) - (c.box > 0 ? GAP[Math.min(5, c.box)] : 0);
    return NaN;
  }
  // Smart Review's own estimate, when the card's state was set at its last review (fs.l): its recall today, at this student's
  // forgetting speed. The levels below are a rougher guess, kept for Classic timing (and cards from before)
  const fsk = () => { try { return typeof SBPRO !== "undefined" && SBPRO && SBPRO.fsK ? SBPRO.fsK() : 1; } catch (e) { return 1; } };
  function card(c, today){
    if (!(c.seen > 0)) return 0;
    if (c.fs && Number(c.fs.s) > 0 && c.fs.l && c.fs.l === c.last && Number.isFinite(num(c.last))) {
      const t = Math.max(0, num(today) - num(c.last));
      return Math.max(0, Math.min(1, Math.pow(1 + 19 / 81 * t / (Number(c.fs.s) * fsk()), -0.5)));
    }
    const box = Math.max(0, Math.min(5, c.box | 0)), t = num(today), l = lastDay(c);
    const age = Number.isFinite(l) ? Math.max(0, t - l) : 45;
    const gap = GAP[box], late = Math.max(0, age - gap), fade = late ? Math.max(0.15, 1 / (1 + late / Math.max(gap, 3))) : 1;
    const acc = ((c.right || 0) + 1) / ((c.seen || 0) + 2);
    const feel = c.rate === "again" ? 0.6 : c.rate === "hard" ? 0.88 : 1;
    return Math.max(0, Math.min(1, BASE[box] * (0.75 + 0.25 * acc) * fade * feel));
  }
  const deck = (cards, today) => cards.length ? Math.round(cards.reduce((a, c) => a + card(c, today), 0) / cards.length * 100) : 0;
  return {card, deck, lastDay};
})();
/*DR-END*/
const deckStats = d => {
  // draft cards (not checked yet) are left out of a review, so the tile's due and new counts leave them out too, matching Study
  // suspended cards (kept, with their history, but out of every review) are left out of the counts and mastery too
  const cs = d.cards.filter(c => !c.suspended), susp = d.cards.length - cs.length, live = cs.filter(c => !c.draft), due = live.filter(cardDue).length, fresh = live.filter(cardNew).length, mastered = cs.filter(c => c.box >= 4).length;
  const mastery = cs.length ? cs.reduce((s, c) => s + Math.min(5, c.box), 0) / (cs.length * 5) : 0;
  const last = d.quizzes[d.quizzes.length - 1], known = DR.deck(live, todayISO());
  return {total: cs.length, due, fresh, mastered, mastery, last, ready: known, known, susp};
};
const allDueCount = () => memo("due", () => decksArr().reduce((s, d) => s + d.cards.filter(c => !c.draft && cardDue(c)).length, 0));
// What a review session of these decks holds: every due card (up to 60) and up to 20 new ones.
// due is every card due (as the Review tab's badge counts them); now is how many of them one session takes
const STUDY_MAX = 60, STUDY_NEW = 20;
function studyCounts(deckIds){
  const due = [], fresh = [];
  deckIds.forEach(id => { const d = state.decks[id]; if (d) d.cards.forEach(c => { if (c.draft || c.suspended) return; if (cardDue(c)) due.push({deckId: id, cardId: c.id, c}); else if (cardNew(c)) fresh.push({deckId: id, cardId: c.id, c}); }); });
  const p = sessionPlan(due, fresh);
  return {due: due.length, now: p.owed.length + p.early.length, fresh: p.fresh.length};
}
// The Review tab shows how many cards are due
// A deck's face is cut to its rounded shape in one piece (100-phone.css): its own corner radius, which differs by card style,
// is read once before that rule turns the painted corners square
function deckFaceClip(){
  document.querySelectorAll("#view .deck.deck-fc:not(.fr-on)").forEach(d => {
    const f = d.querySelector(":scope > .deck-face"); if (!f) return;
    d.style.setProperty("--fr", getComputedStyle(f).borderTopLeftRadius || "8px"); d.classList.add("fr-on");
  });
}
hook("render", () => { if (ui.tab === "flashcards") deckFaceClip(); });
hook("render", () => {
  const b = document.querySelector('nav.tabs [data-tab="flashcards"]'); if (!b) return;
  const n = allDueCount(); let dot = b.querySelector(".fc-navdue");
  if (!n) { if (dot) { dot.remove(); b.removeAttribute("aria-label"); } return; }
  if (!dot) { dot = document.createElement("span"); dot.className = "fc-navdue"; dot.setAttribute("aria-hidden", "true"); b.appendChild(dot); }
  const txt = n > 99 ? "99+" : String(n); if (dot.textContent !== txt) dot.textContent = txt;
  b.setAttribute("aria-label", `${tr("nav.flashcards", "Review")}, ${n} card${n === 1 ? "" : "s"} due`);
});
const RV_DOTS = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>';
/* On a phone every Review list (decks, quizzes, maps, presentations, papers) is compact rows, not tiles (107-polish-courses.css, "35"): a
   small cover, then this line and name beside it (open: the attributes that open the card), and a "…" for the card's smaller buttons */
const rvLine = (open, course, more, name) => `<div class="rv-nm" ${open} aria-hidden="true"><span class="rv-nm-c">${course}${!more ? "" : more[0] === "<" ? " " + more : `<i> · ${more}</i>`}</span><b>${name}</b></div>`;
const rvDots = name => `<button type="button" class="icon-btn rv-ib rv-dots" data-act="rv-more" aria-haspopup="menu" aria-label="More for ${name}" title="More">${RV_DOTS}</button>`;
// its menu: Open, then each small button the row leaves out; picking one presses that button
hook("act", (act, el) => {
  if (act !== "rv-more") return;
  const card = el.closest("[data-rv]"), r = el.getBoundingClientRect(); if (!card || !window.SBFEEL) return true;
  const press = q => () => { const b = card.isConnected && card.querySelector(q); if (b) b.click(); };
  const small = [...card.querySelectorAll(".icon-btn[data-act]:not(.rv-dots):not(:disabled)")];
  SBFEEL.menu(r.right - 190, r.bottom + 4, [{label: "Open", run: press(".rv-peek, .cm-peekb")}].concat(small.map(b => ({label: b.dataset.menu || b.title || b.getAttribute("aria-label"), run: press(`[data-act="${b.dataset.act}"]`)}))), {label: ((card.querySelector(".rv-nm b") || {}).textContent) || "", keys: el.matches(":focus-visible")});
  return true;
});
const RV_SHARE = '<svg viewBox="1.5 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/></svg>';
const dueWords = n => `${n.due} due${n.fresh ? ` + ${n.fresh} new` : ""}`;
const reviewDecks = course => decksArr().filter(d => (!course || course === "all" || d.courseId === course) && d.cards.some(c => !c.draft && !c.suspended && cardDue(c))).map(d => d.id);
// Flashcard styles grouped for choosing
function cardStyleGroups(){
  const ok = c => c.id !== "theme" || themeKit(), basic = CARD_STYLES.filter(c => !c.theme && ok(c)), groups = [["Flashcard Styles", basic]], by = {};
  // (a Founder or Early Supporter style shows only to those who have it)
  CARD_STYLES.filter(c => c.theme && (!c.exclusive || owns("card", c.id))).forEach(c => { (by[c.theme] = by[c.theme] || []).push(c); });
  Object.keys(by).forEach(th => { const sk = SKINS.find(x => x.id === th); groups.push([sk ? sk.name + " Collection" : th, by[th]]); });
  return groups;
}
const deckDefaultStyle = d => cardStyleOf(Object.assign({}, d, {cardStyle: ""}));
function saveDeck(d, label){ applyChanges([{kind: "deck", id: d.id, after: d}], label === undefined ? null : label); }
function shuffle(a){ for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const fcMatches = (d, q) => {
  q = (q || "").trim().toLowerCase(); if (!q) return true;
  const c = courseOf(d.courseId);
  return [d.name, c && c.name, c && c.code].join(" ").toLowerCase().includes(q) || d.cards.some(x => (x.front + " " + x.back).toLowerCase().includes(q));
};
// role="img": the five bars are one picture, so a screen reader says its name ("Level 3 of 5") rather than skipping a plain span
function masteryPips(box){ return `<span class="pips" role="img" title="Level ${box} of 5">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= box ? "on" : ""}"></i>`).join("")}</span>`; }

/* Review (the Flashcards tab) */
// Review's views: Flashcards, Quizzes, Concept Maps (99-concept-map.js) and Writing (99-writing-studio.js: papers, My Library and Zotero)
// (Writing Studio moved to Courses, beside Files: 01-calendar.js cfSwitchHtml)
const RV_VIEWS = ["cards", "quizzes", "maps", "present"];
ui.rvView = ui.rvView || (() => { try { const v = localStorage.getItem("studyboard:rvview"); return RV_VIEWS.includes(v) ? v : "cards"; } catch (e) { return "cards"; } })();
const rvSet = v => { ui.rvView = RV_VIEWS.includes(v) ? v : "cards"; try { localStorage.setItem("studyboard:rvview", ui.rvView); } catch (e) {} };
const rvWriting = () => !!(window.SBWRITE && SBWRITE.reviewHtml) && !inPreview();
const reviewSwitchHtml = () => `<div class="pview-tabs rv-tabs" role="tablist" aria-label="Review"><button role="tab" data-act="rv-view" data-id="cards" aria-selected="${ui.rvView === "cards" || (ui.rvView === "maps" && !window.SBCMAP) || (ui.rvView === "present" && !window.SBPRESENT)}">Flashcards</button><button role="tab" data-act="rv-view" data-id="quizzes" aria-selected="${ui.rvView === "quizzes"}">Quizzes</button>${window.SBCMAP ? `<button role="tab" data-act="rv-view" data-id="maps" aria-selected="${ui.rvView === "maps"}" aria-label="Concept Maps"><span class="rv-long">Concept Maps</span><span class="rv-short">Maps</span></button>` : ""}${window.SBPRESENT ? `<button role="tab" data-act="rv-view" data-id="present" aria-selected="${ui.rvView === "present"}" aria-label="Presentations"><span class="rv-long">Presentations</span><span class="rv-short">Present</span></button>` : ""}</div>`;
const QZ_GROUP_IC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 19.5c0-3.2 2.7-5.5 6-5.5s6 2.3 6 5.5"/><circle cx="17" cy="9" r="2.6"/><path d="M16.5 14.1c2.6.2 4.5 2.2 4.5 4.9"/></svg>';
// Quizzes you put away with Archive (qz.archived) stay on their deck, out of the list
// New quizzes (no qz.order yet) come first, newest first, then the ones you've put in order
const quizzesAll = archived => { const out = []; decksArr().forEach(d => (d.aiQuizzes || []).forEach(qz => { if (qz && qz.questions && qz.questions.length && !!qz.archived === !!archived) out.push({d, qz}); })); return out.sort((a, b) => (hasOrd(a.qz) - hasOrd(b.qz)) || byOrd(a.qz, b.qz) || (b.qz.created || 0) - (a.qz.created || 0)); };
const qzFind = ref => { const [did, qid] = String(ref || "").split(":"), d = state.decks[did], qz = d && (d.aiQuizzes || []).find(x => x.id === qid); return qz ? {d, qz} : null; };
// Archive buttons show the app's archive box (ARCHIVE, 01-notes.js), the same on every page
const FC_ARCH = n => ARCHIVE.replace('width="26" height="26"', `width="${n}" height="${n}"`).replace('stroke-width="1.8"', 'stroke-width="2"');
const qzArchBtn = () => { const n = quizzesAll(true).length; return `<button class="btn small trash-btn fc-arch-btn" data-act="qz-arch-open" aria-label="Archived Quizzes${n ? ` (${n})` : ""}" title="Archived Quizzes${n ? ` (${n})` : ""}">${FC_ARCH(16)}${n ? `<span>${n}</span>` : ""}</button>`; };
function qzSetArchived(ref, on){
  const f = qzFind(ref); if (!f) return;
  const d = clone(f.d), qz = d.aiQuizzes.find(x => x.id === f.qz.id); if (on) qz.archived = true; else delete qz.archived; d.updated = Date.now();
  if (on && ui.qzOpen === ref) ui.qzOpen = null;
  saveDeck(d, on ? `Archived ${f.qz.title || "the quiz"}` : `Restored ${f.qz.title || "the quiz"}`);
}
function qzDelete(ref){
  const f = qzFind(ref); if (!f) return;
  const d = clone(f.d); d.aiQuizzes = d.aiQuizzes.filter(x => x.id !== f.qz.id); d.updated = Date.now();
  if (ui.qzOpen === ref) ui.qzOpen = null;
  saveDeck(d, `Deleted ${f.qz.title || "the quiz"}`);
}
function archivedQuizzesSheet(){
  const list = quizzesAll(true);
  openSheet(`<div class="sheet fc-arch-sheet">${head("Archived Quizzes")}<div class="sheet-body">
    ${/* empty: the same empty-state box as Archived Decks, not a lone small sentence */ list.length ? `<p class="mini" style="margin:0 0 10px">Quizzes you archived stay here, out of your quiz list, until you restore them.</p>` : `<div class="empty fc-arch-empty"><span class="fc-arch-ic" aria-hidden="true">${ARCHIVE}</span><strong>No Archived Quizzes</strong>Use a quiz's Archive button to put it away here without deleting it.</div>`}
    ${list.length ? `<div class="deck-archived"><ul>${list.map(({d, qz}) => { const c = courseOf(d.courseId);
      return `<li><span class="da-name"><b>${esc(qz.title || "Practice Quiz")}</b><span class="mini">${esc(c ? courseLabel(c) : "General")} · ${qz.questions.length} question${qz.questions.length === 1 ? "" : "s"}</span></span><span class="da-btns"><button class="btn small" data-act="qz-unarchive" data-id="${esc(d.id + ":" + qz.id)}">Restore</button><button class="btn small danger" data-act="qz-arch-del" data-id="${esc(d.id + ":" + qz.id)}" aria-label="Delete ${esc(qz.title || "Practice Quiz")}">Delete</button></span></li>`; }).join("")}</ul></div>` : ""}</div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Done</button></div></div>`);
}
// One quiz: its questions with the answers (and why), and what you can do with it
function viewQuizDetail(d, qz){
  const c = courseOf(d.courseId), res = qz.results || [], last = res[res.length - 1], best = res.reduce((m, r) => Math.max(m, r.total ? r.score / r.total : 0), 0);
  const TL = {single: "One answer", multiple: "Select all that apply", order: "Put in order", truefalse: "True or false", short: "Short answer"};
  const CHK = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
  // True and False are lettered T and F, as on the question while it's taken (they were A and B here)
  const hide = !!ui.qzHide, L = k => String.fromCharCode(65 + k);
  const ans = (q, i) => {
    if (q.type === "short") return `<div class="qzd-ans qzd-hide" data-act="qz-reveal" data-i="${i}"><span class="qzd-ck">${CHK}</span><span>${esc(q.answer)}</span></div>`;
    if (q.type === "order") return `<ol class="qzd-opts qzd-hide" data-act="qz-reveal" data-i="${i}">${q.correct.map((ix, k) => `<li><span class="qzd-l">${k + 1}</span><span>${esc(q.options[ix])}</span></li>`).join("")}</ol>`;
    return `<ul class="qzd-opts qzd-mc" data-act="qz-reveal" data-i="${i}">${q.options.map((o, k) => { const ok = q.correct.includes(k); return `<li class="${ok ? "ok" : ""}"><span class="qzd-l"><i class="lt">${q.type === "truefalse" && /^(true|false)$/i.test(String(o).trim()) ? String(o).trim()[0].toUpperCase() : L(k)}</i>${ok ? `<i class="ck">${CHK}</i>` : ""}</span><span>${esc(o)}</span></li>`; }).join("")}</ul>`;
  };
  const qs = qz.questions.map((q, i) => `<li class="qzd-q${typeof aiFresh === "function" && aiFresh(q.id) ? " ai-new" : ""}"><span class="qzd-n">${i + 1}</span><div class="qzd-body">
      <span class="qzd-type">${esc(TL[q.type] || "Question")}</span>
      <p class="qzd-stem">${esc(q.stem)}</p>
      ${ans(q, i)}
      ${q.rationale ? `<details class="qzd-why"><summary>Explanation</summary><p>${esc(q.rationale)}</p></details>` : ""}</div></li>`).join("");
  const ref = d.id + ":" + qz.id;
  return `<button class="back" data-act="qz-back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>All Quizzes</button>
    <div class="deck-head g2-head dk2" style="--c:${esc(colorOf(d.courseId))}">
      <div class="g2-band"><span class="g2-kick g2-kick2"><span class="g2-k1">${esc(c ? courseLabel(c) : "General")}</span><span class="g2-k2">${qz.kind === "case" ? "Case Study" : "Quiz"}</span></span>
        <div class="row-actions"><button class="btn primary" data-act="ai-quiz-start" data-deck="${esc(d.id)}" data-id="${esc(qz.id)}" aria-description="${RV_HOW}">${/* the same word as its card's button */ res.length ? "Retake" : "Start"}</button><button class="btn" data-act="qz-share" data-deck="${esc(d.id)}" data-id="${esc(qz.id)}">Share</button><button class="btn" data-act="qz-edit" data-id="${esc(ref)}">Edit</button><button class="btn" data-act="qz-archive" data-id="${esc(ref)}">Archive</button><button class="btn" data-act="ai-quiz-del" data-deck="${esc(d.id)}" data-id="${esc(qz.id)}">Delete</button></div></div>
      <div class="g2-low"><span class="g2-ring" aria-hidden="true">${c ? courseRingHtml(c) : GENERAL_ICON}</span>
        <div class="g2-txt"><h2>${esc(qz.title || "Practice Quiz")}</h2>
          <p class="deck-src">From <b>${esc(quizFrom(d, qz))}</b></p>
          <div class="deck-stats ds-strip">${dStat(qz.questions.length, qz.questions.length === 1 ? "question" : "questions")}${last ? dStat(/* a percent like best beside it and the quiz's card ("3/10" next to "30%" read as two scales) */ `${last.total ? Math.round(last.score / last.total * 100) : 0}%`, "last score") + dStat(`${Math.round(best * 100)}%`, "best", best >= 0.7 ? "ok" : "") : ""}</div></div></div>
    </div>
    ${typeof aiLiveBar === "function" ? aiLiveBar(d.id) : ""}${qz.kind === "case" && qz.scenario ? `<p class="qzd-scen">${esc(qz.scenario)}</p>` : ""}
    <section class="c2-card2 c2-box qzd-card${hide ? " qzd-hidden" : ""}" style="--c:${esc(colorOf(d.courseId))}"><div class="qzd-head">${c2Head("goals", "Questions", qz.questions.length)}<button type="button" class="btn small" data-act="qz-hide" aria-pressed="${hide}">${hide ? "Show Answers" : "Hide Answers"}</button></div>
      ${hide ? `<p class="mini qzd-hint">Answers are hidden. ${matchMedia("(pointer:coarse)").matches ? "Tap" : "Click"} one to check it.</p>` : ""}<ol class="qzd-list">${qs}</ol></section>`;
}
// A quiz's cover: its first question on the sheet, with empty answer bubbles. The right answer is never marked, and never listed first
function qzSheet(qz){
  const q = (qz.questions || [])[0] || {}, n = (qz.questions || []).length;
  let opts = Array.isArray(q.options) ? q.options.map((o, i) => [String(o), i]) : [];
  if (opts.length > 1 && (q.correct || []).includes(opts[0][1])) opts = opts.slice(1).concat(opts.slice(0, 1));
  const lines = q.type === "short" || !opts.length ? `<i class="rv-ln"></i><i class="rv-ln"></i>` : opts.slice(0, 3).map(([o]) => `<span class="rv-opt"><i></i>${esc(o.replace(/\s+/g, " ").slice(0, 60))}</span>`).join("");
  // the quiz's name heads the sheet, above its first question
  return `<span class="rv-sheet"><span class="rv-qt"><span class="rv-title">${esc(qz.title || "Practice Quiz")}</span></span><span class="rv-qn">Question 1 of ${n}</span><span class="rv-q">${esc(String(q.stem || "").replace(/\s+/g, " ").slice(0, 110))}</span>${lines}</span>`;
}
function viewQuizzes(){
  if (ui.qzOpen) { const f = qzFind(ui.qzOpen); if (f && !f.qz.archived) return viewQuizDetail(f.d, f.qz); ui.qzOpen = null; }
  const q = ui.q.trim().toLowerCase(), all = quizzesAll();
  const list = all.filter(({d}) => ui.filter === "all" || d.courseId === ui.filter).filter(({d, qz}) => !q || [qz.title, d.name, qz.style].join(" ").toLowerCase().includes(q));
  const cards = list.map(({d, qz}) => { const c = courseOf(d.courseId), res = qz.results || [], last = res[res.length - 1], n = qz.questions.length, nm = esc(qz.title || "Practice Quiz"), key = esc(d.id + ":" + qz.id);
    const best = res.length ? Math.round(res.reduce((m, r) => Math.max(m, r.total ? r.score / r.total : 0), 0) * 100) : null, lastPct = last && last.total ? Math.round(last.score / last.total * 100) : null;
    // the question count is already on the cover's corner, so the footer names where the quiz came from (it was cut off after "from")
    // each score keeps its word: a narrow card wrapped "Best 0% · last" above a lone "0%"
    const meta = best != null ? `Best\u00a0${best}% · Last\u00a0${lastPct}%` : `From ${esc(quizFrom(d, qz))}`;
    const qCount = qz.kind === "case" ? "Case Study" : `${n} question${n === 1 ? "" : "s"}`;
    return `<article class="rv-card rv-quiz" data-rv="${key}" style="--c:${esc(colorOf(d.courseId))}">
      <button class="rv-peek rv-clip" data-act="qz-open" data-id="${key}" aria-label="Open ${nm}">
        <span class="rv-chip"><span class="fc-ic" aria-hidden="true">${c ? courseRingHtml(c) : GENERAL_ICON}</span>${esc(c ? courseLabel(c) : "General")}</span>
        <span class="rv-board" aria-hidden="true"><i class="rv-clamp"></i>${qzSheet(qz)}</span>
        <span class="rv-stamp${best == null ? " new" : ""}" aria-hidden="true">${best == null ? "New" : best + "%"}</span>
        <span class="rv-count">${qCount}</span>
      </button>
      <div class="rv-foot rv-foot-bar">${rvLine(`data-act="qz-open" data-id="${key}"`, esc(c ? courseLabel(c) : "General"), qCount, nm)}${rvDots(nm)}
      <div class="rv-row"><span class="mini rv-sub" title="${meta}">${meta}</span>
      <div class="rv-cacts"><button class="icon-btn rv-ib" data-act="qz-share" data-deck="${esc(d.id)}" data-id="${esc(qz.id)}" aria-label="Share ${nm}" data-menu="Share" title="Share">${RV_SHARE}</button><button class="icon-btn rv-ib rv-arch" data-act="qz-archive" data-id="${key}" data-menu="Archive" title="Put this quiz away" aria-label="Archive ${nm}">${FC_ARCH(18)}</button><button class="btn small primary rv-go" data-act="ai-quiz-start" data-deck="${esc(d.id)}" data-id="${esc(qz.id)}">${best == null ? "Start" : "Retake"}</button></div></div></div></article>`; }).join("");
  return `<div class="view-head" data-qz-list><h2>Quizzes</h2>${window.SBSHARE ? SBSHARE.libBtn("quizzes") : ""}<button class="btn small sm-btn" data-act="grp-share-any" data-kind="quiz" aria-label="Share With a Group" title="Share quizzes with a study group: everyone takes them in their own app and sees the best scores">${QZ_GROUP_IC}<span class="sm-lbl">Share With a Group</span></button>${/* nothing to restore yet: skip the archive and trash icons, like Flashcards */ !all.length && !quizzesAll(true).length && !trashBtn("quiz") ? "" : qzArchBtn() + (trashBtn("quiz") || `<button class="btn small trash-btn" data-act="trash-open" data-kind="quiz" aria-label="Recently Deleted" title="Recently Deleted"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>`)}</div>
    ${all.length ? chipsHtml() : ""}${q ? `<div class="search-note">Showing quizzes that match “${esc(ui.q.trim())}”. <button class="link-btn" data-act="search-clear">Clear Search</button></div>` : ""}
    ${list.length ? `<div class="qz-grid rv-grid">${cards}</div>` : `<div class="empty${all.length ? "" : " sb-es"}" style="margin-top:14px">${all.length ? "" : emptyArt("quizzes")}<strong>${all.length ? "No Quizzes Match" : "No Quizzes Yet"}</strong>${all.length ? "Try another course or search." : (inPreview() ? "Make a quiz from one of your flashcard decks." : "Upload your slides, notes or readings and " + esc(aiWho("AI")) + " writes a practice quiz. Or make one from a flashcard deck, or write your own.")}<br><div class="row-actions" style="justify-content:center;margin-top:10px">${inPreview() || all.length ? "" : `<button class="btn primary ai-btn" data-act="qz-ai">${AI_ICON} From Slides or Notes</button>`}<button class="btn${inPreview() ? " primary" : ""}" data-act="qz-from-deck">From a Deck</button><button class="btn" data-act="qz-write">Write Your Own</button></div></div>`}
    <section class="grp-strip"><div class="grp-strip-txt">${QZ_GROUP_IC}<span><b>Study Together</b><span class="mini">Share quizzes with a study group: everyone takes them in their own app and sees the best scores.</span></span></div>
      <div class="grp-strip-btns"><button class="btn small" data-act="grp-page">Study Groups</button></div></section>`;
}
/* Review hero: what's ready, about how long, and one Start button */
// Decks with cards to review or learn, in the chosen course
const readyDecks = course => decksArr().filter(d => (!course || course === "all" || d.courseId === course) && d.cards.some(c => !c.draft && !c.suspended && (cardDue(c) || cardNew(c)))).map(d => d.id);
// Days you rated at least one card, as {day: count}. An older version kept a plain list of days: read either shape, write the count.
function fcDayMap(v){
  if (Array.isArray(v)) { const o = {}; v.forEach(d => { if (typeof d === "string") o[d] = Math.max(1, o[d] || 0); }); return o; }
  return v && typeof v === "object" ? Object.assign({}, v) : {};
}
function markReviewDay(){
  const today = todayISO(), raw = state.settings && state.settings.fcDays, cur = fcDayMap(raw);
  if (!Array.isArray(raw) && Number(cur[today]) > 0) return;
  cur[today] = Math.max(1, Number(cur[today]) || 0);
  state.settings = Object.assign({}, state.settings, {fcDays: cur});
  saveSettings();
}
function reviewDays(){
  const out = new Set(Object.keys(fcDayMap(state.settings && state.settings.fcDays)));
  decksArr().forEach(d => d.cards.forEach(c => { if (c.last) out.add(c.last); }));
  return out;
}
function reviewWeekHtml(){
  const today = todayISO(), wd = (parse(today).getDay() + 6) % 7, mon = addDays(today, -wd), done = reviewDays();
  let n = 0;
  const cells = tr("dow.narrow", "M|T|W|T|F|S|S").split("|").map((l, i) => {
    const d = addDays(mon, i), on = done.has(d); if (on && d <= today) n++;
    return `<span class="rv-wd${d === today ? " now" : ""}${on ? " on" : ""}${d > today ? " later" : ""}"><i>${on ? '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : ""}</i>${l}</span>`;
  }).join("");
  return `<div class="rv-week" role="img" aria-label="Reviewed on ${n} day${n === 1 ? "" : "s"} this week">${cells}</div>`;
}
function reviewHeroHtml(){
  const course = ui.filter || "all", inC = decksArr().filter(d => course === "all" || d.courseId === course), cards = inC.reduce((s, d) => s + d.cards.filter(c => !c.draft && !c.suspended).length, 0);
  if (!cards) return "";
  const ids = readyDecks(course), n = studyCounts(ids), ready = n.due + n.fresh, w = weakSpots(inC.map(d => d.id));
  const names = ids.map(id => state.decks[id].name), deckWords = names.length <= 2 ? names.join(" and ") : `${names.slice(0, 2).join(", ")} and ${names.length - 2}\u00a0more`; // "4 more" stays on one line
  const cids = new Set(inC.map(d => d.courseId).filter(Boolean)), isEx = t => window.SBEXAM ? SBEXAM.EXAMMODE.isExam(t) : /^(Exam|Quiz)$/.test(t.type);
  const ex = tasksArr().filter(t => t.status !== "done" && t.due && t.due >= todayISO() && cids.has(t.courseId) && isEx(t) && dayDiff(todayISO(), t.due) <= 21).sort((a, b) => a.due.localeCompare(b.due))[0];
  const exD = ex ? dayDiff(todayISO(), ex.due) : 0, exWords = ex ? `${ex.title} is ${exD === 0 ? "today" : exD === 1 ? "tomorrow" : `in ${exD} days`}` : "";
  let title, sub, mins = 0;
  if (ready) {
    mins = Math.max(1, Math.round((n.now * 10 + n.fresh * 20) / 60));
    // due and new cards are counted apart, so the number due matches the Review tab's badge (which counts due cards only)
    title = n.due && n.fresh ? `${n.due} card${n.due === 1 ? "" : "s"} due + ${n.fresh} new` : n.fresh ? `${n.fresh} new card${n.fresh === 1 ? "" : "s"} to learn` : `${ready} card${ready === 1 ? "" : "s"} ready to review`;
    sub = [`About ${mins} minute${mins === 1 ? "" : "s"}`, deckWords, exWords];
    // more due than one session takes: the time is for this session, and the rest wait for the next
    if (n.due > n.now) sub.splice(1, 0, `${n.now} this session, the rest next time`);
    // exam-aware: how many of today's cards count toward the nearest exam whose Prep Plan links their deck
    const forEx = {}; inC.forEach(d => { const e = fcTopicExam(d.id); if (e) { const k = d.cards.filter(c => !c.draft && !c.suspended && cardDue(c)).length; if (k) forEx[e.id] = {e, n: ((forEx[e.id] || {}).n || 0) + k}; } });
    const fx = Object.values(forEx).sort((a, b) => a.e.due < b.e.due ? -1 : 1)[0];
    if (fx && n.due) { title = `${n.due} due today, ${Math.min(fx.n, n.due)} for ${fx.e.title}`; if (n.fresh) sub.splice(1, 0, `plus ${n.fresh} new`); }
  } else {
    const next = inC.reduce((m, d) => d.cards.reduce((mm, c) => !c.draft && !c.suspended && c.seen > 0 && cardDueOn(c) && cardDueOn(c) > todayISO() && (!mm || cardDueOn(c) < mm) ? cardDueOn(c) : mm, m), "");
    const nd = next ? dayDiff(todayISO(), next) : 0;
    title = "All caught up";
    sub = [next ? `Next review ${nd === 1 ? "tomorrow" : nd < 7 ? parse(next).toLocaleDateString(undefined, {weekday: "long"}) : fmtShort(next)}` : "Nothing is due", exWords];
  }
  // on a phone the button is a round icon (the words stay its name), so Start Review can share its line
  const more = n.due || w.n ? `<button class="btn rv-more" data-act="fc-review-menu" aria-label="Review Options" title="Review Options"><svg class="rv-more-ic" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg><span class="rv-more-t">Review Options</span></button>` : "";
  // Read or Listen: the same cards read aloud (99-pro.js SBLISTEN), on a walk or a commute
  const listen = ready && window.SBLISTEN && SBLISTEN.can() ? `<button class="btn rv-listen" data-act="ls-review" data-course="${esc(course)}" aria-label="Listen to these cards">${SBLISTEN.icon}<span>Listen</span>${window.SBPRO && SBPRO.locked && SBPRO.locked() && typeof PRO_BADGE === "string" ? " " + PRO_BADGE : ""}</button>` : "";
  // the time reads "About 7 minutes", or "~7 min" where a phone keeps it to one line
  // the exam opens itself (its date, a jump to the Calendar), so the countdown connects to the planner
  const subHtml = sub.filter(Boolean).map((x, i) => i === 0 && mins ? `<span class="rv-min-l">${esc(x)}</span><span class="rv-min-s">~${mins} min</span>` : ex && x === exWords ? `<button type="button" class="link-btn rv-exam" data-act="edit-task" data-id="${esc(ex.id)}" title="Open ${esc(ex.title)}">${esc(x)}</button>` : esc(x))
    // the "·" before the exam link is its own span: rvExamDot hides it when the line wraps there, so no line ends on a lone dot
    .map((h, i) => i === 0 ? h : / rv-exam"/.test(h) ? ` <span class="rv-dot" aria-hidden="true">·</span> ${h}` : ` · ${h}`).join("");
  return `<section class="rv-hero${ready ? "" : " done"}" aria-label="Review">
    <span class="rv-stack" aria-hidden="true"><i></i><i></i><i></i></span>
    <div class="rv-t"><h3>${esc(title)}</h3><p>${subHtml}</p></div>
    ${reviewWeekHtml()}
    ${goalRingHtml()}
    <div class="rv-cacts">${ready ? `<button class="btn primary rv-go" data-act="fc-review-start" data-course="${esc(course)}">Start Review</button>` : ""}${listen}${more}</div>
  </section>`;
}
function viewFlashcards(){
  if (ui.fc && ui.fc.mode === "study") return viewStudy();
  if (ui.fc && ui.fc.mode === "quiz") return viewQuiz();
  if (ui.fc && ui.fc.mode === "aiquiz") return viewAiQuiz();
  if (ui.deckId && state.decks[ui.deckId]) return viewDeck(state.decks[ui.deckId]);
  ui.deckId = null;
  // an open quiz is its own page, like an open deck: no Flashcards / Quizzes / Maps strip above it
  if (ui.rvView === "quizzes") { const open = ui.qzOpen && (f => f && !f.qz.archived)(qzFind(ui.qzOpen)); return (open ? "" : reviewSwitchHtml()) + viewQuizzes(); }
  if (ui.rvView === "maps" && window.SBCMAP) return reviewSwitchHtml() + SBCMAP.listHtml();
  if (ui.rvView === "present" && window.SBPRESENT) return reviewSwitchHtml() + SBPRESENT.listHtml();
  const ds = decksShown().filter(d => ui.filter === "all" || d.courseId === ui.filter).filter(d => fcMatches(d, ui.q));
  const tiles = ds.map(d => {
    const st = deckStats(d), c = courseOf(d.courseId);
    const cs = cardStyleOf(d), nm = esc(d.name);
    return `<article class="rv-card rv-deck" data-rv="${esc(d.id)}" style="--c:${esc(colorOf(d.courseId))}">
      <button class="rv-peek rv-fan cs-${esc(cs)}" data-act="fc-open" data-id="${esc(d.id)}" aria-label="Open ${nm}">
        <span class="face rv-f rv-f3" aria-hidden="true"></span><span class="face rv-f rv-f2" aria-hidden="true"></span>
        <span class="face rv-f rv-f1" aria-hidden="true"><span class="face-text rv-title" title="${nm}">${nm}</span></span>
        <span class="rv-chip"><span class="fc-ic" aria-hidden="true">${c ? courseRingHtml(c) : GENERAL_ICON}</span>${esc(c ? courseLabel(c) : "General")}</span>
        <span class="rv-count">${st.total} card${st.total === 1 ? "" : "s"}</span>
      </button>
      <div class="rv-foot rv-foot-bar">
        ${rvLine(`data-act="fc-open" data-id="${esc(d.id)}"`, esc(c ? courseLabel(c) : "General"), `${st.total} card${st.total === 1 ? "" : "s"}`, nm)}${rvDots(nm)}
        ${st.total ? `<div class="rv-known"><span class="mastery" role="img" aria-label="${st.known}% known" title="${st.known}% known. It rises as you review and rate cards well, and falls when you skip reviews or mark cards as not known."><i style="width:${st.known}%"></i></span><span class="mini" aria-hidden="true">${st.known}% known</span></div>` : ""}
        <div class="rv-row"><div class="rv-sub">${window.SBEXAM ? SBEXAM.deckTag(d) : ""}<span class="mini rv-due">${st.due || st.fresh ? `<b>${st.due} due</b> · ${st.fresh} new` : st.total ? "All caught up" : "No cards yet"}</span></div>
      <div class="rv-cacts"><button class="icon-btn rv-ib" data-act="fc-share" data-id="${esc(d.id)}" aria-label="Share ${nm}" data-menu="Share" title="Share" ${st.total ? "" : "disabled"}>${RV_SHARE}</button><button class="icon-btn rv-ib rv-arch" data-act="fc-archive" data-id="${esc(d.id)}" data-menu="Archive" title="Put this deck away when you're done studying it" aria-label="Archive ${nm}">${FC_ARCH(18)}</button><button class="btn small primary rv-go" data-act="fc-study" data-id="${esc(d.id)}" aria-description="${RV_HOW}" ${st.total ? "" : "disabled"}>Study</button></div></div></div>
    </article>`;
  }).join("");
  return reviewSwitchHtml() + `<div class="view-head" data-fc-list><h2>Flashcards</h2>
      ${window.SBSHARE ? SBSHARE.libBtn() : ""}<button class="btn small sm-btn" data-act="grp-share-menu" aria-label="Share or Import" title="Share or Import">${QZ_GROUP_IC}<span class="sm-lbl">Share or Import</span></button>${/* a first-time student has nothing archived or deleted, so the two icon buttons would only be clutter beside the empty state */
      !decksArr().length && !archivedDecks().length && !trashBtn("deck") ? "" : archBtn() + (trashBtn("deck") || `<button class="btn small trash-btn" data-act="trash-open" data-kind="deck" aria-label="Recently Deleted" title="Recently Deleted"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg></button>`)}</div>
    ${reviewHeroHtml()}${decksShown().length || !matchMedia("(min-width:701px) and (pointer:coarse)").matches ? chipsHtml() : ""}${ui.q.trim() ? `<div class="search-note">Showing decks that match “${esc(ui.q.trim())}”. <button class="link-btn" data-act="search-clear">Clear Search</button></div>` : ""}
    ${ds.length ? `<div class="deck-grid rv-grid">${tiles}</div>` : `<div class="empty${decksArr().length ? "" : " sb-es"}" style="margin-top:14px">${decksArr().length ? "" : emptyArt()}<strong>${deckListArr().length ? "No Decks Match" : "No Decks Yet"}</strong>${decksArr().length ? "Try another course or search." : "Add cards or paste a list, then study them." + (inPreview() ? "" : " Or upload slides and let " + esc(aiWho("AI")) + " make them.")}<br><div class="row-actions" style="justify-content:center;margin-top:10px"><button class="btn primary" data-act="fc-new">New Deck</button>${inPreview() || decksArr().length ? "" : `<button class="btn ai-btn" data-act="fc-ai">${AI_ICON} Create with ${esc(aiWho("AI"))}</button>`}</div></div>`}`;
}
/* Titles on the Review cards' covers (a deck's front card (fitted by rvTitlesFit, below), a quiz's sheet, a presentation's screen, a paper's page) shrink to fit their
   three lines rather than being cut off: after each render, each one too long for its box gets the largest size that fits (down to 55%;
   past that the "…" stays, for a title that long) */
const RV_FIT = ".rv-fan .rv-f1 .rv-title, .rv-sheet .rv-qt>span, .rv-pres .pr-pane b, .wsr-page .wsr-t";
function rvFit(root){
  const fits = el => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1;
  (root || document).querySelectorAll(RV_FIT).forEach(el => {
    if (el.matches(".rv-fan .rv-f1 .rv-title")) { const card = el.closest(".rv-deck"); if (card) { rvTitlesFit(card); return; } }
    // A title is fitted again only when its card's size or its text changed: other redraws around it (a pop-up opening,
    // the page's scrollbar going away) used to reset it and sometimes leave it at full size, so titles jumped behind pop-ups
    const box = el.parentElement, key = box ? `${box.clientWidth}x${box.clientHeight}|${el.textContent}` : "";
    if (!box || !box.clientWidth || !box.clientHeight) return;   // not laid out right now: leave it as it is
    if (el.dataset.fit === key) return;
    el.dataset.fit = key;
    el.style.fontSize = "";
    if (!el.clientHeight || fits(el)) return;
    const max = parseFloat(getComputedStyle(el).fontSize) || 14; let lo = max * 0.55, hi = max;
    el.style.fontSize = lo + "px"; if (!fits(el)) return;
    for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2; el.style.fontSize = mid + "px"; if (fits(el)) lo = mid; else hi = mid; }
    el.style.fontSize = lo.toFixed(2) + "px";
  });
}
(() => {
  if (typeof MutationObserver !== "function" || typeof document === "undefined") return;
  let q = 0; const go = () => { if (q) return; q = requestAnimationFrame(() => { q = 0; if (document.querySelector(RV_FIT)) rvFit(); }); };
  // New titles are sized at once, in the observer's own step, which runs before the browser paints. Waiting a frame let a redraw
  // made inside an animation frame (the scene themes redraw often) paint every long title at full size for one frame before it
  // shrank: the titles flickered and spilled out of their cards. Only additions that hold a title are measured.
  const holds = n => n.nodeType === 1 && (n.matches(RV_FIT) || !!n.querySelector(RV_FIT));
  const start = () => { new MutationObserver(ms => { if (ms.some(m => [...m.addedNodes].some(holds))) rvFit(); }).observe(document.body, {childList: true, subtree: true}); go(); };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
  addEventListener("resize", go);
  // once the fonts arrive, text has new widths in the same boxes: fit everything again
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { document.querySelectorAll(RV_FIT).forEach(el => { delete el.dataset.fit; }); go(); });
})();
/* Your own order for decks and quizzes: drag a tile (from anywhere on it; on touch, press and hold), or press Alt + Left or Right Arrow */
const RV_TILE = ".rv-grid > .rv-card[data-rv], [data-rv-kind] > [data-rv]", RV_HOW = "Drag to reorder, or press Alt + Left or Right Arrow";
/* What a press on a Review card is for: the button it's on, or, anywhere else on the card (the "7 due" line, the progress bar, the gaps), the
   card's cover, which opens it. Those parts used to do nothing, so a press that missed the name or the cover seemed to be ignored */
function rvPart(target){
  const tile = target && target.closest && target.closest(RV_TILE); if (!tile || target.closest("input, select, textarea, label, a[href], summary, [contenteditable]")) return null;
  const el = target.closest("[data-act], button"); return el && tile.contains(el) ? el : tile.querySelector(".rv-peek, .cm-peekb, .wsr-peekb");
}
const RV_HOLD = 500;  // how long a finger rests on a card to pick it up (at 350 an unhurried tap picked it up instead of opening it)
// The decks in the order the list shows them: yours once you've moved one, else the exam's course first
function decksShown(){ const ds = deckListArr(); return window.SBEXAM && !ds.some(hasOrd) ? SBEXAM.sortDecks(ds) : ds; }
// Saves the order of the tiles shown; ones a course filter or search hides keep their places among the rest
function rvSave(isQuiz, shownKeys, label){
  const full = isQuiz ? quizzesAll().map(x => x.d.id + ":" + x.qz.id) : decksShown().map(d => d.id), shown = new Set(shownKeys);
  let k = 0; const keys = full.map(key => shown.has(key) ? shownKeys[k++] : key);
  if (keys.join("|") === full.join("|")) return false;
  const changes = [], now = Date.now();
  if (isQuiz) {
    const by = {};
    keys.forEach((key, i) => { const f = qzFind(key); if (!f || f.qz.order === (i + 1) * 10) return; const d = by[f.d.id] || (by[f.d.id] = clone(f.d)); d.aiQuizzes.find(x => x.id === f.qz.id).order = (i + 1) * 10; });
    Object.values(by).forEach(d => { d.updated = now; changes.push({kind: "deck", id: d.id, after: d}); });
  } else keys.forEach((id, i) => { const d = state.decks[id]; if (d && d.order !== (i + 1) * 10) changes.push({kind: "deck", id, after: Object.assign(clone(d), {order: (i + 1) * 10, updated: now})}); });
  if (changes.length) applyChanges(changes, label);
  return changes.length > 0;
}
const rvName = (isQuiz, key) => { if (!isQuiz) return (state.decks[key] || {}).name || "the deck"; const f = qzFind(key); return (f && f.qz.title) || "the quiz"; };
const rvMoved = (isQuiz, keys, key) => `Moved ${rvName(isQuiz, key)} to ${keys.indexOf(key) + 1} of ${keys.length}`;
/* Other card lists (Concept Maps, Presentations, Writing Studio) drag the same way: their grid has data-rv-kind and each card data-rv.
   The order is kept in settings.rvOrder[kind] (it syncs), and a list asks SBRV.order for it. full() gives every key in the order now
   shown (cards a filter hides keep their places among the rest); after() runs once it's saved (Concept Maps switch to My Order). */
const RV_KINDS = {};
window.SBRV = {
  reg: (kind, o) => { RV_KINDS[kind] = o; },
  // items in your order: ones you've placed first in that order, newer ones (not placed yet) ahead of them, as the list had them
  order: (kind, items, keyOf) => {
    const saved = ((state.settings || {}).rvOrder || {})[kind]; if (!Array.isArray(saved) || !saved.length) return items;
    const at = new Map(saved.map((k, i) => [k, i])), fresh = items.filter(x => !at.has(keyOf(x))), placed = items.filter(x => at.has(keyOf(x))).sort((a, b) => at.get(keyOf(a)) - at.get(keyOf(b)));
    return fresh.concat(placed);
  },
  has: kind => !!(((state.settings || {}).rvOrder || {})[kind] || []).length
};
function rvKindSave(kind, shownKeys, key){
  const K = RV_KINDS[kind]; if (!K) return;
  const full = K.full(), shown = new Set(shownKeys);
  let k = 0; const keys = full.map(x => shown.has(x) ? shownKeys[k++] : x);
  const prev = (((state.settings || {}).rvOrder || {})[kind] || []).slice();
  if (keys.join("|") === full.join("|") && prev.length) return;
  const put = v => { state.settings.rvOrder = Object.assign({}, state.settings.rvOrder || {}, {[kind]: v}); saveSettings(); render(); };
  put(keys);
  const nm = K.name ? K.name(key) : "it";
  toast(`Moved ${nm} to ${keys.indexOf(key) + 1} of ${keys.length}`, () => { put(prev); toast("Undone"); });
}
const rvCalm = () => window.SBMotion ? SBMotion.level() === "static" : !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
let rvDrag = null;
document.addEventListener("pointerdown", e => {
  // a drag left open (its finger's end never came through) is dropped by the next tap, so the page never stays stuck
  if (rvDrag && e.pointerId !== rvDrag.pid) { const was = rvDrag.started; rvEnd(was); if (was) return; }
  if (rvDrag || (e.pointerType === "mouse" && e.button !== 0)) return;
  const el = e.target.closest && e.target.closest(RV_TILE); if (!el) return;
  if (ui.tab !== "flashcards" && !el.parentNode.dataset.rvKind) return;
  if (el.parentNode.dataset.rvKind && e.target.closest("input, select, textarea, a[href], [contenteditable]")) return;
  rvDrag = {el, grid: el.parentNode, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, pid: e.pointerId, touch: e.pointerType !== "mouse", started: false};
  if (rvDrag.touch) { const was = rvDrag; holdTimer(was, RV_HOLD, () => { if (rvDrag === was && !was.started) rvStart(); }); }
});
document.addEventListener("pointermove", e => {
  if (!rvDrag || e.pointerId !== rvDrag.pid) return;
  rvDrag.x = e.clientX; rvDrag.y = e.clientY;
  if (rvDrag.started) { e.preventDefault(); return; }
  // A mouse drags after a short move (so clicks still work); a touch that moves before the hold is a scroll
  const far = Math.hypot(rvDrag.x - rvDrag.x0, rvDrag.y - rvDrag.y0);
  if (rvDrag.touch) { if (far > 10) rvEnd(false); } else if (far > 6) rvStart();
}, {passive: false});
document.addEventListener("pointerup", e => { if (rvDrag && e.pointerId === rvDrag.pid) rvEnd(true); });
// Phones can take a held touch over for scrolling part way: keep following the finger
document.addEventListener("pointercancel", e => { if (!rvDrag || e.pointerId !== rvDrag.pid) return; if (rvDrag.started && rvDrag.touch) rvDrag.viaTouch = true; else rvEnd(false); });
document.addEventListener("touchmove", e => { if (!rvDrag || !rvDrag.started) return; e.preventDefault(); const t = e.touches[0]; if (t) { rvDrag.x = t.clientX; rvDrag.y = t.clientY; } }, {passive: false});
// The finger lifting drops the tile. iOS can end a touch it took over with touchcancel instead of touchend, and a drag waiting
// for a touchend that never came stayed open (the tile floating, the page not redrawing, so no tab or button worked): both drop it
const rvLift = e => { if (rvDrag && rvDrag.started && rvDrag.touch && !(e.touches && e.touches.length)) rvEnd(true); };
document.addEventListener("touchend", rvLift);
document.addEventListener("touchcancel", rvLift);
document.addEventListener("visibilitychange", () => { if (document.hidden && rvDrag) rvEnd(false); });
// A finger's tap on a card presses what it's on as the finger lifts. Left to the browser, iOS first points an imaginary mouse at the card and
// only clicks when nothing on the page changes for it, so a tap could do nothing until it was made again. A hold, a scroll and a tap
// that stops a scroll aren't taps; anything typed in, and links, keep the browser's own
let rvTap = null, rvScrollAt = -1e9;
// The whole card gives a little under a finger that would open it, wherever on the card it is (99-smooth.css .rv-press); Study and the ... menu give by themselves
let rvPressed = null;
const rvPressOff = () => { if (rvPressed) rvPressed.classList.remove("rv-press"); rvPressed = null; };
function rvPressOn(tile, el){
  const open = tile.querySelector(".rv-peek, .cm-peekb, .wsr-peekb");
  if (open && (el === open || (el.dataset.act === open.dataset.act && el.dataset.id === open.dataset.id))) { rvPressed = tile; tile.classList.add("rv-press"); }
}
document.addEventListener("scroll", e => { if (e.target === document) rvScrollAt = performance.now(); }, {passive: true});
document.addEventListener("touchstart", e => {
  rvTap = null; rvPressOff();
  const t = e.touches[0], tile = e.target.closest && e.target.closest(RV_TILE);
  if (!tile || e.touches.length !== 1 || e.defaultPrevented || performance.now() - rvScrollAt < 120) return;
  const el = rvPart(e.target); if (!el || el.disabled) return;
  const tap = rvTap = {el, x: t.clientX, y: t.clientY, at: e.timeStamp, key: tile.dataset.rv, act: el.dataset.act, id: el.dataset.id, top: window.scrollY};
  rvPressOn(tile, el);
  // (heard on the part that was touched: a redraw while the finger is down takes it off the page, and its lift no longer reaches the document)
  e.target.addEventListener("touchend", ev => {
    rvPressOff();
    if (rvTap !== tap) return; rvTap = null;
    const p = ev.changedTouches[0];
    if (!ev.cancelable || ev.defaultPrevented || (rvDrag && rvDrag.started) || Math.abs(window.scrollY - tap.top) > 4 || ev.timeStamp - tap.at > RV_HOLD + 100 || !p || Math.hypot(p.clientX - tap.x, p.clientY - tap.y) > 10) return;
    const now = tap.el.isConnected ? tap.el : [...document.querySelectorAll(`[data-rv="${CSS.escape(tap.key)}"] [data-act]`)].find(b => b.dataset.act === tap.act && b.dataset.id === tap.id);
    if (!now || now.disabled) return;
    ev.preventDefault(); now.click();
  }, {once: true, passive: false});
}, {passive: true});
document.addEventListener("touchmove", e => { const t = e.touches[0]; if (rvTap && (!t || e.touches.length > 1 || Math.hypot(t.clientX - rvTap.x, t.clientY - rvTap.y) > 10)) { rvTap = null; rvPressOff(); } }, {passive: true});
document.addEventListener("touchcancel", () => { rvTap = null; rvPressOff(); });
document.addEventListener("contextmenu", e => { if (rvDrag) e.preventDefault(); });
document.addEventListener("dragstart", e => { if (e.target.closest && e.target.closest(RV_TILE)) e.preventDefault(); });
window.addEventListener("keydown", e => { if (e.key === "Escape" && rvDrag && rvDrag.started) { e.preventDefault(); rvEnd(false); } });
window.addEventListener("blur", () => { if (rvDrag) rvEnd(false); });
function rvStart(){
  const d = rvDrag, el = d.el;
  clearTimeout(d.timer); rvPressOff();
  if (!el.isConnected) { rvDrag = null; return; }
  const r = el.getBoundingClientRect();
  d.started = true; renderBlocked = true;
  if (d.touch) sbHaptic("lift");
  try { getSelection().removeAllRanges(); } catch (x) {}
  d.dx = d.x - r.left; d.dy = d.y - r.top; d.gl = r.left; d.gt = r.top;
  const g = el.cloneNode(true);
  g.classList.add("ghost", "rv-ghost"); g.removeAttribute("data-rv"); g.setAttribute("aria-hidden", "true"); g.inert = true;
  Object.assign(g.style, {width: r.width + "px", height: r.height + "px", left: r.left + "px", top: r.top + "px"});
  document.body.appendChild(g); d.ghost = g;
  const ph = document.createElement("div"); ph.className = "placeholder rv-ph"; ph.style.height = r.height + "px";
  el.after(ph); el.style.display = "none"; d.ph = ph;
  document.body.classList.add("rv-dragging");
  d.raf = requestAnimationFrame(rvTick);
}
function rvTick(){
  const d = rvDrag; if (!d || !d.started) return;
  d.ghost.style.translate = (d.x - d.dx - d.gl) + "px " + (d.y - d.dy - d.gt) + "px";
  // Near the top or bottom edge the page scrolls (once you've moved, so a grab near an edge doesn't)
  if (Math.abs(d.y - d.y0) > 24) { if (d.y < 100) window.scrollBy(0, -10); else if (d.y > window.innerHeight - 100) window.scrollBy(0, 10); }
  rvPlace(d);
  d.raf = requestAnimationFrame(rvTick);
}
// Moves the gap next to the tile under the pointer: before it on its left half, after it on its right half (top and bottom halves in one column)
function rvPlace(d){
  if (performance.now() < (d.settle || 0)) return;
  const under = document.elementFromPoint(d.x, d.y), t = under && under.closest(RV_TILE), tiles = [...d.grid.children].filter(n => n !== d.el && n.matches(RV_TILE));
  let ref = null, after = false;
  if (t && t.parentNode === d.grid && t !== d.el) {
    const r = t.getBoundingClientRect(), oneCol = getComputedStyle(d.grid).gridTemplateColumns.trim().split(/\s+/).length < 2;
    ref = t; after = oneCol ? d.y > r.top + r.height / 2 : d.x > r.left + r.width / 2;
  }
  else if (!t && tiles.length) {
    // Past the last tile: the gap goes to the end
    const last = tiles[tiles.length - 1], lr = last.getBoundingClientRect(), gr = d.grid.getBoundingClientRect();
    if (d.x >= gr.left && d.x <= gr.right && d.y < gr.bottom + 80 && (d.y > lr.bottom || (d.y > lr.top && d.x > lr.right))) { ref = last; after = true; }
  }
  if (!ref || (after ? ref.nextElementSibling : ref.previousElementSibling) === d.ph) return;
  const calm = rvCalm(), was = calm ? [] : tiles.map(n => n.getBoundingClientRect());
  d.grid.insertBefore(d.ph, after ? ref.nextSibling : ref);
  if (calm) return;
  // The other tiles slide to their new places
  tiles.forEach((n, i) => { const r = n.getBoundingClientRect(), dx = was[i].left - r.left, dy = was[i].top - r.top; if ((dx || dy) && n.animate) n.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: "none"}], {duration: 180, easing: "cubic-bezier(.2,.7,.3,1)"}); });
  d.settle = performance.now() + 180;
}
function rvEnd(ok){
  const d = rvDrag; rvDrag = null; if (!d) return;
  clearTimeout(d.timer);
  if (!d.started) return;
  cancelAnimationFrame(d.raf); renderBlocked = false;
  suppressClick = true; setTimeout(() => { suppressClick = false; }, 400);
  document.body.classList.remove("rv-dragging");
  d.ghost.remove();
  const isQuiz = d.grid.classList.contains("qz-grid"), key = d.el.dataset.rv, kind = d.grid.dataset.rvKind;
  const keys = [...d.grid.children].filter(n => n === d.ph || (n !== d.el && n.matches(RV_TILE))).map(n => n === d.ph ? key : n.dataset.rv);
  if (ok && d.ph.parentNode) d.ph.replaceWith(d.el); else d.ph.remove();
  d.el.style.display = "";
  if (ok && kind) { const K = RV_KINDS[kind]; rvKindSave(kind, keys, key); if (K && K.after) K.after(); return; }
  if (ok) rvSave(isQuiz, keys, rvMoved(isQuiz, keys, key));
}
// Keyboard: Alt + Arrow keys move the focused tile one place
document.addEventListener("keydown", e => {
  if (!e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !/^Arrow(Left|Right|Up|Down)$/.test(e.key) || ui.tab !== "flashcards" || rvDrag) return;
  const el = e.target.closest && e.target.closest(RV_TILE); if (!el) return;
  e.preventDefault();
  const grid = el.parentNode, keys = [...grid.children].filter(n => n.matches(RV_TILE)).map(n => n.dataset.rv), key = el.dataset.rv, i = keys.indexOf(key), j = i + (/Left|Up/.test(e.key) ? -1 : 1);
  if (j < 0 || j >= keys.length) return;
  keys.splice(j, 0, keys.splice(i, 1)[0]);
  const isQuiz = grid.classList.contains("qz-grid"), act = e.target.dataset.act, sel = act ? `[data-act="${CSS.escape(act)}"]` : "button";
  if (rvSave(isQuiz, keys, rvMoved(isQuiz, keys, key))) setTimeout(() => { const t = document.querySelector(`[data-rv="${CSS.escape(key)}"]`), f = t && t.querySelector(sel); if (f) f.focus(); }, 60);
});
// Decks you put away with Archive (not the ones a finished term moved)
const archivedDecks = () => Object.values(state.decks || {}).filter(d => d.archived === "Archived").sort((a, b) => a.name.localeCompare(b.name));
const archBtn = () => { const n = archivedDecks().length; return `<button class="btn small trash-btn fc-arch-btn" data-act="fc-arch-open" aria-label="Archived Decks${n ? ` (${n})` : ""}" title="Archived Decks${n ? ` (${n})` : ""}">${FC_ARCH(16)}${n ? `<span>${n}</span>` : ""}</button>`; };
function archivedDecksSheet(){
  const list = archivedDecks();
  openSheet(`<div class="sheet fc-arch-sheet">${head("Archived Decks")}<div class="sheet-body">
    ${list.length ? `<p class="mini" style="margin:0 0 10px">Decks you archived stay here, out of your deck list and reviews, until you restore them.</p>` : `<div class="empty fc-arch-empty"><span class="fc-arch-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v9a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V9M10 13h4"/></svg></span><strong>No Archived Decks</strong>Use a deck's Archive button to put it away here without deleting it.</div>`}
    ${list.length ? `<div class="deck-archived"><ul>${list.map(d => { const c = courseOf(d.courseId);
      return `<li><span class="da-name"><b>${esc(d.name)}</b><span class="mini">${esc(c ? courseLabel(c) : "General")} · ${d.cards.length} card${d.cards.length === 1 ? "" : "s"}</span></span><span class="da-btns"><button class="btn small" data-act="fc-unarchive" data-id="${esc(d.id)}">Restore</button><button class="btn small danger" data-act="fc-arch-del" data-id="${esc(d.id)}" aria-label="Delete ${esc(d.name)}">Delete</button></span></li>`; }).join("")}</ul></div>` : ""}</div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Done</button></div></div>`);
}
function viewDeck(d){
  const st = deckStats(d), c = courseOf(d.courseId);
  const q = ui.q.trim().toLowerCase();
  // Suspended (N): the cards set aside, shown on their own until Show All
  const onlySusp = !!(ui.fcSusp === d.id && st.susp);
  const cards = d.cards.filter(x => (!q || (x.front + " " + x.back).toLowerCase().includes(q)) && (!onlySusp || x.suspended));
  const suspBar = st.susp ? `<p class="fc-susp-bar mini"><button type="button" class="link-btn" data-act="fc-susp-view" data-id="${esc(d.id)}" aria-pressed="${onlySusp}">${onlySusp ? "Show All Cards" : `Suspended (${st.susp})`}</button>${onlySusp ? " Suspended cards stay out of reviews, Learn and quizzes until you unsuspend them." : ""}</p>` : "";
  const rows = cards.map(x => `<li class="fc-row${typeof aiFresh === "function" && aiFresh(x.id) ? " ai-new" : ""}${x.suspended ? " is-susp" : ""}">
      <button class="fc-cell face fc-face${x.img ? " fc-pic" : ""}" data-act="fc-card" data-id="${esc(x.id)}">${x.img && window.SBPRO && SBPRO.cardThumb ? SBPRO.cardThumb(x) : ""}<span class="fc-front">${esc(x.front)}</span><span class="fc-back">${esc(x.back)}</span>${x.suspended ? `<span class="pill fc-susp">Suspended</span>` : ""}${x.check ? `<span class="pill ar-chk fc-chk" title="${esc(x.check)}">Check: ${esc(x.check)}</span>` : ""}</button>
      ${masteryPips(x.box)}
    </li>`).join("");
  return `<button class="back" data-act="fc-back"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 6l-6 6 6 6"/></svg>All Decks</button>
    <div class="deck-head g2-head dk2" data-fc-deck="${esc(d.id)}" style="--c:${esc(colorOf(d.courseId))}">
      <div class="g2-band"><span class="g2-kick g2-kick2"><span class="g2-k1">${esc(c ? courseLabel(c) : "General")}</span><span class="g2-k2">Flashcards</span></span>
        <div class="row-actions"><button class="btn primary" data-act="fc-study" data-id="${esc(d.id)}" ${st.total ? "" : "disabled"}>Study</button>${window.SBLEARN ? SBLEARN.deckBtn(d) : ""}<button class="btn" data-act="fc-quiz" data-id="${esc(d.id)}" ${st.total >= 2 ? "" : "disabled"} aria-label="Practice Quiz"><span class="ra-wide">Practice </span>Quiz</button>${window.SBMATCH ? SBMATCH.deckBtn(d) : ""}<button class="btn" data-act="fc-bulk" data-id="${esc(d.id)}">Paste Cards</button>${window.SBPRO && SBPRO.deckBtns ? SBPRO.deckBtns(d) : ""}<button class="btn" data-act="fc-edit" data-id="${esc(d.id)}">Edit Deck</button></div></div>
      <div class="g2-low"><span class="g2-ring" aria-hidden="true">${c ? courseRingHtml(c) : GENERAL_ICON}</span>
        <div class="g2-txt"><h2>${esc(d.name)}</h2>
          <div class="deck-stats ds-strip">${dStat(st.total, st.total === 1 ? "card" : "cards")}${dStat(st.due, "due", st.due ? "due" : "")}${dStat(st.fresh, "new")}${dStat(`${st.known}%`, "known", "ds-known" + (st.known >= 70 ? " ok" : ""), ` title="How much of this deck you know now. It rises as you review and rate cards well, and falls when you skip reviews." style="--k:${Math.max(0, Math.min(100, st.known))}%"`)}${st.last ? dStat(`${st.last.score}/${st.last.total}`, "last quiz") : ""}</div></div></div>
    </div>
    ${window.SBPRO && SBPRO.deckPanel ? SBPRO.deckPanel(d) : ""}
    ${typeof aiLiveBar === "function" ? aiLiveBar(d.id) : ""}${window.SBLINKED ? SBLINKED.deckHtml(d) : ""}${typeof aiLiveOn === "function" && aiLiveOn(d.id) ? "" : deckAiBar(d)}
    ${suspBar}${cards.length ? `<ul class="fc-list fc-styled cs-${esc(cardStyleOf(d))}" style="--c:${esc(colorOf(d.courseId))}">${rows}</ul>` : `<div class="empty" style="margin-top:12px"><strong>${d.cards.length ? "No Cards Match" : "No Cards Yet"}</strong>${d.cards.length ? "" : `${matchMedia("(pointer:coarse)").matches ? "Tap" : "Click"} Add Card at the bottom right, or choose More, then Paste Cards to add a whole list at once.`}</div>`}`;
}
function deckSheet(d, courseId){
  const isNew = !d;
  d = d ? clone(d) : {name: "", courseId: courseId || (ui.filter !== "all" ? ui.filter : "")};
  openSheet(`<form class="sheet">${bandHead(isNew ? "New Deck" : "Edit Deck", SH_IC.card, "var(--accent-band,var(--accent))", "", isNew ? "" : esc(d.name))}
    <div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">Deck Name ${REQ}</span><input type="text" name="name" required maxlength="120" value="${esc(d.name)}" autofocus placeholder="e.g. Population ecology"></label>
      <label class="f"><span class="lh">Course <span class="hint" id="dkCHint">${d.courseId ? "" : "so it counts toward that course's exams"}</span></span><select name="courseId">${courseSelectHtml(d.courseId)}</select></label>
      ${!isNew && window.SBXR ? SBXR.countsHtml(d, "") : ""}
      <label class="f"><span class="lh">Card Style <span class="hint">how cards look while you study</span></span><select name="cardStyle"><option value="">${esc((CARD_STYLES.find(x => x.id === deckDefaultStyle(d)) || CARD_STYLES[0]).name)} (default)</option>${cardStyleGroups().map(([label, list]) => `<optgroup label="${esc(label)}">${list.map(x => `<option value="${x.id}" ${d.cardStyle === x.id ? "selected" : ""} ${owns("card", x.id) ? "" : "disabled"}>${esc(x.name)}${x.tier === "pro" ? " ✦" : ""}</option>`).join("")}</optgroup>`).join("")}</select></label>
      ${isNew ? "" : `<p class="dk-del mini"><button type="button" class="link-btn danger" id="dkDel">Delete Deck</button></p>`}
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>${isNew ? "Create Deck" : "Save Deck"}</button></div>
  </form>`, fd => {
    const name = String(fd.get("name") || "").trim(); if (!name) return false;
    const cs = String(fd.get("cardStyle") || "");
    if (isNew) { const nd = normDeck({id: uid(), created: Date.now(), name, courseId: fd.get("courseId") || "", cardStyle: cs}); ui.deckId = nd.id; saveDeck(nd, `Created ${name}`); }
    else { const links = window.SBXR ? SBXR.countsChanges(dlg, d.id, "") : []; saveDeck(Object.assign(clone(state.decks[d.id]), {name, courseId: fd.get("courseId") || "", cardStyle: cs}), "Deck saved"); if (links.length) applyChanges(links, null); }
  });
  const del = $("#dkDel");
  // a new deck with no course: guess one from its name ("Bio 110 cell parts", "Physics forces") as the student types
  if (isNew) { const nm = dlg.querySelector('input[name="name"]'), sel = dlg.querySelector('select[name="courseId"]'), hint = dlg.querySelector("#dkCHint"); let touched = !!(sel && sel.value);
    if (sel) sel.addEventListener("change", () => { touched = true; if (hint) hint.textContent = sel.value ? "" : "so it counts toward that course's exams"; });
    if (nm && sel) nm.addEventListener("input", () => { if (touched) return; const v = " " + nm.value.toLowerCase().replace(/[^a-z0-9]+/g, " ") + " ";
      const hit = coursesArr().find(c => [c.code, c.name].concat(String(c.name || "").split(/\s+/).filter(w => w.length >= 5)).filter(Boolean).some(w => { const k = String(w).toLowerCase().replace(/[^a-z0-9]+/g, " ").trim(); return k.length >= 3 && v.includes(" " + k + " "); }));
      sel.value = hit ? hit.id : ""; if (hint) hint.textContent = hit ? "guessed from the name" : "so it counts toward that course's exams"; }); }
  if (del) del.addEventListener("click", () => { dlg.close(); ui.deckId = null; applyChanges([{kind: "deck", id: d.id, after: null}], `Deleted ${d.name}`); });
}
function cardSheet(d, cardId){
  const c = d.cards.find(x => x.id === cardId); if (!c) return;
  openSheet(`<form class="sheet">${bandHead("Edit Card", SH_IC.card, "var(--accent-band,var(--accent))", esc(d.name))}
    <div class="sheet-body">${REQ_NOTE}
      <label class="f"><span class="lh">Front ${REQ}</span><textarea name="front" required data-noenter>${esc(c.front)}</textarea></label>
      <label class="f"><span class="lh">Back ${REQ}</span><textarea name="back" required data-noenter>${esc(c.back)}</textarea></label>
      ${c.suspended ? `<p class="mini fc-susp-note">Suspended: this card is out of reviews, Learn and quizzes. Its progress is kept.</p>` : ""}<div class="cd-prog"><p class="mini" style="margin:0">Level ${c.box} of 5${c.seen ? `, next review ${cardDueOn(c) && cardDueOn(c) > todayISO() ? esc(fmtDate(cardDueOn(c))) : "today"}` : ", not studied yet"}. Right ${c.right}, wrong ${c.wrong}.</p>${c.seen || c.box ? `<button type="button" class="link-btn" id="cdReset">Reset Progress</button>` : ""}</div>
      ${window.SBXR ? SBXR.countsHtml(d, c.id) : ""}
    </div>
    <div class="sheet-foot"><button type="button" class="btn danger" id="cdDel">Delete</button><button type="button" class="btn" id="cdSusp">${c.suspended ? "Unsuspend" : "Suspend"}</button><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>Save Card</button></div>
  </form>`, fd => {
    const front = String(fd.get("front") || "").trim(), back = String(fd.get("back") || "").trim();
    if (!front || !back) { toast("A card needs both a front and a back"); return false; }
    const nd = clone(state.decks[d.id]); const x = nd.cards.find(y => y.id === cardId); if (!x) return;
    const links = window.SBXR ? SBXR.countsChanges(dlg, d.id, cardId) : [];
    x.front = front; x.back = back; delete x.check; nd.updated = Date.now(); saveDeck(nd, "Card saved");
    if (links.length) applyChanges(links, null);
  });
  $("#cdDel").addEventListener("click", () => { dlg.close(); const nd = clone(state.decks[d.id]); nd.cards = nd.cards.filter(y => y.id !== cardId); saveDeck(nd, "Card deleted"); });
  // Suspend: out of every review until unsuspended, keeping its progress (a card you've outgrown, or one that keeps tripping you up)
  $("#cdSusp").addEventListener("click", () => { dlg.close(); setSuspended(d.id, [cardId], !c.suspended); });
  const rs = $("#cdReset"); if (rs) rs.addEventListener("click", () => { dlg.close(); const nd = clone(state.decks[d.id]); const x = nd.cards.find(y => y.id === cardId); Object.assign(x, {box: 0, due: "", seen: 0, right: 0, wrong: 0}); saveDeck(nd, "Card progress reset"); });
}
function setSuspended(deckId, ids, on){
  const nd = clone(state.decks[deckId]); if (!nd) return 0;
  const want = new Set(ids); let n = 0;
  nd.cards.forEach(x => { if (want.has(x.id) && !!x.suspended !== !!on) { if (on) x.suspended = true; else delete x.suspended; n++; } });
  if (!n) return 0;
  if (!on && ui.fcSusp === deckId && !nd.cards.some(x => x.suspended)) ui.fcSusp = null;
  nd.updated = Date.now(); saveDeck(nd, on ? (n === 1 ? "Card suspended" : `Suspended ${n} cards`) : (n === 1 ? "Card unsuspended" : `Unsuspended ${n} cards`));
  return n;
}
// Paste a list of cards
const SEPS = {auto: null, tab: "\t", dash: " - ", colon: ":", equals: "=", semicolon: ";", comma: ","};
// Between cards: one per line, or ";" or "####" (what Quizlet and Knowt export uses when a card has more than one line).
// "auto" splits at "####" when the text has it, otherwise at line ends
const ROWS = {line: "\n", semicolon: ";", hashes: "####"};
function parseCards(text, sep, rows){
  const out = [], bad = [];
  text = String(text || "").replace(/\r/g, "");
  const auto = !sep || sep === "auto";
  // one line of "term,definition; term,definition" pairs: each pair is a card
  const semiRows = auto && !(rows && ROWS[rows]) && !text.trim().includes("\n") && (() => { const p = text.split(";").filter(x => x.trim()); return p.length >= 2 && p.every(x => /\t| [-–—=] |:|,/.test(x)); })();
  const by = rows && ROWS[rows] ? ROWS[rows] : text.includes("####") ? "####" : semiRows ? ";" : "\n";
  text.split(by).forEach(line => {
    line = by === "\n" ? line : line.replace(/^\n+|\n+$/g, "");
    // a list's bullet or number ("- ", "• ", "1. ") isn't part of the term
    if (auto) line = line.replace(/^\s*(?:[-*•–]\s+|\d{1,3}[.)]\s+)/, "");
    if (!line.trim()) return;
    let i = -1, s = "";
    // a separator inside math ($...$, \(...\), \[...\]) is part of the formula: look for it with the math blanked out
    const flat = line.replace(/\$\$[\s\S]*?\$\$|\$[^$\n]+?\$|\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\]/g, m => "\u0001".repeat(m.length));
    if (!auto) { s = SEPS[sep]; i = flat.indexOf(s); }
    else {
      for (const cand of ["\t", " - ", " – ", " — ", " : ", ": ", " = ", " ; ", ";", ","]) { const k = flat.indexOf(cand); if (k > 0) { i = k; s = cand; break; } }
      // "H2O:water" (a colon with no space, not a time like 10:30)
      if (i <= 0) { const m = /(?<!\d):|:(?!\d)/.exec(flat); if (m && m.index > 0) { i = m.index; s = ":"; } }
    }
    if (i <= 0) { bad.push(line); return; }
    const front = line.slice(0, i).trim(), back = line.slice(i + s.length).trim();
    if (front && back) out.push({front, back}); else bad.push(line);
  });
  return {cards: out, bad};
}
function reviewSheet(){
  const course = ui.filter || "all", ids = decksArr().filter(d => course === "all" || d.courseId === course).map(d => d.id);
  // the same decks as Start Review above it, so the two show the same numbers (new cards in decks with nothing due count too)
  const n = studyCounts(readyDecks(course)), w = weakSpots(ids), c = course !== "all" && courseOf(course);
  // titled as the button that opens it ("Review Options"); a bare "Review" read as the tab's name
  openSheet(`<div class="sheet">${head(c ? `Review ${courseLabel(c)}` : "Review Options")}
    <div class="sheet-body"><div class="menu-list ml-go">
      <button data-act="fc-review-all" data-ready="1" data-course="${esc(course)}" ${n.due ? "" : "disabled"}><span>Flashcards Due${n.due ? ` (${dueWords(n)})` : ""}<span class="sub">${n.due ? `Study every card that is due today${n.fresh ? `, plus ${n.fresh} new one${n.fresh === 1 ? "" : "s"}` : ""}` : "Nothing is due right now"}</span></span></button>
      <button data-act="fc-weak" ${w.n ? "" : "disabled"}><span>Weak Spots${w.n ? ` (${w.n})` : ""}<span class="sub">${w.n ? "Practice the cards and questions you keep missing" : "Study or take a quiz first, and anything you keep missing shows up here"}</span></span></button>
    </div></div>
    </div>`);
}
function addCardSheet(d){
  openSheet(`<form class="sheet fc-add" id="fcAdd" data-ask data-id="${esc(d.id)}">${bandHead("Add Card", SH_IC.card, "var(--accent-band,var(--accent))", esc(d.name))}
    <div class="sheet-body">
      <label class="f"><span class="lh">Front ${REQ}<span class="hint">term or question</span></span><textarea id="fcFront" rows="3" required data-noenter autofocus placeholder="e.g. Logistic growth"></textarea></label>
      <label class="f"><span class="lh">Back ${REQ}<span class="hint">definition or answer</span></span><textarea id="fcBack" rows="3" required data-noenter placeholder="e.g. Growth that slows as a population nears carrying capacity"></textarea></label>
      <span class="mini kbd-only">Ctrl + Enter adds the card and keeps this open for the next one</span>
      ${window.SBPRO && SBPRO.openImageCards ? `<p class="fc-pic-add mini">Or cover the labels on a diagram: <button type="button" class="btn small" data-act="pro-cf-open" data-id="${esc(d.id)}">From Slides or a Photo${SBPRO.locked() && typeof PRO_BADGE === "string" ? " " + PRO_BADGE : ""}</button>${SBPRO.locked() && SBPRO.imageSets && SBPRO.imageSets(d).length ? ` <button type="button" class="btn small" data-act="pro-cf-sets" data-id="${esc(d.id)}">Your Picture Cards</button>` : ""}</p>` : ""}
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Done</button><button type="submit" class="btn primary">Add Card</button></div>
  </form>`);
  // a phone waits for a tap in the box (its keyboard would otherwise be expected, and the sheet would rise and fall back)
  const f = $("#fcFront"); if (f && window.matchMedia("(min-width:601px)").matches) f.focus();
}
function bulkSheet(d){
  openSheet(`<form class="sheet" data-ask>${head("Paste Cards")}
    <div class="sheet-body">
      <p class="mini" style="margin:0">One card per line, with the front and back separated by a tab, a dash, a colon or an equals sign. A list exported from Quizlet or Knowt pastes in as is.</p>
      <label class="f">Cards<textarea id="bkText" rows="9" data-noenter placeholder="Carrying capacity - the largest population an environment can support&#10;r-selected species - many offspring, little parental care"></textarea></label>
      <label class="f">Split Front and Back At<select id="bkSep"><option value="auto">Detect automatically</option><option value="tab">Tab (Quizlet, Knowt)</option><option value="dash">Dash ( - )</option><option value="colon">Colon ( : )</option><option value="equals">Equals sign ( = )</option><option value="semicolon">Semicolon ( ; )</option><option value="comma">Comma ( , )</option></select></label>
      <label class="f">Split Cards At<select id="bkRows"><option value="auto">Detect automatically</option><option value="line">New line</option><option value="semicolon">Semicolon ( ; )</option><option value="hashes">Four hashes ( #### )</option></select></label>
      <p class="status-msg" id="bkMsg" style="margin:0" aria-live="polite">Paste your list above.</p>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" id="bkAdd" disabled>Add Cards</button></div>
  </form>`);
  const upd = () => {
    const r = parseCards($("#bkText").value, $("#bkSep").value, $("#bkRows").value);
    $("#bkMsg").textContent = r.cards.length ? `${r.cards.length} card${r.cards.length === 1 ? "" : "s"} ready${r.bad.length ? `. ${r.bad.length} line${r.bad.length === 1 ? "" : "s"} had no separator and will be skipped` : ""}.` : ($("#bkText").value.trim() ? "No cards found. Check the separator." : "Paste your list above.");
    $("#bkAdd").disabled = !r.cards.length; $("#bkAdd").textContent = r.cards.length ? `Add ${r.cards.length} Card${r.cards.length === 1 ? "" : "s"}` : "Add Cards";
  };
  $("#bkText").addEventListener("input", upd); $("#bkSep").addEventListener("change", upd); $("#bkRows").addEventListener("change", upd);
  $("#bkAdd").addEventListener("click", () => {
    const r = parseCards($("#bkText").value, $("#bkSep").value, $("#bkRows").value); if (!r.cards.length) return;
    const nd = clone(state.decks[d.id]); r.cards.forEach(x => nd.cards.push({id: uid(), front: x.front, back: x.back, box: 0, due: "", seen: 0, right: 0, wrong: 0}));
    nd.updated = Date.now(); dlg.close(); saveDeck(nd, `Added ${r.cards.length} card${r.cards.length === 1 ? "" : "s"}`);
  });
}

/* Study order: mixed, with an exam's cards first in line.
   Cards from different decks are woven together (interleaving: mixing topics helps you tell them apart and recall them
   later), so no deck comes in one block. When a course has an exam coming up, its decks get a bigger share of the mix
   (2 cards for every 1 from elsewhere within 2 weeks of the exam, 3 for 1 within 3 days), its cards are kept first when a
   session is too long to hold everything, and its new cards are introduced before other new cards. */
const EXAM_SOON = 14;
const examWeight = cid => { const ex = cid && fcExams()[cid]; return !ex || ex.days > EXAM_SOON ? 1 : ex.days <= 3 ? 3 : 2; };
// Smooth weighted round robin over decks: each pick goes to the deck furthest behind its share, so heavier decks come up
// more often but never in a run while other decks still have cards
function weave(items){
  const by = new Map();
  items.forEach(x => { if (!by.has(x.deckId)) by.set(x.deckId, []); by.get(x.deckId).push(x); });
  const lanes = [...by.entries()].map(([id, list]) => ({list: shuffle(list), w: examWeight((state.decks[id] || {}).courseId), cur: 0}));
  const out = [];
  while (lanes.some(l => l.list.length)) {
    const live = lanes.filter(l => l.list.length), tot = live.reduce((s2, l) => s2 + l.w, 0);
    live.forEach(l => { l.cur += l.w; });
    const pick = live.reduce((a, b) => b.cur > a.cur ? b : a);
    pick.cur -= tot; out.push(pick.list.shift());
  }
  return out;
}
/* What a session holds when there's more than fits (STUDY_MAX cards).
   - owed: cards whose own next review has come. The most overdue for their spacing first (an upcoming exam's first, nearest exam first).
   - fresh: new cards. Never squeezed out by reviews: a session keeps at least the pace that sees every new card before its exam (the
     unseen cards each exam counts, over the days left to it), and at least NEW_MIN, up to STUDY_NEW. Cards never seen count for
     nothing on an exam, so a backlog of reviews mustn't stop new ones for days.
   - early: cards pulled in to the week before an exam (fcPulls) though their own review hasn't come. They fill what's left.
   Order: the reviews kept (woven, an exam's cards most at the start), with the new cards spread among them, so stopping halfway
   still learns some. */
const NEW_MIN = 5;
const examFirst = list => shuffle(list.slice()).sort((a, b) => examWeight((state.decks[b.deckId] || {}).courseId) - examWeight((state.decks[a.deckId] || {}).courseId));
// how overdue a card is for its spacing: days past due over the gap it was given (a card a week late on a 2-day gap first)
const lateness = c => { const due = dueHeld(c), t = todayISO(); if (!due || !c.last) return 0; return (dayDiff(due, t) + 1) / Math.max(1, dayDiff(c.last, due)); };
const byNeed = list => shuffle(list.slice()).sort((a, b) => (examWeight((state.decks[b.deckId] || {}).courseId) - examWeight((state.decks[a.deckId] || {}).courseId)) || (lateness(b.c) - lateness(a.c)));
// new cards a session keeps at least: enough each day to see every one before its exam
function newPace(fresh){
  const by = {};
  fresh.forEach(x => { const e = deckExam(state.decks[x.deckId]); if (e && e.days > 0) { if (!by[e.id]) by[e.id] = {n: 0, days: e.days}; by[e.id].n++; } });
  const pace = Object.values(by).reduce((s2, g) => s2 + Math.ceil(g.n / Math.max(1, g.days - 1)), 0);
  return Math.min(STUDY_NEW, Math.max(NEW_MIN, pace));
}
function sessionPlan(due, fresh){
  const today = todayISO(), own = x => { const h = dueHeld(x.c); return !h || h <= today; };
  const owed = byNeed(due.filter(own)), early = examFirst(due.filter(x => !own(x)));
  const nNew = Math.min(fresh.length, STUDY_NEW, Math.max(STUDY_MAX - owed.length - early.length, fresh.length ? newPace(fresh) : 0));
  const f = examFirst(fresh).slice(0, nNew), o = owed.slice(0, STUDY_MAX - f.length), e = early.slice(0, Math.max(0, STUDY_MAX - f.length - o.length));
  return {owed: o, fresh: f, early: e};
}
// b spread evenly through a
function mixIn(a, b){
  if (!b.length) return a.slice(); if (!a.length) return b.slice();
  const out = [], step = (a.length + 1) / (b.length + 1); let j = 0;
  a.forEach((x, i) => { while (j < b.length && (j + 1) * step <= i + 1) out.push(b[j++]); out.push(x); });
  return out.concat(b.slice(j));
}
function studyOrder(due, fresh){
  const p = sessionPlan(due, fresh);
  return mixIn(weave(p.owed.concat(p.early)), weave(p.fresh));
}
/* Study (flip cards and rate yourself) */
// A deck's Study button: the cards that are due (with its new ones, as a session takes them) or every card in it. A deck where
// both come to the same cards starts straight away
function studyPick(id){
  const d = state.decks[id], live = d ? d.cards.filter(c => !c.draft && !c.suspended) : [];
  const n = studyOrder(live.filter(cardDue).map(c => ({deckId: id, cardId: c.id, c})), live.filter(cardNew).map(c => ({deckId: id, cardId: c.id, c}))).slice(0, STUDY_MAX);
  if (!n.length || n.length >= live.length) { startStudy([id]); return; }
  const due = n.filter(x => cardDue(x.c)).length, fresh = n.length - due, cards = k => `${k} card${k === 1 ? "" : "s"}`;
  openSheet(`<div class="sheet st-pick">${head("Study")}<div class="sheet-body"><p class="mini" style="margin:0">${esc(d.name)}</p><div class="menu-list">
    <button type="button" data-act="fc-study-due" data-id="${esc(id)}"><span>${due ? "Study Due" : "Study New"}<span class="sub">${due ? cards(due) + " due" + (fresh ? `, plus ${fresh} new` : "") : cards(fresh) + " you haven't seen yet"}</span></span></button>
    <button type="button" data-act="fc-study-all" data-id="${esc(id)}"><span>Study All<span class="sub">Every card in this deck: ${cards(live.length)}</span></span></button></div></div></div>`);
}
// all: every card given, past the usual length of a session
function startStudy(deckIds, onlyIds, all){
  // (the session's sounds ready now, so its end screen and chest aren't held up starting them: 01-sfx.js)
  try { if (window.SBSFX && SBSFX.ready) SBSFX.ready(["reward", "coin", "coinLand", "chest"]); } catch (e) {}
  let q = [];
  deckIds.forEach(id => { const d = state.decks[id]; if (d) d.cards.forEach(c => { if (!c.draft && !c.suspended && (!onlyIds || onlyIds.includes(c.id))) q.push({deckId: id, cardId: c.id, c}); }); });
  if (!q.length) { toast("Add some cards first"); return; }
  let note = "";
  if (!onlyIds) {
    const due = q.filter(x => cardDue(x.c)), fresh = q.filter(x => cardNew(x.c));
    const pick = studyOrder(due, fresh);
    if (pick.length) q = pick; else { q = weave(q); note = q.length > STUDY_MAX ? `Nothing is due, so you're reviewing ${STUDY_MAX} of your cards.` : "Nothing is due, so you're reviewing every card."; }
  } else q = weave(q);
  const ex = [...new Set(q.slice(0, STUDY_MAX).map(x => (state.decks[x.deckId] || {}).courseId))].map(cid => fcExams()[cid]).filter(e => e && e.days <= EXAM_SOON).sort((a, b) => a.days - b.days)[0];
  if (ex && deckIds.length > 1) note = (note ? note + " " : "") + `Cards for ${ex.title} (${ex.days === 1 ? "tomorrow" : "in " + ex.days + " days"}) come up most, mixed in with the rest.`;
  q = (all ? q : q.slice(0, STUDY_MAX)).map(x => ({deckId: x.deckId, cardId: x.cardId}));
  ui.tab = "flashcards"; ui.fc = {mode: "study", deckIds, q, i: 0, flipped: false, again: 0, hard: 0, good: 0, easy: 0, repeats: {}, note, hist: [], run: 0, best: 0, missed: {}, hints: {}, hinted: 0, m0: masteredIn(deckIds), cr0: typeof SBSC !== "undefined" && SBSC ? SBSC.earned(true) : 0};
  fcDropToast(); renderKept(); window.scrollTo(0, 0);
}
const nextDue = (box, rating) => rating === "again" ? todayISO() : addDays(todayISO(), rating === "hard" ? 1 : BOX_DAYS[Math.min(5, box)]);
// Classic steps top out at 30 days. A card that was last seen longer ago than that (a long-lived card, or one imported from Anki
// with a 200-day interval) and is remembered on time keeps growing its gap instead of being cut back to 30 days.
function classicDue(box, rating, prevLast, wasDue){
  const due = nextDue(box, rating);
  if (!wasDue || !prevLast || (rating !== "good" && rating !== "easy")) return due;
  const gap = dayDiff(prevLast, todayISO());
  if (!(gap > BOX_DAYS[5])) return due;
  return addDays(todayISO(), Math.min(365, Math.round(gap * (rating === "easy" ? 2.5 : 1.8))));
}
// A classic deck's level after a rating. A card reviewed before it's due (cramming) doesn't go up a level.
const boxAfter = (c, rating) => rating === "again" ? 0 : rating === "hard" || (c.seen > 0 && !cardDue(c)) ? Math.max(1, c.box) : Math.min(5, c.box + (rating === "easy" ? 2 : 1));
// A Study or Quiz session starts: an action toast left from the deck page (such as a card's Undo) doesn't follow it in
function fcDropToast(){ const t = $("#toast"), u = $("#toastUndo"), x = $("#toastX"); if (t && x && u && t.classList.contains("show") && !u.hidden) x.click(); }
// Lifetime counts that unlock free companions
function earnBump(k, n){ try { const e = Object.assign({q: 0, c: 0}, (state.settings || {}).earn); e[k] = Math.max(0, (Number(e[k]) || 0) + (n || 1)); state.settings = Object.assign({}, state.settings, {earn: e}); saveSettings(); } catch(err) {} }
const quizPasses = (score, total) => total >= 5 && score / total >= 0.8;
function rateCard(rating){
  const f = ui.fc; const it = f.q[f.i]; if (!it) return;
  const d = clone(state.decks[it.deckId]); if (!d) return;
  const c = d.cards.find(x => x.id === it.cardId);
  const step = {i: f.i, rating, deckId: it.deckId, cardId: it.cardId, card: c ? clone(c) : null, rv: d.rv ? clone(d.rv) : null, rep: f.repeats[it.cardId], pushed: false, run: f.run || 0, best: f.best || 0, miss: !!(f.missed || {})[it.cardId]};
  f.missed = f.missed || {};
  if (rating === "again") { f.run = 0; f.missed[it.cardId] = 1; } else { f.run = (f.run || 0) + 1; f.best = Math.max(f.best || 0, f.run); }
  if (c) {
    // the day the button showed, when it was spread out before an exam (rateDues)
    const shown = (() => { try { return rateDues(d, c)[rating]; } catch (e) { return null; } })();
    const sm = window.SBPRO && SBPRO.cardRated ? SBPRO.cardRated(d, c, rating) : null;
    const prevLast = c.last, wasDue = c.seen > 0 && cardDue(c);
    c.box = boxAfter(c, rating);
    c.seen++; c.last = todayISO(); c.rate = rating;
    if (rating === "again") c.wrong++; else c.right++;
    c.due = classicDue(c.box, rating, prevLast, wasDue);
    if (sm) { c.box = sm.box; c.due = sm.due; }
    if (shown && shown.spread) c.due = shown.due;
    d.updated = Date.now();
    saveDeck(d, null);
    fire("fc-rated", {rating, deckId: it.deckId, cardId: it.cardId});
    earnBump("c"); markReviewDay();
  }
  f[rating]++;
  if (rating === "again" && (f.repeats[it.cardId] || 0) < 2) { f.repeats[it.cardId] = (f.repeats[it.cardId] || 0) + 1; f.q.push(it); step.pushed = true; }
  f.hist = (f.hist || []).concat(step).slice(-50);
  f.i++; f.flipped = false;
  // a tap for each card, and the success pattern for the last one: the session is done
  sbHaptic(f.q[f.i] ? "tap" : "success");
  // the card on screen changes at once; the redraw the save queued has nothing more to show
  renderOnce();
}
// Undo the last rating: the card, the session and its counts go back to how they were
function undoRate(){
  const f = ui.fc; if (!f || f.mode !== "study" || !f.hist || !f.hist.length) return false;
  const s = f.hist.pop();
  if (s.pushed) f.q.pop();
  if (s.rep == null) delete f.repeats[s.cardId]; else f.repeats[s.cardId] = s.rep;
  f[s.rating] = Math.max(0, (f[s.rating] || 0) - 1);
  f.run = s.run || 0; f.best = s.best || 0; if (f.missed && !s.miss) delete f.missed[s.cardId];
  f.i = s.i; f.flipped = true;
  const cur = state.decks[s.deckId];
  if (cur && s.card) {
    const d = clone(cur), k = d.cards.findIndex(x => x.id === s.cardId);
    if (k >= 0) { d.cards[k] = s.card; if (s.rv) d.rv = s.rv; else delete d.rv; d.updated = Date.now(); saveDeck(d, null); fire("fc-unrated", {rating: s.rating, deckId: s.deckId, cardId: s.cardId}); earnBump("c", -1); }
  }
  render();
  toast("Rating undone");
  return true;
}
const undoBtn = (f, small) => `<button class="btn${small ? " small" : ""} fc-undo" data-act="fc-undo" title="Undo your last rating (Z)" aria-keyshortcuts="Z Backspace"${f.hist && f.hist.length ? "" : " disabled"}>Undo</button>`;
function viewStudy(){
  const f = ui.fc, it = f.q[f.i];
  const deckNames = f.deckIds.map(id => state.decks[id] && state.decks[id].name).filter(Boolean);
  const title = deckNames.length === 1 ? deckNames[0] : `${deckNames.length} Decks`;
  if (!it) {
    // cards studied, and the extra looks at ones missed (a card marked Again comes back in the same session)
    const total = f.again + f.hard + f.good + f.easy, cards = new Set(f.q.slice(0, f.i).map(x => x.cardId)).size || total, again = Math.max(0, total - cards);
    // a solid session (15 or more cards, most of them known) is a good moment to ask for a review (99-review-ask.js decides whether)
    // the credits it earned, on their own screen (98-0study-credits.js): the cards gone through, each once
    if (!f.rewarded) { f.rewarded = true; setTimeout(() => { try { if (typeof SBSC !== "undefined" && SBSC) SBSC.cardsDone(cards, cards >= 5 && total > 0 && (f.good + f.easy) / total >= 0.7); } catch (e) {} }, 350); }
    if (!f.momentSeen) { f.momentSeen = true; if (cards >= 15 && total && (f.good + f.easy) / total >= 0.7) setTimeout(() => fire("good-moment", "study"), 0); }
    return `<div class="view-head sd-head"><h2>Session Done</h2></div>${studyDoneHtml(f, cards, total, again)}`;
  }
  const d = state.decks[it.deckId], c = d && d.cards.find(x => x.id === it.cardId);
  if (!c) { f.i++; return viewStudy(); }
  const RD = f.flipped ? rateDues(d, c) : null;
  // a day past the end of its course (the Last Class date set for it, or its last exam when that's later) is no day at all: "never"
  const over = f.flipped ? courseLastDay(d) : "";
  const lbl = r => { const {due0, due} = RD[r], n = dayDiff(todayISO(), due); return n > 0 && over && due > over ? "never" : n <= 0 ? "today" : (n === 1 ? "1 day" : n + " days") + (due < due0 ? (deckExam(d) || {}).end ? " (before class ends)" : " (before your exam)" : ""); };
  // the hint (before the answer) and the explanation (after) go under Show Answer and the rating buttons, so those stay right below the card
  const buddy = fcBuddyHtml(d, c, f, `c|${it.deckId}|${it.cardId}`);
  // Studyboard Credits this session has earned so far (98-0study-credits.js): one a card, each card once
  const crLive = (() => { try { if (typeof SBSC === "undefined" || !SBSC || f.cr0 == null) return ""; return SBSC.liveHtml(SBSC.earned(true) - f.cr0); } catch (e) { return ""; } })();
  return `${sessHead("Studying", title, `<span class="mini">${f.i + 1} of ${f.q.length}</span>${crLive}${undoBtn(f, true)}<button class="btn small" data-act="fc-exit">End Session</button>`)}
    <div class="progress"><i style="width:${Math.round(f.i / f.q.length * 100)}%"></i></div>
    ${f.note ? `<p class="mini">${esc(f.note)}</p>` : ""}
    ${fcChipsHtml(c, f)}
    ${c.img && window.SBPRO && SBPRO.studyCard ? SBPRO.studyCard(d, c, f) : `<button class="flip flip-cs cs-${cardStyleOf(d)} ${f.flipped ? "is-flipped" : ""}${c.img ? " has-img" : ""}" data-act="fc-flip" style="--c:${esc(colorOf(d.courseId))}" aria-label="${f.flipped ? "Flip card back to the front" : "Flip card"}" aria-describedby="fcFaceNow">
      <span class="flip-inner">
        <span class="face front"${f.flipped ? ` aria-hidden="true"` : ` id="fcFaceNow"`}><span class="face-label">Front${(f.deckIds || []).length > 1 && d ? `<span class="face-deck"> · ${esc(d.name)}${(ex => ex && ex.days <= EXAM_SOON ? ` (${esc(ex.title)})` : "")(fcExams()[d.courseId])}</span>` : ""}</span>${c.img && window.SBPRO && SBPRO.cardFace ? SBPRO.cardFace(c, false) : `<span class="face-text">${esc(c.front)}</span>`}<span class="face-hint" aria-hidden="true">${/* a mouse clicks the card; "Tap" read wrong on a laptop */ matchMedia("(pointer:coarse)").matches ? "Tap" : "Click"}<span class="kbd-only"> or press Space</span> to flip</span></span>
        <span class="face back"${f.flipped ? ` id="fcFaceNow"` : ` aria-hidden="true"`}><span class="face-label">${esc(tr("fc.side.back", "Back"))}</span>${c.img && window.SBPRO && SBPRO.cardFace ? SBPRO.cardFace(c, true) : `<span class="face-text">${esc(c.back)}</span><span class="face-hint" aria-hidden="true">${esc(c.front)}</span>`}</span>
      </span>
    </button>`}
    ${f.flipped ? `<div class="rate" role="group" aria-label="How well did you know it?">
      <button class="rate-btn again" data-act="fc-rate" data-id="again"><b>Again</b><span>${lbl("again")}</span></button>
      <button class="rate-btn hard" data-act="fc-rate" data-id="hard"><b>Hard</b><span>${lbl("hard")}</span></button>
      <button class="rate-btn good" data-act="fc-rate" data-id="good"><b>Good</b><span>${lbl("good")}</span></button>
      <button class="rate-btn easy" data-act="fc-rate" data-id="easy"><b>Easy</b><span>${lbl("easy")}</span></button>
    </div>${buddy}${window.SBREPLAY ? SBREPLAY.cardHtml(d, c) : ""}${window.SBCMAP && SBCMAP.cardHtml ? SBCMAP.cardHtml(d, c) : ""}<p class="hint-line tip-everyday kbd-only">Keys: 1 Again, 2 Hard, 3 Good, 4 Easy. Z undoes the last rating. Esc ends the session.</p>` : `<div class="rate"><button class="btn primary" data-act="fc-flip" style="grid-column:1/-1">Show Answer</button></div>${buddy}`}`;
}

/* Quizzes made automatically from your cards */
const normAns = s => String(s || "").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]/g, c => String("⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c) >= 0 ? "⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c) : "₀₁₂₃₄₅₆₇₈₉".indexOf(c))).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\([^)]*\)/g, " ").replace(/[^\p{L}\p{M}\p{N}%.\- ]+/gu, " ").replace(/\b(the|a|an)\b/g, " ").replace(/\s+/g, " ").trim();
function lev(a, b){
  if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
  let prev = Array.from({length: b.length + 1}, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const cur = [i]; for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = cur; }
  return prev[b.length];
}
/* Typed answers are forgiven for spelling, never for meaning. A slip of a letter or two in a long word still
   counts, but a different number, a missing or added "not", or a word that is the opposite of the expected one
   (increase for decrease, proactive for retroactive) is a different answer however close it looks. */
const GW_NUM = {zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, first: 1, second: 2, third: 3, fourth: 4, fifth: 5, sixth: 6, seventh: 7, eighth: 8, ninth: 9, tenth: 10, once: 1, twice: 2, half: 0.5};
const GW_NEG = /^(not|no|never|none|neither|nor|cannot|without|non|isnt|arent|doesnt|dont|didnt|wont|cant|wasnt|werent|shouldnt|couldnt|wouldnt|hasnt|havent)$/;
const GW_PRE = ["hyper", "hypo", "inter", "intra", "intro", "extra", "retro", "micro", "macro", "endo", "exo", "ecto", "anti", "post", "over", "under", "poly", "mono", "homo", "hetero", "super", "infra", "ultra", "ante", "pro", "pre", "sub", "sym", "syn", "para", "ana", "cata", "iso", "non", "dis", "mis", "in", "im", "ir", "il", "un", "de", "ex", "en", "em", "re", "ab", "ad", "af", "ef", "bi", "di", "tri", "a", "e"];
const GW_OPP = [["increase", "decrease"], ["increases", "decreases"], ["increased", "decreased"], ["increasing", "decreasing"], ["inner", "outer"], ["upper", "lower"], ["higher", "lower"], ["more", "less"], ["most", "least"], ["major", "minor"], ["maximum", "minimum"], ["million", "billion"], ["million", "trillion"], ["billion", "trillion"], ["before", "after"], ["above", "below"], ["left", "right"], ["north", "south"], ["east", "west"], ["positive", "negative"], ["anion", "cation"], ["anode", "cathode"], ["mitosis", "meiosis"], ["affect", "effect"], ["oxidation", "reduction"], ["oxidized", "reduced"], ["acid", "base"], ["ilium", "ileum"], ["superior", "inferior"], ["raises", "lowers"], ["raise", "lower"], ["abduct", "adduct"], ["perineal", "peroneal"], ["rise", "fall"], ["rises", "falls"], ["gain", "loss"], ["gains", "loses"], ["supply", "demand"], ["buyer", "seller"], ["import", "export"], ["imports", "exports"], ["open", "closed"], ["true", "false"], ["with", "without"], ["always", "never"], ["all", "none"], ["male", "female"], ["systolic", "diastolic"], ["arteries", "veins"], ["artery", "vein"], ["dominant", "recessive"], ["genotype", "phenotype"], ["prokaryote", "eukaryote"], ["prokaryotic", "eukaryotic"], ["sensory", "motor"], ["dorsal", "ventral"], ["anterior", "posterior"], ["proximal", "distal"], ["medial", "lateral"], ["longitude", "latitude"], ["x", "y"], ["numerator", "denominator"], ["sine", "cosine"], ["concave", "convex"], ["series", "parallel"], ["kinetic", "potential"], ["fission", "fusion"], ["absorb", "adsorb"], ["absorption", "adsorption"], ["explicit", "implicit"], ["short", "long"], ["shortterm", "longterm"], ["win", "lose"], ["won", "lost"], ["accept", "reject"], ["accepts", "rejects"], ["legal", "illegal"], ["maximize", "minimize"], ["fast", "slow"], ["faster", "slower"], ["hot", "cold"], ["warm", "cool"], ["high", "low"], ["large", "small"], ["larger", "smaller"], ["greater", "fewer"], ["strong", "weak"], ["early", "late"], ["earlier", "later"], ["old", "new"], ["start", "end"], ["begin", "end"], ["input", "output"], ["internal", "external"], ["direct", "indirect"], ["directly", "inversely"]];
const gwOppOf = (() => { const m = new Map(); GW_OPP.forEach(([x, y]) => { (m.get(x) || m.set(x, new Set()).get(x)).add(y); (m.get(y) || m.set(y, new Set()).get(y)).add(x); }); return m; })();
const gwWords = s => s.replace(/n t\b/g, "nt").split(" ").filter(Boolean).map(w => GW_NUM[w] != null && w !== "second" && w !== "half" ? String(GW_NUM[w]) : w);
const gwNums = ws => ws.map(w => GW_NUM[w] != null ? String(GW_NUM[w]) : /\d/.test(w) ? w.replace(/(\d)(st|nd|rd|th)$/, "$1").replace(/^0+(?=\d)/, "").replace(/\.$/, "") : null).filter(x => x != null).sort().join("|");
const gwNeg = ws => ws.filter(w => GW_NEG.test(w)).length % 2;
// Two different words that are the same stem under different prefixes mean different things (hypo/hyper, pro/retro)
function gwPrefixClash(a, b){
  for (const p of GW_PRE) if (a.startsWith(p)) { const ra = a.slice(p.length); if (ra.length < 3) continue; if (b === ra) return true; for (const q of GW_PRE) if (q !== p && b.startsWith(q) && b.slice(q.length) === ra) return true; }
  for (const q of GW_PRE) if (b.startsWith(q) && b.slice(q.length).length >= 3 && a === b.slice(q.length)) return true;
  return false;
}
const gwOpposite = (a, b) => a !== b && ((gwOppOf.get(a) || new Set()).has(b) || gwPrefixClash(a, b));
// One typed word against one expected word: exact, or a small spelling slip in a word long enough to tell
function gwWordOk(g, e){
  if (g === e) return true;
  if (/\d/.test(g) || /\d/.test(e) || GW_NUM[g] != null || GW_NUM[e] != null) return false;
  if (e.length < 5 || g.length < 4 || gwOpposite(g, e)) return false;
  const d = lev(g, e); if (d <= 1) return true;
  if (d === 2 && g.length === e.length) { for (let i = 0; i < e.length - 1; i++) if (g[i] === e[i + 1] && g[i + 1] === e[i] && g.slice(0, i) === e.slice(0, i) && g.slice(i + 2) === e.slice(i + 2)) return true; }
  return d === 2 && e.length >= 9 && g[0] === e[0];
}
// Says something the expected answer rules out: an opposite of one of its words that the answer itself doesn't use
const gwContradicts = (gw, ew) => gw.some(g => !ew.includes(g) && ew.some(e => gwOpposite(g, e) && !gw.includes(e))) || gwSwapped(gw, ew);
// "old blocks new" against "new blocks old": the same words, with a pair of opposites the other way round
function gwSwapped(gw, ew){
  for (let i = 0; i < ew.length; i++) for (let j = i + 1; j < ew.length; j++) if (gwOpposite(ew[i], ew[j])) { const a = gw.indexOf(ew[i]), b = gw.indexOf(ew[j]); if (a >= 0 && b >= 0 && a > b && gw.lastIndexOf(ew[i]) === a && gw.lastIndexOf(ew[j]) === b) return true; }
  return false;
}
/* A number, or an expression worth a number, typed as an answer ("1.3 × 10⁻⁷ N", "1.3e-7", "2/3", "0.667", "25 ln 5", "e^2", "pi",
   "c = 3", "$24.00", "40%", "486 nm", "2/x"): its value, the unit after it, and how precisely the key gives it. An answer and a key that
   both read as numbers are marked by value, not by their words: rounding as precise as the key's own is right, a whole-number key (a
   year, a count) has to match exactly, a unit both name is converted (nm, Å and m; Hz and s⁻¹; eV and J) and a unit only one of them
   names is let go. Expressions with a variable (2/x, 120x) are compared by working both out at a few values. */
const GN_SUP = {"⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+"};
const GN_UNITS = (() => {
  const u = {}, put = (dim, f, ...names) => names.forEach(n => { u[n] = {dim, f}; });
  put("m", 1, "m", "meter", "meters", "metre", "metres"); put("m", 1e-9, "nm", "nanometer", "nanometers", "nanometre", "nanometres"); put("m", 1e-12, "pm"); put("m", 1e-10, "å", "a", "angstrom", "angstroms");
  put("m", 1e-2, "cm"); put("m", 1e-3, "mm"); put("m", 1e3, "km"); put("m", 1e-6, "μm", "um", "micron", "microns");
  put("s", 1, "s", "sec", "secs", "second", "seconds"); put("s", 1e-3, "ms"); put("s", 60, "min", "mins", "minute", "minutes"); put("s", 3600, "h", "hr", "hrs", "hour", "hours");
  put("J", 1, "j", "joule", "joules"); put("J", 1e3, "kj"); put("J", 1.602176634e-19, "ev"); put("Hz", 1, "hz", "s-1", "s^-1", "1/s", "per second"); put("Hz", 1e3, "khz"); put("Hz", 1e6, "mhz");
  put("s", 86400, "day", "days"); put("s", 604800, "wk", "wks", "week", "weeks"); put("mo", 1, "mo", "mos", "month", "months"); put("mo", 12, "yr", "yrs", "year", "years");
  put("m", 0.0254, "in", "inch", "inches"); put("m", 0.3048, "ft", "foot", "feet"); put("m", 0.9144, "yd", "yds", "yard", "yards"); put("m", 1609.344, "mi", "mile", "miles");
  put("kg", 1e-6, "mg"); put("kg", 1e-9, "mcg", "μg", "ug"); put("kg", 1e-12, "ng"); put("kg", 0.45359237, "lb", "lbs", "pound", "pounds"); put("kg", 0.028349523, "oz", "ounce", "ounces");
  put("L", 1, "liter", "liters", "litre", "litres"); put("L", 1e-3, "ml", "cc"); put("L", 1e-1, "dl"); put("L", 1e-6, "μl", "ul");
  put("kcal", 1, "kcal", "kcals", "cal", "cals", "calorie", "calories", "kilocalorie", "kilocalories"); put("mol", 1e-3, "mmol");
  put("°C", 1, "°c", "celsius", "degrees c", "degree celsius", "degrees celsius"); put("°F", 1, "°f", "fahrenheit", "degrees f", "degree fahrenheit", "degrees fahrenheit");
  put("bc", 1, "bc", "bce"); put("ad", 1, "ad", "ce");
  // the names written out: kilometers, micrograms, milliliters
  [["m", 1, "meter", "metre"], ["kg", 1e-3, "gram"], ["s", 1, "second"], ["L", 1, "liter", "litre"], ["J", 1, "joule"], ["N", 1, "newton"], ["mol", 1, "mole"], ["Hz", 1, "hertz"]].forEach(([dim, f, ...ns]) =>
    [["kilo", 1e3], ["mega", 1e6], ["deci", 1e-1], ["centi", 1e-2], ["milli", 1e-3], ["micro", 1e-6], ["nano", 1e-9], ["pico", 1e-12]].forEach(([p, x]) => ns.forEach(n => { if (!u[p + n]) put(dim, f * x, p + n, p + n + "s"); })));
  put("kg", 1, "kg"); put("kg", 1e-3, "g", "gram", "grams"); put("m/s", 1, "m/s", "ms-1", "m s-1", "m s^-1", "m·s-1"); put("N", 1, "n", "newton", "newtons"); put("mol", 1, "mol", "moles");
  return u;
})();
const GN_FN = {sqrt: Math.sqrt, ln: Math.log, log: Math.log10, exp: Math.exp, sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs};
// money and counting words say nothing a number doesn't
const GN_PLAIN = /^(?:\$|dollars?|usd|units?|items?|cents?|people|students|firms?|times|per\s+\w+|each|in\s+total|total|approx\.?|about|roughly|exactly|[a-z]+\s+per\s+[a-z]+)(?:\s+(?:per\s+\w+|each|in\s+total))?$/i;
function gnLex(src){
  const t = []; let i = 0; const s = src;
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const m = /^(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/i.exec(s.slice(i));
    if (m) { t.push({k: "n", v: Number(m[0]), raw: m[0]}); i += m[0].length; continue; }
    const w = /^[a-z][a-z]*\d*/i.exec(s.slice(i));
    if (w) {
      let x = w[0].toLowerCase();
      // a function or a constant run together with what follows ("sqrtx", "pix") is split into its parts
      const f = Object.keys(GN_FN).concat(["pi"]).find(k => x.startsWith(k) && x.length > k.length); if (f) x = f;
      t.push(GN_FN[x] ? {k: "f", v: x} : x === "pi" ? {k: "n", v: Math.PI, exact: true} : x === "e" ? {k: "n", v: Math.E, exact: true} : {k: "v", v: x});
      i += x.length; continue;
    }
    if ("+-*/^()".includes(c)) { t.push({k: c}); i++; continue; }
    return null;
  }
  return t;
}
// a small recursive-descent reader: + - * / ^, brackets, functions with or without brackets ("ln 5"), multiplication by juxtaposition
function gnEval(tokens, vars){
  let p = 0;
  const peek = () => tokens[p], take = () => tokens[p++];
  const startsPrimary = t => t && (t.k === "n" || t.k === "v" || t.k === "f" || t.k === "(");
  function primary(){
    const t = take(); if (!t) throw 0;
    if (t.k === "n") return t.v;
    if (t.k === "v") { if (!(t.v in vars)) throw 0; return vars[t.v]; }
    if (t.k === "f") { const a = peek() && peek().k === "(" ? primary() : power(); return GN_FN[t.v](a); }
    if (t.k === "(") { const v = expr(); if (!peek() || take().k !== ")") throw 0; return v; }
    if (t.k === "-") return -power(); if (t.k === "+") return power();
    throw 0;
  }
  function power(){ const b = primary(); if (peek() && peek().k === "^") { take(); return Math.pow(b, unary()); } return b; }
  function unary(){ if (peek() && (peek().k === "-" || peek().k === "+")) { const s = take().k === "-" ? -1 : 1; return s * unary(); } return power(); }
  function term(){
    let v = unary();
    for (;;) { const t = peek(); if (t && (t.k === "*" || t.k === "/")) { take(); const r = unary(); v = t.k === "*" ? v * r : v / r; } else if (startsPrimary(t)) v *= power(); else return v; }
  }
  function expr(){ let v = term(); for (;;) { const t = peek(); if (t && (t.k === "+" || t.k === "-")) { take(); const r = term(); v = t.k === "+" ? v + r : v - r; } else return v; } }
  const v = expr(); if (p !== tokens.length) throw 0; return v;
}
function gnRead(text){
  let s = String(text == null ? "" : text).trim(); if (!s || s.length > 80) return null;
  // a note in brackets after it ("1/2 (the number of firms halves)") and "f'(2) =" / "c =" before it
  s = s.replace(/\s*\((?=[^)]*[a-z]{4})(?![^)]*\b(?:sqrt|sin|cos|tan|ln|log|exp)\b)[^)]*\)\s*$/i, "").replace(/^.*=\s*/, "").trim();
  s = s.replace(/\u00b5/g, "\u03bc").replace(/[−–]/g, "-").replace(/[×·]/g, "*").replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, m => "^" + [...m].map(c => GN_SUP[c]).join("")).replace(/√/g, "sqrt").replace(/π/g, "pi").replace(/(\d),(?=\d{3}\b)/g, "$1");
  let pct = false, money = false;
  if (/^[$€£]/.test(s)) { money = true; s = s.slice(1).trim(); }
  if (/%$/.test(s)) { pct = true; s = s.slice(0, -1).trim(); }
  // 1.3 x 10^-7, 1.3 x 10-7 (as a PDF flattens it), 1.3*10^-7: one number
  s = s.replace(/(\d)\s*[x*]\s*10\s*\^?\s*\(?\s*([+-]?\s*\d+)\)?/gi, (m, a, e) => a + "e" + e.replace(/\s/g, ""));
  // the unit: words after a space, or a known unit run on ("486nm")
  let unit = "", body = s;
  const sp = /^(.*?[\d)a-z.])\s+([^\d\s(][^()]*)$/i.exec(s);
  if (sp && (GN_UNITS[sp[2].toLowerCase().replace(/\s+/g, " ")] || GN_PLAIN.test(sp[2]) || /^[a-zå°μ]{2,}(?:[\s/][a-z]+)*$/i.test(sp[2]) && !GN_FN[sp[2].toLowerCase().split(/\s/)[0]] && !/^(pi|e)$/i.test(sp[2]))) { body = sp[1]; unit = sp[2]; }
  else { const on = /^(.*\d)\s*(nm|pm|mm|cm|km|μm|ms|kj|ev|hz|khz|mhz|kg|mol|m\/s|å)$/i.exec(s); if (on) { body = on[1]; unit = on[2]; } }
  unit = unit.trim().toLowerCase().replace(/\s+/g, " ").replace(/\^/g, "^");
  if (GN_PLAIN.test(unit)) unit = "";
  const tk = gnLex(body); if (!tk || !tk.length || !tk.some(t => t.k === "n")) return null;
  const vars = [...new Set(tk.filter(t => t.k === "v").map(t => t.v))]; if (vars.length > 2 || vars.some(v => v.length > 3)) return null;
  // how the key gives it: exact (a fraction, an expression), or to the precision of its last digit
  const nums = tk.filter(t => t.k === "n" && t.raw), only = tk.length === 1 || (tk.length === 2 && tk[0].k === "-");
  let step = null, whole = false;
  if (only && nums.length === 1) { const r = nums[0].raw.toLowerCase(), [mant, ex] = r.split("e"), dec = (mant.split(".")[1] || "").length; whole = !mant.includes(".") && !ex; step = Math.pow(10, -dec) * Math.pow(10, Number(ex || 0)); }
  const at = vs => { const o = {}; vars.forEach((v, i) => { o[v] = vs[i]; }); try { return gnEval(tk.slice(), o); } catch (e) { return NaN; } };
  const u = unit ? GN_UNITS[unit] || GN_UNITS[unit.replace(/s$/, "")] || null : null;
  if (unit && !u && !/^[a-z]+(?: [a-z]+)*$/.test(unit)) return null;
  const v0 = at([0.37, 1.9]); if (!vars.length && !isFinite(v0)) return null;
  return {vars, at, step, whole, pct, money, unit, u};
}
// Two units that aren't both in the table: the same one written another way ("mm Hg" and "mmHg", "wks" and "weeks", a typo, or one
// that only says more, "months" and "months old"), or two different things
function gnSameUnit(a, b){
  const flat = s => s.replace(/\s+/g, "").replace(/s$/, ""), x = flat(a), y = flat(b); if (x === y || gwWordOk(a, b)) return true;
  const wa = a.split(/[\s/]+/), wb = b.split(/[\s/]+/), [few, many] = wa.length <= wb.length ? [wa, wb] : [wb, wa]; if (few.length < many.length && few.every(w => many.includes(w))) return true;
  const [s, l] = x.length <= y.length ? [x, y] : [y, x]; if (s.length > 4 || l.length < 5 || s[0] !== l[0]) return false;
  let i = 0; for (const c of l) if (c === s[i]) i++; return i === s.length;
}
// A range ("1914-1918", "10 to 12 weeks"): its two ends and its unit, or null. It isn't a subtraction, so any range just as wide isn't it
function gnRange(text){
  const m = /^\s*([$€£]?\d[\d.,]*)\s*(?:[-–—−]|to)\s*([$€£]?\d[\d.,]*)(?!\s*[\d\-–—−])\s*([^=]*)$/i.exec(String(text == null ? "" : text)); if (!m) return null;
  const n = x => Number(x.replace(/[$€£,]/g, "")), yr = /^\d{4}$/.test(m[1]) && /^\d\d$/.test(m[2]) ? m[1].slice(0, 2) + m[2] : m[2];
  return n(yr) > n(m[1]) ? {ends: [m[1], yr], unit: m[3].trim()} : null;
}
function gradeNumeric(given, expected){
  const rk = gnRange(expected);
  if (rk) { const rg = gnRange(given); if (!rg) return null; const both = rk.unit && rg.unit, w = (o, i) => both ? o.ends[i] + " " + o.unit : o.ends[i], v = [0, 1].map(i => gradeNumeric(w(rg, i), w(rk, i))); return v.includes(false) ? false : v.includes(null) ? null : true; }
  const k = gnRead(expected); if (!k) return null;
  const g = gnRead(given); if (!g) return null;
  // two units that can't be converted and aren't the same one: left to the words, which then differ ("9 AM" for "9 PM")
  if (k.unit && g.unit && !(k.u && g.u) && !gnSameUnit(g.unit, k.unit)) return null;
  if (k.vars.join() !== g.vars.join()) return k.vars.length || g.vars.length ? false : null;
  // units: both known, the same kind: convert; both known, different kinds: wrong; otherwise let them go
  let f = 1; if (k.u && g.u) { if (k.u.dim !== g.u.dim) return false; f = g.u.f / k.u.f; }
  if (k.vars.length) { for (const pt of [[0.37, 1.9], [1.7, 0.6], [2.9, 3.3]]) { const a = k.at(pt), b = g.at(pt) * f; if (!(isFinite(a) && isFinite(b)) || Math.abs(a - b) > 1e-6 * Math.max(1, Math.abs(a))) return false; } return true; }
  const kv = k.at([]), cands = [g.at([]) * f]; if (k.pct && !g.pct) cands.push(g.at([]) * 100); if (!k.pct && g.pct) cands.push(g.at([]) / 100);
  const tol = k.whole && f === 1 ? 1e-9 * Math.max(1, Math.abs(kv)) : Math.max(0.006 * Math.abs(kv), k.step != null ? k.step / 2 : 0, 1e-12);
  return cands.some(v => isFinite(v) && Math.abs(v - kv) <= tol + 1e-12 * Math.abs(kv));
}
// The answers a key allows: "big / large", "big; large" and "big/large" are each word on its own. A slash with no spaces in
// anything that reads as math ("1/x", "a/b", "sin/cos", "x/2") is a fraction, never two answers (typing "x" isn't "1/x")
function gwAlts(expected){
  const e = String(expected || ""), bare = e.split(/\s*;\s*/).every(p => p.split("/").length < 2 || (!/[\d^()+=*<>]|\b(sin|cos|tan|cot|sec|csc|log|ln|exp|sqrt|lim)\b/i.test(p) && p.split(/\s*\/\s*/).every(w => /^[\p{L}][\p{L}\p{M}' \-]*[\p{L}]$/u.test(w))));
  return [e].concat(e.split(bare ? /\s*[\/;]\s*/ : /\s+\/\s+|\s*;\s*/));
}
// Signs that carry the meaning and that normAns drops: x < 5 isn't x > 5, and ↓ heart rate isn't ↑ heart rate. (An arrow's own > isn't one.)
const gwSigns = s => String(s || "").replace(/<?[-–—=]+>(?=\s|[A-Za-z(])/g, m => m === "=>" ? "≥" : " ").replace(/<=|=</g, "≤").replace(/>=/g, "≥").replace(/!=/g, "≠").match(/[<>≤≥≠↑↓∪∩∧∨]/g) || [];
function gwSignsDiffer(given, expected){
  const a = gwSigns(given), b = gwSigns(expected); if (!a.length || !b.length || a.join("") === b.join("")) return false;
  return a.slice().sort().join("") !== b.slice().sort().join("") || normAns(given) === normAns(expected);
}
// Close in spelling but not in meaning: an opposite, a "not" one side doesn't have, or another number, unit or sign (Learn asks before it
// lets a near match through)
function gwOpposed(given, expected){
  if (gradeNumeric(given, expected) === false || gwSignsDiffer(given, expected)) return true;
  const k = gnRead(expected), g = gnRead(given); if (k && g && k.unit && g.unit && !(k.u && g.u) && !gnSameUnit(g.unit, k.unit)) return true;
  const gw = gwWords(normAns(given)), ew = gwWords(normAns(expected));
  return gwNeg(gw) !== gwNeg(ew) || gwContradicts(gw, ew);
}
function gradeWritten(given, expected){
  // an arrow typed on a keyboard ("->") is the card's own arrow
  const arrow = s => String(s == null ? "" : s).replace(/<?[-–—=]+>(?=\s|[A-Za-z(])|[→⟶⇒⇌↔]/g, m => m === "=>" ? m : " → "); given = arrow(given); expected = arrow(expected);
  if (gwSignsDiffer(given, expected)) return {correct: false};
  const g = normAns(given);
  // only symbols or emoji (nothing left once normalized), or just the letter A: the same ones count
  if (!g) { const raw = String(given || "").trim().toLowerCase(); return {correct: !!raw && !normAns(expected) && raw === String(expected || "").trim().toLowerCase()}; }
  // a number marked as a number (and a key like "2/3" isn't split into "2" or "3" below)
  const nv = gradeNumeric(given, expected); if (nv != null) return {correct: nv};
  const alts = gwAlts(expected).map(normAns).filter(Boolean);
  if (alts.includes(g)) return {correct: true};
  const gw = gwWords(g);
  for (const a of alts) {
    const aw = gwWords(a); if (aw.join("") === gw.join("")) return {correct: true};
    if (a.length < 4 || aw.length !== gw.length || gwNums(aw) !== gwNums(gw) || gwNeg(aw) !== gwNeg(gw)) continue;
    if (aw.every((w, i) => gwWordOk(gw[i], w))) return {correct: true, close: true};
  }
  const ew = gwWords(normAns(expected)), kw = ew.filter(w => w.length > 3);
  if (kw.length >= 3 && gwNums(ew) === gwNums(gw) && gwNeg(ew) === gwNeg(gw) && !gwContradicts(gw, ew) && kw.filter(w => gw.some(x => gwWordOk(x, w))).length / kw.length >= 0.8) return {correct: true, close: true};
  return {correct: false};
}
function buildQuiz(deckIds, n, types, dir){
  const pool = [];
  deckIds.forEach(id => { const d = state.decks[id]; if (d) d.cards.forEach(c => { if (c.front.trim() && c.back.trim() && !c.img && !c.draft && !c.suspended) pool.push({deckId: id, c}); }); });
  const picks = shuffle(pool.slice()).sort((a, b) => a.c.box - b.c.box).slice(0, n === "all" ? pool.length : Number(n));
  shuffle(picks);
  const related = deckId => {
    const d = state.decks[deckId], out = [];
    pool.forEach(x => out.push(x));
    decksArr().forEach(o => { if (!deckIds.includes(o.id) && d && o.courseId === d.courseId) o.cards.forEach(c => out.push({deckId: o.id, c})); });
    return out;
  };
  const qs = picks.map((x, k) => {
    const fwd = dir === "fwd" ? true : dir === "rev" ? false : Math.random() < 0.5;
    const prompt = fwd ? x.c.front : x.c.back, answer = fwd ? x.c.back : x.c.front;
    const field = fwd ? "back" : "front";
    const others = [...new Map(related(x.deckId).filter(o => o.c.id !== x.c.id).map(o => [normAns(o.c[field]), o.c[field]])).entries()]
      .filter(([k2]) => k2 && k2 !== normAns(answer)).map(([, v]) => v);
    let type = types[k % types.length];
    if (type === "mc" && others.length < 2) type = types.includes("tf") && others.length >= 1 ? "tf" : "written";
    if (type === "tf" && others.length < 1) type = "written";
    const q = {deckId: x.deckId, cardId: x.c.id, type, prompt, answer, fwd};
    if (type === "mc") q.options = shuffle([answer].concat(shuffle(others).slice(0, 3)));
    if (type === "tf") { q.truth = Math.random() < 0.5; q.shown = q.truth ? answer : shuffle(others)[0]; }
    return q;
  });
  return qs;
}
// A quiz name no other quiz has yet
function uniqueQuizTitle(t){
  t = String(t || "").trim() || "Practice Quiz";
  const have = new Set(quizzesAll().concat(quizzesAll(true)).map(x => String(x.qz.title || "").trim().toLowerCase()));
  if (!have.has(t.toLowerCase())) return t;
  const base = t.replace(/\s*\(\d+\)$/, ""); let n = 2;
  while (have.has((base + " (" + n + ")").toLowerCase())) n++;
  return (base + " (" + n + ")").slice(0, 120);
}
// The choices made last time
const QZ_OPTS_KEY = "studyboard:quizOpts";
function quizOpts(){
  let o = {}; try { o = JSON.parse(localStorage.getItem(QZ_OPTS_KEY) || "{}") || {}; } catch (e) {}
  const qt = Array.isArray(o.qt) ? o.qt.filter(t => ["mc", "tf", "written"].includes(t)) : [];
  return {qn: ["5", "10", "20", "all"].includes(o.qn) ? o.qn : "10", qt: qt.length ? qt : ["mc", "tf", "written"], qd: ["fwd", "rev", "mix"].includes(o.qd) ? o.qd : "fwd"};
}
// Make a Quiz: the options you pick
function quizSheet(deckIds){
  const ds = decksArr().filter(d => d.cards.length);
  if (!ds.length) { toast("Add cards to a deck first"); return; }
  // The AI on this device doesn't write the questions: a small model quizzed on "the deck" and "which flashcard says hh" instead of
  // what the cards say. A deck is already questions and answers, so they come straight from the cards: instant, and always right.
  const dev = typeof aiOnDevice === "function" && aiOnDevice(), sel = new Set(deckIds && deckIds.length ? deckIds : [ds[0].id]), ai = aiReady() && !dev, last = quizOpts();
  // A deck smaller than the usual count starts on All (a 6-card deck can't make 10 questions)
  const have = [...sel].reduce((t, id) => t + (state.decks[id] ? state.decks[id].cards.length : 0), 0), qn = last.qn !== "all" && have < Number(last.qn) ? "all" : last.qn;
  openSheet(`<form class="sheet">${head(ai ? `Practice Quiz with ${aiWho("AI")}` : "Practice Quiz")}
    <div class="sheet-body">
      <fieldset><legend>Decks</legend><div class="check-list">${ds.map(d => `<label class="mi-check qz-dk"><input type="checkbox" name="deck" value="${esc(d.id)}" ${sel.has(d.id) ? "checked" : ""}><span>${/* one text block, so a long name wraps with its count after it */ esc(d.name)} <span class="mini">${d.cards.length}\u00a0cards</span></span></label>`).join("")}</div></fieldset>
      <label class="f"><span class="lh">Quiz Name</span><input type="text" name="qname" maxlength="120" value="${esc(uniqueQuizTitle((state.decks[[...sel][0]] || ds[0]).name + " Quiz"))}"></label>
      <fieldset><legend>Questions</legend>${seg("qn", [["5", "5"], ["10", "10"], ["20", "20"], ["all", "All"]], qn)}</fieldset>
      <fieldset><legend>Question Types</legend><div class="check-list row">
        <label class="mi-check"><input type="checkbox" name="qt" value="mc"${last.qt.includes("mc") ? " checked" : ""}> Multiple choice</label>
        <label class="mi-check"><input type="checkbox" name="qt" value="tf"${last.qt.includes("tf") ? " checked" : ""}> True or false</label>
        <label class="mi-check"><input type="checkbox" name="qt" value="written"${last.qt.includes("written") ? " checked" : ""}> Written answer</label></div></fieldset>
      <fieldset><legend>Ask With</legend>${seg("qd", [["fwd", 'Front <span aria-hidden="true">→</span><span class="sr">, answer</span> Back'], ["rev", 'Back <span aria-hidden="true">→</span><span class="sr">, answer</span> Front'], ["mix", "Mixed"]], last.qd)}</fieldset>
      <p class="mini" style="margin:0">${ai ? `${esc(aiWho("AI"))} writes the questions from these cards, and you check them before the quiz is saved to Quizzes.` : dev ? "The questions come straight from your cards, so the quiz is ready at once and always matches them." : "The questions come straight from your cards. Set up AI in Settings to have them written for you."}</p>
      <p class="status-msg" id="mqStatus" style="margin:0" aria-live="polite"></p>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit id="mqGo">${ai ? AI_ICON + " " : ""}Make Quiz</button></div>
  </form>`, fd => {
    const decks = fd.getAll("deck"), types = fd.getAll("qt"), n = fd.get("qn") || "10", dir = fd.get("qd") || "fwd", title = String(fd.get("qname") || "").trim().slice(0, 120) || "Practice Quiz";
    if (!decks.length) { toast("Pick at least one deck"); return false; }
    if (!types.length) { toast("Pick at least one question type"); return false; }
    try { localStorage.setItem(QZ_OPTS_KEY, JSON.stringify({qn: n, qt: types, qd: dir})); } catch (e) {}
    const cardsIn = decks.reduce((t, id) => t + (state.decks[id] ? state.decks[id].cards.length : 0), 0);
    if (cardsIn < 2) { toast("A quiz needs at least 2 cards"); return false; }
    if (ai) { quizFromCardsAi(decks, n, types, dir, title); return false; }
    quizFromCardsLocal(decks, n, types, dir, title); return true;
  });
}
const QZ_TYPES = {mc: "multiple choice (one best answer, or select all that apply)", tf: "true or false", written: "short written answer"};
async function quizFromCardsAi(decks, n, types, dir, title){
  const st = $("#mqStatus"), go = $("#mqGo"); if (go && go.disabled) return;
  const cards = []; decks.forEach(id => { const d = state.decks[id]; if (d) d.cards.forEach(c => { if (c.front.trim() && c.back.trim() && !c.draft && !c.suspended) cards.push({d, c}); }); });
  const count = n === "all" ? Math.min(40, cards.length) : Number(n) || 10, first = state.decks[decks[0]], course = courseOf(first.courseId);
  // the cards' content only: with the deck's name and "Front:/Back:" around it, the AI quizzed on the deck and the cards themselves
  const text = decks.map(id => { const d = state.decks[id]; return d ? d.cards.filter(c => c.front.trim() && c.back.trim() && !c.draft && !c.suspended).map(c => `${c.front.trim()}: ${c.back.trim()}`).join("\n") : ""; }).join("\n");
  const ask = dir === "rev" ? "Ask from the backs of the cards; the answers are on the fronts." : dir === "mix" ? "Mix questions asked from the fronts and from the backs." : "Ask from the fronts of the cards; the answers are on the backs.";
  const style = `A quiz on these flashcards. Use only these question types: ${types.map(t => QZ_TYPES[t]).join(", ")}. ${ask} Every question tests one card or a link between cards, using only what the cards say. Ask about the subject itself: never about the deck, the flashcards, their fronts or backs, or which card says what.`;
  if (go) { go.disabled = true; go.classList.add("busy"); }
  if (st) st.innerHTML = `<span class="ai-spin" aria-hidden="true"></span> ${esc(aiWho("AI"))} is writing ${count} question${count === 1 ? "" : "s"}…`;
  try {
    const r = await aiMakeStudySet({sources: [{name: first.name, kind: "Text", size: text.length, part: {text}}], style, difficulty: "mixed", cards: false, quiz: true, cases: false, quizCount: String(count), courseName: course ? courseLabel(course) : ""});
    // any question about the deck or the cards themselves ("which flashcard has...") is dropped, never shown
    r.questions = r.questions.filter(q => !/\b(flash ?cards?|decks?|which card|the card|front of|back of)\b/i.test(q.stem || ""));
    if (!r.questions.length) throw aiErr("empty", "The AI couldn't write questions from these cards. Try again, or add more cards.");
    r.quizTitle = title;
    aiReviewSheet(r, {deck: first, courseId: first.courseId, style, styleName: title, sources: decks.map(id => (state.decks[id] || {}).name || ""), fromCards: decks});
  } catch (e) {
    if (e && e.code === "cancelled") return;
    if (st) st.textContent = (e && e.code ? e.message : "Something went wrong. Try again.") + " ";
    if (go) { go.disabled = false; go.classList.remove("busy"); }
  }
}
// Without AI: the questions are made from the cards here, in the same form
function quizFromCardsLocal(decks, n, types, dir, title){
  const qs = aiCleanQuestions(buildQuiz(decks, n, types, dir).map(q => q.type === "mc" ? {type: "single", stem: q.prompt, options: q.options, correct: [q.options.indexOf(q.answer)]}
    // A true/false question reads as a statement, the term and the claimed answer on two lines
    : q.type === "tf" ? {type: "truefalse", stem: `${q.prompt} ${q.fwd ? "means" : "is called"}:\n${q.shown}`, options: ["True", "False"], correct: [q.truth ? 0 : 1]}
    : {type: "short", stem: q.prompt, answer: q.answer}), v => String(v == null ? "" : v).trim());
  if (!qs.length) { toast("Couldn't make questions from these cards"); return; }
  const d = clone(state.decks[decks[0]]); if (!d) return;
  const qid = uid(), name = uniqueQuizTitle(title);
  d.aiQuizzes = (d.aiQuizzes || []).concat({id: qid, title: name, style: "", created: Date.now(), sources: decks.map(id => (state.decks[id] || {}).name || ""), fromCards: true, questions: qs, results: []}); d.updated = Date.now();
  ui.deckId = null;
  saveDeck(d, "Saved your quiz to Quizzes"); // its name is the page title just behind; a long one made this toast three lines over the answers
  startAiQuiz(d.id, qid);
}
function startQuiz(questions, deckIds, opts){
  // (its answer sounds ready now, so the first one isn't late: 01-sfx.js)
  try { if (window.SBSFX && SBSFX.ready) SBSFX.ready(["correct", "wrong", "reward", "coin", "coinLand", "chest"]); } catch (e) {}
  ui.tab = "flashcards"; ui.fc = {mode: "quiz", deckIds, opts, qs: questions, i: 0, ans: []};
  fcDropToast(); renderKept(); window.scrollTo(0, 0);
  setTimeout(() => { const w = $("#qWritten"); if (w) w.focus(); }, 30);
}
function answerQuiz(given, pre){
  const f = ui.fc, q = f.qs[f.i]; if (!q || f.ans[f.i]) return;
  let r;
  if (q.type === "mc") r = {given, correct: normAns(given) === normAns(q.answer)};
  else if (q.type === "tf") r = {given, correct: (given === "true") === q.truth};
  else r = Object.assign({given}, pre || gradeWritten(given, q.answer));
  f.ans[f.i] = r; goalBump(1);
  // a right answer can turn up a chest, opened at the quiz's end (98-0study-credits.js)
  if (r && r.correct) { try { if (typeof SBSC !== "undefined" && SBSC) SBSC.rollChest("quiz"); } catch (e) {} }
  // a right answer is heard too: two soft kalimba notes (01-sfx.js, when Sound Effects are on)
  // (a wrong one gets a quieter, muted pair of notes: noticed, never scolded)
  try { if (window.SBSFX && r) SBSFX.play(r.correct ? "correct" : "wrong"); } catch (e) {}
  sbHaptic(r.correct ? "tap" : "error", {force: !!pre});
  const d = state.decks[q.deckId] && clone(state.decks[q.deckId]);
  if (d) { const c = d.cards.find(x => x.id === q.cardId); if (c) { if (r.correct) c.right++; else { r.prev = {box: c.box, due: c.due, seen: c.seen}; c.wrong++; c.box = Math.max(0, c.box - 1); c.due = todayISO(); c.seen = Math.max(1, c.seen); } saveDeck(d, null); } }
  render();
  // Keyboard goes to Next Question so Enter moves on, even after a mouse-picked answer (the click left focus on Quit)
  setTimeout(() => { const n = $("#qNext"); if (n) n.focus(); }, 30);
}
function finishQuiz(){
  const f = ui.fc; f.done = true;
  const byDeck = {};
  f.qs.forEach((q, i) => { const b = byDeck[q.deckId] = byDeck[q.deckId] || {score: 0, total: 0}; b.total++; if (f.ans[i] && f.ans[i].correct) b.score++; });
  const changes = Object.entries(byDeck).map(([id, r]) => { const d = clone(state.decks[id]); if (!d) return null; d.quizzes = d.quizzes.concat({at: Date.now(), score: r.score, total: r.total, deck: id}).slice(-20); return {kind: "deck", id, after: d}; }).filter(Boolean);
  applyChanges(changes, null);
  const sc = Object.values(byDeck).reduce((a, r) => a + r.score, 0), tot = Object.values(byDeck).reduce((a, r) => a + r.total, 0);
  if (tot > 0 && sc / tot >= 0.8) { try { celebrate("check"); } catch (e) {} }
  sbHaptic(tot > 0 && sc / tot >= 0.8 ? "success" : "tap");
  if (quizPasses(sc, tot)) { earnBump("q"); fire("good-moment", "quiz"); }
  // the credits it earned, on their own screen (98-0study-credits.js)
  setTimeout(() => { try { if (typeof SBSC !== "undefined" && SBSC) SBSC.quizDone(sc, tot, "deck-" + Object.keys(byDeck).sort().join("+")); } catch (e) {} }, 350);
}
function viewQuiz(){
  const f = ui.fc, q = f.qs[f.i], a = f.ans[f.i];
  if (!q) {
    if (!f.done) finishQuiz();
    const right = f.ans.filter(x => x && x.correct).length, total = f.qs.length, pct = total ? Math.round(right / total * 100) : 0;
    const missed = f.qs.map((x, i) => ({x, a: f.ans[i]})).filter(y => !(y.a && y.a.correct));
    const msg = pct >= 90 ? "Excellent. You know this material." : pct >= 75 ? "Solid. Review the few you missed." : pct >= 50 ? "Getting there. Study the missed cards, then try again." : "Keep going. Study these cards, then retake the quiz.";
    return `<div class="qz-res${missed.length ? "" : " solo"}"><div class="view-head"><h2>Quiz Results</h2></div>
      <section class="done-card">
        <p class="big-num">${right}<span> / ${total} correct, ${pct}%</span></p>
        <div class="score-bar"><i style="width:${pct}%"></i></div>
        <p>${msg}</p>
        <div class="row-actions">${missed.length ? `<button class="btn primary" data-act="fc-retry-missed">Retry the ${missed.length} Missed</button><button class="btn" data-act="fc-study-missed">Study Missed Cards</button>` : ""}<button class="btn ${missed.length ? "" : "primary"}" data-act="fc-new-quiz">New Quiz</button><button class="btn" data-act="fc-exit">Done</button></div>
      </section></div>
      ${missed.length ? `<h3 class="fsec">Missed Questions</h3><ul class="miss-list">${missed.map(y => `<li><span class="q">${esc(y.x.prompt)}</span><span class="a">Answer: <b>${esc(y.x.answer)}</b></span>${y.a && y.a.given && y.x.type !== "tf" ? `<span class="mini">You answered: ${esc(y.a.given)}</span>` : y.x.type === "tf" ? `<span class="mini">Shown: ${esc(y.x.shown)} (${y.x.truth ? "true" : "false"})</span>` : ""}</li>`).join("")}</ul>` : ""}`;
  }
  const d = state.decks[q.deckId];
  const kind = q.fwd ? ["Front", "back"] : ["Back", "front"];
  let body = "";
  if (q.type === "mc") body = `<div class="mc">${q.options.map((o, i) => {
      const cls = a ? (normAns(o) === normAns(q.answer) ? "right" : normAns(o) === normAns(a.given) ? "wrong" : "") : "";
      return `<button class="opt ${cls}" data-act="fc-answer" data-val="${esc(o)}" ${a ? "disabled" : ""}><span class="key">${"ABCD"[i]}</span><span>${esc(o)}</span></button>`; }).join("")}</div>`;
  else if (q.type === "tf") body = `<div class="tf-pair"><span class="mini">Matching ${kind[1]}</span><p>${esc(q.shown)}</p></div>
      <div class="mc two-col">${[["true", "True"], ["false", "False"]].map(([v, l]) => { const isRight = (v === "true") === q.truth; const cls = a ? (isRight ? "right" : a.given === v ? "wrong" : "") : ""; return `<button class="opt ${cls}" data-act="fc-answer" data-val="${v}" ${a ? "disabled" : ""}><span class="key">${l[0]}</span><span>${l}</span></button>`; }).join("")}</div>`;
  else body = `<form class="written" id="qForm"><label class="f">Your answer<input type="text" id="qWritten" autocomplete="off" ${a ? `value="${esc(a.given)}" disabled` : `value="${esc(typedAnswer(f))}"`} data-noenter></label>${a ? "" : `<button type="submit" class="btn primary${aiReady() ? " ai-btn" : ""}">${aiReady() ? AI_ICON + " " : ""}Check</button>`}</form>`;
  const fb = a ? `<div class="feedback ${a.correct ? "ok" : "no"}" role="status"><b>${a.correct ? (a.close ? "Close enough, counted as correct." : "Correct.") : "Not quite."}</b>${a.correct && !a.close ? "" : ` The answer is <span class="ans">${esc(String(q.answer).replace(/[.\s]+$/, ""))}</span>.`}${!a.correct && q.type === "written" ? ` <button class="link-btn" data-act="fc-override">I Was Right</button>` : ""}${a.ai ? `<p class="ai-fb">${AI_ICON}${esc(a.ai)}</p>` : ""}</div>
      ${explainHtml(`c|${q.deckId}|${q.cardId}`, q.type === "written" ? a.given : "")}
      <div class="row-actions"><button class="btn primary" data-act="fc-next" id="qNext">${f.i + 1 < f.qs.length ? "Next Question" : "See Results"}</button></div>` : "";
  // Studyboard Credits so far: one per right answer (passing adds more at the end); the same quiz key finishQuiz uses
  const crLive = (() => { try { if (typeof SBSC === "undefined" || !SBSC) return ""; const key = "deck-" + [...new Set(f.qs.map(q => q.deckId))].sort().join("+"); return SBSC.liveHtml(SBSC.quizTriesLeft(key) ? f.ans.filter(x => x && x.correct).length : 0); } catch (e) { return ""; } })();
  return `${sessHead("Quiz", (ids => ids.length === 1 && state.decks[ids[0]] ? state.decks[ids[0]].name : ids.length > 1 ? `${ids.length} Decks` : "Quiz")([...new Set(f.qs.map(q => q.deckId))]), `<span class="mini">Question ${f.i + 1} of ${f.qs.length}</span>${crLive}<button class="btn small" data-act="fc-exit">Quit</button>`)}
    <div class="progress"><i style="width:${Math.round(f.i / f.qs.length * 100)}%"></i></div>
    <section class="q-card" style="--c:${esc(colorOf(d ? d.courseId : ""))}">
      <span class="face-label">${q.type === "mc" ? `Pick the ${kind[1]}` : q.type === "tf" ? "True or false" : `Type the ${kind[1]}`}</span>
      <p class="q-prompt">${esc(q.prompt)}</p>
      ${f.grading ? `<p class="status-msg"><span class="ai-spin" aria-hidden="true"></span> Checking your answer…</p>` : ""}
      ${body}${fb}
    </section>`;
}
// The back stays out of a screen reader's way until the card turns over (hearing the answer first defeats the recall), and
// turning it says the side that's now up. The live region stays put across redraws, so the words are announced.
function fcSay(text){
  let l = document.getElementById("fcLive");
  if (!l) { l = document.createElement("div"); l.id = "fcLive"; l.className = "sr"; l.setAttribute("aria-live", "polite"); l.setAttribute("aria-atomic", "true"); document.body.appendChild(l); }
  l.textContent = ""; setTimeout(() => { l.textContent = text; }, 40);
}
function fcFlip(){
  const f = ui.fc; if (!f) return;
  f.flipped = !f.flipped; render();
  const it = f.q && f.q[f.i], d = it && state.decks[it.deckId], c = d && d.cards.find(x => x.id === it.cardId);
  const say = s => typeof mathSpeech === "function" ? mathSpeech(String(s || "")) : String(s || "");
  if (c) fcSay(f.flipped ? "Answer: " + say(c.back) + ". Rate it with 1 to 4." : "Front: " + say(c.front));
}
function fcKey(e){
  if (ui.tab !== "flashcards" || !ui.fc || dlg.open || e.target.closest("input,textarea,select")) return false;
  const f = ui.fc;
  if (f.mode === "study" && (e.key === "z" || e.key === "Z" || e.key === "Backspace") && !e.altKey && f.hist && f.hist.length) { e.preventDefault(); undoRate(); return true; }
  // Ctrl, Cmd and Alt shortcuts belong to the browser; Enter and Space on a focused button press that button
  if (e.ctrlKey || e.metaKey || e.altKey) return false;
  // Esc ends a study session or quiz, as End Session does (a quiz half answered still asks first)
  if (e.key === "Escape" && !e.defaultPrevented && !e.repeat && !document.querySelector("dialog[open]")) { e.preventDefault(); fcAction("fc-exit", {dataset: {}}); return true; }
  if ((e.key === " " || e.key === "Enter") && e.target.closest && e.target.closest("button,a,[role=button],summary") && !e.target.closest('[data-act="fc-flip"],[data-act="fc-next"]')) return false;
  if (f.mode === "study" && f.q[f.i]) {
    if (e.key === " " || e.key === "Enter") { if (!f.flipped) { e.preventDefault(); fcFlip(); return true; } }
    if (f.flipped && ["1", "2", "3", "4"].includes(e.key)) { e.preventDefault(); rateCard(["again", "hard", "good", "easy"][Number(e.key) - 1]); return true; }
  }
  if (f.mode === "quiz" && f.qs[f.i]) {
    const q = f.qs[f.i];
    if (f.ans[f.i] && e.key === "Enter") { e.preventDefault(); f.i++; render(); setTimeout(() => { const w = $("#qWritten"); if (w) w.focus(); }, 20); return true; }
    if (!f.ans[f.i] && q.type === "mc" && ["1", "2", "3", "4", "a", "b", "c", "d"].includes(e.key.toLowerCase())) { const k = "1234".includes(e.key) ? Number(e.key) - 1 : "abcd".indexOf(e.key.toLowerCase()); if (q.options[k] != null) { e.preventDefault(); answerQuiz(q.options[k]); return true; } }
    if (!f.ans[f.i] && q.type === "tf" && ["t", "f"].includes(e.key.toLowerCase())) { e.preventDefault(); answerQuiz(e.key.toLowerCase() === "t" ? "true" : "false"); return true; }
  }
  return false;
}
function fcAction(act, el){
  const id = el.dataset.id;
  switch (act) {
    case "fc-new": deckSheet(null); return true;
    case "fc-open": ui.deckId = id; ui.fc = null; renderKept(); window.scrollTo(0, 0); return true;
    case "fc-back": ui.deckId = null; renderKept(); return true;
    case "fc-edit": if (state.decks[id]) deckSheet(state.decks[id]); return true;
    case "fc-bulk": if (state.decks[id]) bulkSheet(state.decks[id]); return true;
    case "fc-add": if (state.decks[id]) addCardSheet(state.decks[id]); return true;
    case "fc-archive": { const d = state.decks[id]; if (d) applyChanges([{kind: "deck", id, after: Object.assign(clone(d), {archived: "Archived", updated: Date.now()})}], `Archived ${d.name}`); return true; }
    case "fc-unarchive": { const d = state.decks[id]; if (d) applyChanges([{kind: "deck", id, after: Object.assign(clone(d), {archived: null, updated: Date.now()})}], `Restored ${d.name}`); if (dlg.open && dlg.querySelector(".fc-arch-sheet")) { if (archivedDecks().length) archivedDecksSheet(); else dlg.close(); } return true; }
    case "fc-arch-open": archivedDecksSheet(); return true;
    // deleting from the archive: gone for good, with Undo in the message
    case "fc-arch-del": { const d = state.decks[id]; if (d) { applyChanges([{kind: "deck", id, after: null}], `Deleted ${d.name}`); if (dlg.open) archivedDecksSheet(); } return true; }
    case "fc-card": if (ui.deckId && state.decks[ui.deckId]) cardSheet(state.decks[ui.deckId], id); return true;
    case "fc-susp-view": ui.fcSusp = ui.fcSusp === id ? null : id; render(); return true;
    case "fc-study": studyPick(id); return true;
    case "fc-study-due": dlg.close(); startStudy([id]); return true;
    case "fc-study-all": { dlg.close(); const d = state.decks[id]; if (d) startStudy([id], d.cards.filter(c => !c.draft && !c.suspended).map(c => c.id), true); return true; }
    case "fc-review-menu": reviewSheet(); return true;
    case "fc-review-all": if (el.closest("dialog")) dlg.close(); startStudy((el.dataset.ready ? readyDecks : reviewDecks)(el.dataset.course)); return true;
    // Test yourself for one course: its due and new cards, or every card when none are due
    case "fc-study-course": { if (el.closest("dialog")) dlg.close(); const ids = deckListArr().filter(x => x.courseId === el.dataset.course && x.cards.some(c => !c.draft && !c.suspended)).map(x => x.id); if (ids.length) startStudy(ids); else toast("This course has no flashcards yet"); return true; }
    case "fc-review-start": startStudy(readyDecks(el.dataset.course)); return true;
    case "fc-quiz": quizSheet([id]); return true;
    case "fc-flip": fcFlip(); return true;
    case "fc-rate": rateCard(id); return true;
    case "fc-undo": undoRate(); return true;
    case "fc-answer": answerQuiz(el.dataset.val); return true;
    case "fc-next": ui.fc.i++; render(); setTimeout(() => { const w = $("#qWritten"); if (w) w.focus(); }, 20); return true;
    case "fc-override": { const a = ui.fc.ans[ui.fc.i]; if (a) { a.correct = true; a.close = true; const q = ui.fc.qs[ui.fc.i]; const d = clone(state.decks[q.deckId]); const c = d && d.cards.find(x => x.id === q.cardId); if (c) { c.wrong = Math.max(0, c.wrong - 1); c.right++; if (a.prev) Object.assign(c, a.prev); saveDeck(d, null); } render(); } return true; }
    case "fc-exit": {
      const f = ui.fc, quiz = f && (f.mode === "quiz" || f.mode === "aiquiz"), left = quiz && f.qs[f.i] && f.ans.filter(Boolean).length;
      // ended early: the credits it earned still get their screen (98-0study-credits.js): the cards rated so far, or a credit for each
      // right answer of a quiz quit part way (no bonus for passing)
      const credit = () => {
        try {
          if (typeof SBSC === "undefined" || !SBSC || !f) return;
          if (quiz) {
            if (f.done || !left) return;
            const right = f.ans.filter(x => x && x.correct).length, key = f.mode === "aiquiz" ? "ai-" + (f.quizId || f.deckId) : "deck-" + [...new Set(f.qs.map(q => q.deckId))].sort().join("+");
            setTimeout(() => { try { SBSC.quizDone(right, left, key, {early: true, of: f.qs.length}); } catch (e) {} }, 350);
          } else if (!f.rewarded && f.q && f.q[f.i]) {
            const total = (f.again || 0) + (f.hard || 0) + (f.good || 0) + (f.easy || 0), cards = new Set(f.q.slice(0, f.i).map(x => x.cardId)).size;
            if (!cards || !total) return;
            f.rewarded = true;
            setTimeout(() => { try { SBSC.cardsDone(cards, cards >= 5 && (f.good + f.easy) / total >= 0.7); } catch (e) {} }, 350);
          }
        } catch (e) {}
      };
      const leave = () => { if (ui.fc !== f) return; const aq = f && f.mode === "aiquiz", one = !aq && f && f.deckIds.length === 1 ? f.deckIds[0] : null; credit(); ui.fc = null; ui.deckId = one; render(); window.scrollTo(0, 0); };
      if (left) confirmSheet("Quit This Quiz?", `You've answered ${left} of ${f.qs.length} question${f.qs.length === 1 ? "" : "s"}. If you quit now, this attempt isn't scored${f.mode === "quiz" ? ". Cards you missed still come up for review" : " or saved"}, but you keep a credit for each right answer.`, "Quit Quiz", leave);
      else leave();
      return true;
    }
    case "fc-study-again": startStudy(ui.fc.deckIds); return true;
    case "fc-quiz-from-study": quizSheet(ui.fc.deckIds); return true;
    case "fc-new-quiz": quizSheet(ui.fc.deckIds); return true;
    case "fc-retry-missed": { const f = ui.fc; const missed = f.qs.filter((q, i) => !(f.ans[i] && f.ans[i].correct)).map(q => Object.assign({}, q, q.options ? {options: shuffle(q.options.slice())} : {})); startQuiz(shuffle(missed), f.deckIds, f.opts); return true; }
    case "fc-study-missed": { const f = ui.fc; const ids = f.qs.filter((q, i) => !(f.ans[i] && f.ans[i].correct)).map(q => q.cardId); startStudy(f.deckIds, ids); return true; }
  }
  return false;
}
document.addEventListener("submit", e => {
  if (e.target.id === "fcAdd") {
    e.preventDefault();
    const d = state.decks[e.target.dataset.id]; if (!d) return;
    const front = $("#fcFront").value.trim(), back = $("#fcBack").value.trim();
    if (!front || !back) { toast(front ? "Add the back of the card" : "Add the front of the card"); (front ? $("#fcBack") : $("#fcFront")).focus(); return; }
    const nd = clone(d); nd.cards.push({id: uid(), front, back, box: 0, due: "", seen: 0, right: 0, wrong: 0}); nd.updated = Date.now();
    saveDeck(nd, "Card added");
    // cleared right away: a saved card's words left in the form would look unsaved if it's closed now, or be added again by a second Ctrl+Enter
    { const f = $("#fcFront"); if (f) { f.value = ""; $("#fcBack").value = ""; f.focus(); } }
  }
  if (e.target.id === "qForm") { e.preventDefault(); const v = $("#qWritten").value; if (!v.trim()) { $("#qWritten").focus(); return; }
    const f = ui.fc, q = f && f.qs[f.i]; if (!q || f.grading) return;
    f.grading = true; render();
    smartGrade(q.prompt, q.answer, v).then(r => { f.grading = false; if (ui.fc === f) { answerQuiz(v, r); setTimeout(() => { const n = $("#qNext"); if (n) n.focus(); }, 30); } }); }
});
document.addEventListener("keydown", e => {
  if (e.target.closest && e.target.closest("#fcAdd") && e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.target.closest("form").requestSubmit(); return; }
  if (fcKey(e)) e.stopPropagation();
}, true);


/* Write your own quiz: questions you type yourself, saved and taken like any other quiz. Also edits an existing quiz */
const QM_TYPES = [["single", "Multiple Choice"], ["multiple", "Select All That Apply"], ["truefalse", "True or False"], ["short", "Written Answer"], ["order", "Put in Order"]];
let QM = null;
const qmBlank = type => ({id: uid(), type: type || "single", stem: "", options: type === "truefalse" ? ["True", "False"] : type === "short" ? [] : ["", "", "", ""].slice(0, type === "order" ? 3 : 4), correct: type === "truefalse" ? [0] : [], answer: "", rationale: ""});
// A saved question in editing form; a Put in Order question is listed in its right order
const qmFromSaved = q => q.type === "order"
  ? Object.assign({}, q, {options: q.correct.map(i => q.options[i]), correct: q.correct.map((x, k) => k)})
  : Object.assign({}, q, {options: (q.options || []).slice(), correct: (q.correct || []).slice()});
function qmQuestionHtml(q, i){
  const typeSel = `<select class="qm-type" data-qm="type" aria-label="Question ${i + 1} type">${QM_TYPES.map(([v, l]) => `<option value="${v}"${q.type === v ? " selected" : ""}>${l}</option>`).join("")}</select>`;
  const opt = (o, k) => {
    const mark = q.type === "order" ? `<b class="qm-n" aria-hidden="true">${k + 1}.</b>`
      : `<input type="${q.type === "multiple" ? "checkbox" : "radio"}" name="qmc${i}" data-qm="pick" data-k="${k}" aria-label="Right answer"${q.correct.includes(k) ? " checked" : ""}>`;
    return `<li class="qm-opt">${mark}${q.type === "truefalse" ? `<span class="qm-tf">${esc(o)}</span>` : `<input type="text" data-qm="opt" data-k="${k}" maxlength="400" value="${esc(o)}" placeholder="${q.type === "order" ? "Step " + (k + 1) : "Option " + "ABCDEFGH"[k]}" data-noenter>${q.options.length > 2 ? `<button type="button" class="x-btn" data-qm="rmopt" data-k="${k}" aria-label="Remove">${CLOSE}</button>` : ""}`}</li>`;
  };
  const body = q.type === "short"
    ? `<label class="f"><span class="lh">Answer</span><input type="text" data-qm="answer" maxlength="400" value="${esc(q.answer)}" placeholder="What a right answer says" data-noenter></label>`
    : `<p class="mini qm-hint">${q.type === "order" ? "List the steps in the right order. They're mixed up when you take the quiz." : q.type === "multiple" ? "Tick every right answer." : "Pick the right answer."}</p>
      <ul class="qm-opts">${q.options.map(opt).join("")}</ul>${q.type !== "truefalse" && q.options.length < 8 ? `<button type="button" class="link-btn" data-qm="addopt">+ Add ${q.type === "order" ? "Step" : "Option"}</button>` : ""}`;
  return `<li class="qm-q" data-i="${i}"><div class="qm-top"><b>Question ${i + 1}</b>${typeSel}<span class="spacer"></span>${QM.qs.length > 1 ? `<button type="button" class="x-btn" data-qm="rmq" aria-label="Delete question ${i + 1}">${CLOSE}</button>` : ""}</div>
    <textarea data-qm="stem" rows="2" maxlength="2000" placeholder="Type the question" aria-label="Question ${i + 1}">${esc(q.stem)}</textarea>
    ${body}
    <label class="f qm-why"><span class="lh">Explanation <span class="mini">(optional)</span></span><textarea data-qm="rationale" rows="2" maxlength="2000" placeholder="Why the answer is right">${esc(q.rationale || "")}</textarea></label></li>`;
}
function qmDraw(focus){
  const ol = $("#qmList"); if (!ol) return;
  ol.innerHTML = QM.qs.map(qmQuestionHtml).join("");
  if (focus) { const el = ol.querySelector(focus); if (el) el.focus(); }
}
// Checks the questions; returns them in saved form, or shows what's missing
function qmCollect(){
  const out = [];
  for (let i = 0; i < QM.qs.length; i++) {
    const q = QM.qs[i], stem = q.stem.trim(), n = `Question ${i + 1}`;
    const filled = q.type === "truefalse" ? q.options.map((o, k) => k) : q.options.map((o, k) => o.trim() ? k : -1).filter(k => k >= 0);
    if (!stem && (q.type === "truefalse" || !filled.length) && !q.answer.trim()) continue; // left blank: skipped
    const bad = msg => { toast(`${n}: ${msg}`); const li = $(`#qmList .qm-q[data-i="${i}"]`); if (li) li.scrollIntoView({block: "center"}); return null; };
    if (!stem) return bad("type the question");
    let options = [], correct = [], answer = "";
    if (q.type === "short") { answer = q.answer.trim(); if (!answer) return bad("type the answer"); }
    else {
      if (filled.length < 2) return bad(q.type === "order" ? "add at least 2 steps" : "add at least 2 options");
      options = filled.map(k => q.type === "truefalse" ? q.options[k] : q.options[k].trim());
      if (q.type === "order") {
        // Shown mixed up: options in a new order, correct lists them back in the right one
        let mix = options.map((o, k) => k);
        for (let t = 0; t < 8 && mix.every((v, k) => v === k); t++) mix = shuffle(mix.slice());
        options = mix.map(k => options[k]); correct = options.map((o, k) => k).sort((a, b) => mix[a] - mix[b]);
      } else {
        correct = q.correct.map(k => filled.indexOf(k)).filter(k => k >= 0);
        if (!correct.length) return bad(q.type === "multiple" ? "tick at least one right answer" : "pick the right answer");
        if (q.type !== "multiple") correct = correct.slice(0, 1);
      }
    }
    const old = q.old || {}, same = JSON.stringify(old.options || []) === JSON.stringify(options);
    out.push(Object.assign({}, old, {id: q.id, type: q.type, stem, options, correct: q.type === "multiple" ? correct.sort((a, b) => a - b) : correct, answer, rationale: (q.rationale || "").trim(), notes: same ? (old.notes || []) : []}));
  }
  if (!out.length) { toast("Write at least one question"); return null; }
  return out;
}
function quizMaker(ref){
  const f = ref ? qzFind(ref) : null; if (ref && !f) return;
  const holder = !f || isQuizHolder(f.d);
  QM = {ref: f ? ref : "", qs: f ? f.qz.questions.map(q => Object.assign(qmFromSaved(q), {old: q})) : [qmBlank("single")]};
  const course = f ? f.d.courseId : (ui.filter && ui.filter !== "all" && courseOf(ui.filter) ? ui.filter : "");
  openSheet(`<form class="sheet qm-sheet">${bandHead(f ? "Edit Quiz" : "Write Your Own Quiz", SH_IC.quiz, "var(--accent-band,var(--accent))", "", f ? esc(f.qz.title || "") : "")}
    <div class="sheet-body">
      <div class="two"><label class="f"><span class="lh">Quiz Name</span><input type="text" name="qmName" id="qmName" maxlength="120" value="${esc(f ? f.qz.title : "")}" placeholder="e.g. Cardiac Meds Practice"${f ? "" : " autofocus"}></label>
        ${holder ? `<label class="f"><span class="lh">Course</span><select name="qmCourse">${courseSelectHtml(course)}</select></label>` : `<p class="mini" style="margin:auto 0 8px">Saved with the deck <b>${esc(f.d.name)}</b>.</p>`}</div>
      <ol class="qm-list" id="qmList"></ol>
      <div class="qm-add"><button type="button" class="btn" id="qmAdd">+ Add Question</button></div>
    </div>
    <div class="sheet-foot"><span class="spacer"></span><button type="button" class="btn" data-act="close">Cancel</button><button type="button" class="btn primary" data-submit>${f ? "Save Changes" : "Save Quiz"}</button></div>
  </form>`, fd => {
    const qs = qmCollect(); if (!qs) return false;
    const name = String(fd.get("qmName") || "").trim().slice(0, 120), cid = holder ? String(fd.get("qmCourse") || "") : null;
    let d, qid;
    if (f) {
      d = clone(state.decks[f.d.id]); if (!d) return false;
      const qz = d.aiQuizzes.find(x => x.id === f.qz.id); if (!qz) return false;
      if (name && name.toLowerCase() !== String(qz.title || "").toLowerCase()) qz.title = uniqueQuizTitle(name);
      qz.questions = qs; qid = qz.id;
      if (holder && cid !== null) d.courseId = cid;
    } else {
      const title = uniqueQuizTitle(name || "My Quiz");
      d = normDeck({id: uid(), created: Date.now(), quizOnly: true, name: title, courseId: cid || ""});
      qid = uid();
      d.aiQuizzes = [{id: qid, title, style: "", created: Date.now(), sources: ["your own questions"], own: true, questions: qs, results: []}];
    }
    d.updated = Date.now();
    QM = null; dlgGuard = null;
    ui.tab = "flashcards"; rvSet("quizzes"); ui.fc = null; ui.deckId = null; ui.qzOpen = d.id + ":" + qid;
    saveDeck(d, f ? "Saved your changes to the quiz" : "Saved your quiz to Quizzes");
    window.scrollTo(0, 0);
    return true;
  });
  qmDraw();
  const start = JSON.stringify(QM.qs) + "|" + ($("#qmName") || {}).value;
  dlgGuard = () => !!QM && JSON.stringify(QM.qs) + "|" + ($("#qmName") || {}).value !== start;
  const ol = $("#qmList");
  const at = el => { const li = el.closest(".qm-q"); return li ? QM.qs[Number(li.dataset.i)] : null; };
  ol.addEventListener("input", e => {
    const t = e.target, q = at(t), k = Number(t.dataset.k); if (!q) return;
    if (t.dataset.qm === "stem") q.stem = t.value;
    else if (t.dataset.qm === "answer") q.answer = t.value;
    else if (t.dataset.qm === "rationale") q.rationale = t.value;
    else if (t.dataset.qm === "opt") q.options[k] = t.value;
  });
  ol.addEventListener("change", e => {
    const t = e.target, q = at(t), i = q ? QM.qs.indexOf(q) : -1; if (!q) return;
    if (t.dataset.qm === "pick") {
      const k = Number(t.dataset.k);
      q.correct = q.type === "multiple" ? (t.checked ? [...new Set(q.correct.concat(k))] : q.correct.filter(x => x !== k)) : [k];
    } else if (t.dataset.qm === "type") {
      const nt = t.value, was = q.type; q.type = nt;
      if (nt === "truefalse") { q.options = ["True", "False"]; q.correct = [0]; }
      else if (nt === "short") { if (!q.answer && was !== "truefalse") q.answer = (q.options[q.correct[0]] || "").trim(); q.options = []; q.correct = []; }
      else {
        if (was === "truefalse" || was === "short" || !q.options.length) { q.options = qmBlank(nt).options; q.correct = []; }
        if (nt === "order") q.correct = [];
        else if (nt === "single" && q.correct.length > 1) q.correct = q.correct.slice(0, 1);
      }
      qmDraw(`.qm-q[data-i="${i}"] [data-qm="type"]`);
    }
  });
  ol.addEventListener("click", e => {
    const b = e.target.closest("button[data-qm]"); if (!b) return;
    const q = at(b), i = QM.qs.indexOf(q), k = Number(b.dataset.k); if (!q) return;
    if (b.dataset.qm === "addopt") { q.options.push(""); qmDraw(`.qm-q[data-i="${i}"] [data-qm="opt"][data-k="${q.options.length - 1}"]`); }
    else if (b.dataset.qm === "rmopt") { q.options.splice(k, 1); q.correct = q.correct.filter(x => x !== k).map(x => x > k ? x - 1 : x); qmDraw(); }
    else if (b.dataset.qm === "rmq") { QM.qs.splice(i, 1); qmDraw(); }
  });
  $("#qmAdd").addEventListener("click", () => {
    const last = QM.qs[QM.qs.length - 1];
    QM.qs.push(qmBlank(last && last.type !== "truefalse" ? last.type : "single"));
    qmDraw(`.qm-q[data-i="${QM.qs.length - 1}"] [data-qm="stem"]`);
    const li = $(`#qmList .qm-q[data-i="${QM.qs.length - 1}"]`); if (li) li.scrollIntoView({block: "nearest"});
  });
}

// A quiz's questions: hide the answers to test yourself, and tap one to check it
hook("act", (act, el) => {
  if (act === "qz-hide") { ui.qzHide = !ui.qzHide; render(); return true; }
  if (act === "qz-reveal") { if (!ui.qzHide) return true; const q = el.closest(".qzd-q"); if (q) q.classList.toggle("qzd-shown"); return true; }
  return false;
});
// A deck cover's name is fitted here, not by rvFit: it has to stay inside its front card (whose card style may pad it) and clear of the
// course chip and card count above it. It slides down on its card while there's room, and is as large as it can be with the whole name
// showing: on three lines, or on more (up to six) when they fit on the card and let it be larger, down to 55% of its size (8.5px at least). Showing the whole name comes
// before keeping it large. Only a name too long even then is cut short with "…", at that smallest size, on as many lines as fit. Measured at rest with room to spare for the hover lift (the front card rises 4px). A title is
// fitted again only when its card's size, its chips or its text changed
// Every card is measured together: all the titles are changed, then all of them measured, a step at a time (each title's own steps
// are rvTitleFit's; it stops at each `yield`). One card after another, the browser laid the page out again for every try at every
// title, which took a Chromebook half a second with a term's decks
function rvTitlesFit(scope){
  const root = scope || document.getElementById("view"); if (!root) return;
  const cards = root.matches && root.matches(".rv-deck") ? [root] : root.querySelectorAll(".rv-deck"), todo = [];
  for (const card of cards) {
    const t = card.querySelector(".rv-f1 .rv-title"), face = card.querySelector(".rv-f1"); if (!t || !face) continue;
    const tops = [...card.querySelectorAll(".rv-chip, .rv-count")];
    const fr = face.getBoundingClientRect(); if (!fr.width || !fr.height) continue;   // not laid out right now: leave it as it is
    const key = `${Math.round(fr.width)}x${Math.round(fr.height)}|${tops.map(c => Math.round(c.getBoundingClientRect().width)).join(",")}|${t.textContent}`;
    if (t.dataset.fit !== key) todo.push({t, tops, fr, key, card});
  }
  let going = todo.map(rvTitleFit);
  while (going.length) going = going.filter(g => !g.next().done);
  todo.forEach(x => rvRule(x.card));
}
// Where a text's first baseline is, below the top of its first line, from its font's own measurements (kept for each font)
const fcBase = (cv => el => {
  const cs = getComputedStyle(el), lh = parseFloat(cs.lineHeight) || 0, f = `${cs.fontStyle} ${cs.fontWeight} 100px ${cs.fontFamily}`, px = parseFloat(cs.fontSize) || 16;
  if (!cv.by[f]) { cv.x = cv.x || document.createElement("canvas").getContext("2d"); cv.x.font = f; const m = cv.x.measureText("Hg"); cv.by[f] = {a: m.fontBoundingBoxAscent / 100, d: m.fontBoundingBoxDescent / 100}; }
  const {a, d} = cv.by[f]; return (lh - (a + d) * px) / 2 + a * px;
})({by: {}, x: null});
// An index-card cover is ruled to its name: the red line just above it, each line of it on a blue one (99-fc-fit.js does a study card,
// where the name moves to the lines instead)
function rvRule(card){
  const fan = card.querySelector(".rv-fan.cs-index"), face = fan && fan.querySelector(".rv-f1"), t = face && face.querySelector(".rv-title"); if (!t) return;
  const rl = parseFloat(getComputedStyle(t).lineHeight), top = t.getBoundingClientRect().top - face.getBoundingClientRect().top - face.clientTop;
  if (!(rl > 0)) return;
  fan.style.setProperty("--rl", rl.toFixed(2) + "px"); fan.style.setProperty("--r0", Math.max(2, top + fcBase(t) + 1 - rl).toFixed(2) + "px");
}
const RV_FITS = new Map();
try { document.fonts.addEventListener("loadingdone", () => RV_FITS.clear()); } catch (e) {}
// (changes, yield, measurements, yield, changes, and so on: keep to that order)
function* rvTitleFit({t, tops, fr, key}){
  t.dataset.fit = key;
  t.style.removeProperty("translate"); t.style.removeProperty("-webkit-line-clamp"); t.style.removeProperty("font-size");
  yield;
  const cs = getComputedStyle(t), max = parseFloat(cs.fontSize) || 15.7, min = Math.max(8.5, max * 0.55);
  const lines0 = parseInt(cs.webkitLineClamp, 10) || 3;
  // The same name on the same card, in the same lettering, fits the same way: a redraw puts back what was worked out for it
  const memoKey = [key, max, lines0, cs.fontFamily, cs.fontWeight, cs.letterSpacing].join("|"), kept = RV_FITS.get(memoKey);
  yield;
  if (kept) { ["font-size", "-webkit-line-clamp", "translate"].forEach((p, i) => { if (kept[i]) t.style.setProperty(p, kept[i]); }); return; }
  const keep = () => { if (RV_FITS.size > 400) RV_FITS.clear(); RV_FITS.set(memoKey, ["font-size", "-webkit-line-clamp", "translate"].map(p => t.style.getPropertyValue(p))); };
  const limit = r => { let l = fr.top + 4; tops.forEach(c => { const b = c.getBoundingClientRect(); if (b.width && b.right > r.left && b.left < r.right) l = Math.max(l, b.bottom + 8); }); return l; };
  // at this size and number of lines: does it sit clear of the chips and inside the card (sliding down if need be), and is it whole?
  const at = function*(size, lines){
    t.style.fontSize = size + "px"; t.style.setProperty("-webkit-line-clamp", String(lines)); t.style.removeProperty("translate");
    yield;
    const r = t.getBoundingClientRect(), l = limit(r), bottom = fr.bottom - 6, placed = r.height <= bottom - l + 0.5;
    const shift = placed ? Math.max(0, Math.ceil(l - r.top)) || Math.min(0, Math.floor(bottom - r.bottom)) : 0;
    const whole = placed && t.scrollHeight <= t.clientHeight + 1 && t.scrollWidth <= t.clientWidth + 1;
    yield;
    if (shift) t.style.translate = `0 ${shift}px`;
    return {placed, whole};
  };
  const best = yield* at(max, lines0);
  if (best.placed && best.whole) { t.style.removeProperty("font-size"); t.style.removeProperty("-webkit-line-clamp"); keep(); return; }   // fits as it is
  // the largest size that shows the whole name, on its usual lines or more while they fit on the card; only if even the smallest can't is it cut short there
  let fit = 0, fitLines = lines0;
  for (let lines = lines0; lines <= lines0 + 3; lines++) {
    const f = yield* at(min, lines); if (!f.placed || !f.whole) continue;
    let lo = min, hi = max;
    for (let i = 0; i < 7; i++) { const mid = (lo + hi) / 2, g = yield* at(mid, lines); if (g.placed && g.whole) lo = mid; else hi = mid; }
    if (lo > fit + 0.5) { fit = lo; fitLines = lines; }
  }
  if (fit) { yield* at(Math.floor(fit * 4) / 4, fitLines); keep(); return; }
  let lines = lines0 + 3; while (lines > 1 && !(yield* at(min, lines)).placed) lines--;
  keep();
}
// The review hero's exam link: when the line wraps at the "·" before it, the dot would hang at a line's end (or start one), so it hides
function rvExamDot(){
  document.querySelectorAll("#view .rv-t .rv-dot").forEach(dot => {
    dot.style.visibility = ""; const ex = dot.parentElement.querySelector(".rv-exam"), a = dot.getBoundingClientRect(), b = ex && ex.getClientRects()[0];
    if (!b || !a.width) return;
    const left = dot.parentElement.getBoundingClientRect().left + parseFloat(getComputedStyle(dot.parentElement).paddingLeft || 0);
    if (b.top > a.bottom - 4 || a.left - left < 3) dot.style.visibility = "hidden";
  });
}
// fitted in the redraw itself, before it's drawn on screen (a frame later, the names showed at full size for a moment), and checked once more after
hook("render", tab => { if (tab !== "flashcards") return; const fit = () => { rvTitlesFit(); rvExamDot(); }; fit(); requestAnimationFrame(fit); });
addEventListener("resize", () => { if (typeof ui !== "undefined" && ui.tab === "flashcards") requestAnimationFrame(() => { rvTitlesFit(); rvExamDot(); }); });
try { document.fonts && document.fonts.ready.then(() => { if (typeof ui !== "undefined" && ui.tab === "flashcards") { rvTitlesFit(); rvExamDot(); } }); } catch (e) {}
