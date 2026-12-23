// Export My Data: Oliver exports a ZIP each week and pastes grades.csv into his own spreadsheet (are the columns usable: weights,
// percents, dates, and does grades-summary.csv agree with the Grades page?). Chloe exports at the end of term and restores it
// with Import from a Backup File into a fresh browser (the round trip: is anything lost?).
// wfp["export-backup"]: {when: "weekly" | "end", csv: true}
"use strict";
const fs = require("fs"), path = require("path");
const U = require("./E-lib/util");
const WF = "export-backup";

async function openExport(S){
  // Settings > Data and Backups > Export My Data, the way a student finds it
  await S.act("menu"); await S.sleep(350);
  await S.click('dialog[open] .us-cat[data-us="data"]', WF, "Settings: Data and Backups");
  await S.sleep(200);
  let ok = await S.click('dialog[open] [data-act="export-data"]', WF, "Settings: Export My Data");
  if (!ok) { S.finding(WF, "ux", 1, "Export My Data isn't under Settings > Data and Backups", "fell back to the action"); await S.clear("export"); await S.act("export-data"); }
  await S.sleep(300);
  return !!(await S.page.locator("dialog[open] #xpGo").count());
}

async function exportZip(S, fmt){
  if (!(await openExport(S))) { S.finding(WF, "bug", 3, "Export My Data didn't open", ""); return null; }
  if (fmt) await S.page.check(`dialog[open] input[name="xpf"][value="${fmt}"]`);
  const dl = await U.download(S, () => S.page.click("dialog[open] #xpGo"), 15000);
  await S.sleep(300); await S.clear("export");
  if (!dl) { S.finding(WF, "bug", 3, "Export My Data made no file", await S.toast()); return null; }
  const dir = path.join(S.OUT, "exports"); fs.mkdirSync(dir, {recursive: true});
  const f = path.join(dir, `${S.p.id}-d${S.d}-${dl.name}`); fs.writeFileSync(f, dl.buf);
  return {file: f, name: dl.name, entries: /\.zip$/.test(dl.name) ? U.unzip(dl.buf) : [{name: dl.name, data: dl.buf}]};
}

// grades.csv and grades-summary.csv against what the Grades page says
async function checkGradesCsv(S, z){
  const st = S.store(WF);
  const g = z.entries.find(e => e.name === "grades.csv"), sm = z.entries.find(e => e.name === "grades-summary.csv");
  if (!g) { S.finding(WF, "bug", 2, "The export has no grades.csv", z.entries.map(e => e.name).join(", ")); return; }
  const rows = U.csvObjects(g.data.toString("utf8")), sum = sm ? U.csvObjects(sm.data.toString("utf8")) : [];
  S.metric(WF, "gradeRows", rows.length, "set");
  const app = await S.app(A => {
    const m = SBGRADES.math, out = {};
    Object.values(A.state.courses).forEach(c => { const gr = m.courseGrade(c); out[(c.code ? c.code + " " : "") + c.name] = {current: gr.current, w: Object.fromEntries(gr.ts.map(t => [t.title, m.wOf(t)]))}; });
    return out;
  });
  const blankW = rows.filter(r => !r.weight_percent).length;
  if (rows.length && blankW) {
    const ex = rows.filter(r => !r.weight_percent).slice(0, 3).map(r => `${r.course} / ${r.assessment}: weight_percent "" (Grades page: ${U.r1(((app[r.course] || {}).w || {})[r.assessment])}%)`);
    S.finding(WF, "integration", 2, "grades.csv leaves weight_percent blank for work weighted by category",
      `${blankW} of ${rows.length} marks in grades.csv have no weight_percent, though the Grades page counts each with a share of its category (Grade Settings > Category Weights). A spreadsheet can't rebuild the course grade from the file. e.g. ${ex.join("; ")}`, z.file);
  }
  sum.forEach(r => {
    const a = app[r.course]; if (!a || a.current == null || r.current_percent === "") return;
    const d = Number(r.current_percent) - a.current;
    if (Math.abs(d) > 0.6) S.finding(WF, "bug", 2, "grades-summary.csv's current_percent differs from the Grades page",
      `${r.course}: current_percent ${r.current_percent} in the export vs ${U.r1(a.current)}% on the Grades page (${S.iso()}). The summary averages by each task's own weight only (or unweighted), ignoring category weights, drop-lowest rules and bonus.`, z.file);
  });
  if (rows.some(r => r.date && !/^\d{4}-\d{2}-\d{2}$/.test(r.date))) S.finding(WF, "bug", 1, "grades.csv date isn't ISO", rows.find(r => r.date && !/^\d{4}-\d{2}-\d{2}$/.test(r.date)).date);
  if (!st.colNote && rows.length) { st.colNote = 1; S.journal(WF, `grades.csv columns: ${Object.keys(rows[0] || {}).join(", ")}. The date is the due date, not when the mark came back, and there's no category column.`); }
}

