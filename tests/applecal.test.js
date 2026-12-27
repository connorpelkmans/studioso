// node tests/applecal.test.js
// Two-way sync with Apple Calendar on the iPhone and iPad (src/js/99-pro.js, the APPLECAL block; the device's side is
// ios-wrapper/native/StudyboardCalendar.swift). The plan is run here against a stand-in calendar that does what the Swift
// plugin's write does, in a time zone with a daylight-saving change.
"use strict";
process.env.TZ = "America/Toronto";
const assert = require("assert");
// the plan forgets rows for events over 60 days old, so the test runs on a fixed day near its October dates
Date.now = () => Date.parse("2026-10-12T16:00:00Z");
const src = require("../scripts/app-files").source();
const i = src.indexOf("/*APPLECAL-START*/"), j = src.indexOf("/*APPLECAL-END*/");
assert.ok(i > 0 && j > i, "the APPLECAL block is there");
const A = new Function(src.slice(i + 18, j) + "; return {acSpan, acWall, acHash, acPlan, acOps, acAfter, acCals, acBusy, acHex, acAdd, acOne};")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };

/* Spans, in the device's time zone */
eq(A.acSpan({allDay: true, date: "2026-10-14"}), {s: "D2026-10-14", e: "D2026-10-15"}, "an all-day item ends the day after");
eq(A.acSpan({allDay: true, date: "2026-10-14", endDate: "2026-10-16"}), {s: "D2026-10-14", e: "D2026-10-17"}, "and several days");
const t = A.acSpan({allDay: false, date: "2026-11-02", start: "17:00", end: "18:30"});
ok(new Date(t.sMs).toISOString() === "2026-11-02T22:00:00.000Z" && t.e === "T" + Date.parse("2026-11-02T23:30:00Z"), "a time is the device's wall clock (after the fall-back): " + new Date(t.sMs).toISOString());
ok(A.acSpan({allDay: false, date: "2026-10-16", start: "23:45"}).eMs - A.acSpan({allDay: false, date: "2026-10-16", start: "23:45"}).sMs === 30 * 6e4, "no end: half an hour");
ok(A.acSpan({allDay: false, date: "2026-10-16", start: "22:00", end: "01:00"}).e === "T" + Date.parse("2026-10-17T05:00:00Z"), "an end before the start is the next morning");
eq(A.acWall({s: "D2026-10-14", e: "D2026-10-17"}), {allDay: true, date: "2026-10-14", endDate: "2026-10-16"}, "back to Studyboard: the last day");
eq(A.acWall({s: "T" + Date.parse("2026-10-16T21:00:00Z"), e: "T" + Date.parse("2026-10-17T05:00:00Z")}), {allDay: false, date: "2026-10-16", start: "17:00", end: "01:00"}, "a night shift keeps its end the next morning");
eq(A.acWall({s: "T" + Date.parse("2026-10-16T21:00:00Z"), e: "T" + Date.parse("2026-10-18T05:00:00Z")}).end, "23:59", "one that runs into another day ends the day");
ok(/^[0-9a-f]{20}$/.test(A.acHex("x", 20)) && A.acHex("x", 20) === A.acHex("x", 20) && A.acHex("x", 20) !== A.acHex("y", 20), "short hex hashes, stable");

