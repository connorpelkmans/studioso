# Studyboard security review (December 2026)

Scope: the whole repository, checked against the code rather than the earlier reviews (`SECURITY-REVIEW.md`, `SECURITY-AUDIT-APPSTORE.md`, `SECURITY-REVIEW-2026-10.md`): the app (`src/js`, `index.html`), the Supabase SQL, every Edge Function, the Cloudflare Workers, the website, the desktop app, the browser extension, the iOS and Android wrappers and the CI workflows. The live project's privileges were read (not changed) to confirm the database findings.

**Result:** no Critical findings. Three High, eleven Medium and a set of Low issues, listed below with what was done. Items the October review lists as "Still open" are not repeated here.

## Fixed in this pass

| # | Sev | Area | Problem | Fix |
|---|---|---|---|---|
| 1 | High | Edge `ms-signin` | An account made with someone's email and a password, never confirmed, was signed in to (and confirmed) when the real owner used Sign in with Microsoft; the password typed by whoever made it kept working. | An existing, unconfirmed account gets its password replaced with a random one before the sign-in token is made. Confirmed accounts are untouched. `ms-signin` is now in `supabase/config.toml`, so CI deploys it. |
| 2 | High | SQL `study_profiles` | `username`, `username_set_at`, `birth_date` and `face` could be written directly through the API, skipping `set_username` (reserved and rude names, one change a month) and `set_birthdate` (fixed once set, nobody under 13). | Column grants: members insert and update `user_id, display_name` only. The functions are unchanged. |
| 3 | High | SQL `group_boards`, `group_maps` | `bytes`, `charged_to` and `charged` were writable by whoever made the board or map: free unlimited storage for themselves, or a huge charge moved onto another user so their sync failed. Un-deleting and deleting again refunded the same space repeatedly. | Column grants (insert: group, name, template/course; update: name, deleted) and a trigger that makes "taken off the group" one-way. |
| 4 | Medium | App sign-in (desktop, Android) | Google/Apple sign-in came back as tokens in an address that nothing tied to this device. A web page (desktop: the fixed local ports) or another app (Android: `studyboard://`) could hand the app someone else's session, so the student's data synced into the attacker's account; on Android another app could also catch the real tokens. | These two paths now use PKCE: the provider returns a one-time code only this page can exchange. A session placed in the return address is refused. `tests/oauth-signin.e2e.js` covers both. |
| 5 | Medium | Website Account page | A link carrying someone's `#access_token=` plus `?plan=` signed the visitor in to the sender's account and started checkout by itself. | A session carried by the link only auto-starts checkout when this browser asked for it (a provider sign-in in the last 30 minutes, or an email in the last day). |
| 6 | Medium | Edge `billing-webhook` (RevenueCat) | RevenueCat lets anyone log in under any account id, so an attacker's purchase moved on and off a victim's id produced "ended"/"refunded" events that took the victim's Pro away. | With the optional `REVENUECAT_API_KEY` secret, RevenueCat is asked whether the account still holds an active entitlement before Pro is ended or revoked. Without the secret, behaviour is unchanged. |
| 7 | Medium | Edge `apple-external` | Apple's tokens are unsigned; unlimited made-up ones could be stored, and ones Apple refused stayed at the head of the report queue forever, blocking real reports. | Per-account rate limit, believable dates required, never-tried tokens reported first, report secret compared in constant time. |
| 8 | Medium | Edge `lms-find` | `<school>.moodlecloud.com` (a name anyone can register) was accepted as a school's site, cached for 30 days and handed to every student of that school to sign in at. | That guess is no longer made (a school on MoodleCloud types its address). Redirects are only followed to public web hosts. The rate limit uses the edge's client address, not the caller's `X-Forwarded-For`, and no longer fails open. |
| 9 | Medium | App sign-out | Companion chats, unsaved lecture recordings, slide decks, queued photos, saved signatures, drafts and recent searches stayed on the device after sign-out and were shown to (some uploaded into) the next account. | Added to the sign-out wipe. |
| 10 | Medium | App backups | Card and quiz counts from an imported backup were drawn into the page uncoerced, so a crafted "backup" injected HTML in Flashcards. | `normDeck` forces them to numbers (real numbers are untouched). |
| 11 | Medium | Page CSP | The page's own policy allowed scripts from `cdn.jsdelivr.net` (where anyone can publish), which turned any HTML injection into script execution in the iOS and Android apps. | Removed; supabase-js already loads from `vendor/`. |
| 12 | Medium | SQL `studyboard_config` | The `stats_viewers` list of admin email addresses was readable with the public key. | The read policy leaves that key out (the stats functions read it themselves). |
| 13 | Medium | SQL Course Hubs | A hub's first joiner was charged for every member's whiteboard and map data. | Hubs charge nobody. |
| 14 | Medium | SQL peer review | Reviewers could read each other's private ratings and comments by selecting the table directly. | Column grant without `ratings, works, improve`. |
| 15 | Medium | Worker call notes | The hourly limit on recap, catch-up and transcription was skipped whenever the limiter errored. | Fails closed; oversized audio refused before it is read. |
| 16 | Low | Various | `group_items.kind` changeable after insert (share-limit bypass); `peer_reviews_purge` callable by members; theme-pack guest limits keyed on a caller-set header; unbounded bodies in six functions; unbounded class date range in `calendar-feed` (and the app's copy); Turnstile action unchecked; first-deck per-IP limit dodged with IPv6; citation, concept-map and syllabus links with no scheme check; friend-shared "slides" of any file type; desktop permission check trusting the embedding origin; unbounded school name from `lms:connect`; `*.supabase.co` (every Supabase customer) allowed to load inside the mobile apps; CI actions pinned by tag in jobs holding production secrets. | All tightened. |

## What you need to do

1. **Merge to `main`.** The SQL workflow re-runs `supabase-groups.sql`, `supabase-plans.sql` and `supabase-peer-review.sql`; the functions workflow redeploys the Edge Functions. Until then, items 2, 3, 12, 13 and 14 are still open on the live database.
2. **Redeploy the `ai-pro` Worker** and publish the site.
3. **Test one real Google sign-in on the desktop app and on Android** before the next release of each (item 4 changes how the sign-in finishes; it passes the browser tests but can't be tried against Google from here).
4. **Optional:** add the `REVENUECAT_API_KEY` secret (item 6; see `PRO-PLANS-GUIDE.md`).
5. **Supabase dashboard:** turn on *Leaked password protection* (Auth > Passwords), which Supabase's own advisor flags. Keep *Confirm email* on: item 1 depends on it.

## Still open (not fixed here)

- **Call notes cost (owner decision):** recap, catch-up and transcription are limited per person per hour but not metered against a plan; a free account in its own group can run them at that ceiling.
- **Removed call participant (Low):** audio already subscribed to isn't cut off by the server on removal (new subscriptions are refused). Needs a Worker hook that closes the SFU session.
- **Under-13 deletion (Low):** `delete-account` with `underage: true` skips re-authentication for accounts with no birthday saved, so a stolen session could delete such an account.
- **Forged live captions and room presence (Low):** broadcast messages carry no verified sender, so a group member can show a caption or a room presence under another member's name.
- **Unmetered large writes (Low):** friend shares and peer-review marks aren't counted against storage.
- **Task links (Low):** `?action=done&task=<id>` and reminder links change a task without confirmation (undoable; the id must be known).
- **CI (Low):** `supabase/setup-cli@v1` and its `version: latest` aren't pinned; any same-repo pull request that passes tests is merged and deployed without a human review.
- **Android school sync (not security):** `StudyboardLms.kt` adds its JavaScript bridge after the page has loaded, so the result probably never comes back.
