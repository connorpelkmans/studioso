// node tests/replay.test.js
const assert = require("assert");
const src = require("../scripts/app-files").source();
const a = src.indexOf("/*REPLAY-START*/"), b = src.indexOf("/*REPLAY-END*/");
assert(a > 0 && b > a, "the REPLAY block is in the app");
const R = new Function(src.slice(a, b) + "; return RPLAY;")();
let n = 0; const t = (name, fn) => { fn(); n++; console.log("ok -", name); };

// A 20-minute lecture: one topic every 4 minutes, a sentence every 20 seconds
const TOPICS = [
  ["osmosis", "Osmosis is water moving across a semipermeable membrane toward the side with more solute", "Tonicity compares solute concentration on two sides of a membrane", "A hypertonic solution makes the cell shrink as water leaves"],
  ["diffusion", "Diffusion moves particles from high concentration to low concentration", "Facilitated diffusion uses channel proteins and carrier proteins", "No energy is needed because particles follow the gradient"],
  ["active", "Active transport uses ATP to pump ions against the gradient", "The sodium potassium pump moves three sodium out and two potassium in", "Secondary transport couples glucose to the sodium gradient"],
  ["endocytosis", "Endocytosis wraps the plasma membrane around large particles", "Phagocytosis is cell eating by white blood cells", "Receptor mediated endocytosis brings in cholesterol with LDL"],
  ["signaling", "Cell signaling starts when a ligand binds a receptor protein", "G protein coupled receptors activate second messengers like cyclic AMP", "Kinase cascades amplify the signal inside the cell"]];
const pieces = []; let tm = 0;
TOPICS.forEach(tp => { for (let k = 0; k < 12; k++) { pieces.push({t: tm, s: tp[1 + (k % 3)] + (k > 2 ? ` and so on number ${k}.` : ".")}); tm += 20000; } });
const text = pieces.map(p => p.s).join(" ");
const DUR = tm;
const at = R.anchorsFor(text, pieces);

t("every caption piece gets an anchor, in order", () => {
  assert.strictEqual(at.length, pieces.length);
  assert(at.every((x, i) => !i || (x[0] > at[i - 1][0] && x[1] >= at[i - 1][1])));
  assert.strictEqual(at[3][1], 60000);
});
t("live captions start a little before they were finished", () => {
  const live = R.anchorsFor("Hello there everyone. Today is osmosis.", [{t: 5000, s: "Hello there everyone."}, {t: 9000, s: "Today is osmosis."}], {live: true});
  assert(live[0][1] < 5000 && live[0][1] >= 0 && live[1][1] < 9000 && live[1][1] >= live[0][1], JSON.stringify(live));
});
t("edited text keeps the anchors it still has", () => {
  const edited = text.replace(pieces[5].s, "Something the student retyped.");
  const ea = R.anchorsFor(edited, pieces);
  assert(ea.length === pieces.length - 1);
});
t("time at a character: interpolated between anchors, the end is the duration", () => {
  const m = R.mapper([[0, 0], [100, 10000]], 200, 30000);
  assert.strictEqual(m(50), 5000); assert.strictEqual(m(100), 10000); assert.strictEqual(m(150), 20000); assert.strictEqual(m(500), 30000);
  const even = R.mapper([], 1000, 60000); assert.strictEqual(even(500), 30000);
  assert.strictEqual(R.mapper([[5, -3], ["x", 2], [9, 9e9]], 100, 0)(50), 0, "bad anchors from sync are dropped");
});
t("transcribed parts join with an anchor at each part", () => {
  const j = R.joinParts([["Part one words.", 0], ["", 300000], ["Part three.", 600000]], "\n\n");
  assert.strictEqual(j.text, "Part one words.\n\nPart three.");
  assert.deepStrictEqual(j.at, [[0, 0], [17, 600000]]);
});

