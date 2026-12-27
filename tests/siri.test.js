// node tests/siri.test.js
// Ask Siri: the on-device copy src/js/96-siri.js writes, and that the Swift side (ios-wrapper/native/SBSiriData.swift) reads the same keys
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = require("../scripts/app-files").source();
const a = src.indexOf("/* SIRI-START"), b = src.indexOf("/* SIRI-PURE-END */");
assert.ok(a > 0 && b > a && src.indexOf("/* SIRI-END */") > b, "markers present");
// the app's own rule for finishing a task and bringing it back (01-i18n.js)
const rule = /const MILESTONE = [^\n]*\n(?:\/\/[^\n]*\n)*function setTaskStatus\([\s\S]*?\n\}\n/.exec(src); assert.ok(rule, "setTaskStatus");
const {siriSnapshot, siriUpdated, siriLibrary, siriChunks, SIRI_LIB_CHARS} = new Function(rule[0] + src.slice(a, b) + "; return {siriSnapshot, siriUpdated, siriLibrary, siriChunks, SIRI_LIB_CHARS};")();
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };

const courses = [{id: "c1", name: "Biology", code: "BIO 101", room: "Room 204", instructor: "Dr. Ana Ruiz", office: "Tue 2–3 PM · Room 5", credits: 4,
  canvas: {ou: "9", staff: [{name: "Dr. Ana Ruiz", email: "aruiz@school.edu", role: "Instructor"}, {name: "Sam Lee", email: "not an email", role: "TA"}, {name: "dr. ana ruiz", role: "Instructor"}]}}, {id: "c2", name: "Chemistry", code: "", room: ""}, {id: "c3", name: "Old", archived: true}];
const tasks = [
  {id: "t1", title: "Lab report", courseId: "c1", type: "Assignment", due: "2026-11-06", time: "17:00", status: "todo"},
  {id: "t2", title: "Midterm", courseId: "c2", type: "Exam", due: "2026-09-01", time: "", status: "done", doneAt: 5, mark: {got: 45, outOf: 50}},
  {id: "t3", title: "Essay", courseId: "c1", due: "2026-11-04", time: "", status: "todo"},
  {id: "t4", title: "Prep session", courseId: "c1", due: "2026-11-05", status: "todo", prepFor: "t2"},
  {id: "t5", title: "Step 1", courseId: "c1", due: "2026-11-05", status: "todo", breakdownOf: "t1"},
  {id: "t6", title: "Ancient done", courseId: "c1", due: "2025-01-01", status: "done"},
  {id: "t7", title: "No date <b>x</b>\u0007", courseId: "gone", status: "todo"}
];
const base = over => Object.assign({now: 1762300000000, today: "2026-11-03", grades: true, tasks, courses, courseLabel: c => c.code || c.name,
  gradeItems: [{id: "t2", pct: 90, mark: "45/50", letter: "A-"}],
  courseGrade: c => c.id === "c2" ? {pct: 90, letter: "A-", marked: 25} : null,
  timesText: c => c.id === "c1" ? "Mon, Wed · 10–10:50 AM" : "",
  events: [{id: "e1", title: "Study group", courseId: "c1", label: "Meeting", date: "2026-11-06", start: "19:00", end: "20:30", allDay: false, where: "Library room 3", notes: "Bring chapter 4 questions"},
    {id: "e2", title: "Career fair", courseId: "", date: "2026-11-10", allDay: true, where: "Gym"}, {id: "e3", title: "", date: "2026-11-10"}],
  classes: [{courseId: "c1", kind: "Lecture", date: "2026-11-05", start: "10:00", end: "10:50", where: "Room 204"}, {courseId: "c1", kind: "Lab", date: "2026-11-04", start: "14:00", end: "16:00", where: ""}, {courseId: "c3", kind: "Lecture", date: "2026-11-04", start: "09:00", end: "10:00"}, {courseId: "c1", date: "bad", start: "1", end: "2"}]
}, over || {});

