// Task power-user features: keyboard first (N, C, ?, Ctrl+Z), priorities, checklists, dependencies ("waiting on"), editing and Undo,
// and whether Today's Plan honors them (priority moves things up, a blocked task is never Do This Next).
// wfp: {checklists: bool, deps: bool, keyboard: bool}
"use strict";
const U = require("./D-lib/util");
const ID = "task-power";
const blur = S => S.page.evaluate(() => { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }).catch(() => {});
const rankOf = (pl, id) => (pl.ranked || []).findIndex(x => x.id === id);

async function keyboardDay0(S){
  await blur(S);
  await S.page.keyboard.press("?"); await U.sleep(300);
  const help = await U.visibleText(S, "dialog[open] .kb-sheet");
  S.metric(ID, "helpSheet", help ? 1 : 0, "set");
  const listsC = /Quick Capture/.test(help), undoLabel = /Undo the last delete/.test(help);
  await S.clear();
  await blur(S); await S.page.keyboard.press("c"); await U.sleep(300);
  const cOpened = (await S.dialogs()).length; await S.clear();
  S.metric(ID, "cOpensCapture", cOpened ? 1 : 0, "set");
  // is there a key that puts the cursor in the quick-add bar (the sentence parser)?
  let qaKey = "";
  for (const k of ["/", "q", "a"]) { await blur(S); await S.page.keyboard.press(k); await U.sleep(150); const f = await S.page.evaluate(() => document.activeElement && document.activeElement.id); await S.clear(); if (f === "qaIn") { qaKey = k; break; } }
  S.metric(ID, "quickAddKey", qaKey || "none", "set");
  if (!cOpened) S.finding(ID, "missing", 2, "no keyboard shortcut for quick capture: C does nothing and no key focuses the quick-add bar", `Pressing C does nothing (CAPTURE_OFF = true in src/js/01-helpers.js:4 turns Quick Capture off, and the ? sheet ${listsC ? "still lists it" : "no longer lists it"}). N opens the full New Task form; no key (tried /, q, a) puts the cursor in the quick-add sentence bar (#qaIn), the fastest way to capture "memo 3 due mon 11am". A keyboard-first GTD user has to reach for the mouse for every capture.`);
  // N: the full form, typed and saved with the keyboard
  await blur(S); await S.page.keyboard.press("n"); await U.sleep(400);
  const form = await S.page.locator('dialog[open] input[name="title"]').count();
  S.metric(ID, "nOpensForm", form ? 1 : 0, "set");
  if (form) {
    const focused = await S.page.evaluate(() => document.activeElement && document.activeElement.name);
    await S.page.keyboard.type("Email advisor about summer internship");
    await S.page.keyboard.press("Enter"); await U.sleep(400);
    const made = (await U.allTasks(S)).find(t => /summer internship/.test(t.title));
    S.metric(ID, "enterSavesForm", made ? 1 : 0, "set");
    if (!made) { S.finding(ID, "ux", 1, "Enter in the New Task form's title doesn't save the task", `focus was on ${focused}; had to click Add Task`); await U.saveForm(S); }
    await S.clear();
  }
  return {undoLabel};
}

