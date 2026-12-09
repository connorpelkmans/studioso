// Metrics and an evidence report for tests/student-sim.e2e.js
const T = require("./truth");
const pct = (a, b) => b ? Math.round(a / b * 1000) / 10 : null;
const avg = a => a.length ? Math.round(a.reduce((s, x) => s + x, 0) / a.length * 100) / 100 : null;
const q = (a, f) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(f * s.length))]; };
const r1 = x => Math.round(x * 10) / 10;
const workRx = /^(Assignment|Other|Reading|Project)$/;
const cls = t => /^(Quiz|Exam)$/.test(t) ? "exam" : t === "Lab" ? "lab" : "work";

function gradeLines(lines){
  const out = {};
  (lines || []).forEach(l => { const m = /^(.+?): current ([\d.]+)%/.exec(l); const code = (l.split(":")[0] || "").trim(); out[code] = m ? Number(m[2]) : null; });
  return out;
}
// the true course grade over the marks the student entered (true weights), and over every returned mark
function truthGrades(lg){
  const by = {};
  (lg.truth || []).forEach(t => {
    if (t.ungraded || t.dropped || !(t.wt > 0)) return;
    const c = by[t.course] || (by[t.course] = {ent: [0, 0], ret: [0, 0], all: [0, 0]});
    if (t.score != null) { c.all[0] += t.wt * t.score; c.all[1] += t.wt; }
    if (t.entered) { c.ent[0] += t.wt * t.score; c.ent[1] += t.wt; }
  });
  const out = {}; Object.entries(by).forEach(([k, v]) => { out[k] = {entered: v.ent[1] ? r1(v.ent[0] / v.ent[1]) : null, enteredW: r1(v.ent[1]), all: v.all[1] ? r1(v.all[0] / v.all[1]) : null}; });
  return out;
}

