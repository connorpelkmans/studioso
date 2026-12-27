// Reading pace (README "Reading pace"): readings with pages, typed the way students type them, the real time they took logged,
// and the course's Reading Pace learning from it so Today's Plan sizes later readings at the student's own pace.
// Student params (wfp["reading-pace"]): pagesPerHour (else from the term's readings: pages / effort), extra (supplementary readings
// to quick-add, default 8), setPaceWeek (the week a careful student gives up waiting and types their pace, default 5).
"use strict";
const U = require("./A-lib/util");
const ID = "reading-pace";

const isReading = s => s.it.type === "Reading";
const titlePages = t => { const s = String(t || ""); let m = s.match(/\b(?:pp?|pages?)\.?\s*(\d{1,4})\s*(?:-|–|to)\s*(\d{1,4})\b/i); if (m && +m[2] > +m[1]) return +m[2] - +m[1] + 1; m = s.match(/\b(\d{1,3})\s*(?:pages?|pgs?)\b/i); return m ? +m[1] : 0; };

// supplementary readings the student types into the add bar (expected pages, the words a student uses)
function phrases(nick){
  return [
    {p: `read pp. 112-160 ${nick} DAY`, pages: 49},
    {p: `${nick} supplement 30pg DAY`, pages: 30},
    {p: `pages 12 to 40 ${nick} DAY`, pages: 29},
    {p: `${nick} reading 45 pages DAY`, pages: 45},
    {p: `read ch 4 ${nick} 25 pages DAY`, pages: 25},
    {p: `${nick} pp 201-233 DAY`, pages: 33},
    {p: `${nick} article, 18 pages, DAY`, pages: 18},
    {p: `read pgs 55-80 for ${nick} DAY`, pages: 26},
  ];
}

function truePace(S){
  const w = S.wfp(ID);
  if (w.pagesPerHour) return 60 / w.pagesPerHour;
  const rs = S.sts.filter(s => isReading(s) && s.it.pages > 0);
  if (!rs.length) return 4;
  return rs.reduce((a, s) => a + s.it.E * 60 / s.it.pages, 0) / rs.length;
}
// minutes this reading really took (the student's pace, with day-to-day noise)
const minutesFor = (S, pages) => Math.round(pages * truePace(S) * (0.88 + S.R() * 0.24));

async function logTimeInForm(S, id, min){
  if (!(await U.openTask(S, id, true))) { S.fail(ID, "open task form " + id, "no dialog"); return false; }
  const has = await S.page.locator('dialog[open] [data-act="acc-log-custom"]').count();
  if (!has) { S.finding(ID, "ux", 2, "a task's form has no Log Time", "the Log Time row (92-accuracy.js logHtml) is missing from the task form", id); await U.closeDlg(S); return false; }
  await S.click('dialog[open] [data-act="acc-log-custom"]', ID, "Log Time > Custom");
  await S.page.fill("#accLogIn", `${Math.floor(min / 60) ? Math.floor(min / 60) + "h " : ""}${min % 60}m`).catch(e => S.fail(ID, "type time", e));
  await S.click('dialog[open] [data-act="acc-log-add"]', ID, "Log Time > Add");
  await U.sleep(250);
  await U.closeDlg(S);
  return true;
}

// the "How long did it take?" chip right after ticking a task off
async function answerChip(S, id, min){
  const c = await S.page.evaluate(() => { const el = document.getElementById("accChip"); return el && !el.hidden ? {kind: el.dataset.kind, text: el.innerText.slice(0, 120)} : null; });
  if (!c || c.kind !== "took") return false;
  await S.click('#accChip [data-act="acc-exact"]', ID, "How long did it take? > Exact Time");
  await S.page.fill("#accExact", `${Math.floor(min / 60)}h ${min % 60}m`).catch(() => {});
  await S.click('#accChip [data-act="acc-exact-save"]', ID, "Exact Time > Save");
  await U.sleep(200);
  return true;
}

async function paceOnCoursePage(S, cid){
  await U.openCourse(S, cid);
  const r = await S.page.evaluate(() => { const i = document.getElementById("cPace"), n = document.getElementById("cPaceNote"); return {has: !!i, v: i ? Number(i.value) : null, note: n ? n.textContent : ""}; });
  return r;
}

