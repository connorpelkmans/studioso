// From the semester simulation (DO-THIS-NEXT-REVIEW.md): a pile of overdue work must not take tonight from a test two days
// away when, after tonight, the study for it can't fit any more. The test's study weighs in against the overdue work for the
// study hours that would be squeezed out; a small overdue item that leaves room for the study still goes first. And a take-home
// exam with hours of work, due the day before a final, comes before the final's study.
const path = require("path"), assert = require("assert");
const {chromium, executablePath} = require("./pw");
const FILE = "file://" + path.join(__dirname, "..", "index.html");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const NOW = new Date(2027, 1, 1, 18, 0, 0);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const plus = k => { const d = new Date(NOW); d.setDate(d.getDate() + k); return iso(d); };
const seed = overdue => ({v: 2, updated: 1, notes: [], decks: [], files: [], events: [],
  courses: [{id: "math", name: "Calculus I", code: "MATH 151", color: "#3B6FE0"}, {id: "bio", name: "Biology", code: "BIO 110", color: "#E0563B"},
    {id: "wr", name: "Writing", code: "WRIT 101", color: "#2E9E6A"}],
  tasks: [{id: "ex", title: "Calc Exam 1", courseId: "math", type: "Exam", due: plus(2), time: "19:00", weight: 15, remote: "no", remoteSrc: "user", status: "todo"}].concat(overdue),
  settings: {capacity: 15, dailyHours: 3}});
const PILE = [
  {id: "lab", title: "Lab Report 1", courseId: "bio", type: "Lab", due: plus(-5), time: "23:59", hours: 4.5, weight: 2.5, late: "penalty", latePen: 10, status: "todo"},
  {id: "dr", title: "Essay 1 Draft", courseId: "wr", type: "Assignment", due: plus(-5), time: "14:00", hours: 3.5, weight: 2, late: "penalty", latePen: 5, status: "todo"}];
const SMALL = [{id: "rr", title: "Reading Reflection 3", courseId: "wr", type: "Assignment", due: plus(-1), time: "14:00", hours: 0.5, weight: 1, late: "penalty", latePen: 50, status: "todo"}];

async function plan(browser, s){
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
  await page.evaluate(() => { const S = window.__sbSync; S.ui.tab = "board"; S.ui.bview = "plan"; S.render(); }); await page.waitForTimeout(300);
  const P = await page.evaluate(() => window.__sbPlan());
  await ctx.close();
  return {P, errs};
}

