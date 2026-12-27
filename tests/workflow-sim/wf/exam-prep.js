// Exam Prep: a Prep Plan for each exam (Plan It for Me: topics, Shaky/OK/Strong, linked decks and notes), then following its
// sessions day by day (a flashcards session studies its deck), Exam Mode in the last 3 days, a moved exam (Ryan's history midterm),
// away days, and whether prep pushes aside homework due the same day.
"use strict";
const ST = require("./B-lib/study"), C = require("./B-lib/content");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WF = "exam-prep";
const LEAD = {ryan: 12, jamal: 10, aisha: 14, amara: 21, ben: 10};

async function makePlan(S, st, ex){
  await S.act("exam-plan", ex.id); await sleep(500);
  if (await S.page.locator('#ppBody [data-pp="pick-auto"]').count()) { await S.page.click('#ppBody [data-pp="pick-auto"]'); await sleep(350); }
  if (!(await S.page.locator("#ppCreate").count())) { S.finding(WF, "bug", 2, "Plan My Prep didn't open the planner", ex.title); await S.clear("plan"); return false; }
  let topics = await S.page.evaluate(() => [...document.querySelectorAll(".pp-topic")].map(li => ({id: (li.querySelector("[data-pn]") || {dataset: {}}).dataset.pn, n: (li.querySelector("[data-pn]") || {}).value || "", mat: ((li.querySelector(".pp-mat-s") || {}).innerText || "").replace(/\s+/g, " ")})));
  S.metric(WF, "suggestedTopics", topics.length, "push");
  // the student's own topics from the syllabus when the suggestions are thin
  if (topics.length < 3) {
    const c = S.p.courses.find(x => S.courseId(x.code) === ex.courseId) || {};
    const own = C.topics(c.code, c.name).join("\n");
    await S.page.fill("#ppAdd", own).catch(() => {}); await S.page.click("[data-pp=add]").catch(() => {}); await sleep(200);
    topics = await S.page.evaluate(() => [...document.querySelectorAll(".pp-topic")].map(li => ({id: (li.querySelector("[data-pn]") || {dataset: {}}).dataset.pn, n: (li.querySelector("[data-pn]") || {}).value || "", mat: ((li.querySelector(".pp-mat-s") || {}).innerText || "").replace(/\s+/g, " ")})));
    S.metric(WF, "typedTopics", 1);
  }
  for (const t of topics) { const v = S.R() < 0.35 ? "weak" : S.R() < 0.6 ? "ok" : "strong"; await S.page.click(`[data-pp=conf][data-id="${t.id}"][data-v=${v}]`).catch(() => {}); }
  const linked = topics.filter(t => /Deck|Note|Quiz|File/.test(t.mat)).length;
  const sum = (await S.page.textContent(".pp-sum").catch(() => "")).replace(/\s+/g, " ").slice(0, 120);
  await S.page.click("#ppCreate").catch(e => S.fail(WF, "create plan", e)); await sleep(600);
  await S.clear("plan made");
  const ss = await S.app((A, id) => window.SBPREP.sessions(id).map(t => ({id: t.id, due: t.due, kind: t.kind, hours: t.hours, matKind: t.matKind || "", matId: t.matId || "", title: t.title})), ex.id);
  st.plans[ex.id] = {made: S.d, n: ss.length, examDue: ex.due};
  S.metric(WF, "plans", 1); S.metric(WF, "sessionsPlanned", ss.length); S.metric(WF, "topicsLinked", `${ex.title}: ${linked}/${topics.length}`, "push");
  const decksHere = (await ST.decks(S)).filter(d => d.courseId === ex.courseId && !d.quizOnly && d.n);
  if (decksHere.length && !ss.some(s => s.matKind === "deck")) S.finding(WF, "integration", 2, "a Prep Plan has no flashcard session though the course has decks", `${ex.title}: decks ${decksHere.map(d => d.name + " (" + d.n + ")").join(", ")}; topics ${topics.map(t => t.n).join(", ")}`);
  // sessions on days the student is away (regattas) or before today
  const away = new Set((S.p.away || []).map(d => S.iso(d)));
  const onAway = ss.filter(s => away.has(s.due));
  if (onAway.length) S.finding(WF, "integration", 1, "Prep sessions land on away days", `${ex.title}: ${onAway.length} of ${ss.length} sessions on regatta days (${[...new Set(onAway.map(s => s.due))].join(", ")})`);
  S.journal(WF, `Made a Prep Plan for ${ex.title} (${ex.due}): ${topics.length} topics (${linked} with linked material), ${ss.length} sessions. ${sum}`);
  return true;
}

