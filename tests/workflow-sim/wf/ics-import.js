// Calendar file import. The student's due dates come in from a calendar file instead of typing them (core's quick-adds are off:
// announceBy). Two ways in, chosen from the persona:
//   college (Zara, an online student): Canvas's calendar feed downloaded as a file, brought in with Canvas > "Import a Canvas
//     calendar file once, without an account" (act cv-file) and the "Ready to Import" review sheet.
//   high school (Hailey): the school's calendar (all-day homework entries) with Schedule > Import Calendar (sch-ics > Upload),
//     and the "Import Calendar" sheet where each row is Event / Task / Day Off.
// Re-imported every week (wfp refreshWeekly) or every two weeks with a due date moved and items published later added. Checks:
// what came in as a task vs an event, duplicates, moved dates updated, finished work staying finished, rows to re-fix each time.
"use strict";
const fs = require("fs");
const path = require("path");
const U = require("./C-lib/util");
const WF = "ics-import";

const pad = n => String(n).padStart(2, "0");
const ymd = iso => iso.replace(/-/g, "");
const esc = s => String(s).replace(/[\\;,]/g, m => "\\" + m);
const modeOf = S => (((S.p.wfp || {})[WF] || {}).via || (S.p.level === "hs" ? "school" : "canvas"));
const published = (S, d) => S.sts.filter(s => s.it.known === "syl" || (typeof s.it.known === "number" && s.due - s.it.known <= d));
const courseOf = (S, code) => (S.p.courses || []).find(c => c.code === code) || {code, name: code};

function buildIcs(S, d){
  const st = S.store(WF), mode = st.mode, L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//wsim//feed//EN"];
  if (mode === "school") L.push("X-WR-CALNAME:Westfield High School");
  else L.push("X-WR-CALNAME:Canvas Calendar");
  const cid = code => 4000 + (S.p.courses || []).findIndex(c => c.code === code);
  published(S, d).forEach(s => {
    const date = S.iso(s.due), c = courseOf(S, s.it.course), n = st.num[s.key] = st.num[s.key] || (10000 + Object.keys(st.num).length);
    L.push("BEGIN:VEVENT");
    if (mode === "canvas") {
      const t = (s.it.time || "23:59").replace(":", "") + "00";
      L.push(`UID:event-assignment-${n}`, `DTSTART:${ymd(date)}T${t}Z`, `DTEND:${ymd(date)}T${t}Z`, `SUMMARY:${esc(s.it.title)} [${esc(c.code + " " + (c.name || ""))}]`,
        `URL:https://canvas.example.edu/courses/${cid(s.it.course)}/assignments/${n}`, `DESCRIPTION:${esc(s.it.title)}`);
    } else {
      L.push(`UID:hw-${n}@westfield.example`, `DTSTART;VALUE=DATE:${ymd(date)}`, `SUMMARY:${esc(c.code + ": " + s.it.title)}`);
    }
    L.push("END:VEVENT");
  });
  if (mode === "school") {
    const b = S.p.brk != null ? S.p.brk : 8, from = S.iso(b * 7), to = S.iso(b * 7 + 5);
    L.push("BEGIN:VEVENT", "UID:break@westfield.example", `DTSTART;VALUE=DATE:${ymd(from)}`, `DTEND;VALUE=DATE:${ymd(to)}`, "SUMMARY:Spring Break - No School", "END:VEVENT");
  }
  L.push("END:VCALENDAR");
  const f = path.join(S.OUT, "feeds", `${S.p.id}-d${d}`, mode === "school" ? "Westfield High School.ics" : "canvas-feed.ics");
  fs.mkdirSync(path.dirname(f), {recursive: true}); fs.writeFileSync(f, L.join("\r\n") + "\r\n");
  return f;
}

const appSnap = S => S.page.evaluate(() => { const st = window.__sbApp.state;
  return {tasks: Object.values(st.tasks || {}).map(t => ({id: t.id, title: t.title, due: t.due, time: t.time || "", status: t.status, courseId: t.courseId || ""})),
    events: Object.values(st.events || {}).map(e => ({id: e.id, title: e.title, date: e.date, courseId: e.courseId || ""})), offs: ((st.settings || {}).daysOff || (st.settings || {}).offDays || []).length}; });
// an app task/event/sheet row is this truth item: same title (the school feed puts "CODE: " in front), same course when known
const matches = (title, s, courseId) => { const a = String(title).toLowerCase(), b = s.it.title.toLowerCase(), code = String(s.it.course).toLowerCase();
  if (a === code + ": " + b) return true;
  if (a !== b && !a.startsWith(b + " [")) return false;
  return !courseId || !matches.ids || matches.ids[courseId] == null || matches.ids[courseId] === s.it.course; };

