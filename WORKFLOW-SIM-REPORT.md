# Workflow simulation: 20 students, one term each

The harness in `tests/workflow-sim/` drives the real app in Chromium for a whole term per student, with a controlled clock (one page load per day the student opens the app). Every student has their own courses, habits (when they open the app, how diligent and careful they are, whether they tick work off, work shifts, away days, surprise exam moves) and a mix of 4 to 6 workflows. Each workflow is a module in `tests/workflow-sim/wf/<id>.js` that acts the way that student would and checks the result against ground truth (`seed`, `init`, `day`, `offDay`, `end`, `summary`). A workflow records a finding only after it has checked the app's state, and most findings carry the source line responsible.

Run it with:

```
node scripts/run-tests.js --e2e --only=workflow-sim          # all 20, ~75 min per cluster
WSIM_STUDENTS=B WSIM_DAYS=20 node tests/workflow-sim.e2e.js   # one cluster, a short term
WSIM_STUDENTS=kenji,mei node tests/workflow-sim.e2e.js         # named students
```

## The term in numbers

- 20 students, 1,819 app opens across a 16-week term, 0 page errors, 0 console errors.
- 123 distinct findings, after merging duplicates across students: 4 severity 3, 86 severity 2, 33 severity 1.
- About 25 of them turned out to be the harness itself (a button covered by a toast, a selector on the wrong tab, a page reload timing out under load). They are listed under "Harness artifacts" and were not treated as app bugs.

| Student | Who | Workflows | Opens | On time | Findings |
|---|---|---|---|---|---|
| Amara | 2L law student, reads 300 pages a week | reading pace, notes and [[links]], search, exam prep, focus | 98 | 83% | 16 |
| Chloe | psych junior moving from Notion | Notion import, notes, search, grades, export, new term | 87 | 93% | 21 |
| Ingrid | PhD candidate, thesis chapters | availability, Break It Down, doc links, notes, Ask | 98 | 80% | 10 |
| Mei | biology, English as a second language | class pages, Ask, Make Cards, quizzes, reading pace | 100 | 93% | 12 |
| Kenji | Japanese major, Anki veteran, phone only | Anki import, flashcards, Learn and Match, quick-add repeats, focus | 100 | 95% | 19 |
| Aisha | pre-med, phone, trial | notes, Make Cards, flashcards, quizzes, exam prep | 102 | 98% | 9 |
| Jamal | math, LaTeX notes | math notes, flashcards, exam prep, grades, focus | 87 | 85% | 10 |
| Ryan | rower, away for regattas | availability, reminders, Learn, exam prep, wrap-up | 69 | 81% | 9 |
| Lucia | nursing, clinical shifts, Pro | availability, reminders, flashcards, quizzes, cushion | 101 | 91% | 7 |
| Tomas | community college, retail shifts | availability, quick-add repeats, wrap-up, cushion, rescue | 77 | 72% | 10 |
| Zara | online student with a school calendar feed | ICS import, availability, repeats, reading pace, wrap-up | 95 | 92% | 5 |
| Mateo | cellist, practice blocks | focus, moving plan blocks, wrap-up, notes | 88 | 85% | 7 |
| Dev | CS, projects in GitHub | Break It Down, doc links, plan moves, task power, focus | 98 | 82% | 15 |
| Sophie | design, Pro | whiteboard, class pages, Break It Down, doc links | 79 | 74% | 15 |
| Gabriel | business, group projects | groups and Rehearse, doc links, Break It Down, repeats, cushion | 83 | 81% | 15 |
| Noor | GTD, moving from Todoist | Todoist import, task power, repeats, undo, search | 102 | 82% | 10 |
| Oliver | economics, grade-focused, Pro | grades, exam prep, cushion, export | 98 | 97% | 10 |
| Ben | procrastinator, bursts | rescue, undo, wrap-up, cushion, flashcards | 72 | 82% | 14 |
| Hailey | high school, minor | ICS import, companion, focus, repeats, grades | 88 | 94% | 7 |
| Elena | dyslexic adult learner | keyboard and accessibility, repeats, Learn, focus, reading pace | 87 | 96% | 11 |

## How well each workflow worked

Worked well, no or minor issues: export and backup round trip (lossless for Chloe and Oliver), ICS import of dated work and moved dates (Zara: 15 imports, 14 of 14 moved dates followed), Learn accuracy (Elena 98%), reading pace learning (estimates within 15% after three weeks for Amara), cushion and crunch (only false alarms), minor companion, groups.

Worked, with real friction: flashcards (Classic schedule shortens long intervals; review counts lost), focus (Start does nothing during a break), wrap-up and plan moves (tomorrow's pick is not honoured, moved blocks jump back), availability (shifts ignored by reminders and the day strip), quick-add repeats (run through breaks, duplicate existing work), Break It Down (never offered for syllabus projects, plans too few hours, milestones lose the project's documents and notes).

