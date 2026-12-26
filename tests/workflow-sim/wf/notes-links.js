// Notes and links: a note per reading / case / lecture made on the Notes board, attached to its task or [[linked]] to it, notes
// that [[link]] each other (a weekly outline linking the case briefs), the task's Linked row, and links surviving renames.
// Params (wfp["notes-links"]): briefsPerReading (law: case briefs per reading, default 0 = one note per reading or lecture),
// lectureNotes (chance of a note after a class, default 0.5).
"use strict";
const U = require("./A-lib/util");
const ID = "notes-links";

const CASES = ["Palsgraf v. Long Island R.R.", "Vosburg v. Putney", "Garratt v. Dailey", "Summers v. Tice", "Rylands v. Fletcher", "MacPherson v. Buick", "Escola v. Coca-Cola", "Greenman v. Yuba Power", "Tarasoff v. Regents", "Byrne v. Boadle",
  "Old Chief v. United States", "Michelson v. United States", "Huddleston v. United States", "Crawford v. Washington", "Davis v. Washington", "Mutual Life v. Hillmon", "Shepard v. United States", "Daubert v. Merrell Dow", "Kumho Tire v. Carmichael", "Tome v. United States",
  "Ybarra v. Spangard", "Hammontree v. Jenner", "Vaughan v. Menlove", "The T.J. Hooper", "United States v. Carroll Towing", "Rowland v. Christian", "Dillon v. Legg", "Thing v. La Chusa", "Bily v. Arthur Young", "Li v. Yellow Cab",
  "Williamson v. United States", "Bourjaily v. United States", "Idaho v. Wright", "Ohio v. Roberts", "Melendez-Diaz v. Massachusetts", "Bullcoming v. New Mexico", "Williams v. Illinois", "Hemphill v. New York", "Smith v. Arizona", "Giles v. California"];
const TOPICS = ["attention and the cocktail party effect", "working memory and the phonological loop", "long-term memory encoding", "schemas and reconstructive memory", "categorization and prototypes", "mental imagery", "problem solving and insight", "heuristics and biases", "language comprehension", "decision making under risk",
  "thematic coding", "grounded theory", "interview protocols", "positionality and reflexivity", "field notes", "case selection", "coding reliability", "memo writing", "Bourdieu on field and habitus", "Goffman on frame analysis"];

function briefText(name, reading){
  const short = name.split(" v. ")[0];
  return `# ${name}\nFacts: ${short} sued after the injury; the trial court ruled for the defendant.\nIssue: whether the duty reached this plaintiff.\nHolding: no duty to an unforeseeable plaintiff (proximate cause).\nRule: liability follows the foreseeable risk.\nFrom [[${reading}]]`;
}

async function newNote(S, text, courseId, taskId){
  await U.tab(S, "notes");
  const before = new Set((await U.notes(S)).map(n => n.id));
  await S.act("note-new"); await U.sleep(400);
  if (!(await S.page.locator("#noteText").count())) { S.fail(ID, "new note", "no #noteText"); return null; }
  await S.page.fill("#noteText", text);
  if (courseId) await S.page.selectOption(".note.editing select.note-course", courseId).catch(e => S.fail(ID, "note course", e));
  let attached = false;
  if (taskId) {
    const opts = await S.page.$$eval(".note.editing select.note-task option", os => os.map(o => o.value)).catch(() => []);
    if (opts.includes(taskId)) { await S.page.selectOption(".note.editing select.note-task", taskId); attached = true; }
  }
  await U.sleep(200);
  // tap away from the note to close it
  await S.page.keyboard.press("Escape"); await U.sleep(200);
  if (await S.page.locator(".note.editing").count()) { await S.page.click("#nbBoard", {position: {x: 5, y: 5}}).catch(() => {}); await U.sleep(200); }
  const after = (await U.notes(S)).filter(n => !before.has(n.id));
  const n = after[0];
  if (!n) { S.finding(ID, "bug", 2, "a new note was lost", text.slice(0, 60)); return null; }
  if (n.text !== text) S.finding(ID, "bug", 2, "a note's text didn't save as typed", `typed ${text.length} chars, saved ${n.text.length}: ${JSON.stringify(n.text.slice(0, 80))}`);
  return {id: n.id, attached, n};
}

