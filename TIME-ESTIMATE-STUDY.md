# How long will it take? A study of StudyBoard's time estimates

Every plan StudyBoard makes runs on how long it thinks each task takes. Do This Next uses it to decide whether a task can
be finished tonight or has to be split, whether there is room for exam study, and how much of the day is spoken for. If
the estimate is off by 2x, those decisions are wrong too, however good the logic around them is. This study measures how
accurate the estimates are, first for a brand-new student and then for students StudyBoard has watched work for a while.
It then fixes what was wrong.

## Bottom line

| | Before | After |
|---|---|---|
| New student, 47 assignments: estimate inside the realistic range | 49% | 100% |
| New student, typical error (either way) | x1.61 | x1.14 |
| New student, 32 held-out assignments (written after tuning): inside the range | 59% | 97% |
| After 60 finished tasks, 6 students from 0.6x to 1.5x speed: typical error | x1.68 | x1.16 |
| After 60 finished tasks: the student's own time for an assignment inside the range StudyBoard shows | 30% | 95% |
| Next task, second half of term: the real time it took inside the range shown | 27% | 71% |
| Next task in the second half of term: typical error | x1.72 | x1.30 |
| 31 real assignments with student-reported times: typical error (see section 8) | x2.82 | x1.79 |
| 37 more, held out (section 9): within 1.5x of the reported time | | 16 of 37 (43%) |

The old estimator had two separate problems that compounded:

1. **The starting estimate only knew the task type.** Every "Assignment" started at 3 hours (3.5 to 5 hours in some fields
   of study). A 1% WebAssign set and a 25% research paper both began at that figure, and a weight-based scale moved them
   at most 0.6x to 2x. Small homework came out 2x to 5x too long, and big projects, problem sets and theses about half as
   long as they really take.
2. **Learning almost never happened, and when it did it mixed things up.** The app learned from two places. One was a
   ratio of real time to the hours *the student typed*, so it applied only to tasks with typed hours. The other was the
   median time of finished tasks of the same type. "How long did it take?" was asked only for tasks with typed hours, and
   only every other time. A student who never typed hours and never ran the timer was never asked anything. A student
   who wrote slowly and did math quickly got one "Assignment" median that fit neither.

## 1. Method

- **Catalogue** (`tests/est-study/catalogue.js`): 47 realistic items as a student would enter them (title, type, and
  sometimes a weight, notes or pages). They cover short homework, online platforms, discussion posts, worksheets, problem
  sets, lab reports, essays from 1 page to a 20-page thesis chapter, programming assignments, group projects, readings,
  quizzes and exams. For each I wrote down the continuous work time an average student needs, as a range (for exams,
  the study time for a solid grade). These ranges are my judgment from typical US high-school and college workloads.
  They were written before I looked at what StudyBoard says.
- **Held-out set** (`tests/est-study/holdout.js`): 32 more items with different titles and phrasing. I wrote them after
  tuning the new estimator on the catalogue, to check that it hadn't simply been fitted to the catalogue.
- **Fresh student** (`tests/est-study/fresh.js`): the real app runs in Chromium. It reads `effortOf` (the hours the planner
  uses) and the range it shows (`leftRange`) for every item.
