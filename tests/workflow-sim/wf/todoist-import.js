// Moving from Todoist: the student adds her courses, then imports her Todoist backup (one CSV per project: each course and
// Personal, with sections, priorities p1-p4, recurring tasks, sub-tasks with their own dates, labels, times), and re-imports a
// fresh backup mid-term. Brings the items in (announceBy), maps them to the truth, and checks what was kept or lost.
// wfp: {format: "csv" | "zip", personal: n (personal tasks)}
"use strict";
const fs = require("fs"), path = require("path");
const U = require("./D-lib/util");
const ID = "todoist-import";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], DOWN = ["", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const td = (S, d, time) => { const x = new Date(S.iso(d) + "T00:00:00Z"); return `${MON[x.getUTCMonth()]} ${x.getUTCDate()} ${x.getUTCFullYear()}${time ? " " + time : ""}`; };
const ampm = t => { if (!t) return ""; let [h, m] = t.split(":").map(Number); const p = h >= 12 ? "pm" : "am"; h = h % 12 || 12; return `${h}:${String(m).padStart(2, "0")}${p}`; };
const q = s => /[",\n]/.test(s) ? `"${String(s).replace(/"/g, '""')}"` : String(s);
const HEAD = "TYPE,CONTENT,DESCRIPTION,PRIORITY,INDENT,AUTHOR,RESPONSIBLE,DATE,DATE_LANG,TIMEZONE,DURATION,DURATION_UNIT,DEADLINE,DEADLINE_LANG";
const row = (type, content, o) => [type, content, o.desc || "", o.prio || 1, o.indent || 1, type === "task" ? "Noor" : "", "", o.date || "", o.date ? "en" : "", "", "", "", "", ""].map(q).join(",");

// What's in her Todoist on a given day: each course a project, weekly work as ONE recurring task (how Todoist users keep it),
// exams and papers as dated tasks with p1, a paper's sub-tasks with their own dates, labels in the title
function exportFor(S, fromDay){
  const files = [], series = {};
  S.p.courses.forEach((c, ci) => {
    const lines = [HEAD], items = S.sts.filter(s => s.it.course === c.code && s.due >= fromDay && !s.markedDone);
    const groups = {};
    items.forEach(s => { const base = s.it.title.replace(/\s*\d+$/, ""); (groups[base] = groups[base] || []).push(s); });
    const secs = {Exams: [], Homework: [], Papers: []};
    Object.entries(groups).forEach(([base, list]) => {
      if (list.length >= 4 && list.every(s => s.it.n)) { // weekly: one recurring task
        const s0 = list[0], dow = S.dow(s0.due);
        secs.Homework.push(row("task", `${base} @${c.nick.split(" ")[0]}`, {prio: 2, date: `every ${DOWN[dow]}${s0.it.time ? " at " + ampm(s0.it.time) : ""}`, desc: `${c.code} weekly`}));
        series[c.code + "|" + base] = list.map(s => s.key);
      } else list.forEach(s => {
        const sec = s.it.exam ? "Exams" : (s.it.E || 0) >= 8 ? "Papers" : "Homework";
        secs[sec].push(row("task", s.it.title, {prio: s.it.exam || (s.it.wt || 0) >= 10 ? 4 : (s.it.wt || 0) >= 5 ? 3 : 1, date: td(S, s.due, s.it.time)}));
        if ((s.it.E || 0) >= 15) [["Pick a topic and question", -24], ["Annotated bibliography", -14], ["Full draft to the writing center", -5]].forEach(([t, off]) => { if (s.due + off > fromDay) secs[sec].push(row("task", t, {indent: 2, date: td(S, s.due + off), prio: 3})); });
      });
    });
    Object.entries(secs).forEach(([k, rs]) => { if (rs.length) { lines.push(row("section", k, {})); lines.push(...rs); } });
    files.push([`${c.code} ${c.name} [22033${ci}6141].csv`, lines.join("\r\n") + "\r\n"]);
  });
  const n = S.wfp(ID).personal || 10, P = [["Call mom", "every sunday at 7pm", 1], ["Laundry", "every saturday", 1], ["Pay rent", "every month on the 1st", 4], ["Renew passport", td(S, fromDay + 20), 3], ["Gym @health", "every mon, wed, fri at 7am", 2],
    ["Book dentist appointment", td(S, fromDay + 9), 2], ["Groceries @errands", "every sunday", 1], ["Apply for summer internship @career", td(S, fromDay + 30, "17:00"), 4], ["Update resume @career", td(S, fromDay + 15), 3], ["Weekly review", "every friday at 4pm", 3], ["Club meeting notes", "every thursday", 1], ["Return library books", td(S, fromDay + 12), 2]];
  files.push([`Personal [2203399999].csv`, [HEAD, ...P.slice(0, n).map(([t, d, pr]) => row("task", t, {date: d, prio: pr}))].join("\r\n") + "\r\n"]);
  return {files, series};
}
async function addCourses(S){
  const have = await S.page.evaluate(() => Object.values(window.__sbApp.state.courses).map(c => c.code));
  for (const c of S.p.courses) {
    if (have.includes(c.code)) continue;
    await S.act("new-course"); await U.sleep(300);
    await S.page.fill('dialog[open] input[name="name"]', c.name).catch(() => {}); await S.page.fill('dialog[open] input[name="code"]', c.code).catch(() => {});
    await U.saveForm(S); await S.clear();
  }
  const ids = await S.page.evaluate(() => Object.values(window.__sbApp.state.courses).map(c => ({id: c.id, code: c.code})));
  S.metric(ID, "coursesMade", ids.length, "set");
  return ids;
}
async function importFile(S, file, label){
  await S.act("ia-open"); await U.sleep(300);
  await S.page.setInputFiles("#iaFile", file).catch(e => S.fail(ID, "pick file", e));
  await S.page.waitForSelector("#iaSum", {timeout: 20000}).catch(() => {});
  const pv = await S.page.evaluate(() => ({sum: (document.querySelector("#iaSum") || {}).textContent || "", body: ((document.querySelector("dialog[open] .sheet-body") || {}).innerText || "").replace(/\s+/g, " ").slice(0, 600),
    rows: [...document.querySelectorAll("dialog[open] .ia-row")].map(r => ({name: (r.querySelector("b") || {}).textContent, sub: (r.querySelector(".sub") || {}).textContent, on: (r.querySelector("[data-ia-on]") || {}).checked, course: (r.querySelector("[data-ia-course]") || {}).value}))}));
  S.journal(ID, `${label}: ${pv.sum} ${pv.rows.map(r => `${r.name} -> ${r.course || "no course"}${r.on ? "" : " (unticked)"}`).join("; ")}`);
  const can = await S.page.locator("#iaGo:not([disabled])").count();
  if (can) { await S.page.click("#iaGo"); await U.sleep(600); }
  await S.clear();
  return pv;
}
module.exports = {
  id: ID,
  seed(seed, S){ S.store("core").announceBy = ID; },
  async init(S){
    const st = S.store(ID); S.store("core").announceBy = ID;
    const dir = path.join(S.OUT, "todoist-" + S.p.id); fs.mkdirSync(dir, {recursive: true});
    await addCourses(S);
    const ex = exportFor(S, 0); st.series = ex.series;
    const zpath = path.join(dir, "Todoist backup 2027-01-11.zip"); fs.writeFileSync(zpath, U.zip(ex.files.map(([n, t]) => [n, t, true])));
    const before = (await U.allTasks(S)).length;
    const pv = await importFile(S, zpath, "Imported my Todoist backup");
    const ts = await U.allTasks(S), made = ts.length - before;
    S.metric(ID, "tasksImported", made, "set"); S.metric(ID, "previewRows", pv.rows.length, "set");
    S.metric(ID, "projectsMatchedToCourse", pv.rows.filter(r => r.course).length, "set");
    // what's kept: map the truth
    let mapped = 0; const byTitle = new Map(); ts.forEach(t => byTitle.set(t.title + "|" + t.due, t));
    S.sts.forEach(s => { const t = byTitle.get(s.it.title + "|" + S.iso(s.due)); if (t) { s.appId = t.id; s.inApp = "imported"; mapped++; } });
    // a recurring task became one dated task: the first of its series
    let seriesKept = 0;
    Object.entries(st.series).forEach(([k, keys]) => { const base = k.split("|")[1]; const t = ts.find(x => x.title.startsWith(base)); if (t) { seriesKept++; const s = S.byKey.get(keys.find(kk => S.iso(S.byKey.get(kk).due) === t.due) || keys[0]); if (s && !s.appId) { s.appId = t.id; s.inApp = "imported"; mapped++; } } });
    const types = {}; ts.forEach(t => { types[t.type] = (types[t.type] || 0) + 1; });
    const prios = {}; ts.forEach(t => { prios[t.priority] = (prios[t.priority] || 0) + 1; });
    const rec = ts.filter(t => t.seriesId || t.repeat).length, withAt = ts.filter(t => /@\w/.test(t.title)).length, cl = ts.filter(t => (t.checklist || []).length);
    const syl = S.sts.length;
    S.metric(ID, "truthItemsMapped", `${mapped}/${syl}`, "set"); S.metric(ID, "types", JSON.stringify(types), "set"); S.metric(ID, "priorities", JSON.stringify(prios), "set");
    S.metric(ID, "recurringKept", rec, "set"); S.metric(ID, "titlesWithLabels", withAt, "set");
    const seriesItems = Object.values(st.series).reduce((a, l) => a + l.length, 0);
    S.journal(ID, `Imported ${made} tasks; ${mapped} of my ${syl} course items are in. Types: ${JSON.stringify(types)}. Priorities: ${JSON.stringify(prios)}. ${Object.keys(st.series).length} weekly recurring tasks came in as ${seriesKept} one-off tasks (${seriesItems} assignments).`);
    if (!rec && Object.keys(st.series).length) S.finding(ID, "missing", 3, "recurring Todoist tasks lose their repeat: a weekly problem set becomes one task", `Noor's Todoist keeps weekly work as one recurring task ("Problem Set @macro", every friday at 11:59pm). The import makes ${seriesKept} single tasks dated the next occurrence; the repeat is dropped (todoist() in src/js/97-import-apps.js:462 keeps only looseDate(DATE)), so ${seriesItems - seriesKept} later assignments are simply missing. The app has its own repeating tasks (seriesId), but the importer doesn't create a series.`, {series: Object.keys(st.series)});
    if (types.Other === made) S.finding(ID, "bug", 2, "every Todoist task comes in as type Other: exams aren't exams, papers aren't assignments", `${made} imported tasks, all type "Other" (commit() in src/js/97-import-apps.js:874 hard-codes type: "Other"). Midterms and finals don't get Exam Prep or study blocks, and the type-based estimates don't apply. The quick-add parser already infers a type from the title ("Final Exam" -> Exam).`, {types});
    if (withAt) S.finding(ID, "missing", 1, "Todoist labels stay in the task titles (\"Problem Set @macro\")", `${withAt} titles keep their @label; labels aren't mapped to anything (tags, course or type).`);
    const pk = ts.find(t => /Research Paper/.test(t.title));
    if (pk && (pk.checklist || []).length) S.finding(ID, "missing", 2, "a Todoist sub-task's own due date is lost: sub-tasks become undated checklist steps", `"${pk.title}" came in with ${pk.checklist.length} checklist steps (${pk.checklist.map(c => c.text).join(", ")}); their dates in Todoist (topic, annotated bibliography, draft to the writing center) are gone, so nothing reminds her 2 weeks before. These map naturally onto milestones (breakdownOf + step), which the app already has.`);
    if ((prios.med || 0) > made * 0.6) S.metric(ID, "p3p4CollapsedToMedium", 1, "set");
    st.reimported = false;
  },
  async day(S){
    const st = S.store(ID);
    // Noor re-types each missing occurrence of a weekly series a week ahead, by quick-add (the core won't, the importer brings items in)
    const miss = S.sts.filter(s => !s.appId && s.due - S.d <= 7 && s.due >= S.d && !s.inApp);
    for (const s of miss.slice(0, 4)) {
      const c = S.courseByCode.get(s.it.course) || {};
      const made = await S.quickAdd(`${c.code} ${s.it.title} due ${S.iso(s.due)}${s.it.time ? " " + ampm(s.it.time) : ""}`, ID);
      if (made.length) { s.appId = made[0].id; s.inApp = "added"; S.metric(ID, "itemsRetypedByHand", 1); } else s.inApp = "failed";
    }
    // mid-term: a fresh Todoist backup imported again (she still captures in Todoist on her phone)
    if (!st.reimported && S.d >= Number(process.env.D_REIMPORT || 49)) {
      st.reimported = true;
      const ex = exportFor(S, S.d), dir = path.join(S.OUT, "todoist-" + S.p.id), z = path.join(dir, "Todoist backup mid-term.zip");
      // two new tasks she captured in Todoist since
      ex.files[0][1] += row("task", "Office hours: ask about paper sources", {date: td(S, S.d + 3, "14:00"), prio: 3}) + "\r\n" + row("task", "Print the reading packet", {date: td(S, S.d + 2), prio: 1}) + "\r\n";
      fs.writeFileSync(z, U.zip(ex.files.map(([n, t]) => [n, t, true])));
      const before = await U.allTasks(S);
      const pv = await importFile(S, z, "Re-imported a fresh Todoist backup");
      const after = await U.allTasks(S), added = after.filter(t => !before.some(b => b.id === t.id));
      const key = t => t.title + "|" + t.due, seen = new Set(before.map(key)), dups = added.filter(t => seen.has(key(t)));
      const newOnes = added.filter(t => /Office hours: ask|reading packet/.test(t.title)).length;
      S.metric(ID, "reimportAdded", added.length, "set"); S.metric(ID, "reimportDuplicates", dups.length, "set"); S.metric(ID, "reimportNewKept", newOnes, "set");
      S.metric(ID, "reimportRowsUnticked", pv.rows.filter(r => !r.on).length, "set");
      if (dups.length) S.finding(ID, "bug", 2, "re-importing a fresh Todoist backup duplicates tasks already imported", `${dups.length} duplicates (${dups.slice(0, 3).map(t => t.title).join(", ")}...). already() in src/js/97-import-apps.js:591 is all-or-nothing per project: a project with fewer than 80% of its tasks already here is imported whole, duplicates included; one with 80%+ is unticked whole, so its new tasks are skipped.`);
      if (newOnes < 2) S.finding(ID, "bug", 2, "a re-import skips the new tasks in a project that was imported before", `The two tasks added in Todoist since the first import (in ${ex.files[0][0]}) ${newOnes ? "only partly" : "did not"} come in: the project was marked "Already imported" and unticked as a whole (already() in src/js/97-import-apps.js:591-594). There's no per-task merge.`);
    }
  },
};