(async () => {
  const browser = await chromium.launch({executablePath});
  try {
    // 1. 8 hours of overdue work (0.35% a day between them) and a 15% exam in 2 days with ~7h of study and ~8h free before it
    let {P, errs} = await plan(browser, seed(PILE));
    const st = P.ranked.find(x => /^study:/.test(x.id) && /Calc Exam 1/.test(x.title));
    ok(st && st.R >= 5, "the exam has its study, several hours of it: " + JSON.stringify(st && {R: st.R}));
    ok(P.next && P.next.id === st.id, "Do This Next is studying for the exam, not the overdue pile: " + JSON.stringify(P.next));
    const lab = P.ranked.find(x => x.id === "lab");
    // (the hours that would be squeezed out of the study; what's left of tonight goes to the overdue work)
    ok(st.alloc >= 1.5 && st.alloc >= (lab.alloc || 0), "and it gets the larger share of tonight: " + st.alloc + " vs " + lab.alloc);
    ok(lab && lab.reasons.some(r => /studying for Calc Exam 1/.test(r)), "the lab report says the exam study saves more: " + JSON.stringify(lab && lab.reasons));
    ok(!errs.length, "no page errors: " + errs.join(" | "));

    // 2. one small overdue reflection: there's room for it and the study, so it goes first as before
    ({P, errs} = await plan(browser, seed(SMALL)));
    ok(P.next && P.next.id === "rr", "a small overdue item that leaves room for the study still comes first: " + JSON.stringify(P.next));
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    // 3. a take-home exam due the day before a final, with hours of work and little time before it: it gets tonight, not the
    // final's study (work due before an exam comes first when it needs most of the time there is, even 4 days out)
    const s3 = seed([{id: "oe", title: "Online Exam 2 (Ch. 7-14)", courseId: "wr", type: "Exam", due: plus(4), time: "23:59", weight: 20, remote: "yes", remoteSrc: "user", status: "todo"}]);
    s3.tasks[0] = Object.assign({}, s3.tasks[0], {title: "Proctored Final Exam", due: plus(5), time: "10:00", weight: 35}); s3.settings.dailyHours = 1.5;
    ({P, errs} = await plan(browser, s3));
    const oe = P.ranked.find(x => x.id === "oe");
    ok(oe && oe.alloc >= 1 && P.next && P.next.id === "oe", "the take-home exam due first gets tonight: " + JSON.stringify(P.next && P.next.id) + " " + (oe && oe.alloc));
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    // 4. a week with too much in it: a small overdue item makes tonight a contest with what's due now, and the 0.4% homework due
    // tomorrow morning would win it; a 20% presentation in 5 days that's already short of time takes tonight instead
    const s4 = seed([
      {id: "nt", title: "AMSCO Reading Notes 10b", courseId: "wr", type: "Assignment", due: plus(-3), time: "07:50", hours: 0.75, weight: 0.9, late: "penalty", latePen: 10, status: "todo"},
      {id: "hw", title: "Precalc HW 10.3", courseId: "math", type: "Assignment", due: plus(1), time: "10:00", hours: 0.75, weight: 0.4, late: "none", status: "todo"},
      {id: "bib", title: "Annotated Bibliography", courseId: "wr", type: "Assignment", due: plus(4), time: "11:45", hours: 5, weight: 12.5, late: "penalty", latePen: 10, status: "todo"},
      {id: "pres", title: "Oral Presentation: Mi Comunidad", courseId: "bio", type: "Project", due: plus(5), time: "13:50", hours: 4.5, weight: 20, late: "none", status: "todo"}]);
    s4.tasks.shift(); s4.settings.dailyHours = 1.25;
    ({P, errs} = await plan(browser, s4));
    const big = P.ranked.find(x => x.id === "pres" || x.id === "bib"), hw = P.ranked.find(x => x.id === "hw");
    ok(P.next && ["pres", "bib"].includes(P.next.id), "the big work that's short of time gets tonight, not the 0.4% homework: " + JSON.stringify(P.next));
    ok(hw && !(hw.alloc > 0), "the homework gets none of tonight: " + (hw && hw.alloc));
    ok(big && big.reasons.some(r => /short of time/.test(r)), "and says why: " + JSON.stringify(big && big.reasons));
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    // 5. the same contest, but what's due now is a 15-minute post: the big work short of time takes the rest of tonight, not
    // all of it, so the post is still handed in on time (Maya's Discussion Post 12 went in 4 days late)
    const s5 = seed([
      {id: "dp", title: "Discussion Post 12", courseId: "wr", type: "Assignment", due: plus(0), time: "23:59", hours: 0.25, weight: 1, late: "penalty", latePen: 50, status: "todo"},
      {id: "lr", title: "Unknown Organism Lab Report", courseId: "bio", type: "Lab", due: plus(2), time: "23:59", hours: 6, weight: 10, late: "penalty", latePen: 10, status: "todo"}]);
    s5.tasks.shift(); s5.settings.dailyHours = 1.5;
    ({P, errs} = await plan(browser, s5));
    const dp = P.ranked.find(x => x.id === "dp"), lr = P.ranked.find(x => x.id === "lr");
    ok(lr && lr.reasons.some(r => /short of time/.test(r)), "the lab report is short of time and weighs in: " + JSON.stringify(lr && lr.reasons));
    ok(P.next && P.next.id === "dp" && dp.alloc >= 0.25, "the 15-minute post due tonight still goes first: " + JSON.stringify(P.next) + " " + (dp && dp.alloc));
    ok(lr.alloc >= 1, "and the lab report gets the rest of tonight: " + lr.alloc);
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    // 6. work due tomorrow morning, before classes, on a school day: tonight is its last evening, so it's due now, even with a
    // midterm in 2 days that's a little short of study (put off, it waits until the midterm is past, 20% a day; and the hours of
    // study it costs are the last ones, which add the least) (Ben's Photo Assignment 8 went 4 days late to the Macro midterm's study)
    const s6 = seed([{id: "ph", title: "Photo Assignment 8", courseId: "wr", type: "Assignment", due: plus(1), time: "11:00", hours: 1.5, weight: 5, late: "penalty", latePen: 20, status: "todo"}]);
    // (a little short: rated 65% ready, with 3 hours of study logged)
    s6.tasks[0] = Object.assign({}, s6.tasks[0], {title: "Macro Midterm", weight: 20, pct: 65, focusMin: 180});
    s6.courses.forEach(c => { c.meetings = [{id: c.id + "m", kind: "Lecture", days: [1, 2, 3, 4, 5], start: c.id === "math" ? "09:00" : c.id === "bio" ? "11:00" : "14:00", end: c.id === "math" ? "10:50" : c.id === "bio" ? "12:50" : "15:30"}]; c.classDates = {from: plus(-30), until: plus(60)}; });
    s6.settings.dailyHours = 2.5;
    ({P, errs} = await plan(browser, s6));
    const ph = P.ranked.find(x => x.id === "ph");
    ok(P.next && P.next.id === "ph" && ph.alloc >= 1.5, "the assignment due tomorrow morning is done tonight: " + JSON.stringify(P.next) + " " + (ph && ph.alloc));
    const st6 = P.ranked.find(x => /^study:/.test(x.id));
    ok(st6 && st6.alloc > 0, "and the midterm's study gets the rest: " + (st6 && st6.alloc));
    // ...but the same assignment due tomorrow night leaves tomorrow for it, so the study can have tonight
    s6.tasks[1] = Object.assign({}, s6.tasks[1], {time: "23:59"});
    ({P, errs} = await plan(browser, s6));
    const st7 = P.ranked.find(x => /^study:/.test(x.id));
    ok(st7 && st7.alloc >= 1.5, "due tomorrow night, the study gets most of tonight: " + (st7 && st7.alloc));
    ok(!errs.length, "no page errors: " + errs.join(" | "));
    console.log(`\n${n} checks passed`);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