t("open work first by due date, then marked or recent done work; prep sessions, breakdown steps and old done work left out", () => {
  const s = siriSnapshot(base());
  assert.deepStrictEqual(s.tasks.map(x => x.id), ["t3", "t1", "t7", "t2"]);
  assert.strictEqual(s.v, 1); assert.strictEqual(s.at, 1762300000000);
});
t("marks and course grades are there when allowed", () => {
  const s = siriSnapshot(base());
  assert.deepStrictEqual(s.tasks.find(x => x.id === "t2").mark, {pct: 90, text: "45/50", letter: "A-"});
  assert.deepStrictEqual(s.courses.find(x => x.id === "c2").grade, {pct: 90, letter: "A-", marked: 25});
  assert.strictEqual(s.grades, true);
});
t("with grades off, no mark or grade is in the copy at all", () => {
  const s = siriSnapshot(base({grades: false})), j = JSON.stringify(s);
  assert.strictEqual(s.grades, false);
  assert.ok(!/"mark"|"grade"|45\/50|"pct"/.test(j), j);
  assert.ok(!s.tasks.some(x => x.id === "t2"), "an old done task kept only for its mark is left out too");
});
t("archived courses, and classes of unknown courses or with bad times, are dropped; classes sorted", () => {
  const s = siriSnapshot(base());
  assert.deepStrictEqual(s.courses.map(c => c.id), ["c1", "c2"]);
  assert.deepStrictEqual(s.classes.map(c => c.date + " " + c.start), ["2026-11-04 14:00", "2026-11-05 10:00"]);
  assert.strictEqual(s.courses[0].times, "Mon, Wed · 10–10:50 AM");
});
t("text is cleaned: no tags or control characters; a course that's gone is blank", () => {
  const x = siriSnapshot(base()).tasks.find(y => y.id === "t7");
  assert.strictEqual(x.title, "No date b x /b"); assert.strictEqual(x.course, ""); assert.strictEqual(x.due, ""); assert.strictEqual(x.time, "");
});
t("where a course stands goes in only with grades on", () => {
  const st = c => c.id === "c1" ? "BIO 101: current 84% (B). For each letter, on the remaining 40%: A (90%): needs 99% on the rest" : "";
  assert.ok(/needs 99%/.test(siriSnapshot(base({standing: st})).courses[0].standing));
  assert.ok(!("standing" in siriSnapshot(base({standing: st, grades: false})).courses[0]));
});
t("a throwing grade or times helper doesn't break the copy", () => {
  const s = siriSnapshot(base({courseGrade: () => { throw new Error("x"); }, timesText: () => { throw new Error("y"); }}));
  assert.strictEqual(s.courses.length, 2); assert.ok(!s.courses.some(c => c.grade));
});
t("size stays bounded with thousands of tasks", () => {
  const many = Array.from({length: 3000}, (_, i) => ({id: "m" + i, title: "Task " + i + " ".repeat(5) + "x".repeat(300), courseId: "c1", due: "2026-12-01", status: "todo"}));
  const s = siriSnapshot(base({tasks: many}));
  assert.strictEqual(s.tasks.length, 600); assert.ok(s.tasks[0].title.length <= 140); assert.ok(JSON.stringify(s).length < 1500000);
});

t("the copy says when a task was made and finished, and whether it's high priority", () => {
  const s = siriSnapshot(base({tasks: [{id: "a", title: "A", courseId: "c1", status: "done", doneAt: 77, created: 5, priority: "urgent", due: "2026-11-01"}, {id: "b", title: "B", status: "todo", doneAt: 9, priority: "low"}]}));
  const A = s.tasks.find(x => x.id === "a"), B = s.tasks.find(x => x.id === "b");
  assert.deepStrictEqual([A.created, A.doneAt, A.flag], [5, 77, true]);
  assert.deepStrictEqual([B.created, B.doneAt, B.flag], [0, 0, false], "an open task has no done time even if an old one lingers");
});

