// Concept maps and studying: a map's connections as flashcards (and keeping that deck in step), how well each idea is known
// from flashcard and quiz results, and an idea's link to a PDF page or a lecture moment.
const assert = require("assert");
const s = require("../scripts/app-files").source();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const between = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert(i >= 0 && j > i, "marker " + a); return s.slice(i + a.length, j); };
const CMAP = new Function(between("/*CMAP-START*/", "/*CMAP-END*/") + ";return CMAP;")();
const G = user => CMAP.graph({root: {label: "Cell respiration"}, blank: true, user});
const g = G({add: [{id: "a", label: "Glycolysis"}, {id: "b", label: "Pyruvate"}, {id: "c", label: "Krebs cycle"}, {id: "d", label: "ATP"}, {id: "p", label: ""  , img: {k: "i:x"}}],
  links: [{a: "root", b: "idea:a", label: "starts with"}, {a: "idea:a", b: "idea:b", label: "makes"}, {a: "idea:b", b: "idea:c", label: ""}, {a: "idea:c", b: "idea:d", label: "produces"}, {a: "idea:d", b: "idea:p", label: "looks like"}]});

/* Map to flashcards */
let m = CMAP.mapCards(g);
ok(m.cards.length === 3 && m.skipped === 2, `worded connections become cards; a line with no words, or to a picture with no name, is skipped (${m.cards.length}, ${m.skipped})`);
const gp = m.cards.find(c => c.back === "Pyruvate");
ok(gp && gp.front === "Glycolysis → makes → ?" && gp.d === "f" && gp.a === "idea:a" && gp.b === "idea:b", "a card reads along the arrow: Glycolysis → makes → ?, back Pyruvate");
ok(m.cards.some(c => c.front === "Cell respiration → starts with → ?" && c.back === "Glycolysis"), "the map's name (the middle) counts as an idea");
m = CMAP.mapCards(g, {both: true});
ok(m.cards.length === 6 && m.cards.some(c => c.front === "? → makes → Pyruvate" && c.back === "Glycolysis" && c.d === "r"), "both directions: also ? → makes → Pyruvate");
const auto = CMAP.graph({root: {label: "Course"}, decks: [{id: "k", label: "Deck", from: [["note", "n"]]}], notes: [{id: "n", label: "Note", text: ""}]});
ok(CMAP.mapCards(auto).cards.length === 0, "lines Studyboard drew by itself (deck made from note) don't become cards");

/* Keeping the deck in step */
let k = 0; const id = () => "c" + (++k);
let r = CMAP.syncCards([{id: "x", front: "Mine", back: "Own card", box: 2, right: 3, wrong: 0}], CMAP.mapCards(g).cards, "c:bio:m1", id);
ok(r.added === 3 && r.changed === 0 && r.cards.length === 4 && r.cards[0].id === "x", "first time: 3 cards added beside the deck's own");
ok(r.cards.slice(1).every(c => c.from.k === "cmap" && c.from.id === "c:bio:m1" && c.box === 0 && c.right === 0), "each card remembers its map and connection");
const studied = r.cards.map(c => c.back === "Pyruvate" ? Object.assign({}, c, {box: 3, right: 4, wrong: 1}) : c);
const g2 = G({add: [{id: "a", label: "Glycolysis"}, {id: "b", label: "Pyruvate"}, {id: "c", label: "Krebs cycle"}, {id: "d", label: "ATP"}],
  links: [{a: "idea:a", b: "idea:b", label: "produces"}, {a: "idea:b", b: "idea:c", label: "feeds"}, {a: "idea:c", b: "idea:d", label: "produces"}]});
r = CMAP.syncCards(studied, CMAP.mapCards(g2).cards, "c:bio:m1", id);
const py = r.cards.find(c => c.back === "Pyruvate");
ok(r.added === 1 && r.changed === 1 && py.front === "Glycolysis → produces → ?" && py.box === 3 && py.right === 4, "again: new words on a line update its card and keep its progress; a newly worded line is added");
ok(r.gone === 1 && r.cards.length === 5, "a connection taken off the map keeps its card (counted, never deleted)");
r = CMAP.syncCards(r.cards, CMAP.mapCards(g2).cards, "c:bio:m1", id);
ok(r.added === 0 && r.changed === 0, "nothing new: nothing changes");
ok(CMAP.syncCards(r.cards, CMAP.mapCards(g2).cards, "c:bio:m2", id).added === 3, "another map's cards are its own");

