# Studyboard: one term with 20 simulated students

Run on 2026-12-08 against the newest code: `claude/brave-gates-ozhccf` at `ea25f742`. That is main plus 159 newer commits, including Quick Check, Rehearse, Capture This Class, the exam spine, Autopilot "only moves", Fix This Grade targets, the AI key grant rule and the per-feature free uses.

## Method

- **Harness.** `tests/student-sim.e2e.js` drives the real app in Chromium, one student a day for a whole 15-week term (105 days). Each student has their own syllabus, weights, effort, ability, schedule, job, habits and surprises: pop quizzes, a moved test, a dropped course, a bad exam, sick days.
- **What each student does.** On the days they open the app, they read Today's Plan and follow it (or not, by temperament). They log time or run Focus, mark work done, quick-add newly announced work, enter marks, make flashcards, build Exam Prep plans, open Writing Studio, Rubric Check and Fix This Grade, and tap Pro "moments". On the days they don't open it, they work their own way.
- **What I changed for this run.**
  - `SIM_TRIAL=14`: every student is a new account with the two free Pro weeks, then the free plan with the free-use counts (the same `RUN_RULES` the server enforces). Previously 7 students were "Pro all term", which isn't how anyone arrives.
  - `SIM_NOAPP=1`: the same 20 students, same random draws, living the term **without** the app. This is the counterfactual.
- **Scale.** 1,584 app opens; 0 page errors and 0 console errors; 3 failed scripted actions.
- **Limits.**
  - No network, so AI never answers. During the free weeks this understates what students would get.
  - The no-app baseline is a disciplined version of each student who never forgets a deadline, so it is generous to "no app".
  - Signup and onboarding are skipped (the syllabus arrives already imported).
  - Everyone stays enrolled all term. Real retention would be lower.

## 1. Does it help them plan and manage the term?

| | With Studyboard | Same students, no app |
|---|---|---|
| Graded items on time | **73.5%** (681/927) | 85.3% (791/927) |
| Late / partial / missed | 152 / 71 / 23 | 88 / 45 / 3 |
| Mean course grade | 75.4% | 76.6% |
| Students better off with the app | 7 of 20 (Grace +2.2, Liam +3.2, Priya +1.8, Zoe +1.5, Jordan +1.1, Sofia +0.7, Noah +0.2) | |
| Worst hit | Wei −6.5, Maya −6.2, Riley −5.4, Angela −3.1 | |

What works well:

- **Quick add.** 210 phrases typed: date 99%, course 100%, type 100%, title 100%.
- **Grade maths.** 78 of 82 courses are within 0.5 points of the true grade on the same marks.
- **Big items.** 71% of exams, papers and projects got time early, with a median 10-day lead.
- **Plan fits the evening.** About 2.5 h planned against 2.6 h actually free.
- **Speed.** Loads in about 0.5 s.
- **Pro pacing.** At most 1 suggestion a day and 3 a week.

### The main problem: Exam Prep sessions crowd out homework due tonight

- **What happens.** Once a student has two or three Exam Prep plans running, missed prep sessions pile up as "overdue". The ranker's "due now" tier (`src/js/01-board.js` around lines 559–578) treats them as late graded work carrying the exam's weight. They therefore outrank homework due at 11:59 PM, which gets 0 minutes with the reason "Not everything due now fits in today's time, and the others save more marks."
- **Example.** Maya, day 34: CHEM Homework 4 is due tonight and given 0 minutes, while Today's Plan shows five 15-minute PSYC and BIO prep fragments, with "16 overdue".
- **How often.** Across the cohort, 122 assignments that ended late, partial or missed got **0 minutes on their due day or the day before**. In 93 of them, exam study took most of the day.
- **Who it hits.** The students who used Exam Prep most:

  | Student | Prep plans | Late / missed / partial |
  |---|---|---|
  | Maya | 11 | 19 / 9 / 12 |
  | Aiden | 9 | 18 late |
  | Omar | 8 | 11 late |
  | Zoe | 8 | 13 late |

  Grace, Marcus, Fatima and Priya (2–8 plans, but more free time) were barely touched.
- **Why it matters.** It punishes the most diligent users, and contradicts Exam Mode's own promise that "assignments are never buried."
- **Suggested fix.** A past `prepFor` session should not enter the due-now tier. Give it zero late stake: missing a study block costs no marks. Then re-spread it (what Pro Autopilot does), or let it expire.

### Other findings

