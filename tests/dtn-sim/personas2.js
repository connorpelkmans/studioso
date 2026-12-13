// Round two of the Do This Next semester review: five more fictional students, each built to press on something the first
// five didn't (tests/dtn-sim/personas.js has the format). Same 15-week spring term.
"use strict";
const BREAK = 9;
const D = (w, k) => (w - 1) * 7 + k;
const MON = 1, TUE = 2, WED = 3, THU = 4, FRI = 5, SAT = 6, SUN = 0;
const weeks = (from, to, skip) => { const o = []; for (let w = from; w <= to; w++) if (w !== BREAK && !(skip || []).includes(w)) o.push(w); return o; };
const weekly = (list, f) => list.map((w, i) => f(w, i + 1)).filter(Boolean);

/* ---------------- 6. Devon Price: nursing junior, two 12-hour clinical days a week, care plans due the next morning ---------------- */
function devon(){
  const courses = [
    {code: "NURS 310", name: "Adult Health I", meet: [{kind: "Lecture", days: [MON, WED], start: "08:00", end: "10:50"}]},
    {code: "NURS 311", name: "Adult Health Clinical", meet: [{kind: "Lab", days: [TUE, THU], start: "06:30", end: "19:00"}]},
    {code: "NURS 320", name: "Pharmacology", meet: [{kind: "Lecture", days: [FRI], start: "09:00", end: "11:50"}]},
    {code: "NURS 330", name: "Health Assessment", meet: [{kind: "Lecture", days: [WED], start: "13:00", end: "15:50"}]}
  ];
  const items = [];
  // Adult Health: 5 unit exams (the course needs 78% to pass), weekly ATI practice quizzes, an evidence-based practice paper
  [3, 5, 7, 11, 13].forEach((w, i) => items.push({c: "NURS 310", title: `Adult Health Exam ${i + 1}`, type: "Exam", d: D(w, 0), time: "08:00", w: 12, E: 9, known: "syl", remote: "no"}));
  weekly(weeks(1, 14), (w, i) => ({c: "NURS 310", title: `ATI Practice Quiz ${i}`, type: "Quiz", d: D(w, 6), time: "23:59", w: 0.5, E: 0.75, known: "syl", late: "none", remote: "yes"})).forEach(x => items.push(x));
  items.push({key: "ebp", c: "NURS 310", title: "Evidence-Based Practice Paper", type: "Assignment", d: D(12, 4), time: "23:59", w: 10, E: 10, known: "syl", late: "penalty", latePen: 10, notes: "APA, 5 nursing-journal sources"});
  items.push({c: "NURS 310", title: "Adult Health Final (ATI)", type: "Exam", d: D(15, 1), time: "08:00", w: 22, E: 12, known: "syl", remote: "no"});
  // Clinical: a care plan after each clinical day, due 07:00 two days later; pass/fail-ish but graded
  weeks(2, 14).forEach(w => [TUE, THU].forEach(k => items.push({c: "NURS 311", title: `Care Plan wk${w}${k === TUE ? "a" : "b"}`, type: "Assignment", d: D(w, k === TUE ? 3 : 6), time: k === TUE ? "07:00" : "23:59", w: 2.5, E: 2.5, known: D(w, k - 1), late: "none"})));
  items.push({c: "NURS 311", title: "Clinical Reflection Journal", type: "Assignment", d: D(14, 4), time: "23:59", w: 15, E: 5, known: "syl", late: "penalty", latePen: 10});
  // Pharmacology: drug-card sets, dosage-calculation quizzes (must pass), 2 exams + final
  weekly(weeks(1, 13, [6, 12]), (w, i) => ({c: "NURS 320", title: `Drug Cards Set ${i}`, type: "Assignment", d: D(w, 4), time: "09:00", w: 1.5, E: 1.5, known: "syl", late: "penalty", latePen: 20})).forEach(x => items.push(x));
  [2, 4, 8, 10].forEach((w, i) => items.push({c: "NURS 320", title: `Dosage Calc Quiz ${i + 1}`, type: "Quiz", d: D(w, 4), time: "09:00", w: 3, E: 1.5, known: "syl", remote: "no"}));
  items.push({c: "NURS 320", title: "Pharm Exam 1", type: "Exam", d: D(6, 4), time: "09:00", w: 22, E: 9, known: "syl", remote: "no"});
  items.push({c: "NURS 320", title: "Pharm Exam 2", type: "Exam", d: D(12, 4), time: "09:00", w: 22, E: 9, known: "syl", remote: "no"});
  items.push({c: "NURS 320", title: "Pharm Final Exam", type: "Exam", d: D(15, 3), time: "09:00", w: 28, E: 12, known: "syl", remote: "no"});
  // Health Assessment: weekly documentation, a head-to-toe check-off, a written exam
  weekly(weeks(1, 12), (w, i) => ({c: "NURS 330", title: `SOAP Note ${i}`, type: "Assignment", d: D(w, 1), time: "23:59", w: 2, E: 1.25, known: "syl", late: "penalty", latePen: 10})).forEach(x => items.push(x));
  items.push({c: "NURS 330", title: "Head-to-Toe Check-Off", type: "Exam", d: D(10, 2), time: "13:00", w: 25, E: 6, known: "syl", remote: "no"});
  items.push({c: "NURS 330", title: "Health Assessment Final", type: "Exam", d: D(14, 2), time: "13:00", w: 30, E: 8, known: "syl", remote: "no"});
  items.push({c: "NURS 330", title: "Cultural Assessment Paper", type: "Assignment", d: D(7, 6), time: "23:59", w: 21, E: 6, known: "syl", late: "penalty", latePen: 10});
  return {
    id: "devon", name: "Devon Price", blurb: "Nursing junior. Two 12-hour clinical days (Tue, Thu) with almost no free time, care plans due the morning after, high-stakes exams (78% to pass). Organized, follows the plan, gets tired on clinical nights.",
    device: "phone", courses, items,
    prof: {stated: 3, hours: [3.5, 0.75, 3, 0.75, 3, 4, 4.5], openP: 0.9, openHour: [17, 18.5], eveP: 0.3, eveHour: [20.5, 21.5], comply: 0.85, logP: 0.6, markP: 0.95, addP: 0.95, ownHours: 0.2, horizon: 6, examLead: 6, prep: true, ability: 0.8, careful: 0.85},
    avail: {cfg: {dayStart: "06:00", dayEnd: "22:30", set: true}, blocks: []},
    surprises: [{kind: "score", title: "Adult Health Exam 1", by: -15}, {kind: "sick", from: D(8, 0), to: D(8, 2), f: 0.3}]
  };
}

