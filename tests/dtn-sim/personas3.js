// Held-out students for the Do This Next semester review: five more fictional students who are NOT in the default list, so
// changes tuned on the first ten can be checked on students they were never tuned on (tests/dtn-sim/personas.js exports them as
// heldOut; DTN_HELDOUT=1 node tests/dtn-sim.e2e.js runs them). Same format (see personas.js) and the same 15-week spring term.
"use strict";
const BREAK = 9;
const D = (w, k) => (w - 1) * 7 + k;
const MON = 1, TUE = 2, WED = 3, THU = 4, FRI = 5, SAT = 6, SUN = 0;
const weeks = (from, to, skip) => { const o = []; for (let w = from; w <= to; w++) if (w !== BREAK && !(skip || []).includes(w)) o.push(w); return o; };
const weekly = (list, f) => list.map((w, i) => f(w, i + 1)).filter(Boolean);

/* ---------------- 11. Odette Marchetti: part-time MPH student, full-time job, a few large graduate assignments ---------------- */
function odette(){
  const courses = [
    {code: "EPI 610", name: "Epidemiologic Methods", meet: [{kind: "Lecture", days: [MON], start: "18:00", end: "20:45"}]},
    {code: "HPM 620", name: "Health Policy Analysis", meet: [{kind: "Lecture", days: [WED], start: "18:00", end: "20:45"}]}
  ];
  const items = [];
  // Epidemiology: five problem sets every other week, a take-home midterm, an article critique, an in-class final
  [3, 5, 7, 11, 13].forEach((w, i) => items.push({c: "EPI 610", title: `Epi Problem Set ${i + 1}`, type: "Assignment", d: D(w, 0), time: "18:00", w: 5, E: 6, known: "syl", late: "penalty", latePen: 10, notes: "Stata output + written interpretation"}));
  items.push({c: "EPI 610", title: "Epi Take-Home Midterm", type: "Exam", d: D(8, 0), time: "18:00", w: 25, E: 8, known: "syl", remote: "yes"});
  items.push({c: "EPI 610", title: "Critical Appraisal of a Cohort Study", type: "Assignment", d: D(12, 6), time: "23:59", w: 15, E: 10, known: "syl", late: "penalty", latePen: 5, notes: "6 pages"});
  items.push({c: "EPI 610", title: "Epi Final Exam", type: "Exam", d: D(15, 0), time: "18:00", w: 35, E: 12, known: "syl", remote: "no"});
  // Health policy: a staged policy analysis; the professor takes late work for a week with no penalty, except the final paper
  items.push({key: "problem", c: "HPM 620", title: "Policy Problem Statement", type: "Assignment", d: D(4, 6), time: "23:59", w: 10, E: 6, known: "syl", late: "free"});
  items.push({key: "stake", c: "HPM 620", title: "Stakeholder Analysis", type: "Assignment", d: D(7, 6), time: "23:59", w: 15, E: 9, known: "syl", late: "free", dep: "problem"});
  items.push({key: "memo", c: "HPM 620", title: "Policy Options Memo", type: "Assignment", d: D(11, 6), time: "23:59", w: 25, E: 14, known: "syl", late: "free", dep: "stake", notes: "8 pages, 3 options with cost and equity analysis"});
  items.push({c: "HPM 620", title: "Policy Briefing Presentation", type: "Project", d: D(14, 2), time: "18:00", w: 15, E: 5, known: "syl", late: "none"});
  items.push({c: "HPM 620", title: "Final Policy Analysis Paper", type: "Project", d: D(15, 2), time: "23:59", w: 35, E: 18, known: "syl", late: "none", dep: "memo", notes: "20 pages, incorporates memo feedback"});
  return {
    id: "odette", name: "Odette Marchetti", blurb: "Part-time MPH student (29), full-time hospital quality analyst 8-5. Two evening graduate courses with only a dozen items, most of them 6-18 hours. Careful and far-sighted: opens the app at lunch, does the real work on weekends, plans exam prep.",
    device: "desktop", pro: true, courses, items,
    prof: {stated: 2, hours: [0.5, 1.5, 0.5, 1.5, 0.5, 5, 4.5], openP: 0.75, openHour: [12.2, 12.8], wkendHour: [9, 10], eveP: 0.3, eveHour: [21, 22], comply: 0.8, logP: 0.6, markP: 0.95, addP: 1, ownHours: 0.6, horizon: 14, examLead: 10, prep: true, ability: 0.85, careful: 0.9},
    avail: {cfg: {dayStart: "06:30", dayEnd: "23:00", set: true}, blocks: [
      {id: "job", type: "work", title: "Hospital job", days: [MON, TUE, WED, THU, FRI], start: "08:00", end: "17:00"},
      {id: "commute", type: "other", title: "Commute", days: [MON, TUE, WED, THU, FRI], start: "17:00", end: "17:45"}]},
    // the memo deadline is extended a week; quarter-end reporting at work eats most of week 12 (a "sick" week to the sim)
    surprises: [{kind: "move", key: "memo", by: 7, on: D(10, 2)}, {kind: "sick", from: D(12, 0), to: D(12, 4), f: 0.25}]
  };
}

