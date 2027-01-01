## Studyboard Pro: Plans and Payments

Studyboard has a **Free** plan and a **Pro** plan built in. The paywall is **on** in the app (`PRO_ENFORCED = true` in `src/js/01-style-shop.js`); the server switch is `studyboard_config.paywall` (see Launch Day at the end of this guide).

**One rule for every gate: Pro locks making new things, never opening what someone already made.** After Pro or the two free weeks end, a free account still opens its lecture recordings and transcripts (and backs them up), saved versions, picture cards (to study and edit), note drawings, comments made in PDFs (to edit) and every Focus routine it saved. PDF reading and highlighting, photos in notes and the Term Recap are free for everyone.

### What's Free and What's Pro

**Free, forever** (this is what gets people to download Studyboard):
- The whole planner: Board, Timeline, Schedule, Today's Plan, Focus, notes and stickers (with `[[` linked notes), flashcards (reviewed on the Classic steps: 1, 3, 7, 14 and 30 days) and quizzes, Grade Tracker (with a **Target Grade** on each course page: Today's Plan gives a little more time to courses under their target, and says why), Rough Week Rescue and Search Everywhere.
- Sync on up to **2 devices**.
- Brightspace, Canvas and Blackboard sync, with the desktop sign-in or calendar links.
- Reminders and notifications, including phone push.
- Study groups (up to **5 members**, messages kept **60 days**), deck sharing, Find a Time and shared Project Tasks (no extra limits: the size limits come from the group size; after updating run `supabase-groups.sql` again, then `supabase-plans.sql`).
- AI with your own Gemini key.
- **PDF and Office reading with highlights:** Read on any PDF, Word, PowerPoint or Excel file; Mark Up with the four highlight colours, underline and strike-through; turn a highlight into a note; the Highlights list and Copy. Comments, cards from highlights, Add to Paper, Edit, Pen, Ask and Study, Turn In and the download options stay Pro (`PDR_PRO` in `src/js/99-pro.js`; Edit is also refused in `99-pdf-edit.js`).
- **Apple Pencil writing (iPad app):** the Pen on PDFs, Draw on a note, and the pen on whiteboards. Details under Pen and handwriting below.
- **Photos in notes** (up to 12 a note). The free plan's 20 MB of cloud files is the limit. Linking other files from a note stays Pro.
- **Term Recap**, with every card saved as an image marked "Made with Studyboard", and a line on each card to Insights (PRO on free).
- **Free tastes of Pro** (`RUN_RULES` in `src/js/10-plan.js`; counted on the server by `supabase-free-runs.sql`, so they follow the account; see How the counts are kept below). After the free weeks, the core job (turning a slipping grade into a plan) keeps a small allowance of its own: Fix This Grade and Rubric Check. A few more get a small taste: whiteboard pictures, Print and PDF, and the presentation practice extras (and Two-Way Calendar Sync has a free month, below). Writing Studio, picture flashcards and the other extras get no free tries. None of it counts during the free weeks or on Pro, and no free-use note ever opens the Pro sheet by itself: it opens only when the student taps something whose free uses are spent.

  | | Free plan |
  |---|---|
  | **Fix This Grade** | 1 a month for each course (opening it again the same day doesn't count again) |
  | **Rubric Check** | 1 check a month, on any paper (its result can be opened again to read; another check that month needs Pro). On the free plan it opens on its own, beside Writing Studio's free paper |
  | Quiz Me | 1 session every two weeks, counted once its questions are ready; a session that fails to start costs nothing |
  | Teach It Back | 1 check for each exam, ever (`teach`, per `"ever"`, `each`), counted once the check is written; a check that fails costs nothing |
  | Solve a Problem | 2 problems every two weeks, counted once the worked answer is back; a problem that fails costs nothing |
  | Mock Exam | 1 a term, counted once the paper is written; a paper that fails to come back costs nothing |
  | Record a Lecture (or Upload a Recording) | 2 lectures a month, counted when recording starts (once the microphone is on: a refused microphone costs nothing); a recording thrown away in its first two minutes gives it back. Capture This Class without recording shares the same 2: a slides file (Add Slides or Notes) or photos (Add Photos) each use one, taken before it's read. Pasted or typed notes alone are free and unlimited: they're saved as the class's notes, without the AI summary or its chain |
  | Exam Day Forecast | 1 exam a term, picked by the student (Use My Free Forecast Here); that exam's forecast stays open all term |
  | Cards From a Link | 1 a term (`link`), counted when the cards are made; a link that fails costs nothing |
  | Edit PDF | 1 PDF a term (`pdfedit`, per `"term"`, `keep`). Edit asks first ("Edit This PDF for Free?"), then counts the PDF; that PDF stays editable (with Download and Turn In) as much as the student likes, for good, in later terms too. Any other PDF that term needs Pro. The reader's Edit button says "1 free this term" |
  | Writing Studio | 1 paper a term (`writing`, per `"term"`, `keep`). The paper's button says "1 free this term"; opening it asks first ("Use Your Free Paper?", with Not Now and See Pro), then the whole Studio works on that paper until the day after it's due (the due date the server kept when it was claimed, no later than the term's last day; a paper already past its due date can't take it). After that the paper opens to read and export only. Other papers, My Library and Zotero need Pro. Today's Plan suggests it when an essay or paper is coming up and this term's is unused |
  | Photo to Note | 3 a month (`photo`), counted once the note is written (a failed one costs nothing); the sheet says how many are left. Turn Into Typed Notes (a Pencil drawing) is one too |
  | Smart Reminders | a two-week trial, once (`smart`, per `"ever"`: the server keeps when it was taken, and the two weeks run from then). Try Free for 2 Weeks in Reminders and Notifications; after that the row says the free two weeks are over |
  | Whiteboard pictures (Add a Picture) | 2 pictures a term, counted when a picture is on the board (a picker closed without one costs nothing; a dropped, pasted or replacement picture counts the same). Draw and the drawing styles stay Pro. The tool says "2 free" until they're used, then PRO |
  | Print and PDF | 1 a term. The sheet opens and previews freely while one is left; a use is counted when Print is pressed |
  | Presentation practice extras (Record Me, Phone Remote, Pace and Filler Words, Coach Feedback) | 1 run-through a term. Switching Record Me or the Phone Remote on before a run asks for it; it's counted when that run starts with one on (a run under 2 seconds gives it back). That run is marked `trial`, so its stats and coach feedback stay open afterwards; every other run, of any presentation, is locked until next term |
  | Two-Way Calendar Sync | A free month, once per account and email address (signed in, not a guest): **Try Two-Way Sync Free for a Month** in Calendar Sync, Two-Way. See below |

  **How the counts are kept (`supabase-free-runs.sql`).** The server keeps every free use, not the app:
  - A free use is taken from the server *before* the work starts (`PLAN.takeRun`), under a lock, so two devices can't both take the last one. A job that fails gives it back (`studyboard_refund_run`), once a period for each kind.
  - The table can't be read or written by the app (row level security, no policies); only the functions touch it.
  - Periods come from the server's clock in UTC, not the device's: two weeks from a Monday, the calendar month, terms of January–May, June–July and August–December (`termOf`), or ever.
  - Counts go with the account's email (Gmail dots and +tags count as one address), so deleting the account and signing up again with the same email doesn't start them again. Anonymous accounts get none.
  - Signed out, there are no free uses ("Sign in to use your free …"). Offline, or when the server can't be reached, none is taken.
  - **An answer that can't be used, over and over** (`PLAN.freeFail` in `src/js/10-plan.js`): an AI use that comes back unusable (an unreadable photo, no questions, a paper too short, an answer that makes no sense, material on another topic) costs nothing, but the app keeps how many in a row came back that way this period (`studyboard:freeFails`, on the device, by account). The first two cost nothing and the third counts as the free use, with a toast saying why, as the Starter AI server does with `FAIL_PAUSE`. Any use that counts starts it again. It's used by Solve a Problem, Cards From a Link, Mock Exam, Quiz Me and Quick Check, Rubric Check, Teach It Back and Photo to Note. It's never used for a connection or AI error or a cancel, or for Starter AI, whose server already counts these. Solve's reason for an unusable answer is cut to a sentence (160 characters), so it can't carry the answer itself.
  - Only a verified plan (the signed token, or the server's own row) skips the server; the "was Pro last time" hint on the device never does. The server checks Pro itself (`studyboard_is_pro`).
  - The rules are in two places, the SQL and `RUN_RULES`; `tests/free-runs.test.js` fails if they differ. `studyboard_config` `free_runs` changes how many in both.
  - **What it can't stop:** someone who changes the app's own code in their browser can skip any check that runs on their device. This is true of every Pro feature that runs on the device (and every web app), and it's why the work that costs money (Studyboard AI, calendar sync, cloud storage) is checked on the server as well. Free uses run with the student's own AI key or on their device, so for them the server's count is the strongest check there is.

  Two weeks start on every other Monday (from `RUN_EPOCH`, January 5, 2026); a month is the calendar month; a term is `SBPRO.termRange()`; `"ever"` (Smart Reminders' trial) never starts again. A kind with `keep` (Edit PDF, Writing Studio) keeps the PDF or paper it was used on open for good: the server's `reuse` of -2 matches it in any period, and `studyboard_free_runs()` lists them as `kept`. Messages say when the next one comes ("until Mon, Dec 14"; "The next one for this course comes on Fri, Jan 1").

  **Changing the counts from the server:** add a `free_runs` row to `studyboard_config` with a whole number from 0 to 20 for any kind (`fix`, `rubric`, `quiz`, `teach`, `lecture`, `forecast`, `solve`, `mock`, `wbpic`, `print`, `present`, `link`, `pdfedit`, `writing`, `photo`); a kind left out keeps the default above (`fix` 1, `rubric` 1). For example:

  ```sql
  insert into public.studyboard_config (key, value) values ('free_runs', '{"fix": 1, "rubric": 1}')
  on conflict (key) do update set value = excluded.value, updated_at = now();
  ```

  Only the number changes; how often it comes back (a month for each course, a month in all) is set in the app. 0 turns a free use off.

  **Two-Way Calendar Sync's free month** (server-enforced, `supabase-calsync.sql`): `calsync_trial_start()` records the account's start once in `calsync_trials`, and against the email's hash in `calsync_trial_emails`, which isn't deleted with the account, so signing up again with the same email gets the old month back, not a new one (never reset; it refuses guests, signed-out callers, and accounts that already have two-way sync through Pro, the free weeks or no paywall, so the month isn't wasted) and returns when it ends; `calsync_trial_status()` gives the app the dates. `calsync_allowed()` is also true while `now()` is within 30 days of the start, so the `calendar-sync` edge function needs no change. In the app the pane says "Free Trial: N Days Left" during the month; when it ends syncing stops (the server refuses with `pro_required`), and the pane says so: what's already in the student's "Studyboard" calendar in Google or Outlook stays there. After updating, run `supabase-calsync.sql` again.
- **Ask Your Course** with any AI key: course scoping, cited answers from the student's own material, Answer From General Knowledge, follow-ups, Make Flashcards and Save as Note (like Create with AI, which is free too).
- The 14 plain color themes, and the free card styles, note shapes, pins and sticker packs.
- **Holiday themes on their holiday:** each holiday theme, with its collection, is free for everyone on the holiday and the day before it (`src/js/01-holiday-themes.js`; the **theme-pack** function checks the same dates). A popup says so when the free days begin, whoever wore it gets a small one with **Get Pro** when they end, and the Style Shop features that Collection in the week before. New Year's Eve is free on Dec 31 and Jan 1; Lunar New Year, Ramadan and Hanukkah are free on their first two days instead. Lunar New Year, Ramadan, Holi, Mid-Autumn, Diwali and Hanukkah get a small popup at the bottom, not the big one.
- **Collection previews:** a free account can try **3 different** Pro Theme Collections for **5 minutes each** (a **Preview 5 Min** button on each collection in the Style Shop). The collection's theme, stickers, pins and flashcard style work during the preview, then the earlier theme comes back by itself; after 3 previews there are no more, and a collection can't be previewed twice. The count lives in the account's settings (`settings.collPreview`) so it follows the person to other devices. It is cosmetic only, like the rest of the shop.
- **20 MB** of cloud file storage (plus unlimited files kept on the device, or links to Google Drive or OneDrive), and **20 MB** of synced data.
  - **The planner always has room:** the last **5 MB** of synced data (`dataReserveMB`, 25 MB on Pro) is kept for tasks, notes, courses, decks, events and settings. Once an account is inside it, pictures saved inside items (notes' whiteboards, concept maps and so on, measured by `plans_media_bytes`) and Recently Deleted can't grow any more; everything else still syncs up to the limit. Typing in a note that already has pictures, and taking pictures out, always work. Refused Recently Deleted entries stay on the device quietly; a refused note gets a toast saying to move its pictures into Files. Change it in `studyboard_config.limits` (`free`, `lite` and `pro` rows); `supabase-plans-selftest.sql` checks it.
- **Google Drive and OneDrive:** save uploads and lecture recordings there, watch OneDrive folders, and back up everything there every hour. Free because it uses the student's own storage (`cloud_allowed` in `supabase-cloud.sql` only asks for a signed-in account, not a guest).
- Backups on the device: the desktop folder, plus the last 14 days in the browser.

**Pro** ($6.99 a month, $16.99 a quarter (every 3 months) or $44.99 a year; the $39.99 first year is switched off, see "The Yearly Price and Back to School" below). Every new account gets **two free weeks of Pro** with no card (see "The free weeks" below). There's no card trial at checkout (turn one on with `prices.checkoutTrialDays` in `studyboard_config`):
- Unlimited devices.
- **5 GB** of cloud file storage and **250 MB** of synced data.
- Every premium theme, including the 4 seasons (Winter, Spring, Summer and Fall), plus every premium card style, note shape, pin and sticker pack, and all 46 Theme Collections.
- 30 days of online backup history.
- Study groups of up to **100 members** with unlimited message history.
- **Smart Flashcards:** Smart scheduling (FSRS, which learns how quickly the student forgets each card; the default for every deck on Pro), deck stats and picture cards. Free accounts review on the Classic steps, and Smart in a deck's Scheduling shows the Pro sheet. A deck that was on Smart keeps its cards' due dates; new reviews use Classic until Pro is back.
- **Coach** (in the Weekly Review; it was Insights). Up to 3 moves for next week, in this order: the course whose grade fell most or is under its goal, an exam with no Prep Plan, a session at the time of day the student focuses longest, and planned sessions that were missed. It only books time that's really free (classes, events and days off count), names the deck to study, and keeps moved sessions before their exam. A move counts as done only once it changed something. Free accounts get this week's one-line insight and peeks of the rest (see "Peeks" below). The Term Recap is free.
- **Smart flashcards:** deck stats, picture cards, and cards made automatically from the diagrams and labelled pictures in uploaded PDFs (photos too, on browsers that can read text, behind Early Access). New cards arrive as drafts to check first. Picture cards are shared, with their pictures, only through a share link or a published deck, and only by someone with Pro; anyone who opens the link or adds the deck gets them and can study them (public pages never show them). Group shares and deck files leave them out.
  - **Image cards** (image occlusion): the editor draws boxes, ovals and freehand shapes, moves and resizes them, groups several into one card, has Undo and pinch or button zoom, and fills a drawn box from the PDF's (or the photo's) own text. A deck's pictures can be edited later; cards whose masks remain keep their history. Study modes: Hide One, Guess One; Hide All, Guess One; Hide All, Tap to Peek. Optional Type Answers checks the typed label with the written-quiz fuzzy match. Data: `c.img.m` stays `[x, y, w, h]` with an optional 5th item (`"e"` oval, `"p…"` freehand points), plus optional `c.img.g` (grouped masks) and `c.img.s` (picture set id), so older cards keep working.
  - **Diagram Practice:** tap or drag each label onto its numbered spot, timed, with a summary. It doesn't change scheduling unless Count as a Review is ticked.
- **Your own Focus routines** (up to 6; Classic, Deep Work, Exam Cram and one routine of your own are free) and Focus History. On the desktop app downloaded from the website, **Block Distracting Sites** edits the system hosts file for the length of the session; it asks for the computer's admin password and removes the block on its own afterwards, even if the app is closed. It is hidden in the store builds (Mac App Store and Microsoft Store), whose sandboxes don't allow it.
- **Finding the tools:** the Pro sheet lists every tool under its product, with one line on what it does and where it lives (free: "What Each One Does", closed; Pro: "N Tools", each with Open). Search finds every one by its name and by what a student would call it ("podcast" finds Listen, "cheat sheet" finds Last Look). Both read one list, `TOOLS` in `src/js/99-pro.js`: a new Pro tool goes there.
- **Print and PDF:** week agenda, term calendar, grade report and exam prep plan.
- **Listen:** a deck read aloud with the device's own voices, picking the most natural one it has by itself (Edge's Natural voices, Apple's Premium and Enhanced voices, Google's voices), best ones first in the picker, with a tip on downloading better ones when only basic voices exist (front, a pause, then the back), for a walk or a commute. Due and new, all, or tricky cards; a card on Today offers it just before a Commute / Travel block. Never rates a card. Cards marked I Wasn't Sure come due today when it's closed, with Undo. Only cards studied before count toward an exam's readiness, and listening alone never rates a topic above OK.
- **PDF reader with highlights (reading and highlighting are free; see the free list):** Read on a PDF's file sheet. Highlight in four colours, and turn a highlight into a note (free) (with a `[[file#p3]]` link back to the page) or a flashcard (with Write the Question by AI, which restates the passage in its own words). A card whose text comes straight from the PDF is saved with `copied: true`, so AI writing from the deck won't repeat it. Highlights are kept on the file and sync.
- **PDF editing:** Edit in the reader. **Edit Text**: click a line to retype it in place, or **Edit Paragraph** to retype a whole paragraph that re-wraps to its width (left or justified). **Add Text** puts a text box anywhere; **White-Out** covers an area (and takes out the text under it); **Marks** adds checkmarks, crosses, dots, boxes, circles, lines and arrows; **Picture** places an image; **Sign** places a drawn, typed or photographed signature (a picture of it, not a certified digital signature; it can be kept on the device for next time); **Find** finds and replaces across every page; **Pages** turns, moves and takes out pages, adds blank pages and pages from another PDF, and saves selected pages as their own PDF. Fillable PDF forms can be typed into in the reader. Text can be resized, bolded, italicised, coloured and put in **your own fonts** (a .ttf, .otf, .woff or .woff2 file, or on Chrome and Edge a font installed on the computer), which also allows any language the font has. Fonts and pictures you add stay on the device you added them on (never uploaded or synced); a font whose licence setting forbids embedding (OS/2 fsType “Restricted” or bitmap-only) is refused with the reason, and one licensed for viewing and printing only says so. Edits are kept with the file (and synced) until you choose Download PDF (which can include your highlights and handwriting as standard PDF markup) or Save (a new version of the file, with highlights and handwriting carried over, following their pages). On saving, the old letters are taken out of the page itself, not just covered, and new text uses the PDF's own embedded font whenever it has every letter typed. Every saved file is marked as edited with Studyboard (its Producer and modification date). **Locked PDFs** can be changed with their password (the password that opens one, or the owner's password when its owner has limited changes; a form its owner allows people to fill in can be filled without it). The new version is saved without the lock and says so; **Download PDF** can put a password on it again. Passwords aren't kept. A digitally signed PDF warns that changing it makes its signature show as no longer valid. pdf-lib and fontkit (MIT) write the file and read fonts, loaded only when needed.
- **PDF reading and handing work in:** In the reader, **comments**: select text to underline it or strike it through (alongside the highlight colours), add a comment to any highlight, or put a sticky note anywhere with the comment button; the Highlights panel lists them all. **Listen** reads the PDF aloud a sentence at a time, marking each one on the page (the Listen voice and a speed of 0.75× to 1.75×). The PDF's **links** work (web and email links open in a new tab; others are ignored) and **Contents** shows its own table of contents. **Compare** (when a file has more than one version) shows what changed in the text, word by word. In Edit, under **More**: **Quick Fill** (your name, student ID, class, date and initials, kept on the device, placed with a click, and Fill Matching Fields for forms), **Header** (header text and page numbers on every page, upright on turned pages), and **Recognize Text** for scans: it reads the pages on the device (Apple Vision in the iPhone and iPad app, Tesseract.js everywhere else, in English, Spanish, French, German, Italian, Portuguese and Latin), so nothing is sent. With AI Features set up, AI can read handwriting and pages the device reads poorly; before anything is sent it says that a picture of each page you pick goes to that AI company and that nothing else from the file is sent. The recognized words become invisible text over the scan (a new version), so it can be searched, selected, highlighted and edited. **Download PDF** now has options: include highlights, comments and handwriting (as standard PDF comments), **lock** it (form answers and markup become part of the page; links still work), and make it **smaller** (pictures re-saved at 150 or 100 dpi). **Scan to PDF** (in Files, and Scan Pages in Pages): take or pick photos of pages; each page's corners are found (or dragged into place), the page is straightened and given a look (Document, Color, Gray or Black & White), and the pages become one PDF in Files. Photos stay on the device until the PDF is saved. **Ask This PDF** sends a short PDF whole; on a long one it sends the passages that match, or the openings of pages from across it for a question about the whole reading, and says so. **Study** says which pages it used and offers the pages still to go. A scan gets a Recognize Text button in both. Cards written but not added wait on that PDF (`studyboard:pdeCards`).
- **More PDF tools:** In Edit, under **More**:
  - **Make Fillable** finds a flat worksheet's blank lines (drawn or typed as underscores), writing boxes and tick boxes. It names each from the words beside it. You check the list and add them, or draw fields yourself, and they become real form fields when saved.
  - **Stamp** adds Draft, Final, Graded, Reviewed, Completed, Late, Approved, Confidential or your own word, optionally dated, in red, blue or green.
  - **Watermark** adds faint text across every page.
  - **Link** lets you drag a box to link to a web address or a page; clicking one of the PDF's own links takes it out.
  - **Redact** takes private words and pictures out of the file for good. Find a name, an email, a phone number or an ID number (or **My Details**, kept on the device), or drag over or tap anything on the page; everything marked is listed to check first. The letters, picture areas, drawings, comments, links and form answers under the boxes are removed from the file, along with its hidden details (title, author, keywords), attachments and scripts. The new file is opened again and checked before it's saved as a new version, and it then offers to delete the earlier versions, which still have everything. A page that can't be cleaned safely can be turned into a picture instead, and it asks first. What to know: a gap's width still hints at how long a removed word was; a box that covers only a sliver of a letter leaves that letter; copies already sent or downloaded don't change. Engine: `src/js/99-pdf-redact.js`. Tests: `tests/pdf-redact*.js`.
  - **History** keeps every change this session, with Undo, Redo and Go Back to Here. Ctrl+Z, Ctrl+Shift+Z and Ctrl+Y work too.
- **Arranging edits:** Shift+click picks several things to move, align or spread out. Ctrl+C, Ctrl+V and Ctrl+D copy, paste and duplicate.
- **The PDF's own pictures:** Click one to move, resize, replace or take it out.
- **Contents:** You can edit the Contents list (bookmarks) and save it into the PDF.
- **Passwords:** **Download PDF** can add a password. Studyboard doesn't keep it, and your copy in Studyboard stays without one. A PDF with a password asks for it when opened in the reader, and the password isn't kept.
- **Large PDFs:** Page previews load as you scroll, and Find shows its progress.
- **New reader buttons:**
  - **Turn In** makes a copy to hand in: your name, class and date at the top, page numbers, locked, and made smaller until it's under a size you choose. It then marks the task done.
  - **Ask** answers questions from the PDF only, citing the pages. Click a page to go there with the quote marked. It sends only your question and the passages that match it, and says so first.
  - **Study** makes flashcards (each linked to its page), a practice quiz or an outline note from the whole PDF, a page range or your highlights. It says what's sent first. Without AI, highlights you commented on become cards.
- **In Files:**
  - **Convert** turns a PDF into a Word document (text, headings, lists, tables, pictures, links and columns; Easy to Edit, or Looks Like the PDF; a scan is read on the device first) or page pictures (PNG or JPEG, a ZIP for several). It also turns Word (.docx), PowerPoint (.pptx) or pictures into a PDF. Conversion happens on the device and isn't exact: fonts become standard ones and complex layouts are simplified.
  - **PDF Batch** applies one change to many PDFs: make smaller, header and page numbers, watermark, lock, recognize text (AI, with the notice) or a password. Passwords come as a ZIP; every other change saves a new version of each file.
- **Group review:** Not available yet. The groundwork is in place but switched off. See GROUP-REVIEW.md.
- **Pen and handwriting (iPad app only):** write and draw with Apple Pencil over a PDF's pages in the reader (Pen), and on a note's drawing page (Draw in an open note). Pen in six colours and three widths (pressure changes the width), a highlighter that sits under the ink, a stroke eraser, Undo / Redo and Clear Page (asks first). Fingers scroll and zoom while the Pencil writes (Draw with Finger lets a finger write too). With AI set up, a drawing can be sent through Photo to Note (Turn Into Typed Notes). Ink is kept on the file or the note as compact vector strokes, merges by stroke in sync, and is shown read-only everywhere else (website, desktop, phones). Free on every plan: writing with the Pencil is just a way to take notes, so there is no Pro badge and no Pro sheet. Turning it into typed text stays an AI feature (Photo to Note here, and A on the whiteboard, which is Pro). Only `SBINK.available()` in `index.html` (module `99-ink.js`) decides where the tools appear: the native iOS app on an iPad. Tests turn it on with localStorage `studyboard:ink-test` = `1`.
- **Record a Lecture** (in Notes; the free plan records one lecture every two weeks): live captions where the browser has a speech service, marks, Transcribe with AI (a Gemini key; the audio goes to Google in 5-minute parts), then AI study notes or the transcript as a note, and Make Flashcards. The recording can be kept in the course's Lecture Notes folder (counted in file storage). It uses the microphone only while recording. Dates said in class (Heard in Class) are checked against the course's tasks with one rule (`LECCHAIN.inPlan` in `99-lecture-chain.js`, used by Photo to Note too): already there, there on another date (Move), maybe the same (it shows both), or new. A recording that was never saved shows in Today's Plan and on the course page until it's finished or deleted. Transcribing a saved class writes its summary, study notes and draft cards too. An uploaded recording is filed under the class held when the file was made. An audio file in Files has Make Class Notes. Tests: `tests/class-capture.e2e.js`.
- **Lecture Replay** (with Record a Lecture): the saved lecture has one player (play, back and forward 10 seconds, a slider, 0.75× to 2×, remembered), and every paragraph of the transcript, ★ mark, summary point, line of the student's notes and page of the slides added to the lecture or its class page plays from the moment it was said, lighting up as it plays. Notes typed in the recorder keep the time each line was written (and are placed where its words were said just before); notes and slides added afterwards are matched to the transcript on the device, without AI. **Fix Times** sets any line or page to the moment playing (for handwriting or scans). **Hear It** on a card made from a lecture plays the 30 seconds where its answer was taught. A small pill keeps playing after the sheet closes. Timings are kept as `f.tr.tAt`; older lectures get estimated times. The pure matching code is unit tested in `tests/replay.test.js`. **Slides with the lecture**: each page of a slide file kept with a lecture gets its part of the recording (`RPLAY.slideSpans`, on the device, without AI): the slides are walked in order through the transcript, each change placed at the sentence where the next slide's words start, a slide gone back to gets a second span, and picture-only or skipped slides get an estimated share (≈). Pages turned in the reader while recording are saved as `lec.turns` and are exact. In the reader, a lecture bar plays each slide's part as the student turns to it (**Play This Slide**), **Turn With Lecture** turns the slides as the lecture plays, and **Set This Slide Here** fixes one by hand. For Studyboard AI Pro students, only the slides with words that the match was unsure of go to the AI, once per lecture and file (task `slidemap`, low effort, text only), kept as `lec.aiSlides`. **Who gets it**: like Capture This Class itself, Pro, or a lecture made with one of the free plan's free captures (`lec.taste`, which keeps all of it); using up the free captures uses up the slides with them. On the free plan, slides with any other lecture show "Hear the Lecture With These Slides" with the Pro tag. **Going over the slides**: Review on a slide file in the lecture's Slides and Notes shows each slide with its picture, its time (tap to play), what's highlighted and commented on it in the reader, and a notes box kept on the slide itself (a comment on its page, `hl` with `lec`, so the reader shows it too). Highlight and Draw on It opens the slides at that page with the lecture's bar and a Back to the Lecture link. **Slideshow** (in the slides' Review and the reader's lecture bar, PDF slides): the slides full screen, one at a time, with the lecture playing; Turn With Lecture (on to start) turns them as it goes, and going to another slide (arrows, swipe, a tap at the side, the keyboard) takes the lecture there and keeps playing. My Notes shows the slide's marks and notes box. Space pauses; Esc closes, still listening.
- **Lecture to exam** (with Record a Lecture): on a saved lecture, Make Study Notes (AI, from the transcript plus attached slides) files a note under the course with the lecture's date and a link back; the note offers Make Cards for the course's deck (AI draft cards, checked before study); Exam Prep then pulls the cards in by lecture date. The lecture step is Pro. Cards from notes and Exam Prep stay free, as before (any note's cards record where they came from, so a free exam pulls them in too). Without AI: the transcript as a note, and cards made on the device.
- **Two-way calendar sync** with Google Calendar or Outlook (Calendar Sync > Two-Way): a calendar called Studyboard kept up to date, moves made there come back, and the student's own events come in as busy time for Today's Plan. Needs the `calendar-sync` function and your Google and Microsoft app registrations (SETUP-GUIDE.md, "Two-Way Calendar Sync"); while they aren't set up the tab says so.
- **Email to Studyboard:** a private address to forward emails to (Settings > Quick Capture); what's found waits in Check and Add. Needs Cloudflare Email Routing and the `capture-email` function (`cloudflare/email-capture/README.md`); hidden until `CAPTURE_EMAIL_DOMAIN` is set.
- **Quiz Me** in Ask Your Course: after an answer, a short tutor asks one question at a time from the answer's sources, checks typed answers with AI and explains each with its source, then saves the questions as a practice quiz. Free accounts get 1 session every two weeks, then a PRO badge and the Pro sheet. Read Page N on a cited PDF page is free, like the reader.
- **Cards From a Link:** paste a YouTube video or an article's address into Create with AI, and it becomes draft flashcards plus a summary note for the course. The AI writes everything in its own words, credits the source with its title and link, and links the note to the deck; every card is checked in Review Before Saving first. YouTube videos need a Gemini key; with any key the text or transcript can be pasted instead.
- **Autopilot:** once a day, the first time Studyboard opens, the catch-up the free plan offers one tap at a time is done for you: missed Exam Prep sessions are re-spread over the days left (and re-planned when an exam moves), a passed step of a broken-down assignment moves into the next real free time before it's due, and an overdue Study task gets the next free day. Real due dates, school-synced items, classes and events never move, and anything that can't fit before its deadline stays put and is named instead. It counts only what is left of today (your study hours, your calendar and the time of day), and keeps room for real work that's due soon, so a day is never filled past what it holds while another day has room. Today's Plan says it once, with where things went ("Autopilot moved 2 sessions to Fri and Sat. See What Changed · Undo"), with each move's from, to and why, and one Undo for the whole run. "Your week still fits" shows only when Today's Plan's own time check agrees; when it had to use a full day it says "It's a tight fit." Settings, Study Plan: On (default for Pro), Ask Me First (the same line as a proposal with Apply / Not Now) or Off. **Day Off** (Take Today Off on Today's Plan, or Take This Day Off on a calendar day) is free for everyone: no study time is planned that day and it counts as a rest day for the Gentle Streak; with Autopilot, that day's sessions and steps move to other free days straight away.
- **Smart Reminders:** when a task due this week needs most of the free time left before it, one calm nudge at the start of the next real free window, worked out from Availability, classes and events (or the daily study hours when Availability isn't set): "You have 2h free tonight and this needs about 3h by Thursday. Start now?" Tapping it opens the task, and in the app it offers Start Focus. At most one per task per day and two a day in all, never in quiet hours, never on a task already worked on today, and never right next to a regular reminder. One switch in Settings, Reminders and Notifications, on by default for Pro.
- **Teach It Back:** on each topic in an exam's Prep Plan (and on teach-back and recall sessions), explain the topic in your own words, typed or spoken where the browser can listen. AI checks it against the topic's own linked cards, notes and files, and lists what you got right and what you missed or got wrong, each with its source. One tap sets the suggested Shaky, OK or Strong (with Undo), and Make Cards From What I Missed adds draft cards to the topic's deck to check first. A topic with nothing linked asks you to link material, or checks against general knowledge with a clear label. What's typed is kept on this device until it's checked, so closing the tab loses nothing. Choosing what's on the exam can be skipped (Skip for Now) and isn't asked on the day the plan was made. The points missed go to the next Quick Check and to Last Look.
- **Formula and Diagram Sheet (on hold, hidden in the app):** for an exam, every formula (LaTeX shown readably), term-and-definition card or note line, and picture card (labels numbered) linked to its topics, plus lecture cards Exam Prep pulls in by date, on one dense printable sheet grouped by topic, with duplicates removed. From the exam's Prep Plan, or as the fifth page in Print and PDF. No AI needed.
- **Version History:** earlier versions of every note and deck from the last 30 days, saved at most every 10 minutes while editing and always right before something risky (deleting cards, an import, an AI rewrite); reviews never count. In the note's Versions sheet and under Earlier Versions in Edit Deck, together with versions from online backups. Preview first, restore with Undo; restoring a deck brings deleted cards back, and cards with only small fixes keep their review schedule. Free accounts keep the note history they have today (the last 20 versions, on this device).
- **Rubric Check** (1 free check a month on the free plan): "Check Against Rubric" on an assignment, project, lab or paper reviews the draft (pasted, uploaded as PDF, Word or text, or picked from Files) against the rubric, which fills itself in from the school site, an attached rubric file or the task's notes. Each criterion gets Strong, OK, Weak or Missing, a short quote from the draft and one suggestion, and weak spots can become checklist steps on the task. It needs the student's own AI key (the draft goes only to their provider) and gives feedback only: it never writes or rewrites their work. A draft pasted here is kept on the paper's My Doc in Writing Studio when that's empty, and the rubric is kept on the task. **Show in Draft** marks the words a line is about. Check Again checks at once when the draft has changed (never with the free monthly check), and steps a new check finds done can be ticked together, with Undo. A recorded talk is checked from what was said in its last recording.
- **Writing Studio:** "Writing Studio" on a paper, essay, project or lab. A reference manager for that paper:
  - **Citations** are made on the device by citeproc-js (the CSL engine Zotero uses; `vendor/citeproc-2.4.63`) with real CSL styles: APA 7, MLA 9, Chicago author-date and notes-bibliography, IEEE, Harvard (Cite Them Right), AMA and ASA come with the app and work offline; **More styles…** searches the 10,000+ styles in the Zotero Style Repository and keeps the ones added on the device. Sources are CSL-JSON: 18 item types, authors, editors and translators (people or organisations), editions, series and identifiers. The style the assignment names (APA, MLA…) is picked by itself.
  - **Adding sources:** paste a DOI or arXiv ID (looked up at doi.org, Crossref as a fallback), an ISBN (Open Library) or a link (its citation tags when the site allows; otherwise filled in by hand); add a PDF from Studyboard (its DOI is found in the text); type one; **Import File** (BibTeX, RIS or CSL-JSON, from Zotero, Mendeley, EndNote or Google Scholar); **My Library** (sources in the student's other papers). Duplicates are skipped.
  - **Zotero:** Connect Zotero with an API key (zotero.org/settings/keys/new, read access). It stays on the device and requests go straight to api.zotero.org. Browse My Library and group libraries by collection, search, tick and add; **Update From Zotero** refreshes them. Nothing is written back to Zotero.
  - **Quotes** from reader highlights (with the page and a link back), an **Outline** with sections (or the paper's milestones) and drag-and-drop, exported to Word (real footnotes for note styles), Google Docs or text; the source list exports as BibTeX, RIS or CSL-JSON.
  - **From the PDF reader:** select text (or tap a highlight) and **Add to Paper**, beside Note and Card. With one open paper for that PDF's course the quote goes straight in (one message with Undo and Open); with several it asks which, the paper the PDF is attached to (or already cites) first. The PDF becomes one of the paper's sources if it isn't yet, and its details fill themselves in from the DOI in the PDF. A highlight already quoted says **In Paper ✓**.
  - **From the paper's milestones:** each step of a broken-down paper has a Writing Studio button that opens the right tab with its progress: Find sources (Sources, "3 of 5 sources", from the step or the assignment's minimum), Take notes (Quotes), Outline (Outline), Draft (My Doc), Revise and Proofread (Citations, then the rubric). Once the draft is long enough, Writing Studio asks whether the draft step is done. A paper's progress is the larger of its draft and its checklist, so steps added later never lower it. Work that isn't writing (a problem set, a code project) gets no writing stage, and writing with no sources asked for starts at the draft. A draft typed or pasted in My Doc is saved as it's written; a newer one from a linked document or another device is never overwritten. Lengths leave out the reference list. The Outline shows what the paper is graded on in one line. Rubric Check now shows only on a paper's draft, revise and final steps.
  - **Check:** the draft is checked on the device for sources never cited, citations that match no source, quotes without a citation, the reference list (missing, misnamed or incomplete), common slips for the style, and the assignment's style and minimum number of sources. It never writes the student's work.
- **Concept Maps:** a **Concept Map** card in a course page's side column (once the course has links to map; the course's button row stays at five) and a **Concept Map** button in an exam's Prep Plan. Built from what's already linked (exam topics and their material, `[[links]]`, decks and what their cards were made from, classes and what's filed under them), no AI. Drag, rename, hide, add ideas, connect and label; the changes are kept on the course or exam with Undo. Nodes open their note, deck, PDF, class or exam. **Colour by Knowledge** (Shaky / OK / Strong), **Fill In the Map** (topics and ideas hidden, a word bank) and **Suggest Connections** (AI, with the student's key or Studyboard AI; sends node names and the first lines of notes; each suggestion is ticked before it's added).
- An optional **supporter badge** next to the person's name in groups, and Early Access to new features. The first paying members get a Founder or Early Supporter badge instead (see "Founders and Early Supporters").
- **Pro groups:** one Pro member can turn Pro on for up to **5 groups**, and every member of those groups gets the extras below while that person stays on Pro.
- Later: built-in AI credits (a switch that stays off for now).

In the app, **Settings > Studyboard Pro** shows the plan, what Pro adds, how much storage you use, and **Your Devices**.


**Studyboard Plus** ($2.99 a month, website only): everything above except the built-in Studyboard AI, which the server leaves out from the price paid (`ai_included`). **Studyboard Credits** keep single shop items for good without a plan. Both are set up and switched off; see CREDITS-GUIDE.md.

### The Yearly Price and Back to School

**Status: the $39.99 first year is switched off (Dec 13, 2026).** `yearlyIntro` and `welcomeIntro` were removed from the live `prices`, so the back-to-school price, the welcome price and the "Just for You" price after a free month are all off: yearly is $44.99 everywhere, and the website no longer mentions the first-year price. The code, the coupon and `yearlyIntroWindows` are still there, so everything below works again once it's back. **To bring it back:**

```sql
update public.studyboard_config set value = value || '{"yearlyIntro": "$39.99"}'::jsonb, updated_at = now() where key = 'prices';                        -- back to school and "Just for You"
update public.studyboard_config set value = value || '{"yearlyIntro": "$39.99", "welcomeIntro": true}'::jsonb, updated_at = now() where key = 'prices';  -- and the welcome price
```

(and put the dates back on `website/index.html` and `website/account/index.html`).

The yearly plan is **$44.99 a year**. **Back to school**, from **August 25 to September 25** and **January 5 to February 5** (UTC dates, both days included), a yearly plan started on the website costs **$39.99 for the first year**, then renews at $44.99. Anyone without an active subscription can take it, lapsed subscribers included. Anyone already on the old $39.99 yearly price keeps it (Stripe keeps a subscription on the price it started with).

- **One rule, two places:** `prices.yearlyIntro` and `prices.yearlyIntroWindows` in `studyboard_config` drive both the app (`introWindow` and `yearlyIntro` in `src/js/10-plan.js`) and `create-checkout` (`inIntroWindow`), which adds the Stripe coupon `STRIPE_COUPON_YEARLY_INTRO` only inside a window. The price shown is the price charged.
- **The Pro sheet** during a window: the yearly tile is marked Back to School, with ~~$44.99~~ **$39.99 / first year**, "until Sep 25" and "then $44.99 a year". The button says "Yearly, $39.99 for the first year", and the renewal terms say until when and what it renews at. Outside a window it shows $44.99 a year. The store apps always show the regular price (set up an App Store or Google Play introductory offer if you want it there; the store's payment sheet shows what's charged).
- **The popup** (`btsTry`): once per offer per account (each window, and each free month that ends) (`settings.btsSeen` syncs, so other devices don't ask again). It's for a signed-in account without a paid plan. It never opens over a sheet, the Focus timer, onboarding or Exam Mode, or within a day of a Pro sheet. Not Now ends it for that window. Someone whose free weeks end inside a window sees it right after them, in place of the "free weeks have ended" note.
- **Just for you, after a free month (campus cards):** when a free month from a code (such as a campus card) or an invite reward ends (`promo_until` passes; lifetime codes don't count), that student gets the same $39.99 first year for **`prices.codeOfferDays` (14) days**, whatever the date. It comes as a thank-you popup ("Thanks for Trying Pro… This price is yours until Oct 12"), not a semester sale, and the yearly tile says **Just for You**. `create-checkout` checks the same `promo_until`. If both offers are open, it's the "Just for You" one. Set `codeOfferDays` to 0 to switch it off.
- **On free Pro, inside a window:** someone on the free weeks or a grant that runs past the end of the window can **lock in** the price. Stripe starts the subscription with a trial to the end of their free Pro (`subscription_data[trial_end]`, at least 48 hours away), so they're charged $39.99 then and lose no free days. The Pro sheet says "Nothing to pay until Oct 3, when your free Pro ends". They get the popup in its "Lock In" form in the window's last 7 days. Someone on a code's free month can lock in from the Pro sheet too, but gets no lock-in popup: their own offer comes when the month ends. Lifetime codes and grants don't defer.
- **The Today's Plan "New term" card** shows the offer during a window.
- **The welcome price, all year round (`prices.welcomeIntro`, switched on and then off again on Dec 13, 2026; see the status note above):** during the two free weeks, the same $39.99 first year is offered for **locking the yearly plan in before they end**, whatever the date. It sits **beside** the no-card free weeks, never instead of them: the welcome popup still says "No card needed", "Let's Go" stays its main button, and the offer is a box under it with a "See the Welcome Price" button. The reasons it gives, each one true of the checkout: the lowest price there is (about $3.33 a month against $6.99 paid monthly), **nothing to pay until the free weeks end**, nothing at all if they cancel before then, and the price ends with the free weeks. The Pro sheet's yearly tile is marked **Welcome Price** with "Nothing to pay until Dec 18, when your free Pro ends", and the fine print says Monthly and Quarterly start today and that Studyboard AI Pro starts with the first payment. One note comes with about 3 days left (while the charge can still wait: Stripe needs 48 hours), and the last-day note names the price. In the last 48 hours the price still applies but is charged straight away, and nothing says otherwise. After the free weeks the regular $44.99 shows. Inside a back-to-school window that offer is the one named, and with `welcomeIntro` on the free weeks defer its charge too. `create-checkout` applies the same rule (`welcomeOffer`: `source` "welcome" and `trial_until` ahead), so the app never shows a price the checkout won't charge. Website checkout only: the store apps show the regular price.
  - **Until the first payment** a locked-in account keeps the free weeks' small daily Studyboard AI Pro (`tierOf` in `cloudflare/ai-pro/src/pro.js`, with `TRIAL_AI` on), so locking in early never takes anything away. The full allowance starts with the first payment, as for every lock-in, so subscribing and cancelling can't be used for free AI.
  - **Switching it on**, in this order: deploy `create-checkout`, deploy the AI worker (`cd cloudflare/ai-pro && npx wrangler deploy`), ship the app, then
    ```sql
    update public.studyboard_config set value = value || '{"welcomeIntro": true}'::jsonb, updated_at = now() where key = 'prices';
    ```
    **Switching it off:** `value - 'welcomeIntro'`. Anyone already locked in keeps their price. It needs `yearlyIntro` and the coupon, like the other offers.
- **The coupon** is **$5.00 off, repeating for 11 months**. A yearly plan's first charge is always within 11 months (straight away, or at the end of free Pro), so it covers the first charge and never a renewal. "Once" isn't used, because with a deferred start it could land on the $0 trial invoice.
- **Promo codes:** Stripe doesn't allow a coupon and promotion codes on one checkout, so a back-to-school checkout takes no promo code. Everything else takes them as before.
- **The website** (`website/index.html`, `website/account/index.html`) names the dates. Change them there too if you move the windows.

**Price and coupon ids in the database:** `create-checkout` takes the monthly, quarterly and yearly prices and the coupon from `studyboard_config.stripe_prices` (`monthly`, `quarterly`, `yearly`, `yearly_intro_coupon`) when they're set there, ahead of the secrets, and `billing-webhook` recognises `monthly`, `quarterly`, `yearly` and `yearly_prev` from there too. The $6.99 monthly price is `price_1Um3mWFT8I9EapuBlzFiB6Ma` and the $16.99 quarterly price is `price_1Um3mWFT8I9EapuB3HF9iCTA` (December 2026; before that they were $4.99 and $11.99). They aren't secrets (anyone sees them at checkout, and the coupon has no promotion code to type), and only the service role can write that table (clients can only read it), so this is as safe as the secrets and can be changed with SQL. This project uses the table:
```sql
update public.studyboard_config set value = value || '{"yearly": "price_1UhcSCFT8I9EapuB8XuHNmTO", "yearly_prev": "price_1UYeBDFT8I9EapuBk6vcva0I", "yearly_intro_coupon": "BACK_TO_SCHOOL_FIRST_YEAR"}'::jsonb, updated_at = now() where key = 'stripe_prices';
```

**Setting it up** (or with secrets instead of the table; repeat in test mode for a test project):
1. **Stripe, Product catalog > Studyboard Pro > Add another price:** $44.99, recurring yearly. Save its id as the `STRIPE_PRICE_YEARLY` secret. Keep the old $39.99 yearly price **active** so existing subscribers renew, and save its id as `STRIPE_PRICE_YEARLY_PREV` (`billing-webhook` keeps recognising it as a yearly plan).
2. **Stripe, Coupons > New:** $5.00 off, USD, Duration **Repeating, 11 months**, applies to Studyboard Pro. Save its id as `STRIPE_COUPON_YEARLY_INTRO`.
3. Deploy `create-checkout` and `billing-webhook`.
4. **SQL Editor:**
   ```sql
   update public.studyboard_config set value = value || '{"yearly": "$44.99", "yearlyIntro": "$39.99", "yearlyIntroWindows": ["08-25..09-25", "01-05..02-05"], "codeOfferDays": 14}'::jsonb, updated_at = now() where key = 'prices';
   ```
5. Upload the website.

**Moving the windows:** change `yearlyIntroWindows` (month-day pairs; a window can run over New Year, e.g. `"12-20..01-10"`) and the dates on the website. **Ending the offer:** remove `yearlyIntro` (`value - 'yearlyIntro'`). `create-checkout` refuses a yearly checkout inside a window if the coupon secret is missing, so nobody is ever charged more than the app showed. `supabase-functions/tools/test-functions.mjs` and `tests/yearly-intro.e2e.js` check all of this.

### The Two Free Weeks, Start to End

0. **When they start (`prices.trialStart`).** With `"trialStart": "setup"` (what `supabase-plans.sql` sets on a project that has no choice yet) the two free weeks don't start at sign-up. They start the first time the account has **one course and three deadlines** in (`plans_is_set_up`, checked by `studyboard_begin_free_weeks`, which the app calls after each sync and every 30 seconds for a while), so a student tries Pro on their own work and not on an empty planner. Until then the Getting Started card, the Pro sheet and onboarding say what's still needed. Everything in the steps below is the same from that moment on. **To go back to starting at sign-up:**

    ```sql
    update public.studyboard_config set value = value || '{"trialStart": "signup"}'::jsonb, updated_at = now() where key = 'prices';
    ```

    (and `"setup"` to switch it on again). Accounts that signed up while it was `"setup"` and never set up have no free weeks yet; they still get them when they do set up.
1. **Sign up.** Once the email is confirmed (and, with `trialStart: "setup"`, once the planner is set up), the account gets two free weeks of Pro (`plans_welcome_trial`: one per email, Gmail dots and +tags count as one, throwaway domains blocked). Storage, devices and group size stay at the free amounts the whole time (20 MB files, 20 MB synced data, 2 devices), so nothing has to be deleted when the weeks end.
   **Course colours when signing up.** In the first run, an account on its free weeks picks **any colour** for each course with the colour dot (also while the free weeks are still being confirmed, or the account's plan is still loading). The colours picked stay after the free weeks end. After them, on the free plan, the course editor offers the 15 standard colours only (the rainbow wears PRO). A course that already has its own colour keeps it, shown as the picked colour, and saving the course doesn't change it. With no account, or an account already past its free weeks, the first run offers the standard colours only (`anyColorHere` in `40-onboarding.js`; tests `signup-colors.e2e.js`).
2. **AI during the free weeks.** With `TRIAL_AI` on (cloudflare/ai-pro, "The free weeks' taste"), they use a little Studyboard AI Pro each day and are **not** asked to download the on-device AI. With it off, the download is offered as before. Automatic AI (the background planning help) doesn't run during the free weeks: Today's Plan uses the app's own code-based ranking, and all of the free AI is there for what the student asks. (A daily AI update was tried and dropped: everything automatic AI adds only shows while it's on, so it would vanish by the next day.) It starts with Pro, or runs on the student's free Gemini key if they added one.
3. **When the day's free AI runs out.** The first time (the day's share, or the whole free weeks' allowance): one friendly popup with two ways to keep going, Get Pro (about 10 times as much each week, starting right away) or download the free Studyboard AI Free 16GB or 8GB on a computer that can run it. Every time after: only a short note at the bottom with See Pro. A downloaded free AI takes over whenever the day's Studyboard AI Pro is used; the next day (UTC, as the server counts) Studyboard AI Pro is used again first.
3. **Buying Pro during the free weeks** ends them: Pro (with its full Studyboard AI Pro) and the payment start right away.
4. **Stretched through an exam (once).** Pro's best reasons to pay (Exam Prep, Mock Exam, the Exam Day Forecast, Fix This Grade) need an exam close by, and a student who signs up at the start of term often has none in their two weeks. So when the free weeks are about to end and the student has an **Exam** due within 10 days of their end, the free weeks are stretched through that exam day (`studyboard_extend_free_weeks_for_exam` in `supabase-plans.sql`; the app asks in `10-plan.js`, `stretchTry`).
   - **When:** the app asks in the last 2 days of the free weeks, or up to 3 days after them (so someone who didn't open the app in time gets Pro back), and only when its own copy has such an exam; the server finds the exam in the account's synced items itself and has the last word. It picks the soonest open Exam (not a Quiz, a finished exam or a Study session for one) that ends after the free weeks. The new end is noon UTC the day after the exam, which is past the end of the exam day in every time zone.
   - **Once per account** (`studyboard_exam_stretch`, which keeps the exam, its day and both end dates), and the free weeks are already once per email address. Only the welcome weeks: not Pro from a code, a gift or a plan, and not when Pro carries on after the free weeks anyway (a friend's invite stacked after them).
   - **What the student sees:** a note naming the exam ("BIO 110 Midterm is on Thu, Feb 12, so your free Pro now lasts through it. Exam Prep, Mock Exams and the Exam Day Forecast are yours until then. Good luck!"). The last-day note then says "Your free Pro ends tomorrow, after BIO 110 Midterm", and the Pro sheet's heading is "Your Free Pro, Through Your Exam". If the stretch comes after the free weeks ended, it comes before the end popup, which then shows at the new end. Each stretch is counted in the upgrade counts as `shown` / `exam-stretch`.
   - **Cost:** next to nothing. Storage, devices and group size stay at the free amounts, and the AI's budget (Starter AI's, or the free weeks' 9 cents) is the account's own whatever the dates. A student could add a made-up exam to get the days: once, 10 days at most, for the same free amounts.
   - **The number of days** is `prices.examStretchDays` (10 unless set, at most 14). **To switch it off:** `update public.studyboard_config set value = value || '{"examStretchDays": 0}'::jsonb where key = 'prices';`. Tests: `tests/exam-stretch.test.js` (the server, on a local Postgres), `tests/exam-stretch.e2e.js` (the app).
5. **The last day:** a short note.
6. **When they end:** one short popup that reads in a glance: that they used Studyboard AI Pro (about 10 times as much each week with Pro), three bars comparing the AIs, six Pro features with icons, the back-to-school or Just for You price when one is open, one line that everything they made stays, and the monthly and yearly price. Two buttons: **Get Pro**, or **Continue Without Pro**. On a computer that can run the free AI, the second opens a small popup offering Studyboard AI Free 16GB or 8GB (whichever fits), or no AI. The back-to-school popup doesn't show as well.

### Pause Until September (at the Cancel Step)

A student who cancels in spring usually means "not over the summer". So **Cancel Subscription** on a card plan billed monthly or quarterly also offers **Pause Until Sep 1**, from early March to mid August (September 1 has to be 2 weeks to 6 months away, and after the time already paid for). Yearly plans, App Store and Google Play plans, and plans not charged yet don't get the offer.

- **What a pause does:** nothing is refunded and nothing is charged over the summer. Pro (and Studyboard AI Pro) last to the end of the time already paid for, then the account is on the free plan. On September 1 the card is charged the plan's usual price and Pro is on again. The confirm box says all of this before the student chooses.
- **While paused:** the Pro sheet says "Paused for the summer" with both dates, **Start Again Now** charges the card today and turns Pro back on, and **Cancel Subscription** still works (then September's charge never happens).
- **How it's done:** `create-portal-session` with `flow: "pause"` moves the subscription's next charge to September 1 in Stripe (`trial_end`, no proration) and notes the two dates in the subscription's metadata (`sb_pause_resume`, `sb_pause_paid_until`). `billing-webhook` reads those, keeps `pro_until` at the paid-for date and ignores the pause's $0 invoice, so the summer is never free Pro. `flow: "resume"` ends it early. The app remembers the pause in the synced settings (`planPause`) to show the status. Stripe emails its usual "trial ending" reminder a few days before September 1 if that email is on in Stripe.
- **To switch the offer off:** in `supabase-functions/create-portal-session/index.ts`, make `pauseDate` return 0 and deploy. Plans already paused still start again on September 1.

### Pro Moments (Meeting Pro Features Where They Help)

`src/js/99-pro-moments.js` puts Pro features where the student already is, at the moment they'd help, instead of only in lists and menus:

| Where | When | What it opens |
|---|---|---|
| Today's Plan: a **Mock Exam** button on the exam's row, or on one of its study sessions (in Do This Next or the list) | An exam with a Prep Plan is 2 to 14 days away and hasn't had a mock | Mock Exam for that exam |
| Today's Plan: a **Stuck?** button on one homework-like task (problem set, worksheet, lab, assignment; not an essay, reading or project) | It's due today or tomorrow and AI is available | Solve a Problem, on that task's course |
| The class's own tile in **today's timeline** (top of Today's Plan): **Record** | From 15 minutes before a class to its end | Record a Lecture for that course |
| The same tile: **Rec · 12m** / **Add Recording** / **✓ Transcript** | While recording / up to 3 hours after an unrecorded class / once it has a recording | The recorder / audio upload (a phone voice memo) / the class with its transcript and summary |
| A **"PHYS 101 is on now"** card, only where the timeline isn't on screen (Task Board view) | A class is on | Record a Lecture for that course |

**What keeps it from being pushy:** each one is for discovery, not selling. It stops for good once the feature is used, after it's been seen on 7 days (the class card after 3 classes; the timeline tile is part of the schedule and doesn't retire), or after Not Now twice. It never shows on the free plan when there's no free use of that feature left (that would only be an ad), and it never shows a price or a Get Pro button: it opens the feature itself, with any free use mentioned quietly ("1 free"). At most one of each button a day, and the card is the only card it adds: it gives way to every other Board card and any open sheet, and on the free plan waits a day after any Pro sheet (`studyboard:proShownAt`, the same rule as offers and the companion's Pro mentions). None in a guest preview, Exam Mode or Essentials. Kept in `settings.moments`, so it syncs. Tests: `tests/pro-moments.test.js`, `tests/pro-moments.e2e.js`.

### Fix This Grade

`src/js/99-fix-grade.js`. On a course's Grades tab, under Target Grade, a **Fix This Grade** button shows while the course is under its goal (or needs better than its average so far on the rest to reach it). It opens a sheet worked out on the device from the student's own data, with no AI:

1. **Where You Are:** the current grade and letter, the goal, the average needed on what's left, and how much of the course is still to come, all from the Grades tab's own math (weights, category weights, drop rules, bonus and extra credit).
2. **Where the Points Went:** course points lost so far (an item worth 25% marked 78% lost 5.5 of the course's 100), grouped by type (Exams, Quizzes, Labs, Assignments, Missed work), largest first, each item with its weight and mark. The same points as the Grades tab's Where Your Points Went.
3. **What Went With Your Better Marks:** only when the data is there. Marks on work started 3 or more days before it was due against work started the day before or on the day (start dates from focus sessions, logged time and moves out of To Do). This course's marks when each side has 2 or more, else all courses'; left out with fewer, or when starting early didn't go with marks at least 5 points better. It says it's what went together, not a cause.
4. **Your Plan:** the graded work due in the next 3 weeks with the biggest payoff (its share of the course × the room above the usual mark on that kind of work in that course), up to 3 items, sooner due dates placed first. Each gets 1 to 3 sessions of up to an hour (1 for every 2 course points of payoff; fewer when Exam Prep or an earlier Fix This Grade already planned some), spread over the 14 days before it's due, at most one a day, in free time inside the student's study hours with classes, events, availability blocks, days off and other pinned study around them, within the day's study budget. **Add N Sessions to My Calendar** makes them Study tasks pinned at those times, in one step with Undo.

It never gives a probability. Pro, unlimited in the free weeks; then 1 a month for each course. Tests: `tests/fix-grade.test.js`, `tests/fix-grade.e2e.js`.

### Upgrade Prompts at the Moments That Matter

Nothing opens by itself: free students are never interrupted with the Pro sheet. On the free plan (never in Pro or the free weeks), once a course's free Fix This Grade this month is used, the Fix This Grade button on its Grades tab carries a PRO badge and a plain line saying so ("...this month is used. Pro has it for every course, any time."; in the 14 days before a final exam, an Exam with "final" in its title: "...With finals close, Pro has it..."). Tapping it opens the ordinary Pro sheet with the reason, so `studyboard_upgrade_stats` counts it:

| When tapped | Reason line (as counted in the upgrade stats, first 120 characters) |
|---|---|
| Any other time | "You've used this month's free Fix This Grade plan for this course (...). ... Fix This Grade shows where the points went and plans study sessions to close the gap." |
| In the 14 days before a final | The same start, ending "Finals week: Fix This Grade for all your courses, plus the Exam Day Forecast and Mock Exams for your finals, with Studyboard Pro." |

Exam Prep itself stays free, so the finals line doesn't sell it.

### Solve a Problem, Mock Exam and Ask a Parent

**Solve a Problem** (`src/js/99-solve.js`): a photographed or typed question in any subject, taught step by step: the question as read, how to think about it, steps that open one at a time (each with its why, and "Explain this step more simply"), the answer, a check, the common mistake and a similar one to try. Saves as a note. Pro, with 2 free every two weeks (`RUN_RULES.solve`). Opened from the companion's chat, search and Getting Started. The last 5 worked questions stay on their task (`task.solved`) and open again with no AI and no free use spent. Every new question starts at its first step. Tests: `tests/solve.test.js`, `tests/solve.e2e.js`, `tests/assignment-coach.e2e.js`.

**Rehearse without slides** (`src/js/99-present.js`): a talk with no slides is rehearsed on plain pages made on the device, one for the opening, each main point (1 to 10) and the closing. Timing, recording, Coach Feedback and Rubric Check work as they do with slides. A part done in under 60% of its time is marked Rushed, and the coach's tip shows before the next run.

**Mock Exam** (`src/js/99-mock-exam.js`): from an exam's Prep Plan, a timed paper of 10 to 40 questions written from the material linked to the exam's topics (the whole course when nothing is linked). The length defaults from the plan's exam format ("60 questions, 2 hours"). The student can add **a past midterm or final** as a format and wording example: the AI follows its style, reuses none of its questions, and returns a short description of the format, which is kept per course (`settings.mockStyles`) so later mocks follow it without the file. The file itself is not stored. The paper shows no answers until it is handed in (or the clock runs out), then it is marked by topic with a review, saved as a quiz (`kind: "mock"`) for Retry the Missed, and kept on the exam (`ex.mock`). Each topic's mock score counts as a quiz score in the plan's readiness, so it moves the Exam Day Forecast (`readyFor` in `97-examprep.js`). Pro, with 1 free a term (`RUN_RULES.mock`); sitting the last paper again is always free. Tests: `tests/mock-exam.test.js`, `tests/mock-exam.e2e.js`. With no format to go by, the length comes from the session booked in the plan. A paper that's written, being sat or out of time is always a tap away in the Prep Plan, and See That Paper opens the last one marked. A paper whose time ran out is marked from the answers it has; the AI reads the typed ones only when asked, and one with nothing answered isn't counted. Only the first sitting of a paper moves readiness: the same paper again is practice (`ex.mock.re`). Tests: `tests/exam-coach.e2e.js`.

**Ask a Parent to Pay** (`askParent` in `src/js/10-plan.js`): a button under the plan sheet's main button, shown only to signed-in accounts whose birthday makes them under 18 (the server's `my_age`), on the website checkout only (never in the store apps). It makes the student's own Stripe Checkout link and a ready message to copy or share; whoever pays, Pro lands on the student's account. The link lasts 24 hours. Test: `tests/ask-parent.e2e.js`.

### While Pro Is Free (Getting the Free Weeks Used)

During the two free weeks the **Getting Started** card on the Board (`src/js/97-getting-started.js`) carries a short **While Pro Is Free** list under its setup steps: up to six Pro things to try, each opened in one tap and ticked from real use.

| Item | Offered when | Ticks when |
| --- | --- | --- |
| Ask Studyboard AI Pro | the free weeks' AI is on (`TRIAL_AI`) | Studyboard AI Pro answers something the student asked |
| Solve a homework problem from a photo | AI is available | Solve a Problem gives a worked solution |
| Record a lecture | They have a course | A recording is started or uploaded |
| See your Exam Day Forecast | an upcoming exam has a prep plan | it's opened from the list |
| Get quizzed on your notes | AI is available and a course has about 400 characters of notes | Quiz Me's questions are ready |
| Try a Pro theme | always (not in Essentials) | a Pro theme is worn |

**Folding:** while the setup steps and the Pro list share the card, each part shows its next two items with the rest behind "Show N More" (one tap opens both parts; "Show Fewer" folds them again), so the Pro list always stays in view under the setup steps. Once setup is done and the card is the Pro list alone, it shows in full.

**The rules that keep it quiet:** it lives in that one card and nowhere else (no popup, no note, no badge, no email). Hiding the card hides it for good. An item only shows when the student already has what it needs, so nothing asks them to do setup work for Pro's sake. It never holds up Getting Started (its count is the setup steps alone); once setup is done the card carries on as "While Pro Is Free" until those are tried, then finishes as before. It goes when the free weeks end, and stays for a plan locked in during them until the first payment. The "free weeks have ended" popup then names what they tried ("In your free weeks you used Quiz Me and a Pro theme"). Other modules mark an item with `SBGS.mark("p_ai")` / `SBGS.mark("p_quiz")`. `tests/try-pro.e2e.js` checks all of this.

### The Free Weeks' AI and Turnstile

The free weeks' AI checks for a real person once a day with Cloudflare Turnstile (invisible: real students don't see it), so scripts making accounts can't use it. Setup steps are in cloudflare/ai-pro/README.md ("A real person, once a day"). Sign-up itself has no CAPTCHA: Supabase's CAPTCHA setting would also apply to every sign-in, password reset and email resend, and the free weeks themselves cost nothing.

### The Free AI and Cards From Notes

Making flashcards, quizzes and case studies from notes is what the free on-device AI does least well (Studyboard AI Free 8GB about 49% right on that kind of question, Free 16GB about 66%, Studyboard AI Pro about 99%). So Studyboard AI Free 8GB (and Lite) doesn't make them: the student sees "Cards From Your Notes", which says why and offers Pro (a new student's free first deck, made in the cloud, still comes). Studyboard AI Free 16GB makes them, and what it made is marked **Free AI Draft**: "Give these a quick look before you study. Studyboard AI Pro makes them from your notes at about 99%. See Pro" (on Review Before Saving, and when they appear in the deck). Every way of making them follows the rule (the study sheet, cards from links, quick add, Ask, the companion), since it's checked where they're all made (01-ai.js aiMakeStudySet).

### The Free Gemini Key (Existing Students Only)

New students aren't offered a Gemini API key anywhere: the free AI is the one that runs on their own computer, and Studyboard AI Pro comes with Pro. The option stays only for students already using Studyboard: an account made before Dec 1, 2026 (`GEM_CUTOFF` in src/js/01-ai.js), or, signed out, a Gemini key already saved on the device (adding one always needed an adult's signed-in account). For an account made since then the key box, the set-up steps and every "free Gemini key" suggestion are gone (AI Features, Settings, search, grades, chat, onboarding, Rubric Check, links, the in-app assistant and help), and a Gemini key that reaches the account anyway (another device, the key sync, the clipboard) is ignored. The website no longer mentions it.

### Exam Day Forecast and the Free Plan's Offers

- **Exam Day Forecast (Pro)**, in each exam's Prep Plan: "Today 43% → Exam day ~72%". The exam-day number is at the student's pace (today's readiness moved toward finishing the plan by the share of sessions done so far), or, before any session has come due, for doing every session. It uses the plan's own readiness math and never says more than 95%. One tip when finishing the plan would add 5 points or more, and the weakest topic with Teach It Back when one would still lag. Free accounts get one exam's forecast a term (Use My Free Forecast Here), and on every other exam see their own forecast with the exam-day number and the weakest topic blurred, and today's readiness clear (`src/js/97-examprep.js`, `forecastOf`). The pace counts a missed session as missed until it's done, even after it's moved (`planDue` keeps the first day). A plan with much less study than the exam needs counts for that share of it, said in one line. On the exam's own day it shows today's readiness and the way to Last Look, with no plan left to finish.
- **Offers on Today's Plan** (free plan only, `src/js/99-offers.js`), one card at a time, each on one day only, remembered in settings:
  1. 3 to 10 days before an exam with a prep plan, while Quiz Me has free sessions left (1 every two weeks): "PHYS 101 Midterm in 10 days. Try Quiz Me on it: you have 1 free session until Mon, Dec 14." The button opens Ask Your Course on the exam and starts Quiz Me on the answer.
  2. Once this term's free exam has gone to another exam: the exam upsell, opening the Pro sheet with Yearly picked (every offer opens it on Yearly). The new-term card and the Quiz Me follow-up are gone.
  Never on Pro or the free weeks, in Exam Mode, within 2 days of the exam, during the review prompt's quiet periods, or a day after a Pro sheet. For a discount, create a Stripe promotion code and allow promotion codes on the checkout; the cards don't change prices.

### Peeks

On the free plan, some Pro cards are drawn from the student's own data and shown blurred, with one line saying what's there and a button that opens the Pro sheet with the reason. Nothing is made up: it's the real card. The blurred part is inert and hidden from screen readers, so it can't be tabbed into, selected or read aloud, and the line never gives the numbers away. A peek only shows once there's something real to show; before that, the feature says what it would show. The helper is `SBPRO.peek(html, {say, why, btn})` in `src/js/99-pro.js` (`.pro-peek`; `.pro-blur` blurs one value inline).

- **Exam Day Forecast:** the exam-day number and the weakest topic are blurred; today's readiness stays clear.
- **Insights:** When You Focus Best, Exam Prep Follow-Through and Finishing Early are the student's own cards, blurred.
- **Deck stats:** once a card has been reviewed, the deck's button reads Stats and Scheduling (PRO) and shows the deck's real stats, blurred. Classic scheduling stays free.
- **Focus History:** once any focus time is logged this term, the Focus timer links to it (PRO), and it opens on the week (or the term) blurred.

### Pro Groups

A Pro member opens a group and taps **Make It a Pro Group** (up to 5 groups per Pro account). When that person's Pro ends, the group goes back to free on its own; nothing is deleted, the extras just hide again.

- **Group projects:** Team Deadline (a private date ahead of the real one that everyone's planner aims for), Review Before Done (a task can name a reviewer, and when someone else marks it done it waits in **In Review** until the reviewer approves it), Rubric Checklist, Split the Work, Contribution Report (prints or saves as PDF), and Group Uploads (2 GB shared per group, counted separately from each person's own storage).
- **Study groups:** Split Exam Topics, Live Quiz, and weekly repeating sessions with an end date.

**Find a Time** (members share their free hours, and it suggests the best times) is free in every group, study groups and projects alike.
- **Everyone:** Save as Template and start a new group from a template, 100 members and unlimited message history.

These all run on the existing group tables, so they add almost no server cost. Group Uploads are the one exception and are capped at 2 GB per group. After updating, run `supabase-groups.sql`, then `supabase-plans.sql`, then `supabase-lean.sql` if you use it, then `supabase-plans-selftest.sql` (section 11 covers Pro groups).

### How It Fits Together

```
 App (index.html)                         Website (website/ on any static host)
   |  Buy / Manage opens                     |  account/ : log in with the SAME Supabase account
   +------------------------------------->   |  reads ?plan=monthly|yearly&src=app, then:
   |                                         |
   |                                         v   (user JWT, only "monthly" or "yearly" is sent)
   |                                  create-checkout  ----> Stripe Checkout (prices come from server secrets)
   |                                  create-portal-session -> Stripe customer portal
   |                                                              |
   |                                                              v  signed webhooks
   |                       billing-webhook  <-----------  Stripe     RevenueCat (App Store, Google Play)
   |                            |  verify signature/auth, then ONE database call
   |                            v
   |                  studyboard_apply_billing()  (idempotent, ordered, service role only)
   |                            v
   |                  studyboard_entitlements  (users can only READ their own row)
   |                            ^                       ^
   |   entitlement-token  ------+   studyboard_grant_pro / _revoke_pro (SQL Editor only)
   |   (signed {tier,exp,uid,iat,sig}, Ed25519)
   v
 App checks the signature with ENT_PUBKEY, works offline until "exp"

 Always enforced by the database (when paywall = true): devices, storage MB, data MB, group size,
 message retention, online backups. These do not depend on the app being honest.
```

The app only ever **asks**. The server decides who is Pro: money arrives through Stripe or RevenueCat webhooks, gifts come from you in the SQL Editor, and nothing a signed-in person can send changes either.

Files (all in the zip):
- `supabase-plans.sql` (tables, limits, grants, lock-down) and `supabase-plans-selftest.sql` (attack simulation)
- `supabase-functions/billing-webhook`, `supabase-functions/create-checkout`, `supabase-functions/create-portal-session`, `supabase-functions/entitlement-token`
- `supabase-functions/tools/gen-ent-key.mjs` (key pair) and `supabase-functions/tools/test-functions.mjs` (offline tests)
- `website/` (landing, pricing, account, privacy, terms, success, cancel)

### Owner Steps, In Order

Do these in test mode first. Everything stays free for everyone until Launch Day.

**1. Run the SQL.** In Supabase **SQL Editor** paste all of `supabase-plans.sql` and **Run** (safe to run again; run `supabase-groups.sql` and the main setup first, and `supabase-lean.sql` if you use it; voice capture, `supabase-capture.sql`, is free for everyone and is not part of Pro, see `VOICE-CAPTURE.md`). Then paste `supabase-plans-selftest.sql` and **Run**. It ends with an error on purpose (so nothing is saved) that must read **SELF-TEST PASSED: ALL n SECURITY CHECKS HELD** (it changes nothing for real). Run it again after any future SQL change. If it ever stops with `EXPLOIT SUCCEEDED`, do not launch.

**The free weeks of Pro.** Running `supabase-plans.sql` switches it on (`welcome_trial`): every account made after that gets 14 days of Pro once (`prices.trialDays`, at most 14), with no card, the moment its email address is confirmed (Google and Apple sign-ins are confirmed at once). The database grants it from a trigger on the sign-up; the app can't ask for it. It isn't given again to the same email address (even after the account is deleted; Gmail dots and +tags count as the same address), to an unconfirmed or guest account, to throw-away mail services (`studyboard_trial_blocked_domains`, add more with an insert), to an account that already had a trial or a plan, or past `welcome_trial_daily_cap` (1000 a day) new weeks. The free week unlocks every Pro theme and feature, but **every amount stays at the free plan's**: file storage, synced data, devices, group size, Study Together room size, online backups and Pro groups (the server decides this in `studyboard_limits_pro`: only a paid plan or a gift raises them), so nobody can fill 5 GB on a free week and nothing is over a limit when it ends. The app says one day before it ends, and when it ends the account is simply on Free again (one note with a See Plans button). A Pro theme in use stays until the app or web page is next opened, or the Style Shop is opened, whichever comes first. `supabase-plans-selftest.sql` checks all of this.

**2. Make the signing key.** On your computer (Node 18+): `node supabase-functions/tools/gen-ent-key.mjs`. It prints a **PRIVATE** value (`ENT_SIGNING_KEY`, PKCS8 as base64url) and a **PUBLIC** value (`ENT_PUBKEY`, 43 characters). Put the private one in Supabase **Edge Functions > Secrets** as `ENT_SIGNING_KEY` (never in the app, the website or git). Paste the public one into `const ENT_PUBKEY = "..."` in `index.html` and ship the app. If the private key ever leaks, run the script again, replace both and ship the app again.

**3. Stripe (test mode first).**
- **Product catalog > Add product** "Studyboard Pro" with a **Recurring** price of $6.99 per month, one of $16.99 every **3 months** (Billing period: Every 3 months) for the quarterly plan, and one of $44.99 per year (the back-to-school $39.99 is a coupon, see "The Yearly Price and Back to School"). Copy the price ids (`price_...`). No payment links are needed any more; the checkout is created by your server.
- **Changing the price later:** Stripe prices can't be edited. Add a new price to the same product, save its id as `STRIPE_PRICE_MONTHLY` or `STRIPE_PRICE_YEARLY`, and archive the old price (existing subscribers keep the price they signed up at). Then update the price the app shows. `supabase-plans.sql` never overwrites values that are already set, so run this in **SQL Editor**: `update public.studyboard_config set value = jsonb_set(jsonb_set(value, '{monthly}', '"$4.99"'), '{yearly}', '"$39.99"') where key = 'prices';`
- **Settings > Billing > Customer portal:** turn it on (allow cancel and card changes).
- **Easy cancel:** the Pro sheet and the website's account page have a **Cancel Subscription** button next to Manage Plan / Manage billing. It only stops future payments: after one confirm, `create-portal-session` (with `flow: "cancel"`) sets the card subscription to **cancel at the end of the period already paid for** (`cancel_at_period_end`). There's no refund and no proration, Pro stays until that date, and the webhook records that it won't renew. It doesn't go through the customer portal, so it works the same whatever the portal's own cancel setting is. The restricted key needs **Write** on Subscriptions for this. App Store and Google Play plans open the store's own subscriptions page, where cancelling likewise only stops renewal. Redeploy `create-portal-session` after updating.
- **Developers > API keys > Create restricted key** with **Write** on Customers, Checkout Sessions, Customer portal sessions and Subscriptions (for Cancel Subscription), and **Read** on Charges and Invoices. This is `STRIPE_SECRET_KEY` (the webhook uses it to read renewal dates, to find the owner of a disputed charge, to see whether a late payment is the renewal's, and to see whether another subscription is still paid for when one ends). **Made your key from an earlier version of this guide?** It didn't ask for Read on Invoices: add it under **Developers > API keys > Edit key**. Without it, someone whose renewal fails keeps Pro until Stripe gives up on the card.

**4. Deploy the four functions** (Supabase **Edge Functions > Deploy a new function > Via Editor**, paste the file, exact name, **Deploy**), then open each one's **Details** and set **Verify JWT**:

| Function | File | Verify JWT |
|---|---|---|
| `create-checkout` | `supabase-functions/create-checkout/index.ts` | **ON** |
| `create-portal-session` | `supabase-functions/create-portal-session/index.ts` | **ON** |
| `entitlement-token` | `supabase-functions/entitlement-token/index.ts` | **ON** |
| `billing-webhook` | `supabase-functions/billing-webhook/index.ts` | **OFF** (Stripe and RevenueCat can't sign in; each request is verified with its own secret) |

**5. Secrets** (**Edge Functions > Secrets**):
- `ENT_SIGNING_KEY` (step 2)
- `STRIPE_SECRET_KEY` (step 3), `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_QUARTERLY`, `STRIPE_PRICE_YEARLY` (the three `price_...` ids; until `STRIPE_PRICE_QUARTERLY` is set, the quarterly button says it isn't available yet). Already have the product? `STRIPE_PRODUCT=prod_... node supabase-functions/tools/create-stripe-products.mjs` adds just the quarterly price. Keep `STRIPE_PRICE_SEMESTER` set if anyone is still on the old 4-month semester price: their renewals keep Pro and count as quarterly
- `SITE_ORIGINS`: your website address, for example `https://studyboard.example` (comma separate more than one). The checkout only ever returns people to these addresses.
- `STRIPE_WEBHOOK_SECRET` (step 6), and later `REVENUECAT_WEBHOOK_AUTH` (a long random password, 16 characters or more)
- Optional: `STRIPE_MANAGED_PAYMENTS=1` turns on Stripe **Managed Payments** (Stripe handles sales tax, VAT, GST, fraud and order support for digital products). It needs Managed Payments enabled on your Stripe account and the Studyboard Pro product's **tax category** set to an eligible digital code (for example `txcd_10103100`, set in **Product catalog > Studyboard Pro > Tax category**). When on, `create-checkout` sends `managed_payments[enabled]=true` with Stripe API version `2026-02-25.preview` on the Checkout Session only. Leave it unset for a normal Checkout. With Managed Payments, Stripe is the seller of record, so read Stripe's terms and make sure `website/terms.html` and the refund wording match.
- Optional: `STRIPE_PRICE_IDS` (comma-separated `price_...` ids; `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_QUARTERLY`, `STRIPE_PRICE_SEMESTER` and `STRIPE_PRICE_YEARLY` are always included) makes `billing-webhook` grant Pro only for subscriptions and invoices on those prices. Unset, any subscription of a known customer counts. List any older prices existing subscribers are still on.
- Optional, recommended once the phone apps sell Pro: `REVENUECAT_API_KEY` (a RevenueCat **secret** API key, Project settings > API keys). With it, `billing-webhook` asks RevenueCat whether an account still holds an active entitlement before it takes Pro away on an "expired", "refunded" or "transferred" event, so someone who logs in to RevenueCat under another student's id can't end that student's Pro. Without it, those events are applied as they arrive.
- Optional: `STRIPE_PORTAL_CONFIG` (a `bpc_...` id), `RC_ALLOW_SANDBOX=1` (only while testing RevenueCat), `ALLOW_LOCALHOST=1` (only while testing the website on your computer)

**6. Stripe webhook.** **Developers > Webhooks > Add endpoint**: `https://YOUR-PROJECT.supabase.co/functions/v1/billing-webhook/stripe` with the events `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, `charge.refunded`, `charge.dispute.created` and `charge.dispute.closed`. Reveal the **Signing secret** (`whsec_...`) and save it as `STRIPE_WEBHOOK_SECRET`. (Live mode has its own endpoint and secret.)

**7. The website.** Edit `website/config.js` (Supabase URL, the **public** anon/publishable key, app address, support email), fill the placeholders in `website/privacy.html` and `website/terms.html`, and upload the `website/` folder to a static host over HTTPS (Cloudflare Pages, Netlify or GitHub Pages; Netlify and Cloudflare also read `_headers` for extra security headers). In Supabase **Authentication > URL Configuration** add your website address as the **Site URL** (or an extra **Redirect URL** `https://YOUR-SITE/account/**`) so confirmation and reset links come back to it. Your email templates (`confirm-signup.html`, `reset-password.html`) show both a code and a link; the account page accepts either.

**8. Tell the database your site address.** In **SQL Editor**:
```sql
update public.studyboard_config set value = to_jsonb('https://studyboardapp.com/website'::text) where key = 'site_url';
```
(The app also has `SITE_URL` in `index.html`.) The checkout also allows this address, so you can add a second site later without touching secrets.

**9. Test with Stripe test mode.** Open `https://YOUR-SITE/account/?plan=monthly&src=app`, make a new account (or sign in), and you are taken to Stripe Checkout. Pay with `4242 4242 4242 4242`, any future date, any CVC. Within seconds `studyboard_entitlements` shows `plan = pro`, and the app shows the trial. Try **Manage billing**, a cancel, and in Stripe **Developers > Webhooks > Resend** an old event (it must be answered as a duplicate or ignored). Check `studyboard_billing_events` for the outcomes. The checkout only gives a 7-day trial to an account that never had one.

**10. App Store and Google Play (later, RevenueCat).** Apple and Google require their own payment system for subscriptions sold inside a store app, so store builds use **RevenueCat** (the app sends `plan-checkout`, **Restore Purchase** sends `plan-restore`), and the **same** `billing-webhook` records it.
- Make a RevenueCat account, add your iOS and Android apps, create the same two products in App Store Connect and Google Play Console (with the 7-day trial) and add them to one entitlement called `pro`.
- In the app wrapper, log in to RevenueCat with the person's Supabase user id, so the **App User ID** is that id. (Purchases under any other id, such as `$RCAnonymousID...`, give nothing.)
- **Quarterly plan in the stores (optional).** In the App Store and Google Play the quarterly plan is an ordinary auto-renewing subscription of **3 months**. Until you set it up, the store app shows only Monthly and Yearly.
  1. App Store Connect: in the Pro subscription group, add an **Auto-Renewable Subscription** with Product ID `studyboard_pro_quarterly`, duration **3 months**, price $16.99. Google Play: a subscription base plan with a 3-month billing period.
  2. RevenueCat: add the product to the `pro` entitlement, and in the current offering add a **3 Month** package (`$rc_three_month`) holding it.
  3. Show it in the app (**SQL Editor**), with your price: `update public.studyboard_config set value = value || '{"storeQuarterly": "$16.99"}' where key = 'prices';` Remove `storeQuarterly` to hide it again.
  The server reads the plan's length from the period paid for (80 to 299 days counts as quarterly, 300 or more as yearly). Only yearly counts for Founders.
- RevenueCat **Integrations > Webhooks**: URL `https://YOUR-PROJECT.supabase.co/functions/v1/billing-webhook/revenuecat`, **Authorization header value** = the `REVENUECAT_WEBHOOK_AUTH` secret. **Send Test Event** should say delivered. Sandbox purchases are ignored unless you set `RC_ALLOW_SANDBOX=1`.
- A store refund (RevenueCat's `CANCELLATION` with reason `CUSTOMER_SUPPORT`) switches Pro off at once. A subscription from one store never cancels one from another (for example, a Stripe cancel can't end an App Store subscription), and none of them ever touches a gift from you.
- **United States App Store accounts buy on the website.** The iPhone app reads the App Store country of the person's Apple account when it opens (`StudyboardStorePlugin` in `MainViewController.swift`). For a **United States** account it sets `StudyboardNative.externalPurchase`. The Pro sheet then sends Buy to the website checkout (Stripe), says so above the prices, shows the website's renewal terms, and the bridge lets the Stripe page open. This is what App Store Review Guidelines 3.1.1(a) and 3.1.3 allow on the United States storefront. Every other country uses in-app purchase through RevenueCat, and payment pages stay closed. Android always uses Google Play billing.
  - "United States" means the App Store country of the Apple account, not where the person is. If the App Store can't say, the app uses in-app purchase.
  - **Restore Purchases** checks Apple too in the United States, so an Apple subscription bought elsewhere still comes back. Then it checks the website purchase.
  - Keep the in-app products available in every country in App Store Connect, including the United States. That way someone who moves their Apple account keeps a working purchase path.
  - **App Review notes:** "In-app purchase is offered on every App Store storefront except the United States. On the United States storefront the app links to our website checkout, as allowed by Guidelines 3.1.1(a) and 3.1.3. To review the in-app purchase, use a Sandbox account set to a storefront outside the United States." In App Store Connect → Users and Access → Sandbox, give the Sandbox tester a non-US region.
  - Check the current wording of Guidelines 3.1.1(a) and 3.1.3 before each submission. The United States rule comes from the Epic v. Apple court order, and Apple may change the terms, for example by adding a fee on linked purchases.
- **European Union: the website as a second way to buy (optional).** Under Apple's EU terms in force from October 1, 2026 (DPLA Attachment 14), the iPhone app can offer the website next to in-app purchase. Apple charges a 15% store services commission on website sales made within 7 days of the tap (10% in the Small Business Program, and on subscriptions after their first year). The app shows it only when all of these hold:
  - the App Store account is in an EU country;
  - Apple says the app is eligible: the entitlement is granted, the iPhone runs iOS 26.2 or later, and purchases aren't restricted;
  - the person is signed in, with a birthday on their account showing they're 18 or older.

  Apple bars these offers for under-13s and needs a parental gate for ages 13 to 17, so the app offers them to known adults only. In-app purchase stays first and more prominent. Tapping **Or subscribe on the Studyboard website** shows Apple's disclosure sheet, then opens the website in the person's browser. Until every step below is done, nobody sees it.
  1. **Apply to Apple** for the **StoreKit External Purchases or Offers Entitlement** for the EU, from Apple's page "Payment options on the App Store in the EU". Accept the updated DPLA when Apple asks.
  2. When Apple grants it, add it to the App ID in **Certificates, Identifiers & Profiles**. Then in Xcode, add it to `ios/App/App/App.entitlements`: key `com.apple.developer.storekit.custom-purchase-link.allowed-regions`, an array of the lowercase EU codes `at be bg hr cy cz dk ee fi fr de gr hu ie it lv lt lu mt nl pl pt ro sk si es se`. Don't add the key before Apple grants it; the build won't sign.
  3. **Database:** run `supabase-apple-external.sql` in the SQL Editor, then run `supabase-lean.sql` again. That makes account deletion keep these reports without the account.
  4. **Function:** deploy `supabase-functions/apple-external` with **Verify JWT OFF**. It checks the sign-in itself, and the report job uses its own secret. Then deploy `billing-webhook` again; it now queues EU website sales.
  5. **Secrets:**
     - `APPLE_IAP_KEY_ID`, `APPLE_IAP_ISSUER_ID` and `APPLE_IAP_PRIVATE_KEY` (the whole text of the In-App Purchase key's `.p8` file, from App Store Connect → Users and Access → Integrations → In-App Purchase)
     - `APPLE_BUNDLE_ID` = `com.studyboardapp.studyboard`
     - `APPLE_REPORT_SECRET`: a long random string
     - `APPLE_REPORT_SANDBOX=1` while testing, removed for launch
  6. **Daily report job.** Apple wants each month's reports within 15 days of the month's end; this sends them daily. In the SQL Editor, with the `pg_cron` and `pg_net` extensions on, run the following, filling in your report secret:
     ```sql
     select cron.schedule('studyboard-apple-reports', '17 5 * * *', $$select net.http_post(
       url := 'https://pivcmrqcjseycjkbocmc.supabase.co/functions/v1/apple-external/report',
       headers := jsonb_build_object('x-report-secret', 'YOUR APPLE_REPORT_SECRET', 'content-type', 'application/json'),
       body := '{}'::jsonb)$$);
     ```
  7. **Test** with a Sandbox tester in an EU country (sandbox tokens last an hour).
     - Subscribe through the website option.
     - Check that `studyboard_apple_line_items` gets a row, and that the job marks it `sent_at` the next day (or call the report URL yourself with the secret).
     - Check that unused tokens get `report_status = NO_LINE_ITEM` after they expire.
  8. **App Review notes:** add "In the EU, alongside In-App Purchase, the app offers our website under the StoreKit External Purchases or Offers entitlement, shown only to signed-in adults. Payments on the website are processed by Stripe (PCI DSS Level 1), which provides customer support for payments."
  - **Refunds:** a website refund isn't reported to Apple as a refund line yet. Apple's API has one (`RefundLineItem`), and reporting refunds lowers the commission owed; add it if refunds become common.
- **Japan:** the same option is allowed in Japan under DPLA Attachment 12 (15% commission, or 10% in the Small Business Program, on sales within 7 days of the tap). On iOS before 27.2, though, Apple requires a disclosure screen the app draws itself from Apple's design files; Apple's own sheet for Japan comes with iOS 27.2. It's held back until iOS 27.2 is released. Then it's the same entitlement with region `jp`, Apple's own sheet, and the `LINK_OUT` token type.

### Launch Day

There is **one switch in the app** and **one in the server**, and either one turns Pro on:
- **App switch:** `const PRO_ENFORCED = false;` just above `const STORE` in `index.html`, under the heading *FLIP TO true TO LAUNCH PRO*.
- **Server switch:** `studyboard_config.paywall`. Setting it to `true` turns on every limit in the database (devices, storage, data, group size, message history, online backups) and tells every copy of the app, with no new build.

When you are ready:
1. Everything above is done in **live** mode: live Stripe products and price ids in the secrets, a live webhook and its `whsec_`, the live restricted key, the website live with the right `config.js`, `site_url` set, the self-test passing.
2. Turn on the server switch (**SQL Editor**):
   ```sql
   update public.studyboard_config set value = 'true' where key = 'paywall';
   ```
3. In `index.html` change `const PRO_ENFORCED = false;` to `true`, build the app and upload the new `index.html`. (Step 2 alone already works for people online; step 3 makes it work from the first moment and offline.)
4. Open **Settings > Studyboard Pro**, check it says **You're on the Free Plan** with the two prices, buy Pro once yourself with a real card, check it turns on, then cancel and refund it (the refund must switch Pro off).
5. **After** that test purchase, turn on Founders and Early Supporters (see below): `select public.studyboard_early_program(true);`

To turn Pro off again set both switches back to `false`. Nobody loses anything.

### Give or Take Back Pro for Specific Accounts (Safely)

Only you can do this: in the **SQL Editor** (or with the service role). The functions refuse every signed-in person and the public key (the self-test proves it), and every use is written to `studyboard_pro_grants` (who ran it, when, how long, why).

```sql
-- by email, a year        select public.studyboard_grant_pro('friend@example.com', 365, 'beta tester');
-- by email, for good      select public.studyboard_grant_pro('you@example.com', null, 'owner');
-- by account id, 30 days  select public.studyboard_grant_pro_uid('PASTE-USER-ID', 30, 'contest winner');
-- take a gift back        select public.studyboard_revoke_pro('friend@example.com', 'ended early');
-- the log                 select * from public.studyboard_pro_grants order by created_at desc;
```
A new grant replaces the old one for that person (the days count from now). The account must already exist (they sign up first). Grants live in their own columns, separate from payments: a cancelled or refunded subscription never removes your gift, and revoking a gift never cancels a subscription. The app shows a gift as **Pro (granted)** and the token tier is `pro` (with an end date) or `lifetime` (no end date). Older gifts made with the previous version of this function are moved into grants automatically when you run the SQL again.

### Lite Grants (Pro Without the Extra Storage)

A **lite grant** gives Pro's themes and features, **unlimited devices** and **Pro groups** (up to 100 members, unlimited message history, in up to 5 groups), but keeps the **free plan's storage**: file storage, synced data and online backups stay as on Free. Run it in the **SQL Editor** (run `supabase-plans.sql` again first):

```sql
-- by email, 30 days   select public.studyboard_grant_lite('friend@example.com', 30, 'beta tester');
-- by email, for good  select public.studyboard_grant_lite('friend@example.com', null, 'helper');
-- by account id       select public.studyboard_grant_lite_uid('PASTE-USER-ID', 90, 'club');
-- take it away        select public.studyboard_revoke_pro('friend@example.com', 'ended');
```

It uses the grant columns with `grant_lite = true`, so the app shows it as **Pro (granted)**, it is logged in `studyboard_pro_grants` (reason starts with `lite:`), and it ends on its own. A new grant, lite or full, replaces the old one. The amounts come from the `lite` row of `studyboard_config.limits` (defaults: 20 MB files, 20 MB data, no online backups); `studyboard_limits_lite(uid)` is the check. A paid plan still gets Pro's full amounts.

### Promo Codes (Pro's Features Without Extra Storage)

Codes you hand out, made in the **SQL Editor** (run `supabase-plans.sql` again first so the code tables exist). Two kinds:

* **forever**: Pro's themes and features for good.
* **month**: Pro's themes and features for one calendar month from the moment it's redeemed. It really ends: the database, the entitlement token and the app all compare the end date with the current time, so nothing has to run for it to switch off. A second month code adds another month to what's left.

Both keep the **free plan's storage**: file storage, synced data and online backups stay as on Free (`studyboard_limits_pro` ignores codes), so a code never costs you Supabase room. A **month** code also gives the lite extras while it lasts (the same as a lite grant): unlimited devices and Pro groups. A **forever** code gives Pro's features only.

```sql
-- one single-use one-month code           select * from public.studyboard_make_codes('month');
-- ten single-use forever codes            select * from public.studyboard_make_codes('forever', 10);
-- one code for up to 50 people, 30 days   select * from public.studyboard_make_codes('month', 1, 50, 30, 'Club fair');
--   (kind, how many codes, uses per code (null = no limit), days it can be redeemed (null = always), a note for you)
-- a code you choose                       select public.studyboard_make_code('STUDYFRIEND', 'month', 100);
-- what exists and how much it's used      select * from public.studyboard_list_codes();
-- stop new redemptions                    select public.studyboard_disable_code('STUDYFRIEND');
-- take promo Pro back from someone        select public.studyboard_revoke_promo('someone@school.edu');
```
Random codes look like `SB-K7QM-3XRP-9TWD` and are **shown once**: only a hash is stored, so copy them when you make them. People redeem a code signed in, from the Pro sheet (**Redeem a Code**); typing it in lower case or without the dashes is fine. Each account can use a code once, wrong codes are limited to 10 tries an hour per account, and the app shows it as **Pro From a Code**. Codes live in their own columns: they never touch a paid plan or a gift, and `supabase-plans-selftest.sql` checks all of this.

### Founders and Early Supporters

**Status: on in the live project since Dec 13, 2026** (10 Founders, 100 Early Supporters). No real test purchase had been made before it was switched on, so the first real payment takes Founder place 1; a test purchase that is refunded gives its place back.

A thank-you for the first people who pay. It is **off** until you switch it on, so nobody gets a place by accident (testers, your own test purchase, the free week, codes or gifts never count; only real payments do).

| | Who | What they get |
|---|---|---|
| **Founder** | The first **10** people who pay for a **Yearly** plan (Quarterly and Monthly don't count) | A holographic **Founder** badge beside their name in groups, **3** one-month Pro codes for friends, and up to **3 theme suggestions**: you build one into Studyboard for every Pro user, and its Founder **keeps that theme for good**, even after their Pro ends |
| **Early Supporter** | The first **100** people who pay for **any** plan (Founders count too) | An **Early Supporter** badge in groups and **3** one-month Pro codes for friends |

- **Cancelling without a refund keeps everything.** The badge, the codes and a picked theme stay.
- **A refund (or a disputed payment) takes the place away**: the badge goes, the friend codes nobody used stop working, and the place goes **to the next person in line**. A Founder place goes to the Early Supporter who has been on a Yearly plan the longest; an Early Supporter place goes to the first person who paid while every place was taken. Only people still paying move up. Deleting an account frees its place the same way.
- **Every Founder has a number from 1 to 10** (Founder No. 1, No. 2 and so on), given in the order they paid. It never changes while they hold the place. When a refund frees a place, its number goes to the next Founder in line, so the numbers are always 1 to 10 with none doubled, and there can never be more than 10 Founders (even when you add someone by hand).
- People see their place in **Settings > Studyboard Pro** (badge switch, friend codes with Copy and Share, and for Founders, **Suggest Themes**), with a one-time welcome when they get it. Before they buy, the same sheet shows how many places are left while any are.
- A friend code is a normal single-use month code (valid for a year) that can't be redeemed by the person it was given to.

**Switch it on** (after your own test purchase on launch day) or off. Switching off stops new places; everyone keeps theirs:
```sql
select public.studyboard_early_program(true);    -- on
select public.studyboard_early_program(false);   -- off
```
**Change the numbers** before you switch it on (defaults: 10 Founders, 100 Early Supporters, 3 codes each):
```sql
update public.studyboard_config set value = value || '{"founders": 10, "supporters": 100, "friendCodes": 3}' where key = 'early_program';
```
**See and manage places:**
```sql
select * from public.studyboard_early_list();                          -- everyone, in order, with each Founder's number (founder_place), who's waiting and how many codes were used
select public.studyboard_early_add('someone@school.edu', true);         -- add by hand (true = Founder, with the next free number; refused if all 10 are taken)
select public.studyboard_early_remove('someone@school.edu');            -- take a place away; it goes to the next in line
```
**Founder themes:**
```sql
select * from public.studyboard_founder_themes();                          -- every suggestion, with its id
select public.studyboard_founder_theme_pick(12, 'founder-ocean-glass');    -- pick suggestion 12 and name its theme id
select public.studyboard_founder_theme_unpick(12);                         -- undo (the Founder can edit their suggestions again)
```
Once a suggestion is picked its Founder can't change their suggestions. Build the theme like any other: add it to `SKINS` in `src/js/01-style-shop.js` with the **same id**, `tier: "pro"` and `group: "founders"` (for example `desc: "Suggested by Founder #3."`), then run `node scripts/csp.js`. It shows in the Style Shop under **Founder Themes** for every Pro user, and its Founder can use it without Pro.

**Their themes and welcome popups.** Three themes are only for these members. They are never sold and aren't part of Pro: no credits, gifts, previews or free weeks, and nobody else sees them in the Style Shop.

| Theme | Who has it | In it |
|---|---|---|
| **City of Gold** | Founders | A golden temple city, with the Founder's number (of 10) carved on a stela. Companions **Oro**, **Ruby** and **Lucky**, and 5 **Mythical** wardrobe pieces (`cg-`) |
| **Dragon's Peak** | Founders and Early Supporters | A mountain temple with a jade dragon. A Founder's number (of 10) or an Early Supporter's (of 100) is on the gate's plaque. **Jinlong**, **Kumo** and **Yuki**, and 5 **Legendary** pieces (`dp-`) |
| **Atlantis** | Founders and Early Supporters | A sunken palace, with the number on a stone tablet. **Atlas** (a sea turtle), **Triton** (a hippocampus foal) and **Inkling** (a baby kraken), and 5 **Legendary** pieces (`at-`) |

- Who each is for is `FOUNDER_EXCLUSIVE` in `src/js/20-scenes-maj-founders.js`. The scenes are drawn in `pack-src/founder-scenes/` and written into the scene library by `node scripts/founder-scenes.js` (run it after changing them; `--check` fails if it wasn't).
- The server checks it twice. **`supabase-founder-themes.sql`** (run it once after `supabase-plans.sql` and `supabase-credits.sql`) stops these themes and their pieces from ever going into anyone's owned items, by purchase, bundle or gift. It also adds `studyboard_exclusive_ok`, which the **theme-pack** function asks before handing out one of these packs. Pro, every-theme access, previews and the paywall being off don't count. `select public.studyboard_exclusive_selftest();` says `ok`.
- **Welcome popups** (`src/js/99-welcome.js`), each shown once per account:
  - **Founder:** the City of Gold's gates open onto the theme, then a thank-you letter with their number, then City of Gold, its three companions and its five Mythical pieces.
  - **Early Supporter:** Dragon's Peak and Atlantis come in as tiles with their number, then a thank-you, their badge and friend codes.
  - **Pro:** a welcome with the five main things Pro is for.
  - **Given Pro** (a code, an invite or your grant): the same without Studyboard AI Pro.

  The Pro popup only shows to someone this device saw without Pro first, so people already on Pro aren't welcomed again. It doesn't show during the free weeks, which have their own popup, or to Founders and Early Supporters. With Animations off, each popup shows at once, finished.

**Plan length** comes from the payment: on Stripe from the price id (`STRIPE_PRICE_QUARTERLY`, `STRIPE_PRICE_YEARLY`) or else the length of the period paid for; on the App Store and Google Play from the length of the period. A free trial or a $0 invoice never counts. After updating, deploy `billing-webhook` again, run `supabase-plans.sql`, then `supabase-lean.sql` if you use it, then the self-test (section 13 covers all of this).

### Threat Model: How Someone Could Try to Get Pro for Free

| Attempt | What stops it |
|---|---|
| Edit their own `studyboard_entitlements` row through the API | Row level security allows **select of your own row only**; there is no insert, update or delete policy, and the table privileges for writing are removed from `anon` and `authenticated`. The self-test tries each. |
| Call the grant function, or the billing function, or the limit helpers | `EXECUTE` is revoked from PUBLIC, anon and signed-in users for every overload (a sweep over `pg_proc` re-applies this each time the SQL runs); the functions pin `search_path`, and also check the caller's role. A forged `role` claim doesn't help, since the database role is what counts. |
| Change prices, limits or the paywall switch | `studyboard_config` is read-only for everyone but you, and a check constraint refuses keys or values that look like secrets (it is publicly readable). |
| Reset their own usage totals, delete or fake device rows of others | `studyboard_usage` is read-only for users, only triggers update it; device rows are limited by row level security to your own. |
| Edit the app (`index.html`, local storage) to say Pro | Themes and style are only cosmetic. The app trusts only a **signed token** (`entitlement-token`, Ed25519, checked with `ENT_PUBKEY`), which expires (at most 7 days; 1 day for free; trials 2 days) and carries the server's clock so a set-back device clock is noticed. Without the private key nobody can forge one. Anything that costs you money is enforced by the database regardless. |
| Replay or forge a Stripe webhook | Signature (HMAC) verified in constant time, timestamps older or newer than 5 minutes refused, and every event id is stored so a repeat does nothing. The result of an event is applied only if it is not older than the newest one already applied. |
| Forge a RevenueCat webhook | The Authorization header is compared in constant time against your secret; RevenueCat sandbox events are ignored in production. |
| Give Pro to a stranger or an invented id with metadata | Only checkouts made by `create-checkout` count (the webhook requires `client_reference_id` = `metadata.uid`, set only by that function); the account must exist in `auth.users`; a Stripe customer is linked to one account only and an id can't be moved to another. |
| Pay a lower price, or choose their own price id | The browser sends only `monthly` or `yearly`; price ids live in server secrets. Return addresses are checked against an allowlist (no open redirect). |
| Get the free trial again and again | The two free weeks and the checkout trial are each given once per account and once per email address ever (deleted accounts are remembered by a hash; Gmail dots and +tags count as the same address), only to confirmed addresses, never to guests or throw-away mail services, and under a daily ceiling. Someone making many real new email addresses can still get a week each, and each new account starts empty. Turn it off with `update public.studyboard_config set value = 'false' where key = 'welcome_trial';` |
| Subscribe, then get a refund or chargeback and keep Pro | Full refunds and disputes switch Pro off and **keep it off** until a brand new purchase; a lost dispute stays off, a won one is restored (the plan still paid for is read back from Stripe). |
| Let the card fail at renewal and keep Pro | Pro lasts 3 days past the time paid for (`GRACE_MS` in `billing-webhook`), then stops until a payment goes through. While that payment is owed, `create-checkout` won't sell a second subscription; it points to Manage billing. |
| One payment source cancelling another, or a Stripe cancel wiping a gift | Paid sources are tracked by owner (Stripe vs App Store/Google), and an event from one never ends another's live subscription; gifts have their own columns that payment events never write. |
| Stay on more devices than allowed | The database refuses a 3rd device and limits swaps to 4 removals a week. **Honest limitation:** the device list is written by the app, so a modified app could avoid registering a device at all and sync without being counted. Data and file limits still apply to such a client, so it can't use more storage; to stop this you would have to gate every data write on a registered device, which was not done because it would break normal sign-in. |
| Store unlimited data as "online backups" | Online backups are a Pro feature (refused for free accounts), have their own total and are pruned after 30 days. Changing an item's kind is checked as well, and sizes are measured on the JSON text, so compression can't hide them. |
| Write files with no owner folder | Refused by the storage trigger (when the paywall is on). |
| Read other people's plan, usage, devices or the server-only tables | Row level security; the billing, grant, rate-limit and event tables have no policies and no grants, and none of them is sent over Realtime. |
| Hammer checkout, billing or token functions | Each account is rate limited (10 checkouts, 20 portal opens, 40 tokens per hour), and the sign-in page slows down after 5 wrong passwords (Supabase adds its own limits). |
| Steal the signing key or a Stripe key from the website | Neither is ever in the website or the app. `config.js` holds only public values; the website pages have a strict Content-Security-Policy and write all dynamic text with `textContent`. |

What this does **not** stop: someone who edits their own copy of the app can unlock the cosmetic themes on their own device (nothing else is gained, and Pro can't be proven to anyone), and an account shared between friends (the device limit slows that). If you later sell something expensive, enforce it on the server like the limits above.

### Entitlement Token Contract (for developers)

`entitlement-token` (Verify JWT **on**) returns `{tier, exp, uid, iat, sig}` and the headers `X-Server-Time` and `Date`. `tier` is `free`, `pro`, `trial` or `lifetime`; `exp` and `iat` are unix seconds (never more than 7 days apart, which the app limits to 8); `sig` is Ed25519 over the UTF-8 text `studyboard-ent-v1|<uid>|<tier>|<exp>|<iat>`, base64url without padding. The private key is a PKCS8 DER written as base64url; the public key is the raw 32 bytes as base64url. Test it all offline with `node --experimental-strip-types supabase-functions/tools/test-functions.mjs`.

### Good to Know

- **People who already have a season theme on** will see it switch to Classic after launch unless they have Pro. Their choice is remembered, so it comes back the moment they go Pro.
- **Offline:** the app remembers each person's plan on their device, so Pro keeps working without internet.
- **Devices:** the free plan counts devices when people sign in. On a 3rd device, Studyboard shows the devices on the account with **Remove** buttons, and **Go Pro**.
- **Limits are checked twice:** the app explains the limit before an upload, and Supabase refuses anything over the limit even if someone changes the app.
- **Single items or packs:** the shop can also sell single cosmetic items later. Set `item_purchases` to `true` and hook up a checkout for them. Pro always unlocks everything.


### Public Launch Checklist (Pro)

- [ ] `supabase-plans-selftest.sql` ends with **SELF-TEST PASSED: ALL n SECURITY CHECKS HELD** on your live project.
- [ ] Stripe is in **live** mode: live price ids, restricted key and webhook secret saved as secrets, and the live webhook points at `billing-webhook/stripe` with all eight events.
- [ ] You bought Pro yourself with a real card on the website, saw it switch on in the app, then cancelled and refunded it (Pro must switch off after the refund). **Manage billing** on the account page opens the Stripe portal.
- [ ] Prices, the trial length and the refund policy on the Stripe checkout page match `website/terms.html` and the Terms in the app. The placeholders in `website/privacy.html` and `website/terms.html` are filled in, and `website/config.js` has your real values.
- [ ] `SITE_ORIGINS` and `site_url` are your real website address; the Supabase **Site URL** and redirect allowlist include `https://YOUR-SITE/account/**`.
- [ ] You know that **Delete My Account and Data does not cancel a Stripe subscription**. Tell people to cancel first (the app says so), and cancel in Stripe yourself if someone writes asking you to remove their account.
- [ ] Founders and Early Supporters is switched on **after** your own test purchase and refund (`select * from public.studyboard_early_list();` should be empty right after).
- [ ] Both switches (`paywall` in `studyboard_config` and `PRO_ENFORCED` in `index.html`) are set the way you want, and the "early access" wording in the Style Shop and welcome tour disappears once the paywall is on.
- [ ] App Store and Google Play (only if you ship a store app): RevenueCat webhook tested, subscriptions cancellable from each store, Restore Purchase works, and each store's privacy label and data-safety form match the Privacy Policy.


### Upgrade Tracking

While Pro is on sale, the app keeps private daily counts of which Pro prompt was **shown** (the Pro sheet's reason line), which one-time limit **note** appeared, which prompt led to a **buy** tap, and which led to a **purchase** (paid Pro turning on within 14 days of that tap; trials and codes don't count). Only the prompt's wording is sent, with numbers and quoted names taken out; there is no user id and nothing per person. The privacy policy says so under "Anonymous upgrade counts".

It needs the newest `supabase-plans.sql`. The table `studyboard_upgrade_stats` can't be read through the API; read it in the Supabase SQL editor:

```sql
select reason,
       sum(n) filter (where event = 'shown') as shown,
       sum(n) filter (where event = 'buy') as buy_taps,
       sum(n) filter (where event = 'purchased') as purchases,
       round(100.0 * sum(n) filter (where event = 'purchased') / nullif(sum(n) filter (where event = 'shown'), 0), 1) as pct
from public.studyboard_upgrade_stats where day > current_date - 30
group by reason order by shown desc nulls last;
```

The prompts near the top with a high `pct` are the features that sell Pro; ones shown often that never lead to a buy tap are candidates to make free or to reword.

### Prices in Each Currency

* **In the iPhone and Android apps** the Pro sheet shows the App Store / Google Play price in the person's own currency, read from RevenueCat (`StudyboardNative.storePrices`, `ios-wrapper/native-bridge.js`). Set each country's price in App Store Connect and the Play Console; nothing to do here.
* **On the website** (and for United States iPhone accounts, who buy on the website), the sheet uses `prices.local` for the person's currency (from their App Store country, else their device's region). Without one, US dollar prices are shown as `US$4.99` so nobody takes them for their own dollars. To charge and show, say, Canadian dollars:
  1. In Stripe, add a CAD **currency option** to each Pro price (Product catalog, the price, Add currency). Checkout then charges in CAD for people in Canada.
  2. Show the same amounts in the app (**SQL Editor**): `update public.studyboard_config set value = value || jsonb_build_object('local', coalesce(value->'local', '{}'::jsonb) || '{"CAD": {"monthly": "CA$6.99", "quarterly": "CA$15.99", "yearly": "CA$59.99"}}'::jsonb) where key = 'prices';` Write each price the way that currency is written (`"€5,49"`, `"£4.99"`, `"¥800"`).
  Or turn on Stripe **Adaptive Pricing** (Settings, Payments) to let Stripe convert at checkout; the app then still shows `US$` prices.

