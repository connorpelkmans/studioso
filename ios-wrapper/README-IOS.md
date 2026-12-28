# Studyboard for iOS: Capacitor wrapper (ready-to-use setup)

This folder holds everything needed to wrap the Studyboard web build in a native iOS app with **Capacitor** (WKWebView). It does **not** contain a generated Xcode project: you create that once on a Mac with `npx cap add ios` (step 3) and then merge the files from this folder into it.

| File here | Use |
| --- | --- |
| `capacitor.config.json` | Capacitor settings: app id `com.studyboardapp.studyboard`, bundled web files (no remote `server.url`), navigation allow-list, no cleartext, no native HTTP/cookie plugins. `ios.contentInset` is `"never"`: the page draws behind the status bar and home bar itself (`viewport-fit=cover` and `env(safe-area-inset-*)`). With `"always"` the web view added its own gap that could be pulled into view under the Dynamic Island, and fixed things like the bottom bar and the companion were misplaced. |
| `native-bridge.js` | Small native glue loaded before the page (shared with Android): Keychain session storage, `StudyboardSecrets` for AI keys, safe external links, deep links, native push registration, RevenueCat purchases, and `StudyboardNative.device` (`"ipad"` / `"iphone"` / `"android"`: the pen tools are iPad only). |
| `native/` | **Quick capture (UNTESTED Swift sources):** App Intents for Siri/Shortcuts, Share Extension, Capacitor plugins `StudyboardCaptureToken` and `StudyboardSharedQueue`. See `native/capture.md` and `../VOICE-CAPTURE-NATIVE.md`. `native/FocusActivity/`: the Focus timer in the Dynamic Island (section 3c). |
| `Info.plist.additions.plist` | Keys `npm run ios:stage` merges into `ios/App/App/Info.plist` (encryption flag, usage strings, push background mode, URL scheme). |
| `App.entitlements.template.plist` | Push and associated-domains entitlements. |
| `apple-app-site-association.template.json` | The universal-links file to host on the website. |
| `../build-resources/ios/PrivacyInfo.xcprivacy` | Privacy manifest template (add to the App target). |

Layout assumed: this repo as it is (flat): `index.html`, `prepare.js` and `package.json` at the top, this folder as `ios-wrapper/`. (In the nested layout run the same commands from `desktop/` and use `scripts/prepare.js`.)

## 1. Why a native wrapper passes review (guideline 4.2, "minimum functionality")

A wrapper that only shows a website is rejected. Studyboard is a real app: all pages are bundled inside the app and work offline, it keeps your data on the device, and it adds things a website cannot: **push reminders for deadlines** (APNs), a **Today widget** (add a WidgetKit extension later; the data format is already produced for the desktop widget), **share sheet** for decks, **photo and file attach**, Keychain-protected sign-in, and deep links. Say this in the review notes (see `APP-STORE-CHECKLIST.md`). Do not ship with `server.url` pointing at a website: loading the app from a remote site is exactly what 4.2 and 2.5.2 reject, and it removes the offline behaviour.

## 2. Build the web files and install the plugins

```bash
# 2a. Stage the web build with the libraries and fonts bundled (no CDN, no Google Fonts request, strict CSP possible).
npm ci
STUDYBOARD_OUT=ios-www STUDYBOARD_BASE=capacitor://localhost/ node prepare.js
cp ios-wrapper/native-bridge.js ios-www/native-bridge.js
# Load the bridge BEFORE the page's script: add this line right after <head> in ios-www/index.html
#   <script src="native-bridge.js"></script>
# (a one-line sed, or add it in prepare.js; scripts with a src are allowed by the CSP because they are 'self')

# 2b. Capacitor
cd ios-wrapper
npm init -y
npm i @capacitor/core @capacitor/ios @capacitor/app @capacitor/browser @capacitor/push-notifications \
      @capacitor/share @capacitor/filesystem @capacitor/screen-orientation @capacitor/keyboard @capacitor/haptics @capacitor-community/in-app-review capacitor-secure-storage-plugin @revenuecat/purchases-capacitor
npm i -D @capacitor/cli
cp -R ../ios-www ./ios-www
```

Recommended plugins and why (install no others unless you need them; every plugin adds code and possibly privacy-manifest entries):

| Plugin | Purpose |
| --- | --- |
| `@capacitor/push-notifications` | Deadline reminders through APNs (web push does not exist in WKWebView). |
| `@revenuecat/purchases-capacitor` | **Apple In-App Purchase** for Pro (the only allowed way to sell digital subscriptions in the app, guideline 3.1.1). The web layer already has the hooks `plan-checkout`, `plan-restore`, `plan-manage` (see the plan module header in `index.html`). |
| `@capacitor/share` | Native share sheet: saving backups and exported files (with `@capacitor/filesystem`), decks and group invites. |
| `@capacitor/filesystem` | Exported backups and files are written to the app's cache, then offered through the share sheet ("Save to Files"). Without both plugins, Export shows an error instead of saving. |
| `@capacitor/browser` | In-app Safari sheet for https links (used by `native-bridge.js`). |
| `@capacitor/app` | Deep links and app state. |
| `@capacitor/haptics` | Haptic feedback (Apple's impact, selection and notification generators) for `sbHaptic` in `src/js/01-helpers.js`. WKWebView has no vibrate API, so without it the iPhone app has no haptics. `npm run ios:stage` installs it if it's missing. |
| `@capacitor-community/in-app-review` | Apple's own review prompt ("Enjoying Studyboard?" with the stars), asked for at a good moment by `src/js/99-review-ask.js`. Apple decides whether it shows (at most 3 times a year). `npm run ios:stage` installs it if it's missing. In a development build the prompt always shows and does nothing; in TestFlight it never shows. |
| `capacitor-secure-storage-plugin` | iOS **Keychain** storage (see section 5). |

## 3. Create the iOS project and merge the files

```bash
npx cap add ios          # creates ios/ (commit it to git; this is the Xcode project). capacitor.config.json is already here.
npx cap sync ios
npx cap open ios
```

In Xcode (App target):

1. **Signing & Capabilities**: pick your team; bundle id `com.studyboardapp.studyboard`; add **Push Notifications**, **In-App Purchase**, and **Associated Domains** (`applinks:YOUR-DOMAIN.example`). Do not add capabilities you do not use. Compare with `App.entitlements.template.plist`.
2. **Info.plist**: `npm run ios:stage` merges `Info.plist.additions.plist` in for you (keys already there are kept; the camera reason is required, or iOS closes the app when it opens the camera). The result must contain `ITSAppUsesNonExemptEncryption = NO` and **no** `NSAppTransportSecurity` block (App Transport Security stays fully on: every address the app talks to is https).
3. **Privacy manifest**: drag `build-resources/ios/PrivacyInfo.xcprivacy` into the App group, tick the App target. Then **Product > Archive > Distribute > App Store Connect > Generate Privacy Report** and compare it with the App Privacy answers in `APP-STORE-CHECKLIST.md` section 6; Xcode merges the plugins' own manifests into it.
4. App icon: 1024 x 1024 PNG without transparency or rounded corners (`icon-1024.png` in the repo is the source). Launch screen: the Capacitor storyboard is fine.
5. **Usage strings** (all in the additions file) are only for features the app has:

| Key | Why it is there |
| --- | --- |
| `NSPhotoLibraryUsageDescription` | Photo picker for attachments, photo flashcards/notes, bug-report screenshot. |
| `NSCameraUsageDescription` | The same pickers offer "Take Photo". |
| `NSCalendarsFullAccessUsageDescription`, `NSCalendarsUsageDescription` | Two-way sync with Apple Calendar (section 3h). Asked only when the person taps Connect Apple Calendar. |
| (none) location, contacts, tracking | Not used. Do not add them: an unused permission string is a rejection reason, and an unexplained use is a crash. `NSUserTrackingUsageDescription` is deliberately absent because nothing tracks (see the checklist). |

### 3b. Quick capture: Siri, Shortcuts, share sheet (optional, untested)

Needs the App Groups and Keychain Sharing capabilities, the Swift files in `native/`, a Share Extension target and the plugin registration in `MainViewController`. Follow `native/capture.md` section 2 step by step; the test plan is section 5 there. Nothing in `native/` has been compiled: expect to fix errors, and do not advertise Siri support before a device test. Plugin names are already listed in `capacitor.config.json` (`StudyboardCaptureToken`, `StudyboardSharedQueue`). Capacitor 5 or older: plugins need a `.m` file with `CAP_PLUGIN(...)` instead of `CAPBridgedPlugin`.

### 3c. Focus timer in the Dynamic Island (optional, untested)

While a Focus timer runs, the iPhone app shows it as a **Live Activity**: in the Dynamic Island (iPhone 14 Pro and later) and on the Lock Screen
(any iPhone on iOS 16.2+). The page then shows only the round tomato button in its header, so the logo and date keep their place. The countdown is
drawn by the system, so the app sends an update only when the timer's state changes (start, pause, resume, skip, next session) and nothing is
sent to any server. Files: `native/FocusActivity/`.

1. **Widget extension:** in Xcode, File > New > Target > **Widget Extension**, Product Name `StudyboardWidgets`, tick
   **Include Live Activity** (untick Configuration App Intent / Control if offered). When Xcode asks to activate its scheme, choose
   **Don't Activate** (keep running the App). Delete the Swift files Xcode generated in the new `StudyboardWidgets` folder (Move to Trash)
   and drag in `native/FocusActivity/StudyboardWidgets.swift`, ticking only the `StudyboardWidgets` target. In the StudyboardWidgets
   target's General tab, set **Minimum Deployments** to iOS 16.2 (Xcode picks the newest iOS, and then the timer can't install on
   phones running an older one).