// Changes Siri makes on iOS 27 ("mark it done", "move it to Monday"), applied when the app opens
const task = {id: "t1", title: "Essay", courseId: "c1", due: "2026-11-06", time: "17:00", start: "2026-11-01", status: "todo", priority: "med"};
const ok = id => id === "c2";
t("Siri changes: done, not done, and no change at all", () => {
  const d = siriUpdated(task, {done: true}, 123, ok);
  assert.deepStrictEqual([d.status, d.doneAt, d.pct], ["done", 123, 100]);
  const back = siriUpdated(d, {done: false}, 200, ok);
  assert.strictEqual(back.status, "todo"); assert.ok(!("doneAt" in back));
  assert.strictEqual(siriUpdated(task, {done: false}, 1, ok), null, "nothing to do");
  assert.strictEqual(siriUpdated(task, {}, 1, ok), null);
  assert.strictEqual(task.status, "todo", "the original is never changed");
});
t("Siri changes: an exam's percent is how ready you feel, so finishing it (or not) leaves it; a task brought back isn't at 100%", () => {
  ["Exam", "Quiz"].forEach(type => {
    const ex = Object.assign({}, task, {type, pct: 40}), d = siriUpdated(ex, {done: true}, 123, ok);
    assert.deepStrictEqual([d.status, d.doneAt, d.pct], ["done", 123, 40]);
    assert.deepStrictEqual((x => [x.status, x.pct])(siriUpdated(d, {done: false}, 200, ok)), ["todo", 40]);
    assert.ok(!(siriUpdated(Object.assign({}, task, {type}), {done: true}, 123, ok).pct > 0), "never said: still not said");
  });
  const lab = Object.assign({}, task, {type: "Lab", pct: 30}), d = siriUpdated(lab, {done: true}, 123, ok);
  assert.strictEqual(d.pct, 100); assert.strictEqual(siriUpdated(d, {done: false}, 200, ok).pct, 0);
});
t("Siri changes: a new day keeps the time; a new time replaces it; start never after due; clearing the date", () => {
  assert.deepStrictEqual((x => [x.due, x.time])(siriUpdated(task, {due: "2026-11-09"}, 1, ok)), ["2026-11-09", "17:00"]);
  assert.deepStrictEqual((x => [x.due, x.time])(siriUpdated(task, {due: "2026-11-09", time: "09:30"}, 1, ok)), ["2026-11-09", "09:30"]);
  assert.strictEqual(siriUpdated(task, {due: "2026-10-30"}, 1, ok).start, "2026-10-30");
  assert.deepStrictEqual((x => [x.due, x.time])(siriUpdated(task, {clearDue: true}, 1, ok)), ["", ""]);
  assert.strictEqual(siriUpdated(task, {due: "friday"}, 1, ok), null, "only real dates");
});
t("Siri changes: title, priority and course (only courses that exist; inbox means no course)", () => {
  assert.strictEqual(siriUpdated(task, {title: "  Essay <b>draft</b>  "}, 1, ok).title, "Essay b draft /b");
  assert.strictEqual(siriUpdated(task, {flagged: true}, 1, ok).priority, "high");
  assert.strictEqual(siriUpdated(Object.assign({}, task, {priority: "urgent"}), {flagged: true}, 1, ok), null, "urgent stays urgent");
  assert.strictEqual(siriUpdated(Object.assign({}, task, {priority: "high"}), {flagged: false}, 1, ok).priority, "med");
  assert.strictEqual(siriUpdated(task, {course: "c2"}, 1, ok).courseId, "c2");
  assert.strictEqual(siriUpdated(task, {course: "nope"}, 1, ok), null);
  assert.strictEqual(siriUpdated(task, {course: "inbox"}, 1, ok).courseId, "");
});

