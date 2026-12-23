// Big assignment breakdown: a student splits each long project or paper into milestones (Break It Down in the task's sheet),
// pastes the assignment's prompt first, follows the milestones day by day, lives through a due date moved mid-project (Re-Plan),
// and tries Undo once. Checks the milestones are sensible, avoid busy days, follow the parent when it moves, and count in the plan.
// wfp: {types: ["Project", ...], items: ["exact title", ...], essays: bool (papers too), paste: bool (paste the prompt, default true)}
"use strict";
const U = require("./D-lib/util");
const ID = "breakdown";

// The assignment text a student pastes in (what the course site says)
function specOf(S, s){
  const c = S.courseByCode.get(s.it.course) || {}, t = s.it.title, cn = c.name || s.it.course;
  if (/shell|scheduler|file system|database project|team database/i.test(t)) return `${t} (${cn}). Implement the assignment in C/SQL in the starter repository on GitHub Classroom. Deliverables: working code that passes the provided tests, a 2 page design document, and a short demo video. Work in the repo, commit often. Submit the final commit hash on the course site by 11:59 PM.`;
  if (/prototype|capstone|type project/i.test(t)) return `${t} (${cn}). Research three precedents, produce sketches and a mood board, build a high-fidelity prototype in Figma, run two rounds of critique, and present the final boards. Submit a PDF process book and the Figma link.`;
  if (/presentation|report|group/i.test(t)) return `${t} (${cn}). In teams of four, analyse the case company using the frameworks from class. Deliverables: a 12 slide presentation (15 minutes) and a 10 page written report with at least 8 sources. Each member submits a peer evaluation.`;
  return `${t} (${cn}). Write a 10-12 page paper that develops an original argument using at least 8 scholarly sources. Submit an outline first, then the full draft. Use Chicago style. Submit on the course site.`;
}
// The AI's answer for a breakdown prompt, specific to the assignment (what a good model would say)
function aiStages(prompt){
  const t = (/Assignment title: (.*)/.exec(prompt) || [])[1] || "", n = Number((/Use (\d+) milestones/.exec(prompt) || [])[1]) || 5;
  let st;
  if (/shell|scheduler|file system|database/i.test(t)) st = [["Read the spec and set up the starter repo", ["Clone the GitHub Classroom repo", "Run the provided tests"], 1], ["Write the design document", ["Data structures", "Edge cases"], 1.5], ["Implement the core functionality", ["Commit after each feature"], 4], ["Handle the edge cases and pass the tests", ["Fix failing tests"], 3], ["Record the demo and submit the commit hash", ["Tag the final commit"], 1]];
  else if (/prototype|capstone|type project/i.test(t)) st = [["Research three precedents", ["Save references to the mood board"], 1.5], ["Sketch concepts and build the mood board", ["Thumbnail 20 sketches"], 2], ["Build the Figma prototype", ["Key screens first"], 4], ["Run two critique rounds and revise", ["Collect feedback"], 2], ["Make the process book and final boards", ["Export the PDF"], 1.5]];
  else if (/presentation|report|group/i.test(t)) st = [["Split the case with the team", ["Agree on roles"], 1], ["Apply the frameworks to the case", ["One framework each"], 3], ["Draft the 10 page report", ["Find 8 sources"], 4], ["Build the 12 slides", ["One idea per slide"], 2], ["Rehearse the 15 minute talk", ["Time each section"], 1]];
  else st = [["Choose a question and find 8 sources", ["Search the library database"], 2], ["Read the sources and take notes", ["Quote the key findings"], 3], ["Write the outline", ["One sentence per section"], 1], ["Write the full draft", ["Body first"], 4], ["Revise, cite in Chicago style and submit", ["Check citations"], 1.5]];
  st = st.slice(0, Math.max(3, Math.min(st.length, n)));
  return {kind: /shell|scheduler|file system|database/i.test(t) ? "programming" : /presentation|group/i.test(t) ? "group" : "paper", stages: st.map(([title, steps, weight]) => ({title, steps, weight, done: "Checked off", kind: /read/i.test(title) ? "reading" : "project"}))};
}
const msRead = S => S.page.$$eval("#bdList li.bd-m", els => els.map(e => ({title: (e.querySelector("[data-f=title]") || {}).value || (e.querySelector(".bd-t") || {}).textContent || "", due: (e.querySelector("[data-f=due]") || {}).value || "", hours: Number((e.querySelector("[data-f=hours]") || {}).value || 0), done: e.classList.contains("is-done"), warn: (e.querySelector(".bd-w") || {}).textContent || ""}))).catch(() => []);

