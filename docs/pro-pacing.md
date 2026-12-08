# How often the free plan meets Pro

This is the reasoning behind `src/js/99-pro-pace.js` and the free-use suggestions. The semester simulation (`tests/student-sim.e2e.js`) checks the result. It does not simulate purchases; it reports exposure against the targets below.

## What the evidence says

| Finding | Source | Strength |
|---|---|---|
| Freemium apps convert a median 2.1% of downloads to paid in 35 days (hard paywalls 10.7%) | RevenueCat, State of Subscription Apps 2026 | Benchmark |
| Education is the slowest category to convert: only 28.5% of conversions happen on day 0, and 23.5% of education trials start 31+ days after install | RevenueCat 2026 (Education); Adapty SOIS 2026 | Benchmark |
| Every top app with a transaction rate above 5% showed at least one paywall per user. Users typically see about 2 before buying. On average only 56% of users ever see one; the recommendation is 85% or more | Superwall, top 25 apps | Vendor data, correlational |
| One well-run app caps its paywall at once a week per user; more frequent paywalls can cost free-user retention | Superwall (FitnessAI example) | Single example |
| Annoyance builds up over months: in a 21-month field experiment, usage fell steadily as interruptions rose, and the long-run effect was about 3x what a one-month test showed | Goli et al., Pandora ad load (QME 2025) | Rigorous, ads not paywalls |
| Cutting interruptions can raise long-run revenue | Google, "Focusing on the Long-term" (KDD 2015) | Rigorous, ads |
| Trying premium first, then dropping to free, converts better than a hard lock | Koch & Benlian 2017; Zhang & Duan 2025 (680k users, longer trial beat shorter) | Experiments |
| Exam weeks bring buying intent, but an aggressive exam-week paywall drew anger and a ranking drop | Knowt, May 2026 (third-party estimate) | Anecdote |

No published study tests a specific weekly cap or cooldown against churn. The numbers below are judgement built on the sources above.

## The rules

1. **Reach almost everyone, at a moment that matters.** Pro is suggested where it helps:
   - Fix This Grade when a course is 5+ points under its goal.
   - The Writing Studio for the highest-weight paper coming up.
   - Quiz Me before an exam.
   - Mock Exam and Solve in the plan's rows.
   - Teach It Back on study sessions.

   Target: 85% or more of free students meet a Pro suggestion or paywall during a term (Superwall).
2. **A free taste comes first.** Each suggestion offers the free use while there is one. After it's spent, the same moment may show Pro itself ("up:" kinds) at most once a week, and each feature at most once in 60 days. Together that gives about 2 Pro views per student per term at the moments that matter (Superwall's "about twice before buying").
3. **A cap on what the app shows by itself:**
   - At most 1 suggestion a day and 3 in any 7 days. This is looser than the one-a-week paywall cap because most of these are free uses, not paywalls.
   - A Not Now quiets that kind for 14 days and every kind for 3 days.
   - What shows today keeps showing today, so a row doesn't blink.
4. **Nothing the student opens is held back.** Tapping a Pro feature always works, or shows the Pro sheet.
5. **No sales pitch inside a crunch.** The existing rules stay in force:
   - No offers within 2 days of an exam or in Exam Mode.
   - No pitch for a day after a Pro sheet.
   - The review prompt stays quiet after a paywall.
6. **Measure in the long run.** The simulation reports for free students:
   - Reach.
   - Suggestions per student-week.
   - The most suggestions in a day and in 7 days.
   - The share shown on days with work due.
   - Not Now counts.

   In production, judge any change by retention and complaints as well as conversion, over months (Pandora; Duolingo's guardrails).

## Round 2: the paywalls students weren't reaching

In the first rerun, every free student met a suggestion, and 78.6% reached a Pro sheet, all of them through Writing Studio. Mock Exam, Quiz Me and the other AI features never led to Pro. A student without device AI who tapped them was sent to "Set Up AI", a setup screen with no mention of Pro, so the moment they wanted the feature most was spent on a chore. Three changes, each at a moment the student chose or that the term itself creates:

1. **AI setup leads with Pro.** When a feature (Mock Exam, Quiz Me, Solve and the rest) opens AI setup on the free plan, the top of the sheet says "Use Mock Exam now, no setup", with See Pro; free setup is still right below. This adds no new interruption: the student already asked for the feature. A ready-made answer at the point of intent beats a lock (Koch & Benlian; Zhang & Duan).
2. **Finals season, once a term.** When the first final is 3 to 14 days away, Heads Up offers the free Mock Exam if it's unused, or Pro once it's spent: unlimited Mock Exams and Studyboard AI Pro. A final means an exam with "final" in its title, or else each course's last exam, 2 or more within 14 days and 7 weeks or more into the term. The row is paced like the others. It doesn't show within 3 days of a Pro sheet or in exam week itself (Knowt's backlash came from pitching during exams), and Not Now ends it for the term. In education, most purchases come late, not on day 0 (RevenueCat: 28.5% on day 0), and finals are the term's highest-need moment.
3. **The free paper goes on the first real paper.** Papers known to be under 5% are skipped, so the term's biggest paper, usually later, is the one that meets Pro.

## Sources
- RevenueCat, State of Subscription Apps 2026: https://www.revenuecat.com/blog/growth/subscription-app-trends-benchmarks-2026.md and https://www.revenuecat.com/state-of-subscription-apps-2026-education
- Adapty, education benchmarks: https://adapty.io/blog/education-app-subscription-benchmarks/
- Superwall: https://superwall.com/blog/app-monetization-two-important-metrics-you-probably-arent-tracking
- Goli, Huang, Reiley, Riabov (Pandora): https://arxiv.org/abs/2412.05516v1
- Google, Focusing on the Long-term: https://research.google/pubs/pub43887/
- Koch & Benlian 2017: https://link.springer.com/article/10.1007/s12525-016-0236-z
- Zhang & Duan 2025: https://pmc.ncbi.nlm.nih.gov/articles/PMC12217587/
