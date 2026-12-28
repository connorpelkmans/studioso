// Unit tests for Keep Reminding Until Done, extra reminders per task and snooze choices (the RM-CORE block of src/js/60-reminders.js),
// and the extra reminders in the calendar link (src/js/50-calfeed.js)
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = f => fs.readFileSync(path.join(__dirname, "..", "src", "js", f), "utf8");
const block = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b); assert(i >= 0 && j > i, "block " + a); return s.slice(i, j); };
const R = new Function(block(src("60-reminders.js"), "/*@@RM-CORE*/", "/*@@RM-CORE-END*/") + ";return RM_CORE;")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };

const at = (day, hhmm) => { const [y, mo, d] = day.split("-").map(Number), [h, mi] = hhmm.split(":").map(Number); return new Date(y, mo - 1, d, h, mi, 0, 0).getTime(); };
const hm = ms => { const d = new Date(ms); return String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0"); };
const NOW = at("2026-11-02", "08:00");
const T = o => Object.assign({id: "t1", title: "Essay", type: "Assignment", due: "2026-11-04", time: "17:00", status: "todo", course: "ENGL 101"}, o);
const run = (tasks, cfg, now) => R.compute({now: now || NOW, tasks, occ: [], cards: [], cfg: Object.assign({quiet: false}, cfg || {}), top: "", snoozes: [], smart: []});
const forT = (list, kind) => list.filter(r => r.taskId === "t1" && (!kind || r.kind === kind));

// Defaults: nothing new happens until it's turned on
{
  const c = R.cfgOf({});
  ok(c.nag === false && c.nagEvery === 15 && c.nagTimes === 5 && c.snooze === 60, "defaults: off, every 15 min, 5 times, snooze 1 hour");
  eq(forT(run([T()]), "nag").length, 0, "off: no repeats");
  const cl = R.cfgOf({nagEvery: 1, nagTimes: 99, snooze: 1});
  ok(cl.nagEvery === 5 && cl.nagTimes === 10 && cl.snooze === 5, "settings are kept in range");
}

// Keep Reminding Until Done: after the last reminder, every N minutes, N times
{
  const L = run([T()], {nag: true, nagEvery: 10, nagTimes: 3});
  const last = Math.max(...forT(L, "task").map(r => r.at)), nags = forT(L, "nag");
  eq(hm(last), "15:00", "the last usual reminder is 2 hours before the due time");
  eq(nags.map(r => hm(r.at)), ["15:10", "15:20", "15:30"], "then every 10 minutes, 3 times");
  ok(nags.every(r => /^Still to do\. Due in /.test(r.body)), "the repeats say it's still to do: " + nags[0].body);
  ok(new Set(nags.map(r => r.id)).size === 3 && nags.every(r => /^r:t:t1:nag\d:/.test(r.id)), "each repeat has its own id, tied to the task (Mark Done on the server clears them by task)");
  eq(forT(run([T({status: "done"})], {nag: true})).length, 0, "a done task gets nothing");
  eq(forT(run([T({nag: false})], {nag: true}), "nag").length, 0, "a task can turn it off for itself");
  eq(forT(run([T({remind: "off"})], {nag: true})).length, 0, "No Reminder means no repeats either");
}
// A task can turn it on for itself, even with it off in settings
{
  const nags = forT(run([T({nag: true})], {nag: false, nagEvery: 30, nagTimes: 2}), "nag");
  eq(nags.map(r => hm(r.at)), ["15:30", "16:00"], "per-task on");
  const late = forT(run([T({nag: true, due: "2026-11-02", time: "08:30"})], {nag: false, nagEvery: 60, nagTimes: 3}, at("2026-11-02", "08:00")), "nag");
  ok(late.some(r => /^Still not done\. Was due /.test(r.body)), "a repeat after the due time says it was due: " + late.map(r => r.body).join(" | "));
}
// Never in quiet hours, never more than a day past due
{
  const nags = forT(run([T({due: "2026-11-03", time: "23:30", remind: "1h"})], {nag: true, nagEvery: 30, nagTimes: 5, quiet: true, quietFrom: "22:00", quietTo: "07:00"}), "nag");
  ok(nags.every(r => !R.inQuiet(r.at, R.cfgOf({quiet: true}))), "no repeats in quiet hours");
  const far = forT(run([T({nag: true, due: "2026-11-02", time: "09:00"})], {nagEvery: 120, nagTimes: 10}, at("2026-11-02", "06:00")), "nag");
  ok(far.every(r => r.at <= at("2026-11-03", "09:00")), "stops a day after the due time");
}
// The repeats stay where they were when the list is worked out again after the reminder has gone by (it is, on every edit and visit)
{
  const D = "2026-11-02", timed = T({due: D, time: "17:00"}), untimed = T({due: "2026-11-03", time: ""}), cfg = {nag: true, nagEvery: 15, nagTimes: 5};
  const at2 = (t, hhmm, day) => forT(run([t], cfg, at(day || D, hhmm)), "nag").map(r => hm(r.at) + " " + r.id);
  const before = at2(timed, "14:00");
  eq(before.map(x => x.slice(0, 5)), ["15:15", "15:30", "15:45", "16:00", "16:15"], "after the 3 PM reminder");
  eq(at2(timed, "15:12"), before, "the same ones at 3:12, with the same ids");
  eq(at2(timed, "15:42"), before.slice(2), "and what's left of them at 3:42");
  eq(at2(untimed, "18:12").map(x => x.slice(0, 5)), ["18:15", "18:30", "18:45", "19:00", "19:15"], "no time: they go on that evening");
  eq(at2(untimed, "07:35", "2026-11-03").map(x => x.slice(0, 5)), ["07:45", "08:00", "08:15", "08:30", "08:45"], "and again on the morning it's due");
  eq(at2(T({due: D, time: "17:00", remind: "1d"}), "16:05").map(x => x.slice(0, 5)), ["16:15", "16:30", "16:45", "17:00", "17:15"], "the reminder was yesterday: from the hour before it's due");
}
// An event moved to later the same day after its reminder went off is reminded again at the new time (its id is new)
{
  const ev = (start, study) => R.compute({now: at("2026-11-02", "14:00"), tasks: [], occ: [{id: "e:e1:2026-11-02", date: "2026-11-02", start, title: "Advisor", study}], cards: [], cfg: {quiet: false, morning: false, events: true, nudges: true}, snoozes: [], smart: []}).filter(r => /^r:[en]:/.test(r.id));
  const a = ev("15:10"), b = ev("17:00");
  ok(a.length === 1 && b.length === 1 && a[0].id !== b[0].id && a[0].id === ev("15:10")[0].id, "the time is part of the id: " + a[0].id + " / " + b[0].id);
  ok(ev("15:10", true)[0].id !== ev("17:00", true)[0].id, "a study event too");
}
// More than one reminder per task
{
  const L = forT(run([T({remindAlso: ["1w", "1d", "15m", "bogus"]})]), "task").map(r => r.id.split(":")[3]);
  ok(L.includes("1d") && L.includes("h") && L.includes("15m"), "extras are added to the usual reminders: " + L.join(","));
  ok(!L.includes("bogus"), "unknown choices are ignored");
  const one = forT(run([T({remind: "2h", remindAlso: ["1d", "2h"]})]), "task");
  eq(one.length, 2, "an override plus an extra (the same choice twice counts once)");
  const untimed = forT(run([T({time: "", remindAlso: ["15m"]})], {tasks: false}), "task");
  eq(untimed.map(r => hm(r.at)), ["07:30"], "a minutes-before extra on a task without a due time is the morning of the due day");
  eq(R.alsoOf({remindAlso: ["1w", "3d", "1d", "2h", "1h"]}).length, 4, "at most 4 extras");
}
// Snooze choices
{
  const ch = R.snoozeChoices(at("2026-11-02", "14:00"), {dayTime: "18:00", morningTime: "07:30"});
  eq(ch.map(c => c.label), ["10 Minutes", "1 Hour", "This Evening", "Tomorrow Morning"], "four choices in the afternoon");
  eq(hm(ch[2].at), "18:00"); eq(hm(ch[3].at), "07:30");
  ok(new Date(ch[3].at).getDate() === 3, "tomorrow is tomorrow");
  eq(R.snoozeChoices(at("2026-11-02", "17:30"), {dayTime: "18:00"}).map(c => c.label), ["10 Minutes", "1 Hour", "Tomorrow Morning"], "no This Evening when it's nearly evening");
  eq([R.snoozeLabel(60), R.snoozeLabel(120), R.snoozeLabel(15)], ["Snooze 1 Hour", "Snooze 2 Hours", "Snooze 15 Min"], "button labels");
}

// Course registration day
{
  const regs = cfg => run([], Object.assign({regDate: "2026-11-12", regTime: "07:00", regNote: "41023, 41187"}, cfg)).filter(r => r.kind === "reg");
  const L = regs({});
  const fmt = ms => new Date(ms).toISOString() && `${new Date(ms).getDate()} ${hm(ms)}`;
  eq(L.map(r => fmt(r.at)), ["5 18:00", "11 18:00", "12 06:00", "12 06:50", "12 07:00"], "a week and a day before at the evening time, then 1 hour, 10 minutes and the moment it opens");
  eq(L.map(r => r.title), ["Registration in 1 Week", "Registration Tomorrow", "Registration in 1 Hour", "Registration Opens in 10 Minutes", "Registration Is Open"]);
  ok(L.every(r => / 41023, 41187$/.test(r.body)), "every reminder carries the note");
  const q = regs({quiet: true, quietFrom: "22:00", quietTo: "07:30"});
  eq(q.filter(r => new Date(r.at).getDate() === 12).map(r => hm(r.at)), ["06:00", "06:50", "07:00"], "the last three come even in quiet hours");
  eq(run([], {regDate: "2026-10-01"}).filter(r => r.kind === "reg").length, 0, "a past registration day gives nothing");
  eq(run([], {regDate: "not a date"}).filter(r => r.kind === "reg").length, 0, "a bad date gives nothing");
  const c = R.cfgOf({regNote: "x".repeat(300), regTime: "25:00"});
  ok(c.regNote.length === 140 && c.regTime === "07:00", "the note is capped, a bad time falls back");
}

// The calendar link carries the extra reminders too
{
  const cf = src("50-calfeed.js");
  const i = cf.indexOf("  const REM_DEF"), j = cf.indexOf("  const trigger = m =>");
  const isTime = t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t || ""), tMin = t => { const [h, m] = t.split(":").map(Number); return h * 60 + m; };
  const C = new Function("isTime", "tMin", cf.slice(i, j) + ";return {taskAlarms, remCfgOf};")(isTime, tMin);
  const cfg = C.remCfgOf({reminders: {}}, true);
  const base = C.taskAlarms({due: "2026-11-04", time: "17:00", type: "Assignment"}, "app", cfg);
  const more = C.taskAlarms({due: "2026-11-04", time: "17:00", type: "Assignment", remindAlso: ["1w", "15m"]}, "app", cfg);
  ok(more.length === base.length + 2 && more.includes(-15), "extras become extra calendar alarms: " + more.join(","));
  eq(C.taskAlarms({due: "2026-11-04", time: "17:00", remindAlso: ["1w"]}, 60, cfg), [-60], "a fixed calendar choice ignores them");
  eq(C.taskAlarms({due: "2026-11-04", time: "17:00", remind: "off", remindAlso: ["1w"]}, "app", cfg), [], "No Reminder still means none");
}