/* ---------------- 7. Lena Fischer: engineering sophomore, big weekly problem sets, multi-week coding projects ---------------- */
function lena(){
  const courses = [
    {code: "PHYS 241", name: "Physics II: E&M", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "10:00", end: "10:50"}, {kind: "Lab", days: [TUE], start: "14:00", end: "16:50"}]},
    {code: "MATH 285", name: "Differential Equations", meet: [{kind: "Lecture", days: [TUE, THU], start: "09:30", end: "10:45"}]},
    {code: "CS 225", name: "Data Structures", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "13:00", end: "13:50"}]},
    {code: "ENG 100", name: "Engineering Orientation", meet: [{kind: "Lecture", days: [THU], start: "16:00", end: "16:50"}]}
  ];
  const items = [];
  weekly(weeks(1, 14), (w, i) => ({c: "PHYS 241", title: `E&M Problem Set ${i}`, type: "Assignment", d: D(w, 4), time: "17:00", w: 1.5, E: 5, known: "syl", late: "none"})).forEach(x => items.push(x));
  weekly(weeks(2, 13), (w, i) => ({c: "PHYS 241", title: `Physics Lab ${i} Report`, type: "Lab", d: D(w + 1, 0), time: "14:00", w: 1, E: 1.5, known: "syl", late: "penalty", latePen: 20})).forEach(x => items.push(x));
  items.push({c: "PHYS 241", title: "E&M Midterm 1", type: "Exam", d: D(5, 3), time: "19:00", w: 17, E: 8, known: "syl", remote: "no"});
  items.push({c: "PHYS 241", title: "E&M Midterm 2", type: "Exam", d: D(11, 3), time: "19:00", w: 17, E: 8, known: "syl", remote: "no"});
  items.push({c: "PHYS 241", title: "E&M Final Exam", type: "Exam", d: D(15, 2), time: "08:00", w: 26, E: 12, known: "syl", remote: "no"});
  weekly(weeks(1, 14), (w, i) => ({c: "MATH 285", title: `DiffEq WebHW ${i}`, type: "Assignment", d: D(w, 1), time: "09:00", w: 1, E: 1.5, known: "syl", late: "none"})).forEach(x => items.push(x));
  [4, 7, 12].forEach((w, i) => items.push({c: "MATH 285", title: `DiffEq Quiz ${i + 1}`, type: "Quiz", d: D(w, 3), time: "09:30", w: 5, E: 3, known: "syl", remote: "no"}));
  items.push({c: "MATH 285", title: "DiffEq Midterm", type: "Exam", d: D(8, 3), time: "09:30", w: 25, E: 8, known: "syl", remote: "no"});
  items.push({c: "MATH 285", title: "DiffEq Final", type: "Exam", d: D(15, 4), time: "13:30", w: 35, E: 10, known: "syl", remote: "no"});
  // CS: four machine problems (two weeks each, announced when released), weekly labs, two exams
  [[1, 3], [4, 6], [7, 10], [11, 13]].forEach(([a, b], i) => items.push({key: "mp" + (i + 1), c: "CS 225", title: `MP${i + 1}: ${["Linked Lists", "Trees", "Hashing", "Graphs"][i]}`, type: "Project", d: D(b, 0), time: "23:59", w: 9, E: 12 + i * 2, known: D(a, 0), late: "penalty", latePen: 10}));
  weekly(weeks(1, 14), (w, i) => ({c: "CS 225", title: `CS Lab ${i}`, type: "Lab", d: D(w, 6), time: "23:59", w: 1, E: 1, known: "syl", late: "none"})).forEach(x => items.push(x));
  items.push({c: "CS 225", title: "CS Exam 1", type: "Exam", d: D(6, 3), time: "19:00", w: 15, E: 6, known: "syl", remote: "no"});
  items.push({c: "CS 225", title: "CS Final Exam", type: "Exam", d: D(15, 0), time: "19:00", w: 25, E: 9, known: "syl", remote: "no"});
  weekly([2, 4, 6, 8, 10, 12], (w, i) => ({c: "ENG 100", title: `Orientation Reflection ${i}`, type: "Assignment", d: D(w, 3), time: "16:00", w: 15, E: 0.75, known: "syl", late: "penalty", latePen: 20})).forEach(x => items.push(x));
  return {
    id: "lena", name: "Lena Fischer", blurb: "Engineering sophomore. A 5-hour physics problem set every Friday, two-week coding projects that take 12-18h, evening midterms. Disciplined, opens the app every morning, sometimes underestimates coding projects.",
    device: "desktop", courses, items,
    prof: {stated: 4, hours: [4, 3, 4, 3.5, 2.5, 3, 5], openP: 0.95, openHour: [8, 9], eveP: 0.4, eveHour: [20, 21], comply: 0.8, logP: 0.8, markP: 0.95, addP: 1, ownHours: 0.4, ownBias: 0.7, horizon: 7, examLead: 6, prep: true, ability: 0.85, careful: 0.8},
    avail: {cfg: {dayStart: "08:00", dayEnd: "24:00", set: true}, blocks: [{id: "gym", type: "other", title: "Club volleyball", days: [TUE, THU], start: "19:00", end: "21:00"}]},
    surprises: [{kind: "move", key: "mp3", by: 3, on: D(9, 0)}, {kind: "extra", c: "PHYS 241", title: "Physics Makeup Lab", type: "Lab", d: D(10, 5), time: "17:00", E: 2, w: 1, on: D(10, 1), late: "none"}]
  };
}

