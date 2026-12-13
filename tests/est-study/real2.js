"use strict";
// A second, held-out set of real assignments with real completion times, gathered from the public web (Dec 2026), to
// score the time estimator. Same format as real.js: each item is what a student would type into the planner (title, type,
// course facts from the source), plus the time real students took. No assignment here is in real.js.
//
// took: {mid, lo, hi, n, stat}. `stat` says what mid/lo/hi are. Where a course published every student's hours (as a
// list or as a plot), median and quartiles were computed from those values (said so in `stat`); where a paper or course
// gave a mean or median, mid is that figure and lo/hi are left out unless the source gave a range. Where several individual
// students reported, mid is the median of their reports (range midpoints used for "3-4 h"), lo/hi are the lowest/highest
// report, and `who` lists each report. Nothing here is estimated by us. Minutes in the source are converted to hours.
// who: whose time it is. trust: one line on how much weight the figure deserves.
// Extra course-level fields, only where the source or the course's own pages give them (never guessed):
//   credits: the course's credit hours (MIT units / 3, said so in creditsNote); statedHours: what the syllabus, catalog
//   or course says students should expect, quoted verbatim. MIT's catalog lists units as class-lab-preparation hours per
//   week (e.g. "4-0-8 units" = 4 h class, 0 h lab, 8 h outside work); those strings are quoted as statedHours.
//
// Mix (37 items): 23 class-level figures, 14 individual students' reports.
//  - Class-level (23): Yale CPSC 223 (5) and CPSC 323 (2) per-student logged hours read from the instructor's published
//    scatter plots; Iowa State ITEC 140 lab-report writing times (2, J. Industrial Technology 2006); ALEKS chemistry prep
//    modules at Texas A&M, Emory, LSU and Indiana (4, course or case-study averages); UC Riverside CS1 zyLab logs (SIGCSE
//    2019); Harvard AP50 Perusall reading logs (Frontiers in Education 2018); MIT 8.01 Mastering Physics logs (JEAB 2007);
//    Texas Tech and U. Wyoming thermodynamics online problem sets (2, ASEE 2002); West Point MC300 and EM302 time surveys
//    (2, ASEE 2021 and 2002); NC A&T calculus WebAssign work (2, ASEE 2002); a 16-student informal MIT pset survey
//    (MIT admissions blog). Weakest class-level items: the NC A&T pair and the MIT survey (informal).
//  - Course-level facts: credits on 5 items, statedHours on 14.
//  - Individual (14): MIT admissions blog (4, one 2005 student's week), College Confidential (5, from four threads not
//    used in real.js), Physics Forums (2), Student Doctor Network (3).
//  Schools/sites: Yale, Iowa State, Texas A&M, Emory, LSU, Indiana, UC Riverside, Harvard, MIT, Texas Tech, Wyoming,
//  West Point, NC A&T, plus College Confidential, Physics Forums and SDN (unnamed schools). No course has more than 5
//  items (Yale CPSC 223 has 5; Yale CPSC 323 has 2 here plus 2 in real.js).
//
// Caveats:
// - Yale plots: the instructor posts "#Hours Reported vs #Lines of Code" scatter plots (vector PDFs) for each homework.
//   We read every plotted point's y-value from the PDF drawing commands (axis calibrated from the tick labels) and took the
//   median and quartiles (inclusive method). Check: the same method on CPSC 323's Homework #2 plot gives n=65, median 25.00,
//   range 11-62.4, matching the instructor's posted list that real.js used. Overlapping identical points still count
//   (each is drawn separately). Hours are students' own logs, which run high (see real.js on over-reporting).
// - Logged-platform times (zyBooks, Mastering, the thermo site, Perusall) count only time inside the tool and drop idle
//   gaps, so they run LOW; self-reports run HIGH. Each item's stat/trust says which kind it is.
// - ALEKS prep figures are course or vendor statements of the average student's time ("~17 hours", "14 hours"); the
//   sources do not say how they were measured (most likely ALEKS's own time logs). The Texas A&M and Emory figures come
//   from McGraw-Hill case studies (vendor documents).
// - West Point (USMA) times are per-lesson course-time surveys, so "time per homework" includes reading for the next class.
// - Individual reports are self-selected and mostly old (2005-2019); several are HS students. The MIT 2005 blog items are
//   one student's single week.
// - Not every item is a single assignment as a planner would see it: the Perusall item is a week's reading (two chapter
//   assignments), the 8.01 item is one tutorial problem, the thermo items are 5-question online sets.
// Sources tried but not usable:
// - course.ccs.neu.edu/cs7400/time-spent.html (Northeastern; search snippet says per-problem times, page now 404 and the
//   Wayback Machine is not reachable from our tools); Rose-Hulman and SDSU already in real.js; UT Austin CS 314 and
//   Cornell CS 1110/2110 pages (surveys collected, results not published); Wellesley CS 240, Stanford CS106A/CS144,
//   UIUC CS 125 "by the numbers", Georgia Tech CS 2316 workload slides, Cal Poly CPE 430, CSB/SJU CS 160 and Swarthmore
//   CS 41 evaluations (weekly or per-course hours only, not per assignment); UCSD CompassX paper (arXiv 2611.05143) and
//   Utah State time-on-task paper (PLOS ONE) give no per-assignment table; UBC WeBWorK log paper (arXiv 2005.03826) has
//   per-assignment times only in figures; Bryant & O'Hallaron SIGCSE 2001 (no lab hours); Evergreen State physics
//   homework posts (ratings, no numbers); USMA ASEE 2025 time-on-task paper (abstract only reachable); RSC 2021 ALEKS paper
//   and ACM/pubs.rsc.org/PMC/core.ac.uk full texts (403 or captcha); ASSISTments grade-7 homework minutes (secondary
//   sources disagree: "20-23 minutes" vs "about 10 minutes a night"; primary text not reachable); Torrance et al. 2000
//   essay study (only secondary summaries); Colorado State soil-science exam-study paper (regression fits, no mean hours);
//   UMBC "how long does it take you to write a paper" discussion (HTTP 503); GitHub student READMEs with logged times
//   (code search needs a login we do not have); Reddit, The Student Room, allnurses, Stack Exchange (blocked, as before).
//   No usable discussion-post timing was found.
const R = (title, type, took, o) => Object.assign({title, type, took}, o || {});
const YALE223_SRC = "https://zoo.cs.yale.edu/classes/cs223/current/";
const YALE223_HOURS = "There will be 6 programming assignments requiring a median over all students of between 6 and 9 hours per week.";
const YALE323_HOURS = "There will be 5 assignments requiring an average of 6-9 hours per week (or an average of 15-25 hours per C assignment, somewhat less per non-C assignment).";
const real2 = [
  // ---- Class-level: instructor-published logs, course statements, published classroom studies ----
  R("Homework #1: Cxref", "Assignment", {mid: 11.5, lo: 9.03, hi: 15.92, n: 143, stat: "median and quartiles computed from the 143 per-student hours on the instructor's scatter plot (mean 13.06; range 2.6-35.5)"},
    {course: "Yale CPSC 223 Data Structures and Programming Techniques", level: "college intro", notes: "first C program: a filter that lists every C identifier in its input with its line number (handles comments, strings, char constants)",
     src: YALE223_SRC + "s20h1.v0", timeSrc: YALE223_SRC + "Scatter/cumTvL.1.pdf",
     who: "143 students' self-logged hours, Spring 2020, plotted by the instructor (Eisenstat)",
     trust: "full class distribution of logged time for this exact spec; strong (values read from the plot's vector data)",
     statedHours: YALE223_HOURS}),
  R("Homework #2: The Bin Packing Problem", "Assignment", {mid: 14, lo: 11, hi: 17.87, n: 136, stat: "median and quartiles computed from the 136 per-student hours on the instructor's scatter plot (mean 14.68; range 4.75-29)"},
    {course: "Yale CPSC 223 Data Structures and Programming Techniques", level: "college intro", notes: "C program Binpack: backtracking optimum plus first-fit, best-fit, first-fit-decreasing and best-fit-decreasing heuristics from command-line flags",
     src: YALE223_SRC + "s20h2.v0", timeSrc: YALE223_SRC + "Scatter/cumTvL.2.pdf",
     who: "136 students' self-logged hours, Spring 2020, plotted by the instructor",
     trust: "full class distribution of logged time for this exact spec; strong",
     statedHours: YALE223_HOURS}),
  R("Homework #3: String Rewriting Systems", "Assignment", {mid: 16, lo: 12.5, hi: 21.79, n: 128, stat: "median and quartiles computed from the 128 per-student hours on the instructor's scatter plot (mean 17.47; range 3.5-45)"},
    {course: "Yale CPSC 223 Data Structures and Programming Techniques", level: "college intro", notes: "C program strwrs: applies string substitution rules from the command line to each input line, with 8 flags controlling how rules apply",
     src: YALE223_SRC + "s20h3.v0", timeSrc: YALE223_SRC + "Scatter/cumTvL.3.pdf",
     who: "128 students' self-logged hours, Spring 2020, plotted by the instructor",
     trust: "full class distribution of logged time for this exact spec; strong",
     statedHours: YALE223_HOURS}),
  R("Homework #4: QuickSorting Deques", "Assignment", {mid: 19, lo: 14.11, hi: 26, n: 108, stat: "median and quartiles computed from the 108 per-student hours on the instructor's scatter plot (mean 20.61; range 6-50.5)"},
    {course: "Yale CPSC 223 Data Structures and Programming Techniques", level: "college intro", notes: "C program Qsort: sort lines from files by a key (-POS,LEN) using quicksort implemented on a deque abstract data type",
     src: YALE223_SRC + "s20h4.v0", timeSrc: YALE223_SRC + "Scatter/cumTvL.4.pdf",
     who: "108 students' self-logged hours, Spring 2020 (due 27 March 2020, just after Yale moved online), plotted by the instructor",
     trust: "full class distribution of logged time for this exact spec; strong",
     statedHours: YALE223_HOURS}),
  R("Homework #6: Boggle", "Assignment", {mid: 11, lo: 8.5, hi: 14, n: 61, stat: "median and quartiles computed from the 61 per-student hours on the instructor's scatter plot (mean 11.51; range 3.9-25)"},
    {course: "Yale CPSC 223 Data Structures and Programming Techniques", level: "college intro", notes: "C program Boggle: list every dictionary word on an nRows x nCols board (trie), with -c and -t options; the spec file heads itself 'Homework #7', the course posts call it Homework #6",
     src: YALE223_SRC + "s20h6.v0", timeSrc: YALE223_SRC + "Scatter/cumTvL.6.pdf",
     who: "61 students' self-logged hours, Spring 2020 (only 61 points plotted, fewer than earlier homeworks), plotted by the instructor",
     trust: "class distribution of logged time; smaller n than the other 223 homeworks",
     statedHours: YALE223_HOURS}),
  R("Homework #1: Directory Tree Search (fiend)", "Assignment", {mid: 24.59, lo: 19.97, hi: 31.55, n: 68, stat: "median and quartiles computed from the 68 per-student hours on the instructor's scatter plot (mean 27.36; range 11.3-76.1)"},
    {course: "Yale CPSC 323 Systems Programming & Computer Organization", level: "college upper", notes: "C utility fiend: a cut-down find(1) with -P/-L, -depth, -exec, -maxdepth, -name, -newer, -print, -o, -a; 60 points",
     src: "https://zoo.cs.yale.edu/classes/cs323/current/f20h1.v0", timeSrc: "https://zoo.cs.yale.edu/classes/cs323/current/Scatter/cumTvL.1.pdf",
     who: "68 students' self-logged hours, Fall 2020, plotted by the instructor (plot dated 2 Oct 2020)",
     trust: "full class distribution of logged time; strong. Plotted values sit about 0.1 h above round numbers on this plot (plot offset), immaterial",
     statedHours: YALE323_HOURS}),
  R("Homework #3: The Shell Game: The Macroprocessor (mcBash)", "Assignment", {mid: 13, lo: 10.5, hi: 18, n: 67, stat: "median and quartiles computed from the 67 per-student hours on the instructor's scatter plot (mean 14.38; range 5-29.5)"},
    {course: "Yale CPSC 323 Systems Programming & Computer Organization", level: "college upper", notes: "mcBash: bash-style variable expansion ($NAME, ${NAME-WORD}, ${NAME=WORD}, $0-$9, ...); the instructor notes the plots assume it was written in Python; 40 points",
     src: "https://zoo.cs.yale.edu/classes/cs323/current/f20h3.v0", timeSrc: "https://zoo.cs.yale.edu/classes/cs323/current/Scatter/cumTvL.3.pdf",
     who: "67 students' self-logged hours, Fall 2020, plotted by the instructor (see also https://sce.cs.yale.edu/News/cs323/2140.html)",
     trust: "full class distribution of logged time; strong",
     statedHours: YALE323_HOURS}),
  R("Lab Report", "Lab", {mid: 1.49, n: 51, stat: "mean writing time (89.16 min) per traditional-format report, after outlier removal"},
    {course: "Iowa State ITEC 140 Electrical Fundamentals", level: "college intro", notes: "traditional format: cover page, lab handout as the results section; one report per lab, due a week after the experiment",
     src: "https://dr.lib.iastate.edu/server/api/core/bitstreams/bb35ac9e-1433-4741-bceb-fd4316da6272/content",
     timeSrc: "https://dr.lib.iastate.edu/server/api/core/bitstreams/bb35ac9e-1433-4741-bceb-fd4316da6272/content",
     who: "56 students (Fall 2004 + Spring 2005) reporting 'time to complete' on each report, from gathering materials to ready-to-print; 51 after outliers (Hoffa & Freeman, J. Industrial Technology 22(3), 2006)",
     trust: "per-report self-reports collected with each report in a randomized crossover study; good, but report spec only described in outline"}),
  R("Synopsis Lab Report (1 page)", "Lab", {mid: 0.85, n: 51, stat: "mean writing time (50.81 min) per synopsis-format report, after outlier removal"},
    {course: "Iowa State ITEC 140 Electrical Fundamentals", level: "college intro", notes: "synopsis format: restricted to one side of one page, double-spaced",
     src: "https://dr.lib.iastate.edu/server/api/core/bitstreams/bb35ac9e-1433-4741-bceb-fd4316da6272/content",
     timeSrc: "https://dr.lib.iastate.edu/server/api/core/bitstreams/bb35ac9e-1433-4741-bceb-fd4316da6272/content",
     who: "same 51 students as the traditional report (paired design; 95% CI: synopsis takes 32-44 fewer minutes)",
     trust: "per-report self-reports in a randomized crossover study; good"}),
  R("ALEKS Chemistry Reinforcement Module", "Assignment", {mid: 17.6, stat: "average total time in ALEKS (case-study figure)"},
    {course: "Texas A&M CHEM 101 Fundamentals of Chemistry", level: "college intro", notes: "pre-course ALEKS module of 136 topics (college math, algebra, first 3-4 weeks of chemistry) plus 36 videos; due the second Friday of the semester; 5% of the CHEM 101 grade",
     src: "https://www.mheducation.com/unitas/highered/discipline/chemistry/aleks-case-study-chem-am-collins.pdf",
     timeSrc: "https://www.mheducation.com/unitas/highered/discipline/chemistry/aleks-case-study-chem-am-collins.pdf",
     who: "Fall 2017 cohort (3,189 enrolled in CHEM 101); figure reported in a McGraw-Hill case study with Texas A&M faculty",
     trust: "platform-logged time, but from a vendor document; N for the average not stated"}),
  R("ALEKS Chemistry Prep (ECCP)", "Assignment", {mid: 17, stat: "average time to complete, as stated (\"~17 hours\")"},
    {course: "Emory College Chemistry Preparation (ECCP) for General Chemistry I", level: "college intro", notes: "summer ALEKS General Chemistry prep, due end of first week of fall classes; worth 3% of the fall course grade",
     src: "https://www.mheducation.com/unitas/highered/platforms/aleks/aleks-case-study-chem-emory.pdf",
     timeSrc: "https://www.mheducation.com/unitas/highered/platforms/aleks/aleks-case-study-chem-emory.pdf",
     who: "Emory chemistry faculty, quoted in a McGraw-Hill case study (~600 students/year; year not given)",
     trust: "approximate average from a vendor case study; measurement not described"}),
  R("ALEKS Prep Chem", "Assignment", {mid: 14, hi: 50, stat: "average student, as stated by the course; hi = 'as much as 50 hours' for some students"},
    {course: "LSU CHEM 1201 General Chemistry", level: "college intro", notes: "ALEKS Prep for Chemistry, must reach 90% mastery (113+ topics) before the deadline in week 3; 3% of the course grade",
     src: "https://fss.lsu.edu/science/chemistry/academics/undergraduate/aleks-chem-prep.php",
     timeSrc: "https://fss.lsu.edu/science/chemistry/academics/undergraduate/aleks-chem-prep.php",
     who: "LSU chemistry department's course page (Fall 2026 version): 'The average student will require 14 hours of work but some students might require as much as 50 hours of work.'",
     trust: "course-stated average; basis not given (likely ALEKS time reports)"}),
  R("ALEKS Pre-training Module", "Assignment", {mid: 25, stat: "average student, as stated by the course ('about 25 hours')"},
    {course: "Indiana University CHEM C117 Fundamentals of Chemistry and Biochemistry", level: "college intro", notes: "required ALEKS online review to 95% mastery before enrolling in C117 if the placement score was 0-14; initial assessment about 1.5 h",
     src: "https://www.chem.indiana.edu/wp-content/uploads/2023/01/ALEKS-Instructions-2023.pdf",
     timeSrc: "https://www.chem.indiana.edu/wp-content/uploads/2023/01/ALEKS-Instructions-2023.pdf",
     who: "IU chemistry department instructions (2023): 'It will take the average student about 25 hours (some will take much more, others much less...)'",
     trust: "course-stated average; basis not given. A McGraw-Hill IU research spotlight lists 33 hours per ALEKS student (https://www.mheducation.com/content/dam/mhe/highered/documents/aleks/case-studies/chemistry-research-spotlight-aleks-prep-iu-bloomington.pdf)"}),
  R("zyLab program", "Assignment", {mid: 0.28, n: 76, stat: "mean logged time per small program (17 min); idle gaps over 10 min dropped, so an underestimate"},
    {course: "UC Riverside CS1 (C++)", level: "college intro", notes: "one of 7 small auto-graded zyBooks programs per week (needed 5 of 7 for full credit); topics: I/O, branches, loops, functions, vectors",
     src: "https://cs.ucr.edu/~jalle010/publications/SIGCSE-2019_paper.pdf",
     timeSrc: "https://cs.ucr.edu/~jalle010/publications/SIGCSE-2019_paper.pdf",
     who: "76-student section, Spring 2017, 61 programs, from zyBooks submit/run timestamps (Allen, Vahid et al., SIGCSE 2019); students self-reported about 5 h/week vs 2 h logged",
     trust: "logged per-assignment average over many small programs; course number not named in the paper",
     statedHours: "We generally expect students to spend about 3 hours per week working on their programming assignments."}),
  R("Reading: textbook chapters on Perusall (week)", "Reading", {mid: 3.33, stat: "mean weekly reading time logged in Perusall (3 h 20 min); 2 chapter assignments per week"},
    {course: "Harvard AP50 Applied Physics (calculus-based intro physics for engineers)", level: "college intro", notes: "two chapter-length reading assignments a week (chapters average 34 pages), at least 7 thoughtful annotations per chapter, due the night before class",
     src: "https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2018.00008/pdf",
     timeSrc: "https://www.frontiersin.org/journals/education/articles/10.3389/feduc.2018.00008/pdf",
     who: "AP50 students, Spring 2015 and Fall 2016 (regression N = 79), from Perusall page-time logs (Miller, Lukoff, King & Mazur, Frontiers in Education 2018)",
     trust: "platform-logged reading time (pages counted 10 s-20 min); a week's reading, i.e. two assignments"}),
  R("Mastering Physics problem (with hints)", "Assignment", {mid: 0.28, stat: "median time to completion (16.9 min, +/-8.6 across problems) for 'real-time solvers', about 65% of students"},
    {course: "MIT 8.01 Physics I (Newtonian mechanics)", level: "college intro", notes: "one multipart Mastering Physics tutorial problem with hints and wrong-answer feedback",
     src: "https://relate.mit.edu/wp-content/uploads/2012/02/CpWPP07TimeMITRasilJEAB.pdf",
     timeSrc: "https://relate.mit.edu/wp-content/uploads/2012/02/CpWPP07TimeMITRasilJEAB.pdf",
     who: "about 400 MIT 8.01 students, Fall 2003, 12 problems, from Mastering Physics logs (Warnakulasooriya, Palazzo & Pritchard, JEAB 2007)",
     trust: "logged; excludes quick responders (~10%, median 1.4 min, likely copying) and delayed solvers (~25%, median 21 h elapsed); one problem, not a whole set",
     credits: 4, creditsNote: "MIT 12 units / 3 (current catalog: 3-2-7 units)", statedHours: "3-2-7 units"}),
  R("Online homework set (5 problems)", "Assignment", {mid: 0.17, n: 30, stat: "mean logged time per problem set (10.06 min); one 7.46 h outlier replaced by the set mean"},
    {course: "Texas Tech introductory thermodynamics (Cengel & Boles)", level: "college upper", notes: "web problem set of exactly 5 questions with randomized numbers; usually one set due per class",
     src: "https://peer.asee.org/monitoring-students-study-behaviors-in-thermodynamics.pdf",
     timeSrc: "https://peer.asee.org/monitoring-students-study-behaviors-in-thermodynamics.pdf",
     who: "30 Texas Tech engineering students, about 15.5 sets each (Taraban, Anderson, Sharma & Hayes, ASEE 2002)",
     trust: "server-logged time on short online sets; students also reported 6.6 h/week total study",
     statedHours: "Study time was quite close to the university expectation of six hours"}),
  R("Online homework set (5 problems)", "Assignment", {mid: 0.07, n: 27, stat: "mean logged time per problem set (4.06 min); one 3.02 h outlier replaced by the set mean"},
    {course: "University of Wyoming introductory thermodynamics (Cengel & Boles)", level: "college upper", notes: "same 5-question web problem sets as Texas Tech; Wyoming students submitted about 47 sets each",
     src: "https://peer.asee.org/monitoring-students-study-behaviors-in-thermodynamics.pdf",
     timeSrc: "https://peer.asee.org/monitoring-students-study-behaviors-in-thermodynamics.pdf",
     who: "27 University of Wyoming engineering students (Taraban et al., ASEE 2002)",
     trust: "server-logged; very fast, the authors checked whether solving had become superficial; repeat sets make it short"}),
  R("Homework: reading questions + 2 problems", "Assignment", {mid: 1.27, stat: "mean self-reported out-of-class time for a standard lesson with homework due (76 min), 2020; includes reading for the next class"},
    {course: "USMA MC300 Fundamentals of Engineering Mechanics and Design", level: "college intro", notes: "18 homeworks in a 30-lesson statics/mechanics-of-materials course; each = conceptual reading questions + typically two short problems ('could be completed in less than 20 minutes per problem')",
     src: "https://peer.asee.org/stimulating-student-preparation-in-introductory-engineering-mechanics.pdf",
     timeSrc: "https://peer.asee.org/stimulating-student-preparation-in-introductory-engineering-mechanics.pdf",
     who: "West Point cadets, ~450/year, required course time surveys (Davis, McMullen & Pegues, ASEE 2021); same lessons took 45 min in 2019 without homework",
     trust: "class mean from per-lesson time tracking, but it is time on the course that lesson, not only the homework",
     credits: 3, statedHours: "the targeted 2:1 out-of-class to in-class time spent on the course (140 minutes:70 minutes)"}),
  R("Daily Fundamental (1-2 problems)", "Assignment", {mid: 0.47, stat: "average time per Daily Fundamental (\"approximately 28 minutes\"), four semesters"},
    {course: "USMA EM302 Engineering Mechanics", level: "college intro", notes: "short graded homework for a lesson: one or two pages, one problem per side (statics, kinematics, kinetics)",
     src: "https://peer.asee.org/10984.pdf",
     timeSrc: "https://peer.asee.org/10984.pdf",
     who: "West Point cadets, AY 00-2 to AY 02-1, completion time recorded for each Daily Fundamental (Hanus, Evans & Orwat, ASEE 2002)",
     trust: "class average across many assignments and four semesters; N not given"}),
  R("Weekly WebAssign quiz", "Assignment", {mid: 7, lo: 6, hi: 8, stat: "range many students told the instructor they typically spent per weekly quiz; mid = range midpoint"},
    {course: "NC A&T Calculus II", level: "college intro", notes: "13 weekly online quizzes (assigned Friday, due Tuesday), randomized multi-part questions, 3 submissions",
     src: "https://peer.asee.org/increasing-students-time-on-task-in-calculus-and-general-physics-courses-through-webassign.pdf",
     timeSrc: "https://peer.asee.org/increasing-students-time-on-task-in-calculus-and-general-physics-courses-through-webassign.pdf",
     who: "Spring 2001 class, informal reports to the instructor (Tang & Titus, ASEE 2002)",
     trust: "informal class-level report, not a survey; includes group study sessions on quiz-like problems"}),
  R("Weekly WebAssign homework (15 problems)", "Assignment", {mid: 3.5, lo: 3, hi: 4, stat: "stated time for an average student; mid = range midpoint"},
    {course: "NC A&T Calculus I", level: "college intro", notes: "weekly set of about 15 multi-part non-randomized problems, 5 submissions",
     src: "https://peer.asee.org/increasing-students-time-on-task-in-calculus-and-general-physics-courses-through-webassign.pdf",
     timeSrc: "https://peer.asee.org/increasing-students-time-on-task-in-calculus-and-general-physics-courses-through-webassign.pdf",
     who: "Fall 2001 class; the paper says each set 'required an average student to spend three to four hours'; an end-of-term survey put homework + weekly quiz at 10-12 h/week",
     trust: "unclear whether measured or the instructor's view; consistent with the survey total"}),
  R("Problem Set", "Assignment", {mid: 6.4, n: 16, stat: "mean of 16 students' typical hours per pset (informal survey of one dorm floor, all years)"},
    {course: "MIT (various courses)", level: "college intro", notes: "typical MIT problem set; freshmen to seniors",
     src: "https://mitadmissions.org/blogs/entry/the-process-of-psetting/",
     timeSrc: "https://mitadmissions.org/blogs/entry/the-process-of-psetting/",
     who: "MIT admissions blogger's survey of 16 floormates (\"Natalie '18 estimated a balmy four hours per pset, while Jenn '16 gave me a depressing 'fifteen'\")",
     trust: "small informal survey across many courses with 'an incredibly high standard deviation'; not one assignment"}),

  // ---- Individual students' reports ----
  R("7.03 Problem Set", "Assignment", {mid: 4.5, lo: 4, hi: 5, n: 1, stat: "one student's stated range"},
    {course: "MIT 7.03 Genetics", level: "college intro",
     src: "https://mitadmissions.org/blogs/entry/a_week_in_the_life/", timeSrc: "https://mitadmissions.org/blogs/entry/a_week_in_the_life/",
     who: "one MIT student's week log, Sept 2005 ('7.03 (Genetics) pset ... (took 4-5 hours)')",
     trust: "single report; no spec", credits: 4, creditsNote: "MIT 12 units / 3 (current catalog)", statedHours: "4-0-8 units"}),
  R("5.12 Problem Set", "Assignment", {mid: 7, n: 1, stat: "one student's approximate figure"},
    {course: "MIT 5.12 Organic Chemistry I", level: "college intro",
     src: "https://mitadmissions.org/blogs/entry/a_week_in_the_life/", timeSrc: "https://mitadmissions.org/blogs/entry/a_week_in_the_life/",
     who: "same MIT student, Sept 2005 ('5.12 (Organic Chemistry) pset ... (took about 7 hours). Not as bad as the previous week's pset')",
     trust: "single report; no spec", credits: 4, creditsNote: "MIT 12 units / 3 (current catalog)", statedHours: "5-0-7 units"}),
  R("9.29 Problem Set (with Matlab)", "Assignment", {mid: 9, n: 1, stat: "one student's approximate figure"},
    {course: "MIT 9.29 Intro to Computational Neuroscience", level: "college upper", notes: "E&M neurophysics problems plus Matlab models of neurons",
     src: "https://mitadmissions.org/blogs/entry/a_week_in_the_life/", timeSrc: "https://mitadmissions.org/blogs/entry/a_week_in_the_life/",
     who: "same MIT student, Sept 2005 ('took about 9 hours')",
     trust: "single report"}),
  R("6.004 Lab", "Lab", {mid: 5, n: 1, stat: "one student's approximate figure"},
    {course: "MIT 6.004 Computation Structures", level: "college intro", notes: "circuit-design lab in the JSim simulator (MOSFET circuit design); her first EE work",
     src: "https://mitadmissions.org/blogs/entry/a_week_in_the_life/", timeSrc: "https://mitadmissions.org/blogs/entry/a_week_in_the_life/",
     who: "same MIT student, Sept 2005 ('6.004 (Computation Structures) lab ... (took about 5 hours)')",
     trust: "single report", credits: 4, creditsNote: "MIT 12 units / 3; 6.004 is now 6.1910 (current catalog)", statedHours: "4-0-8 units"}),
  R("Vector Calculus Problem Set", "Assignment", {mid: 7, n: 1, stat: "one student's approximate figure for the last set"},
    {course: "Vector calculus (Marsden & Tromba; unnamed school)", level: "college intro", notes: "about 15 problems due every week",
     src: "https://www.physicsforums.com/threads/why-do-problem-sets-take-me-so-long.773363/",
     timeSrc: "https://www.physicsforums.com/threads/why-do-problem-sets-take-me-so-long.773363/",
     who: "one student on Physics Forums, Sept 2014 ('The last set I did took me something like 7 hours')",
     trust: "single report from a student who felt slow"}),
  R("Graduate Quantum Mechanics Homework", "Assignment", {mid: 6, n: 1, stat: "one student's total (2 h + 4 h)"},
    {course: "Graduate quantum mechanics (unnamed school)", level: "college grad",
     src: "https://www.physicsforums.com/threads/grad-coursework-length-is-20-hours-normal.215357/",
     timeSrc: "https://www.physicsforums.com/threads/grad-coursework-length-is-20-hours-normal.215357/",
     who: "one graduate student on Physics Forums, Feb 2008 ('Six hours total, and this was actually one of the shorter assignments'); the thread's opener estimates ~20 h per assignment in his own course",
     trust: "single report on a self-described short assignment"}),
  R("English Essay", "Assignment", {mid: 1.75, lo: 0.54, hi: 5, n: 6, stat: "median of 6 HS students' reports for a take-home English essay (range midpoints); lo/hi = lowest/highest"},
    {course: "High-school English (unnamed schools)", level: "HS", notes: "typical take-home essay (five-paragraph / ~1000 words)",
     src: "https://talk.collegeconfidential.com/t/how-long-does-it-take-you-to-write-essays/1494068",
     timeSrc: "https://talk.collegeconfidential.com/t/how-long-does-it-take-you-to-write-essays/1494068",
     who: "College Confidential HS Cafe, 2013: 'more than five hours' (5), 'at least 4 hours. Probably closer to 6' (5), 'about 2 hours' (2), '1000 word English essay ... 20 - 45 minutes, without revision' (0.54), '1-2 hours' (1.5), 'an hour to google quotes and then about 30 minutes' (1.5)",
     trust: "six independent anecdotes, wide spread; a different thread from real.js's CC essay thread"}),
  R("12-page Research Paper", "Assignment", {mid: 15, n: 1, stat: "one student's stated span ('written between the hours of 1am and 4pm'), elapsed"},
    {course: "College course (unnamed)", level: "college intro", notes: "12 pages, written in one sitting; she got a B",
     src: "https://talk.collegeconfidential.com/t/how-long-does-it-take-for-you-to-write-15-pages-paper/455296",
     timeSrc: "https://talk.collegeconfidential.com/t/how-long-does-it-take-for-you-to-write-15-pages-paper/455296",
     who: "one College Confidential student, April 2010 (post #35); others in the thread: a 27-page paper took 'a week or so of research, but only six or seven hours' to write",
     trust: "single report; elapsed clock time, research may have been done earlier"}),
  R("AP World History Reading", "Reading", {mid: 3.25, lo: 3, hi: 3.5, n: 2, stat: "median of 2 reports (range midpoints); lo/hi = lowest/highest"},
    {course: "AP World History", level: "HS", notes: "textbook chapter reading with notes/questions (one report: 20-30 pages plus 20 questions)",
     src: "https://talk.collegeconfidential.com/t/anyone-taking-ap-world-history-is-it-normal-to-have-hours-of-hw-each-night/1843544",
     timeSrc: "https://talk.collegeconfidential.com/t/anyone-taking-ap-world-history-is-it-normal-to-have-hours-of-hw-each-night/1843544",
     who: "College Confidential, Sept 2016: a student ('about 3-4 hours doing my WHAP reading tonight'); a parent ('20-30 pages a night ... answer 20 questions ... it can take 3 or more hours a night')",
     trust: "two anecdotes, one second-hand from a parent; the thread shows big teacher-to-teacher differences"}),
  R("AP World History Homework", "Assignment", {mid: 1, lo: 0.67, hi: 1.33, n: 1, stat: "one student's stated range for a night with homework (40-80 min); mid = range midpoint"},
    {course: "AP World History", level: "HS",
     src: "https://talk.collegeconfidential.com/t/time-on-homework-per-ap/1967915",
     timeSrc: "https://talk.collegeconfidential.com/t/time-on-homework-per-ap/1967915",
     who: "one HS student on College Confidential, Jan 2018 ('On days when I have homework, it takes around forty to eighty minutes')",
     trust: "single report; a typical nightly assignment, no spec"}),
  R("AP Calculus BC Homework", "Assignment", {mid: 1, n: 1, stat: "one student's 'over an hour a night' (a lower bound)"},
    {course: "AP Calculus BC", level: "HS",
     src: "https://talk.collegeconfidential.com/t/time-on-homework-per-ap/1967915",
     timeSrc: "https://talk.collegeconfidential.com/t/time-on-homework-per-ap/1967915",
     who: "one HS student on College Confidential, Jan 2018 ('I typically have over an hour a night for AP Calc')",
     trust: "single report; a lower bound; another poster puts Calc/Chem at 45-60 min a night"}),
  R("Genetics Exam", "Exam", {mid: 6, lo: 5, hi: 7, n: 1, stat: "one student's stated range of pre-exam study"},
    {course: "Genetics (unnamed school)", level: "college intro",
     src: "https://forums.studentdoctor.net/threads/how-many-hours-do-you-typically-study-for-premed-courses.1392916/",
     timeSrc: "https://forums.studentdoctor.net/threads/how-many-hours-do-you-typically-study-for-premed-courses.1392916/",
     who: "one premed on Student Doctor Network, Nov 2019 ('Genetics, bio, cell bio ... maybe an hour every other day then 5-7 hrs for an exam')",
     trust: "single report; pre-exam study on top of light regular study"}),
  R("Physics Exam", "Exam", {mid: 10, n: 1, stat: "one student's 'probably at least 10 hours in total' over the 4-5 days before"},
    {course: "Physics (premed sequence, unnamed school)", level: "college intro",
     src: "https://forums.studentdoctor.net/threads/how-many-hours-do-you-typically-study-for-premed-courses.1392916/",
     timeSrc: "https://forums.studentdoctor.net/threads/how-many-hours-do-you-typically-study-for-premed-courses.1392916/",
     who: "one premed on Student Doctor Network, Nov 2019 ('Physics is my hardest subject ... 4-5 days before the exam ... (probably at least 10 hours in total)')",
     trust: "single report; a lower bound; another poster in the thread says ~20 h for orgo/physics exams"}),
  R("General Ecology Test", "Exam", {mid: 6, n: 1, stat: "one student's approximate figure per test"},
    {course: "General Ecology (unnamed school)", level: "college intro", notes: "tests covering 'hundreds of slides'",
     src: "https://forums.studentdoctor.net/threads/most-youve-ever-studied-for-an-undergraduate-exam.1036315/",
     timeSrc: "https://forums.studentdoctor.net/threads/most-youve-ever-studied-for-an-undergraduate-exam.1036315/",
     who: "one student on Student Doctor Network, Oct 2013 ('the most was something like 6 hours for each of my General Ecology tests')",
     trust: "single report from a 'most you've ever studied' thread, so it is that student's maximum"})
];
module.exports = {real2};
