## Studyboard Bucks, Studyboard Credits and Studyboard Plus

Studyboard has two currencies, and they never mix:

| | Studyboard Bucks | Studyboard Credits |
|---|---|---|
| Looks like | A green bill with the Studyboard logo raised on it, drawn like the coin (`build-resources/bucks-art/render-bucks.py` makes `bucks-bill.webp` and `bucks-stack.webp`) | A gold coin (`build-resources/credits-art/credits-coin-256.png`) |
| How you get them | Bought with money on the website (Stripe) | Earned by studying |
| What they buy | Style Shop items: Theme Collections, sticker packs, flashcard styles, pins, note shapes, map styles | Companion accessories in the Wardrobe |
| Where they live | Supabase (`studyboard_credit_*` tables) | The student's own synced settings (`state.settings.sc`) |
| Code | `src/js/97-credits.js` | `src/js/98-0study-credits.js`, used by `src/js/98-companion.js` |

**Naming:** the server still calls Bucks "credits" (tables, `studyboard_credits_me`, packs like `credits_300`, the Stripe product). Only students see the word Bucks. Renaming the server side would mean migrating live payment tables for no gain.

Beside them sits **Studyboard Plus:** $2.99 a month for every Pro theme and feature except the built-in Studyboard AI. AI with the student's own key still works.

Bucks and Plus are **switched off** until you turn them on (see "Launch" below). While they're off, nothing changes for anyone. Studyboard Credits are always on.

## Studyboard Credits (earned, for accessories)

Students earn credits for real work, scaled to how hard it is (about one credit per minute of real effort):

| Work | Credits | Why |
|---|---|---|
| Focus time | 1 per 2 minutes, at most 3 hours a day | The easiest: just keeping the timer going. The cap stops a timer left running from farming credits |
| Flashcards | 1 per card gone through, at most 150 a day | However the card was rated: a card marked Again that comes back in the same session counts once. The cap stops tapping through cards just for credits |
| Practice quizzes | 1 per right answer, +5 for passing (70%+ of 3 or more questions), +5 more for a perfect score; up to 3 tries of the same quiz a day | Longer quizzes earn more; a failed try still counts its right answers |
| Tasks | Exam 40, Project 30, Quiz 20, Assignment or Lab 12, Reading or Study 6, Other 4; a step of a broken-down task 3 | By size. At most 8 tasks a day count, so splitting work into tiny tasks doesn't pay |
| Welcome gift | 200, once | Given with the welcome spin when a new student first gets into the app (`sc.wel`), the same for everyone, in place of credits for work done before they joined |
| Presentations | 3 per slide finished inside its time, +20 when the whole talk is on target, +30 more the first time; 2 runs a day per presentation | A slide is on time within 17% or 3 seconds of its share; the whole talk within 10 seconds over its goal and at least 75% of it |

**Prices by rarity** (`PRICE` in `98-companion.js`): Common 100, Uncommon 200, Rare 300, Exotic 500, Legendary 1,000. The Festive Beanie (Rare) is only sold Dec 1 to Jan 6.

**How long things take:** a steady study day (a 25-minute focus session, 20 flashcards, one passed 10-question quiz, an assignment and a reading) earns about 65 credits, plus about 25 more from chests on average. That's a Common in about a day, an Uncommon in about 3 days, a Rare in half a week, an Exotic in about a week and a Legendary in about two weeks.

**While studying:** a gold "+N credits" chip shows what the session has earned so far, and nothing else: under the focus timer's dial, in a flashcard session's and a quiz's header, and beside a presentation run's clock. The end screen says what earned what (the minutes focused, the flashcards studied, the answers right and "For passing", the slides on time and "For finishing the whole talk on target"). Tasks show theirs when they're done.

