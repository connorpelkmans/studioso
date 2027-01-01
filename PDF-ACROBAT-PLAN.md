# Closing the Acrobat gap: strategy

Written December 31, 2026. Only phase 0 is built so far.

**Goal:** Studyboard covers every item on the Acrobat Standard and Pro list, except certified (certificate-based) digital signatures.

**Approach in one paragraph:** Tidy how files are saved first. Then switch on what's already built. Then add the tools that run on the student's device, which cost nothing per use. Signature requests come last, because they need a server, email, legal text and abuse protection that nothing else here needs.

## 1. Where things stand

| Feature | Today | Work left | Size | Phase |
|---|---|---|---|---|
| Removed text really gone | Done | | S | 0 |
| Batch / Action Wizard | Batch built, hidden (`PDT_BATCH = false`) | Switch on, then saved recipes | S, then M | 1, 3 |
| Sharing and review tracking | Peer Review built, off (`PEER_REVIEW_ON = false`). Group Review: groundwork only | Switch on; finish Group Review | S, then M | 1, 3 |
| OCR without AI | Done: seven languages on the device; Apple Vision in the iPhone app | More alphabets; a check on real phones | S | 1 |
| Editing locked PDFs | Done | | S | 1 |
| Dropbox, Box | None | Two adapters in `cloud-files` | M | 1 |
| Bates numbering | Headers and page numbers only | Numbering across files | S | 1 |
| Permanent redaction | Done (`99-pdf-redact.js`) | A check in Acrobat itself | S | 2 |
| PDF to Word | Done: tables, pictures, lists, links, columns, scans (`99-pdf-word.js`) | A check in Microsoft Word itself | S | 2 |
| PDF to Excel | None | Table finder and .xlsx writer | L | 2 |
| PDF to PowerPoint | None | .pptx writer | M | 2 |
| Excel to PDF | Can be viewed, not converted | Draw the grid to PDF | M | 2 |
| Non-Western letters | Become "?" in conversion | Fonts loaded when needed | M | 2 |
| Compare | Text only, versions of one file | Any two files, side by side | M | 3 |
| Measuring | None | New tool | M | 3 |
| Form fields and JavaScript | Text and tick boxes only | More types, rules, then scripts | M, then L | 3 |
| Accessibility | None | Checker, then tagging | M, then XL | 4 |
| PDF/A, PDF/X, preflight | None | Checker, then converters | M, then L | 4 |
| Request signatures | None | New service | XL | 5 |
| Bulk send, web forms, branding | None | Built on requests | L | 6 |

Sizes are relative: S is one contained change; XL is a project with several parts.

## 2. Rules for all of it

1. **On the device by default.** Files leave the device only for AI (with the existing notice), sharing, cloud storage and signature requests.
2. **Never say more than was done.** "Redacted" only after the check in 4.1 passes. "PDF/A" only for files our tests confirm. A drawn signature is never called certified.
3. **Library licences.** Studyboard is proprietary, so no AGPL code. That rules out Ghostscript and MuPDF unless a commercial licence is bought. Candidates to vet: qpdf and PDFium (permissive licences), Noto and Liberation fonts (open font licence).
4. **Don't slow the app.** `bundle/app.js` is already 16.6 MB and `99-pdf-edit.js` is 528 KB. New engines go in files loaded when first used, through the `lazy` list in `src/app.json` or `vendor/`. Heavy work runs in a worker so the page doesn't freeze.
5. **Keep the original.** Every tool saves a new version, as Edit does now. Redaction is the exception; see 4.1.
6. **Pro locks making, never opening.** This is the rule in PRO-PLANS-GUIDE.md. Safety fixes are free for everyone.
7. **Every platform.** New vendor files must also be copied by `prepare.js` and the iOS staging script, listed in THIRD-PARTY-NOTICES.md, and covered by a policy in `_headers` if they use WebAssembly.

## 3. Phases 0 and 1: safety, then what's nearly done

### Phase 0: save clean-up (done)

Words and pictures taken out with Edit Text, White-Out or Picture are now cleared from the saved file, not only from the page (`pdeSweep`, `pdeUnlist` and `pdeUntwin` in `99-pdf-edit.js`). When something covered is part of a picture or drawing, saving says it can still be found in the file. Removing those too is Permanent Redaction (4.1).