function metrics(logs, run){
  const M = {run: Object.assign({}, run, {wallMin: r1(run.wallMs / 60000)}), students: {}, totals: {}};
  const all = {opens: 0, days: 0, loadMs: [], sessMs: [], agreeTop1: 0, agreeTop3: 0, agreeN: 0, pN: 0, p1: 0, p3: 0, regret: [], unmapped: 0, items: 0, onTime: 0, late: 0, partial: 0, missed: 0, examsTaken: 0,
    bigN: 0, bigWarned: 0, bigNoTime: 0, bigLead: [], qa: 0, qaDue: 0, qaCourse: 0, qaType: 0, qaTitle: 0, qaPreview: 0, qaFixed: 0, qaCreated: 0,
    plannedOver: 0, plannedUnder: 0, planDays: 0, planned: [], availA: [], thSet: [], churnN: 0, churnChanged: 0, churnPrevOpen: 0, paywalls: 0, pageErrors: 0, consoleErrors: 0, failed: 0,
    gradeDiffs: [], marks: 0, popups: {}, workH: 0, loggedH: 0, neverInApp: 0, announced: 0};
  const disagree = [], qaFails = [], gradeIssues = [], warnLate = [], paywalls = [], failures = [], frictions = {}, tools = {};
  logs.forEach(lg => {
    const S = {name: lg.name, plan: lg.plan, device: lg.device, style: lg.style};
    const opened = lg.days.filter(x => x.open !== false);
    S.opens = opened.length; S.days = lg.days.length; all.opens += opened.length; all.days += lg.days.length;
    opened.forEach(x => { if (x.loadMs) all.loadMs.push(x.loadMs); if (x.ms) all.sessMs.push(x.ms); (x.popups || []).forEach(pp => { const k = pp.head || pp.cls || "?"; all.popups[k] = (all.popups[k] || 0) + 1; }); });
    S.msPerOpen = avg(opened.map(x => x.ms || 0));
    // Do This Next vs the oracle
    const ag = opened.filter(x => x.agree);
    S.agreeTop1 = pct(ag.filter(x => x.agree.top1).length, ag.length); S.agreeTop3 = pct(ag.filter(x => x.agree.top3).length, ag.length);
    all.agreeN += ag.length; all.agreeTop1 += ag.filter(x => x.agree.top1).length; all.agreeTop3 += ag.filter(x => x.agree.top3).length;
    const pr = ag.filter(x => x.agree.best >= 0.15);
    S.pressing = pr.length; S.pressTop1 = pct(pr.filter(x => x.agree.top1).length, pr.length);
    all.pN += pr.length; all.p1 += pr.filter(x => x.agree.top1).length; all.p3 += pr.filter(x => x.agree.top3).length;
    pr.forEach(x => { if (x.agree.pos >= 0) all.regret.push(x.agree.nuScore / Math.max(0.01, x.agree.best)); else all.unmapped++; });
    ag.forEach(x => { if (x.agree.best < 0.15) return; const gap = x.agree.best - x.agree.nuScore; if (!x.agree.top3) disagree.push({student: lg.name, id: lg.id, d: x.d, date: x.date, gap: Math.round(gap * 100) / 100, nu: x.view.nu ? x.view.nu.title : "", nuWhy: x.view.nu ? x.view.nu.why : "", nuKey: x.nuKey, oracle: x.oracle, hour: x.hour}); });
    // deadlines (truth)
    const graded = (lg.truth || []).filter(t => !t.dropped && !t.ungraded);
    const work = graded.filter(t => !/^(Quiz|Exam)$/.test(t.type) && t.submitted != null);
    S.items = work.length; S.onTime = work.filter(t => !t.late && !t.missed && !t.partial).length; S.late = work.filter(t => t.late).length; S.partial = work.filter(t => t.partial).length; S.missed = work.filter(t => t.missed).length;
    S.unsubmittedAtEnd = graded.filter(t => !/^(Quiz|Exam)$/.test(t.type) && t.submitted == null && t.due < lg.days.length).length;
    all.items += S.items; all.onTime += S.onTime; all.late += S.late; all.partial += S.partial; all.missed += S.missed;
    all.examsTaken += graded.filter(t => /^(Quiz|Exam)$/.test(t.type) && t.submitted != null).length;
    const announced = (lg.truth || []).filter(t => t.known !== "syl" && t.due < lg.days.length);
    all.announced += announced.length; all.neverInApp += announced.filter(t => !t.appId).length; S.neverInApp = announced.filter(t => !t.appId).length;
    // warnings for big items, on the days the app was open
    const W = Object.entries(lg.warnings || {}).map(([k, w]) => Object.assign({key: k}, w)).filter(w => w.due < lg.days.length && w.firstSeen != null);
    W.forEach(w => {
      const need = w.type === "Exam" ? 5 : 3, lead = w.firstTime != null ? w.due - w.firstTime : null;
      all.bigN++; if (lead != null) all.bigLead.push(lead);
      if (lead != null && lead >= need) all.bigWarned++; else warnLate.push({student: lg.name, id: lg.id, title: w.title, course: w.course, type: w.type, wt: w.wt, due: T.addDaysIso(lg.start, w.due), firstSeen: w.firstSeen != null ? w.due - w.firstSeen : null, firstTime: lead, firstPrepOffer: w.firstPrepOffer != null ? w.due - w.firstPrepOffer : null});
      if (lead == null) all.bigNoTime++;
    });
    S.bigItems = W.length; S.bigLeadMedian = q(W.filter(w => w.firstTime != null).map(w => w.due - w.firstTime), 0.5);
    // planned minutes vs real free time
    opened.forEach(x => {
      const P = x.view && x.view.plan; if (!P || P.err) return;
      const planned = (P.ranked || []).filter(r => !r.fixed).reduce((s, r) => s + (r.a || 0), 0);
      all.planDays++; all.planned.push(planned); all.availA.push(x.avail); all.thSet.push(P.thSet);
      if (planned > x.avail + 1) all.plannedOver++;
      if (planned < x.avail - 1.5 && (P.ranked || []).some(r => !r.fixed && r.R > 0.5)) all.plannedUnder++;
    });
    // churn
    opened.filter(x => x.churn && x.churn.gapDays === 1).forEach(x => { all.churnN++; if (x.churn.changed) all.churnChanged++; if (x.churn.changed && x.churn.prevStillOpen) all.churnPrevOpen++; });
    // quick add
    (lg.quickAdds || []).forEach(a => {
      if (!a.want) return; all.qa++;
      const got = a.preview && a.preview[0] ? {title: a.preview[0].title, due: a.preview[0].due, course: a.preview[0].course, type: a.preview[0].type} : a.created;
      if (a.preview) all.qaPreview++;
      if (a.fixed && a.fixed.length) all.qaFixed++;
      if (a.created) all.qaCreated++;
      if (!got) { qaFails.push({student: lg.name, typed: a.typed, problem: "nothing created", want: a.want}); return; }
      const dueOk = got.due === a.want.due, courseOk = got.course === a.want.course, typeOk = cls(got.type) === cls(a.want.type) || (cls(a.want.type) === "work" && got.type === "Lab");
      const nick = (a.typed.split(" ")[0] || "").toLowerCase();
      const titleOk = !!got.title && !new RegExp("\\b(due|tomorrow|tmrw|next|today|" + T.WD.slice(1).join("|") + ")\\b", "i").test(got.title) && (!(/\d/.test(a.want.title)) || /\d/.test(got.title) || !/\d/.test(a.typed.replace(/\d+\/\d+|\d+(am|pm)|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec) \d+/gi, "")));
      if (dueOk) all.qaDue++; if (courseOk) all.qaCourse++; if (typeOk) all.qaType++; if (titleOk) all.qaTitle++;
      if (!dueOk || !courseOk || !typeOk || !titleOk) qaFails.push({student: lg.name, date: a.date, typed: a.typed, got, want: a.want, wrong: [!dueOk && "date", !courseOk && "course", !typeOk && "type", !titleOk && "title"].filter(Boolean), fixed: a.fixed});
    });
    // grades: the app's current grade per course vs the truth on the same marks
    const tg = truthGrades(lg), ag2 = gradeLines(lg.finalAppGrades);
    S.grades = {};
    Object.entries(tg).forEach(([code, t]) => {
      const app = ag2[code];
      S.grades[code] = {app, truthEntered: t.entered, truthAll: t.all, enteredW: t.enteredW};
      if (app != null && t.entered != null) { const diff = r1(app - t.entered); all.gradeDiffs.push(Math.abs(diff)); if (Math.abs(diff) >= 1) gradeIssues.push({student: lg.name, id: lg.id, course: code, app, truthEntered: t.entered, truthAll: t.all, diff}); }
      else if (t.entered != null && app == null) gradeIssues.push({student: lg.name, id: lg.id, course: code, app: null, truthEntered: t.entered, note: "the app shows no current grade"});
    });
    all.marks += (lg.marksEntered || []).length;
    // paywalls
    // the same Pro sheet is logged by the tool that opened it and again when it's closed (auto): count it once
    const pws = (lg.paywalls || []).filter(pw => !pw.auto || !(lg.paywalls || []).some(o => !o.auto && o.d === pw.d && o.reason === pw.reason));
    pws.forEach(pw => { paywalls.push(Object.assign({student: lg.name, id: lg.id, plan: lg.plan}, pw)); });
    all.paywalls += pws.length; lg.paywallsN = pws.length;
    // errors and failed actions
    const pe = (lg.errors || []).filter(e => e.kind === "pageerror"), ce = (lg.errors || []).filter(e => e.kind === "console");
    all.pageErrors += pe.length; all.consoleErrors += ce.length; S.pageErrors = pe.length; S.consoleErrors = ce.length; S.harnessErrors = (lg.errors || []).filter(e => e.kind === "harness").length;
    (lg.actionsFailed || []).forEach(f => failures.push(Object.assign({student: lg.name}, f)));
    all.failed += (lg.actionsFailed || []).length;
    (lg.friction || []).forEach(f => { const k = f.what; (frictions[k] = frictions[k] || []).push({student: lg.name, date: f.date, detail: f.detail}); });
    (lg.tools || []).forEach(t => { (tools[t.tool] = tools[t.tool] || []).push(Object.assign({student: lg.name, plan: lg.plan}, t)); });
    lg.days.forEach(x => { all.workH += x.workedH || 0; all.loggedH += x.loggedH || 0; });
    S.workH = r1(lg.days.reduce((s, x) => s + (x.workedH || 0), 0)); S.loggedH = r1(lg.days.reduce((s, x) => s + (x.loggedH || 0), 0));
    S.paywalls = lg.paywallsN; S.wallMin = r1((lg.wallMs || 0) / 60000);
    M.students[lg.id] = S;
  });
  M.totals = {
    opens: all.opens, days: all.days, openRate: pct(all.opens, all.days), loadMsP50: q(all.loadMs, 0.5), loadMsP95: q(all.loadMs, 0.95), sessionMsP50: q(all.sessMs, 0.5), sessionMsP95: q(all.sessMs, 0.95),
    dtn: {n: all.agreeN, top1: pct(all.agreeTop1, all.agreeN), top3: pct(all.agreeTop3, all.agreeN), pressing: {n: all.pN, top1: pct(all.p1, all.pN), top3: pct(all.p3, all.pN), pickNotInOracle: all.unmapped, scoreRatioMedian: q(all.regret, 0.5), scoreRatioP25: q(all.regret, 0.25)}},
    deadlines: {items: all.items, onTime: all.onTime, late: all.late, partial: all.partial, missed: all.missed, onTimePct: pct(all.onTime, all.items), examsTaken: all.examsTaken},
    announced: {n: all.announced, neverInApp: all.neverInApp},
    bigItems: {n: all.bigN, warnedInTime: all.bigWarned, warnedPct: pct(all.bigWarned, all.bigN), neverGivenTime: all.bigNoTime, leadDaysP25: q(all.bigLead, 0.25), leadDaysMedian: q(all.bigLead, 0.5)},
    plan: {days: all.planDays, plannedAvg: avg(all.planned), availAvg: avg(all.availA), timeTodayAvg: avg(all.thSet), plannedOverAvail1h: pct(all.plannedOver, all.planDays), plannedUnderAvail15h: pct(all.plannedUnder, all.planDays)},
    churn: {pairs: all.churnN, topChanged: pct(all.churnChanged, all.churnN), changedWhilePrevOpen: pct(all.churnPrevOpen, all.churnN)},
    quickAdd: {n: all.qa, created: all.qaCreated, preview: all.qaPreview, fixedByStudent: all.qaFixed, dueOk: pct(all.qaDue, all.qa), courseOk: pct(all.qaCourse, all.qa), typeOk: pct(all.qaType, all.qa), titleOk: pct(all.qaTitle, all.qa)},
    grades: {marksEntered: all.marks, coursesCompared: all.gradeDiffs.length, within0_5: all.gradeDiffs.filter(x => x < 0.5).length, maxAbsDiff: all.gradeDiffs.length ? Math.max(...all.gradeDiffs) : null},
    paywalls: all.paywalls, pageErrors: all.pageErrors, consoleErrors: all.consoleErrors, failedActions: all.failed, popupsOnOpen: all.popups,
    workH: r1(all.workH), loggedH: r1(all.loggedH), loggedPct: pct(all.loggedH, all.workH)};
  // Pro pacing: what free students met, against the targets from the evidence (see docs/pro-pacing.md):
  // reach most free students (>= 85% see a Pro suggestion or paywall), about 2 views before a decision, never more than 1 proactive
  // suggestion a day or 3 in a week, and back off after Not Now
  {
    const free = logs.filter(lg => lg.plan === "free"), P = {students: free.length, reach: 0, upsellReach: 0, paywallReach: 0, views: 0, weeks: 0, maxDay: 0, max7: 0, urgentViews: 0, notNow: 0, opened: 0, firstDay: [], aiSetup: 0, sheetViews: 0, perStudent: {}, byFeature: {}, tried: {}};
    free.forEach(lg => {
      const seen = (lg.proSeen || []).map(x => ({d: x.d, urgent: x.urgent, kinds: x.kinds.filter(k => !/^moment:/.test(k) && k !== "aisetup")})).filter(x => x.kinds.length);
      const pw = (lg.paywalls || []).filter(pw => !pw.auto);
      const v = seen.reduce((s, x) => s + x.kinds.length, 0);
      if (seen.length || pw.length) P.reach++;
      const ai = (lg.proSeen || []).some(x => x.kinds.includes("aisetup")); if (ai) P.aiSetup++;
      if (seen.some(x => x.kinds.some(k => /^up:/.test(k))) || pw.length || ai) P.upsellReach++;
      P.sheetViews += pw.length;
      if (pw.length) P.paywallReach++;
      P.views += v; P.weeks += lg.days.length / 7;
      seen.forEach(x => { P.maxDay = Math.max(P.maxDay, x.kinds.length); if (x.urgent) P.urgentViews += x.kinds.length; });
      seen.forEach(x => { const w = seen.filter(y => y.d >= x.d && y.d < x.d + 7).reduce((s, y) => s + y.kinds.length, 0); P.max7 = Math.max(P.max7, w); });
      if (seen.length) P.firstDay.push(seen[0].d);
      const acts = lg.proActs || []; P.notNow += acts.filter(a => a.a === "no").length; P.opened += acts.filter(a => a.a === "open").length;
      pw.forEach(x => { const f = String(x.context || "?").replace(/ \(.*\)$/, "").replace(/^Pro button: /, "").replace(/^AI setup: .*/, "AI setup"); (P.byFeature[f] = P.byFeature[f] || new Set()).add(lg.id); });
      (lg.proActs || []).forEach(a => { const f = a.k.replace(/^(moment|up|offer):/, ""); (P.tried[f] = P.tried[f] || new Set()).add(lg.id); });
      P.perStudent[lg.id] = {views: v, days: seen.length, paywalls: pw.length, kinds: [...new Set(seen.flatMap(x => x.kinds))].join(" "), moments: (lg.proSeen || []).filter(x => x.kinds.some(k => /^moment:/.test(k))).length};
    });
    M.totals.pace = {freeStudents: P.students, reachPct: pct(P.reach, P.students), upsellReachPct: pct(P.upsellReach, P.students), paywallReachPct: pct(P.paywallReach, P.students), aiSetupReachPct: pct(P.aiSetup, P.students), proSheetsPerStudent: P.students ? r1(P.sheetViews / P.students) : 0,
      viewsPerStudentWeek: P.weeks ? Math.round(P.views / P.weeks * 100) / 100 : 0, viewsPerStudent: P.students ? r1(P.views / P.students) : 0, maxInADay: P.maxDay, maxIn7Days: P.max7,
      onUrgentDaysPct: pct(P.urgentViews, P.views), notNow: P.notNow, openedFromSuggestion: P.opened, firstSeenDayMedian: q(P.firstDay, 0.5), perStudent: P.perStudent,
      paywallByFeature: Object.fromEntries(Object.entries(P.byFeature).map(([k, v]) => [k, pct(v.size, P.students)])), triedByFeature: Object.fromEntries(Object.entries(P.tried).map(([k, v]) => [k, pct(v.size, P.students)]))};
    const ta = logs.reduce((o, lg) => { const t = lg.timeAsk || {}; o.shown += t.shown || 0; o.answered += t.answered || 0; o.h += t.h || 0; return o; }, {shown: 0, answered: 0, h: 0});
    M.totals.timeAsk = {shown: ta.shown, answered: ta.answered, hours: r1(ta.h), knownPct: pct(all.loggedH + ta.h, all.workH)};
    M.totals.owl = logs.filter(lg => lg.owl).map(lg => ({id: lg.id, d: lg.owl.d, a: lg.owl.a}));
  }
  M.examples = {
    disagree: disagree.sort((a, b) => b.gap - a.gap).slice(0, 25),
    qaFails: qaFails.slice(0, 60),
    gradeIssues, warnLate: warnLate.sort((a, b) => (b.wt || 0) - (a.wt || 0)).slice(0, 60),
    paywalls, failures: failures.slice(0, 80), frictions,
    tools: Object.fromEntries(Object.entries(tools).map(([k, v]) => [k, {n: v.length, list: v.slice(0, 60)}]))
  };
  return M;
}

