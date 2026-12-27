# UI Polish Pass, Round 4 (December 2026)

A fourth pass over the newest version of the app, aimed at order, reading and finding your way around. It had 50 changes, each built and each shown before and after for review.

Most styles live in `src/css/107-polish-*.css` (one file per area, loaded last, one marked block per change). Each change was built as its own commit named for its number, and each rejected one was undone in its own commit.

**Review status (Dec 27):** all 50 reviewed. 37 approved; 13 rejected and undone (listed at the end). Eight of the approved ones (1, 2, 11, 23, 27, 32, 35 and 39) were changed to follow the review's comments, noted on each.

## Board (7)
1. **Show one shortage number, not three.** One screen says how short you are three ways: 38h of work against 18h of study time, “10h 30m short by Dec 4”, and “about 3h short by Sat, Nov 28”. Each covers different dates, but nothing explains that. Now: The red tag beside Time Today is the only number, and it says the date it covers. Open it to see the details and the Make Today 8h button. The banner is now plain words. *Changed in review:* The tag says how short you are and by when. Click it for a dropdown with the figures behind it (the work due, the time until then and the next 7 days) and the ways to make room, with their buttons. See Every Deadline opens the full list.
2. **Save solid blue for the main action.** Nine buttons on the Board are solid blue: Make a Plan, Add, Lecture Capture, Start a Focus, Make Today 8h, Reflect twice, Use It on This Paper and +. Nothing stands out as the thing to do. Now: Only Start a Focus and + are solid blue. The rest are outlined, so the main action stands out. The tab you’re on stays blue. *Changed in review:* Main buttons (Add, Lecture Capture, Mark Done and the rest) are solid blue again. Only the buttons in Heads Up and in notices are outlined.
4. **Stop the day strip cutting off its ends.** The strip opens with its first tile sliced in half. The last tile squeezes “Day ends 11:00 PM” to “Day en…”. Now: The strip opens on a whole card, and the last card has room for “Day ends 11:00 PM”.
5. **Line up the text in Do This Next.** The title, time and research chip share one left edge. The reasons and next step start 11px further right, so the card looks slightly crooked. Now: The reasons and next step start at the same edge as the title.
6. **Space out the notices at the top.** The Notices button touches the banner above it, with no gap at all. On a phone, Not This Week also sits alone on its own line. Now: There’s a gap between each notice. On phones, Not This Week sits beside Make a Plan.
7. **Left-align Heads Up buttons on phones.** The text is left-aligned but the buttons are centred, so each row’s buttons start in a different place. Now: The buttons start at the same edge as the text above them.
8. **Show due dates in Full Ranking.** Each row ends in a raw score such as 3901, 45 or 22, which means nothing to a student. Most rows show no due date. The link’s “(1)” also differs from the count badges beside it. Now: Each row shows when it’s due instead of a score, and the Waiting count is a badge like the ones beside it.

## Task Board (2)
10. **Put card details in the same order.** The due date comes first on some cards and after High, At risk or the task type on others. You have to hunt for it on each card. Now: Details always go in the same order: due date, type, hours, then High or At risk.
11. **Tell High and At risk apart.** High is a priority you set. At risk is a warning from the app. They look the same. Now: High is a plain outline with a flag. At risk keeps its colour, so the two don’t look alike. *Changed in review:* It reads “At Risk”, in title case. The tiles at the top of Grades are in title case too.

