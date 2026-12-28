// node tests/capture.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = require("../scripts/app-files").source();
const block = src.slice(src.indexOf("/* CAPTURE-START"), src.indexOf("/* CAPTURE-END */"));
const CAP = new Function(block + "; return CAP;")();
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };
const courses = [{id: "c1", code: "BIO101", name: "Intro Biology", aliases: ["bio"]}, {id: "c2", code: "CHEM201", name: "Organic Chemistry"}, {id: "c3", code: "MATH 140", name: "Calculus II"}];
const ctx = {today: "2026-10-03", courses, termStart: "2026-08-31"};
const P = s => CAP.parseLine(s, ctx);
const many = [{id: "a", code: "BIO101", name: "Biology I"}, {id: "b", code: "BIO201", name: "Biology II"}];

t("date matrix (today is Sat 2026-10-03)", () => {
  const cases = [["quiz fri", "2026-10-09"], ["quiz next tue", "2026-10-06"], ["quiz tue", "2026-10-06"], ["oct 28 reading", "2026-10-28"], ["10/28 hw", "2026-10-28"], ["hw by monday 5pm", "2026-10-05"],
    ["hw tomorrow", "2026-10-04"], ["hw in 3 days", "2026-10-06"], ["hw in two weeks", "2026-10-17"], ["report end of the month", "2026-10-31"], ["paper eom", "2026-10-31"], ["wk 9 problem set", "2026-10-30"],
    ["exam 12/5 9am", "2026-12-05"], ["essay 28 oct", "2026-10-28"], ["essay 2026-11-03", "2026-11-03"], ["essay today", "2026-10-03"], ["essay sat", "2026-10-10"], ["essay this sat", "2026-10-03"], ["hw jan 5", "2027-01-05"], ["hw 10/28/27", "2027-10-28"]];
  cases.forEach(([s, due]) => assert.strictEqual(P(s).due, due, s));
});
t("times and durations", () => {
  assert.strictEqual(P("exam 12/5 9am").time, "09:00"); assert.strictEqual(P("hw fri 5:30 pm").time, "17:30"); assert.strictEqual(P("hw fri 17:00").time, "17:00"); assert.strictEqual(P("hw fri noon").time, "12:00");
  assert.strictEqual(P("hw fri eod").time, "23:59"); assert.strictEqual(P("hw tonight").time, "23:59");
  assert.strictEqual(P("lab report fri 2h").hours, 2); assert.strictEqual(P("read ch 3 fri 90 min").hours, 1.5);
  assert.strictEqual(P("hw fri worth 10%").weight, 10);
});
t("the example sentence: Bio lab report, due Fri 5 PM", () => {
  const d = P("bio lab report due fri 5pm");
  assert.strictEqual(d.title, "Lab Report", "the course word goes to the course, not the title"); assert.strictEqual(d.due, "2026-10-09"); assert.strictEqual(d.time, "17:00"); assert.strictEqual(d.type, "Lab"); assert.strictEqual(d.courseId, "c1"); assert.ok(d.confident);
});
t("types by keyword", () => {
  [["midterm oct 20", "Exam"], ["final exam dec 5", "Exam"], ["quiz fri", "Quiz"], ["lab 4 fri", "Lab"], ["group project fri", "Project"], ["read chapter 3 fri", "Reading"], ["hw 3 fri", "Assignment"], ["study notes fri", "Study"]]
    .forEach(([s, ty]) => assert.strictEqual(P(s).type, ty, s));
});
t("study or review phrasing wins over exam words, and keeps its hours", () => {
  const d = P("study for midterm 2 hrs tomorrow");
  assert.strictEqual(d.type, "Study"); assert.strictEqual(d.hours, 2); assert.strictEqual(d.title, "Study for Midterm"); assert.strictEqual(d.due, "2026-10-04");
  assert.strictEqual(P("review for the quiz fri").type, "Study"); assert.strictEqual(P("cram for final exam mon").type, "Study");
  assert.strictEqual(P("midterm oct 20").type, "Exam"); assert.strictEqual(P("peer review essay fri").type, "Assignment");
});
t("the matched course word is taken out of the title", () => {
  assert.strictEqual(P("bio quiz fri 2pm").title, "Quiz"); assert.strictEqual(P("bio quiz fri 2pm").courseId, "c1"); assert.ok(P("bio quiz fri 2pm").confident, "a bare type with a course is still clear");
  assert.strictEqual(P("chem201 project fri").title, "Project"); assert.strictEqual(P("quiz for bio fri").title, "Quiz");
  assert.strictEqual(P("bio fri").title, "Bio", "a title that would be empty keeps the word");
  assert.strictEqual(CAP.fromText("finish paper next week\nbio quiz fri 2pm", ctx).drafts.length, 2, "a course-and-type line is its own task, not a date for the line above");
  assert.ok(!P("quiz fri").confident, "a bare type with no course is not clear");
});
t("one weekday rule: a plain weekday on the same day means next week", () => {
  assert.strictEqual(CAP.parseLine("bio quiz fri 2pm", {today: "2026-10-23", courses}).due, "2026-10-30");
  assert.strictEqual(CAP.parseLine("quiz this fri", {today: "2026-10-23", courses}).due, "2026-10-23");
  assert.strictEqual(CAP.parseLine("essay due next tuesday", {today: "2026-10-23", courses}).due, "2026-10-27");
  assert.match(CAP.WEEKDAY_RULE, /next <weekday>/); assert.ok(CAP.visionSystem().includes(CAP.WEEKDAY_RULE));
  assert.strictEqual(CAP.parseLine("quiz this coming friday", {today: "2026-10-23", courses}).due, "2026-10-30", "coming friday typed on a Friday is the next one, a week out"); assert.strictEqual(CAP.parseLine("essay coming mon", {today: "2026-10-23", courses}).due, "2026-10-26", "coming monday is the next Monday");
});
t("course matching: code, spaced code, nickname, number, name word, ambiguity", () => {
  assert.strictEqual(P("chem201 pset fri").courseId, "c2"); assert.strictEqual(P("chem 201 pset fri").courseId, "c2"); assert.strictEqual(P("math140 hw fri").courseId, "c3");
  assert.strictEqual(P("organic quiz fri").courseId, "c2"); assert.strictEqual(P("calculus hw fri").courseId, "c3");
  assert.strictEqual(CAP.matchCourse("bio 201 lab", many).course.id, "b");
  const amb = CAP.matchCourse("bio lab", many); assert.strictEqual(amb.course, null); assert.deepStrictEqual(amb.ambiguous.sort(), ["a", "b"]);
  const d = CAP.parseLine("bio lab fri 5pm", {today: "2026-10-03", courses: many}); assert.ok(d.flags.includes("course")); assert.ok(!d.confident);
  assert.strictEqual(P("buy milk fri").courseId, "");
  assert.strictEqual(P("chem201 pset in 3 days").title, "Problem Set");
});
t("confidence: clear is confident, ambiguous or missing date is not", () => {
  assert.ok(P("hw 3 fri").confident); assert.ok(P("read ch 4 oct 28").confident);
  ["finish paper next week", "study for midterm", "hw 2 due 2/30", "read ch 3 at 5", "quiz fri and exam mon", "hw this weekend"].forEach(s => assert.ok(!P(s).confident, s));
  assert.ok(P("hw 2 due 2/30").flags.includes("date"));
  assert.ok(!P("hw 10/01").confident, "past date is checked first");
});
t("DST-safe: dates never move across the spring and fall changes", () => {
  const d1 = CAP.parseLine("hw in 1 day", {today: "2026-03-07", courses: []}); assert.strictEqual(d1.due, "2026-03-08");
  assert.strictEqual(CAP.addDays("2026-03-08", 1), "2026-03-09"); assert.strictEqual(CAP.addDays("2026-11-01", 1), "2026-11-02"); assert.strictEqual(CAP.addDays("2026-11-01", -1), "2026-10-31");
  assert.strictEqual(CAP.parseLine("hw fri", {today: "2026-11-01", courses: []}).due, "2026-11-06");
  assert.strictEqual(CAP.parseLine("hw in 3 weeks", {today: "2026-10-20", courses: []}).due, "2026-11-10");
  assert.strictEqual(CAP.diff("2026-03-01", "2026-04-01"), 31);
  assert.strictEqual(CAP.parseLine("hw feb 29", {today: "2027-01-10", courses: []}).due, "2028-02-29");
  assert.strictEqual(CAP.parseLine("hw feb 29", {today: "2027-12-10", courses: []}).due, "2028-02-29");
});
t("several lines are several tasks; a date-only line joins the task above", () => {
  const r = CAP.fromText("- bio quiz fri 2pm\n- chem201 pset oct 28\n3) read ch 4 tomorrow", ctx);
  assert.strictEqual(r.drafts.length, 3); assert.ok(r.multi); assert.ok(r.confident); assert.strictEqual(r.drafts[0].kind, "multi");
  const j = CAP.fromText("Essay 2\nDue Oct 28 at 11:59pm", ctx); assert.strictEqual(j.drafts.length, 1); assert.strictEqual(j.drafts[0].due, "2026-10-28"); assert.strictEqual(j.drafts[0].time, "23:59");
  assert.strictEqual(CAP.fromText("hw 1 fri; hw 2 mon", ctx).drafts.length, 2);
  assert.strictEqual(CAP.fromText(Array(40).fill("hw fri").join("\n"), ctx).drafts.length, 20);
});
t("shared links: LMS recognised, never fetched, link attached", () => {
  assert.strictEqual(CAP.lmsInfo("https://school.instructure.com/courses/12/assignments/34").platform, "Canvas");
  assert.strictEqual(CAP.lmsInfo("https://x.brightspace.com/d2l/lms/dropbox/user/folder_submit_files.d2l").platform, "Brightspace");
  assert.strictEqual(CAP.lmsInfo("https://bb.school.edu/webapps/blackboard/execute/x").platform, "Blackboard");
  assert.strictEqual(CAP.lmsInfo("https://example.com/"), null); assert.strictEqual(CAP.lmsInfo("javascript:alert(1)"), null);
  const r = CAP.fromShare({title: "Essay 2 - BIO101", text: "Due Oct 28 at 11:59pm", url: "https://school.instructure.com/courses/12/assignments/34"}, ctx);
  assert.strictEqual(r.drafts.length, 1); const d = r.drafts[0];
  assert.strictEqual(d.link, "https://school.instructure.com/courses/12/assignments/34"); assert.strictEqual(d.platform, "Canvas"); assert.strictEqual(d.due, "2026-10-28"); assert.strictEqual(d.courseId, "c1");
  const only = CAP.fromShare({url: "https://school.instructure.com/courses/12/assignments/34"}, ctx);
  assert.strictEqual(only.drafts[0].title, "Canvas link"); assert.ok(!only.confident); assert.ok(only.drafts[0].flags.includes("needsTitle"));
  const inText = CAP.fromShare({text: "hw 3 fri https://example.com/page"}, ctx); assert.strictEqual(inText.drafts[0].link, "https://example.com/page"); assert.strictEqual(inText.drafts[0].title, "Homework 3");
});
t("sanitizing: html stripped, control chars gone, caps applied", () => {
  const d = P("<img src=x onerror=alert(1)> hw 3 fri <script>x</script>"); assert.ok(!/[<>]/.test(d.title)); assert.strictEqual(d.due, "2026-10-09");
  assert.strictEqual(CAP.clean("a\u0000b‮c", 10), "abc"); assert.strictEqual(CAP.clean("x".repeat(500), 50).length, 50);
  assert.strictEqual(CAP.safeLink("javascript:alert(1)"), ""); assert.strictEqual(CAP.safeLink("https://u:p@x.com/"), ""); assert.strictEqual(CAP.safeLink("https://x.com/a b"), "");
});
t("URL params: valid, caps, allowlist, hash form, schemes", () => {
  let r = CAP.parseUrl("https://app.example/?capture=bio%20quiz%20fri%202pm&source=ios-shortcut&due=2026-10-09&course=BIO101&evil=1", {today: ctx.today});
  assert.ok(r.ok); assert.strictEqual(r.action, "text"); assert.strictEqual(r.params.text, "bio quiz fri 2pm"); assert.strictEqual(r.params.source, "ios-shortcut"); assert.ok(r.trustedSource); assert.strictEqual(r.params.due, "2026-10-09"); assert.strictEqual(r.ignored, 1);
  r = CAP.parseUrl("https://app.example/#capture=hw%203%20fri&source=siri"); assert.ok(r.ok); assert.strictEqual(r.params.text, "hw 3 fri");
  r = CAP.parseUrl("studyboard://add?title=Read%20ch%205&due=2026-10-12&hours=2&type=reading&source=shortcuts"); assert.ok(r.ok); assert.strictEqual(r.params.title, "Read ch 5"); assert.strictEqual(r.params.type, "Reading"); assert.strictEqual(r.params.hours, 2); assert.ok(r.trustedSource);
  assert.strictEqual(CAP.parseUrl("studyboard://capture?photo=1").action, "photo"); assert.strictEqual(CAP.parseUrl("https://a.b/?capture=photo").action, "photo");
  assert.strictEqual(CAP.parseUrl("https://a.b/?capture=1").action, "open"); assert.strictEqual(CAP.parseUrl("studyboard://capture").action, "open");
  assert.strictEqual(CAP.parseUrl("https://a.b/?share=1&title=T&text=x").action, "share");
  assert.ok(!CAP.parseUrl("javascript:alert(1)").ok); assert.ok(!CAP.parseUrl("studyboard://open?task=1").ok); assert.ok(!CAP.parseUrl("data:text/html,x").ok); assert.ok(!CAP.parseUrl("https://a.b/?x=1").ok);
  assert.ok(!CAP.parseUrl("https://u:p@a.b/?capture=x").ok); assert.ok(!CAP.parseUrl("https://a.b/?capture=" + "x".repeat(7000)).ok); assert.ok(!CAP.parseUrl(null).ok);
  r = CAP.parseUrl("https://a.b/?capture=" + encodeURIComponent("<b>hw</b> <script>alert(1)</script> fri" + "y".repeat(5000)) + "&due=2020-01-01&time=25:00&type=hax&hours=-3&source=evil&link=javascript:x&course=" + "c".repeat(200), {today: ctx.today});
  assert.ok(r.ok); assert.ok(!/[<>]/.test(r.params.text)); assert.ok(r.params.text.length <= 2000); assert.strictEqual(r.params.due, ""); assert.strictEqual(r.params.time, ""); assert.strictEqual(r.params.type, "");
  assert.strictEqual(r.params.hours, null); assert.strictEqual(r.params.source, "web"); assert.ok(!r.trustedSource); assert.strictEqual(r.params.link, ""); assert.strictEqual(r.params.course.length, 40);
  assert.strictEqual(CAP.parseUrl("https://a.b/?capture=x&due=2026-02-30").params.due, "");
  assert.strictEqual(CAP.parseUrl("https://a.b/?share=1&sw=abc123def").params.sw, "abc123def"); assert.strictEqual(CAP.parseUrl("https://a.b/?share=1&sw=../../x").params.sw, "");
});
t("rate limit: 10 a minute", () => {
  let now = 0; const rl = CAP.rateLimiter(10, 60000, () => now); let ok = 0;
  for (let i = 0; i < 15; i++) { now += 1000; if (rl.take()) ok++; } assert.strictEqual(ok, 10);
  now += 60000; assert.ok(rl.take());
});
t("queue keeps the newest 50", () => {
  let q = []; for (let i = 0; i < 60; i++) q = CAP.queuePush(q, i, 50); assert.strictEqual(q.length, 50); assert.strictEqual(q[0], 10); assert.strictEqual(q[49], 59);
});
t("inbox drafts are made to fit", () => {
  const d = CAP.sanitizeDraft({id: 7, title: "<b>Read ch 3</b>", dueDate: "2026-10-12", course: "bio101", type: "reading", hours: 500, link: "javascript:x", confidence: 0.4}, ctx);
  assert.strictEqual(d.title, "Read ch 3"); assert.strictEqual(d.courseId, "c1"); assert.strictEqual(d.type, "Reading"); assert.strictEqual(d.hours, null); assert.strictEqual(d.link, ""); assert.ok(!d.confident); assert.strictEqual(d.extId, "7");
  assert.strictEqual(CAP.sanitizeDraft({title: ""}, ctx), null); assert.strictEqual(CAP.sanitizeDraft(null, ctx), null); assert.strictEqual(CAP.sanitizeDraft({title: "x", due: "1999-01-01"}, ctx).due, "");
});
t("dedupe by normalized title + date", () => {
  const ex = [{title: "Lab Report 3", due: "2026-10-09"}, {title: "Read ch 1", due: ""}];
  const r = CAP.dedupe([{title: "lab report 3!", due: "2026-10-09"}, {title: "Lab report 3", due: "2026-10-16"}, {title: "The read ch 1", due: "2026-10-20"}, {title: "Quiz", due: "2026-10-09"}, {title: "quiz", due: "2026-10-09"}], ex);
  assert.deepStrictEqual(r.drafts.map(d => d.title), ["Lab report 3", "The read ch 1", "Quiz"]); assert.strictEqual(r.dups, 2);
});
// the photo model's answer
const vc = Object.assign({existing: [{title: "Problem set 4", due: "2026-10-16"}]}, ctx);
const it = (o) => Object.assign({title: "Lab report 3", dueDate: "2026-10-09", dueTime: "", course: "", type: "Lab", notes: "", confidence: 0.9}, o);
t("vision: good output passes, relative date kept, low confidence unchecked", () => {
  const g = CAP.gateVision({items: [it({course: "BIO101"}), it({title: "Midterm", dueDate: "2026-10-20", type: "Exam", confidence: 0.4})], rawText: "Lab report 3 due Friday\nMidterm Oct 20"}, vc);
  assert.strictEqual(g.items.length, 2); assert.strictEqual(g.items[0].courseId, "c1"); assert.ok(g.items[0].checked); assert.ok(!g.items[1].checked); assert.strictEqual(g.low, 1); assert.strictEqual(g.items[1].priority, "high");
});
t("vision: invented dates are removed (no date in the photo, or a different date)", () => {
  let g = CAP.gateVision({items: [it({title: "Read chapter 4", dueDate: "2026-10-15"})], rawText: "Read chapter 4"}, vc);
  assert.strictEqual(g.items[0].due, ""); assert.ok(g.items[0].flags.includes("invented"));
  g = CAP.gateVision({items: [it({title: "Midterm", dueDate: "2026-11-19", type: "Exam"})], rawText: "Midterm Nov 12"}, vc); assert.strictEqual(g.items[0].due, "");
  g = CAP.gateVision({items: [it({title: "Midterm", dueDate: "2026-11-12", type: "Exam"})], rawText: "Midterm Nov 12"}, vc); assert.strictEqual(g.items[0].due, "2026-11-12");
  g = CAP.gateVision({items: [it({dueDate: "2026-10-09", dueTime: "17:00"})], rawText: "Lab report 3 due Fri 5pm"}, vc); assert.strictEqual(g.items[0].time, "17:00");
  g = CAP.gateVision({items: [it({dueDate: "", dueTime: "17:00"})], rawText: "Lab report 3"}, vc); assert.strictEqual(g.items[0].time, "");
});
t("vision: past, far future, impossible dates and bad times", () => {
  let g = CAP.gateVision({items: [it({dueDate: "2025-01-10"})], rawText: "Jan 10"}, vc); assert.strictEqual(g.items[0].due, "");
  g = CAP.gateVision({items: [it({dueDate: "2031-01-10"})], rawText: "Jan 10"}, vc); assert.strictEqual(g.items[0].due, "");
  g = CAP.gateVision({items: [it({dueDate: "2026-02-31"})], rawText: "Feb 31"}, vc); assert.strictEqual(g.items[0].due, "");
  g = CAP.gateVision({items: [it({dueDate: "2026-10-01"})], rawText: "Oct 1"}, vc); assert.ok(g.items[0].flags.includes("past")); assert.ok(!g.items[0].checked);
  g = CAP.gateVision({items: [it({dueDate: "2026-10-09", dueTime: "25:99"})], rawText: "Fri"}, vc); assert.strictEqual(g.items[0].time, "");
  g = CAP.gateVision({items: [it({dueDate: "2026-10-09"})]}, vc); assert.ok(g.items[0].confidence <= 0.55, "no rawText: cannot verify");
});
t("vision: duplicates, generic, empty, over-long, cap of 20", () => {
  const g = CAP.gateVision({items: [it(), it({title: "LAB report 3."}), it({title: "Problem set 4", dueDate: "2026-10-16"}), it({title: "homework"}), it({title: "   "}), it({title: "x".repeat(300)}), null, "junk", it({title: "Quiz 2", dueDate: "2026-10-12", type: "Quiz"})], rawText: "Lab report 3 Fri\nProblem set 4 Oct 16\nQuiz 2 Oct 12"}, vc);
  assert.deepStrictEqual(g.items.map(d => d.title), ["Lab report 3", "Quiz 2"]); assert.ok(g.dropped.dup >= 2); assert.strictEqual(g.dropped.generic, 1); assert.strictEqual(g.dropped.long, 1); assert.ok(g.dropped.empty >= 2);
  const many = Array.from({length: 45}, (_, i) => it({title: "Task number " + i, dueDate: "2026-10-12"}));
  assert.strictEqual(CAP.gateVision({items: many, rawText: "Oct 12"}, vc).items.length, 20);
  assert.strictEqual(CAP.gateVision({items: [it({title: "Exam", course: "BIO101", type: "Exam"})], rawText: "Fri"}, vc).items[0].title, "BIO101 exam");
});
t("vision: non-JSON, fenced JSON, prose around JSON, wrong shape", () => {
  assert.ok(CAP.gateVision("sorry, I can't read that", vc).bad); assert.ok(CAP.gateVision(null, vc).bad); assert.ok(CAP.gateVision("", vc).bad);
  assert.strictEqual(CAP.gateVision("```json\n" + JSON.stringify({items: [it()], rawText: "Fri"}) + "\n```", vc).items.length, 1);
  assert.strictEqual(CAP.gateVision("Here: " + JSON.stringify({items: [it()], rawText: "Fri"}) + " done", vc).items.length, 1);
  assert.strictEqual(CAP.gateVision({items: "nope"}, vc).items.length, 0); assert.strictEqual(CAP.gateVision({items: [it({type: "Banana", title: "Lab report 3"})], rawText: "Fri"}, vc).items[0].type, "Lab");
  assert.strictEqual(CAP.gateVision({items: [it({title: "**Bold** <b>x</b>"})], rawText: "Fri"}, vc).items[0].title.includes("<"), false);
});
t("vision prompt and schema", () => {
  const u = CAP.visionUser(ctx, "due friday"), s = CAP.visionSystem();
  assert.match(u, /Saturday 2026-10-03/); assert.match(s, /Never invent/i); assert.match(s, /next <weekday>/); assert.deepStrictEqual(CAP.VISION_SCHEMA.required, ["items", "rawText"]);
  assert.ok(CAP.VISION_SCHEMA.properties.items.items.properties.dueDate && CAP.VISION_SCHEMA.properties.items.items.properties.confidence);
});
t("screenshot prompt and schema classify what the picture is", () => {
  const S = CAP.shotSystem();
  assert.match(S, /Never invent/i); assert.match(S, /syllabus/); assert.match(S, /timetable/); assert.match(S, /empty items array/i);
  assert.deepStrictEqual(CAP.SHOT_KINDS, ["tasks", "syllabus", "course", "notes", "other"]);
  assert.deepStrictEqual(CAP.SHOT_SCHEMA.properties.kind.enum, CAP.SHOT_KINDS); assert.ok(CAP.SHOT_SCHEMA.required.includes("kind"));
  assert.ok(CAP.SHOT_SCHEMA.properties.items && CAP.SHOT_SCHEMA.properties.rawText);
  assert.deepStrictEqual(CAP.VISION_SCHEMA.required, ["items", "rawText"]);
});
t("a typed year is read, a stray year is not confident (T1)", () => {
  [["exam dec 5 2027", "2027-12-05"], ["exam January 10, 2027", "2027-01-10"], ["essay 5 dec 2027", "2027-12-05"], ["essay dec 5, 2026", "2026-12-05"], ["hw oct 28 2026 5pm", "2026-10-28"]].forEach(([s, due]) => {
    const d = P(s); assert.strictEqual(d.due, due, s); assert.ok(!/20\d\d/.test(d.title), s + " -> " + d.title);
  });
  assert.strictEqual(P("exam dec 5 2027").title, "Exam"); assert.strictEqual(P("exam dec 5 2027").time, "");
  assert.ok(!P("essay 2027 fri").confident, "a leftover year asks first");
  assert.ok(P("essay 2027 fri").flags.includes("words"));
});
t("bare times without am/pm are never silently guessed (T2)", () => {
  const tm = s => { const d = P(s); return [d.time, d.flags.includes("ampm"), d.confident]; };
  // 24-hour forms are sure
  [["hw fri 17:00", "17:00"], ["hw fri 09:30", "09:30"], ["hw fri 00:15", "00:15"], ["hw fri 23:59", "23:59"], ["hw fri 13:05", "13:05"]].forEach(([s, t]) => assert.deepStrictEqual(tm(s).slice(0, 2), [t, false], s));
  // 1-6 is afternoon
  [["hw fri 5:30", "17:30"], ["hw fri 1:00", "13:00"], ["essay due 6:45 fri", "18:45"], ["hw fri by 4:15", "16:15"]].forEach(([s, t]) => assert.deepStrictEqual(tm(s).slice(0, 2), [t, false], s));
  // 7-12 are flagged, so the check shows; 11:59 reads as the usual deadline
  [["essay due 11:59 fri", "23:59"], ["hw fri 11:30", "11:30"], ["hw fri 7:00", "07:00"], ["hw fri 9:15", "09:15"], ["hw fri 12:30", "12:30"], ["hw fri at 10:00", "10:00"]].forEach(([s, t]) => {
    const r = tm(s); assert.strictEqual(r[0], t, s); assert.ok(r[1], s + " flagged"); assert.ok(!r[2], s + " not confident");
  });
  // am/pm and words stay sure
  assert.deepStrictEqual(tm("hw 3 fri 11:59pm"), ["23:59", false, true]); assert.deepStrictEqual(tm("hw 3 fri 9am"), ["09:00", false, true]); assert.strictEqual(P("hw fri noon").time, "12:00");
  assert.ok(P("hw 3 fri 5:30").confident);
});
t("ordinal-only dates and section numbers (T12)", () => {
  assert.strictEqual(P("essay due the 15th").due, "2026-10-15"); assert.strictEqual(P("essay due the 15th").title, "Essay");
  assert.strictEqual(P("essay due the 2nd").due, "2026-11-02", "a day already past this month means next month");
  assert.strictEqual(P("hw on the 3rd").due, "2026-10-03");
  assert.strictEqual(CAP.parseLine("hw the 31st", {today: "2026-11-04", courses}).due, "2026-12-31");
  assert.ok(!P("Homework 2.5 fri").flags.includes("words")); assert.ok(P("Homework 2.5 fri").confident);
  assert.ok(P("hw 10.28").flags.includes("words"), "a dotted month.day still asks");
});
t("a weekday said with the date, spelled-out days, and more ways to say when (today is Sun 2026-11-15)", () => {
  const c = {today: "2026-11-15", courses};
  const Q = s => CAP.parseLine(s, c);
  [["homework 2 due on friday oct 30", "2026-10-30", "Homework 2"], ["essay due friday nov 20", "2026-11-20", "Essay"], ["essay due fri, november 20th", "2026-11-20", "Essay"],
   ["essay due friday the 20th", "2026-11-20", "Essay"], ["essay due mon 11/23", "2026-11-23", "Essay"], ["essay due 23/11", "2026-11-23", "Essay"], ["quiz on the first", "2026-12-01", "Quiz"],
   ["quiz december first", "2026-12-01", "Quiz"], ["quiz the first of december", "2026-12-01", "Quiz"], ["report due nov thirtieth", "2026-11-30", "Report"],
   ["lab day after tomorrow", "2026-11-17", "Lab"], ["paper 3 days from now", "2026-11-18", "Paper"], ["paper a week from today", "2026-11-22", "Paper"],
   ["midterm wednesday december 2nd 2026 at 9am", "2026-12-02", "Midterm"], ["read the first chapter fri", "2026-11-20", "Read the First Chapter"], ["second draft fri", "2026-11-20", "Second Draft"]]
    .forEach(([s, due, title]) => { const d = Q(s); assert.strictEqual(d.due, due, s); assert.strictEqual(d.title, title, s); });
  assert.ok(Q("homework 2 due on friday oct 30").flags.includes("past"), "a date already gone by still asks");
  assert.ok(Q("essay due thursday nov 20").flags.includes("date"), "a weekday that doesn't match the date asks");
  assert.ok(!Q("essay due friday nov 20").flags.length, "a matching weekday and date is clear");
});
t("time estimates said many ways never stay in the title", () => {
  const c = {today: "2026-11-15", courses};
  [["homework 2 due on friday oct 30, 4 hrs long", 4, "Homework 2"], ["reading for 2 hours tomorrow", 2, "Reading"], ["project, takes about 1.5 hours of work, thu", 1.5, "Project"],
   ["study half an hour tonight", 0.5, "Study"], ["essay an hour long fri", 1, "Essay"], ["a 3-hour lab report mon", 3, "Lab Report"], ["hw 45 min long wed", 0.75, "Homework"], ["lab 2 hours fri", 2, "Lab"]]
    .forEach(([s, h, title]) => { const d = CAP.parseLine(s, c); assert.strictEqual(d.hours, h, s); assert.strictEqual(d.title, title, s); });
  assert.strictEqual(CAP.parseLine("office hours thu", c).hours, null, "office hours isn't a time estimate");
});
t("everyday subject names, next week, and the course word after read", () => {
  const cs = [{id: "o", code: "CHEM 2310", name: "Organic Chemistry I"}, {id: "e", code: "ENGL 2050", name: "Academic Writing"}, {id: "p", code: "PSYC 1010", name: "Intro to Psychology"}];
  const c = {today: "2026-11-27", courses: cs};
  const a = CAP.parseLine("orgo problem set 8 due thu 5pm", c); assert.strictEqual(a.courseId, "o"); assert.strictEqual(a.title, "Problem Set 8");
  const b = CAP.parseLine("english essay outline due dec 3 worth 10%", c); assert.strictEqual(b.courseId, "e"); assert.strictEqual(b.title, "Essay Outline"); assert.strictEqual(b.weight, 10);
  const q = CAP.parseLine("psych quiz 6 next week", c); assert.strictEqual(q.due, "2026-11-30", "next week is its Monday"); assert.ok(q.flags.includes("week") && !q.confident, "and is checked before it's added"); assert.strictEqual(q.title, "Quiz 6");
  assert.strictEqual(CAP.parseLine("read psych ch 14 pp. 45-80 by wed", c).title, "Read Chapter 14");
  assert.strictEqual(CAP.parseLine("study for orgo final 3h", c).title, "Study for Orgo Final", "a course word inside the title stays");
});
t("a time range is its start, and its numbers aren't the title's", () => {
  const c = {today: "2026-10-07", courses: []}, L = s => CAP.parseLine(s, c);
  [["exam fri 1-2pm", "Exam", "2026-10-09", "13:00"], ["midterm nov 3 2-3:30pm", "Midterm", "2026-11-03", "14:00"], ["final dec 12 8-10am", "Final", "2026-12-12", "08:00"], ["midterm nov 3 from 2pm to 3:30pm", "Midterm", "2026-11-03", "14:00"],
   ["quiz mon 11-12:30pm", "Quiz", "2026-10-12", "11:00"], ["quiz fri 9am-11am", "Quiz", "2026-10-09", "09:00"], ["exam oct 20 6 - 8pm", "Exam", "2026-10-20", "18:00"], ["class fri 9:30am to 10:45am", "Class", "2026-10-09", "09:30"]]
    .forEach(([s, title, due, time]) => assert.deepStrictEqual([L(s).title, L(s).due, L(s).time], [title, due, time], s));
  // a number before a dash that isn't a time
  [["exam 1 - 2pm friday", "Exam 1", "14:00"], ["cs 10 - 2pm friday", "Cs 10", "14:00"], ["hw 2-5pm friday", "Homework 2", "17:00"], ["hw 3 - 11:59pm fri", "Homework 3", "23:59"], ["chapters 1-3 due 8pm fri", "Chapters 1-3", "20:00"]]
    .forEach(([s, title, time]) => assert.deepStrictEqual([L(s).title, L(s).time], [title, time], s));
});
t("tonight at 8 is 8 PM; tomorrow at 8 is still asked about", () => {
  const c = {today: "2026-10-07", courses: []};
  const a = CAP.parseLine("hw due tonight at 8", c); assert.deepStrictEqual([a.due, a.time, a.flags.includes("ampm")], ["2026-10-07", "20:00", false]);
  assert.strictEqual(CAP.parseLine("hw tonight", c).time, "23:59");
  assert.ok(CAP.parseLine("hw tomorrow at 8", c).flags.includes("ampm"));
});
t("'the 3rd' is a date only where a date goes", () => {
  const c = {today: "2026-10-07", courses: []}, L = s => CAP.parseLine(s, c);
  assert.deepStrictEqual([L("finish the 3rd problem set by the 12th").title, L("finish the 3rd problem set by the 12th").due], ["3rd Problem Set", "2026-10-12"]);
  assert.strictEqual(L("turn in the 2nd draft on the 21st").due, "2026-10-21");
  assert.strictEqual(L("essay due the 15th").due, "2026-10-15"); assert.strictEqual(L("quiz on the 20th at 2pm").due, "2026-10-20");
});
t("hours and minutes together, and hours of something", () => {
  const c = {today: "2026-10-07", courses: []}, L = s => CAP.parseLine(s, c);
  [["lab report fri 1 hour 30 min", 1.5], ["lab report fri 1h30", 1.5], ["essay fri an hour and a half", 1.5], ["2 and a half hours of chem fri", 2.5], ["lab report fri 2h", 2], ["essay fri 90 min", 1.5]].forEach(([s, h]) => assert.strictEqual(L(s).hours, h, s));
  assert.strictEqual(L("2 and a half hours of chem fri").title, "Chem", "the word after 'of' is what the time is for");
});
t("pages make a reading only when nothing says it's written", () => {
  const c = {today: "2026-10-07", courses: []}, L = s => CAP.parseLine(s, c);
  assert.strictEqual(L("write 2 page response fri").type, "Assignment"); assert.strictEqual(L("read 20 pages fri").type, "Reading"); assert.strictEqual(L("20 pages of history fri").type, "Reading");
});
t("a task you already have: the same title and day in the same course, and still open if it has no day", () => {
  const D = (o) => Object.assign({title: "Quiz 1", due: "2026-10-09", courseId: "c1", flags: []}, o), dup = (d, ex) => CAP.dedupe([d], ex).dups === 1;
  assert.ok(dup(D(), [{title: "Quiz 1", due: "2026-10-09", courseId: "c1"}]), "same course");
  assert.ok(!dup(D(), [{title: "Quiz 1", due: "2026-10-09", courseId: "c2"}]), "another course's quiz isn't the same one");
  assert.ok(dup(D({courseId: ""}), [{title: "Quiz 1", due: "2026-10-09", courseId: "c2"}]), "no course said: checked as before");
  assert.ok(dup(D({due: ""}), [{title: "Quiz 1", due: "", courseId: "c1", done: false}]), "an open one with no day");
  assert.ok(!dup(D({due: ""}), [{title: "Quiz 1", due: "", courseId: "c1", done: true}]), "last month's finished one can be added again");
});
console.log(n + " capture tests passed");
