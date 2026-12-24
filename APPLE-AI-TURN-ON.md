# Turning on Studyboard AI on Apple's models (iPhone app)

What it does and why: `cloudflare/ai-pro/README.md`, "Apple's models". Everything below is off until step 7, so each step is safe on
its own. If anything looks wrong later, step 7's switches send every job back to Claude with no app update.

## Already done in the repo

- The routing (`src/js/01-ai-apple.js`), the Worker's `/v1/apple`, and their tests.
- `com.apple.developer.private-cloud-compute` in `ios-wrapper/App.entitlements.template.plist`, and `StudyboardAppleCloud` = YES in
  `ios-wrapper/Info.plist.additions.plist` (`npm run ios:stage` merges it into the app's Info.plist).
- The privacy policy, terms (website and in-app, effective December 16, 2026) and the AI consent prompt now name Apple's models.
- The switches `apple_pro`, `apple_starter` and `apple_cloud`, created **off** by `supabase-app-flags.sql`.

## What you do

1. **Merge the pull request** for this branch. The SQL deploy workflow runs `supabase-app-flags.sql`, which creates the three switches
   (off). Check in Supabase: `select key, value from public.app_flags where key like 'apple_%';` shows three rows, all `false`.
2. **Deploy the Worker** (it has `/v1/apple`; the app falls back to Claude without it, so order only matters before step 7):
   `cd cloudflare/ai-pro && npx wrangler deploy`. `wrangler.jsonc`'s `vars` replace the dashboard's, so if you changed any there,
   copy them into `wrangler.jsonc` first. Check: `curl -s -X POST https://ai.studyboardapp.com/v1/apple` answers `{"error":"auth"}`
   (not `not_found`).
3. **Turn on the capability for the App ID**: developer.apple.com > Certificates, Identifiers & Profiles > Identifiers >
   `com.studyboardapp.studyboard` > Capabilities (or the Capability Requests tab) > **Private Cloud Compute** (or similar: Apple's
   email calls it "Access to models on Private Cloud Compute") > Save. Then in Xcode,
   App target > Signing & Capabilities > **+ Capability > Private Cloud Compute** (with automatic signing, Xcode makes a new profile
   with it). `ios:stage` can't add this for you: without it the app still builds and uploads, but never uses Apple's cloud model.
   `npm run ios:stage` and `npm run ios:upload` both say when it's missing; `node scripts/ios-apple-cloud.js` checks it on its own.
4. **Build for TestFlight** with Xcode 27: `npm run ios:stage`, then archive and upload as usual (`npm run ios:upload`).
5. **Test on a real iPhone** (15 Pro or newer, iOS 27, Apple Intelligence on), signed in as a paid Pro account. Until step 7 nothing
   changes, so turn `apple_pro` on (step 7) while you test, then off again until step 6 is done.
   - Ask a chat question, make cards and a quiz from notes, ask for a summary: these should answer from Apple's model.
   - Mark a Mock Exam answer, run Rubric Check, use Solve: these must still answer from Claude.
   - In the Worker's usage summary (`/v1/owner/usage?days=1` with your `OWNER_TOKEN`), `total.apple.jobs` should go up for the first
     group and `total.kinds.claude.jobs` for the second.
6. **Compare quality** on the jobs in Apple's column (chat, summary, explain, cards, quiz, plan): run the same notes and questions on
   the iPhone (Apple) and on the website (Claude). If a task is clearly worse on Apple, move it to Claude: delete it from
   `APPLE_TASKS.cloud` in `src/js/01-ai-apple.js` and ship an update (or turn the switch off until then).
7. **Turn it on** in Supabase's SQL editor:
   `update public.app_flags set value = 'true', updated_at = now() where key = 'apple_pro';`
   and, when you're happy with Pro, `... where key = 'apple_starter';`. The app reads switches every few hours. To stop:
   the same with `'false'`.
8. **Watch the savings** in `/v1/owner/usage?days=7`: `total.apple.saved` is what Claude would have cost for Apple's jobs, by task
   and device; `total.cost` is what you really paid. Also watch `total.groups.paid.platforms["iphone-ai"].cost` fall.

## Check with someone who knows your legal obligations

The policy text says Apple's Private Cloud Compute doesn't store requests or make them available to anyone, Apple included, which is
how Apple describes it. Students who already agreed to Studyboard AI weren't asked again: the consent prompt names Apple for new
students, and the updated privacy policy covers everyone. If you'd rather ask everyone again, say so and it can be added.

## Not done yet

- **The Mac app.** It's Electron, so it needs a native bridge to Apple's models, built and tested on a Mac with Xcode. The routing
  code works there unchanged once the bridge answers the same calls as the iPhone plugin.
- **Shorter Claude thinking on the jobs that stay on Claude.** Saves more, but those are the jobs kept on Claude for quality.
  Decide after step 6.
- **Condensing long chats** so they fit Apple's model; for now a long chat goes to Claude.
