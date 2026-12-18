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
// Tasks Heard in a project call
const live = {actionItems: [
  {key: "kb", title: "Book the printer", assignee: null, evidence: "someone has to book the printer", atMs: 9000},
  {key: "ka", title: "Make slides", assignee: "u1", evidence: "I'll make slides", atMs: 5000, taskId: "t1", answer: "waiting"},
  {key: "kc", title: "Order pizza", assignee: null, evidence: "pizza", atMs: 1000, dismissed: true},
  {key: "kd", title: "Write intro", assignee: "u2", evidence: "Maya can you write the intro", atMs: 7000}]};
eq(CALLS.heard(live, [{id: "u1"}, {id: "u2"}]).map(t => t.key), ["kd", "kb", "ka"], "Tasks Heard: still to decide first (in the order said), added ones last, set-aside ones gone");
eq(CALLS.taskRows(live, []).find(t => t.key === "kc").on, false, "a set-aside item isn't ticked in the recap");
eq(CALLS.driver({notes_by: "u2"}, [{user_id: "u3", here: true}, {user_id: "u2", here: true}]), "u2", "whoever turned on notes makes the list while they're in the call");
eq(CALLS.driver({notes_by: "u2"}, [{user_id: "u3", here: true}, {user_id: "u2", here: false}, {user_id: "u1", here: true, removed: true}]), "u3", "... otherwise the first person still in it");
eq(CALLS.driver({}, []), "", "... and nobody in an empty call");
ok(CALLS.liveDue(2, 60000) && !CALLS.liveDue(1, 90000) && !CALLS.liveDue(5, 30000) && CALLS.liveDue(2, 3000, 2000), "the list is made again after 2 new lines and a minute");
ok(CALLS.liveDue(1, 120000) && !CALLS.liveDue(0, 600000), "... or after a last line on its own, two minutes on (and never with nothing new)");
eq(CALLS.pickList([{id: "a", archived: true}, {id: "b"}, {id: "c"}], "c"), "c", "a project's tasks go in the list picked last time");
eq(CALLS.pickList([{id: "a", archived: true}, {id: "b"}, {id: "c"}], "gone"), "b", "... else its first open list");
eq(CALLS.pickList([], ""), "", "... and none when it has no list yet");
// Quiz Together
let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const deck = {kind: "deck", data: {cards: [{id: "c1", front: "Powerhouse of the cell?", back: "Mitochondria"}, {id: "c2", front: "Makes proteins?", back: "Ribosome"},
  {id: "c3", front: "Holds DNA?", back: "Nucleus"}, {id: "c4", front: "Packages proteins?", back: "Golgi"}, {id: "c5", front: "Pictures only", back: "x", img: {k: "p"}}, {id: "c6", front: "Copy", back: "mitochondria"}]}};
const dq = CALLS.quizBuild(deck, 10, rnd);
eq(dq.length, 5, "a deck gives one question per card with words (a picture card is left out)");
ok(dq.every(q => q.options.length >= 2 && q.options.length <= 4 && q.options[q.correct] === q.answer && new Set(q.options.map(o => o.toLowerCase())).size === q.options.length), "each card's answers are its back and other cards' backs, never the same answer twice");
eq(CALLS.quizBuild(deck, 3, rnd).length, 3, "the quiz is as long as asked");
eq(CALLS.quizPool({kind: "deck", data: {cards: [{id: "a", front: "Q", back: "Same"}, {id: "b", front: "Q2", back: "same"}]}}), [], "a deck whose cards all have the same answer can't make a quiz");
const qz = {kind: "quiz", data: {quiz: {questions: [{id: "q1", type: "single", stem: "2+2?", options: ["3", "4", "5"], correct: [1]}, {id: "q2", type: "truefalse", stem: "Sky is blue", options: ["True", "False"], correct: [0]},
  {id: "q3", type: "multiple", stem: "Pick all", options: ["a", "b"], correct: [0, 1]}, {id: "q4", type: "short", stem: "Name it", options: [], correct: [], answer: "x"}]}}};
