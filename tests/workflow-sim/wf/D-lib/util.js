// Shared helpers for Cluster D's workflow modules (projects and task management). Read-only use of the app's state; every change goes
// through the UI (a form, a button, a key) unless a module says otherwise in its findings.
"use strict";
const zlib = require("zlib");
const sleep = ms => new Promise(r => setTimeout(r, ms));

// The app's plan right now (Today's Plan / Do This Next): ranked ids, blocked ids, next, per-item minutes
async function plan(S){
  return S.page.evaluate(() => { try { const p = window.__sbPlan(); return {ranked: p.ranked.map(x => ({id: x.id, title: x.title, due: x.due, alloc: x.alloc, need: x.need, score: x.score, tier: x.tier})), blocked: p.blocked, later: p.later, next: p.next, firstSlot: p.firstSlot, th: p.th}; } catch (e) { return {err: String(e.message || e)}; } }).catch(e => ({err: String(e.message || e)}));
}
// A task, read from the app's state
const task = (S, id) => S.page.evaluate(id => { const t = window.__sbApp.state.tasks[id]; return t ? JSON.parse(JSON.stringify(t)) : null; }, id);
const allTasks = S => S.page.evaluate(() => Object.values(window.__sbApp.state.tasks).map(t => JSON.parse(JSON.stringify(t))));
// Open a task's edit form, the way a click on the row and then Edit does
async function openEdit(S, id){
  await S.act("edit-task", id, {edit: "1"}); await sleep(350);
  return S.page.locator("dialog[open] form.sheet").count().then(n => n > 0, () => false);
}
// Open a task's view sheet (a click on the row)
async function openView(S, id){ await S.act("edit-task", id); await sleep(350); }
async function saveForm(S){ await S.page.click("dialog[open] [data-submit]", {timeout: 3000}).catch(() => {}); await sleep(350); }
async function goTab(S, tab){
  await S.page.evaluate(t => { const b = document.querySelector(`nav.tabs [data-tab="${t}"]`) || document.querySelector(`[data-tab="${t}"]`); if (b) b.click(); else { window.__sbApp.ui.tab = t; window.__sbApp.render(); } }, tab).catch(() => {});
  await sleep(300);
}
async function openCourse(S, cid, tab){
  await goTab(S, "courses"); await S.act("open-course", cid); await sleep(300);
  if (tab) { await S.act("course-tab", tab); await sleep(300); }
}
// The toast text, and its extra button (Re-Plan, Mark Complete...) when shown
async function toastFull(S){
  return S.page.evaluate(() => { const t = document.querySelector("#toast"); if (!t || !t.classList.contains("show")) return null; const x = document.querySelector("#toastExtra"), u = document.querySelector("#toastUndo");
    return {text: (document.querySelector("#toastMsg") || t).innerText.replace(/\s+/g, " ").trim(), extra: x && !x.hidden && x.offsetParent ? x.innerText.trim() : "", undo: !!(u && !u.hidden && u.offsetParent)}; }).catch(() => null);
}
// Wait for a toast whose text matches rx (the app shows some offers after a delay)
async function waitToast(S, rx, ms){
  const t0 = Date.now(); let last = null;
  while (Date.now() - t0 < (ms || 3000)) { last = await toastFull(S); if (last && rx.test(last.text)) return last; await sleep(200); }
  return null;
}
const visibleText = (S, sel) => S.page.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.replace(/\s+/g, " ").trim() : ""; }, sel).catch(() => "");
// a zip file (store or deflate), as Todoist's backup and the import test build it
function zip(entries){
  const parts = [], dir = []; let off = 0;
  for (const [name, data0, deflate] of entries) {
    const data = Buffer.from(data0), nm = Buffer.from(name), body = deflate ? zlib.deflateRawSync(data) : data, crc = zlib.crc32(data);
    const h = Buffer.alloc(30); h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x800, 6); h.writeUInt16LE(deflate ? 8 : 0, 8);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(body.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nm.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x800, 8); c.writeUInt16LE(deflate ? 8 : 0, 10);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(body.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(nm.length, 28); c.writeUInt32LE(off, 42);
    parts.push(h, nm, body); dir.push(c, nm); off += 30 + nm.length + body.length;
  }
  const cd = Buffer.concat(dir), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(entries.length, 8); e.writeUInt16LE(entries.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  return Buffer.concat([...parts, cd, e]);
}
// days between two ISO dates
const dd = (a, b) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);
// a student's projects and papers worth breaking down (the truth), defensive about personas' fields
function bigItems(S, o){
  o = o || {};
  const types = o.types || ["Project", "Assignment"], named = o.items || null;
  return S.sts.filter(s => s.it && (named ? named.includes(s.it.title) : (types.includes(s.it.type) && (s.it.big || (s.it.E || 0) >= 8)) && !s.it.exam && !(s.it.draftOf)));
}
module.exports = {sleep, plan, task, allTasks, openEdit, openView, saveForm, goTab, openCourse, toastFull, waitToast, visibleText, zip, dd, bigItems};
