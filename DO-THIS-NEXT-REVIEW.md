# Do This Next: a semester-long review with 5 simulated students

Run on 2026-12-12 against the code on `claude/relaxed-thompson-ejcbqr` (bundle in sync with `src/js`). No app code was changed for this review. The harness, personas and review scripts are in `tests/dtn-sim*`.

## Bottom line

- **For organised students, Do This Next works.** Maya, Priya and Marcus handed in 205 of 209 graded items on time. I agreed with, or could accept, 34 of 37 of their checkpoints.
- **For the students who need it most, it often gets it wrong.** Jake (a procrastinator who studies late at night) and Sofia (inconsistent, failing Calc) got a pick I disagree with at 15 of 29 checkpoints. Jake did **0 planned study hours for 21 of his 22 tests**. Sofia did **0 for 8 of her 11 exams**, and all four Calc exams got 0.
- **Eight root causes explain nearly every bad pick.** Each one is reproduced in isolation (section 5). The worst four:
  1. **The "due now" band always wins.** Anything due today or overdue with a late penalty beats everything else, however small. A 0.1% overdue workbook page beats a 20% test tomorrow that the student hasn't studied for.
  2. **Learned time estimates ignore how big the task is.** After three logged ~1h worksheets, a 25% research essay is estimated at **1 hour** (6h with no history). This hit research papers for Maya, Marcus, Sofia and Priya. Sofia's 15% essay was "30 minutes" on the day it was due. She missed it.
  3. **Category weights are split over only the items entered so far.** "AP Chem Unit 4 Test: 40% of your grade" was really 10%. The student is shown a wrong number, and the ranking is skewed by it.
  4. **When a course ends, its past-due work disappears.** Sofia's Final Portfolio (40%, still accepted at −5% a day) vanished the day after it was due. Do This Next then showed nothing at all for two days.

## 1. Method

- **Harness.** `tests/dtn-sim.e2e.js` drives the real app in Chromium for a 15-week term (Jan 11 to Apr 25 2027; spring break in week 9; finals in week 15).
  - It seeds each student's syllabus the way an import would, sets the clock, and opens the app at that student's usual times.
  - On each open it adds newly announced work, marks finished work done, enters returned marks and builds Exam Prep plans (for those who use them). It then reads Do This Next from the DOM and the ranked plan from `__sbPlan()`.
  - It then spends the day's real free time either the app's way (Do This Next first, then the plan) or the student's own way, according to how compliant that student is. Time is logged as Focus sessions with that student's logging habit.
- **Truth.** The harness knows every item's real weight, real hours and late policy, and what is actually finished. Missed or late work loses marks per its policy. Exam scores come from the share of the needed study the student actually did.
- **Review.**
  - `tests/dtn-sim/review.js` computes outcomes and automatic flags.
  - `tests/dtn-sim/view.js` prints any open in full: Do This Next, the top 10 ranked items with their reasons, and the true open work.
  - I then judged **66 checkpoints** by hand (about 12–17 per student, spread across the term and weighted toward crunch weeks). At each one I chose what I would tell that student to do next, given everything due, the true weights, how much was actually left, their free time over the coming days, and how they work.
- **Scale.** 473 opens over 393 open-days. 0 page errors, 0 console errors, 0 failed scripted actions.
- **Limits.**
  - No network, so no AI estimates.
  - Exam scores use a simple study-share model.
  - The students' own way of working (earliest due first, within a horizon) is deliberately simple.

## 2. The five students

| Student | Who | What stresses Do This Next |
|---|---|---|
| **Maya Okafor** | Pre-nursing sophomore, Pro. A&P II, Micro, Stats, Soc. CNA shifts Sat/Sun 7–15:30 and Wed evenings (availability set). Uses Exam Prep. | Exam-heavy, work blocks, timeline slots, prep sessions, take-home exams |
| **Jake Brennan** | HS junior on a phone. 5 category-weighted courses (APUSH, AP Chem, Precalc, Eng 11, Spanish). Opens at 21:20–22:25. Procrastinates (follows the app 55% of the time) and rarely logs. Items are announced week by week. | Category weights, late openers, overdue pile-up, many small items next to tests |
| **Priya Raman** | CS senior, Pro. Capstone, OS (4 big projects), ML, Ethics. TA block. Types her own optimistic estimates and logs everything. | Big projects, estimate learning, long horizons |
| **Marcus Lee** | Community-college adult. Works 8:30–17 with protected kid time 17:30–20:30. Online classes, online/take-home exams, plus a proctored midterm and final (Sat 10:00). | Little daily time, take-home exams, a 35% final at term end |
| **Sofia Marín** | First-year, inconsistent (opens on 55% of days), has bad days. Failing Calc. Writing course takes late work at −5% a day; Final Portfolio is 40%. | Overdue work, exams she is behind on, end of term |

