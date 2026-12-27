// Accidental deletes and getting things back: the toast's Undo, Ctrl+Z, and Settings > Recently Deleted days later.
// The accident itself is fired with the app's own delete action (data-act delete-task / delete-course): a phone swipe left on a
// task row calls the same deleteTask() (99-feel.js), which Playwright can't swipe reliably. Each recovery is checked field by field.
// wfp["undo-deleted"]: {accidents: number over the term (default 3)}
"use strict";
const WF = "undo-deleted";
const KEYS = ["title", "due", "time", "type", "courseId", "weight", "notes", "status", "mark", "prepFor", "dependsOn", "checklist", "link", "pages", "hours"];
const snapTask = t => t ? JSON.stringify(KEYS.map(k => t[k] === undefined ? null : t[k])) : null;

async function snapshot(S, ids){
  return S.app((A, ids) => {
    const st = A.state, o = {tasks: {}, notes: {}, decks: {}, courses: {}};
    ids.forEach(id => { if (st.tasks[id]) o.tasks[id] = st.tasks[id]; });
    Object.values(st.notes || {}).forEach(n => { if (ids.includes(n.taskId) || ids.includes(n.courseId)) o.notes[n.id] = {taskId: n.taskId || "", courseId: n.courseId || "", text: n.text}; });
    Object.values(st.decks || {}).forEach(d => { if (ids.includes(d.courseId)) o.decks[d.id] = {courseId: d.courseId, n: (d.cards || []).length}; });
    ids.forEach(id => { if (st.courses[id]) o.courses[id] = st.courses[id]; });
    return JSON.parse(JSON.stringify(o));
  }, ids);
}
function diff(a, b){
  const out = [];
  Object.entries(a.tasks).forEach(([id, t]) => { const x = b.tasks[id]; if (!x) out.push(`task ${t.title} missing`); else if (snapTask(t) !== snapTask(x)) out.push(`task ${t.title} changed: ${KEYS.filter(k => JSON.stringify(t[k]) !== JSON.stringify(x[k])).join(",")}`); });
  Object.entries(a.notes).forEach(([id, n]) => { const x = b.notes[id]; if (!x) out.push("note missing"); else if (x.taskId !== n.taskId || x.courseId !== n.courseId) out.push(`note's link lost (${n.taskId || n.courseId} -> ${x.taskId || x.courseId || "none"})`); });
  Object.entries(a.decks).forEach(([id, d]) => { const x = b.decks[id]; if (!x) out.push("deck missing"); else if (x.courseId !== d.courseId) out.push("deck's course link lost"); });
  Object.entries(a.courses).forEach(([id, c]) => { const x = b.courses[id]; if (!x) out.push(`course ${c.code} missing`); else if (JSON.stringify(c.grading || null) !== JSON.stringify(x.grading || null)) out.push(`course ${c.code} grading changed`); });
  return out;
}
async function openBin(S){
  await S.act("menu"); await S.sleep(300);
  await S.click('dialog[open] .us-cat[data-us="data"]', WF, "Settings: Data and Backups"); await S.sleep(200);
  const ok = await S.click('dialog[open] [data-act="trash-open"]', WF, "Settings: Recently Deleted");
  if (!ok) { await S.clear("bin"); await S.act("trash-open"); }
  await S.sleep(350);
}
async function restoreFromBin(S, label){
  await openBin(S);
  const q = S.page.locator("dialog[open] #trQ");
  if (await q.isVisible().catch(() => false)) { await q.fill(label.slice(0, 18)); await S.sleep(200); }
  const row = S.page.locator("dialog[open] .tr-row").filter({hasText: label.slice(0, 18)}).first();
  if (!(await row.count())) { await S.clear("bin"); return false; }
  await row.locator('[data-tr="restore"]').click(); await S.sleep(400);
  const toast = await S.toast(); await S.clear("bin");
  return toast || true;
}