- **Learning** (`tests/est-study/learn.js`): six students each finish 60 tasks, one at a time, in the real app. Small
  recurring work is drawn three times as often as big work, as in a real term. Each task's real time is the student's
  speed x the average time, with the usual task-to-task scatter (about +/-25%). Each student tracks time in a realistic
  way:

  | Student | Speed | How they track time |
  |---|---|---|
  | fast-timer | 0.65x | Focus timer on 70% of tasks, answers when asked |
  | avg-rarely | 1.0x | Timer 10% of the time, answers half the questions |
  | slow-typer | 1.5x | Never uses the timer, types an hours guess for a third of tasks (an average student's time), mostly answers with a tap |
  | slow-writer | 1.6x on writing, 0.7x on math | Timer 40% of the time, and often forgets to start it until partway through |
  | very-fast-partial | 0.6x | Starts the timer, then forgets it: it covers only 50% to 90% of the work |
  | slow-logger | 1.3x | Never uses the timer, logs time afterwards on half the tasks |

  Whether the app asks "How long did it take?" follows the app's own rules, old or new. Each answer is either an exact
  time (within 10%) or a quick tap: quicker, about right, or longer.

  Two scores: (a) at 0, 10, 25 and 60 finished tasks, the estimate for every catalogue item against what it takes *this*
  student; (b) before each task, the estimate against the real time it then took.

## 2. Findings: a new student (old estimator)

49% of estimates fell inside the realistic range, and the typical error was x1.61.

| Group | Example | Realistic | Old estimate |
|---|---|---|---|
| Short homework | Precalc HW 2.1 | 0.5-1h | 3h (x4.2) |
| | Discussion 7: Replies | 0.25-0.75h | 2h (x4.6) |
| | Lab Notebook Check | 0.25-0.75h | 2.5h (x5.8) |
| Problem sets | Problem Set 4 (2%) | 3-6h | 2h (x0.47) |
| Big projects | MP2: Binary Trees | 10-18h | 7.5h (x0.56) |
| | Final Project: App Prototype | 20-35h | 14h (x0.53) |
| Long writing | Thesis Chapter 1, 20 pages | 25-40h | 21h (x0.66) |
| Exams | Vocab Quiz (2.5%) | 0.5-1.25h study | 1.8h (x2.3) |
| | Final Exam (cumulative) | 12-20h study | 9.8h (x0.63) |

The ranges were narrow (x0.8 to x1.35). For a new student that claims more certainty than the app has.

## 3. Findings: learning (old estimator)

| Student | Typical error at 0 / 10 / 25 / 60 tasks | Student's time inside the range at 60 |
|---|---|---|
| fast-timer (0.65x) | x1.94 / x1.76 / x1.59 / x1.54 | 44% |
| avg-rarely (1.0x) | x1.61 / x1.61 / x1.78 / x1.66 | 29% |
| slow-typer (1.5x) | x1.78 / x1.78 / x1.78 / x1.78 | 2% |
| slow-writer (1.6x writing, 0.7x math) | x1.75 / x1.75 / x1.88 / x1.78 | 29% |
| very-fast-partial (0.6x) | x2.06 / x1.74 / x1.78 / x1.72 | 44% |
| slow-logger (1.3x) | x1.69 / x1.71 / x1.68 / x1.64 | 29% |

"Student's time inside the range" means: for each catalogue assignment, is the time it takes *this* student inside the
range StudyBoard shows them? After 60 tasks the old app was at 30% on average. It had learned little: typical error went
from x1.75 to x1.68 over a whole term of work.

What went wrong:

- **slow-typer never learned.** No timer and few typed hours meant almost no questions. A tap had no estimate to be read
  against unless the hours were typed. Their estimates stayed about 1.5x too short all term.
- **slow-writer got worse with history.** One median per type mixed 30-minute worksheets with 6-hour essays.
- **A partial timer counted as the whole task**, so very-fast-partial looked even faster than they are.
- **Quick add and capture froze the starting estimate into the task's "hours"**, as if the student had typed it. That
  estimate then never improved for those tasks.

## 4. The fix (`src/js/01-next-up.js`, `src/js/92-accuracy.js`, `src/js/01-board.js`)

**A starting estimate for the kind of work.** `priorEstimate` reads the title (and the notes when the title says nothing)
and picks a kind:

| Kind | Typical time at its usual weight |
|---|---|
| Discussion replies / pre-lab or notebook check | 0.5h |
| Discussion post / worksheet, workbook, LearnSmart / short response, reflection, journal | 0.75-1.1h |
| Homework set (HW, WebAssign, MyMathLab) / peer review | 1-1.1h |
| Online homework platforms that run long (Connect, Mastering, ALEKS) | 1.75h |
| Study guide / letter or résumé | 2h |
| Lab report | 3h |
| Problem set | 4.5h |
| Essay | 5h |
| Presentation | 6h (or from the talk's length) |
| Literature review / research paper | 12h / 14h |
| Programming assignment (MP, PA, a numbered project in a CS course) | 14h |
| Final project / capstone | 20h |
| Thesis chapter | from its length, x1.3 |

- Each kind scales by grade weight against its usual weight. The scaling is gentle (weight^0.4, between 0.5x and 2.2x),
  because a 3% homework in a course with 30 of them isn't three times a 1% one.
- A stated length overrides the kind. Formal writing runs at about 250 words, or 0.8 double-spaced pages, an hour, plus
  an hour to start and finish. Informal writing runs twice as fast. Sources take 35 minutes each. A talk takes 0.35h per
  minute plus 2h. Readings are counted as pages (including "pp. 112-140") or chapters.
- With no kind, the type's own default applies (3h Assignment becomes 2.5h at 5%), still adjusted for the field of study.
- Exam study is scaled by kind: a quiz x0.62, a unit or chapter test x0.75, a cumulative final x1.35.

**A learned personal pace.** Every finished task with a measurement becomes a sample of real time / starting estimate.
That includes tasks without typed hours.

- The time said ("1h 20m") has weight 0.8. The Focus timer or logged time has weight 1. A quick tap has weight 0.4, read
  against the planned time shown when the question was asked (saved on the task as `estH`). A timer that covers under half
  the estimate is probably partial and gets weight 0.25.
- Samples are pooled in log space at four levels, each pulled toward the level above when it has little data: all work,
  then the group (writing, short writing, problem sets and homework, programming, projects, labs, readings), then the kind
  (lab report, essay), then how this course runs compared with that. The factor is limited to 0.4x to 2.5x. Older tasks
  count less (90-day half-life).
- **The range** comes from how widely this student's tasks scatter around their pace, plus how unsure the pace still is.
  A new student sees a wide range (about x0.65 to x1.6). After a few dozen tasks it narrows to about x0.75 to x1.35.
- When the starting estimate itself is shown, the reason says so: "Typical for a lab report, and you usually take about
  1.4x that on labs".

**Asking "How long did it take?"** (`maybeAskTook`):

- The app now also asks for tasks without typed hours, and when the timer ran for less than 60% of the estimate.
- It asks every time until 12 tasks have a measurement, then every other time. Dismissing the question still backs off.
- The question shows the planned time ("Planned 1h 30m"), and the first button reads "Quicker than planned", so the tap
  and the estimate refer to the same thing.

**Estimates stay live.** Quick add and capture no longer store the starting estimate as typed hours. A task's estimate keeps
improving as the student's pace is learned. Hours the student types still work as before: typed hours x the student's
learned ratio to their own guesses.

## 5. Results

### A new student

| | Old | New |
|---|---|---|
| Catalogue (47): estimate inside range | 49% | 100% |
| Catalogue: ranges overlap | 64% | 100% |
| Catalogue: typical bias / error | x1.21 / x1.61 | x0.99 / x1.14 |
| Held-out (32): estimate inside range | 59% | 97% |
| Held-out: typical bias / error | x1.25 / x1.62 | x1.01 / x1.21 |

The new estimator was tuned on the catalogue, so 100% there says little on its own. The held-out set is the honest test:
it scores 97%. The one miss there is "Homework 6" at 3% in an economics course: realistic 1.5-4h, StudyBoard says 1h 15m.
A bare "Homework" title says little about its size, and the weight scaling is deliberately gentle.

### Learning: six students after 60 finished tasks

| Student | Typical error, old -> new | Own time inside the range, old -> new | Next task (2nd half): error, real time in range, old -> new |
|---|---|---|---|
| fast-timer (0.65x) | x1.54 -> x1.14 | 44% -> 98% | x1.55, 33% -> x1.40, 57% |
| avg-rarely (1.0x) | x1.66 -> x1.15 | 29% -> 98% | x1.88, 40% -> x1.28, 80% |
| slow-typer (1.5x) | x1.78 -> x1.13 | 2% -> 100% | x1.64, 10% -> x1.30, 70% |
| slow-writer (1.6x writing, 0.7x math) | x1.78 -> x1.21 | 29% -> 88% | x1.80, 30% -> x1.29, 73% |
| very-fast-partial (0.6x) | x1.72 -> x1.19 | 44% -> 93% | x1.68, 30% -> x1.29, 77% |
| slow-logger (1.3x) | x1.64 -> x1.16 | 29% -> 93% | x1.77, 17% -> x1.27, 67% |
| **All six** | **x1.68 -> x1.16** | **30% -> 95%** | **x1.72, 27% -> x1.30, 71%** |

How quickly the new version learns (typical error at 0 / 10 / 25 / 60 finished tasks):

| Student | New |
|---|---|
| fast-timer | x1.51 / x1.15 / x1.19 / x1.14 |
| avg-rarely | x1.13 / x1.16 / x1.15 / x1.15 |
| slow-typer | x1.53 / x1.17 / x1.15 / x1.13 |
| slow-writer | x1.31 / x1.26 / x1.24 / x1.21 |
| very-fast-partial | x1.63 / x1.18 / x1.15 / x1.19 |
| slow-logger | x1.34 / x1.22 / x1.14 / x1.16 |

So: the two estimates work together. The starting estimate gets the shape right: which assignments are big and which are
small. The learned pace then gets the *student* right, usually within about 10 finished tasks. Students far from average
(0.6x, 1.5x) start with a typical error of about x1.5, because nothing is known about them yet, and come within about
x1.15 to x1.2 of their own time by 10 tasks.

The next-task error can't go much below about x1.25. Real tasks scatter around a student's own average by about 25%: one
essay goes smoothly, the next doesn't. The range shown is built to cover that scatter. About 70% of next tasks land
inside it, which is the intended "likely range". Wider would cover more but say less.

**Asking every time early on.** The old rule never asked "How long did it take?" twice in a row. Keeping that rule from the
start costs accuracy. In the same simulation, all six students end at x1.19 instead of x1.16, with 89% of their own times
inside the range instead of 95%. The slow-writer is hit hardest (63% instead of 88%) and the slow-typer learns about half
as fast. So the app now asks after every finish until 12 tasks have a measurement, which for most students is the first
week or two. After that it goes back to every other time, and dismissing the question still backs off as before.
`tests/accuracy.e2e.js` was updated to check both phases.

The truth ranges here are my own judgment, and the simulated students are built on the same ranges. So the learning
results show that the app recovers a student's pace from realistic, patchy tracking. They don't prove that my ranges
match any particular school. The held-out set and the fact that each student's speed is learned (not assumed) are what
make the method hold up when the starting estimate is off for someone. A student whose writing takes twice the typical
time is corrected after a handful of essays.

## 6. Is there an automatic way to measure time?

The question was whether StudyBoard could measure time reliably without the student running the timer or logging it. I
looked at every signal the app has:

- **Time between "In Progress" and "Done", or between opening a task and finishing it.** This is elapsed time, not work
  time. It includes dinner, class, other tasks and sleep. A 2-hour essay marked "In Progress" on Monday and done on
  Wednesday would read as 48 hours. Even within one evening, a student usually moves several tasks forward at once. Used
  as a sample, it would teach the app the wrong pace with full confidence, so I left it out.
- **Checklist ticks over time** show progress, not total time, and most tasks have no checklist.
- **Study rooms and the Focus timer without a task** are already captured: the app asks which task the session was for.

The reliable signals are the ones the app already has: the Focus timer, logged time, and the student's own answer. The fix
makes better use of them. Every measurement now counts, whether or not the hours were typed. A one-tap answer is now
enough, because it is read against the planned time the student saw. A forgotten-on timer no longer teaches the app that
the student is faster than they are. In the simulation, students who never touch the timer (slow-typer, slow-logger,
avg-rarely) reach the same accuracy as the timer users within about 10 to 25 tasks.

## 7. What this means for Do This Next

Do This Next splits work into "fits tonight" and "start now, finish later". It also weighs a part of a big task against
exam study, and decides whether the week has room. Each of those decisions uses `effortOf`. With the old estimates, a
1%-homework-heavy student looked overbooked (every worksheet was 2 to 3 hours), so exam study got crowded out. A student
with a big project due saw it as half its real size, so the app started it too late. After the fix, the 10-student
semester simulation is rerun on the new estimates; see DO-THIS-NEXT-REVIEW.md, "After the fixes".

## 8. Real assignments from the web

The catalogue and holdout sets are my own judgment of how long things take. To check against real students, I collected
31 published assignments that come with the time real students said they took (`tests/est-study/real.js`). Each item
has the assignment as a student would type it into StudyBoard (title, type, course, the facts on the spec such as page
or word count) and the reported time, with a link to both.

**Sources (10+ schools and sites, dozens of students).**

- **Course pages, logs and studies (15 items):**
  - Rose-Hulman CSSE 473 homework surveys (23 and 21 students)
  - SDSU CS 596 assignment logs (20 and 25 students)
  - Yale CPSC 323 homework time logs (65 students)
  - MIT 8.04 problem set
  - Harvard CS50 problem sets
  - MSU Denver CIS 3145 exercises (a published classroom study of 44 to 54 students)
  - Stanford CS106B and CS107
- **Individual students (16 items):** College Confidential (8 threads, different students and schools), Student Doctor
  Network, Physics Forums, an MIT admissions blog post and a Purdue engineering student story.

Every source URL is in `real.js`.

**Caveats.**

- Programming courses have the best data. Writing, lab reports, high-school work and exam study rest on one or two
  students' posts, often without the full spec.
- Self-reports run high. A study that measured time on task found students over-report assignment time by a median of 45%
  (PLOS ONE, doi:10.1371/journal.pone.0330758). People also post about work that felt long.
- Reddit, The Student Room, allnurses and Stack Exchange could not be reached, so there are no nursing items.

**What the real data showed.** The estimator from section 4 was right on average for the catalogue. On real work it
was **0.62x too short**, with a typical error of **2.83x**, the same as the original estimator. The misses had a clear pattern:

- In CS courses, "Homework #2", "Assignment 3" and "Project 1" are multi-day programming assignments (15 to 35 hours). The
  title alone read as a small homework set (1 hour).
- Upper-level homework (Rose-Hulman 473, a 2nd-year physics set) takes 5 to 20 hours, not the 1 to 4.5 hours of a
  first-year set.
- A reading given as "20 pages + notes" was read with the generic reading default rather than the page count.
- Lab report length was scaled like an essay, so "15-20 pages" came out 22 hours when the student took 5.5.

**Changes made from it** (`src/js/01-next-up.js`):

- In a computing course (CS, CSE, CPSC, CSSE, CIS, ECE, "programming", "software" and similar course names), a numbered
  "project", "assignment", "homework", "lab", "program" or "MP" is read as a programming assignment. The exception is when
  the notes say it is problems, proofs or exercises.
- In a course numbered 300 to 899, homework, problem sets and programming assignments are scaled 1.35x. Upper-level
  "homework" is at least problem-set size.
- A page count in a reading's title or notes is read at the reading pace, 1.75x when notes, an outline or annotation are
  asked for.
- Lab report length counts half as much per page as an essay (about 500 words an hour of writing, sources 0.3 h each).

**Results.** The catalogue and held-out results are unchanged (100% and 97% inside the range, typical error x1.14 and
x1.21).

| 31 real assignments | Original estimator | Section 4 estimator | After the real-data rules |
|---|---|---|---|
| Typical bias (1 = none) | x0.66 | x0.62 | x0.96 |
| Typical error, either way | x2.82 | x2.83 | x1.79 |
| Within 1.5x of the reported time | 6 of 31 | 7 of 31 | 14 of 31 |
| Where a spread was reported (19): estimate inside it | 8 (42%) | 8 (42%) | 12 (63%) |
| Where a spread was reported: the ranges overlap | 53% | 53% | 95% |

On real work, the section 4 overhaul was no better than the original estimator. It fixed small homework and essays,
which my catalogue covered well. But most of the real data is programming and upper-level work, which the catalogue
barely covered, and both estimators got that wrong in the same way. That is the main lesson of this check: a catalogue
written by one person shares that person's blind spots.

The "after" figures are not a clean test, because the rules were written after seeing these misses. They show the rules
fix what they target without breaking the catalogue and holdout. Two kinds of miss remain:

- **Single self-reports far from the norm.** An AP English paper written in 35 minutes, an exam crammed for 1.5 hours,
  and a 20-hour physics set. No first guess catches these. They are what personal-pace learning is for: two or three of
  that student's own times move the estimate to them.
- **Problem sets with no spec.** CS50 sets run 4 to 13 hours from the same title. The app shows about 4.5 hours with a
  range of 2h 45m to 7h 45m until the student's own times come in.

## 9. Four more sources of information

Section 8 put a hard number on the first guess: on real work, a guess from the title and the kind of task lands within 1.5x
of a student's time only about 45% of the time. A perfect guess of the *typical* student's time would still reach only about
69%, because students differ that much from each other. So getting to 80% needs information the title doesn't carry. Four
sources were added, each kept to one small piece of interface.

| | What it is | Where it shows | Changes the estimate when |
|---|---|---|---|
| 1. Course workload | The syllabus's stated hours (per assignment, or a week out of class), or the student's own hours a week for the course | One "Out of class: _ hours a week" box on the course page, quoting the syllabus when it said something | The syllabus gives hours per assignment; or hours a week far (20%+) from the usual 2 an hour of credit; or the student sets their own (10%+) |
| 2. "How long do these usually take you?" | Asked once per kind of task (lab reports, problem sets...), when one is first added by hand and nothing is known about that kind yet | The existing estimate chip: four times and Not Sure | The student answers; it counts as a soft measurement until 3 real times of that kind replace it |
| 3. Class Times | How long the same assignment took classmates in the same school site course, anonymous | Off. Hidden unless `app_flags.class_times` is true, then one line in the menu | 5 or more other students timed that assignment |
| 4. Faster learning from logs | A timer stopped early counts as "at least this long"; learning trusts the student's own times sooner | Nothing new | Always |

### Results

**Held-out real assignments (new set).** `tests/est-study/real2.js` has 37 real assignments not in `real.js`: 23 with
class-level times (Yale CPSC 223 and 323, an Iowa State lab-report study, ALEKS, zyBooks, Perusall, Mastering, WebAssign,
West Point) and 14 single reports. 14 come with what the syllabus or catalog says about time.

| real2 (37) | Within 1.5x | Typical error |
|---|---|---|
| Kind and title only (no workload) | 16 (43%) | x2.49 |
| With workload, the parser as written before seeing this set | 13 (35%) | x2.49 |
| With workload, after the fixes below | 16 (43%) | x2.46 |
| The first set, `real.js` (31) | 14 (45%) | x1.79 (unchanged: none of those items state their course's hours) |

The first workload run made things *worse*. Yale CPSC 223's syllabus says "between 6 and 9 hours per week", which the
parser read as 9, and a 9-hour week scaled its assignments from 14h to 18h; the class median was 11 to 19h. A syllabus's
hours a week turned out to be a rough figure, and most are close to the usual 2 hours a credit. So two fixes, made after
seeing the text (not the times): the parser reads "between X and Y", "hours per C assignment" and MIT's "3-2-7 units"; and
a syllabus's hours a week now count only when 20% or more from usual (the student's own count from 10%). The 20% was set
after seeing these items, so treat the last row as tuned on 8 of the 37.

What did help: CPSC 323's syllabus states "15-25 hours per C assignment", and the estimate became 19h 30m with the reason
"Your syllabus says 15h to 25h per assignment". Its two homeworks took 13h and 24.6h, at the edges of that range.
What didn't: most misses on real2 are items no first guess can size from the title. ALEKS prep modules that run 14 to 25
hours were estimated as an online homework set (1h 45m). Five-question online sets took 4 to 10 minutes. A West Point
"Daily Fundamental" of 1 or 2 problems got an upper-level problem-set guess. These need the student's own times or the
class's.

**Learning (six simulated students, 60 tasks each).** Each next task's estimate against the time it really took.

| | Next task within 1.5x: tasks 4-13 | 2nd half of term | Error after 60 tasks |
|---|---|---|---|
| Before these changes | 82% | 77% | x1.17 |
| + faster learning from logs (#4) | 83% | 78% | x1.16 |
| + the one-time "usually take you" answer (#2), answered at each student's answer rate, remembered loosely and on the short side | 85% | 80% | x1.18 |

The answers are simulated as students really give them: their typical time for the kind, off by about 35% either way
and 15% short on average (the planning fallacy), snapped to the nearest of the four buttons. They help in the first weeks
and a little later on. The cost is a slightly worse error across all kinds after 60 tasks (x1.16 to x1.18): a loose answer
lingers for kinds of work that are seldom timed. Letting 3 measured times of a kind replace the answer (it was kept forever
at first) didn't change that figure; it stays, as an honest trade for the earlier gain.

**Class Times (#3).** It is off, so there is no live data. What it would do can be read from the class-level items, which
report the spread of their students' times. Across the 12 with quartiles, 69% of students fall within 1.5x of their
class's median. The app then applies the student's own learned pace on top: how much that adds depends on how much of the
spread is the student rather than the task, which none of the sources measure. If it is a third to a half, 77% to 84%
would land within 1.5x; if none, it stays at 69%. **This is the
only source found that can reach the 80% target on real work**, and only for assignments enough classmates timed.

### How Class Times keeps it private

The server side is `supabase-classtimes.sql` (not applied to any project). It is built on Classmates' course key:

- No titles. The assignment is identified by the school site's course and item ids, hashed with a server secret (HMAC). The
  name, course and school address are never stored.
- Give to get: only students who share their own times see the class's. Turning it off deletes every time they shared.
- Only aggregates, only from 5 or more *other* students, rounded to 5 minutes. Your own time is never in what you see.
- Teens (13 to 17) and adults never pool, as in Classmates; under 13, or no birthday, it can't be turned on.
- Only full measurements are sent: logged minutes, or a timer run of 10 minutes or more covering at least half the
  estimate, with the checklist done. One time per student per assignment, 3 minutes to 40 hours.
- Anti-probing: 80 different courses in 30 days (the same key log as Classmates), 30 sends and 60 look-ups an hour.
- Times older than 400 days are deleted nightly, and with the account.

To turn it on: run `supabase-classmates.sql` (if not already), then `supabase-classtimes.sql`, then
`update public.app_flags set value = 'true' where key = 'class_times';`. Tests: `tests/classtimes-sql.test.js` (44
checks on a real Postgres, `PGHOST=/var/run/postgresql`) and `tests/estimate-sources.e2e.js` (the app side, with a stand-in
server).

### What it means for the 80% goal

- From the title alone, on real work: about 45%, and no amount of tuning moves it far. This is the honest ceiling.
- After a few of the student's own times: 85% of next tasks within 1.5x in tasks 4-13 and 80% later in the term, in the
  simulation (82% and 77% before these changes).
- With Class Times turned on and enough classmates: about 77% to 84% from the *first* assignment of a course, the only route
  found to 80% before the student has logged anything.

## How to rerun

```
node scripts/app-files.js                      # build the bundle
node tests/est-study/fresh.js                  # new student, catalogue
node tests/est-study/fresh.js --holdout        # new student, held-out set
node tests/est-study/learn.js --policy=new     # six students learning (new ask rules)
node tests/est-study/learn.js --policy=current # same, with the old ask rules (for the old bundle)
node tests/est-study/real-run.js               # 31 real assignments with student-reported times
node tests/est-study/real-run.js --set=real2   # 37 held-out real assignments (--workload=0: without syllabus hours)
node tests/est-study/learn.js --policy=new --usual=1  # students also answer "How long do these usually take you?"
```