const IX = R.index(R.units(text, at, DUR));
const near = (got, want, slack, what) => assert(got != null && Math.abs(got - want) <= slack, `${what}: ${got == null ? "no time" : R.clock(got)} vs ${R.clock(want)}`);
t("the transcript becomes windows of about 20 seconds", () => { assert(IX.wins.length > 20 && IX.wins.length < 80, IX.wins.length); });
t("notes written afterwards: each line lands where it was said", () => {
  const note = "Membranes lecture\n- osmosis: water goes toward more solute across semipermeable membrane\n- facilitated diffusion = channel proteins, carrier proteins\n\nNa/K pump: 3 sodium out, 2 potassium in\n* phagocytosis = cell eating (white blood cells)\nGPCRs activate second messengers (cAMP)\nRemember to buy milk";
  const segs = R.noteSegs(note), al = R.align(IX, segs.map(s => s.s));
  const byText = s => al[segs.findIndex(x => x.s.startsWith(s))];
  near(byText("osmosis").t, 0, 25000, "osmosis");
  near(byText("facilitated").t, 4 * 60000 + 20000, 30000, "facilitated diffusion");
  near(byText("Na/K").t, 8 * 60000 + 40000, 30000, "pump");
  near(byText("phagocytosis").t, 12 * 60000 + 40000, 30000, "phagocytosis");
  near(byText("GPCRs").t, 16 * 60000 + 40000, 30000, "GPCRs");
  assert.strictEqual(byText("Remember").t, null, "a line about something else stays untimed");
});
t("a note's title and headings take the time of the first line under them", () => {
  const segs = R.noteSegs("Membrane Transport (Wed)\n- osmosis: water goes toward more solute across semipermeable membrane\n## Pumps\n- Na/K pump: 3 sodium out, 2 potassium in");
  assert.deepStrictEqual(segs.map(s => !!s.head), [true, false, true, false]);
  const tl = R.timeLines(IX, segs);
  near(tl[1].t, 0, 25000, "osmosis"); assert.strictEqual(tl[0].t, tl[1].t, "title"); assert.strictEqual(tl[2].t, tl[3].t, "heading");
  assert.deepStrictEqual(R.noteSegs("Just one line about osmosis").map(s => s.head), [false], "a one-line note is no title");
});
t("a line out of order still finds its place when the match is strong", () => {
  const segs = ["Kinase cascades amplify the signal inside the cell", "Tonicity compares solute concentration on two sides of a membrane"];
  const al = R.align(IX, segs);
  near(al[0].t, 16 * 60000 + 40000, 60000, "kinase"); near(al[1].t, 20000, 60000, "tonicity, said earlier");
});
t("on their own (summary points, a card), each is placed independently", () => {
  const al = R.align(IX, ["Receptor mediated endocytosis brings cholesterol in with LDL", "Hypertonic solution: the cell shrinks"], {order: false});
  near(al[0].t, 12 * 60000 + 40000, 60000, "LDL"); near(al[1].t, 40000, 60000, "hypertonic");
});
t("a line typed during the lecture is placed where it was said just before", () => {
  const got = R.refineTyped(IX, "sodium potassium pump 3 out 2 in", 9 * 60000 + 10000);
  assert(got <= 9 * 60000 + 10000 && got >= 8 * 60000, R.clock(got));
  assert.strictEqual(R.refineTyped(IX, "ask about the homework", 300000), 296000, "nothing matching: a few seconds before");
});
t("slides: each page lands where its words were said, in order", () => {
  const deck = "[Slide 1] Membrane transport\nOsmosis and tonicity\n[Slide 2] Diffusion\nFacilitated diffusion with channel proteins\n[Slide 3] Active transport\nATP pumps ions against the gradient, sodium potassium pump";
  const pg = R.pageSegs(deck); assert.deepStrictEqual(pg.map(p => p.key), ["p1", "p2", "p3"]); assert.strictEqual(pg[1].label, "Slide 2");
  const al = R.align(IX, pg.map(p => p.s));
  near(al[0].t, 0, 40000, "slide 1"); near(al[1].t, 4 * 60000, 40000, "slide 2"); near(al[2].t, 8 * 60000, 40000, "slide 3");
});
t("a tidied transcript: paragraphs, headings and marks get times", () => {
  const org = "## Osmosis\n\nOsmosis is water moving across a semipermeable membrane toward the side with more solute.\n\n## Active Transport\n\nActive transport uses ATP to pump ions against the gradient. The sodium potassium pump moves three sodium out.\n\n★ 14:32";
  const bl = R.docBlocks(org), tb = R.timeBlocks(IX, bl);
  assert.deepStrictEqual(bl.map(x => x.k), ["h", "p", "h", "p", "mark"]);
  near(tb[1].t, 0, 25000, "osmosis paragraph"); assert.strictEqual(tb[0].t, tb[1].t, "a heading takes its text's time");
  near(tb[3].t, 8 * 60000, 40000, "active transport paragraph"); assert.strictEqual(tb[4].t, 14 * 60000 + 32000);
});
t("a long paragraph starts where its first sentence was said", () => {
  const S = ["Welcome everyone, today is about membranes.", "Osmosis moves water across a semipermeable membrane toward more solute.", "Tonicity compares the solute on both sides of the membrane.",
    "Diffusion moves particles from high concentration to low concentration.", "Facilitated diffusion uses channel proteins and carrier proteins.", "Active transport spends ATP to pump ions against the gradient.",
    "The sodium potassium pump sends three sodium out and two potassium in.", "Endocytosis wraps the plasma membrane around large particles.", "Phagocytosis is cell eating by white blood cells.", "Next week we start cell signaling and receptors."];
  const ps = S.map((s, i) => ({t: i * 6000, s})), tx = S.join(" "), X = R.index(R.units(tx, R.anchorsFor(tx, ps), 60000));
  const tb = R.timeBlocks(X, R.docBlocks("## A\n\n" + S.slice(0, 5).join(" ") + "\n\n## B\n\n" + S.slice(5).join(" ")));
  assert(tb[1].t <= 500, tb[1].t); assert(Math.abs(tb[3].t - 30000) <= 1000, tb[3].t);
});
t("line keys: stable, and repeated lines kept apart", () => {
  const s = R.noteSegs("Intro\n- Osmosis\n\n- osmosis \nIntro");
  assert.strictEqual(s.length, 4); assert.strictEqual(s[0].key, R.lineKey("Intro")); assert.strictEqual(s[3].key, R.lineKey("Intro") + ".1");
  assert.strictEqual(s[1].key, s[2].key.split(".")[0]);
});
t("pins from sync are cleaned", () => assert.deepStrictEqual(R.cleanPins({abc: 1000, "p3": 2.5, "bad key!": 5, x: -1, y: "7"}), {abc: 1000, p3: 3, y: 7}));
t("clock", () => { assert.strictEqual(R.clock(872000), "14:32"); assert.strictEqual(R.parseClock("14:32"), 872000); assert.strictEqual(R.parseClock("1:02:05"), 3725000); });
t("a long lecture is quick to match", () => {
  const big = []; for (let i = 0; i < 400; i++) big.push({t: i * 9000, s: TOPICS[i % 5][1 + (i % 3)] + ` point ${i} about topic ${Math.floor(i / 20)}.`});
  const bt = big.map(p => p.s).join(" "), t0 = Date.now(), BX = R.index(R.units(bt, R.anchorsFor(bt, big), 3600000));
  R.align(BX, Array.from({length: 300}, (_, i) => TOPICS[i % 5][1]));
  assert(Date.now() - t0 < 3000, `took ${Date.now() - t0} ms`);
});

