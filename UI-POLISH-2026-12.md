# UI Polish Pass, December 2026

This branch has 126 UI fixes (numbered 1–140; 14 were rejected in review and undone, listed at the end), found by going through every tab, sub-view and dialog. Each screen was checked at desktop (1440×900) and phone (390×844) sizes, in light and dark mode, with the sample data and with an empty account. Each fix was checked in a screenshot after the change.

Most fixes that aren't part of one feature live in `src/css/104-polish-*.css` (one file per area, loaded last). The rest are in the feature's own file.

## Board (27)
1. **"How much of X is left?" check-in on phone.**
   - Before: about 190px tall: a two-line question, a sub-line and a 2×2 grid of answers. It sat over every tab for a minute.
   - Now: one question line and a tight 2×2 grid of the full answers (Almost Done, About Half, More Than I Thought, Barely Started), each with its time on the same line, about 145px tall.
   - Changed in review: the first version used one-word answers (Almost / Half / More / Barely), which weren't clear.
2. **Exam Mode card on phone, line breaks.** It broke mid-phrase ("In about 3 / hours 9:00 AM"). Now "Exam Mode · 9:00 AM" is on one line and "In about 3 hours" on the next.
3. **Exam Mode card on phone, long names.** A long exam name was cut off mid-letter. It now ends in "…".
4. **Exam Mode card on desktop.** A "·" now separates the countdown from the time.
5. **Exam Mode "Also coming up" line.** Its links were 32px boxes, so a wrapped line had big gaps. They now flow as normal text.
6. **Do This Next on exam day.** It no longer offers Plan My Prep, which only showed a "nothing left to plan" message.
7. **Do This Next study card on phone.** The title and tags were indented 38px from an empty column. They now sit flush with the card.
8. **Do This Next buttons on desktop.** "Test Yourself" now matches the width of the button above it.
9. **Today's Plan rows.** The "Why" and time columns line up from row to row.
10. **Plan footer tabs (Free Time, Calendar…).** The open tab now shows in the accent colour with an underline.
11. **Plan footer at 1440px.** The tabs now fit on one line; "How This Is Ranked" used to drop onto a second line.
12. **Small X buttons.** They were raised square boxes beside pill buttons. They are now quiet round buttons with a hover fill.
13. **Empty Board and Task Board.** The buttons in each row now share one height, corner radius and text size.
14. **Same empty states on phone.** The main button is full width, with the other two side by side under it.
15. **Empty Task Board columns.** Each column now says what goes in it, inside a dashed drop area.
16. **Archive link.** It is one left-aligned line next to its icon.
17. **Task Board with no tasks.** The "Drag cards between columns" hint is hidden.
18. **"Did you take …?"** The question mark no longer wraps onto a line of its own.
19. **"…are on the Task Board".** "Task Board" is now a link that opens it.
20. **Day strip.** It no longer says "Your day" twice; the second part reads "It starts at 7:00 AM".
21. **Phone tap areas.** "Why" and "Change" now have 44px tap areas, without moving anything.
22. **Reflect.** A score with nothing measured showed a lone "–" beside an empty bar. It now says "None yet".
23. **Exam Prep chooser.** Cancel moved to the right.
24. **Task checklist.** Checkboxes are 18px and lined up with their text, rows are 40px, and rows highlight on hover.
25. **Task editor.** The "Log time" label now matches the other labels and reads "Log Time".
26. **Set Up Your Semester.** "Not now" → "Not Now".
27. **Notices on phone.** The Crunch card's icon now sits level with its title.