/* A stand-in for the Studyboard calendar: what StudyboardCalendar.swift's write and events do */
function calendar(){
  const ev = new Map(); let n = 0;
  return {
    ev,
    list: () => [...ev.values()].map(x => Object.assign({}, x)),
    write(ops){
      return ops.map(o => {
        if (o.op === "delete") { ev.delete(o.id); return {k: o.k, op: o.op, id: o.id, ok: true}; }
        const id = o.op === "update" && ev.has(o.id) ? o.id : "ek" + (++n);
        const sp = A.acSpan(o.allDay ? {allDay: true, date: o.date, endDate: o.endDate} : {allDay: false, date: "", start: ""}), s = o.allDay ? sp.s : "T" + o.sMs, e = o.allDay ? sp.e : "T" + o.eMs;
        ev.set(id, {id, ext: "x-" + id, key: o.k, title: o.title, where: o.where, allDay: !!o.allDay, s, e});
        return {k: o.k, op: o.op, id, ok: true};
      });
    },
    add(x){ const id = "ek" + (++n); ev.set(id, Object.assign({id, ext: "x-" + id, key: ""}, x)); return id; }
  };
}
const FROM = "2026-10-04", TO = "2026-12-10";
const GONE = {};   // what the student's settings keep: deleted in Apple Calendar on any device
function sync(cal, want, map){
  const pl = A.acPlan(want, map, cal.list(), FROM, TO, undefined, GONE), ops = A.acOps(pl);
  pl.changes.filter(c => c.deleted).forEach(c => { GONE[c.k] = "2026-10-14"; });
  const stats = A.acAfter(pl, cal.write(ops));
  return {map: pl.map, pl, ops, stats};
}
const WANT = () => [
  {k: "t:lab3", title: "Due: Lab report 3 · BIO101", date: "2026-10-16", start: "17:00", end: "17:30", allDay: false, note: "BIO101 · Lab"},
  {k: "t:mid", title: "Midterm · BIO101", date: "2026-10-20", start: "09:00", end: "11:00", allDay: false, busy: true, where: "Hall B"},
  {k: "m:c1:2026-10-13|10:00|Lecture", title: "BIO101 Lecture", date: "2026-10-13", start: "10:00", end: "11:20", allDay: false, busy: true},
  {k: "t:read", title: "Due: Reading ch 4", date: "2026-10-14", allDay: true}
];