module.exports = {
  id: ID,
  init: async S => {
    if (process.env.DBG_HANG) {
      const cdp = await S.page.context().newCDPSession(S.page); await cdp.send("Debugger.enable");
      cdp.on("Debugger.paused", ev => { require("fs").writeFileSync(process.env.DBG_HANG, JSON.stringify(ev.callFrames.slice(0, 25).map(f => [f.functionName, f.location.lineNumber, f.location.columnNumber, f.url.slice(-30)]), null, 0)); });
      let last = Date.now(); const iv = setInterval(() => { if (S.d >= 6 && Date.now() - last > 25000) { cdp.send("Debugger.pause").catch(() => {}); clearInterval(iv); } }, 1000);
      S.page.on("load", () => { last = Date.now(); });
    }
    const st = S.store(ID);
    st.mine = []; st.logged = {}; st.checks = []; st.set = {}; st.k = 0; st.chip = 0; st.form = 0; st.phraseFail = 0; st.phraseOk = 0;
    st.pace = truePace(S);
    S.journal(ID, `I read about ${Math.round(60 / st.pace)} pages an hour (${st.pace.toFixed(1)} min a page). Let's see if the app figures that out.`);
  },
  async day(S){
    const st = S.store(ID), w = S.wfp(ID);
    if (!st.mine || process.env.RP_OFF) return;
    const readingCourses = [...new Set(S.sts.filter(isReading).map(s => s.it.cid || S.courseId(s.it.course)))];
    const cids = readingCourses.length ? readingCourses : S.p.courses.map(c => c.id);

    // 1. A supplementary reading each week (Sunday or Thursday evenings), typed the way students type pages
    const extra = w.extra == null ? 8 : w.extra;
    if (st.k < extra && (S.dow() === 4 || S.dow() === 7) && !st.mine.some(m => m.addedDay > S.d - 3)) {
      const cid = cids[st.k % cids.length], nick = U.nickOf(S, cid) || (S.p.courses.find(c => c.id === cid) || {}).code;
      const ph = phrases(nick)[st.k % 8], due = S.d + 3 + Math.floor(S.R() * 3);
      const phrase = ph.p.replace("DAY", U.duePhrase(S, due));
      st.k++;
      await U.tab(S, "board");
      const made = await S.quickAdd(phrase, ID);
      if (!made.length) { S.finding(ID, "bug", 2, "a reading typed with its pages made no task", phrase); st.phraseFail++; }
      else {
        const t = made[0], bad = [];
        if (Number(t.pages) !== ph.pages) bad.push(`pages ${t.pages} (want ${ph.pages})`);
        if (t.type !== "Reading") bad.push(`type ${t.type}`);
        if (t.courseId !== cid) bad.push(`course ${t.courseId || "none"} (want ${cid})`);
        if (t.due !== S.iso(due)) bad.push(`due ${t.due} (want ${S.iso(due)})`);
        if (/^read$/i.test(t.title.trim()) || t.title.trim().toLowerCase() === String(nick).toLowerCase()) bad.push(`title is just "${t.title}"`);
        // "Read pp. 112–160" is the app naming a bare "read" by its pages, on purpose
        if (!/^(read|reading|study|review|skim) pp\. \d+\D\d+$/i.test(t.title.trim()) && /\b(pp?|pgs?|pages?)\b|\d+\s*pg/i.test(t.title)) bad.push(`title kept the page words: "${t.title}"`);
        if (bad.length) { st.phraseFail++; S.finding(ID, "bug", bad.some(b => /pages|course/.test(b)) ? 2 : 1, "quick add misread a reading typed with pages", `"${phrase}" -> "${t.title}": ${bad.join("; ")}`, phrase); }
        else st.phraseOk++;
        const est = await S.page.evaluate(id => { try { return window.__sbPlan().est(id); } catch (e) { return null; } }, t.id);
        st.mine.push({id: t.id, pages: Number(t.pages) || ph.pages, cid, due, doneDay: due - (S.R() < 0.7 ? 1 : 0), addedDay: S.d, est: est && est.hours});
        S.journal(ID, `Added "${t.title}" (${t.pages || "?"} pages) from "${phrase}"; the app plans ${est ? est.hours + "h" : "?"} for it.`);
      }
    }

    // 2. Readings without pages in the app: a careful student adds them in Advanced Settings (once, when it shows up this week)
    if (S.p.prof.careful >= 0.85) {
      const tasks = await S.tasks();
      for (const s of S.sts.filter(x => isReading(x) && x.appId && x.it.pages > 0 && !x.pagesAdded && x.due - S.d <= 14 && x.due >= S.d - 3)) {
        const t = tasks.find(x => x.id === s.appId); if (!t || Number(t.pages) >= 1) { s.pagesAdded = true; continue; }
        const inTitle = titlePages(t.title);
        if (inTitle) {
          // the title says "pp. 135-165": the estimate reads it, so the student assumes the app knows the pages
          const v = await S.page.evaluate(id => { try { return window.__sbPlan().est(id); } catch (e) { return null; } }, t.id);
          S.finding(ID, "integration", 2, "a reading's page range in its title sizes the estimate but is never stored as pages, so the pace can't learn from it",
            `"${t.title}" (from the syllabus) is planned as "${v && v.basis}" but t.pages is empty: no "N pages · about…" label, the course page's Reading Pace field stays hidden until some reading has pages, and its logged time never becomes a pace sample (92-accuracy.js pageSample needs t.pages).`, t.title);
          S.metric(ID, "readingsPagesOnlyInTitle", 1);
          // WORKAROUND (see findings A.md #1): ticking off a reading whose pages are only in its title freezes the app (readPace ->
          // paceFor -> memo -> paceSamples -> priorEstimate -> readPace, unbounded). So the student types the pages into the Pages field first.
        }
        if (!(await U.openTask(S, t.id, true))) continue;
        await S.page.evaluate(() => { const d = document.querySelector("dialog[open] #tfAdv"); if (d && !d.open) d.querySelector("summary").click(); });
        await U.sleep(200);
        const ok = await S.page.locator('dialog[open] input[name="pages"]').isVisible().catch(() => false);
        if (!ok) { S.finding(ID, "ux", 2, "a reading's form has no visible Pages field", "Advanced Settings did not show input[name=pages]", t.title); await U.closeDlg(S); s.pagesAdded = true; continue; }
        await S.page.fill('dialog[open] input[name="pages"]', String(s.it.pages));
        await S.click("dialog[open] [data-submit]", ID, "Save the task"); await U.sleep(300); await S.clear("after pages");
        const after = (await S.tasks()).find(x => x.id === t.id);
        if (!after || Number(after.pages) !== s.it.pages) S.finding(ID, "bug", 2, "the Pages field didn't save", `${t.title}: ${after && after.pages}`);
        else { S.metric(ID, "pagesAddedByHand", 1); s.pagesAdded = true; }
      }
    }

    // 3. Readings finished: log the real time (the chip after ticking, else the form's Log Time)
    // the syllabus readings the core ticked off since the last open
    for (const s of S.sts.filter(x => isReading(x) && x.appId && x.markedDone && !st.logged[x.appId])) {
      st.logged[s.appId] = true;
      const pages = s.it.pages || titlePages(s.it.title) || 20, min = minutesFor(S, pages);
      if (await logTimeInForm(S, s.appId, min)) { st.form++; S.metric(ID, "minutesLogged", min); }
    }
    // the student's own readings: tick, answer the chip, else log in the form
    for (const m of st.mine.filter(x => !x.done && x.doneDay <= S.d)) {
      m.done = true;
      const min = minutesFor(S, m.pages);
      await S.act("toggle", m.id); await U.sleep(450);
      const both = await S.page.evaluate(() => { const a = document.getElementById("accChip"), b = document.getElementById("timeAsk"); return !!(a && !a.hidden && b && !b.hidden); });
      if (both) { S.metric(ID, "twoTimePromptsAtOnce", 1); S.finding(ID, "ux", 2, "ticking a reading off shows two different \"how long did it take?\" prompts on top of each other",
        "#timeAsk (01-next-up.js:343 askTimeTaken, from 01-events.js:22, z-index 62, bottom 84px) and #accChip (92-accuracy.js:507 maybeAskTook, z-index 49, bottom 92px) both open after the tick; the first covers the second's Exact Time > Save, and they store the answer differently (a workLog entry vs actualMin/feel).", "two prompts"); }
      if (await answerChip(S, m.id, min)) { st.chip++; S.metric(ID, "minutesLogged", min); }
      else if (await logTimeInForm(S, m.id, min)) { st.form++; S.metric(ID, "minutesLogged", min); }
      await S.clear("after reading");
      const t = await S.app((A, id) => { const x = A.state.tasks[id]; return x ? {focusMin: Math.max(Number(x.focusMin) || 0, Number(x.actualMin) || 0)} : null; }, m.id);
      if (t && !(t.focusMin >= min - 1)) S.finding(ID, "bug", 2, "logged reading time didn't stick on the task", `${m.id}: focusMin ${t.focusMin} after logging ${min}m`);
    }

    // 4. Once a week (Monday evening, or the first open of a week): is the pace learning, and does the plan follow it?
    const wk = Math.floor(S.d / 7);
    if (wk >= 1 && st.lastWk !== wk) {
      st.lastWk = wk;
      const tasks = await S.tasks();
      for (const cid of cids) {
        const r = await paceOnCoursePage(S, cid);
        // the next open reading in this course: what the plan gives it vs. what it will really take
        const next = tasks.filter(t => t.courseId === cid && t.type === "Reading" && t.status !== "done" && t.due >= S.iso()).sort((a, b) => a.due.localeCompare(b.due))[0];
        let est = null, want = null;
        if (next) {
          const e = await S.page.evaluate(id => { try { return window.__sbPlan().est(id); } catch (x) { return null; } }, next.id);
          const pages = Number(next.pages) || titlePages(next.title);
          if (e && pages) { est = Math.round(e.hours * 60); want = Math.round(pages * st.pace); }
        }
        const rec = {wk, cid, field: r.has, pace: r.v, note: r.note.slice(0, 80), next: next ? next.title : "", estMin: est, trueMin: want, err: est && want ? Math.round((est / want - 1) * 100) : null};
        st.checks.push(rec); S.metric(ID, "weekly", rec, "push");
        if (!r.has && wk >= 2 && S.sts.some(s => isReading(s) && (s.it.cid || S.courseId(s.it.course)) === cid)) S.finding(ID, "missing", 2, "the course page has no Reading Pace field even though the course is all readings",
          `coursePaceHtml (01-courses.js:673) only shows it once a task in the course has t.pages; this course's readings carry their pages in the title (pp. x-y), so there's nowhere to see or set the pace.`, cid);
        // a careful student who sees the pace stuck at 3 types their own (once per course)
        const setWk = w.setPaceWeek || 5;
        if (wk >= setWk && !st.set[cid] && S.p.prof.careful >= 0.8 && r.has && Math.abs(r.v - st.pace) / st.pace > 0.2) {
          st.set[cid] = S.d;
          await S.page.fill("#cPace", String(Math.round(st.pace * 10) / 10)); await S.page.press("#cPace", "Tab"); await U.sleep(300);
          const toast = await S.toast();
          S.journal(ID, `The pace for ${U.nickOf(S, cid)} still said ${r.v} min a page after ${wk} weeks, so I typed my own: ${Math.round(st.pace * 10) / 10}. (${toast})`);
          S.metric(ID, "paceSetByHand", 1);
        } else if (wk >= setWk && !st.set[cid] && !r.has) {
          st.set[cid] = -1;
          S.journal(ID, `I wanted to tell the app I read ${Math.round(60 / st.pace)} pages an hour for ${U.nickOf(S, cid)}, but the course page has no Reading Pace box.`);
        }
      }
      await U.tab(S, "board");
    }
  },
  summary(S){
    const st = S.store(ID); if (!st.checks) return {};
    const last = {}; st.checks.forEach(c => { last[c.cid] = c; });
    const errs = st.checks.filter(c => c.err != null);
    return {truePaceMinPerPage: Math.round(st.pace * 100) / 100, phrasesOk: st.phraseOk, phrasesWrong: st.phraseFail, loggedViaChip: st.chip, loggedViaForm: st.form,
      finalPaceByCourse: Object.fromEntries(Object.values(last).map(c => [c.cid, c.field ? c.pace + (c.note ? " (" + c.note.replace(/\.$/, "") + ")" : "") : "no Reading Pace field"])),
      planErrFirstHalf: errs.filter(c => c.wk < 7).map(c => c.err), planErrSecondHalf: errs.filter(c => c.wk >= 7).map(c => c.err)};
  },
};
