// node tests/callink.test.js
// Linked calendars (src/js/99-pro.js, the CALLINK block): what a pasted link is, laying a calendar's events out for the next
// six weeks, and putting several calendars together. Reading the link and the screens are in tests/callink.e2e.js.
"use strict";
const assert = require("assert");
const src = require("../scripts/app-files").source();
const blk = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b); assert.ok(i > 0 && j > i, a + " is there"); return src.slice(i + a.length, j); };
const L = new Function(blk("/*APPLECAL-START*/", "/*APPLECAL-END*/") + blk("/*CALLINK-START*/", "/*CALLINK-END*/") +
  "; return {clCheck, clName, clExpand, clMerge, clErrText, CL_APPS};")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };

/* What a pasted link is */
eq(L.clCheck("webcal://p52-caldav.icloud.com/published/2/MTIz"), {href: "https://p52-caldav.icloud.com/published/2/MTIz", app: "icloud"}, "iCloud's public link (webcal) is read over https");
eq(L.clCheck("  https://calendar.google.com/calendar/ical/me%40gmail.com/private-abc123/basic.ics "), {href: "https://calendar.google.com/calendar/ical/me%40gmail.com/private-abc123/basic.ics", app: "google"}, "Google's secret address, spaces trimmed");
eq(L.clCheck("https://outlook.office365.com/owa/calendar/abc@school.edu/def/calendar.ics"), {href: "https://outlook.office365.com/owa/calendar/abc@school.edu/def/calendar.ics", app: "outlook"}, "Outlook's published ICS link");
eq(L.clCheck("http://example.com/team.ics"), {href: "https://example.com/team.ics", app: "other"}, "another calendar: http is read over https");
eq(L.clCheck("<webcal://example.com/x.ics>"), {href: "https://example.com/x.ics", app: "other"}, "angle brackets from an email are dropped");
const err = s => L.clCheck(s).err;
ok(err("") === "empty" && err("   ") === "empty", "nothing pasted");
ok(err("my calendar") === "notlink" && err("ftp://x.com/a.ics") === "notlink" && err("https://exa mple.com/x") === "notlink", "not a link");
ok(err("https://abc.supabase.co/functions/v1/calendar-feed?token=xyz") === "own", "Studyboard's own live link isn't read back in");
ok(err("https://www.icloud.com/calendar/share/#2~abc") === "icloud-share", "iCloud's private sharing invitation is explained");
ok(err("https://calendar.google.com/calendar/u/0?cid=abc") === "google-share", "a Google Calendar page link is explained");
ok(err("https://outlook.office365.com/owa/calendar/abc/def/calendar.html") === "outlook-html", "Outlook's web page link is explained");
ok(["https://school.brightspace.com/d2l/le/calendar/feed/user/feed.ics?token=a", "https://canvas.school.edu/feeds/calendars/user_abc.ics",
  "https://moodle.school.edu/calendar/export_execute.php?userid=1", "https://app.schoology.com/calendar/feed/ical/123/abc/ical.ics"].every(u => err(u) === "school-site"), "school sites go to School Sites");

/* The calendar's name */
ok(L.clName("BEGIN:VCALENDAR\r\nX-WR-CALNAME:Work\\, shifts\r\nEND:VCALENDAR") === "Work, shifts", "X-WR-CALNAME, unescaped");
ok(L.clName("BEGIN:VCALENDAR\nEND:VCALENDAR") === "", "no name");

/* Laying a calendar out (Mon 2026-12-14 to Sun 2027-01-24) */
const from = "2026-12-14", to = "2027-01-24";
const items = [
  {uid: "a", title: "Dentist", where: "Main St", date: "2026-12-16", start: "15:00", end: "16:00", allDay: false},
  {uid: "b", title: "Ski trip", date: "2026-12-12", endDate: "2026-12-15", allDay: true},
  {uid: "c", title: "Old", date: "2026-11-02", start: "09:00", end: "10:00", allDay: false},
  {uid: "d", title: "Later", date: "2027-02-01", start: "09:00", end: "10:00", allDay: false},
  {uid: "shift", title: "Shift  at the   cafe", date: "2026-09-07", start: "17:00", end: "21:00", allDay: false, repeat: {days: [1, 3], every: 1, until: "2027-01-06"}, exdates: ["2026-12-16"], moved: {"2026-12-21": {date: "2026-12-22", start: "18:00", end: "22:00"}}},
  {uid: "gym", title: "Gym", date: "2026-12-04", start: "07:00", end: "08:00", allDay: false, repeat: {days: [5], every: 2, until: ""}, exdates: []},
  {uid: "task-t1@studyboard", title: "Due: Lab", date: "2026-12-17", allDay: true},
  {uid: "e", title: "", date: "2026-12-18", start: "10:00", end: "11:00", allDay: false},
  {uid: "f", title: "Late night", date: "2026-12-19", start: "22:00", end: "02:00", allDay: false},
  {kind: "task", uid: "todo", title: "A to-do", due: "2026-12-20"}];