/* Slides to the lecture */
// 12 slides; the lecturer paraphrases them (not read out), with words shared between slides ("cell", "membrane"), chatter,
// a picture-only slide (6), a slide never talked about (9), and a return to slide 2 before slide 10
const SLIDES = [
  "Membrane Transport\nBIO 101 Lecture 7\nToday: how molecules cross the cell membrane",
  "The Lipid Bilayer\nPhospholipids have hydrophilic heads and hydrophobic tails\nCholesterol keeps the membrane fluid",
  "Simple Diffusion\nSmall nonpolar molecules like oxygen and carbon dioxide slip straight through\nMovement goes down the concentration gradient",
  "Osmosis\nWater crosses through aquaporins\nHypertonic, hypotonic and isotonic solutions",
  "Facilitated Diffusion\nChannel proteins and carrier proteins\nGlucose transporters GLUT1",
  "Active Transport\nATP powers pumps against the gradient\nThe sodium potassium ATPase",
  "",
  "Secondary Active Transport\nSymporters and antiporters\nSodium glucose cotransport in the intestine",
  "Bulk Transport\nEndocytosis, phagocytosis and pinocytosis\nExocytosis releases vesicles",
  "Membrane Potential\nResting potential near minus seventy millivolts\nNernst equation",
  "Clinical Link: Cystic Fibrosis\nCFTR chloride channel mutation\nThick mucus in the lungs",
  "Summary and Review Questions\nWhich transport needs energy\nPredict what happens to red blood cells in salt water"];
