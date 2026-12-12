// Five fictional students for the Do This Next semester review (tests/dtn-sim.e2e.js).
// A 15-week spring term from Monday 2027-01-11: week 9 is spring break, week 15 is finals.
// Each item is the truth the harness knows: its real weight (w, % of the course grade; null when the course grades by category),
// the hours it really takes this student (E: work for an assignment, study for an exam), when the student learns of it (known:
// "syl" for the syllabus, else the day it is announced), its late policy, and for exams and quizzes whether it's taken from home.
"use strict";
const START = "2027-01-11", WEEKS = 15, BREAK = 9;
// day number of week w (1-based), weekday k (0 = Monday ... 6 = Sunday)
const D = (w, k) => (w - 1) * 7 + k;
// JS getDay numbers for course meetings
const MON = 1, TUE = 2, WED = 3, THU = 4, FRI = 5, SAT = 6, SUN = 0;
const weeks = (from, to, skip) => { const o = []; for (let w = from; w <= to; w++) if (w !== BREAK && !(skip || []).includes(w)) o.push(w); return o; };
// a run of weekly items: f(w, i) returns the item for week w (i counts from 1)
const weekly = (list, f) => list.map((w, i) => f(w, i + 1)).filter(Boolean);

/* ---------------- 1. Maya Okafor: pre-nursing sophomore, CNA job, careful planner ---------------- */
function maya(){
  const courses = [
    {code: "BIO 202", name: "Anatomy & Physiology II", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "09:00", end: "09:50"}, {kind: "Lab", days: [TUE], start: "13:00", end: "15:50"}]},
    {code: "MICR 210", name: "Microbiology", meet: [{kind: "Lecture", days: [TUE, THU], start: "10:00", end: "11:15"}]},
    {code: "STAT 200", name: "Elementary Statistics", meet: [{kind: "Lecture", days: [MON, WED], start: "13:00", end: "14:15"}]},
    {code: "SOC 101", name: "Intro to Sociology (online)", meet: []}
  ];
  const items = [];
  // A&P II
  weekly(weeks(2, 13, [11]), (w, i) => ({c: "BIO 202", title: `Lab Report ${i}`, type: "Lab", d: D(w, 0), time: "23:59", w: 2, E: 2, known: "syl", late: "penalty", latePen: 10})).forEach(x => items.push(x));
  weekly(weeks(2, 14), (w, i) => ({c: "BIO 202", title: `Mastering A&P Ch. ${i + 14} Quiz`, type: "Quiz", d: D(w, 6), time: "23:59", w: 0.8, E: 0.75, known: "syl", late: "none", remote: "yes"})).forEach(x => items.push(x));
  items.push({c: "BIO 202", title: "Lecture Exam 1", type: "Exam", d: D(4, 4), time: "09:00", w: 12, E: 8, known: "syl", remote: "no"});
  items.push({c: "BIO 202", title: "Lab Practical 1", type: "Exam", d: D(7, 1), time: "13:00", w: 10, E: 6, known: "syl", remote: "no"});
  items.push({c: "BIO 202", title: "Lecture Exam 2", type: "Exam", d: D(8, 4), time: "09:00", w: 12, E: 8, known: "syl", remote: "no"});
  items.push({c: "BIO 202", title: "Lecture Exam 3", type: "Exam", d: D(12, 4), time: "09:00", w: 12, E: 8, known: "syl", remote: "no"});
  items.push({c: "BIO 202", title: "Lab Practical 2", type: "Exam", d: D(14, 1), time: "13:00", w: 10, E: 6, known: "syl", remote: "no"});
  items.push({c: "BIO 202", title: "A&P II Final Exam", type: "Exam", d: D(15, 2), time: "08:00", w: 14, E: 12, known: "syl", remote: "no"});
  // Microbiology
  weekly(weeks(2, 14), (w, i) => ({c: "MICR 210", title: `Micro Online Quiz ${i}`, type: "Quiz", d: D(w, 3), time: "23:59", w: 1, E: 0.75, known: "syl", late: "none", remote: "yes"})).forEach(x => items.push(x));
  items.push({c: "MICR 210", title: "Micro Exam 1", type: "Exam", d: D(5, 3), time: "10:00", w: 20, E: 9, known: "syl", remote: "no"});
  items.push({c: "MICR 210", title: "Micro Exam 2", type: "Exam", d: D(11, 3), time: "10:00", w: 20, E: 9, known: "syl", remote: "no"});
  items.push({key: "casestudy", c: "MICR 210", title: "Clinical Case Study Paper", type: "Assignment", d: D(10, 4), time: "23:59", w: 13, E: 11, known: "syl", late: "penalty", latePen: 5, notes: "2,000 words, APA, at least 5 peer-reviewed sources"});
  items.push({c: "MICR 210", title: "Unknown Organism Lab Report", type: "Lab", d: D(13, 4), time: "23:59", w: 10, E: 7, known: D(10, 1), late: "penalty", latePen: 10});
  items.push({c: "MICR 210", title: "Micro Final Exam", type: "Exam", d: D(15, 1), time: "10:00", w: 25, E: 12, known: "syl", remote: "no"});
  // Statistics
  weekly(weeks(1, 14), (w, i) => ({c: "STAT 200", title: `MyStatLab HW ${i}`, type: "Assignment", d: D(w, 6), time: "23:59", w: 1.25, E: 1.5, known: "syl", late: "none"})).forEach(x => items.push(x));
  items.push({c: "STAT 200", title: "Stats Midterm 1", type: "Exam", d: D(6, 2), time: "13:00", w: 20, E: 7, known: "syl", remote: "no"});
  items.push({c: "STAT 200", title: "Stats Midterm 2", type: "Exam", d: D(12, 2), time: "13:00", w: 20, E: 7, known: "syl", remote: "no"});
  items.push({c: "STAT 200", title: "Stats Data Project", type: "Project", d: D(13, 4), time: "23:59", w: 15, E: 9, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "STAT 200", title: "Stats Final Exam", type: "Exam", d: D(15, 0), time: "13:00", w: 30, E: 10, known: "syl", remote: "no"});
  // Sociology (online)
  weekly(weeks(1, 13), (w, i) => ({c: "SOC 101", title: `Discussion Post ${i}`, type: "Assignment", d: D(w, 2), time: "23:59", w: 1, E: 0.75, known: "syl", late: "penalty", latePen: 50})).forEach(x => items.push(x));
  items.push({c: "SOC 101", title: "Essay 1: The Sociological Imagination", type: "Assignment", d: D(6, 6), time: "23:59", w: 18, E: 6, known: "syl", late: "penalty", latePen: 10, notes: "1,200 words"});
  items.push({c: "SOC 101", title: "Essay 2: Inequality Research Essay", type: "Assignment", d: D(13, 6), time: "23:59", w: 25, E: 9, known: "syl", late: "penalty", latePen: 10, notes: "1,800 words, 4 sources"});
  items.push({c: "SOC 101", title: "SOC Take-Home Final", type: "Exam", d: D(15, 3), time: "23:59", w: 25, E: 5, known: "syl", remote: "yes"});
  return {
    id: "maya", name: "Maya Okafor", blurb: "Pre-nursing sophomore, 18 credits incl. A&P II and Micro, CNA job (weekend days + Wed evening). Careful, follows the plan, uses Exam Prep for big science exams.",
    device: "desktop", courses, items,
    prof: {stated: 3, hours: [4, 3, 1.5, 4, 3.5, 2, 2.5], openP: 0.9, openHour: [7.0, 7.6], eveP: 0.35, eveHour: [19.5, 20.5], comply: 0.85, logP: 0.75, markP: 0.95, addP: 0.95, ownHours: 0.35, horizon: 7, examLead: 7, prep: true, ability: 0.82, careful: 0.8},
    avail: {cfg: {dayStart: "07:00", dayEnd: "23:00", set: true}, blocks: [
      {id: "w1", type: "work", title: "CNA shift", days: [SAT, SUN], start: "07:00", end: "15:30"},
      {id: "w2", type: "work", title: "CNA shift", days: [WED], start: "16:00", end: "22:00"}]},
    surprises: [{kind: "sick", from: D(7, 2), to: D(7, 5), f: 0.3}, {kind: "move", key: "casestudy", by: 3, on: D(10, 0)}, {kind: "score", title: "Micro Exam 1", by: -18}]
  };
}

