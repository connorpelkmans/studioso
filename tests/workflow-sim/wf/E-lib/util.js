// Shared helpers for Cluster E's workflow modules (grades, export-backup, rescue, undo-deleted, minor-companion, a11y-keyboard).
"use strict";
const zlib = require("zlib");

// The categories a student would type into Grade Settings for a persona course in "cats" mode: one row per app type
// (a syllabus category called "Final" on an exam is the app's "Final Exam" row). Two syllabus categories that map to the same
// app type can't both be entered (the form refuses a type twice): they're merged, and the clash is returned.
function catsFor(course){
  const rows = [], clash = [];
  Object.entries(course.cats || {}).forEach(([name, v]) => {
    const w = Number(v[0]); if (!(w > 0)) return;
    const cat = v[1] === "Final" || (/final/i.test(name) && v[1] === "Exam") ? "Final" : v[1];
    const had = rows.find(r => r.cat === cat);
    if (had) { had.w += w; had.names.push(name); clash.push({cat, names: had.names.slice()}); } else rows.push({cat, w, names: [name], by: "eq"});
  });
  return {rows, clash};
}

// The truth for one course on day d: marks returned by then (all of them, and only those in `only`, a Set of keys)
function truthCourse(S, code, d, only){
  const its = S.sts.filter(s => s.it.course === code && Number(s.it.wt) > 0);
  let w = 0, e = 0, wAll = 0, eAll = 0;
  its.forEach(s => {
    wAll += s.it.wt; eAll += s.it.wt * (s.score || 0) / 100;
    if (s.returnDay != null && s.returnDay <= d && (!only || only.has(s.key))) { w += s.it.wt; e += s.it.wt * (only && only.pct ? only.pct[s.key] : s.score) / 100; }
  });
  return {current: w > 0 ? e / w * 100 : null, wMarked: w, finalPct: wAll > 0 ? eAll / wAll * 100 : null, wAll, earned: e};
}

// The app's view of a course (Grades page math), read without touching anything
async function appCourse(S, cid){
  return S.app((A, cid) => {
    const m = window.SBGRADES && SBGRADES.math, c = A.state.courses[cid]; if (!m || !c) return null;
    const gr = m.courseGrade(c);
    const w = {}; gr.ts.forEach(t => { w[t.id] = Math.round(m.wOf(t) * 100) / 100; });
    return {current: gr.current, projected: gr.projected, minFinal: gr.minFinal, maxFinal: gr.maxFinal, wMarked: gr.wMarked, wAll: gr.wAll, D: gr.D, remaining: gr.remaining,
      unlisted: gr.unlisted, unw: gr.unw, goal: gr.g.goal, pass: gr.g.pass, letter: gr.current != null ? m.letterOf(gr.current, gr.g.scale) : "", final: gr.final, done: gr.done,
      need: gr.g.goal != null ? gr.need(gr.g.goal) : null, weights: w, loose: gr.loose.map(t => t.id), missed: (gr.missed || []).map(t => t.id), withZeros: gr.withZeros,
      marked: gr.marked.map(t => t.id), cats: gr.cats, scale: gr.g.scale};
  }, cid);
}

// Wait for a download triggered by fn(); returns {name, buf} or null
async function download(S, fn, ms){
  const p = S.page.waitForEvent("download", {timeout: ms || 8000}).catch(() => null);
  await fn();
  const dl = await p; if (!dl) return null;
  const f = await dl.path().catch(() => null); if (!f) return null;
  return {name: dl.suggestedFilename(), buf: require("fs").readFileSync(f)};
}

// A ZIP's entries (STORE or DEFLATE) -> [{name, data: Buffer}]
function unzip(buf){
  const out = [];
  // the central directory
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) return out;
  const n = buf.readUInt16LE(eocd + 10); let p = buf.readUInt32LE(eocd + 16);
  for (let k = 0; k < n; k++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), lo = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nl).toString("utf8");
    const lnl = buf.readUInt16LE(lo + 26), lxl = buf.readUInt16LE(lo + 28), st = lo + 30 + lnl + lxl;
    const raw = buf.slice(st, st + csize);
    out.push({name, method, data: method === 8 ? zlib.inflateRawSync(raw) : raw});
    p += 46 + nl + xl + cl;
  }
  return out;
}

// RFC 4180 CSV -> rows of strings (BOM stripped)
function parseCsv(text){
  text = String(text).replace(/^\uFEFF/, "");
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; continue; }
    if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const csvObjects = text => { const r = parseCsv(text); const h = r[0] || []; return r.slice(1).filter(x => x.length > 1 || x[0]).map(x => Object.fromEntries(h.map((k, i) => [k, x[i] == null ? "" : x[i]]))); };

// Go to a top-level tab the way a student does (the nav), falling back to a script click
async function goTab(S, tab, wf){
  const ok = await S.click(`nav.tabs [data-tab="${tab}"]`, wf, `the ${tab} tab`);
  if (!ok) await S.app((A, t) => { A.ui.tab = t; A.ui.courseId = null; A.render(); }, tab);
  await S.sleep(250);
}
// The Grades page (Courses > Grades)
async function goGrades(S, wf){
  await S.act("g-grades"); await S.sleep(350);
}
const r1 = x => x == null ? null : Math.round(x * 10) / 10;

module.exports = {catsFor, truthCourse, appCourse, download, unzip, parseCsv, csvObjects, goTab, goGrades, r1};