// Shifts (Availability) and check-ins after the due time (workflow simulation: Lucia's clinicals, Ryan's late check-ins)
{
  const tasks = [T({id: "lab", title: "Lab 4", due: "2026-11-02", time: "20:00"}), T({id: "hw", title: "Connect HW 9", due: "2026-11-02", time: "23:59"})];
  const cfg = {quiet: false, tasks: true, dayBefore: false, hoursBefore: true, hours: 2, nag: false, morning: false, cards: false, nudges: false, events: false, checkin: true};
  const base = {now: NOW, tasks, occ: [], cards: [], cfg, top: "", snoozes: [], smart: []};
  const free = R.compute(Object.assign({}, base, {checkins: [{id: "ck", taskId: "hw", at: at("2026-11-03", "00:45"), title: "Did you get to Connect HW 9?"}]}));
  ok(!free.some(r => r.kind === "checkin"), "a check-in that would come after its task is due is dropped");
  const lab0 = free.find(r => r.taskId === "lab" && r.kind === "task");
  ok(lab0 && hm(lab0.at) === "18:00", "no shift: two hours before, " + (lab0 && hm(lab0.at)));
  const shift = R.compute(Object.assign({}, base, {busy: [{s: at("2026-11-02", "17:00"), e: at("2026-11-02", "19:00")}]}));
  const lab1 = shift.find(r => r.taskId === "lab" && r.kind === "task");
  ok(lab1 && hm(lab1.at) === "19:00", "a reminder during a shift waits until the shift ends: " + (lab1 && hm(lab1.at)));
  const late = R.compute(Object.assign({}, base, {busy: [{s: at("2026-11-02", "17:00"), e: at("2026-11-02", "21:00")}]}));
  const lab2 = late.find(r => r.taskId === "lab" && r.kind === "task");
  ok(lab2 && hm(lab2.at) === "16:55", "a shift that runs past the due time: the reminder comes just before it starts: " + (lab2 && hm(lab2.at)));
}
console.log(`reminders-more: ${n} checks passed`);