async function chooseFile(S, f, trigger){
  const [fc] = await Promise.all([S.page.waitForEvent("filechooser", {timeout: 8000}), trigger()]);
  await fc.setFiles(f); await S.page.waitForTimeout(700);
}

async function importCanvas(S, f){
  await chooseFile(S, f, async () => { await S.act("cv-file"); });
  const sheet = S.page.locator("dialog[open] .bs-sheet");
  if (!(await sheet.count())) { S.fail(WF, "canvas review sheet", "not shown"); return {ok: false}; }
  const text = (await sheet.innerText()).replace(/\s+/g, " ").slice(0, 300);
  await S.page.locator("dialog[open] [data-submit]").first().click(); await S.page.waitForTimeout(800);
  const toast = await S.page.evaluate(() => (document.querySelector("#toast") || {}).innerText || "");
  await S.clear();
  return {ok: true, text, toast};
}

async function importSchool(S, f, fixP){
  await chooseFile(S, f, async () => { await S.act("sch-ics"); await S.page.waitForTimeout(300); await S.page.locator('[data-cs="upload"]').first().click(); });
  if (!(await S.page.locator("dialog[open] .ics-sheet").count())) { S.fail(WF, "import sheet", "not shown"); return {ok: false}; }
  const rows = await S.page.evaluate(() => [...document.querySelectorAll("#icsList .ics-row")].map(r => ({i: r.dataset.i, title: (r.querySelector("b") || {}).innerText || "", as: r.querySelector("select").value, already: /already imported/.test(r.innerText)})));
  let wrong = 0, fixed = 0, wrongAgain = 0;
  for (const r of rows) {
    const s = S.sts.find(x => matches(r.title, x));
    if (!s || r.as !== "event") continue;
    wrong++;
    const st = S.store(WF); if (st.fixedOnce[s.key]) wrongAgain++;
    if (S.R() < fixP) { await S.page.locator(`#icsList .ics-row[data-i="${r.i}"] select`).selectOption("task"); fixed++; st.fixedOnce[s.key] = true; }
  }
  const off = rows.filter(r => r.as === "off").length;
  await S.page.locator("dialog[open] [data-submit]").first().click(); await S.page.waitForTimeout(800);
  const toast = await S.page.evaluate(() => (document.querySelector("#toast") || {}).innerText || "");
  await S.clear();
  return {ok: true, rows: rows.length, wrong, fixed, wrongAgain, off, toast, wrongTitles: rows.filter(r => r.as === "event" && S.sts.some(x => matches(r.title, x))).map(r => r.title)};
}

async function audit(S, label){
  const st = S.store(WF), a = await appSnap(S), pub = published(S, S.d);
  matches.ids = await S.page.evaluate(() => { const o = {}; Object.values(window.__sbApp.state.courses || {}).forEach(c => { o[c.id] = c.code || ""; }); return o; });
  let asTask = 0, asEvent = 0, missing = 0, dupT = 0, both = 0; const dupEx = [], bothEx = [];
  for (const s of pub) {
    const ts = a.tasks.filter(t => matches(t.title, s, t.courseId)), es = a.events.filter(e => matches(e.title, s, e.courseId));
    if (ts.length) { asTask++; if (!s.appId) { s.appId = ts[0].id; s.inApp = "ics"; } } else if (es.length) asEvent++; else missing++;
    if (ts.length > 1 && dupEx.length < 3) dupEx.push(`${s.it.title} x${ts.length}`);
    if (ts.length > 1) dupT++;
    if (ts.length && es.length) { both++; if (bothEx.length < 3) bothEx.push(s.it.title); }
  }
  S.metric(WF, "published", pub.length, "set"); S.metric(WF, "asTask", asTask, "set"); S.metric(WF, "asEvent", asEvent, "set"); S.metric(WF, "missing", missing, "set");
  S.metric(WF, "dupTasks", dupT, "max"); S.metric(WF, "taskAndEvent", both, "max");
  if (dupT) S.finding(WF, "bug", 2, "re-importing the same calendar file duplicates tasks", `${label}: ${dupEx.join(", ")}`);
  if (both >= 2) S.finding(WF, "integration", 2, "a re-import adds an event copy of work that is already a task", `${label}: ${both} items are both a task and an event, e.g. ${bothEx.join(", ")}. The re-import row defaults to the file's own guess (Event) even for UIDs already imported as tasks: 01-calendar.js icsImportSheet existingT/existingEv are looked up by it.kind, and the select uses it.kind.`);
  return {a, asTask, asEvent, missing};
}