module.exports = {
  id: WF,
  async day(S){
    const st = S.store(WF), P = S.wfp(WF), n = P.accidents || 3;
    st.plan = st.plan || Array.from({length: n}, (_, i) => Math.round(12 + i * (80 / Math.max(1, n - 1))));
    st.done = st.done || [];
    // a pending recovery from an earlier day: Ctrl+Z first (what the shortcut list promises), then Recently Deleted
    if (st.pending && S.d > st.pending.d) {
      const p = st.pending; st.pending = null;
      await S.page.keyboard.press("Control+z"); await S.sleep(300);
      const t1 = await S.toast(), back1 = await snapshot(S, p.ids);
      const viaZ = diff(p.before, back1).length === 0;
      S.metric(WF, "ctrlZNextDay", viaZ ? 1 : 0);
      if (!viaZ) S.finding(WF, "ux", 1, "Ctrl+Z after reopening the app can't undo yesterday's delete (the undo list lives in memory)",
        `Deleted "${p.label}" on day ${p.d}; on day ${S.d} Ctrl+Z said "${t1}". undoStack in 01-undo.js is an in-memory array, emptied by every reload, while Keyboard Shortcuts lists Ctrl+Z as "Undo the last delete". Recently Deleted still has it.`);
      const r = viaZ ? true : await restoreFromBin(S, p.label);
      const back = await snapshot(S, p.ids), d = diff(p.before, back);
      S.metric(WF, "restoredFromBin", r ? 1 : 0);
      st.done.push({kind: p.kind, how: viaZ ? "ctrl+z" : "recently deleted", d: S.d, ok: !d.length, lost: d});
      if (!r) S.finding(WF, "bug", 3, "A deleted item wasn't in Recently Deleted", p.label);
      else if (d.length) S.finding(WF, "bug", 2, "Restoring from Recently Deleted didn't bring everything back", `${p.kind} "${p.label}": ${d.slice(0, 8).join("; ")}`);
      S.journal(WF, `Found "${p.label}" missing. ${viaZ ? "Ctrl+Z" : "Settings > Recently Deleted > Restore"} ${!d.length ? "brought it all back" : "brought it back but: " + d.join("; ")}.`);
    }

    const next = st.plan[st.fired || 0];
    if (next == null || S.d < next) return;
    st.fired = (st.fired || 0) + 1;
    const i = st.fired - 1, kind = ["task-toast", "task-later", "course-later", "task-then-tick"][i % 4];
    const tasks = (await S.tasks()).filter(t => !t.prepFor);
    if (kind === "course-later") {
      // the course with the most work in it (marks, notes, decks hang off it)
      const cid = S.p.courses.map(c => c.id).sort((a, b) => tasks.filter(t => t.courseId === b).length - tasks.filter(t => t.courseId === a).length)[0];
      const all = await S.app((A, cid) => Object.values(A.state.tasks).filter(t => t.courseId === cid).map(t => t.id), cid);
      const before = await snapshot(S, [cid].concat(all));
      const label = await S.app((A, cid) => A.state.courses[cid].name, cid);
      await S.act("delete-course", cid); await S.sleep(300);
      const conf = (await S.dialogs()).map(x => x.text).join(" ");
      await S.page.click("dialog[open] [data-submit]").catch(() => {}); await S.sleep(400);
      S.journal(WF, `Deleted ${label} by mistake (${all.length} tasks went with it). The confirm said: "${conf.slice(0, 140)}". Didn't notice until later.`);
      st.pending = {d: S.d, kind: "course", label, ids: [cid].concat(all), before};
      S.metric(WF, "accidents", 1); return;
    }
    const pool = tasks.filter(t => t.status !== "done" && t.due >= S.iso()).sort((a, b) => a.due < b.due ? -1 : 1);
    const t = pool[0]; if (!t) return;
    // something worth losing: a checklist step or notes the student typed earlier
    await S.app((A, id) => { const t = A.state.tasks[id]; if (t && !t.notes) { const n = JSON.parse(JSON.stringify(t)); n.notes = "Prof said: cite at least 3 sources"; A.state.tasks[id] = n; } }, t.id);
    const before = await snapshot(S, [t.id]);
    await S.act("delete-task", t.id); await S.sleep(250);
    const pop = (await S.dialogs()).map(x => x.head).join("|");
    if (pop) { await S.page.click("#delOne").catch(() => {}); await S.sleep(250); }
    const toast = await S.toast();
    S.metric(WF, "accidents", 1);
    if (kind === "task-toast") {
      const ok = await S.click("#toastUndo", WF, "the toast's Undo button");
      await S.sleep(300);
      const d = diff(before, await snapshot(S, [t.id]));
      st.done.push({kind, how: "toast undo", d: S.d, ok: ok && !d.length, lost: d});
      if (!ok) S.finding(WF, "bug", 2, "No Undo on the toast after deleting a task", toast);
      else if (d.length) S.finding(WF, "bug", 2, "Undo after a delete didn't bring the task back intact", d.join("; "));
      S.journal(WF, `Swiped "${t.title}" away by accident; the toast said "${toast}", I hit Undo: ${!d.length ? "back as it was" : d.join("; ")}.`);
    } else if (kind === "task-then-tick") {
      // deletes by accident, ticks another task done, then presses Ctrl+Z (Keyboard Shortcuts: "Undo the last delete")
      const other = pool.find(x => x.id !== t.id);
      if (other) { await S.act("toggle", other.id); await S.sleep(300); await S.clear("tick"); }
      await S.page.keyboard.press("Control+z"); await S.sleep(300);
      const z = await S.toast(), d = diff(before, await snapshot(S, [t.id]));
      const otherNow = other ? (await S.tasks()).find(x => x.id === other.id) : null;
      // only a finding while Keyboard Shortcuts describes Ctrl+Z as undoing the last delete (the app's own script says which)
      const saysDelete = await S.page.evaluate(() => fetch("bundle/app.js").then(r => r.text()).then(t => t.includes('"Undo the last delete"')).catch(() => false));
      if (d.length && other && saysDelete) S.finding(WF, "ux", 2, "Ctrl+Z undoes the last change, not the last delete as Keyboard Shortcuts says",
        `Deleted "${t.title}", then ticked "${other.title}" done, then pressed Ctrl+Z: "${z}". The tick was undone (now ${otherNow && otherNow.status}) and the delete wasn't. 102-qol.js helpSheet() lists Ctrl+Z as "Undo the last delete" but undoLast() in 01-undo.js pops whatever step is newest.`);
      if (d.length) { const r = await restoreFromBin(S, t.title); const d2 = diff(before, await snapshot(S, [t.id])); st.done.push({kind, how: "recently deleted", d: S.d, ok: !d2.length && !!r, lost: d2}); }
      else st.done.push({kind, how: "ctrl+z", d: S.d, ok: true, lost: []});
      if (other) { const o2 = (await S.tasks()).find(x => x.id === other.id); if (o2 && o2.status !== "done") { await S.act("toggle", other.id); await S.sleep(200); await S.clear("retick"); } }
    } else {
      S.journal(WF, `Deleted "${t.title}" without noticing (toast: "${toast}").`);
      st.pending = {d: S.d, kind: "task", label: t.title, ids: [t.id], before};
    }
  },
  summary(S){ const st = S.store(WF); return {recoveries: (st.done || []).map(x => `${x.kind}/${x.how}:${x.ok ? "ok" : "LOST " + x.lost.join(",")}`).join(" | ")}; },
};
