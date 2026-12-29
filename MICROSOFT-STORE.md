# Publishing Studyboard in the Microsoft Store

The Windows app goes to the Store as an **MSIX package** (electron-builder's `appx` target). The Store signs the package itself, so you don't need a code-signing certificate. Installs and uninstalls are clean, and the Store delivers updates. The website's `.exe` installer stays as it is for direct downloads.

Publisher: **Studyboard** (the publisher display name), an **Individual** developer account.

## 1. Account

* Sign up at <https://developer.microsoft.com/en-us/store/register> and choose **Individual**. Company accounts are for registered legal entities (a corporation or an LLC), verified with business documents. A sole proprietor with no registered entity uses Individual. An Individual account **can't be converted to Company later**: if you form an LLC, you open a new Company account and move the app.
* **Publisher display name:** `Connor Pelkmans (Studyboard)`. It is 28 characters (the limit is 50). Microsoft refuses a name someone else already uses, or one they hold rights to. If it's refused, use `Connor Pelkmans` and change `publisherDisplayName`, `author.name` and `copyright` in `package.json` to match (`tests/msstore.test.js` checks that they agree).
* Identity verification: a government ID and a selfie. You can reserve the name and build while it's pending.

## 2. Reserve the name and copy the identity into package.json

1. Partner Center > **Apps and games** > **New product** > **MSIX or PWA app** > reserve **Studyboard**.
2. Open the product > **Product management** > **Product identity**. Copy two values into `package.json` > `build.appx`:

| Partner Center | package.json `build.appx` | Looks like |
|---|---|---|
| Package/Identity/Name | `identityName` | `12345ConnorPelkmans.Studyboard` |
| Package/Identity/Publisher | `publisher` | `CN=1A2B3C4D-…` |
| Package/Properties/PublisherDisplayName | `publisherDisplayName` | `Studyboard` (already set; it must match exactly) |

3. `npm run check:msstore` must print *nothing left to fill in*. Until then the build stops on purpose, because the Store refuses a package with the wrong identity.

## 3. Build the packages

* **GitHub:** Actions > *Build Studyboard desktop app* > **Run workflow** > kind **msstore**. The artifact *Studyboard-msstore* holds `Studyboard-<version>-x64.appx` and `Studyboard-<version>-arm64.appx`. Upload both: the Store serves each PC the right one, including Windows-on-ARM laptops.
* **On a Windows PC:** `npm ci`, then `npm run dist:msstore`.
* Tiles and logos come from `build-resources/appx/` (made by `python3 tools/make-appx-assets.py` from `icon-1024.png`; re-run it if the icon changes). The listing art is in `build-resources/msstore-listing/`.
* Every update needs a higher version: change `version` in `package.json` and the `APP_VERSION` / `VERSION` constants in `index.html` (the release checklist covers this).

**Testing before you submit.** An unsigned package can't be installed by double-clicking. Either:
* use a **private audience** submission (Partner Center > Pricing and availability > Private audience), then install it from the Store on your own PC; or
* sign a copy with a self-signed certificate whose subject is exactly the `publisher` value, trust that certificate on the test PC, and run `Add-AppxPackage`.

What to try in the packaged app:
* reminders show as notifications and clicking one opens the task;
* a `studyboard://action/today` link opens the app;
* Settings > Widgets and Desktop > **Open Startup Settings** goes to Windows' Startup page, and turning Studyboard on there starts it at sign-in;
* the tray icon, the Today widget, a school sign-in window, and Documents\Studyboard filling up;
* while Quick Capture is switched off (`CAPTURE_OFF` in `src/js/01-helpers.js`): Ctrl+Shift+Alt+C does nothing and the tray has no Screenshot to Task;
* on a PC that also has the website version installed: the "installed twice" note appears once.

## 4. The submission

Quick Capture is switched off for now (`CAPTURE_OFF`), so the text below leaves out the screenshot shortcut. When it comes back, add the shortcut to the runFullTrust note, the features line and the notes for certification again.

**Pricing and availability:** Free. Markets: all, or the ones your terms cover.

**Properties**
* Category: **Education**.
* Privacy policy URL: `https://studyboardapp.com/website/privacy.html` (open it first and check it loads).
* Website: `https://studyboardapp.com`. Support contact: `support@studyboardapp.com`.
* "This product has in-app purchases": **Yes**. Pro is sold through the Studyboard website with Stripe. Microsoft's policy lets non-game apps use their own payment system, and Microsoft takes no fee on it. Leave the Microsoft Store in-app purchase (add-ons) section empty.
* "Accesses, collects or transmits personal information": **Yes** (account email, synced data, files).
* System requirements: Windows 10 version 1809 or later (the package's minimum), x64 or ARM64, internet for sync and AI.

**Restricted capability `runFullTrust`.** The package upload warns that it needs approval. That is expected for every Electron/MSIX desktop app. Under Submission options > Restricted capabilities (or Notes for certification), paste:

> Studyboard is a desktop app built with Electron and packaged as MSIX, so it requires runFullTrust to run as a standard Win32 desktop process. It uses this for normal desktop features: a window with system tray support so reminders keep working when the window is closed, Windows notifications, the studyboard:// link handler, and a startup task that is off until the user turns it on in Windows Settings. It doesn't install drivers or services or change system settings.

**Age ratings (IARC questionnaire).** Answer it honestly. The points specific to Studyboard:
* **Users can interact or exchange content:** Yes. Study groups have chat, shared tasks and decks. Report and Block exist, and the Terms ban objectionable content.
* **Shares the user's location:** No.
* **Digital purchases:** Yes (Pro).
* **Unrestricted internet:** the school sign-in windows only open the school's own site. Links open in the browser, and the app never browses the web itself. Most developers answer No for this.
* **Generative AI:** Yes (see below).

**Store listing (English, United States)**
* Description (edit to taste):

  > Finals and deadlines piling up? Studyboard turns your real courses, deadlines and grades into a plan for tonight. Sign in to Canvas, Brightspace or Blackboard (read only) or paste your school's calendar link, and every assignment, quiz and exam lands in its course. Today's Plan says what to work on tonight and why, your grades show the average you need on what's left to reach your goal, and Exam Prep spreads review sessions over the days before each exam. Got a presentation coming up? Rehearse it slide by slide: time each slide against your goal, record each run, then see your pace, filler words and how much you improved since last time, get coaching, check it against the rubric, and use your phone as a remote, or rehearse with your group. Flashcards, quizzes, notes and study groups are there too. It works offline, keeps a copy of everything in a Studyboard folder on your PC, and syncs with your free account when you sign in.
  >
  > Optional AI features (Google Gemini, Anthropic Claude or OpenAI ChatGPT) use your own API key: they summarize files, answer questions about your own notes, plan your day and make flashcards. AI answers are written by the model you choose from what you send it, can be wrong, and can be reported from the answer itself or in Settings, AI Features. Studyboard Pro is an optional subscription bought on the Studyboard website.

* Features (short lines): Brightspace, Canvas and Blackboard deadlines brought in (read-only) · Today's Plan: what to do tonight and why · Grades, weights and the mark you need for your goal · Exam Prep with spaced review and flashcards · Syllabus import and a task board · Presentation practice: time each slide, record runs, see your pace and filler words · Reminders, tray icon and a Today widget · Study groups, quizzes and optional AI with your own key.
* **Screenshots:** the Store takes at most **10 desktop screenshots**, so the upload set is the banner and nine app screens, in `build-resources/msstore-listing/screenshots/`, numbered in upload order. All are 1920×1080 except the banner (3840×2160), each in its own theme, with the app tour's sample semester on Tuesday, Oct 20:

  | File | Screen | Theme |
  |---|---|---|
  | `00-banner.png` | Banner (`tools/store-banner.html`, made from `01-today.png`) | — |
  | `01-today.png` | Board > Today's Plan | Sakura (light) |
  | `02-taskboard.png` | Board > Task Board | Ocean Waves (light) |
  | `03-timeline.png` | Calendar > Due Dates, Timeline, Term | Galaxy (dark) |
  | `04-notes.png` | Notes > Notes (the cork board) | Evergreen (light) |
  | `05-whiteboards.png` | Notes > Whiteboard: an Anatomy diagram of blood flow through the heart | Sunset Beach (light) |
  | `06-concept-maps.png` | Review > Concept Maps: the Cardiovascular System map, Medicine & Nursing map style, with a video box | Northern Lights (dark) |
  | `07-writing-studio.png` | Writing Studio on the Check tab: the research essay in APA, with two citations to fix | Lavender Fields (light) |
  | `08-calculator.png` | The calculator over Today's Plan (the Nernst equation for a nerve cell) | Colorful Bokeh (light) |
  | `09-grades.png` | Courses > Grades | Synthwave (dark) |

  Four more screens, each in a theme of its own, are in `screenshots/alternates/` to swap in for any of the nine (keep the upload at 10): `schedule.png` (Calendar > Schedule, Mint Chip), `crunch.png` (Calendar > Crunch, Campfire Night, dark), `courses.png` (Courses > Courses, Volcano Island) and `companion.png` (Companion, Bamboo Grove).

  After the app's look changes, run `node tools/capture-store-screens.js` to make them all again (add names such as `03-timeline` or `crunch` to redo only those, and `00-banner` for the banner). Nothing is sent anywhere: there's no AI key, and the video box's picture and the one DOI lookup are answered by the script itself.
* **Store logos:** `build-resources/msstore-listing/BoxArt-1080x1080.png` (1:1), `Poster-720x1080.png` (2:3) and `Logo-300x300.png`.

**Notes for certification** (paste into the submission's notes field):

> Studyboard works without an account. Sign-in is optional and only needed to sync between devices. AI features need the tester's own free Google Gemini API key (Settings > AI Features). Without one, AI buttons explain how to add a key, and nothing else is affected. Closing the window keeps Studyboard running in the notification area for reminders; a tip says so, and Quit Studyboard on the tray icon closes it (Settings > Widgets and Desktop can turn this off). Start-at-sign-in is declared as a startup task that is off until the user turns it on in Windows Settings > Apps > Startup. Pro is an optional subscription bought on our website (third-party payment, non-game app).

## 5. What the Store build does differently (main.js, `IS_MSSTORE`)

| | Direct download (.exe) | Microsoft Store (MSIX) |
|---|---|---|
| App ID for notifications | `com.studioso.app` | from the package (not overridden) |
| `studyboard://` links | registered in the registry at start | declared in the package manifest |
| Start at sign-in | a toggle in Settings | a startup task, off by default; Settings opens Windows' Startup page |
| Updates | none (download a new installer) | automatic, from the Store |
| Buying Pro | website (Stripe) | the same (`studiosoDesktop.store === "msstore"` buys like `"direct"`) |
| Both installed | — | a one-time note suggests removing the website version (data stays) |

Uninstalling the Store app removes its settings and keychain-protected AI keys. The Studyboard folder in Documents stays.
