# Launch Tools: Stats, the Update Switch, Invite Rewards and What's New

All of this lives in `supabase-launch.sql` (the database) and `src/js/99-launch.js` (the app). The stats page is `website/stats/`.

## Setup (once)

1. In the Supabase **SQL Editor**, run `supabase-launch.sql`, then run `supabase-lean.sql` again. That adds the new tables to Delete My Account.
2. Turn on **pg_cron** (Database > Extensions) if it isn't on, and run `supabase-launch.sql` again. Without it, the stats page still saves the missing days whenever you open it. The note that an account was active would then wait until that page view to be deleted, not be deleted every night.
3. Let your email see the stats:
   ```sql
   insert into public.studyboard_config (key, value) values ('stats_viewers', '["you@example.com"]')
     on conflict (key) do update set value = excluded.value, updated_at = now();
   ```
4. Sign in on the website's **Account** page with that email, then open **studyboardapp.com/website/stats/**. The page isn't linked anywhere and search engines are told to skip it, and the database refuses anyone not on the list.

## What the stats page shows

| Number | Where it comes from |
|---|---|
| Accounts active | Accounts that checked in that day, or saved anything |
| Devices without an account | The daily check-in: once a day per device, counted, nothing about the device kept |
| New accounts | Accounts made that day |
| Coming back (1, 7, 30 days) | Of each day's new accounts, how many were active again 1, 7 and 30 days later |
| Decks studied, quizzes taken | Decks with a card reviewed that day; quizzes finished that day |
| Joined a group or added a deck, joined from an invite | Group joins, shared decks added, new accounts from an invite link |
| Getting set up | Of each day's new accounts, how many were **set up**: within 24 hours, at least one course and three real deadlines (tasks with a due date that aren't Study sessions). Then, 7 and 30 days later, how many of the set-up accounts came back, against the others. This is the activation measure in POSITIONING.md: the goal is a higher set-up share, and set-up accounts coming back more often. Earlier days' set-up counts were filled in from saved data when this was added; the 7- and 30-day split starts from then. |
| Would they miss it? | The answers to "How would you feel if you could no longer use Studyboard?" (asked once in the app; see below), what people named as the main benefit and what would make it better, and the emails of those who agreed to a 15-minute call. |

### Usage totals (added December 2026)