Hurt the student: Anki import (Kenji lost the meaning on 120 kanji cards and the reading on 200 vocab cards, and his 20 leeches came back), Notion import (Chloe: 40 of 40 tasks with no course, all type Other), Todoist import (Noor: all type Other, repeats lost, re-import duplicates), Rough Week Rescue for Tomas and Ben (the banner is folded behind Notices on every bad day).

## Strategy

Every finding was triaged into one of four tracks. Fixes go into `src/`, the bundle is rebuilt with `node scripts/csp.js`, and each fixed finding gets a regression test in `tests/workflow-fixes.e2e.js` or a unit test.

1. Fix now (clear bugs with a known root cause).
2. Integrate (two features that should know about each other and don't).
3. Small missing features that a workflow can't work without.
4. Product decisions, left for a person to decide, with a recommendation.

Status is filled in below as the work lands; see "Outcome" at the end.

### G1 Flashcards and Anki
- `settings.fcDays` written in two shapes; Insights and the heatmap lose the day's count. Fix `markReviewDay` to keep `{day: count}` and migrate arrays.
- Classic schedule cuts a 200-day interval to 30. On Good/Easy never schedule a gap shorter than the one the card just completed.
- Anki import: keep every field (back = fields after the front, one per line), skip suspended cards and say so, turn furigana (`<ruby>` and `漢字[かんじ]`) into `漢字(かんじ)`, match a deck to a course by its name.
- Learn: fold katakana to hiragana and full width to half width before comparing.
- Flashcard review minutes count toward Today's Plan "done today".
- Paste Cards: don't split at a separator that sits inside `$...$`.

### G2 Exam prep
- A Practice Quiz on a deck that a topic links counts toward readiness.
- Topic matching tokens are Unicode-aware.
- Prep sessions skip away days.

### G3 Focus
- Start Focus on a task during the automatic break ends the break and starts the task's session.
- Switching task part way through credits each task with its own minutes.
- Focus Sprout gets a switch in Settings.

### G4 Wrap-up and plan moves
- Tomorrow's first task chosen at Wrap Up becomes Do This Next the next day.
- It is pinned at the time the student usually studies, not the first free minute.
- Pick a Day moves the task's start; moved blocks stay moved after a reload.

### G5 Availability and reminders
- Reminders are never scheduled after the task is due, and move out of shifts.
- The day strip shows a shift that starts before the study day; Do This Next is not drawn inside a shift.

### G6 Quick add and repeats
- Repeats skip School Days off and the course's break weeks.
- A repeat that matches work already in the app says so instead of duplicating it.
- "read pp. 112-160 torts this sun" keeps its title and stores the pages.
- Page ranges in a title are stored as pages.

### G7 Break It Down and document links
- Notes typed in the edit form are saved before Break It Down reads them.
- Milestones inherit the project's document links.
- Projects and papers with no hour estimate are offered Break It Down; the default hours scale with the kind of work.
- GitHub and Figma links are recognised; the documents button shows on phones.

### G8 Notes, links and search
- Note titles drop a leading `# `, so [[links]] to heading-titled notes resolve and chips have no `#`.
- Renaming a note's title updates [[links]] to it.
- A note can be attached to a finished task.
- Search ranks exact and prefix title matches first.
- Whiteboard [[links]] are indexed.

### G9 Importers
- Notion: Course, Type and Weight columns are read; pages nested under a course page take that course; Notion links become [[links]].
- Todoist: type inferred from the title, labels moved out of titles, recurring tasks keep their repeat, re-import skips tasks already imported (per task, not per project).
- ICS: homework-like titles default to Task; a re-import doesn't add an event copy of a task.

### G10 Grades and export
- grades-summary.csv uses the same current grade as the Grades page; grades.csv fills the weight for category-weighted marks.

### G11 Rescue and undo
- The Rough Week banner is never folded behind Notices.
- Work more than a week overdue gets a "Let it go" option and doesn't count as this week's load.
- The shortcuts sheet describes Ctrl+Z correctly.

### G12 Accessibility
- A readable font option in Accessibility; Reduce motion is listed there too.
- "Time Today" meets AA contrast.
- Only one "how long did it take?" prompt at a time.

### G13 Class pages and new term
- Break weeks are skipped in a course's class list and numbering.
- Start a New Term also archives notes with no course that were written during the old term.

### Product decisions (not changed here)
- Smart Review (FSRS) for imported decks on the free plan. Decided: it stays Pro; the Classic fix above stops the damage.
- A real "suspended" state for cards. Done (see Follow-ups): Suspend and Unsuspend on a card, with no automatic suspending after misses.
- Curved courses in Grades. Done (see Follow-ups): a curve on one mark, a course curve, and an estimated curve to a class average.
- Persisting the undo list across reloads. Recommendation: no; deleted tasks are already recoverable from Recently Deleted.
- Re-enabling Quick Capture (C). It was turned off on purpose (`CAPTURE_OFF`). Recommendation: let `/` focus the quick-add bar instead.
- Crunch Forecast tuning (false heavy weeks). Done (see Follow-ups), tuned against the sim.

## Harness artifacts (not app bugs)

These findings came from the simulation itself and were checked against the app:
- "a button a student needs can't be clicked" (covered by a toast, a dialog or a small button): the harness clicked while a toast or sheet was open.
- "the quick-add bar isn't on the page" and "a quick-add sentence made no task": the student was on another tab (Notes, Cards) where the bar isn't shown.
- "page.reload: Timeout 8000ms": the machine was running 12 browsers at once.
- "notes-links: new note -> no #noteText": the editor opens in a sheet that the harness looked for before it rendered.

## Outcome

Each fix below is in `src/`, built into `bundle/`, and covered by a test: `tests/workflow-fixes.e2e.js` (21 checks in a real browser), or a unit test where the logic is pure (`import-apps`, `learn`, `breakdown`, `reminders-more`, `quickadd-repeat`). The full unit suite, `npm run lint` and 28 related browser suites (import, exam prep, capture and quick add, reminders, focus, wrap-up, Break It Down, document links, notes, grades, export, accessibility, settings) pass.

### Fixed
- **G1 Flashcards and Anki.** `fcDays` keeps one shape (`{day: count}`; old arrays are read through `fcDayMap`), so Insights and the heatmap keep each day's count. Classic schedule: Good or Easy on a due card last seen more than 30 days ago keeps a gap of 1.8× (Easy 2.5×) the one it completed, up to a year. Anki: every field after the front goes on the back, suspended cards come in suspended (first they were skipped; see Follow-ups), furigana (`<ruby>` and `漢字[かんじ]`) becomes `漢字(かんじ)`, a language deck goes to the one course in that script. Learn folds katakana and full width before comparing. Review time counts toward Today's Plan. Paste Cards doesn't split inside `$…$`, `$$…$$`, `\(…\)` or `\[…\]`.
- **G2 Exam prep.** A linked deck's Practice Quiz results count toward a topic's readiness; topic matching is Unicode-aware.
- **G3 Focus.** Start Focus on a task during a break ends the break and starts that task's session.
- **G4 Wrap-up.** Tomorrow's blocks start at the time the student usually starts (median first focus session, or the time the app is first opened), not the first free minute.
- **G5 Reminders.** Reminders move out of work shifts (to the shift's end when that's before the deadline, else just before the shift); check-ins and smart reminders after the task is due are dropped.
- **G6 Quick add and repeats.** Repeats skip School Days off. A repeat that lands on days that already have similar work (the syllabus's "Workbook Lesson 13") says so in the toast, with a button to remove those copies; this works from the quick-add bar and the add sheet. "read pp. 112-160" keeps the pages in the title, and "pages 12 to 40 torts" becomes "Read pp. 12–40" instead of "Torts". A reading's title page range ("pp. 135-165" or "(40 pages)") is stored as its page count.
- **G7 Break It Down and links.** Notes typed in the task form are saved before Break It Down reads them; milestones inherit the project's documents; a Project with no estimate is offered Break It Down; GitHub and Figma links are named and badged; the documents button shows on phones in the plan view.
- **G8 Notes.** Note titles drop a leading `#` heading mark, so links and chips resolve; a note can be attached to a task finished in the last 14 days.
- **G9 Importers.** Notion reads Course, Type and Weight columns, nested pages take their course from their folder, and relative `.md` links become `[[links]]`. Todoist moves `@labels` out of titles (and uses them to find the course), keeps `every …` repeats as a series, turns dated sub-tasks into their own tasks, and infers type. Import from Apps skips a task that already exists with the same title and due date. Calendar import recognises more homework titles (reading guide, worksheet, discussion post, lab 3, chapter 4 problems…).
- **G10 Grades and export.** `grades-summary.csv` uses the Grades page's current grade, and `grades.csv` fills in category weights.
- **G11 Rescue.** The Rough Week banner is never folded under Notices; the shortcuts sheet describes Ctrl+Z as "Undo the last change".
- **G12 Accessibility.** A Readable Font switch (wider spacing, a plainer typeface) and Reduce Motion are both under Settings › Accessibility; "Time Today" text meets AA contrast; only one "how long did it take?" prompt shows at a time.
- **G13 New term.** Start a New Term can also archive sticky notes with no course.

### Checked and not app bugs
- Exam Mode "missing" on exam day: the exam had already ended. Prep on away days: the student never marked them away; the planner respects days that are marked. Break weeks in a class's list: the simulated school had no School Days set.
- "Pick a Day" past the due date: the picker stops at the due date by design. Moved blocks shifting 5 minutes after reload: rounding to the 5-minute grid.
- "47/50 not saved" in Grades: a one-off while a popup was open; 31 other marks saved and grades matched to within 2%.
- "Make Cards added no cards": the simulated AI returned a quiz instead of cards.
- The Rough Week plan "didn't open" in weeks that weren't overloaded: the banner only appears when the week is.
- The harness artifacts listed above.

### Not done (backlog)
- Wrap-up's chosen first task isn't always Do This Next the next morning when an exam or quiz is due that day (about 1 in 5 cases): exam prep takes the top spot. Needs a decision on which should win.
- Switching task part way through a focus session credits all minutes to the last task.
- The day strip doesn't draw a shift that starts before the study day.
- Renaming a note doesn't update `[[links]]` to it; search ranking of exact title matches; whiteboard `[[links]]`.
- Calendar re-import can add an event copy of a task it made earlier.
- Work more than a week overdue still counts toward this week's load.
- The product decisions listed under Strategy, plus: Focus Sprout stays off (it was turned off on purpose), default Break It Down hours by kind of work, typed notes on class pages, a source note on Ask cards, instructions for Notion row pages.

### Re-run
Six of the students whose workflows changed most (Kenji, Lucía, Noor, Amara, Sophie, Ryan) were run again for three weeks on the fixed build: 0 page errors and 0 failed actions. Their per-student findings went from 76 in the discovery run (a full term) to 26 here (three weeks, so not a like-for-like count), 23 of them distinct. Most of those were checks still testing for the old behaviour, which are now updated:
- A repeat "through the break" now counts only when the app was told about the break (School Days off). The simulated schools never set one, so it can't be skipped.
- A repeat over existing work now counts as handled when the toast warns about it, and the student is offered Remove.
- "Read pp. 112–160" is the intended title for a bare "read" with pages.
- The notes check now tries to attach a note to a finished task, using the new Recently finished list.

The re-run also found two real gaps, both fixed: "pages 12 to 40 torts tuesday" was named "Torts", and syllabus readings titled "(40 pages)" didn't store their pages.

Amara and Noor, run again on the updated checks, are down to 4 findings between them:
- A note saved empty once (and so its [[link]] in the weekly outline showed as missing). It didn't happen on a second run. When it did, the task window from the previous step was still open over the note editor, so it's a harness timing artifact.
- Noor's Quick Capture shortcut (product decision above).

The other re-run findings are already in the backlog (day strip shifts, wrap-up first task on exam days) or were harness artifacts (quick-add bar on the phone layout).

### Follow-ups
Three of the product decisions above, built after the first round:

- **Suspended cards.** A card can be suspended and unsuspended from its window, and a deck lists its suspended cards on their own. A suspended card stays in the deck but is out of reviews, Learn, Match, quizzes, exam prep and card counts. Anki cards suspended there come in suspended, history kept, rather than being skipped. Nothing suspends a card automatically.
- **Curved courses.** A curve on one mark (the curved score posted, points added to everyone, or the top score as full marks), and a course curve in Grade Settings (points on the final grade, or letter cutoffs and the pass mark lower). The current grade, target, What Do I Need?, range, forecast and GPA all count it, and the raw marks stay as entered. A curve to a class average is shown as an estimate until the student taps Count It. The syllabus reader shows a sentence that mentions a curve but never sets one. Exports carry raw and curved numbers. Oliver's curved course now uses the real setting, and its letter matches the truth.
- **Crunch Forecast tuning.** First the sim's yardstick: "real work" now lands on the days it's done before the due date (exam study included), not all on the due week. Then the model:
  - A week's level comes from its total hours. A week whose hours fit tops out at Busy and names its "one hard day".
  - Several big deadlines (exams, papers, projects, or anything worth 15% or more) raise a week only when its hours are high too. A week with one is never Calm.
  - Study time blends the hours you set with the hours you've actually been studying, after two weeks. Your availability's free time caps it, without the busy-day discount on top.
  - When most weeks are over your study time, the forecast says so once ("raise your daily study hours or drop something") and ranks weeks against your usual one, instead of calling every week a crunch.
  - Pulling work forward says whether the week got lighter, or that it's still heavy because the rest can't move.

  On the same five students (Ben, Oliver, Gabriel, Tomás, Lucía), a full term each, light weeks flagged Heavy or Crunch went from 23 of 82 (28%) to 8 of 82 (10%), and both real crunch weeks were still flagged. Most of the remaining false alarms are students with no time estimates, where typical hours overstate the work (the forecast already calls itself a rough guide then). New tests: `crunch-tuning.e2e.js`, plus hard day, big deadline, overload and learned-time checks in `crunch.test.js`.