async function run(S, first){
  const st = S.store(WF), done0 = first ? [] : (await appSnap(S)).tasks.filter(t => t.status === "done").map(t => t.id);
  // a due date moves before this import (the instructor edits it); the truth moves with it
  let moved = null;
  if (!first) {
    const cand = S.sts.filter(s => s.appId && !s.it.exam && s.due - S.d >= 3 && s.due - S.d <= 10 && !s.markedDone && !st.movedKeys[s.key]);
    if (cand.length) { const s = cand[Math.floor(S.R() * cand.length)]; s.due += 2; if (s.doneDay != null && s.doneDay < s.due - 2) {} else if (s.doneDay != null) s.doneDay += 2; st.movedKeys[s.key] = true; moved = s; }
  }
  const f = buildIcs(S, S.d);
  const t0 = Date.now();
  const r = st.mode === "canvas" ? await importCanvas(S, f) : await importSchool(S, f, first ? 0.85 : 0.5);
  S.metric(WF, "imports", 1); S.metric(WF, "importMs", Date.now() - t0, "push");
  if (!r.ok) return;
  const au = await audit(S, `${S.iso()} import`);
  if (r.wrong != null) { S.metric(WF, "rowsWrongKind", r.wrong); S.metric(WF, "rowsFixed", r.fixed); S.metric(WF, "rowsWrongAgain", r.wrongAgain); st.wrongTitles = st.wrongTitles.concat(r.wrongTitles || []); }
  if (moved) {
    const t = au.a.tasks.find(x => x.id === moved.appId);
    S.metric(WF, "movedChecks", 1);
    if (t && t.due !== S.iso(moved.due)) S.finding(WF, "bug", 2, "a due date changed in the calendar isn't updated by the re-import", `${moved.it.title}: file says ${S.iso(moved.due)}, task says ${t.due}`);
    else if (t) S.metric(WF, "movedUpdated", 1);
  }
  if (done0.length) {
    const after = au.a.tasks, reopened = done0.filter(id => (after.find(t => t.id === id) || {}).status !== "done");
    if (reopened.length) S.finding(WF, "bug", 2, "re-importing a calendar re-opens finished tasks", `${reopened.length} of ${done0.length} done tasks are no longer done after the ${S.iso()} import`);
  }
  S.journal(WF, `${S.iso()} ${first ? "first import" : "re-import"}: ${au.asTask} tasks, ${au.asEvent} as events only, ${au.missing} missing${r.wrong != null ? `; ${r.wrong} rows were set to Event, I changed ${r.fixed}${r.wrongAgain ? ` (${r.wrongAgain} I had already fixed last time)` : ""}` : ""}${moved ? `; ${moved.it.title} moved to ${S.iso(moved.due)}` : ""}. ${String(r.toast || "").slice(0, 100)}`);
}

module.exports = {
  id: WF,
  seed(seed, S){ S.store("core").announceBy = WF; },
  async init(S){
    const st = S.store(WF); st.mode = modeOf(S); st.num = {}; st.movedKeys = {}; st.fixedOnce = {}; st.wrongTitles = []; st.last = 0;
    S.store("core").announceBy = WF;
    await run(S, true);
  },
  async day(S){
    const st = S.store(WF), every = ((S.p.wfp || {})[WF] || {}).refreshWeekly ? 7 : 14;
    if (S.d - st.last < every || S.R() < 0.15) return;
    st.last = S.d;
    await run(S, false);
  },
  async end(S){
    const st = S.store(WF), m = S.log.metrics[WF] || {};
    if (st.mode === "school" && (m.rowsWrongKind || 0) >= 3) {
      const kinds = [...new Set(st.wrongTitles.map(t => t.replace(/^[^:]+:\s*/, "").replace(/\d+/g, "N")))].slice(0, 6);
      S.finding(WF, "bug", 2, "homework from a school calendar imports as events, not tasks", `${m.rowsWrongKind} rows over ${m.imports} imports defaulted to Event (${m.rowsWrongAgain || 0} of them rows already fixed in an earlier import): ${kinds.join(", ")}. 01-calendar.js:387 TASK_RX has no "reading guide", "questions", "lab", "worksheet", "discussion", "problems", "case"; icsPlan:454 makes anything else an event.`);
    }
  },
  summary(S){ return {}; }
};