function summary(M){
  const t = M.totals;
  return [`Run: ${M.run.students} students x ${M.run.days} days in ${M.run.wallMin} min; ${t.opens} app opens (${t.openRate}% of days); load p50 ${t.loadMsP50} ms, session p50 ${t.sessionMsP50} ms`,
    `Do This Next agreed with the oracle's top pick ${t.dtn.top1}% / top 3 ${t.dtn.top3}% (${t.dtn.n} opens); on pressing days (oracle best >= 0.15) ${t.dtn.pressing.top1}% / ${t.dtn.pressing.top3}% (${t.dtn.pressing.n} opens; median pick/best score ratio ${t.dtn.pressing.scoreRatioMedian})`,
    `Deadlines: ${t.deadlines.onTime}/${t.deadlines.items} on time (${t.deadlines.onTimePct}%), ${t.deadlines.late} late, ${t.deadlines.partial} partial, ${t.deadlines.missed} missed`,
    `Big items given time in time: ${t.bigItems.warnedInTime}/${t.bigItems.n} (${t.bigItems.warnedPct}%), median lead ${t.bigItems.leadDaysMedian} days`,
    `Plan: ${t.plan.plannedAvg}h planned vs ${t.plan.availAvg}h really free (Time Today ${t.plan.timeTodayAvg}h); over by 1h+ on ${t.plan.plannedOverAvail1h}% of opens`,
    `Churn: top task changed on ${t.churn.topChanged}% of next-day opens (${t.churn.changedWhilePrevOpen}% while the old one was still open)`,
    `Quick add (${t.quickAdd.n}): date ${t.quickAdd.dueOk}%, course ${t.quickAdd.courseOk}%, type ${t.quickAdd.typeOk}%, title ${t.quickAdd.titleOk}%`,
    `Grades: ${t.grades.coursesCompared} courses compared, ${t.grades.within0_5} within 0.5 points; max diff ${t.grades.maxAbsDiff}`,
    `Pro pacing (free students, ${t.pace.freeStudents}): ${t.pace.reachPct}% met a Pro suggestion or paywall, ${t.pace.upsellReachPct}% met Pro itself (${t.pace.paywallReachPct}% a Pro sheet, ${t.pace.proSheetsPerStudent} sheets each; ${t.pace.aiSetupReachPct}% met Pro in AI setup); ${t.pace.viewsPerStudentWeek} suggestions a student-week, at most ${t.pace.maxInADay} in a day and ${t.pace.maxIn7Days} in 7 days; ${t.pace.onUrgentDaysPct}% on days with work due; ${t.pace.notNow} Not Now, ${t.pace.openedFromSuggestion} opened; Pro sheet reach by feature: ${Object.entries(t.pace.paywallByFeature).map(([k, v]) => k + " " + v + "%").join(", ") || "none"}`,
    `Time asked when done: shown ${t.timeAsk.shown}, answered ${t.timeAsk.answered} (${t.timeAsk.hours}h); the app knows ${t.timeAsk.knownPct}% of hours worked. Night owl offers: ${t.owl.map(o => o.id + " " + o.a).join(", ") || "none"}`,
    `Paywalls: ${t.paywalls}; page errors ${t.pageErrors}; console errors ${t.consoleErrors}; failed actions ${t.failedActions}; time logged ${t.loggedPct}% of work`].join("\n");
}

