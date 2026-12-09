# Google product logos

Google's own Google Docs product logo, downloaded unchanged from Google's branding CDN:

`https://www.gstatic.com/images/branding/productlogos/docs_2020q4/v12/192px.svg` → `docs_2020q4_192px.svg`

It's © Google. Studyboard uses the Google Docs API (Writing Studio's linked doc) and Google Drive, and shows the logo only to say
that a button or link works with Google Docs, as Google's API branding guidelines allow for apps that integrate with its products.
(The Google Drive logo, also Google's own, is in `src/js/01-notes.js` as `BRAND_LOGO.gdrive`.)

`node scripts/gen-g-icons.js` embeds it, byte for byte, in `src/js/01-g-icons.js`; `tests/g-icons.test.js` checks the two match.

Rules Studyboard follows:

- Full color, unaltered: never recolored, cropped, stretched, animated or redrawn. Shown on a light, plain background.
- Only on a button or link that opens, makes or exports to Google Docs, beside the product's full name ("Google Docs").
- Never as Studyboard's own branding, never larger or more prominent than Studyboard's name, never in a sentence, and never in a
  way that suggests Google sponsors or endorses Studyboard.
- Replace it when Google updates the logo.