1. **Shown grades flatter students who skip entering a 0.** Missed work the student never marks stays out of the current grade. Riley's ART 150 shows 77% (true 50.4%), Jordan's BUS 101 shows 79.7% (true 55.4%), and Ethan's ENGR 101 shows 59.8% (true 51.1%). Nine students had a course overstated by 5 or more points. Overdue graded work with no mark should count against the projection, or at least be flagged.
2. **Do This Next churns.** The top task changes on 64% of next-day opens. Agreement with a weight × urgency × hours-left check is 25% top-1 and 44% top-3. Before the prep backlog builds it tends to pick the nearest quiz over a 20% essay that is short on time; once the backlog builds, it is 15-minute prep fragments.
3. **The free Writing Studio paper goes to the first paper opened.** Tyler spent it on a 6% reflection, then hit the wall on the 20% marketing plan. Aiden spent it on the first of six equal essays. The Heads Up steers it to the highest-weight essay, but opening Writing Studio directly doesn't.
4. **Time logging is light.** The app knew 48% of hours worked. "How long did it take?" was shown 330 times and answered 152.

## 2. The paywall: who hits it

- **Every student** sees the "free weeks have ended" popup on day 14. That falls in week 3, before anyone's first exam.
- **14 of 20** later opened a real Pro sheet: 58 in all, 2–5 each, first between day 20 and day 86. **All 58 were Writing Studio's second paper.**
- **All 20** hit at least one AI wall after the free weeks ("Turn On AI to Use Stuck? / Mock Exam / Rubric Check"). On a phone that sheet says free AI isn't available and recommends Studyboard AI Pro, so it is a Pro wall in practice.
  - *Stuck?* is the main source. It keeps appearing on homework because a free use is never actually taken when no AI is on, so the "stop after it's used" rule never fires. Fatima saw it 20 times, Marcus 17, Jordan 13.
  - Phone users with only the browser have **no AI at all** on the free plan. Since Dec 1, new accounts get no Gemini key, so Quick Check, Stuck?, Mock Exam, Rubric Check, Capture This Class and Photo to Note have free uses they can never spend.
- **6 never saw a Pro sheet:** Maya, Grace, Sofia, Omar, Ethan and Destiny. Their walls were AI only. Writing-light courses plus a desktop browser meant only the AI prompts reached them.

| Student | Device | Pro sheets | AI walls | Days with a wall | First wall (day) |
|---|---|---|---|---|---|
| Fatima | desktop | 2 | 23 | 24 | 17 |
| Marcus | desktop | 4 | 19 | 22 | 14 |
| Jordan | phone | 2 | 16 | 18 | 24 |
| Liam | desktop | 5 | 13 | 17 | 22 |
| Wei | desktop | 2 | 17 | 17 | 15 |
| Priya | desktop | 2 | 15 | 16 | 16 |
| Tyler | phone | 3 | 14 | 15 | 14 |
| Noah | desktop | 4 | 10 | 13 | 15 |
| Carlos | phone | 4 | 8 | 11 | 20 |
| Hannah | phone | 3 | 8 | 11 | 15 |
| Ethan | desktop | 0 | 10 | 10 | 18 |
| Zoe | phone | 2 | 8 | 10 | 16 |
| Angela | phone | 2 | 6 | 8 | 22 |
| Aiden | phone | 4 | 2 | 6 | 20 |
| Riley | phone | 3 | 3 | 6 | 27 |
| Sofia | desktop | 0 | 6 | 6 | 18 |
| Omar | phone | 0 | 5 | 5 | 22 |
| Destiny | phone | 0 | 5 | 4 | 39 |
| Maya | desktop | 0 | 4 | 4 | 42 |
| Grace | desktop | 0 | 2 | 2 | 40 |

Desktop AI walls are partly a sim artifact: a real laptop that can run the free on-device AI wouldn't see them.

## 3. How likely each student is to pay

This is my estimate, not a measurement. It weighs need shown in the run, wall timing against exams, budget and situation, device (phone free = no AI), and how well the planner served them. Pro costs $4.99 a month, $11.99 a quarter or $44.99 a year, with Ask a Parent for under-18s.