Each student also gets surprises: sick weeks, moved due dates, a pop quiz, and score drops.

## 3. Outcomes

| | On time | Late / partial / missed | Course grades | Exam study done (share of need) |
|---|---|---|---|---|
| Maya | 77/77 (100%) | 0 / 0 / 0 | 81–92 | 1.09 |
| Priya | 40/40 (100%) | 0 / 0 / 0 | 89–94 | 1.20 |
| Marcus | 88/92 (96%) | 4 / 0 / 0 | 76–88 | 1.11 |
| Jake | 106/168 (63%) | 35 / 1 / 26 | 52–65 | **0.49** |
| Sofia | 59/96 (61%) | 9 / 12 / 16 | 37–51 | **0.45** |

**Exam study the app planned in the week before each exam** (planned hours / hours needed):

- **Jake:** 0 hours for 21 of 22 tests and quizzes. The exception was the English final, at 2.25 of 4h.
- **Sofia:** 0 hours for 8 of 11 exams, including all four Calc exams (0 of 9–12h each).
- **Marcus:**
  - Proctored Midterm: 4.75 of 8h.
  - **Proctored Final (35%): 0 of 10h.** It was never Do This Next in its last 5 opens.
- **Maya:** her midterms were covered (8–10h for 6–9h needed). Her finals were thin:
  - A&P final 3.75 of 12h.
  - Micro final 5.75 of 12h.
  - Stats final 4.75 of 10h.
- **Priya:** fully covered.

**Automatic flags** (from `review.js`):

| Flag | What it catches | Jake | Sofia | Marcus | Maya |
|---|---|---|---|---|---|
| EXAM_LOSES_TO_SMALL | An exam ≤ 1 day away loses to a small pick | 9 | 7 | – | – |
| OVERDUE_SMALL_FIRST | A small overdue item comes first | 7 | – | – | – |
| NO_DTN | Open work, but no Do This Next shown | 1 | 2 | – | – |
| BIG_STARVED | A big item is starved of time | – | – | 1 | – |
| EXAM_SOON_IGNORED | An exam soon is ignored | 2 | 2 | – | 2 |

## 4. Checkpoint verdicts (my pick vs the app's)

| Student | Checkpoints | Agree | Acceptable | Disagree |
|---|---|---|---|---|
| Maya | 12 | 9 | 1 | 2 |
| Priya | 14 | 10 | 3 | 1 (minor) |
| Marcus | 11 | 5 | 4 | 2 |
| Jake | 12 | 1 | 3 | 8 |
| Sofia | 17 | 6 | 4 | 7 |
| **Total** | **66** | **31** | **15** | **20 (30%)** |

### The disagreements

The root-cause numbers in the last column refer to section 5.