// what a task's Linked row shows
async function linkedChips(S, taskId){
  if (!(await U.openTask(S, taskId, true))) return null;
  const cs = await S.page.evaluate(() => [...document.querySelectorAll("#dlg .lk-row .lk-chip:not(.lk-more)")].map(b => ({id: b.dataset.id, name: (b.querySelector(".lk-n") || b).textContent})));
  await U.closeDlg(S);
  return cs;
}
// how [[links]] in a note show on the board: resolved or "miss"
async function linkStates(S, noteId){
  await U.tab(S, "notes");
  return S.page.evaluate(id => [...document.querySelectorAll(`.note[data-note="${id}"] .note-link`)].map(b => ({name: b.dataset.name, miss: b.classList.contains("miss")})), noteId);
}

module.exports = {
  id: ID,
  init: async S => { const st = S.store(ID); st.made = []; st.k = 0; st.outlines = []; st.checked = {}; },
  async day(S){
    const st = S.store(ID), w = S.wfp(ID); if (!st.made) return;
    const briefs = w.briefsPerReading || 0;
    const tasks = await S.tasks();
    // 1. notes for the work in front of the student: a reading being read today (due in the next 2 days) or just finished
    const now = S.sts.filter(s => s.appId && !s.noted && (s.it.type === "Reading" || (!briefs && /Lecture|Chapter|Week/.test(s.it.title))) && s.due - S.d <= 1 && s.due >= S.d - 2).slice(0, 2);
    for (const s of now) {
      s.noted = true;
      const t = tasks.find(x => x.id === s.appId); if (!t) continue;
      const n = briefs ? briefs : 1;
      for (let i = 0; i < n; i++) {
        const name = briefs ? CASES[st.k % CASES.length] + (st.k >= CASES.length ? " II" : "") : `${U.nickOf(S, t.courseId)} notes: ${TOPICS[st.k % TOPICS.length]}`;
        st.k++;
        // a brief written while reading is attached to the reading; one written after finishing it can only link it
        const done = t.status === "done";
        const text = briefs ? briefText(name, t.title) : `${name}\n- key idea from ${t.title}\n- question for class\nSee [[${t.title}]]`;
        const r = await newNote(S, text, t.courseId, t.id);
        if (!r) continue;
        if (done && r.attached) S.metric(ID, "notesAttachedToFinished", 1);
        else if (done) {
          S.finding(ID, "ux", 2, "a note can't be attached to a task that's already finished",
            `The note's "Attach to a task" list (01-notes.js noteTaskOpts) only offers open tasks, so a brief written right after finishing "${t.title}" can only [[link]] it. Most notes are written after the reading.`, t.title);
          S.metric(ID, "notesLinkedNotAttached", 1);
        } else if (!r.attached) S.finding(ID, "bug", 2, "an open task wasn't offered in the note's Attach list", t.title);
        else S.metric(ID, "notesAttached", 1);
        st.made.push({id: r.id, name, taskId: t.id, cid: t.courseId, d: S.d, brief: !!briefs, attached: r.attached});
        S.metric(ID, "notesMade", 1);
      }
      // the task's Linked row should show the notes
      const cs = await linkedChips(S, t.id);
      const mine = st.made.filter(m => m.taskId === t.id);
      if (cs) {
        const missing = mine.filter(m => !cs.some(c => c.id === m.id));
        S.metric(ID, "linkedRowChecks", 1);
        if (missing.length) S.finding(ID, "bug", 2, "a note that links or is attached to a task is missing from the task's Linked row", `${t.title}: missing ${missing.map(m => m.name).join(", ")}; row: ${JSON.stringify(cs.map(c => c.name))}`, t.title);
        else if (briefs) {
          const names = cs.map(c => c.name);
          if (names.some(x => /^#\s/.test(x))) S.finding(ID, "ux", 1, "a note titled with a # heading shows the # in its Linked chip", `chips: ${JSON.stringify(names.slice(0, 3))} (99-pro.js noteTitle keeps "# ")`);
        }
      }
    }
    // 2. Sunday: an outline note for the week that [[links]] the week's briefs / notes by their names
    if (S.dow() === 7 && st.made.some(m => m.d > S.d - 7 && !m.outlined)) {
      const wk = st.made.filter(m => m.d > S.d - 7 && !m.outlined);
      wk.forEach(m => { m.outlined = true; });
      const byC = {};
      wk.forEach(m => { (byC[m.cid] = byC[m.cid] || []).push(m); });
      for (const [cid, list] of Object.entries(byC)) {
        const text = `${U.nickOf(S, cid)} outline, week ${Math.floor(S.d / 7) + 1}\n` + list.map(m => `- [[${m.name}]]`).join("\n");
        const r = await newNote(S, text, cid, null);
        if (!r) continue;
        st.outlines.push({id: r.id, names: list.map(m => m.name)});
        const ls = await linkStates(S, r.id);
        const miss = ls.filter(x => x.miss);
        S.metric(ID, "outlineLinks", ls.length); S.metric(ID, "outlineLinksBroken", miss.length);
        if (miss.length) S.finding(ID, "bug", 2, "[[links]] to notes titled with a # heading don't resolve",
          `The outline links ${miss.length} of ${ls.length} notes by their title, e.g. [[${miss[0].name}]], but they show as missing ("Make a note called…"): the notes' first line is "# ${miss[0].name}" and the link index (99-pro.js noteTitle, used by linkIndex) keeps the "# ", while Search (30-search.js:340) and the note itself show the title without it.`, miss[0].name);
      }
    }
    // 3. links survive renames: once, mid-term, rename a task that notes link, and a note's title
    if (S.d >= 35 && !st.renamed) {
      const m = st.made.find(x => !x.attached && tasks.some(t => t.id === x.taskId)) || st.made.find(x => tasks.some(t => t.id === x.taskId));
      if (m) {
        st.renamed = true;
        const t = tasks.find(x => x.id === m.taskId), nu = t.title + " (rev.)";
        await U.openTask(S, t.id, true);
        await S.page.fill('dialog[open] input[name="title"]', nu); await S.click("dialog[open] [data-submit]", ID, "Save task"); await U.sleep(400); await S.clear("rename");
        const after = (await U.notes(S)).filter(n => st.made.some(x => x.taskId === t.id && x.id === n.id));
        const kept = after.filter(n => n.text.includes(`[[${nu}]]`)).length, linking = after.filter(n => /\[\[/.test(n.text)).length;
        S.metric(ID, "renameTaskLinksKept", `${kept}/${linking}`, "set");
        if (linking && kept < linking) S.finding(ID, "bug", 2, "renaming a task left notes linking its old name", `${t.title} -> ${nu}: ${kept}/${linking} notes updated`);
        const cs = await linkedChips(S, t.id);
        if (cs && after.some(n => !cs.some(c => c.id === n.id))) S.finding(ID, "bug", 2, "after a rename the task's Linked row lost its notes", nu);
        S.journal(ID, `Renamed "${t.title}" to "${nu}": ${kept} of ${linking} notes that linked it were updated.`);
      }
      // a note whose title changes: the outline that links it should follow
      const o = st.outlines[0], target = o && st.made.find(x => x.name === o.names[0]);
      if (target) {
        const n = (await U.notes(S)).find(x => x.id === target.id);
        if (n) {
          const first = n.text.split("\n")[0], nuTitle = first.replace(/\s*$/, " (revised)");
          await U.tab(S, "notes");
          await S.page.click(`.note[data-note="${target.id}"] .note-body`).catch(() => {}); await U.sleep(300);
          if (await S.page.locator("#noteText").count()) {
            await S.page.fill("#noteText", [nuTitle].concat(n.text.split("\n").slice(1)).join("\n"));
            await S.page.keyboard.press("Escape"); await U.sleep(300);
            const out = (await U.notes(S)).find(x => x.id === o.id);
            const ok = out && out.text.includes(nuTitle.replace(/^#\s*/, ""));
            S.metric(ID, "renameNoteLinkKept", ok ? 1 : 0, "set");
            if (!ok) S.finding(ID, "bug", 2, "renaming a note's title left links to its old title", `"${first}" -> "${nuTitle}": outline still says ${JSON.stringify((out && out.text.split("\n")[1]) || "")}`);
          } else S.fail(ID, "open note to rename", "no editor");
        }
      }
    }
  },
  async end(S){
    const st = S.store(ID); if (!st.made) return;
    // how the Notes board copes with a term of notes
    const t0 = Date.now(); await U.tab(S, "notes"); const ms = Date.now() - t0;
    const all = await U.notes(S);
    S.metric(ID, "notesAtEnd", all.length, "set"); S.metric(ID, "notesTabOpenMs", ms, "set");
    const noCourse = all.filter(n => !n.courseId && !n.wb).length;
    S.metric(ID, "notesWithoutCourse", noCourse, "set");
    await S.shot("notes-board-end");
  },
  newNote,
  summary(S){ const st = S.store(ID); return st.made ? {notesMade: st.made.length, attached: st.made.filter(m => m.attached).length, outlines: st.outlines.length} : {}; },
};
