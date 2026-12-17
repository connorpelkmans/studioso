# Peer Review: friends mark up your paper or slides (plan, and what's built)

> **Status: off.** `PEER_REVIEW_ON` in `src/js/99-peer-review.js` is `false`, so the Files buttons, invites and everything else stay hidden. To switch it on: run `supabase-peer-review.sql` (and the updated `supabase-lean.sql`), then set it to `true` and rebuild with `node scripts/app-files.js`.

Peer Review lets a student send their own paper, presentation or other files to friends. Each friend opens them inside Studyboard, marks them up with the same kinds of tools the PDF editor has (and a few made for feedback), answers the questions the writer asked, and sends the review back. The writer sees every reviewer's marks on the pages, replies, ticks comments off and turns them into to-dos.

**Status: built.**

| Part | Where |
|---|---|
| Server | `supabase-peer-review.sql` (run after `supabase-friends.sql` and `supabase-friend-shares.sql`) |
| App | `src/js/99-peer-review.js`, `src/css/99-peer-review.css` |
| Tests | `tests/peer-review.test.js` (the rules, in Node), `tests/peer-review.e2e.js` (two people in the browser, with screenshots) |

## 1. Why, and for whom

- Students already swap drafts for feedback, but over email, Google Docs links or by printing. Feedback lands in five places, and the writer can't see it next to their deadline.
- Studyboard already has the pieces around it: **Friends** (`81-friends.js`), **sending to friends** (`82-friend-share.js`), the **PDF reader and editor** with highlights, pen, stamps and comments (`99-pro.js`, `99-pdf-edit.js`, `99-ink.js`), an **Office renderer** that lays out Word and PowerPoint files as pages (`01-office.js`), and the switched-off **group review** groundwork (`99-pdf-tools.js`, `GROUP-REVIEW.md`), which already has the right ideas for a shared mark: positions as fractions of the page, short quotes, tombstones for removals and "newest change wins".
- So Peer Review is mostly a new arrangement of what's there: a friend list to send to, a way to hand over the file, a markup layer that two people share, and a place to collect the feedback.

## 2. What's different from Group Review

Group Review (still off) was about a class reading the same published PDF, so it never sends the file: everyone needs their own copy, and only marks travel.
Peer Review is about **your own work**. The writer is the one who has the right to share it, so the file itself is sent, but only:

- to accepted friends who haven't blocked each other (the same `sbfs_friends` check as sending decks),
- after the writer ticks "This is my own work, or I have the right to share it",
- stored under the writer's own folder in the existing private bucket (`studioso-files/<owner>/pr/<review>/…`), counted in the writer's storage, readable only by the people invited to that review (a storage policy that checks `peer_review_people`),
- and deleted when the writer deletes the review, or 60 days after it's closed.

## 3. The flow

### Writer: Ask for Feedback
From a file's ⋯ menu in Files (**Ask Friends to Review**), or the **Peer Review** button in Files:

1. **What it is**: Paper, Presentation or Something Else. This picks the starter questions.
2. **Files**: the main file, plus up to 4 more (the assignment prompt, the rubric, speaker notes). PDF, Word, PowerPoint and pictures.
3. **What you want feedback on**: a note ("Is my argument in section 2 convincing?") and **focus areas** as chips. Paper: Thesis, Evidence, Structure, Clarity, Grammar and Citations. Presentation: Story, Slide Design, Clarity, Visuals and Timing. Add your own or remove any.
4. **By when** (optional).
5. **Who**: tick friends (up to 10).
6. **Reviewers see each other's marks**: off by default, so each friend's first take is their own; the writer always sees everyone's.

