# Pro Content Packs

**Rule: Pro content ships as a server pack from now on.** A Pro theme's animated scene, its companions' art and its sounds are never
part of the app (bundle/, index.html, sounds/, the desktop and phone apps, the website). Each Pro theme is a pack that the server hands
out only to an account allowed to use it. Free content (the plain-colour themes, their companions, the app's own sound effects) stays
in the app. Anything new that is Pro-only goes into a pack the same way: add it to `scripts/theme-packs.js`, never to `src/app.json`.
`tests/theme-packs-bundle.test.js` fails if Pro content reaches the app.

## What is in a pack

| Pack | Contents | Made from |
|---|---|---|
| `<theme>` (one per Pro theme, 104) | the theme's scene code (the part of the scene library it needs), its companions' art and lines, its completion sound | `src/js/20-scenes-lib.js`, `src/js/98-comp-*.js`, `pack-src/sounds/theme/` |
| `sfx` | the animation event sounds every Pro scene uses | `pack-src/sounds/ev/` |

`node scripts/theme-packs.js` (also run by `node scripts/csp.js`) writes them to `theme-packs/<id>/<sha256>.json` with a
`manifest.json`. `theme-packs/` is made from the source and isn't committed.

What the app keeps for Pro content: each pack's id and SHA-256 (in index.html's start-up script), each Pro companion's name and
where things sit on it (no art), and still pictures (`stills/scene/<theme>-l|d.webp` for the Style Shop, `stills/comp/<id>.webp`
for the companion lists). Make the pictures again after changing a scene or a companion: `node scripts/theme-stills.js`, then
commit `stills/`.

**A living scene has to draw in the background worker.** Its scene function fills `ANIM` with the data its engine needs, and that data
is copied to the worker, or made again there when it holds something that can't be copied (a function). So a scene must come out the same
every time it's made: use the seeded `rnd()`, never `Math.random()` or the time. `node tests/scene-worker.e2e.js` checks every scene.

## How the app gets a pack (src/js/20-packs.js)

1. It asks the `theme-pack` edge function for the pack, by id and the SHA-256 it was built with. The function checks the account
   and answers with a 2-minute signed link to the pack in the private bucket and a grant signed with `ENT_SIGNING_KEY` (Ed25519, the
   same key as the plan tokens) saying what kind of access it is and until when.
2. It checks the grant's signature (`PLAN.verifyPack`) and the pack's SHA-256 against its own list before running anything. The
   pack's script runs as an inline script that the page's Content-Security-Policy allows by its hash (`scripts/csp.js` adds every
   pack's hash; `prepare.js` adds them to the desktop app's policy). No `unsafe-eval`, no new hosts: the only policy change is those
   hashes. The scene's worker is built from the checked script (`worker-src blob:`, as before).
