// Unit tests for Planned vs Happened (src/js/93-ledger.js): what is written down when the plan is looked at, what the app can read
// about a block without asking, slips and when a task counts as stuck, the logging habit, the check-in reminders, and the
// reminder list taking them. Run: node tests/ledger.test.js
const assert = require("assert");
const s = require("../scripts/app-files").source();
let n = 0; const ok = (c, m) => { n++; assert(c, m); }, eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };
const a = s.indexOf("/*LEDGER-START*/"), b = s.indexOf("/*LEDGER-END*/");
assert(a > 0 && b > a, "markers missing");
const L = new Function(s.slice(a, b) + ";return LEDGER;")();
const DAY = "2026-12-15", PREV = "2026-12-14";
const P = (h, sm, em, o) => Object.assign({id: h, h, s: sm, e: em, pin: false}, o || {});
const at = (h, m) => h * 60 + (m || 0);
const strip = d => d.b.map(x => [x.h, x.s, x.e, x.o]);

// Looking at the plan
{
  // 3:00 PM: Lab 4:00 to 5:00, Essay 5:15 to 6:15
  let d = L.observe(null, [P("lab", at(16), at(17)), P("essay", at(17, 15), at(18, 15))], at(15), 1);
  eq(strip(d), [["lab", 960, 1020, ""], ["essay", 1035, 1095, ""]], "the plan's blocks are written down");
  // 3:30 PM: the plan changed its mind (Essay first): blocks that haven't started follow the plan
  d = L.observe(d, [P("essay", at(16), at(17)), P("lab", at(17, 15), at(18, 15))], at(15, 30), 2);
  eq(strip(d), [["essay", 960, 1020, ""], ["lab", 1035, 1095, ""]], "blocks not started yet are replaced by the plan's");
  // 4:20 PM, nothing started: the plan has slid Essay to 4:20; the record keeps 4:00 to 5:00
  d = L.observe(d, [P("essay", at(16, 20), at(17, 20)), P("lab", at(17, 35), at(18, 35))], at(16, 20), 3);
  eq(strip(d), [["essay", 960, 1020, ""], ["lab", 1055, 1115, ""]], "a block that has started stays as planned; its slid copy isn't written again");
  // 5:10 PM: inside the 15 minutes of grace the slid copy still isn't a new block
  d = L.observe(d, [P("essay", at(17, 10), at(18, 10)), P("lab", at(18, 25), at(19, 25))], at(17, 10), 4);
  eq(strip(d).filter(x => x[0] === "essay"), [["essay", 960, 1020, ""]], "within the grace after its end, still one block");
  // 5:20 PM: it has passed; the task is planned again, and that is a new block
  d = L.observe(d, [P("essay", at(17, 20), at(18, 20)), P("lab", at(18, 35), at(19, 35))], at(17, 20), 5);
  eq(strip(d).filter(x => x[0] === "essay"), [["essay", 960, 1020, ""], ["essay", 1040, 1100, ""]], "after the grace, planning it again is a second block");
  // the app closed at 3 PM and opened at 9 PM: both blocks are still there, as planned
  let c = L.observe(null, [P("lab", at(16), at(17)), P("essay", at(17, 15), at(18, 15))], at(15), 1);
  c = L.observe(c, [P("lab", at(21), at(22))], at(21), 2);
  eq(strip(c), [["lab", 960, 1020, ""], ["essay", 1035, 1095, ""], ["lab", 1260, 1320, ""]], "blocks that passed while the app was closed are kept, and tonight's plan is added");
  // short blocks aren't written down; a second session later in the day is
  eq(strip(L.observe(null, [P("x", 600, 605), P("y", 600, 660), P("y", 900, 960)], 540, 1)), [["y", 600, 660, ""], ["y", 900, 960, ""]], "under 10 minutes isn't a block; two sessions of one task are two blocks");
  // an answered block is kept whatever the plan says, and the rest of its hour can be planned again
  let w = {b: [Object.assign(P("lab", 960, 1020), {o: "worked", m: 30})]};
  eq(strip(L.observe(w, [P("lab", 991, 1020)], 991, 1)), [["lab", 960, 1020, "worked"]], "the rest of a worked block isn't a new block");
  eq(strip(L.observe(w, [P("lab", 1020, 1050)], 1020, 1)), [["lab", 960, 1020, "worked"], ["lab", 1020, 1050, ""]], "more of it afterwards is");
}

