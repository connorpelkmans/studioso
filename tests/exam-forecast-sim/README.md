# Exam Day Forecast simulation

Simulated students study a real Prep Plan (`EXAMPREP.plan`) and the Exam Day Forecast is worked out from their evidence the way
`forecastOf()` does, then compared with the mark they actually get. The mark comes from a hidden knowledge model the app never sees:
each student starts each topic knowing some of it (their own "Shaky / OK / Strong" guess is noisy and a little overconfident),
learns from each session at their own speed with diminishing returns, forgets a topic they stop studying, and sits a 40-question exam
that is harder than the practice questions (the exam's chance of a right answer is knowledge to the power `gexam`). Practice
quizzes (after a practice-questions session) and the Mock Exam (about 4 questions a topic) are scored the same way, with
binomial noise. Five habits: does it all, steady, patchy, barely, and sessions only (no quizzes or mock).

Each student sits two exams; the figures are for the second, so the forecast can learn from the first (`--first` for the first).

    node tests/exam-forecast-sim/sim.js           # the forecast as the app has it, without what it learns from answers and history
    node tests/exam-forecast-sim/sim.js --new     # with EXAMPREP.predict (answers lead) and EXAMPREP.calibrate (history)
    node tests/exam-forecast-sim/sim.js --gexam=1.6 --tau=200 --forget=40 --n=400 --seed=1 --json

Reported at 10, 5 and 2 days before the exam: mean absolute error of the exam-day figure against the mark, bias (forecast minus
mark), correlation, the share within 10 points, and how often "your forecast clears it" would be wrong for a need of 60 or 70.
The truth model's knobs move the bias a lot (an easy exam or a hard one), so compare runs at the same knobs, and across several.