const SAY = [
  ["Okay everyone let's get started, today is membrane transport", "We want to know how molecules actually cross the cell membrane"],
  ["First the membrane itself is a lipid bilayer", "Each phospholipid has a hydrophilic head facing the water and hydrophobic tails tucked inside", "Cholesterol sits between them and keeps things fluid at body temperature"],
  ["The simplest route is simple diffusion", "Oxygen and carbon dioxide are small and nonpolar so they slip right through the bilayer", "They always move down their concentration gradient, from high to low"],
  ["Now osmosis, which is just water moving", "Water goes through channels called aquaporins", "Put a cell in a hypertonic solution and water leaves, in a hypotonic one water rushes in, isotonic nothing changes"],
  ["What about glucose, it's too big and polar", "So we need facilitated diffusion with channel proteins or carrier proteins", "The GLUT1 transporter in red blood cells is the classic carrier"],
  ["Sometimes cells need to push things uphill", "That's active transport and it burns ATP", "The sodium potassium pump, the ATPase, sends three sodium out and two potassium in every cycle"],
  ["Look at this picture for a second", "See how the shape flips back and forth as it binds and releases", "That conformational change is the whole trick"],
  ["Secondary active transport borrows energy from the sodium gradient", "A symporter moves two things the same way, an antiporter swaps them", "In your intestine sodium glucose cotransport pulls glucose in with sodium"],
  ["Big things can't use proteins at all", "So the cell does bulk transport, endocytosis to take things in", "Phagocytosis is cell eating, pinocytosis is cell drinking, and exocytosis dumps vesicles out"],
  [],
  ["Quick clinical link before we finish", "Cystic fibrosis comes from a mutation in CFTR, a chloride channel", "Without chloride moving out, the mucus in the lungs gets thick and sticky"],
  ["To review, which transport needs energy", "And predict what happens to red blood cells dropped in salt water"]];
