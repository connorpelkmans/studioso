# UI Polish Pass, Round 2 (December 2026)

A second pass over the newest version of the app (after group calls, Write on Slides, Mock Exam and the Writing Studio redesign landed). It has 110 fixes, each checked at desktop (1440×900) and phone (390×844) sizes in light and dark mode, and each shown before and after for review. None of them re-does a fix that was rejected in the first round (see `UI-POLISH-2026-12.md`).

Most fixes that aren't part of one feature live in `src/css/105-polish-*.css` (one file per area, loaded last). The rest are in the feature's own file.

**Review status (Dec 21):** all 110 fixes reviewed. 108 approved; 18 and 35 rejected and undone (listed at the end). Five approved fixes were changed to follow review notes (49, 62, 67, 70, 104).

## Board, Today's Plan, Calendar, Schedule, Crunch, Exam Mode (21)
1. **Now/Next tag no longer cut off in the day strip.** Late in the day the Next tag on a short task block was clipped to "NEX" beside its length. The tag now drops under the length when there isn't room.
2. **"Day ends" stays on one line.** In the evening the last tile broke into "Day / ends / 11:00 PM". "Day ends" now stays together, so the tile reads "Day ends" over the time.
3. **Open plan footer tab is marked.** After opening Full Ranking or another footer section, nothing showed which one was open. The open one is now blue with an underline.
4. **Calendar list shows each exam's course.** The three rows all read "Final Exam", told apart only by a coloured edge. Each row now shows its course code after the title, as the plan rows above it do.
5. **Day list under the month lines up.** Each row sized its own time column, so event names started at three different places. All rows now share one time column; on a phone the column is narrower so names don't wrap more than before.
6. **Crunch week days no longer wrap.** On a phone the day columns broke hours like "3h 30m" across lines, which also pushed those days' bars out of line with the rest. Each column's text now stays on one line, so the bars and labels line up.
7. **Schedule Settings labels in Title Case.** Labels such as "Day starts" and "Shortest useful gap" were in sentence case, unlike the rest of the app's labels. They now read Day Starts, Day Ends, Shortest Useful Gap and so on.
8. **Repeated sentence removed from Schedule Settings.** The empty list repeated that classes and calendar events already count as busy time, which the paragraph just above already says. The empty list now just says "Nothing added yet."
9. **Estimate box says what it's for.** The box for typing your own time only showed "h" as its hint, next to the 1h–5h buttons. It now says "Other" and is wide enough to show it.
10. **Mock Exam free tag sits beside its title.** The "1 free this term" tag stretched across its own line under the Mock Exam title. It now sits beside the title at its normal size.
11. **Past day number centred in Day by Day.** A past day's square (Mon 14) had its number at the top while every other day's number was centred. It's now centred like the rest.
12. **"Did you get to it?" no longer cut off.** On passed blocks the question was cut to "Did you get to…". It now wraps onto a second line so the whole question shows.
13. **Stuck box uses the card's full width.** The "Planned 2 times and not started yet" box was indented under the title, so its three buttons were stacked one per line. It now spans the card's full width and two buttons fit side by side.
14. **Move To menu no longer opens under the side bar.** For a block near the left edge, the Move To menu opened partly under the side navigation, hiding the start of each time. It now stays inside the page.
15. **Archive dates kept whole.** Rows split dates across lines, like "Finished Nov / 24, 2026". Due and Finished dates now always stay on one line.
16. **Date and time boxes match the menus' height.** Due Date, Due Time and Start Date were 48px tall next to 46px menus, so their edges didn't line up. They're now the same height (measured 46px each).
17. **"How long did it take?" no longer covers Undo.** After marking a task done, the time question opened as a tall narrow box on top of the "Completed …" toast, hiding most of it. It now uses the full width and sits just above the toast, centred on it (also on desktop).
18. **Empty Schedule tiles line up.** *Rejected in review and undone.*
19. **Exam times stay together.** "Also coming up" split a time across lines ("6:30 / PM"). Times now always stay on one line.
20. **Card titles wrap evenly.** In narrow columns a title could leave one word alone on its last line, like "Discussion Post / 4". Titles now wrap into even lines, as headings already do.
21. **Course code set apart in the check-in.** The course code was in plain text right after the title, so "Chapter 6 Quiz PSYC 1010" read as one name. It now shows as a small grey course code, like the one beside the Do This Next title.