{
  const cal = calendar();
  let r = sync(cal, WANT(), {});
  ok(r.stats.created === 4 && cal.ev.size === 4, "the first sync puts everything in the Studyboard calendar");
  const lab = r.ops.find(o => o.k === "t:lab3"), read = r.ops.find(o => o.k === "t:read");
  ok(lab.op === "create" && !lab.allDay && new Date(lab.sMs).toISOString() === "2026-10-16T21:00:00.000Z" && lab.eMs - lab.sMs === 30 * 6e4 && lab.note === "BIO101 · Lab", "a timed item is sent as its moment: " + JSON.stringify(lab));
  ok(read.allDay && read.date === "2026-10-14" && read.endDate === "2026-10-14" && read.sMs === undefined, "an all-day item is sent as its days");
  ok(Object.values(r.map).every(x => x.id && x.h && x.s && x.e), "each item's row: the event, what was written, where it is");
  r = sync(cal, WANT(), r.map);
  ok(r.ops.length === 0 && r.pl.changes.length === 0, "nothing changed: nothing written");

  const w2 = WANT(); w2[1].where = "Gym";
  r = sync(cal, w2, r.map);
  ok(r.ops.length === 1 && r.ops[0].op === "update" && r.ops[0].k === "t:mid" && [...cal.ev.values()].find(x => x.key === "t:mid").where === "Gym", "a change in Studyboard is written again");

  // moved in Apple Calendar: Studyboard follows
  const ek = [...cal.ev.values()].find(x => x.key === "t:lab3");
  ek.s = "T" + Date.parse("2026-10-17T14:00:00Z"); ek.e = "T" + Date.parse("2026-10-17T14:30:00Z");
  r = sync(cal, w2, r.map);
  eq(r.pl.changes, [{k: "t:lab3", allDay: false, date: "2026-10-17", start: "10:00", end: "10:30"}], "moved in Apple Calendar: Studyboard hears it, in its own terms");
  ok(!r.ops.some(o => o.k === "t:lab3"), "and it isn't moved back");
  const w3 = w2.map(w => w.k === "t:lab3" ? Object.assign({}, w, {date: "2026-10-17", start: "10:00", end: "10:30"}) : w);
  r = sync(cal, w3, r.map);
  ok(r.pl.changes.length === 0 && cal.ev.get(ek.id).s === "T" + Date.parse("2026-10-17T14:00:00Z"), "once Studyboard has the new time, it stays there");

  // deleted in Apple Calendar: not sent again
  cal.ev.delete([...cal.ev.values()].find(x => x.key === "t:read").id);
  r = sync(cal, w3, r.map);
  eq(r.pl.changes, [{k: "t:read", deleted: true}], "deleted in Apple Calendar: Studyboard hears it");
  r = sync(cal, w3, r.map);
  ok(!r.ops.some(o => o.k === "t:read") && [...cal.ev.values()].every(x => x.key !== "t:read"), "and it isn't put back");

  // gone from Studyboard: taken out of the calendar
  r = sync(cal, w3.filter(w => w.k !== "t:mid"), r.map);
  ok(r.stats.removed === 1 && ![...cal.ev.values()].some(x => x.key === "t:mid"), "something no longer in Studyboard is taken out of the calendar");

  // added in the Studyboard calendar by the student: comes into Studyboard, then syncs both ways without a copy
  cal.add({title: "Dentist", where: "Main St", allDay: false, s: "T" + Date.parse("2026-10-15T18:00:00Z"), e: "T" + Date.parse("2026-10-15T19:00:00Z")});
  r = sync(cal, w3.filter(w => w.k !== "t:mid"), r.map);
  const den = r.pl.added[0];
  ok(den && /^can[0-9a-f]{20}$/.test(den.id) && den.title === "Dentist" && den.date === "2026-10-15" && den.start === "14:00" && den.end === "15:00" && den.where === "Main St", "an event added in the Studyboard calendar comes in: " + JSON.stringify(den));
  const back = {k: "e:" + den.id + ":2026-10-15", title: "Dentist", date: "2026-10-15", start: "14:00", end: "15:00", allDay: false, busy: true, where: "Main St", note: ""};
  const before = cal.ev.size;
  r = sync(cal, w3.filter(w => w.k !== "t:mid").concat(back), r.map);
  ok(r.ops.length === 0 && cal.ev.size === before, "sent back under its own key, it's the same event: nothing written");
  ok(A.acPlan(w3.filter(w => w.k !== "t:mid"), {}, cal.list(), FROM, TO).added.some(a => a.id === den.id), "another device takes it in under the same id, so Studyboard gets one event");
  ok(A.acPlan(w3.filter(w => w.k !== "t:mid"), r.map, cal.list(), FROM, TO).deletes.some(d => d.k === back.k), "deleted in Studyboard afterwards: it goes from the calendar too");

  /* A second iPhone or iPad on the same iCloud calendar */
  const ipad = sync(cal, w3.filter(w => w.k !== "t:mid").concat(back), {});
  ok(!ipad.ops.some(o => o.op === "create") && cal.ev.size === before && !ipad.ops.some(o => o.k === "t:read"), "a second device links to what's there: no copies");
  ok(!ipad.ops.some(o => o.op === "delete"), "and deletes nothing, nor puts back what was deleted in Apple Calendar on the other device");
  const again = sync(cal, w3.filter(w => w.k !== "t:mid").concat(back), ipad.map);
  ok(again.ops.length === 0 && again.pl.changes.length === 0, "then it's in step");
  // a device whose Studyboard hasn't caught up yet leaves alone what it only linked
  const stale = sync(cal, [w3[0]], {});
  ok(!stale.ops.some(o => o.op === "delete"), "a device that hasn't caught up doesn't delete what another device wrote");
  // two devices made the same item at once: one goes
  const k2 = calendar(); k2.write(A.acOps(A.acPlan([WANT()[0]], {}, [], FROM, TO))); k2.write(A.acOps(A.acPlan([WANT()[0]], {}, [], FROM, TO)));
  ok(k2.ev.size === 2, "(two copies made at once)");
  const fix = sync(k2, [WANT()[0]], {});
  ok(fix.ops.filter(o => o.op === "delete").length === 1 && k2.ev.size === 1, "the next sync takes the extra copy out");
}
{
  const cal = calendar(), many = Array.from({length: 350}, (_, x) => ({k: "t:x" + x, title: "T" + x, date: A.acAdd("2026-10-12", x % 50), allDay: true}));
  const r = sync(cal, many, {});
  ok(r.stats.created === 300 && r.pl.more, "at most 300 writes at once; the rest next round");
  ok(sync(cal, many, r.map).stats.created === 50, "and the rest");
}