const CHAT = ["Remember the quiz is due Friday night on the course site", "Can everyone in the back hear me okay"];
const truth = [], spoken = []; let clk = 0;
const say = (i, lines) => { truth.push([i, clk]); lines.forEach(l => { spoken.push({t: clk, s: l + "."}); clk += 9000; }); };
SAY.forEach((lines, i) => {
  if (i === 9) return;                                        // slide 9 is never talked about (the lecturer clicks past it)
  if (i === 4) { spoken.push({t: clk, s: CHAT[0] + "."}); clk += 9000; spoken.push({t: clk, s: CHAT[1] + "."}); clk += 9000; }
  if (i === 10) say(2, ["Going back to simple diffusion for a second", "Oxygen and carbon dioxide just slip through the bilayer, no protein needed"]);
  say(i, lines);
});
const LDUR = clk, ltext = spoken.map(p => p.s).join(" "), LX = R.index(R.units(ltext, R.anchorsFor(ltext, spoken), LDUR));
const sp = R.slideSpans(LX, SLIDES, {dur: LDUR});
const firstTruth = i => (truth.find(x => x[0] === i) || [])[1];
t("each slide starts where the lecturer starts talking about it (within 15 s, half within 5 s)", () => {
  const errs = SLIDES.map((_, i) => i).filter(i => i !== 6 && i !== 9).map(i => [i, Math.abs(sp.slides[i].t - firstTruth(i))]);
  assert(errs.every(e => e[1] <= 15000), JSON.stringify(errs));
  const sorted = errs.map(e => e[1]).sort((a, b) => a - b);
  assert(sorted[sorted.length >> 1] <= 5000, JSON.stringify(errs));
});
t("the slides are found in the order they were shown, ending where the next begins, and covering the lecture", () => {
  const o = sp.order;
  assert(o.every((x, k) => x.b > x.a && (!k || x.a === o[k - 1].b)), JSON.stringify(o));
  assert.strictEqual(o[0].a, 0); assert.strictEqual(o[o.length - 1].b, LDUR);
});
t("going back to a slide gives it a second span", () => {
  const s2 = sp.slides[2];
  assert.strictEqual(s2.spans.length, 2, JSON.stringify(s2));
  const back = truth.filter(x => x[0] === 2)[1][1];
  assert(Math.abs(s2.spans[1][0] - back) <= 15000, JSON.stringify(s2.spans) + " vs " + back);
});
t("a lecture that never goes back gets no second spans", () => {
  const sp2 = [], c = {t: 0};
  SAY.forEach((lines, i) => { if (i !== 9) lines.forEach(l => { sp2.push({t: c.t, s: l + "."}); c.t += 9000; }); });
  const tx = sp2.map(p => p.s).join(" "), X = R.index(R.units(tx, R.anchorsFor(tx, sp2), c.t)), q = R.slideSpans(X, SLIDES, {dur: c.t});
  assert(q.slides.every(sl => sl.spans.length === 1), JSON.stringify(q.order));
  assert(q.order.every((x, k) => !k || x.i > q.order[k - 1].i), JSON.stringify(q.order));
});
t("chatter stays with the slide being talked about", () => {
  const q = spoken.find(p => /quiz/.test(p.s)).t, at = R.slideAt(sp.order, q + 1000);
  assert(at && at.i === 3, JSON.stringify(at));
});
t("a picture-only slide and a slide never talked about still get a time, marked estimated", () => {
  [6, 9].forEach(i => { const sl = sp.slides[i]; assert(sl.t != null && sl.how === "est" && sl.conf < 0.3, i + " " + JSON.stringify(sl)); });
  assert(sp.slides[6].t > sp.slides[5].t && sp.slides[6].t < sp.slides[7].t && sp.slides[9].t > sp.slides[8].t);
  assert(sp.slides.filter((_, i) => i !== 6 && i !== 9).every(sl => sl.how === "words" && sl.conf >= 0.5), JSON.stringify(sp.slides.map(x => [x.how, x.conf])));
});
t("a time set by hand is kept, and the slides around it follow", () => {
  const pin = firstTruth(6) + 2000, p = R.slideSpans(LX, SLIDES, {dur: LDUR, pins: {6: pin}});
  assert.strictEqual(p.slides[6].t, pin); assert.strictEqual(p.slides[6].how, "pin");
  assert(Math.abs(p.slides[7].t - firstTruth(7)) <= 15000 && p.slides[5].spans[0][1] <= pin, JSON.stringify(p.slides[5]));
});
t("a slide set by hand to after the next ones were talked about doesn't take their times away", () => {
  const pin = firstTruth(4) + 30000, p = R.slideSpans(LX, SLIDES, {dur: LDUR, pins: {2: pin}});
  assert(p.slides.every(sl => sl.t != null), JSON.stringify(p.slides.map(x => x.t)));
  assert(p.slides[2].spans.some(sp => sp[0] === pin) && p.order.every((x, k) => x.b > x.a && (!k || x.a === p.order[k - 1].b)), JSON.stringify(p.order));
  assert(Math.abs(p.slides[3].t - firstTruth(3)) <= 15000, JSON.stringify(p.slides[3]));
});
t("with no transcript, the pins and estimates between them; with nothing, nothing", () => {
  const E = R.index([]), p = R.slideSpans(E, ["a", "b", "c"], {dur: 60000, pins: {0: 0, 2: 30000}});
  assert.deepStrictEqual(p.order.map(x => [x.i, x.a, x.b]), [[0, 0, 18000], [1, 18000, 30000], [2, 30000, 60000]]);
  assert.strictEqual(p.slides[1].how, "est");
  assert.strictEqual(R.slideSpans(E, [], {}).order.length, 0);
});
t("pages shown while recording are exact: a page passed in under 3 seconds doesn't count", () => {
  const p = R.turnSpans([[0, 0], [40000, 1], [41000, 2], [41500, 3], [90000, 1], [120000, 4], [9, 99]], 5, 150000);
  assert.deepStrictEqual(p.order.map(x => [x.i, x.a, x.b]), [[0, 0, 40000], [3, 40000, 90000], [1, 90000, 120000], [4, 120000, 150000]], JSON.stringify(p.order));
  assert.strictEqual(p.slides[1].spans.length, 1);
  assert.strictEqual(R.turnSpans([[30000, 2], [90000, 3]], 4, 120000).order[0].a, 0);
  assert.strictEqual(R.turnSpans([[600000, 2], [900000, 3]], 4, 990000).order[0].a, 600000); assert.strictEqual(p.slides[2].t, null);
});
t("followed on the slides: the turns inside the stretch (moved back to the words, skipped slides filled in), the words outside it", () => {
  const S = (i, a, b) => ({i, a, b}), sl = n => Array.from({length: n}, () => ({spans: [], t: null, conf: 0.5, how: "words"}));
  const words = {slides: sl(6), order: [S(0, 0, 60000), S(1, 60000, 120000), S(2, 120000, 180000), S(3, 180000, 240000), S(4, 240000, 300000), S(5, 300000, 360000)]};
  // followed 100 s to 330 s: on slide 1 (index) at 100 s, slide 2 turned 9 s late (129 s), slide 3 passed over, slide 4 at 248 s
  const shown = R.turnSpans([[100000, 1], [129000, 2], [248000, 4]], 6, 360000);
  const m = R.mixSpans(words, shown, [[100000, 330000]], 6, 360000);
  const o = m.order.map(x => [x.i, Math.round(x.a / 1000)]);
  assert.deepStrictEqual(o, [[0, 0], [1, 60], [2, 120], [3, 180], [4, 240], [5, 330]], JSON.stringify(o));
  assert.strictEqual(m.slides[2].how, "shown"); assert.strictEqual(m.slides[0].how, "words"); assert.strictEqual(m.slides[5].how, "words");
  // a stretch with no words to snap to: the usual delay comes off
  const far = {slides: sl(3), order: [S(0, 0, 400000), S(1, 400000, 500000), S(2, 500000, 600000)]};
  const m2 = R.mixSpans(far, R.turnSpans([[100000, 0], [200000, 1], [300000, 2]], 3, 600000), [[100000, 350000]], 3, 600000);
  assert.deepStrictEqual(m2.order.map(x => [x.i, Math.round(x.a / 1000)]), [[0, 0], [1, 194], [2, 294]], JSON.stringify(m2.order));
});
t("old lectures kept turns but not when the slides were open: a glance isn't following along", () => {
  const words = {slides: [], order: [{i: 0, a: 0, b: 100000}, {i: 5, a: 700000, b: 900000}]};
  assert.deepStrictEqual(R.followWins([[626000, 0]], words, 900000), []);
  assert.deepStrictEqual(R.followWins([[100000, 0], [105000, 3], [160000, 4]], words, 900000), []);
  assert.deepStrictEqual(R.followWins([[100000, 0], [105000, 3], [160000, 4], [220000, 5]], words, 900000), [[105000, 400000]]);
  assert.deepStrictEqual(R.followWins([[100000, 1], [160000, 2], [220000, 3]], words, 900000), [[100000, 400000]]);
});
t("live captions (no full stops) are cut into parts of about 12 words, each at its own time", () => {
  const words = Array.from({length: 120}, (_, i) => "word" + i), text = words.join(" ");
  const us = R.units(text, [[0, 0], [text.length, 120000]], 120000);
  assert(us.length >= 9 && us.length <= 10, "parts: " + us.length);
  assert(us.every((u, k) => !k || u.t > us[k - 1].t) && us[us.length - 1].t > 100000 && us[0].t === 0, us.map(u => u.t).join(","));
  assert.strictEqual(us.map(u => u.s).join(" "), text);
});
t("a typed line gets the moment it was typed, and none when the recording has stopped", () => {
  const i = src.indexOf("function trackLines"), j = src.indexOf("\n  }", i) + 4;
  const T = new Function(src.slice(i, j) + "; return trackLines;")();
  const one = T([], "first", 5000); assert.deepStrictEqual(one, [{s: "first", t: 5000}]);
  const later = T(one, "first\nadded in review", null); assert.deepStrictEqual(later.map(l => l.t), [5000, null]);
  assert.deepStrictEqual(T(later, "first\nadded in review", 90000).map(l => l.t), [5000, null]);
  assert.deepStrictEqual(T([{s: "", t: null}], "typed on the empty line", 7000).map(l => l.t), [7000]);
});
t("a 3-hour lecture with 120 slides is quick", () => {
  const big = []; for (let k = 0; k < 1200; k++) big.push({t: k * 9000, s: SAY[k % 12].concat(["filler"])[0] + " part " + k + "."});
  const bt = big.map(p => p.s).join(" "), BX = R.index(R.units(bt, R.anchorsFor(bt, big), 1200 * 9000)), t0 = Date.now();
  R.slideSpans(BX, Array.from({length: 120}, (_, i) => SLIDES[i % 12] + " " + i), {dur: 1200 * 9000});
  assert(Date.now() - t0 < 1500, `took ${Date.now() - t0} ms`);
});