/* ---------------- 12. Kenji Halvorsen: biochem sophomore, pre-med, weekly sets + labs + quizzes, three exams in three days ---------------- */
function kenji(){
  const courses = [
    {code: "CHEM 232", name: "Organic Chemistry II", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "09:00", end: "09:50"}, {kind: "Lab", days: [THU], start: "13:00", end: "16:50"}]},
    {code: "BCHM 361", name: "Biochemistry I", meet: [{kind: "Lecture", days: [TUE, THU], start: "09:30", end: "10:45"}]},
    {code: "PHYS 202", name: "General Physics II", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "11:00", end: "11:50"}, {kind: "Recitation", days: [TUE], start: "15:00", end: "15:50"}]}
  ];
  const items = [];
  // Orgo: Sapling every week, an online prelab quiz before each lab, a lab report the Wednesday after, three evening exams + final
  weekly(weeks(1, 14), (w, i) => ({c: "CHEM 232", title: `Sapling HW ${i}`, type: "Assignment", d: D(w, 6), time: "23:59", w: 0.5, E: 1.5, known: "syl", late: "none"})).forEach(x => items.push(x));
  weekly(weeks(2, 13), (w, i) => ({c: "CHEM 232", title: `Prelab Quiz ${i}`, type: "Quiz", d: D(w, 3), time: "12:00", w: 0.5, E: 0.5, known: "syl", late: "none", remote: "yes"})).forEach(x => items.push(x));
  weekly(weeks(2, 13), (w, i) => ({c: "CHEM 232", title: `Orgo Lab Report ${i}`, type: "Lab", d: D(w + (w === 8 ? 2 : 1), 2), time: "23:59", w: 1, E: 2.5, known: "syl", late: "penalty", latePen: 10})).forEach(x => items.push(x));
  items.push({c: "CHEM 232", title: "Orgo Exam 1", type: "Exam", d: D(4, 0), time: "19:00", w: 15, E: 9, known: "syl", remote: "no"});
  items.push({c: "CHEM 232", title: "Orgo Exam 2", type: "Exam", d: D(7, 0), time: "19:00", w: 15, E: 9, known: "syl", remote: "no"});
  items.push({c: "CHEM 232", title: "Orgo Exam 3", type: "Exam", d: D(12, 0), time: "19:00", w: 15, E: 9, known: "syl", remote: "no"});
  items.push({c: "CHEM 232", title: "Orgo II Final Exam", type: "Exam", d: D(15, 1), time: "08:00", w: 32, E: 14, known: "syl", remote: "no"});
  // Biochem: a problem set every Friday (25%/day late), four in-class quizzes, one midterm, a mini-project, the final
  weekly(weeks(2, 14), (w, i) => ({c: "BCHM 361", title: `Biochem Problem Set ${i}`, type: "Assignment", d: D(w, 4), time: "17:00", w: 2, E: 3, known: "syl", late: "penalty", latePen: 25})).forEach(x => items.push(x));
  [3, 5, 11, 13].forEach((w, i) => items.push({c: "BCHM 361", title: `Biochem Quiz ${i + 1}`, type: "Quiz", d: D(w, 3), time: "09:30", w: 3.5, E: 1.5, known: "syl", remote: "no"}));
  items.push({c: "BCHM 361", title: "Biochem Midterm", type: "Exam", d: D(7, 1), time: "09:30", w: 22, E: 9, known: "syl", remote: "no"});
  items.push({key: "kinetics", c: "BCHM 361", title: "Enzyme Kinetics Mini-Project", type: "Project", d: D(13, 6), time: "23:59", w: 10, E: 6, known: D(10, 1), late: "penalty", latePen: 10});
  items.push({c: "BCHM 361", title: "Biochem Final Exam", type: "Exam", d: D(15, 3), time: "08:00", w: 30, E: 12, known: "syl", remote: "no"});
  // Physics: Mastering Physics Tuesday nights (half credit late), a recitation quiz most Tuesdays, two evening exams + final
  weekly(weeks(1, 14), (w, i) => ({c: "PHYS 202", title: `Mastering Physics ${i}`, type: "Assignment", d: D(w, 1), time: "23:59", w: 1, E: 1.5, known: "syl", late: "penalty", latePen: 50})).forEach(x => items.push(x));
  weeks(2, 14, [4, 7]).forEach(w => items.push({c: "PHYS 202", title: `Recitation Quiz wk${w}`, type: "Quiz", d: D(w, 1), time: "15:00", w: 1.5, E: 0.75, known: "syl", remote: "no"}));
  items.push({c: "PHYS 202", title: "Physics Exam 1", type: "Exam", d: D(4, 2), time: "19:00", w: 20, E: 6, known: "syl", remote: "no"});
  items.push({c: "PHYS 202", title: "Physics Exam 2", type: "Exam", d: D(7, 2), time: "19:00", w: 20, E: 6, known: "syl", remote: "no"});
  items.push({c: "PHYS 202", title: "Physics Final Exam", type: "Exam", d: D(15, 0), time: "13:00", w: 32, E: 10, known: "syl", remote: "no"});
  return {
    id: "kenji", name: "Kenji Halvorsen", blurb: "Biochem sophomore, pre-med: Orgo II with lab, Biochem, Physics II, plus 6 h a week in a research lab. Something due almost every day, a quiz most weeks, and Orgo, Biochem and Physics exams on Mon/Tue/Wed of week 7. Plans exam prep; bombs Orgo Exam 1.",
    device: "phone", pro: true, courses, items,
    prof: {stated: 4, hours: [3.5, 3, 3, 2.5, 2, 4, 5.5], openP: 0.9, openHour: [7.6, 8.4], eveP: 0.5, eveHour: [21, 22], comply: 0.75, logP: 0.7, markP: 0.9, addP: 0.95, ownHours: 0.4, horizon: 6, examLead: 7, prep: true, ability: 0.82, careful: 0.7},
    avail: {cfg: {dayStart: "07:00", dayEnd: "24:00", set: true}, blocks: [{id: "rlab", type: "work", title: "Research lab", days: [MON, WED], start: "14:00", end: "17:00"}]},
    surprises: [{kind: "score", title: "Orgo Exam 1", by: -20}, {kind: "move", key: "kinetics", by: 3, on: D(12, 1)}, {kind: "sick", from: D(12, 2), to: D(12, 5), f: 0.3}]
  };
}