// One sitting is one block; a session counts for one block only
{
  // Essay 2:40 to 4:10, a ten-minute break, 4:20 to 4:50
  eq(strip(L.observe(null, [P("essay", 880, 970), P("essay", 980, 1010), P("lab", 1020, 1080)], 800, 1)), [["essay", 880, 1010, ""], ["lab", 1020, 1080, ""]], "sessions split by a short break are one block");
  eq(strip(L.observe(null, [P("essay", 880, 970), P("essay", 980, 1010, {pin: true})], 800, 1)), [["essay", 880, 970, ""], ["essay", 980, 1010, ""]], "a pinned session stays its own block");
  eq(strip(L.observe(null, [P("essay", 600, 660), P("essay", 700, 760)], 540, 1)).length, 2, "a real gap: two blocks");
  const two = [{h: "y", s: 600, e: 660}, {h: "y", s: 900, e: 960}];
  ok(L.owner(two, 630) === two[0], "work during a block is that block's");
  ok(L.owner(two, 597) === two[0], "starting five minutes early still counts");
  ok(L.owner(two, 700) === two[0], "so does finishing late, up to 45 minutes after");
  ok(L.owner(two, 720) === null, "an hour after it ended is no block's");
  ok(L.owner(two, 910) === two[1], "work in the second block isn't the first's");
  ok(L.owner(two, 500) === null, "work before any block is no block's");
  // 9 PM, "Log Time +45m" for the essay planned at 2:00 to 2:30 and 4:00 to 5:00, neither answered
  const day = {b: [{h: "y", id: "y", s: 840, e: 870, o: ""}, {h: "y", id: "y", s: 960, e: 1020, o: ""}, {h: "z", id: "z", s: 1030, e: 1060, o: ""}, {h: "y", id: "y", s: 1300, e: 1330, o: ""}]};
  eq(L.logged(day, "y", 45, 1260).b.map(x => x.o), ["", "worked", "", ""], "time typed in later goes to the latest passed block of that task");
  eq(L.logged(day, "y", 90, 1260).b.map(x => x.o), ["worked", "worked", "", ""], "and to the one before when there's more of it than one block");
  eq(L.logged(day, "y", 45, 1260).b[1].how, "log", "marked as typed in");
  ok(L.logged(day, "q", 45, 1260) === day, "no block of that task: nothing changes");
}

// What happened, without asking
{
  const blk = Object.assign(P("lab", 960, 1020), {o: ""});
  const ev = o => Object.assign({done: false, fm: 0, tick: false, touch: false}, o || {});
  eq(L.settle(blk, ev(), 1000).o, "", "nothing to see while it's on: not known");
  eq(L.settle(blk, ev(), 1040).o, "", "passed with nothing to see: still not known (it can be asked)");
  eq(L.settle(blk, ev({done: true}), 970).o, "done", "ticked off: done, at once");
  eq(L.settle(blk, ev({fm: 30}), 1000), Object.assign({}, blk, {o: "worked", m: 30, how: "time"}), "half the block tracked: worked, at once");
  eq(L.settle(blk, ev({fm: 10}), 1000).o, "", "ten minutes tracked so far: wait for the block to pass");
  eq(L.settle(blk, ev({fm: 10}), 1035).o, "worked", "passed with ten minutes tracked: worked");
  eq(L.settle(blk, ev({tick: true}), 1035).how, "tick", "a checklist tick during it: worked");
  eq(L.settle(blk, ev({tick: true}), 1000).o, "", "a tick alone waits for the block to pass");
  eq(L.settle(blk, ev({touch: true}), 1035).o, "likely", "its material was opened: likely worked on");
  eq(L.settle(blk, ev({touch: true}), 1000).o, "", "opened but not passed yet: not known");
  const likely = Object.assign({}, blk, {o: "likely"});
  eq(L.settle(likely, ev({fm: 5}), 1035).o, "worked", "likely becomes worked when time turns up");
  ok(L.settle(likely, ev({touch: true}), 1035) === likely, "likely stays likely");
  eq(L.settle(blk, null, 1035).o, "gone", "the task was deleted: gone");
  const no = Object.assign({}, blk, {o: "no"});
  ok(L.settle(no, ev({done: true}), 1035) === no, "an answer isn't overwritten");
  eq(L.close({b: [blk, likely, no]}).b.map(x => x.o), ["none", "likely", "no"], "the day ends: what nobody answered is 'none'");
}