/* ---------------- 8. Tomás Reyes: working parent, two online courses, an hour on weeknights ---------------- */
function tomas(){
  const courses = [
    {code: "BUS 210", name: "Principles of Management (online)", meet: []},
    {code: "ACCT 201", name: "Financial Accounting (online)", meet: []}
  ];
  const items = [];
  weeks(1, 14).forEach(w => {
    items.push({c: "BUS 210", title: `Discussion ${w}: Initial Post`, type: "Assignment", d: D(w, 3), time: "23:59", w: 1, E: 0.75, known: "syl", late: "penalty", latePen: 25});
    items.push({c: "BUS 210", title: `Discussion ${w}: Replies`, type: "Assignment", d: D(w, 6), time: "23:59", w: 0.75, E: 0.5, known: "syl", late: "penalty", latePen: 25});
    items.push({c: "ACCT 201", title: `Connect HW Ch. ${w}`, type: "Assignment", d: D(w, 6), time: "23:59", w: 1.5, E: 2, known: "syl", late: "penalty", latePen: 10});
    items.push({c: "ACCT 201", title: `SmartBook Ch. ${w}`, type: "Assignment", d: D(w, 2), time: "23:59", w: 0.5, E: 0.75, known: "syl", late: "none"});
  });
  [4, 8, 12].forEach((w, i) => items.push({c: "BUS 210", title: `Management Case Analysis ${i + 1}`, type: "Assignment", d: D(w, 6), time: "23:59", w: 10, E: 4, known: "syl", late: "penalty", latePen: 10}));
  items.push({key: "bplan", c: "BUS 210", title: "Final Project: Management Plan", type: "Project", d: D(15, 2), time: "23:59", w: 25, E: 12, known: "syl", late: "penalty", latePen: 10, notes: "10-page plan for a real local business"});
  items.push({c: "BUS 210", title: "BUS Midterm (online, timed)", type: "Exam", d: D(8, 6), time: "23:59", w: 15, E: 5, known: "syl", remote: "yes"});
  items.push({c: "ACCT 201", title: "Accounting Exam 1 (proctored online)", type: "Exam", d: D(5, 5), time: "21:00", w: 15, E: 6, known: "syl", remote: "no"});
  items.push({c: "ACCT 201", title: "Accounting Exam 2 (proctored online)", type: "Exam", d: D(10, 5), time: "21:00", w: 15, E: 6, known: "syl", remote: "no"});
  items.push({c: "ACCT 201", title: "Accounting Final (proctored online)", type: "Exam", d: D(15, 5), time: "21:00", w: 25, E: 9, known: "syl", remote: "no"});
  items.push({c: "ACCT 201", title: "Excel Practice Set", type: "Project", d: D(13, 6), time: "23:59", w: 8, E: 6, known: "syl", late: "penalty", latePen: 10});
  return {
    id: "tomas", name: "Tomás Reyes", blurb: "34, full-time warehouse supervisor and dad, two online courses. About an hour after the kids are asleep on weeknights, a long Saturday morning, little on Sunday. Very reliable but tired; opens the app at 21:00.",
    device: "phone", courses, items,
    prof: {stated: 1.5, hours: [1, 1, 1.25, 1, 0.5, 4, 1.5], openP: 0.85, openHour: [21, 21.3], wkendHour: [8, 9], eveP: 0, comply: 0.9, logP: 0.4, markP: 0.95, addP: 1, ownHours: 0, horizon: 7, examLead: 6, prep: false, ability: 0.78, careful: 0.9},
    avail: {cfg: {dayStart: "06:00", dayEnd: "23:00", set: true}, blocks: [
      {id: "job", type: "work", title: "Warehouse shift", days: [MON, TUE, WED, THU, FRI], start: "06:00", end: "15:30"},
      {id: "kids", type: "other", title: "Kids: dinner, homework, bedtime", days: [MON, TUE, WED, THU, FRI, SUN], start: "15:30", end: "20:45"}]},
    surprises: [{kind: "sick", from: D(6, 0), to: D(6, 4), f: 0.3}]
  };
}

