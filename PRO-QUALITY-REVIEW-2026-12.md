# Pro quality review, December 2026

Every Pro AI feature was run through the real app (v1.15.9) with made-up student data and Claude Haiku 5.5, the model Studyboard AI Pro uses. About 300 real calls went through the app's own AI server code (`cloudflare/ai-pro/src/pro.js`). Eleven problems were worth fixing. This file records each one: what a student saw, what changed, where, and how it was checked.

## Fixes

### 1. Wrong typed answers were marked "close enough" (severe)

- **Seen:** quizzes, Quick Check and Mock Exam counted 1866 as correct for 1868, "every 15 minutes" for "every 5 minutes", "increase" for "decrease", 0.5 mg for 0.4 mg, 15th for 14th Amendment, "proactive" for "retroactive interference". The AI grader was never asked, because the local check had already said yes.
- **Change:** `gradeWritten` compares word by word. A slip of a letter or two in a long word still passes. A different number, an added or dropped "not", an opposite word (a list plus opposite prefixes such as hypo/hyper, pro/retro) or a swapped pair ("old blocks new" for "new blocks old") never does. An answer the local check rejects still goes to the AI grader.
- **Files:** `src/js/01-flashcards.js`, new `tests/grade-written.test.js` (33 checks).
- **Checked:** old and new grader run on the same inputs; real spelling slips (mitocondria, hipocampus, interferance) still pass.

### 2. Math on AI flashcards and quizzes showed raw LaTeX (severe)

- **Seen:** card fronts such as `Evaluate \int 2x\cos(x²)\,dx`. Haiku writes LaTeX between dollar signs; the app removed the dollar signs and converted only a few symbols.
- **Change:** `aiTidyText` turns simple math into plain text (∫ 2x cos(x²) dx, ΔG, Na⁺) and leaves math plain text cannot express as LaTeX between dollar signs, which every card and quiz surface draws with KaTeX. LaTeX written without dollar signs is handled the same way. `a^2+b^2` no longer becomes `a²⁺b²`.
- **Files:** `src/js/01-ai.js` (`aiTidyText`, `aiTexPlain`), `tests/ai-quality.test.js`.
- **Checked:** the same recorded Haiku reply replayed through old and new code, and a fresh Haiku run.

### 3. Quiz questions with formula answers were thrown away (high)

- **Seen:** a 5-question calculus quiz came back with 3 or 4. Options were compared with punctuation removed, so "x ln x − x + C" and "x ln x + x + C" looked identical and the question was dropped as malformed.
- **Change:** options count as repeats only when they match symbol for symbol.
- **Files:** `src/js/01-ai.js` (`aiGateQuestions`).
- **Checked:** fresh Haiku run returned 5 of 5.

### 4. The right answer always sat in the same place (high)

- **Seen:** every answer first in a calculus quiz; all six single-answer questions on B in a mock exam.
- **Change:** `aiSpreadKey` shuffles the options of choice questions when 60% or more of a set's single-answer questions share their answer's position, moving the key and per-option notes with them. Options that refer to positions ("all of the above", "both A and C") are left alone. Applies to quizzes and mock exams.
- **Files:** `src/js/01-ai.js`.
- **Checked:** fresh mock exam: answers on B, D, D, C, D.

### 5. Exam Prep planned around file names, not topics (high)

- **Seen:** starting topics were titles of notes, decks and files ("Psych Exam 2", "NURS 310 Midterm Study Guide", "econ - elasticity ch 5?? ask TA whats on midterm"). "Find in My Files" sent only files to the AI, appended its topics to the junk, and left them with no linked material. With little time the plan dropped the real topics first.
- **Change:**
  - The AI reads the course's notes and flashcards as well as its files, and returns which of them cover each topic, so every topic arrives linked.
  - Topics guessed from titles are replaced by the AI's, unless the student edited them.
  - Near-duplicates merge ("Dosage calculations" and "Dosage calc practice").
  - The AI's high or low weighting is kept as a priority and decides what is dropped when time is short.
  - Exam names, course names, study-guide file names, question counts ("30 MC + 2 SAQ") and notes to self are no longer suggested as topics.
- **Files:** `src/js/97-examprep.js`, `tests/examprep.test.js`.
- **Checked:** fresh Haiku runs on a nursing and a US history course. Nursing went from 17 topics with 8 unlinked to 12 topics all linked.

### 6. Announcements said in a recorded lecture were lost (high)

