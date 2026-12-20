// Student personas for tests/student-sim.e2e.js: 20 fictional students, each with a realistic ~15-week term.
// Everything is deterministic (seeded by the student id) so a run can be repeated.
//
// Day indexes: day 0 is the term's first Monday. dow: 1 = Monday ... 7 = Sunday (ISO). A due on (week w, dow k) is day w*7 + k - 1.
// Each item is the ground truth the harness knows and the app may or may not:
//   {key, course, title, type (the app's type), cat (grading category), w (% of the course grade), d (due day), time ("HH:MM" or ""),
//    effort (true hours of work; for exams and quizzes the study hours a well-prepared student puts in), known ("syl": in the
//    syllabus the student imported on day 0, or a number: announced that many days before it's due), phrase (how the student would
//    type it into the quick-add bar when it's announced), big (an exam, paper or project worth watching for warnings)}

const SPRING = "2027-01-11", FALL = "2027-08-23";
const WEEKS = 15;

// mulberry32
function rng(seed){ let a = 0; for (const ch of String(seed)) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const DOW = ["", "mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const day = (w, dow) => w * 7 + dow - 1;

// A course builder. cats: {catName: [percent, appType]} (appType "Final" means the final exam on its own)
function course(code, name, nick, meet, cats, o = {}){
  return Object.assign({code, name, nick, meet, cats, items: [], mode: o.mode || "items", goal: o.goal || null, credits: o.credits || 3, online: !!o.online}, o);
}
// Adds a run of weekly items to a course
function weekly(c, o){
  const out = [];
  (o.weeks || []).forEach((w, i) => {
    const n = (o.start || 1) + i;
    out.push({title: o.title(n), type: o.type, cat: o.cat, d: day(w, o.dow), time: o.time || "", effort: Array.isArray(o.effort) ? o.effort : [o.effort, o.effort], known: o.known == null ? "syl" : o.known, phrase: o.phrase ? o.phrase(n) : null, big: !!o.big, n, pages: o.pages || null, ungradedItem: !!o.ungradedItem});
  });
  c.items.push(...out);
  return c;
}
function one(c, o){ c.items.push({title: o.title, type: o.type, cat: o.cat, d: o.d != null ? o.d : day(o.w, o.dow), time: o.time || "", effort: Array.isArray(o.effort) ? o.effort : [o.effort, o.effort], known: o.known == null ? "syl" : o.known, phrase: o.phrase || null, big: o.big != null ? o.big : (o.type === "Exam" || o.type === "Project"), drafts: o.drafts || null, pages: o.pages || null, ungradedItem: !!o.ungradedItem}); return c; }
const range = (a, b, step = 1) => { const r = []; for (let i = a; i <= b; i += step) r.push(i); return r; };
// weeks with class (spring break in week 8 for spring terms, fall break in week 7 for fall ones)
const noBreak = (ws, brk) => ws.filter(w => w !== brk);

/* ---------- the 20 students ---------- */
function build(){
  const P = [];
  const S = SPRING, F = FALL, SB = 8, FB = 7;

  // 1. Maya Chen: pre-med sophomore, planner, Pro, desktop
  {
    const bio = course("BIO 201", "Cell and Molecular Biology", "bio", [[1, 3, 5], "09:00", "09:50"], {Homework: [15, "Assignment"], Quizzes: [10, "Quiz"], Labs: [15, "Lab"], Midterms: [30, "Exam"], Final: [30, "Final"]}, {mode: "cats", goal: 93});
    weekly(bio, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "Homework", dow: 5, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2, 3]});
    weekly(bio, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 3, time: "09:00", weeks: [2, 4, 6, 10, 12], effort: [1.5, 2], known: 5, phrase: n => `bio quiz ${n} DAY 9am`});
    weekly(bio, {title: n => `Lab Report ${n}`, type: "Lab", cat: "Labs", dow: 2, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [3, 4]});
    one(bio, {title: "Midterm Exam 1", type: "Exam", cat: "Midterms", w: 5, dow: 3, time: "09:00", effort: [8, 10]});
    one(bio, {title: "Midterm Exam 2", type: "Exam", cat: "Midterms", w: 11, dow: 3, time: "09:00", effort: [8, 10]});
    one(bio, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 4, time: "08:00", effort: [12, 14]});
    const chem = course("CHEM 231", "Organic Chemistry I", "orgo", [[2, 4], "11:00", "12:15"], {Homework: [10, "Assignment"], Quizzes: [10, "Quiz"], Exams: [45, "Exam"], Final: [35, "Final"]}, {mode: "cats", goal: 90});
    weekly(chem, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2.5, 3.5]});
    weekly(chem, {title: n => `Reaction Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 4, time: "11:00", weeks: [3, 5, 9, 11], effort: [1.5, 2.5], known: 7, phrase: n => `orgo quiz ${n} on DAY`});
    one(chem, {title: "Exam 1", type: "Exam", cat: "Exams", w: 4, dow: 4, time: "11:00", effort: [9, 12]});
    one(chem, {title: "Exam 2", type: "Exam", cat: "Exams", w: 7, dow: 4, time: "11:00", effort: [9, 12]});
    one(chem, {title: "Exam 3", type: "Exam", cat: "Exams", w: 12, dow: 4, time: "11:00", effort: [9, 12]});
    one(chem, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 2, time: "10:30", effort: [14, 16]});
    const phys = course("PHYS 121", "Physics for Life Sciences", "phys", [[1, 3], "13:00", "14:15"], {Homework: [20, "Assignment"], Labs: [15, "Lab"], Midterm: [30, "Exam"], Final: [35, "Final"]}, {mode: "items"});
    weekly(phys, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 4, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2, 3]});
    weekly(phys, {title: n => `Lab ${n} Worksheet`, type: "Lab", cat: "Labs", dow: 5, time: "17:00", weeks: [2, 3, 5, 7, 10, 12], effort: [1.5, 2]});
    one(phys, {title: "Midterm", type: "Exam", cat: "Midterm", w: 7, dow: 1, time: "13:00", effort: [8, 10]});
    one(phys, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 5, time: "13:00", effort: [10, 12]});
    const psy = course("PSYC 101", "Introduction to Psychology", "psych", [[2, 4], "14:00", "15:15"], {Reading: [10, "Reading"], Discussion: [15, "Other"], Paper: [20, "Assignment"], Exams: [55, "Exam"]}, {mode: "items"});
    weekly(psy, {title: n => `Chapter ${n} Reading`, type: "Reading", cat: "Reading", dow: 2, weeks: noBreak(range(1, 13), SB), effort: [1, 1.5]});
    weekly(psy, {title: n => `Discussion Post ${n}`, type: "Other", cat: "Discussion", dow: 7, time: "23:59", weeks: noBreak(range(1, 12), SB), effort: [0.75, 1], known: 6, phrase: n => `psych discussion post ${n} due DAY`});
    one(psy, {title: "Research Summary Paper", type: "Assignment", cat: "Paper", w: 10, dow: 5, time: "23:59", effort: [8, 10], big: true});
    one(psy, {title: "Exam 1", type: "Exam", cat: "Exams", w: 5, dow: 4, time: "14:00", effort: [5, 6]});
    one(psy, {title: "Exam 2", type: "Exam", cat: "Exams", w: 10, dow: 4, time: "14:00", effort: [5, 6]});
    one(psy, {title: "Final Exam", type: "Exam", cat: "Exams", w: 14, dow: 3, time: "14:00", effort: [6, 8]});
    P.push({id: "maya", name: "Maya Chen", blurb: "Pre-med sophomore (biology, organic chemistry, physics, psych). Plans ahead, uses every study tool.", level: "college", start: S, brk: SB, device: "desktop", plan: "pro",
      courses: [bio, chem, phys, psy],
      prof: {style: "planner", open: 0.95, openHour: [19, 21], hours: [4, 3.5, 3, 3.5, 3, 2, 3, 4.5].slice(1), stated: 3.5, comply: 0.85, log: 0.8, focus: 0.35, markDone: 0.95, grade: 0.95, fc: 0.9, prep: 0.9, ws: 0.6, ai: 0.5, careful: 0.9, ability: 0.88, eff: 1.0, adjustToday: 0.6},
      surprises: [{kind: "popquiz", course: "BIO 201", d: day(7, 1), title: "Pop Quiz", w: 2, phrase: "bio pop quiz tomorrow", lead: 1}]});
  }

  // 2. Jordan Reyes: community college, part-time job (Tue/Thu/Sat evenings), free, phone
  {
    const eng = course("ENGL 101", "College Composition I", "english", [[1, 3], "08:00", "09:15"], {Journals: [15, "Other"], Essays: [60, "Assignment"], Final: [25, "Project"]}, {mode: "items"});
    weekly(eng, {title: n => `Journal Entry ${n}`, type: "Other", cat: "Journals", dow: 5, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1], known: 5, phrase: n => `english journal ${n} due DAY`});
    one(eng, {title: "Narrative Essay", type: "Assignment", cat: "Essays", w: 4, dow: 5, time: "23:59", effort: [6, 8], big: true});
    one(eng, {title: "Argumentative Essay", type: "Assignment", cat: "Essays", w: 9, dow: 5, time: "23:59", effort: [9, 12], big: true});
    one(eng, {title: "Research Essay", type: "Assignment", cat: "Essays", w: 13, dow: 5, time: "23:59", effort: [12, 15], big: true});
    one(eng, {title: "Final Portfolio", type: "Project", cat: "Final", w: 14, dow: 4, time: "23:59", effort: [6, 8], big: true});
    const math = course("MATH 110", "College Algebra", "algebra", [[2, 4], "09:30", "10:45"], {Homework: [25, "Assignment"], Quizzes: [15, "Quiz"], Tests: [35, "Exam"], Final: [25, "Final"]}, {mode: "cats"});
    weekly(math, {title: n => `Section ${n} Homework (MyMathLab)`, type: "Assignment", cat: "Homework", dow: 1, time: "23:59", weeks: noBreak(range(1, 14), SB), effort: [1.5, 2.5]});
    weekly(math, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 4, time: "09:30", weeks: [2, 5, 9, 12], effort: [1, 1.5], known: 4, phrase: n => `algebra quiz thursday`});
    one(math, {title: "Test 1", type: "Exam", cat: "Tests", w: 6, dow: 4, time: "09:30", effort: [5, 6]});
    one(math, {title: "Test 2", type: "Exam", cat: "Tests", w: 11, dow: 4, time: "09:30", effort: [5, 6]});
    one(math, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 2, time: "09:30", effort: [7, 9]});
    const bus = course("BUS 101", "Introduction to Business", "business", [[1], "18:00", "20:45"], {Quizzes: [20, "Quiz"], Project: [30, "Project"], Midterm: [20, "Exam"], Final: [30, "Final"]}, {mode: "cats"});
    weekly(bus, {title: n => `Chapter Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: [2, 3, 5, 6, 9, 10, 12, 13], effort: [0.75, 1]});
    one(bus, {title: "Business Plan Group Project", type: "Project", cat: "Project", w: 13, dow: 1, time: "18:00", effort: [12, 15], big: true});
    one(bus, {title: "Midterm Exam", type: "Exam", cat: "Midterm", w: 7, dow: 1, time: "18:00", effort: [4, 5]});
    one(bus, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 1, time: "18:00", effort: [5, 6]});
    const cis = course("CIS 105", "Computer Applications", "cis", [[3], "13:00", "15:30"], {Labs: [50, "Lab"], Exams: [50, "Exam"]}, {mode: "items", online: true});
    weekly(cis, {title: n => `Excel Lab ${n}`, type: "Lab", cat: "Labs", dow: 7, time: "23:59", weeks: noBreak(range(1, 12), SB), effort: [1.5, 2]});
    one(cis, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 3, time: "13:00", effort: [3, 4]});
    one(cis, {title: "Final", type: "Exam", cat: "Exams", w: 14, dow: 3, time: "13:00", effort: [4, 5]});
    P.push({id: "jordan", name: "Jordan Reyes", blurb: "Community college, works Tue/Thu/Sat evening shifts at a grocery store. Uses the phone app between things.", level: "cc", start: S, brk: SB, device: "phone", plan: "free",
      courses: [eng, math, bus, cis], shifts: [{days: [2, 4], start: "17:00", end: "22:00"}, {days: [6], start: "10:00", end: "18:00"}], shiftPhrase: "work shift tue and thu 5pm-10pm",
      prof: {style: "steady", open: 0.7, openHour: [12, 22], hours: [2.5, 1, 2.5, 1, 2, 0.5, 3], stated: 2.5, comply: 0.55, log: 0.4, focus: 0.1, markDone: 0.8, grade: 0.6, fc: 0.3, prep: 0.3, ws: 0.6, ai: 0.4, careful: 0.5, ability: 0.74, eff: 1.1, adjustToday: 0.3},
      surprises: [{kind: "extra", course: "ENGL 101", d: day(9, 2), title: "Peer Review Worksheet", type: "Assignment", w: 3, effort: 1.5, due: day(9, 4), phrase: "english peer review worksheet due thursday"}]});
  }

  // 3. Aiden Park: high school junior, 4 APs, free, phone, steady (fall)
  {
    const apush = course("AP USH", "AP US History", "apush", [[1, 2, 3, 4, 5], "08:00", "08:50"], {Homework: [20, "Reading"], Tests: [50, "Exam"], Essays: [30, "Assignment"]}, {mode: "items"});
    weekly(apush, {title: n => `Chapter ${n} Reading Notes`, type: "Reading", cat: "Homework", dow: 1, weeks: noBreak(range(1, 14), FB), effort: [1.5, 2]});
    [3, 6, 10, 13].forEach((w, i) => one(apush, {title: `Unit ${i + 1} Test`, type: "Exam", cat: "Tests", w, dow: 5, time: "08:00", effort: [4, 5]}));
    [5, 9, 12].forEach((w, i) => one(apush, {title: `DBQ Essay ${i + 1}`, type: "Assignment", cat: "Essays", w, dow: 3, time: "08:00", effort: [3, 4], big: true}));
    const chem = course("AP CHEM", "AP Chemistry", "chem", [[1, 2, 3, 4, 5], "09:00", "09:50"], {Homework: [15, "Assignment"], Labs: [20, "Lab"], Tests: [65, "Exam"]}, {mode: "cats"});
    weekly(chem, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "Homework", dow: 4, weeks: noBreak(range(1, 14), FB), effort: [1.5, 2.5], known: 6, phrase: n => `chem problem set ${n} due DAY`});
    weekly(chem, {title: n => `Lab ${n} Report`, type: "Lab", cat: "Labs", dow: 2, weeks: [2, 4, 6, 9, 11, 13], effort: [2, 3]});
    [4, 8, 12, 15].forEach((w, i) => one(chem, {title: `Unit ${i + 1} Test`, type: "Exam", cat: "Tests", w: w - (w === 15 ? 1 : 0), dow: 3, time: "09:00", effort: [5, 6]}));
    const lang = course("AP LANG", "AP English Language", "lang", [[1, 2, 3, 4, 5], "10:00", "10:50"], {Reading: [15, "Reading"], Essays: [60, "Assignment"], Quizzes: [25, "Quiz"]}, {mode: "items"});
    weekly(lang, {title: n => `Rhetorical Analysis ${n}`, type: "Assignment", cat: "Essays", dow: 5, weeks: [2, 4, 6, 9, 11, 13], effort: [2.5, 3.5], big: true});
    weekly(lang, {title: n => `Vocab Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, weeks: [1, 3, 5, 8, 10, 12, 14], effort: [0.5, 1]});
    weekly(lang, {title: n => `Independent Reading Log ${n}`, type: "Reading", cat: "Reading", dow: 7, weeks: [2, 4, 6, 8, 10, 12, 14], effort: [1.5, 2], known: 4, phrase: n => `lang reading log due sunday`});
    const pre = course("PRECALC", "Honors Precalculus", "precalc", [[1, 2, 3, 4, 5], "12:30", "13:20"], {Homework: [20, "Assignment"], Quizzes: [30, "Quiz"], Tests: [50, "Exam"]}, {mode: "cats"});
    weekly(pre, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 3, weeks: noBreak(range(1, 14), FB), effort: [1, 1.5]});
    weekly(pre, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 2, weeks: [2, 5, 8, 11, 13], effort: [1, 1.5], known: 5, phrase: n => `precalc quiz next tuesday`});
    [6, 14].forEach((w, i) => one(pre, {title: i ? "Semester Exam" : "Chapter 1-3 Test", type: "Exam", cat: "Tests", w, dow: 4, time: "12:30", effort: [4, 6]}));
    const span = course("SPAN 3", "Spanish 3", "spanish", [[1, 3, 5], "13:30", "14:20"], {Homework: [20, "Assignment"], Quizzes: [30, "Quiz"], Projects: [20, "Project"], Exams: [30, "Exam"]}, {mode: "cats"});
    weekly(span, {title: n => `Workbook p. ${n * 4}`, type: "Assignment", cat: "Homework", dow: 3, weeks: noBreak(range(1, 14), FB), effort: [0.5, 0.75]});
    weekly(span, {title: n => `Vocab Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, weeks: [2, 4, 6, 9, 11, 13], effort: [0.75, 1]});
    one(span, {title: "Cultural Presentation", type: "Project", cat: "Projects", w: 10, dow: 3, effort: [4, 5]});
    one(span, {title: "Semester Exam", type: "Exam", cat: "Exams", w: 14, dow: 5, effort: [3, 4]});
    P.push({id: "aiden", name: "Aiden Park", blurb: "High school junior with four AP/honors classes and Spanish. Steady, phone only, free plan.", level: "hs", start: F, brk: FB, device: "phone", plan: "free",
      courses: [apush, chem, lang, pre, span],
      prof: {style: "steady", open: 0.8, openHour: [16, 21], hours: [2.5, 2.5, 2.5, 2.5, 1, 1.5, 3], stated: 2.5, comply: 0.6, log: 0.5, focus: 0.15, markDone: 0.85, grade: 0.7, fc: 0.5, prep: 0.3, ws: 0.4, ai: 0.4, careful: 0.6, ability: 0.85, eff: 1.0, adjustToday: 0.2},
      surprises: [{kind: "move", course: "AP CHEM", title: "Unit 2 Test", by: 2, d: day(7, 5)}]});
  }

  // 4. Sofia Alvarez: nursing junior with clinicals Wed/Thu, Pro, desktop, planner
  {
    const ms = course("NURS 310", "Adult Health I (Med-Surg)", "med surg", [[1], "08:00", "11:50"], {Quizzes: [10, "Quiz"], Exams: [50, "Exam"], Final: [25, "Final"], CarePlans: [15, "Assignment"]}, {mode: "cats", goal: 85});
    weekly(ms, {title: n => `Care Plan ${n}`, type: "Assignment", cat: "CarePlans", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [3, 4]});
    weekly(ms, {title: n => `ATI Practice Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1]});
    [4, 7, 11].forEach((w, i) => one(ms, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 1, time: "08:00", effort: [8, 10]}));
    one(ms, {title: "Final Exam (Cumulative)", type: "Exam", cat: "Final", w: 14, dow: 1, time: "08:00", effort: [12, 14]});
    const clin = course("NURS 311", "Adult Health I Clinical", "clinical", [[3, 4], "06:30", "15:00"], {Logs: [40, "Other"], Paper: [30, "Assignment"], Sim: [30, "Lab"]}, {mode: "items"});
    weekly(clin, {title: n => `Clinical Log Week ${n}`, type: "Other", cat: "Logs", dow: 6, time: "23:59", weeks: noBreak(range(2, 13), SB), effort: [1, 1.5]});
    one(clin, {title: "Evidence-Based Practice Paper", type: "Assignment", cat: "Paper", w: 12, dow: 5, time: "23:59", effort: [10, 12], big: true, drafts: [{title: "EBP Paper Topic and Sources", w: 9, effort: 2}]});
    weekly(clin, {title: n => `Simulation Lab ${n} Reflection`, type: "Lab", cat: "Sim", dow: 2, time: "23:59", weeks: [5, 10, 13], effort: [1.5, 2]});
    const ph = course("NURS 320", "Pharmacology", "pharm", [[2], "13:00", "15:50"], {Quizzes: [20, "Quiz"], Exams: [50, "Exam"], Final: [30, "Final"]}, {mode: "cats"});
    weekly(ph, {title: n => `Dosage Calc Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 2, time: "13:00", weeks: [2, 3, 5, 9, 12], effort: [1, 1.5], known: 7, phrase: n => `pharm dosage calc quiz ${n} DAY 1pm`});
    [5, 10].forEach((w, i) => one(ph, {title: `Unit Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 2, time: "13:00", effort: [8, 10]}));
    one(ph, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 2, time: "13:00", effort: [10, 12]});
    const hea = course("NURS 330", "Health Assessment", "assessment", [[5], "09:00", "11:50"], {Checkoffs: [40, "Lab"], Quizzes: [20, "Quiz"], Final: [40, "Final"]}, {mode: "cats"});
    weekly(hea, {title: n => `Skills Check-off ${n}`, type: "Lab", cat: "Checkoffs", dow: 5, time: "09:00", weeks: [3, 6, 10, 13], effort: [2, 3]});
    weekly(hea, {title: n => `Module ${n} Quiz`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [0.75, 1]});
    one(hea, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 4, time: "09:00", effort: [6, 8]});
    P.push({id: "sofia", name: "Sofia Alvarez", blurb: "Nursing junior with 12-hour clinicals on Wed and Thu. Pro, desktop, organized.", level: "college", start: S, brk: SB, device: "desktop", plan: "pro",
      courses: [ms, clin, ph, hea], clinical: [3, 4],
      prof: {style: "planner", open: 0.9, openHour: [20, 22], hours: [4, 3.5, 0.75, 0.75, 3, 3, 4.5], stated: 3, comply: 0.8, log: 0.7, focus: 0.3, markDone: 0.95, grade: 0.9, fc: 0.85, prep: 0.8, ws: 0.7, ai: 0.4, careful: 0.85, ability: 0.82, eff: 1.0, adjustToday: 0.7},
      surprises: [{kind: "gradeDrop", course: "NURS 320", title: "Unit Exam 1", by: 0.22}]});
  }

  // 5. Ethan Brooks: engineering freshman, crammer, free, desktop; sick week 7
  {
    const engr = course("ENGR 101", "Intro to Engineering Design", "engr", [[2, 4], "10:00", "11:50"], {Assignments: [25, "Assignment"], Project: [45, "Project"], Presentation: [15, "Other"], Quizzes: [15, "Quiz"]}, {mode: "items"});
    weekly(engr, {title: n => `Design Assignment ${n}`, type: "Assignment", cat: "Assignments", dow: 2, time: "10:00", weeks: [2, 4, 6, 9, 11], effort: [2, 3]});
    weekly(engr, {title: n => `CAD Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 4, time: "10:00", weeks: [3, 6, 10], effort: [1, 1.5], known: 5, phrase: n => `engr cad quiz DAY`});
    one(engr, {title: "Design Project Proposal", type: "Project", cat: "Project", w: 10, dow: 5, time: "23:59", effort: [5, 6], big: true});
    one(engr, {title: "Prototype Demo", type: "Project", cat: "Project", w: 12, dow: 4, time: "10:00", effort: [12, 16], big: true});
    one(engr, {title: "Final Design Report", type: "Project", cat: "Project", w: 23, dow: 5, time: "23:59", effort: [10, 12], big: true});
    one(engr, {title: "Final Presentation", type: "Other", cat: "Presentation", w: 14, dow: 2, time: "10:00", effort: [4, 5], big: true});
    const calc = course("MATH 151", "Calculus I", "calc", [[1, 2, 3, 5], "09:00", "09:50"], {WebAssign: [15, "Assignment"], Quizzes: [10, "Quiz"], Exams: [45, "Exam"], Final: [30, "Final"]}, {mode: "cats"});
    weekly(calc, {title: n => `WebAssign ${n}`, type: "Assignment", cat: "WebAssign", dow: 3, time: "23:59", weeks: noBreak(range(1, 14), SB), effort: [1.5, 2.5]});
    weekly(calc, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, time: "09:00", weeks: [2, 4, 7, 10, 12], effort: [1, 1.5]});
    [5, 9, 12].forEach((w, i) => one(calc, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 4, time: "19:00", effort: [8, 10]}));
    one(calc, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 5, time: "08:00", effort: [12, 14]});
    const phys = course("PHYS 151", "Mechanics", "physics", [[1, 3, 5], "11:00", "11:50"], {Homework: [20, "Assignment"], Labs: [20, "Lab"], Exams: [35, "Exam"], Final: [25, "Final"]}, {mode: "cats"});
    weekly(phys, {title: n => `Mastering Physics ${n}`, type: "Assignment", cat: "Homework", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2, 3]});
    weekly(phys, {title: n => `Lab ${n}`, type: "Lab", cat: "Labs", dow: 3, time: "23:59", weeks: [2, 3, 5, 7, 10, 11, 13], effort: [2, 2.5]});
    [6, 11].forEach((w, i) => one(phys, {title: `Midterm ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 3, time: "19:00", effort: [8, 10]}));
    one(phys, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 3, time: "13:00", effort: [10, 12]});
    const eng = course("ENGL 110", "Writing for Engineers", "writing", [[2, 4], "13:00", "14:15"], {Essays: [70, "Assignment"], Participation: [30, "Other"]}, {mode: "items"});
    weekly(eng, {title: n => `Response ${n}`, type: "Other", cat: "Participation", dow: 4, time: "13:00", weeks: [2, 4, 6, 9, 11, 13], effort: [1, 1.5], known: 5, phrase: n => `writing response ${n} due DAY`});
    one(eng, {title: "Technical Description Essay", type: "Assignment", cat: "Essays", w: 5, dow: 5, time: "23:59", effort: [5, 6], big: true});
    one(eng, {title: "Research Paper", type: "Assignment", cat: "Essays", w: 13, dow: 5, time: "23:59", effort: [12, 15], big: true});
    // the Final Design Report above was given week 23 by mistake in the syllabus template: clamp it to week 13
    engr.items.find(i => i.title === "Final Design Report").d = day(13, 5);
    P.push({id: "ethan", name: "Ethan Brooks", blurb: "Engineering freshman. Crams before exams, does homework the night it's due. Free plan, laptop.", level: "college", start: S, brk: SB, device: "desktop", plan: "free",
      courses: [engr, calc, phys, eng],
      prof: {style: "crammer", open: 0.55, openHour: [21, 23], hours: [3, 3, 3, 2.5, 1.5, 2, 4], stated: 4, comply: 0.35, log: 0.3, focus: 0.15, markDone: 0.6, grade: 0.5, fc: 0.25, prep: 0.2, ws: 0.3, ai: 0.5, careful: 0.3, ability: 0.8, eff: 1.05, adjustToday: 0.1},
      surprises: [{kind: "sick", from: day(7, 1), to: day(7, 6)}]});
  }

  // 6. Priya Natarajan: CS junior, Pro, steady; a project deadline moves later
  {
    const alg = course("CS 310", "Design and Analysis of Algorithms", "algo", [[2, 4], "14:00", "15:15"], {Homework: [30, "Assignment"], Midterms: [35, "Exam"], Final: [35, "Final"]}, {mode: "cats", goal: 90});
    weekly(alg, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 3, time: "23:59", weeks: [2, 3, 4, 6, 7, 9, 10, 11, 12, 13], effort: [4, 6]});
    [5, 10].forEach((w, i) => one(alg, {title: `Midterm ${i + 1}`, type: "Exam", cat: "Midterms", w, dow: 4, time: "14:00", effort: [8, 10]}));
    one(alg, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 4, time: "14:00", effort: [10, 12]});
    const os = course("CS 340", "Operating Systems", "os", [[1, 3], "10:00", "11:15"], {Projects: [50, "Project"], Quizzes: [10, "Quiz"], Midterm: [15, "Exam"], Final: [25, "Final"]}, {mode: "cats"});
    ["Shell", "Threads", "Scheduler", "Virtual Memory", "File System"].forEach((nm, i) => one(os, {title: `Project ${i + 1}: ${nm}`, type: "Project", cat: "Projects", w: [3, 5, 7, 10, 13][i], dow: 5, time: "23:59", effort: [10, 14], big: true}));
    weekly(os, {title: n => `Reading Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 1, time: "10:00", weeks: [2, 4, 6, 9, 11, 13], effort: [0.5, 1], known: 3, phrase: n => `os reading quiz monday`});
    one(os, {title: "Midterm", type: "Exam", cat: "Midterm", w: 7, dow: 3, time: "10:00", effort: [6, 8]});
    one(os, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 1, time: "10:00", effort: [8, 10]});
    const la = course("MATH 340", "Linear Algebra", "linalg", [[1, 3, 5], "12:00", "12:50"], {Homework: [25, "Assignment"], Exams: [40, "Exam"], Final: [35, "Final"]}, {mode: "cats"});
    weekly(la, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "Homework", dow: 5, time: "12:00", weeks: noBreak(range(1, 13), SB), effort: [2, 3]});
    [6, 11].forEach((w, i) => one(la, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 5, time: "12:00", effort: [6, 8]}));
    one(la, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 3, time: "12:00", effort: [8, 10]});
    const eth = course("HUM 210", "Ethics and Technology", "ethics", [[2], "18:00", "20:30"], {Responses: [30, "Reading"], Essays: [70, "Assignment"]}, {mode: "items"});
    weekly(eth, {title: n => `Reading Response ${n}`, type: "Reading", cat: "Responses", dow: 1, time: "23:59", weeks: noBreak(range(1, 12), SB), effort: [1, 1.5]});
    one(eth, {title: "Position Paper", type: "Assignment", cat: "Essays", w: 6, dow: 5, time: "23:59", effort: [6, 8], big: true});
    one(eth, {title: "Final Essay", type: "Assignment", cat: "Essays", w: 14, dow: 5, time: "23:59", effort: [10, 12], big: true});
    P.push({id: "priya", name: "Priya Natarajan", blurb: "CS junior: algorithms, operating systems (five big projects), linear algebra, an ethics essay course. Pro, laptop.", level: "college", start: S, brk: SB, device: "desktop", plan: "pro",
      courses: [alg, os, la, eth],
      prof: {style: "steady", open: 0.85, openHour: [10, 23], hours: [3.5, 4, 3.5, 4, 2.5, 3, 5], stated: 4, comply: 0.7, log: 0.75, focus: 0.5, markDone: 0.9, grade: 0.9, fc: 0.4, prep: 0.6, ws: 0.5, ai: 0.6, careful: 0.8, ability: 0.9, eff: 1.0, adjustToday: 0.4},
      surprises: [{kind: "move", course: "CS 340", title: "Project 4: Virtual Memory", by: 4, d: day(9, 3)}]});
  }

  // 7. Liam O'Connor: humanities major, procrastinator, free, desktop; essay extension
  {
    const his = course("HIST 220", "Modern Europe", "history", [[1, 3], "11:00", "12:15"], {Responses: [20, "Reading"], Papers: [50, "Assignment"], Final: [30, "Final"]}, {mode: "items"});
    weekly(his, {title: n => `Primary Source Response ${n}`, type: "Reading", cat: "Responses", dow: 3, time: "11:00", weeks: noBreak(range(2, 13), SB), effort: [1, 1.5]});
    one(his, {title: "Source Analysis Paper", type: "Assignment", cat: "Papers", w: 5, dow: 5, time: "23:59", effort: [6, 8], big: true});
    one(his, {title: "Research Paper", type: "Assignment", cat: "Papers", w: 12, dow: 5, time: "23:59", effort: [15, 20], big: true, drafts: [{title: "Research Paper Proposal", w: 8, effort: 2}, {title: "Research Paper Draft", w: 10, effort: 8}]});
    one(his, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 3, time: "11:00", effort: [6, 8]});
    const lit = course("ENGL 240", "British Literature II", "lit", [[2, 4], "09:30", "10:45"], {Quizzes: [15, "Quiz"], Essays: [55, "Assignment"], Midterm: [15, "Exam"], Final: [15, "Final"]}, {mode: "items"});
    weekly(lit, {title: n => `Reading Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 2, time: "09:30", weeks: noBreak(range(2, 13), SB), effort: [1, 1.5]});
    one(lit, {title: "Close Reading Essay", type: "Assignment", cat: "Essays", w: 4, dow: 5, time: "23:59", effort: [5, 6], big: true});
    one(lit, {title: "Comparative Essay", type: "Assignment", cat: "Essays", w: 10, dow: 5, time: "23:59", effort: [8, 10], big: true});
    one(lit, {title: "Midterm Exam", type: "Exam", cat: "Midterm", w: 7, dow: 4, time: "09:30", effort: [5, 6]});
    one(lit, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 4, time: "09:30", effort: [5, 6]});
    const phil = course("PHIL 150", "Introduction to Ethics", "phil", [[1, 3], "14:00", "15:15"], {Posts: [20, "Other"], Papers: [50, "Assignment"], Exam: [30, "Exam"]}, {mode: "items"});
    weekly(phil, {title: n => `Discussion Post ${n}`, type: "Other", cat: "Posts", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1], known: 6, phrase: n => `phil discussion post due sunday`});
    one(phil, {title: "Argument Reconstruction Paper", type: "Assignment", cat: "Papers", w: 6, dow: 1, time: "23:59", effort: [5, 6], big: true});
    one(phil, {title: "Final Paper", type: "Assignment", cat: "Papers", w: 14, dow: 1, time: "23:59", effort: [8, 10], big: true});
    one(phil, {title: "Take-Home Exam", type: "Assignment", cat: "Exam", w: 11, dow: 5, time: "23:59", effort: [5, 6], big: true});
    const fr = course("FREN 201", "Intermediate French", "french", [[1, 2, 3, 4], "08:00", "08:50"], {Homework: [25, "Assignment"], Quizzes: [25, "Quiz"], Oral: [20, "Other"], Exams: [30, "Exam"]}, {mode: "items"});
    weekly(fr, {title: n => `Cahier Chapter ${n}`, type: "Assignment", cat: "Homework", dow: 4, time: "08:00", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1]});
    weekly(fr, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 1, time: "08:00", weeks: [3, 5, 9, 11, 13], effort: [1, 1.5], known: 4, phrase: n => `french quiz monday`});
    one(fr, {title: "Oral Exam", type: "Other", cat: "Oral", w: 12, dow: 3, time: "08:00", effort: [3, 4], big: true});
    one(fr, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 3, time: "08:00", effort: [4, 5]});
    one(fr, {title: "Final Exam", type: "Exam", cat: "Exams", w: 14, dow: 2, time: "08:00", effort: [5, 6]});
    P.push({id: "liam", name: "Liam O'Connor", blurb: "History/English major, lots of papers. Starts things the night before. Free plan, laptop.", level: "college", start: S, brk: SB, device: "desktop", plan: "free",
      courses: [his, lit, phil, fr],
      prof: {style: "procrastinator", open: 0.6, openHour: [13, 23], hours: [3, 3, 3, 3, 1.5, 1.5, 3.5], stated: 4, comply: 0.35, log: 0.3, focus: 0.1, markDone: 0.7, grade: 0.6, fc: 0.2, prep: 0.15, ws: 0.8, ai: 0.6, careful: 0.4, ability: 0.78, eff: 1.0, adjustToday: 0.1},
      surprises: [{kind: "move", course: "ENGL 240", title: "Comparative Essay", by: 3, d: day(9, 4)}]});
  }

  // 8. Destiny Williams: basketball, away games Thu-Sat some weeks; drops MATH 105 in week 6; free, phone, inconsistent
  {
    const com = course("COMM 101", "Public Speaking", "comm", [[2, 4], "11:00", "12:15"], {Speeches: [60, "Other"], Outlines: [20, "Assignment"], Quizzes: [20, "Quiz"]}, {mode: "items"});
    ["Introductory Speech", "Informative Speech", "Persuasive Speech", "Commemorative Speech"].forEach((nm, i) => one(com, {title: nm, type: "Other", cat: "Speeches", w: [3, 6, 10, 13][i], dow: 2, time: "11:00", effort: [3, 4], big: true}));
    weekly(com, {title: n => `Speech Outline ${n}`, type: "Assignment", cat: "Outlines", dow: 7, time: "23:59", weeks: [2, 5, 9, 12], effort: [1.5, 2]});
    weekly(com, {title: n => `Chapter Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, time: "23:59", weeks: [2, 4, 7, 11], effort: [0.5, 1], known: 3, phrase: n => `comm quiz due friday`});
    const soc = course("SOC 101", "Introduction to Sociology", "soc", [[1, 3], "10:00", "11:15"], {Reflections: [25, "Assignment"], Exams: [50, "Exam"], Project: [25, "Project"]}, {mode: "cats"});
    weekly(soc, {title: n => `Reflection ${n}`, type: "Assignment", cat: "Reflections", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [1, 1.5]});
    [5, 10, 14].forEach((w, i) => one(soc, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 3, time: "10:00", effort: [4, 6]}));
    one(soc, {title: "Community Observation Project", type: "Project", cat: "Project", w: 12, dow: 5, time: "23:59", effort: [6, 8], big: true});
    const bio = course("BIO 105", "Human Biology", "bio", [[1, 3], "13:00", "14:15"], {Labs: [25, "Lab"], Quizzes: [15, "Quiz"], Exams: [60, "Exam"]}, {mode: "cats"});
    weekly(bio, {title: n => `Lab ${n} Worksheet`, type: "Lab", cat: "Labs", dow: 4, time: "23:59", weeks: noBreak(range(2, 13), SB), effort: [1, 1.5]});
    weekly(bio, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 1, time: "13:00", weeks: [3, 6, 9, 12], effort: [1, 1.5]});
    [6, 11, 14].forEach((w, i) => one(bio, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: i === 2 ? 4 : 3, time: "13:00", effort: [5, 6]}));
    const math = course("MATH 105", "Quantitative Reasoning", "math", [[2, 4], "13:00", "14:15"], {Homework: [30, "Assignment"], Tests: [70, "Exam"]}, {mode: "cats"});
    weekly(math, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 2, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2]});
    [4, 9, 14].forEach((w, i) => one(math, {title: i === 2 ? "Final Exam" : `Test ${i + 1}`, type: "Exam", cat: "Tests", w, dow: 4, time: "13:00", effort: [4, 5]}));
    const kin = course("KIN 120", "Fitness and Wellness", "kin", [[5], "09:00", "10:50"], {Logs: [40, "Other"], Quizzes: [30, "Quiz"], Final: [30, "Final"]}, {mode: "items"});
    weekly(kin, {title: n => `Activity Log ${n}`, type: "Other", cat: "Logs", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [0.5, 0.75]});
    weekly(kin, {title: n => `Online Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, time: "23:59", weeks: [3, 7, 12], effort: [0.5, 0.75]});
    one(kin, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 5, time: "09:00", effort: [2, 3]});
    const away = []; [2, 3, 5, 6, 9, 10, 12].forEach(w => away.push(day(w, 4), day(w, 5), day(w, 6)));
    P.push({id: "destiny", name: "Destiny Williams", blurb: "Freshman on the basketball team; away games Thu-Sat most weeks in season. Drops Quantitative Reasoning in week 6. Free, phone.", level: "college", start: S, brk: SB, device: "phone", plan: "free",
      courses: [com, soc, bio, math, kin], away,
      prof: {style: "inconsistent", open: 0.55, openHour: [7, 23], hours: [2.5, 2.5, 2.5, 2, 1, 1, 3], stated: 3, comply: 0.45, log: 0.25, focus: 0.1, markDone: 0.6, grade: 0.5, fc: 0.4, prep: 0.25, ws: 0.2, ai: 0.3, careful: 0.3, ability: 0.72, eff: 1.05, adjustToday: 0.1},
      surprises: [{kind: "drop", course: "MATH 105", d: day(6, 2)}]});
  }

  // 9. Marcus Johnson: MPH grad student, planner, Pro, desktop; weekly readings and discussion
  {
    const epi = course("EPI 610", "Epidemiologic Methods", "epi", [[1], "17:30", "20:00"], {Problems: [30, "Assignment"], Midterm: [30, "Exam"], Final: [40, "Final"]}, {mode: "cats", goal: 90});
    weekly(epi, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "Problems", dow: 1, time: "17:30", weeks: [2, 3, 5, 6, 9, 10, 12, 13], effort: [4, 5]});
    one(epi, {title: "Midterm Exam", type: "Exam", cat: "Midterm", w: 7, dow: 1, time: "17:30", effort: [10, 12]});
    one(epi, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 1, time: "17:30", effort: [12, 14]});
    const bios = course("BIOS 620", "Biostatistics with R", "biostats", [[3], "17:30", "20:00"], {Labs: [40, "Lab"], Project: [35, "Project"], Quizzes: [25, "Quiz"]}, {mode: "cats"});
    weekly(bios, {title: n => `R Lab ${n}`, type: "Lab", cat: "Labs", dow: 2, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2.5, 3.5]});
    weekly(bios, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 3, time: "17:30", weeks: [4, 7, 11], effort: [2, 3]});
    one(bios, {title: "Data Analysis Project", type: "Project", cat: "Project", w: 14, dow: 3, time: "17:30", effort: [20, 25], big: true, drafts: [{title: "Analysis Plan", w: 9, effort: 4}]});
    const hpm = course("HPM 630", "Health Policy", "policy", [[4], "17:30", "20:00"], {Discussion: [20, "Other"], Brief: [30, "Assignment"], Paper: [50, "Project"]}, {mode: "items"});
    weekly(hpm, {title: n => `Discussion Board ${n}`, type: "Other", cat: "Discussion", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1, 1.5]});
    weekly(hpm, {title: n => `Week ${n} Readings`, type: "Reading", cat: "Discussion", dow: 4, time: "17:30", weeks: noBreak(range(1, 13), SB), effort: [2, 3]});
    one(hpm, {title: "Policy Brief", type: "Assignment", cat: "Brief", w: 7, dow: 4, time: "17:30", effort: [8, 10], big: true});
    one(hpm, {title: "Policy Analysis Paper", type: "Project", cat: "Paper", w: 14, dow: 4, time: "17:30", effort: [20, 25], big: true, drafts: [{title: "Policy Paper Outline", w: 10, effort: 4}]});
    // readings weigh nothing on their own: they're part of the discussion grade
    hpm.items.filter(i => i.type === "Reading").forEach(i => { i.cat = "Readings"; });
    hpm.cats.Readings = [0, "Reading"];
    P.push({id: "marcus", name: "Marcus Johnson", blurb: "Public health master's student who is also a research assistant 20 h/week. Evening classes. Pro, desktop, planner.", level: "grad", start: S, brk: SB, device: "desktop", plan: "pro",
      courses: [epi, bios, hpm],
      prof: {style: "planner", open: 0.9, openHour: [7, 9], hours: [3, 2, 3, 2, 2.5, 4, 4], stated: 3, comply: 0.75, log: 0.85, focus: 0.4, markDone: 0.95, grade: 0.95, fc: 0.3, prep: 0.7, ws: 0.8, ai: 0.6, careful: 0.95, ability: 0.88, eff: 1.0, adjustToday: 0.6},
      surprises: []});
  }

  // 10. Riley Kim: ADHD-like inconsistent habits; capable but bursty; sick week 10; free, phone
  {
    const psy = course("PSYC 210", "Abnormal Psychology", "abpsych", [[2, 4], "12:30", "13:45"], {Quizzes: [20, "Quiz"], Papers: [30, "Assignment"], Exams: [50, "Exam"]}, {mode: "cats"});
    weekly(psy, {title: n => `Chapter Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.5, 1]});
    one(psy, {title: "Case Study Paper", type: "Assignment", cat: "Papers", w: 9, dow: 5, time: "23:59", effort: [6, 8], big: true});
    [5, 10, 14].forEach((w, i) => one(psy, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 4, time: "12:30", effort: [5, 6]}));
    const art = course("ART 150", "Drawing I", "drawing", [[1, 3], "14:00", "16:50"], {Sketchbook: [30, "Assignment"], Projects: [70, "Project"]}, {mode: "cats"});
    weekly(art, {title: n => `Sketchbook Week ${n}`, type: "Assignment", cat: "Sketchbook", dow: 1, time: "14:00", weeks: noBreak(range(2, 13), SB), effort: [1.5, 2]});
    ["Still Life", "Perspective Study", "Portrait", "Final Portfolio"].forEach((nm, i) => one(art, {title: nm + " Project", type: "Project", cat: "Projects", w: [4, 7, 11, 14][i], dow: 3, time: "14:00", effort: [6, 8], big: true}));
    const eng = course("ENGL 102", "Composition II", "english", [[2, 4], "09:30", "10:45"], {Essays: [70, "Assignment"], Responses: [30, "Reading"]}, {mode: "items"});
    weekly(eng, {title: n => `Reading Response ${n}`, type: "Reading", cat: "Responses", dow: 2, time: "09:30", weeks: noBreak(range(2, 13), SB), effort: [1, 1.5], known: 5, phrase: n => `eng reading response due tue`});
    one(eng, {title: "Rhetorical Analysis Essay", type: "Assignment", cat: "Essays", w: 5, dow: 5, time: "23:59", effort: [6, 8], big: true});
    one(eng, {title: "Annotated Bibliography", type: "Assignment", cat: "Essays", w: 9, dow: 5, time: "23:59", effort: [5, 6], big: true});
    one(eng, {title: "Research Argument Essay", type: "Assignment", cat: "Essays", w: 13, dow: 5, time: "23:59", effort: [12, 14], big: true});
    const bio = course("BIO 110", "Environmental Biology", "enviro", [[1, 3, 5], "11:00", "11:50"], {Labs: [30, "Lab"], Exams: [70, "Exam"]}, {mode: "cats"});
    weekly(bio, {title: n => `Field Lab ${n}`, type: "Lab", cat: "Labs", dow: 5, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [2, 2.5]});
    [6, 11, 14].forEach((w, i) => one(bio, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: i === 2 ? 2 : 5, time: "11:00", effort: [5, 6]}));
    P.push({id: "riley", name: "Riley Kim", blurb: "Sophomore with ADHD-like habits: hyperfocus bursts, then days off the grid; often opens the app and gets distracted. Free, phone.", level: "college", start: S, brk: SB, device: "phone", plan: "free",
      courses: [psy, art, eng, bio],
      prof: {style: "inconsistent", open: 0.5, openHour: [9, 24], hours: [3, 3, 3, 3, 2, 2, 3], stated: 3, comply: 0.5, log: 0.3, focus: 0.35, markDone: 0.55, grade: 0.4, fc: 0.5, prep: 0.3, ws: 0.4, ai: 0.5, careful: 0.2, ability: 0.8, eff: 1.15, adjustToday: 0.2},
      surprises: [{kind: "sick", from: day(10, 1), to: day(10, 7)}]});
  }

  // 11. Angela Martinez: returning student and parent of two, studies after bedtime and on weekends; kid sick week 6; free, phone
  {
    const acc = course("ACCT 201", "Financial Accounting", "accounting", [[2], "18:00", "20:45"], {Homework: [25, "Assignment"], Quizzes: [15, "Quiz"], Exams: [60, "Exam"]}, {mode: "cats", goal: 85});
    weekly(acc, {title: n => `Connect Homework Ch ${n}`, type: "Assignment", cat: "Homework", dow: 1, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2, 3]});
    weekly(acc, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 2, time: "18:00", weeks: [3, 6, 10, 12], effort: [1, 1.5]});
    [5, 10, 14].forEach((w, i) => one(acc, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 2, time: "18:00", effort: [6, 8]}));
    const mgmt = course("MGMT 210", "Principles of Management", "management", [[4], "18:00", "20:45"], {Cases: [40, "Assignment"], Discussion: [20, "Other"], Exams: [40, "Exam"]}, {mode: "items", online: true});
    weekly(mgmt, {title: n => `Case Study ${n}`, type: "Assignment", cat: "Cases", dow: 7, time: "23:59", weeks: [3, 5, 7, 10, 12], effort: [2.5, 3.5]});
    weekly(mgmt, {title: n => `Discussion ${n}`, type: "Other", cat: "Discussion", dow: 4, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1], known: 5, phrase: n => `mgmt discussion ${n} thursday`});
    one(mgmt, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 4, time: "18:00", effort: [4, 5]});
    one(mgmt, {title: "Final", type: "Exam", cat: "Exams", w: 14, dow: 4, time: "18:00", effort: [4, 5]});
    const eng = course("ENGL 102", "Composition II (Online)", "english", [[], "", ""], {Essays: [75, "Assignment"], Posts: [25, "Other"]}, {mode: "items", online: true});
    weekly(eng, {title: n => `Discussion Post ${n}`, type: "Other", cat: "Posts", dow: 3, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1]});
    one(eng, {title: "Literacy Narrative Essay", type: "Assignment", cat: "Essays", w: 4, dow: 7, time: "23:59", effort: [5, 6], big: true});
    one(eng, {title: "Argument Essay", type: "Assignment", cat: "Essays", w: 9, dow: 7, time: "23:59", effort: [7, 9], big: true});
    one(eng, {title: "Research Paper", type: "Assignment", cat: "Essays", w: 13, dow: 7, time: "23:59", effort: [12, 14], big: true});
    const stat = course("MATH 115", "Elementary Statistics", "stats", [[1, 3], "18:30", "19:45"], {Homework: [20, "Assignment"], Project: [20, "Project"], Exams: [60, "Exam"]}, {mode: "cats"});
    weekly(stat, {title: n => `StatCrunch Homework ${n}`, type: "Assignment", cat: "Homework", dow: 3, time: "18:30", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2]});
    one(stat, {title: "Survey Project", type: "Project", cat: "Project", w: 12, dow: 3, time: "18:30", effort: [8, 10], big: true});
    [6, 14].forEach((w, i) => one(stat, {title: i ? "Final Exam" : "Midterm", type: "Exam", cat: "Exams", w, dow: 1, time: "18:30", effort: [6, 7]}));
    P.push({id: "angela", name: "Angela Martinez", blurb: "Returning student, 38, two kids, works days. Studies 9-11 PM and weekend mornings. Free, phone.", level: "cc", start: S, brk: SB, device: "phone", plan: "free",
      courses: [acc, mgmt, eng, stat],
      prof: {style: "planner", open: 0.8, openHour: [21, 22], hours: [1.5, 1.5, 1.5, 1.5, 1, 4, 4], stated: 2, comply: 0.75, log: 0.6, focus: 0.1, markDone: 0.9, grade: 0.85, fc: 0.3, prep: 0.5, ws: 0.6, ai: 0.3, careful: 0.8, ability: 0.83, eff: 1.1, adjustToday: 0.5},
      surprises: [{kind: "sick", from: day(6, 1), to: day(6, 5), note: "kid sick"}]});
  }

  // 12. Wei Zhang: international student (economics), writing takes longer; econometrics grade slips; Pro, desktop
  {
    const mic = course("ECON 301", "Intermediate Microeconomics", "micro", [[1, 3], "09:30", "10:45"], {Problems: [25, "Assignment"], Midterms: [40, "Exam"], Final: [35, "Final"]}, {mode: "cats", goal: 88});
    weekly(mic, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "Problems", dow: 1, time: "09:30", weeks: noBreak(range(2, 13), SB), effort: [3, 4]});
    [5, 10].forEach((w, i) => one(mic, {title: `Midterm ${i + 1}`, type: "Exam", cat: "Midterms", w, dow: 3, time: "09:30", effort: [8, 10]}));
    one(mic, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 3, time: "09:30", effort: [10, 12]});
    const ecm = course("ECON 310", "Econometrics", "metrics", [[2, 4], "11:00", "12:15"], {Labs: [30, "Lab"], Project: [30, "Project"], Midterm: [15, "Exam"], Final: [25, "Final"]}, {mode: "cats", goal: 85});
    weekly(ecm, {title: n => `Stata Lab ${n}`, type: "Lab", cat: "Labs", dow: 5, time: "23:59", weeks: noBreak(range(2, 13), SB), effort: [2, 3]});
    one(ecm, {title: "Empirical Project", type: "Project", cat: "Project", w: 13, dow: 5, time: "23:59", effort: [15, 20], big: true, drafts: [{title: "Empirical Project Proposal", w: 7, effort: 3}]});
    one(ecm, {title: "Midterm", type: "Exam", cat: "Midterm", w: 7, dow: 4, time: "11:00", effort: [7, 9]});
    one(ecm, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 4, time: "11:00", effort: [9, 11]});
    const fin = course("BUS 320", "Corporate Finance", "finance", [[2], "14:00", "16:45"], {Homework: [20, "Assignment"], Case: [20, "Project"], Exams: [60, "Exam"]}, {mode: "cats"});
    weekly(fin, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 2, time: "14:00", weeks: [2, 3, 5, 6, 9, 10, 12, 13], effort: [2, 3], known: 6, phrase: n => `finance hw ${n} due tuesday 2pm`});
    one(fin, {title: "Valuation Case", type: "Project", cat: "Case", w: 11, dow: 2, time: "14:00", effort: [8, 10], big: true});
    [6, 14].forEach((w, i) => one(fin, {title: i ? "Final Exam" : "Midterm", type: "Exam", cat: "Exams", w, dow: 2, time: "14:00", effort: [7, 9]}));
    const aw = course("ENGL 105", "Academic Writing for Multilingual Students", "writing", [[1, 3], "15:00", "16:15"], {Essays: [70, "Assignment"], Journals: [30, "Other"]}, {mode: "items"});
    weekly(aw, {title: n => `Writing Journal ${n}`, type: "Other", cat: "Journals", dow: 5, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1, 1.5]});
    one(aw, {title: "Summary-Response Essay", type: "Assignment", cat: "Essays", w: 4, dow: 3, time: "15:00", effort: [6, 8], big: true});
    one(aw, {title: "Compare and Contrast Essay", type: "Assignment", cat: "Essays", w: 9, dow: 3, time: "15:00", effort: [8, 10], big: true});
    one(aw, {title: "Research Essay", type: "Assignment", cat: "Essays", w: 13, dow: 3, time: "15:00", effort: [12, 15], big: true});
    P.push({id: "wei", name: "Wei Zhang", blurb: "International student from China (economics). Strong at math, writing in English takes longer. Pro, desktop.", level: "college", start: S, brk: SB, device: "desktop", plan: "pro",
      courses: [mic, ecm, fin, aw], writingEff: 1.35,
      prof: {style: "steady", open: 0.85, openHour: [20, 23], hours: [4, 4, 4, 4, 3, 3, 5], stated: 4, comply: 0.7, log: 0.7, focus: 0.3, markDone: 0.9, grade: 0.9, fc: 0.6, prep: 0.6, ws: 0.9, ai: 0.8, careful: 0.75, ability: 0.86, eff: 1.0, adjustToday: 0.3},
      surprises: [{kind: "gradeDrop", course: "ECON 310", title: "Midterm", by: 0.25}]});
  }

  // 13. Hannah Schmidt: IB Diploma year 1 (fall), planner, free, phone; an exam moved earlier
  {
    const bio = course("IB BIO HL", "IB Biology HL", "bio", [[1, 3, 5], "08:00", "09:20"], {Tests: [60, "Exam"], Labs: [25, "Lab"], Homework: [15, "Assignment"]}, {mode: "cats"});
    weekly(bio, {title: n => `Topic ${n} Questions`, type: "Assignment", cat: "Homework", dow: 4, weeks: noBreak(range(1, 14), FB), effort: [1, 1.5]});
    weekly(bio, {title: n => `Lab Write-up ${n}`, type: "Lab", cat: "Labs", dow: 1, weeks: [3, 6, 9, 12], effort: [2.5, 3]});
    [5, 10, 14].forEach((w, i) => one(bio, {title: `Topic Test ${i + 1}`, type: "Exam", cat: "Tests", w, dow: 3, time: "08:00", effort: [5, 6]}));
    const eng = course("IB ENG HL", "IB English A: Lang & Lit HL", "english", [[2, 4], "09:30", "10:50"], {Commentaries: [50, "Assignment"], Orals: [30, "Other"], Journals: [20, "Reading"]}, {mode: "items"});
    weekly(eng, {title: n => `Learner Portfolio Entry ${n}`, type: "Reading", cat: "Journals", dow: 7, weeks: [2, 4, 6, 8, 10, 12, 14], effort: [1, 1.5]});
    weekly(eng, {title: n => `Paper 1 Practice Commentary ${n}`, type: "Assignment", cat: "Commentaries", dow: 5, weeks: [3, 6, 9, 12], effort: [2.5, 3], big: true});
    one(eng, {title: "Individual Oral Rehearsal", type: "Other", cat: "Orals", w: 13, dow: 2, effort: [5, 6], big: true});
    const math = course("IB MATH SL", "IB Math AA SL", "math", [[1, 2, 4], "11:00", "12:20"], {Homework: [20, "Assignment"], Tests: [60, "Exam"], IA: [20, "Project"]}, {mode: "cats"});
    weekly(math, {title: n => `Exercise Set ${n}`, type: "Assignment", cat: "Homework", dow: 2, weeks: noBreak(range(1, 14), FB), effort: [1, 1.5]});
    [4, 8, 13].forEach((w, i) => one(math, {title: `Unit Test ${i + 1}`, type: "Exam", cat: "Tests", w, dow: 4, time: "11:00", effort: [4, 5]}));
    one(math, {title: "Math IA Topic Proposal", type: "Project", cat: "IA", w: 11, dow: 5, effort: [3, 4], big: true});
    const his = course("IB HIST HL", "IB History HL", "history", [[2, 3, 5], "13:00", "14:20"], {Essays: [50, "Assignment"], Tests: [35, "Exam"], Reading: [15, "Reading"]}, {mode: "items"});
    weekly(his, {title: n => `Reading Notes ${n}`, type: "Reading", cat: "Reading", dow: 1, weeks: noBreak(range(1, 14), FB), effort: [1, 1.5], known: 5, phrase: n => `history reading notes due mon`});
    [5, 10, 13].forEach((w, i) => one(his, {title: `Paper 2 Practice Essay ${i + 1}`, type: "Assignment", cat: "Essays", w, dow: 4, effort: [3, 4], big: true}));
    one(his, {title: "Cold War Test", type: "Exam", cat: "Tests", w: 8, dow: 5, time: "13:00", effort: [5, 6]});
    const tok = course("IB TOK", "Theory of Knowledge", "tok", [[3], "14:30", "15:50"], {Essay: [60, "Assignment"], Exhibition: [40, "Project"]}, {mode: "items"});
    one(tok, {title: "TOK Exhibition Draft", type: "Project", cat: "Exhibition", w: 9, dow: 3, effort: [5, 6], big: true});
    one(tok, {title: "TOK Essay Outline", type: "Assignment", cat: "Essay", w: 13, dow: 3, effort: [4, 5], big: true});
    P.push({id: "hannah", name: "Hannah Schmidt", blurb: "IB Diploma year 1, very organized, phone only, free. Gets a test moved earlier by a week in October.", level: "hs", start: F, brk: FB, device: "phone", plan: "free",
      courses: [bio, eng, math, his, tok],
      prof: {style: "planner", open: 0.9, openHour: [16, 20], hours: [3, 3, 3, 3, 2, 2, 3.5], stated: 3, comply: 0.8, log: 0.7, focus: 0.3, markDone: 0.95, grade: 0.9, fc: 0.8, prep: 0.6, ws: 0.5, ai: 0.3, careful: 0.9, ability: 0.87, eff: 1.0, adjustToday: 0.5},
      surprises: [{kind: "move", course: "IB HIST HL", title: "Cold War Test", by: -7, d: day(5, 2)}]});
  }

  // 14. Tyler Nguyen: business, procrastinator, group project, drops ACCT in week 5; free, phone
  {
    const mk = course("MKTG 300", "Marketing Principles", "marketing", [[1, 3], "10:00", "11:15"], {Project: [40, "Project"], Quizzes: [20, "Quiz"], Exams: [40, "Exam"]}, {mode: "cats"});
    one(mk, {title: "Group Marketing Plan: Situation Analysis", type: "Project", cat: "Project", w: 6, dow: 5, time: "23:59", effort: [5, 6], big: true});
    one(mk, {title: "Group Marketing Plan: Final Report", type: "Project", cat: "Project", w: 13, dow: 5, time: "23:59", effort: [12, 15], big: true});
    weekly(mk, {title: n => `Chapter Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [0.5, 1]});
    [7, 14].forEach((w, i) => one(mk, {title: i ? "Final Exam" : "Midterm", type: "Exam", cat: "Exams", w, dow: 3, time: "10:00", effort: [5, 6]}));
    const fin = course("FIN 301", "Principles of Finance", "finance", [[2, 4], "12:30", "13:45"], {Homework: [30, "Assignment"], Exams: [70, "Exam"]}, {mode: "cats"});
    weekly(fin, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 4, time: "12:30", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2.5], known: 7, phrase: n => `fin hw ${n} due thurs`});
    [5, 10, 14].forEach((w, i) => one(fin, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 2, time: "12:30", effort: [5, 7]}));
    const acc = course("ACCT 302", "Intermediate Accounting", "acct", [[1, 3], "14:00", "15:15"], {Homework: [30, "Assignment"], Exams: [70, "Exam"]}, {mode: "cats"});
    weekly(acc, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 3, time: "14:00", weeks: noBreak(range(1, 13), SB), effort: [2, 3]});
    [5, 10, 14].forEach((w, i) => one(acc, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 1, time: "14:00", effort: [6, 8]}));
    const mg = course("MGMT 340", "Organizational Behavior", "ob", [[2], "16:00", "18:45"], {Presentations: [40, "Other"], Reflections: [30, "Assignment"], Participation: [30, "Reading"]}, {mode: "items"});
    one(mg, {title: "Team Presentation 1", type: "Other", cat: "Presentations", w: 6, dow: 2, time: "16:00", effort: [4, 5], big: true});
    one(mg, {title: "Team Presentation 2", type: "Other", cat: "Presentations", w: 12, dow: 2, time: "16:00", effort: [5, 6], big: true});
    weekly(mg, {title: n => `Reflection Paper ${n}`, type: "Assignment", cat: "Reflections", dow: 7, time: "23:59", weeks: [3, 5, 9, 11, 13], effort: [1.5, 2]});
    weekly(mg, {title: n => `Case Reading ${n}`, type: "Reading", cat: "Participation", dow: 2, time: "16:00", weeks: noBreak(range(1, 13), SB), effort: [1, 1.5]});
    P.push({id: "tyler", name: "Tyler Nguyen", blurb: "Business junior, social, does the minimum until the deadline. Drops Intermediate Accounting in week 5. Free, phone.", level: "college", start: S, brk: SB, device: "phone", plan: "free",
      courses: [mk, fin, acc, mg],
      prof: {style: "procrastinator", open: 0.5, openHour: [11, 24], hours: [2.5, 2.5, 2.5, 2, 1, 1, 2.5], stated: 3, comply: 0.3, log: 0.2, focus: 0.05, markDone: 0.6, grade: 0.4, fc: 0.15, prep: 0.1, ws: 0.3, ai: 0.5, careful: 0.3, ability: 0.76, eff: 1.0, adjustToday: 0.05},
      surprises: [{kind: "drop", course: "ACCT 302", d: day(5, 3)}]});
  }

  // 15. Zoe Thompson: first-year psych major, crammer, free, phone; pop quiz in week 6
  {
    const psy = course("PSYC 101", "General Psychology", "psych", [[1, 3, 5], "10:00", "10:50"], {Quizzes: [20, "Quiz"], Exams: [60, "Exam"], Paper: [20, "Assignment"]}, {mode: "cats"});
    weekly(psy, {title: n => `LearnSmart Module ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1]});
    [4, 8, 12].forEach((w, i) => one(psy, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 5, time: "10:00", effort: [5, 6]}));
    one(psy, {title: "Final Exam", type: "Exam", cat: "Exams", w: 14, dow: 5, time: "10:00", effort: [6, 8]});
    one(psy, {title: "Research Participation Paper", type: "Assignment", cat: "Paper", w: 11, dow: 5, time: "23:59", effort: [4, 5], big: true});
    const eng = course("ENGL 101", "First-Year Writing", "eng", [[2, 4], "11:00", "12:15"], {Essays: [70, "Assignment"], Homework: [30, "Other"]}, {mode: "items"});
    weekly(eng, {title: n => `Homework ${n}`, type: "Other", cat: "Homework", dow: 2, time: "11:00", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1], known: 5, phrase: n => `eng hw due tues`});
    one(eng, {title: "Personal Essay", type: "Assignment", cat: "Essays", w: 4, dow: 5, time: "23:59", effort: [5, 6], big: true});
    one(eng, {title: "Analytical Essay", type: "Assignment", cat: "Essays", w: 9, dow: 5, time: "23:59", effort: [7, 8], big: true});
    one(eng, {title: "Research Paper", type: "Assignment", cat: "Essays", w: 13, dow: 5, time: "23:59", effort: [10, 12], big: true});
    const bio = course("BIO 101", "General Biology", "bio", [[2, 4], "08:00", "09:15"], {Labs: [25, "Lab"], Quizzes: [15, "Quiz"], Exams: [60, "Exam"]}, {mode: "cats"});
    weekly(bio, {title: n => `Lab ${n} Report`, type: "Lab", cat: "Labs", dow: 1, time: "23:59", weeks: [2, 3, 5, 7, 9, 11, 13], effort: [2, 2.5]});
    weekly(bio, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 4, time: "08:00", weeks: [3, 5, 9, 12], effort: [1, 1.5]});
    [6, 11, 14].forEach((w, i) => one(bio, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: i === 2 ? 3 : 4, time: "08:00", effort: [6, 7]}));
    const math = course("MATH 105", "Precalculus", "math", [[1, 3, 5], "13:00", "13:50"], {Homework: [20, "Assignment"], Exams: [80, "Exam"]}, {mode: "cats"});
    weekly(math, {title: n => `ALEKS Homework ${n}`, type: "Assignment", cat: "Homework", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2]});
    [5, 10, 14].forEach((w, i) => one(math, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: i === 2 ? 2 : 3, time: "13:00", effort: [5, 6]}));
    const sem = course("UNIV 100", "First-Year Seminar", "seminar", [[2], "15:00", "15:50"], {Reflections: [60, "Assignment"], Presentation: [40, "Other"]}, {mode: "items"});
    weekly(sem, {title: n => `Reflection ${n}`, type: "Assignment", cat: "Reflections", dow: 7, time: "23:59", weeks: [3, 6, 10, 13], effort: [1, 1.5]});
    one(sem, {title: "Group Presentation", type: "Other", cat: "Presentation", w: 12, dow: 2, time: "15:00", effort: [3, 4], big: true});
    P.push({id: "zoe", name: "Zoe Thompson", blurb: "First-year psych major; opens the app most nights but crams for exams. Free, phone.", level: "college", start: S, brk: SB, device: "phone", plan: "free",
      courses: [psy, eng, bio, math, sem],
      prof: {style: "crammer", open: 0.75, openHour: [20, 24], hours: [3, 3, 3, 3, 1.5, 1.5, 3], stated: 3, comply: 0.45, log: 0.35, focus: 0.15, markDone: 0.8, grade: 0.6, fc: 0.6, prep: 0.3, ws: 0.4, ai: 0.4, careful: 0.5, ability: 0.79, eff: 1.0, adjustToday: 0.2},
      surprises: [{kind: "popquiz", course: "BIO 101", d: day(6, 3), title: "Pop Quiz on Cell Respiration", w: 1, phrase: "bio pop quiz thursday on cell respiration", lead: 1}]});
  }

  // 16. Omar Haddad: CC transfer STEM track, works weekends; chem midterm goes badly; free, phone
  {
    const chem = course("CHEM 101", "General Chemistry I", "chem", [[1, 3], "08:00", "09:15"], {Homework: [15, "Assignment"], Labs: [20, "Lab"], Exams: [40, "Exam"], Final: [25, "Final"]}, {mode: "cats", goal: 85});
    weekly(chem, {title: n => `Homework Ch ${n}`, type: "Assignment", cat: "Homework", dow: 5, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2, 3]});
    weekly(chem, {title: n => `Lab ${n} Report`, type: "Lab", cat: "Labs", dow: 4, time: "23:59", weeks: [2, 3, 5, 6, 9, 10, 12, 13], effort: [2, 3]});
    [5, 11].forEach((w, i) => one(chem, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 3, time: "08:00", effort: [7, 9]}));
    one(chem, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 3, time: "08:00", effort: [10, 12]});
    const calc = course("MATH 141", "Calculus I", "calc", [[1, 2, 3, 4], "10:00", "10:50"], {Homework: [20, "Assignment"], Quizzes: [15, "Quiz"], Exams: [40, "Exam"], Final: [25, "Final"]}, {mode: "cats"});
    weekly(calc, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 2, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2, 2.5]});
    weekly(calc, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 4, time: "10:00", weeks: [2, 4, 6, 9, 11, 13], effort: [1, 1.5], known: 6, phrase: n => `calc quiz ${n} DAY`});
    [6, 12].forEach((w, i) => one(calc, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 4, time: "10:00", effort: [7, 8]}));
    one(calc, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 4, time: "10:00", effort: [10, 12]});
    const phys = course("PHYS 131", "Physics I (Algebra-based)", "physics", [[2, 4], "13:00", "14:15"], {Homework: [20, "Assignment"], Labs: [20, "Lab"], Exams: [60, "Exam"]}, {mode: "cats"});
    weekly(phys, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2.5]});
    weekly(phys, {title: n => `Lab ${n}`, type: "Lab", cat: "Labs", dow: 4, time: "13:00", weeks: [3, 5, 7, 10, 12], effort: [1.5, 2]});
    [7, 14].forEach((w, i) => one(phys, {title: i ? "Final Exam" : "Midterm", type: "Exam", cat: "Exams", w, dow: 2, time: "13:00", effort: [7, 9]}));
    P.push({id: "omar", name: "Omar Haddad", blurb: "Community college STEM transfer track; works weekends at his family's restaurant. First chem exam goes badly. Free, phone.", level: "cc", start: S, brk: SB, device: "phone", plan: "free",
      courses: [chem, calc, phys],
      prof: {style: "steady", open: 0.75, openHour: [18, 22], hours: [3, 3, 3, 3, 2.5, 0.5, 1], stated: 3, comply: 0.6, log: 0.45, focus: 0.2, markDone: 0.8, grade: 0.8, fc: 0.5, prep: 0.5, ws: 0.1, ai: 0.3, careful: 0.6, ability: 0.81, eff: 1.05, adjustToday: 0.3},
      surprises: [{kind: "gradeDrop", course: "CHEM 101", title: "Exam 1", by: 0.3}]});
  }

  // 17. Grace Liu: education major with a field practicum; planner, Pro, desktop
  {
    const prac = course("EDUC 300", "Field Practicum", "practicum", [[2, 4], "07:30", "12:00"], {Logs: [40, "Other"], Observations: [30, "Assignment"], Portfolio: [30, "Project"]}, {mode: "items"});
    weekly(prac, {title: n => `Practicum Log ${n}`, type: "Other", cat: "Logs", dow: 7, time: "23:59", weeks: noBreak(range(2, 13), SB), effort: [1, 1.5]});
    weekly(prac, {title: n => `Classroom Observation ${n}`, type: "Assignment", cat: "Observations", dow: 5, time: "23:59", weeks: [3, 6, 10, 12], effort: [2, 3]});
    one(prac, {title: "Teaching Portfolio", type: "Project", cat: "Portfolio", w: 14, dow: 5, time: "23:59", effort: [12, 15], big: true});
    const lp = course("EDUC 320", "Curriculum and Lesson Planning", "lesson planning", [[1, 3], "13:00", "14:15"], {Plans: [60, "Assignment"], Unit: [40, "Project"]}, {mode: "items"});
    weekly(lp, {title: n => `Lesson Plan ${n}`, type: "Assignment", cat: "Plans", dow: 3, time: "13:00", weeks: [2, 4, 6, 9, 11], effort: [3, 4], big: true});
    one(lp, {title: "Unit Plan", type: "Project", cat: "Unit", w: 13, dow: 3, time: "13:00", effort: [12, 15], big: true});
    const dev = course("PSYC 310", "Child Development", "child dev", [[1, 3], "15:00", "16:15"], {Quizzes: [20, "Quiz"], Exams: [50, "Exam"], Paper: [30, "Assignment"]}, {mode: "cats"});
    weekly(dev, {title: n => `Chapter Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [0.75, 1]});
    [7, 14].forEach((w, i) => one(dev, {title: i ? "Final Exam" : "Midterm", type: "Exam", cat: "Exams", w, dow: 3, time: "15:00", effort: [6, 8]}));
    one(dev, {title: "Child Observation Paper", type: "Assignment", cat: "Paper", w: 11, dow: 5, time: "23:59", effort: [8, 10], big: true});
    const lit = course("ENGL 330", "Children's Literature", "kid lit", [[5], "10:00", "12:30"], {Responses: [40, "Reading"], Essays: [60, "Assignment"]}, {mode: "items"});
    weekly(lit, {title: n => `Book Response ${n}`, type: "Reading", cat: "Responses", dow: 4, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2]});
    one(lit, {title: "Picture Book Analysis Essay", type: "Assignment", cat: "Essays", w: 6, dow: 5, time: "10:00", effort: [5, 6], big: true});
    one(lit, {title: "Final Essay", type: "Assignment", cat: "Essays", w: 14, dow: 5, time: "10:00", effort: [8, 10], big: true});
    P.push({id: "grace", name: "Grace Liu", blurb: "Education senior in a field placement Tue/Thu mornings; meticulous planner, Pro, desktop.", level: "college", start: S, brk: SB, device: "desktop", plan: "pro",
      courses: [prac, lp, dev, lit],
      prof: {style: "planner", open: 0.95, openHour: [17, 20], hours: [3, 2, 3, 2, 3, 3, 3.5], stated: 3, comply: 0.85, log: 0.85, focus: 0.5, markDone: 0.95, grade: 0.95, fc: 0.5, prep: 0.7, ws: 0.7, ai: 0.5, careful: 0.95, ability: 0.9, eff: 1.0, adjustToday: 0.6},
      surprises: []});
  }

  // 18. Noah Bennett: HS senior (fall) with college applications, procrastinator, free, desktop
  {
    const calc = course("AP CALC BC", "AP Calculus BC", "calc", [[1, 2, 3, 4, 5], "08:00", "08:50"], {Homework: [15, "Assignment"], Quizzes: [25, "Quiz"], Tests: [60, "Exam"]}, {mode: "cats"});
    weekly(calc, {title: n => `Homework Set ${n}`, type: "Assignment", cat: "Homework", dow: 3, weeks: noBreak(range(1, 14), FB), effort: [1, 1.5]});
    weekly(calc, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 2, weeks: [2, 5, 8, 11, 13], effort: [1, 1.5]});
    [4, 9, 14].forEach((w, i) => one(calc, {title: `Unit Test ${i + 1}`, type: "Exam", cat: "Tests", w, dow: 5, time: "08:00", effort: [5, 6]}));
    const phys = course("AP PHYS C", "AP Physics C: Mechanics", "physics", [[1, 2, 3, 4, 5], "09:00", "09:50"], {Labs: [25, "Lab"], Homework: [15, "Assignment"], Tests: [60, "Exam"]}, {mode: "cats"});
    weekly(phys, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "Homework", dow: 1, weeks: noBreak(range(1, 14), FB), effort: [1.5, 2], known: 5, phrase: n => `physics pset ${n} due monday`});
    weekly(phys, {title: n => `Lab Report ${n}`, type: "Lab", cat: "Labs", dow: 4, weeks: [3, 6, 9, 12], effort: [2.5, 3]});
    [5, 10, 14].forEach((w, i) => one(phys, {title: `Unit Test ${i + 1}`, type: "Exam", cat: "Tests", w, dow: 3, time: "09:00", effort: [5, 6]}));
    const lit = course("AP LIT", "AP English Literature", "lit", [[1, 2, 3, 4, 5], "10:00", "10:50"], {Essays: [60, "Assignment"], Reading: [20, "Reading"], Quizzes: [20, "Quiz"]}, {mode: "items"});
    weekly(lit, {title: n => `Timed Essay ${n} Revision`, type: "Assignment", cat: "Essays", dow: 5, weeks: [3, 6, 9, 12], effort: [2, 3], big: true});
    weekly(lit, {title: n => `Novel Reading Check ${n}`, type: "Quiz", cat: "Quizzes", dow: 1, weeks: [2, 4, 6, 8, 10, 12], effort: [2, 3]});
    weekly(lit, {title: n => `Annotations Set ${n}`, type: "Reading", cat: "Reading", dow: 3, weeks: [2, 4, 6, 8, 10, 12, 14], effort: [1, 1.5]});
    const gov = course("AP GOV", "AP US Government", "gov", [[1, 2, 3, 4, 5], "12:30", "13:20"], {Tests: [50, "Exam"], Projects: [30, "Project"], Homework: [20, "Assignment"]}, {mode: "cats"});
    weekly(gov, {title: n => `Case Brief ${n}`, type: "Assignment", cat: "Homework", dow: 4, weeks: [2, 4, 6, 9, 11, 13], effort: [1, 1.5]});
    [6, 13].forEach((w, i) => one(gov, {title: `Unit Test ${i + 1}`, type: "Exam", cat: "Tests", w, dow: 2, time: "12:30", effort: [4, 5]}));
    one(gov, {title: "Civic Action Project", type: "Project", cat: "Projects", w: 11, dow: 5, effort: [8, 10], big: true});
    const apps = course("APPS", "College Applications", "apps", [[], "", ""], {Apps: [100, "Other"]}, {mode: "items"});
    one(apps, {title: "Common App Personal Essay", type: "Other", cat: "Apps", w: 9, dow: 7, time: "23:59", effort: [10, 14], big: true});
    one(apps, {title: "Early Action Supplements", type: "Other", cat: "Apps", w: 10, dow: 7, time: "23:59", effort: [8, 10], big: true});
    one(apps, {title: "Regular Decision Supplements", type: "Other", cat: "Apps", w: 15, dow: 4, time: "23:59", effort: [8, 10], big: true});
    P.push({id: "noah", name: "Noah Bennett", blurb: "High school senior, 3 APs plus college applications (Nov 1 early action). Procrastinates, laptop, free.", level: "hs", start: F, brk: FB, device: "desktop", plan: "free",
      courses: [calc, phys, lit, gov, apps], ungraded: ["APPS"],
      prof: {style: "procrastinator", open: 0.55, openHour: [19, 24], hours: [3, 3, 3, 3, 1.5, 2, 3.5], stated: 3, comply: 0.35, log: 0.25, focus: 0.15, markDone: 0.6, grade: 0.5, fc: 0.3, prep: 0.2, ws: 0.7, ai: 0.6, careful: 0.4, ability: 0.83, eff: 1.0, adjustToday: 0.1},
      surprises: []});
  }

  // 19. Fatima Okafor: sociology senior with a capstone thesis (proposal, lit review, draft, final), free, desktop, steady
  {
    const cap = course("SOC 490", "Senior Capstone Seminar", "capstone", [[3], "14:00", "16:30"], {Thesis: [70, "Assignment"], Presentation: [15, "Other"], Participation: [15, "Reading"]}, {mode: "items"});
    one(cap, {title: "Thesis Proposal", type: "Assignment", cat: "Thesis", w: 3, dow: 5, time: "23:59", effort: [5, 6], big: true});
    one(cap, {title: "Literature Review", type: "Assignment", cat: "Thesis", w: 6, dow: 5, time: "23:59", effort: [12, 15], big: true});
    one(cap, {title: "Thesis Draft", type: "Assignment", cat: "Thesis", w: 10, dow: 5, time: "23:59", effort: [18, 22], big: true});
    one(cap, {title: "Final Thesis Paper", type: "Assignment", cat: "Thesis", w: 14, dow: 5, time: "23:59", effort: [12, 15], big: true});
    one(cap, {title: "Capstone Presentation", type: "Other", cat: "Presentation", w: 13, dow: 3, time: "14:00", effort: [5, 6], big: true});
    weekly(cap, {title: n => `Seminar Reading ${n}`, type: "Reading", cat: "Participation", dow: 3, time: "14:00", weeks: noBreak(range(1, 12), SB), effort: [1.5, 2]});
    const meth = course("SOC 350", "Research Methods", "methods", [[1, 3], "10:00", "11:15"], {Assignments: [40, "Assignment"], Exams: [60, "Exam"]}, {mode: "cats"});
    weekly(meth, {title: n => `Methods Assignment ${n}`, type: "Assignment", cat: "Assignments", dow: 1, time: "10:00", weeks: [2, 4, 6, 9, 11, 13], effort: [2.5, 3]});
    [7, 14].forEach((w, i) => one(meth, {title: i ? "Final Exam" : "Midterm", type: "Exam", cat: "Exams", w, dow: 1, time: "10:00", effort: [6, 8]}));
    const st = course("STAT 300", "Applied Statistics", "stats", [[2, 4], "12:30", "13:45"], {Homework: [30, "Assignment"], Exams: [70, "Exam"]}, {mode: "cats"});
    weekly(st, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 4, time: "12:30", weeks: noBreak(range(1, 13), SB), effort: [2, 3], known: 6, phrase: n => `stats hw ${n} due thursday`});
    [5, 10, 14].forEach((w, i) => one(st, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 2, time: "12:30", effort: [6, 7]}));
    const sp = course("SPAN 301", "Spanish Conversation", "spanish", [[1, 3, 5], "09:00", "09:50"], {Compositions: [40, "Assignment"], Orals: [30, "Other"], Quizzes: [30, "Quiz"]}, {mode: "items"});
    weekly(sp, {title: n => `Composición ${n}`, type: "Assignment", cat: "Compositions", dow: 5, time: "09:00", weeks: [3, 6, 9, 12], effort: [2, 3]});
    weekly(sp, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 3, time: "09:00", weeks: [2, 4, 6, 10, 12], effort: [1, 1.5]});
    one(sp, {title: "Oral Presentation", type: "Other", cat: "Orals", w: 11, dow: 1, time: "09:00", effort: [3, 4], big: true});
    P.push({id: "fatima", name: "Fatima Okafor", blurb: "Sociology senior writing a capstone thesis; first-generation student, steady worker. Free, laptop.", level: "college", start: S, brk: SB, device: "desktop", plan: "free",
      courses: [cap, meth, st, sp],
      prof: {style: "steady", open: 0.8, openHour: [9, 18], hours: [3.5, 3.5, 3, 3.5, 3, 2, 3], stated: 3.5, comply: 0.65, log: 0.6, focus: 0.3, markDone: 0.9, grade: 0.85, fc: 0.3, prep: 0.4, ws: 0.9, ai: 0.6, careful: 0.75, ability: 0.86, eff: 1.0, adjustToday: 0.3},
      surprises: []});
  }

  // 20. Carlos Rivera: night-shift warehouse worker taking online classes; rarely opens the app; free, phone
  {
    const cis = course("CIS 120", "Intro to Programming (Online)", "programming", [[], "", ""], {Labs: [50, "Lab"], Quizzes: [20, "Quiz"], Final: [30, "Final"]}, {mode: "cats", online: true});
    weekly(cis, {title: n => `Programming Lab ${n}`, type: "Lab", cat: "Labs", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2.5, 3.5]});
    weekly(cis, {title: n => `Module Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: [3, 6, 10, 13], effort: [0.75, 1]});
    one(cis, {title: "Final Exam", type: "Exam", cat: "Final", w: 14, dow: 6, time: "23:59", effort: [5, 6]});
    const eng = course("ENGL 101", "English Composition (Online)", "english", [[], "", ""], {Essays: [70, "Assignment"], Posts: [30, "Other"]}, {mode: "items", online: true});
    weekly(eng, {title: n => `Discussion Post ${n}`, type: "Other", cat: "Posts", dow: 4, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1]});
    one(eng, {title: "Descriptive Essay", type: "Assignment", cat: "Essays", w: 4, dow: 7, time: "23:59", effort: [5, 6], big: true});
    one(eng, {title: "Cause and Effect Essay", type: "Assignment", cat: "Essays", w: 9, dow: 7, time: "23:59", effort: [6, 8], big: true});
    one(eng, {title: "Argumentative Research Essay", type: "Assignment", cat: "Essays", w: 13, dow: 7, time: "23:59", effort: [10, 12], big: true});
    const his = course("HIST 101", "US History to 1877 (Online)", "history", [[], "", ""], {Quizzes: [30, "Quiz"], Essays: [30, "Assignment"], Exams: [40, "Exam"]}, {mode: "cats", online: true});
    weekly(his, {title: n => `Chapter Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1]});
    one(his, {title: "Primary Source Essay", type: "Assignment", cat: "Essays", w: 10, dow: 7, time: "23:59", effort: [5, 6], big: true});
    [7, 14].forEach((w, i) => one(his, {title: i ? "Final Exam" : "Midterm Exam", type: "Exam", cat: "Exams", w, dow: 6, time: "23:59", effort: [4, 5]}));
    const math = course("MATH 100", "Intermediate Algebra", "math", [[2, 4], "16:00", "17:15"], {Homework: [30, "Assignment"], Tests: [70, "Exam"]}, {mode: "cats"});
    weekly(math, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 4, time: "16:00", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2], known: 6, phrase: n => `math homework ${n} due thursday 4pm`});
    [5, 10, 14].forEach((w, i) => one(math, {title: i === 2 ? "Final Exam" : `Test ${i + 1}`, type: "Exam", cat: "Tests", w, dow: i === 2 ? 2 : 4, time: "16:00", effort: [4, 5]}));
    P.push({id: "carlos", name: "Carlos Rivera", blurb: "Works night shifts (10 PM-6 AM) in a warehouse, sleeps mornings, takes 3 online classes and one in person. Opens the app rarely. Free, phone.", level: "cc", start: S, brk: SB, device: "phone", plan: "free",
      courses: [cis, eng, his, math], shifts: [{days: [0, 1, 2, 3, 4], start: "22:00", end: "23:59"}], shiftPhrase: "work 10pm-6am sun-thu",
      prof: {style: "procrastinator", open: 0.35, openHour: [14, 17], hours: [2, 2, 2, 2, 2, 3, 3], stated: 2, comply: 0.4, log: 0.15, focus: 0.05, markDone: 0.5, grade: 0.3, fc: 0.1, prep: 0.1, ws: 0.3, ai: 0.3, careful: 0.3, ability: 0.7, eff: 1.1, adjustToday: 0.05},
      surprises: []});
  }
  return P;
}

// Turns the templates into concrete item lists with stable keys, weights and true efforts
function finalize(p){
  const r = rng("items:" + p.id);
  p.courses.forEach((c, ci) => {
    c.id = "c" + (ci + 1);
    // weights: each category's percent shared equally by the items in it (an item with its own w keeps it within the category)
    const byCat = {};
    c.items.forEach(it => { (byCat[it.cat] = byCat[it.cat] || []).push(it); });
    Object.keys(byCat).forEach(cat => { const pct = (c.cats[cat] || [0])[0]; byCat[cat].forEach(it => { it.wt = Math.round(pct / byCat[cat].length * 100) / 100; }); });
    // draft milestones are separate items carved out of the paper's category share (10% of it each)
    const extra = [];
    c.items.forEach(it => {
      (it.drafts || []).forEach(dr => {
        const share = Math.round(it.wt * 0.15 * 100) / 100; it.wt = Math.round((it.wt - share) * 100) / 100;
        extra.push({title: dr.title, type: it.type, cat: it.cat, d: day(dr.w, it.d % 7 + 1), time: it.time, effort: [dr.effort, dr.effort], known: "syl", phrase: null, big: true, wt: share, draftOf: it.title});
      });
    });
    c.items.push(...extra);
    c.items.forEach((it, k) => {
      it.key = `${c.id}-${k}`; it.course = c.code; it.cid = c.id;
      const [a, b] = it.effort; let e = a + (b - a) * r();
      if (p.writingEff && /essay|paper|journal|response|brief/i.test(it.title)) e *= p.writingEff;
      it.E = Math.round(e * (p.prof.eff || 1) * 4) / 4;
      it.exam = it.type === "Exam" || it.type === "Quiz";
      it.big = it.big || it.type === "Exam" && !/quiz/i.test(it.title) || it.wt >= 10;
      it.ungraded = (p.ungraded || []).includes(c.code);
    });
    c.items.sort((a, b) => a.d - b.d);
  });
  p.items = [].concat(...p.courses.map(c => c.items));
  return p;
}

function personas(){ return build().map(finalize); }
module.exports = {personas, rng, SPRING, FALL, WEEKS, DOW, day, course, weekly, one, range, noBreak, finalize};
