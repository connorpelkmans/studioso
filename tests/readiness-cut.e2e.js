// How far readiness evidence moves an exam's planned study (examReadiness → readyForPlan → examStudyTasks). Thin evidence (one
// short quiz, how ready you feel) only nudges it; a deck known well plus several quizzes can take about half off; a quiz taken
// again counts once, by its first try. Readiness counts against a typical start (a quiz at 3/10 taken cold changes little).
// Study logged after the evidence was read comes off on top of it; study logged before it, partly (the evidence shows some of it).
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2027, 1, 1, 18, 0, 0), DAY = 864e5;
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = k => { const d = new Date(NOW); d.setDate(d.getDate() + k); return iso(d); };
const at = k => NOW.getTime() - k * DAY;
const cards = (n, box) => Array.from({length: n}, (_, i) => ({id: "c" + i, front: "Term " + i, back: "Def " + i, box, seen: 3, right: 3, wrong: 0, last: plus(-1), due: plus(3)}));
const seed = (ex, decks) => ({v: 2, updated: 1, notes: [], decks: decks || [], files: [], events: [],
  courses: [{id: "econ", name: "Macroeconomics", code: "ECON 202", color: "#3B6FE0"}],
  tasks: [Object.assign({id: "mid", title: "Macro Midterm", courseId: "econ", type: "Exam", due: plus(6), time: "10:00", weight: 25, remote: "no", remoteSrc: "user", status: "todo"}, ex)],
  settings: {capacity: 15, dailyHours: 3}});
const deck = (cs, quizzes) => ({id: "dk", name: "Macro review", courseId: "econ", cards: cs || [], quizzes: quizzes || [], aiQuizzes: [], created: 1});

async function studyLeft(browser, s){
  const ctx = await browser.newContext({viewport: {width: 1280, height: 860}});
  await ctx.clock.install({time: NOW});
  await ctx.addInitScript(seed => {
    window.__SB_TEST = true;
    try { localStorage.setItem("studioso:sb", '"local"'); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("coursework:v2", JSON.stringify(seed)); } catch (e) {}
  }, s);
  const page = await ctx.newPage(), errs = [];
  page.on("pageerror", e => errs.push(e.message));
  await page.goto(FILE);
  await page.waitForFunction(() => window.__sbSync && window.__sbPlan);
  const P = await page.evaluate(() => window.__sbPlan());
  await ctx.close();
  const st = P.ranked.find(x => x.id === "study:mid");
  return {R: st ? st.R : 0, why: st ? st.reasons || [] : [], errs};
}

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    const base = await studyLeft(browser, seed({}));
    ok(base.R >= 5, "with nothing to go on, the midterm has its full study: " + base.R + "h");
    // one 5-question quiz at 5/5 used to take all of it
    const q5 = await studyLeft(browser, seed({readyDecks: ["dk"]}, [deck([], [{at: at(1), score: 5, total: 5, ai: true, qz: "q1"}])]));
    ok(q5.R >= base.R * 0.6 && q5.R < base.R * 0.8, "one 5-question quiz at 5/5 takes about a third off, not all of it: " + q5.R + " of " + base.R);
    ok(q5.why.some(r => /100% ready/.test(r)), "and the plan still says what the quiz showed: " + JSON.stringify(q5.why));
    // feeling ready, with nothing measured
    const feel = await studyLeft(browser, seed({pct: 80}));
    ok(feel.R >= base.R * 0.55 && feel.R <= base.R * 0.75, "feeling 80% ready takes about a third off: " + feel.R + " of " + base.R);
    // a retaken quiz counts once, by its first try
    const once = await studyLeft(browser, seed({readyDecks: ["dk"]}, [deck([], [{at: at(2), score: 5, total: 10, ai: true, qz: "q1"}])]));
    const again = await studyLeft(browser, seed({readyDecks: ["dk"]}, [deck([], [{at: at(2), score: 5, total: 10, ai: true, qz: "q1"}, {at: at(2) + 6e4, score: 8, total: 10, ai: true, qz: "q1"}, {at: at(1), score: 10, total: 10, ai: true, qz: "q1"}])]));
    ok(Math.abs(again.R - once.R) < 0.01, "retaking the same quiz until 10/10 counts as its first try: " + again.R + " vs " + once.R);
    // a deck known well and three quizzes at 85%: about half
    const strong = await studyLeft(browser, seed({readyDecks: ["dk"]}, [deck(cards(40, 4), [8, 9, 8.5].map((s, i) => ({at: at(3 - i), score: Math.round(s), total: 10, ai: true, qz: "q" + i})))]));
    ok(strong.R >= base.R * 0.33 && strong.R <= base.R * 0.6, "40 cards known well and three quizzes at 85% take about half or a little more off: " + strong.R + " of " + base.R);
    ok(strong.R < q5.R && strong.R < feel.R, "more evidence moves it further than thin evidence");
    // poor results leave it all planned
    const weak = await studyLeft(browser, seed({readyDecks: ["dk"]}, [deck(cards(40, 1), [{at: at(1), score: 3, total: 10, ai: true, qz: "q1"}])]));
    ok(weak.R >= base.R * 0.85, "a deck barely known and a quiz at 3/10 leave nearly all of it: " + weak.R + " of " + base.R);
    // study logged after the evidence comes off on top of it; study logged before it is partly in what it shows (the quiz moves
    // what that study predicts toward its score), so it counts, but not hour for hour
    const qAt = at(2), q10 = [{at: qAt, score: 9, total: 10, ai: true, qz: "q1"}];
    const log = (min, when) => ({focusMin: min, workLog: [{id: "w1", d: iso(new Date(when)), m: min, k: "focus", at: when}]});
    const quizOnly = await studyLeft(browser, seed({readyDecks: ["dk"]}, [deck([], q10)]));
    const before = await studyLeft(browser, seed(Object.assign({readyDecks: ["dk"]}, log(60, qAt - DAY)), [deck([], q10)]));
    const after = await studyLeft(browser, seed(Object.assign({readyDecks: ["dk"]}, log(120, qAt + DAY)), [deck([], q10)]));
    ok(before.R < quizOnly.R && before.R > quizOnly.R - 1, "an hour studied before the quiz counts, but not in full (the quiz already shows some of it): " + before.R + " vs " + quizOnly.R);
    ok(Math.abs(quizOnly.R - 2 - after.R) <= 0.3, "two hours studied after the quiz come off on top of it: " + after.R + " vs " + quizOnly.R);
    const feelUndated = await studyLeft(browser, seed(Object.assign({pct: 80}, log(120, at(1)))));
    ok(feelUndated.R < feel.R - 0.25 && feelUndated.R > feel.R - 2, "a self-rating with no date is taken as read now: study logged before it counts, but not in full: " + feelUndated.R + " vs " + feel.R);
    const logOnly = await studyLeft(browser, seed(log(120, at(1))));
    ok(Math.abs(base.R - 2 - logOnly.R) <= 0.3, "with no readiness evidence, each hour logged is an hour less: " + logOnly.R + " vs " + base.R);
    ok(![base, q5, feel, once, again, strong, weak, quizOnly, before, after, feelUndated, logOnly].some(x => x.errs.length), "no page errors");
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
