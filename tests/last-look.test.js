// Unit tests for Last Look's pure code (between LASTLOOK-START and LASTLOOK-END in src/js/99-exam-sheet.js).
// Run: node tests/last-look.test.js
const fs = require("fs"), path = require("path"), assert = require("assert");
const s = fs.readFileSync(path.join(__dirname, "..", "src", "js", "99-exam-sheet.js"), "utf8");
const sheet = s.slice(s.indexOf("/*EXAMSHEET-START*/"), s.indexOf("/*EXAMSHEET-END*/"));
const look = s.slice(s.indexOf("/*LASTLOOK-START*/"), s.indexOf("/*LASTLOOK-END*/"));
const {X, LL} = new Function(sheet + look + ";return {X: EXAMSHEET, LL: LASTLOOK};")();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const eq = (a, b, m) => { n++; assert.deepStrictEqual(a, b, m); };
const ids = M => M.groups.flatMap(g => g.items.map(x => x.id));

// nothing yet: an empty list
{
  const M = LL.build({topics: [{id: "t1", name: "Kinematics", lvl: "none"}], cards: [], pool: [], sheet: {sections: []}});
  eq([M.n, M.groups.length, M.left], [0, 0, 0], "no data, no items");
  eq(LL.build().n, 0, "no input at all is safe");
}

// the three sources, and the order of topics: Shaky and Not checked, then OK, then Strong
{
  const topics = [{id: "t1", name: "Strong one", lvl: "strong"}, {id: "t2", name: "OK one", lvl: "ok"}, {id: "t3", name: "Shaky one", lvl: "weak"}, {id: "t4", name: "Unchecked", lvl: "none"}];
  const cards = [
    {topicId: "t3", deckId: "d1", id: "a", front: "What is inertia?", back: "Resistance to a change in motion", wrong: 1},
    {topicId: "t3", deckId: "d1", id: "b", front: "Unit of force", back: "newton", wrong: 3},
    {topicId: "t3", deckId: "d1", id: "c", front: "Never missed", back: "x", wrong: 0},
    {topicId: "t3", deckId: "d1", id: "d", front: "A draft", back: "x", wrong: 4, draft: true},
    {topicId: "t3", deckId: "d1", id: "e", front: "Label the forces", back: "", wrong: 2, img: "pic1"},
    {topicId: "t1", deckId: "d1", id: "f", front: "Strong card", back: "yes", wrong: 1},
    {topicId: "tX", deckId: "d1", id: "g", front: "Card on no topic of this exam", back: "x", wrong: 5}];
  const pool = [{id: "p1", q: "Old miss", a: "A1", topicId: "t2", missed: true, src: "quick", at: 1},
    {id: "p2", q: "New miss", a: "A2", topicId: "t2", missed: true, src: "mock", at: 9},
    {id: "p3", q: "Got this right", a: "A3", topicId: "t2", at: 5},
    {id: "p4", q: "Missed, topic gone", a: "A4", topicId: "gone", missed: true, src: "mock", at: 3}];
  const sec = X.collect([{id: "t4", name: "Unchecked", cards: [{id: "k1", deckId: "d2", front: "Ohm's law", back: "V = IR"}, {id: "k2", deckId: "d2", front: "Current", back: "the rate of flow of charge"}], notes: []}]);
  const M = LL.build({topics, cards, pool, sheet: sec, max: 20});
  eq(M.groups.map(g => g.id), ["t3", "t4", "t2", "", "t1"], "Shaky, then Not checked, then OK, then questions with no topic, then Strong");
  eq(M.groups[0].items.map(x => x.id), ["c:d1|b", "c:d1|a"], "Weak Spot cards: the most-missed first; never-missed, draft and picture cards left out");
  eq(M.groups[0].items[0].wrong, 3, "a card keeps how often it was missed");
  eq(M.groups[2].items.map(x => x.q), ["New miss", "Old miss"], "missed questions newest first; ones got right are left out");
  ok(M.groups[2].items.every(x => x.kind === "missed") && M.groups[2].items[0].src === "mock", "missed questions keep where they came from");
  eq(M.groups[3].name, "Other questions", "a missed question whose topic is gone still shows, under Other questions");
  const g4 = M.groups[1].items;
  ok(g4.some(x => x.kind === "formula" && x.a === "V = IR" && x.q === "Ohm's law") && g4.some(x => x.kind === "def" && x.q === "Current"), "formulas and definitions from linked material: " + JSON.stringify(g4));
  ok(!ids(M).some(x => /\|g$/.test(x)), "a card on a topic this exam doesn't have is left out");
  eq(M.kinds, {missed: 3, card: 3, picture: 0, formula: 1, def: 1}, "kinds are counted");
  eq([M.n, M.left], [8, 0], "every candidate fits: 8 items, none left over");
}

