# Themes waiting for a later update

These are finished but **not in the app**: nothing in `src/`, `bundle/`, `stills/` or `pack-src/` knows about them. `LATER.txt` lists them, and
`tools/insert-theme-batches.py` leaves the ones listed there out unless they're named.

| Style Shop category | Theme | id |
|---|---|---|
| Free | Marigold, Olive | `marigold`, `olive` |
| Scenes | Lighthouse Watch, Honey Hive | `lighthouse`, `beehive` |
| Fields | Flight Deck (aviation), Backstage (theatre) | `aviation`, `theatre` |
| Seasons | April Showers, First Frost | `showers`, `firstfrost` |
| World | Peru, Australia | `peru`, `australia` |
| Hobbies | Model Railway, Skate Park | `railway`, `skatepark` |
| New Ideas | Little Submarine, Night Market | `submarine`, `nightmarket` |
| Founders | Camelot (Founders only), Cloud Kingdom (Founders and Early Supporters) | `camelot`, `cloudkingdom` |

(`snowriver` and `pointgrey` are older themes that were taken out of the app.)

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
| `free.js`, `free.css` | a free colour's theme entry (Marigold, Olive), instead of all the scene files |
| `founder-scene.js`, `founder.json`, `founder.css`, `acc.js` | a Founder theme's scene, who gets it, and its five wardrobe pieces |

## Releasing one

1. Take its id out of `LATER.txt`, then `python3 tools/insert-theme-batches.py <id>`. This puts every file above where it belongs. It can be run again safely.
2. `node tools/companion-neck-fit.js --write` (about a minute): how scarves and bow ties sit on the new companions.
3. Founder themes: `node scripts/founder-scenes.js`.
4. `node scripts/csp.js`, then `ONLY=<id>,<id> node scripts/theme-stills.js` for the still pictures, then `node scripts/csp.js` again.
5. Look at it: `node tools/theme-sheet.js <id> --out <folder>` draws everything the theme comes with; `node tools/theme-shots.js <id>` shows it in the app.
6. Update the counts that tests keep on purpose: `tests/concept-map-packs.test.js` and `tests/concept-maps.e2e.js` (number of styles),
   `tests/theme-visibility.e2e.js` (which themes show in each category, and 14 free colours), `tests/theme-packs-bundle.test.js`. Then run the whole test suite.
7. Add any new recordings to `sounds/CREDITS.md` (all are CC0; each `sound.py` names the ones it uses).
8. Founder themes also need the server to know them **before** the app ships them, or members can't open them:
   - `EXCLUSIVE` in `supabase-functions/theme-pack/index.ts`: `camelot: "founder"`, `cloudkingdom: "early"`, then deploy the function.
   - `studyboard_exclusive_kind` in `supabase-founder-themes.sql`: the same two; and in `studyboard_exclusive_block` add their wardrobe
     prefixes, `cm` and `ck`, to `'^(cg|dp|at)-'`. Then run that file.
9. Pro themes are served from the private `theme-packs` storage, so the packs have to be uploaded with the release (see `THEME-PACKS.md`).
10. New Pro themes show in the Style Shop as soon as they're inserted. To hold one back, add its id to `HIDDEN_THEMES` in `src/js/20-scenes-visible.js`.
