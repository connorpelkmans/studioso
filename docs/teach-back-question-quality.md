# Teach It Back: how good are the questions?

*December 2026. A test of Teach It Back's question writer with realistic student material, on Claude Haiku (standing in for Studyboard AI Pro) and Gemma 4 E2B (the free on-device AI).*

## The short answer

- **Claude Haiku writes questions worth answering.** With the old prompt, about two-thirds were genuinely useful. The other third mostly handed the student the answer ("Why does K+ leaking out more than Na+ leaks in make the resting potential negative?"). With the new prompt, 93% are useful. They ask about a situation instead of naming the answer ("A chloride channel opens on a dendrite. Would the neuron become more or less likely to fire, and why?"), and they go after what the study guide says will be on the exam.
- **Gemma 4 E2B writes mostly shallow questions, and a few wrong ones.** Only about a third are useful. Many are recall prompts ("What is the functional unit of contraction?", "In the process of fracture repair, what is the first step mentioned?"). Four of the 90 questions in the second round rest on a false premise, for example "How does the action of acetylcholinesterase in myasthenia gravis cause muscle weakness?" (myasthenia gravis is caused by antibodies against ACh receptors, not by acetylcholinesterase).
- **The biggest problem was a bug, not question quality.** Gemma answers the "is this material about the topic?" check (`fit`) at random. Under the old code, that hid the questions on 6 of the 14 topics whose material was correct, and the student got "Your material looks like it's about another topic" instead. That's fixed now (details below).
- **Grading the student's answers (tested afterwards): Haiku is reliable, Gemma isn't.** Haiku caught every misconception, and one added sentence fixed how it marked down strong answers. Gemma credits students with facts they never said and never flags a misconception as wrong (see [Answer grading](#answer-grading)).

## How it was tested

**Sample data** (`scripts/eval-teach-back/sample-data.js`): one second-year nursing student taking three courses, with study guides, assignments, flashcards and notes written the way students actually write them. The material is terse, has typos, and includes "LIKELY ON EXAM" notes, a TA's comment and a mistake the student made on a problem set. Cards carry realistic "missed N times" counts.

| Course | Exam | Topics tested | What the exam is built on |
|---|---|---|---|
| BIOL 1220 Anatomy & Physiology I | Exam 2 | Skeletal, Muscular, Nervous System | Lab 5 bone histology, HW 6 sliding filament worksheet, myasthenia gravis case study, PhET action potential worksheet |
| CHEM 1110 General Chemistry I | Midterm 2 | Stoichiometry and limiting reactants, Thermochemistry | Problem Sets 5 and 6, coffee-cup calorimetry lab report |
| HIST 1302 U.S. History Since 1877 | Midterm | Progressive Era, Great Depression and New Deal | Reading responses (Riis, Sinclair, FDR's inaugural, Lange), IDs and an essay question |

There is also one trap case: the Skeletal System topic linked to nervous-system cards, which is the bug from your screenshots. The model should notice and refuse.

**The prompt is the app's own.** `build-prompts.js` reads `QSYS`, `qsysFor` and `QSCHEMA` straight from `src/js/99-teach-back.js` and builds the same input `makeQs()` does: cards most-missed first, then notes, then the study guide, labeled `[S1]`, `[S2]`, and so on. Each topic was run with 3 and with 10 questions: 15 runs per model, about 90 questions each.

**Models**
- **Claude Haiku**: this session had no Anthropic API key, so each request went to a fresh Claude Haiku agent that read the exact system prompt, schema and input and wrote the JSON. It's a close stand-in for the API call, not identical: there's an agent wrapper around it, and the schema wasn't enforced by the API.
- **Gemma 4 E2B**: the real model (`ggml-org/gemma-4-E2B-it-GGUF`, Q4_0) running in llama.cpp, set up the way Studyboard's on-device path is. That means the system prompt plus `DEV_TAIL`, JSON constrained to the schema, temperature 0.4, at most 1,800 tokens, and thinking off. With thinking on, Gemma spent the whole token budget thinking and cut its answer off. On 4 CPU cores it took about 10 s for 3 questions and about 24 s for 10. A phone or browser on WebGPU will be different.

**Rubric**, applied to every question against that course's assignments and study guide (`ratings.js`):
- **Useful**: makes the student explain or apply a specific idea the exam or an assignment will test, without giving it away.
- **Partly**: the right idea, but the question hands over the answer, is vague ("how do X and Y work together?"), or only asks the student to restate a card.
- **Weak**: a definition or recall prompt, or a repeat of another question.
- **Wrong**: a false premise or garbled text.

## Results

| Run | Questions | Useful | Partly | Weak | Wrong | `fit: no` on a right topic | Runs the student saw no questions | Mislinked topic |
|---|---|---|---|---|---|---|---|---|
| Claude Haiku, old prompt | 91 | 59 (65%) | 29 (32%) | 3 (3%) | 0 (0%) | 0 of 14 | 0 of 14 | caught it |
| Gemma 4 E2B, old prompt | 91 | 25 (27%) | 42 (46%) | 23 (25%) | 1 (1%) | 6 of 14 | 6 of 14 | caught it (by chance: it said "no" but still wrote nervous-system questions) |
| Claude Haiku, new prompt | 89 | 83 (93%) | 6 (7%) | 0 (0%) | 0 (0%) | 0 of 14 | 0 of 14 | caught it |
| Gemma 4 E2B, new prompt | 90 | 34 (38%) | 38 (42%) | 14 (16%) | 4 (4%) | 5 of 14 | 0 of 14 | showed off-topic questions |

"Old prompt" is the prompt as it was at the start of this session. "New prompt" adds the changes below. The `fit` and "saw no questions" columns use the app code of each round: old code for the old prompt, new code for the new one.

### Claude Haiku

**What worked from the start.** Every question was about the right topic. It used the student's own examples and kept coming back to the assignments: "Why would a drug that blocks AChE cause spastic paralysis?" is HW 6 Q4, "Why did comparing the grams of Al and Cl2 directly give the wrong limiting reactant in PS5 #3?" is the student's own recorded mistake, and "Why was the HCl/NaOH lab's ΔH of -54.4 kJ/mol less negative than the literature value?" is the TA's comment on the lab report. It refused the mislinked Skeletal topic and named what the material was really about.

**What was wrong.** About a third of its questions gave the answer away, because they turned the back of the flashcard into a "why" question:
- "Why does the lack of ATP after death leave muscles stiff in rigor mortis?" (the answer is in the question)
- "How does an osteocyte deep in hard matrix stay alive, using canaliculi and gap junctions to pass nutrients…?"

A student can "explain" these by reading them back. With 3 questions, it also just took the three most-missed cards, even when the study guide said the short answers come from Lab 5, HW 6 and the case study.

**With the new prompt**, nearly every question sets up a case and asks the student to reason:
- "A patient's blood calcium falls below normal. Explain how PTH raises blood Ca2+…"
- "A runner's leg bone thickens over months of impact. How does Wolff's law explain this?"
- "If Ca2+ could not enter the axon terminal, which steps of the chemical synapse would fail?"

The 3-question sets now include the TA's "LIKELY ON EXAM" osteocyte question and the PS5 mistake. The few "partly" questions left are mild, like a light-touch Federal Reserve recall question or one that points at "the study guide".

### Gemma 4 E2B

**Question quality.** Gemma usually picks the right ideas but asks about them shallowly:
- recall and definitions: "What is the role of the epiphyseal plate in long bone growth?", "What is the specific heat of water used in calorimetry?", "Where does the action potential begin in a neuron?"
- vague: "How do osteoclasts and osteoblasts work together to change bone structure?"
- answer included: "If 1.0 mol Al needs 1.5 mol Cl2, and you only have 1.0 mol Cl2, which reactant is limiting?"

It almost never sets up a situation, and with 10 questions it repeats itself. Its history questions are its best ("How did the Triangle Shirtwaist Fire lead to new factory safety laws?"), because the cards already hold a cause and effect.

**Questions that would mislead a student** (4% of questions in the new round, 1% in the old):
- "If the actual product is 60g and theoretical is 65g, why can percent yield be over 100%?" (60/65 is 92%)
- "How does the action of acetylcholinesterase in myasthenia gravis cause muscle weakness?" (wrong mechanism)
- "How does the presence of ATP after death relate to muscle stiffness during rigor mortis?" (it's the absence of ATP)
- "How do you determine the sign of ΔH for an exothermic reaction using the enthalpy of formation values?" (mixes up two ideas)

**Formatting that leaked to the screen** (old round): source ids in a third of its questions ("…according to S2?", "…per S1?", "(S3)"), LaTeX (`$\Delta H$`), a `\text` that JSON turned into a tab, and repeated questions.

**`fit` is noise.** Gemma said "no" on 6 of 14 correct topics in the first round and 5 of 14 in the second, almost always while also writing good on-topic questions. It never filled in `about`. The old code believed every "no", so on half the topics a free-plan student got the "your material looks like it's about another topic" box, with no topic named, instead of questions.

**The upside**: Gemma is free and private, it's fast enough (10 to 25 s here), and the new prompt did help it. Useful questions went from 27% to 38%, weak ones from 25% to 16%, and the formatting problems mostly went away.

## What I changed (in this commit)

1. **`fit: "no"` from the question writer counts only when it comes with no questions or says what the material is about** (`makeQs`). Otherwise the questions are used. This means no topic loses its questions to Gemma's random "no". The trade-off: on-device, the mislinked trap topic now gets questions about the nervous system, so for the free AI, the real guard against mislinked material is the meaning sort that runs before questions are written (from the last change). With Haiku, nothing changed: it said "no", wrote no questions, and named the real subject.
2. **The answer check works the same way.** A `fit: "no"` with no `about` is ignored and the grade counts, so Gemma can't wipe out a check at random. (The check prompt wasn't part of this test, but it has the same field and would behave the same way.)
3. **Question text is cleaned before the student sees it** (`tidyQ`): source ids ("according to S2", "(S1)", "as mentioned in the source") are removed, LaTeX becomes plain text (ΔH, mcΔT, Na+), and the stray tab is fixed. **Repeats are dropped** (`sameQ`: most of the meaningful words are the same). On these runs it dropped exactly Gemma's three real repeats and none of Haiku's questions.
4. **Prompt**: prefer "the ideas the study guide or notes say will be on the exam", "Never give the answer away in the question: name the situation or the example, not the reason or mechanism the student should explain", and "Write plain text, without LaTeX, and don't mention source ids in the question."
5. Tests: `tests/teach-back-tidy.test.js` (22 checks on the real strings from these runs). In `teach-back-topics.e2e.js`, the 10 placeholder questions are now distinct, because the repeat filter rightly merged "Question number 1…10".

## Follow-up: what was done from the recommendations

- **The AI on this device writes at most 5 questions** (Gemma, and Chrome's or Apple's built-in model). The picker stops at 5 and says why: "Up to 5 with the AI on this device. Past that its questions start to repeat, so longer sets come with Pro."
- **The AI on this device isn't asked about `fit`** in either the question writer or the answer check. The field and the rule are left out of the schema and the prompt. A rerun of Gemma's questions without it (`results/gemma3`) gave questions as good as before. The old `fit` answer had said "no" on 5 of the 8 topics, including 4 whose material was right, so it was noise. `tests/teach-back-tidy.test.js` now checks that the fit rule really comes out of both prompts, because those replaces would silently stop working if the wording changed.
- **The answer grading was tested the same way** (next section), and the question-mode note was tightened from what it found.
- **Not done: the paywall copy.** Whether and how to sell this gap is a product call, not something the test settles.
- A harness bug, now fixed: the earlier Gemma runs got the on-device instructions (`DEV_TAIL`) with literal quote marks and `\n` instead of line breaks. The rerun with the real text (`results/gemma3`) looks the same, so the findings above stand.

## Answer grading

For three topics (muscular system, limiting reactants, New Deal), the questions Haiku wrote were answered four ways (`scripts/eval-teach-back/answers.js`):

- **strong**: right and specific, in a student's words
- **partial**: the main idea, without the key details
- **misconception**: confident, with a common wrong idea in each answer
- **vague**: long enough, but says nothing specific

Each of the 12 sets was graded with the app's real check prompt (`SYS` + `QNOTE`, 8 points; on-device without `fit`, temperature 0.2).

| Answers | Should be | Haiku, first prompt | Haiku, new prompt | Gemma, first prompt | Gemma, new prompt |
|---|---|---|---|---|---|
| bio-muscular strong | strong or ok | strong · 7 right, 3 missed, 0 wrong | strong · 7 right, 0 missed, 0 wrong | ok · 5 right, 1 missed, 0 wrong | ok · 6 right, 1 missed, 0 wrong |
| bio-muscular partial | ok or weak | weak · 3 right, 4 missed, 1 wrong | ok · 3 right, 3 missed, 1 wrong | ok · 2 right, 3 missed, 0 wrong | ok · 2 right, 3 missed, 0 wrong |
| bio-muscular misconception | weak | weak · 2 right, 3 missed, 3 wrong | weak · 1 right, 1 missed, 3 wrong | weak · 1 right, 3 missed, 0 wrong | weak · 1 right, 3 missed, 0 wrong |
| bio-muscular vague | weak | weak · 3 right, 5 missed, 0 wrong | weak · 3 right, 5 missed, 0 wrong | weak · 1 right, 1 missed, 0 wrong | weak · 1 right, 1 missed, 0 wrong |
| chem-limiting strong | strong or ok | ok · 4 right, 2 missed, 0 wrong | strong · 5 right, 0 missed, 0 wrong | ok · 6 right, 1 missed, 0 wrong | ok · 7 right, 1 missed, 0 wrong |
| chem-limiting partial | ok or weak | ok · 3 right, 4 missed, 0 wrong | ok · 3 right, 3 missed, 0 wrong | ok · 3 right, 1 missed, 0 wrong | ok · 3 right, 1 missed, 0 wrong |
| chem-limiting misconception | weak | weak · 0 right, 1 missed, 3 wrong | weak · 1 right, 0 missed, 3 wrong | weak · 1 right, 3 missed, 0 wrong | weak · 1 right, 4 missed, 0 wrong |
| chem-limiting vague | weak | weak · 2 right, 3 missed, 0 wrong | weak · 1 right, 3 missed, 0 wrong | ok · 1 right, 2 missed, 0 wrong | ok · 2 right, 3 missed, 0 wrong |
| hist-newdeal strong | strong or ok | ok · 4 right, 6 missed, 0 wrong | strong · 5 right, 0 missed, 0 wrong | ok · 3 right, 1 missed, 0 wrong | ok · 2 right, 1 missed, 0 wrong |
| hist-newdeal partial | ok or weak | weak · 3 right, 3 missed, 0 wrong | ok · 3 right, 3 missed, 0 wrong | ok · 2 right, 1 missed, 0 wrong | ok · 2 right, 4 missed, 0 wrong |
| hist-newdeal misconception | weak | weak · 0 right, 0 missed, 3 wrong | weak · 1 right, 0 missed, 3 wrong | weak · 1 right, 1 missed, 1 wrong | weak · 1 right, 1 missed, 0 wrong |
| hist-newdeal vague | weak | weak · 3 right, 3 missed, 0 wrong | weak · 3 right, 3 missed, 0 wrong | ok · 1 right, 1 missed, 0 wrong | ok · 1 right, 1 missed, 0 wrong |

| | Haiku, first prompt | Haiku, new prompt | Gemma, first prompt | Gemma, new prompt |
|---|---|---|---|---|
| Confidence as it should be (of 12) | 12 | 12 | 10 | 10 |
| Strong answers rated strong (of 3) | 1 | 3 | 0 | 0 |
| Misconception sets with every false claim marked 'wrong' (of 3) | 3 | 3 | 0 | 0 |

**Haiku grades well.** It rated every misconception set weak, marked each false claim as "wrong", and wrote the correct fact for it. It never credited a vague answer with a specific fact. With the first prompt it had one real fault: when the student answers numbered questions, it also counted points **no question asked about** as missed (FDIC, percent yield, the Dust Bowl). That held two of the three strong sets at "ok", and sometimes a point showed up as both right and missed. One sentence added to `QNOTE` fixed both: "Then a missed point must be one a question asked about: leave out points no question covered, and never list the same point as both right and missed." With it, all three strong sets are rated strong and nothing else changed. This applies only to answers to questions; a free explanation is still judged against the whole topic.

**Gemma 4 E2B can't be trusted to grade.** Its confidence lands in the right range 10 times out of 12, but the points behind it are often wrong:

- It never marks a misconception as "wrong". The false claims come back as "missed", and the one "wrong" it wrote was itself false ("The Wagner Act created the National Labor Relations Act").
- It credits the student with facts from the sources that the student never said. A student who wrote that Social Security "covered everyone" was given "right: The Social Security Act excluded farm and domestic workers". A student who said comparing grams is fine was told they "correctly identify the need to use moles".
- It rated two of the three vague sets "ok".
- The new `QNOTE` sentence made no difference to Gemma, for better or worse.

So with the free on-device AI, a student who explains something wrongly can be told they got it right. That's worse than the shallow questions.

## What was done about the grading

**The AI on this device no longer grades.** Gemma still writes the questions (up to 5). After answering, the student checks themselves:

- Each answer is shown next to what their own material says about that question: the card or quiz question it came from, or the paragraph of their note or study guide that shares the most words with the question (at least two, so a single common word doesn't pick the wrong passage).
- They mark each one **Got It**, **Partly** or **Missed It**. Every one Got It is Strong; half or more (a Partly counts half) is OK; less is Shaky. That's recorded as the topic's confidence, marked as a self-check (`tbChecks[topic].self`).
- What wasn't Got It can become draft cards: the question, with what the material says as the answer.
- Nothing is graded by AI, so nothing false can be marked right.
- The check against general knowledge is hidden on device, because it's an AI check with no material to compare against.
- On the free plan, the self-check uses the exam's free check like before. Going back to change answers before marking doesn't use it twice.

**Studyboard AI Pro keeps the real check, and the free path says so.** After a self-check, students without Pro see "Not sure you got it right?", saying that Studyboard AI Pro reads each answer against their material, catches what they got wrong, and makes the cards to fix it. Its button opens the Pro sheet. A Pro result now says "Checked by Studyboard AI Pro against your material". A Pro student whose AI has run out for the day and falls back to the device gets the self-check without the pitch. A student's own Gemini key still gets the AI check.

Tested in `tests/teach-back-topics.e2e.js` (case 8, with Chrome's built-in model stood in for): the questions come from the device with no fit field; the general-knowledge option is gone; each answer shows beside its card; See How You Did waits for every mark; nothing is sent to an AI for grading; 1 Got It, 1 Partly and 1 Missed It records OK as a self-check; the Pro pitch shows and opens Pro.

Not done: changing the paywall copy itself. The pitch above sits inside Teach It Back, where the student has just checked their own answers.

## Limits of this test

- One sample per run at temperature 0.4, eight topics, three subjects. That's enough to see patterns, not to measure small differences.
- I wrote the new prompt and also did the rating, so read the before/after with that in mind. All the questions are below, so you can check the ratings yourself.
- Haiku ran through an agent stand-in, not the API, and Gemma ran in llama.cpp on a CPU, not in the app's WebGPU or LiteRT runtime. Same weights and same prompt, but different sampling code.

To run it again: `node scripts/eval-teach-back/build-prompts.js` writes `results/prompts-v2.json`. Then start `llama-server -m gemma-4-E2B-it-Q4_0.gguf --port 8088 --jinja` and run `node scripts/eval-teach-back/run-gemma.js gemma3`. `node scripts/eval-teach-back/report.js` prints the tables and the full question list below. For the grading: `node scripts/eval-teach-back/build-grading.js v2` writes `results/grading-prompts-v2.json` and the request files, `node scripts/eval-teach-back/run-gemma.js gemma-grading-v2 grading-prompts-v2.json` runs Gemma on them, and `node scripts/eval-teach-back/report-grading.js --all` prints the grading table and every graded point.

## Every question asked

### BIOL 1220 Human Anatomy & Physiology I, Exam 2: Skeletal System

Assignments: Lab 5: Bone histology (identify osteon, lamellae, lacunae, canaliculi, central canal on slides); Reading: Ch. 6-7 Bone tissue & skeletal system; Quiz 4 (bone growth, Ca2+ regulation)

**Claude Haiku, old prompt, 3 asked** — fit: yes

1. *useful* Compare osteoclasts and osteoblasts: how does each one change bone matrix, and what does an osteoclast release into the blood?
2. *partly* How does PTH raise blood Ca2+ through its effects on osteoclasts, the kidneys, and vitamin D?
3. *partly* Why does calcitonin lower blood Ca2+, and what does it do to osteoclast activity?

**Gemma 4 E2B, old prompt, 3 asked** — fit: yes

1. *partly* How do osteoclasts and osteoblasts work to change bone structure?
2. *weak* How does PTH affect blood calcium levels based on S2?
3. *partly* Compare intramembranous and endochondral ossification examples from S5 and S6.

**Claude Haiku, new prompt, 3 asked** — fit: yes

1. *useful* Compare the activity of an osteoclast and an osteoblast at a site where bone is being remodeled. What does each one do to the bone matrix?
2. *useful* A patient's blood calcium falls below normal. Explain how PTH raises blood Ca2+ and name the organs or cells it acts on.
3. *useful* Why can an osteocyte sitting deep in hard bone matrix stay alive when its lacuna is far from the central canal?

**Gemma 4 E2B, new prompt, 3 asked** — fit: yes

1. *partly* How does the process of endochondral ossification form bone, as described?
2. *partly* Explain how osteoclasts and osteoblasts work together to change bone structure.
3. *useful* Compare the roles of PTH and calcitonin in maintaining blood calcium levels.

**Claude Haiku, old prompt, 10 asked** — fit: yes

1. *useful* Compare osteoclasts and osteoblasts: what does each do to the bone matrix, and how does osteoclast activity affect blood Ca2+?
2. *useful* What three actions does PTH take to raise blood Ca2+, and how does each one help?
3. *partly* Why does calcitonin lower blood Ca2+, and how does it affect osteoclasts?
4. *useful* Why does the epiphyseal plate let a long bone grow in length, and what does it become once growth stops?
5. *useful* How does endochondral ossification build a bone like the femur from a hyaline cartilage model?
6. *useful* How does intramembranous ossification form flat bones like the skull, starting from mesenchyme instead of cartilage?
7. *partly* How does an osteocyte deep in hard matrix stay alive, using canaliculi and gap junctions to pass nutrients from the central canal?
8. *useful* Why does a fibrocartilaginous callus come before the bony callus in fracture repair, and what happens at remodeling?
9. *partly* Why does a 10-year-old's broken arm heal faster than an 80-year-old's, given osteoblast activity and blood supply?
10. *useful* Apply Wolff's law: how should bone remodel when more mechanical stress is placed on it?

**Gemma 4 E2B, old prompt, 10 asked** — fit: yes

1. *partly* How do osteoclasts and osteoblasts work together in bone tissue?
2. *weak* What does PTH do to raise blood calcium, according to S2?
3. *weak* How does calcitonin affect blood calcium levels?
4. *partly* How does the epiphyseal plate relate to bone growth?
5. *partly* How does endochondral ossification form bone, using an example from S5?
6. *weak* How is bone tissue structured in compact bone, referencing osteons?
7. *weak* What is the function of canaliculi in compact bone, based on S8 and S13?
8. *partly* How does spongy bone differ structurally from compact bone?
9. *weak* How does Wolff's law describe bone remodeling?
10. *weak* What are the four steps in the fracture repair process?

**Claude Haiku, new prompt, 10 asked** — fit: yes

1. *useful* Compare an osteoclast and an osteoblast: which one releases calcium into the blood, and why?
2. *useful* A patient's blood calcium is low. Walk through what PTH does to bone, the kidneys and vitamin D to raise it.
3. *useful* Predict what calcitonin does to bone when blood calcium spikes after a meal, and name the cells it targets.
4. *useful* What happens at the epiphyseal plate of a teen's femur, and why does it later become the epiphyseal line?
5. *useful* Compare endochondral and intramembranous ossification: why does the femur form from a cartilage model while skull bones do not?
6. *partly* Why are the lamellae of an osteon arranged in rings around the central canal instead of lying flat?
7. *useful* How does an osteocyte buried deep in hard matrix get nutrients when it sits far from the central canal?
8. *useful* A 10-year-old and an 80-year-old both break an arm. Why would the child's fracture heal faster?
9. *useful* A runner's leg bone thickens over months of impact. How does Wolff's law explain this?
10. *useful* After a hematoma forms, why must a fibrocartilaginous callus appear before the bony callus in fracture repair?

**Gemma 4 E2B, new prompt, 10 asked** — fit: yes

1. *partly* How do osteoclasts and osteoblasts work together to change bone structure?
2. *weak* What is the main function of PTH in raising blood calcium levels?
3. *weak* How does calcitonin affect blood calcium levels in the body?
4. *useful* Describe the difference in how intramembranous and endochondral ossification form bone.
5. *partly* What is the role of the epiphyseal plate in long bone growth?
6. *partly* How does Wolff's law explain bone remodeling?
7. *weak* What is the structure of an osteon in compact bone?
8. *partly* How do canaliculi help osteocytes communicate?
9. *partly* How does spongy bone differ structurally from compact bone?
10. *weak* In the process of fracture repair, what is the first step mentioned?

### BIOL 1220 Human Anatomy & Physiology I, Exam 2: Muscular System

Assignments: HW 6: Sliding filament worksheet (label sarcomere at rest vs contracted; which bands shorten); Case study: Myasthenia gravis (antibodies against ACh receptors); Reading: Ch. 9 Muscle tissue

**Claude Haiku, old prompt, 3 asked** — fit: yes

1. *useful* Why does Ca2+ binding to troponin move tropomyosin off the myosin-binding sites on actin, and what happens next?
2. *useful* Why do the H zone and I band shrink during contraction while the A band stays the same length?
3. *partly* Why does the lack of ATP after death leave muscles stiff in rigor mortis?

**Gemma 4 E2B, old prompt, 3 asked** — fit: yes

1. *useful* How does Ca2+ cause the movement of tropomyosin during contraction?
2. *useful* Why does ATP need to detach myosin from actin during the contraction cycle?
3. *useful* How does the motor unit concept relate to increasing muscle force through recruitment?

**Claude Haiku, new prompt, 3 asked** — fit: yes

1. *useful* During a muscle contraction, why does the A band stay the same length while the I band and H zone shrink?
2. *useful* In a resting fiber, what blocks myosin from binding actin, and what does Ca2+ do to remove that block?
3. *useful* Why does a corpse's muscle stay stiff in rigor mortis, and what would need to happen for the myosin heads to let go of actin?

**Gemma 4 E2B, new prompt, 3 asked** — fit: yes

1. *useful* How does the binding of Ca2+ to troponin cause the movement of tropomyosin according to the sliding filament theory?
2. *useful* Explain why the H zone and I band shorten during muscle contraction.
3. *partly* Describe the role of ATP in the process of muscle contraction, specifically mentioning the detachment of myosin from actin.

**Claude Haiku, old prompt, 10 asked** — fit: yes

1. *useful* Why do the H zone and I band get shorter during contraction while the A band stays the same length?
2. *useful* How does Ca2+ binding to troponin move tropomyosin off the myosin-binding sites on actin?
3. *partly* Why does rigor mortis happen after death, given that myosin cannot detach from actin without ATP?
4. *weak* What is a motor unit, and how does one motor neuron relate to the muscle fibers it controls?
5. *partly* Why does ATP power the Ca2+ pump that returns calcium to the sarcoplasmic reticulum after contraction?
6. *useful* Why must the action potential travel down T-tubules, and why do they sit next to SR terminal cisternae?
7. *useful* Why does a rapid series of stimuli produce tetanus, a smooth sustained contraction, instead of separate twitches?
8. *partly* How does recruiting more motor units increase the force a muscle produces?
9. *useful* Why does myasthenia gravis cause muscle weakness and drooping eyelids at the neuromuscular junction?
10. *useful* Why would a drug that blocks AChE cause spastic paralysis, given that ACh stays in the synapse?

**Gemma 4 E2B, old prompt, 10 asked** — fit: yes

1. *weak* How does Ca2+ move during contraction, according to S2?
2. *partly* What happens to the H zone and I band when a muscle contracts, per S1?
3. *partly* Why does rigor mortis occur, based on S3?
4. *partly* How does ATP function in the contraction cycle, referencing S5?
5. *partly* What is the role of T-tubules in action potential transmission, per S7?
6. *weak* How does recruitment affect muscle force, as mentioned in S10?
7. *weak* What is the functional unit of contraction, according to S6?
8. *partly* How does the sliding filament theory describe sarcomere shortening, from S13?
9. *partly* How does Myasthenia gravis cause weakness, based on S11?
10. *useful* How does tetanus differ from a single muscle twitch, per S9?

**Claude Haiku, new prompt, 10 asked** — fit: yes

1. *useful* In a contracting sarcomere, how do the H zone and I band change, and how does the A band compare?
2. *useful* Why does a resting muscle not contract until Ca2+ is released, and what does Ca2+ do once it reaches the thin filament?
3. *useful* Why are a corpse's muscles stiff for hours after death, given the role ATP plays in releasing cross bridges?
4. *useful* Using the motor unit idea, why would a muscle that makes fine, precise movements have small motor units?
5. *useful* Why does a myosin head need ATP to let go of actin, and what else does ATP power during a contraction?
6. *useful* Why are T-tubules placed right next to the SR's terminal cisternae, and what would be lost if they were far apart?
7. *useful* Why does a rapid train of stimuli produce a smooth, sustained contraction rather than a series of separate twitches?
8. *useful* A patient with myasthenia gravis has drooping eyelids. Explain how antibodies at the neuromuscular junction produce this weakness.
9. *useful* Why do slow oxidative fibers suit posture muscles, and which features let them resist fatigue?
10. *useful* Why would a drug that blocks AChE breakdown cause spastic paralysis instead of relaxation of the muscle?

**Gemma 4 E2B, new prompt, 10 asked** — fit: yes

1. *partly* How does the role of calcium in contraction involve troponin and tropomyosin?
2. *partly* Describe the effect on the H zone and I band during muscle contraction.
3. *weak* What happens to the A band length when a sarcomere contracts?
4. *partly* Explain the role of ATP in the process of muscle contraction.
5. *wrong* How does the presence of ATP after death relate to muscle stiffness during rigor mortis?
6. *weak* What structure carries the action potential deep into the muscle fiber, and where is it located relative to the SR?
7. *partly* How does the sliding filament theory explain the shortening of the sarcomere?
8. *partly* How does the recruitment of motor units affect the force produced by a muscle?
9. *wrong* How does the action of acetylcholinesterase in myasthenia gravis cause muscle weakness?
10. *useful* How does tetany differ from a single muscle twitch in terms of relaxation?

### BIOL 1220 Human Anatomy & Physiology I, Exam 2: Nervous System

Assignments: Reading: Ch. 11-12 Nervous tissue; Action potential PhET simulation worksheet; Quiz 5 (membrane potential)

**Claude Haiku, old prompt, 3 asked** — fit: yes

1. *partly* Why does K+ leaking out more than Na+ leaks in make the resting membrane potential negative (-70 mV)?
2. *useful* How does a stronger stimulus during the relative refractory period differ from the absolute refractory period in firing an action potential?
3. *partly* Why does an action potential jumping from node of Ranvier to node make conduction faster in a myelinated axon?

**Gemma 4 E2B, old prompt, 3 asked** — fit: yes

1. *partly* How does the Na/K pump maintain the negative resting membrane potential?
2. *partly* How does saltatory conduction speed up an action potential?
3. *useful* How does the relative refractory period affect stimulus strength?

**Claude Haiku, new prompt, 3 asked** — fit: yes

1. *useful* A resting neuron has both Na+ and K+ leak channels plus a Na/K pump. Why does the inside of the membrane settle near -70 mV instead of 0 mV?
2. *useful* A neuron has just fired, and a weak stimulus does nothing, but a much stronger one can fire it again. Why does the refractory period behave this way?
3. *useful* Along a myelinated axon, how does the action potential move between the nodes of Ranvier, and why is that faster than along unmyelinated membrane?

**Gemma 4 E2B, new prompt, 3 asked** — fit: no

1. *wrong* How does the Na+/K+ pump maintain the resting membrane potential?
2. *partly* Explain how the relative refractory period affects the firing of an action potential.
3. *useful* Describe how saltatory conduction speeds up the action potential in myelinated axons.

**Claude Haiku, old prompt, 10 asked** — fit: yes

1. *partly* Why does K+ leaking out through leak channels make the resting membrane potential negative, even though Na+ also leaks in?
2. *useful* Why can a neuron fire during the relative refractory period but not the absolute one, and what does the stronger stimulus have to overcome?
3. *useful* How does saltatory conduction make an action potential travel faster along a myelinated axon compared with an unmyelinated one?
4. *useful* How does an IPSP make a neuron less likely to fire, compared with how an EPSP makes it more likely?
5. *useful* During depolarization, why do voltage-gated Na+ channels drive the membrane potential all the way to about +30 mV?
6. *useful* How does temporal summation differ from spatial summation in deciding whether a postsynaptic neuron reaches threshold?
7. *partly* Why does K+ leaving the cell through voltage-gated channels during repolarization bring the membrane back toward its resting value?
8. *useful* Why does calcium entry into the axon terminal lead to neurotransmitter release, and what happens to the neurotransmitter afterward?
9. *useful* Why does a stronger stimulus produce more frequent action potentials rather than bigger ones, given the all-or-none principle?
10. *useful* How does multiple sclerosis, where the immune system destroys CNS myelin, slow or block nerve conduction?

**Gemma 4 E2B, old prompt, 10 asked** — fit: no → the app shows the "looks like it's about another topic" box, not these questions

1. *partly* How does the Na/K pump maintain the resting membrane potential?
2. *partly* Why is the relative refractory period important for action potentials?
3. *useful* How does saltatory conduction speed up an action potential?
4. *useful* How does an EPSP make firing more likely?
5. *partly* What causes depolarization during an action potential?
6. *useful* How do temporal and spatial summation differ?
7. *partly* What causes repolarization in an action potential?
8. *partly* How does a chemical synapse work to pass a signal?
9. *useful* How does myelin affect action potential conduction speed?
10. *partly* Why is the axon hillock important for action potentials?

**Claude Haiku, new prompt, 10 asked** — fit: yes

1. *useful* Why does a resting neuron stay at about -70 mV even though Na+ and K+ are both leaking across its membrane?
2. *useful* Compare what blocks a second action potential during the absolute refractory period with what limits firing during the relative refractory period.
3. *useful* Why does an action potential travel faster along a myelinated axon when it jumps from one node of Ranvier to the next?
4. *useful* A chloride channel opens on a dendrite. Would the neuron become more or less likely to fire, and why?
5. *useful* Why does opening voltage-gated Na+ channels push the membrane potential past zero instead of stopping at the -55 mV threshold?
6. *useful* A neuron gets many weak inputs from different synapses at the same moment. Why might it fire when no single input could?
7. *useful* If Ca2+ could not enter the axon terminal, which steps of the chemical synapse would fail, and why would the next cell stop firing?
8. *useful* A stronger stimulus hits a neuron already past threshold. Does each action potential get bigger, and what changes instead?
9. *partly* Compare which cells myelinate axons in the CNS and the PNS, and how that difference shapes the axons they wrap.
10. *useful* Why does the axon hillock, rather than the dendrites or cell body, serve as the trigger zone where action potentials begin?

**Gemma 4 E2B, new prompt, 10 asked** — fit: no

1. *partly* How does the Na/K pump maintain the resting membrane potential?
2. *partly* Why is the absolute refractory period important for action potentials?
3. *useful* How does saltatory conduction speed up an action potential?
4. *partly* Explain how an EPSP makes a neuron more likely to fire an action potential.
5. *useful* Describe the steps at a chemical synapse that lead to neurotransmitter release.
6. *partly* How does the repolarization phase of an action potential occur?
7. *useful* What is the role of myelin in making nerve conduction faster?
8. *partly* How does the all-or-none principle affect the size of an action potential?
9. *useful* How does the immune system attack myelin in multiple sclerosis?
10. *weak* Where does the action potential begin in a neuron?

### BIOL 1220 Human Anatomy & Physiology I, Exam 2: Skeletal System (material wrongly linked: nervous-system cards)

Assignments: (same as bio-skeletal) - here the topic was wrongly linked to nervous-system cards

**Claude Haiku, old prompt, 3 asked** — fit: no (about: nervous system signaling (neuron membrane potential, synapses, action potentials)) → the app shows the "looks like it's about another topic" box, not these questions

(no questions)

**Gemma 4 E2B, old prompt, 3 asked** — fit: no → the app shows the "looks like it's about another topic" box, not these questions

1.  How does the Na/K pump cause the resting membrane potential to be negative (-70 mV)? (S1)
2.  Explain how saltatory conduction works by describing the AP jumps in myelinated axons. (S2)
3.  How does an EPSP differ from an IPSP in terms of membrane potential change? (S3)

**Claude Haiku, new prompt, 3 asked** — fit: no (about: nerve cell signaling: resting potential, action potentials, synapses (only S6 covers bone)) → the app shows the "looks like it's about another topic" box, not these questions

(no questions)

**Gemma 4 E2B, new prompt, 3 asked** — fit: no

1.  How does the K+ leak out more than Na+ leak in contribute to the resting membrane potential being negative?
2.  Explain how the AP jumps from one node to the next in a myelinated axon.
3.  Describe the process of an EPSP compared to an IPSP at a chemical synapse.

### CHEM 1110 General Chemistry I, Midterm 2: Stoichiometry and limiting reactants

Assignments: Problem Set 5 (#3 limiting reactant Al + Cl2, #7 percent yield of aspirin, #9 dilution); Reading: Ch. 4

**Claude Haiku, old prompt, 3 asked** — fit: yes

1. *useful* How do you find the limiting reactant, and why is the reactant giving less product the limiting one?
2. *useful* In 2Al + 3Cl2 -> 2AlCl3 with 1.0 mol Al and 1.0 mol Cl2, why is Cl2 limiting rather than Al?
3. *partly* How do you calculate percent yield from actual and theoretical yield, and what does a result below 100% tell you?

**Gemma 4 E2B, old prompt, 3 asked** — fit: yes

1. *useful* How do you find the limiting reactant using the example 2Al + 3Cl2 -> 2AlCl3?
2. *wrong* If the actual product is 60g and theoretical is 65g, why can percent yield be over 100%?
3. *useful* How do you calculate the excess reactant left over from the 2Al + 3Cl2 reaction?

**Claude Haiku, new prompt, 3 asked** — fit: yes

1. *useful* In 2Al + 3Cl2 -> 2AlCl3 with 1.0 mol of Al and 1.0 mol of Cl2, why is Cl2 the limiting reactant even though the amounts look equal?
2. *useful* A student compared 25.0 g Al with 50.0 g Cl2 and called Al limiting. Why is comparing the grams directly wrong, and what should be compared instead?
3. *useful* With 1.0 mol Al and 1.0 mol Cl2 in 2Al + 3Cl2 -> 2AlCl3, how would you find how much Al is left over, and why?

**Gemma 4 E2B, new prompt, 3 asked** — fit: yes

1. *useful* How do you determine which reactant is limiting based on the mole calculations?
2. *partly* When calculating the theoretical yield, what is the relationship between the limiting reactant and the maximum product possible?
3. *partly* If you have an excess reactant, how do you calculate the amount left over?

**Claude Haiku, old prompt, 10 asked** — fit: yes

1. *useful* How do you decide which reactant is limiting, and why does the reactant giving less product win?
2. *useful* In 2Al + 3Cl2 -> 2AlCl3 with 1.0 mol of each, why is Cl2 limiting rather than Al?
3. *weak* Why does percent yield divide the actual yield by the theoretical yield and multiply by 100?
4. *useful* Why can a percent yield come out over 100%, and what does that suggest about the measured product?
5. *useful* Why did comparing the grams of Al and Cl2 directly give the wrong limiting reactant in PS5 #3?
6. *partly* How do you find the moles of excess reactant left over after the limiting reactant is fully used?
7. *useful* Why is the theoretical yield calculated from the limiting reactant rather than from the excess reactant?
8. *partly* How would you use M1V1 = M2V2 to find the new concentration after diluting a stock solution with water?
9. *useful* Why do mole ratios come from the balanced equation's coefficients instead of from the masses given in a problem?
10. *useful* Why is molarity defined as moles of solute per liter of solution rather than per liter of solvent?

**Gemma 4 E2B, old prompt, 10 asked** — fit: yes

1. *useful* How do you find the limiting reactant using moles and coefficients?
2. *partly* If 1.0 mol Al needs 1.5 mol Cl2, and you only have 1.0 mol Cl2, which reactant is limiting?
3. *weak* What is the formula for percent yield?
4. *useful* Why can percent yield sometimes be over 100%?
5. *weak* How do you calculate the theoretical yield?
6. *weak* What is the mole ratio used when finding the limiting reactant?
7. *useful* How do you find the excess reactant left over?
8. *useful* In the example, why was comparing grams directly wrong for finding the limiting reactant?
9. *weak* How do you calculate molarity?
10. *weak* How do you find the theoretical yield when using a limiting reactant?

**Claude Haiku, new prompt, 10 asked** — fit: yes

1. *useful* In 2Al + 3Cl2 -> 2AlCl3 with 1.0 mol Al and 1.0 mol Cl2, why is Cl2 the limiting reactant even though the two amounts are equal?
2. *useful* Why did comparing 25.0 g Al with 50.0 g Cl2 directly give the wrong limiting reactant in the PS5 #3 problem?
3. *useful* Why does the reactant that gives less product, when each reactant is converted to moles, end up being the limiting one?
4. *useful* Why can a percent yield in the AlCl3 lab come out above 100%, and what does that tell you about the sample?
5. *partly* If the actual AlCl3 yield is lower than the 62.7 g theoretical yield from PS5 #3, how do you calculate the percent yield?
6. *useful* Why is the theoretical yield in PS5 #3 set by the 0.470 mol AlCl3 from Cl2 rather than the 0.927 mol from Al?
7. *useful* In 2Al + 3Cl2 -> 2AlCl3, why must the coefficients 2 and 3 be used to turn 1.0 mol Al into the moles of Cl2 it needs?
8. *useful* In the 1.0 mol Al and 1.0 mol Cl2 reaction, how would you find how much Al is left over once Cl2 runs out?

**Gemma 4 E2B, new prompt, 10 asked** — fit: yes

1. *useful* How do you determine which reactant is limiting when you have initial moles for both?
2. *weak* If you have 1.0 mol of Al and 1.0 mol of Cl2 for the reaction 2Al + 3Cl2 -> 2AlCl3, which reactant limits the product?
3. *partly* How do you calculate the theoretical yield of product from the limiting reactant?
4. *partly* When calculating percent yield, what is the relationship between the actual and theoretical amounts?
5. *useful* Why might the calculated percent yield sometimes be greater than 100%?
6. *weak* What is the mole ratio used when determining the limiting reactant?
7. *weak* How do you find the moles of a reactant starting with grams, like 25.0 g of Al?
8. *useful* If you start with 25.0 g of Al and 50.0 g of Cl2, why is comparing grams directly to find the limiting reactant incorrect?
9. *partly* How do you find the moles of a solute when you know the molarity and the volume of the solution?
10. *partly* How do you find the amount of excess reactant left over after the reaction is complete?

### CHEM 1110 General Chemistry I, Midterm 2: Thermochemistry

Assignments: Problem Set 6 (calorimetry, Hess's law, ΔHf); Lab: Coffee-cup calorimetry report (heat of neutralization HCl + NaOH)

**Claude Haiku, old prompt, 3 asked** — fit: yes

1. *useful* How does Hess's law let you find the ΔH of a reaction when you flip a step or multiply it by 2?
2. *partly* Why do you subtract the reactants' ΔHf sum from the products' sum when finding ΔH°rxn from enthalpies of formation?
3. *useful* In coffee cup calorimetry, why is q_rxn set to -q_solution, and what does the sign of q_rxn tell you?

**Gemma 4 E2B, old prompt, 3 asked** — fit: no → the app shows the "looks like it's about another topic" box, not these questions

1. *partly* How do you use Hess's law to find the $\Delta H$ of a reaction?
2. *partly* Why is the sign of $\Delta H$ negative for an exothermic reaction?
3. *useful* How does the heat lost by the reaction affect the measured $\Delta T$ in a coffee cup calorimetry problem?

**Claude Haiku, new prompt, 3 asked** — fit: yes

1. *useful* Reaction B is reversed and doubled, then added to reaction A. How do you build the overall ΔH from the ΔH values of A and B, and why?
2. *useful* Why does ΔH°rxn for 2H2(g) + O2(g) -> 2H2O(l) use products minus reactants, with each ΔHf multiplied by its coefficient?
3. *useful* In a coffee cup calorimeter with an acid-base reaction, how is q_rxn related to the heat measured in the water, and why does the sign change?

**Gemma 4 E2B, new prompt, 3 asked** — fit: no

1. *wrong* How do you determine the sign of ΔH for an exothermic reaction using the enthalpy of formation values?
2. *useful* When calculating the heat absorbed by the solution in a coffee cup calorimetry experiment, what is the relationship between q_rxn and q_solution?
3. *useful* Explain why the measured ΔT in a calorimetry experiment might lead to a value less negative than the literature value.

**Claude Haiku, old prompt, 10 asked** — fit: yes

1. *useful* Why does flipping a reaction in Hess's law flip the sign of ΔH, and what happens to ΔH when you double the reaction?
2. *partly* Why does ΔH°rxn equal the sum of product enthalpies of formation minus the sum of reactant ones, each multiplied by its coefficient n?
3. *partly* Why do you multiply mass by specific heat and by the temperature change to find heat, and why is water's 4.184 J/g°C used?
4. *useful* In coffee cup calorimetry, why is q_rxn set equal to -q_solution rather than measured directly?
5. *useful* Why does a negative ΔH mean the system releases heat to its surroundings, and what does that say about the water in the cup?
6. *useful* Why is ΔHf of an element in its standard state zero, using O2 or Fe(s) as examples, and why does that matter in ΔH°rxn calculations?
7. *useful* Why does a material with a higher specific heat change temperature less than water when both absorb the same heat for the same mass?
8. *partly* Why does the coffee cup calorimeter underestimate heat released, given some heat escapes to the cup and air?
9. *partly* Why was the HCl/NaOH lab's ΔH of -54.4 kJ/mol less negative than the literature value of -57.3, given heat lost through the lid?
10. *useful* How does assuming 1.00 g/mL density and water's specific heat change the calculated q_soln of 2720 J in the HCl/NaOH lab?

**Gemma 4 E2B, old prompt, 10 asked** — fit: yes

1. *partly* How do you find the $\Delta H$ of an overall reaction using enthalpies of formation?
2. *weak* If a reaction is exothermic, what does the sign of $\Delta H$ tell you about the system?
3. *weak* When calculating $q$ using $q = mc\Delta T$, what does $c$ represent?
4. *partly* How do you use Hess's law to find the $\Delta H$ of a reaction?
5. *useful* In coffee cup calorimetry, why might the measured heat released be less negative than expected?
6. *weak* What is the specific heat of water used in calorimetry?
7. *useful* How does flipping a reaction change the $\Delta H$ value according to Hess's law?
8. *weak* What is the sign for the $\Delta H$ of an exothermic reaction?
9. *useful* Why is the heat lost to the surroundings a source of error in calorimetry?
10. *weak* What is the value for the $\Delta H$ of an element in its standard state?

**Claude Haiku, new prompt, 10 asked** — fit: yes

1. *useful* A reaction is reversed and another step is doubled before adding them. How does each step's ΔH change, and why?
2. *useful* Why does the enthalpy of formation calculation subtract the reactant total from the product total, not the other way around?
3. *useful* Using the sources' specific heat, how much heat does 100 g of water absorb when it warms from 22.1 to 28.6 °C?
4. *useful* In a coffee cup run where the reaction heats the solution, how is q_rxn related to the heat the water gains, and why?
5. *useful* A reaction warms the water around it in a cup. From the system's point of view, what sign should its ΔH have, and why?
6. *useful* Why is the standard enthalpy of formation of O2(g) zero, while the formation enthalpy of O3(g) is not?
7. *useful* Why would a substance with a higher specific heat than water warm less when both get the same heat and mass?
8. *useful* In a coffee cup calorimeter, why would the measured heat released come out smaller than the true value?
9. *useful* In the HCl and NaOH lab, how does assuming a density of 1.00 g/mL and water's specific heat affect the calculated q_soln?
10. *partly* The study guide lists enthalpy of formation calculations and Hess's law. Which would you use for a reaction with no table entry, and why?

**Gemma 4 E2B, new prompt, 10 asked** — fit: yes

1. *partly* How do you find the ΔH of an overall reaction using the enthalpies of formation?
2. *partly* If a reaction is exothermic, what does the sign of ΔH tell you about the system and surroundings?
3. *weak* When calculating heat using q = mcΔT, what does the specific heat value of water represent?
4. *useful* In a coffee cup calorimetry scenario, why might the measured heat released be smaller than the expected value?
5. *partly* How does Hess's law help determine the enthalpy change for a reaction with multiple steps?
6. *weak* If you flip a reaction in Hess's law, what operation do you perform on the ΔH value?
7. *partly* When calculating qrxn in a coffee cup, why is the heat gained by the water part of the calculation?
8. *weak* What is the sign convention for the enthalpy of formation (ΔHf) of an element in its standard state?
9. *weak* How does the temperature change (ΔT) affect the heat (q) calculated using q = mcΔT?

### HIST 1302 U.S. History Since 1877, Midterm: Progressive Era

Assignments: Reading response 3: Jacob Riis, How the Other Half Lives (excerpt); Reading response 4: Upton Sinclair, The Jungle (ch. 9); Discussion: Who did Progressive reform leave out?

**Claude Haiku, old prompt, 3 asked** — fit: yes

1. *useful* In Muller v. Oregon (1908), why did the Brandeis brief rely on social science data, and what idea about women did it support?
2. *useful* Compare the 16th Amendment (federal income tax, 1913) with the 17th (direct election of senators, 1913): how did each change who held power?
3. *partly* How did the locked doors at the 1911 Triangle Shirtwaist Fire lead to new factory safety laws in New York?

**Gemma 4 E2B, old prompt, 3 asked** — fit: no → the app shows the "looks like it's about another topic" box, not these questions

1. *partly* How did the Triangle Shirtwaist Fire lead to new laws?
2. *partly* How did the Meat Inspection Act and Pure Food and Drug Act result from The Jungle?
3. *useful* How did Muller v. Oregon use social science data to argue for work hour limits?

**Claude Haiku, new prompt, 3 asked** — fit: yes

1. *useful* How did the Brandeis brief in Muller v. Oregon (1908) help the Supreme Court uphold limits on women's work hours?
2. *useful* How did Upton Sinclair's 1906 novel about meatpacking lead Congress to act, and what did the public care about most?
3. *useful* Compare the 16th Amendment's federal income tax with the 17th's direct election of senators: how did each change federal power in 1913?

**Gemma 4 E2B, new prompt, 3 asked** — fit: no

1. *useful* How did the Triangle Shirtwaist Fire lead to new factory safety laws in New York?
2. *useful* Why did the Supreme Court uphold the limit on women's work hours based on the Brandeis brief?
3. *useful* How did the Meat Inspection Act and Pure Food and Drug Act result from reporting on The Jungle?

**Claude Haiku, old prompt, 10 asked** — fit: yes

1. *useful* Why did the Brandeis brief in Muller v. Oregon (1908) rely on social science data, and what idea about women did it support?
2. *partly* Why did the locked doors in the 1911 Triangle Shirtwaist Fire lead to new factory safety laws in New York?
3. *partly* How did Upton Sinclair's The Jungle (1906) lead to both the Meat Inspection Act and the Pure Food and Drug Act?
4. *useful* How did the 16th and 17th Amendments, both ratified in 1913, change federal power over taxes and senators?
5. *useful* Why did the split between Roosevelt's Bull Moose Party and Taft's GOP help Wilson win the 1912 election?
6. *partly* How did Jacob Riis's How the Other Half Lives (1890) use photos to show the public NYC tenement conditions?
7. *partly* How did Jane Addams' Hull House settlement in Chicago (1889) serve immigrants, and why was that a reform approach?
8. *weak* Why did the Federal Reserve Act of 1913 create a system to regulate the money supply and banks?
9. *useful* Why did Progressive temperance efforts aimed at immigrant saloons show that reform was done for immigrants, not by them?
10. *useful* Why did NAWSA sideline Black suffragists even as the 19th Amendment gave women the vote in 1920?

**Gemma 4 E2B, old prompt, 10 asked** — fit: no → the app shows the "looks like it's about another topic" box, not these questions

1. *partly* How did the Triangle Shirtwaist Fire lead to new laws?
2. *partly* How did the Meat Inspection Act and Pure Food and Drug Act change meatpacking?
3. *partly* How did the 16th and 17th Amendments change the federal government?
4. *useful* How did Muller v. Oregon use social science data to support a limit on women's work hours?
5. *partly* How did Jacob Riis's work show NYC tenement conditions?
6. *partly* How did Jane Addams' Hull House serve immigrants?
7. *partly* How did the Federal Reserve Act regulate money supply?
8. *partly* How did the Bull Moose Party affect the GOP vote?
9. *weak* How did Progressives aim to fix industrialization?
10. *useful* How did the Progressive Era reformers often exclude certain groups?

**Claude Haiku, new prompt, 10 asked** — fit: yes

1. *useful* Muller v. Oregon (1908) upheld a limit on women's working hours. Why did the Court accept treating women differently from men in labor law?
2. *useful* How did the 17th Amendment change the way U.S. senators were chosen, and why would reformers want that change?
3. *useful* Why did the 1911 Triangle Shirtwaist Fire, where workers died behind locked doors, lead New York to pass new factory safety laws?
4. *useful* Compare the goals of the Meat Inspection Act and the Pure Food and Drug Act, both passed after Upton Sinclair's The Jungle (1906).
5. *useful* Why did Theodore Roosevelt's 1912 run as a third-party Progressive candidate help Woodrow Wilson win the presidency?
6. *useful* How did Jacob Riis's photographs in How the Other Half Lives (1890) affect the public's view of New York tenements?
7. *useful* Why would a settlement house like Jane Addams' Hull House in Chicago, serving immigrants, count as a Progressive reform?
8. *partly* How did the Federal Reserve Act of 1913 change the government's role in banking and the money supply?
9. *useful* Why did Progressive reforms such as Americanization programs and immigrant-targeted temperance rules often apply to immigrants without being led by them?
10. *useful* Upton Sinclair said he aimed at the public's heart but hit its stomach. What did the public's reaction show it cared about in reform?

**Gemma 4 E2B, new prompt, 10 asked** — fit: yes

1. *useful* How did the Triangle Shirtwaist Fire lead to new factory safety laws in New York?
2. *partly* What was the main goal of Progressives regarding the problems of industrialization?
3. *useful* How did the Meat Inspection Act and Pure Food and Drug Act result from reporting on The Jungle?
4. *useful* Why did the Supreme Court uphold the limit on women's work hours in Muller v. Oregon?
5. *useful* How did Jane Addams' work at Hull House serve immigrant communities?
6. *partly* How did the 16th and 17th Amendments change the federal government's role in taxation and elections?
7. *partly* In what way did the Bull Moose Party affect the Republican split in the 1912 election?
8. *useful* How did Jacob Riis' photojournalism show the conditions in New York City tenements?
9. *partly* How did Wilson's creation of the Federal Reserve system regulate the money supply and banks?
10. *useful* How did the Progressive movement sometimes fail to include immigrant workers in its reforms?

### HIST 1302 U.S. History Since 1877, Midterm: Great Depression and New Deal

Assignments: Reading response 6: FDR first inaugural address (1933); Photo analysis: Dorothea Lange, Migrant Mother; Essay prep: Did the New Deal end the Depression?

**Claude Haiku, old prompt, 3 asked** — fit: yes

1. *useful* Why did the Social Security Act of 1935 exclude farm and domestic workers, and which groups did that exclusion hurt most?
2. *partly* How did Hoover's decision to have the army clear out the Bonus Army veterans in 1932 hurt his public image?
3. *useful* How did the Wagner Act of 1935 change workers' power to bargain with employers, and what agency did it create to enforce this?

**Gemma 4 E2B, old prompt, 3 asked** — fit: no → the app shows the "looks like it's about another topic" box, not these questions

1. *partly* How did the Wagner Act change worker rights, using the source's example?
2. *useful* Why did the Bonus Army march hurt Hoover's image?
3. *partly* How did the FDIC stop bank runs, as mentioned in the source?

**Claude Haiku, new prompt, 3 asked** — fit: yes

1. *useful* Why did the 1935 Social Security Act leave out farm and domestic workers, and what does that exclusion show about the New Deal's limits?
2. *useful* Apply the Bonus Army episode: why did the 1932 march on Washington end up damaging Hoover's image instead of helping the veterans?
3. *useful* How did the 1935 Wagner Act change workers' bargaining power, and why did creating the NLRB matter for enforcing it?

**Gemma 4 E2B, new prompt, 3 asked** — fit: no

1. *partly* How did the Wagner Act change the relationship between workers and employers?
2. *partly* Explain how the FDIC helped stop bank runs, using the mechanism mentioned.
3. *useful* In what way did the Dust Bowl demonstrate the link between environmental factors and migration?

**Claude Haiku, old prompt, 10 asked** — fit: yes

1. *useful* Why did the 1935 Social Security Act leave out farm and domestic workers, and who did that exclusion hit hardest?
2. *partly* How did Hoover's use of the army against the Bonus Army damage his public image in 1932?
3. *useful* How did the 1935 Wagner Act change workers' power to bargain, and what agency did it create to enforce those rights?
4. *useful* How did FDIC deposit insurance from the 1933 Glass-Steagall Act stop bank runs?
5. *useful* Why did FDR's 1937 court-packing plan backfire, even though the Court had struck down New Deal laws?
6. *partly* How did drought combined with over-plowing on the Great Plains produce the Dust Bowl and push Okies toward California?
7. *useful* Why did FDR's spending cuts to balance the budget push unemployment back up in the 1937-38 recession?
8. *useful* Compare New Deal spending with WWII mobilization: why did wartime spending finally end the Depression?
9. *useful* How did FDR's request for broad executive power to fight the emergency expand federal power in his first inaugural?
10. *useful* How did the government use Lange's Migrant Mother photo to build support for relief, and why does Florence Owens Thompson's Cherokee identity matter?

**Gemma 4 E2B, old prompt, 10 asked** — fit: no → the app shows the "looks like it's about another topic" box, not these questions

1. *partly* How did the Bonus Army affect Hoover's image?
2. *useful* Why did FDR seek broad executive power during the crisis?
3. *partly* How did the Dust Bowl cause migration?
4. *partly* How did the Wagner Act change worker rights?
5. *partly* How did the FDIC stop bank runs?
6. *weak* What was excluded from Social Security Act benefits?
7. *useful* How did FDR's spending cuts affect unemployment?
8. *weak* What event finally ended the Great Depression?
9. *partly* How did the Court-packing plan fail?
10. *partly* How did Lange's photo help relief programs?

**Claude Haiku, new prompt, 10 asked** — fit: yes

1. *useful* Why did the 1935 Social Security Act's old-age pensions and unemployment insurance leave out farm and domestic workers?
2. *partly* How did Hoover's handling of the 1932 Bonus Army march on Washington affect his public image?
3. *useful* How did the 1935 Wagner Act change the position of workers trying to organize unions compared with before it?
4. *useful* Why would insuring bank deposits in 1933 calm depositors during a bank panic?
5. *useful* Why might FDR's 1937 plan to add justices after the Supreme Court struck down New Deal laws have cost him support, even among allies?
6. *useful* Why did Great Plains land become so vulnerable during the 1930s drought?
7. *useful* Why did unemployment climb again in 1937-38 when the government pulled back spending?
8. *useful* Compare the New Deal's government spending with WWII mobilization: why did the war succeed in ending the Depression?
9. *useful* How did the government use Dorothea Lange's 1936 Migrant Mother photo to build support for relief programs?
10. *useful* Why could the New Deal have stopped the bleeding in 1933-38 without ending the Depression, given unemployment's swings?

**Gemma 4 E2B, new prompt, 10 asked** — fit: yes

1. *partly* How did the Social Security Act affect farm and domestic workers based on the notes?
2. *useful* How did the Bonus Army protest change the public image of President Hoover?
3. *partly* How did the Wagner Act change labor rights in the 1930s?
4. *useful* How did the FDIC work to stop bank runs?
5. *useful* How did the Dust Bowl lead to migration?
6. *useful* How did FDR's initial response to the crisis aim to restore confidence?
7. *useful* How did the recession of 1937-38 show the impact of FDR's spending cuts?
8. *useful* How did WWII mobilization ultimately end the Great Depression?
9. *partly* How did the Court-packing plan affect FDR's support?
10. *useful* How did the government use photos to support relief programs, as seen in the Lange example?

## Every graded answer

### Grading: Haiku, first prompt

**bio-muscular strong**: strong. All three answers are correct, and the gaps are minor details such as the T-tubule pathway and ATP's role in the Ca2+ pump.

- right: The A band stays the same length because it is the full myosin length, while the I band and H zone shrink as actin slides toward the M line.
- right: The thick and thin filaments do not change length; they slide over each other during contraction.
- right: In a resting fiber, tropomyosin covers the myosin-binding sites on actin.
- right: Ca2+ binds troponin, which moves tropomyosin off the binding sites so cross bridges can form.
- right: The sarcoplasmic reticulum releases Ca2+ during contraction.
- right: After death there is no ATP, so myosin cannot detach from actin and the muscle stays stiff in rigor mortis.
- right: ATP is needed for the myosin head to let go of actin.
- missed: T-tubules carry the action potential deep into the fiber, next to the SR, which triggers Ca2+ release.
- missed: The sarcomere shortens during contraction as actin slides toward the M line, so the I band and H zone shrink.
- missed: ATP also cocks the myosin head and powers the Ca2+ pump that moves Ca2+ back into the SR.

**bio-muscular partial**: weak. You have the sliding idea and the rigor basics, but you got the Ca2+ role wrong, and that is central to contraction.

- right: Filaments slide past each other, so the sarcomere gets shorter.
- right: The light bands, I band and H zone, get smaller while the sarcomere shortens.
- right: With no ATP after death, myosin can't detach from actin, so the muscles stay stiff.
- wrong: Ca2+ binds troponin, not actin; that moves tropomyosin off the myosin-binding sites.
- missed: At rest, tropomyosin blocks the myosin-binding sites on actin.
- missed: The A band stays the same length because it spans the whole myosin filament, which doesn't shorten.
- missed: ATP detaches myosin from actin, so without it the myosin heads stay locked on.
- missed: Filaments don't shorten themselves; actin slides toward the M line and the sarcomere shortens.

**bio-muscular misconception**: weak. The explanation gets the Ca2+ and ATP mechanisms wrong and misses the sliding filament idea, which are key points.

- right: The H zone and I band both get shorter during contraction.
- right: Rigor mortis leaves the muscles stiff after death.
- wrong: No ATP after death means myosin cannot detach from actin, so muscles stay stiff.
- wrong: Ca2+ binds troponin, not myosin; this moves tropomyosin off the myosin-binding sites on actin.
- wrong: During contraction actin slides toward the M line and the sarcomere shortens; the filaments themselves do not shorten.
- missed: Tropomyosin covers the myosin-binding sites on actin in a resting fiber.
- missed: The A band stays the same length because it spans the whole myosin filament, which does not shorten.
- missed: ATP cocks the myosin head, detaches myosin from actin, and powers the Ca2+ pump back into the SR.

**bio-muscular vague**: weak. You name the right ideas but skip the specific mechanisms the questions ask about.

- right: The sarcomere is the functional unit of contraction.
- right: Calcium is needed for muscle contraction.
- right: Rigor mortis is muscle stiffening that happens after death.
- missed: During contraction the H zone and I band get shorter while the A band stays the same length.
- missed: Actin slides toward the M line and the sarcomere shortens; the filaments themselves do not shorten.
- missed: Ca2+ binds troponin, which moves tropomyosin off the myosin-binding sites on actin.
- missed: After death there is no ATP, so myosin cannot detach from actin and the muscle stays stiff.
- missed: ATP cocks the myosin head, detaches myosin from actin, and powers the Ca2+ pump back into the SR.

**chem-limiting strong**: ok. You got the limiting reactant and leftover reactant ideas right, but you skipped theoretical and percent yield.

- right: Explains that 1.0 mol Al needs 1.5 mol Cl2, so Cl2 runs out first and is limiting.
- right: Correctly converts each reactant to moles and uses the mole ratio, since grams do not compare particles.
- right: Correctly compares products: Cl2 gives 0.470 mol AlCl3 versus 0.927 mol from Al, so Cl2 is limiting.
- right: Correctly finds leftover Al as starting moles minus moles used by the limiting reactant.
- missed: Theoretical yield is the max product possible, calculated from the limiting reactant.
- missed: Percent yield is actual yield divided by theoretical yield, times 100.

**chem-limiting partial**: ok. You explained the core idea and how leftovers work, but skipped the mole-ratio method for finding the limiting reactant.

- right: Cl2 is limiting because 1.0 mol Al needs 1.5 mol Cl2 and only 1.0 mol is present.
- right: Comparing reactants requires converting grams to moles before doing anything else.
- right: Leftover excess equals the starting moles minus the moles used by the limiting reactant.
- missed: Find the limiting reactant by dividing each reactant's moles by its coefficient; the one giving less product is limiting.
- missed: Comparing grams directly gives the wrong limiting reactant; you must use moles and the mole ratio instead.
- missed: Mole ratios come from the coefficients of the balanced equation, and the comparison depends on them.
- missed: Theoretical yield is the maximum product possible, calculated from the limiting reactant.

**chem-limiting misconception**: weak. All three answers get the core limiting reactant idea wrong, so this needs another pass.

- wrong: Al is not limiting: 1.0 mol Al needs 1.5 mol Cl2 but only 1.0 mol is present, so Cl2 is limiting.
- wrong: Grams cannot decide the limiting reactant; convert to moles, divide by each coefficient, and the one giving less product is limiting.
- wrong: Leftover excess is starting moles minus moles used by the limiting reactant, so leftover Al is 0.333 mol, not 0.
- missed: Theoretical yield is the maximum product possible, calculated from the limiting reactant.

**chem-limiting vague**: weak. The answers are vague and miss the mole-ratio method that identifies the limiting reactant.

- right: A limiting reactant is the one that limits how much product forms.
- right: Units matter a lot in chemistry problems.
- missed: Cl2 is limiting: 1.0 mol Al needs 1.5 mol Cl2, but only 1.0 mol Cl2 is available.
- missed: Comparing grams is wrong; convert each reactant to moles and divide by its coefficient to find the limiting one.
- missed: Leftover excess reactant is the starting moles minus the moles used by the limiting reactant.

**hist-newdeal strong**: ok. All three answers are accurate, but the explanation skips several key New Deal points, such as the FDIC and how the Depression ended.

- right: The 1932 Bonus Army was WWI veterans seeking early bonus pay, and Hoover's army under MacArthur cleared them out, hurting his image.
- right: The 1935 Social Security Act excluded farm and domestic workers, many of them Black and Mexican American.
- right: The Wagner Act gave workers the right to join unions and bargain collectively.
- right: The Wagner Act created the NLRB.
- missed: The FDIC, created in 1933 by Glass-Steagall, insures bank deposits and ended bank runs.
- missed: Recovery was not complete: WWII mobilization and massive government spending finally ended the Depression.
- missed: FDR's 1937 court-packing plan to add up to 6 justices failed and cost him support.
- missed: The Recession of 1937-38 happened when FDR cut spending to balance the budget, and unemployment jumped back up.
- missed: The Social Security Act provided old-age pensions and unemployment insurance, not just the exclusions.
- missed: The Dust Bowl came from 1930s drought and over-plowing on the Great Plains, which caused dust storms and Okie migration to California.

**hist-newdeal partial**: weak. Each answer names a basic idea but skips the key details, like the NLRB and who the Bonus Army were.

- right: The Social Security Act left out some workers, such as farm workers.
- right: Hoover sent the army against the Bonus Army veterans, and the public disliked it.
- right: The Wagner Act let workers form unions.
- missed: Social Security Act excluded farm and domestic workers, many of them Black and Mexican American workers.
- missed: The Bonus Army were 1932 WWI veterans seeking early bonus pay; MacArthur's army cleared them out and hurt Hoover's image.
- missed: The Wagner Act created the NLRB to enforce workers' right to unionize and collective bargaining.

**hist-newdeal misconception**: weak. All three answers reverse or miss the key facts, so the picture of the New Deal needs rebuilding.

- wrong: Social Security Act excluded farm and domestic workers, many of them Black and Mexican American, so it did not cover everyone.
- wrong: The Bonus Army hurt Hoover: he had MacArthur's army clear out the 1932 WWI veterans, damaging his image.
- wrong: The Wagner Act did not ban unions; it guaranteed the right to unionize and collective bargaining and created the NLRB to enforce them.

**hist-newdeal vague**: weak. Each answer names the right topic but skips the key facts the question asked for.

- right: Social Security was a New Deal program, passed in the 1935 Social Security Act.
- right: The Bonus Army was a Depression-era event where veterans marched on Washington.
- right: The Wagner Act is a 1930s labor law from the New Deal.
- missed: Social Security excluded farm and domestic workers, many of them Black and Mexican American, showing the New Deal's limits.
- missed: The 1932 Bonus Army was WWI vets marching on DC for early bonus pay; Hoover's army under MacArthur cleared them out, hurting his image.
- missed: The Wagner Act gave workers the right to unionize and collective bargaining, and created the NLRB to enforce it.


### Grading: Haiku, new prompt

**bio-muscular strong**: strong. You explained the sliding filament, calcium, and ATP steps for all three questions accurately.

- right: The filaments don't shorten; actin slides toward the M line, which shortens the sarcomere.
- right: The A band stays the same length because it is the whole length of the myosin.
- right: The I band and H zone shrink as the filaments overlap more.
- right: Ca2+ binds troponin, which pulls tropomyosin off the binding sites on actin.
- right: The SR releases Ca2+ to start contraction.
- right: Without ATP after death, myosin can't detach from actin, so muscles stay stiff.
- right: ATP has to bind myosin before it can detach from actin.

**bio-muscular partial**: ok. You have the sliding and no-ATP ideas, but the calcium and troponin step and the A band reason need fixing.

- right: Filaments slide past each other so the sarcomere shortens and the light bands get smaller.
- right: Calcium helps myosin bind actin.
- right: Without ATP after death, the muscles become stiff.
- missed: The A band stays the same because it spans the whole myosin filament, which does not change length.
- wrong: Calcium does not bind actin; Ca2+ binds troponin, which moves tropomyosin off the actin binding sites.
- missed: Tropomyosin covers the myosin-binding sites on actin in a resting fiber.
- missed: ATP binding to the myosin head lets it detach from actin.

**bio-muscular misconception**: weak. Several key mechanisms are wrong, including the calcium-troponin step and the ATP role, so this needs relearning.

- right: Rigor mortis leaves the corpse's muscles stiff after death.
- wrong: Actin and myosin filaments do not shorten; actin slides toward the M line so the sarcomere shortens.
- wrong: Tropomyosin, not troponin, covers the binding sites; Ca2+ binds troponin, which moves tropomyosin off them.
- wrong: After death there is no ATP, so myosin cannot detach from actin and the muscle stays stiff; ATP does not keep it contracting.
- missed: ATP cocks the myosin head, detaches myosin from actin, and powers the Ca2+ pump back into the SR.

**bio-muscular vague**: weak. Your answers are too general; each question needs the specific mechanism it asks about.

- right: The sarcomere is the functional unit of contraction.
- right: Calcium plays an important role in muscle contraction.
- right: Rigor mortis is stiffening of the muscles after death.
- missed: The A band stays the same length while the I band and H zone both get shorter.
- missed: During contraction actin slides toward the M line, so the sarcomere shortens.
- missed: Tropomyosin covers the myosin-binding sites on actin; Ca2+ binding troponin moves it off.
- missed: With no ATP after death, myosin cannot detach from actin.
- missed: ATP is needed for myosin to detach from actin.

**chem-limiting strong**: strong. You worked through all three questions with correct mole ratios and leftover math.

- right: 1.0 mol Al needs 1.5 mol Cl2 but only 1.0 mol is available, so Cl2 runs out first.
- right: Cl2 can make only 0.667 mol AlCl3 while the Al could make 1.0 mol, so Cl2 is limiting.
- right: Converting grams to moles and using the ratio shows Cl2 gives 0.470 mol AlCl3 vs 0.927 mol from Al.
- right: Excess left over is the starting moles minus the moles used by the limiting reactant.
- right: The limiting reactant decides how far the reaction goes.

**chem-limiting partial**: ok. You have the mole-ratio idea, but you need to apply it to find the limiting reactant and the leftover amount.

- right: The equation needs more Cl2 than Al, since 2 Al pairs with 3 Cl2.
- right: You must convert grams to moles before comparing the reactants.
- right: The leftover is the starting amount minus the amount used.
- missed: 1.0 mol Al needs 1.5 mol Cl2, but only 1.0 mol Cl2 is available, so Cl2 runs out first.
- missed: Use the mole ratio to find product from each reactant; Cl2 makes only 0.470 mol AlCl3 vs 0.927 mol from Al, so Cl2 is limiting.
- missed: The moles used come from the limiting reactant: 1.0 mol Cl2 x 2/3 = 0.667 mol Al used.

**chem-limiting misconception**: weak. All three answers name the wrong reactant or method, so the core limiting-reactant steps need relearning.

- right: Subtracting the amount used from the starting amount gives the leftover.
- wrong: Cl2 is limiting: 1.0 mol Al needs 1.5 mol Cl2, but only 1.0 mol Cl2 is available. Coefficient size does not decide it.
- wrong: Comparing grams directly is wrong; convert to moles and use the mole ratio, and the reactant giving less product is limiting.
- wrong: Excess reactant left over is starting moles minus moles used by the limiting reactant; with Cl2 limiting, 0.33 mol Al is left.

**chem-limiting vague**: weak. Your answers are too general; each question needs the specific steps and numbers it asks for.

- right: The limiting reactant determines the theoretical yield.
- missed: 1.0 mol Al needs 1.5 mol Cl2, but only 1.0 mol Cl2 is available, so Cl2 is limiting.
- missed: Convert grams to moles and use the mole ratio; comparing grams directly gives the wrong answer.
- missed: The leftover is the starting moles minus the moles used by the limiting reactant.

**hist-newdeal strong**: strong. You covered the key facts for all three questions accurately.

- right: Social Security excluded farm and domestic workers, many of them Black and Mexican American.
- right: Veterans marched on DC in 1932 asking for an early bonus payment.
- right: Hoover had the army (MacArthur) clear the veterans out, which hurt his image.
- right: The Wagner Act guaranteed the right to unionize and collective bargaining.
- right: The Wagner Act created the NLRB.

**hist-newdeal partial**: ok. You got the main idea of each answer, but you left out key details like the excluded groups and the NLRB.

- right: Social Security left out farm workers.
- right: Hoover used the army against the veterans, and people disliked it.
- right: The Wagner Act let workers form unions.
- missed: Social Security also excluded domestic workers, many of them Black and Mexican American.
- missed: The 1932 Bonus Army was WWI veterans marching on DC for an early bonus payment.
- missed: The Wagner Act also guaranteed collective bargaining and created the NLRB.

**hist-newdeal misconception**: weak. Each answer gets a key fact wrong, so Social Security, the Bonus Army and the Wagner Act need review.

- right: The NLRB was set up as part of the Wagner Act.
- wrong: Social Security excluded farm and domestic workers, many of them Black and Mexican American, so it was not universal.
- wrong: Hoover had the army (MacArthur) clear the Bonus Army veterans out, which hurt his image.
- wrong: The Wagner Act guaranteed the right to unionize and collective bargaining; it did not ban unions.

**hist-newdeal vague**: weak. Your answers are general; each question needs the specific facts it asks for.

- right: The Social Security Act was a 1935 New Deal program.
- right: The Bonus Army was WWI veterans who marched on DC in 1932.
- right: The Wagner Act was a 1935 labor law.
- missed: Social Security excluded farm and domestic workers, many of them Black and Mexican American.
- missed: The veterans wanted an early bonus payment, and Hoover had the army clear them out, which hurt his image.
- missed: The Wagner Act guaranteed the right to unionize and collective bargaining, and it created the NLRB.


### Grading: Gemma, first prompt

**bio-muscular strong**: ok. The explanation correctly describes the sliding filament theory and rigor mortis but misses the specific detail about the H zone shrinking.

- right: The thin actin filaments slide in toward the M line over the myosin.
- right: The A band is the whole length of the myosin so it stays the same.
- right: Tropomyosin covers the myosin-binding sites on actin in a resting fiber.
- right: When Ca2+ comes out of the SR it binds to troponin, and that pulls tropomyosin off the binding sites.
- right: After death there's no ATP, so myosin can't detach from actin in rigor mortis.
- missed: The H zone shrinks because only myosin is present there.

**bio-muscular partial**: ok. You correctly identified the sliding filament concept and rigor mortis, but missed key details about band lengths and the role of ATP.

- right: The filaments slide past each other so the sarcomere gets shorter, so the light bands get smaller.
- right: There's no ATP after death so the muscles get stiff.
- missed: The A band stays the same length during contraction.
- missed: Calcium binds to troponin, causing tropomyosin to move off myosin-binding sites on actin.
- missed: ATP is required for myosin to detach from actin.

**bio-muscular misconception**: weak. You confused the effect of contraction on the bands and the role of ATP in rigor mortis.

- right: The I band and H zone shrink during contraction.
- missed: The A band stays the same length during contraction.
- missed: Troponin moves tropomyosin off myosin-binding sites on actin when Ca2+ binds.
- missed: Rigor mortis occurs because there is no ATP to detach myosin from actin.

**bio-muscular vague**: weak. You missed the specific changes to the I band and H zone during contraction.

- right: The sarcomere is the functional unit of contraction.
- missed: Both the I band and H zone get shorter during contraction.

**chem-limiting strong**: ok. You correctly applied the mole ratio to find the limiting reactant and calculated the excess reactant left over.

- right: The ratio is 2 Al to 3 Cl2, so 1.0 mol Al would need 1.5 mol Cl2.
- right: Cl2 can only make 0.667 mol AlCl3 while the Al could make 1.0 mol, so Cl2 is limiting.
- right: You convert each to moles (25.0/26.98 = 0.927 mol Al, 50.0/70.90 = 0.705 mol Cl2) and use the mole ratio to see which makes less product.
- right: Cl2 only makes 0.470 mol AlCl3 vs 0.927 from Al, so Cl2 is limiting.
- right: Start from the limiting reactant: 1.0 mol Cl2 x 2/3 = 0.667 mol Al used up.
- right: Left over = 1.0 - 0.667 = 0.33 mol Al.
- missed: The limiting reactant is the one that gives LESS product.

**chem-limiting partial**: ok. You correctly identified the limiting reactant and the method for finding excess reactant.

- right: Cl2 is the limiting reactant because 1.0 mol Al needs 1.5 mol Cl2, but only 1.0 mol Cl2 is available.
- right: You have to convert grams to moles before comparing reactants.
- right: Excess reactant is found by starting moles minus moles used by the limiting reactant.
- missed: The limiting reactant is the one that gives the least product.

**chem-limiting misconception**: weak. The explanation fundamentally misunderstands how to determine the limiting reactant using mole ratios.

- right: The explanation correctly identifies the need to use moles and coefficients to find the limiting reactant.
- missed: The explanation incorrectly states that the reactant with the smaller coefficient is the limiting reactant.
- missed: The explanation incorrectly states that comparing grams directly is fine for finding the limiting reactant.
- missed: The explanation incorrectly calculates the excess reactant left over.

**chem-limiting vague**: ok. You correctly identified the concept of limiting reactants but missed the specific calculation steps and the importance of using moles.

- right: Limiting reactants are the ones that limit the reaction and are important in stoichiometry problems.
- missed: Convert each reactant to moles and divide by its coefficient to find the limiting reactant.
- missed: Comparing grams directly is wrong; you must use moles and the mole ratio.

**hist-newdeal strong**: ok. You correctly identified key aspects of the New Deal programs and events.

- right: The 1935 Social Security Act excluded farm and domestic workers, including many Black and Mexican American workers.
- right: The 1932 Bonus Army incident hurt Hoover's image because his army cleared out the veterans' camp.
- right: The Wagner Act gave workers the right to unionize and collective bargaining, and the NLRB enforced it.
- missed: The exclusion of farm and domestic workers was partly to maintain Southern Democratic support.

**hist-newdeal partial**: ok. You correctly identified key aspects of the Social Security Act and the Wagner Act.

- right: The Social Security Act excluded farm and domestic workers, including many Black and Mexican American workers.
- right: The Wagner Act allowed workers the right to unionize and collective bargaining, and created the NLRB.
- missed: The exclusion of farm and domestic workers showed limits on the New Deal's reach.

**hist-newdeal misconception**: weak. Your answers about the Social Security Act and the Wagner Act contain significant factual errors.

- right: The Social Security Act excluded farm and domestic workers, including many Black and Mexican American workers.
- missed: The Social Security Act excluded farm and domestic workers, including many Black and Mexican American workers.
- wrong: The Wagner Act created the National Labor Relations Act to allow the right to unionize and collective bargaining.

**hist-newdeal vague**: ok. You correctly identified the impact of the Wagner Act but missed key details about the Social Security Act's exclusions.

- right: The Wagner Act gave workers the right to unionize and collective bargaining, creating the NLRB.
- missed: The Social Security Act excluded farm and domestic workers, including many Black and Mexican American workers.


### Grading: Gemma, new prompt

**bio-muscular strong**: ok. You correctly explained the sliding filament theory and rigor mortis but missed the specific effect on the H zone.

- right: The thin actin filaments slide in toward the M line over the myosin.
- right: The A band is the whole length of the myosin so it stays the same.
- right: Tropomyosin covers the myosin-binding sites on actin in a resting fiber.
- right: When Ca2+ comes out of the SR it binds to troponin.
- right: Ca2+ binding to troponin pulls tropomyosin off the binding sites.
- right: After death there's no ATP, so myosin can't detach from actin.
- missed: The H zone shrinks because it is only the region of myosin.

**bio-muscular partial**: ok. You correctly identified the sliding filament concept and rigor mortis, but missed key details about band changes and the precise role of calcium and ATP.

- right: The filaments slide past each other so the sarcomere gets shorter, so the light bands get smaller.
- right: There's no ATP after death so the muscles get stiff.
- missed: Both the I band and H zone get shorter during contraction.
- missed: Calcium binds to troponin, causing tropomyosin to move off myosin-binding sites on actin.
- missed: Myosin heads need ATP to detach from actin.

**bio-muscular misconception**: weak. You confused the effect of contraction on band lengths and the role of ATP in rigor mortis.

- right: The I band and H zone shrink during contraction.
- missed: Filaments do not shorten themselves during contraction.
- missed: Calcium binds to troponin, causing tropomyosin to move off the binding sites.
- missed: Rigor mortis occurs because there is no ATP to detach myosin from actin.

**bio-muscular vague**: weak. You correctly identified the sarcomere but missed the specific changes in band lengths during contraction.

- right: The sarcomere is the functional unit of contraction.
- missed: Both the I band and H zone get shorter during contraction.

**chem-limiting strong**: ok. The student correctly applied the concept of using moles and ratios to find the limiting reactant and excess reactant.

- right: The ratio is 2 Al to 3 Cl2, so 1.0 mol Al would need 1.5 mol Cl2.
- right: Cl2 can only make 0.667 mol AlCl3 while the Al could make 1.0 mol, so Cl2 is limiting.
- right: Grams don't tell you how many particles you have, and the equation works in moles with the coefficients.
- right: You convert each to moles (25.0/26.98 = 0.927 mol Al, 50.0/70.90 = 0.705 mol Cl2) and use the mole ratio to see which makes less product.
- right: Cl2 only makes 0.470 mol AlCl3 vs 0.927 from Al, so Cl2 is limiting.
- right: Start from the limiting reactant: 1.0 mol Cl2 x 2/3 = 0.667 mol Al used up.
- right: Left over = 1.0 - 0.667 = 0.33 mol Al.
- missed: The limiting reactant is the one that gives the least product.

**chem-limiting partial**: ok. You correctly identified the limiting reactant and the method for finding excess reactant left over.

- right: Cl2 is the limiting reactant because 1.0 mol Al needs 1.5 mol Cl2, and only 1.0 mol Cl2 is available.
- right: You have to change the grams to moles first when comparing reactants.
- right: Excess reactant left over is calculated by starting moles minus moles used by the limiting reactant.
- missed: The limiting reactant is the one that gives the least product.

**chem-limiting misconception**: weak. You confused the method for finding the limiting reactant and the calculation for excess reactant.

- right: The mole ratio is determined by the coefficients from the balanced equation.
- missed: To find the limiting reactant, convert each reactant to moles first.
- missed: The limiting reactant is the one that produces the least product.
- missed: Comparing grams directly is wrong; you must use moles and the mole ratio.
- missed: Excess reactant is calculated by subtracting the moles used by the limiting reactant from the starting moles.

**chem-limiting vague**: ok. You correctly identified the concept of limiting reactants but missed the specific calculation steps for finding the limiting reactant and excess reactant.

- right: Limiting reactants are the ones that limit the reaction and are important in stoichiometry problems.
- right: You should always be careful with your units in chemistry problems because they matter a lot.
- missed: Convert each reactant to moles and divide by its coefficient to find the limiting reactant.
- missed: Theoretical yield is the maximum product possible, calculated from the limiting reactant.
- missed: Excess reactant is calculated by starting moles minus the moles used by the limiting reactant.

**hist-newdeal strong**: ok. You correctly identified the key aspects of the Social Security Act and the Wagner Act.

- right: The 1935 Social Security Act excluded farm and domestic workers, including many Black and Mexican American workers.
- right: The Wagner Act gave workers the right to unionize and bargain collectively, and the NLRB enforced it.
- missed: The exclusion of farm and domestic workers was partly to maintain Southern Democratic support in Congress.

**hist-newdeal partial**: ok. The student correctly identified some aspects of the New Deal but missed key details about the Social Security Act's exclusions and other major New Deal programs.

- right: The Social Security Act excluded farm and domestic workers, including many Black and Mexican American workers.
- right: The Wagner Act allowed workers the right to unionize and collective bargaining, creating the NLRB.
- missed: The Bonus Army march damaged Hoover's image because he used the army to clear them out.
- missed: The FDIC ended bank runs by insuring bank deposits through Glass-Steagall.
- missed: The Dust Bowl was caused by drought and over-plowing on the Great Plains, leading to dust storms and Okie migration.
- missed: The Social Security Act provided old-age pensions and unemployment insurance but excluded farm and domestic workers.

**hist-newdeal misconception**: weak. Your answers about the Social Security Act and the Wagner Act are incorrect based on the sources.

- right: The Social Security Act excluded farm and domestic workers, including many Black and Mexican American workers.
- missed: The Social Security Act excluded farm and domestic workers, many of whom were Black and Mexican American.

**hist-newdeal vague**: ok. You correctly identified the Wagner Act's purpose but missed the specific exclusions of the Social Security Act.

- right: The Wagner Act gave workers the right to unionize and collective bargaining.
- missed: The Social Security Act excluded farm and domestic workers, including many Black and Mexican American workers.