/* ---------------- 2. Jake Brennan: high-school junior, AP load, basketball, phone, procrastinator ---------------- */
function jake(){
  const all5 = [MON, TUE, WED, THU, FRI];
  const courses = [
    {code: "APUSH", name: "AP US History", meet: [{kind: "Lecture", days: all5, start: "07:50", end: "08:45"}], cats: [["Assignment", 20], ["Quiz", 15], ["Exam", 35], ["Project", 15], ["Final", 15]]},
    {code: "AP CHEM", name: "AP Chemistry", meet: [{kind: "Lecture", days: all5, start: "08:50", end: "09:45"}], cats: [["Assignment", 15], ["Lab", 20], ["Exam", 40], ["Quiz", 10], ["Final", 15]]},
    {code: "PRECALC", name: "Honors Precalculus", meet: [{kind: "Lecture", days: all5, start: "10:00", end: "10:55"}], cats: [["Assignment", 10], ["Quiz", 25], ["Exam", 50], ["Final", 15]]},
    {code: "ENG 11", name: "English 11 Honors", meet: [{kind: "Lecture", days: all5, start: "11:45", end: "12:40"}], cats: [["Assignment", 20], ["Quiz", 10], ["Project", 50], ["Final", 20]]},
    {code: "SPAN 3", name: "Spanish III", meet: [{kind: "Lecture", days: all5, start: "13:50", end: "14:45"}], cats: [["Assignment", 20], ["Quiz", 30], ["Exam", 30], ["Project", 20]]}
  ];
  const items = [];
  // APUSH: reading notes due Tue & Thu in class, reading quiz Fri, unit test every 3 weeks, 2 DBQ essays, final
  weeks(1, 14).forEach(w => { [1, 3].forEach(k => items.push({c: "APUSH", title: `AMSCO Reading Notes ${w}${k === 1 ? "a" : "b"}`, type: "Assignment", d: D(w, k), time: "07:50", E: 1.25, known: D(w, k) - 3, late: "penalty", latePen: 10})); });
  weeks(1, 14, [3, 6, 10, 13]).forEach(w => items.push({c: "APUSH", title: `APUSH Reading Quiz wk${w}`, type: "Quiz", d: D(w, 4), time: "07:50", E: 1, known: D(w, 4) - 4, remote: "no"}));
  [3, 6, 10, 13].forEach((w, i) => items.push({c: "APUSH", title: `APUSH Unit ${i + 3} Test`, type: "Exam", d: D(w, 3), time: "07:50", E: 4, known: D(w, 3) - 10, remote: "no"}));
  items.push({key: "dbq1", c: "APUSH", title: "DBQ Essay 1 (Take-Home)", type: "Project", d: D(5, 0), time: "07:50", E: 5, known: D(3, 0), late: "penalty", latePen: 10});
  items.push({c: "APUSH", title: "DBQ Essay 2 (Take-Home)", type: "Project", d: D(12, 0), time: "07:50", E: 5, known: D(10, 0), late: "penalty", latePen: 10});
  items.push({c: "APUSH", title: "APUSH Semester Final", type: "Exam", final: true, d: D(15, 1), time: "08:00", E: 6, known: "syl", remote: "no"});
  // AP Chem: problem set Mon, lab report a week after each lab (biweekly), quizzes, unit tests
  weeks(1, 14).forEach(w => items.push({c: "AP CHEM", title: `Problem Set ${w}`, type: "Assignment", d: D(w, 0), time: "08:50", E: 2, known: D(w, 0) - 5, late: "penalty", latePen: 20}));
  [2, 4, 6, 8, 11, 13].forEach((w, i) => items.push({c: "AP CHEM", title: `Lab Report: ${["Stoichiometry", "Titration", "Gas Laws", "Calorimetry", "Kinetics", "Equilibrium"][i]}`, type: "Lab", d: D(w + 1, 2), time: "08:50", E: 3, known: D(w, 2), late: "penalty", latePen: 10}));
  [2, 5, 8, 12].forEach(w => items.push({c: "AP CHEM", title: `Chem Quiz wk${w}`, type: "Quiz", d: D(w, 2), time: "08:50", E: 1.5, known: D(w, 2) - 5, remote: "no"}));
  [4, 7, 11, 14].forEach((w, i) => items.push({c: "AP CHEM", title: `AP Chem Unit ${i + 4} Test`, type: "Exam", d: D(w, 4), time: "08:50", E: 6, known: D(w, 4) - 10, remote: "no"}));
  items.push({c: "AP CHEM", title: "AP Chem Semester Final", type: "Exam", final: true, d: D(15, 2), time: "08:00", E: 7, known: "syl", remote: "no"});
  // Precalc: homework Mon/Wed/Fri due next class, quizzes every other Thu, tests
  weeks(1, 14).forEach(w => [0, 2, 4].forEach(k => items.push({c: "PRECALC", title: `Precalc HW ${w}.${k / 2 + 1}`, type: "Assignment", d: D(w, k) + (k === 4 ? 3 : 1), time: "10:00", E: 0.75, known: D(w, k), late: "none"})));
  [2, 4, 7, 10, 12].forEach(w => items.push({c: "PRECALC", title: `Precalc Quiz wk${w}`, type: "Quiz", d: D(w, 3), time: "10:00", E: 1.5, known: D(w, 3) - 5, remote: "no"}));
  [5, 8, 13].forEach((w, i) => items.push({c: "PRECALC", title: `Precalc Chapter ${i + 4} Test`, type: "Exam", d: D(w, 2), time: "10:00", E: 5, known: D(w, 2) - 9, remote: "no"}));
  items.push({c: "PRECALC", title: "Precalc Semester Final", type: "Exam", final: true, d: D(15, 3), time: "08:00", E: 7, known: "syl", remote: "no"});
  // English: reading journal Fri, reading quizzes, Gatsby essay, research paper in stages (all Project), final
  weeks(1, 14).forEach(w => items.push({c: "ENG 11", title: `Reading Journal ${w}`, type: "Assignment", d: D(w, 4), time: "11:45", E: 0.75, known: D(w, 0), late: "penalty", latePen: 10}));
  [2, 4, 6, 8].forEach((w, i) => items.push({c: "ENG 11", title: `Gatsby Reading Quiz Ch. ${i * 2 + 1}-${i * 2 + 2}`, type: "Quiz", d: D(w, 1), time: "11:45", E: 1.25, known: D(w, 1) - 6, remote: "no"}));
  items.push({c: "ENG 11", title: "Gatsby Literary Analysis Essay", type: "Project", d: D(7, 4), time: "11:45", E: 7, known: D(5, 0), late: "penalty", latePen: 10, notes: "4-5 pages"});
  items.push({key: "rp-topic", c: "ENG 11", title: "Research Paper: Topic Proposal", type: "Project", d: D(10, 1), time: "11:45", E: 1.5, known: D(8, 0), late: "penalty", latePen: 10});
  items.push({key: "rp-bib", c: "ENG 11", title: "Research Paper: Annotated Bibliography", type: "Project", d: D(11, 3), time: "11:45", E: 5, known: D(10, 1), late: "penalty", latePen: 10});
  items.push({key: "rp", c: "ENG 11", title: "Research Paper (Final Draft)", type: "Project", d: D(14, 4), time: "11:45", E: 14, known: D(10, 1), late: "penalty", latePen: 10, notes: "8-10 pages, MLA, 6 sources"});
  items.push({c: "ENG 11", title: "English Semester Final", type: "Exam", final: true, d: D(15, 4), time: "08:00", E: 4, known: "syl", remote: "no"});
  // Spanish: workbook Wed, vocab quiz Fri, unit tests, oral presentation
  weeks(1, 14).forEach(w => items.push({c: "SPAN 3", title: `Workbook pp. wk${w}`, type: "Assignment", d: D(w, 2), time: "13:50", E: 0.75, known: D(w, 0), late: "penalty", latePen: 20}));
  weeks(1, 14, [6, 12]).forEach(w => items.push({c: "SPAN 3", title: `Vocab Quiz wk${w}`, type: "Quiz", d: D(w, 4), time: "13:50", E: 0.75, known: D(w, 0), remote: "no"}));
  [6, 12].forEach((w, i) => items.push({c: "SPAN 3", title: `Spanish Unit ${i + 3} Test`, type: "Exam", d: D(w, 4), time: "13:50", E: 3, known: D(w, 4) - 8, remote: "no"}));
  items.push({c: "SPAN 3", title: "Oral Presentation: Mi Comunidad", type: "Project", d: D(11, 4), time: "13:50", E: 5, known: D(8, 0), late: "none", notes: "5-minute presentation"});
  return {
    id: "jake", name: "Jake Brennan", blurb: "High-school junior, 3 APs + honors, varsity basketball (practice 3:30-6 weekdays, games Tue/Fri), phone only, opens the app late at night, procrastinates, adds homework the day it's assigned (most of the time).",
    device: "phone", courses, items,
    prof: {stated: 2, hours: [2, 1.5, 2, 2, 1, 1.5, 3.5], openP: 0.65, openHour: [21.3, 22.4], eveP: 0, comply: 0.55, logP: 0.15, markP: 0.75, addP: 0.75, ownHours: 0, horizon: 2, examLead: 2, prep: false, ability: 0.75, careful: 0.3},
    avail: null,
    surprises: [{kind: "extra", c: "AP CHEM", title: "Chem Pop Quiz", type: "Quiz", d: D(9, 3) + 7, time: "08:50", E: 1, w: null, on: D(10, 2), remote: "no"}, {kind: "sick", from: D(6, 0), to: D(6, 2), f: 0.2}]
  };
}