function markdown(M, logs){
  const t = M.totals, L = [];
  L.push("# Student simulation: auto-generated evidence", "", "```", summary(M), "```", "");
  L.push("## Per student", "", "| Student | Plan | Device | Style | Opens | DTN top1/top3 % | On time / items | Late | Missed | Big-item median lead (d) | Paywalls | Logged h / worked h | Page/console errors |", "|---|---|---|---|---|---|---|---|---|---|---|---|---|");
  Object.entries(M.students).forEach(([id, s]) => L.push(`| ${s.name} | ${s.plan} | ${s.device} | ${s.style} | ${s.opens}/${s.days} | ${s.agreeTop1}/${s.agreeTop3} | ${s.onTime}/${s.items} | ${s.late} | ${s.missed} | ${s.bigLeadMedian} | ${s.paywalls} | ${s.loggedH}/${s.workH} | ${s.pageErrors}/${s.consoleErrors} |`));
  L.push("", "## Worst Do This Next disagreements", "");
  M.examples.disagree.slice(0, 15).forEach(x => L.push(`- ${x.date} (${x.student}, ${Math.round(x.hour)}h): Do This Next showed **${x.nu}** (${x.nuWhy.slice(0, 120)}); oracle: ${x.oracle.map(o => `${o.title} [${o.course}] due in ${o.L}d, ${o.rem}h left, ${o.W}% (score ${o.s})`).join("; ")}`));
  L.push("", "## Quick add misreads", "");
  M.examples.qaFails.slice(0, 40).forEach(x => L.push(`- ${x.student} ${x.date || ""}: typed \`${x.typed}\` -> ${x.got ? `"${x.got.title}" ${x.got.type} ${x.got.course || "(no course)"} ${x.got.due}` : "nothing"}; wanted ${x.want.title} ${x.want.type} ${x.want.course} ${x.want.due}; wrong: ${(x.wrong || [x.problem]).join(", ")}${x.fixed && x.fixed.length ? " (student fixed " + x.fixed.join(", ") + ")" : ""}`));
  L.push("", "## Grade differences (app current vs truth on the same marks)", "");
  M.examples.gradeIssues.forEach(x => L.push(`- ${x.student} ${x.course}: app ${x.app}% vs truth ${x.truthEntered}% (all returned marks: ${x.truthAll}%) ${x.note || ""}`));
  L.push("", "## Big items without time early enough", "");
  M.examples.warnLate.slice(0, 40).forEach(x => L.push(`- ${x.student}: ${x.title} (${x.course}, ${x.type}, ${x.wt}%) due ${x.due}: first given time ${x.firstTime == null ? "never" : x.firstTime + " days before"}, first seen ${x.firstSeen} days before${x.firstPrepOffer != null ? `, Exam Prep offered ${x.firstPrepOffer} days before` : ""}`));
  L.push("", "## Paywalls", "");
  M.examples.paywalls.forEach(x => L.push(`- ${x.date} ${x.student} (${x.plan}): ${x.context}${x.item ? ` on ${x.item}` : ""}${x.daysBefore != null ? `, ${x.daysBefore} days before due` : ""}: "${(x.reason || x.head || "").slice(0, 200)}"`));
  L.push("", "## Tools", "");
  Object.entries(M.examples.tools).forEach(([k, v]) => { L.push(`### ${k} (${v.n})`); v.list.slice(0, 25).forEach(x => L.push(`- ${x.student} d${x.d}: ${JSON.stringify(Object.fromEntries(Object.entries(x).filter(([kk]) => !["student", "tool", "d"].includes(kk)))).slice(0, 400)}`)); L.push(""); });
  L.push("## Friction", "");
  Object.entries(M.examples.frictions).forEach(([k, v]) => L.push(`- ${k}: ${v.length} times (${[...new Set(v.map(x => x.student))].join(", ")}). e.g. ${v.slice(0, 3).map(x => `${x.date} ${x.detail}`).join("; ")}`));
  L.push("", "## Failed actions", "");
  M.examples.failures.forEach(x => L.push(`- ${x.student} d${x.d}: ${x.what}: ${x.err}`));
  L.push("", "## Errors", "");
  logs.forEach(lg => { const es = (lg.errors || []).filter(e => e.kind !== "network"); if (es.length) L.push(`- ${lg.name}: ` + [...new Set(es.map(e => `${e.kind}: ${e.msg.slice(0, 160)}`))].slice(0, 6).join(" | ")); });
  L.push("", "## Pop-ups on open", "", "```", JSON.stringify(t.popupsOnOpen, null, 1), "```");
  return L.join("\n");
}
module.exports = {metrics, summary, markdown, truthGrades, gradeLines};