2. **Shared model:** drag in `native/FocusActivity/StudyboardFocusAttributes.swift`, ticking **both** App and StudyboardWidgets.
3. **Plugin:** drag in `native/FocusActivity/StudyboardFocusActivityPlugin.swift` (target App) and `native/MainViewController.swift`
   (target App) if it isn't there yet; in `Main.storyboard` the Bridge View Controller's Class must be **MainViewController**.
   It registers only the plugins whose files you've added, so there's nothing to delete. `npm run ios:stage` keeps the copies of
   these Swift files in the Xcode project up to date with `ios-wrapper/native/`.
4. **Info.plist:** `NSSupportsLiveActivities = YES`, added by `npm run ios:stage`.
5. **Bridge:** `native-bridge.js` section 7 exposes `StudyboardNative.focusActivity`, which index.html uses by itself (`islandSync()`).
   Without the plugin (an older build, Android) the page keeps the timer in its header as before.
6. **Signing:** select the StudyboardWidgets target > Signing & Capabilities > same Team, "Automatically manage signing" on.

Test on a device: start a Focus session, swipe home, and the island shows the tomato and the time; long-press it for the expanded view (the ring,
which session it is, the time, what you're working on). Pause in the app and the island says Paused with the time frozen; Reset removes it. Lock the phone and the
Lock Screen shows the same. If you switch Live Activities off for Studyboard in Settings, the page notices (`show()` resolves false) and keeps
the time in its header. `tests/focus-island.e2e.js` checks the page side with a stand-in for the plugin.

**The card.** The Lock Screen card and the expanded island are one view (`Dial`): the app's ring with the tomato in it, "Focus 2 of 4",
the time, the task (or when the session ends), and Play/Pause over Skip. Paused, Reset takes Skip's place. When the time runs out with
the app asleep, the card says what was done and has one button, Start 5 Min Break (or Start Focus): it's the Skip action, sent with
`done: true`, and the app counts the finished session in full (`pomoNextFrom()` in `src/js/01-focus.js`). iOS cuts a card off at 160
points tall. The type is Lexend: `npm run ios:stage` puts the two files in `native/FocusActivity/Fonts/` in the widget extension and
lists them in its Info.plist (`scripts/ios-focus-fonts.js`; `scripts/make-focus-fonts.py` makes them). Without them the card uses the
system's fonts. The ring is the system's own while it runs (nothing else can move with the app closed), scaled up and trimmed to hide
the notches it has near its end; paused, it's one plain stroke. The trim comes from measuring an iPhone screenshot, so look at the
end of the ring again on each new iOS version.

**Apple Watch (watchOS 11+, UNTESTED).** On iOS 18 and later the bundle uses `StudyboardFocusLiveActivityWatch` instead of
`StudyboardFocusLiveActivity`: the same Live Activity plus `.supplementalActivityFamilies([.small])`, the size a paired Apple Watch
shows in its Smart Stack (CarPlay and the Mac menu bar use it too). For `.small` the card is `WatchFocus`: a ring that empties on its
own, the tomato inside it, the time left in big rounded digits and the task under it; the Lock Screen and Dynamic Island are unchanged.
Nothing to set up beyond 3c (the watch shows the phone's Live Activity by itself; Settings > Watch app > Smart Stack > Live Activities
must be on). Test with a paired watch on watchOS 11+: start a session, raise your wrist, scroll the Smart Stack. The two widgets are picked
with `if #available(iOS 18.0, *)` / `if #unavailable(iOS 18.0)` in the bundle; if Xcode refuses that in a `WidgetBundle`, raise the
extension's minimum to iOS 18 and keep only the watch version. This has not been compiled.

### 3d. Home Screen and Lock Screen widgets (iPhone and iPad, untested)

Two widgets, in the same `StudyboardWidgets` extension as the Focus timer (do 3c first). Files: `native/HomeWidgets/`.

* **Today**: small (Do This Next with Start Focus), medium (today's ring and Start Focus beside Do This Next and the next two tasks),
  large (the whole day) and, on iPad, extra large (the day and the week ahead). It changes with the day: overdue work comes first, then
  "Today's plan is done", a Day Off, or nothing planned. During a Focus it stays on Do This Next: the timer has its own card on the Lock
  Screen and in the Dynamic Island. Within 3 days of an exam, the exam (when it is, and readiness) shares the widget with Do This Next, and has it to itself only when nothing is left to
  do. On iOS 17 and later the circles can be ticked right on the widget.
* **Up Next** (Lock Screen): rectangular (the next task and when it's due, or the exam within 3 days), circular (today's progress, 1/4) and inline (the next
  exam, or how many tasks are left). Task names are marked private, so iOS hides them while the phone is locked.

**The look** is "Deep Blue Rings": deep blue with a green ring for how much of the day is done, a tomato Start Focus and pink for exams,
the same colours as the Focus timer's card. In light mode it's deep-blue type on pale blue. Every colour is in `SBWLook`. On a tinted
or clear Home Screen iOS takes the colours away, so there the buttons are see-through with solid text. Titles are in Lexend (3c puts
the font in the extension; without it, the system's font).

How it works: after each change the page (`src/js/70-widgets.js`, `phoneData`) sends the day through `StudyboardNative.homeWidgets.save`
to the App Group (`widget-today.json`), and the widgets reload. A task ticked on a widget shows as done there at once and waits in
`widget-actions.json`; the page does it (and syncs it) the next time the app opens or comes back to the front. Start Focus and every
other tap open the app with a `studyboard://` link. The small size can't hold a second link, so its Start Focus is a button
(`SBWStartFocusIntent`, iOS 17+; on iOS 16 it isn't shown) that opens the app and starts the session the way Siri does. If a session is
already going, the button only opens the app. Just after midnight the widgets show the new day's due tasks from the week ahead
until the app opens and plans it. Signing out clears both files.

1. **Files and App Group: automatic.** `npm run ios:stage` (`scripts/ios-widgets.js`) adds the three files to the right targets
   (`StudyboardHomeWidgets.swift`: the widget extension; `StudyboardHomeWidgetData.swift`: both; `StudyboardHomeWidgetsPlugin.swift`:
   the App), copying them into the project, and gives the App and the widget extension the App Group
   `group.com.studyboardapp.studyboard`. A widget extension made with a recent Xcode keeps its files in a synchronised folder: there
   the files are put in that folder instead, so nothing is built twice. It says what it did; nothing to do in Xcode.
2. **The widget extension itself** has to exist (it's added once, in 3c). Without it, `ios:stage` says so and how to add it.
3. **Plugin:** `npm run ios:stage` adds `StudyboardHomeWidgetsPlugin` to Capacitor's plugin list (and `MainViewController` registers
   it too), so there's nothing else to connect.

Test on a device: add the widget (long-press the Home Screen > Edit > Add Widget > Studyboard), then:
check off a task in the app and the widget updates within a few seconds; tick a circle on the widget (iOS 17+), open the app, and the
task is done there with an Undo; tap Start Focus (small and medium) and the app opens with the timer running on that task, and the widget
stays on Do This Next while it runs; try light, dark, tinted and clear Home Screens; put the phone on charge on
its side for StandBy (it shows the small size); lock the phone and the Lock Screen widget hides task names. `tests/home-widgets.e2e.js`
checks the page side with a stand-in for the plugin.

### 3e. Free AI with no setup: Apple Intelligence on the device (untested)

Students with no AI key and no Studyboard AI get Apple's own model (the Foundation Models framework) in every AI feature, for free.
File: `native/StudyboardOnDeviceAI.swift` (the Capacitor plugin `StudyboardOnDeviceAI`, App target, plugin version 2). Add it in Xcode
(File > Add Files to "App", untick "Copy items if needed", tick App); `MainViewController` registers it and `npm run ios:stage` lists it
if it's missing. No entitlement, capability or Info.plist key is needed for the on-device model.

* **Needs:** **Xcode 27** to build (the file uses iOS 27 symbols behind `#available`); at run time iOS 26 or later on an iPhone 15 Pro,
  any iPhone 16 or 17, or an iPad with M1 or later, with Apple Intelligence turned on. Anywhere else the plugin says "unavailable" and
  the app works exactly as before (if Apple Intelligence is only switched off, AI Features suggests turning it on).
* **Built around how Apple's model works best** (page side: `src/js/01-ai-device.js`, `devApple`):
  * one complete request at a time on a fresh session, answers guided by the schema (`DynamicGenerationSchema` from the JSON Schema
    the page sends, with each object's field order in `propertyOrder`), so the model can only answer in that shape;
  * **prewarm:** the model is loaded when it's found and each time the app comes back, so the first answer starts at once;
  * **streaming:** a chat reply is sent to the page as it's written (`partial` events), so it grows on screen;
  * **Stop** cancels the request on the phone too (`cancel`), and a request that never answers is given up after 3 minutes;
  * **context:** read from the model (`contextSize`: 4,096 on iOS 26, 8,192 on iOS 27 on newer iPhones), and long material is cut to
    fit, with a shorter retry if it's still full;
  * **pictures (iOS 27):** words in photos and scanned PDFs are still read by Vision (`recognizeText`), which is exact and costs the
    model's memory nothing; a picture with no words (a diagram) goes to the model itself as an `Attachment` when it reports the
    `.vision` capability. On iOS 26 the student is told it can't see pictures;
  * **errors:** iOS 27's `LanguageModelError`, `SystemLanguageModel.Error`, `LanguageModelSession.Error` and the cloud model's errors are
    mapped to the page's short codes; iOS 26's `GenerationError` is still read (it may warn as deprecated with the iOS 27 SDK).
* **Apple's cloud model (Private Cloud Compute, iOS 27), off by default.** A request too long for the phone's model can go whole to
  Apple's cloud model (32,768 tokens) instead of being cut. All three must be in place, or it's never used:
  1. Apple grants the **Private Cloud Compute** entitlement (App Store Small Business Program, under 2 million first-time downloads):
     request it, then add `com.apple.developer.private-cloud-compute` = YES to the App's entitlements;
  2. the App's Info.plist has `StudyboardAppleCloud` = YES (Boolean);
  3. the remote switch is on: `insert into public.app_flags (key, value, note) values ('apple_cloud', 'true', 'Apple cloud model for long requests in the iPhone app') on conflict (key) do update set value = 'true', updated_at = now();`
     (set it to `false` to stop using it without an app update).
  Apple gives each person a daily allowance (bigger with iCloud+); when it's used up, the phone's model answers, cut to fit. **Before
  turning it on**, change the texts that say nothing leaves the device (AI Features, the privacy policy): the cloud model sends the
  request to Apple's Private Cloud Compute (Apple says nothing is kept or readable, Apple included). Never used for Ask Studyboard.
* **Studyboard AI (paid Pro and Starter AI) on Apple's models, `src/js/01-ai-apple.js`, off by default.** With the same entitlement and
  Info.plist key, Studyboard AI's everyday jobs (chat, summaries, cards, quizzes, plans) go to Apple's cloud model and light jobs to
  the model on the phone, charged to the student's allowance at what Claude would have cost; marking, solving, long documents,
  pictures and web searches stay on Claude. Switches: `app_flags` `apple_pro` and `apple_starter`. How it works and how to turn it
  on: cloudflare/ai-pro/README.md, "Apple's models".
* **Not on device:** YouTube videos (paste the transcript instead) need Studyboard AI or a key, and say so.
* **Web pages (Cards From a Link):** `readPage` opens the page in an invisible WKWebView on the phone (a private data store, nothing
  kept, 15 seconds at most), lets its scripts run, and returns the HTML; the app extracts its text (`src/js/01-page-text.js`). If it
  fails, the app fetches the page directly, then asks the website's `/api/page-text`.
* **Sound effects, `StudyboardSoundsPlugin` in `native/MainViewController.swift`:** the app plays the sound effects
  (`src/js/01-sfx.js`) itself, from its own copy of `sounds/`, because iOS mutes a page's sound while the phone is on silent.
  They play on silent too, mixed over any music. Nothing to add: it's in `MainViewController.swift`, which is always built in.
* **Ask Studyboard (Siri), `native/StudyboardAskAI.swift`:** an App Intent that takes an open question ("what should I do first
  tonight?", "anything for chem this week?") and has the on-device model answer it in a sentence or two, out loud, with the app
  closed, from the same on-device copy the other Siri answers use (`SBSiriData.swift`; grades only if allowed). It only reads: adding,
  marking done and the timer stay with their own intents. Face ID or the passcode is asked first on a locked phone. Siri phrases:
  "Ask Studyboard", "Ask Studyboard a question", "I have a question for Studyboard", "Help me with my schoolwork in Studyboard"; Siri
  then asks "What do you want to know?" (a question can't be part of a phrase). It took Assignment Grade's App Shortcut slot (Apple
  allows 10); Assignment Grade is still in the Shortcuts app, and Ask Studyboard answers "what did I get on…" too. Below iOS 26 or
  without Apple Intelligence it says what it needs. `npm run ios:stage` adds it to the App target for you (`scripts/ios-native-app-files.js`), with `StudyboardAskSearch.swift`: `StudyboardShortcuts.swift`, `StudyboardPlugins.swift` and `SBSiriData.swift` don't build without them.
* **What Ask Studyboard can search, `native/StudyboardAskSearch.swift`:** besides tasks, classes and grades, the app writes a second
  file for Siri, the library (`siriLibrary` in `src/js/96-siri.js`, up to 3.5 million characters, in the app's own container, deleted on
  sign-out): notes and whiteboards, calendar events with where they are and their notes, each task's details with what the school site
  says (submitted, late, missing, the mark, the teacher's comments, the rubric), announcements, syllabi, each file's summary and key
  terms, the text read from inside files page by page (PDF pages, slides, Word and text files), lecture transcripts and flashcards. It's
  built from what the app's search has already read (`SBSEARCH.siriFiles` in `30-search.js`), so the first copy may not have every
  file yet; the app starts reading the rest and the next copy has them. When grades are off for Siri, marks and scores are left out.
  * Siri searches it on the phone two ways at once: by keyword (BM25, with light stemming and school abbreviations) and by meaning, with
    Apple's built-in sentence embeddings (`NLEmbedding`, iOS 14+, no download, no Apple Intelligence needed). The library is indexed for
    keywords once per saved copy (`SBIndex`, kept in memory). The passages' vectors are worked out in the background (`SBEmbed.update`,
    a file beside it, tagged with the model's language): after each save, and each time the app comes back to the screen, in runs of
    up to 25 seconds that stop when iOS asks for the time back, so a big library is finished over a few visits and a question only
    embeds itself. Signing out deletes both files and stops a run that's going. The best passages, each with where it's from, go to the on-device model with the rest of the student's data, and the model
    says where an answer came from ("your Lecture 5 slides say...").
  * It also works out what a question is about: the days it names (Apple's `NSDataDetector` reads "Friday", "Dec 5", "tomorrow", plus
    "this week", "next week", "the weekend"), grades, what's due, the courses it names. Those come first in what the model reads.
  * Without Apple Intelligence (or below iOS 26) it still answers from the student's own things: the days asked about read out, what's
    overdue and coming up, grades by course (or that grades are off), or the passage that matches best with its one or two most relevant sentences ("Here's what I found in Lecture 5.pdf, page 3: ...").
  * Checks on a device: ask about a note's content, a word only in a PDF's text, an event's location, a teacher's comment, the syllabus's
    late policy, "what's on Friday", "what did I get on the midterm"; turn Siri grades off and ask for a mark; turn Apple Intelligence off
    and ask about a note; ask right after installing (no vectors yet: keyword search still answers).
* **Class times and events for Siri's own answers (`SBSpotlight` in `native/StudyboardEntities.swift`):** asked without "Studyboard"
  ("when is BIOL 1200?"), Siri searches the phone's calendar, mail, notes, messages and what apps put in Spotlight. The course App
  Entities only carry a name, so each new copy also puts into Spotlight: every course with its weekly times, room, teacher and office
  hours, and every class and calendar event in the next two weeks with its start, end and place (no marks). Signing out removes them.
  Subscribing to Studyboard's calendar feed in the Calendar app also puts classes where Siri looks. Checks on a device: search
  Spotlight for a course code and a class's room; ask Siri "when is <course code>?" and "where's <event>?" without saying Studyboard.
* **How Siri says the name:** Siri's voice can read "Studyboard" as one unknown word ("stewdyboard"):
  * Siri's own phrases ("Studyboard hasn't added support…"): Info.plist gets `CFBundleSpokenName` = "Study board" and an
    `INAlternativeAppNames` entry ("Study Board", hint "study board"), from `Info.plist.additions.plist` (Apple's Technical Q&A
    QA1950). Developers report these don't always change Siri's voice.
  * Studyboard's own replies, which name the app to confirm what was done ("Added bio lab report to Studyboard", "I marked it done
    in Studyboard"): every one uses `SBSay.name` (`SBSiriData.swift`), "Study" + a hair space (U+200A) + "board". It looks almost the same
    on screen (a gap about a pixel wide), and the voice should hear two words; a zero-width space was tried first and Siri still said
    "stewdyboard". The server's "Added to Studyboard: …" and Ask Studyboard's answers go through
    `SBSay.spoken`, which does the same. If a device test shows Siri still says it wrong, change `SBSay.name` to "Study board".
  * Siri's own answers (asked without saying Studyboard) name the app from the system, not from us: that's `CFBundleSpokenName`.
    Check the built app's Info.plist has it (`npm run ios:stage` merges it in; it's skipped if the Xcode project wasn't staged).
* **Test plan:** on a supported iPhone with no key, on iOS 26 and on iOS 27: make flashcards from a few pages of notes, from a photo
  of handwritten notes and from a scanned PDF, from a link to a Wikipedia article, a quiz, a Hint, and ask the companion something
  (the reply should appear as it's written; Stop should end it at once). On iOS 27, ask the companion about a photo of a diagram with
  no words. Ask Siri "Ask Studyboard", then "what's due this week?", "what should I do first?", "what did I get on [an assignment]?"
  and "how am I doing in [a course]?" (with grades on and off for Siri); on iOS 27 also try it in one sentence ("Ask Studyboard what's
  due tomorrow"). Listen to how Siri says the app's name. Turn Apple Intelligence off and check AI Features asks for a key and suggests turning it on, and
  that Ask Studyboard says it needs Apple Intelligence. Expect compile fixes: these files haven't been built. Apple's rules for the framework:
  https://developer.apple.com/support/terms/acceptable-use-requirements-for-the-foundation-models-framework/

### 3f. Block distracting apps during Focus: Screen Time (UNTESTED, needs Apple's approval)

The Focus settings can offer "Block distracting apps" on iPhone: the student picks apps, categories and websites once with Apple's
`FamilyActivityPicker`, and while a Focus session runs Screen Time shields them (ManagedSettings). The shields come off at the
session's end even with Studyboard closed or killed (a `DeviceActivityMonitor` extension), on Stop, and when the app opens after the end.
Studyboard never learns which apps were picked (they are opaque tokens, kept on the phone). Files: `native/FocusGuard/`.

**Apple must approve it first.** The Family Controls capability (`com.apple.developer.family-controls`) works in development builds,
but App Store and TestFlight builds need the **distribution** entitlement, which Apple grants on request: Apple Developer > Account >
Request the Family Controls (Distribution) entitlement, describe the use (a student blocking their own distracting apps during a focus
session, individual authorization, no data leaves the device). Ask for it for **both** bundle IDs (the app and the monitor extension).
Until it is granted, ship without step 4 below: the page hides the setting because `available()` says `apps: false`.

1. **Plugin (App target):** add `StudyboardFocusGuardPlugin.swift` and `StudyboardFocusGuardShared.swift` (File > Add Files to "App",
   target App). `MainViewController` registers it and `npm run ios:stage` adds it to Capacitor's plugin list.
2. **Monitor extension:** File > New > Target > **Device Activity Monitor Extension**, name it `StudyboardFocusGuardMonitor`, Don't
   Activate. Replace its generated Swift file with `StudyboardFocusGuardMonitor.swift` and add `StudyboardFocusGuardShared.swift` to this
   target too. Its Info.plist's `NSExtensionPrincipalClass` must be `$(PRODUCT_MODULE_NAME).StudyboardFocusGuardMonitor`
   (`NSExtensionPointIdentifier` `com.apple.deviceactivity.monitor-extension`). Minimum Deployments: iOS 16.
3. **Capabilities, on the App and the extension:** + Capability > **Family Controls**, and **App Groups** with
   `group.com.studyboardapp.studyboard` (the picked apps and the end time are kept there).
4. **Turn it on:** once the entitlement is in both targets' entitlements, add `StudyboardFamilyControls` = `YES` (Boolean) to the app's
   Info.plist. Without it `available()` reports `apps: false` and `pickApps()`/`start()` do nothing, so a build without approval is safe.

JS (`native-bridge.js` section 12, the same on Android, where it is Do Not Disturb):
`window.StudyboardNative.focusGuard = {available(): Promise<{dnd, apps}>, pickApps(): Promise<boolean>, start({until, apps, dnd}): Promise<boolean>, stop(): Promise<boolean>}`;
iPhone answers `dnd: false` (an app can't switch on a Focus mode). `pickApps()` asks for Screen Time access the first time ("individual"
authorization, Face ID / passcode), then shows the picker. Device Activity schedules must be at least 15 minutes, so a shorter session's
schedule starts earlier; only its end matters. If the monitor can't be scheduled, nothing is blocked (shields that outlive a session would
be worse than none).

Test on a device with a development build: turn the setting on, pick two apps, start a 1-minute session, open a picked app (a shield
appears), let it end with Studyboard closed (the app opens normally again), and Stop mid-session.

### 3g. App check for Studyboard AI: App Attest (UNTESTED on a device)

`native/StudyboardAttest.swift` (the Capacitor plugin `StudyboardAttest`, App target) proves to Studyboard's AI server that requests
come from this app on a real iPhone or iPad, so modified apps and scripts can't use the free AI (`cloudflare/ai-pro/README.md`,
"App check"). `npm run ios:stage` adds it to the App target and connects it; `MainViewController` registers it too.
1. developer.apple.com > Identifiers > the App ID > tick **App Attest**, Save.
2. Xcode > App target > Signing & Capabilities > **+ Capability > App Attest**; set `com.apple.developer.devicecheck.appattest-environment` to `production` (`App.entitlements.template.plist`).
3. Test: run on a real device (the Simulator has no App Attest: the app simply sends no header). With the Worker's `ATTEST_MODE` = `log` and `ATTEST_IOS_ENV` = `development`, use the AI once, then `/v1/owner/attest` should show `session.ios.issued`.
Nothing is shown to students unless the server is set to enforce, and then only for the free AI.

### 3h. Two-way sync with Apple Calendar: EventKit (UNTESTED Swift)

`native/StudyboardCalendar.swift` (the Capacitor plugin `StudyboardCalendar`, App target) lets Calendar Sync > Two-Way work with
Apple Calendar on the device: a calendar called Studyboard (iCloud first) kept up to date, and the student's own events from every
calendar on the device brought in. The plugin only reads and writes events; what to change is worked out in the page
(`src/js/99-pro.js`, the `APPLECAL` block), so the plugin stays small. `npm run ios:stage` adds it to the App target and to
Capacitor's plugin list, and `MainViewController` registers it. No capability or entitlement is needed; the two calendar strings are
in `Info.plist.additions.plist`.

Nothing in it has been compiled. Before release, on a real iPhone:
1. Build. Expect small fixes (it targets the iOS 17 SDK: `requestFullAccessToEvents`, with the older `requestAccess(to: .event)` before 17).
2. Calendar Sync > Two-Way > Apple Calendar > Connect; allow **Full Access**. A Studyboard calendar appears in Calendar (under iCloud
   if iCloud Calendars is on) with deadlines and classes; events from your other calendars show on the Schedule.
3. Move a Studyboard deadline in Calendar: within a few seconds of coming back to Studyboard it moves there too. Add an event to the
   Studyboard calendar in Calendar: it comes into Studyboard. Delete one: it stays deleted.
4. Settings > Studyboard > Calendars > **Add Events Only**, back to the app: Two-Way says it can't see the calendar and offers Open Settings.
5. A second device on the same iCloud: connect it too; the Studyboard calendar must not get copies of every event.
6. Disconnect and Delete the Studyboard Calendar: the calendar goes away in Calendar.

`tests/applecal.test.js` checks the sync plan and `tests/applecal.e2e.js` the screens, with a stand-in for the plugin.

### 3i. Group calls that keep going with the screen locked (UNTESTED Swift, needs a device)

Study-group voice calls (`src/js/98-calls.js`, the call bar) go through Cloudflare Realtime. On the web and in Electron the page uses the
browser's own WebRTC; in the iPhone app the web view's WebRTC stops as soon as the app goes to the background, so the call's sound runs
natively instead. The page still does all of the negotiation (sessions, tracks, renegotiation) in JavaScript; the plugin
`StudyboardCall` (`native/Call/StudyboardCallPlugin.swift`) only stands in for `RTCPeerConnection` and owns the microphone and the
speaker. Files: `native/Call/`.

* **Sound:** `AVAudioSession` `.playAndRecord`, mode `.voiceChat` (echo cancelling), options `.allowBluetooth`,
  `.allowBluetoothA2DP`, `.defaultToSpeaker` (AirPods and other headsets when connected, else the loudspeaker), through WebRTC's
  `RTCAudioSession`. `UIBackgroundModes` has `audio`, so the call goes on with the screen locked or another app in front. Explain it in
  the App Review notes, with a demo group that has a call to join.
* **Lock Screen and Dynamic Island:** a call Live Activity (`StudyboardCallWidget.swift`, in the `StudyboardWidgets` extension next to
  the Focus one): the group's name, who's talking, how many are in the call and for how long, with **Mute / Unmute** and **Leave**
  (iOS 17+; App Intent `StudyboardCallControl` in `StudyboardCallAttributes.swift`, which is in both targets). A press is done natively at
  once (the page may be asleep while the phone is locked) and then reported to the page as an `action` event. No CallKit: a study call
  doesn't take over the phone's call screen.
* **Call notes:** `notes(true)` records the student's **own** mic only, in parts of about 20 to 30 seconds cut at a pause, each a complete
  `.m4a` (AAC, 16 kHz mono, 32 kbit/s) sent to the page as a `chunk` event for transcription. Nothing is recorded while muted (the part
  so far is finished on mute, a new one starts on unmute) or during an interruption. It's an `AVAudioRecorder` on the same audio session
  as WebRTC: check on a device that it records alongside WebRTC's voice-processing unit (step 4 below). If it records silence there,
  the fallback is WebRTC's own audio processing hook (the LiveKit build of WebRTC, `capturePostProcessingDelegate`).
* **Interruptions:** a phone call, Siri or an alarm (`AVAudioSession.interruptionNotification`) sends `interrupted`, then `resumed`.

**WebRTC:** the Swift package **https://github.com/stasel/WebRTC**, product `WebRTC`, **exact version 159.0.0** (the latest tag on
2026-12-16; Google's WebRTC M159 built for Apple platforms). Check for a newer tag before a release and change `WEBRTC_VERSION` in
`scripts/ios-call.js`. Without the package the plugin still builds (`#if canImport(WebRTC)`): `available()` is false and the page uses
the web view's WebRTC (which stops in the background).

Set up: **automatic.** `npm run ios:stage` (`scripts/ios-call.js`) puts `StudyboardCallPlugin.swift` in the App,
`StudyboardCallAttributes.swift` in the App and the widget extension, `StudyboardCallWidget.swift` in the widget extension, adds the
WebRTC package to the App target, turns on `STUDYBOARD_CALL` in the widget extension (so `StudyboardWidgets.swift` lists the call's Live
Activity), adds `StudyboardCallPlugin` to Capacitor's plugin list (and `MainViewController` registers it too), merges `audio` into
`UIBackgroundModes` and rewords `NSMicrophoneUsageDescription` in an existing Info.plist (to *"Studyboard uses the microphone while you
record a lecture or talk in a group call."*, only where it still has the old wording). The widget extension has to exist (3c); without it
calls work but there is no Lock Screen card. Xcode resolves the package the first time the project opens (File > Packages > Resolve
Package Versions if it doesn't).

Page API (`native-bridge.js` section 14, `window.StudyboardNative.call`, only when the plugin is in the build; every method resolves,
never rejects, with false / null when something failed or the plugin didn't answer in time):

```
available(): Promise<boolean>
open({iceServers: [{urls, username?, credential?}], title}): Promise<boolean>   // asks for the mic first; false when refused
addMic(): Promise<boolean>                    // a sendonly audio transceiver with the mic
createOffer(): Promise<{type: "offer", sdp} | null>, createAnswer(): Promise<{type: "answer", sdp} | null>
setLocal({type, sdp}): Promise<boolean>, setRemote({type, sdp}): Promise<boolean>
micMid(): Promise<string | null>              // the mic transceiver's mid once negotiated
mute(on): Promise<boolean>                    // the mic track only
volume({mid, v}): Promise<boolean>            // one incoming voice, 0..1
levels(): Promise<{me, mids: {[mid]: level}} | null>   // 0..1, from the connection's stats, for the speaking rings
notes(on): Promise<boolean>                   // the student's own mic in parts, as "chunk" events
status({title, sub, muted, talking, count}): Promise<boolean>   // the Live Activity; true while it shows
close(): Promise<boolean>                     // ends the connection, the audio session and the Live Activity
onEvent(fn)   // {type: "state", state: "connected"|"disconnected"|"failed"|"closed"}, {type: "action", action: "mute"|"unmute"|"leave"},
              // {type: "chunk", b64, mime: "audio/mp4", at, ms}, {type: "interrupted"}, {type: "resumed"}
```

The bridge checks everything on the way in and out: ICE servers with only `stun:`, `turn:` and `turns:` urls (at most 6), SDP under
200 KB, mids matching `^[\w-]{1,16}$`, volumes clamped to 0..1, the card's text trimmed to 80 characters, counts 0..500.
`tests/native-call.test.js` checks the bridge with a stand-in plugin, and `ios-call.js` on Capacitor's own Xcode project.

Nothing in it has been compiled. On two real iPhones (and one Android phone, README-ANDROID.md 13), in the same group call:
1. Build. Expect small fixes against the WebRTC package's Swift names (the delegate methods, `peerConnection(with:constraints:delegate:)`).
2. **Screen locked for 30 minutes:** both still hear each other; the Lock Screen card shows who's talking; Mute and Leave work from it.
3. **AirPods and other Bluetooth headsets:** connect and disconnect them mid-call; the sound moves with them and back to the loudspeaker.
4. **Call notes:** turn them on, talk, and check that the parts arrive (the page's transcript), that they hold your voice and not
   silence, and that nothing is recorded while muted.
5. **Incoming phone call:** answer it, hang up; the page shows the interruption and the call's sound comes back.
6. **A network that blocks UDP** (a school or office Wi-Fi, or a firewall): the call connects through TURN over TCP/TLS (`turns:`).
7. Switch Live Activities off for Studyboard in Settings: the call still works, with no card.

## 4. Build, test and submit

```bash
STUDYBOARD_OUT=ios-www STUDYBOARD_BASE=capacitor://localhost/ node prepare.js && cp ios-wrapper/native-bridge.js ios-www/ && cd ios-wrapper && cp -R ../ios-www . && npx cap sync ios
```

Then in Xcode: run on a device, test with the checklist, **Product > Archive**, upload with the Organizer, test through TestFlight, and submit in App Store Connect. Every web change needs the staging line above again.

## 5. Tokens and secrets: Keychain, not localStorage

* The **Supabase session** (access and refresh tokens) must not sit in the web view's `localStorage`, which is a plain file inside the app container. `native-bridge.js` sets `window.StudyboardAuthStorage`; `index.html` hands that to supabase-js (`authStorage()`), so the tokens live in the iOS Keychain (`capacitor-secure-storage-plugin` stores with `kSecAttrAccessibleAfterFirstUnlock` by default; if you want them unreadable while the phone is locked after a restart choose the stricter accessibility option in the plugin's settings). An older copy found in localStorage is moved into the Keychain on first start.
* **AI keys** (the person's own Gemini/Claude/OpenAI key) are always device-only: never in the settings that sync to the account, never in backups, wiped at sign-out. In the wrappers `native-bridge.js` exposes `window.StudyboardSecrets` (same API as the desktop app's `secrets`: `available()`, `get(name)`, `set(name, value)`, `remove(name)`; Keychain via `capacitor-secure-storage-plugin`, keys prefixed `studyboard.secret.`), and `index.html` uses `DESK.secrets || window.StudyboardSecrets`, so the keys are no longer in `localStorage` when the plugin is installed.
* The **capture token** (Quick Capture, for Siri and the share extension) lives in a shared Keychain group, set through `window.StudyboardNative.saveCaptureToken(token, supabaseUrl)` and removed with `clearCaptureToken()`; see `native/capture.md`.
* Never ship secrets in the bundle: only the Supabase **publishable** key (`sb_publishable_...`) belongs in the app. No service-role key, no RevenueCat secret key (only the public SDK key), no Stripe keys, no AI keys.

## 6. Universal links and deep links

1. Host `apple-app-site-association.template.json` as `https://YOUR-DOMAIN.example/.well-known/apple-app-site-association` (no extension, `Content-Type: application/json`, no redirect). Replace `TEAMID` with your 10-character Team ID.
2. Put `applinks:YOUR-DOMAIN.example` in the Associated Domains capability.
3. `native-bridge.js` accepts only `?deck=`, `?group=`, `?task=` (codes of letters, digits, `.:-`) and `studyboard://action/<name>`; everything else in a link is ignored.
4. Add the domain to `server.allowNavigation` in `capacitor.config.json` only if the app must navigate to it inside the web view (it normally does not: links open in the in-app browser).

## 6b. Push reminders (APNs)

Web Push does not exist inside WKWebView, so the app uses native push through `@capacitor/push-notifications`:

1. Xcode > App target > Signing & Capabilities: add **Push Notifications** (gives `aps-environment`, see `App.entitlements.template.plist`) and **Background Modes > Remote notifications** (`UIBackgroundModes` in `Info.plist.additions.plist`).
2. Add the two methods the plugin needs to `ios/App/App/AppDelegate.swift`:
   ```swift
   func application(_ application: UIApplication, didRegisterForRemoteNotificationsWithDeviceToken deviceToken: Data) {
       NotificationCenter.default.post(name: .capacitorDidRegisterForRemoteNotifications, object: deviceToken)
   }
   func application(_ application: UIApplication, didFailToRegisterForRemoteNotificationsWithError error: Error) {
       NotificationCenter.default.post(name: .capacitorDidFailToRegisterForRemoteNotifications, object: error)
   }
   ```
3. Apple Developer > Keys: create an **APNs Auth Key** (.p8). Note the Key ID and your Team ID. Give the .p8, Key ID, Team ID and bundle id `com.studyboardapp.studyboard` to the server as secrets (never ship them in the app). Debug builds get sandbox tokens (`api.sandbox.push.apple.com`), TestFlight/App Store builds production tokens (`api.push.apple.com`).
4. The page calls `window.StudyboardNative.enablePush()` from the reminders switch; it resolves `{platform: "ios", kind: "apns", token}` (hex device token) or `null`. `StudyboardNative.pushAvailable` tells the page whether to offer it. Call `enablePush({prompt: false})` on every start to pick up a changed token. The server sends through APNs directly (or through FCM only if you add the Firebase iOS SDK, which this setup does not).
5. A tap on a notification whose data carries `taskId` / `rid` opens `?sbtask=&sbrid=` (the same parameters as the web push click).
6. **Mark Done and Snooze 1 Hour (UNTESTED).** send-reminders puts `aps.category` in each push (`SB_REMINDER_TASK`: both buttons;
   `SB_REMINDER`: Snooze only). `native/Notifications/StudyboardNotifActions.swift` (target App; add it like the other files,
   `MainViewController` registers it and `npm run ios:stage` lists it) registers those categories and sits in front of Capacitor's
   notification handling, passing on everything that isn't one of its buttons. A press (on the iPhone or on a paired **Apple Watch**,
   which shows the phone's notification with the same buttons) doesn't open the app: it calls send-reminders' `done` / `snooze` with
   the reminder's one-time token, and waits in a queue the page drains when it next opens (`StudyboardNative.notifActions`,
   native-bridge.js section 13; `src/js/71-native-actions.js` ticks the task off with Undo). A Snooze the server couldn't take comes
   back as a local notification an hour later. For a press that starts the app in the background, the handler is installed from
   `StudyboardBackgroundRefresh.register()` in AppDelegate's didFinishLaunching (ios:stage adds that line) and again once Capacitor has
   set its own. No extra capability is needed. Test: send a test reminder for a task, press Mark Done from the Lock Screen and from the
   watch with the app closed, then open the app.

## 7. Purchases (guideline 3.1.1, 3.1.3)

* Pro is a digital subscription: in this app it must be sold with **In-App Purchase** through RevenueCat. The web build's Stripe payment link must never appear in the iOS app. `index.html` already treats `window.Capacitor` and `window.StudyboardNative` as a store build (`nativeStore()` in the plan module) and `native-bridge.js` refuses to open payment hosts. Re-check after the Pro work is merged (`APP-STORE-CHECKLIST.md` section 3).
* "Restore Purchases" must be reachable from the Pro screen (the `plan-restore` hook).
* Subscription terms (price, length, auto-renew, how to cancel, links to Privacy Policy and Terms) must be shown next to the buy button.
### Purchase bridge contract (page <-> native)

The page (`index.html`, plan module) never talks to RevenueCat itself. In a store build (`nativeStore()` is true: `window.Capacitor` native, `window.StudyboardNative`, or the `studyboardStore` message handler) Buy, Manage Plan and Restore Purchases only use this contract, and the page never shows a Stripe or website link (unless `EXTERNAL_PURCHASE_ALLOWED` is changed in the plan module).

Page to native: three **cancelable** window events. The native side calls `event.preventDefault()` to say "I'm handling this"; if nobody does, the page tells the person the feature isn't available in this build.

| Event | `event.detail` | Meaning |
| --- | --- | --- |
| `studyboard:plan-checkout` | `{period: "monthly" or "yearly", userId}` | Start the Apple purchase sheet for that package. `userId` is the Supabase user id, use it as the RevenueCat app user id. |
| `studyboard:plan-restore` | `{userId}` | Run `restorePurchases()` and re-link the purchase to this account. |
| `studyboard:plan-manage` | `{entitlement}` | Open the App Store subscription management screen. |

(The same three calls are also run through the page's internal `hook("plan-checkout" / "plan-restore" / "plan-manage")` list, used by the desktop app and tests.)

Native to page: when the action finishes, answer with

```js
window.dispatchEvent(new CustomEvent("studyboard:purchase-result", {detail: {action, status, message}}));
```

* `action`: `"checkout"`, `"restore"` or `"manage"`.
* `status`: `"success"`, `"cancelled"` (the person backed out, no error shown), `"nothing"` (a restore that found no purchase) or `"error"`.
* `message` (optional, max 200 characters, plain text): shown to the person on `"error"`. Do not put secrets or stack traces in it.

What the page does with the answer: it shows progress ("Restoring your purchases…" and a disabled Restore button), then "Purchases restored. Pro is on.", "Nothing to restore…", "Restore cancelled." or the error text. After a success it re-reads the plan from the server (up to 5 tries, 2 s apart, because RevenueCat tells the server through its webhook first). **A result never turns Pro on by itself**: Pro only appears when the signed entitlement from the server says so. Unanswered restores time out after 60 s and fall back to one plan refresh.

`native-bridge.js` section 6 is a minimal working example of the native side with `@revenuecat/purchases-capacitor` (set `RC_KEYS.ios` to the `appl_...` public key and `RC_KEYS.android` to the `goog_...` key, an offering with monthly and annual packages, and an entitlement named `pro`). The key is picked by `Capacitor.getPlatform()`. **`window.StudyboardNative.purchasesAvailable`** is `false` when the plugin is missing or the key for this platform is still a placeholder: then the bridge does not claim `plan-checkout` / `plan-restore` (the page shows "isn't available in this build"), and the page should hide the Buy buttons. Manage opens RevenueCat's `managementURL`, else the App Store / Google Play subscriptions page. Restore Purchases is reachable from: the Pro sheet, Settings (the "Restore Purchases" row under Studyboard Pro), and every paywall prompt (they all open the Pro sheet).

**Prices in the person's currency.** Once purchases are set up the bridge reads the current offering and sets `window.StudyboardNative.storePrices = {monthly, quarterly, yearly, currency, amounts}` from each package's `product.priceString` (already in the App Store / Google Play currency, e.g. `"£4.99"`, `"€5,49"`, `"¥800"`), then fires `studyboard:store-prices`. The Pro sheet shows those instead of its US dollar defaults, and redraws if it's open. It asks again whenever the app comes back to the front.

**Studyboard Bucks (consumables, outside the US).** On iOS with purchases set up, the bridge also sets `window.StudyboardNative.bucks`:

| Call | Answers | Meaning |
| --- | --- | --- |
| `bucks.prices(["credits_100", ...])` | `{credits_100: "€1,49", ...}` | Each pack's App Store price string (`RC.getProducts`, type `NON_SUBSCRIPTION`, ids `studyboard_<pack>`). |
| `bucks.buy(pack, userId)` | `{status: "success" / "cancelled" / "error", message?}` | Logs RevenueCat in as `userId`, then `RC.purchaseStoreProduct` for `studyboard_<pack>`. |

The page (97-credits.js) uses it only when `PLAN.storeRoute()` is true, so the US storefront (where `externalPurchase` is true) keeps the website's Stripe checkout. A success never adds Bucks by itself: the page waits for the balance from the server, which RevenueCat's webhook fills (`billing-webhook`, `studyboard_credits_store_order`). See "Bucks in the App Store" in CREDITS-GUIDE.md.

* Reader-app style links to an outside payment page are only allowed under Apple's external-purchase entitlement rules for your storefront; leave them out unless you apply for that entitlement.

## 8. Security checklist for the wrapper

- [ ] `server.url` is **not** set (bundled files only), `cleartext` is false, `allowNavigation` lists only the hosts in `capacitor.config.json`.
- [ ] `ios.webContentsDebuggingEnabled` is false in the release build (it is, in this config).
- [ ] No `NSAppTransportSecurity` exceptions in Info.plist.
- [ ] `CapacitorHttp` and `CapacitorCookies` stay disabled (they bypass web-view CORS and cookie rules).
- [ ] Supabase session in the Keychain (section 5). Test: sign in, force-quit, relaunch: still signed in; sign out: the Keychain item is gone.
- [ ] Release build has no `console.log` of tokens or keys (the web code never logs them; the bug-report diagnostics scrub keys).
- [ ] `ITSAppUsesNonExemptEncryption` is NO and the privacy manifest is in the target.
- [ ] Web files come from `prepare.js` (libraries and fonts bundled; the page makes no request to a CDN or Google Fonts).
- [ ] Certificate pinning is **not** used (Supabase rotates certificates; pinning would lock people out). Standard iOS TLS validation applies.
- [ ] Jailbreak detection, screenshot blocking and similar are not needed and not added.
- [ ] Push token (APNs, `enablePush()`) is sent only to your own backend (Supabase) after sign-in; reminders contain the task title, so consider "Show Previews" behaviour in your privacy text.
- [ ] Apple Sign-In: not required (email and password only; see the checklist).
- [ ] Review the plugin list: `npm ls --prod` should show only the plugins above; run `npm audit --omit=dev`.

## 8b. Crash and error reporting (no third-party SDK)

* **Native crashes** (the app dies, the web view process is killed, memory kills) are collected by **Apple**: App Store Connect > your app > TestFlight > Crashes, and Xcode > Window > Organizer > Crashes. Apple only sends logs from people who chose "Share With App Developers" in their iPhone's Analytics settings, so you need no SDK, no `NSPrivacyTracking`, and no extra App Privacy answer for these logs. Symbolicate with the dSYM Xcode uploads with the archive.
* **Web errors** (a JavaScript exception, a failed sync, a broken screen, a storage-full failure) are reported by the page itself, in the same module as the website and desktop app (`index.html`, `49-errreport.js`). Nothing native is involved: it is one `fetch` POST of a scrubbed event to your Sentry project (or your Supabase `error-ingest` function), so it works the same inside Capacitor. The event's `platform` tag is `ios-wrapper` (the page checks `window.Capacitor.isNativePlatform()`), so you can filter iOS-wrapper issues in Sentry. `native-bridge.js` does not need to do anything for this.
* **The bridge**: there is none to build. If you later want native crash logs inside Sentry too, add the Sentry Capacitor plugin as a separate, deliberate step; it is a third-party SDK that must then be listed in the App Privacy answers and in `PrivacyInfo.xcprivacy` (Crash Data and Performance Data are already declared there, not linked, no tracking, app functionality).
* **Before submitting**: the privacy manifest in `build-resources/ios/PrivacyInfo.xcprivacy` declares `CrashData` and `PerformanceData`. If you ship with an empty DSN and no Supabase fallback (nothing is sent), delete those two entries and answer "not collected" for Crash Data and Performance Data in App Store Connect. The in-app switch is Settings, Send Anonymous Crash Reports (default on; off when Do Not Track / Global Privacy Control is set).
* The build id (`1.13.0+<12 hex>`) is stamped into the staged page by `prepare.js`, so a stack line `index.html:LINE:COL` can be matched to the exact file in this build: see `ERROR-REPORTING.md`, "Reading a stack".

## 9. Known differences from the web app on iOS

* There is no service worker inside the app (WKWebView only allows them for "app-bound domains"); the bundled files make the app work offline anyway. Reminders come from APNs instead of web push (section 6b).
* `navigator.clipboard` and file pickers behave like Safari. Downloads (Export Backup, calendar files, PDFs) do not: `saveBlob` writes the file with the Filesystem plugin and opens the share sheet, and only says "saved" once the person has chosen where.
* The desktop-only features (tray, global shortcuts, the data folder in Documents) do not exist on iOS; the web code hides them when `window.studiosoDesktop` is missing.

## School sites on iPhone (full sync: grades, announcements, due dates)

The iPhone app can sign in to Brightspace, Canvas and Blackboard itself, the way the desktop app does, and read the same information (courses, due dates, submissions, grades, announcements, Canvas inbox). **UNTESTED on a device.**

* `native/StudyboardLms.swift` is the Capacitor plugin `StudyboardLms` (App target). It has three jobs only: a full-screen sign-in page on the school's own site (`connect`), a hidden page that runs a script and returns JSON (`run`), and forgetting the sign-in (`signOut`). Register it in `MainViewController` (already added in `native/MainViewController.swift`).
* **iPad pen tools.** Handwriting with Apple Pencil (PDF reader and notes) appears only in this app on an iPad. `native/MainViewController.swift` adds one `WKUserScript` that sets `window.StudyboardDevice = {idiom: "pad" | "phone"}` before the page runs (from `UIDevice.current.userInterfaceIdiom`). Without it (an older build) the page falls back to the user agent (`iPad`, or iPadOS's desktop-class `Macintosh` with a touch screen), so it works either way; the injected value is the reliable one. Nothing else native is needed: the pen uses standard Pointer Events in WKWebView.
* `native/StudyboardLmsScripts.swift` (App target too) is the plugin's allowlist: it only runs the scripts built from `lms.js` (checked by SHA-256; only digits or plain JSON data may vary), so a script injected into the app's page cannot run its own code in the student's school site. It is generated: after changing `lms.js` or `lms-mobile.src.js`, run `node scripts/build-lms-mobile.js --native` (`tests/lms-mobile.test.js` fails until you do).
* The web side is `lms-mobile.js`, built from `lms-mobile.src.js` and `lms.js` by `scripts/build-lms-mobile.js`. `node prepare.js` with `STUDYBOARD_OUT=ios-www` (step 2a) builds it into `ios-www/` and adds `<script src="lms-mobile.js">` to the page by itself. It runs the desktop app's exact harvest scripts and cleans their results with lms.js's own code, and it switches on only when the native plugin exists.
* No extra Capacitor plugins, entitlements or Info.plist keys are needed. The school pages open in their own web views, so `allowNavigation` in `capacitor.config.json` does not change.
* App Store: the sign-in page shows the real address, Studyboard never sees the password, and it only reads (except a Canvas inbox reply the student writes and sends). Say so in the review notes, and mention it in the privacy answers (it reads the student's own courses, grades and announcements from their school and stores them on the device and in their own account). Per-platform separate sign-ins need iOS 17; on iOS 15 and 16 the platforms share one store and sign-out removes only that school's records.
* Test on a real device with a real account for each platform. Google's sign-in is never loaded in these web views (Google doesn't allow it there); schools that sign in with Google go through Safari instead, below. Microsoft usually works in the web view.

### Schools that sign in with Google (Safari extension in the app, UNTESTED)

Google refuses its sign-in inside an app's own web view, so the app never shows Google's page. When a school's sign-in heads to `accounts.google.com`, the sign-in screen switches to a short "Finish Signing In with Safari" step instead:

1. The student taps **Open Canvas in Safari** (or Brightspace...). Safari opens the school site, even when Chrome is the default browser (`x-safari-https`), and they sign in there as usual. Google's sign-in works normally in Safari, and is often already remembered.
2. Studyboard's Safari extension, built into this app, sees the student is signed in to that school site and hands **that site's own sign-in** (its cookies on that site, never a Google cookie or password) to the app on the same iPhone, through the shared keychain. A note on the page offers **Back to Studyboard**.
3. The app puts the sign-in into that platform's web view store and finishes connecting. From then on it **syncs by itself in the hidden web view, exactly as for other schools**; the student doesn't open Safari to sync.
4. When the school's sign-in runs out, the app shows Sign In Again as before. It also tells the extension it's waiting, so if the student opens the school site in Safari in the meantime, the fresh sign-in comes over by itself. And whenever the site is open in Safari anyway, the extension refreshes the app's sign-in (at most every 6 hours), so it rarely runs out at all.

First time only, the steps on screen also ask the student to switch the extension on (Settings > Apps > Safari > Extensions > Studyboard) and allow it on the school site (in Safari: the extension's Agree, Allow and Connect, then Always Allow on This Website). The app learns from the extension when each is done and leaves those steps out after that.

Files:

* `native/SchoolSafari/SBSchoolHandoff.swift` (App **and** extension targets): which sites the app is waiting for (App Group), whether the extension is on and allowed there, and the handed-over sign-in (keychain, this device only, deleted as it's read, thrown away after a day). Only sites the app asked for are accepted, and only cookies that site would get.
* `native/SchoolSafari/SafariWebExtensionHandler.swift` (extension target only): answers the extension's two native messages.
* `native/StudyboardLms.swift`: never loads `accounts.google.com` (sign-in screen or hidden sync); the Safari step; picks up a waiting sign-in before each sync.
* The extension itself is `extension/src` (the same School Sync extension as Chrome, Firefox and Safari), built as `extension/build/safari-inapp/`: the Safari build plus `nativeMessaging` and `cookies`. The hand-over code in `background.js` only runs in that build. `npm run ios:stage` copies it to `ios-wrapper/ios-safari-extension/`.

Set up once in Xcode (needs the Mac):

1. Open `ios-wrapper/ios/App/App.xcodeproj`. **File > New > Target > iOS > Safari Extension.** Product Name `StudyboardSafari`, Language Swift, Embed in Application **App**. When Xcode offers to activate the new scheme, choose **Cancel** (keep building App).
2. In the new `StudyboardSafari` folder, delete the **Resources** group Xcode made (Move to Trash). Keep the folder and its `Info.plist`.
3. Run `npm run ios:stage`. It builds `ios-wrapper/ios-safari-extension/`, replaces the template handler with Studyboard's, adds `SBSchoolHandoff.swift` to both targets, gives the extension the App Group and keychain group (the same as the app's), and puts `SBKeychainAccessGroup` and the name Studyboard in its Info.plist (`scripts/ios-school-safari.js`; it says what it did).
4. **File > Add Files to "App"**, pick `ios-wrapper/ios-safari-extension`, choose **Create folder references**, untick **Copy items if needed**, tick **only** the `StudyboardSafari` target, Add.
5. `StudyboardSafari` target, **Signing & Capabilities**: pick the team. App Groups and Keychain Sharing come from its entitlements file; let Xcode register them for the new bundle ID (`com.studyboardapp.studyboard.StudyboardSafari`).
6. Build and run App on an iPhone. Then **Settings > Apps > Safari > Extensions > Studyboard**: Allow Extension.

Even before this target is added, `ios:stage` puts `SBSchoolHandoff.swift` in the App target, so the app keeps building; Google schools just can't connect until the extension is there.

The separate **Studyboard School Sync** iOS app (`scripts/make-safari-app.sh`, `com.studyboardapp.SchoolSync`) is no longer needed on iPhone and iPad once this ships: keep it for the Mac. If someone has both on, both read the school site; nothing breaks, it's just done twice.

### School sites in the background (UNTESTED)

`native/SchoolSafari/StudyboardSchoolBackground.swift` (App target; `ios:stage` adds it next to `SBSchoolHandoff.swift`) keeps school sites current while the app isn't open, for every school, Google or not:

1. **Quick check** (Background App Refresh, `com.studyboardapp.studyboard.schoolcheck`, asked for every 20 minutes; iOS decides, usually a few times a day for an app the student opens often). Within about 20 seconds and without a web view (iOS may pause those in the background), it asks each school site's own API with the app's sign-in: Canvas, the student's planner (new work and new grades); Brightspace, the calendar (new due dates; Brightspace has no one call for new grades); Blackboard and Moodle, only whether the student is still signed in. New work and grades become notifications (only that there's a grade, never the mark, since notifications show on the Lock Screen; more than 3 at once become one summary; the first check only learns what's there). Every check also counts as activity, so the school's sign-in doesn't time out, and cookies the school sends back are kept for the next sync.
2. **Full sync** (a background processing task, `com.studyboardapp.studyboard.schoolsync`, at most every 3 hours; iOS usually runs these while the phone is idle, often charging). The page's own quiet Sync Now (`window.__sbSchoolSync`, `src/js/95-lms.js`).
3. **The Safari extension's reads** (schools that sign in with Google): whenever it reads the site in Safari, the extension leaves what it read for the app (App Group file). A sync whose own sign-in has run out uses that read if it's under 12 hours old (`lms-mobile.src.js`, `fromSafari`).
4. **Signed out:** one notification a day at most ("Canvas signed you out"). Tapping it reconnects: a Google school opens straight in Safari, where Google often still remembers the student, so the school signs them in by itself, the extension hands the sign-in back, and the app syncs when they tap Back to Studyboard. Any other school opens the app's own Sign In Again. (A tap that starts the app from closed just opens it; the Sign In Again button is waiting there, fed by the same check through the page's keepAlive.) And reconnecting a Google school that's been through Safari before goes straight to Safari, without the steps screen.

The student controls it per site under the school site's Options: **Sync Automatically** (off: no background checks or syncs for that site) and **Notify Me About New Work and Grades** (phone only). The notifications use the permission the student already gave for reminders; without it, the checks still run and keep the sign-in alive, silently.

Info.plist (`Info.plist.additions.plist`, merged by `ios:stage`): the two task identifiers in `BGTaskSchedulerPermittedIdentifiers`, and `processing` in `UIBackgroundModes`. `MainViewController.swift` registers the tasks by name (so the app builds without this file).

What iOS won't allow, so it isn't attempted: a fixed schedule ("every 15 minutes"), anything after the student swipes the app away, or with Background App Refresh or Low Power Mode off. Silent pushes on a timer would wake the app more, but Apple discourages that and throttles them, so it isn't used.

Test on a device (Xcode can start background tasks on demand: pause in the debugger and run `e -l objc -- (void)[[BGTaskScheduler sharedScheduler] _simulateLaunchForTaskWithIdentifier:@"com.studyboardapp.studyboard.schoolcheck"]`, then the same with `schoolsync`):

* Quick check: add an assignment in a Canvas test course, run the check: one notification, nothing on a second run. Grade it: "New grade in ...", without the mark.
* Brightspace: a new dated item shows; a signed-out session gives one "signed you out" notification, and tapping it opens Safari (Google school) or the app's sign-in (other schools).
* Full sync: run `schoolsync` with the app in the background: Studyboard shows the new work when opened, without syncing again.
* Google school, app signed out, school site opened in Safari: the next sync in the app shows Safari's read instead of Sign In Again.
* Options: with Notify off, no notifications; with Sync Automatically off, no background requests to that school (check in the Network instrument).

Test on a device (each with a real Google-school account, one Canvas and one Brightspace):

* First connect: the Safari step appears instead of Google's page; the extension steps disappear once done; Back to Studyboard returns and the connect finishes; a sync brings in courses, due dates, grades and feedback.
* With Chrome as the default browser: Open in Safari still opens Safari.
* Close the app, reopen it the next day: it still syncs without Safari.
* Sign In Again after the school's sign-in has run out (or after Sign Out): with Google still remembered in Safari, it should take two taps.
* If the school doesn't accept the handed-over sign-in (the screen says it didn't carry over), note which platform and school: some sites tie a sign-in to the browser.
* App Store: add to the review notes that schools using Google sign-in are signed in to in Safari, and the app's own Safari extension passes that school site's sign-in to the app on the device (nothing is sent anywhere). Privacy answers don't change (the same school data, read the same way).