/* ---------------- 3. Priya Raman: CS senior, capstone, heavy projects, TA job, logs everything ---------------- */
function priya(){
  const courses = [
    {code: "CS 490", name: "Senior Capstone", meet: [{kind: "Lecture", days: [THU], start: "14:00", end: "15:15"}]},
    {code: "CS 450", name: "Operating Systems", meet: [{kind: "Lecture", days: [TUE, THU], start: "09:30", end: "10:45"}]},
    {code: "CS 446", name: "Machine Learning", meet: [{kind: "Lecture", days: [MON, WED], start: "11:00", end: "12:15"}]},
    {code: "PHIL 315", name: "Technology Ethics", meet: [{kind: "Lecture", days: [MON], start: "09:00", end: "11:30"}]}
  ];
  const items = [];
  items.push({key: "prop", c: "CS 490", title: "Capstone Project Proposal", type: "Assignment", d: D(2, 4), time: "23:59", w: 10, E: 6, known: "syl", late: "penalty", latePen: 10});
  items.push({key: "design", c: "CS 490", title: "Capstone Design Document", type: "Assignment", d: D(5, 4), time: "23:59", w: 15, E: 13, known: "syl", late: "penalty", latePen: 10, dep: "prop"});
  items.push({key: "demo1", c: "CS 490", title: "Sprint 1 Demo", type: "Project", d: D(7, 3), time: "14:00", w: 10, E: 15, known: "syl", late: "none"});
  items.push({key: "demo2", c: "CS 490", title: "Sprint 2 Demo", type: "Project", d: D(11, 3), time: "14:00", w: 10, E: 15, known: "syl", late: "none"});
  items.push({c: "CS 490", title: "Sprint 3 Demo", type: "Project", d: D(13, 3), time: "14:00", w: 10, E: 12, known: "syl", late: "none"});
  items.push({c: "CS 490", title: "Mid-term Peer Evaluation", type: "Assignment", d: D(7, 6), time: "23:59", w: 2.5, E: 0.5, known: D(7, 0), late: "none"});
  items.push({c: "CS 490", title: "Capstone Final Demo & Report", type: "Project", d: D(15, 0), time: "10:00", w: 30, E: 24, known: "syl", late: "none"});
  items.push({c: "CS 490", title: "Final Peer Evaluation", type: "Assignment", d: D(15, 4), time: "23:59", w: 2.5, E: 0.5, known: D(14, 0), late: "none"});
  items.push({c: "CS 450", title: "Project 1: Unix Shell", type: "Project", d: D(3, 4), time: "23:59", w: 12, E: 13, known: "syl", late: "penalty", latePen: 10, hard: true});
  items.push({c: "CS 450", title: "Project 2: Thread Library", type: "Project", d: D(6, 4), time: "23:59", w: 12, E: 18, known: "syl", late: "penalty", latePen: 10, hard: true});
  items.push({key: "p3", c: "CS 450", title: "Project 3: Virtual Memory", type: "Project", d: D(10, 4), time: "23:59", w: 12, E: 20, known: "syl", late: "penalty", latePen: 10, hard: true});
  items.push({c: "CS 450", title: "Project 4: File System", type: "Project", d: D(14, 4), time: "23:59", w: 12, E: 18, known: "syl", late: "penalty", latePen: 10, hard: true});
  items.push({c: "CS 450", title: "OS Midterm", type: "Exam", d: D(8, 1), time: "09:30", w: 25, E: 10, known: "syl", remote: "no"});
  items.push({c: "CS 450", title: "OS Final Exam", type: "Exam", d: D(15, 3), time: "09:00", w: 27, E: 12, known: "syl", remote: "no"});
  weekly([2, 3, 5, 6, 8, 10, 11, 13], (w, i) => ({c: "CS 446", title: `ML Problem Set ${i}`, type: "Assignment", d: D(w, 2), time: "23:59", w: 3.125, E: 5, known: "syl", late: "penalty", latePen: 20, hard: i >= 4})).forEach(x => items.push(x));
  items.push({c: "CS 446", title: "ML Midterm", type: "Exam", d: D(7, 2), time: "11:00", w: 25, E: 10, known: "syl", remote: "no"});
  items.push({c: "CS 446", title: "ML Final Project Proposal", type: "Assignment", d: D(10, 2), time: "23:59", w: 5, E: 3, known: "syl", late: "penalty", latePen: 20});
  items.push({c: "CS 446", title: "ML Final Project Report", type: "Project", d: D(15, 4), time: "23:59", w: 25, E: 22, known: "syl", late: "none"});
  weekly(weeks(2, 14), (w, i) => ({c: "PHIL 315", title: `Reading Response ${i}`, type: "Assignment", d: D(w, 0), time: "09:00", w: 1, E: 1.5, known: "syl", late: "none", notes: "about 30 pages of reading, then a 300-word response"})).forEach(x => items.push(x));
  items.push({c: "PHIL 315", title: "Midterm Essay: Algorithmic Fairness", type: "Assignment", d: D(8, 6), time: "23:59", w: 25, E: 8, known: "syl", late: "penalty", latePen: 5, notes: "2,500 words"});
  items.push({c: "PHIL 315", title: "Ethics Case Presentation", type: "Assignment", d: D(12, 0), time: "09:00", w: 15, E: 5, known: "syl", late: "none", notes: "10-minute presentation"});
  items.push({c: "PHIL 315", title: "Final Essay", type: "Assignment", d: D(15, 2), time: "23:59", w: 35, E: 12, known: "syl", late: "penalty", latePen: 5, notes: "4,000 words"});
  return {
    id: "priya", name: "Priya Raman", blurb: "CS senior: capstone, Operating Systems (4 hard projects), Machine Learning, Tech Ethics. TA (Tue/Thu afternoons). Logs everything with Focus, types her own (optimistic) estimates.",
    device: "desktop", courses, items,
    prof: {stated: 4, hours: [5, 3.5, 5, 3.5, 4.5, 4, 5.5], openP: 0.92, openHour: [9.5, 10.5], eveP: 0.5, eveHour: [20, 21.5], comply: 0.75, logP: 0.9, markP: 0.98, addP: 1, ownHours: 0.8, ownBias: 0.6, horizon: 10, examLead: 6, prep: true, ability: 0.85, careful: 0.9},
    avail: {cfg: {dayStart: "08:00", dayEnd: "24:00", set: true}, blocks: [{id: "ta", type: "work", title: "TA office hours + grading", days: [TUE, THU], start: "15:30", end: "18:00"}]},
    surprises: [{kind: "move", key: "p3", by: 7, on: D(9, 2)}, {kind: "move", key: "demo2", by: -2, on: D(10, 0)}]
  };
}

