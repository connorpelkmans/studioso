# Smart Review term simulation

Runs a 16-week term for 8 simulated students (different study and rating habits) through the app's real scheduling code,
sliced out of `src/js/01-flashcards.js` and `src/js/99-pro.js` (`app.js`), against what each student actually remembers:
a separate memory model (FSRS-6 default weights, with personal learning speed and forgetting curve, and per-card difficulty;
`truth.js`). Four courses, lectures that turn into cards (1,118 a term), midterms in week 7 and finals in week 16.

    node tests/smart-review-sim/run.js                # Smart timing, 3 runs per student
    node tests/smart-review-sim/run.js --classic      # Classic timing (the free plan)
    node tests/smart-review-sim/run.js --seeds=5 --json
    SR_SRC=/path/to/older/src/js node tests/smart-review-sim/run.js   # compare another version of the code

Columns: recall on exam morning over every card the exam covers (unseen cards count as 0), cards never seen by the finals,
study hours, the most cards due at once, the deck page's "on track to remember" error a week before each exam, the
scheduler's predicted recall at review against what happened, and "% known" against true recall.

## Turning changes off

`SR_OFF=safe,k,pin node tests/smart-review-sim/run.js` runs the current code with parts switched off, to measure what each one adds: `safe` skips the exam-week safety check, `k` stops learning each student's forgetting speed, `pin` brings back pinning Prep Plan cards to the night before the exam. `SR_SRC=<dir>` runs the simulation against another copy of `src/js`.
