# Do This Next: a semester-long review with 10 simulated students

Run on 2026-12-12 against the code on `claude/relaxed-thompson-ejcbqr` (bundle in sync with `src/js`). Sections 1–6 describe the app as it was before any change; the harness, personas and review scripts are in `tests/dtn-sim*`. **Section 7 covers what was changed afterwards, five more students, and the results on the final code.** **Section 9 takes judge agreement from 97% to 98%, and checks it on five held-out students and on real assignment times.**

## Bottom line

- **Section 9: the judge now agrees with Do This Next at 935 of 953 opens (98.1%)**, up from 921 (96.6%) with the same corrected judge, with grades held (79.91 → 79.95) and nothing lost on five held-out students (510/519 before and after). With item times as unpredictable as real students report, agreement is 94.4% (93.0% before): the rest is what no first estimate can know.
- **After the fixes (section 7), on ten students, no one does worse except Tomás, by half a point.** The struggling students gain the most: Jake +4.1, Sofia +2.2, Ben +1.7, Marcus +1.6. Exam averages rise for six of ten. The judge agrees with Do This Next at 909 of 952 opens (95.5%), up from 899 of 951 (94.5%). The bullets below describe the app before the fixes.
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

## 7. After the fixes

### What changed in the simulation

- **Five more students** (`tests/dtn-sim/personas2.js`), chosen to stress what the first five didn't:

  | Student | Who |
  |---|---|
  | **Devon Price** | Nursing junior. Two 12-hour clinical days, care plans due the morning after, exams with a 78% pass mark. |
  | **Lena Fischer** | Engineering sophomore. A 5-hour problem set every Friday, two-week coding projects of 12–18h, evening midterms. |
  | **Tomás Reyes** | Full-time supervisor and parent, two online courses. About an hour a night, a long Saturday morning. |
  | **Aisha Khan** | High-school senior with two dual-credit evening classes and daily track. Most work is due first period. |
  | **Ben Carter** | History senior with an honours thesis (45%) and ADHD. Works in 30–60 minute bursts and often goes his own way. |

- **A judge for every open** (`tests/dtn-sim/judge.js`), not just hand-picked checkpoints. It knows the truth: real hours left, real weights, late rules and the student's real free time for the next week. It builds the ideal plan by scheduling earliest deadline first and letting go of the work that saves the fewest marks per hour until the rest fits. It then marks each pick OK, DROPPED, NOT-URGENT or NONE. I read the mismatches with `view.js` to decide who was right; several were the judge's mistakes and were fixed in the judge.
- **Comparable runs.** Grading noise is tied to each item, not to a shared random stream. A change in what the app suggests no longer reshuffles the luck on every later item, so two runs can be compared item by item.
- **Students answer the app's questions.** They answer "How long did it take?" and the new "How much is left?" chip (or dismiss them), from the true progress.

### What changed in the app

Do This Next and the plan (`src/js/01-board.js`):

- **No absolute due-now band** (RC1; `0b2c2c3`, `8817c20`, `9e1c4c7`, `5b41510`, `e485e83`, `61ed13a`, `3f22867`, `25667ad`):
  - Work due now or overdue competes for tonight, on one scale (marks lost by waiting), with:
    - study for an exam tomorrow you aren't ready for;
    - study for a test a few days away that would be squeezed out;
    - work due tomorrow that can't be done before it's due;
    - big graded work that is already short of time.
  - A grouped knapsack picks what tonight holds. Each kept item gets the share of tonight it was weighed for, and what tonight finishes goes first.
  - Only exams worth 5% or more take the evening.
  - School-day mornings aren't counted as free.
  - A take-home exam due before another exam comes first when it needs most of the time.
- **Final round** (this commit set):
  - Work due tomorrow morning on a school day (before 15:00) is due now, because tonight is its last evening.
  - An exam's study is valued on a curve of diminishing returns: the last hours of study that's mostly done add less than the first, and never more than their even share.
  - Work put off for a test a few days away loses a late day for each day until the test is past, not one.
  - Big work short of time competes for tonight up to two weeks out, not one.