## Calendar and Courses (28)
33. **Timeline task names.** Cut-off names show in full on hover.
34. **Month grid, event chips.** They now match task chips in font, height, corners and spacing.
35. **Month grid, cut-off chips.** Task and event chips show their full name on hover.
36. **Month grid, overflow.** "+1" now reads "+1 more", and it darkens on hover.
37. **Schedule month bar.** The month view's top bar now joins the grid, like the week view's.
38. **Schedule blocks.** Squeezed blocks show their full name on hover.
39. **Print agenda, order.** The "Exams and quizzes this week" box is in date order.
40. **Print agenda, course names.** Identical "Final Exam" lines now show their course.
41. **Print agenda, zeros.** The printed page uses the app's digit font, not slashed zeros.
42. **Crunch, grammar.** "1 of 24 tasks have no time estimate" → "has".
43. **Crunch, hint.** "tap a week for details" no longer runs into its heading.
44. **Crunch, panel style.** "How to Read This" now matches the panel above it.
46. **Course cards at 1024px.** The course code stays on one line, and class times shorten with "…".
47. **"Next:" line.** It says "Today" or "Tomorrow" instead of the date.
49. **Grades on phone, buttons.** The icon buttons are 40px.
50. **Grades on phone, rings.** Each course ring lines up with its course name.
51. **Grade forecast wording.** "on other" → "on other work".
52. **Best Use of Your Next Hour, on phone.** The points-per-hour value moved onto the title line, so the details no longer wrap to four lines.
53. **Study Days heatmap.** Its day-name column is no longer see-through.
54. **Course tabs in dark mode.** The selected tab (Overview / Grades / Classes) is now visible.
55. **Marks tabs in dark mode.** The selected Marks / Breakdown / Outlook / What If tab is now visible.
56. **Mark chips.** They are all the same width.
57. **Fix This Grade.** The icon no longer touches its label.
58. **Outlook.** Sentences that ran together are now on separate lines.
59. **What If on phone.** The Solve button no longer drops onto its own line.
60. **Writing Studio with few papers.** A hint explains what shows up there.
61. **Empty-state buttons, size.** The second and third buttons now match the main one's size and colour.
62. **Empty-state buttons, shape.** The pill-shaped secondary buttons now share the main button's rounded-corner shape.

## Review (26)
63. **Deck cards, button row.** On a card with an "Exam Today" chip, the buttons now line up with the cards beside it.
64. **Deck cards, chip.** The "Exam Today" chip no longer sticks out on the left.
65. **Archive buttons.** Every Archive button in the app (Flashcards, Quizzes, Notes and Courses) shows the same archive-box icon instead of a folder.
66. **Phone labels.** Buttons that were all labelled "Import" now read "Share" or "Join".
67. **Phone summary line.** The line under "45 cards due" can wrap, so the exam link stays visible.
68. **Phone week dots.** They sit beside the daily goal, with day letters and checkmarks.
69. **Phone review buttons.** Start Review, Listen and Review Options share one row.
70. **Phone, "All caught up".** Review Options was a lone unlabelled icon. It now shows its words at full width.
71. **Tablet and small laptop.** The review buttons no longer break onto two lines or run past the card's edge.
72. **Daily goal ring.** "0 / 20" stays on one line.
73. **Study and quiz progress bars.** They have a visible track from the start.
74. **Session summary, spacing.** The gap between the two notes is even.
75. **Session summary, goal.** It reads "6 / 20", matching the hero.
76. **Quiz cards.** The footer no longer repeats the question count. It reads "From <deck>", with the full name on hover.
77. **Delete Deck.** The link is label-sized, with a 44px tap area.
78. **Deck menu.** Every item's text starts at the same point.
79. **Enter a Code.** The placeholder looks like a hint, not a typed code.
80. **Share dialog.** The "I made this myself" checkbox lines up with the first line of its text.
81. **Rehearse.** The − and + buttons sit next to the time.
82. **Rehearse.** The "Time Goal" label matches the other labels.
83. **Taking a quiz.** The title, progress bar and Quit share the question card's column.
84. **Quiz results.** The missed-questions list is centred under the score card.
85. **AI quiz results.** The missed-questions heading reads "Missed Questions" instead of "Review".
86. **Mastery bars.** Screen readers announce them now.
87. **Review Options sheet.** Its title matches its button.
88. **Recently Deleted.** "Empty Bin" and "Done" are the same height.

## Notes, Companion, Groups, Focus, Calculator, Search (19)
91. **"Work in Progress" label.** It is now a small status pill.
92. **Empty Recents panel.** It shows an icon and "No Chats Yet".
94. **Archive count.** The label reads "1 note" instead of "1 notes".
95. **Note colour swatches.** They have proper names, tooltips and a selected state.
96. **Notes board corner buttons.** They have 44px tap areas on touch screens.
97. **Whiteboard zoom buttons.** They are bigger on touch screens.
98. **Whiteboard templates in dark mode.** The previews are visible.
99. **Export list.** Cut-off rows show the full note on hover.
100. **Focus timer help text.** It lines up with its heading.
101. **Groups share card.** It is no longer stretched across the whole desktop screen.
102. **Note dropdowns.** Their arrows are back.
103. **"(Default)".** The capitalisation is consistent.
104. **Small print on notes in dark mode.** It is readable.
105. **Empty Wardrobe.** It says "Nothing On Yet" and what to do next.
106. **New Chat.** The duplicate link is gone on desktop.
107. **Small tap targets.** Chat and Wardrobe tabs and Search's settings link are bigger.
108. **Search "Ask About" chips.** They fade at the edge instead of being cut off.
109. **Search placeholder on phone.** It is shorter and no longer cut off.
110. **"Clear Search".** It no longer wraps on phone.