/* How well each idea is known */
const ev = [
  {text: "Glycolysis → makes → ? Pyruvate", right: 1, wrong: 4, ids: ["idea:a", "idea:b"], card: {d: "k", c: "1"}},
  {text: "Where does the Krebs cycle happen? Mitochondria", right: 6, wrong: 0, card: {d: "k", c: "2"}},
  {text: "What does ATP synthase make?", right: 1, wrong: 1},
  {text: "Glycolysis happens in the cytoplasm", right: 0, wrong: 0, card: {d: "k", c: "3"}},
  {text: "ATPase", right: 0, wrong: 5}, {text: "krebs", right: 0, wrong: 9},
];
const kf = CMAP.knowFrom(g, ev);
ok(kf["idea:a"].lvl === "weak" && kf["idea:b"].lvl === "weak" && kf["idea:a"].pct === 20, "a card made from the map counts for the two ideas it joins (1 of 5 right: shaky)");
ok(kf["idea:c"].lvl === "strong" && kf["idea:c"].right === 6, "a card that names an idea counts for it (6 of 6: strong)");
ok(kf["idea:d"].lvl === "ok" || kf["idea:d"].lvl === "weak", "a quiz question naming ATP counts for ATP");
ok(kf["idea:d"].wrong === 1, "whole words only: 'ATPase' isn't ATP, and 'krebs' alone isn't Krebs cycle");
ok(kf["idea:a"].cards.length === 2 && kf["idea:a"].cards.some(c => c.c === "3"), "a card never studied still belongs to its idea (so Review can include it), without colouring it");
ok(!kf.root, "the map's middle isn't coloured");
const exam = CMAP.graph({root: {label: "Midterm"}, mode: "exam", exams: [{id: "x", label: "Midterm", topics: [{id: "t1", name: "Enzymes", conf: "weak"}]}], user: {add: [{id: "z", label: "Catalase"}], links: [{a: "topic:x:t1", b: "idea:z"}]}});
let L = CMAP.levels(exam, []);
ok(L.lv["topic:x:t1"] === "weak" && L.lv["idea:z"] === "weak", "with no results, an exam's map uses how sure you said you are of each topic");
L = CMAP.levels(exam, [{text: "Catalase breaks down peroxide", right: 5, wrong: 0}, {text: "Enzymes lower activation energy", right: 9, wrong: 0}]);
ok(L.lv["idea:z"] === "strong" && L.lv["topic:x:t1"] === "strong", "results win over the guess");

/* An idea's link to a page or a lecture moment */
ok(JSON.stringify(CMAP.atOf({f: "f1", p: 12})) === '{"f":"f1","p":12}' && JSON.stringify(CMAP.atOf({f: "f2", t: 754000})) === '{"f":"f2","t":754000}', "a page or a time");
ok([null, {}, {f: "f1"}, {f: "f1", p: 0}, {f: "f1", p: -3}, {f: "", p: 2}, {f: 5, p: 2}, {f: "f1", t: -1}, {f: "f1", t: 9e9}].every(a => CMAP.atOf(a) === null), "anything else is no link");
ok(CMAP.clock(754000) === "12:34" && CMAP.clock(3723000) === "1:02:03" && CMAP.parseClock("12:34") === 754000 && CMAP.parseClock("1:02:03") === 3723000 && CMAP.parseClock("7:61") === null && CMAP.parseClock("abc") === null, "times read and written as 12:34");
const ga = CMAP.graph({root: {label: "Bio"}, files: [{id: "f1", label: "Lecture 3 slides.pdf", pdf: true}], user: {add: [{id: "a", label: "Glycolysis", at: {f: "f1", p: 12}}, {id: "b", label: "Gone", at: {f: "nope", p: 2}}]}});
const ia = ga.nodes.find(x => x.id === "idea:a");
ok(ia.at.p === 12 && !ga.edges.some(e => e.a === "idea:a" || e.b === "idea:a") && !ga.nodes.some(x => x.id === "file:f1"), "an idea linked to a page keeps the link on its own box: no line to the PDF, which isn't pulled onto the map");
ok(ga.nodes.find(x => x.id === "idea:b").at.f === "nope", "a link to a file that's gone stays on the idea (Go To then says the file isn't there)");
/* Attached cards and questions: they count for the idea they're attached to, and still for any idea they name (never twice) */
{ const k2 = CMAP.knowFrom(g, [{text: "What does ATP synthase make?", right: 0, wrong: 2, ids: ["idea:b"], alsoText: true, card: {d: "k", c: "9"}}, {text: "unrelated words", right: 3, wrong: 1, ids: ["idea:b"], alsoText: true, q: "q:k:z:1"}]);
  ok(k2["idea:b"].right === 3 && k2["idea:b"].wrong === 3 && k2["idea:b"].lvl === "weak" && k2["idea:b"].cards.length === 1 && k2["idea:b"].qs.length === 1, "an attached card and question combine for their idea (3 of 6 right: shaky)");
  ok(k2["idea:d"] && k2["idea:d"].wrong === 2 && k2["idea:d"].right === 0, "an attached card still counts for an idea it names (ATP)"); }
/* Lines: thickness and colour; the old thick line is a solid, thick one */
{ const gl = CMAP.graph({root: {label: "M"}, blank: true, user: {add: [{id: "a", label: "A"}, {id: "b", label: "B"}, {id: "c", label: "C"}], links: [{a: "root", b: "idea:a", line: "thick"}, {a: "root", b: "idea:b", line: "dashed", w: 4, col: "#D6336C"}, {a: "root", b: "idea:c", w: 9, col: "red; x"}]}});
  const E = id => gl.edges.find(e => e.b === id || e.a === id && e.b === "root");
  ok(E("idea:a").line === "solid" && E("idea:a").w === 3, "an old thick line becomes solid and thick");
  ok(E("idea:b").line === "dashed" && E("idea:b").w === 4 && E("idea:b").col === "#D6336C", "a line keeps its pattern, thickness and colour");
  ok(E("idea:c").w === 0 && E("idea:c").col === "", "a thickness or colour that isn't one is ignored"); }