- **Eve-of-exam cap** only for students who are ready (RC5).
- **Work outlives the course end** while late work is still accepted (RC6).
- **Take-home exams count logged time** (RC7).

Estimates (`6333f82`, `6773112`, `b1902db`, `9b0becd`; see `TIME-ESTIMATE-STUDY.md`):

- Estimates start from the kind of work and learn each student's pace, size-aware (RC2).
- One kind of work can't set the pace for all.
- Portfolios are sized as one item.

Weights (`cf6fd38`, `5b41510`, and this commit set):

- A category that is a series is split over the items it should have by the end of term (RC3).
- A lone piece of work in a big category (20%+), due before 60% of the term, counts as one of two and is shown as an estimate. Jake's Gatsby essay (truly 12.5%) was shown as "50% of your grade" and took the evenings before two tests. A midterm, a final, or work due late in the term keeps the whole category.
- Weights from the school site are exact and never shown with "~".

Time left (`f6eafde`, `b1c1ca2`):

- "How much is left?" is asked on big work (1.5h+ left) due by tomorrow or overdue, however little time was tracked. It is asked at most once a day, and again a day later if the answer has gone stale.
- An answer leans on the estimate when only part of the time was tracked.

Exam Prep (`489092a`):

- A plan aims for the study the exam needs, not only what its topic caps allow.
- It says so when the free time before the exam can't hold it.

Not done:

- **Fix 5** (learn when each student studies) was dropped. A student who opens the app at 22:00 with the day ending at 23:00 gets under an hour planned, and that is correct.

### Results: original code vs final code

Both runs use the same harness, students and luck. "Original" is the app before any change (`f417787`), run with this harness.

| Student | Judge agrees | On time | Exam study (share of need) | Exam average | Coursework marks lost* | Mean course grade |
|---|---|---|---|---|---|---|
| Jake | 42/63 → **48/63** | 65% → 67% | 0.47 → 0.51 | 60.3 → **63.3** | 107.8 → **96.6** | 53.9 → **58.0** |
| Sofia | 41/54 → 42/54 | 55% → 56% | 0.48 → 0.47 | 48.1 → 49.6 | 89.3 → 85.2 | 43.7 → **45.9** |
| Marcus | 78/80 → 81/81 | 96% → 99% | 1.20 → 1.20 | 79.4 → 79.4 | 35.0 → 30.4 | 83.2 → **84.8** |
| Ben | 98/104 → 100/104 | 79% → 77% | 0.67 → 0.69 | 68.0 → 70.4 | 61.9 → 57.6 | 74.0 → **75.7** |
| Maya | 111/113 → 112/114 | 100% → 100% | 1.06 → 1.09 | 80.0 → 81.6 | 14.6 → 14.6 | 85.6 → 86.4 |
| Devon | 109/113 → 110/113 | 93% → 95% | 1.10 → 1.11 | 83.0 → 83.8 | 18.6 → 18.1 | 84.9 → 85.5 |
| Aisha | 80/84 → 78/84 | 92% → 86% | 0.81 → 0.80 | 79.7 → 81.6 | 18.0 → 22.3 | 85.3 → 85.4 |
| Lena | 139/139 → 138/138 | 100% → 100% | 1.15 → 1.16 | 87.5 → 87.5 | 15.2 → 15.2 | 89.7 → 89.7 |
| Priya | 116/116 → 115/116 | 100% → 100% | 1.20 → 1.20 | 88.3 → 88.3 | 20.3 → 20.3 | 91.9 → 91.9 |
| Tomás | 85/85 → 85/85 | 100% → 93% | 1.10 → 1.09 | 82.2 → 82.2 | 13.4 → 14.4 | 87.2 → 86.7 |
| **All** | **899/951 (94.5%) → 909/952 (95.5%)** | | | | | |

\* Weight × marks lost on everything that isn't an exam, summed over all courses (late, partial and missed work).

- **No student does worse on the final code except Tomás, by half a point.** The students who struggle gain the most: Jake +4.1, Sofia +2.2, Ben +1.7, Marcus +1.6.
- **The same run varies by up to about one grade point.** Ben scored 74.7 and 75.7 on two runs of identical code, because of timing in the browser. Differences under a point are within noise.

