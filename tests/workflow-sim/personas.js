// Students for tests/workflow-sim.e2e.js: 20 fictional students, each with a realistic ~15-week term and their own way of
// studying, expressed as a list of workflows (tests/workflow-sim/wf/<id>.js) they use in Studyboard.
// Built with the term builders of tests/student-sim/personas.js (course, weekly, one, finalize), so every item has a key,
// a course, a weight (wt), a due day (d), true effort hours (E) and how it becomes known ("syl" or N days before it's due).
//
// Fields the harness reads (tests/workflow-sim/core.js):
//   id, name, blurb, level ("hs" | "cc" | "college" | "grad"), start (the term's first Monday), brk (break week), device ("phone" | "desktop"),
//   plan ("free" | "pro" | "trial"), ai (true: a Gemini key of their own, answered by the harness's fake Gemini), minor (under 18),
//   seedMode ("syllabus": courses + syllabus items already in the app on day 0 | "courses": courses only | "empty": nothing),
//   prof: {open (chance of opening the app on a day), openHour [from, to], stated (study hours a day they tell the app),
//          ability (0..1), diligence (chance an item is done on time), markDone (chance they tick it off in the app), careful (0..1)},
//   workflows: ["id", ...] in the order they run on each open, wfp: {id: {...params for that workflow}},
//   shifts: [{days: [1..7], start, end, label}] (jobs, clinicals, practice), surprises: [...]
const B = require("../student-sim/personas");
const {course, weekly, one, range, noBreak, finalize, SPRING, FALL, day} = B;

