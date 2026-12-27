// Make Cards (AI) from the student's own notes: after lectures, a few times a week, the week's notes go into Make Cards (Paste),
// for the course and its next exam; the AI (the harness's fake Gemini, answered here with cards from the notes) writes the cards,
// which come in as drafts to approve. Checks: the deck and course they land in, the source they keep, drafts left unapproved,
// the exam topic links (readiness), and what the free plan does after Aisha's trial.
"use strict";
const ST = require("./B-lib/study"), C = require("./B-lib/content");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WF = "make-cards";

function handler(S){
  return (prompt, body) => {
    const sc = body && body.generationConfig && body.generationConfig.responseSchema;
    if (!sc || !sc.properties || !sc.properties.cards) return null;
    if (sc.properties.questions && /A quiz on these flashcards/i.test(prompt)) return null;
    // the pairs of the student's bank that are in the material sent
    const out = [];
    S.p.courses.forEach(c => C.bank(c.code, c.name).forEach(([f, b]) => { if (prompt.includes(f)) out.push({front: `${/\?$/.test(f) ? f : "What is " + f.replace(/^./, x => x.toLowerCase()) + "?"}`, back: b, source: "Lecture notes", hint: "Think about where it came up in lecture."}); }));
    S.store(WF).lastAi = {n: out.length, len: prompt.length};
    const o = {deckTitle: "Lecture cards", cards: out}; if (sc.properties.questions) { o.questions = []; S.store(WF).combined = (S.store(WF).combined || 0) + 1; } return o;
  };
}