| # | Situation (true weights) | App's Do This Next | My pick and why | Root cause |
|---|---|---|---|---|
| Jake d8 | Chem quiz tomorrow (2.5%); Precalc quiz in 2d (5%) | Spanish Workbook overdue. Shown as "10%"; really 1.54%, costing ~0.3% a day | Chem quiz, then the workbook | 1, 3 |
| Jake d15 | Lab report due tomorrow; APUSH Unit 3 Test in 2d (8.75%) | Reading Journal 2, overdue (1.5%) | Lab report tonight, then APUSH | 1 |
| **Jake d24** | **AP Chem Unit 4 Test tomorrow 08:50 (10%), 0 of 6h studied.** Opened 21:47; the app thinks there is 1.2h left today | AMSCO Reading Notes, overdue since 7:50 that morning (0.77%, −10% a day = 0.08%/day) | Chem test. The notes cost under a tenth of a percent | 1, 4, 5 |
| **Jake d38** | **Spanish Unit 3 Test tomorrow (15%), 0 of 3h** | Workbook wk5, **8 days** overdue ("loses 20% a day", worth almost nothing by now), then wk6 | Spanish test | 1, 3 |
| Jake d50 | Precalc Ch 5 Test tomorrow (16.7%), 0.25h studied | Gatsby essay overdue (12.5%), with 30m left | Test first (16.7% vs 1.25%/day), then 30m of essay | 1 |
| **Jake d65** | **APUSH Unit 5 Test tomorrow (8.75%) and Precalc quiz tomorrow (5%)**, both 0% studied | Precalc HW 10.2 (0.26%; shown as 0.59%) for **1h**, "Short of time for it". The plan is that one item | APUSH, then the quiz | 4, 5 |
| Jake d86 | APUSH Unit 6 Test tomorrow | Spanish workbook, overdue | APUSH test | 1 |
| Jake d98 | APUSH final **tomorrow** (15%, 2.5 of 6h left); Research Paper overdue 3d (12.5%, 12h left) | "Study for English Final", which is in **4 days**, capped at 30m | APUSH final tonight | 5, 4 |
| Sofia d21 | **Calc Exam 1 in 2d (15%), 0 of 9h**, failing Calc | WebAssign 4.1 (0.5%). The plan has **no Calc study at all** | Calc study | 5 |
| **Sofia d23** | **Psych Exam 1 tomorrow (22%), 0 of 6h**; 2h free | Lab Report 2 due tonight (2.5%, −10% a day = 0.25%/day) for 2.5h | Psych exam; the lab report a day late | 1, 5 |
| Sofia d31 | **Bio Exam 1 tomorrow (15%), 0 of 7h** | Essay 1 Final, overdue (costs 0.5% a day) | Bio exam | 1 |
| Sofia d72 | Essay 2 Final due tonight (15%), **5h** left; Psych Exam 3 tomorrow (22%) | Right item, but "**30m today**". The app thinks 0.5h is left and gives the other 2.5h to a 2.5% lab report. She missed the essay | Essay, with all available time | 2 |
| Sofia d101 | Final Portfolio (40%), 1 day late, 6.5h left, −5% a day; Psych Exam 4 tomorrow (22%) | Psych study, capped at 30m. **The portfolio is gone from the app** | Psych exam for most of tonight, then the portfolio | 6, 5 |
| Sofia d102–103 | Portfolio still open and worth ~30% after penalties | **No Do This Next.** "That's all the work there is to do today" | Portfolio | 6 |
| Marcus d99 | Online Exam 2, take-home (20%): **2.75h left** of 6, due in 3d. **Proctored Final in 4d (35%), 0.1 of 10h** | Online Exam 2 for 2h, "About 8h short of time". The app ignores the 3h+ already logged on it | Final study tonight; the take-home over the next 2 days | 7 |
| Marcus d101 | Take-home has **15 min** left; final in 2d at 0% | Take-home for 2h ("5h 45m short") | Finish the take-home in 15 min, then final study | 7 |
| Maya d85 | Lab report due in 3d (10%) | An Exam Prep session dated today: no late penalty, exam 9 days away | Lab report | 1 (prep sessions are in the band) |
| Maya d98 | Micro final **tomorrow**; SOC take-home due in 3d with 3.4h left | SOC take-home: R=8.9h "short of time", so Exam Mode puts it first | Micro final review | 7 |
| Priya d101 | OS final started at 9:00; opened at 10:00 | "Study for OS Final Exam · Exam today at 9:00 AM" | Whatever is next (or nothing) | 8 |

The **acceptable** verdicts are mostly reasonable choices where I would have done something slightly different. Several still had a bad plan underneath:

- Marcus d88: the plan gave 0.5h to a 20% research essay that needed 12h.
- Marcus d95: no final study all week.
- Sofia d50: no Calc study on the eve of a 15% exam.

Picks that were right:

- Priya's whole term: big projects started early, prep sessions on time, exams fully covered.
- Maya's midterm weeks.
- Marcus's essays.
- Sofia's due-today lab reports and her end-of-term portfolio push, while the portfolio was still visible.

## 5. Root causes, each reproduced in isolation

`tests/dtn-sim/experiments.js` seeds a one-course student, opens the app at a fixed time and reads `__sbPlan()`. Each case changes one thing.

