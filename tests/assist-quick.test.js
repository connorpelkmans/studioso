// node tests/assist-quick.test.js
// Ask's quick steps on a computer's own AI (src/js/98-assist.js): what "remove…", "move…" and "add…" do from the words alone, and what a
// change the AI proposes does to the item. Runs the app's own file (and 98-truth.js) with stand-ins for the rest.
"use strict";
const assert = require("assert"), fs = require("fs"), path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, "../src/js", f), "utf8");
const src = read("98-assist.js"), truth = read("98-truth.js"), cal = read("01-calendar.js"), comp = read("98-companion-tab.js");
let n = 0; const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); }, ok = (c, m) => { n++; assert(c, m); };
const TODAY = "2026-11-16";   // a Monday
const pad = x => String(x).padStart(2, "0"), parse = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, addDays = (s, k) => { const d = parse(s); d.setDate(d.getDate() + k); return iso(d); };
const clone = o => JSON.parse(JSON.stringify(o)), dayDiff = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);

function app(extra){
  const T = (id, title, type, due, more) => [id, Object.assign({id, title, type, due, start: addDays(due, -3), time: "", status: "todo", priority: "med", courseId: "c1", notes: ""}, more)];
  const state = {courses: {c1: {id: "c1", name: "World History", code: "HIST 101"}}, decks: {}, notes: {}, files: {},
    tasks: Object.fromEntries([T("t1", "History Essay", "Assignment", "2026-11-25", {start: "2026-11-20"}), T("t2", "Bio Quiz", "Quiz", "2026-11-23"), T("t3", "Lab Report", "Assignment", "2026-11-27")].concat((extra || []).map(x => T(...x)))),
    events: {e1: {id: "e1", title: "Study Group", date: "2026-11-18", start: "10:00", end: "11:00", allDay: false, repeat: null, exdates: [], moved: {}},
      e2: {id: "e2", title: "Choir", date: "2026-09-09", start: "18:00", end: "19:30", allDay: false, repeat: {days: [3], every: 1, until: "2026-12-16"}, exdates: ["2026-10-14"], moved: {"2026-10-21": {date: "2026-10-23", start: "18:00", end: "19:30"}}},
      e3: {id: "e3", title: "Ski Trip", date: "2026-12-11", endDate: "2026-12-13", start: "", end: "", allDay: true, repeat: null, exdates: [], moved: {}}}};
  state.decks.d1 = {id: "d1", name: "Heart", cards: [], aiQuizzes: [{id: "z1", title: "Valves", questions: [{id: "q1", type: "single", stem: "Which valve?", options: ["Mitral", "Aortic", "Tricuspid", "Pulmonary"], correct: [3]}]}]};
  const window = {}, done = [], g = {window, state, document: {getElementById: () => null, querySelector: () => null, hidden: true}, localStorage: {getItem: () => null, setItem(){}}, navigator: {onLine: true}, ui: {tab: "companion"}, dlg: {open: false},
    hook(){}, setTimeout: () => 0, clearTimeout(){}, requestAnimationFrame(){}, parse, addDays, clone, dayDiff, isDate: x => /^\d{4}-\d\d-\d\d$/.test(x || ""), realDate: () => true, isArchived: () => false, todayISO: () => TODAY, fmtDate: d => d, fmtShort: d => d,
    fmtTime: t => t, MILESTONE: t => /Exam|Quiz/.test(t), TYPES: ["Assignment", "Exam", "Quiz", "Reading", "Project", "Lab", "Study", "Other"], courseLabel: c => c.code || c.name, courseOf: id => state.courses[id], courseMeetings: () => [], newTask: f => Object.assign({id: "new", status: "todo"}, f),
    tasksArr: () => Object.values(state.tasks), coursesArr: () => Object.values(state.courses), decksArr: () => Object.values(state.decks), notesArr: () => [], eventsArr: () => Object.values(state.events), noteBoards: () => [], noteBoardOf: () => "", EV_LABEL_CLASS: {}, schSchool: null,
    applyChanges: (ch, label) => { done.push(...ch); ch.forEach(c => { const m = {task: "tasks", event: "events", deck: "decks"}[c.kind]; if (c.after) state[m][c.id] = c.after; else delete state[m][c.id]; }); }, render(){},
    aiOnDevice: () => true, aiCall: async () => { throw Object.assign(new Error("no AI here"), {code: "nokey"}); }, toast(){}, console: {log(){}, warn(){}}, PLAN: undefined, undoStack: [], pomo: {running: false, left: 0}, CSS: {escape: x => x}, STREAK_HIDDEN: true};
  // the calendar's own times and occurrences
  const occ = cal.slice(cal.indexOf("function schOccurrencesNow("), cal.indexOf("\nconst occWhen")), hours = cal.split("\n").filter(l => /^const (minToT|tToMin|wkDiff) /.test(l)).join("\n");
  const K = Object.keys(g); Object.assign(g, new Function("pad", ...K, `const mondayOf = d => addDays(d, -((parse(d).getDay() + 6) % 7)), DISC_KIND = /x/;\n${hours}\n${occ}\nreturn {minToT, tToMin, wkDiff, schOccurrences: (a, b) => schOccurrencesNow(a, b)};`)(pad, ...K.map(k => g[k])));
  const run = code => { const k = Object.keys(g); return new Function(...k, code)(...k.map(x => g[x])); };
  run(truth); g.SBTRUTH = window.SBTRUTH; run(src); g.SBASSIST = window.SBASSIST;
  return {A: window.SBASSIST, state, done, g};
}
const say = r => (r || []).map(c => `${c.label}: ${c.field}=${c.value}`).join("; ") || null;