async function roundTrip(S, z){
  // a fresh browser with nothing in it: Settings > Import from a Backup File
  const browser = S.ctx.browser(), base = new URL(S.page.url()).origin + "/";
  const ctx = await browser.newContext({viewport: {width: 1366, height: 900}, timezoneId: "UTC", serviceWorkers: "block"});
  await ctx.route(u => !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u.toString()), r => r.fulfill({status: 503, body: ""}));
  await ctx.addInitScript(() => { window.__SB_TEST = true; try { if (!sessionStorage.getItem("x")) { sessionStorage.setItem("x", 1); localStorage.setItem("sb:onboarded", "1"); localStorage.setItem("studioso:welcomed", "1"); localStorage.setItem("studyboard:tour", "done"); localStorage.setItem("studioso:sb", JSON.stringify("local")); } } catch (e) {} });
  const pg = await ctx.newPage(); const errs = []; pg.on("pageerror", e => errs.push(e.message));
  let after = null;
  try {
    await pg.clock.install({time: S.at(S.d, S.hour)});
    await pg.goto(base); await pg.waitForFunction(() => window.__sbApp && document.querySelector("#view"), null, {timeout: 60000}); await pg.waitForTimeout(800);
    await pg.evaluate(() => document.querySelectorAll("dialog[open]").forEach(d => d.close()));
    await pg.setInputFiles("#importFile", z.file); await pg.waitForTimeout(700);
    const ask = await pg.locator("dialog[open]").innerText().catch(() => "");
    await pg.click("dialog[open] [data-submit]").catch(() => {}); await pg.waitForTimeout(900);
    after = await pg.evaluate(() => JSON.parse(JSON.stringify(window.__sbApp.state)));
    S.journal(WF, `Restored my export in a fresh browser: "${ask.replace(/\s+/g, " ").slice(0, 140)}"`);
  } catch (e) { S.fail(WF, "restore", e); }
  await ctx.close().catch(() => {});
  if (!after) { S.finding(WF, "bug", 3, "Import from a Backup File didn't restore the export", errs.join(" | ")); return; }
  const before = await S.state();
  const cmp = {};
  const keys = ["courses", "tasks", "notes", "decks", "events", "files"];
  keys.forEach(k => { cmp[k] = [Object.keys(before[k] || {}).length, Object.keys(after[k] || {}).length]; });
  const lost = [];
  keys.forEach(k => { if (cmp[k][1] < cmp[k][0]) lost.push(`${k} ${cmp[k][0]} -> ${cmp[k][1]}`); });
  // fields that matter: marks, category weights, targets, note text, cards, course links
  Object.values(before.tasks || {}).forEach(t => { const a = (after.tasks || {})[t.id]; if (!a) return; if (JSON.stringify(t.mark || null) !== JSON.stringify(a.mark || null)) lost.push(`mark of ${t.title}`); if ((t.notes || "") !== (a.notes || "")) lost.push(`notes of ${t.title}`); });
  Object.values(before.courses || {}).forEach(c => { const a = (after.courses || {})[c.id]; if (!a) return; if (JSON.stringify((c.grading || {}).cats || null) !== JSON.stringify((a.grading || {}).cats || null)) lost.push(`category weights of ${c.code}`); if (JSON.stringify(c.links || []) !== JSON.stringify(a.links || [])) lost.push(`links of ${c.code}`); });
  Object.values(before.notes || {}).forEach(n => { const a = (after.notes || {})[n.id]; if (a && a.text !== n.text) lost.push("note text"); });
  const sb = before.settings || {}, sa = after.settings || {};
  ["dailyHours", "grades", "goal", "capacity"].forEach(k => { if (JSON.stringify(sb[k]) !== JSON.stringify(sa[k])) lost.push(`setting ${k}: ${JSON.stringify(sb[k]).slice(0, 60)} -> ${JSON.stringify(sa[k]).slice(0, 60)}`); });
  S.metric(WF, "roundTrip", {counts: cmp, lost: lost.slice(0, 20), errs: errs.slice(0, 3)}, "set");
  if (lost.length) S.finding(WF, "bug", 2, "Export My Data then Import from a Backup File loses data", lost.slice(0, 12).join("; "), z.file);
}

module.exports = {
  id: WF,
  async day(S){
    const P = S.wfp(WF), st = S.store(WF);
    if ((P.when || "weekly") === "weekly" && S.d % 7 === 6 && S.d !== S.DAYS - 1) {
      const z = await exportZip(S); if (!z) return;
      st.n = (st.n || 0) + 1; S.metric(WF, "exports", 1);
      S.metric(WF, "zipEntries", z.entries.map(e => e.name).join(","), "set");
      if (P.csv !== false) await checkGradesCsv(S, z);
    }
  },
  async end(S){
    const P = S.wfp(WF);
    const z = await exportZip(S); if (!z) return;
    S.metric(WF, "exports", 1);
    if (P.csv) await checkGradesCsv(S, z);
    await roundTrip(S, z);
  },
};