async function breakDown(S, s, st, opts){
  const p = S.wfp(ID), id = s.appId, today = S.iso();
  const t0 = await U.task(S, id); if (!t0 || t0.status === "done") return false;
  const kidsBefore = (await U.allTasks(S)).filter(t => t.breakdownOf === id).length;
  if (kidsBefore) { st.done[s.key] = {id, at: S.d}; return true; }
  if (!(await U.openEdit(S, id))) { S.fail(ID, "open edit " + s.it.title, "no form"); return false; }
  // the offer: "This looks big" banner, or only the small Break It Down row
  const offer = await S.page.locator("dialog[open] .bd-panel.offer").count(), link = await S.page.locator('dialog[open] [data-act="bd-open"]').count();
  S.metric(ID, offer ? "offeredAsBig" : "notOfferedAsBig", 1);
  if (!offer) S.finding(ID, "usefulness", 2, "a syllabus project with no hour estimate is never suggested for Break It Down", `"${s.it.title}" (${s.it.type}, ${s.it.E}h of real work, due ${S.iso(s.due)}) shows only the small Break It Down row, no "This looks big" banner, no row button and no Suggestions tray item: BD.isBig needs task.hours >= 3, and syllabus/quick-add tasks have hours = null.`, {task: s.it.title, hours: t0.hours});
  if (!link) { S.finding(ID, "bug", 3, "no Break It Down entry in the task's sheet", s.it.title); await S.clear(); return false; }
  let pasted = "";
  if (p.paste !== false && !(t0.notes || "").trim()) {
    pasted = specOf(S, s);
    await S.page.fill('dialog[open] textarea[name="notes"]', pasted).catch(e => S.fail(ID, "paste spec", e));
    // once bitten: save the pasted prompt first, then open the task again and break it down
    if (st.learned) { await U.saveForm(S); await S.clear(); await U.openEdit(S, id); pasted = ""; S.metric(ID, "savedPromptFirst", 1); }
  }
  await S.click('dialog[open] [data-act="bd-open"]', ID, "Break It Down in the task sheet");
  try { await S.page.waitForSelector("dialog[open] #bdList li.bd-m", {timeout: 6000}); } catch (e) { S.fail(ID, "review sheet " + s.it.title, e); await S.clear(); return false; }
  // the AI (students with a key) rewrites the steps from the pasted text; give it a moment
  if (S.p.ai) await S.page.waitForSelector("dialog[open] .bd-ban.ai", {timeout: 5000}).catch(() => {});
  await U.sleep(300);
  const sheet = await S.page.evaluate(() => { const C = window.SBBREAK && SBBREAK.state(); return C ? {text: (C.text || "").length, kind: C.kind, hours: C.hoursEff, source: C.plan && C.plan.source, msgs: C.plan && C.plan.messages, tight: C.plan && C.plan.tight} : null; });
  const ms = await msRead(S);
  if (pasted && sheet && sheet.text < 40) st.learned = true;
  if (pasted && sheet && sheet.text < 40) S.finding(ID, "bug", 2, "the assignment text pasted into Notes is ignored by Break It Down (and lost)", `Pasted ${pasted.length} characters into the task's Notes in the edit form, then pressed Break It Down in the same form: the plan was made from ${sheet.text} characters of text (the saved notes), so AI wording and the "5 sources/sections" facts are not used. openFor() reads state.tasks[id].notes, not the open form.`, {task: s.it.title});
  S.metric(ID, "plans", 1); S.metric(ID, "milestones", ms.length);
  S.metric(ID, "planSource:" + (sheet && sheet.source || "?"), 1);
  const due = S.iso(s.due), sumH = ms.reduce((a, m) => a + m.hours, 0);
  S.metric(ID, "hoursPlannedVsTrue", `${s.it.title}: ${S.r2(sumH)}h planned vs ${s.it.E}h real`, "push");
  if (s.it.E && sumH < s.it.E * 0.6) S.finding(ID, "usefulness", 2, "milestones plan far fewer hours than the project really takes", `With no hours on the task the plan uses a default for its kind (${sheet && sheet.kind}): ${S.r2(sumH)}h for "${s.it.title}", which really takes ${s.it.E}h. The sheet has an Hours setting under Plan Settings, but nothing asks for an estimate.`, {plan: S.r2(sumH), real: s.it.E});
  const asc = ms.every((m, i) => !i || m.due >= ms[i - 1].due), inRange = ms.every(m => m.due >= today && m.due < due);
  if (!asc || !inRange) S.finding(ID, "bug", 2, "milestone dates out of order or outside today..due", JSON.stringify(ms.map(m => m.due)) + " due " + due);
  // collisions with the student's other deadlines and exams (crunch days) and shifts
  const exams = new Set(S.sts.filter(x => x.it.exam && x.key !== s.key).map(x => S.iso(x.due))), deadlines = {};
  S.sts.filter(x => x.key !== s.key && !x.it.exam).forEach(x => { const k = S.iso(x.due); deadlines[k] = (deadlines[k] || 0) + (x.it.E || 0); });
  const onExam = ms.filter(m => exams.has(m.due)).length, heavy = ms.filter(m => (deadlines[m.due] || 0) >= 4).length, warned = ms.filter(m => m.warn).length;
  const shiftDays = new Set((S.p.shifts || []).flatMap(x => x.days || []));
  const onShift = ms.filter(m => shiftDays.has(S.dow(U.dd(S.start, m.due)))).length;
  S.metric(ID, "milestonesOnExamDays", onExam); S.metric(ID, "milestonesOnHeavyDeadlineDays", heavy); S.metric(ID, "heavyDayWarnings", warned); S.metric(ID, "milestonesOnShiftDays", onShift);
  S.journal(ID, `Broke "${s.it.title}" into ${ms.length} milestones (${sheet && sheet.source}, ${S.r2(sumH)}h): ${ms.map(m => m.due.slice(5) + " " + m.title.slice(0, 28)).join(" | ")}`);
  if (onExam) S.finding(ID, "usefulness", 1, "a milestone lands on the day of another course's exam", `${s.it.title}: ${ms.filter(m => exams.has(m.due)).map(m => m.due + " " + m.title).join("; ")}`);
  await S.click("dialog[open] #bdGo", ID, "Create Milestones");
  await U.sleep(400);
  const tt = await U.toastFull(S);
  let kids = (await U.allTasks(S)).filter(t => t.breakdownOf === id);
  if (!kids.length) { S.finding(ID, "bug", 3, "Create Milestones made nothing", s.it.title); await S.clear(); return false; }
  const after = await U.task(S, id);
  if (pasted && !(after.notes || "").includes(pasted.slice(0, 30))) S.finding(ID, "bug", 2, "the pasted assignment text is not saved on the task after Break It Down", `Notes typed in the edit form before pressing Break It Down are dropped: the form is replaced by the review sheet without saving. Task "${s.it.title}" notes now: ${JSON.stringify((after.notes || "").slice(0, 60))}`);
  // Undo once (the first plan), then make it again
  if (opts.tryUndo && tt && tt.undo) {
    await S.click("#toastUndo", ID, "Undo after Create Milestones"); await U.sleep(400);
    const left = (await U.allTasks(S)).filter(t => t.breakdownOf === id).length, par = await U.task(S, id);
    S.metric(ID, "undoWorked", left === 0 && !par.breakdownParent ? 1 : 0, "set");
    if (left) S.finding(ID, "bug", 2, "Undo after Create Milestones leaves milestones behind", `${left} left`);
    S.journal(ID, `Undid it to check (${left} milestones left), then made it again.`);
    await U.openEdit(S, id); await S.click('dialog[open] [data-act="bd-open"]', ID, "Break It Down again"); await S.page.waitForSelector("dialog[open] #bdList li.bd-m", {timeout: 6000}).catch(() => {});
    await U.sleep(300); await S.click("dialog[open] #bdGo", ID, "Create Milestones again"); await U.sleep(400);
    kids = (await U.allTasks(S)).filter(t => t.breakdownOf === id);
  }
  // does the project's document link follow to the milestones (what the student opens each day)?
  if (after.docs && after.docs.length) { const kd = kids.filter(k => (k.docs || []).length).length; S.metric(ID, "milestonesWithParentDocs", kd); if (!kd) S.finding(ID, "integration", 2, "milestones don't carry the project's document links", `"${s.it.title}" has ${after.docs.length} linked document(s) (repo, design doc); its ${kids.length} milestones have none, so the Today's Plan rows for the milestones (what the student works from) can't open them. milestoneTask() copies link but not docs.`); }
  st.done[s.key] = {id, at: S.d, kids: kids.map(k => k.id)};
  await S.clear();
  return true;
}