/* ---------------- 13. Wren Abernathy: English & philosophy junior, 150-300 pages a week, a few big papers, says 4h a day ---------------- */
function wren(){
  const courses = [
    // the Victorian Novel syllabus gives category weights only
    {code: "ENGL 345", name: "The Victorian Novel", meet: [{kind: "Lecture", days: [TUE, THU], start: "11:00", end: "12:15"}], cats: [["Assignment", 20], ["Project", 60], ["Final", 20]]},
    {code: "PHIL 330", name: "Philosophy of Mind", meet: [{kind: "Lecture", days: [MON, WED], start: "14:00", end: "15:15"}]},
    {code: "CLAS 210", name: "Greek Tragedy in Translation", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "10:00", end: "10:50"}]}
  ];
  const items = [];
  // Victorian Novel: a reading and a short Canvas response before Tuesday's class, two papers (the second with a proposal), a take-home final
  const novel = [["Jane Eyre, ch. 1-15", 170], ["Jane Eyre, ch. 16-38", 250], ["Great Expectations, vols. I-II", 300], ["Great Expectations, vol. III", 160], ["Middlemarch, books I-II", 210],
    ["Middlemarch, books III-IV", 200], ["Middlemarch, books V-VI", 220], ["Middlemarch, books VII-VIII", 200], ["Tess of the d'Urbervilles, phases 1-3", 180], ["Tess, phases 4-7", 230],
    ["Dracula, ch. 1-14", 200], ["Dracula, ch. 15-27", 210], ["Critical essays packet", 90]];
  weekly(weeks(1, 14), (w, i) => ({c: "ENGL 345", title: `Read + Respond: ${novel[i - 1][0]}`, type: "Assignment", d: D(w, 1), time: "11:00", E: Math.round((novel[i - 1][1] / 55 + 0.5) * 4) / 4, known: "syl", late: "none", notes: `about ${novel[i - 1][1]} pages, then a 250-word response`})).forEach(x => items.push(x));
  items.push({c: "ENGL 345", title: "Paper 1: Close Reading", type: "Project", d: D(6, 4), time: "23:59", E: 10, known: "syl", late: "penalty", latePen: 3, notes: "6 pages"});
  items.push({key: "rprop", c: "ENGL 345", title: "Research Paper Proposal", type: "Assignment", d: D(10, 4), time: "23:59", E: 3, known: "syl", late: "penalty", latePen: 3});
  items.push({key: "rpaper", c: "ENGL 345", title: "Paper 2: Research Paper", type: "Project", d: D(13, 4), time: "23:59", E: 18, known: "syl", late: "penalty", latePen: 3, dep: "rprop", notes: "12 pages, 8 secondary sources"});
  items.push({c: "ENGL 345", title: "Victorian Novel Take-Home Final", type: "Exam", final: true, d: D(15, 2), time: "12:00", E: 6, known: "syl", remote: "yes"});
  // Philosophy of Mind: a dense reading and response every Monday (accepted late with no penalty), a midterm paper, a proposal, a final paper
  weekly(weeks(2, 13), (w, i) => ({c: "PHIL 330", title: `Phil Response ${i}`, type: "Assignment", d: D(w, 0), time: "14:00", w: 2, E: 2.5, known: "syl", late: "free", notes: "about 40 pages of dense reading, then 400 words"})).forEach(x => items.push(x));
  items.push({c: "PHIL 330", title: "Midterm Paper: Functionalism", type: "Assignment", d: D(8, 4), time: "23:59", w: 30, E: 12, known: "syl", late: "penalty", latePen: 5, notes: "2,500 words"});
  items.push({key: "pprop", c: "PHIL 330", title: "Final Paper Proposal", type: "Assignment", d: D(12, 2), time: "14:00", w: 8, E: 2, known: "syl", late: "penalty", latePen: 5});
  items.push({c: "PHIL 330", title: "Final Paper: Consciousness", type: "Assignment", d: D(15, 3), time: "23:59", w: 40, E: 16, known: "syl", late: "none", dep: "pprop", notes: "4,000 words"});
  // Greek Tragedy: a play a week with a reading quiz on Friday, an in-class midterm and final (she doesn't prep), one short paper
  const plays = ["Agamemnon", "Libation Bearers", "Eumenides", "Oedipus the King", "Antigone", "Medea", "Hippolytus", "Bacchae", "Trojan Women", "Philoctetes"];
  weekly([2, 3, 4, 5, 6, 8, 10, 11, 12, 13], (w, i) => ({c: "CLAS 210", title: `Reading Quiz: ${plays[i - 1]}`, type: "Quiz", d: D(w, 4), time: "10:00", w: 2.5, E: 1.5, known: "syl", remote: "no"})).forEach(x => items.push(x));
  items.push({c: "CLAS 210", title: "Greek Tragedy Midterm", type: "Exam", d: D(7, 4), time: "10:00", w: 25, E: 4, known: "syl", remote: "no"});
  items.push({c: "CLAS 210", title: "Short Paper: The Chorus", type: "Assignment", d: D(11, 4), time: "23:59", w: 20, E: 7, known: "syl", late: "penalty", latePen: 10, notes: "1,500 words"});
  items.push({c: "CLAS 210", title: "Greek Tragedy Final Exam", type: "Exam", d: D(15, 1), time: "10:00", w: 30, E: 6, known: "syl", remote: "no"});
  return {
    id: "wren", name: "Wren Abernathy", blurb: "English & philosophy junior with a library work-study job. Reading-heavy: 150-300 pages of novel a week plus dense philosophy, a few big papers. Says she has 4 h a day; really about 2. Types her own (low) estimates for readings, doesn't prep for exams.",
    device: "desktop", courses, items,
    prof: {stated: 4, hours: [2.5, 1.5, 2.5, 1.5, 1, 2, 3.5], openP: 0.85, openHour: [12.4, 13.4], wkendHour: [11, 12.5], eveP: 0.5, eveHour: [21.5, 23], comply: 0.7, logP: 0.55, markP: 0.9, addP: 0.9, ownHours: 0.3, ownBias: 0.7, horizon: 5, examLead: 3, prep: false, ability: 0.88, careful: 0.6},
    avail: {cfg: {dayStart: "09:00", dayEnd: "24:00", set: true}, blocks: [
      {id: "lib", type: "work", title: "Library desk (work-study)", days: [TUE, THU], start: "15:00", end: "19:00"},
      {id: "lib2", type: "work", title: "Library desk (work-study)", days: [SAT], start: "12:00", end: "17:00"}]},
    surprises: [{kind: "score", title: "Greek Tragedy Midterm", by: -12}, {kind: "sick", from: D(11, 0), to: D(11, 3), f: 0.2}, {kind: "move", key: "rpaper", by: 5, on: D(12, 1)}]
  };
}