## Courses, Grades, Writing Studio, Files, Print (22)
22. **Archive status pills all one width.** The Complete / Taken / Dropped pills were different widths, so task titles started at two different places. Every pill is now 78px wide and the titles line up in one column.
23. **Phone course grade boxes no longer squeezed.** Current Grade and Pass Mark shared a row, so Current Grade's sentences wrapped every two or three words while Pass Mark sat half empty. Current Grade now takes the full width and Pass Mark is a one-line row under it.
24. **Exam date line wraps cleanly on a phone.** The date line broke after the dot, leaving "·" at the end of one line and "tomorrow" alone on the next. On a phone the date and "Tomorrow" now sit on two clean lines.
25. **Files sort switch matches the buttons beside it.** The Newest / Name switch was shorter than the PDF Tools and Cloud buttons next to it. It is now the same 35px height.
26. **Empty Files: no sort switch, no repeated hint.** With no files there was still a Newest / Name switch, and the hint repeated the file types and Drive / OneDrive line from the card above. The switch appears once there's a file, and the hint keeps only what's new.
27. **Writing Studio source form labels in Title Case.** Labels like "Item type", "Book title" and "Your notes on this source" were in sentence case, unlike every other form label in the app. They are now Title Case (also Add a Source, Style Name, Zotero API Key, Or Paste, Your Note).
28. **One label for adding a mark.** The same button said "Mark" on some rows and "Add Mark" on others. It now says "Add Mark" everywhere.
29. **Final Exam row no longer calls itself a share of the Final Exam.** The Final Exam's weight line read "(a share of the Final Exam)" about itself. That part is left off for the Final Exam (the mark sheet too); other items keep it.
30. **Grade Trend end label moved off the goal line.** The last point's label sat on the dashed goal line, so it read "72%.C-". It now moves to the other side of the point when the goal line is in the way.
31. **Class filter chips sized like the small buttons.** The All / Lectures / Labs chips were 38px tall with bigger text than the Lecture Capture and Add Photos buttons above them. They are now 32px like the small buttons; phones keep the bigger tap size.
32. **Upload Draft label centred.** Upload Draft's words sat 3px higher than Choose From Studyboard's next to it. Both are now centred the same way.
33. **Class sheet capture buttons laid out evenly.** On a phone Add Photos sat alone across the top with the other two squeezed under it; on a computer Upload a Recording sat alone in half a row. Now Add Photos and Add Slides or Notes share a row and Upload a Recording takes the full row under them on both (image shows the phone).
34. **Cut-off note titles show in full on hover.** Long note titles were cut off with no way to read the rest. Hovering now shows the whole first line, as cut-off names do elsewhere in the app.
35. **Term chart lined up with its title.** *Rejected in review and undone.*
36. **Writing Studio status line keeps one height.** The status line under the tabs was 33px on some tabs and 41px once "Start Research →" showed, so the page jumped 8px when switching tabs. It is 33px on every tab now.
37. **Edit Course day buttons big enough to tap.** The M–Su day buttons were 30×32px and bunched at the left, smaller than everything else in the sheet. They are now 40px tall and spread across the row.
38. **Course badge clear of the band buttons.** The round course badge rose 4px into the Lecture Capture button. The colour band is 10px taller, so the badge sits 6px under the buttons and still overlaps the band edge.
39. **No printing a blank Exam Prep Plan.** With no prep plan made yet the preview was blank, but Print and Save as PDF still worked and would spend the one free print of the term on an empty page. They are greyed out until there's a plan to print.
40. **Print sheet holds still when switching printouts.** The preview box took the height of the page it showed, so switching between Week Agenda, Exam Prep Plan and Last Look made the sheet shrink and jump. The preview keeps one height now.
41. **Room around the selected Grades tab on a phone.** The four tabs were equal widths, so the selected Breakdown pill touched its word while What If had space to spare. Tabs now share the row by word length.
42. **Space above Use These as My Course Goals.** The button sat flush against the last course box, and the sentence sat flush on the list. There is now 10px between the sentence, the list and the button.
43. **Writing Studio tabs stay put on Rubric and Submit.** Rubric and Submit have no Style picker, so their tab row was 8px shorter and the tabs hopped up 4px when you reached them. The row keeps the same height on every tab.

