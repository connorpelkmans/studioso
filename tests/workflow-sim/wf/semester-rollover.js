// Starting the next term (Courses > "Term over?" > Start a New Term, or the menu): on the last day the student archives the
// term, keeps what's still due, adds next term's first course, and checks what's left behind on the Board, Notes and Plan.
"use strict";
const U = require("./A-lib/util");
const ID = "semester-rollover";

module.exports = {
  id: ID,
  async day(S){},
  async end(S){
    await U.tab(S, "courses");
    const bar = await S.page.locator(".term-bar [data-act='new-term']").count();
    const all = await S.tasks(), open = all.filter(t => t.status !== "done");
    S.metric(ID, "termBarShown", bar ? 1 : 0, "set");
    if (!bar) S.finding(ID, "usefulness", 1, "the \"Term over?\" bar didn't show on the term's last day", `${open.length} of ${all.length} tasks still open (01-courses.js:195 needs 60% done and the last due date within 7 days)`);
    const before = {notes: (await U.notes(S)).filter(n => !n.archived && !n.wb), decks: await U.decks(S), courses: await U.courses(S)};
    if (bar) await S.click(".term-bar [data-act='new-term']", ID, "Start a New Term"); else await S.act("new-term");
    await U.sleep(500);
    const sheet = await S.page.evaluate(() => { const d = document.querySelector("dialog[open]"); return d ? {text: d.innerText.replace(/\s+/g, " ").slice(0, 500), checks: [...d.querySelectorAll("input[type=checkbox]")].map(c => ({n: c.name, v: c.value, on: c.checked}))} : null; });
    if (!sheet) { S.finding(ID, "bug", 3, "Start a New Term didn't open", ""); return; }
    await S.click("dialog[open] [data-submit]", ID, "Archive Term"); await U.sleep(600);
    const toast = await S.toast();
    await S.clear("after archive");
    // what's left
    const st = await S.app(A => { const ts = Object.values(A.state.tasks); return {open: ts.filter(t => !t.archivedTerm && t.status !== "done").map(t => ({title: t.title, due: t.due, c: t.courseId})), archived: ts.filter(t => t.archivedTerm).length}; });
    const notes = (await U.notes(S)).filter(n => !n.archived && !n.wb), decks = await U.decks(S);
    const leftNotes = notes.filter(n => !n.courseId);
    S.metric(ID, "afterArchive", {toast, tasksArchived: st.archived, openLeft: st.open.length, notesLeftOnBoard: notes.length, notesNoCourseLeft: leftNotes.length, notesBefore: before.notes.length, decksArchived: decks.filter(d => d.archived).length, decks: decks.length}, "set");
    if (leftNotes.length >= 3) S.finding(ID, "integration", 2, "Start a New Term leaves every note without a course on the Notes board",
      `${leftNotes.length} of ${before.notes.length} notes stayed on the new term's board (e.g. "${leftNotes[0].text.split("\n")[0].slice(0, 50)}"): newTermSheet (01-courses.js:820) archives only notes whose courseId is an archived course, and the sheet doesn't offer the course-less ones. For a Notion import (pages come in with no course) that's the whole old workspace.`);
    // next term's first course
    await S.act("new-course"); await U.sleep(400);
    if (await S.page.locator('dialog[open] input[name="name"]').count()) {
      await S.page.fill('dialog[open] input[name="name"]', "Abnormal Psychology"); await S.page.fill('dialog[open] input[name="code"]', "PSYC 340");
      await S.click("dialog[open] [data-submit]", ID, "Save course"); await U.sleep(400); await S.clear("course");
    }
    // the plan for the new term starts clean apart from carried-over work
    const plan = await S.page.evaluate(() => { try { const p = window.__sbPlan(); return {ranked: p.ranked.length, titles: p.ranked.slice(0, 5).map(x => x.title)}; } catch (e) { return null; } });
    S.metric(ID, "planAfter", plan, "set");
    // last term's material is still findable
    if (before.notes.length) {
      const n = before.notes.find(x => x.courseId) || before.notes[0], q = n.text.split("\n")[0].replace(/^#+\s*/, "").slice(0, 30);
      await S.act("search"); await U.sleep(300); await S.page.fill("#sxQ", q).catch(() => {}); await U.sleep(450);
      const rows = await S.page.evaluate(() => [...document.querySelectorAll("#sxList .sx-row .sx-t")].map(x => x.textContent.trim()));
      S.metric(ID, "archivedNoteFound", rows.some(r => r.startsWith(q.slice(0, 20))) ? 1 : 0, "set");
      await S.clear("search");
    }
    S.journal(ID, `Archived the term (${toast}). ${st.open.length} tasks carried over, ${notes.length} notes still on my board (${leftNotes.length} with no course). Added PSYC 340 for next term.`);
    await S.shot("after-new-term");
  },
};