function build(){
  const P = [];
  const S = SPRING, F = FALL, SB = 8, FB = 7;

  /* ======================= Cluster A: reading, notes and knowledge ======================= */

  // 1. Amara Okafor: 2L law student. Casebook reading every night, case briefs as notes, one 100% final per course.
  {
    const torts = course("LAW 610", "Advanced Torts", "torts", [[1, 3], "09:00", "10:30"], {Final: [90, "Exam"], Participation: [10, "Other"]}, {mode: "items"});
    weekly(torts, {title: n => `Read Casebook pp. ${100 + n * 35}-${130 + n * 35}`, type: "Reading", cat: "Participation", dow: 1, weeks: noBreak(range(1, 13), SB), effort: [2, 2.5], pages: 30});
    weekly(torts, {title: n => `Read Casebook pp. ${400 + n * 30}-${425 + n * 30}`, type: "Reading", cat: "Participation", dow: 3, weeks: noBreak(range(1, 13), SB), effort: [1.75, 2.25], pages: 25});
    one(torts, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 2, time: "09:00", effort: [25, 30]});
    const evid = course("LAW 640", "Evidence", "evidence", [[2, 4], "13:00", "14:30"], {Midterm: [30, "Exam"], Final: [70, "Exam"]}, {mode: "items"});
    weekly(evid, {title: n => `Evidence Reading Assignment ${n} (40 pages)`, type: "Reading", cat: "Final", dow: 2, weeks: noBreak(range(1, 13), SB), effort: [2.5, 3], pages: 40});
    one(evid, {title: "Midterm Exam", type: "Exam", cat: "Midterm", w: 7, dow: 4, time: "13:00", effort: [12, 15]});
    one(evid, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 4, time: "13:00", effort: [25, 30]});
    const lw = course("LAW 700", "Legal Writing Seminar", "seminar", [[3], "15:00", "17:00"], {Memos: [40, "Assignment"], Paper: [60, "Assignment"]}, {mode: "items"});
    one(lw, {title: "Office Memo 1", type: "Assignment", cat: "Memos", w: 4, dow: 5, time: "17:00", effort: [8, 10]});
    one(lw, {title: "Office Memo 2", type: "Assignment", cat: "Memos", w: 10, dow: 5, time: "17:00", effort: [8, 10]});
    one(lw, {title: "Seminar Paper", type: "Assignment", cat: "Paper", w: 14, dow: 5, time: "17:00", effort: [35, 40], big: true});
    P.push({id: "amara", name: "Amara Okafor", blurb: "2L law student. Reads 60-100 casebook pages a night, briefs every case as a note, studies for 100% finals.", level: "grad", start: S, brk: SB, device: "desktop", plan: "free", ai: false, seedMode: "syllabus",
      courses: [torts, evid, lw], prof: {open: 0.92, openHour: [18, 20], stated: 4, ability: 0.86, diligence: 0.92, markDone: 0.9, careful: 0.9},
      workflows: ["reading-pace", "notes-links", "search", "exam-prep", "focus"],
      wfp: {"reading-pace": {pagesPerHour: 14}, "notes-links": {briefsPerReading: 2}, focus: {mode: "pomodoro", use: 0.5}}});
  }

  // 2. Chloe Dubois: psychology junior moving from Notion; keeps notes, exports a backup, then rolls into the next term.
  {
    const rm = course("PSYC 301", "Research Methods", "methods", [[1, 3], "10:00", "11:15"], {Labs: [25, "Lab"], Proposal: [25, "Assignment"], Exams: [50, "Exam"]}, {mode: "cats"});
    weekly(rm, {title: n => `SPSS Lab ${n}`, type: "Lab", cat: "Labs", dow: 5, time: "23:59", weeks: [2, 3, 5, 6, 9, 10, 12], effort: [1.5, 2]});
    one(rm, {title: "Research Proposal", type: "Assignment", cat: "Proposal", w: 12, dow: 5, time: "23:59", effort: [12, 15], big: true});
    one(rm, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 3, time: "10:00", effort: [6, 8]});
    one(rm, {title: "Final Exam", type: "Exam", cat: "Exams", w: 15, dow: 1, time: "10:00", effort: [8, 10]});
    const cog = course("PSYC 330", "Cognitive Psychology", "cog", [[2, 4], "13:00", "14:15"], {Reading: [10, "Reading"], Responses: [20, "Assignment"], Exams: [70, "Exam"]}, {mode: "cats"});
    weekly(cog, {title: n => `Chapter ${n} Reading`, type: "Reading", cat: "Reading", dow: 2, weeks: noBreak(range(1, 13), SB), effort: [1, 1.5], pages: 25});
    weekly(cog, {title: n => `Reading Response ${n}`, type: "Assignment", cat: "Responses", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [1, 1.5], known: 7, phrase: n => `cog reading response ${n} due DAY`});
    [5, 10, 15].forEach((w, i) => one(cog, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 4, time: "13:00", effort: [6, 8]}));
    const soc = course("SOC 210", "Social Problems", "soc", [[1, 3], "14:00", "15:15"], {Discussion: [20, "Other"], Essays: [50, "Assignment"], Final: [30, "Exam"]}, {mode: "items"});
    weekly(soc, {title: n => `Discussion Board ${n}`, type: "Other", cat: "Discussion", dow: 6, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.5, 0.75]});
    one(soc, {title: "Essay 1: Inequality", type: "Assignment", cat: "Essays", w: 6, dow: 5, time: "23:59", effort: [6, 8]});
    one(soc, {title: "Essay 2: Policy Analysis", type: "Assignment", cat: "Essays", w: 12, dow: 5, time: "23:59", effort: [8, 10], big: true});
    one(soc, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 3, time: "14:00", effort: [5, 6]});
    P.push({id: "chloe", name: "Chloe Dubois", blurb: "Psychology junior who ran her whole life in Notion. Imports it, keeps lecture notes, backs up, then starts next term.", level: "college", start: S, brk: SB, device: "desktop", plan: "trial", trialDays: 14, ai: false, seedMode: "courses",
      courses: [rm, cog, soc], prof: {open: 0.85, openHour: [15, 22], stated: 3, ability: 0.84, diligence: 0.88, markDone: 0.85, careful: 0.8},
      workflows: ["notion-import", "notes-links", "search", "grades", "export-backup", "semester-rollover"],
      wfp: {"notion-import": {pages: 14, taskDb: true}, "export-backup": {when: "end", restore: true}}});
  }

  // 3. Ingrid Larsen: PhD student (2 seminars, TA, dissertation chapter). Asks her own material questions with AI.
  {
    const sem1 = course("SOC 801", "Qualitative Methods Seminar", "qual", [[2], "13:00", "16:00"], {Memos: [40, "Assignment"], Paper: [60, "Assignment"]}, {mode: "items"});
    weekly(sem1, {title: n => `Methods Memo ${n}`, type: "Assignment", cat: "Memos", dow: 1, time: "12:00", weeks: [2, 4, 6, 9, 11], effort: [3, 4]});
    weekly(sem1, {title: n => `Seminar Reading Week ${n}`, type: "Reading", cat: "Memos", dow: 2, weeks: noBreak(range(1, 13), SB), effort: [3, 4], pages: 80, ungradedItem: true});
    one(sem1, {title: "Final Methods Paper", type: "Assignment", cat: "Paper", w: 15, dow: 5, time: "17:00", effort: [30, 40], big: true});
    const sem2 = course("SOC 820", "Theory Seminar", "theory", [[4], "09:00", "12:00"], {Presentations: [30, "Project"], Paper: [70, "Assignment"]}, {mode: "items"});
    one(sem2, {title: "Seminar Presentation", type: "Project", cat: "Presentations", w: 6, dow: 4, time: "09:00", effort: [8, 10]});
    one(sem2, {title: "Theory Paper", type: "Assignment", cat: "Paper", w: 14, dow: 5, time: "23:59", effort: [30, 35], big: true});
    const diss = course("DISS 900", "Dissertation", "diss", [[], "", ""], {Chapter: [100, "Project"]}, {mode: "items"});
    one(diss, {title: "Chapter 2 Draft to Advisor", type: "Project", cat: "Chapter", w: 12, dow: 1, time: "09:00", effort: [60, 70], big: true});
    P.push({id: "ingrid", name: "Ingrid Larsen", blurb: "Third-year sociology PhD. Two seminars, a dissertation chapter and 15h/week TAing. Uses AI to query her own readings.", level: "grad", start: S, brk: SB, device: "desktop", plan: "pro", ai: true, seedMode: "syllabus",
      courses: [sem1, sem2, diss], prof: {open: 0.9, openHour: [8, 10], stated: 5, ability: 0.9, diligence: 0.85, markDone: 0.8, careful: 0.85},
      shifts: [{days: [1, 3], start: "10:00", end: "13:00", label: "TA sections"}, {days: [3], start: "15:00", end: "17:00", label: "TA office hours"}],
      workflows: ["availability", "breakdown", "doc-links", "notes-links", "ask-course"],
      wfp: {breakdown: {items: ["Chapter 2 Draft to Advisor", "Final Methods Paper", "Theory Paper"]}, "ask-course": {perWeek: 3}}});
  }

  // 4. Mei Lin: international biology senior (ESL). Notes per lecture, asks questions in English, makes cards and quizzes from notes.
  {
    const gen = course("BIOL 410", "Molecular Genetics", "genetics", [[1, 3, 5], "10:00", "10:50"], {ProblemSets: [20, "Assignment"], Midterms: [40, "Exam"], Final: [40, "Exam"]}, {mode: "cats"});
    weekly(gen, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "ProblemSets", dow: 5, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [2, 3]});
    one(gen, {title: "Midterm 1", type: "Exam", cat: "Midterms", w: 5, dow: 3, time: "10:00", effort: [8, 10]});
    one(gen, {title: "Midterm 2", type: "Exam", cat: "Midterms", w: 10, dow: 3, time: "10:00", effort: [8, 10]});
    one(gen, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 2, time: "08:00", effort: [12, 14]});
    const imm = course("BIOL 435", "Immunology", "immuno", [[2, 4], "11:00", "12:15"], {Quizzes: [20, "Quiz"], Exams: [60, "Exam"], Review: [20, "Assignment"]}, {mode: "cats"});
    weekly(imm, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 4, time: "11:00", weeks: [2, 4, 6, 9, 11, 13], effort: [1.5, 2], known: 6, phrase: n => `immuno quiz ${n} DAY`});
    weekly(imm, {title: n => `Textbook Chapter ${n}`, type: "Reading", cat: "Review", dow: 2, weeks: noBreak(range(1, 13), SB), effort: [1.5, 2.5], pages: 30, ungradedItem: true});
    one(imm, {title: "Literature Review", type: "Assignment", cat: "Review", w: 12, dow: 5, time: "23:59", effort: [12, 16], big: true});
    one(imm, {title: "Exam 1", type: "Exam", cat: "Exams", w: 6, dow: 2, time: "11:00", effort: [8, 10]});
    one(imm, {title: "Exam 2", type: "Exam", cat: "Exams", w: 14, dow: 4, time: "11:00", effort: [10, 12]});
    const eng = course("ENGL 205", "Scientific Writing", "sci writing", [[3], "14:00", "16:30"], {Assignments: [60, "Assignment"], Portfolio: [40, "Project"]}, {mode: "items"});
    weekly(eng, {title: n => `Writing Exercise ${n}`, type: "Assignment", cat: "Assignments", dow: 2, time: "14:00", weeks: [2, 3, 5, 6, 9, 10, 12], effort: [2, 3]});
    one(eng, {title: "Writing Portfolio", type: "Project", cat: "Portfolio", w: 15, dow: 3, time: "14:00", effort: [10, 12], big: true});
    P.push({id: "mei", name: "Mei Lin", blurb: "International biology senior from Taiwan aiming for grad school. Takes notes per lecture, asks her notes questions, makes cards and quizzes.", level: "college", start: S, brk: SB, device: "desktop", plan: "free", ai: true, seedMode: "syllabus",
      courses: [gen, imm, eng], prof: {open: 0.95, openHour: [20, 23], stated: 4, ability: 0.87, diligence: 0.93, markDone: 0.95, careful: 0.85},
      workflows: ["class-pages", "ask-course", "make-cards", "quizzes", "reading-pace"],
      wfp: {"class-pages": {notesPerLecture: 0.8}, "make-cards": {from: "notes"}, quizzes: {perExam: 2}}});
  }

  /* ======================= Cluster B: memory, flashcards and exams ======================= */

  // 5. Kenji Watanabe: Japanese minor + CS, 3 years of Anki history. Reviews on the phone on the train.
  {
    const jp = course("JAPN 202", "Intermediate Japanese II", "japanese", [[1, 2, 3, 4], "09:00", "09:50"], {Homework: [20, "Assignment"], Quizzes: [30, "Quiz"], Oral: [15, "Other"], Exams: [35, "Exam"]}, {mode: "cats"});
    weekly(jp, {title: n => `Workbook Lesson ${n + 12}`, type: "Assignment", cat: "Homework", dow: 3, weeks: noBreak(range(1, 13), SB), effort: [1, 1.5]});
    weekly(jp, {title: n => `Kanji Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, time: "09:00", weeks: noBreak(range(1, 13), SB), effort: [1, 1.5]});
    one(jp, {title: "Oral Interview", type: "Other", cat: "Oral", w: 12, dow: 2, time: "15:00", effort: [3, 4]});
    one(jp, {title: "Midterm Exam", type: "Exam", cat: "Exams", w: 7, dow: 4, time: "09:00", effort: [6, 8]});
    one(jp, {title: "Final Exam", type: "Exam", cat: "Exams", w: 15, dow: 1, time: "09:00", effort: [8, 10]});
    const ds = course("CS 251", "Data Structures", "data structures", [[2, 4], "13:00", "14:15"], {Projects: [45, "Project"], Exams: [55, "Exam"]}, {mode: "cats"});
    [3, 6, 10, 13].forEach((w, i) => one(ds, {title: `Project ${i + 1}`, type: "Project", cat: "Projects", w, dow: 5, time: "23:59", effort: [10, 14], known: 14, phrase: `data structures project ${i + 1} due DAY`}));
    one(ds, {title: "Midterm", type: "Exam", cat: "Exams", w: 8 === SB ? 9 : 8, dow: 4, time: "13:00", effort: [8, 10]});
    one(ds, {title: "Final Exam", type: "Exam", cat: "Exams", w: 15, dow: 3, time: "13:00", effort: [10, 12]});
    const ling = course("LING 101", "Introduction to Linguistics", "ling", [[1, 3], "11:00", "12:15"], {ProblemSets: [40, "Assignment"], Exams: [60, "Exam"]}, {mode: "cats"});
    weekly(ling, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "ProblemSets", dow: 1, time: "11:00", weeks: [2, 3, 5, 6, 9, 10, 12, 13], effort: [1.5, 2]});
    one(ling, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 3, time: "11:00", effort: [5, 6]});
    one(ling, {title: "Final", type: "Exam", cat: "Exams", w: 15, dow: 5, time: "11:00", effort: [6, 8]});
    P.push({id: "kenji", name: "Kenji Watanabe", blurb: "CS major with a Japanese minor and three years of Anki (2,000 cards). Reviews on the train, learns new kanji with Learn and Match.", level: "college", start: S, brk: SB, device: "phone", plan: "free", ai: false, seedMode: "syllabus",
      courses: [jp, ds, ling], prof: {open: 0.97, openHour: [7, 9], stated: 3, ability: 0.83, diligence: 0.86, markDone: 0.7, careful: 0.6},
      workflows: ["anki-import", "flashcards", "learn-match", "quickadd-repeats", "focus"],
      wfp: {"anki-import": {cards: 400, withHistory: true}, flashcards: {daily: true, newPerDay: 10}, "learn-match": {perWeek: 3}}});
  }

  // 6. Aisha Rahman: pre-pharmacy. Lives in flashcards, makes them from her notes with AI, quizzes herself before every exam.
  {
    const ochem = course("CHEM 241", "Organic Chemistry II", "orgo", [[1, 3, 5], "08:00", "08:50"], {Homework: [15, "Assignment"], Exams: [55, "Exam"], Final: [30, "Exam"]}, {mode: "cats"});
    weekly(ochem, {title: n => `Sapling Homework ${n}`, type: "Assignment", cat: "Homework", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2.5]});
    [4, 7, 11].forEach((w, i) => one(ochem, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 3, time: "19:00", effort: [10, 12]}));
    one(ochem, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 2, time: "08:00", effort: [14, 16]});
    const anat = course("BIOL 251", "Human Anatomy & Physiology II", "a&p", [[2, 4], "09:30", "10:45"], {LabPracticals: [30, "Exam"], Quizzes: [20, "Quiz"], Exams: [50, "Exam"]}, {mode: "cats"});
    weekly(anat, {title: n => `Lab Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 2, time: "09:30", weeks: noBreak(range(2, 13), SB), effort: [1, 1.5]});
    one(anat, {title: "Lab Practical 1", type: "Exam", cat: "LabPracticals", w: 6, dow: 4, time: "09:30", effort: [6, 8]});
    one(anat, {title: "Lab Practical 2", type: "Exam", cat: "LabPracticals", w: 13, dow: 4, time: "09:30", effort: [6, 8]});
    one(anat, {title: "Lecture Exam 1", type: "Exam", cat: "Exams", w: 5, dow: 2, time: "09:30", effort: [8, 10]});
    one(anat, {title: "Lecture Exam 2", type: "Exam", cat: "Exams", w: 10, dow: 2, time: "09:30", effort: [8, 10]});
    one(anat, {title: "Final Exam", type: "Exam", cat: "Exams", w: 15, dow: 4, time: "09:30", effort: [10, 12]});
    const stat = course("STAT 200", "Elementary Statistics", "stats", [[1, 3], "13:00", "14:15"], {Homework: [30, "Assignment"], Exams: [70, "Exam"]}, {mode: "cats"});
    weekly(stat, {title: n => `MyStatLab ${n}`, type: "Assignment", cat: "Homework", dow: 4, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1, 1.5]});
    one(stat, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 3, time: "13:00", effort: [5, 6]});
    one(stat, {title: "Final", type: "Exam", cat: "Exams", w: 15, dow: 1, time: "13:00", effort: [6, 8]});
    P.push({id: "aisha", name: "Aisha Rahman", blurb: "Pre-pharmacy sophomore. Studies almost only with flashcards, made from her notes with AI, plus practice quizzes before every exam.", level: "college", start: S, brk: SB, device: "phone", plan: "trial", trialDays: 14, ai: true, seedMode: "syllabus",
      courses: [ochem, anat, stat], prof: {open: 0.93, openHour: [17, 22], stated: 4, ability: 0.82, diligence: 0.9, markDone: 0.9, careful: 0.75},
      workflows: ["notes-links", "make-cards", "flashcards", "quizzes", "exam-prep"],
      wfp: {"make-cards": {from: "notes", perWeek: 3}, flashcards: {daily: true, newPerDay: 20}, quizzes: {perExam: 2}}});
  }

  // 7. Jamal Wright: mechanical engineering sophomore. Math-heavy notes and cards with formulas, a calculator always open.
  {
    const calc = course("MATH 251", "Calculus III", "calc 3", [[1, 3, 5], "08:00", "08:50"], {Homework: [20, "Assignment"], Quizzes: [10, "Quiz"], Exams: [45, "Exam"], Final: [25, "Exam"]}, {mode: "cats", goal: 85});
    weekly(calc, {title: n => `WebAssign ${n}`, type: "Assignment", cat: "Homework", dow: 2, time: "23:59", weeks: noBreak(range(1, 14), SB), effort: [2, 3]});
    weekly(calc, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, time: "08:00", weeks: [2, 4, 6, 10, 12], effort: [1, 1.5], known: 4, phrase: n => `calc quiz friday`});
    [5, 10].forEach((w, i) => one(calc, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 3, time: "18:30", effort: [8, 10]}));
    one(calc, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 3, time: "08:00", effort: [12, 14]});
    const stat = course("ME 211", "Statics", "statics", [[2, 4], "10:00", "11:15"], {Homework: [25, "Assignment"], Exams: [50, "Exam"], Final: [25, "Exam"]}, {mode: "cats", goal: 80});
    weekly(stat, {title: n => `Statics HW ${n}`, type: "Assignment", cat: "Homework", dow: 4, time: "10:00", weeks: noBreak(range(1, 13), SB), effort: [3, 4]});
    [6, 11].forEach((w, i) => one(stat, {title: `Midterm ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 2, time: "10:00", effort: [8, 10]}));
    one(stat, {title: "Final", type: "Exam", cat: "Final", w: 15, dow: 5, time: "10:00", effort: [10, 12]});
    const phys = course("PHYS 241", "Electricity & Magnetism", "e&m", [[1, 3], "13:00", "14:15"], {Labs: [20, "Lab"], Homework: [20, "Assignment"], Exams: [60, "Exam"]}, {mode: "cats"});
    weekly(phys, {title: n => `Mastering Physics ${n}`, type: "Assignment", cat: "Homework", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2]});
    weekly(phys, {title: n => `Lab ${n} Report`, type: "Lab", cat: "Labs", dow: 3, time: "13:00", weeks: [2, 3, 5, 6, 9, 10, 12], effort: [2, 3]});
    [7, 15].forEach((w, i) => one(phys, {title: i ? "Final Exam" : "Midterm", type: "Exam", cat: "Exams", w, dow: 4, time: "13:00", effort: [8, 12]}));
    P.push({id: "jamal", name: "Jamal Wright", blurb: "Mechanical engineering sophomore. Writes notes and cards full of formulas, uses the calculator constantly, checks what he needs on finals.", level: "college", start: S, brk: SB, device: "desktop", plan: "free", ai: false, seedMode: "syllabus",
      courses: [calc, stat, phys], prof: {open: 0.8, openHour: [19, 23], stated: 3.5, ability: 0.8, diligence: 0.8, markDone: 0.75, careful: 0.7},
      workflows: ["math-notes", "flashcards", "exam-prep", "grades", "focus"],
      wfp: {"math-notes": {calculator: true, latexCards: true}, grades: {enter: 0.95, need: true}}});
  }

  // 8. Ryan O'Connor: D1 rower. Practice twice a day, away regattas, studies flashcards on the bus.
  {
    const bus = course("MKTG 301", "Principles of Marketing", "marketing", [[2, 4], "11:00", "12:15"], {Quizzes: [20, "Quiz"], Project: [30, "Project"], Exams: [50, "Exam"]}, {mode: "cats"});
    weekly(bus, {title: n => `Chapter Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: [2, 3, 5, 6, 9, 10, 12, 13], effort: [0.5, 1]});
    one(bus, {title: "Marketing Plan Project", type: "Project", cat: "Project", w: 13, dow: 5, time: "23:59", effort: [12, 15], big: true});
    one(bus, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 2, time: "11:00", effort: [5, 6]});
    one(bus, {title: "Final", type: "Exam", cat: "Exams", w: 15, dow: 2, time: "11:00", effort: [6, 8]});
    const acc = course("ACCT 201", "Financial Accounting", "accounting", [[1, 3], "13:00", "14:15"], {Homework: [25, "Assignment"], Exams: [75, "Exam"]}, {mode: "cats"});
    weekly(acc, {title: n => `Connect HW ${n}`, type: "Assignment", cat: "Homework", dow: 1, time: "23:59", weeks: noBreak(range(1, 14), SB), effort: [1.5, 2]});
    [5, 10, 15].forEach((w, i) => one(acc, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 3, time: "13:00", effort: [6, 8]}));
    const hist = course("HIST 150", "World History since 1500", "history", [[1, 3], "09:00", "09:50"], {Quizzes: [20, "Quiz"], Essays: [30, "Assignment"], Exams: [50, "Exam"]}, {mode: "cats"});
    weekly(hist, {title: n => `Map Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, time: "09:00", weeks: [3, 6, 10, 13], effort: [1, 1.5]});
    one(hist, {title: "Primary Source Essay", type: "Assignment", cat: "Essays", w: 9, dow: 5, time: "23:59", effort: [6, 8]});
    one(hist, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 3, time: "09:00", effort: [5, 6], known: "syl"});
    one(hist, {title: "Final", type: "Exam", cat: "Exams", w: 15, dow: 5, time: "09:00", effort: [6, 8]});
    P.push({id: "ryan", name: "Ryan O'Connor", blurb: "Division I rower. Practice 5:30-7:30 am and 3-5 pm, away regattas on spring weekends, studies flashcards on the team bus.", level: "college", start: S, brk: SB, device: "phone", plan: "free", ai: false, seedMode: "syllabus",
      courses: [bus, acc, hist], prof: {open: 0.75, openHour: [20, 22], stated: 2.5, ability: 0.76, diligence: 0.8, markDone: 0.8, careful: 0.5},
      shifts: [{days: [1, 2, 3, 4, 5], start: "05:30", end: "07:30", label: "Practice"}, {days: [1, 2, 3, 4, 5], start: "15:00", end: "17:00", label: "Practice"}],
      away: [day(6, 5), day(6, 6), day(6, 7), day(10, 5), day(10, 6), day(10, 7), day(12, 6), day(12, 7)],
      surprises: [{kind: "move", course: "HIST 150", title: "Midterm", by: 2, d: day(6, 1)}],
      workflows: ["availability", "reminders", "learn-match", "exam-prep", "wrap-up"],
      wfp: {"learn-match": {onBus: true, perWeek: 4}}});
  }

  /* ======================= Cluster C: time, schedule and routine ======================= */

  // 9. Lucía Fernández: nursing junior on a rotating 12-hour clinical schedule (some nights).
  {
    const ms = course("NURS 320", "Adult Health II", "med surg", [[1], "08:00", "11:50"], {Quizzes: [10, "Quiz"], Exams: [60, "Exam"], CarePlans: [30, "Assignment"]}, {mode: "cats", goal: 80});
    weekly(ms, {title: n => `Care Plan ${n}`, type: "Assignment", cat: "CarePlans", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [3, 4]});
    weekly(ms, {title: n => `ATI Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1]});
    [4, 8 === SB ? 9 : 8, 12, 15].forEach((w, i) => one(ms, {title: i === 3 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 1, time: "08:00", effort: [8, 10]}));
    const ph = course("NURS 330", "Pharmacology II", "pharm", [[2], "13:00", "15:50"], {Quizzes: [20, "Quiz"], Exams: [80, "Exam"]}, {mode: "cats"});
    weekly(ph, {title: n => `Drug Card Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 2, time: "13:00", weeks: [2, 3, 5, 6, 9, 10, 12, 13], effort: [1.5, 2]});
    [7, 15].forEach((w, i) => one(ph, {title: i ? "Pharm Final" : "Pharm Midterm", type: "Exam", cat: "Exams", w, dow: 2, time: "13:00", effort: [10, 12]}));
    const ev = course("NURS 340", "Evidence-Based Practice", "ebp", [[], "", ""], {Paper: [60, "Assignment"], Posts: [40, "Other"]}, {mode: "items", online: true});
    weekly(ev, {title: n => `Discussion Post ${n}`, type: "Other", cat: "Posts", dow: 3, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.75, 1]});
    one(ev, {title: "EBP Paper", type: "Assignment", cat: "Paper", w: 13, dow: 7, time: "23:59", effort: [12, 15], big: true});
    P.push({id: "lucia", name: "Lucía Fernández", blurb: "Nursing junior on rotating 12-hour clinicals (two day shifts one week, a night shift the next) plus a weekend CNA job.", level: "college", start: S, brk: SB, device: "phone", plan: "pro", ai: false, seedMode: "syllabus",
      courses: [ms, ph, ev], prof: {open: 0.9, openHour: [6, 22], stated: 3, ability: 0.81, diligence: 0.88, markDone: 0.9, careful: 0.75},
      shifts: [{days: [3, 4], start: "06:45", end: "19:15", label: "Clinical", weeks: "odd"}, {days: [4], start: "18:45", end: "07:15", label: "Clinical (night)", weeks: "even"}, {days: [6], start: "07:00", end: "15:00", label: "CNA job"}],
      workflows: ["availability", "reminders", "flashcards", "quizzes", "cushion-crunch"],
      wfp: {availability: {rotating: true, overnight: true}, flashcards: {daily: true, newPerDay: 15}}});
  }

  // 10. Tomás Silva: community college, 30 h/week at a big-box store on a schedule posted a week ahead.
  {
    const eng = course("ENGL 102", "Composition II", "english", [[2, 4], "08:00", "09:15"], {Essays: [70, "Assignment"], Journals: [30, "Other"]}, {mode: "items"});
    weekly(eng, {title: n => `Journal ${n}`, type: "Other", cat: "Journals", dow: 5, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.5, 1]});
    [5, 10, 14].forEach((w, i) => one(eng, {title: `Essay ${i + 1}`, type: "Assignment", cat: "Essays", w, dow: 5, time: "23:59", effort: [6, 9], big: true}));
    const math = course("MATH 120", "Precalculus", "precalc", [[1, 3], "08:00", "09:15"], {Homework: [25, "Assignment"], Tests: [50, "Exam"], Final: [25, "Exam"]}, {mode: "cats"});
    weekly(math, {title: n => `ALEKS Homework ${n}`, type: "Assignment", cat: "Homework", dow: 1, time: "23:59", weeks: noBreak(range(1, 14), SB), effort: [1.5, 2.5], known: 7, phrase: n => `math homework every monday`});
    [4, 7, 11].forEach((w, i) => one(math, {title: `Test ${i + 1}`, type: "Exam", cat: "Tests", w, dow: 3, time: "08:00", effort: [4, 6]}));
    one(math, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 3, time: "08:00", effort: [6, 8]});
    const bio = course("BIOL 101", "General Biology", "bio", [[2, 4], "10:00", "11:15"], {Labs: [25, "Lab"], Quizzes: [15, "Quiz"], Exams: [60, "Exam"]}, {mode: "cats"});
    weekly(bio, {title: n => `Lab ${n}`, type: "Lab", cat: "Labs", dow: 4, time: "10:00", weeks: noBreak(range(1, 12), SB), effort: [1, 1.5]});
    weekly(bio, {title: n => `Online Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [0.5, 1]});
    [6, 12, 15].forEach((w, i) => one(bio, {title: i === 2 ? "Final" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 2, time: "10:00", effort: [5, 6]}));
    P.push({id: "tomas", name: "Tomás Silva", blurb: "Community college student working ~30 h a week at a big-box store; the schedule is posted a week ahead and changes every week.", level: "cc", start: S, brk: SB, device: "phone", plan: "free", ai: false, seedMode: "syllabus",
      courses: [eng, math, bio], prof: {open: 0.7, openHour: [21, 23], stated: 2, ability: 0.72, diligence: 0.72, markDone: 0.7, careful: 0.4},
      shifts: [{days: [1, 3, 5], start: "14:00", end: "22:00", label: "Work", weeks: "odd"}, {days: [2, 6, 7], start: "12:00", end: "20:00", label: "Work", weeks: "even"}, {days: [6], start: "08:00", end: "16:00", label: "Work", weeks: "odd"}],
      workflows: ["availability", "quickadd-repeats", "wrap-up", "cushion-crunch", "rescue"],
      wfp: {availability: {weeklyChange: true}, "quickadd-repeats": {repeats: ["math homework every monday", "english journal every friday"]}}});
  }

  // 11. Zara Ahmed: working professional doing an online degree in the evenings; everything comes from the LMS calendar feed.
  {
    const mgmt = course("MGMT 330", "Organizational Behavior", "ob", [[], "", ""], {Discussions: [30, "Other"], Cases: [40, "Assignment"], Final: [30, "Project"]}, {mode: "items", online: true});
    weekly(mgmt, {title: n => `Week ${n} Discussion`, type: "Other", cat: "Discussions", dow: 3, time: "23:59", weeks: range(1, 14), effort: [1, 1.5]});
    weekly(mgmt, {title: n => `Week ${n} Discussion Replies`, type: "Other", cat: "Discussions", dow: 7, time: "23:59", weeks: range(1, 14), effort: [0.5, 0.75]});
    [3, 7, 11].forEach((w, i) => one(mgmt, {title: `Case Analysis ${i + 1}`, type: "Assignment", cat: "Cases", w, dow: 7, time: "23:59", effort: [5, 6]}));
    one(mgmt, {title: "Final Project", type: "Project", cat: "Final", w: 15, dow: 7, time: "23:59", effort: [12, 15], big: true});
    const fin = course("FIN 310", "Corporate Finance", "finance", [[], "", ""], {Homework: [30, "Assignment"], Exams: [70, "Exam"]}, {mode: "cats", online: true});
    weekly(fin, {title: n => `Module ${n} Problems`, type: "Assignment", cat: "Homework", dow: 7, time: "23:59", weeks: range(1, 14), effort: [2, 3]});
    weekly(fin, {title: n => `Module ${n} Reading`, type: "Reading", cat: "Homework", dow: 1, weeks: range(1, 14), effort: [1, 1.5], pages: 30, ungradedItem: true});
    one(fin, {title: "Proctored Midterm", type: "Exam", cat: "Exams", w: 8, dow: 6, time: "10:00", effort: [8, 10]});
    one(fin, {title: "Proctored Final", type: "Exam", cat: "Exams", w: 15, dow: 6, time: "10:00", effort: [10, 12]});
    P.push({id: "zara", name: "Zara Ahmed", blurb: "Full-time HR coordinator (9-5) finishing a business degree online. Everything comes from her school's calendar feed; studies 7-10 pm and on Sunday.", level: "college", start: S, brk: 99, device: "desktop", plan: "free", ai: false, seedMode: "courses",
      courses: [mgmt, fin], prof: {open: 0.85, openHour: [19, 20], stated: 2.5, ability: 0.85, diligence: 0.9, markDone: 0.6, careful: 0.85},
      shifts: [{days: [1, 2, 3, 4, 5], start: "08:30", end: "17:30", label: "Work"}],
      workflows: ["ics-import", "availability", "quickadd-repeats", "reading-pace", "wrap-up"],
      wfp: {"ics-import": {refreshWeekly: true}}});
  }

  // 12. Mateo Rossi: music performance major. Practice is the real coursework; logs every practice with Focus.
  {
    const app = course("MUSP 340", "Applied Cello", "cello", [[3], "15:00", "16:00"], {Lessons: [50, "Other"], Jury: [50, "Exam"]}, {mode: "items"});
    weekly(app, {title: n => `Lesson ${n} Prep (practice log)`, type: "Other", cat: "Lessons", dow: 3, time: "15:00", weeks: noBreak(range(1, 14), SB), effort: [8, 10]});
    one(app, {title: "Spring Jury", type: "Exam", cat: "Jury", w: 15, dow: 2, time: "10:00", effort: [20, 25]});
    const th = course("MUS 241", "Music Theory IV", "theory", [[1, 3, 5], "10:00", "10:50"], {Homework: [30, "Assignment"], Exams: [70, "Exam"]}, {mode: "cats"});
    weekly(th, {title: n => `Part-Writing ${n}`, type: "Assignment", cat: "Homework", dow: 5, time: "10:00", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2]});
    [6, 11, 15].forEach((w, i) => one(th, {title: i === 2 ? "Final Exam" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 3, time: "10:00", effort: [4, 5]}));
    const hist = course("MUS 312", "Music History: Romantic Era", "music history", [[2, 4], "13:00", "14:15"], {Listening: [30, "Quiz"], Paper: [30, "Assignment"], Exams: [40, "Exam"]}, {mode: "cats"});
    weekly(hist, {title: n => `Listening Quiz ${n}`, type: "Quiz", cat: "Listening", dow: 4, time: "13:00", weeks: [3, 5, 7, 10, 12], effort: [2, 3]});
    one(hist, {title: "Research Paper", type: "Assignment", cat: "Paper", w: 13, dow: 5, time: "23:59", effort: [12, 15], big: true});
    one(hist, {title: "Final Exam", type: "Exam", cat: "Exams", w: 15, dow: 4, time: "13:00", effort: [6, 8]});
    P.push({id: "mateo", name: "Mateo Rossi", blurb: "Cello performance major. Three hours of practice a day logged with Focus, orchestra rehearsals every evening, theory and history on the side.", level: "college", start: S, brk: SB, device: "desktop", plan: "trial", trialDays: 14, ai: false, seedMode: "syllabus",
      courses: [app, th, hist], prof: {open: 0.88, openHour: [8, 10], stated: 5, ability: 0.84, diligence: 0.82, markDone: 0.7, careful: 0.6},
      shifts: [{days: [1, 2, 4], start: "19:00", end: "21:30", label: "Orchestra rehearsal"}],
      workflows: ["focus", "plan-move", "wrap-up", "notes-links"],
      wfp: {focus: {mode: "routines", practiceH: 3, use: 0.95}}});
  }

  /* ======================= Cluster D: projects and task management ======================= */

  // 13. Dev Patel: CS junior. Three long projects, each split into milestones, docs linked, deep-work blocks moved around.
  {
    const os = course("CS 354", "Operating Systems", "os", [[2, 4], "09:30", "10:45"], {Projects: [60, "Project"], Exams: [40, "Exam"]}, {mode: "cats"});
    [4, 8 === SB ? 9 : 8, 13].forEach((w, i) => one(os, {title: `P${i + 1}: ${["Shell", "Scheduler", "File System"][i]}`, type: "Project", cat: "Projects", w, dow: 5, time: "23:59", effort: [18, 25], big: true}));
    one(os, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 4, time: "09:30", effort: [6, 8]});
    one(os, {title: "Final", type: "Exam", cat: "Exams", w: 15, dow: 4, time: "09:30", effort: [8, 10]});
    const db = course("CS 348", "Databases", "databases", [[1, 3], "11:00", "12:15"], {Homework: [30, "Assignment"], Project: [30, "Project"], Exams: [40, "Exam"]}, {mode: "cats"});
    weekly(db, {title: n => `SQL Homework ${n}`, type: "Assignment", cat: "Homework", dow: 3, time: "23:59", weeks: [2, 3, 5, 6, 9, 10, 12], effort: [2, 3]});
    one(db, {title: "Team Database Project", type: "Project", cat: "Project", w: 14, dow: 1, time: "23:59", effort: [25, 30], big: true});
    one(db, {title: "Final Exam", type: "Exam", cat: "Exams", w: 15, dow: 2, time: "11:00", effort: [6, 8]});
    const eth = course("PHIL 221", "Ethics of Technology", "ethics", [[2], "14:00", "16:30"], {Responses: [40, "Assignment"], Essay: [60, "Assignment"]}, {mode: "items"});
    weekly(eth, {title: n => `Response Paper ${n}`, type: "Assignment", cat: "Responses", dow: 2, time: "14:00", weeks: [3, 5, 7, 10, 12], effort: [2, 3]});
    one(eth, {title: "Final Essay", type: "Assignment", cat: "Essay", w: 15, dow: 5, time: "23:59", effort: [10, 12], big: true});
    P.push({id: "dev", name: "Dev Patel", blurb: "CS junior. Lives in long projects: breaks each into milestones, links the GitHub repo and design doc, drags deep-work blocks around.", level: "college", start: S, brk: SB, device: "desktop", plan: "free", ai: true, seedMode: "syllabus",
      courses: [os, db, eth], prof: {open: 0.9, openHour: [10, 14], stated: 4, ability: 0.86, diligence: 0.78, markDone: 0.85, careful: 0.8},
      workflows: ["breakdown", "doc-links", "plan-move", "task-power", "focus"],
      wfp: {breakdown: {types: ["Project"], essays: true}, "doc-links": {kinds: ["docs", "github", "slides"]}}});
  }

  // 14. Sophie Martin: graphic design junior. Mood boards on whiteboards, class pages for studio critiques, portfolio project.
  {
    const typo = course("ART 320", "Typography II", "typography", [[1, 3], "13:00", "15:50"], {Projects: [70, "Project"], Critiques: [30, "Other"]}, {mode: "cats"});
    [4, 9, 14].forEach((w, i) => one(typo, {title: `Type Project ${i + 1}`, type: "Project", cat: "Projects", w, dow: 3, time: "13:00", effort: [15, 20], big: true}));
    weekly(typo, {title: n => `Critique ${n} Sketches`, type: "Other", cat: "Critiques", dow: 1, time: "13:00", weeks: [2, 3, 6, 7, 11, 12], effort: [2, 3]});
    const web = course("ART 345", "Interaction Design", "ixd", [[2, 4], "09:00", "11:50"], {Assignments: [40, "Assignment"], Final: [60, "Project"]}, {mode: "cats"});
    weekly(web, {title: n => `Prototype ${n}`, type: "Assignment", cat: "Assignments", dow: 4, time: "09:00", weeks: [2, 4, 6, 9, 11], effort: [5, 7]});
    one(web, {title: "Capstone App Prototype", type: "Project", cat: "Final", w: 15, dow: 4, time: "09:00", effort: [30, 35], big: true});
    const ah = course("ARTH 250", "Modern Art History", "art history", [[2, 4], "13:00", "14:15"], {Quizzes: [20, "Quiz"], Paper: [30, "Assignment"], Exams: [50, "Exam"]}, {mode: "cats"});
    weekly(ah, {title: n => `Slide ID Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 4, time: "13:00", weeks: [3, 6, 10, 13], effort: [2, 3]});
    one(ah, {title: "Museum Visit Paper", type: "Assignment", cat: "Paper", w: 11, dow: 5, time: "23:59", effort: [8, 10]});
    one(ah, {title: "Final Exam", type: "Exam", cat: "Exams", w: 15, dow: 2, time: "13:00", effort: [6, 8]});
    P.push({id: "sophie", name: "Sophie Martin", blurb: "Graphic design junior. Mood boards on whiteboards, notes and photos on each class's page, a big capstone prototype.", level: "college", start: S, brk: SB, device: "desktop", plan: "pro", ai: false, seedMode: "syllabus",
      courses: [typo, web, ah], prof: {open: 0.8, openHour: [11, 23], stated: 4.5, ability: 0.85, diligence: 0.75, markDone: 0.7, careful: 0.55},
      workflows: ["whiteboard", "class-pages", "breakdown", "doc-links"],
      wfp: {whiteboard: {perProject: 1, images: true}, "doc-links": {kinds: ["figma", "canva", "slides"]}}});
  }

  // 15. Gabriel Costa: business major. Two group projects, a group presentation, everything links to shared Google files.
  {
    const strat = course("BUS 401", "Strategic Management", "strategy", [[2, 4], "14:00", "15:15"], {Cases: [30, "Assignment"], Group: [40, "Project"], Final: [30, "Exam"]}, {mode: "cats"});
    weekly(strat, {title: n => `Case Brief ${n}`, type: "Assignment", cat: "Cases", dow: 2, time: "14:00", weeks: [2, 4, 6, 9, 11], effort: [2, 3]});
    one(strat, {title: "Group Strategy Presentation", type: "Project", cat: "Group", w: 12, dow: 4, time: "14:00", effort: [15, 20], big: true});
    one(strat, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 2, time: "14:00", effort: [6, 8]});
    const mkt = course("MKTG 350", "Consumer Behavior", "consumer", [[1, 3], "10:00", "11:15"], {Quizzes: [20, "Quiz"], Research: [40, "Project"], Exams: [40, "Exam"]}, {mode: "cats"});
    weekly(mkt, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 5, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [0.5, 1]});
    one(mkt, {title: "Consumer Research Group Report", type: "Project", cat: "Research", w: 13, dow: 5, time: "23:59", effort: [15, 20], big: true});
    one(mkt, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 3, time: "10:00", effort: [4, 5]});
    one(mkt, {title: "Final", type: "Exam", cat: "Exams", w: 15, dow: 3, time: "10:00", effort: [5, 6]});
    const law = course("BLAW 280", "Business Law", "business law", [[1, 3], "12:00", "12:50"], {Exams: [100, "Exam"]}, {mode: "cats"});
    [5, 10, 15].forEach((w, i) => one(law, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 5, time: "12:00", effort: [5, 6]}));
    P.push({id: "gabriel", name: "Gabriel Costa", blurb: "Business senior. Two group projects and a group presentation, all in shared Google Docs and Slides; tries study groups.", level: "college", start: S, brk: SB, device: "phone", plan: "free", ai: false, seedMode: "syllabus",
      courses: [strat, mkt, law], prof: {open: 0.75, openHour: [12, 23], stated: 3, ability: 0.78, diligence: 0.78, markDone: 0.75, careful: 0.5},
      workflows: ["groups-present", "doc-links", "breakdown", "quickadd-repeats", "cushion-crunch"],
      wfp: {"doc-links": {kinds: ["docs", "slides", "sheets"]}}});
  }

  // 16. Noor Haddad: GTD devotee arriving from Todoist. Captures everything, uses priorities, checklists and "waiting on" links.
  {
    const pol = course("POLS 310", "Comparative Politics", "comparative", [[1, 3], "11:00", "12:15"], {Memos: [30, "Assignment"], Paper: [40, "Assignment"], Final: [30, "Exam"]}, {mode: "cats"});
    weekly(pol, {title: n => `Policy Memo ${n}`, type: "Assignment", cat: "Memos", dow: 1, time: "11:00", weeks: [2, 4, 6, 9, 11, 13], effort: [2, 3]});
    one(pol, {title: "Research Paper", type: "Assignment", cat: "Paper", w: 14, dow: 5, time: "23:59", effort: [20, 25], big: true});
    one(pol, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 3, time: "11:00", effort: [6, 8]});
    const econ = course("ECON 202", "Macroeconomics", "macro", [[2, 4], "09:30", "10:45"], {Homework: [20, "Assignment"], Exams: [80, "Exam"]}, {mode: "cats"});
    weekly(econ, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "Homework", dow: 5, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2]});
    [6, 11, 15].forEach((w, i) => one(econ, {title: i === 2 ? "Final" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 4, time: "09:30", effort: [5, 7]}));
    const arab = course("ARAB 301", "Advanced Arabic", "arabic", [[1, 2, 3, 4], "08:00", "08:50"], {Homework: [30, "Assignment"], Compositions: [30, "Assignment"], Exams: [40, "Exam"]}, {mode: "cats"});
    weekly(arab, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 4, time: "08:00", weeks: noBreak(range(1, 13), SB), effort: [1, 1.5]});
    weekly(arab, {title: n => `Composition ${n}`, type: "Assignment", cat: "Compositions", dow: 1, time: "08:00", weeks: [3, 6, 10, 13], effort: [2, 3]});
    [7, 15].forEach((w, i) => one(arab, {title: i ? "Final Exam" : "Midterm", type: "Exam", cat: "Exams", w, dow: 2, time: "08:00", effort: [5, 6]}));
    P.push({id: "noor", name: "Noor Haddad", blurb: "Political science junior and GTD devotee moving from Todoist. Captures everything, uses priorities, checklists and dependencies, keyboard first.", level: "college", start: S, brk: SB, device: "desktop", plan: "free", ai: false, seedMode: "empty",
      courses: [pol, econ, arab], prof: {open: 0.98, openHour: [7, 8], stated: 3.5, ability: 0.86, diligence: 0.92, markDone: 0.98, careful: 0.95},
      workflows: ["todoist-import", "task-power", "quickadd-repeats", "undo-deleted", "search"],
      wfp: {"todoist-import": {format: "csv", personal: 12}, "task-power": {checklists: true, deps: true, keyboard: true}}});
  }

  /* ======================= Cluster E: grades, recovery and access ======================= */

  // 17. Oliver Nguyen: econ + stats double major, grade-obsessed. Enters every mark, checks what he needs, exports to a spreadsheet.
  {
    const ecm = course("ECON 410", "Econometrics", "metrics", [[2, 4], "11:00", "12:15"], {ProblemSets: [25, "Assignment"], Project: [25, "Project"], Midterm: [20, "Exam"], Final: [30, "Exam"]}, {mode: "cats", goal: 93});
    weekly(ecm, {title: n => `Problem Set ${n}`, type: "Assignment", cat: "ProblemSets", dow: 1, time: "23:59", weeks: [2, 3, 5, 6, 9, 10, 12, 13], effort: [3, 4]});
    one(ecm, {title: "Empirical Project", type: "Project", cat: "Project", w: 14, dow: 5, time: "23:59", effort: [20, 25], big: true});
    one(ecm, {title: "Midterm", type: "Exam", cat: "Midterm", w: 7, dow: 4, time: "11:00", effort: [8, 10]});
    one(ecm, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 4, time: "11:00", effort: [10, 12]});
    const prob = course("STAT 420", "Probability Theory", "probability", [[1, 3, 5], "09:00", "09:50"], {Homework: [20, "Assignment"], Quizzes: [10, "Quiz"], Exams: [70, "Exam"]}, {mode: "cats", goal: 90});
    weekly(prob, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 5, time: "09:00", weeks: noBreak(range(1, 13), SB), effort: [3, 4]});
    weekly(prob, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 3, time: "09:00", weeks: [3, 6, 10, 13], effort: [1, 1.5], known: 7, phrase: n => `probability quiz ${n} DAY`});
    [5, 10, 15].forEach((w, i) => one(prob, {title: i === 2 ? "Final" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 3, time: "09:00", effort: [8, 10]}));
    const io = course("ECON 360", "Industrial Organization", "io", [[2, 4], "14:00", "15:15"], {Referee: [30, "Assignment"], Exams: [70, "Exam"]}, {mode: "items"});
    [4, 9, 13].forEach((w, i) => one(io, {title: `Referee Report ${i + 1}`, type: "Assignment", cat: "Referee", w, dow: 2, time: "14:00", effort: [4, 5]}));
    one(io, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 2, time: "14:00", effort: [6, 8]});
    one(io, {title: "Final", type: "Exam", cat: "Exams", w: 15, dow: 1, time: "14:00", effort: [8, 10]});
    P.push({id: "oliver", name: "Oliver Nguyen", blurb: "Econ and statistics double major applying to PhD programs. Enters every mark the day it's posted, checks what he needs, keeps his own spreadsheet.", level: "college", start: S, brk: SB, device: "desktop", plan: "pro", ai: false, seedMode: "syllabus",
      courses: [ecm, prob, io], prof: {open: 0.96, openHour: [21, 23], stated: 4, ability: 0.9, diligence: 0.95, markDone: 0.98, careful: 0.98},
      workflows: ["grades", "exam-prep", "cushion-crunch", "export-backup"],
      wfp: {grades: {enter: 1, need: true, target: true, forecast: true, curve: "ECON 360"}, "export-backup": {when: "weekly", csv: true}}});
  }

  // 18. Ben Carter: first-year procrastinator. Opens the app in a panic, deletes things by accident, needs rescuing.
  {
    const wr = course("WRIT 101", "First-Year Writing", "writing", [[1, 3], "10:00", "11:15"], {Essays: [60, "Assignment"], Drafts: [20, "Assignment"], Participation: [20, "Other"]}, {mode: "items"});
    [5, 10, 14].forEach((w, i) => one(wr, {title: `Essay ${i + 1}`, type: "Assignment", cat: "Essays", w, dow: 5, time: "23:59", effort: [6, 8], big: true}));
    [4, 9, 13].forEach((w, i) => one(wr, {title: `Essay ${i + 1} Draft`, type: "Assignment", cat: "Drafts", w, dow: 5, time: "23:59", effort: [3, 4]}));
    const chem = course("CHEM 101", "General Chemistry I", "chem", [[1, 3, 5], "09:00", "09:50"], {Homework: [15, "Assignment"], Labs: [20, "Lab"], Exams: [40, "Exam"], Final: [25, "Exam"]}, {mode: "cats"});
    weekly(chem, {title: n => `OWL Homework ${n}`, type: "Assignment", cat: "Homework", dow: 2, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [1.5, 2]});
    weekly(chem, {title: n => `Lab ${n} Prelab`, type: "Lab", cat: "Labs", dow: 4, time: "08:00", weeks: noBreak(range(2, 13), SB), effort: [0.75, 1]});
    [5, 10].forEach((w, i) => one(chem, {title: `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 3, time: "19:00", effort: [6, 8]}));
    one(chem, {title: "Final Exam", type: "Exam", cat: "Final", w: 15, dow: 1, time: "09:00", effort: [8, 10]});
    const psy = course("PSYC 100", "General Psychology", "psych", [[2, 4], "13:00", "14:15"], {Quizzes: [30, "Quiz"], Exams: [70, "Exam"]}, {mode: "cats"});
    weekly(psy, {title: n => `Online Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: noBreak(range(1, 13), SB), effort: [0.5, 0.75]});
    [6, 11, 15].forEach((w, i) => one(psy, {title: i === 2 ? "Final" : `Exam ${i + 1}`, type: "Exam", cat: "Exams", w, dow: 4, time: "13:00", effort: [4, 5]}));
    P.push({id: "ben", name: "Ben Carter", blurb: "First-year who discovers each deadline the night before. Opens the app in bursts, misses things, deletes the wrong task, needs a rescue plan.", level: "college", start: S, brk: SB, device: "phone", plan: "free", ai: false, seedMode: "syllabus",
      courses: [wr, chem, psy], prof: {open: 0.4, openHour: [22, 24], stated: 2, ability: 0.7, diligence: 0.6, markDone: 0.5, careful: 0.25, bursty: true},
      workflows: ["rescue", "undo-deleted", "wrap-up", "cushion-crunch", "flashcards"],
      wfp: {"undo-deleted": {accidents: 4}, flashcards: {daily: false, cram: true}}});
  }

  // 19. Hailey Brooks: high school junior (16). School calendar feed, a study companion, focus sprouts, parents check grades.
  {
    const apb = course("AP BIO", "AP Biology", "bio", [[1, 2, 3, 4, 5], "08:00", "08:50"], {Homework: [20, "Assignment"], Labs: [20, "Lab"], Tests: [60, "Exam"]}, {mode: "cats"});
    weekly(apb, {title: n => `Unit Reading Guide ${n}`, type: "Assignment", cat: "Homework", dow: 4, weeks: noBreak(range(1, 14), FB), effort: [1, 1.5]});
    weekly(apb, {title: n => `Lab ${n}`, type: "Lab", cat: "Labs", dow: 2, weeks: [2, 5, 9, 12], effort: [1.5, 2]});
    [4, 8, 12, 15].forEach((w, i) => one(apb, {title: `Unit ${i + 1} Test`, type: "Exam", cat: "Tests", w, dow: 5, time: "08:00", effort: [4, 5]}));
    const eng = course("ENG 11H", "Honors English 11", "english", [[1, 2, 3, 4, 5], "09:00", "09:50"], {Essays: [50, "Assignment"], Reading: [25, "Quiz"], Projects: [25, "Project"]}, {mode: "cats"});
    weekly(eng, {title: n => `Reading Quiz ${n}`, type: "Quiz", cat: "Reading", dow: 1, weeks: [2, 3, 5, 6, 9, 10, 12, 13], effort: [1, 1.5], pages: 40});
    [5, 10, 14].forEach((w, i) => one(eng, {title: `Literary Essay ${i + 1}`, type: "Assignment", cat: "Essays", w, dow: 3, effort: [4, 5]}));
    one(eng, {title: "Poetry Project", type: "Project", cat: "Projects", w: 12, dow: 5, effort: [5, 6]});
    const alg = course("ALG 2", "Algebra II", "algebra", [[1, 2, 3, 4, 5], "10:00", "10:50"], {Homework: [20, "Assignment"], Quizzes: [30, "Quiz"], Tests: [50, "Exam"]}, {mode: "cats"});
    weekly(alg, {title: n => `Homework ${n}`, type: "Assignment", cat: "Homework", dow: 3, weeks: noBreak(range(1, 14), FB), effort: [0.75, 1]});
    weekly(alg, {title: n => `Quiz ${n}`, type: "Quiz", cat: "Quizzes", dow: 2, weeks: [3, 6, 9, 12], effort: [1, 1.5], known: 4, phrase: n => `algebra quiz tuesday`});
    [7, 15].forEach((w, i) => one(alg, {title: i ? "Semester Exam" : "Midterm Test", type: "Exam", cat: "Tests", w, dow: 4, effort: [3, 4]}));
    const hist = course("USH", "US History", "history", [[1, 2, 3, 4, 5], "12:30", "13:20"], {Homework: [30, "Assignment"], Tests: [70, "Exam"]}, {mode: "cats"});
    weekly(hist, {title: n => `Chapter ${n} Questions`, type: "Assignment", cat: "Homework", dow: 5, weeks: noBreak(range(1, 14), FB), effort: [0.75, 1]});
    [5, 10, 15].forEach((w, i) => one(hist, {title: `Unit ${i + 1} Test`, type: "Exam", cat: "Tests", w, dow: 3, effort: [3, 4]}));
    P.push({id: "hailey", name: "Hailey Brooks", blurb: "16-year-old high school junior. Her school's calendar feed brings in homework, she likes the companion and focus sprouts, and soccer practice after school.", level: "hs", start: F, brk: FB, device: "phone", plan: "free", ai: false, minor: true, age: 16, seedMode: "courses",
      courses: [apb, eng, alg, hist], prof: {open: 0.85, openHour: [16, 21], stated: 2, ability: 0.82, diligence: 0.85, markDone: 0.85, careful: 0.6},
      shifts: [{days: [1, 2, 3, 4], start: "15:30", end: "17:30", label: "Soccer practice"}],
      workflows: ["ics-import", "minor-companion", "focus", "quickadd-repeats", "grades"],
      wfp: {focus: {mode: "sprout", use: 0.6}, grades: {enter: 0.6}}});
  }

  // 20. Elena Petrova: 41, returning to finish a degree part-time. Dyslexic, keyboard first, larger readable text, less motion.
  {
    const acct = course("ACCT 110", "Accounting Principles", "accounting", [[2], "18:00", "20:45"], {Homework: [30, "Assignment"], Quizzes: [20, "Quiz"], Exams: [50, "Exam"]}, {mode: "cats"});
    weekly(acct, {title: n => `Chapter ${n} Homework`, type: "Assignment", cat: "Homework", dow: 1, time: "23:59", weeks: noBreak(range(1, 14), SB), effort: [2, 3]});
    weekly(acct, {title: n => `Chapter ${n} Quiz`, type: "Quiz", cat: "Quizzes", dow: 7, time: "23:59", weeks: [2, 4, 6, 9, 11, 13], effort: [0.75, 1]});
    one(acct, {title: "Midterm", type: "Exam", cat: "Exams", w: 7, dow: 2, time: "18:00", effort: [6, 8]});
    one(acct, {title: "Final", type: "Exam", cat: "Exams", w: 15, dow: 2, time: "18:00", effort: [8, 10]});
    const com = course("COMM 120", "Public Speaking", "speech", [[4], "18:00", "20:45"], {Speeches: [70, "Project"], Reflections: [30, "Assignment"]}, {mode: "items"});
    [4, 8 === SB ? 9 : 8, 13].forEach((w, i) => one(com, {title: `Speech ${i + 1}`, type: "Project", cat: "Speeches", w, dow: 4, time: "18:00", effort: [5, 6]}));
    weekly(com, {title: n => `Reflection ${n}`, type: "Assignment", cat: "Reflections", dow: 7, time: "23:59", weeks: [4, 9, 13], effort: [1, 1.5]});
    P.push({id: "elena", name: "Elena Petrova", blurb: "41, returning to finish her degree part-time after 20 years, works days at a clinic. Dyslexic: keyboard first, readable font, less motion.", level: "cc", start: S, brk: SB, device: "desktop", plan: "free", ai: false, seedMode: "syllabus",
      courses: [acct, com], prof: {open: 0.8, openHour: [20, 21], stated: 1.5, ability: 0.8, diligence: 0.9, markDone: 0.9, careful: 0.9},
      shifts: [{days: [1, 2, 3, 4, 5], start: "08:00", end: "16:30", label: "Clinic"}],
      workflows: ["a11y-keyboard", "quickadd-repeats", "learn-match", "focus", "reading-pace"],
      wfp: {"a11y-keyboard": {font: "dyslexia", reducedMotion: true, keyboardOnly: true}}});
  }

  return P;
}

// The workflow modules and who builds them (each cluster's agent owns its files under tests/workflow-sim/wf/)
const OWNERS = {
  A: ["reading-pace", "notes-links", "search", "notion-import", "semester-rollover", "ask-course"],
  B: ["anki-import", "flashcards", "learn-match", "exam-prep", "make-cards", "quizzes", "math-notes"],
  C: ["availability", "reminders", "cushion-crunch", "wrap-up", "ics-import", "quickadd-repeats", "focus"],
  D: ["breakdown", "doc-links", "plan-move", "whiteboard", "class-pages", "todoist-import", "task-power", "groups-present"],
  E: ["grades", "export-backup", "rescue", "undo-deleted", "minor-companion", "a11y-keyboard"],
};
const CLUSTER_STUDENTS = {A: ["amara", "chloe", "ingrid", "mei"], B: ["kenji", "aisha", "jamal", "ryan"], C: ["lucia", "tomas", "zara", "mateo"], D: ["dev", "sophie", "gabriel", "noor"], E: ["oliver", "ben", "hailey", "elena"]};

function personas(){
  return build().map(p => {
    p.prof = Object.assign({eff: 1, style: "steady"}, p.prof);
    finalize(p);
    // reading pages carried by the builder's extra fields
    p.items.forEach(it => { if (it.ungradedItem) it.wt = 0; });
    return p;
  });
}
module.exports = {personas, OWNERS, CLUSTER_STUDENTS};
