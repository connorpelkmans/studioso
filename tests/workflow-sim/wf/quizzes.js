// Practice quizzes before every exam: a Practice Quiz from the course's deck (AI writes it when AI is set up), taken with recall
// from the student's memory, and a Quick Check on the shakiest Prep Plan topic. Checks that results feed the exam's readiness.
"use strict";
const ST = require("./B-lib/study");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WF = "quizzes";
const pctOf = (S, id) => S.app((A, id) => { try { return window.SBPREP.pct(A.state.tasks[id]); } catch (e) { return null; } }, id);

// answer whatever quiz is on screen (deck quiz "quiz" or AI quiz "aiquiz"); returns {n, right}
async function takeQuiz(S){
  let n = 0, right = 0;
  for (let g = 0; g < 60; g++) {
    const q = await S.app(A => { const f = A.ui.fc; if (!f || !(f.mode === "quiz" || f.mode === "aiquiz")) return null; const q = f.qs[f.i]; if (!q) return {end: true}; const a = f.ans[f.i];
      return {mode: f.mode, i: f.i, answered: !!a, type: q.type, cardId: q.cardId || "", options: q.options || null, answer: q.answer, truth: q.truth, correct: q.correct || null}; });
    if (!q || q.end) break;
    if (q.answered) { await S.act(q.mode === "aiquiz" ? "ai-next" : "fc-next"); await sleep(80); continue; }
    const r = ST.expose(S, q.cardId || ("q" + q.i + S.d), "quiz", {mc: !!q.options});
    n++; if (r.ok) right++;
    if (q.mode === "quiz") {
      if (q.type === "mc") { const opts = q.options || []; const pick = r.ok ? q.answer : opts.find(o => o !== q.answer) || q.answer; await S.page.click(`#view .opt[data-val="${String(pick).replace(/"/g, '\\"')}"]`).catch(() => S.act("fc-answer", null, {val: pick})); }
      else if (q.type === "tf") await S.act("fc-answer", null, {val: String(r.ok ? q.truth : !q.truth)});
      else { await S.page.fill("#qWritten", r.ok ? String(q.answer) : "not sure").catch(() => {}); await S.page.press("#qWritten", "Enter").catch(() => {}); await sleep(300); }
    } else {
      const c = (q.correct || [0])[0] || 0, k = r.ok ? c : (c + 1) % Math.max(2, (q.options || []).length);
      if (q.type === "short") { await S.page.fill("#aiWritten", r.ok ? String(q.answer || "") : "not sure").catch(() => {}); await S.page.press("#aiWritten", "Enter").catch(() => {}); await sleep(300); }
      else if (q.type === "multiple" || q.type === "order") { await S.act("ai-submit"); }
      else await S.page.click(`#view [data-act="ai-pick"][data-i="${k}"]`).catch(() => S.act("ai-pick", null, {i: String(k)}));
    }
    await sleep(80);
  }
  const f = await S.app(A => A.ui.fc ? A.ui.fc.mode : null);
  if (f) { await S.act("fc-exit"); await sleep(200); await S.clear("quiz exit"); }
  return {n, right};
}

