// Grades: a student enters each mark when it's returned (S.sts score/returnDay; missed work is a 0), sets category weights in
// Grade Settings, a Target Grade, checks What Do I Need? before finals, looks at the forecast and trend, tries Fix This Grade, and
// (Oliver) models a curved course with a course letter scale. Each week the app's current grade is compared with the truth.
// wfp.grades: {enter: chance a returned mark is entered (default 0.8), need: check What Do I Need? before finals, target: set a target
// on courses with none, forecast: look at forecast/trend, curve: course code of a curved course}
"use strict";
const U = require("./E-lib/util");
const WF = "grades";

const fmtMark = (pct, R, key) => {
  // how the mark comes back: points out of 20/50/100, or a percent, or a letter (rare)
  const outOf = /exam|midterm|final|test/i.test(key.title) ? 100 : /quiz/i.test(key.title) ? 20 : /homework|problem set|owl|chapter|questions/i.test(key.title) ? 50 : 100;
  const got = Math.round(pct * outOf / 100 * 2) / 2;
  const style = R();
  if (style < 0.55) return {text: `${got}/${outOf}`, pct: got / outOf * 100};
  const p = Math.round(pct);
  return {text: style < 0.85 ? `${p}%` : `${p}`, pct: p};
};

module.exports = {
  id: WF,
  seed(seed, S){
    // The day-0 seed gives cats-mode courses category weights keyed by the app's task type, but two syllabus categories on the
    // same type (Midterm + Final, both exams) collapse into one there and the second is silently dropped by catsOf(). This
    // student enters their categories themselves in Grade Settings on day 0 (init), so the seeded ones are taken off here.
    const st = S.store(WF); st.cats = {};
    seed.courses.forEach(c => {
      const pc = S.p.courses.find(x => x.id === c.id); if (!pc || pc.mode !== "cats") return;
      st.cats[c.id] = U.catsFor(pc);
      if (c.grading) { delete c.grading.cats; if (!Object.keys(c.grading).length) delete c.grading; }
    });
  },
  async init(S){
    const st = S.store(WF), P = S.wfp(WF);
    st.entered = {}; st.pct = {}; st.weekly = []; st.needs = []; st.skipped = {noTask: 0, notEntered: 0}; st.fails = 0;
    // 1. Category weights through Grade Settings
    for (const [cid, cc] of Object.entries(st.cats || {})) {
      if (cc.clash.length) S.finding(WF, "missing", 2, "Category weights are keyed by task type: two syllabus categories of the same type can't both be entered",
        `${S.p.name}'s ${S.p.courses.find(c => c.id === cid).code} outline has ${cc.clash.map(x => x.names.join(" + ") + " (both " + x.cat + ")").join("; ")}. Grade Settings has one row per type and refuses a type twice, so they had to be merged into one row; every item of that type then shares the merged weight equally.`);
      try {
        await S.act("g-course-set", cid); await S.sleep(400);
        for (let i = 0; i < cc.rows.length; i++) { await S.page.click("dialog[open] #grCatAdd"); await S.sleep(80); }
        const rows = S.page.locator("dialog[open] .gr-cat-row");
        for (let i = 0; i < cc.rows.length; i++) {
          await rows.nth(i).locator('select[name="kc"]').selectOption(cc.rows[i].cat);
          await rows.nth(i).locator('input[name="kw"]').fill(String(cc.rows[i].w));
        }
        const sum = await S.page.locator("dialog[open] #grCatSum").innerText().catch(() => "");
        await S.page.click("dialog[open] [data-submit]"); await S.sleep(350);
        const saved = await S.app((A, cid) => (A.state.courses[cid].grading || {}).cats || null, cid);
        if (!saved || saved.length !== cc.rows.length) S.finding(WF, "bug", 2, "Category weights typed in Grade Settings weren't saved", `${cid}: typed ${JSON.stringify(cc.rows.map(r => [r.cat, r.w]))}, saved ${JSON.stringify(saved)} (${sum})`);
        else S.journal(WF, `Typed my ${S.p.courses.find(c => c.id === cid).code} categories into Grade Settings: ${cc.rows.map(r => r.cat + " " + r.w + "%").join(", ")}.`);
      } catch (e) { S.fail(WF, "categories " + cid, e); }
      await S.clear("grade settings");
    }
    // 2. A target on courses that don't have one (Oliver sets targets on every course)
    if (P.target) {
      for (const c of S.p.courses.filter(c => !c.goal)) {
        const cid = c.id;
        try {
          await S.act("g-course-set", cid); await S.sleep(350);
          await S.page.fill('dialog[open] input[name="goal"]', "90");
          await S.page.click("dialog[open] [data-submit]"); await S.sleep(300);
          const g = await S.app((A, cid) => (A.state.courses[cid].grading || {}).goal, cid);
          if (g !== 90) S.finding(WF, "bug", 2, "Target Grade typed in Grade Settings wasn't saved", `${c.code}: ${g}`);
        } catch (e) { S.fail(WF, "target " + cid, e); }
        await S.clear("target");
      }
    }
    // 3. A curved course: the professor curves the final grade (letters 4 points lower). The app has no curve; the closest is a
    // letter scale of the course's own in Grade Settings (unticking "Use This Scale for All My Courses")
    if (P.curve) {
      const c = S.p.courses.find(x => x.code === P.curve);
      if (c) {
        st.curve = {cid: c.id, by: 4};
        try {
          await S.act("g-course-set", c.id); await S.sleep(350);
          const rows = await S.page.locator("dialog[open] #gsRows input").evaluateAll(els => els.map(e => ({name: e.name, v: e.value})));
          const pcts = S.page.locator('dialog[open] #gsRows input[name="sp"]');
          const n = await pcts.count();
          for (let i = 0; i < n; i++) { const v = Number(await pcts.nth(i).inputValue()); if (v > 0) await pcts.nth(i).fill(String(Math.max(0, v - 4))); }
          const all = S.page.locator('dialog[open] input[name="all"]'); if (await all.isChecked().catch(() => false)) await all.uncheck();
          await S.page.click("dialog[open] [data-submit]"); await S.sleep(300);
          const sc = await S.app((A, cid) => (A.state.courses[cid].grading || {}).scale, c.id);
          st.curve.scale = sc; st.curve.before = rows.length;
          S.journal(WF, `${c.code} is curved: the professor moves every letter down 4 points. Studyboard has no curve setting, so I lowered that course's letter scale by hand.`);
          S.finding(WF, "missing", 1, "No way to say a course is curved",
            "A curved course (the professor lowers the letter cut-offs, or adds points to everyone at the end) can only be approximated: lower the course's own Letter Scale by hand in Grade Settings, or type the curve as Bonus Earned. Neither is named as a curve, the Target Grade and What Do I Need? stay in raw percent, and the GPA tiles use the hand-made scale without saying so.");
        } catch (e) { S.fail(WF, "curve", e); }
        await S.clear("curve");
      }
    }
  },
  async day(S){
    const st = S.store(WF), P = S.wfp(WF), pEnter = P.enter == null ? 0.8 : P.enter;
    // 1. Marks returned since the last open
    const due = S.sts.filter(s => s.returnDay != null && s.returnDay <= S.d && !st.entered[s.key] && Number(s.it.wt) > 0 && !(st.skip || {})[s.key]);
    let n = 0;
    for (const s of due) {
      if (n >= 8) break;   // a long gap: the rest wait for the next open
      st.skip = st.skip || {};
      if (S.R() > pEnter) { st.skip[s.key] = 1; st.skipped.notEntered++; continue; }
      if (s.missed && S.R() > (S.p.prof.careful || 0.5)) { st.skip[s.key] = 1; st.skipped.notEntered++; S.metric(WF, "missedLeftBlank", 1); continue; }
      const t = s.appId ? (await S.tasks()).find(x => x.id === s.appId) : null;
      if (!t) { st.skip[s.key] = 1; st.skipped.noTask++; continue; }
      n++;
      const mk = s.missed ? {text: "0", pct: 0} : fmtMark(s.score, S.R, s.it);
      try {
        await S.act("g-mark", t.id); await S.sleep(300);
        if (!(await S.page.locator("dialog[open] #gmIn").count())) { S.fail(WF, "mark sheet", "no #gmIn"); await S.clear("mark"); continue; }
        await S.page.fill("dialog[open] #gmIn", mk.text);
        const askW = await S.page.locator("dialog[open] #gmW").count();
        const sheetText = (await S.page.locator("dialog[open] .sheet-body p").first().innerText().catch(() => "")).replace(/\s+/g, " ");
        if (askW) { await S.page.fill("dialog[open] #gmW", String(s.it.wt)); S.metric(WF, "weightTypedInMarkSheet", 1); }
        else if (/won't count toward the course grade/.test(sheetText)) {
          S.finding(WF, "integration", 2, "A graded item's mark is saved but not counted: its task type isn't one of the course's categories",
            `"${t.title}" (${t.type}) in a course with category weights: the mark sheet says "${sheetText.slice(0, 160)}". Truth: it belongs to the ${s.it.cat} category (${s.it.wt}% of the course). Category weights only reach tasks whose type matches a category row, so a task quick-added or imported with another type silently drops out of the grade.`);
          S.metric(WF, "markNotCounted", 1);
        }
        await S.page.click("dialog[open] [data-submit]"); await S.sleep(350);
        if (await S.page.locator("dialog[open] [data-submit]").count() && /over 100/.test(await S.toast())) { await S.page.click("dialog[open] [data-submit]"); await S.sleep(300); }
      } catch (e) { S.fail(WF, "enter mark " + s.it.title, e); st.fails++; }
      const pops = await S.clear("after mark");
      if (pops.length) S.metric(WF, "popupsAfterMark", pops.length);
      const saved = await S.app((A, id) => { const t = A.state.tasks[id]; return t && t.mark ? {got: t.mark.got, outOf: t.mark.outOf} : null; }, t.id);
      if (!saved) { S.finding(WF, "bug", 2, "A mark typed in Add Your Mark wasn't saved", `${t.title}: typed "${mk.text}"`); continue; }
      st.entered[s.key] = S.d; st.pct[s.key] = mk.pct; s.entered = true;
      S.metric(WF, "marksEntered", 1);
      S.metric(WF, "enterLagDays", S.d - s.returnDay, "push");
    }
    if (n) S.journal(WF, `Entered ${n} mark${n === 1 ? "" : "s"} tonight.`);

    // 2. Once a week (or the day marks came in, for Oliver): the app's grade against the truth
    const weekly = S.d % 7 === 6 || (P.enter === 1 && n > 0) || S.d === S.DAYS - 1;
    if (weekly) await compare(S, st);

    // 3. What Do I Need? before each final (within 10 days)
    if (P.need) {
      const finals = S.sts.filter(s => s.it.exam && /final|semester exam/i.test(s.it.title) && s.due - S.d <= 10 && s.due - S.d >= 1 && !(st.needDone || {})[s.it.course]);
      for (const f of finals) { st.needDone = st.needDone || {}; st.needDone[f.it.course] = 1; await whatDoINeed(S, st, f); }
    }
    // 4. Forecast and trend, mid-term and near the end (Oliver; anyone with forecast:true)
    if (P.forecast && (S.d === 45 || S.d === 90) && !(st.fc || {})[S.d]) { st.fc = st.fc || {}; st.fc[S.d] = 1; await forecastLook(S, st); }
  },
  async end(S){
    const st = S.store(WF);
    await compare(S, st, true);
    // the curve: the letter the app shows vs the letter the curved course gives
    if (st.curve) {
      const a = await U.appCourse(S, st.curve.cid), code = S.p.courses.find(c => c.id === st.curve.cid).code;
      const t = U.truthCourse(S, code, 999);
      S.metric(WF, "curveCourse", {code, appPct: U.r1(a && a.current), appLetter: a && a.letter, truthFinal: U.r1(t.finalPct)}, "set");
    }
  },
  summary(S){
    const st = S.store(WF), lags = ((S.log.metrics[WF] || {}).enterLagDays) || [];
    const diffs = (st.weekly || []).filter(w => w.diffEntered != null);
    const worst = diffs.reduce((m, w) => Math.max(m, Math.abs(w.diffEntered)), 0);
    return {weeklyChecks: (st.weekly || []).length, worstMathDiff: U.r1(worst), avgEnterLag: lags.length ? U.r1(lags.reduce((a, b) => a + b, 0) / lags.length) : null,
      notEntered: (st.skipped || {}).notEntered, noTaskInApp: (st.skipped || {}).noTask, needChecks: (st.needs || []).length, enterFails: st.fails};
  },
};