### Phase 1: switch on and connect

**PDF Batch.** Re-test each of its actions on phones and with large files, then set `PDT_BATCH` to true. Find out why it was hidden first; the code only says "for now".

**Peer Review.** Run `supabase-peer-review.sql` and the updated `supabase-lean.sql`, run its self-test, try it with two real accounts, then set `PEER_REVIEW_ON` to true. It already has reviewers, due dates, replies and comments marked Done, which covers most of Acrobat's review tracking.

**On-device OCR.** `01-ocr.js` already reads scans with Apple Vision or Tesseract. Recognize Text needs each line's width as well as its position. Both engines provide it, but `lines()` drops it.
- Offer "On This Device" as the default and "With AI" for handwriting and poor scans.
- Show how sure the reader was, and mark weak pages.
- Add languages as downloads. Only English is included now.

**Locked PDFs.** The bundled `pdf-lib-crypt` opens a protected file with the right password and refuses a wrong one. I tested both. Ask for the password, edit, then offer to protect the copy again. Respect a file's limits: if only the owner password allows editing, ask for that one.

**Dropbox and Box.** Add two adapters beside Google and Microsoft in `cloud-files/index.ts`, extend the provider check in `supabase-cloud.sql`, and reuse the existing folder browser and Watch a Folder. Using the server keeps Dropbox's and Box's scripts out of the app page.

**Bates numbering.** Extend `pdeHeaders` with a prefix, suffix, digit count, start number and position. Number across files in a chosen order, and save a list of which file has which range. Refuse to number a file twice without asking.

## 4. Phase 2: redaction and conversion

### 4.1 Permanent redaction

**Flow:** mark areas, search for words or patterns (emails, phone numbers, student numbers), review the list, apply, see the check result.

**What must be removed under each box**

| Content | How |
|---|---|
| Text, including hidden OCR text | `pdeStrip`, extended to text inside form objects |
| Pictures | Erase the pixels and save the picture again |
| Drawings | Remove shapes inside the box; turn the page into a picture if one only partly overlaps |
| Comments, links, form fields | Remove those that touch the box |
| Elsewhere in the file | Alt text, bookmarks, metadata, attachments and scripts, each listed for the student |

**Checks before it says "Redacted"**
1. Read the new file's text and look for the removed words.
2. Open every stream and look again.
3. Draw the page and confirm the boxes are solid.

If any check fails, offer **Redact as Pictures**: the page becomes an image, with OCR text added back outside the boxes.

**Two traps**
- Earlier versions in Files still hold the original. After redacting, offer to delete them, and warn that synced, shared and backed-up copies may remain.
- The gap left in a line can hint at a short word's length, so boxes should be rounded out rather than fitted to the letters.

### 4.2 Conversion

Build **one page reader** that all three exports use. It gives text blocks with fonts, columns, tables, pictures and reading order. The accessibility tagger in phase 4 needs the same thing.

- **To Word:** tables, pictures, lists, columns, links, headers and footers. Offer "Easy to Edit" (flowing text) and "Looks the Same" (positioned text).
- **To Excel:** find tables from ruled lines, then from aligned columns. Show the grid over the page so the student can fix it before saving. Numbers and dates become real values.
- **To PowerPoint:** one slide a page, with real text boxes and pictures. A page that's too complex becomes a picture.
- **Excel to PDF:** `01-office.js` already works out cells, formats and merges. Draw that to PDF with fit-to-width and repeated heading rows.
- **Languages:** download a Noto font the first time a script is needed. Arabic and Hebrew also need right-to-left layout, so test them separately from Chinese, Japanese and Korean.

**How to measure it:** collect about 60 PDFs you have the right to use (syllabi, papers, worksheets, slides, scans, bank-style tables). Score text kept, table cells correct and look. Run the same files through Acrobat once, so "as good as Adobe" is a number.

## 5. Phase 3: everyday Pro tools

**Compare any two files.** Choose two PDFs, see them side by side with scrolling linked, and step through changes. Match pages first, so one added page doesn't mark the rest as changed. Add picture changes by comparing drawn pages. Save the result as a PDF report.