module.exports = {
  id: ID,
  async day(S){
    const p = S.wfp(ID), st = S.store(ID);
    if (!st.init) { st.init = true; st.prio = {}; st.cl = {}; if (p.keyboard) st.kb = await keyboardDay0(S); }
    const all = await U.allTasks(S), today = S.iso();
    const open = all.filter(t => t.status !== "done" && t.due && t.due >= today && !t.breakdownOf && !t.prepFor);
    // 1. priorities: the most heavily weighted thing due in the next 10 days becomes High (Urgent if due in 3 days)
    const cand = open.filter(t => !st.prio[t.id] && U.dd(today, t.due) <= 10 && !["Exam", "Quiz"].includes(t.type)).map(t => ({t, s: S.stOf(t.id)})).filter(x => x.s && (x.s.it.wt || 0) >= 5).sort((a, b) => b.s.it.wt - a.s.it.wt)[0];
    if (cand) {
      const t = cand.t, want = U.dd(today, t.due) <= 3 ? "urgent" : "high";
      st.prio[t.id] = want;
      const pl0 = await U.plan(S), r0 = rankOf(pl0, t.id);
      await U.openEdit(S, t.id); await S.page.check(`dialog[open] input[name="priority"][value="${want}"]`).catch(e => S.fail(ID, "priority", e)); await U.saveForm(S); await S.clear();
      const pl1 = await U.plan(S), r1 = rankOf(pl1, t.id);
      S.metric(ID, "prioritySet", 1); if (r0 >= 0 && r1 >= 0) S.metric(ID, r1 < r0 ? "priorityMovedUp" : r1 === r0 ? "priorityNoChange" : "priorityMovedDown", 1);
      // keyboard Undo of that edit, once
      if (p.keyboard && !st.undid) { st.undid = true; await blur(S); await S.page.keyboard.press("Control+z"); await U.sleep(300); const back = await U.task(S, t.id); S.metric(ID, "ctrlZUndidEdit", back.priority !== want ? 1 : 0, "set");
        if (back.priority !== want && st.kb && st.kb.undoLabel) S.finding(ID, "ux", 1, "the shortcuts sheet says Ctrl+Z is \"Undo the last delete\" but it undoes any change", "Ctrl+Z reverted a priority edit (undoLast, src/js/99-motion-a11y-tz.js:412); the ? sheet (src/js/102-qol.js:166) describes it as undoing the last delete, so a keyboard user doesn't know it undoes edits.");
        await blur(S); await S.page.keyboard.press("Control+Shift+z"); await U.sleep(250); const again = await U.task(S, t.id); S.metric(ID, "redoWorks", again.priority === want ? 1 : 0, "set");
        if (again.priority !== want) { await U.openEdit(S, t.id); await S.page.check(`dialog[open] input[name="priority"][value="${want}"]`).catch(() => {}); await U.saveForm(S); await S.clear(); }
      }
    }
    // 2. checklists on big work: three steps when it's 2 weeks out, a step ticked each open after that
    if (p.checklists !== false) {
      const big = open.find(t => !st.cl[t.id] && !t.breakdownParent && U.dd(today, t.due) <= 14 && ["Project", "Assignment"].includes(t.type) && ((S.stOf(t.id) || {it: {}}).it.E || 0) >= 6);
      if (big) {
        st.cl[big.id] = 1;
        await U.openEdit(S, big.id);
        for (const step of ["Outline", "First draft", "Revise and submit"]) { await S.page.fill("dialog[open] #clNew", step).catch(() => {}); await S.page.press("dialog[open] #clNew", "Enter").catch(() => {}); await U.sleep(100); }
        const n = await S.page.locator("dialog[open] #clList li").count();
        if (n < 3) { for (const step of ["Outline", "First draft", "Revise and submit"].slice(n)) { await S.page.fill("dialog[open] #clNew", step).catch(() => {}); await S.page.click("dialog[open] #clAdd").catch(() => {}); } S.finding(ID, "ux", 1, "Enter in the checklist box doesn't add the step", "had to click Add"); }
        await U.saveForm(S); await S.clear();
        const t = await U.task(S, big.id); S.metric(ID, "checklistsMade", 1); S.metric(ID, "checklistSteps", (t.checklist || []).length);
      }
      // tick the next step of each checklist whose task is under way (one per open), and see the plan's remaining time follow
      const withCl = all.filter(t => st.cl[t.id] && t.status !== "done" && (t.checklist || []).some(c => !c.done));
      for (const t of withCl.slice(0, 2)) {
        const pl0 = await U.plan(S), x0 = (pl0.ranked || []).find(x => x.id === t.id);
        await U.openEdit(S, t.id);
        const box = S.page.locator("dialog[open] #clList input[type=checkbox]:not(:checked)").first();
        if (await box.count()) { await box.check().catch(() => {}); await U.saveForm(S); }
        await S.clear();
        const pl1 = await U.plan(S), x1 = (pl1.ranked || []).find(x => x.id === t.id), t1 = await U.task(S, t.id);
        S.metric(ID, "checklistTicks", 1);
        if (x0 && x1 && x0.need != null) S.metric(ID, x1.need < x0.need ? "planNeedDroppedAfterStep" : "planNeedSameAfterStep", 1);
      }
    }
    // 3. dependencies: a big paper waits on a library appointment that has no date yet; then it's done
    if (p.deps && !st.dep) {
      const paper = open.find(t => ["Assignment", "Project"].includes(t.type) && U.dd(today, t.due) >= 7 && U.dd(today, t.due) <= 21 && ((S.stOf(t.id) || {it: {}}).it.E || 0) >= 8);
      if (paper) {
        await blur(S); await S.page.keyboard.press("n"); await U.sleep(400);
        await S.page.fill('dialog[open] input[name="title"]', `Meet the subject librarian about sources for ${paper.title}`).catch(() => {});
        await U.saveForm(S); await S.clear();
        const lib = (await U.allTasks(S)).find(t => /subject librarian/.test(t.title) && t.status !== "done");
        if (lib) {
          await U.openEdit(S, paper.id);
          const opts = await S.page.$$eval("dialog[open] #depAdd option", os => os.length).catch(() => 0);
          S.metric(ID, "dependencyChoices", opts, "max");
          await S.page.selectOption("dialog[open] #depAdd", lib.id).catch(e => S.fail(ID, "depAdd", e)); await U.saveForm(S); await S.clear();
          const t = await U.task(S, paper.id); const pl = await U.plan(S);
          st.dep = {paper: paper.id, lib: lib.id, at: S.d};
          const blocked = (pl.blocked || []).includes(paper.id), isNext = pl.next && pl.next.id === paper.id, libRanked = rankOf(pl, lib.id);
          S.metric(ID, "depSaved", (t.dependsOn || []).includes(lib.id) ? 1 : 0, "set"); S.metric(ID, "blockedInPlan", blocked ? 1 : 0, "set"); S.metric(ID, "blockerInPlan", libRanked >= 0 ? 1 : 0, "set");
          if (isNext) S.finding(ID, "bug", 2, "a task waiting on another is still Do This Next", paper.title);
          if (libRanked < 0) S.finding(ID, "integration", 2, "the undated task a paper waits on isn't planned", `"${lib.title}" (no date) blocks "${paper.title}" (due ${paper.due}) but isn't on Today's Plan`);
          const pill = await S.page.evaluate(id => { const r = [...document.querySelectorAll(`[data-id="${id}"]`)].map(e => e.closest("li, .card, .plan-row") || e).find(e => /Waiting on/.test(e.innerText || "")); return !!r; }, paper.id);
          S.metric(ID, "waitingPillShown", pill ? 1 : 0, "set");
          S.journal(ID, `"${paper.title}" now waits on "${lib.title}": blocked in the plan ${blocked}, librarian task on the plan ${libRanked >= 0}.`);
        }
      }
    } else if (st.dep && !st.dep.done && S.d - st.dep.at >= 2) {
      st.dep.done = true; await S.act("toggle", st.dep.lib); await U.sleep(300); await S.clear();
      const pl = await U.plan(S); S.metric(ID, "unblockedAfterDone", (pl.blocked || []).includes(st.dep.paper) ? 0 : 1, "set");
    }
  },
};