**Chests:** finishing a piece of work sometimes turns up a chest: each flashcard gone through (once a session) has a 2.5% chance, each right quiz answer 4%, each presentation slide practiced 4% (once a run), each finished focus session 25%. At most 4 a day. A chest is Common 70% of the time (grey rim, 5 to 20 credits), Rare 22% (blue, 20 to 50), Exotic 6.5% (purple, 50 to 100) and Legendary 1.5% (yellow, 100 to 200). It's found quietly (a small note at the top, and a little chest beside the credits chip) and opened at the session's end, one by one, just before the credits screen, where each gets its own line. Chests left from a session closed early open the next time the app is calm. A steady study day (20 cards, about 8 right answers, a focus session) finds about one chest a day: a Common about every 1.3 days, a Rare every 4 days, an Exotic every 2 weeks and a Legendary about every 2 months (about every 3 weeks for someone studying hard every day). Chests add about 25 credits a day on average. Browser tests find chests only with `localStorage["studyboard:chest-test"]` set (to 1, or a rarity).

**Exam prize wheel:** a mark of 80% or more on an exam (a task of the type Exam, typed in or synced from the school site) earns a spin, once per exam, at most 3 a week (Monday to Sunday). The wheel shows 12 prizes on equal slices: 1 Legendary accessory (2%), 2 Exotic (4% each), 3 Rare (6% each), and 25 coins (18%), 50 (16%), 75 (14%), 100 (10%), 150 (8%), 200 (6%). Where it lands follows those odds, which the wheel's "What's on the wheel" list shows. The accessories are picked at random from ones the student doesn't own (if none of a rarity are left, that slice is coins worth half its price: 500, 250 or 150). Exam marks already there when this first runs, and more than 3 arriving at once (a sync catching up), count as seen without a spin. A spin not yet spun waits and comes back. **Pro** students also get one free spin every week (Monday to Sunday), on top of the exam spins; the Wardrobe tells free students about it, with a Get Pro button, and shows Pro students whether theirs is ready. Pro students also have **double the accessory chances on every spin** (exam spins too): Legendary 4%, Exotic 8% each, Rare 12% each (56% in all), and coins 25 (11%), 50 (10%), 75 (8%), 100 (6%), 150 (5%), 200 (4%). The wheel marks this with "Accessory chances (x2) PRO" under it, and (x2) PRO beside each accessory's chance in the list. Browser tests see it only with `studyboard:rewards-test`.

**Picking what counts for an exam, by hand:** besides Automatic, a student can pick which flashcards count toward an exam: from the exam (Which Flashcards and Quizzes Count?, where each picked deck has Choose Cards), from a card (Edit Card, Counts Toward) or from a deck (Edit Deck, Counts Toward). Picks are stored on the exam (`readyDecks`, and `readyCards` for decks narrowed to some cards). An exam still on Automatic starts from what Automatic used when you first pick something, so its readiness doesn't drop. A deck with no course never counts for a course's exam unless it's picked.

**Exam readiness on reward screens:** each reward screen also shows how much more ready the work made you for an exam: for each exam in the next 60 days whose readiness (`examReadiness`, the same number the exam shows everywhere) went up since the last quiet look, before → after, the new part of the bar filling in green with one soft shine, the number counting up, a "+N% ready" tag, and a short two-note chime (at most two exams, biggest gain first). A finished task's small card gets one line per exam ("Midterm: 42% → 47% ready"). Readiness that changes some other way (another device, the How Ready You Feel slider) is taken in quietly. The chime is synthesized, quiet, and only plays with **Reward Sounds** on (Settings, Appearance, on by default; `localStorage["studyboard:fx"] = "off"` turns it off).

