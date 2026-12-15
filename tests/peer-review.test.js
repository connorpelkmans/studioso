// Peer Review: the app's pure rules (99-peer-review.js PR-START) and that the app and supabase-peer-review.sql agree
const fs = require("fs"), path = require("path"), assert = require("assert");
let n = 0; const ok = (c, m) => { n++; assert(c, m); }; const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };
const js = require("../scripts/app-files").source(), sql = fs.readFileSync(path.join(__dirname, "..", "supabase-peer-review.sql"), "utf8");
const src = js.slice(js.indexOf("/*PR-START*/"), js.indexOf("/*PR-END*/"));
ok(src.length > 500, "the PR block is in the app");
const P = new Function(src + "\nreturn {prNorm, prMerge, prCan, prThreads, prTally, prTodos, prFocusFor, prFileKind, prEncode, prDecode, prPdfSafe, PR_KINDS, PR_STAMPS, PR_RATE};")();

// The same kinds of mark and ratings on both sides
const sqlKinds = /kind in \(('note'[^)]*)\)\),/.exec(sql)[1].split(",").map(s => s.trim().replace(/'/g, ""));
eq(sqlKinds, P.PR_KINDS, "the app and the server know the same kinds of mark");
ok(/v not in \('work', 'okay', 'strong'\)/.test(sql) && Object.keys(P.PR_RATE).join() === "work,okay,strong", "the same three ratings");
ok(/cardinality\(p_to\) > 10/.test(sql) && /jsonb_array_length\(p_files\) > 5/.test(sql), "the server keeps to 10 friends and 5 files");

const base = {id: "mk_00001", rid: "r1", fid: "f1", uid: "u2", name: "Sam", p: 1, at: 10, upd: 10};
// Marks are checked
ok(P.prNorm(Object.assign({}, base, {k: "hl", r: [[0.1, 0.2, 0.3, 0.02]]})), "a highlight");
ok(!P.prNorm(Object.assign({}, base, {k: "hl", r: [[0.1, 0.2, 0, 0.02]]})), "a highlight with no width is dropped");
ok(!P.prNorm(Object.assign({}, base, {k: "laser", r: [[0.1, 0.2, 0.3, 0.02]]})), "unknown kinds are dropped");
ok(!P.prNorm(Object.assign({}, base, {k: "note", r: [[0.5, 0.5]]})), "a comment pin needs a comment");
eq(P.prNorm(Object.assign({}, base, {k: "note", r: [[1.7, -2]], cm: "  Nice  "})).r, [[1, 0, 0, 0]], "positions are kept on the page");
eq(P.prNorm(Object.assign({}, base, {k: "note", r: [[0.5, 0.5]], cm: "x".repeat(3000)})).cm.length, 2000, "comments are capped");
ok(!P.prNorm(Object.assign({}, base, {k: "stamp", r: [[0.5, 0.5]], st: "lol"})), "only known stamps");
ok(!P.prNorm(Object.assign({}, base, {k: "text", r: [[0.5, 0.5]], tx: "   "})), "a text mark needs words");
ok(P.prNorm(Object.assign({}, base, {k: "arrow", a: [0.1, 0.1, 0.4, 0.5]})), "an arrow");
ok(!P.prNorm(Object.assign({}, base, {k: "hl", r: [[0.1, 0.2, 0.3, 0.02]], c: "chartreuse"})).c, "only palette colours");
ok(P.prNorm(Object.assign({}, base, {k: "hl", del: true})).del, "a tombstone needs nothing else");
ok(!P.prNorm(Object.assign({}, base, {id: "x", k: "hl", r: [[0.1, 0.2, 0.3, 0.02]]})), "ids are checked");

// Ink is packed like 99-ink.js
const pts = [[0.1, 0.2, 0.5], [0.15, 0.25, 0.6], [0.3, 0.1, 0.4]], back = P.prDecode(P.prEncode(pts));
ok(back.length === 3 && back.every((p, i) => Math.abs(p[0] - pts[i][0]) < 1e-3 && Math.abs(p[1] - pts[i][1]) < 1e-3), "ink points survive packing");
const ink = js.slice(js.indexOf("function encode(pts){"), js.indexOf("function simplify("));
ok(ink.includes('const AL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_"') || js.includes('"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_", AIX'), "the same alphabet as the ink module");

// Merging: newer wins, removals travel
const a1 = Object.assign({}, base, {k: "note", r: [[0.5, 0.5]], cm: "one", upd: 10}), a2 = Object.assign({}, a1, {cm: "two", upd: 20}), gone = Object.assign({}, a1, {del: true, upd: 30});
eq(P.prMerge([a2], [a1])[0].cm, "two", "the newer change wins either way round");
ok(P.prMerge([a2], [gone])[0].del, "a removal wins over an older edit");

// Permissions
const ctx = {me: "u2", owner: "u1", open: true};
ok(P.prCan("add", null, ctx) && !P.prCan("add", null, Object.assign({}, ctx, {open: false})), "reviewers add marks while it's open");
ok(P.prCan("edit", a1, ctx) && !P.prCan("edit", Object.assign({}, a1, {uid: "u3"}), ctx), "you change your own marks only");
ok(P.prCan("remove", a1, {me: "u1", owner: "u1", open: true}) && P.prCan("resolve", a1, {me: "u1", owner: "u1", open: true}), "the writer removes and ticks Done");
ok(!P.prCan("resolve", a1, ctx), "a reviewer can't tick Done");
ok(P.prCan("finish", null, ctx) && !P.prCan("finish", null, {me: "u1", owner: "u1", open: true}), "only reviewers send a review");

// Threads and to-dos
const marks = [
  Object.assign({}, base, {id: "mk_p2_low", k: "note", p: 2, r: [[0.2, 0.8]], cm: "Cite this", tag: "Citations", at: 1}),
  Object.assign({}, base, {id: "mk_p1_low", k: "hl", p: 1, r: [[0.2, 0.7, 0.3, 0.02]], cm: "Wordy", at: 2}),
  Object.assign({}, base, {id: "mk_p1_top", k: "note", p: 1, r: [[0.2, 0.1]], cm: "Great hook", at: 3, res: true}),
  Object.assign({}, base, {id: "mk_reply1", k: "note", p: 1, r: [[0.2, 0.1]], cm: "Thanks", re: "mk_p1_top", uid: "u1", at: 4}),
  Object.assign({}, base, {id: "mk_inkonly", k: "ink", p: 1, d: P.prEncode(pts), at: 5})
].map(P.prNorm);
const th = P.prThreads(marks, ["f1"]);
eq(th.map(t => t.mark.id), ["mk_p1_top", "mk_p1_low", "mk_p2_low"], "comments in page and top-to-bottom order; drawings without a comment aren't listed");
eq(th[0].replies.map(r => r.id), ["mk_reply1"], "replies hang off their comment");
const td = P.prTodos(marks, {owner_id: "u1", files: [{id: "f1", name: "Essay.pdf"}]}, ["f1"]);
eq(td.map(t => t.title), ["Wordy", "Citations: Cite this"], "to-dos come from open comments, with their focus area");
ok(/Essay\.pdf, page 2\. From Sam: Cite this/.test(td[1].notes), "a to-do says where and who");

// Ratings tally
eq(P.prTally([{status: "done", ratings: {Thesis: "strong", Evidence: "work"}}, {status: "done", ratings: {Thesis: "okay"}}, {status: "reviewing", ratings: {Thesis: "work"}}], ["Thesis", "Evidence"]),
  {Thesis: {work: 0, okay: 1, strong: 1}, Evidence: {work: 1, okay: 0, strong: 0}}, "only sent reviews count");

// Files and starters
eq(["a.pdf", "b.docx", "c.pptx", "d.PNG", "e.xlsx"].map(f => P.prFileKind(f, "")), ["pdf", "office", "office", "image", ""], "what can be reviewed");
eq(P.prFocusFor("slides")[0], "Story", "presentations start with Story");
eq(P.prPdfSafe("“Hi” — ✓"), '"Hi" - ?', "text a PDF's built-in font can write");

console.log(`ok - ${n} peer review checks`);