/* ---------------- 9. Aisha Khan: high-school senior, two dual-credit college courses, track meets ---------------- */
function aisha(){
  const all5 = [MON, TUE, WED, THU, FRI];
  const courses = [
    {code: "AP CALC", name: "AP Calculus BC", meet: [{kind: "Lecture", days: all5, start: "08:00", end: "08:55"}], cats: [["Assignment", 15], ["Quiz", 25], ["Exam", 45], ["Final", 15]]},
    {code: "AP BIO", name: "AP Biology", meet: [{kind: "Lecture", days: all5, start: "09:00", end: "09:55"}], cats: [["Assignment", 15], ["Lab", 25], ["Exam", 45], ["Final", 15]]},
    {code: "GOV", name: "US Government", meet: [{kind: "Lecture", days: all5, start: "12:30", end: "13:25"}], cats: [["Assignment", 30], ["Quiz", 20], ["Project", 30], ["Final", 20]]},
    {code: "PSY 101", name: "Intro Psychology (college, dual credit)", meet: [{kind: "Lecture", days: [TUE, THU], start: "17:30", end: "18:45"}]},
    {code: "ENGL 102", name: "Composition II (college, dual credit)", meet: [{kind: "Lecture", days: [MON, WED], start: "17:30", end: "18:45"}]}
  ];
  const items = [];
  weeks(1, 14).forEach(w => [1, 3].forEach(k => items.push({c: "AP CALC", title: `Calc HW ${w}${k === 1 ? "a" : "b"}`, type: "Assignment", d: D(w, k), time: "08:00", E: 1, known: D(w, k) - 1, late: "penalty", latePen: 50})));
  weeks(2, 14, [4, 8, 12]).forEach(w => items.push({c: "AP CALC", title: `Calc Quiz wk${w}`, type: "Quiz", d: D(w, 4), time: "08:00", E: 1.5, known: D(w, 4) - 5, remote: "no"}));
  [4, 8, 12].forEach((w, i) => items.push({c: "AP CALC", title: `Calc Unit Test ${i + 1}`, type: "Exam", d: D(w, 4), time: "08:00", E: 5, known: D(w, 4) - 10, remote: "no"}));
  items.push({c: "AP CALC", title: "Calc Semester Final", type: "Exam", final: true, d: D(15, 1), time: "08:00", E: 7, known: "syl", remote: "no"});
  weekly(weeks(1, 14), (w, i) => ({c: "AP BIO", title: `Bio Reading Guide ${i}`, type: "Assignment", d: D(w, 2), time: "09:00", E: 1.25, known: "syl", late: "penalty", latePen: 20})).forEach(x => items.push(x));
  [3, 6, 10, 13].forEach((w, i) => items.push({c: "AP BIO", title: `AP Bio Lab Report ${i + 1}`, type: "Lab", d: D(w, 0), time: "09:00", E: 3, known: D(w, 0) - 7, late: "penalty", latePen: 10}));
  [5, 11].forEach((w, i) => items.push({c: "AP BIO", title: `AP Bio Unit Exam ${i + 1}`, type: "Exam", d: D(w, 3), time: "09:00", E: 6, known: D(w, 3) - 12, remote: "no"}));
  items.push({c: "AP BIO", title: "AP Bio Semester Final", type: "Exam", final: true, d: D(15, 2), time: "09:00", E: 7, known: "syl", remote: "no"});
  weekly(weeks(1, 14), (w, i) => ({c: "GOV", title: `Gov Current Events ${i}`, type: "Assignment", d: D(w, 4), time: "12:30", E: 0.5, known: "syl", late: "penalty", latePen: 50})).forEach(x => items.push(x));
  [3, 7, 11].forEach((w, i) => items.push({c: "GOV", title: `Gov Quiz ${i + 1}`, type: "Quiz", d: D(w, 2), time: "12:30", E: 1, known: D(w, 2) - 5, remote: "no"}));
  items.push({key: "civic", c: "GOV", title: "Civic Action Project", type: "Project", d: D(13, 4), time: "12:30", E: 10, known: D(6, 0), late: "penalty", latePen: 10});
  items.push({c: "GOV", title: "Gov Final", type: "Exam", final: true, d: D(15, 3), time: "12:30", E: 3, known: "syl", remote: "no"});
  weekly(weeks(1, 14), (w, i) => ({c: "PSY 101", title: `Psych LearnSmart ${i}`, type: "Assignment", d: D(w, 1), time: "17:30", w: 1, E: 0.75, known: "syl", late: "none"})).forEach(x => items.push(x));
  [4, 8, 12].forEach((w, i) => items.push({c: "PSY 101", title: `Psych Exam ${i + 1}`, type: "Exam", d: D(w, 3), time: "17:30", w: 20, E: 5, known: "syl", remote: "no"}));
  items.push({c: "PSY 101", title: "Psych Final", type: "Exam", d: D(15, 1), time: "17:30", w: 26, E: 6, known: "syl", remote: "no"});
  items.push({c: "ENGL 102", title: "Annotated Bibliography", type: "Assignment", d: D(5, 0), time: "17:30", w: 15, E: 6, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "ENGL 102", title: "Argument Essay Draft", type: "Assignment", d: D(8, 0), time: "17:30", w: 10, E: 5, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "ENGL 102", title: "Argument Essay Final", type: "Assignment", d: D(11, 0), time: "17:30", w: 25, E: 6, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "ENGL 102", title: "Multimodal Presentation", type: "Project", d: D(14, 2), time: "17:30", w: 20, E: 7, known: "syl", late: "none"});
  weekly(weeks(1, 14, [5, 8, 11]), (w, i) => ({c: "ENGL 102", title: `Reading Response ${i}`, type: "Assignment", d: D(w, 2), time: "17:30", w: 2.5, E: 0.75, known: "syl", late: "penalty", latePen: 20})).forEach(x => items.push(x));
  return {
    id: "aisha", name: "Aisha Khan", blurb: "High-school senior with two dual-credit college evening classes, track practice every weekday and meets on Saturdays. Bright and motivated, opens the app at night, most high-school work is due first period.",
    device: "phone", courses, items,
    prof: {stated: 2.5, hours: [1.75, 1.75, 1.75, 1.75, 2.5, 1, 4], openP: 0.85, openHour: [21, 22], eveP: 0, comply: 0.8, logP: 0.5, markP: 0.9, addP: 0.9, ownHours: 0.2, horizon: 5, examLead: 4, prep: false, ability: 0.88, careful: 0.75},
    avail: {cfg: {dayStart: "06:30", dayEnd: "23:30", set: true}, blocks: [
      {id: "school", type: "class", title: "School day", days: all5, start: "07:45", end: "15:00"},
      {id: "track", type: "other", title: "Track practice", days: all5, start: "15:15", end: "17:15"},
      {id: "meet", type: "other", title: "Track meet", days: [SAT], start: "07:00", end: "16:00"}]},
    surprises: [{kind: "extra", c: "AP BIO", title: "AP Bio Pop Quiz", type: "Quiz", d: D(7, 3), time: "09:00", E: 1, w: null, on: D(7, 1), remote: "no"}, {kind: "move", key: "civic", by: -3, on: D(11, 0)}]
  };
}

