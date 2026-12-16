# Group Voice Calls, Call Notes and Tasks From Calls (plan, not built)

Groups and friends can talk while they study, the way they would on Discord. What Discord can't do is the point: the call knows the group's course, deadlines, tasks and exams, so what's said turns into notes, tasks in each person's planner, and flashcards for the next exam.

**Nothing here is built.** This plan reuses what is already there: study rooms, group tasks, the Capture This Class chain, the AI worker (Whisper and Haiku), and group safety tools.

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

So the only genuinely new parts are **the audio transport** and **consent for transcription**.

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

### The hard part: phones in the background (do this first)

The iPhone and Android apps are web views. A call has to keep going when the screen locks or the student switches to their notes app.

- **iOS:** WKWebView has WebRTC, but its audio stops when the app goes to the background. It needs a native audio session with the `audio` background mode, and probably CallKit so a call looks like a call. That means a small Swift plugin like the ones in `ios-wrapper`.
- **Android:** a foreground service of type `microphone` with a persistent notification.
- **Electron and the web:** no problem.

**Phase 0 is a spike on two real phones** before anything else is built. If background audio can't be made reliable, phones get "calls stop when you leave the app" at launch and desktop gets the full feature.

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
| **Focus Together** | The host starts a shared timer (25/5 or the group's own). During focus everyone is muted and a talk button asks to speak; on break, mics open. Focus time earns Studyboard Credits as usual | `01-focus.js` events, the room's timer, Credits rules |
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
- **App Store age rating:** answer "yes" to messaging and chat with others. Update the Privacy Nutrition Label and the Play Data Safety form for **Audio data**: used for app functionality, not stored, not linked to tracking. Add `NSMicrophoneUsageDescription` and the Android `RECORD_AUDIO` permission, asked only on first joining a call.
- **Terms and Privacy:** a section on calls and notes (what's kept, for how long, and that each person agrees for themselves).

## 10. Data and API (a new `supabase-calls.sql`)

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

**App:** `src/js/83-calls.js` and `src/css/83-calls.css`, with the call bar docked at the bottom of every tab (so you can keep using your planner during the call), and the recap sheet. Pure parts (dates in "by Thursday", matching items to tasks, consent state) go between `CALLS-START` and `CALLS-END` for unit tests, like `LECCHAIN`.

## 11. Order of work

| Phase | What | Done when |
|---|---|---|
| **0. Spike (1–2 weeks)** | Cloudflare Realtime audio between web, Electron, an iPhone and an Android phone. Background audio on both phones. TURN behind a strict network | Two phones stay in a call with the screen locked for 30 minutes |
| **1. Voice in groups** | `/call/join`, the call bar, mute, push-to-talk, host mute and remove, reports, limits. Friends' "together" calls once FRIENDS-PLAN step 3 exists | E2E test with two browsers (like `friends.e2e.js`); self-test passes |
| **2. Focus Together and Agenda** | The shared timer with auto-mute, the agenda, quiz and board in the call | The thing study groups ask for first, and with no AI cost |
| **3. Call Notes** | Consent, per-person transcription, live captions, the recap posted to chat | Consent tests: nobody's voice is transcribed before they say yes, or after Not Me |
| **4. Tasks From the Call** | Action items, the Add Tasks sheet, assignee Accept / Not Mine, Today's Plan, Contribution Report | Evaluated on 30 scripted test calls: no item without a quote; false tasks under 10% |
| **5. Study Call to Cards** | The study notes go through the lecture chain into cards and Exam Prep | A study call shows up in Exam Prep's topics |
| **6. Memory** | Catch Me Up, Ask Our Calls, the group timeline | |

**What to measure:** calls per active group per week, the share of calls with notes on, recap tasks accepted vs. Not Mine (the main measure of trust in the extraction), tasks from calls completed on time, and whether groups with calls keep using Studyboard longer.

## 12. Open questions for the owner

1. **Phones at launch:** ship desktop and web first if the Phase 0 background-audio spike is shaky, or wait for all platforms?
2. **Free notes:** 2 free calls with notes a month, or keep Call Notes Pro-only from the start?
3. **Under 18:** should calls between under-18s and adults be limited to groups (no friend calls), or treat everyone 13+ the same as groups do today?
4. **Video and screen share:** wanted soon (project groups presenting slides), or audio only for the first release?