(async () => {
  /* ---- Taking something off a task never deletes the task ---- */
  const OFF = ["remove the due date from my history essay", "remove the high priority from the lab report", "cancel the reminder for my lab report", "delete the due date from history essay", "remove the history essay due date", "delete the lab report's deadline",
    "please remove the notes from my lab report", "can you remove the time from the bio quiz", "remove the tags from history essay", "delete the link in the lab report", "remove the checklist from the history essay", "delete the files from my lab report", "remove the attachment on the lab report",
    "cancel the lab report reminder", "remove the location from the bio quiz", "delete the description of the history essay", "remove the due date and the priority from history essay", "remove the estimate from the lab report", "remove the weight from the bio quiz", "delete the notes on my history essay",
    "remove the intro section from my history essay", "delete the pictures from the lab report", "remove the history essay from the class", "remove the color from history essay", "delete the start date of the lab report", "remove the subtasks from the history essay", "delete the history essay, just the due date"];
  for (const q of OFF) { const x = app(), r = await x.A.ask(q, {screen: false}).catch(e => ({answer: String(e.message)}));
    eq(Object.keys(x.state.tasks).length, 3, `nothing deleted: ${q}`); eq(x.done.length, 0, `nothing changed: ${q}`); eq(x.A.quickEdit(q), null, `not a quick delete: ${q}`);
    if (q !== "remove the history essay from the class") ok(/not delete it, so I didn't change anything.*say "delete /.test(r.answer), `says so and asks: ${q}: ${r.answer}`); }
  { const x = app(), r = await x.A.ask("remove the grade from my lab report", {screen: false}); ok(/can't take a mark off/.test(r.answer) && x.done.length === 0, "a mark is still said the way it was"); }
  // not sure what's meant: never deleted from the words alone
  for (const q of ["delete all my history tasks", "delete both essays", "cancel the lab tour", "the lab report is done, don't delete it", "remove the lab report and the bio quiz", "delete bio quiz 4", "delete the essay notes", "remove everything from history essay except the notes"]) { const x = app(); eq(x.A.quickEdit(q), null, `left to the AI step: ${q}`); }
  // what does delete
  for (const [q, t] of [["delete my history essay", "t1"], ["cancel the lab report", "t3"], ["remove the bio quiz", "t2"], ["delete history essay", "t1"], ["please delete the lab report", "t3"], ["can you remove the lab report from my list", "t3"], ["delete the world history essay", "t1"], ["remove the history essay due friday", "t1"],
    ["delete the bio quiz on nov 23", "t2"], ["cancel the bio quiz on monday please", "t2"], ["delete the essay", "t1"], ["remove the history essay from my planner", "t1"], ["delete the lab report and the grade", "t3"], ["delete my whole history essay", "t1"], ["Delete History Essay.", "t1"]]) {
    const x = app(), r = await x.A.ask(q, {screen: false}); ok(!x.state.tasks[t] && Object.keys(x.state.tasks).length === 2 && /^Deleted /.test(r.answer), `deletes: ${q}: ${r.answer}`); }
  // a word of the task's own name isn't a part of it, or a command
  { const more = [["n", "Lecture Notes", "Other", "2026-11-20"], ["g", "Cancel Gym Membership", "Other", "2026-11-20"], ["r", "Reminder Slips", "Other", "2026-11-20"], ["f", "Follow Up Email", "Other", "2026-11-25"]];
    eq(say(app(more).A.quickEdit("delete lecture notes")), "Lecture Notes: delete=yes"); eq(app(more).A.quickEdit("delete the notes from lecture notes"), null); eq(app(more).A.quickEdit("delete the notes"), null, "just \"the notes\": which isn't clear"); eq(app(more).A.quickEdit("cancel the reminder"), null);
    eq(say(app(more).A.quickEdit("mark cancel gym membership as done")), "Cancel Gym Membership: status=done"); eq(say(app(more).A.quickEdit("push follow up email back 2 days")), "Follow Up Email: due=2026-11-27"); eq(say(app(more).A.quickEdit("move follow up email up a day")), "Follow Up Email: due=2026-11-24"); }
  // the number said is the number meant
  { const more = [["q3", "Chem Quiz 3", "Quiz", "2026-11-19"], ["q4", "Chem Quiz 4", "Quiz", "2026-11-26"]];
    for (const [q, w] of [["delete chem quiz 4", "Chem Quiz 4: delete=yes"], ["mark chem quiz 4 as done", "Chem Quiz 4: status=done"], ["move chem quiz 4 to friday", "Chem Quiz 4: due=2026-11-20"], ["move chem quiz 3 back 2 days", "Chem Quiz 3: due=2026-11-21"], ["delete chem quiz 5", null], ["push the chem quiz 2 days", null]]) eq(say(app(more).A.quickEdit(q)), w, q);
    eq(app(more).A.taskFor("start a 25 minute timer for chem quiz 4").id, "q4"); }
  // the companion's own delete step asks the same question of the words, for any kind of item
  { const A = app().A, P = (q, name, kind) => A.partAsked(q, name, kind);
    for (const [q, name, kind, part] of [["remove the due date from my history essay", "History Essay", "task", "due date"], ["history essay: take off the notes", "History Essay", "task", "notes"], ["the history essay's due date is wrong, remove it", "History Essay", "task", "due date"], ["get rid of the reminder on the study group", "Study Group", "event", "reminder"],
      ["remove the picture from my mitosis note", "Mitosis", "note", "picture"], ["take the osmosis card out of the heart deck", "Heart", "deck", "osmosis card"], ["delete the room from choir", "Choir", "event", "room"], ["clear the location for the study group", "Study Group", "event", "location"]]) eq(P(q, name, kind), part, q);
    for (const [q, name, kind] of [["scratch the lab report, it got cancelled", "Lab Report", "task"], ["get rid of the dentist appointment", "Dentist Appointment", "event"], ["cancel the dentist appointment, wrong time", "Dentist Appointment", "event"], ["delete my mitosis note", "Mitosis", "note"], ["delete the note about mitosis", "Mitosis", "note"], ["Can you delete my pop deck?", "Pop", "deck"],
      ["drop my history class", "World History", "course"], ["delete the syllabus file", "Syllabus.pdf", "file"], ["cancel my date night", "Date Night", "event"], ["trash the essay", "History Essay", "task"], ["mark the essay done", "History Essay", "task"], ["remove the study group from my calendar", "Study Group", "event"]]) eq(P(q, name, kind), "", q);
    ok(/if \(it === "delete_task"\) \{[^]{0,200}partAsked\(q, t\.title, "task"\)[^]{0,200}partReply/.test(comp) && /if \(it === "delete_item"\) \{[^]{0,200}partAsked\(q, x\.name, x\.kind\)/.test(comp), "and it does ask"); }

  /* ---- Moving a task: the day it goes to ---- */
  for (const [q, w] of [["move the bio quiz on monday to wednesday", "Bio Quiz: due=2026-11-18"], ["move the history essay due wednesday to friday", "History Essay: due=2026-11-20"], ["move the history essay up by 2 days", "History Essay: due=2026-11-23"], ["move my history essay up 2 days", "History Essay: due=2026-11-23"],
    ["move the history essay forward a week", "History Essay: due=2026-11-18"], ["push my history essay back by 2 days", "History Essay: due=2026-11-27"], ["push the history essay back a week", "History Essay: due=2026-12-02"], ["postpone the lab report by 3 days", "Lab Report: due=2026-11-30"], ["move the lab report 1 day earlier", null],
    ["move my history essay to friday", "History Essay: due=2026-11-20"], ["move my history essay to next monday", "History Essay: due=2026-11-23"], ["move my history essay to nov 18", "History Essay: due=2026-11-18"], ["move the lab report to december 3rd", "Lab Report: due=2026-12-03"], ["move the lab report to 3 december", "Lab Report: due=2026-12-03"], ["move the lab report to the 25th", "Lab Report: due=2026-11-25"],
    ["move the lab report to the 3rd", "Lab Report: due=2026-12-03"], ["move the lab report from friday to tomorrow at 5pm", "Lab Report: due=2026-11-17; Lab Report: time=17:00"], ["move the lab report to sat", "Lab Report: due=2026-11-21"], ["reschedule the bio quiz for thursday", "Bio Quiz: due=2026-11-19"], ["change the bio quiz to 12/1", "Bio Quiz: due=2026-12-01"],
    ["move the lab report to friday and make it high priority", "Lab Report: priority=high; Lab Report: due=2026-11-20"], ["make the bio quiz high priority", "Bio Quiz: priority=high"], ["mark the lab report as done", "Lab Report: status=done"], ["i finished the history essay", "History Essay: status=done"], ["rename bio quiz to biology quiz", "Bio Quiz: title=Biology quiz"], ["move the lab report to next year", null]]) eq(say(app().A.quickEdit(q)), w, q);

  /* ---- Adding a task: the date, the time and the name ---- */
  const L = q => { const r = app().A.localTask(q); return r && [r.title, r.due, r.time].join("|"); };
  for (const [q, w] of [["add sat practice test on friday", "SAT practice test|2026-11-20|"], ["add study for the SAT", "Study for the SAT||"], ["add SAT prep due sat", "SAT prep|2026-11-21|"], ["add sat math homework sunday", "SAT math homework|2026-11-22|"], ["add lab report due sat", "Lab report|2026-11-21|"], ["add lab report due SAT", "Lab report|2026-11-21|"], ["add reading on saturday", "Reading|2026-11-21|"],
    ["add read novel 2 assignment", "Read novel 2 assignment||"], ["add read march 5 poems", "Read poems|2027-03-05|"], ["add decimals 4 worksheet", "Decimals 4 worksheet||"], ["add essay due 3 december", "Essay|2026-12-03|"], ["add essay due the 25th", "Essay|2026-11-25|"], ["add essay due 25th", "Essay|2026-11-25|"], ["add essay by the 3rd", "Essay|2026-12-03|"], ["add essay for the 31st", "Essay|2026-12-31|"], ["add essay due 5th of january", "Essay|2027-01-05|"],
    ["add meet with Sam sat", "Meet with Sam|2026-11-21|"], ["add topic proposal due friday", "Topic proposal|2026-11-20|"], ["add formal lab report", "Formal lab report||"], ["add a new task to read chapter 2", "Read chapter 2||"], ["add me a task: buy scrubs", "Buy scrubs||"], ["create a task called Thesis", "Thesis||"], ["make a new reminder for rent", "Rent||"],
    ["add lab report due the day after tomorrow", "Lab report|2026-11-18|"], ["add essay due a week from friday at 5pm", "Essay|2026-11-27|17:00"], ["add essay due two weeks from friday", "Essay|2026-12-04|"], ["add essay due a week from tomorrow", "Essay|2026-11-24|"], ["add essay due a week from this friday", "Essay|2026-11-27|"],
    ["add chem quiz fri 2pm", "Chem quiz|2026-11-20|14:00"], ["add chem quiz fri at 2:30 pm", "Chem quiz|2026-11-20|14:30"], ["add essay due friday", "Essay|2026-11-20|"], ["add essay due nov 30", "Essay|2026-11-30|"], ["add essay due november 30th by 5pm", "Essay|2026-11-30|17:00"], ["add essay due 12/4", "Essay|2026-12-04|"], ["add a task to email Dr. Lee tomorrow at 3pm", "Email Dr. Lee|2026-11-17|15:00"],
    ["add essay on the 19th century", "Essay on the 19th century||"], ["add read the 3rd chapter due friday", "Read the 3rd chapter|2026-11-20|"], ["add essay on the 1st amendment", "Essay on the 1st amendment||"], ["add read chapter 7 due may 4", "Read chapter 7|2027-05-04|"], ["add lab 3 due friday", "Lab 3|2026-11-20|"], ["add finish chapter 2 may need help", "Finish chapter 2 may need help||"], ["remind me to pay fees on the 20th", "Pay fees|2026-11-20|"]]) eq(L(q), w, q);
  { const A = app().A; for (const [q, w] of [["sat practice friday", true], ["my SAT is on friday", true], ["meet sam sat at 3", false], ["due sat", false], ["PARTY ON SAT", false], ["game this sat", false]]) eq(A.satExam(q), w, q); ok(/satExam\(q\) \? x : "saturday"/.test(comp), "the companion reads \"sat\" the same way"); }

  /* ---- What a proposed change does ---- */
  const make = (x, refs, changes) => { const r = x.A.resolve({changes}, new Map(refs)); return x.A.build(r.changes).map(c => c.after); };
  const E1 = ["K1", {kind: "event", id: "e1", key: "2026-11-18", date: "2026-11-18", start: "10:00", end: "11:00", repeats: false}], E2 = ["K2", {kind: "event", id: "e2", key: "2026-11-25", date: "2026-11-25", start: "18:00", end: "19:30", repeats: true}], span = e => `${e.date} ${e.start}-${e.end}`;
  eq(span(make(app(), [E1], [{ref: "K1", field: "from", value: "15:00"}])[0]), "2026-11-18 15:00-16:00", "an event moved to 3 PM still lasts an hour");
  eq(span(make(app(), [E1], [{ref: "K1", field: "from", value: "15:00"}, {ref: "K1", field: "to", value: "17:00"}])[0]), "2026-11-18 15:00-17:00", "with a new end: that end"); eq(span(make(app(), [E1], [{ref: "K1", field: "to", value: "12:00"}])[0]), "2026-11-18 10:00-12:00");
  eq(span(make(app(), [E1], [{ref: "K1", field: "date", value: "2026-11-20"}, {ref: "K1", field: "from", value: "23:30"}])[0]), "2026-11-20 23:30-00:30", "past midnight is the next morning");
  { const e = make(app(), [["K3", {kind: "event", id: "e3", key: "2026-12-11", date: "2026-12-11", repeats: false}]], [{ref: "K3", field: "date", value: "2026-12-18"}])[0]; eq([e.date, e.endDate], ["2026-12-18", "2026-12-20"], "a three-day trip stays three days"); }
  for (const scope of [undefined, "none", "once"]) { const e = make(app(), [E2], [{ref: "K2", field: "date", value: "2026-11-26", scope}])[0]; eq([e.date, e.repeat.days, e.moved["2026-11-25"]], ["2026-09-09", [3], {date: "2026-11-26", start: "18:00", end: "19:30"}], "one week's moved: the others stay (" + scope + ")"); }
  { const e = make(app(), [E2], [{ref: "K2", field: "from", value: "20:00", scope: "once"}])[0]; eq(e.moved["2026-11-25"], {date: "2026-11-25", start: "20:00", end: "21:30"}); eq(e.start, "18:00"); }
  { const e = make(app(), [E2], [{ref: "K2", field: "date", value: "2026-11-26", scope: "all"}])[0]; eq([e.date, e.repeat.days, e.repeat.until, e.exdates, Object.keys(e.moved)], ["2026-09-10", [4], "2026-12-17", ["2026-10-15"], ["2026-10-22"]], "every week's moved to Thursday, from the first to the last"); }
  { const e = make(app(), [E2], [{ref: "K2", field: "date", value: "2026-12-02", scope: "all"}])[0]; eq([e.date, e.repeat.days], ["2026-09-09", [3]], "the same weekday another week: just that one"); }
  { const e = make(app(), [["K9", {kind: "event", id: "e2"}]], [{ref: "K9", field: "date", value: "2026-11-19"}])[0]; eq([e.date, e.moved["2026-11-18"].date], ["2026-09-09", "2026-11-19"], "one found by search: its next time"); }
  { const t = make(app(), [["T1", {kind: "task", id: "t1"}]], [{ref: "T1", field: "due", value: "2026-11-18"}])[0]; eq([t.start, t.due], ["2026-11-18", "2026-11-18"], "never starts after it's due"); }
  { const t = make(app(), [["T1", {kind: "task", id: "t1"}]], [{ref: "T1", field: "due", value: "2026-11-30"}])[0]; eq([t.start, t.due], ["2026-11-20", "2026-11-30"]); }
  const Q = ch => { const x = app(), d = make(x, [["Q1", {kind: "question", deck: "d1", quiz: "z1", id: "q1"}]], ch.map(([field, value]) => ({ref: "Q1", field, value})))[0], q = d.aiQuizzes[0].questions[0]; return [q.options.length, q.correct.map(i => q.options[i])]; };
  eq(Q([["options", "Mitral | Tricuspid | Pulmonary"]]), [3, ["Pulmonary"]], "a choice taken out: the right answer is still right"); eq(Q([["options", "Pulmonary | Mitral | Aortic | Tricuspid"]]), [4, ["Pulmonary"]], "choices in another order");
  eq(Q([["options", "Mitral | Aortic | Tricuspid | Pulmonic"]]), [4, ["Pulmonic"]], "the right one reworded"); eq(Q([["options", "Mitral | Aortic | Tricuspid"]]), [4, ["Pulmonary"]], "without the right one: left as it was"); eq(Q([["options", "Pulmonary | Mitral | Aortic"], ["correct", "Aortic"]]), [3, ["Aortic"]], "new choices and a new right answer together");

  /* ---- The companion moving a repeating event ---- */
  { const cut = comp.slice(comp.indexOf("  function eventMove("), comp.indexOf("  async function route(")), when = comp.slice(comp.indexOf("  function whenOf("), comp.indexOf("\n  }\n", comp.indexOf("  function whenOf(")) + 4);
    const go = (id, q) => { const x = app(), g = Object.assign({}, x.g, {pad2: pad, normEvent: e => e, taskOf: () => null, ISO_D: /^\d{4}-\d\d-\d\d$/, hm: v => v || ""}), k = Object.keys(g); x.g.window.SBASSIST = x.A; const f = new Function(...k, `${when}\n${cut}\nreturn eventMove;`)(...k.map(y => g[y])); return [f({id}, q, {}).answer, x.state.events[id]]; };
    let [a, e] = go("e2", "move choir to thursday"); eq([e.date, e.repeat.days, e.moved["2026-11-18"].date], ["2026-09-09", [3], "2026-11-19"], a); ok(/just that one/.test(a), a);
    [a, e] = go("e2", "move choir to thursdays"); eq([e.date, e.repeat.days], ["2026-09-10", [4]], a); ok(/Thursdays/.test(a), a);
    [a, e] = go("e2", "push choir back a day"); eq([e.date, e.moved["2026-11-18"].date], ["2026-09-09", "2026-11-19"], a);
    [a, e] = go("e2", "move choir to 7pm"); eq([e.start, e.end, e.date], ["19:00", "20:30", "2026-09-09"], a);
    [a, e] = go("e1", "move study group to friday at 3pm"); eq(span(e), "2026-11-20 15:00-16:00", a);
    // hours that go past midnight take the day with them (it stayed on the old day, in the early hours that had already gone by)
    [a, e] = go("e1", "move study group 15 hours later"); eq(span(e), "2026-11-19 01:00-02:00", a);
    [a, e] = go("e2", "move choir 7 hours later"); eq([e.date, e.start, e.moved["2026-11-18"]], ["2026-09-09", "18:00", {date: "2026-11-19", start: "01:00", end: "02:30"}], a);
    [a, e] = go("e3", "move the ski trip to dec 18"); eq([e.date, e.endDate], ["2026-12-18", "2026-12-20"], a); }
  console.log(`assist-quick: ${n} checks passed`);
})().catch(e => { console.error(e); process.exit(1); });