const qq = CALLS.quizBuild(qz, 10, rnd);
eq(qq.map(q => q.id).sort(), ["q1", "q2"], "a quiz gives its one-answer questions (choose-all and written ones are left out)");
ok(qq.every(q => q.options[q.correct] === q.answer) && qq.find(q => q.id === "q2").options.join() === "True,False", "the right answer follows its place when the answers are shuffled; True stays before False");
eq(CALLS.quizMissed({phase: "done", questions: [{stem: "a"}, {stem: "b"}, {stem: "c"}], mine: [{q: 0, correct: true}, {q: 1, correct: false}]}).map(q => q.i), [1, 2], "missed: the ones you got wrong or didn't answer");
eq(CALLS.quizMissed({phase: "reveal", questions: [{stem: "a"}], mine: []}), [], "... only once the quiz is over");
/* quiet calls: the voice detector and the gate */
{
  const Q = CALLS.QUIET, run = (v, dbs) => dbs.map(v);
  const warm = Math.round(Q.warm / 10);
  ok(run(CALLS.voice(), Array(warm).fill(-120)).every(Boolean), "voice: everything counts as voice for the first moments, before it knows the room");
  const v = CALLS.voice(); run(v, Array(400).fill(-60));
  ok(!v(-60) && !v(-55) && v(-60 + Q.margin + 1), "voice: a sound counts once it's clearly above the room's noise (not the noise itself, not a bit above it)");
  const loud = CALLS.voice(); run(loud, Array(400).fill(-40));
  ok(loud(Q.loud + 1), "voice: anything loud counts even in a noisy room");
  const dead = CALLS.voice(); run(dead, Array(400).fill(-140));
  ok(!dead(-90), "voice: in digital silence, a whisper of noise far below anything audible doesn't count");
  const adapt = CALLS.voice(); run(adapt, Array(400).fill(-70)); run(adapt, Array(Q.floorMs / 10 + 200).fill(-50));
  ok(!adapt(-50), "voice: when the room gets louder (a fan turns on), its new noise stops counting as voice after a couple of seconds");
}
{
  const Q = CALLS.QUIET, g = CALLS.gate(), f = t => "f" + t, sent = [];
  const tick = (t, v) => { if (v != null) g.hear(t, v); const o = g.frame(t, f(t)); sent.push(...o); return o; };
  for (let t = 0; t < Q.warm; t += 20) tick(t, false);
  eq(sent.length, Q.warm / 20, "gate: every frame goes out while the call warms up");
  sent.length = 0; let t = Q.warm;
  for (; t < Q.warm + 3000; t += 20) tick(t, false);
  const quietPps = sent.length / 3;
  ok(quietPps >= 1.5 && quietPps <= 2.5, `gate: while it's quiet, one frame every ${Q.beat} ms keeps the line alive (${quietPps.toFixed(1)} a second)`);
  sent.length = 0;
  tick(t, false); tick(t += 20, false); g.hear(t += 20, true); const o = g.frame(t, f(t));
  eq(o, [f(t - 40), f(t - 20), f(t)].slice(-(Q.pre + 1)), `gate: when someone starts talking, the ${Q.pre} frames just before go out first, in order, so the start of the word isn't lost`);
  sent.length = 0;
  for (let k = 0; k < 10; k++) tick(t += 20, k === 0 ? true : false);
  eq(sent.length, 10, "gate: it keeps sending while the voice goes on and just after");
  sent.length = 0; g.hear(t, true); const said = t;
  for (; t < said + Q.hang - 20; ) tick(t += 20, false);
  ok(sent.length === Math.floor((Q.hang - 20) / 20), `gate: it keeps sending for ${Q.hang} ms after the last voice, so word endings aren't cut`);
  sent.length = 0; for (let k = 0; k < 10; k++) tick(t += 20, false);
  ok(sent.length <= 1, "gate: ... then stops");
  const lastHeard = t; for (; t < lastHeard + Q.stale; ) tick(t += 20);
  sent.length = 0; for (let k = 0; k < 100; k++) tick(t += 20);
  eq(sent.length, 100 + Q.pre, "gate: if the voice detector goes quiet (stopped, stalled), within a second every frame goes out again: it fails open, never shut");
}
console.log(`calls: ${n} checks passed`);