module.exports = {
  id: WF,
  async day(S){
    const st = S.store(WF); st.plans = st.plans || {};
    const today = S.iso(), lead = LEAD[S.p.id] || 12;
    const exams = await S.app(A => Object.values(A.state.tasks).filter(t => t.type === "Exam" && t.status !== "done" && !t.prepFor).map(t => ({id: t.id, title: t.title, due: t.due, courseId: t.courseId, prep: !!(t.prep && (t.prep.topics || []).length), examDue: t.prep ? t.prep.examDue : ""})));
    // a moved exam (the core edits the date before this runs): what happened to its plan
    for (const ex of exams) {
      const pl = st.plans[ex.id];
      if (pl && pl.examDue !== ex.due) {
        const toast = await S.toast();
        const ss = await S.app((A, id) => window.SBPREP.sessions(id).map(t => ({due: t.due, status: t.status})), ex.id);
        S.metric(WF, "movedExams", 1);
        S.journal(WF, `${ex.title} moved from ${pl.examDue} to ${ex.due}. Toast: "${toast}". ${ss.filter(s => s.status !== "done").length} sessions left, last ${ss.map(s => s.due).sort().pop()}.`);
        if (!/Re-plan/i.test(toast)) S.finding(WF, "ux", 2, "the moved exam's re-plan offer was gone by the time the student looked", `${ex.title} moved ${pl.examDue} -> ${ex.due}; the offer is a 600 ms-delayed toast only (97-examprep.js:1933), toast now: "${toast}"`);
        else { await S.page.click("#toastExtra, #toast button.toast-act, #toast [data-toast-act]").catch(() => {}); }
        pl.examDue = ex.due;
      }
    }
    // a plan for each exam coming up within the student's lead time
    for (const ex of exams.filter(e => !st.plans[e.id] && !e.prep && e.due > today && e.due <= S.iso(S.d + lead))) {
      try { await makePlan(S, st, ex); } catch (e) { S.fail(WF, "plan", e); await S.clear("plan fail"); }
    }
    // today's sessions: do them (a flashcards session studies its deck), most of the time
    const todays = await S.app(A => { const t0 = window.__sbHaptic.today(); return Object.values(A.state.tasks).filter(t => t.prepFor && t.type === "Study" && t.status !== "done" && t.due <= t0).map(t => ({id: t.id, due: t.due, kind: t.kind, matKind: t.matKind || "", matId: t.matId || "", hours: t.hours, title: t.title})); });
    for (const s of todays) {
      if (s.due < today) { S.metric(WF, "sessionsOverdueSeen", 1); continue; }
      if (S.R() > S.p.prof.diligence) { S.metric(WF, "sessionsSkipped", 1); continue; }
      if (s.matKind === "deck" && s.matId) {
        await S.act("fc-study", s.matId); await sleep(200);
        const r = await ST.runStudy(S, WF, {max: 25});
        S.metric(WF, "prepCardsStudied", r.n);
      }
      const before = await S.app((A, id) => A.state.tasks[id] && A.state.tasks[id].status, s.id);
      if (before !== "done") { await S.act("toggle", s.id); await sleep(200); await S.clear("prep tick"); }
      S.metric(WF, "sessionsDone", 1);
    }
    // the plan on a prep day: homework due today or tomorrow must not be pushed out by prep sessions
    const P = await S.app(A => { try { const P = window.__sbPlan(); const t = A.state.tasks; return {ranked: P.ranked.map(x => ({id: x.id, prep: !!(t[x.id] || {}).prepFor, due: x.due, alloc: x.alloc, title: x.title})), later: P.later.map(id => ({id, prep: !!(t[id] || {}).prepFor, due: (t[id] || {}).due, title: (t[id] || {}).title, type: (t[id] || {}).type})), th: P.th}; } catch (e) { return null; } });
    if (P) {
      const soon = S.iso(S.d + 1);
      const bumped = P.later.filter(x => !x.prep && x.due && x.due <= soon && x.type !== "Exam");
      const prepIn = P.ranked.filter(x => x.prep && x.alloc > 0);
      if (bumped.length && prepIn.length) S.finding(WF, "integration", 2, "prep sessions take today's time while homework due by tomorrow is left for later", `${S.iso()}: planned prep ${prepIn.map(x => x.title).join("; ").slice(0, 160)}; left out: ${bumped.map(x => x.title + " (" + x.due + ")").join("; ")}`);
      if (prepIn.length) S.metric(WF, "prepDays", 1);
    }
    // Exam Mode in the last 3 days
    const m = await S.app(A => { const m = window.SBEXAM && SBEXAM.current(); return m ? {id: m.exam.id, title: m.exam.title, days: m.days, card: !!document.querySelector(".exm-card")} : null; });
    const near = exams.filter(e => e.due >= today && e.due <= S.iso(S.d + 3));
    if (near.length) {
      S.metric(WF, "examModeDaysExpected", 1);
      if (m) S.metric(WF, "examModeOn", 1); else S.finding(WF, "bug", 2, "Exam Mode isn't on with an exam in 3 days", near.map(e => e.title + " " + e.due).join(", "));
    }
    // readiness the day before an exam
    for (const ex of exams.filter(e => e.due === S.iso(S.d + 1) && st.plans[e.id])) {
      const pct = await S.app((A, id) => { try { return window.SBPREP.pct(A.state.tasks[id]); } catch (e) { return null; } }, ex.id);
      S.metric(WF, "readinessDayBefore", `${ex.title}: ${pct}`, "push");
    }
  },
  summary(S){ const m = S.log.metrics[WF] || {}; return {sessionsDone: `${m.sessionsDone || 0}/${m.sessionsPlanned || 0}`}; },
};