// Slips and getting stuck
{
  const B = (h, sm, o) => Object.assign(P(h, sm, sm + 60), {o});
  const days = {[PREV]: {b: [B("lab", 960, "none"), B("essay", 1035, "worked")]}, [DAY]: {b: [B("lab", 600, ""), B("lab", 960, ""), B("essay", 700, "no")]}};
  const now = {today: DAY, nowMin: 700, trust: 0.1};
  eq(L.slips(days, "lab", now), {w: 1.8, n: 2, days: 2}, "yesterday's unanswered block and this morning's passed one; this afternoon's hasn't happened yet");
  ok(L.stuck(L.slips(days, "lab", now)), "two unanswered blocks from someone who tracks their time: stuck");
  ok(!L.stuck(L.slips(days, "lab", Object.assign({}, now, {trust: 0.3}))), "with no habit to go on, two unanswered blocks aren't enough");
  ok(L.stuck(L.slips(Object.assign({}, days, {"2026-12-13": {b: [B("lab", 960, "none")]}}), "lab", Object.assign({}, now, {trust: 0.3}))), "three are");
  eq(L.slips(days, "essay", now), {w: 1, n: 1, days: 1}, "work on it starts the count again: one Not Yet since");
  ok(!L.stuck(L.slips(days, "essay", now)), "one slip isn't stuck");
  ok(L.stuck({w: 2, n: 2, days: 1}), "two Not Yets are");
  const loose = {today: DAY, nowMin: 700, trust: 0.8};
  ok(!L.stuck(L.slips(days, "lab", loose)), "someone who rarely tracks time: silence says little, so not stuck");
  eq(L.slips({[DAY]: {b: [B("a", 600, "likely"), B("a", 700, "gone")]}}, "a", now).n, 0, "likely and gone aren't slips");
}

// The logging habit, and what silence is worth
{
  const NOW = Date.UTC(2026, 11, 15), T = (o) => Object.assign({status: "done", type: "Assignment", hours: 2, focusMin: 0, doneAt: NOW - 5 * 864e5, created: NOW - 9 * 864e5}, o);
  const tracker = [T({focusMin: 110}), T({focusMin: 90}), T({focusMin: 130}), T({focusMin: 0}), T({focusMin: 100})];
  const loose = [T(), T(), T(), T({focusMin: 100}), T()];
  eq(L.habit(tracker, NOW), {n: 5, u: 0.2}, "four of five tracked");
  eq(L.habit(loose, NOW), {n: 5, u: 0.8}, "four of five finished with nothing tracked");
  eq(L.habit([T({type: "Exam"}), T({prepFor: "x"}), T({hours: 0}), T({status: "todo"}), T({doneAt: NOW - 100 * 864e5}), T({created: NOW, doneAt: NOW + 1000})], NOW), {n: 0, u: 0}, "exams, prep, no estimate, open, old and added-as-done don't count");
  eq(L.trust(L.habit(loose, NOW)), 0.8, "the habit, once there are four tasks to go on");
  eq(L.trust({n: 3, u: 1}), 0.3, "under four: a cautious 0.3");
  eq(L.trust({n: 9, u: 1}), 0.9, "never certain");
  const B = (h, sm, o) => Object.assign(P(h, sm, sm + 60), {o});
  const days = {[DAY]: {b: [B("lab", 600, "none"), B("lab", 700, "likely"), B("lab", 800, "no")]}};
  eq(L.unseen(days, "lab", {today: DAY, nowMin: 1300, habit: L.habit(tracker, NOW)}), 0.5, "a tracker: only the block whose material was opened, at half");
  eq(Math.round(L.unseen(days, "lab", {today: DAY, nowMin: 1300, habit: L.habit(loose, NOW)}) * 100) / 100, 1.6, "rarely tracks: the unanswered block counts too (a Not Yet never does)");
  eq(L.unseen({[DAY]: {b: [B("lab", 600, "none"), B("lab", 700, "worked")]}}, "lab", {today: DAY, nowMin: 1300, habit: L.habit(loose, NOW)}), 0, "nothing unseen since it was last worked on");
}

// The hour blocks get done
{
  const B = (sm, o) => Object.assign(P("t", sm, sm + 60), {o});
  eq(L.bestHour({[DAY]: {b: [B(1200, "done"), B(1260, "worked")]}}), null, "under three done blocks: no opinion");
  eq(L.bestHour({[PREV]: {b: [B(1200, "done"), B(1260, "worked"), B(600, "no")]}, [DAY]: {b: [B(1230, "some"), B(540, "none")]}}), 20, "evening blocks get done: 8 PM");
}