**Measuring.** Set the scale by drawing over a known length or typing a ratio such as 1:100. Measure distance, perimeter and area, snapping to lines in the drawing. Save as standard PDF measurement comments so Acrobat shows them too. Export the list as CSV. Lab, geography, architecture and engineering students are the audience.

**Recipes (Action Wizard).** A recipe is a saved list of Batch steps, for example: recognize text, header, shrink, protect. Include starters such as "Ready to Hand In" and "Shrink for Upload". Add a dry run, a report for each file, and Stop. Passwords are asked for each time and never saved in a recipe.

**Forms, in three steps**
1. **More field types:** dropdowns, radio buttons, dates, required fields and tab order.
2. **Rules without code:** totals, averages, number and date formats, show or hide. Save them as the standard form functions Acrobat understands.
3. **Scripts:** run a PDF's own JavaScript only in a sealed sandbox, with no network, files or access to Studyboard. Off for each PDF until the student allows it, with time and memory limits. PDF.js has a sandbox to evaluate. It must never run in the app page.

Step 2 covers most student needs. Step 3 carries the most security risk of anything on the device, so it needs its own security review.

**Group Review.** Finish GROUP-REVIEW.md: legal text, database rules, sharing screen and two-browser tests. Peer Review now covers sending your own work; this covers a class reading the same file.

## 6. Phase 4: accessibility and standards

### Accessibility
1. **Checker.** Title, language, tags, reading order, headings, alt text, table headers, field labels, contrast and bookmarks. Each result says Pass, Fail or Check Yourself, because software can't judge whether alt text is good.
2. **Simple fixes.** Set the title, language, field labels and alt text. AI may suggest alt text; the student approves it.
3. **Tagging.** Use the page reader from 4.2 to add headings, lists, tables and reading order. Let the student correct them on the page.
4. **Keep existing tags.** Test that Studyboard's own editing doesn't damage tags already in a file. Do this early, as edits may be harming them now.

### PDF/A, PDF/X and preflight
- **Preflight report first:** missing fonts, low-resolution pictures, colour types, transparency, page boxes, and anything PDF/A bans. It's useful alone for posters and portfolios.
- **PDF/A-2b next:** embed fonts, add a colour profile and metadata, and remove scripts and encryption. This is what archives and thesis offices usually need; check a few universities' rules before choosing the level.
- **PDF/X-4 last:** needs bleed and trim boxes and a print colour profile. Full RGB to CMYK conversion needs a colour engine, so leave PDF/X-1a until someone asks.

