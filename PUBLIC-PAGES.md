# Public Flashcards and Quizzes (studyboardapp.com/flashcards and /quizzes)

Students can **publish** a shared deck or quiz. It then gets its own public page that anyone can open and search engines can list, like a Quizlet set page. The pages are built on the server (the website's Cloudflare Worker), so Google sees every card and question in the page itself.

## What's live once it's deployed

| Address | What it is | Indexed by Google? |
|---|---|---|
| `/flashcards` and `/quizzes` | Search box, popular courses, newest sets, pages 2, 3... | Yes |
| `/flashcards/course/biol-201` | Every published set for one course code ("BIOL 201 Flashcards and Study Sets") | Once it has 2 sets, see below |
| `/flashcards/school/ubc` | Every published set for one school, by subject (schools in `SCHOOL_SHORT`) | Once it has 5 sets |
| `/flashcards/school/ubc/math-101` | One school's sets for one course, the page meant to rank for "UBC MATH 101 flashcards" | Once it has 3 sets |
| `/flashcards/cell-biology-basics-abcd1234` | One set: all terms and definitions, a Study Flashcards mode, Add to Studyboard | Yes |
| `/quizzes/cell-quiz-abcd1234` | One quiz: every question, the answers behind Show answer, Take the Quiz in Studyboard | Yes |
| `/flashcards?q=...` | Search results | No (search engines prefer that internal search pages stay out) |
| `/sitemap-public.xml` | Every published page, rebuilt on request (cached for an hour) | Listed in `robots.txt` |

**Thin pages stay out of Google.** A course page with one set repeats that set's own page, and hundreds of those make the whole site look thin. Below the minimums (`COURSE_MIN`, `SCHOOL_COURSE_MIN` and `SCHOOL_MIN` in `cloudflare/site/public-pages.js`) a page still works for visitors and passes on its links, but is marked `noindex` and left out of the sitemap. It joins by itself once enough sets are published. To keep a one-set course page that already gets impressions in Search Console, add its course key to `KEEP_COURSES`, such as `"BIOL201"`.

Every page has:
- a unique title that starts with what students call the school, such as "UBC CPSC 110 Review: Recursion Flashcards | Studyboard" (short names are in `SCHOOL_SHORT`, `cloudflare/site/public-pages.js`)
- a description made from the first terms
- a canonical address; renamed sets redirect to their new address
- breadcrumbs, and links to related sets from the same course
- Google's structured data for flashcards (schema.org `Quiz` with `Flashcard` questions) and for practice questions (`Multiple choice`, `Checkbox`, `Short answer`), which is the format Quizlet uses

Set pages are cached at Cloudflare's edge for 15 minutes (lists for up to an hour), so most visits never reach Supabase. Publishing, updating, changing the colour or icon, and unpublishing in the app clear the cached copies at once (POST /flashcards/refresh).

In the app:
- A deck's or quiz's Share sheet has **Publish to Studyboard Flashcards** (or **Quizzes**). It asks first, then shows the public address.
- A deck's page has a **Publish** button: it asks for your school first (filled in from your Brightspace, Canvas or Blackboard connection, or searched from the list of about 10,000 real universities and colleges; the server refuses any other), shows what will be public, then shares and publishes the deck in one step. The school shows on the page.
- **High schools** work like on Quizlet: pick yours from the list (US, Ontario and BC). A published page shows only "High school, <province or state>", never the school's name. **Age:** everyone gives a birthday once, and accounts are for people 13 and older only: an under-13 birthday is refused and the account deleted. Publishing still checks the age on the server as a second guard.
- Publishing also needs a **username** (picked at sign-up, or asked for once). Pages show the maker as @username. Usernames are unique and checked on the server against rude and hateful words, including look-alike spellings.
- Flashcards and Quizzes have an **Explore** button that opens the public pages.
- Limits: at least 4 cards or 3 questions, and up to 100 published per account. People suspended from groups can't publish.
- A page shows the *shared copy*, so **Update Shared Copy** also updates the public page within the hour.

**Course setup offer.** A UBC course page (`SETUP_SCHOOLS` in `cloudflare/site/public-pages.js` lists the schools) has one card under its first paragraph: **Sync With Canvas** (`/?setup=ubc.ca/BIOL121&sync=canvas`) and, smaller, **Use my syllabus instead** (`&syllabus=1`). The app (`src/js/97-course-setup.js`) shows the course and its sets, adds them after a tap (never twice, no account needed), then opens Connect Canvas or the syllabus reader. A Canvas sync finds the course by its code, so it isn't added twice. Once the course has due dates, its page offers a study group with those dates and sets already in it. The card isn't a heading and is kept out of search snippets.

**Flip through and keep.** *Flip Through Here* on a flashcard page has **Got It** and **Still Learning** under each card (keys 2 and 1). After the last card it says "You knew 9 of 15" and offers to save the ones missed: `/?keep=<code>&r=<marks>`, one mark per card in the page's order (1 knew, 0 missed, - not marked, the first try counts). The app adds the deck in its course with the missed cards due today and opens it, with no account and no tour (`src/js/97-course-setup.js`, with an Undo). If the set has changed since, the marks are dropped and the set is added as new. The section is `data-nosnippet` and hidden until opened, so search engines read the page as before.

## What you need to do

1. **Supabase:** run `supabase-schools.sql`, then `supabase-schools-2.sql` and the four `supabase-schools-hs-*.sql` files, one per query (the list of real schools and high schools, once) and `supabase-usernames.sql`, then `supabase-sharing.sql` again (SQL Editor > New query > paste > Run), then `supabase-lean.sql`. It adds publishing, the search index and the public read functions. It is safe to run again.
2. **Deploy the website as usual.** The new routes are in `wrangler.jsonc` (`run_worker_first`), and the public key the pages read with is in `vars`. Nothing secret is added.
3. **Check it:** open `https://studyboardapp.com/flashcards`. Publish one of your own decks with 4+ cards, then open its page and `https://studyboardapp.com/sitemap-public.xml`.
4. **Google Search Console** (https://search.google.com/search-console):
   - Add the property `studyboardapp.com` as a **Domain** property, and verify it with the DNS TXT record Google gives you. Add the record in Cloudflare DNS.
   - Under **Sitemaps**, submit `https://studyboardapp.com/sitemap-public.xml` and `https://studyboardapp.com/sitemap.xml`.
   - Use **URL Inspection** on `/flashcards`, one course page and one set page, then **Request indexing**.
   - Check **Enhancements** after a week or two. Google lists the flashcard and practice-question markup there if it accepts it.
5. **Bing Webmaster Tools** (https://www.bing.com/webmasters): **Import from Google Search Console**. This also covers DuckDuckGo and Yahoo, which use Bing. **To do later (noted 2026-12-31, not done yet):**
   - After the import, check **Sitemaps** lists `https://studyboardapp.com/sitemap.xml` and `https://studyboardapp.com/sitemap-public.xml` (the flashcard pages).
   - In **URL Inspection**, request indexing for `/flashcards/school/ubc/biol-121` and the other top UBC course pages.
   - Optional, needs building: IndexNow, so the site tells Bing by itself when a set is added or changed.
6. **Test the markup:** paste a set page's address into https://search.google.com/test/rich-results.

## How to get to "alongside Quizlet"

Search engines rank pages that many people find useful, and Quizlet has millions of sets and years of links. A new site wins on **specific course pages first** ("BIOL 1001 uOttawa flashcards", "CHEM 210 midterm review"), then broader topics. In order of impact:

1. **Content.** Get real sets published for real course codes, starting with your own courses and your school's busiest first-year courses. Twenty good sets for one course beat one set for twenty courses: the course page becomes the best answer for that course code. Ask friends, group members and TAs to publish their decks.
2. **Links.** Share course pages (not the home page) where students already are: course Discords, subreddits (`r/<school>`), student society sites and club newsletters. Each link from a real site helps every page under it.
3. **Make publishing the default habit.** After someone shares a deck, suggest Publish. Students who find a set on Google land in Studyboard, make their own, and publish too.
4. **Freshness and quality.** Updated sets keep their `lastmod` current in the sitemap. Thin sets (fewer than 4 cards) are never published. Reported sets hide themselves after 3 reports (`share_reports`; see the header of `supabase-sharing.sql` for how to review them).
5. **Patience.** New domains usually take 1–3 months to rank for anything competitive. Watch Search Console's **Performance** report for which queries already show your pages, and publish more for those courses.

## Things to decide or watch

- **Copyright and cheating:** students may paste sets copied from Quizlet or from textbooks, or post answers to graded work. The report reasons include "Answers to a graded test or assignment". Add a short copyright (DMCA) contact to the Terms page and remove what's reported.
- **Display names are public** on published pages. The Publish question says so.
- **Cost:** pages are cached for an hour, and search results for five minutes. At launch this costs almost nothing in Supabase. See the estimate in the conversation that added this: about 11 KB per deck, and the free plan's 5 GB of egress covers hundreds of thousands of page views.
- **Later, if it takes off:** social preview images per set (Open Graph images) and a "Similar sets" model.

## Several sets for one course

Our own sets are in `seed-sets/*.json`. An entry with a `topic` (such as `"limits-continuity"`) is an extra set for a course that already has one. `node scripts/gen-seed-sets.js` puts those in `supabase-seed-sets-topics.sql`, apart from the first sets. **Nothing in the seed files is published until you run them** in the SQL Editor; merging or deploying doesn't do it.

The first 60 are for ten first-year UBC courses (MATH 100 and 101, CHEM 121 and 123, BIOL 121, PSYC 101 and 102, ECON 101 and 102, CPSC 110), six for each. To take one down again: `update public.shared_decks set published = false, listed = false where deck_id = 'seed:ubc-ca:math-100:limits-continuity';`