## Review: flashcards, quizzes, Mock Exam, Rehearse, Prep Plan (23)
44. **Flip hint says Click on a computer.** Under each card the hint said "Tap or press Space to flip" even with a mouse. It now says "Click or press Space to flip" on a computer and still says Tap on a phone.
45. **Match help says Click on a computer.** The Match game's help told mouse users to "Tap a term" and that the clock starts on their first tap. On a computer it now says Click and click; phones keep Tap.
46. **Match footer lines up.** The help text in the Match game's footer sat higher than the buttons beside it. Footer items are now centred on one line.
47. **Card-quiz results don't promise rationales.** After a quiz made from flashcards, the advice said to read "the rationales below", but card quizzes have no rationales. It now says "the answers below" when there are none, and still says rationales for quizzes that have them.
48. **Quiz card cover title fits.** Long quiz names were cut off on the card cover on a computer. The name is a little smaller on wide screens, so two lines show the whole name.
49. **Quiz card score line keeps its numbers together.** A narrow card wrapped "Best 0% · last" above a lone "0%". Each score now keeps its word and number together. *After review:* "Last" is capitalized too ("Best 10% · Last 10%").
50. **More Stats chart has day labels and counts.** The Next 7 Days chart's day names ran together and the card counts floated at the top of the chart. Days now use three letters, and each count sits just above its own bar.
51. **Session goal tile on one line.** The goal tile wrapped "12 / 20" onto two lines on a phone. The number stays on one line and the label under it is centred.
52. **Mock Exam review rows line up.** In the marked paper, answers, reasons and the Explain button sat right against the coloured bar and didn't line up with the question text. The row has a gap after the bar, and everything below the question starts where the question text starts.
53. **Mock Exam topic scores line up with names.** The small "1 of 3" score sat a few pixels higher than its topic name. It now sits on the same baseline.
54. **Quiz page button says Retake once taken.** The quiz page said Start even after you'd taken the quiz, while its card said Retake. Both now say Retake once there's a result.
55. **True/false answers lettered T and F.** True or false questions listed their answers as A and B. They now show T and F, matching the words.
56. **Hidden-answers hint says Click on a computer.** With answers hidden, the hint said "Tap one to check it" on a computer. It now says Click there and keeps Tap on phones.
57. **No course filter over an empty Presentations list.** With no presentations, an All Courses filter still showed above "No Presentations Yet". It now shows only once you have presentations, like Quizzes.
58. **Prep Plan notes sit together.** The check rule sat a blank line below the note above it, and on a phone the Add Study Guide link pushed the note's two lines apart. Both notes now sit close together, and the link is still just as easy to tap.
59. **Mock Exam setup label in Title Case.** "Time allowed" was the only label in sentence case, next to "Questions" and "A Past Exam to Follow". It now reads "Time Allowed".
60. **Mock Exam answer box stays inside the paper.** The box for a written answer ran past the right edge of the paper, on phones and computers. It now ends where the answer options end.
61. **Concept map card line breaks cleanly.** The card's info line broke as "from the Prep" with "Plan" alone on the next line. Each part now stays together, so the line breaks between parts.
62. **Rehearse stage bar fits a phone.** On a phone the clock, pace and "+3 credits" chip were too wide for the screen, so the End button went past the right edge and the pause button was squeezed. The chip now shows the coin and number only, so everything fits and the round buttons keep their size. *After review:* on a phone the recording time sits right beside the red dot; the spare room goes before the dot instead of between them.
63. **Rehearse start hint fits a phone.** Under the play button the hint said "Space or → for the next slide", which doesn't help on a phone. On a phone it now says "Tap the slide for the next one."
64. **Rehearse slide strip label not cut off.** The current slide's label in the bottom strip was cut off as "0:01 · targe…". On a phone it now reads "0:01 of 1:00", like the clock's "of 6:00".
65. **Rehearse result date stays on one line.** The line over the result split "Dec 15," from "8:00 AM". The date and time now stay together.
66. **Rehearse result chip centred.** The "Too short" (and On Target, Over…) chip had an invisible dot that pushed its word off-centre. The dot is gone on these chips, so the word is centred.

