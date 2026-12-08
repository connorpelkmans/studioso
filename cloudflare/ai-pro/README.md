# Studyboard AI (paid Pro), Cloudflare Worker

Students on a **paid** Pro plan get AI with nothing to set up. Every AI feature runs on **Claude Haiku 5.5**:

- **Claude:** reached through **Cloudflare AI Gateway with Unified Billing**. Cloudflare's own provider keys make the calls and Cloudflare bills your Cloudflare credits, so no Anthropic account or key of yours is involved.
- **YouTube links:** OFF (`YOUTUBE_OFF` is `"1"`), and the app no longer asks for them. Google's Gemini API terms (effective March 23, 2026) say it can't be used in an app "directed towards or is likely to be accessed by individuals under the age of 18", and that rule isn't limited to free use. Students paste the video's transcript instead, and Claude makes the notes and cards from it. When it was on, Gemini watched the video and wrote its transcript, then Haiku made the notes and cards.
- **Lecture audio:** Whisper on Workers AI.
- **Search by meaning:** bge-m3 on Workers AI.

**It's off until you turn it on** (below). Until the Worker is deployed with its gateway secrets, the app carries on as before: students use their own key.

## Paying for it: Unified Billing or your company key

- **Unified Billing (the default):** Cloudflare's own provider keys make the calls, and Cloudflare bills your prepaid credits at the providers' prices plus a **5% fee on each credit purchase**. Good for launch: there's no Anthropic account to set up, and you don't start on Anthropic's low new-account rate limits.
- **Your company Anthropic key (no 5%):** in the gateway, open Provider Keys and add your Anthropic key under the name **`default`**. The gateway then uses it for every Claude request, and Anthropic bills you directly. Nothing in the Worker changes. Also set a monthly spend limit in the Anthropic Console. The usage reports, and so the students' allowances and your usage summary, stay exactly the same.
- **YouTube links** (Gemini) stay on Unified Billing unless you also add a Google AI Studio key as `default`.
- **Transcription and search by meaning** run on Workers AI and are billed as normal Workers usage. There's no 5% on them either way.

## Checking usage: your summary

Set the `OWNER_TOKEN` secret (at least 24 random characters): `npx wrangler secret put OWNER_TOKEN`. Then:

```
curl -H "Authorization: Bearer <OWNER_TOKEN>" "https://studyboard-pro-ai.<your-subdomain>.workers.dev/v1/owner/usage?days=30"
```

It returns daily totals and a total for the period. Nothing a student sent is stored. The totals cover:
- jobs and cost, overall and by job (`grade`, `chat`, `plan` and so on)
- for each kind (`claude`, `youtube`, `whisper`, `embed`): input tokens, cache writes, cache reads, output tokens (thinking included), web searches, and minutes of audio

How it should compare with your bills:

| Part | Counted from | Compared with the bill |
|---|---|---|
| Claude | Anthropic's usage report for each job | Matches your Anthropic Console (or Cloudflare's gateway analytics) to within cents: each job is rounded up to the next millionth of a dollar |
| YouTube (Gemini) | Gemini's usage report and the prices in this file | Close. Videos over about 75 minutes are priced as if Google charged double above 200K tokens, so they can read high. The 5% isn't included. |
| Transcription | the audio length Whisper reports, at $0.00052 a minute | About 1% high (Cloudflare charges $0.000513) |
| Search by meaning | the text's size in bytes (Workers AI reports no usage) | Reads high; only about a cent per student a month |

**One student:** add `&user=<their account id>` (or use `?user=` on its own) to see their last 7 days: dollars used against the 7-day limit, today's against the daily one, and their YouTube videos. It shows counts only, never what they asked.

`unreported` counts jobs that came back without a usage report. Those students were charged the job's worst case. A job whose Worker stops partway through (rare) is missing from the summary, so the summary can read slightly below the bill. The prices live in `src/js/01-ai-policy.js` and `src/pro.js`: if a provider changes its prices, update them there.