Item by item, against the original:

- **Exams.** The exam average rises for six students: Jake +3.0, Ben +2.4, Aisha +1.9, Maya +1.6, Sofia +1.5, Devon +0.8. It stays the same for the rest. Study for a test now competes for tonight, instead of losing to whatever small item is due.
- **Coursework:**
  - Jake loses 11 fewer points.
  - Marcus's 20% Research Essay is now on time (it was 2 days late).
  - Ben's Photo Assignment 8 is 1 day late, not on time. The intermediate code had it 4 days late, losing to midterm study; the final round fixed most of that.
- **Aisha trades small homework for exams and her project.** About a dozen 0.58% Calc homeworks (due 8:00 AM) are now late or missed, so her on-time share falls from 92% to 86%. Her 30% Civic Action Project is on time and her exams rise, so her grade holds (85.3 → 85.4). With 1.75 hours a night, a perfect student would make the same trade.
- **Tomás (−0.5) is the cost of an honest estimate.** His 25% Final Project truly takes 12 hours. The original app said 7, the final app says 11. With the honest number the project comes first, and two small homeworks (1.5% and 0.75%) slip 2–4 days. With the low number everything happened to fit, but only because the estimate was wrong.

### What the judge still disagrees with, and why I let it stand

- **Jake (15 mismatches).** Most are a big essay or research-paper stage against the eve of a 10–17% test. Jake's work far exceeds his free time, so either choice loses something. The judge values study a little lower (0.45 vs the app's 0.6 of the exam's weight for full study) and work a little higher. The rest are small Precalc homeworks that the judge would let go to make room.
- **Aisha (6).** These are the Calc homeworks above, on evenings that went to a test or the 30% project.
- **Two limits on what these numbers prove:**
  - **The study curve is mine on both sides.** The simulation scores exams with diminishing returns: the score rises with the share of needed study done, to the power 0.6. The app now values study on the same shape. Diminishing returns to study time is well supported, but the exact curve is an assumption. The sim can't independently confirm it; it only shows the app is consistent with it.
  - **"Short of time" counts exam study at full size.** For an overloaded student, planned study for later exams is counted as must-do load before a project's due date, so the project's shortfall is overstated (Tomás's "10h short" project finished on time). That pushes big work ahead of small work a little too eagerly.

### Tests

- New: `exam-squeeze.e2e.js` (21 checks), `left-due.e2e.js` (14), `sim-fixes.e2e.js` (13), `board-fixes.e2e.js` (17). `cat-series.e2e.js` gained the lone-item checks.
- Passing after the final change:
  - plan-smart, plan-fixes, plan-split, plan-move, exam-mode, exam-forecast, autopilot;
  - grades-stakes, grades-math, grades-final, fix-grade, lms-accuracy;
  - crunch and breakdown unit tests.
- Failing before any of these changes, and not caused by them:
  - examprep ("AI controls appear when AI is set up") and mock-exam ("marked: 70%"), on the original code too;
  - exam-spine (`.qc-fb.ok` timeout) and sheet-keep-prep (`#tbText` timeout);
  - gradebreakdown and grade-goals: a 401 console error from a network request in this sandbox.

## 8. Readiness: how practice results move an exam's study

### How it worked

For an exam without an Exam Prep plan, the study still to plan was the exam's study estimate × (1 − readiness). Readiness came from:
- flashcards linked to the exam (or found for it);
- practice quizzes from the last 30 days;
- the AI's read, when it is on;
- how ready the student says they feel.

It was blended with the self-rating by the amount of evidence, but with no self-rating the measured figure counted in full however little there was.

| Evidence (25% midterm, 9h of study) | Study left before | Study left now |
|---|---|---|
| Nothing | 9h | 9h |
| One 10-question quiz at 9/10 | 1h | 5h |
| One 5-question quiz at 5/5 | **none** | 6h |
| The same quiz retaken until 10/10 (first try 5/10) | 2h | 7.75h |
| Feels 80% ready, nothing measured | 1.75h | 5.75h |
| 40 flashcards known well + three quizzes at 85% | 1.5h | 3h |
| Cards barely known + a quiz at 3/10 | 6.25h | 8.75h |
| Quiz at 9/10, then 2h of study logged | 1h | 3h |

Five problems:

1. **Thin evidence moved it all the way.** One short quiz could remove all the study.
2. **A retake counted as new evidence.** A retaken quiz mostly shows the student remembers those questions.
3. **Self-ratings counted at face value.** Students tend to rate themselves above what their marks show (Dunlosky & Rawson 2012).
4. **Readiness was measured against zero.** The study estimate is for a typical student who has been to class, so it already assumes some knowledge. A practice quiz taken cold scores well above zero, and all of that score was taken off the study.
5. **Readiness and study logged didn't add up.** The plan took the larger of the two, so study done after a quiz was ignored until it outgrew what the quiz showed.

### What changed (`src/js/01-helpers.js` `readyForPlan`, `src/js/01-board.js` `examLead`/`examStudyTasks`)

- **Readiness counts against a typical start (30%).** At that level the study is unchanged. Above it, study comes off in proportion, all of it at 100%. Clearly below it, up to 20% more is planned.
- **Logged study and evidence combine.** Each hour logged counts as an hour done. A quiz, flashcards or a self-rating is a reading of what was known when it was taken: it pulls what the logged study predicts toward what it shows, as far as it can be trusted. Study logged after it comes off on top. A self-rating with no date is taken as read now.
- **Evidence counts by how much there is.**
  - Quiz questions count individually, first tries only. Flashcards count at half the cards studied, because they test recall rather than the exam's problems.
  - The weight is n / (n + 10), never above 0.9, because a quiz never covers a whole exam.
  - How ready the student feels weighs 0.5. It often reflects study the app never saw, but students tend to rate themselves above what their marks show.
- **A retaken quiz counts once, by its first try.** Quiz results now carry their quiz's id, and a deck's quiz from its cards is known by deck and day.
- **The plan says why study remains.** When readiness is high but the evidence is thin, the plan explains why the study is still there: "…put you at 100% ready, but that's from a little practice so far, so some of the study stays planned…".
- **The eve-of-exam cap and the study's start date use the same hedged figure.**
- **Shown readiness is unchanged.**
- **Teach It Back isn't involved.** It is stored per topic and only exists for exams with an Exam Prep plan, which have their own readiness.

### How it was tested

The simulation gives each test a hidden **prior knowledge** and gives each student habits for showing how ready they are:

- **Prior knowledge:** some tests the student mostly knows from class, some they don't. It varies around the typical level the estimate already assumes, so the estimate is right on average.
- **Habits:**
  - **Self-ratings:** each student has their own overconfidence and noise. Jake is +20 points, Ben and Sofia +15, Priya and Devon −5.
  - **Practice quizzes:** each question is right with a chance that rises with what they know; some students retake a quiz and do better from memory.
  - **Flashcards:** a deck linked to the test, with boxes that follow what they know.

The app can only see that evidence.

The truth for each test is the study the student still needs to reach full marks on what the test covers: what a typical student needs, less what they already knew and what they have studied (logged or not). "Study-left error" compares the app's figure with that truth on each of the 10 days before each test, in hours. Ten students, one semester each, two batches of five (seeded, so each version sees the same students and the same chances).

**All ten students:**

| Version | Study-left error | of it, too much | too little | Exam average | Coursework lost | Mean course grade | Judge agrees |
|---|---|---|---|---|---|---|---|
| Original app | 2.08h | 0.57h | 1.51h | 77.9 | 396 | 79.03 | 903/955 |
| After the DTN fixes (old readiness) | **1.78h** | 0.44h | 1.34h | 77.9 | 358 | **80.04** | 909/955 |
| Typical start, hedged (weights n/(n+10), feel 0.5) | 1.91h | 1.24h | 0.67h | 78.3 | 372 | 79.88 | 911/956 |
| … with self-ratings at 0.8 | 1.86h | 1.15h | 0.71h | 78.3 | 370 | 79.91 | 910/953 |
| **Final**: + logged study and evidence combined, 100% = done, topic proposals | 1.82h | 1.20h | **0.62h** | **78.4** | 373 | 79.86 | 911/953 |
| Final with self-ratings at 0.8 | 1.81h | 1.12h | 0.68h | 78.4 | 373 | 79.84 | 912/953 |

Coursework lost is the grade weight lost on everything that isn't a test (late, partial or missing), summed over the ten students.

**With self-ratings twice as noisy** (`DTN_FEEL_SD=2`, nearer the weak link between how ready students feel and their marks that studies report):

| Version | Study-left error | too much | too little | Mean course grade | Judge agrees |
|---|---|---|---|---|---|
| Old readiness | 1.93h (+0.15) | 0.52h | 1.41h | 79.90 | 905/954 |
| Final (before the 100% and topic changes) | 1.98h (+0.16) | 1.29h | 0.69h | 79.75 | 906/951 |
| … with self-ratings at 0.8 | 2.03h (+0.22) | 1.25h | 0.78h | 79.93 | 910/953 |

**Per student, old readiness → final:**

| Student | Evidence they give | Study-left error | Exam average | Course grade |
|---|---|---|---|---|
| Maya | feel, quizzes, cards | 2.85 → 1.42h | 82.5 → 82.9 | 86.1 → 87.1 |
| Devon | feel, quizzes, cards | 3.82 → 2.98h | 82.9 → 83.6 | 85.1 → 85.3 |
| Lena | feel, quizzes | 1.61 → 1.05h | 87.5 → 87.6 | 89.6 → 89.7 |
| Priya | feel, quizzes | 0.82 → 0.37h | 88.3 → 88.3 | 91.9 → 91.9 |
| Jake | feel (+20 overconfident), short quizzes he retakes | 1.53 → 1.07h | 67.7 → 68.4 | 62.5 → 62.5 |
| Tomás | feel | 2.12 → 2.52h | 81.5 → 82.6 | 86.5 → 86.8 |
| Sofia | feel (+15), cards | 1.36 → 1.62h | 55.4 → 55.4 | 49.1 → 49.1 |
| Aisha | feel, quizzes, cards | 1.17 → 1.87h | 83.3 → 83.4 | 87.6 → 86.5 |
| Ben | feel (+15), short quizzes he retakes | 2.35 → 4.24h | 71.0 → 72.4 | 77.2 → 74.9 |
| Marcus | feel | 2.54 → 4.94h | 79.4 → 79.4 | 84.8 → 84.8 |

What this shows:

- **The original rule under-planned, and the change halves that.** Too little study planned fell from 1.34h to 0.62h per check, and every student's exam average is the same or higher (78.0 → 78.4 on average). The students it helps most give real evidence: Maya's error halved, Devon's under-planning fell by more than a quarter.
- **It over-plans more,** 0.44h → 1.20h. Overall the error is about the same (1.78h → 1.82h), and the mean grade is 0.2 lower (80.04 → 79.86); the judge agrees with 911 picks instead of 909. Two causes:
  - **Study the app never sees.** Marcus and Tomás study a lot without logging it, and only their self-rating shows it. The old rule took the rating at face value, which happened to be right for them. Trusting self-ratings more (0.8) narrows this a little but does worst when ratings are noisy, so 0.5 stays.
  - **The starting estimate.** For strong students (Aisha, Ben), the exam's study estimate is above what they need. The old rule hid that by reading a 57% quiz as 57% of the study done. Getting this right means learning each student's exam study from their past exams, which is a separate change.
- **The grade dips are mostly not the plan.** Ben's (77.2 → 74.9) is a photo assignment and a reading response handed in late. The app ranked them the same way in both versions (the photo assignment above exam study, the reading response just below it the day before it was due); in this run Ben didn't get to them. Aisha's (87.6 → 86.5) is real: a few homework sets a day or two later while her exam study is over-planned. Jake's dip in an earlier run was a topic proposal estimated as a whole research paper (fixed below); in the final run his grade is unchanged and the judge agrees with 47 of his 63 picks instead of 42.
- **Thin evidence no longer decides everything.** One short quiz, a retake, or a self-rating alone used to clear the study. The simulation gives few such cases, so this protection mostly doesn't show in the averages. It shows in the cases above, and Jake (short quizzes he retakes) has the clearest drop in error (1.53h → 1.07h).

A first version (no typical start: evidence shrunk toward zero readiness, self-rating weight 0.25) made things worse: 1.44h → 1.93h on an earlier version of this simulation. It double-counted what a typical student already knows, which is what led to the typical start.

Also fixed along the way: "Research Paper: Topic Proposal" was estimated as a research paper (15.5h for a 1.5h task). Topic proposals and thesis statements now have their own kind (2.5h at 10% of the grade).


## 9. From 97% to 98%

Run on 2026-12-12. The goal was 98% judge agreement on the ten students (934 of 953 opens). The plan, in order:

1. Fix the judge only where it was demonstrably wrong, and count those changes separately from changes to the app.
2. Exam feasibility across exams and Exam Prep.
3. Tomorrow's small work before far-off exam study.
4. Overload triage by marks per remaining hour (conservative, nothing hidden).
5. Small overdue catch-up.
6. Check on students the changes were never tuned on, hand-read the changed picks, and hold grades, on-time rates and tests.

### Result

| Ten students | Before (`d79a707`) | After |
|---|---|---|
| Judge agreement, original judge | 913/953 (95.8%) | 925/953 (97.1%) |
| Judge agreement, corrected judge | 921/953 (96.6%) | **935/953 (98.1%)** |
| Mean course grade | 79.91 | 79.95 |
| Coursework marks lost* | 371.4 | 368.6 |
| Exam average | 78.41 | 78.32 |

\* as in section 7.

| Student | Judge agrees | On time | Mean grade |
|---|---|---|---|
| Jake | 50 → 56 of 63 | 68% → 68% | 62.5 → 62.6 |
| Sofia | 44 → 50 of 54 | 56% → 56% | 49.1 → 49.7 |
| Ben | 98 → 100 of 104 | 77% → 77% | 74.9 → 75.2 |
| Aisha | 82 → 82 of 84 | 88% → 88% | 86.9 → 86.5 |
| Devon | 112 → 112 of 113 | 93% → 93% | 85.4 → 85.3 |
| The other five | all agree, before and after | unchanged | unchanged |

The gains are where the misses were: Jake, Sofia and Ben. Aisha's and Devon's small dips come from the run taking a different path, not from different picks. Their picks are identical over the days in question, and the differences are within the run-to-run noise of about one grade point (section 7).

### Judge corrections (no change to the app)

Each was found by reading a mismatch in full and finding the judge, not the app, at fault. Together they move the old code from 913 to 921.

- **Only work in the app counts.** The judge required work the student never added to the app. Do This Next can't pick what it can't see. (`ALLWORK=1` restores the old rule.)
- **Study pays less as it nears done.** The judge valued every study hour the same. The simulation scores exams on a curve of diminishing returns, so the judge now values study on that curve and removes it in quarter hours. (`LINEAR=1` restores the old rule.)
- **An Exam Prep session matches its exam.** A pick of "Bio Exam 2: flashcards" now counts as studying for Bio Exam 2.
- **Doing a kept item first is fine when everything still fits.** If the app's pick is in the judge's plan for today, and doing it first still meets every deadline, it is OK. (`NOFIRST=1` turns this off; it accounts for 2 of the 8.)

### What changed in the app

- **No study suggestion once a timed exam has started** (`97-exammode.js`). Priya was told to study for an exam she was sitting.
- **Exam Mode keeps the order Today's Plan chose for tonight**, unless the exam is very soon (`97-exammode.js`).
- **An online quiz due tomorrow competes for tonight like other work** (`01-board.js`). A quiz taken in class stays a fixed event.
- **An evening worker has no time before a deadline before 3 PM on a school day** (`01-board.js`). The app learns when a student works, so "due at 1 PM tomorrow" means tonight.
- **Work kept for tonight goes in order of marks per hour** when neither deadline (nor next late day) is in the next few hours (`01-board.js`). Jake's 0.8% reading notes no longer go ahead of a workbook worth twice as much that loses 20% a day.
- **Behind-on-deadlines triage** (`01-board.js`, `92-accuracy.js`; below).
- **"Short enough to finish tonight" only when the work left fits**, not when tonight's slice of it is 15 minutes (`01-next-up.js`). Jake was steered to a 1.4-hour overdue note ahead of a workbook due today.

**Behind-on-deadlines triage.** It switches on when the student's own history shows they are behind:
- either the median finish across 10+ items is after the due date;
- or 75% or more of 6+ items were finished on the due day or later.

The week is then weighed against half the planned hours. Work that saves the fewest marks for its hours is planned last, with the reason shown ("fewest marks for the time"), until the rest fits. Nothing is hidden. Late work still needs its hours. A student who is usually on time keeps the usual order (test C in `tests/dtn-98.e2e.js`).

**Two side effects found on the held-out students and fixed:**
- **Dana's quiz.** The first version let any work marked "short of time" stop holding back exam study. On Dana, a 3% no-late quiz then lost its hour to final-exam study and was missed (grade −1.6). Now only work let go by the triage itself stops holding study back (`7725a78`).
- **The finish-tonight bonus.** It went to whatever had a short slice tonight, including a 9.5-hour essay. Fixed in `873fb0f`.

### Students the changes were never tuned on

Five new students in `tests/dtn-sim/personas3.js`, written by a separate agent that never saw the fixes:
- **Odette:** part-time MPH student with a full-time job.
- **Kenji:** pre-med with exams back to back.
- **Wren:** humanities student who says she has 4 hours a day but has about 2.
- **Mateo:** very fast, and rarely logs anything.
- **Dana:** community college, night shifts, many tiny online items.

| Held-out five | Before | After |
|---|---|---|
| Judge agreement | 510/519 (98.3%) | 510/519 (98.3%) |
| Mean grade, on-time rate | unchanged for all five | |

No gain and no loss. None of these students has the patterns the round targeted: no one is chronically late, and no evening worker has midday deadlines. The value of this check is that the changes cost them nothing. Before the Dana fix it showed 506/520, which is how that side effect was found.

Wren's 6 misses are the same before and after. She says she has 4 hours a day but has about 2. The app learns capacity only within ±20% of what the student sets, so it keeps believing a 20% paper and a 1.4% reading both fit, and does the reading first because it is due first.

### With real assignment times

The personas' hours are my estimate of what a typical student needs. Real students on the same assignment differ a lot. Across the 13 published assignments in `tests/est-study/real.js` that report a spread, half of students land within ×1.44 of the typical time and 90% within ×2.44 (log-normal σ = 0.54, the median over those items; `node tests/dtn-sim/realtimes.js`).

`DTN_REAL=1` draws each item's true hours from that spread around its typical hours. The student still types estimates from the typical hours, so neither the student nor the app sees the surprise coming. This is a harder test than real life: part of the real spread is between students (a fast student is fast on everything), and the app learns that from the student's own times.

| Real-time spread | Before | After |
|---|---|---|
| Ten students: judge agreement | 889/956 (93.0%) | 902/956 (94.4%) |
| Ten students: original judge | 876 | 889 |
| Ten students: mean grade | 74.38 | 74.53 |
| Ten students: coursework lost | 518.8 | 514.5 |
| Held-out five: judge agreement | 507/523 (96.9%) | 507/523 (96.9%) |
| Held-out five: mean grade | 85.98 | 85.96 |

- **Agreement falls about 4 points for both versions.** The judge knows each item's true time in hindsight; the app and the student only know the typical size. A 2-hour lab report that takes this student 5 hours is a miss the app couldn't avoid. This is the share of mistakes no first estimate can prevent; the app's answer is to learn from the student's logged times.
- **The changes keep their gain** (+13 picks). Sofia gains most: 38 → 43 of 54 agreed picks, grade 47.3 → 48.0.

### Hand check

I read every pick that changed between the old code and an intermediate version on the same states (38 opens, by replaying saved snapshots with `tests/dtn-sim/replay.js`):
- **11 were misses that are now right.**
- **1 new close-call miss:** Jake on day 48. The app thinks his essay has 9.5 hours left when 3.5 remain, so the choice rests on a wrong estimate.
- **The other 26 are equally good, or better in ways the judge doesn't score.** One example: Priya is no longer told to study for an exam she is sitting.

### What the judge still disagrees with

On the final run, 18 opens (Ben 4, Jake 7, Sofia 4, Aisha 2, Devon 1). Nearly all are information the app doesn't have:
- **Ben (4): an estimate he typed too low.** His Aplia sets are typed as 30 minutes and really take 1.5 hours. He logs too little time for the app to learn it.
- **Aisha (2): study done but not logged.** She already did the study for her psych exam without logging it, so the app still offers it.
- **Sofia (2 of 4): the first two days of term.** The judge lets go of a homework the app has no history to drop yet.
- **Jake (7): a big essay against tests 1–3 days away.** Jake has far more work than time, so either choice loses something. His day-51 miss was the finish-tonight bonus (fixed). Day 48 rests on the 9.5-versus-3.5-hour estimate gap.
- **Devon (1): the night before a final.** The app suggests 30 minutes of light review plus sleep; the judge has no notion of rest.

### Tests

`tests/dtn-98.e2e.js` (18 checks) covers the round's changes:
- **A.** No study offered once the exam has started.
- **B.** An evening worker's online quiz due at noon tomorrow is done tonight; a morning worker's waits.
- **C.** Behind-on-deadlines triage, and a student who's on time keeps the usual order.
- **D.** Marks-per-hour order for kept work, and a late day at 9 PM tonight still goes first.
- **E.** Exam Mode keeps tonight's kept order.

Passing on the final code, run one at a time after the simulations: dtn-98, exam-mode (75), exam-squeeze, plan-smart, plan-fixes, plan-split,
plan-move, sim-fixes, board-fixes, learning-science, readiness-cut, left-due, estimates, accuracy, exam-forecast,
exam-readiness-real, cat-series, groupkinds, learn and autopilot: 20 suites, 1,039 checks.


## How to rerun

```
DTN_OUT=/tmp/dtn node tests/dtn-sim.e2e.js                 # all five students, ~15 min with DTN_PAR=5
node tests/dtn-sim/review.js /tmp/dtn                      # outcomes + flags (--list for details)
node tests/dtn-sim/view.js /tmp/dtn sofia 95 103           # read any day in full
node tests/dtn-sim/compact.js /tmp/dtn jake 24,38,65         # truth first, then the app's pick (for judging)
node tests/dtn-sim/estimates.js /tmp/dtn                     # app's time-left vs the truth
node tests/dtn-sim/experiments.js                           # one-course repros of each root cause
DTN_STUDENTS=aisha,ben node tests/dtn-sim.e2e.js             # any subset; round-2 students are in personas2.js
node tests/dtn-sim/judge.js /tmp/dtn --show                  # the ideal pick at every open, and each mismatch
for t in exam-squeeze left-due sim-fixes board-fixes cat-series; do node tests/$t.e2e.js; done
```

The readiness evidence is on by default: `DTN_READY=0` turns it off, and `DTN_FEEL_SD=2` makes self-ratings twice as noisy. `node tests/readiness-cut.e2e.js` checks the hours in the table at the top of section 8.

Section 9:

```
DTN_HELDOUT=1 DTN_OUT=/tmp/dtnh node tests/dtn-sim.e2e.js            # the five held-out students (personas3.js)
DTN_REAL=1 DTN_OUT=/tmp/dtnr node tests/dtn-sim.e2e.js               # item times drawn with the spread real students report
node tests/dtn-sim/realtimes.js                                      # that spread, item by item
DTN_SNAP=/tmp/snap DTN_OUT=/tmp/dtn node tests/dtn-sim.e2e.js        # save each open's app state...
node tests/dtn-sim/replay.js /tmp/dtn /tmp/snap /tmp/rep jake:48     # ...and replay it on the current code (any student[:day])
NOFIRST=1 LINEAR=1 ALLWORK=1 node tests/dtn-sim/judge.js /tmp/dtn    # the judge without the section 9 corrections
node tests/dtn-98.e2e.js
```

Run the simulation alone, with `DTN_PAR=4` or fewer: next to other browser tests it runs out of memory ("Target crashed" or reload timeouts) and the results are not valid.