t("a slide set by hand starts where it was set, with unmatched slides before it given the time before it", () => {
  // the lecture starts on slide 8 (nothing said matches slides 1 to 7), set by hand at 0:20 of a 2:41 lecture
  const E = R.index([]), p = R.slideSpans(E, Array.from({length: 12}, (_, i) => "slide " + i), {dur: 161000, pins: {7: 19500}});
  assert.strictEqual(p.slides[7].spans[0][0], 19500, JSON.stringify(p.slides[7]));
  assert(p.slides[7].spans[0][1] > 60000, JSON.stringify(p.slides[7]));
  for (let i = 0; i < 7; i++) assert(p.slides[i].spans.every(sp => sp[1] <= 19500), "slide " + (i + 1) + ": " + JSON.stringify(p.slides[i]));
  // the same with a transcript the path walks through
  const q = R.slideSpans(LX, SLIDES, {dur: LDUR, pins: {6: 20000}});
  assert.strictEqual(q.slides[6].t, 20000, JSON.stringify(q.slides[6]));
});
t("caption times clumped at one moment are spread back at a speaking pace, and a short transcript doesn't stretch to the end", () => {
  // a minute of talk all stamped at 0:59 (live captions before each part kept its own time), then nothing till the end at 2:41
  const lines = ["Describe the evolution of therapies for psychiatric disorders and conditions.", "Distinguish between dominant theories and associated therapies for psychotic alterations.",
    "Identify how theories and therapies are applied in nursing care.", "Discuss the nurse's role in the care of clients receiving treatment.", "Explain the main classes of medication used and their side effects."];
  const tx = lines.join(" "), at = []; let i = 0; lines.forEach((l, k) => { at.push([i, k ? 59000 : 1000]); i += l.length + 1; });
  const us = R.units(tx, at, 161000), ts = us.map(u => u.t);
  assert(new Set(ts.map(x => Math.round(x / 1000))).size === ts.length, "each sentence its own time: " + ts);
  assert(ts.every((x, k) => !k || x > ts[k - 1]) && ts[0] >= 1000 && ts[ts.length - 1] <= 59000, ts.join(","));
  const m = R.mapper(at, tx.length, 161000);
  assert(m(tx.length) < 100000, "the last line ends near when it was said: " + m(tx.length));
  // captions at a believable pace are kept exactly
  const ok = R.mapper([[0, 0], [70, 5000], [140, 10000]], 200, 20000);
  assert(ok(70) === 5000 && ok(140) === 10000);
  // an AI transcript timed once per 5-minute part runs to the end of the recording
  assert.strictEqual(R.mapper([[0, 0], [3000, 300000]], 4000, 480000)(4000), 480000);
  // no anchors at all: still spread evenly over the recording
  assert.strictEqual(R.mapper([], 1000, 60000)(500), 30000);
});

console.log(`\n${n} passed`);