**Proof:** run [veraPDF](https://verapdf.org/home/) in automated tests. It checks PDF/A and PDF/UA. It's a Java program, so it can't run in the app. It doesn't cover PDF/X, which needs another checker or a print shop's test.

## 7. Phases 5 and 6: signature requests

These are ordinary electronic signatures: a drawn or typed name plus a record of who did what and when. They are **not** certificate-based, and the app must say so.

### How a request works
1. The sender uploads a PDF, places fields for each person and sets the order and a deadline.
2. Each person gets an email with a private link. No account is needed.
3. They agree to sign electronically, fill in their fields, and sign or decline.
4. The server locks the final PDF, adds a signing record page and emails everyone a copy.

### What to build

| Part | Plan |
|---|---|
| Database | `sign_requests`, `sign_recipients`, `sign_fields`, `sign_events`, with row-level security |
| Files | A private bucket and short-lived links. The original can't change after sending |
| Signing page | A small separate page with its own strict policy, not the 16.6 MB app |
| Links | Long random tokens, stored only as hashes, that expire and can be cancelled. Optional emailed code |
| Final PDF | Made on the server from the stored original, never accepted from a browser |
| Record | Events can only be added, each linked to the one before by hash. The final file's SHA-256 is kept |
| Email | A sending service on your own domain. The current setup guide covers sign-in emails, including free tiers of about 100 to 500 a day, which bulk sending would exceed |
| Tracking | Sent, delivered, opened, signed, declined, expired; reminders and cancel |

### Legal and safety gate
Nothing in this phase launches until these are done:
- **A lawyer reviews** the consent wording, terms, record keeping and privacy policy. US rules look for intent and consent, and exclude documents such as wills and some family law papers ([Adobe's US summary](https://helpx.adobe.com/hu/legal/esignatures/regulations/united-states.html)). Canada, the EU and the UK have their own rules.
- **Under-18s.** Decide whether they can send or sign. I recommend senders be 18 or over at first.
- **Phishing.** Fake "please sign" emails are the biggest risk. Require verified senders, limit new accounts, scan files, block custom message links at first, and put Report on every email and signing page.
- **Privacy.** Decide how long files, IP addresses and records are kept, and what happens when an account is deleted while others hold signed copies.

### Phase 6: built on top
- **Bulk send:** a CSV of names and emails, checked before sending. Each person gets their own copy. One table tracks them all, with Remind Unsigned and a ZIP of finished files.
- **Web forms:** publish a fillable PDF as a link. Responses go in a table with CSV export and an optional signature. Add bot checks, a closing date and a response limit. Warn against asking for passwords, card numbers or government ID.
- **Branding:** logo, colour and sender name first, then `studyboardapp.com/sign/your-name`. A customer's own domain comes last, as each needs verification and a certificate. Always show "Sent with Studyboard", and block names that copy well-known organisations.
- **No cap:** promise no monthly cap for normal use, with a published fair-use limit. Truly unlimited sending invites spam.

**Test the demand first.** Offer signing to clubs, student leaders and tutors as a small beta: one sender, one to five signers. Build phase 6 only if they come back to it.

## 8. Plans and pricing (suggested)

| Free | Pro | Possible paid add-on |
|---|---|---|
| Save clean-up, on-device OCR for a few pages, accessibility checker, signing something you were sent | Every on-device tool, Dropbox and Box, a small number of signature requests | Bulk send, web forms, branding, custom domain |

On-device tools cost almost nothing to run. Email, storage, scanning and support for signature requests do, so don't fold bulk sending into Pro's price before the beta shows what it costs.

## 9. Testing and release

- **Every tool:** unit tests on the engine, a browser test, and a check that the result opens in Acrobat, Preview, Chrome and Edge.
- **Damaged and hostile files:** huge pages, broken structure and deeply nested objects must fail safely.
- **Phones:** set page and size limits on older iPhones first, as memory runs out there soonest.
- **Security review:** before redaction, form scripts and signature requests are released.
- **Switches:** each tool ships off, is tried on your account, then goes to everyone. Server features also need a switch that works without an app update.

**Done means**

| Area | Target |
|---|---|
| Redaction | No removed word found in any stream, across the whole test set |
| OCR | At least 98% of letters right on clean printed scans |
| PDF to Excel | At least 95% of cells right on ruled tables, 85% on unruled |
| PDF/A | Every exported test file passes veraPDF |
| Signing | No way to change a sent document, shown by an outside security test |

These are starting targets. Adjust them once the first results are in.

## 10. Order and dependencies

```
0 Save clean-up
└─ 1 Switch on: Batch, Peer Review, OCR, locked PDFs, Bates, Dropbox and Box
   ├─ 2 Redaction (needs 0)
   ├─ 2 Page reader ─ Word, Excel, PowerPoint ─ 4 Tagging
   ├─ 3 Compare, Measuring, Recipes (needs Batch), Forms
   └─ 4 Checker, Preflight ─ PDF/A ─ PDF/X
5 Signature requests (needs the legal gate) ─ 6 Bulk, web forms, branding (needs the beta)
```

If time is short, stop after phase 2. That covers what students are most likely to use. Bates, PDF/X, bulk send and custom domains serve offices more than students.

## 11. What only you can do

1. Create the Dropbox and Box developer apps and get them approved.
2. Run the Peer Review SQL on the live database.
3. Choose and pay for an email service on your domain (phase 5).
4. Hire a lawyer for signing, and an outside security tester before it launches.
5. Decide on senders under 18, how long records are kept, and what goes in Pro.

## 12. Main risks

| Risk | Answer |
|---|---|
| "Redacted" text is recovered | The three checks in 4.1, and pictures as the fallback |
| Signing is used for phishing | Verified senders, low limits, scanning, Report, a server switch |
| Conversion disappoints | Publish nothing as "exact"; measure against Acrobat first |
| Tagging takes far longer than planned | Ship the checker and simple fixes alone |
| The app gets slower | Separate files, workers, and a size check in the tests |
| Too much for one person to support | Stop points after phases 2 and 4 |