### Reviewer: a review request
It arrives like a sent deck: a sheet when they next open Studyboard (or at once if they're on), and it waits in **Peer Review › For You to Review**. **Start Reviewing** opens the review workspace; **Not Now** says no and tells the writer.

### The review workspace
A full-screen sheet like the reader:

- **Pages**: PDFs drawn by pdf.js, Word and PowerPoint laid out by the Office renderer (one slide or page each), pictures as one page. A strip of tabs switches between the files.
- **Tools** (reused from the PDF editor and ink, plus feedback ones):

| Tool | Reused from | What it makes |
|---|---|---|
| Select | PDF editor | pick, move or delete your own marks |
| Comment | reader's comment pin | a numbered pin with a comment and replies |
| Highlight, Underline, Strike | reader / PDF editor markup | a band over a dragged area, with an optional comment |
| Pen | ink (`99-ink.js` stroke format) | free drawing |
| Box, Arrow | PDF editor shapes | point at something, with an optional comment |
| Text | PDF editor text box | words written on the page |
| Stamps | PDF editor stamps | ✓ Good, ✗, ?, ★ Strong, "Cite?", "Unclear", "Expand", "Cut?", "Nice!" |
| Eraser | ink | removes your own marks |
| Undo / Redo, colours, zoom | PDF editor | |

  Every mark records which file and page it's on, its position as fractions of the page (so it lands in the same spot at any zoom or screen size), its colour, and an optional comment. A mark can also be tagged with one of the focus areas ("Evidence"), so the writer can filter by it.
- **Side panel**: three tabs.
  - **Asked**: the writer's note, focus areas and due date.
  - **Comments**: every comment, by page, with replies. Tapping one jumps to it. The writer can tick one **Done** (resolved).
  - **Finish** (reviewer) / **Reviews** (writer): the reviewer rates each focus area (Needs Work, Okay or Strong), writes "What works" and "What to improve", and presses **Send Review**. The writer sees one card per reviewer, plus a short tally of the ratings.
- **Live**: marks are saved as you go (to the device first, then the server) and show up for the others within seconds over Realtime. Two edits to the same mark: the newer wins (`reviewMerge`).

### Writer: using the feedback
- **Show**: each reviewer has a colour and a chip that shows or hides their marks.
- **Reply** to any comment, **Done** ticks it off.
- **Make To-Dos**: open comments become tasks for the file's course, each with the page and what the reviewer said, due before the review's due date.
- **Download Marked-Up PDF** (PDFs): the marks drawn onto a copy with pdf-lib, the comments listed at the end.
- **Close Review**: no more marks; the files are removed 60 days later.

## 4. Data model (`supabase-peer-review.sql`)

| Table | What |
|---|---|
| `peer_reviews` | the request: owner, title, kind (`paper`, `slides`, `other`), ask, focus (jsonb list), due, `open_marks`, status (`open`, `closed`) |
| `peer_review_files` | the files: name, type, size, storage path, `main` or `extra`, order |
| `peer_review_people` | who's asked: status (`invited`, `reviewing`, `done`, `declined`), ratings (jsonb), works / improve text, sent time |
| `peer_review_marks` | one row per mark: id, file, author, kind, page, body (jsonb: rects, ink, text, comment, colour, tag, reply-to), `resolved`, `deleted` (tombstone), times |

Rules (row-level security plus functions):
- Only the owner and the invited people (not declined) can read a review, its files and its marks; with `open_marks` off a reviewer reads only their own marks and the owner's replies.
- Reviewers add marks as themselves while the review is open; you change your own; the owner can tick any mark Done or remove it.
- Marks are checked on the server: known kinds only, page 1 to 9999, body under 32 KB, comment up to 2000 characters, 3000 marks per person per review.
- `create_peer_review` only sends to friends (`sbfs_friends`), at most 10, at most 20 reviews a day (`sbf_rate`).
- Realtime is on for `peer_review_marks` and `peer_review_people`.

## 5. Safety and kindness

- Only friends, never strangers; block anyone from Friends, and they lose access to your reviews at once (the read functions re-check `sbf_blocked`).
- The "my own work" box before sending, and a line in the request saying the file is shared only with the people listed.
- Ratings are words (Needs Work, Okay, Strong), not scores, and there's no ranking of reviewers. The finish form starts with "What works" before "What to improve".
- Nothing is public, nothing is indexed; closing a review stops new marks.

## 6. Phases

1. **Built now**: everything in section 3 except the items in phase 2, with the database store and an on-device store (for trying it without the server, and for tests).
2. **Next**: notifications through the push reminder queue ("Sam finished reviewing your essay"); review requests in Groups (send to a whole study group); a "compare drafts" view that carries open comments to the next version of the file; AI "summarize the feedback" for Pro.
