// Flashcards: a deck per course with the student's own cards (Paste Cards after lectures), and review on the student's cadence
// (Start Review on the Flashcards page) with recall from the student's real memory (B-lib/study.js). Checks the schedule each rating
// gives (Classic steps on the free plan, Smart Review / FSRS with Pro), Anki intervals after an import, the review-day record that feeds
// streaks and the heatmap, the "Exam in N days" tag and the exam pull-in, and whether review time reaches Today's Plan.
"use strict";
const ST = require("./B-lib/study"), C = require("./B-lib/content");
const sleep = ms => new Promise(r => setTimeout(r, ms));
const WF = "flashcards";

async function ensureDecks(S, st){
  const have = await ST.decks(S);
  for (const c of S.p.courses) {
    const cid = S.courseId(c.code);
    if (have.some(d => d.courseId === cid && !d.archived && !d.quizOnly)) continue;
    // a student who makes cards with AI or with formulas gets those decks from that workflow; this one waits a week for them
    if ((S.p.workflows.includes("make-cards") || S.p.workflows.includes("math-notes")) && S.d < 7) continue;
    const id = await ST.newDeck(S, WF, `${c.code} cards`, cid);
    if (id) { st.decks[cid] = id; S.metric(WF, "decksMade", 1); }
    else S.finding(WF, "bug", 2, "New Deck made no deck", c.code);
  }
  (await ST.decks(S)).forEach(d => { if (d.courseId && !st.decks[d.courseId] && !d.quizOnly) st.decks[d.courseId] = d.id; });
}

