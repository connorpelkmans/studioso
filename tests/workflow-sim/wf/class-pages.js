// Class pages: after each class the student opens the course's Classes tab, finds today's class page and adds what she took
// (a photo of the board or her sketches; a typed note when she can). Checks the numbering, term dates and the break week.
// wfp: {notesPerLecture: 0..1}
"use strict";
const fs = require("fs"), path = require("path");
const U = require("./D-lib/util");
const ID = "class-pages";
const tmin = t => { const [h, m] = String(t || "0:0").split(":").map(Number); return h * 60 + (m || 0); };
async function photo(S){
  const f = path.join(S.OUT, "shots", `${S.p.id}-board-photo.png`); fs.mkdirSync(path.dirname(f), {recursive: true});
  if (!fs.existsSync(f)) await S.page.screenshot({path: f, clip: {x: 0, y: 0, width: 400, height: 300}});
  const g = path.join(S.OUT, "shots", `${S.p.id}-IMG_${4000 + S.d}.png`); if (!fs.existsSync(g)) fs.copyFileSync(f, g); return g;
}
module.exports = {
  id: ID,
  async day(S){
    const st = S.store(ID), rate = S.wfp(ID).notesPerLecture != null ? S.wfp(ID).notesPerLecture : 0.7;
    // once: the term as the Classes tab sees it (break week, numbering)
    if (!st.checked) {
      st.checked = true;
      const brk = S.p.brk, c0 = S.p.courses[0];
      const info = await S.page.evaluate(([cid, from, to]) => { const c = window.__sbApp.state.courses[cid]; if (!c || !window.SBCLS) return null; const all = SBCLS.classesOf(c), T = SBCLS.termOf(c); return {n: all.length, inBreak: all.filter(x => x.date >= from && x.date <= to && !x.skipped).map(x => x.title + " " + x.date), last: all.filter(x => !x.skipped).slice(-1).map(x => x.title + " " + x.date)[0], term: T}; }, [S.courseId(c0.code), S.iso(brk * 7), S.iso(brk * 7 + 6)]).catch(() => null);
      if (info) {
        const perWeek = (c0.meet[0] || []).length;
        S.metric(ID, "classesListed", info.n, "set"); S.metric(ID, "classesInBreakWeek", info.inBreak.length, "set");
        if (info.inBreak.length && brk < 15) S.finding(ID, "missing", 2, "the Classes tab lists classes during the break week and numbers straight through it", `${c0.code}: ${info.inBreak.join(", ")} are listed in week ${brk + 1} (spring break), so every lecture after the break is numbered ${perWeek} too high (last: ${info.last}). Set Term Dates (datesSheet, src/js/99-class-sessions.js:290) only asks for First and Last Class; days off live in School Days on the Schedule, which the Classes tab never mentions.`, {inBreak: info.inBreak});
      }
    }
    // after class: today's classes that have ended by the time she opens the app
    const now = S.hour * 60, dow = S.dow();
    const today = S.p.courses.filter(c => (c.meet[0] || []).map(k => ((k - 1) % 7) + 1).includes(dow) && tmin(c.meet[2]) <= now + 30);
    const brkWeek = Math.floor(S.d / 7) === S.p.brk;
    for (const c of today) {
      if (brkWeek || S.R() > rate) continue;
      await U.openCourse(S, S.courseId(c.code), "lectures");
      const row = S.page.locator(".cls-row.is-today").first();
      if (!(await row.count())) { S.metric(ID, "noTodayRow", 1); continue; }
      await row.click().catch(() => {}); await U.sleep(400);
      const head = await U.visibleText(S, "dialog[open] .cls-kick");
      S.metric(ID, "classPagesOpened", 1);
      // her lecture count so far (not counting the break)
      const n = Number((/(\d+)/.exec(head) || [])[1]) || 0, per = (c.meet[0] || []).length;
      let real = 0; for (let d = 0; d <= S.d; d++) if ((c.meet[0] || []).map(k => ((k - 1) % 7) + 1).includes(S.dow(d)) && Math.floor(d / 7) !== S.p.brk) real++;
      if (n && n !== real) { S.metric(ID, "numberOff", 1); S.metric(ID, "numberOffBy", n - real, "max"); }
      // no New Note here: does the page let her type a note for this class?
      const newNote = await S.page.locator('dialog[open] [data-act="cls-newnote"], dialog[open] [data-act="cls-note-new"]').count();
      if (!newNote && !st.noNote) { st.noNote = true; S.finding(ID, "missing", 2, "a class page has no way to type a note for that class", `The class page (openClass, src/js/99-class-sessions.js:334-336) offers Upload, From Studyboard, Google Drive and OneDrive; a typed note can only join a class if it was written during the class time or picked from Studyboard afterwards (and From Studyboard lists files, not notes). ${S.p.name} takes critique notes after class and has to make a note elsewhere, then can't attach it.`); }
      // a photo of the board / her sketches
      const fc = S.page.waitForEvent("filechooser", {timeout: 3000}).catch(() => null);
      await S.click('dialog[open] [data-act="cls-upload"]', ID, "Upload on a class page");
      const ch = await fc;
      if (ch) { await ch.setFiles(await photo(S)).catch(() => {}); await U.sleep(2500); }
      const after = {toast: await U.toastFull(S), dlg: (await S.dialogs()).map(d => d.head + ": " + d.text.slice(0, 120))};
      if (!st.up) { st.up = 1; S.metric(ID, "afterUpload", JSON.stringify(after).slice(0, 300), "set"); }
      const items = await S.page.locator("dialog[open] .cls-items li").count();
      const f = await S.page.evaluate(() => Object.values(window.__sbApp.state.files).filter(x => x.cls).length);
      S.metric(ID, "photosUploaded", ch ? 1 : 0); S.metric(ID, "filesOnClasses", f, "set");
      const wall = after.dlg.some(x => /Sign In to Keep Files/.test(x)); if (wall) S.metric(ID, "uploadNeedsSignIn", 1);
      if (ch && !items && !wall) S.finding(ID, "bug", 2, "a photo uploaded on a class page doesn't show on it", head);
      if (!st.j) { st.j = 1; S.journal(ID, `Opened ${c.code} ${head}: uploaded a photo (${items} item(s) on the page). The app says ${head}; I count Lecture ${real}.`); }
      await S.clear();
    }
  },
};