// The app's current grade per course against (a) the truth for the marks the student entered and (b) everything returned so far
async function compare(S, st, last){
  const rows = [];
  for (const c of S.p.courses) {
    const a = await U.appCourse(S, c.id); if (!a) continue;
    const its = S.sts.filter(s => s.it.course === c.code && Number(s.it.wt) > 0);
    let w = 0, e = 0; its.forEach(s => { if (st.entered[s.key] != null) { w += s.it.wt; e += s.it.wt * st.pct[s.key] / 100; } });
    const tEnt = w > 0 ? e / w * 100 : null, tAll = U.truthCourse(S, c.code, S.d);
    const row = {d: S.d, code: c.code, app: U.r1(a.current), truthEntered: U.r1(tEnt), truthAll: U.r1(tAll.current), appMarked: U.r1(a.wMarked), truthMarked: U.r1(w), projected: U.r1(a.projected), unw: a.unw, wAll: U.r1(a.wAll)};
    row.diffEntered = a.current != null && tEnt != null ? U.r1(a.current - tEnt) : null;
    rows.push(row);
    if (row.diffEntered != null && Math.abs(row.diffEntered) > 1.5) {
      // which items carry a weight different from the truth?
      const off = its.filter(s => s.appId && st.entered[s.key] != null).map(s => ({t: s.it.title, truth: s.it.wt, app: a.weights[s.appId] == null ? "not counted" : a.weights[s.appId]})).filter(x => x.app === "not counted" || Math.abs(x.app - x.truth) > 0.5);
      S.finding(WF, "bug", 2, "The current grade on the Grades page doesn't match the marks entered",
        `${c.code} on day ${S.d}: app ${row.app}% vs ${row.truthEntered}% from the same marks with the syllabus weights (marked weight app ${row.appMarked}% vs ${row.truthMarked}%). Items weighted differently: ${JSON.stringify(off.slice(0, 6))}`);
    }
    if (a.unw && w > 0) S.finding(WF, "integration", 2, "A course with weights in the syllabus is shown as an unweighted average", `${c.code}: ${a.unw} marks averaged equally (no task has a weight)`);
    if (last && a.projected != null && tAll.finalPct != null) S.metric(WF, "projectionError_" + c.code, U.r1(a.projected - tAll.finalPct), "set");
  }
  st.weekly.push(...rows);
  S.metric(WF, "weekly", rows.map(r => `${r.code} d${r.d}: app ${r.app} / entered ${r.truthEntered} / all ${r.truthAll}`).join("; "), "push");
}

