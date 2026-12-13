// Unit tests for Smart scheduling (FSRS-4.5, the pure block between /*FSRS-START*/ and /*FSRS-END*/ in index.html).  Run: node tests/fsrs.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const s = require("../scripts/app-files").source();
const F = new Function(s.slice(s.indexOf("/*FSRS-START*/"), s.indexOf("/*FSRS-END*/")) + ";return FSRS;")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const W = F.W;

// a new card: the first stability is the rating's own weight, difficulty from the rating
let a = F.next(null, "good", 0);
ok(a.s === W[2] && Math.abs(a.d - W[4]) < 1e-9, "first Good: stability w2, difficulty w4");
ok(F.next(null, "again", 0).s === W[0] && F.next(null, "easy", 0).s === W[3], "first Again and Easy take w0 and w3");
ok(F.next(null, "easy", 0).d < F.next(null, "hard", 0).d, "Easy starts easier than Hard");

// at 90% retention the interval equals the stability (that's how FSRS defines it)
ok(F.interval(10, 0.9) === 10 && F.interval(3.7145, 0.9) === 4, "interval = stability at 90%");
ok(F.interval(10, 0.95) < 10 && F.interval(10, 0.85) > 10, "asking to remember more means sooner reviews");
ok(F.interval(0.01, 0.9) === 1, "never less than a day");

// reviewing on time
const on = F.next(a, "good", F.interval(a.s, 0.9)), hard = F.next(a, "hard", 4), easy = F.next(a, "easy", 4), again = F.next(a, "again", 4);
ok(on.s > a.s * 2, "Good on time more than doubles stability (" + a.s + " -> " + on.s + ")");
ok(easy.s > on.s && hard.s < on.s && hard.s > a.s, "Easy > Good > Hard > before");
ok(again.s < a.s, "Again lowers stability");
ok(again.d > a.d && easy.d < a.d, "Again makes the card harder, Easy easier");
for (let i = 0, x = a; i < 30; i++) { x = F.next(x, "again", 1); ok(x.d <= 10 && x.d >= 1 && x.s > 0, "difficulty stays 1..10"); if (i === 29) ok(x.d > 9, "many Agains approach the hardest"); }

// reviewing early gives a smaller boost than on time (the card was still well remembered)
ok(F.next(on, "good", 1).s < F.next(on, "good", F.interval(on.s, 0.9)).s, "a review long before it's due counts for less");

// days and boxes
ok(F.days(on, "again", 0.9) === 0, "Again is due today");
ok([0, 1, 2, 3, 5, 9, 15, 25, 400].map(F.boxFor).join() === "0,1,2,2,3,4,4,5,5", "boxes follow the interval");

// cards reviewed before Smart was on get a starting state from their box
ok(F.seed({seen: 0}) === null, "a new card has no state");
const sd = F.seed({seen: 6, right: 6, box: 4}), sw = F.seed({seen: 6, right: 1, box: 1});
ok(sd.s === 14 && sw.s === 1.2 && sd.d < sw.d, "seeded from the box, easier when usually right");
ok(F.seed({seen: 3, box: 2, fs: {s: 9, d: 4}}).s === 9, "a card's own state wins");
// Hard, Good and Easy always give different intervals: a new card, a same-day relearn, an unknown last review
const lapsed = F.next(on, "again", 5);
for (const [prev, el, what] of [[null, 0, "new card"], [lapsed, 0, "relearned the same day"], [{s: 3, d: 5}, null, "no last-review date"], [on, F.interval(on.s, 0.9), "on time"]]) {
  const x = F.spread(prev, el, 0.9);
  ok(x.again === 0 && x.hard >= 1 && x.hard < x.good && x.good < x.easy, what + ": Hard < Good < Easy (" + [x.hard, x.good, x.easy] + ")");
}
ok(F.next(lapsed, "easy", 0).s > F.next(lapsed, "good", 0).s && F.next(lapsed, "good", 0).s > F.next(lapsed, "hard", 0).s, "a same-day review still moves stability by the grade");
// never more than a year (F.MAX), even for a card with huge stability, and still Hard < Good < Easy
const big = F.spread({s: 900, d: 1}, 900, 0.9);
ok(big.easy === F.MAX && big.good < big.easy && big.hard < big.good, "at most a year, still in order (" + [big.hard, big.good, big.easy] + ")");
ok(F.interval(5000, 0.85) === F.MAX, "the interval itself stops at a year");
// reviewed early: Hard comes back a little after the gap actually tested, not months later; Good and Easy keep what was earned
const early = F.spread({s: 537.685, d: 1.708}, 10, 0.9);
ok(early.hard === 12 && early.good >= 300 && early.easy === F.MAX, "an early Hard after 10 days comes back in 12 (" + [early.hard, early.good, early.easy] + ")");
ok(F.spread({s: 40, d: 5}, 2, 0.9).hard <= 3, "an early Hard two days on comes back within 3 days");
// on time, the early-review rule never bites: Hard is FSRS's own
const ot = F.spread(on, F.interval(on.s, 0.9), 0.9);
ok(ot.hard === Math.min(F.days(F.next(on, "hard", F.interval(on.s, 0.9)), "hard", 0.9), ot.good - 1), "on time, Hard is FSRS's own (" + ot.hard + ")");
console.log(`fsrs.test: ${n} checks passed`);