/* ---------------- 4. Marcus Lee: community college, 34, full-time job, two kids, evenings only ---------------- */
function marcus(){
  const courses = [
    {code: "ENG 101", name: "English Composition I (online)", meet: []},
    {code: "MAT 121", name: "College Algebra (hybrid)", meet: [{kind: "Lecture", days: [TUE], start: "18:30", end: "20:00"}]},
    {code: "PSY 101", name: "Intro to Psychology (online)", meet: []}
  ];
  const items = [];
  weekly(weeks(1, 13), (w, i) => ({c: "ENG 101", title: `Discussion ${i}: Initial Post`, type: "Assignment", d: D(w, 3), time: "23:59", w: 1.5, E: 1, known: "syl", late: "penalty", latePen: 10})).forEach(x => items.push(x));
  weekly(weeks(1, 13), (w, i) => ({c: "ENG 101", title: `Discussion ${i}: Two Replies`, type: "Assignment", d: D(w, 6), time: "23:59", w: 0.5, E: 0.5, known: "syl", late: "penalty", latePen: 10})).forEach(x => items.push(x));
  items.push({c: "ENG 101", title: "Essay 1: Narrative", type: "Assignment", d: D(4, 6), time: "23:59", w: 12, E: 6, known: "syl", late: "penalty", latePen: 10, notes: "1,000 words"});
  items.push({key: "e2o", c: "ENG 101", title: "Essay 2 Outline", type: "Assignment", d: D(6, 6), time: "23:59", w: 2, E: 1.5, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "ENG 101", title: "Essay 2: Argument", type: "Assignment", d: D(8, 6), time: "23:59", w: 15, E: 8, known: "syl", late: "penalty", latePen: 10, notes: "1,500 words, 3 sources", dep: "e2o"});
  items.push({key: "e3b", c: "ENG 101", title: "Essay 3 Annotated Bibliography", type: "Assignment", d: D(11, 6), time: "23:59", w: 5, E: 4, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "ENG 101", title: "Essay 3: Research Essay", type: "Assignment", d: D(13, 6), time: "23:59", w: 20, E: 12, known: "syl", late: "penalty", latePen: 10, notes: "2,000 words, MLA, 5 sources", dep: "e3b"});
  items.push({c: "ENG 101", title: "Final Portfolio & Reflection", type: "Assignment", d: D(15, 2), time: "23:59", w: 15, E: 5, known: "syl", late: "none"});
  weeks(1, 14).forEach(w => [1, 4].forEach((k, j) => items.push({c: "MAT 121", title: `MyMathLab ${w}.${j + 1}`, type: "Assignment", d: D(w, k), time: "23:59", w: 0.8, E: 1.25, known: "syl", late: "penalty", latePen: 20})));
  [2, 4, 6, 10, 12, 14].forEach((w, i) => items.push({c: "MAT 121", title: `Online Quiz ${i + 1}`, type: "Quiz", d: D(w, 6), time: "23:59", w: 2.5, E: 1, known: "syl", late: "none", remote: "yes"}));
  items.push({c: "MAT 121", title: "Proctored Midterm", type: "Exam", d: D(8, 5), time: "10:00", w: 25, E: 8, known: "syl", remote: "no"});
  items.push({c: "MAT 121", title: "Proctored Final Exam", type: "Exam", d: D(15, 5), time: "10:00", w: 35, E: 10, known: "syl", remote: "no"});
  weekly(weeks(1, 14), (w, i) => ({c: "PSY 101", title: `Chapter ${i} Quiz`, type: "Quiz", d: D(w, 0) + 7, time: "23:59", w: 1.5, E: 1.25, known: "syl", late: "none", remote: "yes"})).forEach(x => items.push(x));
  weekly(weeks(1, 13), (w, i) => ({c: "PSY 101", title: `PSY Discussion ${i}`, type: "Assignment", d: D(w, 2), time: "23:59", w: 1, E: 0.75, known: "syl", late: "penalty", latePen: 20})).forEach(x => items.push(x));
  items.push({c: "PSY 101", title: "Online Exam 1 (Ch. 1-6)", type: "Exam", d: D(6, 6), time: "23:59", w: 15, E: 5, known: "syl", remote: "yes"});
  items.push({c: "PSY 101", title: "Research Paper: Memory & Sleep", type: "Assignment", d: D(12, 6), time: "23:59", w: 25, E: 10, known: "syl", late: "penalty", latePen: 10, notes: "5 pages APA, 4 peer-reviewed sources"});
  items.push({c: "PSY 101", title: "Online Exam 2 (Ch. 7-14)", type: "Exam", d: D(15, 4), time: "23:59", w: 20, E: 6, known: "syl", remote: "yes"});
  return {
    id: "marcus", name: "Marcus Lee", blurb: "Returning community-college student (34), works 8:30-5 Mon-Fri, two kids (protected 5:30-8:30 PM), 3 courses (2 fully online). Studies after 8:30 PM and on weekends; time is the binding constraint.",
    device: "desktop", courses, items,
    prof: {stated: 2, hours: [1.5, 1, 1.5, 1.5, 1, 4, 4.5], openP: 0.8, openHour: [20.6, 21.0], wkendHour: [9, 10], eveP: 0, comply: 0.85, logP: 0.5, markP: 0.9, addP: 1, ownHours: 0, horizon: 5, examLead: 5, prep: false, ability: 0.7, careful: 0.7},
    avail: {cfg: {dayStart: "06:30", dayEnd: "23:30", set: true}, blocks: [
      {id: "job", type: "work", title: "Work", days: [MON, TUE, WED, THU, FRI], start: "08:30", end: "17:00"},
      {id: "kids", type: "protected", title: "Kids: dinner, homework, bed", days: [0, 1, 2, 3, 4, 5, 6], start: "17:30", end: "20:30"}]},
    surprises: [{kind: "sick", from: D(10, 0), to: D(10, 4), f: 0.2}, {kind: "sick", from: D(12, 0), to: D(12, 3), f: 0.5}]
  };
}