const C = require("./B-lib/content");
function quizAi(S){
  return (prompt, body) => {
    const sc = body && body.generationConfig && body.generationConfig.responseSchema;
    if (!sc || !sc.properties || !sc.properties.questions) return null;
    const pairs = []; S.p.courses.forEach(c => C.bank(c.code, c.name).forEach(x => { if (prompt.includes(x[0])) pairs.push(x); }));
    if (pairs.length < 4) return null;
    const qs = pairs.slice(0, 10).map(([f, b], i) => { const wrong = pairs.filter(x => x[0] !== f).slice(i % 3, i % 3 + 3).map(x => x[1]); const opts = [b].concat(wrong); const k = i % opts.length; [opts[0], opts[k]] = [opts[k], opts[0]];
      return {type: "single", stem: `Which is right for: ${f}?`, options: opts, correct: [k], rationale: `${f}: ${b}.`, topic: f, source: ""}; });
    const out = {title: "Practice Quiz", questions: qs};
    if (sc.properties.cards) out.cards = []; if (sc.properties.cases) out.cases = [];
    return out;
  };
}
module.exports = {
  id: WF,
  async day(S){
    const st = S.store(WF), p = S.wfp(WF); st.done = st.done || {};
    if (!st.reg) { st.reg = true; S.ai.on(/quiz|question/i, quizAi(S)); }
    const today = S.iso();
    const exams = await S.app(A => Object.values(A.state.tasks).filter(t => (t.type === "Exam") && t.status !== "done" && !t.prepFor && t.due > window.__sbHaptic.today()).map(t => ({id: t.id, title: t.title, due: t.due, courseId: t.courseId, plan: !!(t.prep && (t.prep.topics || []).length)})));
    for (const ex of exams) {
      const days = Math.round((Date.parse(ex.due) - Date.parse(today)) / 864e5);
      const k = ex.id, n = st.done[k] || 0;
      if (days > 5 || days < 1 || n >= (p.perExam || 2)) continue;
      if (n === 1 && days > 2) continue;   // the second one the last two days
      st.done[k] = n + 1;
      const deck = (await ST.decks(S)).filter(d => d.courseId === ex.courseId && !d.quizOnly && d.n - d.drafts >= 4).sort((a, b) => b.n - a.n)[0];
      const pct0 = await pctOf(S, ex.id);
      if (n === 0 && deck) {
        // Practice Quiz from the deck
        await ST.openDeck(S, deck.id);
        await S.act("fc-quiz", deck.id); await sleep(300);
        const ai = await S.page.locator("#mqGo").count();
        if (!ai) { S.finding(WF, "bug", 2, "Practice Quiz didn't open", deck.name); await S.clear("q"); continue; }
        await S.page.click("#mqGo").catch(() => {}); await sleep(600);
        // with AI: a review sheet to save first
        if (await S.page.waitForSelector("dialog[open] #arSave", {timeout: 15000}).then(() => true, () => false)) {
          S.metric(WF, "aiQuizzes", 1);
          await S.page.click("dialog[open] #arSave").catch(() => {}); await sleep(500); await S.clear("ar");
          const qz = await S.app((A, id) => { const d = A.state.decks[id]; const q = (d.aiQuizzes || []).slice(-1)[0]; return q ? {id: q.id, n: q.questions.length} : null; }, deck.id);
          if (qz) { await S.act("ai-quiz-start", qz.id, {deck: deck.id}); await sleep(300); }
        }
        const r = await takeQuiz(S);
        const pct1 = await pctOf(S, ex.id);
        const linked = await S.app((A, a) => { const e = A.state.tasks[a.ex]; return !!(e && e.prep && (e.prep.topics || []).some(t => (t.links || []).some(l => l.k === "quiz" && l.deckId === a.d))); }, {ex: ex.id, d: deck.id});
        S.metric(WF, "quizzesTaken", 1); S.metric(WF, "questions", r.n); S.metric(WF, "right", r.right);
        if (ex.plan) { S.metric(WF, "readinessMoves", `${ex.title}: ${pct0}->${pct1} (${r.right}/${r.n}, quiz linked to a topic: ${linked})`, "push");
          if (pct0 === pct1 && r.n >= 5 && !linked) S.finding(WF, "integration", 2, "a Practice Quiz taken before the exam doesn't count toward the exam's readiness", `${ex.title}: ${r.right}/${r.n} right on ${deck.name}; readiness stayed ${pct1}%. A quiz counts only when a Prep Plan topic links it (97-examprep.js readyFor), and a quiz made after the plan is never linked; deck Practice Quizzes without AI (d.quizzes) are never read`); }
        S.journal(WF, `Practice quiz on ${deck.name} ${days} days before ${ex.title}: ${r.right}/${r.n}. Readiness ${pct0} -> ${pct1}.`);
      } else if (ex.plan) {
        // Quick Check on the weakest topic (opened as the Prep Plan's button does)
        const tp = await S.app((A, id) => { const e = A.state.tasks[id]; const ts = (e.prep.topics || []).slice().sort((a, b) => (a.conf === "weak" ? 0 : a.conf === "ok" ? 1 : 2) - (b.conf === "weak" ? 0 : b.conf === "ok" ? 1 : 2)); return ts[0] ? {id: ts[0].id, name: ts[0].name} : null; }, ex.id);
        if (!tp) continue;
        await S.app((A, a) => window.SBQUICK && SBQUICK.open(a.ex, a.t), {ex: ex.id, t: tp.id}); await sleep(800);
        const ds = await S.dialogs();
        if (ds.some(x => x.pro || /Pro/.test(x.text) && /Unlock|Upgrade/.test(x.text))) { S.metric(WF, "quickCheckWalled", 1); S.journal(WF, `Quick Check on ${tp.name}: behind Pro (${ds[0].text.slice(0, 80)})`); await S.clear("qc"); continue; }
        let n2 = 0, right2 = 0;
        for (let g = 0; g < 12; g++) {
          await S.page.waitForSelector("#qcBody .qc-q, #qcBody .tb-sec, #qcBody .qc-done, #qcFoot [data-qc]", {timeout: 12000}).catch(() => {});
          const opt = await S.page.locator('#qcBody [data-qc="opt"]:not([disabled])').count();
          const inp = await S.page.locator("#qcIn").count();
          if (!opt && !inp) { const nx = await S.page.locator('#qcFoot [data-qc="next"]').count(); if (nx) { await S.page.click('#qcFoot [data-qc="next"]').catch(() => {}); await sleep(300); continue; } break; }
          const r = ST.expose(S, "qc" + tp.id + n2, "quiz", {mc: !!opt}); n2++; if (r.ok) right2++;
          if (opt) await S.page.locator('#qcBody [data-qc="opt"]').nth(r.ok ? 0 : 1).click().catch(() => {});
          else { await S.page.fill("#qcIn", r.ok ? "Sample answer" : "no idea").catch(() => {}); await S.page.click('#qcBody [data-qc="check"]').catch(() => {}); }
          await sleep(400);
          await S.page.click('#qcFoot [data-qc="next"]').catch(() => {}); await sleep(300);
        }
        const txt = await S.page.evaluate(() => (document.querySelector("#qcBody") || {innerText: ""}).innerText.replace(/\s+/g, " ").slice(0, 200));
        await S.clear("qc");
        const pct1 = await pctOf(S, ex.id);
        S.metric(WF, "quickChecks", 1); S.metric(WF, "readinessMoves", `${ex.title} QC ${tp.name}: ${pct0}->${pct1}`, "push");
        S.journal(WF, `Quick Check on ${tp.name} for ${ex.title}: ${n2} questions. Readiness ${pct0} -> ${pct1}. ${txt.slice(0, 100)}`);
      }
    }
  },
  summary(S){ const m = S.log.metrics[WF] || {}; return {quizScore: m.questions ? Math.round(100 * (m.right || 0) / m.questions) + "%" : ""}; },
};