## Calendar (7)
14. **Fix the overlapping title on short events.** A one-hour event with a two-line name has its second line sliced through and sitting on top of the time. Now: The name stays on one line and ends in “…” if it’s too long. The full name still shows when you point at it.
17. **Make the Schedule legend match the blocks.** The legend shows a lecture as solid blue. Real lectures have a coloured top and a white body, in the course’s colour. Tutorials look the same as lectures, though the legend says otherwise. Now: Each legend swatch is a small copy of its block. Tutorials now have a pale top, so they look different from lectures. The swatches are grey because a class takes its course’s colour.
19. **Sort the timeline by due date.** Under each course the rows look shuffled: Nov 28, Dec 2, Nov 27, Nov 29. They follow a start date the chart doesn’t show. Now: Tasks under each course go in order of due date, so the markers step down and to the right.
20. **Open the timeline on what’s coming.** Almost half the chart opens on past days (boxed), while final exams run off the right edge. Now: The timeline opens three days before today, and the rest of the space shows what’s coming up. The Today button goes to the same spot.
21. **Match the Depends On key to its line.** The key shows a solid grey line. The chart draws a dashed red arrow. Now: The key is now a short dashed red arrow, like the ones on the chart.
23. **Match the phone Schedule and Due Dates headers.** Neighbouring tabs use different arrows, title sizes and button places. Schedule also shows the 25th twice, one right above the other. Now: Schedule and Due Dates start with the same row: arrow, date, arrow, button. The repeated “WED 25” heading is gone. *Changed in review:* On Due Dates, the row with the month and arrows sits under the course filter and Print.
24. **Fix the bar heights in the Crunch chart.** Bars are drawn too tall for the scale. The week labelled 81h reaches about 90h on a computer and 96h on a phone. The bars ignore the space set aside for the dates below them. Now: Bars line up with the grid lines. The 81h week now reads 81h on computers and phones.

## Courses and Grades (8)
25. **Don’t colour Due Fri like a warning.** The due pill uses the course colour, so for a red course “Due Fri” looks just like “1 late”. The same date is also shown above it as “Nov 27”. Now: “Due Fri” is a plain grey tag, so red only means late. The date isn’t repeated after the task name.
26. **Make the bar under the grade show the grade.** The bar under 82% is less than half full, because it shows how much of the course is marked. It reads as a wrong grade. Now: The bar fills to 82%, with a small mark at the 85% goal.
27. **Explain the two marks on grade bars.** Every bar on Grades has a thin black tick and a hollow marker. They are the pass mark and your goal, but nothing says so. Now: A small key above the list names the two marks: Pass Mark and Your Goal. *Changed in review:* The course list has a heading line, By Course, and the key is at the end of it instead of floating over the first bar.
28. **Give the Pass Mark card the right numbers.** The card reads “50% F · 3 pts to goal”. The 3 points are to the 85% target, not the pass mark, and F looks like your grade. The same gap then appears twice more below. Now: The card says “50%” and “You’re 32 pts above it”. The gap to your goal shows once, beside Target Grade.
29. **Split Still to Mark into two lists.** A midterm written on Nov 16 sits with a final that’s weeks away, and all of them say Add Mark. Now: There are two lists. Waiting for a Mark has the Add Mark button, and Coming Up just shows dates.
30. **Make the Grades page shorter to get around.** Grades is 4,221px long on a computer and about 5,800px on a phone, with no way to jump. Waiting for a Mark, the part you act on, is near the bottom (boxed). Now: Waiting for a Mark sits right under your courses. Everything else is in three tabs: Now, Forecast and History. Nothing was removed.
31. **Show one GPA forecast.** The page gives 2.62 now, 2.54 projected and “likely 2.62”. The two forecasts disagree. Now: There’s one forecast, 2.62, with its likely range, and it’s the same number everywhere. I kept this one because it uses your usual marks for each type of work.
32. **Tidy the course page’s side column.** The instructor is listed twice. The hours card has no heading or icon, unlike every card around it. Now: The instructor’s name shows once, in Teaching Team. The hours card has a heading and icon like the cards around it. *Changed in review:* The instructor is back in the page header, as before. The hours card keeps its heading and icon.