// a card that is both a Weak Spot and a definition is listed once, as the card
{
  const card = {id: "k1", deckId: "d1", front: "Velocity", back: "rate of change of displacement"};
  const sec = X.collect([{id: "t1", name: "K", cards: [card], notes: []}]);
  const M = LL.build({topics: [{id: "t1", name: "K", lvl: "weak"}], cards: [Object.assign({topicId: "t1", wrong: 2}, card)], pool: [], sheet: sec});
  eq(M.groups[0].items.map(x => x.kind), ["card"], "once, as the missed card");
  const M2 = LL.build({topics: [{id: "t1", name: "K", lvl: "weak"}], cards: [], pool: [{id: "p", q: "Velocity", a: "rate of change of displacement", topicId: "t1", missed: true}], sheet: sec});
  eq(M2.n, 1, "the same question and answer twice is listed once");
}

// picture cards: one line for each picture, with the labels missed on it, where its most-missed label would be
{
  const pic = {key: "k1", name: "Heart diagram", can: true}, pc = (id, back, wrong, p) => ({topicId: "t1", deckId: "d1", id, front: "Name the hidden label", back, wrong, img: {k: "x"}, pic: p === undefined ? pic : p});
  const cards = [pc("a", "Left atrium", 2), pc("b", "Aorta", 5), pc("c", "Never missed", 0), pc("d", "Femur", 1, {key: "k2", name: "Leg", can: false}), pc("e", "No picture known", 4, null), {topicId: "t1", deckId: "d1", id: "f", front: "Unit of force", back: "newton", wrong: 3}];
  const M = LL.build({topics: [{id: "t1", name: "Heart", lvl: "weak"}], cards, pool: [], sheet: {sections: []}}), g = M.groups[0].items;
  eq(g.map(x => [x.kind, x.q, x.a]), [["picture", "Heart diagram: 2 labels you keep missing", "Aorta, Left atrium"], ["card", "Unit of force", "newton"], ["picture", "Leg: a label you keep missing", "Femur"]], "one line a picture, the labels most missed first");
  eq([g[0].deckId, g[0].pic, g[0].can, g[2].can, M.kinds.picture], ["d1", "k1", true, false, 2], "it knows which diagram to practice, and whether it can be");
  ok(new Set(g.map(x => x.id)).size === 3, "each line has its own id");
}

// the cap, and topics taking turns so every Shaky topic is on it
{
  const topics = [{id: "a", name: "A", lvl: "weak"}, {id: "b", name: "B", lvl: "weak"}, {id: "c", name: "C", lvl: "ok"}, {id: "d", name: "D", lvl: "strong"}];
  const pool = [];
  ["a", "b", "c", "d"].forEach(t => { for (let i = 0; i < 15; i++) pool.push({id: t + i, q: `${t} question ${i}`, a: "ans", topicId: t, missed: true, at: 100 - i}); });
  const M = LL.build({topics, cards: [], pool, sheet: null, max: 20});
  eq(M.n, 20, "at most 20");
  eq(M.groups.map(g => [g.id, g.items.length]), [["a", 10], ["b", 10]], "two Shaky topics share the 20 evenly; OK and Strong wait");
  eq(M.left, 40, "and the rest are counted as left");
  const M2 = LL.build({topics, cards: [], pool: pool.filter(p => p.topicId === "a").slice(0, 2).concat(pool.filter(p => p.topicId === "d")), sheet: null, max: 20});
  eq(M2.groups.map(g => [g.id, g.items.length]), [["a", 2], ["d", 10]], "Strong only tops a short list up to 12");
  const M3 = LL.build({topics, cards: [], pool: pool.filter(p => p.topicId === "c"), sheet: null, max: 20});
  eq(M3.n, 15, "an OK topic fills up to the cap");
}

// stepping through: Got It takes an item off, Still Shaky keeps it for the next round and at the top of the list
{
  let st = {queue: ["x", "y", "z"], got: [], shaky: [], seen: []};
  st = LL.answer(st, "x", true); st = LL.answer(st, "y", false);
  eq(st.queue, ["z"], "answered items leave the round");
  eq([st.got, st.shaky, st.seen], [["x"], ["y"], ["x", "y"]], "got, shaky and seen are kept");
  eq(["x", "y", "z"].map(id => LL.rank(st, id)), [2, 0, 1], "the list: shaky first, then not looked at, then got");
  st = LL.answer(Object.assign({}, st, {queue: ["y"]}), "y", true);
  eq([st.got, st.shaky, st.queue], [["x", "y"], [], []], "getting a shaky one on the next round moves it to got");
  st = LL.answer(Object.assign({}, st, {queue: ["x"]}), "x", false);
  eq([st.got, st.shaky], [["y"], ["x"]], "and the other way");
  ok(st.seen.length === 2, "seen holds each item once");
}

console.log(`last-look.test.js: ${n} checks passed`);
