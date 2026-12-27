// Quick-add repeats: repeating work typed the way students say it ("math homework every monday"), then lived with: the break week's
// copy deleted (Just This One), one occurrence moved, and a series that runs past the real schedule ended. Checks the series
// against the real schedule (breaks, term end) and that typing a repeat for work already in the app doesn't silently duplicate it.
"use strict";
const U = require("./C-lib/util");
const WF = "quickadd-repeats";
const DOWN = ["", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

// Phrases this student types, each with the real items it stands for
function phrases(S){
  const wf = S.wfp(WF), out = [];
  const items = S.p.items;
  (wf.repeats || []).forEach(ph => {
    let real = items.filter(it => it.phrase === ph);
    if (!real.length) {
      const m = ph.match(/every (\w+)/i), dow = m ? DOWN.indexOf(m[1].toLowerCase()) : -1, word = ph.split(" ")[0].toLowerCase(), word2 = ph.split(" ")[1] || "";
      const c = S.p.courses.find(c => (c.nick || "").toLowerCase().includes(word) || c.name.toLowerCase().includes(word));
      real = items.filter(it => c && it.course === c.code && (dow < 0 || S.dow(it.d) === dow) && new RegExp(word2.slice(0, 5), "i").test(it.title));
    }
    out.push({ph, real});
  });
  if (!out.length) {
    // the student's most regular weekly item, said their way
    const by = {}; items.forEach(it => { const k = it.course + "|" + S.dow(it.d) + "|" + it.title.replace(/\d+/g, "#"); (by[k] = by[k] || []).push(it); });
    const best = Object.values(by).filter(a => a.length >= 5).sort((a, b) => b.length - a.length)[0];
    if (best) { const c = S.p.courses.find(c => c.code === best[0].course); out.push({ph: `${(c.nick || c.code).split(" ")[0]} ${best[0].title.replace(/\b(week|module|unit|chapter|lesson|part)\s*\d+\s*/i, "").replace(/\s*\d+.*$/, "").toLowerCase()} every ${DOWN[S.dow(best[0].d)]}`, real: best}); }
  }
  return out;
}

module.exports = {
  id: WF,
  seed(seed, S){
    // the student types these repeats themselves, so the core doesn't also add each announced copy
    const own = phrases(S).flatMap(p => p.real.filter(it => typeof it.known === "number"));
    const announced = S.p.items.filter(it => typeof it.known === "number");
    if (own.length && own.length === announced.length) S.store("core").announceBy = WF;
  },
  async init(S){
    const st = S.store(WF); st.series = [];
    for (const {ph, real} of phrases(S)) {
      const before = await S.tasks();
      if (!(await S.page.locator("#qaIn").count())) await U.goTab(S, "board");
      const made = await S.quickAdd(ph, WF);
      const said = await S.page.evaluate(() => { try { return window.__sbSync.toastText(); } catch (e) { return ""; } });
      if (!made.length) { S.finding(WF, "bug", 3, "a repeating quick-add made nothing", ph); continue; }
      const dates = made.map(t => t.due).sort(), first = made[0];
      const trueDays = real.map(it => S.iso(it.d)).sort();
      const extra = dates.filter(d => !trueDays.includes(d)), missing = trueDays.filter(d => d >= S.iso() && !dates.includes(d));
      const brkD = S.p.brk != null ? [S.iso(S.p.brk * 7), S.iso(S.p.brk * 7 + 6)] : null;
      const inBreak = brkD ? dates.filter(d => d >= brkD[0] && d <= brkD[1]) : [];
      const after = trueDays.length ? dates.filter(d => d > trueDays[trueDays.length - 1]) : [];
      S.metric(WF, "seriesMade", 1); S.metric(WF, "tasksMade", made.length);
      S.journal(WF, `Typed "${ph}": ${made.length} tasks "${first.title}" ${dates[0]}..${dates[dates.length - 1]}${first.time ? " at " + first.time : ", no time"}. Real: ${trueDays.length} (${trueDays[0] || "-"}..${trueDays[trueDays.length - 1] || "-"}). Extra ${extra.length}, missing ${missing.length}.`);
      // the app can only skip a break it was told about (School Days off)
      const known = inBreak.length ? await S.page.evaluate(ds => { const o = ((window.__sbSync.state.settings || {}).school || {}).off || []; return ds.some(d => o.some(r => d >= r.from && d <= (r.to || r.from))); }, inBreak) : false;
      if (!known) S.metric(WF, "breakNotTold", inBreak.length ? 1 : 0);
      if (inBreak.length && known) S.finding(WF, "integration", 2, "a repeat typed in quick-add keeps going through the break", `"${ph}" made ${inBreak.join(", ")} in the break week; repeats don't skip School Days off or a course's break (75-capture.js ruleDates / 01-render.js ruleCopies).`, {inBreak});
      if (after.length >= 2) S.finding(WF, "usefulness", 1, "a repeat runs past the course's real last week", `"${ph}": ${after.length} copies after the last real one (${trueDays[trueDays.length - 1]}): ${after.slice(0, 4).join(", ")}...`);
      if (real.some(it => it.time) && !first.time) S.metric(WF, "missingTime", 1);
      // already in the app (the syllabus)? then this is a silent duplicate
      const dup = made.filter(t => before.some(b => b.courseId && b.courseId === t.courseId && b.due === t.due && !b.prepFor));
      const warned = /fall on days that already have/.test(said || "");
      if (warned) S.metric(WF, "dupWarned", 1);
      if (dup.length >= 3 && !warned) S.finding(WF, "missing", 2, "typing a repeat for work already in the app duplicates it without a word", `"${ph}" made ${made.length} tasks; ${dup.length} land on the same course and day as tasks already there (e.g. ${(before.find(b => b.due === dup[0].due && b.courseId === dup[0].courseId) || {}).title} and "${dup[0].title}" on ${dup[0].due}).`);
      // the real items now point at the series (so the core can tick them), the rest are just the student's own
      let mapped = 0;
      real.forEach(it => { const s = S.sts.find(x => x.key === it.key); const t = made.find(m => m.due === S.iso(it.d)); if (s && t && !s.appId) { s.appId = t.id; s.inApp = "repeat"; mapped++; } });
      st.series.push({ph, ids: made.map(t => t.id), extra, dup: dup.length, last: trueDays[trueDays.length - 1] || "", inBreak});
      if (dup.length >= 3) {
        // he deletes the whole duplicate series: delete the first, "This One and All After"
        await S.act("delete-task", made[0].id); await S.sleep(300);
        const all = await S.page.locator("#delAll").count();
        if (all) { await S.page.click("#delAll"); await S.sleep(300); const left = (await S.tasks()).filter(t => made.some(m => m.id === t.id)).length; S.journal(WF, `Deleted the duplicate series: ${left} left.`); if (left) S.finding(WF, "bug", 2, "deleting a series left copies", `${left} of ${made.length}`); real.forEach(it => { const s = S.sts.find(x => x.key === it.key); if (s && s.inApp === "repeat" && made.some(m => m.id === s.appId)) { s.appId = null; s.inApp = null; } }); st.series.pop(); }
        else S.finding(WF, "ux", 2, "deleting a repeating task doesn't offer the rest of the series", "no #delAll");
        await S.clear("delete series");
      }
    }
  },
  async day(S){
    const st = S.store(WF); if (!st.series) return;
    const tasks = await S.tasks();
    for (const sr of st.series) {
      // the break week's copy: deleted, just this one
      for (const d of (sr.inBreak || []).filter(x => x >= S.iso() && !sr["del" + x])) {
        const t = tasks.find(x => sr.ids.includes(x.id) && x.due === d); sr["del" + d] = 1; if (!t) continue;
        await S.act("delete-task", t.id); await S.sleep(250);
        if (await S.page.locator("#delOne").count()) { await S.page.click("#delOne"); await S.sleep(250); S.metric(WF, "skippedOne", 1); }
        await S.clear("skip one");
        const n = (await S.tasks()).filter(x => sr.ids.includes(x.id)).length;
        S.journal(WF, `Deleted the ${d} copy of "${t.title}" (break week); ${n} left in the series.`);
      }
      // one occurrence moved a day later (the instructor moved it), once
      if (!sr.moved && S.d >= 20) {
        sr.moved = true;
        const t = tasks.find(x => sr.ids.includes(x.id) && x.due > S.iso(S.d + 2) && x.status !== "done");
        if (t) {
          const others0 = tasks.filter(x => sr.ids.includes(x.id) && x.id !== t.id).map(x => x.due).join();
          await S.act("edit-task", t.id, {edit: "1"}); await S.sleep(300);
          const nd = U.T.addDaysIso(t.due, 1);
          await S.page.fill("dialog[open] input[name=due]", nd).catch(() => {}); await S.page.click("dialog[open] [data-submit]").catch(() => {}); await S.sleep(300);
          const ds = await S.dialogs(); if (ds.length) { S.journal(WF, "Editing one copy asked: " + ds.map(x => x.head + ": " + x.text.slice(0, 120)).join(" | ")); const one = S.page.locator('dialog[open] button:has-text("Just This One"), dialog[open] button:has-text("This One")').first(); if (await one.count()) await one.click(); await S.sleep(250); }
          await S.clear("edit one");
          const now = await S.tasks(), me = now.find(x => x.id === t.id), others = now.filter(x => sr.ids.includes(x.id) && x.id !== t.id).map(x => x.due).join();
          if (!me || me.due !== nd) S.finding(WF, "bug", 2, "moving one copy of a repeat didn't stick", `${t.title} ${t.due} -> ${me && me.due}`);
          if (others !== others0) S.finding(WF, "bug", 2, "moving one copy of a repeat moved the others", t.title);
          const s = S.stOf(t.id); if (s) { s.due += 1; }
          S.metric(WF, "movedOne", 1);
        }
      }
      // the course's real last one is done: end the series (delete the copies after it)
      if (sr.last && S.iso() > sr.last && !sr.ended) {
        sr.ended = true;
        const rest = tasks.filter(x => sr.ids.includes(x.id) && x.due > sr.last && x.status !== "done").sort((a, b) => a.due < b.due ? -1 : 1);
        if (rest.length) {
          await S.act("delete-task", rest[0].id); await S.sleep(250);
          if (await S.page.locator("#delAll").count()) await S.page.click("#delAll"); await S.sleep(250); await S.clear("end series");
          const n = (await S.tasks()).filter(x => rest.some(r => r.id === x.id)).length;
          S.journal(WF, `Ended "${sr.ph}" after its last real week: removed ${rest.length - n} leftover copies.`);
          S.metric(WF, "leftoverCopiesRemoved", rest.length - n);
        }
      }
    }
  },
};
