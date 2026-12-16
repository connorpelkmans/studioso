// Unit tests for the pure part of group calls (src/js/98-calls.js, between CALLS-START and CALLS-END)
"use strict";
const fs = require("fs"), path = require("path"), assert = require("assert");
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };
const src = fs.readFileSync(path.join(__dirname, "..", "src", "js", "98-calls.js"), "utf8");
const part = src.slice(src.indexOf("/*CALLS-START*/"), src.indexOf("/*CALLS-END*/"));
const CALLS = new Function(part + "\nreturn CALLS;")();

/* times */
eq([CALLS.at(0), CALLS.at(61000), CALLS.at(3599499), CALLS.at(-5)], ["0:00", "1:01", "59:59", "0:00"], "at() is minutes:seconds into the call");
ok(CALLS.len("2026-12-16T10:00:00Z", "2026-12-16T10:42:00Z") === "42 min" && CALLS.len("2026-12-16T10:00:00Z", "2026-12-16T11:00:00Z") === "1 hr" && CALLS.len("2026-12-16T10:00:00Z", "2026-12-16T11:05:00Z") === "1 hr 5 min", "a call's length reads in minutes and hours");
ok(/^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}$/.test(CALLS.day("2026-12-16T15:00:00Z")) && CALLS.day("nope") === "", "day() names the day, and nothing for a bad date");

/* consent */
const call = {notes_on: true};
eq([CALLS.consent(null, [], "a"), CALLS.consent({notes_on: false}, [{user_id: "a", included: true}], "a"), CALLS.consent(call, [], "a"), CALLS.consent(call, [{user_id: "a", included: true}], "a"), CALLS.consent(call, [{user_id: "a", included: false}], "a"), CALLS.consent(call, [{user_id: "b", included: true}], "a")],
  ["off", "off", "ask", "in", "out", "ask"], "consent: off with notes off, ask until you answer, then in or out (only your own answer counts)");

/* cutting a voice into parts */
ok(!CALLS.cutNow(5000, 2000) && !CALLS.cutNow(12000, 300) && CALLS.cutNow(12000, 700) && CALLS.cutNow(30000, 0), "a part ends at a pause after 12 s, or at 30 s whatever");
ok(!CALLS.voiced(300, 20000) && !CALLS.voiced(1000, 400) && CALLS.voiced(400, 3000), "a part is sent only when someone spoke in it");

/* Focus Together */
const T = 1e12;
ok(CALLS.focus(null, "g", T) === "none" && CALLS.focus({mine: null}, "g", T) === "none", "no Study Together: no focus");
ok(CALLS.focus({mine: {gid: "other", done: false, endsAt: T + 1}}, "g", T) === "none", "Study Together in another group doesn't mute this call");
ok(CALLS.focus({mine: {gid: "g", done: false, endsAt: T + 60000}}, "g", T) === "focus", "studying together in this group: focus");
ok(CALLS.focus({mine: {gid: "g", done: true, endsAt: T - 1, moment: {endAt: T - 60000}}}, "g", T) === "break", "just after the session: the break");
ok(CALLS.focus({mine: {gid: "g", done: true, endsAt: T - 1, moment: {endAt: T - 10 * 60000}}}, "g", T) === "none", "a while after: back to normal");

/* the recap's tasks */
const members = [{id: "u1", name: "Connor"}, {id: "u2", name: "Maya"}];
const recap = {summary: "S", decisions: ["D1"], openQuestions: ["Q1"], actionItems: [
  {title: "Write methods", assignee: "u1", due: "2026-12-23", evidence: "I'll write the methods", atMs: 13000, confidence: 0.95},
  {title: "Maybe a logo", assignee: "u9", due: "Friday", evidence: "maybe a logo", atMs: 1, confidence: 0.4},
  {title: "Old task", assignee: "u2", due: null, evidence: "the proofreading", atMs: 2, confidence: 0.9, matchesTask: "t5"},
  {title: "Added", assignee: "u2", evidence: "x", atMs: 3, taskId: "t9", answer: "waiting"}]};
const rows = CALLS.taskRows(recap, members);
eq(rows.map(r => r.on), [true, false, false, false], "ticked: sure enough, not already a task, not added yet");
ok(rows[1].assignee === "" && rows[1].due === "", "someone not in the group and a due date that isn't a date are left blank");
ok(rows[2].matches === "t5" && rows[3].linked === "t9" && rows[3].answer === "waiting", "rows know an existing task and an added one");
ok(/From the call on .*, Connor at 0:13: “I'll write the methods”/.test(CALLS.taskNote(rows[0], "2026-12-16T15:00:00Z", "Connor")), "a task's notes quote the words it came from, with who and when");
const chat = CALLS.chatText(recap, "2026-12-16T15:00:00Z", 2);
ok(/Notes from the call/.test(chat) && /Decided: D1/.test(chat) && /Still open: Q1/.test(chat) && /2 tasks added/.test(chat), "the chat message carries the summary, decisions, questions and how many tasks");
ok(CALLS.chatText({summary: "x".repeat(5000)}, "2026-12-16T15:00:00Z", 0).length === 2000, "the chat message fits a group message (2000 characters)");
eq(CALLS.waiting([{call_id: "c1", started_at: "2026-12-16T15:00:00Z", recap}], "u2").map(w => w.task), ["t9"], "waiting() finds the added tasks you haven't answered");
eq(CALLS.waiting([{call_id: "c1", recap}], "u1"), [], "and none for someone with nothing waiting");
console.log(`calls: ${n} checks passed`);