const out = L.clExpand(items, from, to, "l0123456789");
const of = uid => out.filter(x => x.title === uid);
eq(of("Dentist").map(x => [x.date, x.start, x.end, x.where, x.allDay]), [["2026-12-16", "15:00", "16:00", "Main St", false]], "a one-off event, with its place");
eq(of("Ski trip").map(x => [x.date, x.endDate]), [["2026-12-12", "2026-12-15"]], "an all-day trip that started before the window still comes in, to its last day");
ok(!of("Old").length && !of("Later").length, "nothing from before or after the six weeks");
const sh = of("Shift at the cafe").map(x => x.date + " " + x.start + "-" + x.end);
eq(sh, ["2026-12-14 17:00-21:00", "2026-12-22 18:00-22:00", "2026-12-23 17:00-21:00", "2026-12-28 17:00-21:00", "2026-12-30 17:00-21:00", "2027-01-04 17:00-21:00", "2027-01-06 17:00-21:00"],
  "a weekly shift: Mondays and Wednesdays, a skipped day left out, a moved one at its new time, stopping at its last day: " + sh.join(", "));
eq(of("Gym").map(x => x.date), ["2026-12-18", "2027-01-01", "2027-01-15"], "every second week, counted from its first week");
ok(!out.some(x => /Lab/.test(x.title)), "what Studyboard put in a calendar never comes back");
ok(of("Busy").length === 1, "an event with no title comes in as Busy");
eq(of("Late night").map(x => [x.start, x.end]), [["22:00", "02:00"]], "an overnight event keeps its times");
ok(!of("A to-do").length, "to-dos with no date are left out");
ok(out.every(x => /^[0-9a-f]{20}$/.test(x.id)) && new Set(out.map(x => x.id)).size === out.length, "every event has its own id");
const again = L.clExpand(items, from, to, "l0123456789");
eq(again.map(x => x.id), out.map(x => x.id), "the same calendar gives the same ids (two devices agree)");
const moved = L.clExpand([Object.assign({}, items[0], {date: "2026-12-17"})], from, to, "l0123456789");
ok(moved[0].id !== out.find(x => x.title === "Dentist").id, "a moved one-off is a new event (the old one is taken away)");
ok(L.clExpand(items, from, to, "lffffffffff").every(x => !out.some(y => y.id === x.id)), "another link's events have other ids");

/* Several calendars together */
const work = [{id: "1".repeat(20), title: "Dentist", where: "Main St", date: "2026-12-16", start: "15:00", end: "16:00", allDay: false},
  {id: "2".repeat(20), title: "Standup", where: "", date: "2026-12-15", start: "09:00", end: "09:15", allDay: false},
  {id: "3".repeat(20), title: "Past", where: "", date: "2026-12-10", start: "09:00", end: "09:15", allDay: false}];
const m = L.clMerge([out, work], false, from);
ok(m.filter(x => x.title === "Dentist").length === 1, "an event in two calendars comes in once");
ok(!m.some(x => x.title === "Past") && m.some(x => x.title === "Ski trip"), "past events are dropped; one still going on stays");
ok(m.every((x, i) => !i || (m[i - 1].date + (m[i - 1].start || "")) <= (x.date + (x.start || ""))), "soonest first");
const b = L.clMerge([out, work], true, from);
ok(b.every(x => x.title === "Busy" && x.where === ""), "busy time only: no titles or places");
ok(L.clMerge([out, work], false, from, 3).length === 3, "at most the cap");
ok(L.clMerge([null, undefined, "x"], false, from).length === 0, "nothing usable, nothing in");

/* Every problem has words for the student */
for (const c of ["empty", "notlink", "own", "icloud-share", "google-share", "outlook-html", "school-site", "dupe", "max", "signin", "rate-limited", "refused", "not-calendar", "too-large", "timeout", "http", "nofn", "bad-url", "fetch", "something-else"])
  for (const a of ["icloud", "google", "outlook", "other"]) { const t = L.clErrText(c, a); ok(t && !/undefined|null/.test(t) && /[.]$/.test(t), c + "/" + a + ": " + t); }
ok(/Public Calendar/.test(L.clErrText("refused", "icloud")) && /secret address/.test(L.clErrText("refused", "google")), "a refused link says how to fix it for that app");

console.log(`callink.test: ${n} checks passed`);
