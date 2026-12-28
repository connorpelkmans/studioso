# The shinier themes (December 2026)

In December 2026 the bright shine on leaves, fruit, glass, metal and other smooth things was toned down in most of the themes. This folder keeps the versions from before that, so any theme can have its shine back.

| File | What it is |
| --- | --- |
| `20-scenes-lib.js.gz` | The complete drawings of all themes, as they were just before the shine was toned down (every other fix of that round is already in it) |
| `founder-scenes/*.js.gz` | The same for City of Gold, Dragon's Peak and Atlantis, which are drawn from their own files |
| `edits/<theme>.json` | What changed in that theme: a short description and each place as `[shinier, calmer]` |
| `restore.js` | Puts the shinier version of a theme back, or takes it off again |

## Putting one theme's shine back

```
node design-history/shinier-themes-2026-12/restore.js                  # the list of themes
node design-history/shinier-themes-2026-12/restore.js shiny brazil     # one theme (or several, or "all")
node scripts/founder-scenes.js
node scripts/csp.js
node scripts/theme-packs.js
ONLY=brazil node scripts/theme-stills.js                               # its pictures in the Style Shop
ONLY=brazil FORCE=1 node scripts/theme-loops.js                        # its moving preview
```

`restore.js calm brazil` goes back to the calmer version.

If a theme has been redrawn since, `restore.js` says so and leaves it alone. Then unpack the full copy to look the old drawing up:

```
gunzip -c design-history/shinier-themes-2026-12/20-scenes-lib.js.gz > /tmp/shinier-lib.js
```