### RC1. The due-now band always wins (`src/js/01-board.js` 562–584)

**What happens.**
- Items due today, and overdue items with a late penalty, get scores of 3000+ or 2000+. Everything else scores below about 200.
- Inside the band, `keepMost` picks by stake. But nothing outside the band can ever compete, so a tiny late item outranks a big test tomorrow.
- **Repro.** An overdue 0.5% workbook (−10% a day) against a 20% test tomorrow at 0% readiness. Do This Next shows the workbook ("about 0.1% of your grade") for 45m. The test's study gets 30m, "light review only".
- **Prep sessions are in the band too.** A session dated today has `dl=0`, no penalty of its own and the exam's weight, so it enters the band (Maya d85).

### RC2. Learned estimates ignore task size (`src/js/01-next-up.js` `localEstimate`, lines 35–60; `src/js/01-board.js` `effortOf` 233)

**What happens.**
- Once two finished tasks of the same type have ≥ 15 focus minutes, the estimate for every task of that type is the **median** of those times. The weight scaling (`sqrt(w / typeWeight)`) only runs in the no-history branch.
- So a 25% essay is estimated like a 1% worksheet.
- `focusMin` is also taken as the whole duration. A student who logs only part of their time (Sofia logs 30% of days, Jake 15%) teaches the app that everything takes 15–30 minutes.

**Repro.**
- No history: a 25% research essay is estimated at **6h**, and it is Do This Next.
- With three finished worksheets logged at 50–70 minutes: **1h**. A 1% worksheet now outranks it.

**Across the run,** the app's remaining time was under half the truth on these items:

| Student | Items under half | Examples |
|---|---|---|
| Maya | 171 | 25% Inequality Research Essay: 1h for 9h, for 11 days |
| Priya | 175 | 12% Thread Library project: 2.5h for 9h |
| Marcus | 95 | 25% Research Paper: 1h for 10h |
| Sofia | 213 | Essay 1 Final: 0.5h for 4h. Essay 2 Final: 0.5h for 6h |

This is why the research papers never got real time until they were nearly due.

### RC3. Category weights inflate (`src/js/90-grades.js` `catShares` 268; read by `weightOf` through `SBGRADES.catShare`)

**What happens.** A category's share is split equally over the items of that type **currently in the app**. That is right for a current-grade average, but wrong for the weight of a future item when the rest of the term's items aren't entered yet. Jake adds work as it is announced, so his weights were inflated all term.

**What Jake saw vs the truth:**

| Item | App showed | Truth |
|---|---|---|
| AP Chem Unit 4 Test | 40% | 10% |
| Precalc Chapter 4 Test | 50% | 16.7% |
| Gatsby essay | 50% | 12.5% |
| A lab report | 20% | 3.3% |
| A workbook page | 10% | 1.54% |

**Repro.** Tests are 40% and one test is entered: "40% of your grade". HW is 60% and two are entered: each HW is "30% of your grade".

The inflated weights are shown to the student. They also scale late-penalty stakes inside RC1's band, so they make RC1 worse.

### RC4. Late openers get almost no planned time (`studyDay` default 07:00–23:00; `th` in `computeFocus` 480)

**What happens.**
- Jake opens at about 22:00 and actually studies for about 2h.
- The app gives him `th` = 0.67–1.6h and plans 1 item (`maxN = round(left)`).
- That one item is whatever is in the due-now band.
- **Repro.** Opening at 22:10 gives th = 0.83. The plan is a 0.5% reading check, plus 0.25h of light review for a 15% test tomorrow.

### RC5. The 30-minute cap on the eve of an exam is applied blindly (`LIGHT_EVE`, `src/js/01-board.js` 443, 632–636)

**What happens.**
- On the day before an exam, study is capped at 30m with "Light review only… then sleep". This applies even at 0% readiness.
- Even those 30 minutes are allocated **after** everything above them, so they often get 0 (Sofia d50, d65, d72).
- It is good advice for a prepared student. For an unprepared one it is a recipe for walking in cold.

### RC6. Work disappears when the course ends (`src/js/99-class-sessions.js` `ended`/`overOf` 116–128; used at `01-board.js` 483)

