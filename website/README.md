# Studyboard website

Plain HTML, CSS and JavaScript. No build step. Upload this whole folder to any static host (Cloudflare Pages, Netlify, GitHub Pages, S3...).

1. Edit `config.js` (Supabase URL, public anon/publishable key, app address, support email). Nothing in it is secret.
2. Search the pages for the highlighted placeholders (`support@YOUR-DOMAIN`, `YOUR NAME OR COMPANY`, ...) in `privacy.html` and `terms.html` and fill them in.
3. Serve it over HTTPS only. `_headers` carries the security headers for Netlify and Cloudflare Pages.
4. If your Supabase address is not `*.supabase.co` (a custom domain), add it to `connect-src` in the CSP meta tag of each page and in `_headers`.

Pages: `index.html` (landing, features, pricing), `account/` (sign in, sign up, reset, plan, buy, manage billing), `success.html`, `cancel.html`, `privacy.html`, `terms.html`.
The top bar is shared with the public /flashcards and /quizzes pages: its source is `siteHeader()` in `cloudflare/site/public-pages.js`, each page here carries a copy, and `tests/site-nav.test.js` checks they match. Its links are absolute (`/website/#pricing`), as the site is served with the website under `/website/`.
Links the app uses: `account/?plan=monthly|yearly&src=app` (sign in, then checkout starts by itself).
See PRO-PLANS-GUIDE.md in the main folder for the full owner steps.


## Look, downloads and fonts (new design)

- `assets/site.css` holds every style (the same colors, fonts and graph-paper background as the app, light and dark). No inline styles or scripts are used, because the pages have a strict Content-Security-Policy.
- `assets/fonts/` and `assets/fonts.css` are self-hosted copies of Lexend and Atkinson Hyperlegible Next (SIL OFL licenses included), so no outside font service is needed.
- `assets/logo-light.webp` and `assets/logo-dark.webp` are the wordmark for light and dark.
- **Installers:** open `config.js` and paste each link into `DOWNLOADS` (Windows, Mac Apple M-series, Mac Intel, Linux, App Store, Google Play). While a link is empty its button stays on the page and says "coming soon" when pressed. The home page detects the visitor's device and highlights the right one. To preview another device add `?os=` to the address: `windows`, `mac-arm`, `mac-intel`, `mac-unknown`, `linux`, `ios` or `android`.
- **Chrome extension:** `DOWNLOADS.chrome.store` is the extension's Chrome Web Store page. While it's set, the download section shows Google's "Available in the Chrome Web Store" badge linking to it. Google's rules: don't change the badge other than resizing, keep it linked to the listing, and remove it if the listing is ever taken down.
- **App Store:** `DOWNLOADS.ios.url` (or `appId`) is the iPhone and iPad app's App Store page. While it's set, the page shows Apple's "Download on the App Store" badge (`assets/app-store-badge.svg`, from developer.apple.com, unaltered and never shown under 40px tall). On a Mac it stays out of the top download area until the Mac app is on the App Store.
- **Edge and Firefox add-ons:** `DOWNLOADS.edge.store` and `DOWNLOADS.firefox.store` are the extension's Edge Add-ons and Firefox Add-ons pages. The extension card shows only the badge for the visitor's browser (Mozilla's "Get the Add-on" badge in `assets/firefox-addon-badge.svg` for Firefox), with the other stores as small links; Safari and phones see every badge.
- `VERSION` in `config.js` is the version number shown on the page.

## Screenshots of the real app

The home page shows real screens from the app (`assets/screens/`, light and dark, plus one image per theme). To refresh them after the app changes, run `node tools/capture-site-screens.js <folder> --scale 2` (Playwright and Chromium; it runs the app on a fixed date with made-up student data, with AI shown as switched on and no request made), then save the PNGs as WebP into `assets/screens/` (for example with Pillow, `Image.save(name + ".webp", quality=90, method=6)`; theme images at 1600x1000, the others at 2240x1400, so they stay sharp on high-density screens).

## Live theme tiles and companions (home page)

The nine theme tiles run the app's own scenes, and the companions are the app's own art and animation code. The files `assets/scenes-lib.js`, `assets/companions-data.js` and
`assets/companions-engine.js` are copies made from the app's source. They carry only the nine showcased themes' scenes (`SHOWCASE` in `scripts/theme-packs.js`) and only the
companions the page shows (`data-comp` in `index.html`): every other Pro scene and companion ships only as a server pack (THEME-PACKS.md in the repo root). To showcase another
theme, add it to `SHOWCASE` and its tile here. After the app's scenes or companions change, run `python3 tools/make-website-assets.py` from the repo root
and publish the new files. `assets/scenes.js` and `assets/companions.js` are the website's own code. They load the big files only when a tile or companion comes near the
screen, stop when it is off screen or the tab is hidden, and respect "reduce motion" (no movement, but companions still say a line now and then).

The tiles and the hero use real-interface pictures: `assets/screens/ui-<theme>-<light|dark>.webp` (the app's interface on a transparent background, with the scene and the companion taken out) and
`assets/screens/hero-*.webp`, plus `assets/tile-geo.js`, which says where the scene and the companion sit. Make them again with `node tools/capture-site-screens.js --overlays <folder> --scale 2`, convert the PNGs
to WebP, and copy the numbers from `geometry.json` into `tile-geo.js`. Only the companion on the first screen (the hero) speaks; the others just move.

## Test site (before the real site)

Every push to a branch other than `main` builds the whole site (the web app at `/` and this website at `/website/`) and puts it at an
unlisted test address, without touching the real site:

- **Test site:** https://test-studioso.connor-pelkmans.workers.dev/website/ (the app: https://test-studioso.connor-pelkmans.workers.dev/)
- **Real site:** https://studyboardapp.com, which only changes when something is merged into `main`.

How it works: the `studioso` Worker in Cloudflare has two Workers Builds triggers. The one for `main` runs `npx wrangler deploy` (the real
site). The second, "Test site (every branch except main)", runs `npx wrangler versions upload --preview-alias test`, which uploads a
preview version under the fixed `test` alias instead of deploying it. Each build also prints a one-off preview URL for that exact version.
Both are in Cloudflare: Workers & Pages, studioso, Settings, Build.

Good to know:
- The test address is the newest push to any non-`main` branch, so two branches pushed close together replace each other there.
- Test pages answer with `X-Robots-Tag: noindex`, so search engines leave them out. Anyone with the link can still open them.
- It uses the same Supabase project, server functions and accounts as the real site: signing in, buying, sharing and syncing there are real.
- Links in sign-in emails and Google or Apple sign-in return to the address Supabase allows (the real site) unless the test address is
  added to Supabase's Redirect URLs (Authentication, URL Configuration). Email and password sign-in works on the test site as it is.
- To publish: merge the branch into `main`. To turn the test site off, delete or pause the second trigger in Cloudflare.
