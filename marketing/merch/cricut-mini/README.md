# Studyboard sticker sheets for Cricut Print Then Cut

Each version is a full page, as a pair of files:
- `*-PRINT.png`: what gets printed (solid white page, 300 dpi). Logos and studyboardapp.com are printed; only the stickers are cut.
- `*-CUT.svg`: the cut lines (one per sticker, plus the page outline for lining the two files up).

| Version | Page | Sheets per page | On each sheet |
|---|---|---|---|
| `trio-2.5in-bookmark` (current pick) | 6.75 x 9.25 in | 2 bookmark sheets, 3.375 x 9.25 in | Printed logo, Mochi, Packy and Sum as 2.5 in stickers, printed studyboardapp.com |
| `logo-mochi-packy-sum` | 5.11 x 8.85 in | 2 | Logo sticker + Packy, Mochi, Sum, each 1.5 in tall |
| `logo-6-companions` | 6.5 x 9 in | 4 | Logo sticker + all six companions, each 1 in tall |

In Design Space: upload the PNG as a Print Then Cut image and the SVG as a cut image, set both to the page size in the table,
Align > Center, select both and Attach, then Make It. Trim the page into sheets along the grey lines.

Rebuild: `node marketing/merch/_build/render-strip.js` (bookmark) or `render-mini.js` (the others).