/* ---------------- 10. Ben Carter: senior with an honors thesis, works in short bursts, opens the app at odd hours ---------------- */
function ben(){
  const courses = [
    {code: "HIST 499", name: "Honors Thesis", meet: [{kind: "Lecture", days: [WED], start: "15:00", end: "16:00"}]},
    {code: "HIST 380", name: "Modern Japan", meet: [{kind: "Lecture", days: [TUE, THU], start: "11:00", end: "12:15"}]},
    {code: "ECON 202", name: "Macroeconomics", meet: [{kind: "Lecture", days: [MON, WED, FRI], start: "10:00", end: "10:50"}]},
    {code: "ART 110", name: "Intro to Photography", meet: [{kind: "Lab", days: [MON, WED], start: "13:00", end: "14:50"}]}
  ];
  const items = [];
  items.push({key: "prop", c: "HIST 499", title: "Thesis: Revised Proposal", type: "Assignment", d: D(2, 4), time: "17:00", w: 5, E: 4, known: "syl", late: "penalty", latePen: 5});
  items.push({key: "lit", c: "HIST 499", title: "Thesis: Literature Review", type: "Assignment", d: D(5, 4), time: "17:00", w: 10, E: 12, known: "syl", late: "penalty", latePen: 5});
  items.push({key: "ch1", c: "HIST 499", title: "Thesis: Chapter 1 Draft", type: "Assignment", d: D(8, 4), time: "17:00", w: 10, E: 14, known: "syl", late: "penalty", latePen: 5});
  items.push({key: "full", c: "HIST 499", title: "Thesis: Full Draft", type: "Project", d: D(12, 4), time: "17:00", w: 15, E: 20, known: "syl", late: "penalty", latePen: 5});
  items.push({key: "final", c: "HIST 499", title: "Thesis: Final Submission", type: "Project", d: D(15, 0), time: "17:00", w: 45, E: 14, known: "syl", late: "none"});
  items.push({c: "HIST 499", title: "Thesis Defense Slides", type: "Project", d: D(15, 3), time: "15:00", w: 15, E: 4, known: "syl", late: "none"});
  weekly(weeks(1, 14), (w, i) => ({c: "HIST 380", title: `Japan Reading Response ${i}`, type: "Assignment", d: D(w, 1), time: "11:00", w: 2, E: 1, known: "syl", late: "penalty", latePen: 50})).forEach(x => items.push(x));
  items.push({c: "HIST 380", title: "Japan Midterm Essay", type: "Assignment", d: D(7, 4), time: "23:59", w: 22, E: 7, known: "syl", late: "penalty", latePen: 10});
  items.push({c: "HIST 380", title: "Japan Final Exam", type: "Exam", d: D(15, 3), time: "11:00", w: 30, E: 6, known: "syl", remote: "no"});
  weekly(weeks(2, 14), (w, i) => ({c: "ECON 202", title: `Aplia Problem Set ${i}`, type: "Assignment", d: D(w, 6), time: "23:59", w: 1.5, E: 1.5, known: "syl", late: "none"})).forEach(x => items.push(x));
  items.push({c: "ECON 202", title: "Macro Midterm 1", type: "Exam", d: D(5, 2), time: "10:00", w: 20, E: 6, known: "syl", remote: "no"});
  items.push({c: "ECON 202", title: "Macro Midterm 2", type: "Exam", d: D(10, 2), time: "10:00", w: 20, E: 6, known: "syl", remote: "no"});
  items.push({c: "ECON 202", title: "Macro Final", type: "Exam", d: D(15, 4), time: "10:00", w: 30, E: 8, known: "syl", remote: "no"});
  weekly(weeks(2, 13, [9]), (w, i) => ({c: "ART 110", title: `Photo Assignment ${i}`, type: "Assignment", d: D(w, 0), time: "13:00", w: 5, E: 3, known: "syl", late: "penalty", latePen: 20})).forEach(x => items.push(x));
  items.push({c: "ART 110", title: "Final Photo Portfolio", type: "Project", d: D(15, 0), time: "13:00", w: 30, E: 8, known: "syl", late: "none"});
  return {
    id: "ben", name: "Ben Carter", blurb: "History senior writing an honors thesis (milestones all term, final worth 45%). ADHD: works in 30-60 minute bursts, opens the app at all hours, often goes his own way on fun work (photography), avoids the thesis.",
    device: "desktop", courses, items,
    prof: {stated: 3, hours: [2.5, 2, 2.5, 2, 1.5, 3, 3], openP: 0.75, openHour: [10, 23.5], eveP: 0.4, eveHour: [22, 23.5], comply: 0.6, logP: 0.3, markP: 0.85, addP: 0.85, ownHours: 0.3, ownBias: 0.3, horizon: 3, examLead: 3, prep: false, ability: 0.8, careful: 0.4, badDay: 0.15},
    avail: null,
    surprises: [{kind: "move", key: "full", by: 4, on: D(11, 0)}, {kind: "sick", from: D(4, 3), to: D(4, 6), f: 0.3}]
  };
}

module.exports = {personas2: [devon(), lena(), tomas(), aisha(), ben()]};