module.exports = {
  id: WF,
  async init(S){ S.ai.on(/flashcard|cards/i, handler(S)); },
  async day(S){
    const st = S.store(WF), p = S.wfp(WF);
    if (!st.reg) { st.reg = true; if (S.d > 0) S.ai.on(/flashcard|cards/i, handler(S)); }
    st.wk = st.wk || {};
    if (S.dow() > 5 || S.R() > (p.perWeek || 3) / 5) return;
    // the course whose lecture was today (or the next in turn)
    const course = S.p.courses[(st.turn = (st.turn || 0) + 1) % S.p.courses.length];
    const cid = S.courseId(course.code), week = Math.floor(S.d / 7) + 1;
    const k = course.code + ":" + week; if (st.wk[k]) return; st.wk[k] = 1;
    const text = C.noteText(course.code, course.name, week);
    const before = await ST.decks(S);
    const proSheet0 = (await S.dialogs()).length;
    // Flashcards > Make Cards (the deck page's or the empty page's AI button)
    await ST.goFlashcards(S);
    await S.act("fc-ai"); await sleep(500);
    const ds = await S.dialogs();
    if (ds.some(x => x.pro || x.aiPro)) { S.finding(WF, "usefulness", 2, "Make Cards hits a Pro wall on the free plan with the student's own key", ds.map(x => x.head).join(" | ")); S.metric(WF, "proWalls", 1); await S.clear("pro wall"); return; }
    if (!(await S.page.locator("dialog[open] .mk-sheet, dialog[open] #aiGo").count())) { S.finding(WF, "bug", 2, "Make Cards didn't open", JSON.stringify(ds).slice(0, 200)); await S.clear("mk"); return; }
    try {
      await S.page.selectOption("#aiCourse", cid).catch(() => {});
      await sleep(150);
      const dest = (await S.page.textContent(".mk-dest").catch(() => "")).replace(/\s+/g, " ");
      const forEx = (await S.page.textContent(".mk-ex").catch(() => "")).replace(/\s+/g, " ").slice(0, 120);
      await S.page.click('[data-mk-tab="paste"]').catch(() => {});
      await S.page.fill("#aiPaste", text);
      await sleep(200);
      await S.page.click("#aiGo");
      const done = await S.page.waitForSelector(".ai-live-bar.done", {timeout: 20000}).then(() => true, () => false);
      const bar = (await S.page.textContent(".ai-live-bar").catch(() => "")).replace(/\s+/g, " ").slice(0, 160);
      const dlgs = await S.dialogs();
      if (!done) { S.finding(WF, "bug", 2, "Make Cards never finished", `${bar} | ${dlgs.map(x => x.head + ": " + x.text.slice(0, 100)).join(" | ")}`); await S.clear("mk"); return; }
      // approve: most of the time all at once; the rest stay drafts (she forgets)
      const approve = S.R() < 0.75;
      if (approve) { const ok = await S.page.click('.ai-live-bar [data-act="mk-approve"]', {timeout: 2000}).then(() => true, () => false); if (!ok) S.finding(WF, "ux", 1, "Approve All wasn't on the finished bar", bar); await sleep(300); }
      await S.page.click(".ai-live-bar [data-live-ok]").catch(() => {});
      await S.clear("mk done");
      const after = await S.app((A, ids) => Object.values(A.state.decks).filter(d => !ids.includes(d.id) || true).map(d => ({id: d.id, name: d.name, courseId: d.courseId, n: d.cards.length, from: d.from || d.src || d.source || null, keys: Object.keys(d).join(","), fresh: d.cards.filter(c => c.ai).slice(-12).map(c => ({front: c.front, draft: !!c.draft, src: c.src || "", ck: Object.keys(c).join(",")}))})), before.map(d => d.id));
      const grew = after.filter(d => d.n > ((before.find(b => b.id === d.id) || {}).n || 0));
      const added = grew.reduce((s, d) => s + d.n - ((before.find(b => b.id === d.id) || {}).n || 0), 0);
      S.metric(WF, "runs", 1); S.metric(WF, "cardsMade", added);
      if (!added) { S.finding(WF, "bug", 2, "Make Cards added no cards", `${course.code} week ${week}: AI sent ${JSON.stringify(st.lastAi)}; bar: ${bar}`); return; }
      const wrong = grew.filter(d => d.courseId !== cid);
      if (wrong.length) S.finding(WF, "bug", 2, "AI cards landed in another course's deck", `${course.code}: ${wrong.map(d => d.name + " (" + d.courseId + ")").join(", ")}`);
      const g = grew[0];
      if (!st.srcChecked) { st.srcChecked = true; S.metric(WF, "cardFields", g.fresh[0] ? g.fresh[0].ck : "", "set"); S.metric(WF, "deckFields", g.keys, "set"); }
      if (g.fresh.length && g.fresh.every(c => !c.src || c.src === "Lecture notes")) S.metric(WF, "noSourceLink", 1);
      if (!approve) S.metric(WF, "leftDrafts", 1);
      // the exam topics: do the new cards count toward the next exam's readiness?
      const ex = await S.app((A, cid) => { const id = window.SBPREP && SBPREP.examFor(cid, window.__sbHaptic.today()); const e = id && A.state.tasks[id]; if (!e || !e.prep) return null; const ids = new Set(); (e.prep.topics || []).forEach(t => (t.links || []).forEach(l => (l.cardIds || []).forEach(x => ids.add(x)))); return {title: e.title, topics: (e.prep.topics || []).length, linkedCards: ids.size}; }, cid);
      if (ex) S.metric(WF, "examLinkedCards", `${ex.title}: ${ex.linkedCards}`, "push");
      S.journal(WF, `Made ${added} cards from my ${course.code} week ${week} notes into ${g.name}${approve ? " and approved them" : " (left as drafts)"}. ${dest}${forEx ? " | " + forEx : ""}`);
    } catch (e) { S.fail(WF, "make cards", e); await S.clear("mk fail"); }
  },
  async end(S){
    const d = await S.app(A => Object.values(A.state.decks).map(d => ({name: d.name, drafts: d.cards.filter(c => c.draft).length, n: d.cards.length})));
    const drafts = d.reduce((s, x) => s + x.drafts, 0);
    S.metric(WF, "draftsAtEnd", drafts, "set");
    if (drafts >= 10) S.finding(WF, "usefulness", 2, "AI cards left as drafts never come up in review", `${drafts} draft cards at the end of term (${d.filter(x => x.drafts).map(x => x.name + ": " + x.drafts).join(", ")}); drafts are out of Start Review and the due count`);
  },
};