t("Today's Plan and the focus length go in the copy, with only real planned items", () => {
  const plan = {hours: 3, doneHours: 0.5, items: [{id: "t1", title: "Lab report", courseId: "c1", hours: 0.75}, {id: "study:t2", title: "Study for Midterm", courseId: "gone", hours: 1.5}, {id: "x", title: "Nothing today", courseId: "c1", hours: 0}]};
  const s = siriSnapshot(base({plan, focusMins: 25}));
  assert.deepStrictEqual(s.plan, {day: "2026-11-03", mins: 180, done: 30, items: [{id: "t1", title: "Lab report", course: "c1", mins: 45}, {id: "study:t2", title: "Study for Midterm", course: "", mins: 90}]});
  assert.strictEqual(s.focus, 25);
  const none = siriSnapshot(base());
  assert.ok(!("plan" in none) && !("focus" in none), "left out when the plan couldn't be worked out");
});
// The Swift Codable types read every key the page writes (and "where" through its CodingKey)
t("course details from the school: teacher, teaching team with school emails, office hours, credits", () => {
  const s = siriSnapshot(base()), c1 = s.courses.find(c => c.id === "c1"), c2 = s.courses.find(c => c.id === "c2");
  assert.deepStrictEqual([c1.instructor, c1.office, c1.credits], ["Dr. Ana Ruiz", "Tue 2–3 PM · Room 5", 4]);
  assert.deepStrictEqual(c1.staff, [{name: "Dr. Ana Ruiz", role: "Instructor", email: "aruiz@school.edu"}, {name: "Sam Lee", role: "TA"}], "the team once each, and only real emails");
  assert.ok(!("instructor" in c2) && !("staff" in c2) && !("office" in c2) && !("credits" in c2), "nothing made up for a course without them");
  const many = siriSnapshot(base({courses: [{id: "c9", name: "Big", bb: {staff: Array.from({length: 20}, (_, i) => ({name: "Person " + i, role: "TA"}))}}]})).courses[0];
  assert.strictEqual(many.staff.length, 6, "at most 6 people per course");
});
t("calendar events go in the copy with where they are and their notes", () => {
  const s = siriSnapshot(base());
  assert.deepStrictEqual(s.events, [{id: "e1", title: "Study group", course: "c1", kind: "Meeting", date: "2026-11-06", start: "19:00", end: "20:30", where: "Library room 3", notes: "Bring chapter 4 questions"},
    {id: "e2", title: "Career fair", course: "", kind: "", date: "2026-11-10", start: "", end: "", where: "Gym"}]);
  assert.ok(!("events" in siriSnapshot(base({events: []}))), "none: no key (older copies have none either)");
});
const libBase = over => Object.assign({now: 1762300000000, grades: true, courses: [{id: "c1", name: "Biology", code: "BIO 101"}, {id: "c9", name: "Old Course", archived: true}],
  tasks: [{id: "t1", title: "Lab report", courseId: "c1", type: "Assignment", due: "2026-11-06", time: "17:00", status: "todo", notes: "Use the template", checklist: [{text: "Graph", done: true}, {text: "Discussion"}]},
    {id: "t2", title: "Midterm", courseId: "c1", type: "Exam", due: "2026-10-01", status: "done"}, {id: "t3", title: "Step", breakdownOf: "t1"}],
  gradeItems: [{id: "t2", pct: 88, mark: "44/50", letter: "B+"}],
  fbText: (t, marks) => t.id === "t2" ? (marks ? "Mark: 44 / 50. " : "") + "Comment from Dr. Ruiz: Great work on question 3." : "",
  notes: [{id: "n1", text: "# Mitosis\nCells divide in prophase, metaphase, anaphase and telophase.", courseId: "c1"}, {id: "n2", text: "Whiteboard 1", board: true, typed: "Krebs cycle makes NADH", courseId: "c1"}, {id: "n3", text: ""}],
  events: [{id: "e1", title: "Study group", courseId: "c1", label: "Meeting", date: "2026-11-06", start: "19:00", end: "20:30", where: "Library room 3", notes: "Bring chapter 4"}, {id: "e4", title: "Yoga", date: "2026-11-02", start: "07:00", end: "08:00", repeat: {days: ["mon", "wed"], until: "2026-12-20"}}],
  files: [{id: "f1", name: "Lecture 5.pdf", courseId: "c1", desc: "Cell cycle slides", summary: {overview: "The cell cycle", keyPoints: ["G1, S, G2, M"], keyTerms: [{term: "Cyclin", definition: "a regulator protein"}]}, updated: 5}, {id: "f2", name: "Old.pdf", courseId: "c9", updated: 9}, {id: "f3", name: "Site", kind: "link", url: "https://khanacademy.org/x"}],
  chunks: [{fid: "f1", label: "Page", page: 3, part: 1, text: "Checkpoints stop the cycle when DNA is damaged."}, {fid: "f2", label: "Page", page: 1, part: 1, text: "Old text"}, {fid: "gone", page: 1, part: 1, text: "orphan"}],
  lectures: [{fid: "f1", part: 2, text: "Today we talk about cyclins."}],
  decks: [{id: "d1", name: "Bio terms", courseId: "c1", cards: [{id: "k1", front: "Cyclin?", back: "A protein"}]}],
  lms: [{site: "Canvas", news: [{courseId: "c1", title: "Lab moved", text: "Thursday's lab is in room 12.", date: "2026-11-01T10:00:00Z"}], syl: [{courseId: "c1", text: "Late work loses 10% a day."}]}],
  courseLabel: c => c.code || c.name, daysLabel: d => d.join("/")}, over || {});
