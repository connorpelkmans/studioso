// What the planner does with the answers and moves a student makes: planned blocks for an exam, pinned blocks and the events
// that push them aside, Wrap Up's Pick a Day, time taken off and put back, a study day past midnight, breakdown and catch-up
// plans, Move Earlier, Coach's Undo, exam prep's re-plans, and Set Up Your Semester's dates.
const assert = require("assert"), {open, task: T} = require("./page-eval");
let n = 0; const ok = (c, m) => { assert(c, m); n++; }, eq = (a, b, m) => { assert.deepStrictEqual(a, b, m); n++; };
const card = (id, f) => ({id, front: f, back: "b " + f, box: 2, due: "2026-10-20", seen: 2, right: 2, wrong: 0});
const SLOTS = `(() => { focusStale(); return computeFocus().avail.slots.map(s => ({id: s.id, s: s.s, e: s.e, pin: !!s.pin})); })()`;
const clash = l => l.some((a, i) => l.some((b, j) => j > i && a.s < b.e && b.s < a.e));
const set = (id, js) => `(() => { const a = clone(state.tasks[${JSON.stringify(id)}]); ${js}; applyChanges([{kind: "task", id: a.id, after: a}], "x"); })()`;
const event = (title, s, e) => `(() => { const id = uid(); applyChanges([{kind: "event", id, after: {id, title: "${title}", date: "2026-10-07", start: "${s}", end: "${e}"}}], "x"); })()`;
const tests = [

["a planned block for an exam, answered Done, leaves the exam itself to do", {at: "2026-10-06T18:00:00-04:00", data: {tasks: [T("ex", "Midterm 1", "2026-10-09", {type: "Exam", time: "10:00", hours: 6, weight: 25})]}}, async ({p, ev}) => {
  await ev(`(focusStale(), computeFocus(), 1)`); await p.waitForTimeout(400);
  await p.clock.setSystemTime(new Date("2026-10-06T22:30:00-04:00"));
  await ev(`(focusStale(), render(), SBDAYWRAP.open(), 1)`); await p.waitForTimeout(300);
  await p.click('.wu-pl[data-b="0"] .wu-mv[data-v="done"]'); await p.click('[data-act="wrap-done"]'); await p.waitForTimeout(400);
  eq(await ev(`state.tasks.ex.status`), "todo", "the exam is still ahead");
}],

["a pinned block an event pushed aside can be let go or moved, and two never land on each other", {at: "2026-10-07T09:00:00-04:00", data: {tasks: [T("t1", "Essay", "2026-10-12", {hours: 1, pins: [{date: "2026-10-07", s: 840, e: 900}]}), T("t2", "Pset", "2026-10-12", {hours: 1})]}}, async ({ev}) => {
  await ev(event("Dentist", "14:00", "15:00"));
  let at = (await ev(SLOTS)).find(x => x.id === "t1" && x.pin); ok(at && (at.e <= 840 || at.s >= 900), "the pinned block steps aside for the event");
  ok(await ev(`PLAN_MOVE.unpin("t1", ${at.s}, ${at.e})`), "Let Studyboard Pick lets it go");
  eq(await ev(`(state.tasks.t1.pins || []).filter(x => x.e > x.s)`), [], "and no pin is left behind");
  await ev(set("t1", `a.pins = [{date: "2026-10-07", s: 840, e: 900}]`));
  at = (await ev(SLOTS)).find(x => x.id === "t1" && x.pin);
  await ev(`PLAN_MOVE.moveTo("t1", ${at.s}, ${at.e}, 1020, 1080, "m")`);
  eq(await ev(`state.tasks.t1.pins.filter(x => x.e > x.s)`), [{date: "2026-10-07", s: 1020, e: 1080}], "moving it moves it: one pin, not two");
  await ev(set("t1", `a.pins = [{date: "2026-10-07", s: 960, e: 990}]`)); await ev(set("t2", `a.pins = [{date: "2026-10-07", s: 990, e: 1020}]`));
  await ev(event("Meeting", "16:00", "17:30"));
  const pins = (await ev(SLOTS)).filter(x => x.pin); eq(pins.length, 2, "both pinned blocks are still in the day"); ok(!clash(pins), "and they don't share a time: " + JSON.stringify(pins));
}],

["Tomorrow twice, and Pick a Day for two, give each its own time", {at: "2026-10-06T13:00:00-04:00", data: {tasks: [T("t1", "Essay", "2026-10-12", {hours: 1}), T("t2", "Pset", "2026-10-12", {hours: 1})]}}, async ({p, ev}) => {
  await ev(`(() => { for (let k = 0; k < 2; k++) { focusStale(); const s = computeFocus().avail.slots.find(x => !(state.tasks[x.id].pins || []).some(y => y.e > y.s)); PLAN_MOVE.tomorrow(s.id, s.e - s.s, s.s); } })()`);
  let pins = await ev(`["t1", "t2"].map(i => (state.tasks[i].pins || []).filter(x => x.date === "2026-10-07" && x.e > x.s)[0])`);
  ok(pins.every(Boolean) && !clash(pins), "tomorrow's two blocks follow each other: " + JSON.stringify(pins));
  await ev(set("t1", `delete a.pins`)); await ev(set("t2", `delete a.pins`));
  await ev(`(focusStale(), SBDAYWRAP.open(), 1)`); await p.waitForTimeout(300);
  const c = await p.locator(".wu-it").count(); ok(c >= 2, "both are still open at the end of the day");
  for (let i = 0; i < c; i++) await p.click(`.wu-it[data-i="${i}"] .wu-mv[data-k="day"]`);
  await p.click('[data-act="wrap-done"]'); await p.waitForTimeout(300);
  pins = await ev(`["t1", "t2"].map(i => (state.tasks[i].pins || []).filter(x => x.date > "2026-10-06" && x.e > x.s)[0])`);
  ok(pins.every(Boolean) && !clash(pins.filter(x => x.date === pins[0].date)), "the picked day's blocks don't share a time: " + JSON.stringify(pins));
}],

["time answered, removed and put back counts the same on the task and on the day", {data: {tasks: [T("t1", "Essay", "2026-10-09", {hours: 3}), T("t2", "Pset", "2026-10-09", {hours: 2})]}}, async ({ev}) => {
  const day = () => ev(`SBSTATS.focusMinutes(todayISO(), todayISO())`);
  await ev(`(SBACC.logTime("t1", 30, "log"), 1)`); eq(await day(), 30, "30 minutes logged");
  await ev(`(() => { const b = document.createElement("button"); b.dataset.act = "tw-del"; b.dataset.id = "t1"; b.dataset.e = state.tasks.t1.workLog[0].id; document.body.appendChild(b); b.click(); })()`); eq(await day(), 0, "removed");
  await ev(`undoStack[undoStack.length - 1].undo()`); eq([await day(), await ev(`state.tasks.t1.focusMin`)], [30, 30], "Undo puts it back on both");
  await ev(set("t2", `a.status = "done"; a.doneAt = Date.now()`));
  await ev(`(() => { SBACC.hideChip(); askTimeTaken("t2"); document.querySelector('#timeAsk [data-ta="120"]').click(); })()`); eq(await day(), 150, "\"It took 2 hours\" counts for the day");
}],

["a study day that ends at 2 AM: after midnight tomorrow's hours are still there", {at: "2026-10-07T00:30:00-04:00", settings: {avail: {v: 1, blocks: [], cfg: {dayStart: "08:00", dayEnd: "02:00", set: true}}}, data: {tasks: [T("t1", "Essay", "2026-10-07", {hours: 3}), T("t2", "Pset", "2026-10-08", {hours: 2})]}}, async ({ev}) => {
  const c = await ev(`(() => { focusStale(); const F = computeFocus(); return {state: F.cushion && F.cushion.state, behind: F.ranked.map(x => x.behind)}; })()`);
  eq(c, {state: "spare", behind: [0, 0]}, "nothing is called behind at 12:30 AM");
}],

["Edit Details brings the breakdown form back, and an overdue assignment can still get a catch-up plan", {at: "2026-10-08T10:00:00-04:00", data: {tasks: [
  T("p", "Research paper", "2026-10-07", {type: "Project", hours: 10, breakdownParent: true, bdDue: "2026-10-07", bdKind: "paper", late: "ok"}), T("k1", "Outline", "2026-10-02", {type: "Project", hours: 2, breakdownOf: "p", step: "1/3", status: "done", doneAt: 1}),
  T("k2", "Draft", "2026-10-05", {type: "Project", hours: 5, breakdownOf: "p", step: "2/3"}), T("k3", "Proofread", "2026-10-06", {type: "Project", hours: 3, breakdownOf: "p", step: "3/3"})]}}, async ({p, ev}) => {
  await ev(`SBBREAK.openNew({title: "Research paper on coral", due: "2026-10-30"})`); await p.waitForTimeout(300);
  await ev(`dlg.querySelector("#bdMake").click()`); await p.waitForTimeout(400);
  ok(await ev(`dlg.querySelector("#bdIn").hidden`), "the plan takes the form's place");
  await ev(`dlg.querySelector("#bdEditIn").click()`); await p.waitForTimeout(200);
  ok(await ev(`!dlg.querySelector("#bdIn").hidden && getComputedStyle(dlg.querySelector("#bdIn")).display !== "none"`), "Edit Details shows the form again");
  await ev(`(dlg.close(), SBBREAK.open("p", {catchup: true}), 1)`); await p.waitForTimeout(300);
  await ev(`(dlg.querySelector("#bdGo").click(), 1)`); await p.waitForTimeout(300);
  eq(await ev(`[dlg.open, state.tasks.k2.due, state.tasks.k3.due]`), [false, "2026-10-08", "2026-10-08"], "the steps left are set for today and the plan is saved");
}],

["Move Earlier on work already started really makes the week lighter", {at: "2026-10-05T10:00:00-04:00", data: {tasks: [T("p1", "Research paper", "2026-10-23", {type: "Project", hours: 20, start: "2026-10-01"}), T("p2", "Design report", "2026-10-22", {type: "Project", hours: 18, start: "2026-10-02"}), T("p3", "Lab report", "2026-10-22", {hours: 10})]}}, async ({p, ev}) => {
  const top = `(() => { const w = SBCRUNCH.model().weeks.filter(w => !w.past).sort((a, b) => b.score - a.score)[0]; return {start: w.start, demand: w.demand}; })()`;
  const a = await ev(top); await ev(`SBCRUNCH.openWeek("${a.start}", {stay: true})`); await p.waitForTimeout(300);
  await ev(`(dlg.querySelector('[data-act="cr-move"]').click(), 1)`); await p.waitForTimeout(400);
  const b = await ev(`SBCRUNCH.model().weeks.find(w => w.start === "${a.start}").demand`); ok(b < a.demand - 0.5, `the heavy week has less in it (${a.demand} -> ${b})`);
}],

["undoing a Coach move also takes back that it was applied", {at: "2026-10-08T10:00:00-04:00", data: {tasks: [T("s1", "Study BIO101", "2026-10-06", {type: "Study", hours: 1.5}), T("s2", "Study BIO101 b", "2026-10-07", {type: "Study", hours: 1.5})]}}, async ({p, ev}) => {
  const per = `{weekStart: "2026-10-05", weekEnd: "2026-10-11"}`;
  const k = await ev(`(SBCOACH.moves(${per}).find(m => m.k === "planned") || {}).key`); ok(k, "Coach offers to move the sessions");
  await ev(`(SBCOACH.apply(${JSON.stringify(k)}, "2026-10-05"), 1)`); await p.waitForTimeout(200); eq(await ev(`SBCOACH.applied().length`), 1, "applied");
  await ev(`undoStack[undoStack.length - 1].undo()`); await p.waitForTimeout(200);
  eq(await ev(`[state.tasks.s1.due, SBCOACH.applied().length]`), ["2026-10-06", 0], "Undo moves them back and Coach forgets it");
}],

["unticking an exam under Counts Toward sticks, and a new due date keeps the start date", {at: "2026-10-08T10:00:00-04:00", data: {decks: [{id: "d1", name: "Chapter 1", courseId: "c1", cards: [card("k1", "Cell"), card("k2", "Nucleus"), card("k3", "Golgi")], created: 1}], tasks: [T("m", "Midterm", "2026-10-20", {type: "Exam", weight: 30}), T("p", "Paper", "2026-10-30", {type: "Project", start: "2026-10-01", hours: 10})]}}, async ({p, ev}) => {
  ok(await ev(`SBXR.countsFor(state.tasks.m, "d1", "")`), "the only deck counts by itself");
  await ev(`(() => { const f = document.createElement("form"); f.innerHTML = SBXR.countsHtml(state.decks.d1, ""); f.querySelector('input[name="xrFor"]').checked = false; applyChanges(SBXR.countsChanges(f, "d1", ""), "x"); })()`);
  ok(!(await ev(`SBXR.countsFor(state.tasks.m, "d1", "")`)), "unticked, it doesn't");
  await ev(`(SBSEM.open({restart: true}), 1)`); await p.waitForTimeout(200);
  await ev(`(() => { dlg.querySelector('[data-sem="goto"][data-id="review"]').click(); dlg.querySelector('[data-sem="scope"][data-id="all"]').click(); })()`); await p.waitForTimeout(200);
  await ev(`(() => { const i = dlg.querySelector('.sem-r[data-id="p"] [data-sf="due"]'); i.value = "2026-10-31"; i.dispatchEvent(new Event("change", {bubbles: true})); })()`); await p.waitForTimeout(200);
  eq(await ev(`[state.tasks.p.start, state.tasks.p.due]`), ["2026-10-01", "2026-10-31"], "only the due date changes");
}],

["a missed timed run is booked again, reviews already done aren't, and a light day is only ever the day before", {at: "2026-10-05T10:00:00-04:00", data: {tasks: [T("ex", "Midterm", "2026-10-19", {type: "Exam", weight: 20})]}}, async ({p, ev}) => {
  const topics = ["Cells", "Genetics", "Evolution"].map((name, i) => ({id: "tp" + i, name, conf: "ok", weight: null, done: false, links: []}));
  await ev(`(() => { const ex = clone(state.tasks.ex); ex.prep = {v: 1, topics: ${JSON.stringify(topics)}, intensity: 90, style: [], days: null, rest: false, light: true, start: "", ai: false, examDue: ex.due, createdAt: 1}; applyChanges([{kind: "task", id: "ex", after: ex}], ""); SBPREP.catchUp("ex"); })()`);
  const left = `SBPREP.sessions("ex").filter(s => s.status !== "done").map(s => ({d: s.due, k: s.kind, m: Math.round(s.hours * 60)}))`;
  eq((await ev(left)).filter(s => s.k === "light").map(s => s.d), ["2026-10-18"], "the light day is the day before the exam");
  const run = (await ev(left)).find(s => s.k === "past"); ok(run, "the plan has a timed run");
  await p.clock.setSystemTime(new Date("2026-10-15T10:00:00-04:00"));
  await ev(`(() => { focusStale(); applyChanges(SBPREP.sessions("ex").filter(s => s.due < "2026-10-15" && s.kind !== "past").map(s => { const n = clone(s); n.status = "done"; n.doneAt = new Date(s.due + "T18:00:00").getTime(); return {kind: "task", id: s.id, after: n}; }), ""); SBPREP.catchUp("ex"); })()`); await p.waitForTimeout(200);
  const l = await ev(left); ok(l.some(s => s.k === "past" && s.d >= "2026-10-15"), "the missed timed run is back in the plan");
  eq(l.filter(s => ["learn", "recall", "questions", "cards", "teach"].includes(s.k)), [], "the finished reviews aren't added again: " + JSON.stringify(l)); ok(l.filter(s => s.k === "recap").every(s => s.m <= 20), "and the last look stays short");
}],

["catching up counts what's done today, and a day off gets no light review or re-check", {at: "2026-10-05T10:00:00-04:00", settings: {daysOff: {"2026-10-12": 1, "2026-10-13": 1, "2026-10-14": 1}}, data: {tasks: (() => { const topics = ["Cells", "Genetics", "Evolution", "Ecology"].map((name, i) => ({id: "tp" + i, name, conf: "ok", weight: null, done: false, links: []}));
  const S = (id, topicId, kind, due, o) => T(id, `Midterm: ${topicId}`, due, Object.assign({type: "Study", start: due, hours: 0.75, prepFor: "ex", kind, topic: topicId, topicId}, o)), did = {status: "done", doneAt: Date.parse("2026-10-05T09:00:00-04:00")};
  return [T("ex", "Midterm", "2026-10-15", {type: "Exam", weight: 20, prep: {v: 1, topics, intensity: 90, style: [], days: null, rest: false, light: true, start: "", ai: false, examDue: "2026-10-15", createdAt: 1}}),
    S("s0", "tp0", "learn", "2026-10-04"), S("s1", "tp1", "learn", "2026-10-05", did), S("s2", "tp2", "learn", "2026-10-05", did), S("s3", "tp3", "learn", "2026-10-07")]; })()}}, async ({p, ev}) => {
  eq(await ev(`SBPREP._plan("ex").sessions.filter(s => s.kind === "light").map(s => s.date)`), [], "with the three days before the exam off, no early light day");
  await ev(`(SBPREP.catchUp("ex"), 1)`); await p.waitForTimeout(200);
  eq(await ev(`SBPREP.sessions("ex").filter(s => s.due === "2026-10-05" && s.status !== "done").length`), 0, "90 minutes done today is today's 90 minutes");
  const t = await ev(`SBPREP.planTopic("ex", "tp0")`); ok(t && t.check && !["2026-10-12", "2026-10-13", "2026-10-14"].includes(t.check), "the re-check isn't on a day off: " + JSON.stringify(t));
}],

["a hint never holds a short answer", {}, async ({ev}) => {
  eq(await ev(`[hintLeaks("It's ATP, the cell's energy currency", "ATP"), hintLeaks("Think of DNA", "DNA"), hintLeaks("A cell part", "ATP"), hintLeaks("The adaptation of a species", "ad")]`), [true, true, false, false], "ATP and DNA are caught; words that only contain the letters aren't");
}]];

(async () => { for (const [name, o, fn] of tests) { try { await open(o, fn); } catch (e) { e.message = name + ": " + e.message; throw e; } } console.log(`planner-moves.e2e.js: ${n} checks passed`); })().catch(e => { console.error(e); process.exit(1); });