## Groups, Calls, Notes, Companion, Focus, Search (22)
67. **Group card details don't break mid-phrase.** The line under a group's name (Group Project · 3 Members · You Own It) wrapped wherever it ran out of room, leaving a lone "It" on the second line. Each part now stays whole, so a long line breaks between parts and the lines are balanced. *After review:* the line also has a little more room (8px side margins instead of 14px), so "Group Project · 3 Members · You Own It" fits on one line like a study group's.
68. **"(You)" stays on your name's line.** Your row's "(You)" dropped onto a second line under your name, making your row taller than everyone else's. It now sits beside your name.
69. **Archived note actions kept together.** On a phone the archive row's Delete fell onto its own line at the far left, far from Put Back. Put Back, Save to Files and Delete are now one group at the right.
70. **Archive's empty message names the right icon.** The empty archive said to drag a note onto "the folder", but the Archive button is a box icon. It now says "the archive box". *After review:* reworded to "Drag a note to the archive box, or open it and click Archive." so it fits on one line on a computer.
71. **Color swatches have names.** The accessory color swatches were announced by screen readers and shown on hover as hex codes (#3A3450). They now have color names (Red, Teal, Charcoal…).
72. **Dark swatches visible in dark mode.** In dark mode the Charcoal swatch had almost no edge and disappeared into the panel. Swatches get a lighter ring in dark mode.
73. **Worn pieces listed head to toe.** What you're wearing was listed in the order you put it on (Medal, Glasses, Scarf, Crown). It's now listed head to toe: Crown, Glasses, Scarf, Medal.
74. **Tooltips don't pop up after a mouse click.** Opening Calculator with a click put focus on = and its "Equals" tooltip popped up over the keys even though no key was hovered. Tooltips that come from focus now show only when you're using the keyboard; hovering still shows them.
75. **"All" button says what it shows.** The Whiteboard's "All" button didn't say all of what. It now reads "All Boards" (phone and computer).
76. **Links in a sentence don't stretch the line.** The Start From a Plan and Tasks links inside the empty message were full-size buttons, so the sentence had a huge gap between its two lines. They now sit in the line like normal links.
77. **Team Deadline text gets the full width on phones.** On a phone the explanation was squeezed into a narrow column beside the button, five short lines. The text now uses the full width and the button goes under it.
78. **Tapped group tab scrolls into view.** Tapping a half-hidden tab at the edge (Meetings, Members) selected it but left it cut in half. The tab row now scrolls the selected tab into view.
79. **Ask Your Calls box: one border, not two.** The "Ask your calls" field had its own box drawn inside the bar's box, a double border with the text pushed in. The field now sits plainly inside the one bar.
80. **Picked board's ring isn't cut off.** The ring around the picked board was clipped at the top and sides, so only its bottom showed thick. The whole ring shows now.
81. **Notes From the Call: task rows line up.** Each task's Who and Due Date row stopped short of the title box's right edge. It now spans the same width as the title.
82. **Cut-off note names end in "…".** Long notes were cut at 70 characters mid-word ("A Diplomatic Re"), which read like a typo. They now end at a whole word with "…" (hover still shows the whole note).
83. **Live captions readable in dark mode.** In dark mode the captions box was light grey with white text and pale green names, almost unreadable. It's now a dark box with the normal text colors.
84. **"Notes On" badge readable in dark mode.** The green "Notes On" text was too dark against its dark green pill. It uses a lighter green in dark mode.
85. **Shared tab cards: even spacing.** With nothing shared yet, each card had about twice as much space below its message box as above its heading. The extra margin is gone.
86. **Deck actions don't leave a lonely second row.** A deck's More and Remove buttons didn't fit beside Study Now, Add Copy and Match, so they sat alone on a second line. On phones they move to the top right, level with the deck's name.
87. **Search / Ask switch and course picker line up.** The Search / Ask switch and the All Courses picker beside it were different heights (computer and phone, opposite ways), so their tops and bottoms didn't line up. Both are the same height now.
88. **Timer length boxes the same height.** On a phone, Short Break and Long Break's "min" wraps to a second line, and the Focus box stretched taller to fill the space, so the three boxes didn't match. They're now the same height, side by side.

## Settings, Style Shop, first run, Set Up Your Semester, app-wide (22)
89. **Switch rows no longer repeat On/Off in their text.** Share Anonymous Usage Totals and Send Anonymous Crash Reports started their descriptions with "On."/"Off." and ended with "Tap to turn off", right next to a switch that already says On or Off. The text now just says what the setting does in each state. (99-launch.js, 49-errreport.js)
90. **Autopilot summary tells the truth and isn't cut off.** The Autopilot row's one-line summary said it moved missed sessions even when Pro was off, and was cut off mid-word on phones. It now says "Off. Comes with Studyboard Pro" when locked, and phone summaries can use two lines. (97-ui.js, 105-polish-settings.css)
91. **App Tour's first card no longer flashes in the corner.** For a moment before it was placed, the first tour card showed over the logo in the top-left corner. It now stays invisible until it's in place, and the Start button still gets keyboard focus. (105-polish-settings.css)
92. **Light/Dark tag readable on theme pictures.** The small LIGHT/DARK tag in the corner of each theme picture sat straight on the busy artwork and was hard to read. It now has a soft backing. (105-polish-settings.css)
93. **Theme picture full size in Your Look Now.** The theme tile in Your Look Now showed a shrunken thumbnail floating in its box while the other pieces filled theirs. It now fills the box like the rest. (105-polish-settings.css)
94. **Get Started centred on phone step 1.** On the first step there's no Back button, but an invisible placeholder still took its space, so Get Started sat off to the right. On phones the hidden Back now takes no room. (40-onboarding.css)
95. **Your Week no longer says nothing is planned above a list of work.** When the setup itself added nothing, the summary read "Nothing is planned yet" right above a list of work already coming up. It now says nothing new was added and here is what's already coming up. (96-semester.js)
96. **Set Up Your Semester headings in Title Case.** Step names, headings and card titles were in sentence case ("Your work", "Bring in your work") while every other sheet uses Title Case. (96-semester.js)
97. **Current step name no longer cut to "Your wo…".** The step bar shortened every step name on small phones, including the one you're on. The current step now shows its full name. (96-semester.css)
98. **Back to Settings arrow in Set Up Your Semester.** Every other sheet opened from Settings has the back arrow to return to Settings; this one had none, and it stays through every step. (96-semester.js)
99. **No duplicate way back in Recently Deleted, About, Privacy and Terms.** These sheets had the header's Back to Settings arrow and also a footer "‹ Settings"/Back button doing the same thing. The footer copy is gone when the header arrow is there. (99-release.js, 105-polish-settings.css)
100. **Toast's second action looks like a button.** In the Completed toast, Add Mark looked like plain text next to the outlined Undo button. It now has a faint edge so both read as buttons. (105-polish-settings.css)
101. **Export My Data points to the real backup option.** The note sent you to "Export Backup with Files in Settings", which doesn't exist. It now names the actual row, Export a Backup File. (99-motion-a11y-tz.js)
102. **No empty band in Invite Friends.** Paragraph margins stacked on the sheet's own spacing and left a big empty gap between the offer and the note under it. (105-polish-settings.css)
103. **About heading in Title Case.** "Credits and licenses" sat right under "Learn More" in the same sheet. Now "Credits and Licenses". (99-release.js)
104. **Start a New Term options match each other.** In one group of checkboxes, two were in sentence case ("Flashcard decks for these courses") and the next two in Title Case. All four are now Title Case. (01-courses.js) *After review:* the four checkboxes in that sheet are also evenly spaced (Save Final Grades and Keep Unfinished Work sat 14px apart instead of 6px).
105. **"5 times" stays on the reminder's line.** A shared minimum width pushed the "5 times" box alone onto its own line under "Keep reminding me until it's done". It now fits on the same row. (105-polish-settings.css)
106. **Rows with a switch match the rows around them.** In Search Settings, the two switch rows sat bare with a rule under them while the rows above and below were boxed cards. Switch rows in sheet lists now get the same card (also tidies Widgets and Desktop, see 22). (105-polish-settings.css)
107. **Calendar Sync choices in Title Case.** "School, work or another calendar" and "Import or download a calendar file" were in sentence case next to Google Calendar, Outlook and Apple Calendar, and the file page's own headings are Title Case. (50-calfeed.js; two e2e checks updated for the new text)
108. **Export choices read as one line each on a phone.** Each part's name and its "(34) · grades.csv" note split into two ragged columns on a phone ("Grades and / marks" beside "(34) · grades.csv, grades- / summary.csv"). They now flow as one line. (99-motion-a11y-tz.js)
109. **Last piece in Your Look Now uses the whole row.** Concept Map Style sat alone in half a row with its name broken over four lines beside an empty half. An odd last tile now spans the row. (105-polish-settings.css)
110. **Widgets and Desktop intro sits with its list.** A 30px hole separated "Here's what works on this device." from the list it introduces. The gap is now the sheet's normal spacing; the rows also pick up the card style from 18. (105-polish-settings.css)


## Rejected in review (undone)
These were rejected in review, and their changes were taken back out. They should not come back in later passes.
- 18. **Empty Schedule tiles line up.** "Import Calendar" wraps onto two lines, which lifted its icon above the other two tiles' icons. All three icons and titles now start on the same line.
- 35. **Term chart lined up with its title.** The chart floated in the middle of the card, about 300px right of its title and legend. It now starts at the left edge, in line with them, like the Grade Trend chart.