## Who gets it

Only a Pro plan someone pays for: monthly, quarterly, yearly or lifetime. The Worker reads the student's own row in `studyboard_entitlements` with their sign-in. Row-level security means it can only read their row, and students can't write it.

| Plan | Studyboard AI |
|---|---|
| Paid Pro or lifetime | Yes |
| The two free weeks of Pro | A small daily taste when `TRIAL_AI` is `"1"` (see "The free weeks' taste"); otherwise no |
| Pro from a server grant or a promo code | No |
| Free, lapsed, guest, or an unconfirmed email | No |

### The free weeks' taste

With `TRIAL_AI` set to `"1"`, accounts on their two free weeks (`source` `welcome`, `trial_until` still ahead) get a little Studyboard AI each day: the same Claude Haiku 5.5 through your AI Gateway as Pro (no Workers AI, so the same no-5% path when your Anthropic key is the gateway's `default`). Text jobs only: transcription, YouTube links and search by meaning stay Pro. Nothing runs in the background: automatic AI jobs from free-weeks accounts are refused (the app plans by itself until Pro).

| Setting | Default | What it is |
|---|---|---|
| `TRIAL_EARLY_USD` | $0.012 | Each of days 1 to 3 (about 15 jobs a day: first impressions) |
| `TRIAL_MID_USD` | $0.004 | Each of days 4 to 12 (about 5 jobs a day) |
| `TRIAL_LATE_USD` | $0.008 | Each of the last 2 days (about 10 jobs a day: when they decide) |
| `TRIAL_TOTAL_USD` | $0.09 | The most one student (and one device) can use over the free weeks; the schedule adds up to $0.088 |
| `TRIAL_MONTH_USD` | $20 | All free-weeks students together, per calendar month (UTC). Paid Pro never counts toward it or stops at it |
| `TRIAL_POOL_USD` | none | Optionally, all free-weeks students together per day |

**New accounts to get more.** The free weeks themselves can't be repeated with the same email (Gmail dots and +tags count as one address, even after the account is deleted), throwaway email domains are blocked, and the email must be confirmed (`supabase-plans.sql`). On top of that, the taste is kept **per device** as well as per account: the app sends its install id (`X-Studyboard-Device`, the one Your Devices uses), the Worker keeps only a hash of it, and a second account made on the same phone or laptop shares that device's day and its $0.09 (a device whose accounts keep starting new free weeks gets at most $0.09 a calendar month). A request without the id (an older app) gets no free-weeks AI. Someone who clears the browser or uses another device and another new email gets another taste: at most 9 cents each time, inside the monthly ceiling.

**How the total is enforced.** Each free-weeks account has a lifetime total (`totalMicro`, never reset): what the schedule adds up to (8.8 cents) or `TRIAL_TOTAL_USD`, whichever is less. It holds whatever UTC days or calendar months the free weeks cross. Before each job the Worker sets aside the job's worst case (input from an upper bound or Anthropic's own count, the output cap with thinking included, any web searches) and refuses the job if that wouldn't fit the day, the account's total, the device's month or the shared monthly ceiling; afterwards the account is charged the real cost, but never more than what was set aside. Deleting the account closes its meter for good, and the free weeks can't be started again with the same email. What's left is a new confirmed email on a new device: another 9 cents at most, and the monthly ceiling caps all of those together.