t("the library: notes, whiteboards, events, tasks with the school's feedback, announcements, syllabi, files, cards, file pages, lectures", () => {
  const L = siriLibrary(libBase()), by = k => L.docs.filter(d => d.k === k);
  assert.strictEqual(L.v, 1); assert.strictEqual(L.grades, true);
  assert.deepStrictEqual(L.docs.map(d => d.k), ["note", "board", "event", "event", "task", "task", "news", "syllabus", "file", "file", "file", "card", "page", "page", "lecture"], "kinds in order, archived course last in its kind; empty notes, steps and orphan pages left out");
  assert.strictEqual(by("note")[0].t, "Mitosis"); assert.ok(/prophase/.test(by("note")[0].x) && by("note")[0].s === "Note in BIO 101");
  assert.ok(by("board")[0].x === "Krebs cycle makes NADH" && by("board")[0].t === "Whiteboard 1");
  const ev = by("event")[0]; assert.ok(/When: 2026-11-06, 19:00 to 20:30/.test(ev.x) && /Where: Library room 3/.test(ev.x) && /Notes: Bring chapter 4/.test(ev.x) && ev.d === "2026-11-06" && ev.c === "c1");
  assert.ok(/Every mon\/wed from 2026-11-02 until 2026-12-20, 07:00 to 08:00/.test(by("event")[1].x) && !by("event")[1].d, "a repeating event says when it repeats");
  const lab = by("task").find(d => d.id === "t1"), mid = by("task").find(d => d.id === "t2");
  assert.ok(/Due: 2026-11-06 17:00/.test(lab.x) && /Steps: \[done\] Graph; Discussion/.test(lab.x) && /Notes: Use the template/.test(lab.x));
  assert.ok(/Mark: 44\/50 \(88%, B\+\)/.test(mid.x) && /Comment from Dr. Ruiz: Great work/.test(mid.x), "the mark and the teacher's comment");
  assert.ok(by("news")[0].d === "2026-11-01" && /room 12/.test(by("news")[0].x) && /on Canvas/.test(by("news")[0].s));
  assert.ok(/10% a day/.test(by("syllabus")[0].x) && by("syllabus")[0].t === "BIO 101 syllabus");
  const f1 = by("file").find(d => d.id === "f1"); assert.ok(/Cyclin: a regulator protein/.test(f1.x) && /About: Cell cycle slides/.test(f1.x));
  assert.ok(/khanacademy\.org/.test(by("file").find(d => d.id === "f3").x));
  assert.strictEqual(by("page")[0].s, "Lecture 5.pdf, page 3", "a file page says which page");
  assert.strictEqual(by("page")[1].id, "f2:1:1", "the archived course's file after the active one's");
  assert.ok(/Q: Cyclin\?\nA: A protein/.test(by("card")[0].x));
  assert.ok(by("lecture")[0].s.includes("part 2"));
});
t("the library leaves out marks and scores when grades are off", () => {
  const L = siriLibrary(libBase({grades: false})), j = JSON.stringify(L);
  assert.ok(!/44\/50|88%|Mark:/.test(j), "no marks"); assert.ok(/Great work/.test(j), "the teacher's comment is still there");
});
t("the library stays under its size, most useful kinds first", () => {
  const big = "word ".repeat(300), chunks = Array.from({length: 20000}, (_, k) => ({fid: "f1", label: "Page", page: k + 1, part: 1, text: big}));
  const L = siriLibrary(libBase({chunks}));
  const size = L.docs.reduce((a, d) => a + d.x.length + (d.t || "").length + (d.s || "").length + 40, 0);
  assert.ok(size <= SIRI_LIB_CHARS, "within the budget: " + size);
  assert.strictEqual(L.docs.filter(d => d.k === "page" && d.id.startsWith("f1:")).length, 160, "at most 160 passages from one file");
  assert.ok(L.docs.some(d => d.k === "lecture") && L.docs.some(d => d.k === "note"), "a big file doesn't push out the rest");
  const long = siriLibrary(libBase({notes: [{id: "n9", text: "Sentence about cells. ".repeat(400)}]})).docs.filter(d => d.k === "note");
  assert.ok(long.length > 3 && long.every(d => d.x.length <= 1600) && long[1].id === "n9#1" && /part 2/.test(long[1].s), "a long note is split into passages");
});
t("passages are cut at sentences", () => {
  const p = siriChunks("One sentence here. ".repeat(200), 300);
  assert.ok(p.length > 5 && p.every(x => x.length <= 300 && /\.$/.test(x)), p[0]);
});
t("SBSiriData.swift decodes the same keys", () => {
  const sw = fs.readFileSync(path.join(__dirname, "..", "ios-wrapper", "native", "SBSiriData.swift"), "utf8");
  const s = siriSnapshot(base({plan: {hours: 1, doneHours: 0, items: [{id: "t1", title: "Lab report", courseId: "c1", hours: 1}]}, focusMins: 25})), keys = new Set();
  const walk = o => { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") for (const k of Object.keys(o)) { keys.add(k); walk(o[k]); } };
  walk(s);
  for (const k of keys) {
    if (k === "where") { assert.ok(/case place = "where"/.test(sw), "where -> place"); continue; }
    assert.ok(new RegExp("\\bvar " + k + ":").test(sw), "Swift has var " + k);
  }
  assert.ok(/fileName = "studyboard-siri\.json"/.test(sw));
});
t("the bridge, plugin and intents are wired up", () => {
  const root = path.join(__dirname, ".."), rd = p => fs.readFileSync(path.join(root, p), "utf8");
  assert.ok(/native\.siriData = \{/.test(rd("ios-wrapper/native-bridge.js")) && /plugin\("StudyboardSiriData"\)/.test(rd("ios-wrapper/native-bridge.js")));
  assert.ok(/jsName = "StudyboardSiriData"/.test(rd("ios-wrapper/native/StudyboardPlugins.swift")));
  assert.ok(/"StudyboardSiriDataPlugin"/.test(rd("ios-wrapper/native/MainViewController.swift")) && /"StudyboardSiriDataPlugin"/.test(rd("scripts/ios-stage.js")));
  const sc = rd("ios-wrapper/native/StudyboardShortcuts.swift"), shortcuts = (sc.match(/AppShortcut\(/g) || []).length;
  assert.ok(shortcuts <= 10, "at most 10 App Shortcuts, has " + shortcuts);
  for (const i of ["AddTaskIntent", "WhatsDueIntent", "AssignmentDueIntent", "CourseGradeIntent", "AskStudyboardIntent", "ClassTimeIntent", "TodayPlanIntent", "StartFocusIntent", "FocusControlIntent", "MarkTaskDoneIntent"]) assert.ok(sc.includes(i + "()"), i);
  // "Ask Studyboard..." leads only to the open question (no other shortcut's phrase starts with it)
  const askPhrases = sc.match(/^\s*"Ask \\\(\.applicationName\)[^"\n]*"/gm) || [];
  assert.ok(askPhrases.length >= 1 && sc.indexOf("AskStudyboardIntent()") < sc.indexOf(askPhrases[0]) && !/"Ask \\\(\.applicationName\) (for|when)/.test(sc), "Ask phrases belong to Ask Studyboard");
  // Ask Studyboard: not marked iOS 26 (the shortcuts list runs on every iOS), only its model call is; the on-device model only
  const ai = rd("ios-wrapper/native/StudyboardAskAI.swift");
  assert.ok(!/@available\(iOS 26\.0, \*\)\s*struct AskStudyboardIntent/.test(ai) && /if #available\(iOS 26\.0, \*\) \{ said = await SBAskAI\.answer/.test(ai), "Ask Studyboard works on every iOS the app supports");
  assert.ok(!/PrivateCloudCompute/.test(ai) && /requiresAuthentication/.test(ai), "Ask Studyboard never uses the cloud, and asks for unlock");
  // the name Siri says: two words
  const pl = rd("ios-wrapper/Info.plist.additions.plist");
  assert.ok(/<key>CFBundleSpokenName<\/key>\s*<string>Study board<\/string>/.test(pl) && /INAlternativeAppNamePronunciationHint/.test(pl), "spoken name and alternative name are set");
  // and Studyboard's own replies say it through SBSay.name (no "Studyboard" written straight into what Siri says)
  assert.ok(/static let name = "Study\\u\{200A\}board"/.test(rd("ios-wrapper/native/SBSiriData.swift")), "SBSay.name is the two-word spoken name");
  for (const f of ["AddTaskIntent", "StudyboardAskIntents", "StudyboardAskAI", "StudyboardPlanIntents", "StudyboardReminders27"]) {
    const sw = rd("ios-wrapper/native/" + f + ".swift").split("\n").filter(l => !/^\s*\/\//.test(l) && !/LocalizedStringResource|IntentDescription|Summary\(|shortTitle|AppShortcut|title:/.test(l));
    const bad = sw.filter(l => /IntentDialog\(|static let (noData|gradesOff|notReady|failed|needsNewer)|\bs = /.test(l) && /Studyboard(?!Intent|AI|Entities)/.test(l.replace(/\\\(SBSay\.name\)/g, "")));
    assert.deepStrictEqual(bad, [], f + " says the name through SBSay.name");
  }
  assert.ok(/What's my next class in/.test(sc), "next class is a Class Times phrase");
  // the timer: Siri's start reaches the page's timer, and the bridge passes it on
  assert.ok(/"start"\]\.indexOf\(x\.a\)/.test(rd("ios-wrapper/native-bridge.js")) && /a === "start"/.test(src), "start action handled");
  assert.ok(/SBFocusMirror\.save/.test(rd("ios-wrapper/native/FocusActivity/StudyboardFocusActivityPlugin.swift")), "the app saves the timer for Siri");
  // every phrase names the app, and holds at most one parameter
  for (const p of sc.match(/^\s*"[^"\n]*"/gm).filter(x => /\\\(/.test(x))) {
    assert.ok(p.includes("\\(.applicationName)"), "phrase names the app: " + p.trim());
    assert.ok((p.match(/\\\(\\\.\$/g) || []).length <= 1, "one parameter: " + p.trim());
  }
  for (const m of ["drainUpdates", "ackUpdates"]) { assert.ok(rd("ios-wrapper/native/StudyboardPlugins.swift").includes(`CAPPluginMethod(name: "${m}"`), m); assert.ok(rd("ios-wrapper/native-bridge.js").includes(m + ": function"), m); }
  // iOS 27: the Reminders App Schema, with what Xcode 27.2 said it requires
  const r = rd("ios-wrapper/native/StudyboardReminders27.swift");
  for (const x of ["@AppEntity(schema: .reminders.reminder)", "@AppEntity(schema: .reminders.list)", "@AppEntity(schema: .reminders.section)", "@AppEntity(schema: .reminders.locationTrigger)",
    "@AppEnum(schema: .reminders.listType)", "@AppEnum(schema: .reminders.locationTriggerEvent)", "@AppIntent(schema: .reminders.createReminder)", "@AppIntent(schema: .reminders.updateReminder)",
    "var dueDate: DateComponents?", "var isFlagged: Bool?", "var list: SBCourseList\n", "var tags: Set<String>\n", "case standard", "case arrive", "case depart", "var place: PlaceDescriptor"])
    assert.ok(r.includes(x.replace(/\\n/g, "\n")), "Reminders27 has " + x);
  assert.strictEqual((r.match(/@available\(iOS 27\.0, \*\)/g) || []).length, (r.match(/^(struct|enum|extension) SB(?!Remind\b)/gm) || []).length, "every iOS 27 type is marked iOS 27");
  const ask = rd("ios-wrapper/native/StudyboardAskIntents.swift");
  assert.strictEqual((ask.match(/authenticationPolicy: IntentAuthenticationPolicy = \.requiresAuthentication/g) || []).length, 2, "both grade intents ask for unlock");
});
console.log(`\n${n} siri tests passed`);
