// node tests/dtn-sim/review.js <out dir> [--list]: outcomes per student and red flags on every Do This Next shown.
// The flags are triage for a human review, not a verdict: each one names the open (student, day) to read with view.js.
"use strict";
const fs = require("fs"), path = require("path");
const dir = process.argv[2], LIST = process.argv.includes("--list");
const tmin = s => { const [h, m] = String(s || "23:59").split(":").map(Number); return h * 60 + m; };
const files = fs.readdirSync(dir).filter(f => f.endsWith(".json"));
const all = [];
for (const f of files) {
  const L = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
  const O = L.outcomes, graded = O.filter(o => o.TW > 0 && o.submitted != null);
  const onTime = graded.filter(o => !o.late && !o.missed && !o.partial).length, late = graded.filter(o => o.late && !o.missed).length, missed = graded.filter(o => o.missed).length, partial = graded.filter(o => o.partial && !o.missed).length;
  const byC = {}; O.forEach(o => { if (o.score == null || !(o.TW > 0)) return; const c = byC[o.c] || (byC[o.c] = {w: 0, s: 0}); c.w += o.TW; c.s += o.TW * o.score; });
  const studyRatio = O.filter(o => o.study && o.ratio != null);
  console.log(`\n### ${L.name}: ${graded.length} graded, on time ${onTime} (${Math.round(onTime / graded.length * 100)}%), late ${late}, partial ${partial}, missed ${missed}; exams studied (mean share of needed hours) ${(studyRatio.reduce((s, o) => s + Math.min(1.2, o.ratio), 0) / Math.max(1, studyRatio.length)).toFixed(2)}`);
  console.log("  courses: " + Object.entries(byC).map(([c, v]) => `${c} ${(v.s / v.w).toFixed(1)}`).join(", "));
  const bad = O.filter(o => (o.late || o.missed || o.partial) && o.TW >= 1).map(o => `${o.title} (${o.TW}%, ${o.missed ? "missed" : o.partial ? "partial" : "late " + o.lateDays + "d"})`);
  if (bad.length) console.log("  late/missed >=1%: " + bad.join("; "));
  const lowEx = studyRatio.filter(o => o.ratio < 0.6 && o.TW >= 5).map(o => `${o.title} ${Math.round(o.ratio * 100)}%`);
  if (lowEx.length) console.log("  under-studied exams (>=5%): " + lowEx.join("; "));

  // flags on each open
  let prev = null; const flags = {};
  const add = (k, d, msg) => { (flags[k] = flags[k] || []).push({d, msg}); };
  let opens = 0, churn = 0, churnable = 0;
  for (const day of L.opens) for (const [oi, o] of day.opens.entries()) {
    opens++;
    const A = o.app, T = o.truth, nowMin = Math.round(o.hour * 60), nu = A.plan && A.plan.next;
    const id = nu ? String(nu.id) : "", tid = id.replace(/^study:/, "");
    const pick = T.find(t => t.appId === tid) || null;
    const lastDay = t => t.study ? t.dl : tmin(t.time) < 15 * 60 ? t.dl - 1 : t.dl;
    const open = T.filter(t => t.rem > 0.05 && t.inApp && !(t.over && t.late === "none"));
    // 1. work that has to be finished today (or tonight, for a morning deadline) and isn't the pick
    const todayW = open.filter(t => !t.study && lastDay(t) <= 0 && !t.over && !(t.dl === 0 && tmin(t.time) <= nowMin) && t.TW >= 0.5);
    if (todayW.length && (!pick || lastDay(pick) > 0)) {
      const ranked = A.plan.ranked || [], gets = todayW.map(t => { const r = ranked.find(x => x.id === t.appId); return `${t.title} (${t.TW}%, due ${t.due} ${t.time}, real ${t.rem}h left, plan ${r ? r.a + "h" : "not ranked"})`; });
      const starved = todayW.filter(t => { const r = ranked.find(x => x.id === t.appId); return !r || !(r.a > 0); });
      add(starved.length ? "TODAY_STARVED" : "TODAY_NOT_FIRST", day.d, `${o.time} pick ${pick ? pick.title + " (" + pick.TW + "%, due " + pick.due + ")" : id} over ${gets.join("; ")}`);
    }
    // 2. an in-person exam tomorrow (or later today) barely studied, and the pick is something not due soon
    const exSoon = open.filter(t => t.study && t.dl <= 1 && t.dl >= 0 && t.rem > t.E * 0.4 && t.TW >= 5);
    if (exSoon.length && !(pick && (pick.study || lastDay(pick) <= 0)) && !id.startsWith("study:") && !/^prep/.test(id)) {
      const isPrep = A.plan.ranked.find(x => x.id === id && /Study|Review|Practice|Key terms|Unit review|notes/i.test(x.t));
      if (!isPrep) add("EXAM_SOON_IGNORED", day.d, `${o.time} pick ${pick ? pick.title + " (due " + pick.due + ")" : (A.nu && A.nu.title) || id} while ${exSoon.map(t => `${t.title} ${t.dl === 0 ? "today" : "tomorrow"} (${t.TW}%, ${t.rem}/${t.E}h unstudied)`).join("; ")}`);
    }
    // 3. big graded work falling short of time while the pick is small and not pressing
    const cap = n => { let s = o.hLeft; for (let i = 0; i < n && i < 7; i++) s += o.next7[i]; return s + Math.max(0, n - 7) * (o.next7.reduce((a, b) => a + b, 0) / 7); };
    const bigShort = open.filter(t => !t.study && t.TW >= 10 && lastDay(t) >= 1 && t.rem > 0.6 * cap(lastDay(t)));
    if (bigShort.length && pick && pick.TW < Math.max(...bigShort.map(t => t.TW)) / 4 && lastDay(pick) >= 2) add("BIG_STARVED", day.d, `${o.time} pick ${pick.title} (${pick.TW}%, due ${pick.due}) while ${bigShort.map(t => `${t.title} (${t.TW}%, ${t.rem}h real work left, ~${cap(lastDay(t)).toFixed(1)}h free before due)`).join("; ")}`);
    // 3b. what not doing the pick today costs (one late day, or all of it when late work isn't accepted), against an exam within a day
    const dayCost = t => t.study ? t.TW : t.late === "none" || !t.late ? t.TW : t.TW * (t.latePen || 10) / 100;
    if (pick && !pick.study && !id.startsWith("study:")) {
      const exNear = open.filter(t => t.study && t.dl >= 0 && t.dl <= 1 && !(t.dl === 0 && tmin(t.time) <= nowMin) && t.TW >= 5 && t.rem >= 0.5 * t.E && dayCost(pick) < 0.25 * t.TW);
      const isPrep = (A.plan.ranked.find(x => x.id === id) || {t: ""}).t;
      if (exNear.length && !exNear.some(e => isPrep.includes(e.title))) add("EXAM_LOSES_TO_SMALL", day.d, `${o.time} pick ${pick.title} (${pick.TW}%, one day costs ~${dayCost(pick).toFixed(2)} pts) while ${exNear.map(t => `${t.title} ${t.dl === 0 ? "today" : "tomorrow"} (${t.TW}%, ${t.rem}/${t.E}h unstudied)`).join("; ")}`);
      // 3c. a tiny overdue item first while big graded work is due by tomorrow
      const bigSoon = open.filter(t => !t.study && t !== pick && !t.over && lastDay(t) <= 1 && t.TW >= 5 && t.TW >= 8 * dayCost(pick));
      if (pick.over && bigSoon.length) add("OVERDUE_SMALL_FIRST", day.d, `${o.time} pick ${pick.title} (overdue, a day costs ~${dayCost(pick).toFixed(2)} pts) while ${bigSoon.map(t => `${t.title} (${t.TW}%, due ${t.due} ${t.time}, ${t.rem}h left)`).join("; ")}`);
    }
    // 4. nothing suggested though there is work
    if (!A.nu && open.some(t => t.dl <= 7)) add("NO_DTN", day.d, `${o.time} no Do This Next; open: ${open.slice(0, 4).map(t => t.title).join(", ")}`);
    // 5. suggested something the student had already finished (their marking lag: informational)
    if (pick && pick.rem <= 0.05) add("PICK_ALREADY_DONE", day.d, pick.title);
    // 6. card and plan disagree
    if (A.nu && nu && A.nu.id && !id.endsWith(A.nu.id) && !A.nu.id.endsWith(tid)) add("CARD_PLAN_MISMATCH", day.d, `card ${A.nu.title} vs plan ${id}`);
    // 7. churn between consecutive day-first opens when the old pick is still open and nothing new is pressing
    if (oi === 0 && prev && prev.d === day.d - 1) {
      const still = T.find(t => t.appId === prev.id && t.rem > 0.05);
      if (still) { churnable++; if (prev.id !== tid) churn++; }
    }
    if (oi === 0) prev = {d: day.d, id: tid};
    all.push({who: L.id, d: day.d, time: o.time, pick: pick ? pick.title : (A.nu ? A.nu.title : "(none)")});
  }
  // exam study the plan gave in the 7 days before each in-person exam (first open each day), against what it really needed
  const exams = O.filter(o => o.study && o.TW >= 5);
  const cov = exams.map(e => {
    let planned = 0, dtn = 0, days = 0;
    for (const day of L.opens) {
      const dd = (Date.parse(e.due) - Date.parse(day.date)) / 864e5; if (dd < 1 || dd > 7 || !day.opens.length) continue;
      const o = day.opens[0], rk = (o.app.plan && o.app.plan.ranked) || [], tr = o.truth.find(t => t.title === e.title);
      if (!tr) continue; days++;
      const mine = x => x.id === "study:" + tr.appId || x.t.startsWith(`${e.c} ${e.title}:`);
      planned += rk.filter(mine).reduce((s, x) => s + (x.a || 0), 0);
      const nid = o.app.plan && o.app.plan.next ? String(o.app.plan.next.id) : ""; if (rk.some(x => mine(x) && x.id === nid) || nid === "study:" + tr.appId || nid === tr.appId) dtn++;
    }
    return {t: e.title, TW: e.TW, E: e.E, planned: Math.round(planned * 4) / 4, dtn, days};
  }).filter(x => x.days);
  console.log("  exam study planned in the week before (planned h / needed h, days it was Do This Next / days opened): " + cov.map(x => `${x.t} ${x.planned}/${x.E} (${x.dtn}/${x.days})`).join("; "));
  console.log(`  opens ${opens}; Do This Next changed on ${churn}/${churnable} next-day opens where yesterday's pick was still open`);
  Object.entries(flags).forEach(([k, v]) => { console.log(`  ${k}: ${v.length}`); if (LIST) v.forEach(x => console.log(`     d${x.d} ${x.msg}`)); });
}