## Settings, Style Shop, navigation, first run, email pages (26)
112. **On/off settings.** They show a real switch instead of a "go to" arrow.
113. **Settings row emoji.** Three rows that had no emoji now have one.
114. **Autopilot settings.** Their labels are in Title Case.
115. **"Import from Another App".** It is capitalised the same everywhere.
116. **Backup import row.** It has a clear label and a description.
117. **Two-choice rows on phone.** Rows like Light or Dark wrap, with equal-size buttons.
118. **Long sheet titles.** They shrink to fit on one line, and fit again when you switch section.
119. **Restore-backup times.** They no longer break mid-time.
120. **Pro price cards.** They line up at the top. The Quarterly card no longer says "Renews every 3 months" (its "/ 3 months" price and the store terms say so).
122. **Sign-in legal links.** Terms and Privacy flow as normal text.
123. **Start a New Term checkbox.** Its label is "Save Final Grades to Past Terms", with the hint on its own line.
125. **Style Shop header on phone.** It is less crowded.
126. **"Your Look Now" tiles on phone.** They form an even two-column grid, with room between the words and each tile's right edge.
127. **PRO tags on Build Your Look tiles.** They are no longer clipped at the corner.
128. **Settings search.** The selected tab fades when it has no matches.
129. **Settings search results on phone.** Section titles no longer run into the result above.
131. **Focus ring on the side nav.** It is visible against the navy background.
132. **Focus ring on coloured title bands.** It is visible there too.
133. **"How long did it take?" bar in dark mode.** It used colour names that don't exist, so it was a white box with unreadable buttons. It now uses the real theme colours.
134. **Check-in card on phone.** The title no longer runs into its hint.
135. **notification-keys.html.** Buttons use the right font. The main button is 44px tall and the small Copy buttons 36px.
136. **Email pages, grey text.** The grey footer text was too faint to pass contrast checks. It is darker now.
137. **Email pages, code box.** The code is centred.
138. **Reauthentication email.** The big gap above its footnote is gone.
139. **change-email.html.** Long email addresses wrap.
140. **Dismiss buttons.** Their screen-reader labels say "Not Now" in Offers, Exam Prep, Do This Next and Autopilot.

## Rejected in review and undone (14)
These were in the first version of the branch. They were turned down in the before/after review and their code was taken back out.

- 28. **Timeline month names.** A month name that didn't fit at the edge was clipped ("nber 2026"). It now hides instead.
- 29. **Timeline, dates scrolled off screen.** A task whose date was off screen showed a half marker and a clipped label under its "← Nov 27" pointer. Only the pointer shows now.
- 30. **Timeline, past-due pointers.** They are red, like the markers they stand in for.
- 31. **Timeline, left edge.** Markers there are either drawn whole or replaced by a pointer, never cut in half.
- 32. **Timeline, today's line.** The red line no longer shows through the date label beside it.
- 45. **Grade precision.** Every grade shows at most one decimal (71.96% → 71.9%). Near a letter cutoff it rounds down, so the number still matches its letter.
- 48. **Coach / Print / Options buttons.** They now line up with the tabs beside them.
- 89. **Companion page bubble.** The mascot's bubble sits beside its face instead of over its name and bio.
- 90. **Companion chat box.** The check-in no longer covers it.
- 93. **Chat area without AI set up.** It no longer stretches to fill the window.
- 111. **Settings category icons in dark mode.** Unselected icons are visible.
- 121. **Red confirm buttons in dark mode.** Their text is readable.
- 124. **Phone tab bar.** It is no longer see-through.
- 130. **Mascot bubble on phone.** It moves aside instead of covering the Add button.

## Open questions
- **Overlaps on desktop after loading.** For up to a minute after the app opens, the mascot's greeting bubble and the "How much is left?" bar sit over plan rows. Fixing this needs a design decision on where they should go.
- **Two "How long did it take?" prompts.** Finishing a task can show two of these at once: the check-in card and the older bar. Which one to keep is a product call; `tests/plan-fixes.e2e.js` expects the bar.
- **Smaller things seen but not fixed:**
  - A deck page shows "24% known · 6 due · 2 new" twice.
  - Overlapping blocks in the Schedule week view squeeze to "MA…".
  - An open note in the top-left corner sits under the board's buttons. A fix broke `tests/note-toolbar.e2e.js`, so it was taken out.
  - Dialogs put Cancel on different sides.
  - On phone, the "Calendar" and "Review" labels in the bottom nav sit close together.
