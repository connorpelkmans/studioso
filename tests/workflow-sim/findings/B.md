# Cluster B findings: Kenji, Aisha, Jamal, Ryan

(draft: per-student numbers are filled in from the full-term run below)

## Findings

### 1. On the free plan, every review cuts a long Anki interval back to 30 days
- Kind: bug / poor integration. Severity 3. Students: kenji (every imported mature card), and any free student whose cards pass 30 days.
- Repro: import an .apkg whose mature cards have 100-300 day intervals, stay on the free plan, review a due mature card and rate Good.
- Evidence: kenji dev run (8 days): 26 of 26 mature cards rated Good came back in 30 days, e.g. `293d good->30d`, `170d good->30d`, `200d good->30d`. FULLRUN_MATURE
- Root cause: the free plan always uses Classic steps. `src/js/01-flashcards.js:3` `BOX_DAYS = [0,1,3,7,14,30]`, `:847` `nextDue` = `BOX_DAYS[box]`, so the longest gap is 30 days. The import keeps Anki's due date and stores `card.box = boxFor(ivl)` (`src/js/97-import-apps.js:12`, `:329`), so the first review drops the card to the box's 30 days. Smart Review (FSRS, which would keep the interval) is Pro only (`src/js/99-pro.js:1205` `smart = d => !P.locked() && ...`). On Pro, `seedOf` (`99-pro.js:1215-1221`) also caps stability at max(30, 15 × deck age in days), so on a deck imported today a 293-day card is still cut to about 30 days.
- Fix: in Classic, on Good/Easy never schedule a gap shorter than the gap the card just completed: `next = max(BOX_DAYS[box], round(daysSince(c.last) * (rating==="easy" ? 2.5 : 1.8)))` with a ceiling (for example 365). That keeps Leitner for new cards and stops it shortening imported or long-lived ones. For Pro, take the deck age in `seedOf` from the oldest `c.last` in the deck (imported history) and not from `d.created`. Regression: unit test `nextDue` for a box-5 card last seen 200 days ago rated Good gives at least 200 days; a box-2 card still gets 7.
- Size S. Clear-cut for the Classic rule; whether imported decks get Smart Review on free is a product decision.

### 2. Anki import brings suspended cards back into daily reviews
- Kind: bug / integration. Severity 2. Students: kenji.
- Repro: import an .apkg with suspended leeches (queue -1).
- Evidence: kenji: 20 of 20 suspended leech cards (8+ lapses) were imported as active, due cards. FULLRUN_SUSP
- Root cause: `src/js/97-import-apps.js:317` reads the `queue` column but the schedule `sched` (`:322-336`) never looks at it; the app has no suspended state for a card.
- Fix: skip cards with `queue < 0` (-1 suspended, -2/-3 buried are fine to keep as normal) and say so in the import summary ("20 suspended cards left out"), or import them into a separate "<deck> (suspended)" deck. Regression: in the import unit test, a card with queue -1 is not in the decks and the summary counts it.
- Size S. Clear-cut (skipping and counting); a real suspend feature is a product decision.

### 3. Anki import keeps only the first two fields, so kanji cards show the on'yomi as the answer and vocab cards lose the reading
- Kind: bug / integration. Severity 3. Students: kenji (Japanese learners; any note type with 3+ fields: Japanese, medical, language decks).
- Repro: import a "Kanji" note type with fields Kanji, Onyomi, Kunyomi, Meaning, and a vocab type with Expression, Meaning, Reading.
- Evidence: kenji: 120 of 120 kanji cards lose their meaning (back = `シュウ` for front `週`, meaning "week" dropped); 200 of 200 vocab cards lose the Reading field. The import preview did not mention it.
- Root cause: `src/js/97-import-apps.js:375` `fb = {front: f[0] || "", back: f[1] || f.slice(2).find(Boolean) || ""}`: fields 3+ are dropped unless field 2 is empty. The card template (`qfmt/afmt`) is not used.
- Fix: back = all non-empty fields after the front, each on its own line (`f.slice(1).filter(Boolean).join("\n")`), or, better, render the note type's `afmt` minus the `{{FrontSide}}` part through `htmlText`. Show "back built from: Onyomi, Kunyomi, Meaning" per note type in the preview. Regression: import test with a 4-field note type keeps all four fields on the card.
- Size S (join) / M (templates). Clear-cut.

### 4. Furigana is mangled on import: Anki bracket readings stay raw and `<ruby>` readings are glued onto the kanji
- Kind: bug / integration. Severity 2. Students: kenji.
- Evidence: kenji: 10 of 10 sentence cards in Anki's `漢字[かんじ]` furigana syntax show the brackets raw; 10 of 10 `<ruby>漢字<rt>かんじ</rt></ruby>` cards become `漢字かんじ`. Nothing in `src/` renders ruby text (`grep -rn "<rt\|ruby" src/js` finds no renderer).
- Root cause: `htmlText` (`src/js/97-import-apps.js:138-150`) drops all tags at `:145` (`s.replace(/<[^>]*>/g, "")`), so `<rt>` text is concatenated with its base; bracket syntax is plain text and is left alone.
- Fix: in `htmlText`, turn `<ruby>a<rt>b</rt></ruby>` and ` a[b]` into one form, `a(b)` as plain text at minimum, or keep `<ruby>` and let the card renderer allow ruby/rt. Regression: import test for both syntaxes.
- Size S (plain text) / M (rendered ruby). Clear-cut for the plain-text form.