// Courses > Grades > a course's dropdown > What Do I Need?, against the same sum with the syllabus weights
async function whatDoINeed(S, st, fin){
  const cid = S.courseId(fin.it.course), a = await U.appCourse(S, cid); if (!a) return;
  await U.goGrades(S, WF);
  const opened = await S.click(`.gp-tog[data-id="${cid}"]`, WF, "Marks and What Do I Need? toggle");
  await S.sleep(250);
  const txt = await S.page.locator(`#gpd-${cid} .gp-calc-out`).innerText().catch(() => "");
  const shown = (/you need\s*([\d.]+)%/i.exec(txt.replace(/\s+/g, " ")) || [])[1];
  // truth: earned so far from entered marks, with the syllabus weights; everything not yet entered is "remaining"
  const its = S.sts.filter(s => s.it.course === fin.it.course && Number(s.it.wt) > 0);
  let earned = 0, rem = 0; its.forEach(s => { if (st.entered[s.key] != null) earned += s.it.wt * st.pct[s.key] / 100; else rem += s.it.wt; });
  const goal = a.goal != null ? a.goal : a.pass;
  const truthNeed = rem > 0 ? (goal - earned) / rem * 100 : null;
  const rec = {d: S.d, code: fin.it.course, goal, shown: shown != null ? Number(shown) : txt.slice(0, 80), appNeed: U.r1(a.need), truthNeed: U.r1(truthNeed), remainingApp: U.r1(a.remaining), remainingTruth: U.r1(rem), opened};
  st.needs.push(rec); S.metric(WF, "whatDoINeed", rec, "push");
  S.journal(WF, `Before the ${fin.it.course} ${fin.it.title}: What Do I Need? says "${txt.replace(/\s+/g, " ").slice(0, 120)}". By my own spreadsheet it's ${U.r1(truthNeed)}% on the remaining ${U.r1(rem)}%.`);
  if (a.need != null && truthNeed != null && Math.abs(a.need - truthNeed) > 3) {
    S.finding(WF, "bug", 2, "What Do I Need? disagrees with the syllabus sum", `${fin.it.course} ${S.iso()}: app ${U.r1(a.need)}% on ${U.r1(a.remaining)}% left vs ${U.r1(truthNeed)}% on ${U.r1(rem)}% left (goal ${goal}). Text: ${txt.replace(/\s+/g, " ").slice(0, 160)}`);
  }
  // Pro: Fix This Grade when the course is under its goal
  if (a.goal != null && a.current != null && a.current < a.goal && S.p.plan === "pro" && !(st.fixed || {})[cid]) {
    st.fixed = st.fixed || {}; st.fixed[cid] = 1;
    await S.act("fix-grade", cid); await S.sleep(500);
    const ds = await S.dialogs();
    const fx = ds.find(x => /Fix This Grade|Your Targets|goal/i.test(x.head + x.text));
    S.metric(WF, "fixThisGrade", {code: fin.it.course, opened: !!fx, text: fx ? fx.text.slice(0, 200) : ds.map(x => x.head).join("|")}, "push");
    if (fx && await S.page.locator("dialog[open] [data-fx-add]").count()) {
      await S.page.click("dialog[open] [data-fx-add]"); await S.sleep(400);
      const n = await S.app((A, cid) => ({fix: !!(A.state.courses[cid] || {}).fix, sessions: Object.values(A.state.tasks).filter(t => t.courseId === cid && t.type === "Study" && /fix|target/i.test((t.notes || "") + (t.title || ""))).length}), cid);
      S.journal(WF, `Fix This Grade for ${fin.it.course}: ${fx.text.slice(0, 140)} … tracking it now (${n.sessions} sessions).`);
      S.metric(WF, "fixTracked", 1);
    }
    await S.clear("fix this grade");
  }
}

async function forecastLook(S, st){
  for (const c of S.p.courses) {
    await S.act("g-open-course", c.id); await S.sleep(450);
    const info = await S.page.evaluate(() => {
      const v = document.querySelector("#view"); if (!v) return null;
      const fc = v.querySelector(".gi-fc"), tr = v.querySelector(".gr-trend, .gt-chart, [class*='trend']");
      return {fc: fc ? fc.innerText.replace(/\s+/g, " ").slice(0, 200) : "", trend: tr ? (tr.getAttribute("aria-label") || tr.innerText || "").replace(/\s+/g, " ").slice(0, 160) : "", fix: !!v.querySelector(".fx-btn,.fx-track")};
    });
    S.metric(WF, "forecast", Object.assign({d: S.d, code: c.code}, info || {}), "push");
  }
  await S.shot("grades-course");
}