| Section | Where it comes from | What it's for |
|---|---|---|
| First Day Setup | Of each day's new accounts, how many have a course, a task or a deck at that night's count | Whether onboarding gets people started; a low deck number says the flashcard intro isn't landing |
| Plans | Paying accounts (Pro, Plus or lifetime, bought) and accounts on a free trial, counted each night | Conversion over time, next to the Upgrade Offers table |
| Parts of Studyboard | Devices with **Share Anonymous Usage Totals** on send, once the next day, the list of parts they used (a tab opened, or a feature's button) | What to polish, promote or retire |
| Focus Minutes, Flashcards Reviewed | The same daily report: two totals per device, capped (1,440 minutes, 20,000 cards) | Headline numbers for the website and socials, and whether studying grows |
| Kinds of Device | The check-in (already collected; now shown) | Where to spend testing time |
| App Versions | The check-in now adds one to a total for its version | How fast an update reaches everyone, before using the update switch |
| Browser Languages | The daily report: the browser's first language, two letters | Which translation to do after Spanish |
| Upgrade Offers | `studyboard_upgrade_stats` (supabase-plans.sql, already collected; now shown) | Which Pro features people want |
| Active in the Last 7 / 30 Days, Daily ÷ Monthly | The nightly count: accounts that saved something in that window | Stickiness: how much of the month's audience comes on a typical day |
| First Setup, Where Setup Was Skipped | The daily report: `ob_started`, `ob_finished`, `ob_skipped`, `ob_skip_at_<step>` | Which welcome step loses people |
| What Accounts Have | Live totals: accounts with a course, task, deck, note or event; in a study group; with push reminders; storage used (`studyboard_usage`) | Feature adoption across everyone, and hosting cost |
| Invites This Period | `studyboard_referrals`: joined, counted, still waiting, held as the inviter's own | Whether invites work, and how much gaming is caught |
| Credits | `studyboard_credit_ledger`, summed per day: earned, bought, spent | Whether the shop economy is balanced (spent near what comes in) |
| Opening Speed | The daily report: how long the day's first opening took, as a range | Catching a slow release; aim for most under 2 seconds |
| Accounts Deleted | A trigger on account deletion adds one to that day's total, by account age (nothing else kept) | Churn, and whether people leave right after trying it |
| Feedback and Bug Reports | `bug_reports`, counted by category, with how many are still `new` | What's waiting for you |
| Review Prompts Shown, School Sync | The daily report: `review_asked`, `school_sync` | How often the store rating prompt appears; how many open School Sync |
| Crash Reports by Version | `client_errors` (supabase-error-reports.sql, already collected; now shown) with the version counts | Whether a release is worse than the last one |

The daily usage report (`studyboard_usage_report`) holds the day, the list of parts used (names like `tab_flashcards`, `focus`, `exam_prep`; no counts and no times), the language, the two totals and the opening-speed range. No account id, device id or IP address is sent or kept; it's on by default, off with Do Not Track or Global Privacy Control, and switched in Settings. Like the check-in, a report can't be checked, so a number can read high if someone sends reports on purpose; a day takes at most 150 different names of a kind, the rest count as "other".

To count another part of Studyboard, call `SBUSE.mark("name")` where it's used (letters, digits and `_`, up to 24), or add a button prefix to `ACTS` in `src/js/99-launch.js`, and give it a readable name in `FEATURES` in `website/stats/stats.js`. Totals older than 400 days are deleted by the nightly job.

What was deliberately left out: anything per person or per device (no event streams, no session replay, no time of day), anything students wrote, school names, and third-party analytics tools.

Days are UTC. Each night at 00:20 the job saves yesterday's totals and deletes the "active today" notes. The stats are totals only, and nothing is kept per person.

**Devices without an account are devices, not people.** Someone using the website and the phone app counts twice, and clearing browser data counts as a new device the next day. Treat the number as a trend, not a head count. The count isn't protected against someone calling the check-in on purpose to inflate it. It can't touch anyone's data; at worst a day's number reads high.

## The update switch

The rule is in `app_flags`, key `version_policy`. Every app reads it within 6 hours, and on its next opening.

```sql
-- versions older than 1.15.9 stop syncing and ask to update (their changes stay on the device and sync after updating)
update public.app_flags set value = '{"min": "1.15.9", "message": "1.15.8 can lose changes made offline."}', updated_at = now() where key = 'version_policy';
-- only these exact versions
update public.app_flags set value = '{"bad": ["1.15.8"]}', updated_at = now() where key = 'version_policy';
-- a gentle, dismissible "An update is ready" (syncing carries on)
update public.app_flags set value = '{"nudge": "1.16.0"}', updated_at = now() where key = 'version_policy';
-- off: every version syncs
update public.app_flags set value = '{}', updated_at = now() where key = 'version_policy';
```

On the website the button reloads the page to the newest version. The phone apps open the App Store or Google Play, the Microsoft Store app opens its Store page, and the downloaded desktop app opens the website's download section. Before pausing a version, make sure the fixed version is already live in that store.

## Invite rewards

- Everyone gets a link (menu: **Invite Friends, Get Pro Free**). Group invite and shared deck links carry the same code once it's been fetched.
- A friend counts when they make a **new** account from the link (the account must be made within 14 days of opening it), confirm their email, and **come back on another day**. A throwaway email domain (`studyboard_trial_blocked_domains`) doesn't count, and neither does your own link.
- **Each friend who counts gives two weeks of Pro's features to both of you** (since December 2026): 14 days for the person who shared the link and 14 days for the friend who joined. It's promo Pro, the same as a "month" promo code, so **no Studyboard AI and the free plan's storage**: a reward costs you next to nothing. The inviter can earn 6 rewards (12 weeks) in any 365 days; past that, neither side gets one.
- Time is added, never replaced: it goes after any promo time and any free weeks still running, so a friend in their first two free weeks ends up with four.
- The friend is told once ("You joined from a friend's invite, so you both get two weeks of Pro free"), and the inviter each time a friend counts.
- **The rule is `studyboard_ref_rule()`** in `supabase-launch.sql`: `{"need": 1, "cap": 6, "days": 14, "friendDays": 14}`. `need` is friends per reward, `cap` the inviter's rewards a year, `days` and `friendDays` what each side gets (`friendDays: 0` rewards the inviter only). The app reads the rule from the server, so changing it needs no app update. **The old rule** (3 friends for a month, inviter only) is `{"need": 3, "cap": 6, "days": 30, "friendDays": 0}`.
- **These two files don't deploy on their own.** After changing the rule, run `supabase-launch.sql` and then `supabase-invites-hardening.sql` in the SQL Editor (the second holds the stricter versions of two functions and must run last).

### Stopping people from inviting themselves

A join is recorded but **never counts** when:

| Trick | How it's caught |
|---|---|
| Your own address in disguise (`maya+2@gmail.com`, `m.aya@gmail.com`, `googlemail.com`) | Addresses are compared without dots (Gmail), +tags and case |
| Any address with a +tag, or a second account for an address that already has one | Same comparison |
| A new account made on your phone or laptop | Your devices are remembered (scrambled) when you open Invite Friends, and checked against the Devices list |
| Several "friends" made on one device | Two joins from the same device only count once |
| Empty accounts that never get used | A friend must make 3 or more tasks, courses, decks, notes or events, confirm their email and come back on another day, all within 30 days |
| Throwaway email services | `studyboard_trial_blocked_domains` |

What's left (someone with several real email addresses, several devices or private windows, filling each account with 3 things and coming back the next day) is a lot of work for two weeks of themes. The cap of 6 rewards a year limits what anyone can get, and the reward includes no AI and no storage, so the most an abuser can cost you is themes.

To check and act:

```sql
-- inviters worth a look: most held joins first (alias, same_device)
select * from public.studyboard_ref_review(30);
-- take back the invite rewards from someone who gamed it (their promo end date moves back; promo codes are untouched)
select public.studyboard_ref_revoke('someone@example.com');
```

For more protection against scripted sign-ups, turn on **CAPTCHA protection** in Supabase (Authentication > Attack Protection). The app's sign-in form would then need a CAPTCHA widget added; ask for it if you see automated sign-ups.

```sql
-- who invited the most (for thanking people; there's no public leaderboard)
select r.referrer, u.email, count(*) joined, count(*) filter (where r.qualified_at is not null) counted
from public.studyboard_referrals r join auth.users u on u.id = r.referrer group by 1, 2 order by 3 desc limit 20;
```

## What's New

When you release, add an entry for the new version at the top of `NOTES` in `src/js/99-launch.js`: 2 or 3 lines of `[title, one sentence, optional {label, act}]`. Everyone who used the previous version sees it once, when nothing else is on screen. Brand-new students never see it. Closing it is one of the good moments for the rating prompt.

## Tested

- `tests/launch.e2e.js`: the check-in, the update switch, invite links, Invite Friends, What's New and the usage report (sent once, the next day, with no id; off in Settings and with Global Privacy Control), on desktop and phone.
- The SQL was run on PostgreSQL 16 with these checks:
  - invites are claimed and refused correctly;
  - the reward is given after the third friend comes back;
  - the totals are right;
  - the stats page refuses anyone not on the list;
  - the nightly job deletes the activity notes;
  - Delete My Account removes everything.

## The "would you miss it?" survey

Sean Ellis's product-market-fit question, asked once per account in the app (`src/js/99-pmf.js`), only of signed-in accounts at least 14 days old that have used Studyboard on 3 or more days. Answers go to `studyboard_pmf_responses` through `studyboard_pmf_submit` (one per account; the first answer stands). Students can't read anyone's answers; the stats page shows them to the stats viewers only. Deleting an account deletes its answer.

How to read it: the common bar is **40% "Very disappointed"**, and it means little under about 40 answers. While there are fewer, use the "Happy to Talk" list for 15-minute calls instead: ask what they use it for, what they did before, and what the main benefit is. Use their words in the website and store copy.

Testing the SQL: `PGHOST=… PGPORT=… PGUSER=… node tests/launch-setup.test.js` runs `supabase-launch.sql` on a throwaway database of a local Postgres (it skips when `PGHOST` isn't set).