/* A described map: names keep their own numbers, a new main idea is an idea, and nothing floats loose */
{ const names = t => CMAP.parseDescribed(t).concepts;
  [["World War 2 -> 1945", ["World War 2", "1945"]], ["pH -> 7.4", ["pH", "7.4"]], ["1793 Reign of Terror", ["1793 Reign of Terror"]], ["3D printing", ["3D printing"]], ["2nd Law of Thermodynamics", ["2nd Law of Thermodynamics"]],
    ["5-HT", ["5-HT"]], ["Freezing point -> -5 °C", ["Freezing point", "-5 °C"]], ["1) Mitosis\n2) Meiosis\n3.Cytokinesis", ["Mitosis", "Meiosis", "Cytokinesis"]], ["- Prophase\n• Metaphase\n* 1789", ["Prophase", "Metaphase", "1789"]]]
    .forEach(([t, want]) => ok(JSON.stringify(names(t)) === JSON.stringify(want), `${JSON.stringify(t)} names ${JSON.stringify(want)}: ${JSON.stringify(names(t))}`));
  ok(JSON.stringify(names("DNA: adenine, thymine, guanine, and cytosine")) === JSON.stringify(["DNA", "adenine", "thymine", "guanine", "cytosine"]) && JSON.stringify(names("Causes: greed, fear and power")) === JSON.stringify(["Causes", "greed", "fear", "power"]), "a list ending in \", and\": " + JSON.stringify(names("DNA: adenine, thymine, guanine, and cytosine")));
  const vm = u => (CMAP.embedOf(u) || {}).e;
  ok(vm("https://vimeo.com/76979871/8272103f6e") === "https://player.vimeo.com/video/76979871?h=8272103f6e" && vm("https://player.vimeo.com/video/76979871?h=8272103f6e&badge=0") === "https://player.vimeo.com/video/76979871?h=8272103f6e" && vm("https://vimeo.com/76979871") === "https://player.vimeo.com/video/76979871" && vm("https://vimeo.com/76979871/settings") === "https://player.vimeo.com/video/76979871", "an unlisted Vimeo video keeps the code it needs to play: " + vm("https://vimeo.com/76979871/8272103f6e"));
  const labels = r => r.add.map(x => x.label), on = [{id: "root", label: "Cell Biology"}, {id: "idea:a", label: "Nucleus"}];
  let r = CMAP.fromSpec({center: "Glycolysis", concepts: ["Pyruvate"], links: [{from: "Glycolysis", to: "Pyruvate", label: "makes"}]}, "", on);
  ok(labels(r).join() === "Pyruvate,Glycolysis" && !r.links.some(l => l.a === "root" || l.b === "root"), "a new main idea added to a map is a box of its own, not the map's middle");
  r = CMAP.fromSpec({center: "Cell Biology", concepts: ["Golgi"], links: [{from: "Cell Biology", to: "Golgi"}]}, "", on);
  ok(labels(r).join() === "Golgi" && r.links[0].a === "root", "the map's own name is still its middle");
  r = CMAP.fromSpec({concepts: ["Revolution", "Napoleon", "Debt"], links: [{from: "Revolution", to: "Napoleon"}, {from: "Debt", to: "Revolution"}]}, "HIST 101 Map");
  const rev = "idea:" + r.add.find(x => x.label === "Revolution").id;
  ok(r.links.length === 3 && r.links[2].a === "root" && r.links[2].b === rev, "ideas joined only to each other: the busiest one joins the centre");
  r = CMAP.fromSpec({center: "Cell", concepts: ["Nucleus"], links: [{from: "Cell", to: "Nucleus"}]}, "Cell");
  ok(r.links.length === 1, "a map whose centre has a line gets no extra one"); }
/* The same connection described again keeps its words, colour and thickness */
{ const was = [{a: "idea:g", b: "idea:p", label: "makes", col: "#E03131", w: 3}, {a: "idea:p", b: "idea:k", label: "", w: 2}];
  const r = CMAP.joinLinks(was, [{a: "idea:p", b: "idea:g", label: ""}, {a: "idea:p", b: "idea:k", label: "goes to"}, {a: "root", b: "idea:g", label: ""}, {a: "idea:k", b: "root", label: "in"}], [{key: CMAP.ek("root", "idea:g"), label: "", a: "root", b: "idea:g"}]);
  ok(r.length === 3 && r[0] === was[0], "described again without words: left as it is, and a line already drawn isn't added again");
  ok(r[1].label === "goes to" && r[1].w === 2, "words go on a line that had none, which keeps its thickness");
  ok(r[2].a === "idea:k" && r[2].label === "in", "a new connection is added"); }
console.log(`concept-map-study: ${n} checks passed`);
