# UI Polish Pass, Round 3 (December 2026)

A third pass over the newest version of the app, after the round-2 fixes. It has 110 fixes, each checked at desktop and phone sizes and each shown before and after for review. None of them re-does a fix that was rejected in the first round (see `UI-POLISH-2026-12.md`).

Most fixes that aren't part of one feature live in `src/css/106-polish-*.css` (one file per area, loaded last). The rest are in the feature's own file.

**Review status (Dec 21):** all 110 fixes reviewed. 105 approved; 50, 56, 80, 89 and 93 rejected and undone (listed at the end). Approved fix 64 was changed to follow a review note, and 89 was replaced with the change asked for in review.

## Board, Plan, Schedule, Due Dates, Crunch and Weekly Review (22)
1. **Linked row no longer boxed in.** The task sheet's Linked row picked up Last Look's list style (both used the class lk-list), so its chips sat in a stray box with a thick left edge, and several links would stack in a column. Last Look's rules now apply only to its own list, so the chips sit in the row beside "Linked".
2. **Weekly Review headings in Title Case.** Section headings were in sentence case ("What got done", "Time studied", "Dates that passed", "Next week", "Exams and quizzes coming up") while "2 Moves for Next Week" in the same sheet, and every other sheet, uses Title Case. They are Title Case now.
3. **Weekly Review course dots beside the title.** Each row's course dot was centred on the title and course line together, so it sat beside the gap between them, or beside the second line of a wrapped title. It now sits level with the title's first line; the title keeps its 44px tap height.
4. **Crunch hint says click on a computer.** The Coming Weeks hint said "tap a week for details" with a mouse. On a computer it now says "click a week for details"; phones and tablets still say tap (as Review's hints do since round 2).
5. **Schedule notices say Click on a computer.** The week's notice said "Tap a class to change just this week" with a mouse (and the month's said "Tap a day to see it", and an availability block's tooltip "Tap to change"). On a computer they now say Click; phones keep Tap.
6. **Event length written like the rest of the app.** An event's sheet showed its length as "1 h 30 min" (a class as "50 min"), while the day strip, Today's Plan and Schedule blocks all write "1h 30m". It now reads "1h 30m" / "50m".
7. **Where Is This Taken? in Title Case, chip matches.** "Where is this taken?" was the only sentence-case label in the task sheet, and the chip under the From Home / In Person / Not Sure buttons read "In person". The label is Title Case and the chip matches the button it describes (In Person, Not Sure, Take-Home; also the Take-Home tag on Do This Next).
8. **On the Calendar chips match the task sheet.** The exam rows' chips read "In person" / "Not sure", while the task sheet's buttons for the same thing read In Person / Not Sure. They now match.
9. **Pace multiplier uses ×.** The Why list said "about 0.8x your estimate" (also the estimate hint and the "took 3h, against your 2h estimate" note), while Crunch ("6.8×") and the estimate helper ("1.4× your own estimates") use the times sign. All now use ×.
10. **Depends On list tells same-named tasks apart.** Under Other courses, three "Final Exam" entries differed only by date. Each task there now names its course ("Final Exam · PSYC 1010 (Dec 14)"). (Image shows the menu opened as a list.)
11. **No Group By switch over an empty Task Board.** With no tasks and no courses, Group By None / Course still sat above "Let's Set Up Your Term", grouping nothing. It shows once there is something to group (phones already hid it).
12. **Wrap Up Today headings in Title Case.** The sheet is titled "Wrap Up Today", but its headings read "What got done", "Still open from today", "First thing tomorrow", "On my mind" (and the plan row "Wrap up today"). They are Title Case now, like the sheet title and the rest of the app.
13. **Crunch's How to Read This says click on a computer.** The help said "Tap a day or a week for details" with a mouse (the Coming Weeks hint above it already said click after fix 4). On a computer it now says Click; phones and tablets keep Tap.
14. **Estimate Times says click on a computer.** The Estimate Times sheet opened with "Tap a time or the suggestion" on a computer. It now says Click there; phones and tablets keep Tap.
15. **Repeat Until sits under Repeat.** Choosing a Repeat option showed its Repeat Until date below Grade Weight, with an unrelated field between the choice and its end date. Repeat Until now appears straight under the Start Date / Repeat row.
16. **New Event's repeat fields match the task sheet.** The event sheet said "Repeats" and "Until" where the task sheet says Repeat and Repeat Until; its "optional" hint dropped onto a line of its own, and the weekday buttons touched the label under them. The labels now match the task sheet, the hint sits beside its label, and the repeat block has the sheet's usual spacing.
17. **Prep Plan box in Title Case.** The exam sheet's box read "Prep plan" beside an "Open Prep Plan" button (and the same box reads "Exam Prep" before a plan exists). It now reads Prep Plan.
18. **Crunch week sheet: no "busiest day is none".** For a week with nothing due, the sheet said "About 0m of work and deadline pressure against 21h of study time. The busiest day is none at 0.0×." It now says "No work or deadline pressure, with 21h of study time." and leaves out the busiest-day sentence when there is no busiest day. Busy weeks read as before.
19. **Weekly Review: One Gentle Idea.** Fix 2 put the Weekly Review headings in Title Case; the last one, "One gentle idea", was still sentence case. It now reads One Gentle Idea.
20. **Weekly Review card title in Title Case.** The board card read "Last week in review" / "Your week in review" beside See My Week / Not Now / Skip This Week and among Title Case cards (Heads Up, Exam Mode). It now reads Last Week in Review / Your Week in Review.
21. **School Schedule tab's buttons match Availability's.** The two tabs of the one Schedule Settings sheet ended differently: Availability with Close / Save Settings, School Schedule with Cancel / Save. School Schedule now uses Close / Save Settings too (both still close without saving, and save the tab you are on). Its "School days" label (shown for a rotating schedule) is now School Days.
22. **Add Shift or Work says Repeat.** The shift sheet's "Repeats" label now reads Repeat, like the task and event sheets (fix 16).

## Courses, Grades, Writing Studio and Printouts (22)
23. **Course cards keep the late pill on the grade line.** On a laptop or tablet the grade, trend line and late pill didn't fit, so the late pill dropped to its own line. In a narrow card the small trend line now steps aside and everything stays on one line.
24. **Course header buttons fit on a laptop.** Below about 1250px the four header buttons wrapped and the second row ran into the course icon. Ask and Lecture Capture stay; Edit Course and Import Syllabus move into a More menu. The lower picture shows the More menu open.
25. **Card headings don't break mid-title.** In the narrow right column "Grade So Far" and "44% marked" each broke over two lines. The title and its count now stay whole and the count wraps under it.
26. **Last Look can't be printed when it's empty.** For an exam whose Last Look is locked or has nothing in it, Print and Save as PDF still worked and used a free print on a blank page. They're now turned off until there's something to print.
27. **Print options in Title Case.** The print checkboxes now use Title Case like the rest of the dialog's labels.
28. **Start a New Term: course rows read cleanly.** "6 tasks" split across two lines on a phone, and "Tasks with no course" didn't match the other labels. The count now stays whole and the label is Title Case.
29. **Recorder labels in Title Case.** Live Captions, Class Name and Keep the Recording now match the app's other labels. The same goes for the Rename Class box and the transcript headings.
30. **With no courses, the shown tab is the one marked.** Opening Grades with no courses showed the Courses page, but no tab was marked. Courses is now marked, since that's the page showing.
31. **Check My Draft button is its own size.** The button under the empty Sources message stretched across the whole box. It now sits in the middle at its own size.
32. **No more "Add 0 Quotes".** Before any quote was ticked, the button said "Add 0 Quotes" (and "Add 0 Sources"). It now says Add Quotes, and the count shows once some are ticked.
33. **Word-length row fits on a phone.** Not Sure dropped to a line of its own under the word-count box. The box is a little narrower on a phone (still room for 30,000), so Not Sure stays beside Set.
34. **PDF Tools: no gap under "One PDF".** There was an extra gap between the One PDF heading and its note. They now sit together like the other sections.
35. **Writing Studio empty headings in Title Case.** The empty-state headings read like sentences ("No sources yet."). They're now Title Case headings: No Sources Yet, No Quotes Yet, Start an Outline, No New Highlights and Your Library Is Empty.
36. **Fix This Grade: "on other work".** A target for an item with no type said "your usual 81% on other". It now says "on other work", as the Grades page does.
37. **Fix This Grade: letters beside the figures.** The letter grades "(B-)" wrapped under the Now and Goal figures, so the three figures didn't line up. The letters now sit beside their figures and "Still to Come" is Title Case.
38. **Grade Settings: bonus boxes line up.** The Bonus Available hint wraps to a second line, which pushed its box lower than the Bonus Earned box. Both boxes now sit on the same line.
39. **Letter scale header: "Lowest Percent".** The column header "Lowest percent" now matches "Letter" and the app's other labels.
40. **Progress Report columns line up course to course.** Each course's table sized its own columns, so Due, Weight and Mark shifted from one course to the next on the printed page. They now have fixed widths and line up.
41. **Term Calendar: no gap under the weekday names.** The weekday names row took a share of the page's spare height, which left a big gap above the month grid. Only the grid grows now.
42. **Printout headings in Title Case.** "Exams and quizzes this week" and "Term calendar" now match the printouts' other headings. The empty Exam Prep Plan page also says "Prep Plan" the way the app does.
43. **Write on Slides: "Slide 1 Note".** The label beside the slide's note box now uses Title Case like the bar's other labels.
44. **Print: the whole exam name fits.** The Exam box cut off the date ("Final Exam · BIOL 1200 · Dec"). The choices column is a little wider, so the whole name shows.

## Review: Flashcards, Quizzes, Prep Plan, Maps and Rehearse (22)
45. **"Study These 1" now reads "Study This Card".** With one weak card the button said "Study These 1", which read like a typo. It now says "Study This Card", and "Study These 4 Cards" when there are more.
46. **Bigger tap area for the exam link on phones.** The exam link under the due count was a thin line of text. On touch screens it now has a taller tap area, without moving the text.
47. **No dangling dot before the exam link on tablets.** When the link wrapped to its own line, the "·" separator was left hanging at the end of the line above. The dot is now dropped when the link starts a new line.
48. **Weak-spot rows get room for the focus ring.** When you Tab onto a weak card, the focus ring ran right up against the text. The row now has 8px of padding inside the ring. Shown with the new button label from fix 1.
49. **Deck cover focus ring follows the card's rounded corners.** The focus ring on a deck cover was a square box around a rounded card. It now has the same radius as the card.
50. **Empty-state text is a readable width on wide screens.** *Rejected in review and undone.*
51. **Prep Plan map footer: buttons right-aligned at their own width.** In Map view Re-Plan stretched across the whole footer next to a small Edit Plan. Both are now normal-sized buttons on the right, as in every other sheet.
52. **Map topic labels no longer run into the status badges.** Topic names such as "Kinematics" ran into the round status badge beside each node. The labels now sit clear of the badges, and the map has room for them.
53. **Concept map toolbar gets its own row on tablets.** At tablet width the title and the toolbar buttons were squeezed onto one row and the buttons overlapped. The toolbar now wraps onto its own row.
54. **Rehearse bar fits a phone, End is back on screen.** On a phone the bar along the top of the stage was wider than the screen, so the End button was cut off. Its gaps and padding are smaller on narrow phones, so everything fits.
55. **Prep Plan buttons are on the right from the first look.** When a saved plan opened, its footer drew Edit Plan and Re-Plan on the left. It only moved them right after you changed views. It now opens in the right layout.
56. **Card "Front" label and "Tap to flip" are easier to read.** *Rejected in review and undone.*
57. **Hard and Easy interval text is easier to read.** The interval under Hard (orange) and Easy (green) was below 4.5:1 contrast on light backgrounds. Both are now mixed toward the ink colour, about 5:1, keeping their hue.
58. **Review header buttons are one height.** On these tabs the text button beside the trash button (e.g. "Share With a Group") was 2px shorter than it. The red guide lines show they now share the same top and bottom, as on Flashcards.
59. **"4 more" is kept together.** The deck list could break between "4" and "more", leaving "more" alone on the next line. It now uses a non-breaking space.
60. **Archived Quizzes empty state matches the others.** With nothing archived the sheet only showed a small grey sentence. It now uses the standard empty box: icon, "No Archived Quizzes", and how to archive one.
61. **Mock exam results say clearly that time ran out.** "The time ran out of 10 minutes" was hard to parse. It now reads "Handed in when the 10 minutes ran out", the same form as "Handed in after 8m of 10 minutes".
62. **Practice Quiz deck list: long names wrap neatly.** A long deck name squashed its checkbox, centred it on three lines, and pushed "14 cards" into its own column. The checkbox now stays full-size on the first line, and the count follows the name.
63. **Quiz-saved toast is one line.** The toast repeated the whole quiz name ("Saved Introduction to … Quiz to Quizzes"). With a long name it took three lines and covered the answers. It now says "Saved your quiz to Quizzes", the same wording used when a quiz is saved elsewhere. The name is already the page title.
64. **Session title stops at two lines on phones.** A long deck or quiz name filled four or five lines at heading size and pushed the card below the fold. On phones it now stops at two lines with an ellipsis, and screen readers still read the whole name. *After review:* it stops at three lines instead of two, so a longer title still shows.
65. **Learn shows the whole deck name before you start.** The deck name was cut off ("French Vocab (just for f…") next to "4 cards · about 1 min" even though there was room for a second line. On the intro screen the name now wraps. The round screens keep their one-line bar.
66. **Quiz page shows last score as a percent, like best.** The strip showed "4/10 last score" next to "40% best", two different scales side by side. The last score is now a percent too, as on the quiz's card in the list ("Best 40% · last 40%").

## Groups, Notes, Focus Timer and Companion (22)
67. **Section buttons stay beside their heading on phones.** On a phone, headings like Questions and Answers, Shared Deadlines and Study Sessions pushed their button (Ask a Question, Share Deadlines, Propose a Time) down onto a line of its own. Now the title and its count wrap together on the left, and the button stays on the same row.
68. **Start From a Plan sits in the Tasks header.** The project's Start From a Plan button had a bar of its own under the Tasks heading. Now it's on the right of the heading row, like the buttons on every other group section.
69. **Task board columns are all the same height.** The To Do, Doing and Done columns were each only as tall as their cards, so their bottom edges were ragged. All the columns are now as tall as the tallest one.
70. **Upload button text is centred.** The Upload button in Group Uploads is a file picker label. Its text sat high in the pill instead of in the middle. It's centred now, like the buttons beside it.
71. **Find a Time free-times box stacks on phones.** On a phone, Share your free times and its button were squeezed side by side, so the heading broke after "free" and the text ran to four short lines. On a phone, the button now goes under the text. The labels in this picture are still in the old case; a later fix in this list changes them to "Share Your Free Times" and "How Long".
72. **Group Color and Icon labels match the other fields.** In Edit Project, Group Color and Icon were large plain text, and "optional, one sticker" ran on in the same style. They now look like the other labels (Course optional), with the hint in grey.
73. **Member color swatches have names.** Each color in Your Color was only called "Use this color" by screen readers. Now each one has its name (Red, Teal, Sky Blue…), plus whose color it is if it's taken. The name also shows as a tooltip on hover. Group Color swatches use the same names.
74. **Group Color note has room above it.** The note under the Group Color swatches was set right against the last row of swatches. It now has a small gap above it and normal line spacing.
75. **Live Quiz says 1 question, not 1 questions.** The quiz list in Host a Live Quiz said "1 questions". It now uses the singular for one.
76. **Template hint names the real button.** The empty Templates sheet said to choose "Save as Template", but the button on Overview says Save Template. The hint now uses the button's name.
77. **Rubric field label in Title Case.** The Rubric Checklist field label read "Rubric or instructions", unlike the Title Case labels around it. It now reads Rubric or Instructions.
78. **Find a Time labels in Title Case.** "How long" and "Share your free times" were the only labels in sentence case in Find a Time. They're now How Long and Share Your Free Times. The screen-reader label is unchanged.
79. **(You) stays on your own line in quiz scores.** The scores list put "(You)" on a line of its own under your name. It now follows your name on the same line.
80. **Focus Timer settings fields keep their size.** *Rejected in review and undone.*
81. **Volume slider lines up with Alarm Sound.** The Volume slider sat 7px lower than the Alarm Sound menu beside it. It now has the same height as the menu, so their middles line up.
82. **Whiteboards and Concept Maps headings have icons.** Every group section heading has a round icon except Whiteboards and Concept Maps, which started with bare text. They now have a board icon and a linked-nodes icon in the same round style.
83. **Long names in [[ link suggestions end in ….** When you type [[ in a note, a long task name ran past the edge of the suggestion list. Long names now end with … (the full name shows on hover), and the Task / New note labels keep their width.
84. **Study Together lengths say min like the rest.** The Length options said "25 Min · 50 Min · 90 Min". Elsewhere in the group, and in the Focus Timer, it's "min" in lowercase. These now match.
85. **Notes So Far breaks evenly on phones.** In the phone call controls, the Notes So Far button broke as "Notes So / Far", with one word on the second line. Labels now break evenly, "Notes / So Far". Because the call itself needs a live connection, this image shows the call card's own buttons and classes on the group page.
86. **Check In fills the row on phones.** The row under the check-in box has room for two buttons (Update and Mark Done, after you check in). Before you check in, Check In is the only button, so it filled half the row and left an empty space beside it. A lone button now uses the whole row.
87. **Daily Check-In heading in Title Case.** The heading read "Daily Check-in". Settings calls the same feature Check-Ins, and the other group headings are Title Case, so it now reads Daily Check-In.
88. **Companion Ask box hint no longer cut off.** On a 1024-wide laptop, the chats list beside the chat leaves a narrow Ask box, so its hint was cut off at "Ask Mochi anything, or attach". When the long hint doesn't fit, the box now shows the short one ("Ask Mochi anything…"), the same one phones use. Wider screens still show the long hint.

## Settings, Setup, Sign-In and App-Wide (22)
89. **PRO badge no longer wraps onto a line by itself.** *Rejected in review and undone. In its place, on a phone a settings row with a switch now runs its title the full width of the row, with the PRO tag right after it; the description and switch sit side by side below.*
90. **Volume sliders sit under their text on tablets.** The sliders squeezed the labels into narrow columns between 520 and 900px wide. They now go under the label there too.
91. **Restore a Device Copy: empty state has a way forward.** It only said there were no copies. It now says when one is made and offers Save a Copy Now, which saves one and shows it in the list.
92. **OneNote icon lines up with the other apps.** The OneNote logo sat on its own above the name, so its row was taller and out of line. It now sits beside the name like the others.
93. **Area of Study card titles line up.** *Rejected in review and undone.*
94. **High school sites heading matches the platform cards.** The High School Sites heading was smaller and lighter than the platform names above it. Same size and weight now.
95. **Sign In password gets a Show button.** Create Account had a Show button on the password but Sign In didn't. Sign In now has the same one.
96. **AI keys: Type It Again.** The second password field's label was sentence case next to Title Case labels. Now Type It Again.
97. **Export My Data: labels in Title Case.** What to include and the checkbox labels were sentence case. Now What to Include, Grades and Marks, Flashcard Decks and so on.
98. **Report a Problem: Title Case label, Click on a computer.** The Steps label was sentence case, and the example said Tap even on a computer. The label is Steps to Make It Happen, and the example says Click with a mouse, Tap on a touch screen.
99. **Two Free Weeks of Pro: ticks beside the first line.** Ticks were centred on two-line items, so they floated between the lines. They now sit beside the first line.
100. **You're All Set!: Later list in Title Case.** The things to do later were sentence case under Title Case headings. Now Your Area of Study, Courses and Deadlines, Study Hours, Automatic Backups.
101. **You're All Set!: due list shows each task's course.** Tasks like Problem Set 7 didn't say which class. The course code now follows each one, as in the rest of the app.
102. **Style Shop names on two lines, not cut off.** Long names were cut to one line (Golden Age Avia…). They now get two lines, and the price lines stay level across a row.
103. **Style Shop from Settings: back arrow left, X kept.** Back to Settings took the X's place on the right and the X was hidden. Back now sits at the left before the title and the X stays at the right, like other sheets opened from Settings.
104. **Autopilot: space under the description.** The card sat 6px under the description, tighter than every other section. Now 20px.
105. **Side menu sync status no longer squeezed under Search.** Saved on this device was squeezed in small type under the Search and tools row. It now sits centred on its own line above them.
106. **Reminders: Keep reminding me choices indented.** On a phone the how-often menu wrapped to the left edge under the checkbox. It now lines up under the label text, like the other rows.
107. **Set Up Your Semester: week titles on two lines.** Titles were cut to one line with an ellipsis on a phone. They now get two lines.
108. **Set Up Your Semester keeps one height.** The sheet grew and shrank between steps (828px to 447px), so the buttons jumped. It now stays one height with the buttons at the bottom.
109. **Welcome Setup keeps one height.** The sheet changed height on each step (828px to 611px), so Next moved about. It now stays one height.
110. **Turn On AI: way names in Title Case.** The card titles were sentence case (Studyboard AI Pro, any device; Sign in for a free key) beside Title Case buttons. Now Studyboard AI Pro, Any Device; Sign In for a Free Key; Free AI on This Computer, matching the Want Free AI on This Computer? popup.

## Rejected in review (undone)
These were rejected in review, and their changes were taken back out. They should not come back in later passes.
- 50. **Empty-state text is a readable width on wide screens.** On a wide window the empty-state paragraph ran almost the full width of the page in one long line. It's now capped at a comfortable reading width, centred under the heading.
- 56. **Card "Front" label and "Tap to flip" are easier to read.** The small label and the "Tap to flip" hint on the index card were a faint grey (3.1–3.6:1 contrast). They're darker now (4.9:1) and still read as secondary.
- 80. **Focus Timer settings fields keep their size.** On a computer, the Long Break After field and the Play Test Sound button stretched across the whole settings panel. The field is now the width of the Focus, Short Break and Long Break fields above it, and the button is only as wide as its label.
- 89. **PRO badge no longer wraps onto a line by itself.** On a phone, long row titles like Move Missed Sessions left the PRO badge alone on the next line. The last word now stays with the badge, and wrapped titles line up under the text, not under the emoji.
- 93. **Area of Study card titles line up.** Cards were centred vertically, so titles in one row started at different heights when one description was longer. They now line up at the top.