**What happens.**
- Once today is past `classDates.until` (Last Class), every past-due open item in that course is dropped from planning, with no grace period.
- This ignores the late policy, and ignores items due during finals week.
- **Repro.** Last Class was 2 days ago and a 40% portfolio (−5% a day) was due yesterday. It is not in the plan; the plan holds only a 2% reflection.
- In the run: the portfolio vanished on d101. Do This Next was empty on d102–103.

### RC7. Take-home exams ignore logged time (`remainingOf`, `src/js/01-board.js` 270–276)

**What happens.**
- For Exam/Quiz types, the remaining time is `effortOf × (1 − progress)`. Focus minutes are ignored, which is right for in-person study entries but not for an online or take-home exam that is *done like an assignment*.
- **Repro.** A take-home exam with 300 logged minutes still shows R = 6.9h ("needs more time than you have left").
- In the run, Marcus's Online Exam 2 sat at "8h short" for days while his 35% proctored final got nothing. Maya's SOC take-home beat her Micro final.

### RC8. Smaller issues

- **An exam that has started is still Do This Next** (Priya d101: opened at 10:00, exam at 9:00).
- **The card can show the wrong reason.** When the timeline slot puts a "dropped for being short of time" item first, the card says "this gives the fewest marks for the time, so it comes after the rest" (Marcus d27).
- **Stale picks.** "Already done" picks were mostly the student not marking work done: PICK_ALREADY_DONE was 14 for Maya, 12 for Priya and 10 for Marcus. That is unavoidable, but a "Did you finish X?" check after a due date passes would cut it.

## 6. Fix strategy

These are in priority order. Each comes with its own regression check from the simulator.

### Fix 1: replace the absolute band with marks per hour today (RC1, plus prep sessions)

**Where:** `01-board.js` 562–584.

1. **Take Exam Prep sessions out of the band.** Exclude `t.prepFor`. They are dated, not due, and an hour of exam study is already represented by `xs`.
2. **Price everything by "marks lost by tomorrow if not done tonight" per hour:**
   - Overdue or due-today work: `stake` (as now) ÷ `R`.
   - Exam study for an exam **tomorrow** (or in 2 days when `th` tomorrow is small): `W × gap × g ÷ needH`.
     - `gap` = 1 − readiness.
     - `g` ≈ 0.5: the part of the exam score that study can still move tonight.
   - Due-tomorrow work whose `R` exceeds the time it can get tomorrow: `W × (R − capTomorrow) / R × latePenalty`.
3. **Let these rivals into the band.** Any such rival whose rate beats a band item's rate joins the band with its `capToday` (see Fix 4), and `keepMost` chooses over the combined set.
4. **Keep the rest as it is.** The band still beats routine work, and late penalties still matter. A 0.1%-a-day workbook just no longer beats a 20% test tomorrow.
5. **Use the same stake numbers in the card's reason.** For example: "Your Chem test tomorrow is worth 10%; the late notes cost under 0.1% a day."

**Check:** a new flag, EXAM_LOSES_TO_SMALL, should be 0, and Jake and Sofia's exam study coverage should be > 0.

### Fix 2: size-aware learned estimates, and partial logs taken as a lower bound (RC2)

**Where:** `localEstimate`, `learned`, and `leftInfo`.

- **Normalise history by size.**
  - `size(t) = clamp(sqrt(w / typeDefault.w), 0.6, 2.5)`, where `w` is the true or estimated weight.
  - Learn the median of `h / size`, then estimate `median × size(t)`.
  - Do the same for points-weighted items (`PTS_W`).
- **Only learn from complete logs.** Count a finished task as a sample only if its logged minutes plausibly cover the work: the Focus time ended on or near the day it was marked done, and it is at least 50% of the pre-task estimate. Otherwise, use it at most as a lower bound.
- **Cap the shrink.** For W ≥ 10 items with no typed hours, never let the learned estimate fall below 50% of the default-size estimate unless there are ≥ 3 same-course samples of similar size.

**Check:** research papers stay at ≥ 60% of their true hours (`tests/dtn-sim/estimates.js`: "app < half" should fall from about 170 per student to under 30).

### Fix 3: weights as an expected share of the term (RC3)

**Where:** `90-grades.js`.