**A real person, once a day (Cloudflare Turnstile).** With the Worker secret `TURNSTILE_SECRET` set, the first free-weeks AI job each UTC day needs a Turnstile token (header `X-Studyboard-Human`), checked with Cloudflare; without one the answer is `403 {"error":"human"}` and the app gets a token and sends the job again. The app gets it invisibly from `human.html` on studyboardapp.com (it only sends the token to Studyboard's own app and site), using the site key in `studyboard_config` `turnstile_sitekey`. Scripts making accounts can't use the free AI; real students don't see anything. Paid Pro is never asked. Set up, in this order:
1. Deploy the website (it has `human.html`).
2. Cloudflare dashboard → Turnstile → Add widget: name "Studyboard free weeks AI", hostname `studyboardapp.com`, mode **Invisible**. Copy the site key and the secret key.
3. The site key (public): `insert into studyboard_config (key, value) values ('turnstile_sitekey', '"<site key>"') on conflict (key) do update set value = excluded.value;`
4. The secret: `npx wrangler secret put TURNSTILE_SECRET` (in cloudflare/ai-pro), then deploy the Worker.
Without the secret the check is off; without the site key the app can't get tokens, so set the site key (step 3) before the secret (step 4).

**Alerts.** Set `ALERT_WEBHOOK_URL` (a secret: `npx wrangler secret put ALERT_WEBHOOK_URL`) to a Discord or Slack incoming webhook. At 50%, 80% and 100% of the month's `TRIAL_MONTH_USD` the Worker posts one message each (once a calendar month). The owner summary also shows `freeWeeksMonth`: the ceiling, how much of it is used and the percentage.

**Usage, by group, without content.** The owner summary (`/v1/owner/usage`) splits each day and the whole period into `groups`: `paid` and `trial`. For each: jobs, cost, jobs by task (cards, quiz, chat and so on, most-used first), `students` (distinct students who used the AI that day; summed over days it's student-days), `limitHits` (a student reached today's or the free weeks' limit) and `poolFull` (the shared ceiling was reached). Distinct students are counted with a one-way hash of the day and the student's id, kept apart from the totals and deleted after two days; only the counts stay. Nothing a student sent is stored, and no one's id or device id is in the totals.

**Usage by kind of device.** Each group also has `platforms`: its jobs, cost, students, limit hits and `costPct` (that kind's share of the group's cost), most costly first. The app says which kind it is with the `X-Studyboard-Platform` header (`aiPlatform` in `src/js/01-ai.js`); the Worker keeps only names on its list (`PLATFORMS` in `src/pro.js`) and counts anything else, or none (an older app), as `unknown`. It's a label for this summary only, never used for limits.

| Kind | What it is |
| --- | --- |
| `iphone-ai` | the iPhone app on iOS 27 or later with Apple Intelligence on: the iPhones that could use Apple's own models (on the phone, and Private Cloud Compute) |
| `iphone-ai26` | iOS 26 with Apple Intelligence on (Apple's on-device model only) |
| `iphone` | any other iPhone (an older iPhone, Apple Intelligence off, or not checked yet on its first launch) |
| `ipad-ai`, `ipad-ai26`, `ipad` | the same for an iPad |
| `android` | the Android app |
| `mac-app`, `win-app`, `linux-app` | the desktop app |
| `web-iphone`, `web-ipad`, `web-android`, `web-mac`, `web-windows`, `web-other` | a browser (the website, or the app installed from it) |

To see how much of the free weeks could move to Apple's models, read `total.groups.trial.platforms["iphone-ai"]`: its `costPct` is that share of the free weeks' cost, and `students` its student-days. A student on two kinds of device in a day counts in both rows (once in the group).

## Students under 18

Anthropic allows products used by minors when they add safeguards ([guidelines for organizations serving minors](https://support.claude.com/en/articles/9307344-responsible-use-of-anthropic-s-models-guidelines-for-organizations-serving-minors)). The Worker reads the student's age with their own sign-in (`my_age`, from the birthday asked at sign-up). When they're under 18, or no birthday is on record, `MINOR_SAFETY` in `src/pro.js` goes first in every request's instructions. It keeps content age-appropriate, refuses harmful instructions, and on any mention of self-harm, abuse or danger points the student to a trusted adult and a crisis line. Schoolwork is unchanged. Adults' requests are exactly as the app sends them. The app can't add or remove the rules (they're added here, outside the app's own instructions). Redeploy the Worker after changing them.

## Turn it on

Everything is built and in the app already. The app calls `https://ai.studyboardapp.com` (`AI_PRO` in `src/js/01-ai.js`), and until that address answers it carries on without Studyboard AI. Turning it on is all done in Cloudflare and needs no app release.

You need the Cloudflare account that already serves studyboardapp.com, on the **Workers Paid** plan ($5 a month), and Node.js 20 or newer.

1. **Create the AI Gateway.** Open AI, then AI Gateway, then Create (for example, name it `studyboard`). In its settings:
   - Turn on **Authenticated Gateway** and create a gateway token. Keep it for step 4.
   - Turn **logging off**.
   - Set a **spend limit**.
2. **Choose how Claude is paid for** (see "Paying for it" below):
   - **Unified Billing:** buy credits under AI Gateway, Unified Billing.
   - **Your company Anthropic key:** add it under the gateway's Provider Keys as `default`, and set a spend limit in the Anthropic Console.

   YouTube links (Gemini) use Unified Billing either way, so buy a small amount of credit if you want them. Without credit, YouTube links fail at no cost and students are offered "paste the transcript". Check that Google AI Studio is listed among Unified Billing's providers.
3. **Deploy** from this folder:
   ```
   cd cloudflare/ai-pro
   npm install
   npx wrangler login
   npx wrangler deploy
   ```
   The first deploy creates `ai.studyboardapp.com` and its certificate.
4. **Add the secrets.** The Worker turns on once the first three are set:
   ```
   npx wrangler secret put CF_ACCOUNT_ID     # your Cloudflare account id (Dashboard, any domain, right-hand side)
   npx wrangler secret put AI_GATEWAY_ID     # the gateway's name from step 1, e.g. studyboard
   npx wrangler secret put CF_AIG_TOKEN      # the gateway token from step 1
   npx wrangler secret put OWNER_TOKEN       # optional: 24+ random characters, for your usage summary
   ```
5. **Check it.** As a paid Pro student, open Settings, then AI Features. It should say "Studyboard AI is included with your Pro plan". Ask the companion a question, then compare your usage summary with Anthropic's console or the gateway's analytics.
6. **Update the legal pages.** Bump the Effective date on the Privacy Policy and Terms, in the app (`src/js/99-release.js`) and on the website (`website/privacy.html`, `website/terms.html`), and tell students in the app. Their text already describes Studyboard AI.

**To turn it off:** set `PRO_AI_OFF` to `"1"` in `wrangler.jsonc` and run `npx wrangler deploy`, or remove the `CF_AIG_TOKEN` secret. Students go back to their own keys at once.

## One set of rules, two places

The rules live in **`src/js/01-ai-policy.js`**, and nowhere else:
- the model
- the thinking level and output cap for each job
- prices
- each student's limits
- the job itself, from checking it to charging and settling

The Worker imports that file, and the app bundles the very same file. A student, or you, can also add their own Claude API key and choose **Studyboard AI Mode** (Settings, AI Features, Default Model). The app then runs the identical rules on the device with that key: the same model, thinking and limits. The only differences are that the key pays and the allowance is kept on that device. The browser test checks that the requests match.

| Jobs | Thinking |
|---|---|
| Grading answers, Teach It Back, Rubric Check, Ask About Course, syllabus import, flashcard, quiz and case sets, practice tests, Break It Down | High |
| Companion chat, Ask (including finding things and proposing changes), summaries, explanations, exam plans | Medium |
| The automatic plan | Medium |
| Session tuning, estimates, weekly review, reading an equation for the calculator | Low |
| Exam location check, quick add, announcement dates, companion lines, describing whiteboard pictures for search | None |

Automatic jobs (the ones the app runs in the background) use their own level from the table: the plan at medium, companion lines and yes/no checks with no thinking. `AUTO_EFFORT` can raise all of them to at least `"medium"` (or `"low"`/`"high"`) on Studyboard AI, for about $0.28 more per student a month; it's empty by default.

The app sends only the job's name, its text and files, and the answer shape it wants. Any model, thinking level, output cap, temperature or tool list it sends is ignored.

## Limits, per student

| | Default | Highest a setting can go |
|---|---|---|
| `WEEKLY_SOFT_USD`: past it, everyday jobs think less | $0.40 | the hard limit |
| `WEEKLY_HARD_USD`: AI stops until the oldest day's spending rolls off | $0.52 | $3 |
| `MONTHLY_CAP_USD`: a calendar month (UTC) never goes past it | $2.25 | $10 |
| `DAILY_USD` (off unless set: then at most the weekly limit) | none | $3 |
| `PER_MINUTE` requests | 20 | 60 |
| `YOUTUBE_MONTHLY` videos (the first 90 minutes of each, about $0.10 an hour) | 10 | 100 (`0` turns YouTube links off) |
| `MAX_INFLIGHT` jobs at once | 4 | 8 |

There's no limit shared across students. Your total is bounded by the gateway's spend limit (step 3), and by your credits if auto top-up is off.

How the limits hold:
- **Charged before it runs.** Each job's worst case is reserved first: every input token cache-written, and the whole output cap used. Afterwards the charge is corrected to the usage report.
  - **Plain text** is counted by its UTF-8 bytes, which is never below its token count.
  - **Files** are counted by Anthropic, or estimated generously when the count isn't available.
  - **Anything that might have been billed without a report keeps its full reservation:** a timeout, a dropped connection, a Worker that stopped.
- **One change at a time.** The allowance lives in a Durable Object per student, and each change happens on its own, so 50 simultaneous jobs can't overspend.
- **Prompt size:** prompts are capped at 90K tokens, under Haiku's 5× long-prompt rate. Web lookups (one search, one page) stay under that too.
- **What students can send:** text, images and PDFs. URLs, file ids, tools and custom cache settings are dropped or refused.
- **Token counts** are free but count toward the per-minute limit, so they can't be used to flood Anthropic.
- **No retries inside the SDK,** so nothing is billed twice.
- **Delete My Account** closes the id for good, so deleting can't reset an allowance.
- **Logs are off,** and nothing students send is stored.

## Cost per student

From a simulation of the app's real prompts:

| Student | The last 7 days, rolling (by UTC day) |
|---|---|
| Average | about $0.96 |
| Typical | about $0.65 |
| Heavy | about $2.30 |
| Uses every feature as much as the app allows | stopped at $2.25 |

A one-hour YouTube lecture costs about $0.10, and a one-hour recording transcribed by Whisper about $0.03. Add Cloudflare's 5% credit fee.

**What you really pay.** The limits and the usage summary count AI at the providers' prices. On top of that comes sales tax (about 10% in Washington), and Cloudflare's 5% fee on anything paid with Unified Billing credits. The limits assume Claude runs on Studyboard's own Anthropic key (the gateway's `default` provider key), so there's no 5% on it: a student at the $2.25 limit costs about $2.25 × 1.10 ≈ $2.48, and to compare the usage summary with your bills, multiply it by about 1.10. If you switch Claude back to Unified Billing, lower the limits to $2.15 / $1.70 / $0.85 to stay near $2.50 with the 5%. If the tax or fee changes, scale `MONTHLY_HARD_USD`, `MONTHLY_SOFT_USD` and `DAILY_USD` together.

## The free first deck: never costs anything

Students with no key and no Studyboard AI use the AI on their own device. Their **first** set of flashcards is made here instead, by Google's Gemma 4 26B on Workers AI (`POST /v1/first-deck`, src/first-deck.js), so their first experience is fast and good. It's paid for by Workers AI's free allowance of 10,000 Neurons a day (reset 00:00 UTC), and it can't go past it:

- Every Workers AI job this Worker runs (Pro Whisper and embeddings, and these decks) is counted per UTC day in the day's `DayTotals`, including jobs still running, which hold their worst case until they're recorded.
- A deck first holds the most it could possibly use (its notes counted as 2 tokens per character, plus its 3,000-token output cap), and only if everything spent and held today plus that stays under `FIRST_DECK_NEURONS` (7,000; it can't be set above 8,000). Otherwise it's refused, and the student's device makes the set. A typical deck uses about 60 to 120 Neurons, so roughly 60 to 100 free decks a day.
- One per device (a hashed device code), at most 3 per network a day, only from Studyboard's own pages and apps, and the server writes the prompt (the notes are only data), so it's no free AI anyone can use.
- `FIRST_DECK_OFF: "1"` turns it off.

The one thing it can't see is Workers AI you run outside this Worker (for example, trying models in the Cloudflare dashboard): that draws on the same free allowance. Studyboard doesn't do that anywhere else; if you ever do, lower `FIRST_DECK_NEURONS` to match. On the Workers Free plan, Workers AI past the free allowance is refused rather than billed anyway.

## App check: only the real app spends the free AI (App Attest, Play Integrity)

The free AI (the free weeks' taste, and the Starter AI) costs you money per job, so a modified app or a script shouldn't be able to
use it. In the App Store and Google Play apps, the Worker can confirm that a request comes from the genuine, unmodified app on a real
device: **Apple App Attest** on the iPhone and iPad, **Google Play Integrity** on Android. Code: `src/attest.js` (Worker),
`src/js/01-attest.js` (the app, `window.SBATTEST`), `ios-wrapper/native/StudyboardAttest.swift`,
`android-wrapper/app/src/main/java/com/studyboardapp/studyboard/attest/StudyboardAttestPlugin.kt`.

How it works: the app asks for a one-time challenge (`POST /v1/attest/challenge`, 5 minutes), has Apple or Google vouch for it, and
sends that to `POST /v1/attest/session`. The Worker checks it (Apple: the certificate chain up to Apple's App Attest root CA, the
challenge, your Team ID + bundle id, the key and its counter; Google: package name, signing certificate, `PLAY_RECOGNIZED`,
`MEETS_DEVICE_INTEGRITY`, the challenge, a fresh timestamp) and answers with a signed session for an hour, which the app sends as
`X-Studyboard-Attest` with each AI job. Apple and Google are asked at most about once an hour per student (at most 40 times a day).

**The honest gap: the website and the desktop app can't be checked.** There's no App Attest for a browser. For them the protections
stay what they are: Cloudflare Turnstile once a day, the per-device meter, the free weeks' lifetime total and the shared monthly
ceiling. A script can always say it's a browser and get exactly that, never more. If the numbers ever show abuse through the website,
the Starter AI could be made app-only later (a one-line policy change).

### The setting: `ATTEST_MODE` (off unless set)

| Value | What happens |
|---|---|
| `""` / `off` | Nothing is checked. The default. |
| `log` | Every check is made and counted, nothing is refused. Start here. |
| `enforce-starter` | A free job (Starter AI, free weeks) from the iPhone or Android app needs a valid session. The website is unaffected. **Paid Pro is never refused.** |
| `enforce-all` | The same for paid Pro too. Only if you ever need it. |

Under the enforce modes a request that says it's from the app (`X-Studyboard-Platform` iphone/ipad/android) without a valid session,
or with a forged, expired or other account's session, is refused for free jobs (403 `{"error":"attest","reason":...}`); the app then
gets a new session and sends the job once more, and if that fails shows a clear note (offline, a rooted phone, an unsupported device,
Apple or Google not answering). If `ATTEST_SECRET` isn't set, or a platform isn't set up (no `ATTEST_IOS_APP_ID`; no package or `GOOGLE_SERVICE_ACCOUNT`), the check never refuses that platform (reason `unconfigured`), so a missing setting can't lock students out.

What students see, case by case (all covered by `tests/ai-attest.test.js` and `tests/ai-attest-app.test.js`):

| Case | Paid Pro | Free AI under `enforce-starter` |
|---|---|---|
| First launch offline | works as before | "needs the internet": checked again as soon as the phone is online |
| App reinstalled, or restored to a new iPhone (the key is gone) | works | the app makes and registers a new key by itself |
| Two checks at once (counters out of order) | works | the retry passes; a key whose counter keeps failing is replaced |
| Google over quota or down, Apple's server down | works | refused with "try again in a few minutes"; students with a session from the last hour carry on. `log` is unaffected |
| Session runs out during use | works | the app renews 5 minutes before; a refused job is renewed and sent once more |
| Phone clock wrong | works | sessions are timed by the server and by the phone's own clock from when they came, so the wrong date doesn't matter |
| Rooted phone, emulator, Simulator, re-signed app | works | refused, with a note that Pro still works |
| App update | works | the app id doesn't change; on Android list both certificates in `ATTEST_ANDROID_CERT_SHA256` during a signing key change |
| Sign out, another account | works | sessions are bound to the account; each account has its own key |
| Website | works | unaffected (Turnstile and limits) |

### Set up, in this order

**Apple (iPhone and iPad)**
1. Your Team ID: developer.apple.com > Account > Membership details (10 characters, e.g. `ABCDE12345`). The bundle id is `com.studyboardapp.studyboard`.
2. Certificates, Identifiers & Profiles > Identifiers > the app's App ID > tick **App Attest** > Save. Regenerate the provisioning profiles (Xcode's automatic signing does this).
3. Xcode > App target > Signing & Capabilities > **+ Capability > App Attest** (adds `com.apple.developer.devicecheck.appattest-environment`; set it to `production`, as in `ios-wrapper/App.entitlements.template.plist`).
4. `npm run ios:stage` puts `native/StudyboardAttest.swift` into the App target and connects the plugin. Build, then archive a new version.

**Google (Android)**
1. Google Cloud console: create a project (or use the one Play Console links), and note its **project number** (Dashboard).
2. APIs & Services > Library > **Google Play Integrity API** > Enable.
3. Play Console > Test and release > App integrity > Play Integrity API: **Link** that Cloud project. On the same page, App signing: copy the **App signing key certificate SHA-256**.
4. Cloud console > IAM > Service accounts > Create (e.g. `studyboard-integrity`, no roles needed) > Keys > Add key > JSON. Keep the file safe and delete it after step 6.
5. `npm run android:build` adds the plugin and `com.google.android.play:integrity`; release a new version.

**The Worker** (in `cloudflare/ai-pro`)
6. Secrets:
   ```
   npx wrangler secret put ATTEST_SECRET            # 32+ random characters (e.g. openssl rand -base64 36); signs the sessions
   npx wrangler secret put GOOGLE_SERVICE_ACCOUNT   # paste the whole JSON key file from step 4
   ```
7. In `wrangler.jsonc` vars: `ATTEST_IOS_APP_ID` = `<Team ID>.com.studyboardapp.studyboard`, `ATTEST_ANDROID_CERT_SHA256` = the SHA-256 from step 3 (hex with colons is fine; comma-separate two during a key change), `ATTEST_GCP_PROJECT_NUMBER` = the number from step 1. `ATTEST_ANDROID_PACKAGE` is already `com.studyboardapp.studyboard`. Optional: `ATTEST_SESSION_MINUTES` (60; at most 240), `ATTEST_IOS_ENV` = `development` while testing Xcode builds (it also accepts their development keys).
8. `ATTEST_MODE` = `"log"`, then `npx wrangler deploy` (the first deploy with this adds the `AttestKeys` Durable Object, migration `v2-attest`).

### Rollout

1. **`log` first**, with the new app versions out for a week or two. Nothing is refused.
2. **Check the numbers:** `curl -H "Authorization: Bearer <OWNER_TOKEN>" "https://ai.studyboardapp.com/v1/owner/attest?days=14"`. It has counts only, by day, platform (`ios`, `android`, `web`, `desktop`, `unknown`) and reason; no account or device ids.
   - `check.ios.valid` / `check.android.valid` should be most of the apps' jobs. `missing` from the apps is mostly older app versions (and students offline); it should fall as people update.
   - `session.*`: `issued`, and why checks failed: `device_integrity` (rooted phones, emulators), `app_not_recognized` / `wrong_cert` (modified or sideloaded apps), `wrong_app` (check `ATTEST_IOS_APP_ID` / the package), `google_unavailable`, `unconfigured` (a setting missing).
   - If `wrong_app`, `wrong_cert` or `bad_chain` are large for real students, a setting is wrong: fix it before enforcing.
3. **`enforce-starter`** once nearly all app jobs are `valid`. `blocked` then counts what was refused.
4. To undo at once: `ATTEST_MODE` = `"log"` (or `""`) and deploy. No app release needed.

Wiring (for whoever finishes the Starter AI in `src/pro.js`): `index.js` already routes the endpoints and adds the header to the CORS
preflight. `pro.js` calls `attestCheck(request, env, { ...deps, uid: user.id, tier })` before any free job is reserved and answers
`403 {error: "attest", reason}` when `ok` is false (snippet at the top of `src/attest.js`). The app's `aiCall` adds
`await SBATTEST.header()` to the Studyboard AI request headers and, on `403 attest`, sends once more with `await SBATTEST.renew()`,
then shows `SBATTEST.note(reason)`.

## Endpoints

All but `/v1/first-deck` need the student's Supabase access token as `Authorization: Bearer …`.

| | |
|---|---|
| `GET /v1/status` | `{on, tier, usedPct, soft, resets, transcribe, youtube, youtubeLeft, youtubeMonthly}` |
| `POST /v1/ai` | `{task, system, content: [blocks], schema, search?, urlContext?}` → `{data, truncated, usedPct, soft, resets}` |
| `POST /v1/embed` | `{texts: [up to 100]}` → `{vectors}` |
| `POST /v1/transcribe` | raw audio (up to 20 MB), `Content-Type: audio/*` → `{text}` |
| `POST /v1/youtube` | `{url}` → `{title, transcript, onScreen}` |
| `POST /v1/first-deck` | No sign-in. `{text, course, count, device}` → `{cards, deckTitle}`; `409` `used`, `429` `full` or `busy`, `403` another site |
| `DELETE /v1/me` | Delete My Account (also forgets the app check's keys) |
| `POST /v1/attest/challenge` | App check: `{challenge, expiresIn, projectNumber?}` (see "App check") |
| `POST /v1/attest/session` | App check: `{platform, challenge, keyId + attestation or assertion, or token}` → `{session, expiresAt, expiresIn}`; `403 {error: "attest", reason}` |
| `GET /v1/owner/attest?days=30` | The app check's counts (needs `OWNER_TOKEN`) |
| `GET /v1/owner/usage?days=30` | Your usage summary (needs `OWNER_TOKEN`, not a student's sign-in); `?user=<id>` for one student |

Errors: `402` `used_up` or `today`; `429` `rate`; `413` `too_long`; `403` `not_pro` or `unconfirmed`; `422` `refused` or `video`; `503` `busy` or `off`.

## Tests

- `node tests/ai-pro.test.js`: every limit, and the ways around them we could think of.
- `node tests/ai-attest.test.js`: the app check, with a test CA and keys in Apple's shapes and Google's answers mocked: valid, wrong app id, replayed challenge, counter not increasing, expired and forged sessions, a forged platform header, every `ATTEST_MODE`.
- `node tests/ai-attest-app.test.js`: `SBATTEST` on the website (no header) and with a mocked plugin: first launch offline, lost keys, account switch, a wrong clock, Google down.
- `node tests/ai-first-deck.test.js`: the free first deck never goes past the cap (with Pro jobs running, and a rush of decks at once), once per device, a few per network.
- `node tests/ai-pro.e2e.js`: the app against the Worker's logic, and Studyboard AI Mode on a Claude key.