module.exports = {
  id: ID,
  async init(S){
    S.ai.on(/You split ONE big college assignment/, p => aiStages(p));
    const st = S.store(ID); st.done = {}; st.moved = null; st.ticked = {}; st.firstUndo = true;
  },
  async day(S){
    const p = S.wfp(ID), st = S.store(ID); if (!st.done) { st.done = {}; st.ticked = {}; st.firstUndo = true; }
    const types = p.types || (p.items ? null : ["Project", "Assignment"]);
    let cands = U.bigItems(S, {types: types || ["Project", "Assignment"], items: p.items || null});
    if (types && !p.items && !p.essays) cands = cands.filter(s => types.includes(s.it.type));
    if (p.essays) cands = U.bigItems(S, {types: ["Project", "Assignment"]});
    cands = cands.filter(s => (s.it.E || 0) >= 6 || p.items);
    // break down what's 3-4 weeks out (or anything already close on day 0), one a day
    const lead = p.lead || 28;
    const todo = cands.filter(s => s.appId && !st.done[s.key] && !s.markedDone && s.due - S.d <= lead && s.due - S.d >= 3).sort((a, b) => a.due - b.due);
    if (todo.length) { const s = todo[0]; await breakDown(S, s, st, {tryUndo: st.firstUndo}); st.firstUndo = false; }

    // follow the milestones: tick each one when the student actually did it
    const all = await U.allTasks(S), byId = new Map(all.map(t => [t.id, t]));
    for (const [key, rec] of Object.entries(st.done)) {
      const s = S.byKey.get(key); if (!s) continue;
      const parent = byId.get(rec.id); if (!parent) continue;
      const kids = all.filter(t => t.breakdownOf === rec.id).sort((a, b) => parseInt(a.step) - parseInt(b.step));
      // a milestone is done on its date (diligent) or a day or two late
      for (const k of kids) {
        if (k.status === "done") continue;
        const slip = st.ticked[k.id + ":slip"] != null ? st.ticked[k.id + ":slip"] : (st.ticked[k.id + ":slip"] = S.R() < S.p.prof.diligence ? 0 : 1 + Math.floor(S.R() * 2));
        if (k.due && U.dd(k.due, S.iso()) >= slip) {
          // on the day it is due, was it on Today's Plan?
          await S.act("toggle", k.id); await U.sleep(200); S.metric(ID, "milestonesTicked", 1);
          const tf = await U.waitToast(S, /All \d+ milestones? done|remaining milestone/, 1300);
          if (tf && /All \d+ milestones? done/.test(tf.text) && tf.extra) { await S.click("#toastExtra", ID, "Mark Complete (all milestones done)"); await U.sleep(250); S.metric(ID, "parentCompletedFromOffer", 1); s.markedDone = true; s.markedDay = S.d; }
          await S.clear("tick milestone");
        }
      }
      // the parent was ticked by the student (core) with milestones open: does the app offer to finish them?
      if (parent.status === "done" && kids.some(k => k.status !== "done") && !rec.parentDoneSeen) { rec.parentDoneSeen = true; S.metric(ID, "parentDoneWithOpenMilestones", 1); }
    }

    // the plan: are today's milestones in Today's Plan, and is the parent not double counted?
    const today = S.iso(), dueToday = all.filter(t => t.breakdownOf && t.status !== "done" && t.due === today);
    if (dueToday.length) {
      const pl = await U.plan(S), ids = new Set((pl.ranked || []).map(x => x.id));
      const inPlan = dueToday.filter(k => ids.has(k.id)).length;
      S.metric(ID, "milestoneDaysChecked", dueToday.length); S.metric(ID, "milestonesOnTodaysPlan", inPlan);
      if (inPlan < dueToday.length) { const miss = dueToday.filter(k => !ids.has(k.id)); const where = miss.map(k => `${k.title} [start ${k.start || "-"}, type ${k.type}, ${(pl.later || []).includes(k.id) ? "later" : (pl.blocked || []).includes(k.id) ? "blocked" : "absent"}, time ${k.time || "-"}, hour ${S.hour}, th ${pl.th}]`); S.finding(ID, "integration", 2, "a milestone due today is missing from Today's Plan", where.join("; ")); }
      const parents = new Set(dueToday.map(k => k.breakdownOf)), pr = (pl.ranked || []).filter(x => parents.has(x.id));
      if (pr.some(x => (x.alloc || 0) > 0.5)) S.finding(ID, "bug", 2, "the parent of broken-down work still gets planned time (double counting)", JSON.stringify(pr));
      if (pl.next && pl.next.id) S.metric(ID, "nextIsMilestone", all.find(t => t.id === pl.next.id && t.breakdownOf) ? 1 : 0);
    }

    // the professor moves a due date mid-project (once): +4 days on a broken-down project halfway to its date
    if (!st.moved) {
      const m = Object.entries(st.done).map(([key, rec]) => ({s: S.byKey.get(key), rec})).find(x => x.s && !x.s.markedDone && x.s.due - S.d >= 4 && x.s.due - S.d <= 10 && S.d - x.rec.at >= 3);
      if (m) {
        st.moved = {key: m.s.key, d: S.d};
        const s = m.s, newDue = s.due + 4;
        await U.openEdit(S, s.appId); await S.page.fill('dialog[open] input[name="due"]', S.iso(newDue)).catch(e => S.fail(ID, "move due", e)); await U.saveForm(S);
        s.due = newDue; if (s.doneDay != null) s.doneDay += 4; s.returnDay += 4;
        const seenT = []; let tf = null; { const t0 = Date.now(); while (Date.now() - t0 < 2600) { const x = await U.toastFull(S); if (x && x.text && !seenT.includes(x.text)) seenT.push(x.text); if (x && /due date moved|Re-plan/i.test(x.text)) { tf = x; break; } await U.sleep(150); } }
        const pm = await U.task(S, s.appId);
        S.metric(ID, "replanOffered", tf ? 1 : 0, "set");
        const rowTag = await S.page.evaluate(id => { const r = document.querySelector(`[data-act="edit-task"][data-id="${id}"]`); return r ? /Re-Plan\?/.test(r.innerText) : null; }, s.appId);
        S.metric(ID, "replanRowTag", rowTag ? 1 : 0, "set");
        if (!tf) { S.finding(ID, "integration", 2, "moving a broken-down project's due date doesn't offer to re-plan its milestones", `${s.it.title} moved to ${S.iso(newDue)}; no Re-Plan toast within 2.6s. Toasts seen: ${JSON.stringify(seenT)}; parent due ${pm && pm.due}, bdDue ${pm && pm.bdDue}, status ${pm && pm.status}`); await S.clear(); }
        else {
          if (tf.extra) { await S.click("#toastExtra", ID, "Re-Plan"); } else { await U.openEdit(S, s.appId); await S.click('dialog[open] [data-act="bd-open"]', ID, "Re-Plan Milestones"); }
          await S.page.waitForSelector("dialog[open] #bdList li.bd-m", {timeout: 5000}).catch(() => {});
          const ms = await msRead(S), open = ms.filter(x => !x.done);
          await S.click("dialog[open] #bdGo", ID, "save the re-plan"); await U.sleep(400);
          const kids = (await U.allTasks(S)).filter(t => t.breakdownOf === s.appId), par = await U.task(S, s.appId);
          const last = kids.filter(k => k.status !== "done").map(k => k.due).sort().pop();
          S.metric(ID, "replanKept", kids.length === m.rec.kids.length ? 1 : 0, "set");
          S.journal(ID, `Prof extended ${s.it.title} to ${S.iso(newDue)}. Re-planned ${open.length} open milestones; the last is now ${last}.`);
          if (kids.length !== (m.rec.kids || []).length) S.finding(ID, "bug", 2, "re-planning changes the number of milestones", `${m.rec.kids.length} -> ${kids.length}`);
          if (par.bdDue !== S.iso(newDue)) S.finding(ID, "bug", 2, "after a re-plan the parent still thinks its due date moved", par.bdDue + " vs " + S.iso(newDue));
          if (last && last <= S.iso(newDue - 4 - 1) && open.length > 1) S.finding(ID, "usefulness", 1, "re-plan after an extension keeps the old end date for the milestones", `last open milestone ${last}, new due ${S.iso(newDue)}`);
          await S.clear();
        }
      }
    }
    // overdue milestones: does the parent offer a catch-up plan?
    const late = all.filter(t => t.breakdownOf && t.status !== "done" && t.due && t.due < today);
    if (late.length && !st.catchupSeen) {
      st.catchupSeen = true; const pid = late[0].breakdownOf;
      await U.openEdit(S, pid);
      const n = await S.page.locator('dialog[open] [data-act="bd-catchup"]').count(); S.metric(ID, "catchupOffered", n ? 1 : 0, "set");
      if (!n) S.finding(ID, "integration", 2, "an overdue milestone doesn't offer a catch-up plan", late[0].title);
      await S.clear();
    }
  },
  summary(S){ const st = S.store(ID); return {projectsBrokenDown: Object.keys(st.done || {}).length, dueMoved: st.moved ? 1 : 0}; }
};