- **Planning weight per category = `share / expectedCount`.** Keep the current split for the grade calculation.
- **How `expectedCount` is found:**
  - The user's own count, if given. Add an optional "how many" field to each category; syllabus import already sees it.
  - Otherwise a cadence projection. Items in a series (`seriesKey`) are projected to the end of the term, e.g. "Workbook wk3 → 14 total".
  - Otherwise a floor by type: Exam ≥ 3, Quiz ≥ 8, Assignment ≥ 8, Lab ≥ 6.
- **Show the result as an estimate.** For example "~10% (estimated)". Never show "% of your grade" from an equal split over fewer than the expected items.

**Check:** shown weight / true weight between 0.5 and 2 for every Jake item.

### Fix 4: eve-of-exam cap only for prepared students (RC5)

**Where:** `01-board.js` 632–636.

- **`LIGHT_EVE` applies only when readiness ≥ 0.6**, or the study logged ≥ 60% of need.
- **Otherwise allow up to `min(R, 2.5h, th)`,** with a message such as "You're behind for this, so tonight counts: about 2h, then sleep."
- **Rank the exam-eve entry through Fix 1,** so its time is actually allocated and not left to whatever remains.

### Fix 5: learn when this student studies (RC4)

- **Infer the end of the study day from behaviour:**
  - The 80th percentile of Focus-session end times and app-open times over the last 21 days, if most opens are after 21:00.
  - Clamped to 01:30.
  - Shown once, with a confirmation: "You often study until midnight. Plan with that?"
- **Remove the one-item squeeze.** When `th < 1h` and there is an exam tomorrow, `maxN` should allow the exam entry plus one band item rather than one item.

### Fix 6: let late work outlive the course end (RC6)

**Where:** `99-class-sessions.js` 116–128.

A past-due item of an ended course stays planned while any of these hold:

- It is still accepted: late `penalty` with less than 100% lost, `free`, or `lateUntil` in the future.
- It was due on or after `classDates.until` (a finals-week deliverable) and is less than 7 days past due.
- Today is within 14 days of `until` (finals period), unless the item is late `none`.

The term-over card can still list the dropped ones.

**Check:** NO_DTN = 0 whenever the truth has open, gradeable work.

### Fix 7: take-home exams count logged time (RC7)

**Where:** `remainingOf`.

When `remoteOf(t) === "yes"` (online, take-home or open-book done as an assignment), use `leftInfo(t).h`, which subtracts focus minutes and honours `pct`. Do the same in `capacityUntil`'s due-day handling. Exam Mode's "first lane" risk reads this R, so it gets fixed too.

### Fix 8: small fixes

- **Move on after an exam starts.** Drop `xs` and exam cards once `now > exam start`, plus a margin (`exam.time` + 15 minutes).
- **Fix the card's reason.** When the timeline override promotes an item with `drop: true`, take the next non-drop item. If none, show a neutral reason, not the "comes after the rest" text.
- **Ask about stale picks.** When the pick was already Do This Next yesterday and has passed its due time, ask "Did you finish X?" before showing it again.

### Turning the simulator into a regression test

- `DTN_STUDENTS=jake,sofia DTN_DAYS=60 node tests/dtn-sim.e2e.js` runs in about 3–4 minutes.
- `review.js` should exit non-zero when any of the following fires:
  - EXAM_LOSES_TO_SMALL, NO_DTN or TODAY_STARVED.
  - Exam coverage below 50% of need for an exam the student opened the app before.
  - A shown weight more than 2× its true weight.
- After each fix, rerun all five students. The targets:
  - Jake's and Sofia's mean exam study rises from about 0.45 toward 0.8+.
  - Maya, Priya and Marcus stay at 96–100% on time.

## How to rerun

```
DTN_OUT=/tmp/dtn node tests/dtn-sim.e2e.js                 # all five students, ~15 min with DTN_PAR=5
node tests/dtn-sim/review.js /tmp/dtn                      # outcomes + flags (--list for details)
node tests/dtn-sim/view.js /tmp/dtn sofia 95 103           # read any day in full
node tests/dtn-sim/compact.js /tmp/dtn jake 24,38,65         # truth first, then the app's pick (for judging)
node tests/dtn-sim/estimates.js /tmp/dtn                     # app's time-left vs the truth
node tests/dtn-sim/experiments.js                           # one-course repros of each root cause
```