3. A pack an account may keep (kind `full`) is kept on the device (IndexedDB `studyboard-packs`, by account) and works offline.
   When a signed plan check says the account no longer has Pro, everything kept for Pro is dropped (a theme bought with credits
   or a Founder's own theme stays), in every open tab. Signing out deletes it. In the iPhone and desktop apps the sign-in comes
   from the keychain a moment after start; until it does, the account from last time stands in (`PLAN.standIn`), only to show
   what that account keeps on the device, so a Pro theme doesn't flash the plain one. The server is asked only once signed in,
   and if the keychain says nobody is signed in, the kept pack goes at once.
4. If a pack can't be had (offline with nothing kept, the server down, refused, slow, or a pack that fails its check), the
   free theme shows with one quiet note, and it is tried again later (at once when the plan changes or the device comes online).

## Who gets a pack (supabase-functions/theme-pack)

The same rules as the app:

| Who | Pack |
|---|---|
| Pro, Studyboard Plus, lifetime, a grant (lite too), the free weeks (welcome, checkout and store trials), promo codes | yes (kept on the device) |
| a theme bought with Studyboard Credits, a Founder's own theme | yes, that theme (kept) |
| Pro ended in the last 3 hours (the app's style grace for the rest of that session) | yes, not kept |
| a holiday theme, on the holiday and the day before it, or the first two days of Lunar New Year, Ramadan and Hanukkah (the student's own date) | everyone, guests too (kept until then with an account). Moving holidays are listed by year up to 2030, in `src/js/01-holiday-themes.js` and in the function |
| the paywall off | everyone |
| free accounts | no, except 3 counted 5-minute previews of Pro collections, ever (the same person under any of their accounts) |
| guests (no account) | no, except 3 previews a month for one device on one network (and at most 9 a month from one network) |
| hidden themes | also need `studyboard_theme_access.all_themes` |

A preview's pack lives only in memory and goes when the server's 5 minutes are up (changing the device's clock doesn't move it).
Requests are limited to 90 an hour for each account (or network, for guests).

## Owner steps

Do these once, in this order, before releasing a version built from this code. Nothing here has been applied yet.

1. **SQL.** In the Supabase SQL Editor, run `supabase-free-runs-hardening.sql` if you haven't (it gives the stable owner key for each
   person), then `supabase-theme-packs.sql` (the preview counts). Both are safe to run again.
2. **Deploy the function.** `supabase functions deploy theme-pack --no-verify-jwt` (it checks the sign-in itself, so guests can
   ask for a preview with the publishable key). It uses the secrets entitlement-token already has: `ENT_SIGNING_KEY`, plus
   `SUPABASE_URL`, `SUPABASE_ANON_KEY` and the service role key, which Supabase provides.
3. **Upload the packs.** Build (`node scripts/csp.js`), then
   `SUPABASE_URL=https://<project>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service role key> node scripts/upload-theme-packs.mjs`.
   It makes the private bucket `theme-packs` if it isn't there (check it shows as private under Storage) and uploads the packs and
   `manifest.json`. Do this for every release, **before** the new app goes out: an app asks for the exact packs it was built with,
   and older versions stay in the bucket for apps that haven't updated.
   The "Upload theme packs" workflow does this by itself: on a push to main, after each merge Auto-merge makes, and every 3 hours
   (it needs the `SUPABASE_ACCESS_TOKEN` and `SUPABASE_PROJECT_REF` Actions secrets). Run it from the Actions tab to upload now.
4. **Check.** Sign in as a Pro account and wear a Pro theme; sign in as a free account and start a preview (3 left becomes 2).
5. **Optional, monthly:** `select public.studyboard_prune_theme_previews();` clears guests' old preview counts.

If the function isn't deployed or the packs aren't uploaded, nobody loses anything but Pro themes: everyone sees the free theme
with a note, and Pro themes come back once the packs are there.

## Files

- `scripts/theme-packs.js`: splits the scene library and companions into packs; `--website` writes the website's showcase copies
  (only the 9 themes on the home page and the companions it shows)
- `scripts/theme-stills.js`: the still pictures; `scripts/upload-theme-packs.mjs`: the upload
- `src/js/20-packs.js` (the app's side), `src/js/20-scenes-load.js`, `src/js/20-scenes.js`, `src/js/98-companion.js`, `src/js/01-sfx.js`
- `supabase-functions/theme-pack/index.ts`, `supabase-theme-packs.sql`
- Tests: `tests/theme-packs-bundle.test.js`, `tests/theme-packs-split.test.js`, `tests/theme-packs-sql.test.js` (needs a local
  Postgres), `tests/theme-packs.e2e.js`, `supabase-functions/tools/test-functions.mjs` (the theme-pack cases)

### Founder and Early Supporter themes

City of Gold, Dragon's Peak and Atlantis are packs like the others, marked `exclusive` (`"founder"` or `"early"`) in `manifest.json`. The theme-pack function gives them only to accounts `studyboard_exclusive_ok` says are members (`supabase-founder-themes.sql`), never for Pro, a preview, a guest or with the paywall off. Their scenes are SVG drawn at build time with the member's number filled in when the scene is drawn (`SBEARLY.plaque`). They come from `pack-src/founder-scenes/` through `scripts/founder-scenes.js`.
