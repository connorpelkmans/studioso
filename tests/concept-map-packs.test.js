// Concept map styles (CMPACK): every style draws its boxes and lines for any size and either kind of idea, with nothing broken in the SVG,
// backgrounds that tile, and a picture for the style picker. Match My Theme covers the themes with their own style, and any other theme's kit.
const assert = require("assert");
const s = require("../scripts/app-files").source();
let n = 0; const ok = (c, m) => { n++; assert(c, m); };
const between = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert(i >= 0 && j > i, "marker " + a); return s.slice(i + a.length, j); };
const C = new Function(between("/*CMPACK-START*/", "/*CMPACK-END*/") + ";return CMPACK;")();
const FONTS = ["", "rounded", "readable", "serif", "mono", "hand", "casual", "marker"];
const bad = str => /NaN|undefined|Infinity|\[object/.test(str);

const ids = Object.keys(C.P);
ok(ids.length === 103, `103 styles: 83 themes and 20 subjects (${ids.length})`);
ok(C.SUBJECTS.length === 20 && C.THEMES.length === 83, "20 subjects, and a style of its own for every one of the 83 themes");
ok(new Set(ids.map(k => C.P[k].desc)).size === ids.length, "every style is described differently");
ok(C.THEMES.every(t => C.P[C.THEME_OF[t]] && C.P[C.THEME_OF[t]].group === "theme"), "each theme with a style of its own points at it");
const sizes = [[60, 30], [120, 40], [220, 64], [90, 90]];
ids.forEach(id => {
  const pk = C.P[id];
  ok(pk.id === id && pk.name && pk.desc && /^#[0-9A-F]{6}$/i.test(pk.base), `${id}: a name, a description and a background colour`);
  ok(pk.tile && pk.tile.w >= 20 && pk.tile.h >= 18 && /^<svg[^>]+width="\d+"[^>]+height="\d+"/.test(pk.tile.svg) && !bad(pk.tile.svg), `${id}: a background tile that repeats`);
  ok(/^url\("data:image\/svg\+xml,/.test(C.tileUrl(pk)) && !/[\s"]/.test(C.tileUrl(pk).slice(5, -2)), `${id}: the tile works as a CSS background`);
  sizes.forEach(([w, h]) => [true, false].forEach(root => [0, 1, 2].forEach(i => {
    const b = pk.box({w, h, root, i});
    ok(b && typeof b.o === "string" && /^<(rect|path|circle|ellipse)\b[^>]*style="[^"]*fill:[^;"]+;stroke:/.test(b.o) && !/class=/.test(b.o), `${id}: the box's outline is one shape with its own fill and outline (${w}x${h} ${root ? "main" : "idea"} ${i})`);
    ok(!bad(b.o + (b.pre || "") + (b.post || "")), `${id}: the box draws cleanly (${w}x${h})`);
    const t = b.t || {}; ok(/^#([0-9A-F]{3}|[0-9A-F]{6})$/i.test(t.ink || ""), `${id}: the words have a colour`);
    ok(!t.font || FONTS.includes(t.font), `${id}: the words use a font the map has (${t.font})`);
  })));
  [[[0, 0], [30, 0], [60, 0], [90, 0]], [[0, 0], [40, 80], [120, -40], [200, 160]], [[5, 5], [6, 6], [7, 7], [8, 8]]].forEach(p => [0, 1, 2].forEach(i => {
    const L = pk.line(p, i);
    ok(L && typeof L.st === "string" && /stroke:/.test(L.st) && !bad(L.st + (L.pre || "") + (L.post || "") + (L.d || "")), `${id}: a line, long or very short (${i})`);
  }));
  const pv = C.preview(pk, {serif: "Georgia", mono: "monospace", hand: "Caveat", casual: "Patrick Hand", marker: "Permanent Marker", rounded: "Lexend"});
  ok(/^<svg viewBox="0 0 168 96"/.test(pv) && pv.includes(pk.base) && !bad(pv), `${id}: a picture for the picker`);
});
// ids inside a style's own drawings start pk- (they share the map's page), and every url(#...) it uses is defined by it
ids.forEach(id => { const pk = C.P[id], all = (pk.defs || "") + pk.box({w: 120, h: 40, root: true, i: 0}).o + pk.box({w: 120, h: 40, root: false, i: 1}).post + JSON.stringify(pk.line([[0, 0], [30, 0], [60, 0], [90, 0]], 0));
  const used = [...all.matchAll(/url\(#([\w-]+)\)/g)].map(m => m[1]), defined = [...(pk.defs || "").matchAll(/id="([\w-]+)"/g)].map(m => m[1]);
  ok(defined.every(d => d.startsWith("pk-")) && used.every(u => defined.includes(u)), `${id}: its gradients and filters are its own (${used.join(",")})`); });

/* Words and arrows can be read: at least 4.5 to 1 for the words on their box, 3 to 1 for an arrowhead on the map */
const rgb = c => { c = c.slice(1); if (c.length < 6) c = [...c].map(x => x + x).join(""); return [0, 2, 4, 6].map(i => parseInt(c.slice(i, i + 2) || "ff", 16)); };
const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const over = (a, b) => [0, 1, 2].map(i => a[i] * a[3] / 255 + b[i] * (1 - a[3] / 255)), ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// words that sit on a panel of the style's own (a label on a popcorn tub, a clipboard's paper); words with a dark edge round them (the arcade and Arctic titles, every sweet in Candy Land);
// and Galaxy's title, white on its original light purple, which the owner chose to keep (about 3.9 to 1 where the words sit)
const PANEL = {t_film: "#fff", t_nursing: "#fff"}, EDGED = {t_arcade: "main", arctic: "main", candy: "all"}, KEPT = {galaxy: "main"};
const P0 = [[0, 0], [60, 0], [120, 0], [180, 0]];
ids.filter(id => !C.P[id].native).forEach(id => {
  const pk = C.P[id], base = rgb(pk.base);
  [[true, 0], [false, 0], [false, 1], [false, 2]].forEach(([root, i]) => {
    const b = pk.box({w: 120, h: 40, root, i}), fill = /fill:([^;"]+)/.exec(b.o)[1], g = /url\(#([\w-]+)\)/.exec(fill), grad = g && pk.defs.slice(pk.defs.indexOf(`id="${g[1]}"`)).split("Gradient>")[0];
    const fills = PANEL[id] ? [PANEL[id]] : g ? [...grad.matchAll(/stop-color="(#\w+)"/g)].map(m => m[1]) : [fill];
    if (EDGED[id] === "all" || EDGED[id] && root) return ok(ratio(rgb(b.t.ink), rgb(b.t.halo)) >= 4.5, `${id}: the words stand out from the edge round them (${root ? "main" : "idea " + i})`);
    if (KEPT[id] && root) return;
    fills.filter(f => f[0] === "#").forEach(f => { const r = ratio(rgb(b.t.ink), over(rgb(f), base)); ok(r >= 4.5, `${id}: the words stand out from their box (${root ? "main" : "idea " + i}: ${b.t.ink} on ${f} is ${r.toFixed(2)})`); });
  });
  [0, 1, 2].forEach(i => { const L = C.drawLine(pk, P0, i, {end: true}), a = L.arrow || pk.arrow || (/stroke:\s*(#[0-9a-f]{6})/i.exec(L.st) || [])[1]; if (!a) return ok(id === "arch", `${id}: its arrowheads have a colour`);
    const r = ratio(rgb(a), base); ok(r >= 3, `${id}: an arrowhead stands out from the map (${a} on ${pk.base} is ${r.toFixed(2)})`); });
});
/* A box you coloured: any panel of its own under the words takes the colour too */
["law", "nut", "mech", "arc", "t_film", "t_nursing", "t_canada", "t_egypt"].forEach(id => { const n = {w: 140, h: 44, root: id === "t_canada" || id === "nut", i: 0}, count = q => (((q.post || "") + (q.pre || "")).match(/#123456/g) || []).length;
  ok(count(C.P[id].box(Object.assign({fill: "#123456"}, n))) > 0 && count(C.P[id].box(n)) === 0, `${id}: the panel under the words takes the box's own colour`); });
/* How a line is set changes its drawing: thickness, Dashed and Dotted, arrows, words on it */
const marks = L => ((L.pre || "") + (L.post || "")).match(/<(path|circle|ellipse|rect|g)\b/g) || [], line = (id, o, p) => C.drawLine(C.P[id], p || P0, 0, o);
ids.forEach(id => [{}, {k: 1.9, start: true, end: true}, {dash: "dashed", lab: 30}, {dash: "dotted", k: 0.6, end: true, lab: 200}].forEach(o => [P0, [[0, 0], [3, 3], [6, 6], [9, 9]]].forEach(p => { const L = C.drawLine(C.P[id], p, 1, o); ok(L && /stroke:/.test(L.st) && !bad(JSON.stringify(L)), `${id}: a line drawn as it's set (${JSON.stringify(o)})`); })));
["gaming", "thea", "mech", "t_bokeh", "t_summer", "t_diadelosmuertos", "t_brazil"].forEach(id => { const all = marks(line(id)).length, da = line(id, {dash: "dashed"}), dt = line(id, {dash: "dotted"}); ok(da.strung && dt.strung && marks(da).length < all && marks(dt).length < marks(da).length, `${id}: a string of beads shows Dashed and Dotted by leaving some out (${all}, ${marks(da).length}, ${marks(dt).length})`); });
["film", "pe", "winter", "t_nighttrain", "t_italy", "t_stpatricks", "music"].forEach(id => ok(JSON.stringify(line(id)) !== JSON.stringify(line(id, {k: 1.9})), `${id}: lines running side by side spread out on a thicker one`));
["stat", "gov", "phil", "t_july4"].forEach(id => ok(line(id).post !== line(id, {lab: 20}).post && !marks(line(id, {lab: 85})).some(m => m === "<circle" || m === "<g"), `${id}: the drawing in the middle makes way for the words on the line`));
["law", "t_stpatricks", "arc", "arch"].forEach(id => ok(line(id).post !== line(id, {end: true}).post, `${id}: the drawing at the line's end makes way for an arrow`));
/* The map's own part: Dashed keeps a wide band whole, and a line's colour goes to the drawing, not to a bar under it */
const eng = new Function("function lumOf" + between("function lumOf", "/*") .split("\nconst ")[0] + "\nconst pkHalo" + between("const pkHalo", "\n") + "\nconst PK_K" + between("const PK_K", "function edgeSvg") + ";return {lineTune, linePaint, pkHalo, autoInk};")();
["film", "pe", "autumn"].forEach(id => ["dashed", "dotted"].forEach(l => { const L = eng.lineTune(line(id, {dash: l}), {line: l, w: 2}, C.P[id]); ok(/stroke-dasharray:none/.test(L.st), `${id}: a ${l} line keeps its band whole`); }));
["winter", "opt", "t_nighttrain", "t_engineering"].forEach(id => { const L = eng.linePaint(line(id), "#ABCDEF"); ok(/stroke:\s*transparent/.test(L.st) && !/#ABCDEF/.test(L.st) && /#ABCDEF/.test((L.pre || "") + (L.post || "")), `${id}: its rails or waves take a line's colour`); });
ok(/;stroke:#ABCDEF$/.test(eng.linePaint(line("sakura"), "#ABCDEF").st) && eng.linePaint(line("sakura"), "").st === line("sakura").st, "any other line takes its colour itself, and none leaves it alone");
ok(eng.autoInk("#1E293B") === "#FFFFFF" && eng.autoInk("#FFF3BF") === "#1E293B" && eng.autoInk("#2F6FE4") === "#FFFFFF" && eng.autoInk("#3BA55D") === "#1E293B" && eng.autoInk("red") === "", "words on a coloured box: whichever of dark and white stands out more");
ok(eng.pkHalo("#F06595", "#FFFFFF", {fill: "#1E293B"}) === "#1E293B" && eng.pkHalo("#F06595", "#FFFFFF", {fill: "#FFFFFF"}) === "" && eng.pkHalo("", "#FFFFFF", {}) === "", "the soft edge round the words is the box's own colour");
/* The marks on a background are spread out */
ids.filter(id => !C.P[id].native).forEach(id => { const g = [...C.P[id].tile.svg.matchAll(/transform="translate\(([\d.-]+)[ ,]([\d.-]+)\)/g)].map(m => [+m[1], +m[2]]).filter((a, i, all) => all.findIndex(b => b[0] === a[0] && b[1] === a[1]) === all.findLastIndex(b => b[0] === a[0] && b[1] === a[1])); if (g.length < 3) return;   // (a place used again is a part inside each mark)
  ok(g.every((a, i) => g.every((b, j) => i === j || Math.hypot(a[0] - b[0], a[1] - b[1]) > 14)), `${id}: no two marks on the background sit on top of each other`); });

/* Match My Theme for any other theme: its colours and motif */
const k = C.kit({name: "Lemonade", mc: "#E8B40C", bd: "#F2D98A", ink: "#3A2A00", card: ["#FFFBEA"], paper: "#FFF6CC", motif: "M0 -10a10 10 0 1 0 0.1 0Z"});
ok(k.group === "theme" && k.base === "#FFF6CC" && k.tile.svg.includes("M0 -10a10 10") && k.box({w: 100, h: 40, root: true, i: 0}).o.includes("#E8B40C"), "a kit theme: its paper, its motif on the background, its main colour on the main idea");
const plain = C.kit({});
ok(/^#/.test(plain.base) && !bad(plain.tile.svg) && plain.tile.svg.includes("<circle"), "a theme with no kit: dots in its accent colour");
ok(C.kit({dark: true, paper: "#111111"}).dark === true, "a dark theme stays dark");
ok(C.kit({id: "t-lavender"}).id === "t-lavender" && C.kit({id: "bad id\""}).id === "kit", "a theme's style is named after the theme (safely)");
ok(C.get("nope") === null && C.get("med") === C.P.med, "an unknown style is none");

/* The map keeps its style, and the app uses it */
ok(/meta\.pack|\{pack: v \|\| null\}/.test(s) && s.includes("function packOf()"), "the map remembers its style");
ok(/"99-concept-map-packs\.js",\s*"99-concept-map\.js"/.test(require("fs").readFileSync(require("path").join(__dirname, "../src/app.json"), "utf8")), "the styles load with the map");
console.log(`concept-map-packs: ${n} checks passed`);
