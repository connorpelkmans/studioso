// Do This Next, the round that took the semester simulation from 97% to 98% (DO-THIS-NEXT-REVIEW.md section 9):
//   A. once a timed exam has started, Do This Next doesn't offer to study for it
//   B. an evening worker's online quiz due tomorrow at noon is done tonight, ahead of an essay already late (a morning worker's waits)
//   C. a student who usually finishes work after it's due: the week is weighed against half the planned hours, and the work
//      that saves the fewest marks for its hours is planned last (a student who's on time keeps the usual order)
//   D. work kept for tonight whose deadline isn't this evening goes in order of marks per hour
//   E. Exam Mode keeps the order Today's Plan chose for tonight
const {chromium, executablePath} = require("./pw");
const path = require("path"), fs = require("fs"), http = require("http");
const ROOT = path.join(__dirname, "..");
const MIME = {".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".css": "text/css", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2"};
const server = http.createServer((req, res) => {
  let f; try { f = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)); } catch (e) { res.writeHead(400); res.end(); return; }
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, {"content-type": MIME[path.extname(f)] || "application/octet-stream"}); fs.createReadStream(f).pipe(res);
});
let checks = 0; const ok = (c, m) => { checks++; if (!c) { console.log("FAIL:", m); process.exitCode = 1; } };
const COURSES = [{id: "c1", name: "Biology 110", code: "BIO110", color: "#4F8A5B"}, {id: "c2", name: "Writing 101", code: "WRIT101", color: "#8A4F5B"}];
const T = (id, title, due, o) => Object.assign({id, title, courseId: "c1", type: "Assignment", start: "", due, time: "23:59", priority: "med", status: "todo", notes: "", hours: 1, checklist: [], pct: 0, dependsOn: [], history: [], created: 1, order: 0}, o || {});
const online = {remote: "yes", remoteSrc: "user", remoteWhy: "You set this", remoteAt: 1};
const at = (day, hh) => new Date(`2026-${day}T${hh}:00-04:00`).getTime();
// finished work from the past weeks: when it was done (the hour says when you work) and how it stood against its due date
const history = (n, hour, lead) => Array.from({length: n}, (_, i) => {
  const due = new Date(Date.UTC(2026, 8, 12 + 2 * i)).toISOString().slice(0, 10), done = new Date(Date.UTC(2026, 8, 12 + 2 * i - lead)).toISOString().slice(0, 10);
  return T("h" + i, "Past Worksheet " + (i + 1), due, {status: "done", doneAt: at(done.slice(5), hour), weight: 1, hours: 1, created: 1});
});
const seed = ([tasks, courses, dh]) => {
  localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studioso:sb", JSON.stringify("local")); localStorage.setItem("studioso:tour", "done"); localStorage.setItem("sb:onboarded", "1");
  if (!localStorage.getItem("coursework:v2")) localStorage.setItem("coursework:v2", JSON.stringify({v: 2, courses, tasks, files: [], notes: [], decks: [], events: [], settings: {capacity: 15, dailyHours: dh || 3}, updated: 1}));
};
async function plan(browser, tasks, when, dh){
  const ctx = await browser.newContext({viewport: {width: 1280, height: 900}, timezoneId: "America/New_York", locale: "en-US", serviceWorkers: "block"});
  const p = await ctx.newPage(), errs = []; p.on("pageerror", e => errs.push(e.message));
  await p.clock.install({time: new Date(when)});
  await p.addInitScript(seed, [tasks, COURSES, dh]);
  await p.goto("http://127.0.0.1:" + server.address().port + "/index.html");
  await p.waitForFunction(() => window.__sbPlan && document.readyState === "complete", null, {timeout: 20000});
  const P = await p.evaluate(() => { const x = window.__sbPlan(); delete x.est; return x; });
  await ctx.close();
  return {P, errs};
}
const order = P => P.ranked.map(x => x.id);
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch({executablePath});
  try {
    // A. Ben's Japan final started at 11:00; at 12:23 his 15% slides are due at 3:00
    {
      const tasks = [T("ex", "Japan Final Exam", "2026-10-07", {type: "Exam", time: "11:00", weight: 30, courseId: "c2"}), T("sl", "Thesis Defense Slides", "2026-10-07", {time: "15:00", weight: 15, hours: 1.5, late: "none"})];
      const {P, errs} = await plan(browser, tasks, "2026-10-07T12:23:00-04:00");
      ok(P.next && P.next.id === "sl" && !P.next.study, "A: an exam that started an hour ago isn't studied for; the slides due at 3:00 are next: " + JSON.stringify(P.next));
      ok(!errs.length, "A: no page errors: " + errs.join(" | "));
    }
    // B. Sofia's 1% prelab quiz (online, not taken late) is due tomorrow at noon; her 2% essay draft was due at 2:00 today and loses 5% a day
    const quizB = [T("es", "Essay 1 Draft", "2026-10-07", {time: "14:00", weight: 2, hours: 3, late: "penalty", latePen: 5, courseId: "c2"}),
      T("pq", "Prelab Quiz 2", "2026-10-08", Object.assign({type: "Quiz", time: "12:00", weight: 1, hours: 0.5, late: "none"}, online))];
    {
      const {P, errs} = await plan(browser, quizB.concat(history(6, "20", 3)), "2026-10-07T19:00:00-04:00");
      const q = P.ranked.find(x => x.id === "pq");
      ok(P.next && P.next.id === "pq", "B: an evening worker takes the quiz due at noon tomorrow tonight, first: " + JSON.stringify(P.next) + " " + order(P).join(","));
      ok(q && q.alloc > 0, "B: it gets time tonight: " + (q && q.alloc));
      ok(!errs.length, "B: no page errors: " + errs.join(" | "));
    }
    {
      const {P} = await plan(browser, quizB.concat(history(6, "09", 3)), "2026-10-07T19:00:00-04:00");
      ok(P.next && P.next.id === "es", "B: a morning worker has tomorrow morning for the quiz, so the late essay comes first tonight: " + JSON.stringify(P.next));
    }
    // C. Sofia's week: a 0.5% problem set due tonight that takes 1h45 next to 1% quizzes that take 30-45 minutes, with 3 hours a day stated
    const weekC = [T("wa", "WebAssign 3.1", "2026-10-07", {weight: 0.5, hours: 1.75, late: "none"}),
      T("lp", "LaunchPad Quiz 3", "2026-10-09", Object.assign({type: "Quiz", weight: 1, hours: 0.75, late: "none"}, online)),
      T("pl", "Prelab Quiz 3", "2026-10-10", Object.assign({type: "Quiz", time: "12:00", weight: 1, hours: 0.5, late: "none"}, online)),
      T("lr", "Lab Report 2", "2026-10-09", {weight: 2.5, hours: 3, late: "penalty", latePen: 10}),
      T("e1", "Essay 1 Final", "2026-10-11", {weight: 2, hours: 3, late: "penalty", latePen: 5, courseId: "c2"}),
      T("rr", "Reading Reflection 3", "2026-10-12", {weight: 1, hours: 0.75, late: "penalty", latePen: 50, courseId: "c2"})];
    {
      const {P, errs} = await plan(browser, weekC.concat(history(10, "20", -1)), "2026-10-07T18:30:00-04:00");
      const wa = P.ranked.find(x => x.id === "wa");
      ok(P.drop && P.drop.ids.includes("wa"), "C: finishing late most of the time, the week is short and the 0.5% set gives the fewest marks for its time: " + JSON.stringify(P.drop));
      ok(wa && wa.drop && !wa.tier && order(P).indexOf("wa") > order(P).indexOf("lp"), "C: it's planned after the quizzes, though due tonight: " + order(P).join(","));
      ok(P.next && P.next.id !== "wa", "C: Do This Next isn't the set: " + JSON.stringify(P.next));
      ok(wa && (wa.reasons || []).some(r => /fewest marks for the time/.test(r)), "C: and it says why: " + (wa && wa.reasons || []).join(" | "));
      ok(!errs.length, "C: no page errors: " + errs.join(" | "));
    }
    {
      const {P} = await plan(browser, weekC.concat(history(10, "20", 3)), "2026-10-07T18:30:00-04:00");
      const wa = P.ranked.find(x => x.id === "wa");
      ok(wa && !wa.drop && wa.tier, "C: a student who's usually early keeps the set due tonight in tonight's work: " + JSON.stringify(P.drop));
    }
    // D. Jake's overdue work: 0.8% reading notes and a 1.5% workbook that loses 20% a day, both finished tonight, neither turning over tonight
    {
      const tasks = [T("am", "AMSCO Reading Notes 12b", "2026-10-06", {time: "07:50", weight: 0.77, hours: 1, late: "penalty", latePen: 10, courseId: "c2"}),
        T("wb", "Workbook pp. wk12", "2026-10-06", {time: "13:50", weight: 1.54, hours: 0.75, late: "penalty", latePen: 20})];
      const {P, errs} = await plan(browser, tasks, "2026-10-07T19:00:00-04:00", 4);
      ok(order(P).indexOf("wb") < order(P).indexOf("am"), "D: the workbook saves more marks for its time, so it goes first: " + order(P).join(","));
      ok(P.next && P.next.id === "wb", "D: Do This Next is the workbook: " + JSON.stringify(P.next));
      ok(!errs.length, "D: no page errors: " + errs.join(" | "));
    }
    {
      // a late day that turns over within the next few hours still goes first
      const tasks = [T("am", "AMSCO Reading Notes 12b", "2026-10-06", {time: "21:00", weight: 0.77, hours: 1, late: "penalty", latePen: 10, courseId: "c2"}),
        T("wb", "Workbook pp. wk12", "2026-10-06", {time: "13:50", weight: 1.54, hours: 0.75, late: "penalty", latePen: 20})];
      const {P} = await plan(browser, tasks, "2026-10-07T19:00:00-04:00", 4);
      ok(order(P).indexOf("am") < order(P).indexOf("wb"), "D: the notes lose another day at 9:00 tonight, so they still go first: " + order(P).join(","));
    }
    // E. Exam Mode (a 20% midterm in 2 days) doesn't push what Today's Plan kept for tonight behind overdue work
    {
      const tasks = [T("mt", "Spanish Midterm", "2026-10-09", {type: "Exam", time: "13:50", weight: 20, courseId: "c2"}),
        T("od", "Lab Report: Kinetics", "2026-10-05", {weight: 3.33, hours: 2.5, late: "penalty", latePen: 10}),
        T("hw", "Problem Set 13", "2026-10-07", {weight: 1.2, hours: 0.5, late: "none"})];
      const {P, errs} = await plan(browser, tasks, "2026-10-07T21:30:00-04:00", 3);
      const kept = P.ranked.filter(x => x.tier && x.score >= 3000).map(x => x.id);
      ok(kept.length && P.next && P.next.id === kept[0], "E: Do This Next is the first of what tonight kept: " + JSON.stringify(P.next) + " kept " + kept.join(","));
      ok(!errs.length, "E: no page errors: " + errs.join(" | "));
    }
  } finally { await browser.close(); server.close(); }
  console.log(`${checks} checks${process.exitCode ? ", FAILED" : ", all passed"}`);
})().catch(e => { console.error(e); process.exit(1); });
