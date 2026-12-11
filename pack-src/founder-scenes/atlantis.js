/* Atlantis: a sunken city on the seabed under shafts of sunlight. A terraced palace with a great gold-ribbed dome and a glowing
   crystal on top, towers, a grand stair guarded by seahorse statues, glowing crystal pillars, ruined colonnades and a far skyline.
   A reef of brain coral, fan coral, sponges and anemones; a sea turtle, a manta, an octopus, a crab, clownfish, jellyfish and
   schools of fish. By night the windows, crystals and the whole reef glow. */
const K = require("./kit.js");
const {W, H, poly, rect, circ, ell, seg, seed, R, ridge, below, smooth, P, Sk, lin, rad, AN, sparkle, svg, n1, PT} = K;
const C = {
  L: {sea: [["0", "#9BEAEA"], [".35", "#4FC2D4"], [".75", "#2A8EB4"], ["1", "#226E9C"]], surf: "#D8FBF6", ray: "#FFFFFF", far: "#6CBCD2", far2: "#52A8C4", farWin: "#9ADCE8", rock: "#3E7E9A", rockHi: "#5A9AB4", rockSh: "#2E6684",
    marble: "#F4F8F2", marbleSh: "#CFE4E4", marbleDk: "#A8CCD2", dome: "#4FD0C4", domeSh: "#34AAA6", gold: "#F2C14E", goldSh: "#D39A2C", win: "#2E6E8E", orb: "#FFFFFF", crystal: "#A8F4F0", crystalSh: "#6ADAD8",
    sand: "#F2DEB0", sandSh: "#E0C690", sandDk: "#CDB07A", kelp: "#4E9A6A", kelpHi: "#6CB87E", c1: "#FF7A8A", c2: "#FFA45A", c3: "#B88AE8", c4: "#FF6AA8", c5: "#FFD36A", c6: "#5AC8A8",
    fish1: "#FFB04A", fish2: "#FFE27A", fish3: "#7AD8FF", turtle: "#7CC08A", turtleSp: "#A8DCA8", shell: "#8A6A4A", shellHi: "#B08A5A", shellLn: "#6A4E36", belly: "#F2E2B0",
    manta: "#2E6A8E", mantaHi: "#4A8AAE", jelly: "#FFB8E0", bub: "#FFFFFF", glow: "rgba(0,0,0,0)", tab: "#B8CED0", tabDk: "#7E9AA0", octo: "#E8786A", octoHi: "#FF9A8A", crab: "#E8604E", urchin: "#4A3A6A", clown: "#FF8A3D", caust: "#FFFFFF"},
  D: {sea: [["0", "#0E3A5A"], [".35", "#0A2A4A"], [".75", "#071E3A"], ["1", "#06162E"]], surf: "#3A7AA0", ray: "#8AD8FF", far: "#0E2E4E", far2: "#0C2846", farWin: "#5AE0F0", rock: "#2C4C72", rockHi: "#46709A", rockSh: "#1C3658",
    marble: "#B8C8D8", marbleSh: "#8EA4BC", marbleDk: "#6E86A2", dome: "#2E8E9A", domeSh: "#1E6A7A", gold: "#E8B444", goldSh: "#A8782A", win: "#7AF6FF", orb: "#BFFAFF", crystal: "#7AF6FF", crystalSh: "#3AC8D8",
    sand: "#3A4A66", sandSh: "#2E3C56", sandDk: "#243046", kelp: "#1E4A4A", kelpHi: "#2A6058", c1: "#FF5AA8", c2: "#FF9A4A", c3: "#B87AFF", c4: "#5AF0E0", c5: "#FFE27A", c6: "#3AE0B0",
    fish1: "#5AE0FF", fish2: "#A8FFE8", fish3: "#FF8AD8", turtle: "#3A7A5A", turtleSp: "#4E946E", shell: "#4A3A2E", shellHi: "#5E4A38", shellLn: "#2E2218", belly: "#8A8A6A",
    manta: "#0E3050", mantaHi: "#1A4468", jelly: "#9AF8FF", bub: "#BFFAFF", glow: "#7AF6FF", tab: "#7488A0", tabDk: "#4E627C", octo: "#B85A8A", octoHi: "#D87AAA", crab: "#C84A3E", urchin: "#2A2048", clown: "#FF8A3D", caust: "#7AF6FF"}};