### 5. Two parts of the app write `settings.fcDays` in different shapes; the review hero wipes the per-day counts that Insights and the activity heatmap read
- Kind: bug. Severity 2. Students: kenji, aisha, jamal (everyone who reviews cards); visible in Insights and the heatmap.
- Evidence: kenji: after 113 ratings on day 1, `fcDays` was `["2027-01-11"]`; the heatmap for a past day with 115 reviews showed 64 (from `card.last`, which only counts each card once and moves on its next review). FULLRUN_HEAT
- Root cause: `src/js/99-pro.js:52-62` (hooks `fc-rated`/`fc-unrated`) store `{day: count}`; `markReviewDay` (`src/js/01-flashcards.js:337-341`) treats it as an array, finds none, and replaces it with `[today]` after every rating (it runs after the hook in `rateCard`). Insights sums `Object.entries(fcDays)` (`99-pro.js:176`, `:210`), which on an array gives index/day pairs and falls back to `card.last` counts (`:211`); the heatmap (`src/js/99-heatmap.js:61-64`) accepts both shapes, so with an array each day counts as 1 card and the heatmap falls back to `card.last`.
- Fix: one shape, `{day: count}`. Change `markReviewDay` to read both shapes and only add `today` when missing (`cur[today] = cur[today] || 0`), keeping the last ~60 days; migrate an array to `{day: 1}` once. Regression: rate 5 cards, `state.settings.fcDays[today] === 5`; heatmap and Insights show 5.
- Size S. Clear-cut.

### 6. Today's Plan does not count flashcard reviews as study done today
- Kind: poor integration. Severity 2. Students: kenji (60-100 reviews a day), aisha, jamal.
- Evidence: kenji: after reviewing 113 cards (about 25 minutes) the plan's `doneToday` stayed 0 and the day's study target was unchanged. FULLRUN_PLAN
- Root cause: `src/js/01-board.js:554` `doneToday = SBSTATS.focusMinutes(today, today) / 60`: only Focus timer minutes count. Flashcards appear only as "N flashcards due" in More for Today (`01-board.js:1339-1342`), with no time estimate.
- Fix: add review time to `doneToday` (cards rated today × 0.5 minutes, the same weight the heatmap uses, `CARD_MIN`), and give the "flashcards due" row an estimate (due × 0.5 min) that counts toward the day's budget. Regression: plan test rating 60 cards lowers the remaining study hours by 0.5 h.
- Size S. Clear-cut that reviews count; the weight is a product decision.

### 7. Learn rejects a correct kana answer typed in hiragana when the card has katakana
- Kind: bug (language support). Severity 2. Students: kenji.
- Evidence: kenji: FULLRUN_KANA (dev run: 14 tried, 0 accepted, e.g. expected `シン`, typed `しん`). Short answers (under 4 characters) must match exactly, so there is not even a typo pass.
- Root cause: `src/js/97-learn.js:30` `marks()` folds case and accents (NFD) but not hiragana/katakana or full/half width; `check()` (`:49-60`).
- Fix: in `marks`, `normalize("NFKC")` and map katakana U+30A1-U+30F6 to hiragana (subtract 0x60). Regression: unit test `check("しん", "シン")` is ok.
- Size S. Clear-cut.

### 8. Exam Prep readiness ignores practice quizzes taken from a deck
- Kind: poor integration. Severity 2. Students: aisha, jamal, ryan (quizzes module).
- Evidence: FULLRUN_QUIZ
- Root cause: `readyFor` (`src/js/97-examprep.js:630-664`) only counts results of quizzes linked to a topic (`l.k === "quiz"`); `matchTopic` (`:146-157`) links a deck's quizzes only when the quiz title or the deck name matches the topic; a deck's Practice Quiz results (`d.quizzes`) taken on a deck matched by cards (`cardIds`) are not linked.
- Fix: when a topic links a deck (whole or by `cardIds`), count that deck's practice quiz answers on those cards in `readyFor`. Regression: plan with a deck-linked topic; take a practice quiz on the deck; readiness changes.
- Size M. Clear-cut.

### 9. "Plan It for Me" finds no topics from a course's flashcard decks and builds a plan with no review sessions
- Kind: missing feature / poor integration. Severity 2. Students: aisha, jamal, ryan.
- Evidence: FULLRUN_PREP
- Root cause: topic suggestions come from notes' headings and named material; a deck called "CHEM 241 cards" gives no topic; `matchTopic` (`src/js/97-examprep.js:146-157`) links a deck to a typed topic only by name, or by cards when at least 3 cards or 25% of the deck contain the topic's words, and `tokens` (`:48`) keeps only a-z0-9, so topics or decks in Japanese never match.
- Fix: when a course has decks and no topic links any of them, add a "Review <deck>" session per deck (spaced over the prep window) and offer the deck in each topic's material picker; make `tokens` Unicode-aware (`\p{L}\p{N}`). Regression: course with one deck, typed topics that do not match: the plan has a deck review session.
- Size M. Product decision for the fallback session; clear-cut for the Unicode tokens.

### 10. MOVED_EXAM / MATH / OTHER (filled from the full run)

## Harness notes
