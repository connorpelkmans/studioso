# Launch-Day Smoke Test

A short pass on **real devices** before each store submission and on launch day. It covers the things that can lose
someone's work or money, or get a store rejection, that the automated tests can't reach: real payments, real push
notifications, real email, and the native iPhone and Android shells, whose code has never run on a device.

The full list is still `RELEASE-TEST-CHECKLIST.md` (253 items). Work through it over the weeks after launch. This file is
what must pass before you press Submit.

**Time:** about 45 minutes per phone and 20 minutes for desktop and web.
**You need:** an iPhone, an Android phone, a computer, two email addresses you can read, a Stripe test card
(`4242 4242 4242 4242`), and an App Store sandbox tester and a Play licence tester for store purchases.
**Rule:** any item marked 🛑 that fails blocks the launch. Anything else gets an issue and can ship.

---

## 0. Before you start (5 min, on a computer)

- [ ] 🛑 `npm run check:release` reports 0 items for the targets you are shipping.
- [ ] 🛑 On GitHub > Actions, the latest `main` run of **Tests** is green: unit, slow browser tests and all 12 browser-test slices.
- [ ] 🛑 **Back up Supabase** ran green in the last 24 hours, and the restore drill in `RESTORE-DRILL.md` has been done at least once.
- [ ] **Upload theme packs** and **Deploy Supabase SQL / functions** are green on the latest `main`.
- [ ] Supabase > Advisors > Security: no new **ERROR** items. (The WARN items about SECURITY DEFINER functions were reviewed on Dec 20, 2026 and are intended.)

## 1. Accounts (every platform: phone, computer, web)

- [ ] 🛑 **Create an account** with a new email. The confirmation email arrives within 2 minutes, isn't in spam, and the link or code works. The 13+ age question appears.
- [ ] 🛑 **Sign out, then sign in** on a second device. Everything from the first device is there.
- [ ] 🛑 **Forgot password**: the email arrives, and the new password works.
- [ ] Google, Apple and Microsoft sign-in, wherever the build shows them, complete and land you signed in.
- [ ] 🛑 **Delete My Account** on a throwaway account that has a task, a deck and an uploaded file. You see the confirmation screen. Signing in again fails. In Supabase > Storage, the account's `<uid>/` folder is gone.

## 2. Your work is safe (phone and computer, same account)

- [ ] 🛑 Add a task on the phone. It shows on the computer within about 10 seconds.
- [ ] 🛑 **Airplane mode** on the phone: add and edit two tasks, force-quit the app and reopen it. The edits are still there. Turn the network back on: "Synced N changes", and the computer shows them.
- [ ] 🛑 Edit the **same task** on both devices while one is offline, then reconnect. Nothing is silently lost: both edits survive or a Sync Issues entry appears.
- [ ] Delete a deck, then restore it from **Recently Deleted**. Its cards come back.
- [ ] **Export My Data** downloads a ZIP that opens, with your tasks in it.

## 3. Money (do each on the platform it belongs to)

- [ ] 🛑 **Website (Stripe test mode first, then one real $4.99 purchase you refund):** Buy Pro, and Pro switches on in the app within a minute on every device. Cancel it, and it ends at the period end. Refund it in Stripe, and Pro is revoked.
- [ ] 🛑 **iPhone (sandbox tester):** Buy, then **Restore Purchases** on a second install. The price and renewal wording match App Store Connect exactly.
- [ ] 🛑 **Android (licence tester):** Buy and restore through Google Play. If Play Billing isn't ready, confirm there is **no** Buy button anywhere in the Android app.
- [ ] 🛑 A store build never shows a Stripe or website payment link (Apple 3.1.1).
- [ ] **Redeem a Code** with a real code: Pro switches on, and the months stack.
- [ ] **Two free weeks of Pro** start when a new account confirms its email, and a second account with the same Gmail address plus a `+tag` doesn't get them again.

## 4. Pro themes (the item that has broken three times)

- [ ] 🛑 On a Pro or trial account, open the shop and switch to three different **full-scene themes**, including one changed in this release. Each shows its scene and companion within about 5 seconds, not the plain theme.
- [ ] Switch to a theme on a phone with a weak signal (or Chrome DevTools > Network > Slow 4G on the website). It still arrives.

## 5. Reminders (each phone, app closed)

- [ ] 🛑 Set a task reminder 2 minutes out, lock the phone and close the app. The notification arrives on time.
- [ ] Tap **Mark Done** on the notification. The task is done when you open the app, and only once.
- [ ] Snooze works, and the snoozed reminder comes back.

## 6. iPhone shell (first-time device checks)

- [ ] 🛑 The app opens without a white screen, and no text says "Add to Home Screen" or "web app".
- [ ] 🛑 Share a web page from Safari to Studyboard. A confirm sheet appears, and nothing is added until you tap Add.
- [ ] The Today widget in small and medium sizes shows today's tasks. After you sign out, it shows nothing private.
- [ ] Universal link: tapping a shared-deck link in Messages opens the app, not Safari.
- [ ] Rotate to landscape on an iPad. Nothing overlaps, and the companion doesn't cover a button.

## 7. Android shell (first-time device checks)

- [ ] 🛑 The app opens, and the back button behaves: it closes sheets first, then leaves the app.
- [ ] 🛑 Share text from another app. You get the Add / Cancel dialog, and Cancel adds nothing.
- [ ] The Today widget shows today's tasks. Ticking one applies it, with Undo.
- [ ] A deep link from a browser opens the app.

## 8. Desktop and web (15 min)

- [ ] 🛑 Download the **Mac** and **Windows** installers from the website. They open without an "unidentified developer" block on Mac, and on Windows SmartScreen shows the publisher name (or you accept that it won't until the certificate is in place).
- [ ] The website loads in light and dark mode at phone width, and the download buttons give the right file for the OS.
- [ ] The installed web app reloads offline and shows your tasks.
- [ ] Privacy, Terms and About show the right version and contain no placeholder text.

## 9. Groups (two accounts)

- [ ] Create a group on one account and join it with the invite code on the other. Chat messages arrive both ways.
- [ ] 🛑 **Report** a message and **Block** the other account (Apple 1.2). The blocked person's messages disappear.

---

## After launch, daily for the first two weeks

- Look at Actions for any red run on `main`, especially **Back up Supabase** and **Upload theme packs**.
- The stats page (`website/stats/`, see `LAUNCH-STATS.md`): crash reports by version, and any new error that appears for more than a handful of people.
- Supabase > Reports: database CPU and connections, and auth emails sent compared with your SMTP limit.
- Support inbox and store reviews.
