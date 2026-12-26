# Themes waiting for a later update

These are finished but **not in the app**: nothing in `src/`, `bundle/`, `stills/` or `pack-src/` knows about them. `LATER.txt` lists them, and
`tools/insert-theme-batches.py` leaves the ones listed there out unless they're named.

| Style Shop category | Theme | id |
|---|---|---|
| Scenes | Dino Valley, Honey Hive, Blanket Fort | `dinovalley`, `beehive`, `blanketfort` |
| Fields | Flight Deck (aviation), Backstage (theatre), Vet Clinic | `aviation`, `theatre`, `vetmed` |
| World | Peru, Australia, United Kingdom | `peru`, `australia`, `uk` |
| Hobbies | Model Railway, Skate Park, Match Day (soccer) | `railway`, `skatepark`, `soccer` |

**Archived**, kept here but not planned for any update: the free colours Marigold, Olive and Onyx (`marigold`, `olive`, `onyx`, all finished), and
`snowriver` and `pointgrey`, older themes that were taken out of the app.

## What's in a theme's folder

| File | What it is |
|---|---|
| `PITCH.md` | the idea: scene, loop, finish moment, companions |
| `scenes.js`, `engines.js` | the scene (light, dark, computer, phone) and its animation |
| `maj.js` | the theme's colours, card style, completion burst and shop text |
| `tp.js`, `tp.css` | its collection: 8 stickers, 2 pins, a flashcard style |
| `comp.js` | its three companions |
| `sets.js` | its Signature Set (a four-piece outfit) |
| `calc.js`, `cmap.js` | its calculator and its concept map style |
| `sounds.json` | its two Focus sound mixes (light, dark) |
| `sound.py`, `sound.mp3` | its completion sound, and how it's made (`python3 tools/make-theme-sounds.py <id>`) |
| `stills/` | pictures of the scene and companions |
| `free.js`, `free.css` | a free colour's theme entry (Marigold, Olive, Onyx), instead of all the scene files |

## Releasing one

1. Take its id out of `LATER.txt`, then `python3 tools/insert-theme-batches.py <id>`. This puts every file above where it belongs. It can be run again safely.
2. `node scripts/csp.js` first (it builds the app), then `node tools/companion-neck-fit.js --write` (about a minute): how scarves and bow ties sit
   on the new companions. In the other order the new companions are left out without a warning. Then `node scripts/csp.js` again, and
   `node tools/companion-fit.js <id> --out <folder>` tries every accessory in the shop on them.
3. `ONLY=<id>,<id> node scripts/theme-stills.js` for the still pictures, then `node scripts/csp.js` again.
4. Look at it: `node tools/theme-sheet.js <id> --out <folder>` draws everything the theme comes with; `node tools/theme-shots.js <id>` shows it in the app.
5. Update what two tests keep on purpose. With all twelve in:
   - `tests/concept-map-packs.test.js`: 103 styles become 115, and 83 themes become 95.
   - `tests/theme-visibility.e2e.js`: add the ids to `VISIBLE` (`world`, `majors`, `hobby`); with access, World is 14 (was 11) and Fields is 22 (was 19).
   With fewer than twelve, count only the ones released. With these numbers all the theme tests passed on a trial build of the twelve
   (26 December 2026). Then run the whole test suite.
6. Add any new recordings to `sounds/CREDITS.md` (all are CC0; each `sound.py` names the ones it uses).
7. Pro themes are served from the private `theme-packs` storage, so the packs have to be uploaded with the release (see `THEME-PACKS.md`).
8. New Pro themes show in the Style Shop as soon as they're inserted. To hold one back, add its id to `HIDDEN_THEMES` in `src/js/20-scenes-visible.js`.

## Good to know

- Each folder's `stills/` holds the pictures step 3 makes, so they can be compared: `scene-<id>-l.webp` is `stills/scene/<id>-l.webp`, and so on.
- In light mode the selected sidebar icon is hard to see on most themes with their own colours, these twelve included. The cause is in the app:
  `skinVars()` in `src/js/01-style-shop.js` sets `--nav-hi` only for plain colour themes. Setting it for every theme fixes these as well; nothing in
  the theme folders has to change.
- Every accessory in the shop was tried on the 36 companions. Accessories added after December 2026 need another look (step 2).
