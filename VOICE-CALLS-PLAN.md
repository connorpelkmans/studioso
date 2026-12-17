# Group Voice Calls, Call Notes and Tasks From Calls (plan; first version built)

Groups and friends can talk while they study, the way they would on Discord. What Discord can't do is the point: the call knows the group's course, deadlines, tasks and exams, so what's said turns into notes, tasks in each person's planner, and flashcards for the next exam.

This plan reuses what is already there: study rooms, group tasks, the Capture This Class chain, the AI worker (Whisper and Haiku), group safety tools, and the native iPhone and Android code (the Focus Live Activity and ongoing notification, native push with actions, and Apple's models).

## 0. As built (first version)

Phases 1 to 4 of section 11 are built, with parts of 5 and 6. Where the build differs from the plan below, the build wins:

- **Calls are their own table, not `study_rooms`.** A room is one timed session and doesn't exist in project groups; a call is open-ended and works in every group. `group_calls` (one live call per group), `call_people`, `call_consents`, `call_segments`, `call_recaps`. Focus Together still uses rooms: while you're in Study Together in the same group your mic mutes, and it opens on the break.
- **Files:**

| Part | Where |
|---|---|
| Database (tables, RLS, functions, Realtime topic `sbcall:<group>`, cleanup job) | `supabase-calls.sql`, self-test `supabase-calls-selftest.sql` (129 checks) |
| Account deletion | `supabase-lean.sql` (`studyboard_delete_user_data`): a person's lines, consents and seats go; calls and recaps keep no id or name |
| Worker (SFU sessions, push/pull/renegotiate/close checked per person, peers, transcription, recap, Catch Me Up) | `cloudflare/ai-pro/src/calls.js`, routes `/v1/call/*`, tests `tests/calls-worker.test.js` |
| App (call card on the group page, docked bar on other tabs, consent, captions, recap sheet, Accept / Not Mine) | `src/js/98-calls.js`, `src/css/98-calls.css`, tests `tests/calls.test.js` and `tests/calls.e2e.js` |
| Phones (native audio, Lock Screen and notification controls, notes from the native mic) | `ios-wrapper/native/Call/`, `android-wrapper/.../call/`, `StudyboardNative.call` in `native-bridge.js` (section 14), tests `tests/native-call.test.js` |

- **Audio:** each person has one Cloudflare Realtime SFU session, made by the Worker, and publishes one track named `mic-<user id>`. Everyone else in the call pulls it. The Worker lets a person change only their own session, and pull only the mic of someone in the same call right now, checked against the database. Members can't read anyone's session id; the Worker lists the peers.
- **Notes:** each app sends only its own student's voice, after Include Me, in parts cut at pauses (12 to 30 seconds). Audio is never stored. Each line is saved under the speaker's name and is the source of the captions.
- **Recap:** Claude Haiku writes it; the Worker drops any task without words from the transcript behind it, any assignee who isn't a member and any due date outside the next year. "Add Tasks" puts them in the group's "From Calls" list with the quote in the task's notes, and each assignee answers Accept or Not Mine (Not Mine unassigns it).
- **Tasks Heard (project groups):** while a project call has notes on, the card shows the tasks heard so far, made again about once a minute by one person's app (whoever turned on notes, else the first person in the call; the Worker gives back the last list when nothing new was said or it's under 45 seconds old: `/v1/call/recap?live=1`). Someone asked by name who agrees is the assignee; work the group agreed on with nobody named is listed too, with **Choose who…** so anyone in the call picks the person, or adds it open for anyone to take. **Add to Project** puts it in the project's own list (its first, or the one picked when it has several; one named after the project when it has none), not "From Calls". **Not a Task** sets it aside. Each item has a key from the words it came from, so when the list is made again `call_recap_save` keeps what was added and what was set aside (`call_task_link` and `call_task_dismiss` take that key).
- **Quiz Together:** anyone in a call taps **Quiz** and picks a deck or quiz shared with the group (5, 10 or 20 questions). A card asks its front, with its back among up to 3 other cards' backs; a quiz gives its one-answer questions. Everyone answers on their own screen; the answer shows when everyone has answered (or someone taps Show Answer), with who picked what; anyone in the call moves it on. The results rank everyone, and **Review the N You Missed** puts each miss into your own review: due today in your copy of the deck, or as a card in a "Missed in <group> Quizzes" deck. Tables `call_quizzes`, `call_quiz_answers`, read only through `call_quiz_state` (a question's answer and who picked what stay hidden until it's shown).
- **Ask Your Calls** (the plan's Ask Our Calls; no embeddings: Claude reads the calls directly): a box over "Notes From Calls" takes a question ("What did we decide about citations?"). The Worker (`/v1/call/ask`) gives Claude Haiku the group's last 40 calls (recaps first, then the transcripts still kept), keeps only sources whose words are really in that call, and the answer shows them with the day, who said it and when; a source opens that call's notes. 10 questions a day per person (40 in Pro groups), counted in `call_asks`. It works with calls switched off, so past calls stay searchable.
- **Limits** (`sbc_limits`): free groups hold 8 people and get 2 calls with notes a month; Pro groups hold 25 and get 20 hours of notes a month.

- **Show a Board**: the call's Board button lists the group's shared whiteboards and concept maps (with their pictures). Picking one puts it up for everyone in the call (`group_calls.shared`, set by `call_share`, checked against the group's boards): each person sees "Connor is showing Cell Diagram" with Open, and Open adds their own live copy of the group's board (or map) the first time and opens it. The call bar stays on screen on the board with a button back to it. Anyone in the call can switch it or stop it. Nothing is streamed: it's the group's live board, so what people draw stays on it after the call.

**Not built yet:** push-to-talk, a per-person volume slider, muting someone for everyone, a push notification when a call starts (and joining from it), the agenda inside a call, calls between friends, reporting from inside a call, and the Contribution Report. The native plugins are not yet compiled and tested on devices (see the READMEs).

## 1. Why use this instead of Discord

Students already have Discord, and a voice channel alone won't move them. The call has to do things Discord can't, because Discord doesn't know about their schoolwork.

| On Discord | In a Studyboard call |
|---|---|
| The call ends and what was decided is lost | **Call Notes:** a recap with the summary, decisions, open questions and who's doing what |
| Someone says "I'll do the intro by Thursday" and forgets | **Tasks From the Call:** it becomes a group task assigned to them, due Thursday, and appears in their Today's Plan |
| Explaining a topic aloud helps nobody afterwards | **Study Call to Cards:** the call's notes go into the Capture This Class chain: notes, then draft cards, then Exam Prep for that exam's topics |
| Co-studying on voice drifts into chatting | **Focus Together:** a shared timer; mics mute during focus and open on breaks |
| A late arrival asks "what did I miss?" | **Catch Me Up:** a 3-line summary of the call so far |
| "What did we decide about the methods section?" means scrolling | **Ask Our Calls:** search every past call in the group by meaning |
| No agenda | **Call Agenda:** made from what's due before the Team Deadline, overdue group tasks and the next exam's topics |

The rest follows `POSITIONING.md`: the plan for tonight stays the core. Calls belong to **Extras** in copy, but the recap and tasks from the call land in the core (Today's Plan and group tasks). That is the link to the core pitch.

## 2. What Studyboard already has to build on

| Need | Already there |
|---|---|
| A session people join | `study_rooms` / `study_room_people` (one room per group, heartbeats, plan limits), `supabase-rooms.sql`, `98-rooms.js` |
| Signaling | Private Realtime channels per group (the live quiz uses `sbquiz:<group>`) |
| Friends calling each other | The "together" space in `FRIENDS-PLAN.md` §3.3 (`study_groups.kind = 'together'`) gives friends a group, so calls need no second permission model |
| Speech to text | Whisper large v3 turbo on Workers AI in `cloudflare/ai-pro` (`WHISPER_MODEL`, metered as `whisper`) |
| Summaries and extraction | Claude Haiku 5.5 through AI Gateway in the same worker, with per-student allowances |
| Search by meaning | bge-m3 embeddings in the same worker |
| Tasks with an assignee and due date | `group_tasks` with `add_group_task`, Review Before Done and the Contribution Report (Pro Groups) |
| Notes, then cards, then Exam Prep | `99-lecture-chain.js` (a "class" is a file in `lectures` with its text in `f.tr`) |
| Safety | `group_reports`, `group_blocks`, `group_bans`, `group_suspended`, `sbr_rate_ok`, the 13+ birthday check |
| Focus events | `fire("focus", {type: "start" / "pause" / "stop"})` in `01-focus.js` |
| One recorder per mic, cut into parts to transcribe | Record a Lecture in `99-pro.js` (one recorder, so iPhones don't click or drop out; parts cut for Whisper and live captions) |
| Something live on the Lock Screen while the app is closed | iPhone: `ios-wrapper/native/FocusActivity` (Live Activity in the Dynamic Island). Android: `focus/FocusNotification.kt` (ongoing notification, also on Wear OS). Both driven from the page through `StudyboardNative.focusActivity` in `native-bridge.js` |
| Push with buttons | iPhone: `native/Notifications/StudyboardNotifActions.swift`. Android: `notify/StudyboardMessagingService.kt` and `StudyboardNotifActionsPlugin.kt` |
| Blocking distractions during focus | FocusGuard: `ios-wrapper/native/FocusGuard` (Screen Time) and `android-wrapper/.../focus/FocusGuard.kt` |
| Apple's models on iPhone | `src/js/01-ai-apple.js` (`APPLE_TASKS`), `native/StudyboardOnDeviceAI.swift`, the Worker's `/v1/apple` (`APPLE-AI-TURN-ON.md`) |
| Mic permission | Already asked for by Record a Lecture: `NSMicrophoneUsageDescription` (iOS) and `RECORD_AUDIO` (Android) |

So the only genuinely new parts are **the audio transport** (plus one native call plugin per phone, built like the Focus plugins) and **consent for transcription**.

## 3. Audio transport

### Recommendation: Cloudflare Realtime SFU

- **Fit:** the backend already runs on Cloudflare Workers. The SFU's app secret stays in a Worker, and Cloudflare's TURN is included, so calls work behind school and dorm firewalls.
- **Price:** $0.05 per GB of egress, with the first 1,000 GB a month free (shared with TURN). Audio published into Cloudflare is free.
  - Opus voice at about 32 kbps is about 14 MB per listener per hour for each other speaker.
  - A 4-person, 1-hour call is about 3 streams × 14 MB × 4 people ≈ **170 MB**.
  - So the free tier covers about **5,800 four-person call-hours a month**. After that it costs about **1 cent per four-person hour**.
  - Check the live pricing page before launch.
- **Audio only at first.** Screen share and video can come later on the same SFU, but video costs about 20 to 50 times more.

### Considered and set aside

| Option | Why not (for now) |
|---|---|
| Peer-to-peer mesh (no server) | Free, but uploads grow with each person and it breaks above 4 to 5 people on phones. It still needs TURN, and moderation is harder because nobody in the middle can remove someone |
| LiveKit Cloud, Daily, Agora | Good products, but a new vendor, new keys and per-minute pricing that costs more at this scale |
| A Discord bot that brings notes into Studyboard | Students already on Discord could use it, but it trains them to stay on Discord. Recording through a bot also needs everyone's consent on a platform we don't control. Revisit as "Bring Your Discord Call" once native calls exist |

### How a call starts

```
 App (web / Electron / iOS / Android)
   | 1. POST /call/join {group}  (Supabase JWT)
   v
 Worker  call-gateway (in cloudflare/ai-pro or its own)
   | checks: member (sbg_is_member), not banned, not suspended, plan limits (room_ping rules)
   | creates a Realtime SFU session with the app secret, returns its id
   v
 App publishes its mic track, then announces {user, trackName} on the private Realtime channel sbcall:<group>
 Others pull that track through their own session. Leaving, or a missed heartbeat, removes it.
```

- A call is a `study_rooms` row with `voice = true`. The room's existing "one room per group" rule, limits, heartbeats and people list all still apply.
- **Controls:** mute, push-to-talk (desktop: a hotkey; phone: hold), speaking rings around faces, per-person volume, and noise suppression (the browser's own `noiseSuppression` and `echoCancellation`).
- **Host tools:** the group owner (and whoever started the call) can mute someone for everyone or remove them. Removal ends their SFU session on the server, not only in the app.

### Phones: a native call plugin, built like the Focus plugins

A call has to keep going when the screen locks or the student switches to Canvas or their notes. The web view's own WebRTC stops when the app goes to the background, so on phones **the audio runs natively** and the page only drives it. This is the same split the apps already use for the Focus timer: the page calls `StudyboardNative.focusActivity.show/end/take/onAction`, and Swift or Kotlin does the part that has to outlive the page.

| | iPhone (`ios-wrapper/native/Call/`) | Android (`android-wrapper/.../call/`) |
|---|---|---|
| Audio | The WebRTC SDK (Swift Package) joins the Cloudflare Realtime session the Worker made. `AVAudioSession` `.playAndRecord`, mode `.voiceChat` (echo cancellation, Bluetooth and AirPods) | The WebRTC SDK (Maven) joins the same session. `AudioManager` `MODE_IN_COMMUNICATION` |
| Keeps going in the background | `UIBackgroundModes` `audio` | A foreground service of type `microphone` |
| What the student sees | A **call Live Activity** next to the Focus one (Dynamic Island: group name, who's talking, Mute and Leave) | An ongoing **`CallStyle` notification** like `FocusNotification.kt` (Mute and Leave; also on a Wear OS watch) |
| Joining from a push | "Sam started a call in Bio 201" with **Join**, through `StudyboardNotifActions.swift` | The same through `StudyboardMessagingService.kt` |
| Page API | `StudyboardNative.call.join({session, tracks}) / mute / leave / onEvent` in `native-bridge.js`; the call bar in `98-calls.js` reads it and falls back to the browser's WebRTC on the web and in Electron | the same |
| Notes | The plugin also hands the page (or the Worker directly) the student's own mic in parts, like Record a Lecture does | the same |

- **CallKit and Android's `ConnectionService`:** not at first. They make a call look like a phone call (the system call screen, a ring), which is too much for a study group and has rules in some countries. The Live Activity and the `CallStyle` notification give the Lock Screen controls without it.
- **Electron and the web:** the browser's WebRTC, with no native part.

**Phase 0 is a one- to two-week spike** of these two plugins on real phones: the screen locked for 30 minutes, switching apps, AirPods and Bluetooth, a phone call coming in during a study call, and audio on a school network that blocks UDP (TURN over TLS on 443).

## 4. Call Notes: transcription with consent

### Each person transcribes only their own voice

Every person sends their own mic to the SFU, so each device also has a clean recording of **one** speaker. Each app transcribes its own mic, not the mixed call.

- **Who said what is exact.** There's no speaker diarization to guess, so names are always right.
- **Consent is per person, built in.** If Sam doesn't agree, Sam's audio is never transcribed: no device has it except as a live stream. The notes say *"Sam was in the call but isn't in the notes."*
- **It's cheap.** Voice activity detection drops silence. In a 4-person, 1-hour call people mostly take turns, so it's about 60 to 90 speaker-minutes at $0.000513 a minute: **about 3 to 5 cents of Whisper per call-hour**.

```
 Each consenting app:
   MediaRecorder on its own mic -> 20–30 s chunks, cut at pauses (VAD) -> POST /call/transcribe (JWT, room id, start ms)
 Worker: checks the person is in the room AND consented -> Whisper -> writes call_segments(room, user, start_ms, end_ms, text)
         The audio chunk is dropped as soon as it's transcribed. Audio is never stored.
 Live captions (optional): segments arrive over sbcall:<group> as they're written (about 5–15 s behind)
```

- **Reuse Record a Lecture's recorder** (`99-pro.js`): one recorder per mic, cut into parts. A second recorder on the same mic is what caused clicks and dropouts on iPhones. On phones, the native call plugin owns the mic, so it hands out the parts, not the page.
- **Later, on iPhone: transcribe on the phone.** Apple's on-device speech transcriber (the Speech framework's `SpeechAnalyzer`) could turn the student's own voice into text on the phone, so on an iPhone their audio never leaves the device, even for notes. Compare it with Whisper on real calls first, as `APPLE-AI-TURN-ON.md` step 6 does for Apple's models.

### Consent rules (minors, and all-party-consent states)

Studyboard is 13+. Some US states (California, Florida, Illinois, Washington, Pennsylvania and others) need **everyone's** agreement to record a conversation. So:

1. **Notes are off by default** in every call. Anyone can ask to turn them on.
2. Turning them on asks **each person in the call**: *"Take notes on this call? Your voice is turned into text for the group's notes. Audio isn't saved."* The options are **Include Me** and **Not Me**. Nobody's voice is transcribed until they answer.
3. Anyone joining later is asked when they join.
4. A **Notes On** badge shows the whole time, and everyone sees who is included.
5. Anyone can switch to Not Me at any time. That stops their transcription from that moment, and they can delete their own lines afterwards.
6. Groups can't make notes always-on. It's asked every call, to keep it a real choice.

### Keeping and deleting

| What | Kept | Who sees it |
|---|---|---|
| Audio | **Never stored.** Dropped after transcribing | Nobody |
| Transcript lines (`call_segments`) | 30 days, then deleted (the recap stays) | Group members (RLS `sbg_is_member`) |
| Recap (`call_recaps`) | Until the group or the recap is deleted | Group members |
| Your own lines | Delete any time, removing them from the transcript and redoing the recap | You |

- Reports: a report of a call can attach a transcript excerpt (the `excerpt` field, 500 characters) if notes were on. Without notes, it's a member report like today.
- Account deletion removes your lines through `on delete cascade` from `auth.users`.

## 5. The recap: what comes out of a call

When the call ends (or someone taps **Make Notes Now**), the worker sends Haiku the transcript plus the group's context:

- members (display names mapped to ids), today's date and time zone
- open group tasks (so it updates or skips them instead of duplicating)
- the Team Deadline and project due date, or the course's next exam and its topics

Haiku returns one JSON recap:

```json
{
  "summary": "3–6 sentences",
  "decisions": ["Use APA, not MLA", "..."],
  "openQuestions": ["Does the lab report need an abstract? (ask Dr. Patel)"],
  "actionItems": [
    {"title": "Draft the intro slides", "assignee": "<user id or null>", "due": "2026-12-18 or null",
     "evidence": "Sam: \"I'll do the intro slides by Thursday\"", "atMs": 1834000,
     "matchesTask": "<existing group_task id or null>", "confidence": 0.9}
  ],
  "studyNotes": "markdown, only for a study call: what was explained, worked examples, mistakes people made",
  "topics": ["Krebs cycle", "..."]
}
```

**Which model:** the recap is one job on the Worker, so it's the same for everyone in the group whatever phone they have. It runs on Claude. Catch Me Up (a short summary for one person) can go through `01-ai-apple.js` like `summary` already does, so on an iPhone it can answer from Apple's model.

### Rules for the action items (so they can be trusted)

- **Only commitments.** "I'll…", "Can you…?" followed by a yes, or "Let's have X do Y" when X agrees. Ideas and maybes go in Open Questions instead.
- **Evidence is required.** Every item quotes the words it came from and links to that moment in the transcript. An item without a quote is dropped.
- **Dates are resolved** against the call's date ("by Thursday" means the next Thursday). If the date is unclear, there's no due date rather than a guessed one.
- **Matched, not duplicated.** If an open group task already covers it, the item proposes an update (a new assignee or date) instead of a new task.
- **Nothing is created on its own.** This follows the app's existing pattern (the Check and Add sheet, draft cards):
  - The recap shows **Add 4 Tasks**, and whoever taps it can edit, untick or reassign before saving through `add_group_task`.
  - Each assignee gets a card: *"From Tuesday's call: Draft the intro slides, due Thu. **Accept** / **Not Mine**."* Accepting puts it in their Today's Plan, where Autopilot handles it like any task. Not Mine leaves it unassigned and tells the group.
- **Contribution Report:** add "tasks taken on in calls" and "tasks finished". **Never speaking time.** Talk time punishes quiet students and invites misuse as grading.

### Where it goes

- **Group chat:** a recap card posted in `group_messages` (summary, decisions, the tasks and a link to the full notes). Members who missed the call get a push: *"Notes from today's call: 3 tasks, 1 for you."*
- **Study calls** (study groups, or a call started from a course or an exam): `studyNotes` becomes a class in `lectures`, dated the call's date, with the transcript as `f.tr`, then goes through `99-lecture-chain.js` as it is. It becomes study notes, then draft cards in the course deck, then Exam Prep's topics. One call can feed the next exam with nothing extra built.
- **Open questions** become a checklist on the recap, and one tap sends any of them to the group's chat or to the student's own Office Hours note.

## 6. During the call

| Feature | What it does | Built from |
|---|---|---|
| **Focus Together** | The host starts a shared timer (25/5 or the group's own). During focus everyone is muted and a talk button asks to speak; on break, mics open. Each phone shows the shared timer in the Focus Live Activity or notification, and FocusGuard blocks distracting apps for anyone who has it on. Focus time earns Studyboard Credits as usual | `01-focus.js` events, the room's timer, `StudyboardNative.focusActivity`, FocusGuard, Credits rules |
| **Join from anywhere** | "Sam started a call in Bio 201" with **Join** on the push, and a "call going on" line on the Today widget | Native push actions, the home widgets |
| **Call Agenda** | Before the call: "3 tasks due before the Team Deadline, 2 overdue, exam on Friday covers 4 topics." Tick items off during the call | `group_tasks`, Team Deadline, `SBPREP` |
| **Catch Me Up** | Someone who joins late (with notes on) gets a 3-line summary of the call so far | Haiku over the segments so far |
| **Quiz in the Call** | Start the existing live quiz without leaving the call | `sbquiz:<group>` |
| **Board in the Call** | Open the group's whiteboard next to the call | `group_boards` |
| **Bookmark This** | A tap (or a hotkey) marks a moment, and the recap makes sure that part is covered | `call_segments.atMs` |
| **Live Captions** | Optional. Helps students who are deaf or hard of hearing, in a loud room, or not native speakers | the transcription stream |

## 7. After the call: memory across calls

- **Ask Our Calls:** "What did we decide about the methods section?" searches recaps and segments with bge-m3, and answers with links to the moments. Only within one group.
- **Group timeline:** past calls with their recaps, next to the group's tasks and messages.
- **Before an exam:** Exam Prep lists the study calls that covered each topic, next to the classes.

## 8. Plans and cost

| | Free | Pro Group (the owner's Pro covers the group) |
|---|---|---|
| Voice calls | Yes, up to 8 people, 3 hours per call | Up to 25 people, no length limit |
| Focus Together, Agenda, Quiz and Board in the call | Yes | Yes |
| Call Notes, Tasks From the Call, Catch Me Up | **First 2 calls a month free** (to show it off) | Up to 20 hours of notes per group per month |
| Study Call to Cards | With your own AI key, like Capture This Class | Yes |
| Ask Our Calls | No | Yes |

Rough cost per four-person call-hour with notes on: audio about 1 cent (free under the 1,000 GB), Whisper 3 to 5 cents, plus one Haiku recap. All of it goes through the existing worker meter (`meter.used`, the `whisper` allowance), so the existing allowances and usage summary cover it.

Calls don't need Studyboard AI. Students with their own key get Call Notes from their key, the same way Capture This Class works. Whisper still runs on the worker, because a student's own key usually can't transcribe.

## 9. Safety (App Store 1.2 and 13+ users)

Voice can't be run through a word filter, so the safety comes from **who can be in a call**:

- **No public calls and no strangers.** Calls exist only in groups you joined with an invite, and in the friends "together" space (mutual friends only). There's no browsing or matchmaking.
- **Blocks hold.** If two people in a call have blocked each other, the later one is told the call has someone they blocked and can still join muted. They're never put in a call together without being told.
- **Reports from inside the call:** Report on a person's face opens the existing report sheet (`target_kind = 'member'`, plus a transcript excerpt if notes were on). A new `target_kind = 'call'` covers the call as a whole.
- **Hosts can remove and ban** with the existing `group_bans`. Removal is enforced by the server (the SFU session ends).
- **Suspensions** (`group_suspended`) block joining and starting calls.
- **Rate limits** (`sbr_rate_ok`) on starting calls, joining and transcription requests.
- **App Store age rating:** answer "yes" to messaging and chat with others. Update the Privacy Nutrition Label and the Play Data Safety form for **Audio data**: used for app functionality, not stored, not linked to tracking.
- **Permissions and native settings:**
  - The mic permission already exists, but its iPhone wording has to change. `NSMicrophoneUsageDescription` in `ios-wrapper/Info.plist.additions.plist` says the mic is used "only while you record a lecture". Apple reviews these strings, so it becomes: *"Studyboard uses the microphone while you record a lecture or talk in a group call."*
  - iPhone: add `audio` to `UIBackgroundModes` (next to `remote-notification`). Explain it in the review notes with a demo group that has a call.
  - Android: add `FOREGROUND_SERVICE` and `FOREGROUND_SERVICE_MICROPHONE` to `AndroidManifest.additions.xml` (`RECORD_AUDIO` is already there). Declare the microphone foreground service in Play Console with a short video of a call.
  - Privacy manifest (`build-resources/ios/PrivacyInfo.xcprivacy`): add the WebRTC SDK's own entries if it has any.
- **Terms and Privacy:** a section on calls and notes (what's kept, for how long, and that each person agrees for themselves).

## 10. Data and API (a new `supabase-calls.sql`)

*This was the first sketch. As built, calls have their own `group_calls` table; see section 0 and `supabase-calls.sql`.*

```sql
alter table public.study_rooms add column if not exists voice boolean not null default false;
alter table public.study_rooms add column if not exists notes_on boolean not null default false;

create table public.call_consents (
  room_id uuid not null references public.study_rooms(id) on delete cascade,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  included boolean not null,               -- Include Me / Not Me; the newest answer wins
  at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create table public.call_segments (
  id bigint generated always as identity primary key,
  room_id uuid not null,                   -- rooms are reused; segments carry call_id instead
  call_id uuid not null,                   -- one per call (a room's started_at)
  group_id uuid not null references public.study_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  start_ms int not null, end_ms int not null,
  text text not null check (char_length(text) <= 4000),
  created_at timestamptz not null default now()
);

create table public.call_recaps (
  call_id uuid primary key,
  group_id uuid not null references public.study_groups(id) on delete cascade,
  started_at timestamptz not null, ended_at timestamptz,
  people jsonb not null,                   -- who was in it, and who was included in the notes
  recap jsonb not null check (octet_length(recap::text) < 200000),
  made_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
```

- **RLS:** members read (`sbg_is_member`). Nobody writes directly, like rooms. Segments are written only by the worker (service role) after it checks consent. A person can delete only their own segments, through `call_delete_my_lines(call_id)`, which also marks the recap for remaking.
- **Functions:** `call_start(group)`, `call_set_notes(room, on)`, `call_consent(room, included)`, `call_people(room)`, `call_recap_save(...)` (worker only), `call_accept_task(recap, item)` (calls `add_group_task` with the evidence in `notes`).
- **Cleanup:** a daily job deletes `call_segments` older than 30 days (the same way the reminder queue is cleaned).
- **Self-test:** `supabase-calls-selftest.sql` in the style of `supabase-friends-selftest.sql`: non-members can't read, nobody can write segments without consent, removing someone ends their access, and a block is honoured.

**Worker routes** (in `cloudflare/ai-pro`): `/call/join`, `/call/leave`, `/call/kick`, `/call/transcribe`, `/call/recap`, `/call/catchup`, `/call/ask`. Each checks the JWT, membership and plan, like the existing routes.

**App:** `src/js/98-calls.js` and `src/css/98-calls.css`, with the call bar docked at the bottom of every tab (so you can keep using your planner during the call), and the recap sheet. Pure parts (dates in "by Thursday", matching items to tasks, consent state) go between `CALLS-START` and `CALLS-END` for unit tests, like `LECCHAIN`.

## 11. Order of work

| Phase | What | Done when |
|---|---|---|
| **0. Spike (1–2 weeks)** | The `/call/join` Worker route, and the native call plugins on iPhone and Android joining the same Cloudflare Realtime session as web and Electron. TURN behind a strict network | Two phones stay in a call with the screen locked for 30 minutes, with AirPods, through an incoming phone call, and on a network that blocks UDP |
| **1. Voice in groups** | The call bar, mute, push-to-talk, host mute and remove, reports, limits. The call Live Activity and the Android call notification. Join from a push. Friends' "together" calls once FRIENDS-PLAN step 3 exists | E2E test with two browsers (like `friends.e2e.js`); self-test passes; tested on TestFlight and a Play internal test |
| **2. Focus Together and Agenda** | The shared timer with auto-mute, the agenda, quiz and board in the call | The thing study groups ask for first, and with no AI cost |
| **3. Call Notes** | Consent, per-person transcription, live captions, the recap posted to chat | Consent tests: nobody's voice is transcribed before they say yes, or after Not Me |
| **4. Tasks From the Call** | Action items, the Add Tasks sheet, assignee Accept / Not Mine, Today's Plan, Contribution Report | Evaluated on 30 scripted test calls: no item without a quote; false tasks under 10% |
| **5. Study Call to Cards** | The study notes go through the lecture chain into cards and Exam Prep | A study call shows up in Exam Prep's topics |
| **6. Memory** | Catch Me Up, Ask Our Calls, the group timeline | |

**What to measure:** calls per active group per week, the share of calls with notes on, recap tasks accepted vs. Not Mine (the main measure of trust in the extraction), tasks from calls completed on time, and whether groups with calls keep using Studyboard longer.

## 12. Open questions for the owner

1. **Which platform first:** release calls on every platform at once (the phones need an app update with the call plugin), or on web and desktop first while the phone builds go through review?
2. **Free notes:** 2 free calls with notes a month, or keep Call Notes Pro-only from the start?
3. **Under 18:** should calls between under-18s and adults be limited to groups (no friend calls), or treat everyone 13+ the same as groups do today?
4. **Video and screen share:** wanted soon (project groups presenting slides), or audio only for the first release?