## Review and Writing (6)
33. **Sit flashcard text on the ruled lines.** Lines run through or just under the words on study cards. On deck covers the red line crosses the title. Now: Words sit on the ruled lines, and deck titles start below the red line.
34. **Label the bar on deck tiles.** The bar shows how much of the deck you know, but only a hover says so. It can be red on a deck with nothing due, which looks like a problem. Now: The bar says what it means, like “48% known”, and it’s one colour for every deck.
35. **Use compact deck rows on phones.** A deck card is about 217px tall and a course card 134px. Six decks take more than one full screen of scrolling. Every tile also repeats Share and Archive. Now: Each deck is a short row, about the height of a course card, so four fit where two did. Open, Share and Archive are in the “…” menu. *Changed in review:* Quizzes, concept maps, presentations and papers in Writing Studio are the same short rows. The cards inside a study group keep their tiles. Second review: on phones the score and "New" stamps are off the small covers (the line beside them says it), the quiz clipboard is a whole one of normal shape, and it and the presentation's screen sit in the middle of their box.
36. **Say things once on the deck page.** Known, due and new appear in the header and again right below. There are also two Study buttons. Now: The numbers show once in the header, with one Study button that says how many cards are due.
38. **List only real papers in Writing Studio.** Study credits and a calculus assignment show up as papers to write. Now: The list shows essays, reports, drafts and projects. Add a Paper brings in anything else, and each card’s “…” menu can hide it.
39. **Use one style for Free and Pro tags.** Tags switch between small letters and capitals, and between pills and corner stickers. In dark mode the green ones stay bright and pull your eye. Now: Free uses are one green tag and PRO is one orange tag. Both have a darker version for dark mode. *Changed in review:* Tags are in title case: “1 Free This Term” and “Pro”.

## Notes and Groups (1)
41. **Fix hints that say the wrong thing.** On a computer, Notes says “tap to edit”. Group Files says “Tap Add File at the bottom right”, but that button is just a +. Now: On a computer the hint says “click”. The empty card has its own Add File button.

## Whole app (6)
44. **Use one look for “selected”.** The chosen option is solid blue, navy, white, pale blue or outlined, depending on the control. Now: Page tabs stay solid blue. Every smaller switch now looks the same: a grey track with the chosen option raised in white.
45. **Lead with Mark Done on the task sheet.** Edit is the main button, and Mark Done is plain. One line holds four time figures, and “Draft: not started” sits over “stage 3 of 5”. Now: Mark Done is the main button. The time line leads with what’s left, and the rest is under Details. The writing row says Start the Draft.
46. **Put your own work first in search.** Searching “exam” gives a French flashcard first, then a list of app features. Your ten matching tasks, including four final exams, are below the fold. Now: Your tasks come first, then events, notes, files and flashcards. Actions are last.
47. **Add quick dates to New Task.** Setting a due date always means opening the date picker. Reminder also says Default twice, once in the hint and once in the box. Now: Today, Tomorrow, the course’s next class and Next Monday are one press each. The reminder box says what the default is. (The picture has a course chosen, so Next Class shows.)
49. **Give Settings rows one icon style.** Rows mix emoji, a glowing orb and no icon at all, so titles start at different places. Some descriptions end in a period and some don’t. One reads “Mochi the Sprout Mochi”. Now: Every row has the same line icon in the same spot, and short descriptions don’t end in a period. “Mochi the Sprout Mochi” is fixed too.
50. **Keep Cancel in one place.** Cancel sits beside Save in Edit Task but on the far left in Rough Week, where Edit Task has Delete. Now: Cancel is always just left of the main button, and Delete stays on the far left.

## Rejected in review (undone)
These were rejected in review, and their changes were taken back out. They should not come back in later passes.
- **3. Bring Do This Next onto the first phone screen.**
- **9. Keep the mascot off buttons on tablets.**
- **12. Hide 11:59 PM when it’s just the default.**
- **13. Start every calendar on the same day.**
- **15. Let class blocks show their full time.**
- **16. Keep the “now” line off the room name.**
- **18. Mark today the same way everywhere.**
- **22. Give month events the same look as tasks.**
- **37. Quiet the repeats in Writing Studio.**
- **40. Don’t let red mean two things in Groups.**
- **42. Drop the single Groups tab on phones.**
- **43. Name pages after their menu item.**
- **48. Write focus routines in words.**