/* ---------------- 5. Sofia Marin: first-year, inconsistent, falls behind, struggles in Calc ---------------- */
function sofia(){
  const courses = [
    {code: "BIO 110", name: "Principles of Biology", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "10:00", end: "10:50"}, {kind: "Lab", days: [THU], start: "14:00", end: "16:50"}]},
    {code: "MATH 151", name: "Calculus I", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "11:00", end: "11:50"}, {kind: "Recitation", days: [TUE], start: "09:00", end: "09:50"}]},
    {code: "PSYC 100", name: "General Psychology", meet: [{kind: "Lecture", days: [TUE, THU], start: "12:30", end: "13:45"}]},
    {code: "WRIT 101", name: "First-Year Writing", meet: [{kind: "Lecture", days: [MON, WED], start: "14:00", end: "15:15"}]}
  ];
  const items = [];
  weekly(weeks(2, 13), (w, i) => ({c: "BIO 110", title: `Prelab Quiz ${i}`, type: "Quiz", d: D(w, 3), time: "12:00", w: 1, E: 0.5, known: "syl", late: "none", remote: "yes"})).forEach(x => items.push(x));
  weekly(weeks(2, 12), (w, i) => ({c: "BIO 110", title: `Lab Report ${i}`, type: "Lab", d: D(w + (w === 8 ? 2 : 1), 2), time: "23:59", w: 2.5, E: 2.5, known: "syl", late: "penalty", latePen: 10})).forEach(x => items.push(x));
  items.push({c: "BIO 110", title: "Bio Exam 1", type: "Exam", d: D(5, 4), time: "10:00", w: 15, E: 7, known: "syl", remote: "no"});
  items.push({c: "BIO 110", title: "Bio Exam 2", type: "Exam", d: D(10, 4), time: "10:00", w: 15, E: 7, known: "syl", remote: "no"});
  items.push({c: "BIO 110", title: "Bio Final Exam", type: "Exam", d: D(15, 1), time: "10:00", w: 25, E: 10, known: "syl", remote: "no"});
  weeks(1, 14).forEach(w => [1, 4].forEach((k, j) => items.push({c: "MATH 151", title: `WebAssign ${w}.${j + 1}`, type: "Assignment", d: D(w, k), time: "23:59", w: 0.5, E: 1.75, known: "syl", late: "none"})));
  weeks(2, 13, [4, 8, 12]).forEach(w => items.push({c: "MATH 151", title: `Recitation Quiz wk${w}`, type: "Quiz", d: D(w, 1), time: "09:00", w: 1.5, E: 1, known: "syl", remote: "no"}));
  [4, 8, 12].forEach((w, i) => items.push({c: "MATH 151", title: `Calc Exam ${i + 1}`, type: "Exam", d: D(w, 2), time: "19:00", w: 15, E: 9, known: "syl", remote: "no"}));
  items.push({c: "MATH 151", title: "Calc Final Exam", type: "Exam", d: D(15, 3), time: "08:00", w: 25, E: 12, known: "syl", remote: "no"});
  weekly(weeks(1, 14), (w, i) => ({c: "PSYC 100", title: `LaunchPad Quiz ${i}`, type: "Quiz", d: D(w, 6), time: "23:59", w: 1, E: 0.75, known: "syl", late: "none", remote: "yes"})).forEach(x => items.push(x));
  [4, 7, 11, 15].forEach((w, i) => items.push({c: "PSYC 100", title: `Psych Exam ${i + 1}`, type: "Exam", d: D(w, w === 15 ? 4 : 3), time: "12:30", w: 22, E: 6, known: "syl", remote: "no"}));
  items.push({key: "d1", c: "WRIT 101", title: "Essay 1 Draft", type: "Assignment", d: D(3, 2), time: "14:00", w: 2, E: 3, known: "syl", late: "penalty", latePen: 5});
  items.push({key: "pr1", c: "WRIT 101", title: "Essay 1 Peer Review", type: "Assignment", d: D(4, 0), time: "14:00", w: 2, E: 1, known: "syl", late: "none", dep: "d1"});
  items.push({key: "f1", c: "WRIT 101", title: "Essay 1 Final (Personal Narrative)", type: "Assignment", d: D(5, 2), time: "23:59", w: 10, E: 4, known: "syl", late: "penalty", latePen: 5, dep: "pr1"});
  items.push({key: "d2", c: "WRIT 101", title: "Essay 2 Draft", type: "Assignment", d: D(8, 2), time: "14:00", w: 2, E: 4, known: "syl", late: "penalty", latePen: 5});
  items.push({key: "pr2", c: "WRIT 101", title: "Essay 2 Peer Review", type: "Assignment", d: D(10, 0), time: "14:00", w: 2, E: 1, known: "syl", late: "none", dep: "d2"});
  items.push({key: "f2", c: "WRIT 101", title: "Essay 2 Final (Rhetorical Analysis)", type: "Assignment", d: D(11, 2), time: "23:59", w: 15, E: 6, known: "syl", late: "penalty", latePen: 5, dep: "pr2"});
  weekly(weeks(2, 12), (w, i) => ({c: "WRIT 101", title: `Reading Reflection ${i}`, type: "Assignment", d: D(w, 0), time: "14:00", w: 1, E: 0.75, known: "syl", late: "penalty", latePen: 50})).forEach(x => items.push(x));
  items.push({c: "WRIT 101", title: "Final Portfolio", type: "Project", d: D(15, 2), time: "23:59", w: 40, E: 11, known: "syl", late: "penalty", latePen: 5, notes: "revised essays + 1,500-word reflective cover letter"});
  return {
    id: "sofia", name: "Sofia Marín", blurb: "First-year, undeclared. Inconsistent: skips the app for days, says 3h a day but averages ~1.5h, falls behind, weak in Calc (failing after Exam 1). Writing course accepts late work with a 5%/day penalty.",
    device: "phone", courses, items,
    prof: {stated: 3, hours: [2, 1.5, 2, 1, 1, 0.5, 2.5], openP: 0.55, openHour: [12, 23], eveP: 0, comply: 0.6, logP: 0.3, markP: 0.75, addP: 0.6, ownHours: 0, horizon: 2, examLead: 2, prep: false, ability: 0.6, careful: 0.3, badDay: 0.3},
    avail: null,
    surprises: [{kind: "sick", from: D(7, 0), to: D(7, 4), f: 0.25}, {kind: "score", title: "Calc Exam 1", by: -25}]
  };
}

const personas = [maya(), jake(), priya(), marcus(), sofia()].concat(require("./personas2").personas2);
// held-out students (personas3.js): not in the default list, run with DTN_HELDOUT=1
const heldOut = require("./personas3").personas3;
personas.concat(heldOut).forEach(p => p.items.forEach((it, i) => { it.key = it.key || p.id + i; it.exam = it.type === "Exam" || it.type === "Quiz"; }));
module.exports = {personas, heldOut, START, WEEKS, BREAK, D};
