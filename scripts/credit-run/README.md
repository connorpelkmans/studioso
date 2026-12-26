# Credit run

Spends API credits (up to $95 unless you say otherwise) on:

1. **The flashcard library.** Finds real courses on universities' own websites (45% UBC, 20% University of Washington, 35% popular courses at about 48 other schools), writes a set for each, and has a second request check every card. Doubtful cards are removed. Opus 5.6, through the Batch API at half price.
2. **The 101 published sets.** Checks every card. Corrections are checked again before they're used, and listed in the report.
3. **A bug hunt** ($25) in the areas December's quality review didn't test: Teach It Back, Exam Day Forecast, PDF tools, Version History, Term Recap, Print and Listen. Fable 5.2 in Claude Code, with your API key.

## Run it

Needs Node 22.12+ and git. In a terminal (makes a fresh copy in the folder you're in):

    git clone --depth 1 -b claude/adoring-carson-i97wr9 https://github.com/connorpelkmans/studioso studioso-credits
    cd studioso-credits
    node scripts/credit-run/run.js

It asks for your API key (hidden, never saved), makes 10 real sets as a test, shows you cards and the cost, and asks once before the full run. After that, leave the window open and the computer awake. Most batches finish within an hour, and there are about six in a row; one can take up to 24 hours.

- **Stopped, crashed or offline?** Run the same command again. Nothing is paid for twice.
- **Out of time?** Stop it with Ctrl+C and run it with `--finish`: it saves every finished set and spends nothing.
- **Options:** `--budget=95`, `--hunt=25` (0 skips the bug hunt), `--second=uwaterloo.ca` (Waterloo in place of Washington). Set `--second` on the first run.

The budget is kept by the script from measured costs, so it can be off by a little. A spend limit on the key's workspace in the Claude Console is the firm stop.

The bug hunt lets Claude edit this copy and run `node`, `npm test` and git commits without asking, but not push. That's why it's a separate copy.

## Afterwards

Everything is on a branch, with `CREDIT-RUN-REPORT.md` listing every set, correction and fix. Nothing is published: the sets go live only when the `supabase-seed-sets*.sql` files are run in Supabase, which no workflow does. A pull request that isn't a draft merges by itself once its unit tests pass, so read the report first.
