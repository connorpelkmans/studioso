// Unit tests for the free plan's Rehearse rule (between REHEARSE-FREE-START and REHEARSE-FREE-END in src/js/99-present.js):
// the free talk's window (its due date at the claim plus REHEARSE_GRACE_DAYS, following a later due date by at most
// REHEARSE_EXTEND_MAX_DAYS, shrinking with an earlier one) and the same-talk check on a file swap (the same title, a 3-word
// Jaccard of slide text and notes of REHEARSE_SAME_OVERLAP or more, or REHEARSE_SAME_TITLES of the slide titles). It also checks
// the owner's numbers in src/js/10-plan.js.
// Run: node tests/rehearse-free.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const src = fs.readFileSync(path.join(__dirname, "..", "src", "js", "99-present.js"), "utf8");
const plan = fs.readFileSync(path.join(__dirname, "..", "src", "js", "10-plan.js"), "utf8");
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const X = new Function("addDays", src.slice(src.indexOf("/*REHEARSE-FREE-START*/"), src.indexOf("/*REHEARSE-FREE-END*/")) + ";return {windowEndOf, sameTalkScore};")(addDays);
let n = 0; const ok = (c, m) => { n++; assert(c, m); console.log("ok -", m); }, eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); console.log("ok -", m); };

// the owner's numbers
const num = k => { const m = plan.match(new RegExp(`\\b${k} = ([\\d.]+|true|false)\\b`)); return m ? m[1] : null; };
eq([num("FREE_PRESENTATIONS"), num("REHEARSE_FREE_BASICS"), num("REHEARSE_GRACE_DAYS"), num("REHEARSE_EXTEND_MAX_DAYS"), num("REHEARSE_SAME_TALK_YES"), num("REHEARSE_SAME_OVERLAP"), num("REHEARSE_SAME_TITLES")],
  ["1", "true", "1", "14", "2", "0.2", "0.3"], "10-plan.js: 1 free presentation a term, the free basics on, grace 1 day, extend at most 14 days, 2 same-talk answers, 0.2 overlap, 30% of titles");
ok(!/AI_ITEM_CAP|aiFree|aiItem\(/.test(plan), "10-plan.js: no Studyboard AI Pro for free students (no per-item AI cap)");

// the window
const G = 1, E = 14;
eq(X.windowEndOf("2026-10-09", "2026-10-09", G, E), "2026-10-10", "the window ends the day after the due date at the claim");
eq(X.windowEndOf("2026-10-16", "2026-10-09", G, E), "2026-10-17", "a due date moved a week later is followed");
eq(X.windowEndOf("2026-12-01", "2026-10-09", G, E), "2026-10-24", "but no more than 14 days past the due date at the claim");
eq(X.windowEndOf("2026-10-05", "2026-10-09", G, E), "2026-10-06", "a due date moved earlier shrinks the window");
eq(X.windowEndOf("", "2026-10-09", G, E), "2026-10-10", "the due date taken off: the one at the claim stands");
eq(X.windowEndOf("2026-10-20", "", G, E), "2026-10-21", "no due date at the claim: the one set later counts");
eq(X.windowEndOf("", "", G, E), "", "no due date at all: the term (no end of its own)");

// the same talk?
const deck = (titles, body, notes) => ({texts: titles.map((t, i) => `${t}  ${(body[i] || "")}`), notes: notes || []});
const A = deck(["Social Media and Teen Sleep", "Teens sleep less than ever", "Screens at night", "What the research says", "Why night-time matters"],
  ["ENGL 102 Essay 2", "Most teens get about 7 hours  Doctors recommend 8 to 10", "Phones are the last thing we look at  Notifications keep coming", "More screen time, less sleep", "Blue light delays sleep  Scrolling pushes bedtime later"]);
let r = X.sameTalkScore(A, deck(["Social Media and Teen Sleep", "Coral reefs"], ["Totally new", "Bleaching"]));
ok(r.title && r.same, "the same title: the same talk " + JSON.stringify(r));
r = X.sameTalkScore(A, deck(["Sleep and Phones: Version 2", "Teens sleep less than ever", "Screens at night", "What the research says", "Why night-time matters"],
  ["ENGL 102 Essay 2", "Most teens get about 7 hours  Doctors recommend 8 to 10", "Phones are the last thing we look at  Notifications keep coming", "More screen time, less sleep", "Blue light delays sleep  Scrolling pushes bedtime later"]));
ok(!r.title && r.overlap >= 0.2 && r.same, "a new title over the same slides: the same talk by its words " + JSON.stringify(r));
r = X.sameTalkScore(A, deck(["The Coral Reef Crisis", "Teens sleep less than ever", "Screens at night", "Ocean warming", "Bleaching"], ["", "x", "y", "Warmer seas stress the coral", "It turns white"]));
ok(!r.title && r.overlap < 0.2 && r.titles >= 0.3 && r.same, "40% of the slide titles match: the same talk " + JSON.stringify(r));
r = X.sameTalkScore(A, deck(["The Coral Reef Crisis", "Ocean warming", "Bleaching", "What we can do"], ["BIO 110 talk", "Warmer seas stress the coral", "It turns white and can die", "Cut emissions and protect reefs"]));
ok(!r.title && r.overlap < 0.2 && r.titles < 0.3 && !r.same, "another talk entirely: not the same " + JSON.stringify(r));
r = X.sameTalkScore({texts: ["Intro"], notes: ["the quick brown fox jumps over the lazy dog every day"]}, {texts: ["Opening"], notes: ["the quick brown fox jumps over the lazy dog every night"]});
ok(r.overlap >= 0.2 && r.same, "speaker notes count toward the overlap " + JSON.stringify(r));
r = X.sameTalkScore(A, deck(["The Coral Reef Crisis", "Teens sleep less than ever"], ["", ""]), {overlap: 0.2, titles: 0.6});
ok(!r.same && r.titles === 0.5, "the thresholds come from the caller (REHEARSE_SAME_TITLES) " + JSON.stringify(r));
console.log(`\nrehearse-free: ${n} checks passed`);
