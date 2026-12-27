// Cluster A helpers (reading, notes and knowledge): small page actions every Cluster A workflow needs.
"use strict";
const T = require("../../../student-sim/truth");

const sleep = ms => new Promise(r => setTimeout(r, ms));

// switch tabs the way a student does (the tab bar / sidebar); falls back to the app's own state when the tab button is hidden
async function tab(S, name){
  const ok = await S.page.evaluate(n => { const b = [...document.querySelectorAll(`[data-tab="${n}"]`)].find(x => x.offsetParent); if (b) { b.click(); return true; } return false; }, name).catch(() => false);
  if (!ok) await S.app((A, n) => { A.ui.tab = n; A.render(); }, name);
  await sleep(350);
  return ok;
}
async function openCourse(S, cid){
  await tab(S, "courses");
  await S.act("open-course", cid); await sleep(500);
}
// the task's sheet: edit = the form (Advanced Settings, Log Time), else the read-only view
async function openTask(S, id, edit){
  await S.clear("before open task");
  await S.act("edit-task", id, edit ? {edit: "1"} : null); await sleep(450);
  return (await S.dialogs()).length > 0;
}
async function closeDlg(S){ await S.page.keyboard.press("Escape").catch(() => {}); await sleep(150); await S.clear("close"); }

// a due phrase the student would type, relative to today
function duePhrase(S, due){ return T.dayPhrase(S.R, S.start, S.d, due); }

// course nick ("torts") of a persona course id
const nickOf = (S, cid) => (S.p.courses.find(c => c.id === cid) || {}).nick || "";

// state reads (verification only)
const notes = S => S.app(A => Object.values(A.state.notes || {}).map(n => ({id: n.id, text: n.text, courseId: n.courseId || "", taskId: n.taskId || "", archived: !!n.archived, board: n.board || "", stickers: (n.stickers || []).length, wb: !!n.wb, created: n.created || 0})));
const decks = S => S.app(A => Object.values(A.state.decks || {}).map(d => ({id: d.id, name: d.name, courseId: d.courseId || "", cards: (d.cards || []).length, archived: d.archived || null})));
const courses = S => S.app(A => Object.values(A.state.courses || {}).map(c => ({id: c.id, name: c.name, code: c.code, archived: c.archived || null, readPace: c.readPace || null})));

// type into a textarea/input like a person (fill is fine for long text; Playwright dispatches input events)
async function typeInto(S, sel, text){ await S.page.fill(sel, text); await sleep(120); }

module.exports = {sleep, tab, openCourse, openTask, closeDlg, duePhrase, nickOf, notes, decks, courses, typeInto};