- **Seen:** "the midterm moves to the 14th, chapter 12 worksheet due Friday, lab practical next Wednesday" appeared nowhere; the exam stayed on Dec 11.
- **Change:** the study note has an Announcements section. Each dated announcement is matched to an existing task or exam in the course and offered as a date change, or as a new task. Nothing changes until the student presses Update My Planner; it can be undone.
- **Files:** `src/js/99-lecture-chain.js`, `src/js/99-pro.js`.
- **Checked:** fresh Haiku run: midterm moved to Dec 14, two tasks added.

### 7. Feedback came back in English on a Spanish draft (medium)

- **Seen:** Rubric Check and the assistant answered Spanish input in English; quiz rationales sometimes named options by index ("Réponse 0").
- **Change:** prompts for Rubric Check, the assistant and quiz writing say to answer in the language of the draft, request or material, to name an option by what it says, and to ask about the subject rather than "the sheet".
- **Files:** `src/js/99-rubric-check.js`, `src/js/98-assist.js`, `src/js/01-ai.js`, `src/js/99-mock-exam.js`.
- **Checked:** Rubric Check re-run with Haiku answered in Spanish. The assistant and quiz-rationale changes were not re-run.

### 8. "Move it to Friday and make it high priority" did half the job (medium)

- **Seen:** the date moved and the priority was ignored; one reply showed internal references ("T1 to T12").
- **Change:** the assistant's quick edit path returns both changes for the student to confirm; its prompt forbids writing references in an answer.
- **Files:** `src/js/98-assist.js`.
- **Checked:** not re-run against Haiku.

### 9. Wrong counts and false "Check" warnings (medium)

- **Seen:** 12 cards for a request of 10; cards built from the student's own notes flagged "Mostly not in your material"; "Select all that apply" shown twice.
- **Change:** the number asked for is the most that is kept; common question words are ignored by the grounding check; the stem no longer repeats "Select all that apply".
- **Files:** `src/js/01-ai.js`.
- **Checked:** fresh Haiku run: 10 cards, 5 questions, no warnings.

### 10. Small text fixes (low)

- "The answer is 1868.." lost its double full stop (quizzes, Quick Check, search answers).
- The note-card AI hint no longer says "with your own key" on Studyboard AI Pro or on-device AI (English and Spanish).
- **Files:** `src/js/01-ai.js`, `01-flashcards.js`, `30-search.js`, `99-quick-check.js`, `97-notecards.js`, `locales/en.json`.

### 11. What was said in class never reached Class Announcements (high)

- **Seen:** after fix 6 the announcements were in the study note and the planner offer only. Class Announcements listed school-site posts alone, and the bell was hidden with no school site connected.
- **Change:** announcements are saved on the lecture (`lec.ann`) and listed in Class Announcements under the lecture's class. Each row reads "Said in class · from the lecture “<name>”, <date>"; the name opens the lecture. Unread counts, Mark Read and the class filter work as for school posts. The bell shows once a lecture has an announcement. The background "needs attention" pass skips these rows. The assistant names the lecture when asked about announcements.
- **Files:** `src/js/95-announce.js`, `src/js/99-lecture-chain.js`, `src/js/98-truth.js`, `src/js/01-remotex.js`, `src/css/00-base.css`.
- **Checked:** fresh Haiku run on the anatomy lecture: bell went from hidden to 3 unread, all three rows labelled with "The Heart", Dec 9. New test `tests/lecture-announcements.e2e.js` (14 checks).

## What already met expectations

Rubric Check, Break It Down, Rehearse coach, Writing Studio citation checks, Solve a Problem (10 of 10 answers verified), Photo to Note, Capture This Class from photos, Ask Your Course, grade summaries, Fix This Grade, the companion chat, flashcard scheduling, PDF Study, and the chain from syllabus import through plan, autopilot, paper and rubric check. A mock exam was written (66 s), sat half right and half wrong, and marked correctly (4 s), with the result feeding readiness by topic.

## Still open

- **Speed:** a study set from short notes takes 34 to 110 seconds. Effort settings were left alone.
- **English labels:** "True / False" and "Select all that apply" are app labels and stay in English on non-English quizzes.
- **Auto-tuned sessions** looked near-identical in one run; not investigated.
- **Not tested:** Teach It Back, Exam Day Forecast, most non-AI tools (PDF tools, Print, Version History, Listen, Term Recap).
- **Could not be tested in the review environment:** calendar sync, email capture, Drive, web and YouTube fetch, real speech-to-text, real semantic search.

## Tests

- Unit: 135 files pass. Five need packages that were not installed in the review environment (`pdf-lib` and others).
- Browser: of the files covering the changed areas, 14 pass and 10 fail. The same 10 fail on the code before these changes, with identical pass counts inside them.