module.exports = {
  id: WF,
  async init(S){ const st = S.store(WF); st.decks = {}; st.added = {}; st.week = {}; },
  async day(S){
    const st = S.store(WF), p = S.wfp(WF);
    if (!st.decks) { st.decks = {}; st.added = {}; st.week = {}; }
    await ensureDecks(S, st);
    // after a week of lectures, the week's terms go in (Paste Cards), one course a day at most
    const wk = Math.floor(S.d / 7);
    const course = S.p.courses.find(c => st.decks[S.courseId(c.code)] && (st.week[c.code] || -1) < wk && !(S.p.workflows.includes("make-cards") && c !== S.p.courses[0]));
    if (course && S.dow() <= 5 && !(S.p.workflows.includes("math-notes") && S.p.wfp && S.p.wfp["math-notes"] && S.p.wfp["math-notes"].latexCards)) {
      st.week[course.code] = wk;
      const b = C.bank(course.code, course.name), k = st.added[course.code] || 0, n = Math.min(b.length - k, 4 + Math.floor(S.R() * 3));
      if (n > 0) {
        const lines = b.slice(k, k + n).map(([f, x]) => `${f} - ${x}`);
        const r = await ST.pasteCards(S, WF, st.decks[S.courseId(course.code)], lines);
        st.added[course.code] = k + n; S.metric(WF, "cardsAdded", r.added);
        if (r.added !== n) S.finding(WF, "bug", 2, "Paste Cards added a different number of cards than pasted", `${course.code}: pasted ${n} lines, added ${r.added} (${r.msg})`);
      }
    }
    // review: daily students every open, others most opens
    if (!(p.daily || S.R() < 0.75)) return;
    const before = await ST.dueCounts(S);
    S.metric(WF, "dueBeforeByDay", `${S.d}:${before.due}`, "push");
    if (!before.due && !before.fresh) return;
    const plan0 = await S.app(A => { try { const P = window.__sbPlan(); return {th: P.th, done: P.doneToday}; } catch (e) { return null; } });
    // the student's Start Review: every course's due cards plus some new ones
    await ST.goFlashcards(S);
    const startBtn = await S.page.locator('#view [data-act="fc-review-start"]').count();
    if (startBtn) await S.click('#view [data-act="fc-review-start"]', WF, "Start Review"); else await S.act("fc-review-start", null, {course: "all"});
    await sleep(250);
    const anki = S.store("anki-import");
    const prevIvl = id => { const t = (anki.truth || []).find(x => x.appId === id); return t ? t.ivl : null; };
    const seedExtra = c => { const t = (anki.truth || []).find(x => x.appId === c.id); return t ? {ivl: t.ivl} : null; };
    const max = p.daily ? 80 : 40;
    let r = await ST.runStudy(S, WF, {max, prevIvl, seedExtra});
    // a daily reviewer clears the queue (Anki habit): a second Start Review if cards are still due
    let mid = await ST.dueCounts(S);
    if (p.daily && mid.due > 0 && r.n >= 55) {
      await ST.goFlashcards(S);
      await S.act("fc-review-start", null, {course: "all"}); await sleep(200);
      const r2 = await ST.runStudy(S, WF, {max: 60, prevIvl, seedExtra});
      ["n", "again", "hard", "good", "easy", "fellBack"].forEach(k => { r[k] += r2[k]; }); r.ivl = r.ivl.concat(r2.ivl);
      S.metric(WF, "secondSessions", 1);
      mid = await ST.dueCounts(S);
    }
    S.metric(WF, "reviews", r.n); S.metric(WF, "again", r.again); S.metric(WF, "recalled", r.n - r.again);
    S.metric(WF, "reviewDays", 1); S.metric(WF, "maxPerDay", r.n, "max");
    if (mid.due > 0) S.metric(WF, "daysLeftWithDue", 1);
    if (r.fellBack) S.finding(WF, "ux", 1, "the flip or rating button couldn't be tapped", `${r.fellBack} times`);
    // the intervals the app gave: the longest, and imported mature cards rated Good
    r.ivl.forEach(x => {
      S.metric(WF, "maxInterval", x.days, "max");
      if (x.prevIvl >= 60 && (x.rating === "good" || x.rating === "easy")) {
        S.metric(WF, "matureGoodChecked", 1);
        if (x.days < x.prevIvl) { S.metric(WF, "matureShortened", 1); const m = S.log.metrics[WF]; if (!m.matureShortSample || m.matureShortSample.length < 12) S.metric(WF, "matureShortSample", `${x.prevIvl}d ${x.rating}->${x.days}d`, "push"); }
      }
    });
    // what the review left in the planner's records
    const rec = await S.app(A => { const s = A.state.settings || {}; let hm = null; try { const v = window.SBHEAT.data(""); const t = window.__sbHaptic.today(); hm = v[t] || null; } catch (e) {} return {fcDays: s.fcDays, hm}; });
    const today = S.iso();
    const fcd = rec.fcDays;
    const counted = Array.isArray(fcd) ? (fcd.includes(today) ? 1 : 0) : fcd && typeof fcd === "object" ? Number(fcd[today]) || 0 : 0;
    S.metric(WF, "fcDaysShape", Array.isArray(fcd) ? "array" : typeof fcd, "set");
    if (r.n >= 5 && counted < r.n) S.finding(WF, "bug", 2, "the day's review count is lost: settings.fcDays ends as a list of days, so Insights and the heatmap see 1 card", `after ${r.n} ratings today fcDays = ${JSON.stringify(fcd).slice(0, 120)}; heatmap today = ${JSON.stringify(rec.hm)}`);
    st.revByDay = st.revByDay || {}; st.revByDay[today] = (st.revByDay[today] || 0) + r.n;
    const back = Object.keys(st.revByDay).filter(d => d < today).sort().slice(-3);
    if (back.length) { const hm = await S.app((A, ds) => { const v = window.SBHEAT.data(""); return ds.map(d => (v[d] || {}).cards || 0); }, back);
      back.forEach((d, i) => { if (st.revByDay[d] >= 10 && hm[i] < st.revByDay[d] * 0.6) { S.metric(WF, "heatmapPastUndercount", 1); S.finding(WF, "bug", 2, "past days lose their reviews on the Study Heatmap", `${d}: ${st.revByDay[d]} cards reviewed that day, the heatmap now shows ${hm[i]} (it counts cards whose LAST review was that day, and fcDays keeps no counts)`); } }); }
    if (rec.hm) { S.metric(WF, "heatmapCardsToday", rec.hm.cards, "push"); if (rec.hm.cards < r.n * 0.8) S.metric(WF, "heatmapUndercount", 1); }
    const plan1 = await S.app(A => { try { const P = window.__sbPlan(); return {th: P.th, done: P.doneToday}; } catch (e) { return null; } });
    if (plan0 && plan1 && r.n >= 20 && plan1.done === plan0.done) S.finding(WF, "integration", 2, "review time doesn't count as study time in Today's Plan", `${r.n} cards (~${Math.round(r.n * 8 / 60)} min) reviewed; Today's Plan 'done today' stayed ${plan1.done}h and hours left stayed ${plan1.th}h (only Focus minutes count)`);
    // exams: the deck's "Exam in N days" tag and the pull-in of the week before
    const ex = await S.app(A => { const m = window.SBEXAM && SBEXAM.current(); if (!m) return null; const ds = Object.values(A.state.decks).filter(d => d.courseId === m.exam.courseId && !d.archived); return {title: m.exam.title, courseId: m.exam.courseId, days: m.days, tags: ds.map(d => SBEXAM.deckTag(d).replace(/<[^>]+>/g, ""))}; });
    if (ex) { S.metric(WF, "examModeDays", 1); if (ex.tags.length && !ex.tags.some(Boolean)) S.finding(WF, "bug", 2, "an exam's deck has no Exam tag in Exam Mode", JSON.stringify(ex)); if (ex.tags.some(Boolean)) S.metric(WF, "examTagSeen", 1); }
    S.journal(WF, `Reviewed ${r.n} cards (${r.again} again), ${mid.due} still due after.${ex ? ` ${ex.title} in ${ex.days} days.` : ""}`);
  },
  summary(S){
    const m = S.log.metrics[WF] || {};
    return {retention: m.reviews ? Math.round(100 * (m.recalled || 0) / m.reviews) + "%" : "", reviewsPerReviewDay: m.reviewDays ? Math.round(m.reviews / m.reviewDays) : 0};
  },
};
