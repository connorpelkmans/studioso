/* ===== module: 20-scenes-sfx.js ===== */
/* The sounds of each theme's task-done animation, moment by moment (sounds/ev/, 01-sfx.js). The theme's own sound
   (sounds/theme/<id>.mp3) starts it; these play on the frame each thing happens, placed where it is on screen:
   at: [frame, sound, {x, r: pitch, i: take}]  (a frame is 1/60 s; a list, or made for the screen size)
   spawn: {shape: sound}  as each particle of that shape appears;  streak: sound  for shooting stars;  bounce: sound  on a floor hit
   Moments a layer draws at its own random times (a ripple, a spark, a lantern) call fxOnce() in that layer's code. */
(() => {
  // a scale for things lit one after another: each a step higher
  const STEP = [1, 1.125, 1.25, 1.333, 1.5, 1.667, 1.875, 2, 2.25];
  const SFX = {
    ocean: {at: [[34, "splash", {x: 0.5}]]},
    galaxy: {streak: "swoosh", gap: 0.15},
    xmas: {at: [[16, "jingle"], [27, "lights"]]},
    neon: {at: [[5, "buzz"], [20, "buzz", {i: 1}], [22, "ring", {x: 0.5}], [34, "ring", {i: 1, x: 0.5}]]},
    summer: {bounce: "ball"},
    sunset: {at: [[10, "gull", {x: 0.15}], [35, "gull", {i: 1, x: 0.85}], [60, "gull", {x: 0.2}]]},
    music: {spawn: {note: "note", note2: "note"}, gap: 0.09},
    reading: {spawn: {flybook: "page"}},
    gaming: {at: [[56, "chip"]]},
    photography: {at: [[31, "shutter"]]},
    stpatricks: {at: [[52, "coins", {x: 0.8}]]},
    easter: {at: [[100, "crack"], [146, "tap"], [182, "peep"], [186, "tap", {i: 1}], [224, "tap"], [226, "peep", {i: 1}]]},
    halloween: {at: [[34, "bats"], [40, "swoosh", {x: 0.2}], [46, "ghost"]]},
    thanksgiving: {bounce: "acorn", at: [[24, "flap"], [40, "flap", {i: 1}], [56, "flap", {i: 2}]]},
    hanukkah: {at: Array.from({length: 9}, (_, k) => [10 + k * 8, "candle", {x: 0.5 + [0, -1, 1, -2, 2, -3, 3, -4, 4][k] * 0.08, r: STEP[k]}])},
    diwali: {at: W => { const m = Math.max(4, Math.min(9, Math.round(W / 120))), out = [];
      for (let i = 0; i < m; i++) { const o = Math.abs(i - (m - 1) / 2), f = Math.round(6 + o * 10); if (!out.some(e => e[0] === f)) out.push([f, "candle", {x: (i + 0.5) / m, r: STEP[Math.min(8, Math.floor(o))]}]); }
      return out; }},
    lavenderfields: {spawn: {honeybee: "bee"}, gap: 0.4},
    engineering: {at: [[46, "clunk"]], spawn: {en_nut: "clink", en_bolt: "clink"}, gap: 0.06},
    education: {at: [[6, "chalk"], [31, "chalk", {i: 1}], [42, "chalk", {i: 2}], [54, "chalk"], [66, "chalk", {i: 1}], [50, "pin"], [56, "pin", {i: 1}]]},
    justice: {at: [[0, "pin"], [7, "pin", {i: 1}], [14, "pin"], [21, "pin", {i: 1}], [40, "stamp"]]},
    chem: {at: [[44, "drip"], [78, "erupt"]]},
    sketchcity: {spawn: {plane: "swoosh"}, gap: 0.3},
    volcano: {at: [[0, "rumble"], [32, "rumble", {i: 1}], [64, "rumble", {i: 2}]]},
    geology: {at: W => Array.from({length: Math.max(2, Math.min(5, Math.round(W / 240)))}, (_, i) => [i * 14 + 2, "crystal", {i, x: (i + 0.5) / Math.max(2, Math.min(5, Math.round(W / 240)))}])},
    film: {at: [[30, "popcorn"]]},
    culinary: {at: [[18, "toss"]]},
    nighttrain: {spawn: {n2soft: "chuff"}, gap: 0.08},
    pottery: {at: [[132, "dip"]]},
    campfire: {at: [[26, "whoomp"]]},
    diadelosmuertos: {at: [[45, "paper"], [57, "paper", {i: 1}]]},
    holi: {at: [[0, "poof", {x: 0.2}], [22, "poof", {i: 1, x: 0.8}], [44, "poof", {i: 2, x: 0.2}], [70, "poof", {x: 0.8}], [100, "poof", {i: 1, x: 0.2}]]},
    japan: {at: [[112, "gust"]]},
    italy: {at: [[4, "swoosh"], [100, "dough"]]},
    canada: {at: [[0, "flap", {x: 0.2}], [36, "flap", {i: 1, x: 0.8}]]},
    mexico: {at: [[50, "paper"], [64, "paper", {i: 1}]]}
  };
  // the moments drawn in a layer's own code (fxOnce), so their sounds are loaded with the theme too
  const LAYER = {photography: ["peg"], easter: ["bloom"], halloween: ["candle"], koi: ["plop"], nursing: ["beep"], biology: ["bloop"], compsci: ["blip"],
    sketchcity: ["pencil"], greenhouse: ["bloom"], campfire: ["crackle"], ramadan: ["lamp"], japan: ["bloom"], morocco: ["lantern"], greece: ["flap"], brazil: ["flap"], italy: ["drop"]};
  Object.keys(Object.assign({}, SFX, LAYER)).forEach(id => {
    const fx = THEME_FX[id]; if (!fx) return;
    const s = Object.assign({}, SFX[id] || {}), at = s.at;
    // a list for a screen size: its sounds named once for loading ahead
    if (typeof at === "function") s.layer = at(1200, 800).map(e => e[1]);
    s.layer = (s.layer || []).concat(LAYER[id] || []);
    fx.sfx = s;
  });
})();