/* Which calendars come in */
{
  const list = [{id: "sb", name: "Studyboard"}, {id: "home", name: "Home", source: "iCloud", primary: true}, {id: "work", name: "Work", source: "iCloud"},
    {id: "bd", name: "Birthdays", type: "birthday", sourceType: "birthdays"}, {id: "hol", name: "US Holidays", type: "subscription", sourceType: "subscribed"},
    {id: "old", name: "Studyboard", source: "Gmail"}, {id: "g", name: "student@gmail.com", source: "student@gmail.com"}, {id: "team", name: "Team", source: "Exchange"}];
  const c = A.acCals(list, "sb", {}, ["Student@gmail.com"]);
  ok(!c.some(x => x.id === "sb"), "the Studyboard calendar itself isn't offered");
  eq(Object.fromEntries(c.map(x => [x.id, x.on])), {home: true, work: true, bd: false, hol: false, old: false, g: false, team: true}, "on: every calendar, apart from birthdays, holidays, another Studyboard, and an account two-way already brings in from Google");
  ok(c.find(x => x.id === "g").dup && c.find(x => x.id === "home").primary, "the one Google brings in is marked, the default one is the main one");
  eq(Object.fromEntries(A.acCals(list, "sb", {work: false, hol: true}, []).map(x => [x.id, x.on])), {home: true, work: false, bd: false, hol: true, old: false, g: true, team: true}, "the student's own choices win");
}

/* Their own events, as busy time */
{
  const T = s => "T" + Date.parse(s);
  const items = [
    {id: "a", ext: "A1", occ: 1, title: "Shift at café", where: "Main St", s: T("2026-10-12T17:00:00Z"), e: T("2026-10-12T21:00:00Z")},
    {id: "b", ext: "B1", occ: 2, title: "Group project", s: T("2026-10-15T19:00:00Z"), e: T("2026-10-15T20:00:00Z")},
    {id: "c", ext: "C1", occ: 2, title: "Group project", s: T("2026-10-15T19:00:00Z"), e: T("2026-10-15T20:00:00Z")},
    {id: "d", ext: "D1", occ: 3, title: "Mom's birthday", allDay: true, free: true, s: "D2026-10-13", e: "D2026-10-14"},
    {id: "e", ext: "E1", occ: 4, key: "t:lab3", title: "Due: Lab", s: T("2026-10-16T21:00:00Z"), e: T("2026-10-16T21:30:00Z")},
    {id: "f", ext: "F1", occ: 5, title: "Gym", s: T("2026-10-14T11:00:00Z"), e: T("2026-10-14T12:00:00Z")},
    {id: "f", ext: "F1", occ: 6, title: "Gym", s: T("2026-10-21T11:00:00Z"), e: T("2026-10-21T12:00:00Z")}
  ];
  const b = A.acBusy(items, false);
  eq(b.map(x => x.title), ["Shift at café", "Mom's birthday", "Gym", "Group project", "Gym"], "soonest first; once each; nothing Studyboard wrote");
  eq(Object.assign({}, b[0], {id: ""}), {id: "", title: "Shift at café", where: "Main St", allDay: false, date: "2026-10-12", start: "13:00", end: "17:00"}, "in the student's time");
  ok(b.every(x => /^[0-9a-f]{20}$/.test(x.id)) && new Set(b.map(x => x.id)).size === b.length, "each with its own hex id (a repeating event's days apart)");
  ok(A.acBusy(items, false)[0].id === b[0].id, "the same id every time, and on every device");
  const busy = A.acBusy(items, true);
  ok(busy.every(x => x.title === "Busy" && x.where === "") && !busy.some(x => x.allDay), "busy time only: no titles or places, free time left out");
}

/* The free plan: which one calendar comes in */
const cl = [{id: "hol", name: "Holidays", on: false}, {id: "work", name: "Work", on: true}, {id: "home", name: "Home", primary: true, on: true}, {id: "gg", name: "me@gmail.com", primary: false, dup: true, on: false}];
ok(A.acOne(cl, "work") === "work", "the one the student chose");
ok(A.acOne(cl, "gone") === "home" && A.acOne(cl, "") === "home", "else their main calendar");
ok(A.acOne([{id: "a", on: false}, {id: "b", on: true}], "") === "b", "else the first one that's on");
ok(A.acOne([{id: "a", dup: true, on: false}, {id: "c", on: false}], "") === "c" && A.acOne([], "x") === "", "else one that isn't already coming in; none: nothing");

console.log(`applecal.test: ${n} checks passed`);