| Student | P(pays this term) | Most likely plan | Why |
|---|---|---|---|
| Marcus (MPH grad, RA job) | 35% | Yearly | Writing-heavy; Writing Studio + Zotero is real value; has income; 4 Writing Studio walls |
| Maya (pre-med) | 30% | Quarterly at midterms | Uses every tool, FSRS and Mock Exam appeal; held back by a frustrating plan (9 missed homeworks) and only 4 walls |
| Wei (intl econ) | 28% | Quarterly | ECON 310 at 58% against a goal of 85; Rubric Check for English writing; higher budget |
| Priya (CS) | 22% | Monthly at finals | 15 AI walls, 11 in exam weeks; Mock Exam |
| Sofia (nursing) | 20% | Quarterly | 57 flashcard sessions (FSRS), Mock Exam walls before exams |
| Fatima (thesis, first-gen) | 18% | Monthly | Thesis makes Writing Studio valuable; tight budget |
| Hannah (IB, phone) | 15% | Yearly via a parent | TOK and IB essays hit Writing Studio; no AI on a phone; parent-paid |
| Liam (essays) | 12% | Monthly in a paper crunch | 5 Writing Studio walls, but a procrastinator who won't pay ahead |
| Aiden (AP, phone) | 10% | Parent | Equal-weight essays hit the wall; parents might pay |
| Noah (HS senior) | 10% | Monthly | Essays and college apps; desktop |
| Angela (returning, 2 kids) | 10% | Monthly | Values time saved; tight budget |
| Omar (CC STEM) | 8% | Monthly | Stuck? is the chem/math tutor he needs, but budget is low |
| Zoe (first-year) | 8% | Monthly | Heavy flashcard user, crammer |
| Jordan (CC, shifts) | 7% | — | 18 wall days, but low budget and phone-only |
| Grace (planner) | 6% | — | The free plan does everything she needs |
| Ethan (engineering) | 6% | — | Wants homework help; free chatbots cover it |
| Riley | 4% | — | Inconsistent use |
| Tyler | 3% | — | Minimum effort |
| Destiny (athlete) | 2% | — | Rarely opens the app |
| Carlos (night shifts) | 2% | — | Rarely opens the app; no budget |

**Expected payers: about 2.6 of 20 (about 13%)**, most likely Marcus, Maya, Wei and Priya/Sofia. These 20 stayed all term, which is optimistic. With realistic attrition (often half gone by mid-term), it would be closer to 1–1.5 of 20 signups (5–8%), which is in line with good freemium study apps.

### What would raise conversion

- **Fix the prep-session crowding.** The heaviest users are the most likely payers, and they are the ones having the worst term.
- **Move the conversion moment.** The free weeks end in week 3, before the first exam. Consider starting them at the first exam, or offering an exam-week trial.
- **Give phone users some AI.** A phone student on the free plan has no AI, so every AI free use is unusable. Either a small free Studyboard AI allowance for free uses, or stop showing Stuck? and Mock Exam moments when they can't run.
- **Steer the free paper.** Ask "Save your free paper for X (25%)?" when the paper opened isn't the biggest one.

## 4. After the fixes (commit 47a669f5)

The four students worst hit by the Exam Prep crowding were re-run with the same random draws (`SIM_TRIAL=14`). All 105 days ran, with 0 page errors and 0 failed actions.

| Student | Graded items on time: before → after (no app) | Late / partial / missed: before → after | Mean grade: before → after (no app) |
|---|---|---|---|
| Maya | 67.0% → **90.4%** (93.6%) | 19/12/9 → 0/9/0 | 81.9 → **88.0** (88.1) |
| Zoe | 80.6% → **95.5%** (92.5%) | 13/0/0 → 1/2/0 | 75.4 → **81.5** (73.9) |
| Omar | 77.8% → **92.1%** (93.7%) | 11/3/0 → 2/3/0 | 76.8 → **78.0** (77.4) |
| Aiden | 77.9% → **90.4%** (94.2%) | 18/5/1 → 2/8/0 | 81.7 → **84.4** (83.3) |

What changed:

1. **Exam Prep crowding** (`src/js/01-board.js`). A prep session whose day has passed is no longer treated as late graded work: no due-now tier, no late stake, not counted as overdue, and not capped as "work before study". It keeps a free claim on time until its exam. Homework due tonight now gets the day's time first.
2. **Flattering grades** (`src/js/90-grades.js`). If unmarked graded work is missed or more than 3 days overdue, the current grade adds a red line: "Counting N missed or overdue items (X% of the course) as 0: Y%". It appears only when that is at least 1 point lower.
3. **Repeated Stuck? walls** (`src/js/01-ai.js` `aiFreeWay()`, `src/js/99-pro-moments.js`, `src/js/99-offers.js`). On the free plan, Stuck? and the Quick Check offer are only shown when AI can run here or there is a free way to turn it on. Mock Exam keeps its once-a-term PRO teaser, as the existing tests require.
4. **Free paper spent on a small assignment** (`src/js/99-writing-studio.js`). When the free Writing Studio paper is offered on a paper and a much bigger one is due later this term, the prompt names it ("Research Paper (25% of your grade, due Mar 26) is worth more and still to come") and offers Save It.

Regression test: `tests/sim-fixes.e2e.js` (13 checks).

Not changed, because these are business decisions: when the free weeks end (week 3, before exams), and whether phone users on the free plan get any AI allowance.