module.exports = (dk, o = {}) => { const NO = o.no || "03", OF = o.of || 10, KIND = o.kind || "FOUNDER"; const c = C[dk ? "D" : "L"], id = "at" + (dk ? "d" : "l"); seed(31);
  let defs = lin(id + "sea", c.sea) + lin(id + "ray", [[0, c.ray, dk ? .2 : .45], [1, c.ray, 0]]) + rad(id + "g", [[0, c.glow, .8], [1, c.glow, 0]]) + rad(id + "orb", [[0, c.orb, .95], [.4, c.orb, .4], [1, c.orb, 0]])
    + rad(id + "jg", [[0, c.jelly, .7], [1, c.jelly, 0]]) + lin(id + "dome", [[0, c.dome], [1, c.domeSh]], 1, 0) + lin(id + "cry", [[0, c.crystal], [1, c.crystalSh]], 1, 0)
    + lin(id + "haze", [[0, dk ? "#0A2A4A" : "#4FC2D4", 0], [1, dk ? "#0A2A4A" : "#4FC2D4", .7]]);
  let b = `<rect width="${W}" height="${H}" fill="url(#${id}sea)"/>`;
  // ---------- the surface ----------
  let surf = ""; for (let i = 0; i < 22; i++) { const x = i * 62 + R(-10, 10); surf += ell(x, R(14, 40), R(22, 40), R(3, 6)); }
  b += AN("s-shim", P(surf, c.surf, `opacity=".7"`), "--sx:16px;animation-duration:5s");
  b += P(ridge(0, [[8, 50, 0], [4, 17, 1]], 10).map(([x, y]) => [x, y + 6]).reduce((d, p, i) => d + (i ? "L" : "M") + PT(p[0], p[1]), "") + "V-20H-40Z", c.surf, `opacity=".5"`);
  b += [[90, 70, 0], [300, 110, -2], [560, 80, -4], [820, 120, -6], [1080, 90, -3]].map(([x, w, d]) => AN("s-ray", P(poly([[x, -10], [x + w, -10], [x + w + 120, 820], [x - 60, 820]]), `url(#${id}ray)`), `animation-delay:${d}s`)).join("");
  // ---------- a manta gliding far off ----------
  const manta = `${P("M0 -12C14 -14 34 -10 76 -30C66 -8 46 10 22 16C12 18 6 22 0 24C-6 22 -12 18 -22 16C-46 10 -66 -8 -76 -30C-34 -10 -14 -14 0 -12Z", c.manta, `opacity=".8"`)}${P("M-6 -12C-8 -20 -4 -24 -2 -22L-1 -12ZM6 -12C8 -20 4 -24 2 -22L1 -12Z", c.manta, `opacity=".8"`)}${P("M0 -8C10 -8 26 -6 40 -14C30 -4 16 4 0 6C-16 4 -30 -4 -40 -14C-26 -6 -10 -8 0 -8Z", c.mantaHi, `opacity=".5"`)}${Sk("M0 24C2 44 -4 62 0 80", c.manta, 2, `opacity=".8"`)}`;
  b += AN("s-swim", `<g transform="translate(0 150) rotate(90) scale(.7)"><g transform="rotate(-90)">${AN("s-bob", manta, "--b:-6px;animation-duration:3s")}</g></g>`, "animation-duration:80s;animation-delay:-20s");
  // ---------- far skyline of the sunken city ----------
  // (every building runs down to 610, under the seabed ridge in front of it, so none floats where the ridge dips)
  let fr = "", fw = "";
  [[70, 520, 34, 210, 1], [150, 540, 24, 150, 0], [240, 520, 40, 120, 2], [1040, 520, 40, 120, 2], [1120, 520, 30, 220, 1], [1210, 540, 24, 160, 0], [960, 556, 20, 110, 0], [330, 560, 18, 100, 0]].forEach(([x, y, w, h, k]) => {
    fr += rect(x - w / 2, y - h, w, h + (610 - y)); if (k === 1) fr += `M${x - w / 2 - 4} ${y - h}Q${x - w / 2} ${y - h - w * 1.1} ${x} ${y - h - w * 1.6}Q${x + w / 2} ${y - h - w * 1.1} ${x + w / 2 + 4} ${y - h}Z`; else if (k === 2) fr += `M${x - w / 2 - 6} ${y - h}A${w / 2 + 6} ${w / 2 + 6} 0 0 1 ${x + w / 2 + 6} ${y - h}Z`; else fr += poly([[x - w / 2 - 4, y - h], [x, y - h - w * 1.6], [x + w / 2 + 4, y - h]]);
    for (let r = 0; r < Math.floor(h / 40); r++) fw += rect(x - 3, y - h + 16 + r * 40, 6, 12); });
  fr += `M300 610V476A50 50 0 0 1 400 476V610H380V486A30 30 0 0 0 320 486V610Z M880 610V486A44 44 0 0 1 968 486V610H950V496A26 26 0 0 0 898 496V610Z`;
  let aq = ""; for (let i = 0; i < 7; i++) { const x = 0 + i * 46; aq += `M${x} 470H${x + 46}V610H${x + 38}V500A15 15 0 0 0 ${x + 8} 500V610H${x}Z`; } fr += aq + rect(0, 460, 322, 12);
  b += P(fr, c.far, `opacity=".85"`) + P(fw, c.farWin, `opacity="${dk ? .9 : .5}"`);
  b += P(below(ridge(566, [[18, 90, .4], [8, 30, 1]], 10)), c.far2);
  b += `<rect x="0" y="380" width="${W}" height="200" fill="url(#${id}haze)"/>`;
  // ---------- the palace rock ----------
  const cx = 640, base = 556;
  b += P(smooth([[cx - 410, 680], [cx - 384, base + 44], [cx - 330, base + 2], [cx, base - 4], [cx + 330, base + 2], [cx + 384, base + 44], [cx + 410, 680]], false) + "Z", c.rock);
  const crystal0 = (x, y, h, w) => P(poly([[x - w, y], [x - w, y - h * .8], [x, y - h], [x + w, y - h * .8], [x + w, y]]), `url(#${id}cry)`) + P(poly([[x, y], [x, y - h], [x + w, y - h * .8], [x + w, y]]), c.crystalSh, `opacity=".6"`);
  // boulders bulging along the rock's edge, each with a lit top and a shaded underside
  [[cx - 372, 612, 46, 34], [cx - 300, 586, 40, 26], [cx + 300, 588, 44, 26], [cx + 370, 616, 48, 36], [cx - 200, 600, 34, 18], [cx + 210, 602, 36, 18]].forEach(([x, y, rx, ry]) => {
    b += P(smooth([[x - rx, y + ry * .6], [x - rx * .9, y - ry * .3], [x - rx * .3, y - ry], [x + rx * .4, y - ry * .9], [x + rx, y - ry * .1], [x + rx * .9, y + ry * .6]], false) + "Z", c.rock)
      + P(smooth([[x - rx * .8, y - ry * .2], [x - rx * .3, y - ry * .9], [x + rx * .4, y - ry * .8], [x + rx * .1, y - ry * .55], [x - rx * .5, y - ry * .05]], false) + "Z", c.rockHi, `opacity=".75"`); });
  // ledges and strata across the face, and dark cracks
  let rl = "", ck = ""; for (let i = 0; i < 11; i++) { const x = cx - 340 + R(0, 620), y = R(base + 26, 660); rl += `M${PT(x, y)}q${n1(R(20, 40))} ${n1(R(-6, 4))} ${n1(R(50, 90))} ${n1(R(-2, 6))}`; }
  for (let i = 0; i < 7; i++) { const x = cx - 320 + R(0, 640), y = R(base + 20, 640); ck += `M${PT(x, y)}l${n1(R(-6, 6))} ${n1(R(8, 14))}l${n1(R(-8, 8))} ${n1(R(6, 12))}`; }
  b += Sk(rl, c.rockSh, 3, `opacity=".8"`) + Sk(rl, c.rockHi, 1.4, `opacity=".45" transform="translate(0 -2.5)"`) + Sk(ck, dk ? "#0A1A30" : c.rockSh, 2, `opacity=".7"`);
  [1, -1].forEach(m => { b += P(smooth([[cx - m * 384, base + 44], [cx - m * 330, base + 2], [cx - m * 120, base], [cx - m * 220, base + 16], [cx - m * 350, base + 50]], false) + "Z", c.rockHi, `opacity=".6"`); });
  // a lit rim along the top of the rock, where the light falls
  b += Sk(smooth([[cx - 352, base + 14], [cx - 320, base + 2], [cx, base - 4], [cx + 320, base + 2], [cx + 352, base + 14]], false), c.rockHi, 4, `opacity=".9"`);
  // the cut-stone foundation the terrace stands on, with a shadow under it
  { let fj = ""; for (let r = 0; r < 2; r++) for (let x = cx - 316 + (r ? 22 : 0); x < cx + 316; x += 44) fj += seg(x, base + 4 + r * 9, x, base + 13 + r * 9);
    b += P(rect(cx - 318, base + 2, 636, 20), c.marbleDk) + Sk(fj + seg(cx - 318, base + 12.5, cx + 318, base + 12.5), c.rockSh, 1.4, `opacity=".7"`)
      + P(rect(cx - 318, base + 2, 636, 2), "#FFFFFF", `opacity=".25"`) + P(smooth([[cx - 322, base + 22], [cx, base + 30], [cx + 322, base + 22]], false) + "Z", "#000", `opacity=".25"`); }
  // sea grass tufts and coral clumps growing on the rock, and (at night) glowing crystal shards and specks in it
  // each tuft and coral clump grows out of a little mound of rock (drawn over their roots), so none floats on the rock face
  const mound = (x, y, w) => P(`M${x - w} ${y + 4}Q${x - w * .6} ${y - 6} ${x} ${y - 6}Q${x + w * .6} ${y - 6} ${x + w} ${y + 4}Z`, c.rock)
    + Sk(`M${x - w * .7} ${y - 1}Q${x - w * .3} ${y - 6} ${x + w * .2} ${y - 5.5}`, c.rockHi, 2.2, `opacity=".9"`) + P(`M${x - w} ${y + 4}Q${x} ${y + 9} ${x + w} ${y + 4}Z`, c.rockSh, `opacity=".7"`);
  const tufts = [[cx - 352, 616], [cx - 262, 622], [cx - 142, 632], [cx + 148, 630], [cx + 262, 624], [cx + 350, 618]];
  // (each tuft sways on its own about its own root: one group for all of them would pivot about the middle of the rock and
  // lift the far ones off it)
  b += tufts.map(([x, y], i) => { let t = ""; for (let k = -2; k <= 2; k++) t += `M${x + k * 3} ${y}q${k * 2 - 1} -8 ${k * 4} ${-R(12, 18)}`;
    return AN("s-swayb", Sk(t, c.kelp, 2.4), `--a:6deg;animation-duration:${n1(3.6 + i * .3)}s;animation-delay:${n1(-i * .7)}s`) + mound(x, y - 2, 13); }).join("");
  b += [[cx - 300, 640, c.c4], [cx - 196, 648, c.c2], [cx + 196, 646, c.c3], [cx + 316, 642, c.c1]].map(([x, y, col]) => P(circ(x, y, 6) + circ(x + 7, y - 3, 5) + circ(x - 6, y - 4, 4.5), col) + P(circ(x - 1, y - 3, 1.6) + circ(x + 6, y - 5, 1.4), "#FFFFFF", `opacity=".5"`) + mound(x + 1, y + 10, 14)).join("");
  if (dk) { b += [[cx - 250, 626, 14, 5], [cx - 230, 630, 9, 3.5], [cx + 240, 628, 16, 5.5], [cx + 262, 632, 10, 4]].map(([x, y, h, w], i) => AN("s-glow", P(circ(x, y - h * .5, h * 1.4), `url(#${id}g)`, `opacity=".7"`), `--lo:.35;animation-delay:${-i * .9}s`) + crystal0(x, y, h, w)).join("");
    let sp = ""; for (let i = 0; i < 16; i++) sp += AN("s-glow", P(circ(cx - 360 + R(0, 720), R(base + 30, 650), R(1, 1.8)), c.glow), `--lo:.15;animation-delay:${n1(-R(0, 3))}s;animation-duration:${n1(R(2.4, 4))}s`); b += sp; }
  // the lower terrace wall with arches and gold trim
  b += P(rect(cx - 300, base - 40, 600, 44), c.marbleSh) + P(rect(cx + 90, base - 40, 210, 44), c.marbleDk, `opacity=".5"`) + P(rect(cx - 306, base - 46, 612, 8), c.marble) + P(rect(cx - 306, base - 40, 612, 3), c.gold);
  let ta = ""; for (let x = cx - 284; x < cx + 290; x += 36) { if (Math.abs(x + 10 - cx) < 90) continue; ta += `M${x} ${base}V${base - 20}A10 10 0 0 1 ${x + 20} ${base - 20}V${base}Z`; } b += P(ta, dk ? c.win : c.win, `opacity="${dk ? .9 : .7}"`);
  // crystal pillars on the terrace ends
  const crystal = (x, y, h, w) => P(poly([[x - w, y], [x - w, y - h * .8], [x, y - h], [x + w, y - h * .8], [x + w, y]]), `url(#${id}cry)`) + P(poly([[x, y], [x, y - h], [x + w, y - h * .8], [x + w, y]]), c.crystalSh, `opacity=".6"`) + P(poly([[x - w * .6, y - h * .2], [x - w * .6, y - h * .75], [x - w * .2, y - h * .85], [x - w * .2, y - h * .25]]), "#FFFFFF", `opacity=".55"`);
  [[cx - 292, 92, 11], [cx - 270, 66, 8], [cx + 292, 92, 11], [cx + 270, 66, 8]].forEach(([x, h, w], i) => { if (dk) b += AN("s-glow", P(circ(x, base - 46 - h * .5, h * .9), `url(#${id}g)`, `opacity=".6"`), `--lo:.4;animation-delay:${-i * .7}s`); b += crystal(x, base - 46, h, w); });
  // towers
  const tower = (x, yb, h, w) => { let o = P(rect(x - w / 2, yb - h, w, h), c.marble) + P(rect(x + w * .14, yb - h, w * .36, h), c.marbleSh);
    let crs = ""; for (let y = yb - h + 18; y < yb - 10; y += 22) crs += seg(x - w / 2, y, x + w / 2, y); o += Sk(crs, c.marbleDk, 1, `opacity=".35"`);
    o += P(rect(x - w / 2 - 4, yb - 12, w + 8, 12), c.marbleSh) + P(rect(x - w / 2 - 4, yb - 12, w + 8, 2), c.marbleDk, `opacity=".6"`);
    for (let k = 0; k < 4; k++) { const y = yb - h + 26 + k * 46; if (y < yb - 34) o += P(`M${x - 11} ${y + 26}V${y + 8}A11 11 0 0 1 ${x + 11} ${y + 8}V${y + 26}Z`, c.marbleDk, `opacity=".5"`) + P(`M${x - 8} ${y + 24}V${y + 8}A8 8 0 0 1 ${x + 8} ${y + 8}V${y + 24}Z`, c.win) + P(rect(x - 12, y + 24, 24, 3.5), c.gold); }
    o += P(rect(x - w / 2 - 6, yb - h - 10, w + 12, 12), c.marbleDk) + P(rect(x - w / 2 - 6, yb - h - 2, w + 12, 3), c.gold);
    o += P(rect(x - w / 2 - 4, yb - h - 26, w + 8, 16), c.marble) + P([-1, 0, 1].map(k => rect(x + k * w * .3 - 3, yb - h - 24, 6, 12)).join(""), c.win);
    o += P(`M${x - w / 2 - 2} ${yb - h - 26}Q${x - w / 2 - 2} ${yb - h - 26 - w * 1.0} ${x} ${yb - h - 26 - w * 1.5}Q${x + w / 2 + 2} ${yb - h - 26 - w * 1.0} ${x + w / 2 + 2} ${yb - h - 26}Z`, `url(#${id}dome)`);
    o += P(`M${x} ${yb - h - 26 - w * 1.5}Q${x + w / 2 + 2} ${yb - h - 26 - w * 1.0} ${x + w / 2 + 2} ${yb - h - 26}H${x + w * .12}Q${x + w * .22} ${yb - h - 26 - w * .8} ${x} ${yb - h - 26 - w * 1.5}Z`, c.domeSh, `opacity=".55"`)
      + P(`M${x - w * .3} ${yb - h - 30}Q${x - w * .32} ${yb - h - 26 - w * .7} ${x - w * .08} ${yb - h - 26 - w * 1.3}Q${x - w * .2} ${yb - h - 26 - w * .7} ${x - w * .18} ${yb - h - 30}Z`, "#FFFFFF", `opacity="${dk ? .12 : .3}"`)
      + P(rect(x - w / 2 - 4, yb - h - 30, w + 8, 4), c.gold);
    o += Sk(`M${x} ${yb - h - 26 - w * 1.5}Q${x - w * .2} ${yb - h - 26 - w * .7} ${x - w * .3} ${yb - h - 26}M${x} ${yb - h - 26 - w * 1.5}Q${x + w * .2} ${yb - h - 26 - w * .7} ${x + w * .3} ${yb - h - 26}`, c.gold, 1.6, `opacity=".8"`);
    o += Sk(seg(x, yb - h - 26 - w * 1.5, x, yb - h - 26 - w * 1.5 - 24), c.gold, 3) + P(circ(x, yb - h - 26 - w * 1.5 - 28, 5), c.gold); return o; };
  b += tower(cx - 250, base - 46, 200, 52) + tower(cx + 250, base - 46, 200, 52) + tower(cx - 175, base - 46, 140, 42) + tower(cx + 175, base - 46, 140, 42);
  // a balustrade along the terrace top, either side of the hall
  { let bal = ""; for (let x = cx - 300; x <= cx + 300; x += 9) { if (Math.abs(x - cx) < 172) continue; bal += `M${x - 2.4} ${base - 46}h4.8l-1 -4l1.4 -3l-1.4 -3h-3.6l-1.4 3l1.4 3Z`; }
    b += P(bal, c.marble) + P(rect(cx - 304, base - 60, 132, 5) + rect(cx + 172, base - 60, 132, 5), c.marble) + P(rect(cx - 304, base - 56, 132, 1.5) + rect(cx + 172, base - 56, 132, 1.5), c.marbleDk, `opacity=".5"`); }
  // banners on the tall towers
  [cx - 250, cx + 250].forEach((x, i) => { b += AN("s-sway", P(`M${x - 10} ${base - 206}h20v40l-10 -8l-10 8Z`, i ? c.c3 : c.c6) + P(rect(x - 10, base - 206, 20, 4), c.gold) + P(circ(x, base - 186, 4), c.gold), `--a:4deg;animation-duration:${3.4 + i * .5}s`); });
  // ---------- the central hall ----------
  const hb = base - 46;
  b += P(rect(cx - 150, hb - 150, 300, 150), c.marble) + P(rect(cx + 56, hb - 150, 94, 150), c.marbleSh);
  b += P(rect(cx - 160, hb - 162, 320, 14), c.marbleDk) + P(rect(cx - 160, hb - 150, 320, 3), c.gold) + P(rect(cx - 160, hb - 12, 320, 12), c.marbleDk);
  let cols = "", caps = "", arches = ""; for (let i = 0; i < 8; i++) { const x = cx - 133 + i * 38; cols += rect(x - 7, hb - 140, 14, 128); caps += rect(x - 10, hb - 146, 20, 6) + rect(x - 10, hb - 16, 20, 6); if (i < 7) arches += `M${x + 8} ${hb - 16}V${hb - 96}A11 11 0 0 1 ${x + 30} ${hb - 96}V${hb - 16}Z`; }
  let afr = "", key = "", vol = ""; for (let i = 0; i < 7; i++) { const x = cx - 133 + i * 38; afr += `M${x + 6} ${hb - 16}V${hb - 96}A13 13 0 0 1 ${x + 32} ${hb - 96}V${hb - 16}Z`; key += poly([[x + 16, hb - 110], [x + 22, hb - 110], [x + 23, hb - 103], [x + 15, hb - 103]]); }
  for (let i = 0; i < 8; i++) { const x = cx - 133 + i * 38; vol += circ(x - 9, hb - 141, 3) + circ(x + 9, hb - 141, 3); }
  b += P(afr, c.marbleSh) + P(arches, c.win, dk ? `opacity=".9"` : `opacity=".75"`) + P(cols, c.marble) + P(caps, c.marbleDk) + P(vol, c.marbleDk) + P(key, c.gold);
  // light falling on the left of each column, shade on the right
  { let csh = ""; for (let i = 0; i < 8; i++) { const x = cx - 133 + i * 38; csh += rect(x + 3, hb - 140, 4, 124); } b += P(csh, c.marbleSh, `opacity=".7"`); }
  let flute = ""; for (let i = 0; i < 8; i++) { const x = cx - 133 + i * 38; flute += seg(x - 3, hb - 138, x - 3, hb - 18) + seg(x + 3, hb - 138, x + 3, hb - 18); } b += Sk(flute, c.marbleSh, 1.2);
  // the attic behind the pediment: a stepped marble block the dome's drum stands on, down to the hall's cornice
  { const ay = hb - 222, at = hb - 162;
    b += P(rect(cx - 124, at - 26, 248, 26), c.marbleDk) + P(rect(cx - 110, ay, 220, at - 26 - ay), c.marble) + P(rect(cx + 40, ay, 70, at - 26 - ay), c.marbleSh)
      + P(rect(cx - 128, at - 30, 256, 6), c.marbleSh) + P(rect(cx - 128, at - 24, 256, 2), c.gold);
    let pl = ""; [-96, -64, 64, 96].forEach(o => { pl += rect(cx + o - 5, ay + 4, 10, at - 34 - ay); }); b += P(pl, c.marbleSh, `opacity=".8"`); }
  // pediment with a trident and waves in relief
  { let den = ""; for (let x = cx - 156; x < cx + 156; x += 10) den += rect(x, hb - 158, 5, 5); b += P(den, c.marbleSh); }
  b += P(rect(cx - 160, hb - 148, 320, 4), "#000", `opacity=".12"`);
  b += P(poly([[cx - 172, hb - 162], [cx, hb - 222], [cx + 172, hb - 162]]), c.marble) + P(poly([[cx, hb - 222], [cx + 172, hb - 162], [cx + 30, hb - 162]]), c.marbleSh) + Sk(poly([[cx - 150, hb - 166], [cx, hb - 214], [cx + 150, hb - 166]]), c.marbleDk, 2);
  b += Sk(`M${cx} ${hb - 168}V${hb - 206}M${cx - 12} ${hb - 196}V${hb - 186}Q${cx - 12} ${hb - 180} ${cx} ${hb - 180}Q${cx + 12} ${hb - 180} ${cx + 12} ${hb - 186}V${hb - 196}`, c.gold, 3) + P(`M${cx} ${hb - 212}l-4 8h8Z M${cx - 12} ${hb - 202}l-3 7h6Z M${cx + 12} ${hb - 202}l-3 7h6Z`, c.gold);
  b += Sk(`M${cx - 110} ${hb - 172}q10 -8 20 0q10 8 20 0q10 -8 20 0M${cx + 50} ${hb - 172}q10 -8 20 0q10 8 20 0q10 -8 20 0`, c.marbleDk, 2);
  b += P(circ(cx - 172, hb - 160, 5) + circ(cx + 172, hb - 160, 5), c.gold);
  // ---------- the great dome ----------
  const dy = hb - 222;
  b += P(rect(cx - 96, dy - 46, 192, 50), c.marble) + P(rect(cx + 34, dy - 46, 62, 50), c.marbleSh) + P(rect(cx - 114, dy - 6, 228, 10), c.marbleDk) + P(rect(cx - 114, dy + 2, 228, 2), c.gold);
  let dw = "", dfr = "", dpl = ""; for (let i = 0; i < 6; i++) { const x = cx - 75 + i * 30; dw += `M${x - 7} ${dy - 8}V${dy - 28}A7 7 0 0 1 ${x + 7} ${dy - 28}V${dy - 8}Z`; dfr += `M${x - 10} ${dy - 7}V${dy - 28}A10 10 0 0 1 ${x + 10} ${dy - 28}V${dy - 7}Z`; if (i < 5) dpl += rect(x + 13, dy - 40, 4, 34); }
  b += P(dfr, c.marbleDk, `opacity=".55"`) + P(dw, c.win) + P(dpl, c.marbleSh) + P(rect(cx - 96, dy - 42, 192, 3), c.marbleDk, `opacity=".6"`);
  b += P(`M${cx - 112} ${dy - 44}A112 104 0 0 1 ${cx + 112} ${dy - 44}Z`, `url(#${id}dome)`);
  b += P(`M${cx - 70} ${dy - 110}Q${cx - 40} ${dy - 140} ${cx} ${dy - 146}Q${cx - 50} ${dy - 126} ${cx - 82} ${dy - 80}Z`, "#FFFFFF", `opacity="${dk ? .1 : .35}"`);
  let ribs = ""; [-.72, -.36, 0, .36, .72].forEach(t => { ribs += `M${cx + t * 112} ${dy - 44}Q${cx + t * 70} ${dy - 118} ${cx} ${dy - 148}`; }); b += Sk(ribs, c.gold, 3, `opacity=".9"`);
  let scale = ""; for (let r = 0; r < 3; r++) for (let k = -4; k <= 4; k++) { const x = cx + k * 22 + (r % 2) * 11, y = dy - 62 - r * 26; if (Math.abs(x - cx) < 100 - r * 26) scale += `M${x - 9} ${y}q9 9 18 0`; } b += Sk(scale, c.domeSh, 1.6, `opacity=".6"`);
  b += P(rect(cx - 118, dy - 48, 236, 8), c.gold) + P(rect(cx - 118, dy - 42, 236, 2), c.goldSh) + P([-.72, -.36, 0, .36, .72].map(t => circ(cx + t * 112, dy - 49, 3.4)).join(""), c.gold) + P(rect(cx - 118, dy - 40, 236, 3), "#000", `opacity=".15"`);
  // lantern cupola with the crystal on top
  b += P(rect(cx - 18, dy - 176, 36, 30), c.marble) + P(rect(cx - 10, dy - 172, 6, 22) + rect(cx + 4, dy - 172, 6, 22), c.win) + P(rect(cx + 6, dy - 176, 12, 30), c.marbleSh) + P(rect(cx - 21, dy - 178, 42, 4), c.marbleDk) + P(`M${cx - 24} ${dy - 176}Q${cx} ${dy - 204} ${cx + 24} ${dy - 176}Z`, c.gold) + P(`M${cx} ${dy - 190}Q${cx + 14} ${dy - 188} ${cx + 24} ${dy - 176}H${cx}Z`, c.goldSh, `opacity=".7"`) + P(rect(cx - 22, dy - 150, 44, 5), c.gold);
  b += AN("s-pulse", `<circle cx="${cx}" cy="${dy - 236}" r="66" fill="url(#${id}orb)"/>`, "animation-duration:4s");
  // the crystal stands in a gold cup on a short neck rising from the cupola's roof, held by four prongs
  b += P(rect(cx - 5, dy - 200, 10, 14), c.goldSh) + P(rect(cx - 5, dy - 200, 4, 14), c.gold) + P(rect(cx - 9, dy - 193, 18, 4), c.gold)
    + crystal(cx, dy - 202, 54, 13) + P(circ(cx, dy - 232, 5), "#FFFFFF", `opacity=".8"`)
    + P(`M${cx - 17} ${dy - 210}Q${cx} ${dy - 204} ${cx + 17} ${dy - 210}L${cx + 13} ${dy - 198}Q${cx} ${dy - 194} ${cx - 13} ${dy - 198}Z`, c.gold) + P(`M${cx + 2} ${dy - 205}Q${cx + 10} ${dy - 206} ${cx + 17} ${dy - 210}L${cx + 13} ${dy - 198}Q${cx + 8} ${dy - 196.5} ${cx + 2} ${dy - 196}Z`, c.goldSh)
    + Sk(`M${cx - 15} ${dy - 209}L${cx - 13} ${dy - 222}M${cx + 15} ${dy - 209}L${cx + 13} ${dy - 222}M${cx - 6} ${dy - 206}L${cx - 6} ${dy - 218}M${cx + 6} ${dy - 206}L${cx + 6} ${dy - 218}`, c.gold, 2.4)
    + P(circ(cx - 13, dy - 223, 2.2) + circ(cx + 13, dy - 223, 2.2), c.gold);
  b += AN("s-tw", P(sparkle(cx + 30, dy - 262, 9), "#FFFFFF"), "animation-duration:3s") + AN("s-tw", P(sparkle(cx - 34, dy - 222, 6), "#FFFFFF"), "animation-duration:3.4s;animation-delay:-1.4s");
  if (dk) b += AN("s-glow", P(circ(cx, hb - 70, 170), `url(#${id}g)`, `opacity=".35"`), "--lo:.4;animation-duration:4s");
  // ---------- the grand stair, guarded by seahorse statues ----------
  for (let i = 0; i < 15; i++) { const w = 170 + i * 26, y = base - 40 + i * 12; b += P(rect(cx - w / 2, y, w, 12), i % 2 ? c.marbleSh : c.marble) + P(rect(cx - w / 2, y + 10, w, 2), c.marbleDk, `opacity=".6"`); }
  const tube = (pts, w0, w1) => { const n = pts.length, g = i => pts[Math.max(0, Math.min(n - 1, i))], c = [];
      for (let i = 0; i < n - 1; i++) for (let k = 0; k < 10; k++) { const t = k / 10, p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2), t2 = t * t, t3 = t2 * t;
        c.push([0, 1].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3))); }
      c.push(pts[n - 1]); const L = [], Rt = [], nm = [];
      c.forEach((q, i) => { const a = c[Math.max(0, i - 1)], b2 = c[Math.min(c.length - 1, i + 1)], dx = b2[0] - a[0], dy = b2[1] - a[1], l = Math.hypot(dx, dy) || 1, w = (w0 + (w1 - w0) * i / (c.length - 1)) / 2;
        L.push([q[0] - dy / l * w, q[1] + dx / l * w]); Rt.push([q[0] + dy / l * w, q[1] - dx / l * w]); nm.push([q, -dy / l, dx / l, w]); });
      return {d: poly(L.concat(Rt.reverse())) , nm}; };
  // a seahorse facing left; live: its fins flutter, it blinks and rocks; otherwise it's a still carving (the stair's statues)
  const seahorse = ({col, sh, fin, live}) => { const dkI = "#14202E", A = (cls, inner, st, tf) => live ? AN(cls, inner, st, tf) : (tf ? `<g transform="${tf}">${inner}</g>` : inner);
    const tl = tube([[3, 12], [5, 24], [4, 34], [-1, 41], [-8, 42], [-12, 37], [-10, 32], [-6, 32.5], [-5.5, 35.5]], 13, 2.2);
    const bodyD = smooth([[-23, -30], [-16, -29], [-10, -27], [-6, -21], [-9, -12], [-11, -1], [-7, 10], [-2, 18], [9, 16], [12, 4], [12, -8], [9, -19], [7, -26], [10, -33], [5, -40], [-3, -39], [-10, -35], [-16, -33.5], [-23, -33]], true);
    let rings = ""; tl.nm.forEach(([q, nx, ny, w], i) => { if (i > 4 && i % 8 === 0 && i < tl.nm.length - 22) rings += `M${PT(q[0] - nx * w * .75, q[1] - ny * w * .75)}L${PT(q[0] + nx * w * .75, q[1] + ny * w * .75)}`; });
    const dorsal = P("M0 -9C8 -12 14 -6 15 0C14 6 8 10 0 9Z", fin) + Sk("M0 -6L12 -5M0 -2L14 -1M0 2L13 3M0 6L10 7", "#FFFFFF", .9, `opacity=".45"`);
    const pect = P("M0 0C5 -5 10 -3 10 1C9 4 4 5 0 2Z", fin);
    return A("s-sway", P(tl.d, col) + Sk(rings, sh, 1.2, `opacity=".45"`)
      + A("s-sway", dorsal, "--a:16deg;animation-duration:.28s;transform-origin:0% 50%", "translate(11 -2) scale(.72)")
      + P(bodyD, col)
      + P("M8 -24C11 -14 12 -2 10 10C6 16 2 18 -1 18C6 10 8 -4 5 -18Z", sh, `opacity=".22"`)
      + P("M-8 -14C-10 -6 -10 2 -6 10C-8 2 -8 -6 -6 -12Z", "#FFFFFF", `opacity=".35"`)
      + Sk("M-9 -14Q-3 -12 4 -15M-10 -7Q-3 -5 8 -8M-10 0Q-2 2 10 -1M-8 7Q-1 9 10 6M-4 13Q2 15 8 12", sh, 1.2, `opacity=".4"`)
      + P("M-3 -39Q-2 -44 0 -45Q1 -42 2 -46Q4 -43 5 -45Q7 -41 8 -37Z", col)
      + P("M9 -18L14 -19L11 -14Z M10 -8L15 -8L11.5 -4Z M10 2L14.5 3L10.5 6Z", col)
      + P(ell(-22, -31.5, 1.6, 1.4), sh, `opacity=".6"`) + (live ? P(circ(-6, -27, 2.4), c.c1, `opacity=".45"`) : "")
      + A("s-blink", (live ? P(circ(-3, -33, 3.6), "#FFFFFF") + P(circ(-3.8, -33, 2.1), dkI) + P(circ(-4.5, -33.8, .7), "#FFFFFF") : P(circ(-3, -33, 3.2), sh, `opacity=".5"`) + Sk("M-6 -35.5Q-3 -37.5 0 -35.5", sh, 1, `opacity=".6"`)), "animation-duration:6s;transform-origin:50% 50%")
      + A("s-sway", pect, "--a:22deg;animation-duration:.35s;transform-origin:0% 50%", "translate(3 -24)"),
      "--a:3deg;animation-duration:4.4s;transform-origin:50% 0%"); };
  const statue = (x, flip) => `<g transform="translate(${x} ${base + 56})">
    ${P(rect(-30, -8, 60, 8), c.marbleDk)}${P(rect(-25, -30, 50, 22), c.marble)}${P(rect(6, -30, 19, 22), c.marbleSh)}${P(rect(-20, -26, 40, 14), c.marbleSh, `opacity=".5"`)}
    ${P(rect(-29, -36, 58, 7), c.marble)}${P(rect(-29, -30, 58, 2), c.gold)}${P(rect(-26, -10, 52, 2), c.gold)}${P(rect(-29, -36, 58, 2), "#FFFFFF", `opacity=".35"`)}
    <g transform="translate(0 -36) scale(${flip ? 1.3 : -1.3} 1.3) translate(4 -44)"><g transform="translate(${flip ? 2.4 : -2.4} 1.6)" opacity=".75">${seahorse({col: c.rockSh, sh: c.rockSh, fin: c.rockSh, live: false})}</g>${seahorse({col: c.marble, sh: c.marbleDk, fin: c.marbleSh, live: false})}</g></g>`;
  b += statue(cx - 150, false) + statue(cx + 150, true);
  // ---------- ruined colonnade on the right and broken columns on the left ----------
  // each column stands just inside the sand where it is (the sand in front is wavy), its top where it was drawn
  const sandAt = x => K.yAt(ridge(660, [[12, 140, .2], [6, 50, 1.1]], 10), x);
  const col = (x, yb0, h0, broken) => { const yb = sandAt(x) + 7, h = h0 + yb - yb0; return col0(x, yb, h, broken); };
  const col0 = (x, yb, h, broken) => P(rect(x - 9, yb - h, 18, h), c.marbleSh) + P(rect(x + 3, yb - h, 6, h), c.marbleDk, `opacity=".5"`) + P(rect(x - 13, yb - 6, 26, 6), c.marbleDk) + (broken ? P(poly([[x - 9, yb - h], [x - 3, yb - h - 8], [x + 2, yb - h - 2], [x + 9, yb - h - 10], [x + 9, yb - h]]), c.marbleSh) : P(rect(x - 13, yb - h - 6, 26, 6), c.marbleDk));
  b += col(1040, 664, 120, false) + col(1100, 660, 120, false) + col(1160, 664, 74, true) + P(rect(1028, 538, 84, 12), c.marbleDk) + P(rect(1028, 538, 84, 3), c.goldSh);
  b += P(`M1180 ${n1(sandAt(1200) + 8)}l18 -12l36 4l4 10Z`, c.marbleSh) + Sk(`M1040 560q4 20 -2 40M1100 556q-6 24 2 44`, c.kelp, 3);
  b += col(240, 668, 90, true) + col(196, 672, 56, true) + P(`M150 ${n1(sandAt(170) + 8)}l12 -16l40 2l6 14Z`, c.marbleSh);
  // ---------- kelp forests at both sides ----------
  const kelp = (x, h, s, dl) => { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([x + Math.sin(t * 5 + x) * 14, 820 - t * h]); }
    let leaves = ""; pts.forEach(([px, py], i) => { if (i > 0 && i < 10) { const d = i % 2 ? 1 : -1; leaves += `M${PT(px, py)}C${PT(px + d * 20, py - 10)} ${PT(px + d * 34, py - 30)} ${PT(px + d * 30, py - 44)}C${PT(px + d * 18, py - 36)} ${PT(px + d * 6, py - 18)} ${PT(px, py)}Z`; } });
    return AN("s-swayb", Sk(smooth(pts, false), c.kelp, 6 * s) + P(leaves, c.kelp) + Sk(leaves.replace(/Z/g, ""), c.kelpHi, 1.4, `opacity=".6"`) + P(pts.filter((p, i) => i % 3 === 1).map(([px, py]) => circ(px, py, 5)).join(""), c.c5, `opacity=".9"`), `--a:4deg;animation-duration:${4 + s}s;animation-delay:${dl}s`); };
  b += kelp(40, 560, 1, 0) + kelp(100, 460, .9, -1) + kelp(1190, 540, 1, -.4) + kelp(1250, 470, .9, -2.4);
  // ---------- seabed ----------
  const sb = ridge(660, [[12, 140, .2], [6, 50, 1.1]], 10); b += P(below(sb), c.sand);
  let caust = ""; for (let i = 0; i < 26; i++) { const x = R(0, 1260), y = R(690, 790), w = R(30, 60); caust += AN("s-shim", Sk(`M${n1(x)} ${n1(y)}q${n1(w * .25)} -8 ${n1(w * .5)} 0q${n1(w * .25)} 8 ${n1(w * .5)} 0M${n1(x + w * .2)} ${n1(y + 8)}q${n1(w * .2)} -6 ${n1(w * .4)} 0`, c.caust, 2, `opacity="${dk ? .35 : .55}"`), `animation-delay:${n1(-R(0, 4))}s;--sx:${n1(R(6, 14))}px;animation-duration:${n1(R(3, 5))}s`); } b += caust;
  let rip = ""; for (let i = 0; i < 18; i++) { const x = R(0, 1240), y = R(690, 790); rip += `M${n1(x)} ${n1(y)}q20 -6 40 0q20 6 40 0`; } b += Sk(rip, c.sandSh, 2.4, `opacity=".7"`);
  // the founder tablet, carved and half-buried, with an anchor and an amphora beside it
  b += `<g transform="translate(300 742) rotate(-6)">${P("M-52 10V-78Q-52 -96 0 -100Q52 -96 52 -78V10Z", c.tabDk)}${P("M-46 6V-74Q-46 -90 0 -94Q46 -90 46 -74V6Z", c.tab)}${P("M10 6V-93Q46 -88 46 -74V6Z", c.tabDk, `opacity=".35"`)}
    ${Sk("M-38 -4V-72Q-38 -84 0 -88Q38 -84 38 -72V-4Z", c.tabDk, 1.4, `opacity=".6"`)}<text x="0" y="-62" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="700" font-size="${KIND.length > 9 ? 6.6 : 10}" letter-spacing="${KIND.length > 9 ? .6 : 2}" fill="${dk ? "#2A3A50" : "#4E6A72"}">${KIND}</text><text x="0" y="-32" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="800" font-size="${NO.length > 2 ? 21 : 26}" fill="${dk ? "#2A3A50" : "#4E6A72"}">Nº ${NO}</text><text x="0" y="-17" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="700" font-size="9" letter-spacing="1.5" fill="${dk ? "#2A3A50" : "#4E6A72"}">OF ${OF}</text>${Sk("M-30 -9H30", c.tabDk, 2)}${P("M-40 4C-30 -6 -20 -2 -10 6Z", c.c6, `opacity=".8"`)}${P(circ(36, -80, 5), c.c1)}${P(circ(30, -86, 3), c.c5)}</g>`;
  b += P(ell(300, 750, 74, 12), c.sand);
  b += `<g transform="translate(400 760) rotate(18)">${Sk("M0 -60V0M-14 -48H14M-24 -14C-20 2 20 2 24 -14", c.tabDk, 5)}${Sk(circ(0, -66, 6), c.tabDk, 4)}${P("M-28 -18L-22 -10L-18 -18ZM28 -18L22 -10L18 -18Z", c.tabDk)}</g>`;
  b += `<g transform="translate(196 770) rotate(-70)">${P("M-10 -34C-16 -30 -18 -16 -16 -6C-14 6 -6 12 0 12C6 12 14 6 16 -6C18 -16 16 -30 10 -34Z", c.c2)}${P(rect(-6, -42, 12, 9), c.c2)}${Sk("M-6 -38C-14 -38 -16 -28 -12 -24M6 -38C14 -38 16 -28 12 -24", c.c2, 3)}${Sk("M-16 -12H16M-15 -4H15", "#FFFFFF", 2, `opacity=".4"`)}</g>`;
  // ---------- the reef ----------
  if (dk) b += [[90, 760, 90], [470, 770, 70], [860, 770, 80], [1140, 760, 90], [640, 770, 70]].map(([x, y, r]) => P(circ(x, y - 30, r), `url(#${id}g)`, `opacity=".45"`)).join("");
  const branch = (x, y, s, col) => { let d = ""; const arm = (x0, y0, a, L, k) => { if (k === 0 || L < 6) return; const x1 = x0 + Math.cos(a) * L, y1 = y0 + Math.sin(a) * L; d += seg(x0, y0, x1, y1); arm(x1, y1, a - .42, L * .72, k - 1); arm(x1, y1, a + .42, L * .72, k - 1); };
    arm(x, y, -Math.PI / 2, 44 * s, 4); return Sk(d, col, 7 * s) + Sk(d, "#FFFFFF", 2 * s, `opacity=".25" transform="translate(-1.5 -1)"`); };
  const fan = (x, y, s, col) => { let d = "", net = ""; for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * .16; d += `M${x} ${y}Q${PT(x + Math.cos(a) * 40 * s, y + Math.sin(a) * 40 * s - 6)} ${PT(x + Math.cos(a) * 72 * s, y + Math.sin(a) * 72 * s)}`; }
    for (let r = 1; r < 5; r++) net += `M${PT(x + Math.cos(-Math.PI / 2 - .8) * r * 15 * s, y + Math.sin(-Math.PI / 2 - .8) * r * 15 * s)}A${n1(r * 15 * s)} ${n1(r * 15 * s)} 0 0 1 ${PT(x + Math.cos(-Math.PI / 2 + .8) * r * 15 * s, y + Math.sin(-Math.PI / 2 + .8) * r * 15 * s)}`;
    const f = `M${x} ${y}L${PT(x + Math.cos(-Math.PI / 2 - .86) * 72 * s, y + Math.sin(-Math.PI / 2 - .86) * 72 * s)}A${n1(72 * s)} ${n1(72 * s)} 0 0 1 ${PT(x + Math.cos(-Math.PI / 2 + .86) * 72 * s, y + Math.sin(-Math.PI / 2 + .86) * 72 * s)}Z`;
    return AN("s-swayb", P(f, col, `opacity=".5"`) + Sk(d, col, 2.4 * s) + Sk(net, col, 1.2, `opacity=".8"`), `--a:3deg;animation-duration:${3.6 + s}s`); };
  let bi = 0; const brain = (x, y, r, col) => { const cid = `${id}br${bi++}`, dome = `M${x - r} ${y}C${x - r} ${y - r * .95} ${x + r} ${y - r * .95} ${x + r} ${y}Z`;
    defs += `<clipPath id="${cid}"><path d="${dome}"/></clipPath>`; let g = ""; for (let k = 1; k <= 5; k++) { const rr = r * (1.05 - k * .18); let pth = ""; for (let t = 0; t <= 24; t++) { const a = Math.PI + t / 24 * Math.PI, w = 1 + .08 * Math.sin(t * 2.2 + k); pth += (t ? "L" : "M") + PT(x + Math.cos(a) * rr * w, y + Math.sin(a) * rr * w * .72); } g += pth; }
    return P(dome, col) + `<g clip-path="url(#${cid})">${Sk(g, "#000", 2.4, `opacity=".16"`)}${Sk(g, "#FFFFFF", 1.2, `opacity=".25" transform="translate(-1 -2)"`)}${P(ell(x - r * .3, y - r * .55, r * .35, r * .14), "#FFFFFF", `opacity=".25"`)}</g>` + P(ell(x, y, r, 4), "#000", `opacity=".12"`); };
  const anem = (x, y, s, col) => { let d = ""; for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * .24; d += `M${x} ${y}Q${PT(x + Math.cos(a) * 20 * s, y + Math.sin(a) * 30 * s)} ${PT(x + Math.cos(a) * 30 * s, y + Math.sin(a) * 44 * s)}`; } return AN("s-swayb", Sk(d, col, 5 * s) + Sk(d, "#FFFFFF", 1.4 * s, `opacity=".3"`) + P(ell(x, y, 16 * s, 8 * s), col), `--a:6deg;animation-duration:${2.6 + s}s`); };
  const sponge = (x, y, s, col) => { let o = ""; [[-12, 52], [0, 70], [13, 44]].forEach(([dx, h]) => { const xx = x + dx * s, hh = h * s, w = 8 * s; o += P(`M${xx - w} ${y}V${y - hh + w}Q${xx - w} ${y - hh} ${xx} ${y - hh}Q${xx + w} ${y - hh} ${xx + w} ${y - hh + w}V${y}Z`, col) + P(ell(xx, y - hh + 2 * s, w * .7, 3 * s), "#000", `opacity=".3"`) + P(rect(xx - w + 2, y - hh + 8 * s, 3 * s, hh - 10 * s), "#FFFFFF", `opacity=".25"`); }); return o; };
  const urchin = (x, y, r) => { let sp = ""; for (let i = 0; i < 18; i++) { const a = Math.PI + i / 17 * Math.PI; sp += seg(x, y - r * .4, x + Math.cos(a) * r * 1.8, y - r * .4 + Math.sin(a) * r * 1.8); } return Sk(sp, c.urchin, 1.6) + P(`M${x - r} ${y}A${r} ${r} 0 0 1 ${x + r} ${y}Z`, c.urchin) + P(circ(x - r * .3, y - r * .6, r * .2), "#FFFFFF", `opacity=".3"`); };
  const grass = (x, y, n, col) => { let d = ""; for (let i = 0; i < n; i++) { const dx = (i - n / 2) * 5, h = R(22, 40); d += `M${n1(x + dx)} ${y}q${n1(R(-6, 6))} ${n1(-h / 2)} ${n1(R(-8, 8))} ${n1(-h)}q2 ${n1(h / 2)} 4 ${n1(h)}Z`; } return AN("s-swayb", P(d, col), `--a:5deg;animation-duration:${n1(R(3, 4.4))}s`); };
  b += grass(470, 690, 7, c.kelp) + grass(820, 688, 6, c.kelpHi) + grass(1000, 694, 8, c.kelp);
  b += fan(60, 770, 1.4, c.c3) + branch(140, 790, 1.4, c.c1) + brain(206, 788, 44, c.c2) + anem(262, 784, 1, c.c4);
  b += sponge(500, 796, 1, c.c3) + branch(560, 796, 1.1, c.c2) + urchin(600, 790, 10) + brain(440, 794, 30, c.c6);
  b += fan(880, 790, 1.1, c.c1) + branch(950, 800, 1.2, c.c3) + brain(1016, 794, 36, c.c4) + anem(1080, 794, 1, c.c5) + sponge(1124, 800, .9, c.c2) + branch(1170, 796, 1.5, c.c4) + fan(1246, 786, 1.3, c.c2) + urchin(840, 796, 8);
  // clownfish in the anemones
  const clown = (x, y, d) => AN("s-bob", `<g transform="translate(${x} ${y})">${P("M-12 0C-6 -9 8 -9 12 0C8 9 -6 9 -12 0Z", c.clown)}${P("M-12 0L-18 -6V6Z", c.clown)}${P("M-4 -7C-2 -2 -2 2 -4 7H-1C1 2 1 -2 -1 -7Z M5 -6C6 -2 6 2 5 6H7.5C8.4 2 8.4 -2 7.5 -6Z", "#FFFFFF")}${P(circ(9, -1.6, 1.4), "#1A2A3A")}</g>`, `--b:-10px;animation-duration:${2.4 + d}s;animation-delay:${-d}s`);
  b += clown(262, 730, 0) + clown(1086, 740, .8) + clown(1062, 752, 1.4);
  // the clam with a glowing pearl
  b += `<g transform="translate(760 772)">${P("M-34 0C-30 -30 30 -30 34 0Z", c.marbleDk)}${P("M-34 0C-26 12 26 12 34 0Z", c.marbleSh)}${Sk("M-24 4L-28 -10M-12 6L-14 -14M0 6V-16M12 6L14 -14M24 4L28 -10", c.marbleDk, 1.6, `opacity=".7"`)}${AN("s-pulse", P(circ(0, -6, 18), `url(#${id}orb)`) + P(circ(0, -6, 8), c.orb), "animation-duration:3s")}${P("M-34 0C-30 -14 -20 -40 0 -44C20 -40 30 -14 34 0C26 -16 14 -32 0 -32C-14 -32 -26 -16 -34 0Z", c.marble, `transform="rotate(-18 -34 0)"`)}</g>`;
  // starfish and shells
  const star = (x, y, r, col) => { let d = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .42 : r; d += (i ? "L" : "M") + PT(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } return P(d + "Z", col) + P(circ(x, y, r * .2), "#FFFFFF", `opacity=".5"`); };
  b += star(360, 772, 14, c.c2) + star(1060, 776, 12, c.c1) + star(660, 792, 11, c.c5);
  const shellP = (x, y, s, col) => `<g transform="translate(${x} ${y}) scale(${s})">${P("M0 0L-12 -4C-14 -14 -6 -20 0 -20C6 -20 14 -14 12 -4Z", col)}${Sk("M0 0L-8 -16M0 0V-20M0 0L8 -16", "#FFFFFF", 1, `opacity=".5"`)}</g>`;
  b += shellP(700, 782, 1, c.c4) + shellP(1210, 790, .8, c.c5) + shellP(560, 768, .7, c.c1);
  // an octopus peeking out from behind a rock on the right
  { const ox = 1000, oy = 684;
    b += `<g transform="translate(${ox} ${oy})">${P("M-24 4C-28 -26 -14 -40 0 -40C14 -40 28 -26 24 4Z", c.octo)}${P("M-14 -30C-10 -36 -2 -38 4 -36C-4 -32 -10 -28 -14 -24Z", c.octoHi, `opacity=".7"`)}${P(circ(-9, -16, 6.5) + circ(9, -16, 6.5), "#FFFFFF")}${P(circ(-8, -15, 3.4) + circ(10, -15, 3.4), "#1A2A3A")}${P(circ(-6.6, -16.6, 1.1) + circ(11.4, -16.6, 1.1), "#FFFFFF")}${P(circ(-17, -6, 3) + circ(17, -6, 3), c.c4, `opacity=".6"`)}</g>`;
    // (no rock in front: the octopus sits on the sand, its lower arms curled out under it)
    b += `<g transform="translate(${ox} ${oy})">${Sk("M-14 0C-18 12 -26 16 -32 12C-36 8 -32 4 -28 7M-5 2C-6 14 -10 20 -16 20C-20 20 -20 16 -17 15M5 2C6 14 10 20 16 20C20 20 20 16 17 15M14 0C18 12 26 16 32 12C36 8 32 4 28 7", c.octo, 6)}${P(circ(-22, 13, 1.3) + circ(-9, 14, 1.2) + circ(9, 14, 1.2) + circ(22, 13, 1.3), c.octoHi, `opacity=".8"`)}</g>`;
    b += `<g transform="translate(${ox} ${oy})">${AN("s-sway", Sk("M-26 -4C-44 -2 -50 12 -42 20C-36 26 -28 20 -32 14", c.octo, 7) + Sk("M-38 2l0 0M-44 10l0 0", c.octoHi, 3), "--a:10deg;animation-duration:2.6s;transform-origin:100% 0%")}${AN("s-sway", Sk("M26 -4C44 0 48 14 40 22C34 26 28 20 32 14", c.octo, 7), "--a:-10deg;animation-duration:3s;transform-origin:0% 0%")}</g>`; }
  // a crab scuttling sideways on the sand: it walks a few steps, stops to snap its claws, then walks back. Its legs step in
  // alternating pairs and its body rocks only while it walks (one 9s cycle shared by every part, so they stay in step).
  { const cyc = "animation-duration:9s", piv = "transform-box:view-box;transform-origin:0 0";
    const dark = "#3A0A10", leg = (sx, ax, ay, k) => AN("s-crabl", Sk(`M0 0L${sx * 9} -6L${sx * 15} 9`, c.crab, 3.2) + Sk(`M${sx * 15} 9l${sx * 1.5} 3`, dark, 2, `opacity=".35"`),
      `${cyc};${piv};--l:${k % 2 ? -14 : 14}deg`, `translate(${sx * ax} ${ay})`);
    const claw = sx => `<g transform="scale(${sx} 1)">${Sk("M15 -6L23 -14L25 -24", c.crab, 4.2)}${P(circ(23, -14, 2.6), c.crab)}
      <g transform="translate(25 -26) rotate(-12)">${P("M-7 0C-8 -8 -2 -12 3 -11C8 -10 9 -3 6 2C3 6 -6 5 -7 0Z", c.crab)}${P("M-5 -1C-5 -7 -1 -9 2 -9C-1 -7 -3 -4 -5 -1Z", "#FFFFFF", `opacity=".3"`)}
        ${P("M2 -10C5 -16 5 -21 1 -24C2 -19 0 -15 -2 -11Z", c.crab)}${AN("s-pinch", P("M-4 -9C-9 -14 -8 -20 -4 -22C-5 -17 -3 -13 -1 -10Z", c.crab), `${cyc};${piv}`, "translate(0 0)")}</g></g>`;
    let legs = ""; [[13, 1], [16, -2], [18, -5]].forEach(([ax, ay], k) => { legs += leg(-1, ax, ay, k) + leg(1, ax, ay, k + 1); });
    const body = P("M-21 0C-23 -11 -12 -18 0 -18C12 -18 23 -11 21 0C17 6 -17 6 -21 0Z", c.crab)
      + P("M-19 -1C-12 3 12 3 19 -1C16 5 -16 5 -19 -1Z", dark, `opacity=".22"`)
      + P("M-14 -10C-10 -15 -2 -16 4 -15C-3 -13 -9 -11 -14 -10Z", "#FFFFFF", `opacity=".32"`)
      + P(circ(-9, -6, 1.6) + circ(9, -7, 1.4) + circ(0, -10, 1.2) + circ(14, -3, 1.1) + circ(-14, -3, 1.1), dark, `opacity=".2"`)
      + Sk("M-4 -4Q0 -1 4 -4", dark, 1.3, `opacity=".7"`)
      + Sk("M-5 -16L-6 -25M5 -16L6 -25", c.crab, 2.4)
      + AN("s-blink", P(circ(-6, -27, 3.6) + circ(6, -27, 3.6), "#FFFFFF") + P(circ(-5.6, -26.6, 2) + circ(6.4, -26.6, 2), "#14202E") + P(circ(-5, -27.4, .7) + circ(7, -27.4, .7), "#FFFFFF"), "animation-duration:5s;transform-origin:50% 50%");
    b += AN("s-crab", `<g transform="translate(648 744) scale(1.2)">${P(ell(0, 12, 26, 3.5), "#000", `opacity=".14"`)}${AN("s-craby", legs + claw(-1) + claw(1) + body, cyc)}</g>`, `${cyc};--cx:30px`); }
  // ---------- schools of fish ----------
  // Each fish swims on its own inside its school: a tail that beats at its own pace, and a slow wander of its own (surging ahead,
  // dropping back, rising and dipping with its nose turning the way it goes), while the school as a whole meanders across.
  const fish = (col, s) => { const tb = n1(R(.32, .5)), ta = n1(R(14, 22));
    return `<g transform="scale(${s})">${AN("s-sway", P("M3 0L-9 -7.5Q-5.5 0 -9 7.5Z", col) + P("M1 0L-6 -4.5Q-4 0 -6 4.5Z", "#FFFFFF", `opacity=".18"`), `--a:${ta}deg;transform-origin:100% 50%;animation-duration:${tb}s`)}`
      + P("M19.5 -4.5C17 -9 13.5 -12.5 8.5 -13.4C9.8 -10 8.8 -6.6 6.5 -3.5Z", col) + P("M9.5 3.5Q12.5 10.5 16.5 4Z", col)
      + P("M0 0C4 -8.6 17 -9.6 26.5 -1.4Q27.6 0 26.5 1.4C17 9.6 4 8.6 0 0Z", col)
      + P("M1.5 -1.2C6 -7.6 17 -8.6 25.6 -2.2C17 -5 7 -4.4 1.5 -1.2Z", dk ? "#04182E" : "#0E3A5A", `opacity="${dk ? .32 : .22}"`)
      + P("M2 1.4C7 6.4 17 7 24.6 2.6C17 4.2 8 4 2 1.4Z", "#FFFFFF", `opacity=".42"`)
      + Sk("M8 -.6H22", "#FFFFFF", 1, `opacity=".28"`) + Sk("M18.4 -4.6Q16.6 0 18.4 4.6", dk ? "#04182E" : "#0E3A5A", 1, `opacity=".3"`)
      + AN("s-sway", P("M15.5 1.6Q11.5 5.8 9.6 4.6Q11.6 2.6 15.5 1.6Z", "#FFFFFF", `opacity=".55"`), `--a:${n1(R(14, 24))}deg;transform-origin:100% 0%;animation-duration:${n1(tb * 1.6)}s`)
      + P(circ(21.6, -1.6, 2.3), "#FFFFFF") + P(circ(22, -1.6, 1.35), "#14202E") + P(circ(22.4, -2.1, .45), "#FFFFFF") + `</g>`; };
  // a loose, rounded cloud of fish (not a grid): spread over an ellipse, no two too close, the small far ones dimmer and drawn first
  const school = (y, col, n, dur, dl, dir) => { const rx = 34 + n * 4.6, ry = 16 + n * 1.9, pts = [];
    for (let t = 0; pts.length < n && t < 600; t++) { const a = R(0, Math.PI * 2), r = Math.sqrt(R(0, 1)), x = Math.cos(a) * rx * r, yy = Math.sin(a) * ry * r;
      if (pts.every(q => Math.hypot((q.x - x) / 1.7, q.y - yy) > 13)) pts.push({x, y: yy, s: R(.72, 1.08)}); }
    pts.sort((p1, p2) => p1.s - p2.s);
    let g = ""; pts.forEach(q => { const mx = n1(R(5, 14)), my = n1(R(3, 9));
      g += `<g transform="translate(${n1(q.x + rx)} ${n1(q.y)})">${AN("s-mill", fish(col, n1(q.s)), `--mx:${mx}px;--my:${my}px;animation-duration:${n1(R(5, 9.5))}s;animation-delay:${n1(-R(0, 9))}s`)}</g>`; });
    const body = AN("s-bob", `<g transform="${dir > 0 ? "" : "scale(-1 1)"}">${g}</g>`, `--b:${n1(R(18, 34) * (R(0, 1) < .5 ? -1 : 1))}px;animation-duration:${n1(R(8, 13))}s;animation-delay:${n1(-R(0, 8))}s`);
    return AN(dir > 0 ? "s-swimr" : "s-swim", `<g transform="translate(0 ${y})">${body}</g>`, `animation-duration:${dur}s;animation-delay:${dl}s`); };
  b += school(250, c.fish1, 14, 36, -6, 1) + school(400, c.fish3, 9, 44, -26, -1) + school(150, c.fish2, 11, 40, -14, -1);
  // ---------- the sea turtle ----------
  // Side on, swimming right: a domed, shaded shell with its scutes and a scalloped rim, a head on a short neck, long swept-back
  // front flippers that sweep down and back from the shoulder (the far one darker, behind the shell), and small rear flippers.
  defs += lin(id + "tsh", [[0, c.shellHi], [.55, c.shell], [1, c.shellLn]]) + `<clipPath id="${id}tcl"><path d="M-44 4C-42 -20 -20 -33 4 -33C30 -33 46 -18 46 2C32 9 -30 9 -44 4Z"/></clipPath>`;
  const flip = (dark) => P("M0 0C-4 10 -18 24 -44 32C-50 34 -54 30 -48 26C-32 16 -18 6 -10 -4C-6 -6 -2 -4 0 0Z", c.turtle)
    + (dark ? P("M0 0C-4 10 -18 24 -44 32C-50 34 -54 30 -48 26C-32 16 -18 6 -10 -4C-6 -6 -2 -4 0 0Z", "#06182A", `opacity=".3"`)
      : P("M-6 2C-12 12 -26 22 -42 28C-28 18 -16 10 -8 0Z", "#FFFFFF", `opacity=".14"`) + P(circ(-14, 12, 1.8) + circ(-24, 18, 1.6) + circ(-34, 24, 1.3) + circ(-8, 6, 1.5), c.turtleSp))
    + Sk("M-46 30C-30 21 -16 11 -4 -2", "#06182A", 1, `opacity=".18"`);
  const rear = (dark) => P("M0 0C-4 6 -14 12 -24 12C-28 12 -28 8 -24 6C-16 4 -8 0 -4 -4Z", c.turtle) + (dark ? P("M0 0C-4 6 -14 12 -24 12C-28 12 -28 8 -24 6C-16 4 -8 0 -4 -4Z", "#06182A", `opacity=".3"`) : P(circ(-12, 6, 1.4), c.turtleSp));
  const stroke = "animation-duration:2.2s;transform-origin:100% 0%";
  const turtle = `${AN("s-sway", rear(true), "--a:12deg;animation-duration:2.2s;transform-origin:100% 0%", "translate(-30 6)")}
    ${AN("s-sway", flip(true), `--a:22deg;${stroke};animation-delay:-.25s`, "translate(30 2)")}
    ${P("M-44 2L-56 8L-44 9Z", c.turtle)}
    ${P("M44 -4C50 -9 56 -12 64 -12C74 -12 80 -6 80 0C80 6 72 9 64 8C56 7 50 6 44 6Z", c.turtle)}
    ${P("M48 4C56 6 66 8 76 4C72 8 64 9 56 8C52 7 50 6 48 4Z", c.belly, `opacity=".55"`)}
    ${P("M58 -10l4 -1l2 3l-3 3l-4 -1Z M68 -10l3 1l0 3l-3 1l-2 -3Z M54 -4l3 -1l2 3l-3 2Z", c.turtleSp)}
    ${P(circ(68, -3, 2.8), "#FFFFFF")}${P(circ(68.8, -3, 1.9), "#14202E")}${P(circ(69.4, -3.8, .6), "#FFFFFF")}${Sk("M73 3Q76 4 79 1.6", "#14202E", 1.2)}
    ${P("M-44 3C-30 3 32 2 46 1C44 10 32 15 0 15C-30 15 -42 11 -44 3Z", c.belly)}${Sk("M-36 9C-20 13 20 13 38 8", c.shellLn, 1, `opacity=".25"`)}
    ${P("M-44 4C-42 -20 -20 -33 4 -33C30 -33 46 -18 46 2C32 9 -30 9 -44 4Z", `url(#${id}tsh)`)}
    <g clip-path="url(#${id}tcl)">${P("M-12 -32L-4 -18L14 -18L22 -32Z M-24 -2L-14 -16L-4 -18L-12 -32L-30 -24Z M38 -2L28 -16L14 -18L22 -32L40 -22Z", "#FFFFFF", `opacity=".08"`)}
      ${Sk("M-4 -18L14 -18L22 -4L12 6L-10 6L-18 -4Z M-4 -18L-12 -34M14 -18L22 -34M22 -4L48 -8M-18 -4L-46 -6M12 6L16 12M-10 6L-14 12M-30 -24L-28 -4M38 -22L36 -6", c.shellLn, 1.6, `opacity=".85"`)}
      ${P("M-2 -16L12 -16L19 -4L11 4L-8 4L-15 -4Z", c.shellHi, `opacity=".55"`)}
      ${Sk("M-40 2Q-36 -2 -32 4Q-28 -1 -24 5Q-20 0 -16 6Q-12 1 -8 6Q-4 1 0 6Q4 1 8 6Q12 1 16 6Q20 0 24 5Q28 -1 32 4Q36 -2 40 2", c.shellLn, 1.2, `opacity=".5"`)}
      ${P("M-30 -18C-22 -28 -6 -31 6 -30C-8 -26 -20 -22 -30 -18Z", "#FFFFFF", `opacity="${dk ? .1 : .22}"`)}</g>
    ${AN("s-sway", rear(false), "--a:12deg;animation-duration:2.2s;transform-origin:100% 0%;animation-delay:-1.1s", "translate(-28 9)")}
    ${AN("s-sway", flip(false), `--a:22deg;${stroke}`, "translate(34 6)")}`;
  b += AN("s-swimr", `<g transform="translate(0 330) scale(1.25)">${AN("s-bob", AN("s-sway", turtle, "--a:2.5deg;animation-duration:2.2s;transform-origin:50% 50%"), "--b:-8px;animation-duration:3.6s")}</g>`, "animation-duration:52s;animation-delay:-14s");
  // jellyfish
  const jelly = (x, y, s, dl) => AN("s-bob", `<g transform="translate(${x} ${y}) scale(${s})">${dk ? `<circle cx="0" cy="0" r="46" fill="url(#${id}jg)"/>` : ""}${AN("s-pulse", P("M-22 0C-22 -26 22 -26 22 0C16 4 10 0 6 4C2 0 -2 0 -6 4C-10 0 -16 4 -22 0Z", c.jelly, `opacity=".85"`) + P("M-14 -6C-12 -16 0 -20 8 -16C0 -14 -8 -10 -14 -6Z", "#FFFFFF", `opacity=".5"`), "animation-duration:2.4s")}${AN("s-sway", Sk("M-14 2C-16 16 -10 26 -14 40M-5 4C-7 20 -2 30 -6 48M5 4C3 20 8 30 4 46M14 2C12 16 18 26 14 38", c.jelly, 2, `opacity=".8"`), "--a:6deg;animation-duration:2.4s")}</g>`, `--b:-22px;animation-duration:6s;animation-delay:${dl}s`);
  b += jelly(250, 280, 1, 0) + jelly(1010, 220, .8, -3) + jelly(900, 410, .6, -5) + jelly(420, 170, .55, -2);
  // a seahorse by the right kelp, facing left: a curved body with a tube snout, a crown, ridged belly plates and a tail that
  // tapers into a curl, its back fin fluttering fast and its little side fin too; it bobs, rocks gently and drifts.
  { const horse = seahorse({col: c.c5, sh: dk ? "#5A3A08" : "#B8741A", fin: c.c2, live: true});
    b += AN("s-cloudx", AN("s-bob", `<g transform="translate(1150 476) scale(1.2)">${horse}</g>`, "--b:-16px;animation-duration:5s"), "animation-duration:11s"); }
  // bubbles rising from the reef, the vents and the palace
  let bub = ""; for (let i = 0; i < 38; i++) { const x = [140, 262, 500, 760, 1016, 1170, 640, 380, 900][i % 9] + R(-14, 14), y = R(640, 780), r = R(2, 6);
    bub += AN("s-rise", Sk(circ(x, y, r), c.bub, 1.4, `opacity=".9"`) + P(circ(x - r * .35, y - r * .35, r * .3), c.bub), `animation-delay:${n1(-R(0, 10))}s;animation-duration:${n1(R(7, 12))}s;--h:${n1(-R(400, 700))}px`); }
  b += bub;
  let sn = ""; for (let i = 0; i < 44; i++) sn += AN(dk ? "s-glow" : "s-tw", P(circ(R(0, W), R(60, 640), R(1, 2.2)), dk ? c.glow : "#FFFFFF", `opacity=".7"`), `animation-delay:${n1(-R(0, 4))}s;animation-duration:${n1(R(2.5, 5))}s`);
  b += sn;
  return svg(b, defs, "Atlantis: a sunken city with a domed palace, towers, statues and glowing crystals, on a coral reef with a sea turtle, fish and an octopus");
};