/* ---------------- 14. Mateo Sandoval: first-year honors student, very fast and strong, barely logs anything ---------------- */
function mateo(){
  const courses = [
    {code: "MATH 241", name: "Multivariable Calculus (Honors)", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "09:00", end: "09:50"}]},
    // Intermediate Micro's syllabus gives category weights only
    {code: "ECON 201", name: "Intermediate Microeconomics", meet: [{kind: "Lecture", days: [TUE, THU], start: "11:00", end: "12:15"}], cats: [["Assignment", 20], ["Quiz", 10], ["Exam", 40], ["Final", 30]]},
    {code: "CS 121", name: "Intro to Programming in Python", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "13:00", end: "13:50"}]},
    {code: "HON 101", name: "Honors Seminar: Ideas of Justice", meet: [{kind: "Lecture", days: [TUE], start: "15:00", end: "16:50"}]}
  ];
  const items = [];
  // E here is HIS time, well under what a typical student needs (the app's estimates will run high)
  weekly(weeks(1, 14), (w, i) => ({c: "MATH 241", title: `WeBWorK ${i}`, type: "Assignment", d: D(w, 2), time: "23:59", w: 0.5, E: 0.5, known: "syl", late: "none"})).forEach(x => items.push(x));
  weekly(weeks(1, 14), (w, i) => ({c: "MATH 241", title: `Honors Written Set ${i}`, type: "Assignment", d: D(w, 4), time: "09:00", w: 1.5, E: 2, known: "syl", late: "none"})).forEach(x => items.push(x));
  items.push({c: "MATH 241", title: "Multivariable Midterm 1", type: "Exam", d: D(5, 2), time: "19:00", w: 18, E: 3, known: "syl", remote: "no"});
  items.push({c: "MATH 241", title: "Multivariable Midterm 2", type: "Exam", d: D(11, 2), time: "19:00", w: 18, E: 3, known: "syl", remote: "no"});
  items.push({c: "MATH 241", title: "Multivariable Final", type: "Exam", d: D(15, 2), time: "13:30", w: 38, E: 5, known: "syl", remote: "no"});
  [2, 4, 6, 8, 11, 13].forEach((w, i) => items.push({c: "ECON 201", title: `Micro Problem Set ${i + 1}`, type: "Assignment", d: D(w, 3), time: "11:00", E: 1.5, known: D(w, 3) - 7, late: "penalty", latePen: 20}));
  [3, 5, 10, 12].forEach((w, i) => items.push({c: "ECON 201", title: `Micro Quiz ${i + 1}`, type: "Quiz", d: D(w, 1), time: "11:00", E: 0.5, known: "syl", remote: "no"}));
  items.push({c: "ECON 201", title: "Micro Exam 1", type: "Exam", d: D(6, 3), time: "11:00", E: 3, known: "syl", remote: "no"});
  items.push({key: "econ2", c: "ECON 201", title: "Micro Exam 2", type: "Exam", d: D(12, 3), time: "11:00", E: 3, known: "syl", remote: "no"});
  items.push({c: "ECON 201", title: "Micro Final", type: "Exam", final: true, d: D(15, 4), time: "08:00", E: 4, known: "syl", remote: "no"});
  weekly(weeks(1, 14), (w, i) => ({c: "CS 121", title: `Python Lab ${i}`, type: "Lab", d: D(w, 6), time: "23:59", w: 1, E: 0.75, known: "syl", late: "none"})).forEach(x => items.push(x));
  [3, 6, 11, 14].forEach((w, i) => items.push({key: "cs" + (i + 1), c: "CS 121", title: `Project ${i + 1}: ${["Text Adventure", "Gradebook", "Image Filters", "Web Scraper"][i]}`, type: "Project", d: D(w, 4), time: "23:59", w: 8, E: 3 + i, known: D(w - 2, 0), late: "penalty", latePen: 20}));
  items.push({c: "CS 121", title: "CS Midterm", type: "Exam", d: D(8, 2), time: "13:00", w: 20, E: 2, known: "syl", remote: "no"});
  items.push({c: "CS 121", title: "CS Final Exam", type: "Exam", d: D(15, 1), time: "08:00", w: 35, E: 3, known: "syl", remote: "no"});
  weekly(weeks(2, 14), (w, i) => ({c: "HON 101", title: `Seminar Response ${i}`, type: "Assignment", d: D(w, 1), time: "15:00", w: 2.5, E: 1, known: "syl", late: "none"})).forEach(x => items.push(x));
  items.push({c: "HON 101", title: "Seminar Essay 1: Rawls", type: "Assignment", d: D(6, 6), time: "23:59", w: 20, E: 3, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "HON 101", title: "Seminar Essay 2: Capabilities", type: "Assignment", d: D(12, 6), time: "23:59", w: 25, E: 4, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "HON 101", title: "Seminar Final Reflection", type: "Assignment", d: D(15, 2), time: "23:59", w: 25, E: 2, known: "syl", late: "none"});
  return {
    id: "mateo", name: "Mateo Sandoval", blurb: "First-year honors student (math/econ), very quick and strong: most work takes him half the usual time. Phone only, opens the app between classes, often does his own thing, almost never logs time or answers how long things took, and doesn't prep for exams.",
    device: "phone", courses, items,
    prof: {stated: 3, hours: [2.5, 2, 2.5, 2, 1, 1.5, 3.5], openP: 0.6, openHour: [12.1, 12.9], wkendHour: [13, 15], eveP: 0.2, eveHour: [22, 23.5], comply: 0.5, logP: 0.05, answerP: 0.1, markP: 0.7, addP: 0.8, ownHours: 0.5, horizon: 4, examLead: 2, prep: false, ability: 0.95, careful: 0.25},
    avail: null,
    // Exam 2 is moved up two days (announced two weeks out), a surprise quiz in Micro, a bad week with mono
    surprises: [{kind: "move", key: "econ2", by: -2, on: D(10, 1)}, {kind: "extra", c: "ECON 201", title: "Micro Pop Quiz", type: "Quiz", d: D(7, 3), time: "11:00", E: 0.5, w: null, on: D(7, 1), remote: "no"}, {kind: "sick", from: D(13, 3), to: D(13, 6), f: 0.3}]
  };
}

