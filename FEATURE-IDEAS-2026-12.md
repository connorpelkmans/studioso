# Feature ideas: school rules that cost grades (not started)

Written 20 December 2026. These are ideas only: nothing here is built or scheduled. They came from a review of the README, the feature plans, `STUDENT-SIM-TERM-REPORT.md` and the code. They are the gaps that matter most for the core job in `POSITIONING.md`: helping students in high-stakes courses, where grades decide what comes next.

Before building any of them, apply the ground rules in `FEATURE-PLAN-2026-11.md` and `OVERWHELM-PLAN.md`:
- no new tab;
- respect Essentials (`SBESS`);
- show nothing when there's nothing useful to say;
- Undo on anything that changes the plan.

Suggested order: 1 and 2 first, because they reuse data the app already has.

## 1. Attendance and absence limits

**Gap.**
- There's no way to record that the student missed a class. A "skipped" class in `src/js/99-class-sessions.js` means the class was cancelled, not that the student was absent.
- The syllabus reader ignores weight lines that start with "Attendance" (`src/js/01-syllabus.js:543`), so an "Attendance 10%" part of the grade isn't tracked.

**Who it hurts.** Nursing clinicals, required labs, and policies like "more than 3 absences drops you a letter grade".

**Idea.**
- A Missed button on a class (on the Lectures tab and on a class's row in the schedule).
- An allowed-absences number per course, read from the syllabus where it's stated and editable on the course page.
- A quiet Heads Up line when the limit is close, such as "2 of 3 absences used in BIO 210".
- After a missed class, an optional task: "Get notes from Lecture 8".
- Attendance or participation counted as a graded part of the course instead of being dropped.

## 2. Key school dates: add/drop, withdraw with a W, the pass/fail deadline

**Gap.**
- The syllabus reader removes "last day to withdraw", "add/drop" and "drop deadline" lines on purpose (`src/js/01-syllabus.js:133`).
- The AI syllabus prompt tells the AI to skip them too (`src/js/01-ai.js:2817`).

**Why it matters.** The app already has every other piece: Drop Course (`src/js/01-courses.js`), Pass/Fail courses (`src/js/90-grades.js`), the grade forecast and Fix This Grade. Together they could support the most important decision of a term.

**Idea.**
- Keep these dates, from the syllabus, the school's academic calendar or entered by hand, as school dates rather than tasks.
- Before a deadline, if a course's forecast is weak, show one line with the options: "Last day to withdraw is Nov 7. BIO 210 is forecast at 64%." The options are Fix This Grade, switch to Pass/Fail, or drop the course.
- Nothing shows for courses that are going fine.

## 3. Exam accommodations and testing-center booking

**Gap.** There's nothing for:
- extra exam time (1.5× or 2×);
- a separate room;
- booking a testing center ahead of each exam.

At many schools, missing the booking window means losing the accommodation for that exam.

**Idea.**
- A per-course (or all-course) accommodation setting.
- With it on, exam blocks on the calendar show the real, longer length, and Exam Prep counts it.
- Each exam gets a booking task, such as "Book the testing center", due a set number of days before (7 by default, editable).

## 4. A record of extensions

**Gap.** Extension emails can be drafted with AI (`src/js/97b-emails.js`), but there's nowhere to record that an extension was granted.

**Idea.**
- A granted extension on a task: the new due date, the original date kept, and who agreed and when.
- It must survive the next school-site or calendar-feed sync, which would otherwise put the old due date back.
- Late-penalty maths uses the extended date.

## Smaller, lower priority

- **Protecting sleep.** I found no bedtime setting and no warning when study sessions are planned late at night or across many hours in a row. The end of the study day may already cover some of this; check before designing anything.
- **Course policy summary.** One card on the course page for the late policy, the drop-lowest rule, the instructor's contact details and office hours. Most of this is already stored but spread out.

## Considered and not recommended

These are separate products, and adding them would work against the Overwhelm Plan:
- degree audits and next-term course planning;
- scholarship and college-application tracking;
- budgeting.
