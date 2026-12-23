// Notion import (Settings > Data and Backups > Import From Another App): a student moving from Notion brings in her whole
// workspace on day 0 (course pages with nested lecture pages, an Assignments database across all courses with Course, Type, Due,
// Status and Weight columns, each row with its own page of instructions, and a Term/Definition database), then re-imports
// mid-term after her study group added a few rows in Notion. Checks dates, courses, types, notes, and duplicates.
"use strict";
const fs = require("fs"), path = require("path");
const U = require("./A-lib/util");
const {zip} = require("./A-lib/zip");
const ID = "notion-import";

const MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const hex = (S, k) => { let h = ""; for (let i = 0; i < 32; i++) h += "0123456789abcdef"[(k * 7 + i * 13 + S.p.id.length) % 16]; return h; };
const longDate = iso => { const [y, m, d] = iso.split("-").map(Number); return `${MON[m - 1]} ${d}, ${y}`; };
const time12 = t => { if (!t) return ""; let [h, m] = t.split(":").map(Number); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return ` ${h}:${String(m).padStart(2, "0")} ${ap}`; };
const csvq = v => /[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
const EXTRA = [{title: "Study group: Exam 2 review session", course: "PSYC 330", type: "Other", d: 52}, {title: "Psi Chi application", course: "", type: "Other", d: 58}, {title: "Office hours question list", course: "PSYC 301", type: "Other", d: 49}];

function build(S, day, withExtra){
  const ws = "School", term = "Spring 2027", files = [];
  let k = 1;
  const md = (dir, title, body) => files.push([`Export/${dir ? dir + "/" : ""}${title} ${hex(S, k++)}.md`, body]);
  md(ws, term, `# ${term}\n\n` + S.p.courses.map(c => `- [${c.code} ${c.name}](${encodeURIComponent(term)}/${encodeURIComponent(c.code + " " + c.name)}.md)`).join("\n") + `\n\nGoals: 3.7 GPA, apply to Psi Chi.`);
  S.p.courses.forEach((c, i) => {
    const dir = `${ws}/${term}`;
    md(dir, `${c.code} ${c.name}`, `# ${c.code} ${c.name}\n\nProfessor office hours Tue 2-4.\n\n## Lectures\n\n- [Lecture 1](Lecture%201.md)\n- [Lecture 2](Lecture%202.md)\n\n> Grading: see syllabus`);
    for (let L = 1; L <= 3; L++) md(`${dir}/${c.code} ${c.name}`, `Lecture ${L} ${["Intro and overview", "Key concepts", "Review"][L - 1]}`, `# Lecture ${L}\n\n## Main ideas\n\n- **${c.nick}** idea ${L}: definition and an example\n- [ ] re-read slides\n\nSee also [Lecture ${L + 1}](Lecture%20${L + 1}.md)`);
  });
  md(ws, "Study Tips", "# Study Tips\n\n- Pomodoro 25/5\n- Active recall > rereading\n- [ ] make a weekly plan on Sundays");
  // the task database: everything known by `day`, with status
  const rows = [["Name", "Course", "Type", "Due", "Status", "Weight", "Notes"]];
  const items = S.sts.filter(s => s.it.known === "syl" || (typeof s.it.known === "number" && s.due - s.it.known <= day));
  items.forEach(s => {
    const iso = S.iso(s.due), st = s.doneDay != null && s.doneDay <= day && !s.it.exam ? "Done" : s.due < day + 0 && s.it.exam ? "Done" : "Not started";
    rows.push([s.it.title, s.it.course, s.it.type, longDate(iso) + time12(s.it.time), st, s.it.wt ? Math.round(s.it.wt * 10) / 10 + "%" : "", ""]);
  });
  if (withExtra) EXTRA.forEach(x => rows.push([x.title, x.course, x.type, longDate(S.iso(x.d)), "Not started", "", "added by the study group"]));
  const csv = rows.map(r => r.map(csvq).join(",")).join("\n");
  const db = `${ws}/${term}/Assignments ${hex(S, 99)}`;
  files.push([`Export/${db}_all.csv`, csv], [`Export/${db}.csv`, csv]);
  // each database row has its own page, with the instructions the student pasted in
  items.filter(s => /Proposal|Essay|Exam|Midterm/.test(s.it.title)).forEach(s => md(`${ws}/${term}/Assignments`, s.it.title, `# ${s.it.title}\n\nCourse: ${s.it.course}\n\nRequirements: ${/Exam|Midterm/.test(s.it.title) ? "covers chapters 1-5, bring a #2 pencil, closed book" : "8-10 pages, APA 7, at least 6 peer-reviewed sources"}.`));
  files.push([`Export/${ws}/${term}/Cog Psych Terms ${hex(S, 77)}.csv`, "Term,Definition\n" + [["Schema", "An organized framework of knowledge"], ["Chunking", "Grouping items to fit working memory"], ["Priming", "Earlier exposure speeds later processing"], ["Encoding", "Getting information into memory"], ["Heuristic", "A mental shortcut"], ["Prototype", "The most typical member of a category"]].map(r => r.map(csvq).join(",")).join("\n")]);
  return {inner: zip(files), nPages: files.filter(f => /\.md$/.test(f[0]) && !/\/Assignments\//.test(f[0])).length, nRows: items.length + (withExtra ? EXTRA.length : 0), nDone: rows.filter(r => r[4] === "Done").length};
}

async function openImport(S){
  await S.clear("before import");
  const ok = await S.click('[data-act="menu"]', ID, "the menu (Settings)");
  if (!ok) { S.finding(ID, "ux", 2, "Settings menu not found", ""); return false; }
  await U.sleep(300);
  await S.click('.us-cat[data-us="data"]', ID, "Settings > Data and Backups");
  await S.page.evaluate(() => { const t = [...document.querySelectorAll(".us-pane.on .us-sub-tab")].find(x => /Export/.test(x.textContent)); if (t) t.click(); });
  await U.sleep(250);
  if (!(await S.click('dialog[open] [data-act="ia-open"]', ID, "Import From Another App"))) { S.finding(ID, "ux", 2, "Import From Another App isn't under Settings > Data and Backups", ""); return false; }
  await S.page.waitForSelector("dialog[open] .ia-sheet", {timeout: 4000}).catch(() => {});
  return true;
}

async function runImport(S, file, pick){
  if (!(await openImport(S))) return null;
  await S.page.setInputFiles("#iaFile", file);
  if (!(await S.page.waitForSelector("#iaSum", {timeout: 20000}).then(() => true, () => false))) { S.finding(ID, "bug", 3, "the Notion export couldn't be read", await S.page.evaluate(() => (document.querySelector("#iaMsg") || {}).textContent || "")); return null; }
  const pv = await S.page.evaluate(() => ({sum: document.querySelector("#iaSum").textContent.trim(), body: document.querySelector("dialog[open] .sheet-body").innerText.replace(/\s+/g, " ").slice(0, 600),
    rows: [...document.querySelectorAll("dialog[open] .ia-row")].map((r, i) => ({i, text: r.innerText.replace(/\s+/g, " ").slice(0, 120), on: !!(r.querySelector("[data-ia-on]") || {}).checked, course: (r.querySelector("[data-ia-course]") || {}).value || ""}))}));
  if (pick) await pick(pv);
  const before = new Set((await S.tasks()).map(t => t.id)), notesBefore = new Set((await U.notes(S)).map(n => n.id));
  const go = await S.page.locator("#iaGo").isEnabled().catch(() => false);
  if (go) { await S.click("#iaGo", ID, "Import"); await U.sleep(700); }
  const toast = await S.toast();
  await S.clear("after import");
  const tasks = (await S.tasks()).filter(t => !before.has(t.id)), notes = (await U.notes(S)).filter(n => !notesBefore.has(n.id));
  return {pv, go, toast, tasks, notes};
}

module.exports = {
  id: ID,
  seed(seed, S){ S.store("core").announceBy = ID; },
  init: async S => {
    const st = S.store(ID); st.fixes = 0; st.fixed = {};
    const dir = path.join(S.OUT, "files"); fs.mkdirSync(dir, {recursive: true});
    const ex = build(S, 0, false), file = path.join(dir, `${S.p.id}-Export-1.zip`);
    fs.writeFileSync(file, zip([[`Export-${hex(S, 5)}-Part-1.zip`, ex.inner]]));
    const r = await runImport(S, file, async pv => {
      // one course list per database: the Assignments database holds all three courses, so there's no right choice; the deck is Cog Psych's
      for (const row of pv.rows) if (/Cog Psych Terms/.test(row.text)) await S.page.selectOption(`dialog[open] [data-ia-course="${row.i}"]`, S.courseId("PSYC 330")).catch(() => {});
      S.journal(ID, `Import preview: "${pv.sum}" ${pv.rows.map(x => `[${x.text}${x.course ? " -> " + x.course : ""}]`).join(" ")}`);
    });
    if (!r) return;
    S.metric(ID, "firstImport", {sum: r.pv.sum, tasks: r.tasks.length, notes: r.notes.length, rows: ex.nRows, pages: ex.nPages}, "set");
    // match the imported tasks to what's really due
    const byKey = new Map(r.tasks.map(t => [t.title.toLowerCase() + "|" + t.due, t]));
    let wrongDate = 0, wrongTime = 0, noCourse = 0, typeOther = 0, matched = 0, noWeight = 0, lostNotes = 0;
    for (const s of S.sts.filter(x => x.it.known === "syl")) {
      const t = byKey.get(s.it.title.toLowerCase() + "|" + S.iso(s.due)) || r.tasks.find(x => x.title === s.it.title && !S.sts.some(y => y.appId === x.id));
      if (!t) continue;
      matched++; s.appId = t.id; s.inApp = "notion";
      if (t.due !== S.iso(s.due)) wrongDate++;
      if ((s.it.time || "") !== (t.time || "") && s.it.time !== "23:59") wrongTime++;
      if (!t.courseId) noCourse++;
      if (t.type === "Other" && s.it.type !== "Other") typeOther++;
      if (s.it.wt > 0 && !(t.weight > 0)) noWeight++;
    }
    const noteTexts = await S.app(A => Object.values(A.state.tasks).map(t => t.notes || "").join("\n"));
    if (!/Requirements:/.test(noteTexts) && !r.notes.some(n => /Requirements:/.test(n.text))) lostNotes = 1;
    S.metric(ID, "firstImportCheck", {matched, of: S.sts.filter(x => x.it.known === "syl").length, wrongDate, wrongTime, noCourse, typeOther, noWeight}, "set");
    if (noCourse) S.finding(ID, "missing", 3, "a Notion task database's Course column is ignored: every task lands in one course (or none)",
      `${noCourse} of ${matched} imported tasks have no course. The preview offers one course per database (97-import-apps.js preview: one [data-ia-course] per group) and notionTable (97-import-apps.js:513) never reads a Course/Class column, so a student's single all-courses Assignments database can't be split by course. Grades, Exam Prep, course pages and the plan's course weighting all need it.`);
    if (typeOther) S.finding(ID, "missing", 2, "imported Notion tasks are all type Other: the Type column (Exam, Reading, Lab) is dropped",
      `${typeOther} tasks came in as "Other" (commit() in 97-import-apps.js always passes type: "Other"). Exams aren't exams (no Exam Mode, no Exam Prep, no exam weighting), readings get no pages pace.`);
    if (noWeight) S.finding(ID, "missing", 1, "a Notion Weight column is dropped on import", `${noWeight} tasks had a weight in Notion and none in Studyboard (notionTable reads no weight column).`);
    if (wrongDate) S.finding(ID, "bug", 2, "Notion due dates came in on the wrong day", `${wrongDate} of ${matched}`);
    if (lostNotes) S.finding(ID, "missing", 2, "the instructions on a Notion database row's own page are dropped",
      `Each Assignments row has a page ("Requirements: 8-10 pages, APA 7…"); plan() skips every Markdown file under a database folder (97-import-apps.js:560 dbDirs) and the row's notes come only from a Notes column, so the instructions vanish.`);
    // the pages: one course for all, the nested lecture pages flattened, Notion's own links lost
    const flat = r.notes.filter(n => !n.courseId).length;
    const linksKept = r.notes.filter(n => /\[\[/.test(n.text)).length, hadLinks = r.notes.filter(n => /Lecture \d/.test(n.text) && /See also|Lectures/.test(n.text)).length;
    S.metric(ID, "pages", {notes: r.notes.length, noCourse: flat, withLinks: linksKept, couldLink: hadLinks}, "set");
    if (flat && flat === r.notes.length) S.finding(ID, "integration", 2, "Notion pages nested under a course page come in with no course",
      `${flat} of ${r.notes.length} pages came in as notes with no course, though ${r.notes.filter(n => /^Lecture/.test(n.text)).length} were nested under "PSYC 301 Research Methods" etc. The pages group always starts at "No course" (preview: courseId "" for notes) and plan() keeps each page's folder (p.dir) but nothing uses it. They won't be found by Ask Your Course for a course, or archived with it at term end.`);
    if (hadLinks && !linksKept) S.finding(ID, "missing", 1, "links between Notion pages become plain text instead of [[links]]", `${hadLinks} pages linked other pages ("See also [Lecture 2](Lecture%202.md)"); mdInline keeps only the words.`);
    S.journal(ID, `Imported my Notion: ${r.toast || r.pv.sum}. ${matched} assignments matched, ${noCourse} with no course, ${typeOther} typed as Other. I'll fix them as they come up.`);
    // from now on new work is added in Studyboard
    S.store("core").announceBy = null;
  },
  async day(S){
    const st = S.store(ID); if (st.fixes == null) return;
    // fix imported tasks coming up in the next 10 days: course and type, by hand
    const tasks = await S.tasks();
    for (const s of S.sts.filter(x => x.inApp === "notion" && !st.fixed[x.appId] && x.due - S.d <= 10 && x.due >= S.d)) {
      const t = tasks.find(x => x.id === s.appId); st.fixed[s.appId] = true;
      if (!t || (t.courseId && t.type !== "Other")) continue;
      if (!(await U.openTask(S, t.id, true))) continue;
      await S.page.selectOption('dialog[open] select[name="courseId"]', S.courseId(s.it.course)).catch(e => S.fail(ID, "fix course", e));
      await S.page.selectOption('dialog[open] select[name="type"]', s.it.type).catch(e => S.fail(ID, "fix type", e));
      await S.click("dialog[open] [data-submit]", ID, "Save the task"); await U.sleep(300); await S.clear("after fix");
      st.fixes++; S.metric(ID, "tasksFixedByHand", 1);
    }
    // mid-term: the study group added rows in Notion; she exports again and imports
    if (S.d >= 45 && !st.reimported) {
      st.reimported = true;
      const ex = build(S, S.d, true), file = path.join(S.OUT, "files", `${S.p.id}-Export-2.zip`);
      fs.writeFileSync(file, zip([[`Export-${hex(S, 6)}-Part-1.zip`, ex.inner]]));
      const have = await S.tasks();
      const r = await runImport(S, file, async pv => { S.journal(ID, `Re-import preview: "${pv.sum}" ${pv.rows.map(x => `[${x.text}${x.on ? "" : " (unticked)"}]`).join(" ")}`); });
      if (!r) return;
      const key = t => t.title.toLowerCase() + "|" + t.due;
      const haveKeys = new Set(have.map(key)), haveTitles = new Set(have.map(t => t.title.toLowerCase()));
      const dupes = r.tasks.filter(t => haveKeys.has(key(t)) || haveTitles.has(t.title.toLowerCase()));
      const fresh = r.tasks.filter(t => EXTRA.some(x => x.title === t.title));
      S.metric(ID, "reimport", {taskRowsInFile: ex.nRows, done: ex.nDone, imported: r.tasks.length, duplicates: dupes.length, newRowsIn: fresh.length, notes: r.notes.length, noteDupes: r.notes.length}, "set");
      if (dupes.length) S.finding(ID, "bug", 3, "re-importing an updated Notion export duplicates every task already in the planner",
        `Day ${S.d}: the export had ${ex.nRows} rows (${ex.nDone} Done, 3 new). Import made ${r.tasks.length} tasks, ${dupes.length} of them copies of tasks already here (e.g. "${dupes[0].title}"). IA.already (97-import-apps.js:591) only unticks a whole database when 80% of its rows match by title and due date; with finished rows left out and dates the student moved, it doesn't, and there's no per-row check. ${r.notes.length} pages were also imported again as new notes.`);
      if (r.notes.length) S.metric(ID, "notesDuplicated", r.notes.length, "set");
      // she undoes it all and types the 3 new ones herself
      if (dupes.length) {
        await S.page.keyboard.press("Control+z"); await U.sleep(500);
        const left = (await S.tasks()).length;
        S.journal(ID, `The re-import doubled my assignments (${dupes.length} copies). I hit Undo (${left} tasks now) and added the three new ones by hand.`);
        for (const x of EXTRA) await S.quickAdd(`${x.title} ${U.duePhrase(S, x.d)}`, ID);
      }
    }
  },
  summary(S){ const st = S.store(ID); return {tasksFixedByHand: st.fixes || 0}; },
};