/* ---------------- 15. Dana Whitcomb: community college, overnight hotel job, two 8-week accounting courses, an online course of tiny auto-graded items ---------------- */
function dana(){
  const courses = [
    {code: "CIS 110", name: "Computer Applications (online)", meet: []},
    {code: "ACC 121", name: "Financial Accounting (8 weeks, A term, online)", meet: []},
    {code: "ACC 122", name: "Managerial Accounting (8 weeks, B term, online)", meet: []},
    {code: "ENG 111", name: "College Composition I", meet: [{kind: "Lecture", days: [MON, WED], start: "09:30", end: "10:45"}]}
  ];
  const items = [];
  // CIS 110: four small SIMnet items a week, all auto-graded; trainings stay open until finals (late with no penalty)
  weekly(weeks(1, 14), (w, i) => ({c: "CIS 110", title: `SIMnet Training ${i}A`, type: "Assignment", d: D(w, 2), time: "23:59", w: 0.5, E: 0.33, known: "syl", late: "free"})).forEach(x => items.push(x));
  weekly(weeks(1, 14), (w, i) => ({c: "CIS 110", title: `SIMnet Training ${i}B`, type: "Assignment", d: D(w, 6), time: "23:59", w: 0.5, E: 0.33, known: "syl", late: "free"})).forEach(x => items.push(x));
  weekly(weeks(1, 14), (w, i) => ({c: "CIS 110", title: `SIMnet Chapter Quiz ${i}`, type: "Quiz", d: D(w, 6), time: "23:59", w: 1, E: 0.33, known: "syl", late: "none", remote: "yes"})).forEach(x => items.push(x));
  weekly(weeks(1, 14), (w, i) => ({c: "CIS 110", title: `SIMnet Project ${i}`, type: "Assignment", d: D(w, 6), time: "23:59", w: 2, E: 1.25, known: "syl", late: "penalty", latePen: 10})).forEach(x => items.push(x));
  items.push({c: "CIS 110", title: "CIS Online Midterm", type: "Exam", d: D(8, 6), time: "23:59", w: 18, E: 2, known: "syl", remote: "yes"});
  items.push({c: "CIS 110", title: "CIS Capstone Project (Excel + Access)", type: "Project", d: D(15, 3), time: "23:59", w: 30, E: 5, known: "syl", late: "none"});
  // ACC 121 runs weeks 1-8: Connect twice a week, weekly online quizzes, two exams at the testing center, a practice set
  weeks(1, 8).forEach((w, j) => [1, 4].forEach((k, x) => items.push({c: "ACC 121", title: `Connect ${j + 1}.${x + 1}`, type: "Assignment", d: D(w, k), time: "23:59", w: 1.5, E: 1.25, known: "syl", late: "penalty", latePen: 10})));
  weekly(weeks(1, 7), (w, i) => ({c: "ACC 121", title: `Fin Acct Chapter Quiz ${i}`, type: "Quiz", d: D(w, 6), time: "23:59", w: 2, E: 0.5, known: "syl", late: "none", remote: "yes"})).forEach(x => items.push(x));
  items.push({key: "acc1ex1", c: "ACC 121", title: "Fin Acct Exam 1 (testing center)", type: "Exam", d: D(4, 3), time: "16:00", w: 18, E: 5, known: "syl", remote: "no"});
  items.push({c: "ACC 121", title: "Fin Acct Practice Set", type: "Project", d: D(7, 6), time: "23:59", w: 14, E: 5, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "ACC 121", title: "Fin Acct Final (testing center)", type: "Exam", d: D(8, 3), time: "16:00", w: 30, E: 7, known: "syl", remote: "no"});
  // ACC 122 runs weeks 10-15; its syllabus is posted the Friday before it starts
  const b = D(9, 4);
  weeks(10, 14).forEach((w, j) => [1, 4].forEach((k, x) => items.push({c: "ACC 122", title: `Managerial Connect ${j + 1}.${x + 1}`, type: "Assignment", d: D(w, k), time: "23:59", w: 2, E: 1.5, known: b, late: "penalty", latePen: 10})));
  weekly(weeks(10, 14), (w, i) => ({c: "ACC 122", title: `Mgr Acct Chapter Quiz ${i}`, type: "Quiz", d: D(w, 6), time: "23:59", w: 3, E: 0.5, known: b, late: "none", remote: "yes"})).forEach(x => items.push(x));
  items.push({c: "ACC 122", title: "Mgr Acct Exam 1 (testing center)", type: "Exam", d: D(12, 3), time: "16:00", w: 20, E: 5, known: b, remote: "no"});
  items.push({c: "ACC 122", title: "Budget Project", type: "Project", d: D(14, 6), time: "23:59", w: 15, E: 5, known: b, late: "penalty", latePen: 10});
  items.push({c: "ACC 122", title: "Mgr Acct Final (testing center)", type: "Exam", d: D(15, 2), time: "16:00", w: 30, E: 7, known: b, remote: "no"});
  // ENG 111 (in person): a journal entry before Monday class, three essays, a research worksheet, a final portfolio
  weekly(weeks(1, 13), (w, i) => ({c: "ENG 111", title: `Journal ${i}`, type: "Assignment", d: D(w, 0), time: "09:30", w: 1.5, E: 0.75, known: "syl", late: "penalty", latePen: 20})).forEach(x => items.push(x));
  items.push({c: "ENG 111", title: "Essay 1: Literacy Narrative", type: "Assignment", d: D(4, 2), time: "09:30", w: 15, E: 5, known: "syl", late: "penalty", latePen: 10, notes: "1,000 words"});
  items.push({c: "ENG 111", title: "Essay 2: Compare & Contrast", type: "Assignment", d: D(8, 2), time: "09:30", w: 15, E: 6, known: "syl", late: "penalty", latePen: 10, notes: "1,200 words"});
  items.push({key: "rws", c: "ENG 111", title: "Research Worksheet", type: "Assignment", d: D(11, 2), time: "09:30", w: 7, E: 2, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "ENG 111", title: "Essay 3: Researched Argument", type: "Assignment", d: D(13, 2), time: "09:30", w: 20, E: 8, known: "syl", late: "penalty", latePen: 10, dep: "rws", notes: "1,500 words, 4 sources"});
  items.push({c: "ENG 111", title: "Final Portfolio", type: "Project", d: D(15, 0), time: "09:30", w: 25, E: 5, known: "syl", late: "none"});
  return {
    id: "dana", name: "Dana Whitcomb", blurb: "Community-college accounting student (23) working overnight hotel front desk Thu-Sat; sleeps the mornings after. A SIMnet course with four tiny auto-graded items a week, two back-to-back 8-week accounting courses (the second shows up after break), one in-person writing class.",
    device: "phone", courses, items,
    prof: {stated: 2.5, hours: [3, 3, 2.5, 2.5, 1, 1, 3], openP: 0.8, openHour: [14.6, 15.6], wkendHour: [15, 16.5], eveP: 0.35, eveHour: [20.5, 21.5], comply: 0.8, logP: 0.4, markP: 0.9, addP: 0.85, ownHours: 0.2, horizon: 5, examLead: 4, prep: true, ability: 0.72, careful: 0.65},
    avail: {cfg: {dayStart: "08:00", dayEnd: "22:30", set: true}, blocks: [
      {id: "sleep", type: "protected", title: "Sleep after night shift", days: [FRI, SAT, SUN], start: "08:00", end: "14:30"},
      {id: "nap", type: "other", title: "Nap before night shift", days: [THU, FRI, SAT], start: "19:00", end: "22:30"}]},
    // a snow storm is forecast and the testing center closes (Exam 1 moves to the next Monday, announced two days ahead), and a flu in week 11
    surprises: [{kind: "move", key: "acc1ex1", by: 4, on: D(4, 1)}, {kind: "sick", from: D(11, 0), to: D(11, 2), f: 0.4}]
  };
}

module.exports = {personas3: [odette(), kenji(), wren(), mateo(), dana()]};