// Asking, and the check-in reminders
{
  const B = (h, sm, len, o) => Object.assign(P(h, sm, sm + len), o || {});
  const day = {b: [B("a", 600, 60), B("b", 700, 15), B("c", 800, 60, {o: "worked"}), B("d", 900, 60, {asked: 5}), B("e", 960, 60, {o: "likely"}), B("f", 1100, 60)]};
  eq(L.askable(day, 1040).map(x => x.h), ["e", "a"], "passed, unanswered, 20 minutes or more, not asked before; the latest first");
  eq(L.askable(day, 1030).map(x => x.h), ["a"], "a block inside its grace isn't asked about yet");
  const cs = L.checkins({b: [B("a", 600, 60), B("b", 700, 20), B("c", 800, 60), B("d", 900, 60)]}, {date: DAY});
  eq(cs, [{id: `r:k:a:${DAY}:600`, h: "a", s: 600, e: 660, atMin: 665}, {id: `r:k:c:${DAY}:800`, h: "c", s: 800, e: 860, atMin: 865}], "the first two blocks of 30 minutes or more, five minutes after each ends");
  eq(L.checkins({b: [B("a", 600, 60, {o: "no"}), B("c", 800, 60), B("d", 900, 60)]}, {date: DAY}).map(x => x.h), ["c"], "an answered block uses one of the day's two");
  eq(L.checkins({b: [B("a", 600, 60, {o: "worked"}), B("c", 800, 60), B("d", 900, 60)]}, {date: DAY}).map(x => x.h), ["c", "d"], "a block the app could read for itself doesn't");
  eq(L.checkins({b: [B("a", 600, 60, {asked: 1}), B("c", 800, 60, {asked: 1}), B("d", 900, 60)]}, {date: DAY}), [], "two asked already: no more today");
  eq(L.checkins({b: [B("a", 600, 60), B("c", 800, 60)]}, {date: DAY, ok: x => x.h !== "a"}).map(x => x.h), ["c"], "the caller can leave a task out (done, reminders off, timer on it)");
  eq(L.parseId(`r:k:task:with:colons:${DAY}:600`), {h: "task:with:colons", date: DAY, s: 600}, "a check-in's id gives back its block");
  eq(L.parseId("r:t:abc:1d:xyz"), null, "another reminder's id isn't a check-in");
  eq(L.guess({o: "likely"}), "some", "Wrap Up's guess: Did Some when the material was opened");
  eq(L.guess({o: ""}), "", "and nothing otherwise");
  eq([L.credit(P("a", 0, 7)), L.credit(P("a", 0, 52)), L.credit(P("a", 0, 300))], [10, 50, 120], "Did Some logs the block's length, 10 minutes to 2 hours");
}

// The saved record
{
  const raw = {v: 1, days: {[DAY]: {b: [P("a", 600, 660), {h: "", s: 1, e: 2}, {h: "x", s: 5, e: 5}, null]}, "2026-11-01": {b: [P("a", 600, 660)]}, "2026-12-20": {b: [P("a", 600, 660)]}, junk: {b: [P("a", 1, 99)]}, [PREV]: {b: []}}};
  eq(Object.keys(L.norm(raw, DAY).days), [DAY], "only real days in the last four weeks, with blocks");
  eq(L.norm(raw, DAY).days[DAY].b.length, 1, "broken blocks are dropped");
  eq(L.norm(null, DAY), {v: 1, days: {}}, "nothing saved: an empty record");
  eq(L.norm("x", DAY), {v: 1, days: {}}, "rubbish: an empty record");
}

// The reminder list takes check-ins like any other reminder: its own switch, never in quiet hours
{
  const ra = s.indexOf("const RM_CORE = (() => {");
  const R = new Function(s.slice(ra, s.indexOf("\n})();", ra) + 6) + ";return RM_CORE;")();
  const now = new Date(2026, 11, 15, 15, 0).getTime(), at2 = (h, m) => new Date(2026, 11, 15, h, m).getTime();
  const c1 = {id: `r:k:lab:${DAY}:960`, at: at2(17, 5), title: "Did you get to Lab Report 4?", body: "Planned 4:00–5:00 PM. Tap to say how it went.", taskId: "lab", kind: "checkin"};
  const late = Object.assign({}, c1, {id: `r:k:lab:${DAY}:1320`, at: at2(23, 5)});
  const run = (cfg, list) => R.compute({now, tasks: [], occ: [], cards: [], cfg, snoozes: [], smart: [], checkins: list}).filter(r => r.kind === "checkin");
  eq(run({}, [c1]).map(r => [r.id, r.at, r.title, r.taskId]), [[c1.id, c1.at, c1.title, "lab"]], "a check-in is in the list, at its time");
  eq(run({checkin: false}, [c1]), [], "its switch off: none");
  eq(run({}, [late]), [], "never in quiet hours (it isn't moved to the morning either)");
  eq(run({quiet: false}, [late]).length, 1, "with quiet hours off it goes out");
  eq(run({}, [Object.assign({}, c1, {at: at2(13, 0)})]), [], "one whose time has passed isn't sent late");
}

console.log(`ledger.test: ${n} checks passed`);