**How readiness is measured (fixed Nov 2026, from real students' data):** a prep plan made without named topics now has a readiness (its sessions are on the exam itself); time focused on a session not ticked done yet counts up to the session's length; an exam with no course finds the flashcards and quizzes on its topics in any course; a deck linked to a plan topic is scored on how well its cards are known now, with forgetting (as everywhere else), not by its boxes; and evidence that's missing (no flashcards, no quiz) holds back half its share, so finishing sessions alone tops out around 75% and the rest is shown with cards and quizzes.

**Reward screens:** each piece of work ends on a screen that awards its credits (`reward()` in `98-0study-credits.js`, styles in `98-study-credits.css`): a focus session, a flashcard session (over Session Done), a quiz (deck or AI practice quiz), and a presentation run each get a full screen. It counts the coins up in a shower of falling coins, lists what earned what line by line, raises the balance, with Wardrobe beside Collect. Nothing shows when nothing was earned. A finished task gets a smaller card that goes away by itself. The first screen a student ever sees also says what their earlier studying earned. Browser tests see these screens only with `localStorage["studyboard:rewards-test"] = "1"`.

**How it's counted:** card reviews are counted by day as they're rated (`sc.cd`, saved every 15 cards and at the session's end; reviews from before are counted once, `sc.cbase`). Focus minutes and finished tasks (with their `doneAt`) are worked out from what's already saved, so they sync with everything else. A task finished before it was ever on Studyboard earns nothing (`fromBefore`: its `doneAt` is before its `created`, as when a first school sync brings in work already handed in), and an exam like that gives no spin. Students who had credits for such work keep them (`sc.tb`, noted once). Quizzes and presentation runs are written down as they end (`sc.ev`, older than 45 days folded into `sc.evOld`), because decks keep only their last 20 quiz results; quizzes from before are counted once (`sc.qbase`). Each kind keeps its highest total (`sc.hw`, saved at most once a minute), so deleting an old deck or task never takes credits back. Unticking and re-ticking a task doesn't earn twice. Purchases are `sc.own` (`{accessory: price}`), and the balance is earned minus spent, never below zero.

**Moving from earned accessories:** accessories unlocked the old way (`comp.earned`) stay owned. Accessories are no longer Pro: anyone can buy any of them with credits. Patterns and custom colours are still Pro.

**In the app:** a "+12 Credits" coin pops in at the top right after new work (it waits until a flashcard session or presentation run ends). The Wardrobe shows the balance, each accessory's price (gold when affordable), a buy sheet with the companion trying it on, and How to Earn Credits with each kind's total. The end of a flashcard session shows the credits it earned and the next accessory to save for. The first time, a pop says how many credits the student's past work already earned.

**Changing a rate or price:** rates are at the top of `98-0study-credits.js`, prices in `PRICE` in `98-companion.js`. A rate change applies to past work too, because totals are recalculated.

## Studyboard Bucks (paid, for the Style Shop)

### What Bucks Buy

| Item | Bucks | About |
|---|---|---|
| Theme Collection | 300 | $3. The theme, its companions, its sticker pack, its pins and its flashcard style |
| Sticker pack | 100 | $1 |
| Flashcard style | 100 | $1 |
| Pin | 50 | $0.50 |
| Note shape | 100 | $1 |

| Concept map style | 100 | $1. A subject map style (a theme's own map style comes with its Collection). Needs `supabase-credits-bundle.sql` |
| Build Your Look | 300 | $3. A Theme Collection with pieces swapped, picked in the Style Shop's Build Your Look: another flashcard style, pin or concept map style (one of each at most) in the place of the theme's own. **A true swap:** the piece picked is kept, and the theme's own piece of that kind (its flashcard style, all of its pins, its map style) doesn't come with the look; the companions and sticker pack always do. A swapped-out piece can be bought on its own later. The kinds swapped are kept in `studyboard_owned_items.swapped` on the theme's row. Looks bought before this rule keep the whole Collection too. Needs `supabase-credits-bundle.sql` (run after `supabase-credits.sql`) |
| Companion Signature Set | 100 | $1. A wardrobe set (hat, eyewear, neckwear, often a chest piece), kind `aset`, bought in the wardrobe's Sets tab; every set is free with Pro. Never sold for Studyboard Credits. Needs `supabase-credits-sets.sql` |

Only Pro items can be bought with Bucks. Free items can't, and companion accessories are bought with earned Studyboard Credits instead. A companion opens its Theme Collection. A pin, sticker pack or flashcard style that belongs to a collection also points to the whole collection.

### Bucks Packs (Stripe product "Studyboard Bucks", `prod_VdRSF2ExXrjwfx`, live)

| Pack | Price | Stripe price id | Lookup key |
|---|---|---|---|
| `credits_100` | $1.29 (the live price; it was $0.99 at first) | `price_1UcAZKFT8I9EapuBLOohFJvw` | `studyboard_credits_100` |
| `credits_300` | $2.99 | `price_1UcAZNFT8I9EapuBiN4qzG5b` | `studyboard_credits_300` |
| `credits_600` | $4.99 (20% bonus) | `price_1UcAZPFT8I9EapuBOW9petbt` | `studyboard_credits_600` |
| `credits_1300` | $9.99 (best value) | `price_1UcAZRFT8I9EapuBSieDVJKC` | `studyboard_credits_1300` |

The price ids live in Supabase, in `studyboard_credit_packs`, not in secrets. The checkout reads the price from that table. The webhook gives credits only when Stripe says that exact price was paid.

**Pricing note:** Stripe takes about 30¢ + 2.9% of each card payment, so the $1.29 pack keeps about 95¢ (a quarter goes in fees), against about 94¢ per dollar on the $9.99 pack. Some options:
- Keep the $1.29 pack as a low-commitment first purchase.
- Retire it: `update public.studyboard_credit_packs set active = false where pack_id = 'credits_100';`
- Replace it with 200 credits for $1.99: make the price in Stripe, then insert a row.

### How It Works

```
 App: Style Shop, tap a locked item ──> buy sheet (97-credits.js)
   │   enough credits: rpc studyboard_buy_item(kind, id)  ──> the server checks the price and balance, keeps the item
   │   not enough:     Get Credits ──> create-checkout {pack} ──> Stripe Checkout (one-time payment)
   │                                                                │
   │                                         billing-webhook <──────┘ checkout.session.completed / async_payment_succeeded
   │                                              │ the price paid is read back from Stripe
   │                                              v
   │                                  studyboard_credits_order()  (once per checkout; adds the pack's credits)
   v
 rpc studyboard_credits_me()  ──> balance, owned items, prices, packs (owns() in 01-style-shop.js says yes on every device)
```

- **Tables** (`supabase-credits.sql`): `studyboard_credit_packs`, `studyboard_credit_item_prices`, `studyboard_credit_balances`, `studyboard_credit_ledger` (every change, each with a unique ref so nothing counts twice), `studyboard_owned_items`, `studyboard_credit_orders`. People can only read their own rows. Every write goes through the functions.
- **Refunds and disputes:** a refunded or disputed credit payment takes its credits back. If they were already spent, the newest items bought with credits are returned until the balance is back at zero. A won dispute gives the credits back. Credit refunds never touch Pro. Before this change, any refund on a customer ended their Pro. Items you give as gifts are never taken back.
- **Store apps:** in the US App Store app, Bucks are bought on the website with Stripe, as on the web (Apple allows the US link-out). In every other App Store country, the iPhone and iPad app sells the packs with Apple's in-app purchase, at the App Store's own prices; see "Bucks in the App Store" below. Google Play still only lets people spend Bucks, not buy them.
- **Self-test:** `supabase-credits-selftest.sql` (31 attack and accounting checks, rolled back). It must end with `CREDITS SELF-TEST PASSED`.

### Bucks in the App Store (outside the US)

```
 iPhone app, non-US storefront: Get Bucks ──> packs at App Store prices (StudyboardNative.bucks.prices)
   │  tap a pack ──> StudyboardNative.bucks.buy(pack, userId) ──> RevenueCat ──> StoreKit (consumable)
   v
 RevenueCat webhook NON_RENEWING_PURCHASE ──> billing-webhook (bucksPack: studyboard_credits_N)
   └──> rpc studyboard_credits_store_order({txn, uid, pack, store, amount})  (once per App Store transaction)
 Refund by Apple: CANCELLATION (CUSTOMER_SUPPORT) ──> studyboard_credits_reverse('store:'||txn), as for a Stripe refund
```

- **Which route:** `PLAN.storeRoute()` (10-plan.js). The US storefront sets `StudyboardNative.externalPurchase = true`, so the US app opens the Stripe checkout; every other storefront buys in the app. Android is unchanged.
- **Product ids:** one consumable per pack, named `studyboard_` + the pack id. Make these in App Store Connect (In-App Purchases, type **Consumable**) and add them to RevenueCat (Products, then attach them to an offering is not needed: the app asks for them by id):

  | Pack | App Store product id | Suggested price |
  |---|---|---|
  | `credits_100` | `studyboard_credits_100` | $1.29 tier |
  | `credits_300` | `studyboard_credits_300` | $2.99 tier |
  | `credits_600` | `studyboard_credits_600` | $4.99 tier |
  | `credits_1300` | `studyboard_credits_1300` | $9.99 tier |

  The Bucks each product gives come from `studyboard_credit_packs`, not from Apple, so the counts can't be changed from the device.
- **Server (done Dec 14, 2026):** `supabase-credits-store.sql` is applied to the live database, and `billing-webhook` is redeployed (version 72). The webhook sends Bucks products to the Bucks path before anything Pro-related, so a Bucks purchase never grants Pro and a Bucks refund never ends Pro.
- **Review:** each product needs a Review Information screenshot of the packs sheet: `build-resources/ios-listing/review/`.

### Studyboard Plus

- Stripe product "Studyboard Plus" (`prod_VdRcblnoJabC2S`), $2.99 a month: `price_1UcAj5FT8I9EapuBtMTrsiyn`. The id is in `studyboard_config.stripe_prices.plus_monthly` (or set the `STRIPE_PRICE_PLUS` secret, which wins).
- **The server decides:** `billing-webhook` sends `ai: false` when the subscription's price is a Plus price. `studyboard_apply_billing` stores it in `studyboard_entitlements.ai_included`. Every other plan gets `true`. The app can't change it.
- **Everything except Studyboard AI is Pro:** themes, storage, devices, groups and tools. The Studyboard AI server (`cloudflare/ai-pro`, `tierOf`) says no to `ai_included = false`, so Plus students use their own key, like free students.
- **Switching:** the Stripe customer portal now allows switching between Pro Monthly, Quarterly, Yearly and Plus, prorated. Switching to Pro turns Studyboard AI on at the next webhook; switching to Plus turns it off.
- **In the app:** a quieter "Don't Need Studyboard AI?" box under the Pro prices, so Pro stays the main choice. The renewal terms include Plus's price, and the comparison table gains a Studyboard AI row. Plus is sold on the website checkout only, not in the App Store or Google Play.
- **Why it makes sense:** Studyboard AI can cost up to $0.5625 a week per Pro student (about $2.25 a month). After Stripe fees, Pro at $6.99 nets about $6.49 before AI, so a heavy AI user leaves about $4.24. Plus nets about $2.61 with no AI cost. At $6.99, a student who switches from Pro to Plus costs more than at the old $4.99, so weigh that before turning Plus on. The bigger risk is choice overload on the paywall, which is why Plus is a secondary box rather than a fourth price card. Watch `studyboard_upgrade_stats` (see "Upgrade Tracking" in PRO-PLANS-GUIDE.md) after launch.

### Done Already

- Stripe (live): the Credits product and 4 prices, the Plus product and price. The webhook endpoint now also sends `checkout.session.async_payment_succeeded`. The customer portal allows plan switching.
- Supabase (live): `supabase-credits.sql` applied and self-tested. `ai_included` added, with the updated `studyboard_apply_billing`, which was checked with a rolled-back test. `stripe_prices`, `plus_plan` (off) and `prices.plusMonthly` are set.

### Still To Do (Owner)

- **The Bucks rename is done (Dec 13, 2026):** the pack labels in the live database say Bucks (what `supabase-bucks.sql` does), the Stripe product is named "Studyboard Bucks", and `create-checkout`'s payment description says Bucks.

0. **Turn on map styles and Build Your Look bundles:** run `supabase-credits-bundle.sql` in the SQL Editor (after `supabase-credits.sql`). It lets concept map styles be sold (kind `cm`, 100 credits) and adds `studyboard_buy_bundle(theme, items)`: the theme with its Collection plus up to 5 flashcard styles, pins or map styles (note shapes are sold on their own), for the Collection price. Until it's run, the app says bundles aren't available yet and still sells the Collection and each piece.
0. **Turn on Signature Sets:** run `supabase-credits-sets.sql` (after `supabase-credits-bundle.sql`). It lets companion accessory sets be sold (kind `aset`, 100 credits). Until it's run, buying a set with Bucks answers that it can't be bought; Pro still gets every set.
1. **Deploy the two functions** (from the repository root, Supabase CLI signed in):
   ```bash
   npx supabase functions deploy create-checkout billing-webhook --project-ref pivcmrqcjseycjkbocmc
   ```
   Keep **Verify JWT** ON for `create-checkout` and OFF for `billing-webhook` (`supabase/config.toml` already says so).
2. **Deploy the Studyboard AI server** so Plus doesn't get Studyboard AI (from `cloudflare/ai-pro`):
   ```bash
   npx wrangler deploy
   ```
   Do this **before** turning Plus on.
3. **Run `supabase-lean.sql` again** in the SQL Editor (account deletion now clears credit balances and items by name, and keeps paid orders without the account).
4. **Ship the app and website** (this branch: `index.html` + `bundle/`, and `website/`).
5. **Test with a real card**, then refund it:
   - Buy the 100-credit pack and check that the balance shows up.
   - Keep a pin.
   - Refund the payment in Stripe: the credits come back off and the pin is returned.
   - For Plus: subscribe, check `ai_included = false` and that Studyboard AI is off, then switch to Pro in Manage Plan and check it comes back.

### Launch

```sql
-- Credits
update public.studyboard_config set value = 'true' where key = 'item_purchases';
-- Studyboard Plus
update public.studyboard_config set value = 'true' where key = 'plus_plan';
```
Set either back to `false` to hide it again. Credits and items people already have stay theirs.

### Owner Tools (SQL Editor only)

```sql
-- Bucks (needs supabase-bucks-grant.sql; supabase-bucks-grant-selftest.sql checks nobody else can run these)
select public.studyboard_grant_bucks('friend@example.com', 300, 'contest prize');    -- give 300 Bucks
select public.studyboard_grant_bucks('friend@example.com', -50, 'mistake');          -- take 50 back (never below 0)
select * from public.studyboard_bucks_of('friend@example.com');                      -- balance and the last 20 changes
-- (studyboard_grant_credits is the older name for the same thing and has the same locks.) Only the SQL Editor can run these:
-- the app's roles (anon, authenticated) and the server's service role have no access, and any request through the API is
-- refused, so a leaked service-role key can't give Bucks either. The note is saved in the ledger, which the person can read
-- for their own account, so keep it to something you're happy for them to see.
-- The Gifted Set (needs supabase-vip-accessories.sql): companion accessories only the people you give them to can see or wear.
-- Pieces: earmuffs, headband, dupatta, bandanahead, durag, glitterlocks, medusa, mustache, beard (or 'all'). Same locks as Bucks.
select public.studyboard_give_accessory('friend@example.com', 'glitterlocks');      -- give one piece ('all' gives the set)
select public.studyboard_take_accessory('friend@example.com', 'medusa');            -- take one back ('all' takes the set)
select * from public.studyboard_accessories_of('friend@example.com');               -- which pieces they have
select public.studyboard_give_item('friend@example.com', 'skin', 'winter');          -- a free collection, kept for good
select * from public.studyboard_credit_ledger order by created_at desc limit 50;     -- every change
select * from public.studyboard_credit_orders order by created_at desc limit 50;     -- every paid pack
-- Change a price (applies to the next purchase):
update public.studyboard_credit_item_prices set credits = 250, updated_at = now() where kind = 'skin';
-- A new pack: make a one-time price on the "Studyboard Credits" product in Stripe, then:
insert into public.studyboard_credit_packs (pack_id, credits, price_cents, stripe_price_id, label, sort) values ('credits_2800', 2800, 1999, 'price_...', '2,800 Credits', 5);
```
