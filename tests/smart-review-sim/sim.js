// A simulated term of Smart Review: realistic students, their courses, lectures that turn into cards, midterms and finals, study
// habits and rating habits, run day by day through the app's real scheduling code (app.js), against what each student truly
// remembers (truth.js). Run: node tests/smart-review-sim/run.js
"use strict";
const {load} = require("./app");
const {model} = require("./truth");

function rng(seed){ let a = 0; for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const START = "2027-01-11";              // a Monday
// Four courses: lecture days (0 = Monday), cards per lecture, how hard its cards are (true difficulty offset), midterm and final day
const COURSES = [
  {id: "bio", name: "BIO 201", days: [0, 2], cards: 14, hard: 0.5, mid: 45, fin: 108},
  {id: "chem", name: "CHEM 110", days: [1, 3], cards: 10, hard: 1.5, mid: 44, fin: 110},
  {id: "psy", name: "PSYC 100", days: [0, 2], cards: 8, hard: -0.5, mid: 47, fin: 111},
  {id: "his", name: "HIST 150", days: [3], cards: 12, hard: 0, mid: 46, fin: 109}
];
const TEACH_DAYS = 101;                  // lectures run to the end of week 15
const END = 112;

/* Students. min: minutes a study day; sessions: Start Review taps a day at most; when(day, ctx): studies that day?
   rate: how they rate a card they remembered (honest, good-only, easy-happy); grow/decay: how they truly learn and forget;
   prep: they made Prep Plans for their exams, linking the decks */
const PERSONAS = [
  {id: "dana", who: "Daily, keeps up", min: 35, sessions: 2, when: () => true, rate: "honest", grow: 1, prep: true},
  {id: "ben", who: "Weekdays only, 20 min", min: 20, sessions: 1, when: d => d % 7 < 5, rate: "honest", grow: 0.9},
  {id: "wes", who: "Weekends, plus the 3 days before exams", min: 50, sessions: 2, when: (d, x) => d % 7 >= 5 || x.examIn <= 3, rate: "honest", grow: 1},
  {id: "cam", who: "Crams: only the 10 days before exams", min: 60, sessions: 3, when: (d, x) => x.examIn <= 10, rate: "honest", grow: 1},
  {id: "gia", who: "Daily, always presses Good", min: 30, sessions: 2, when: () => true, rate: "good", grow: 1, prep: true},
  {id: "eli", who: "Daily, presses Easy a lot", min: 30, sessions: 2, when: () => true, rate: "easy", grow: 1},
  {id: "lou", who: "Daily, but off 3 weeks after midterms", min: 30, sessions: 2, when: d => d < 50 || d >= 71, rate: "honest", grow: 1},
  {id: "maya", who: "Daily, learns slower, forgets faster", min: 40, sessions: 2, when: () => true, rate: "honest", grow: 0.7, decay: 0.2}
];
const SEC = {review: 9, fresh: 18};      // seconds a card takes

function run(persona, opts = {}){
  const R = rng(persona.id + (opts.seed || "")), A = load(rng("shuffle" + persona.id + (opts.seed || ""))), T = model(persona), S = A.state;
  if (opts.classic) S.settings.reviewTiming = "classic";
  const day0 = START, dayOf = n => { const [y, m, d] = START.split("-").map(Number); const x = new Date(y, m - 1, d + n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const exams = [];
  COURSES.forEach(c => ["mid", "fin"].forEach(k => { const t = {id: c.id + "-" + k, courseId: c.id, type: "Exam", title: c.name + (k === "mid" ? " Midterm" : " Final"), due: dayOf(c[k]), dn: c[k], kind: k, status: ""}; S.tasks[t.id] = t; exams.push(t); }));
  const truth = new Map(), cardsAll = [], log = {reviews: 0, fresh: 0, sec: 0, calib: [], again: 0, dueMax: 0, owed: 0, known: [], forecast: []};
  const memOf = c => truth.get(c.id);
  const trueR = (c, dn) => { const m = memOf(c); return m && m.m ? T.R(dn - m.last, m.m.s) : 0; };
  const deckFor = (c, w) => { const id = c.id + "-w" + w; if (!S.decks[id]) { S.decks[id] = {id, name: c.name + " Week " + (w + 1), courseId: c.id, created: new Date(dayOf(w * 7) + "T00:00:00").getTime(), cards: []}; if (persona.prep) exams.filter(e => e.courseId === c.id).forEach(e => { e.prep = e.prep || {topics: [{links: []}]}; e.prep.topics[0].links.push({k: "deck", id}); }); } return S.decks[id]; };
  let uid = 0;
  for (let dn = 0; dn <= END; dn++) {
    const today = dayOf(dn); A.CLOCK.today = today; S.updated++;
    // the morning of an exam: what's remembered
    exams.filter(e => e.dn === dn).forEach(e => {
      const cs = cardsAll.filter(c => c.course === e.courseId && (e.kind === "fin" || c.born < dn));
      const seen = cs.filter(c => c.seen > 0);
      e.result = {n: cs.length, all: avg(cs.map(c => trueR(c, dn))), seenN: seen.length, seen: avg(seen.map(c => trueR(c, dn)))};
      if (e.forecastIds) { const ids = new Set(e.forecastIds); e.forecastTrue = avg(cardsAll.filter(c => ids.has(c.id)).map(c => trueR(c, dn))); }
    });
    // a week before each exam: the deck page's "on track to remember" figure, kept to compare with the day itself
    exams.filter(e => e.dn - 7 === dn).forEach(e => {
      let sum = 0, n = 0;
      Object.values(S.decks).filter(d => d.courseId === e.courseId).forEach(d => { const r = A.rememberOn(d, e.due, true); if (r) { sum += r.pct * r.n; n += r.n; } });
      e.forecast = n ? sum / n / 100 : null; e.forecastIds = cardsAll.filter(c => c.course === e.courseId && c.seen > 0).map(c => c.id);
    });
    // lectures: the day's cards
    if (dn < TEACH_DAYS) COURSES.forEach(c => { if (!c.days.includes(dn % 7)) return; const d = deckFor(c, Math.floor(dn / 7));
      for (let i = 0; i < c.cards; i++) { const card = {id: "c" + (++uid) + persona.id, front: "q", back: "a", box: 0, due: "", seen: 0, right: 0, wrong: 0, course: c.id, born: dn, hard: c.hard + (R() * 4 - 2)}; d.cards.push(card); cardsAll.push(card); truth.set(card.id, {m: null, last: dn}); } });
    // study
    const nextEx = exams.filter(e => e.dn > dn).map(e => e.dn - dn); const ctx = {examIn: nextEx.length ? Math.min(...nextEx) : 99};
    const dueNow = cardsAll.filter(A.cardDue).length; log.dueMax = Math.max(log.dueMax, dueNow);
    if (opts.onDay) opts.onDay(dn, A, cardsAll);
    if (persona.when(dn, ctx)) {
      let budget = persona.min * 60;
      for (let s = 0; s < persona.sessions && budget > 0; s++) {
        const items = []; Object.values(S.decks).forEach(d => d.cards.forEach(c => items.push({deckId: d.id, cardId: c.id, c})));
        const due = items.filter(x => A.cardDue(x.c)), fresh = items.filter(x => A.cardNew(x.c));
        if (!due.length && !fresh.length) break;
        const q = A.studyOrder(due, fresh).slice(0, A.STUDY_MAX), reps = {};
        for (let i = 0; i < q.length; i++) {
          const {c, deckId} = q[i], d = S.decks[deckId], isNew = !c.seen, cost = isNew ? SEC.fresh : SEC.review;
          if (budget < cost) { budget = 0; break; }
          budget -= cost; log.sec += cost;
          const tm = memOf(c), el = tm.m ? dn - tm.last : 0, rp = tm.m ? T.R(el, tm.m.s) : 0.2, ok = R() < rp;
          // what it truly was, and what they press
          const g = !ok ? 1 : (tm.m && rp < 0.6 && R() < 0.6) ? 2 : (rp > 0.93 && c.hard < 0 && R() < 0.5) || (!tm.m && R() < 0.3) ? 4 : 3;
          const press = g === 1 ? "again" : persona.rate === "good" ? "good" : persona.rate === "easy" && R() < 0.5 ? "easy" : ["", "again", "hard", "good", "easy"][g];
          if (c.seen > 0 && c.fs && c.last && !reps[c.id]) { const sched = A.FSRS.R(Math.max(0, el), c.fs.s * A.fsK()); log.calib.push([sched, ok ? 1 : 0]); }
          A.rate(d, c, press);
          tm.m = tm.m ? T.review(tm.m, g, el) : T.first(c, g); tm.last = dn;
          log.reviews++; if (isNew) log.fresh++; if (press === "again") log.again++;
          if (press === "again" && (reps[c.id] || 0) < 2) { reps[c.id] = (reps[c.id] || 0) + 1; q.push(q[i]); }
        }
      }
    }
    if (dn % 7 === 6) { const seen = cardsAll.filter(c => c.seen > 0); if (seen.length) log.known.push([A.DR.deck(seen, today) / 100, avg(seen.map(c => trueR(c, dn)))]); }
  }
  log.k = A.fsK();
  return {persona, exams, log, cards: cardsAll.length};
}
const avg = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : 0;
module.exports = {run, PERSONAS, COURSES, avg};
