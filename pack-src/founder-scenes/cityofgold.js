/* City of Gold: a lost golden city in a jungle gorge. A seven-tier gold pyramid under a turning sun, a giant golden mask in the
   cliff pouring a waterfall into a gold basin, a city of domes and towers, a river of liquid light that mirrors the pyramid,
   treasure on the bank. By night it glows from inside. */
const K = require("./kit.js");
const {W, H, poly, rect, circ, ell, seg, seed, R, ridge, below, yAt, smooth, canopy, P, Sk, lin, rad, AN, sparkle, svg, n1, PT} = K;
const C = {
  L: {sky: [["0", "#FFF3CF"], [".45", "#FFDF94"], ["1", "#FFC266"]], sun: "#FFF4C2", sunGlow: "#FFE08A", far: "#C6D6A6", far2: "#A2C190", farGold: "#F2D488", hazeA: "#FFE7A6", jungle: "#5E9E6E", jungleHi: "#7DBA7E", jungleD: "#3F7A52",
    gold: "#F2C14E", goldHi: "#FFE58A", goldSh: "#D39A2C", goldDk: "#A8701A", stair: "#FFE07A", door: "#6A4416", wall: "#FFF0C8", wallSh: "#F0D48E", wallFar: "#F8E4B4", win: "#8A5A1C", winLit: "#8A5A1C",
    water: [["0", "#F5C04E"], ["1", "#DE9428"]], rockTop: "#C9BE96", rock: "#9C9470", rockSh: "#7A7456", rockDk: "#57533C", bankFace: "#C7A05A", bankFaceSh: "#9C7638", bankHi: "#74B46C", bankDk: "#3C7446", reed: "#4A8A4E", stone: "#B8AE94", cliff: "#6E8C62", cliffSh: "#53704C", cliffDk: "#46603F", grass: "#7DBA6A", plaza: "#F6E3AE", plazaLn: "#E2C47A", bank: "#4E8F58", leaf: "#2F7A4A", leaf2: "#3E9A58", leafHi: "#5DB874",
    cloud: "#FFF6DC", cloudSh: "#FFE6A8", star: "rgba(0,0,0,0)", dust: "#FFF2B0", bird1: "#E4513B", bird2: "#3A78C8", emerald: "#2FBF8A", ruby: "#E4513B", sapph: "#3A78C8", flower: "#FF7A9A", flower2: "#FFB03A",
    fallBack: "#E8A630", fallMid: "#FFD45E", fallFront: "#FFF3C4", foam: "#FFF6D8", mist: "#FFF6DC", banner1: "#E4513B", banner2: "#2FA67A", wood: "#8A5A2C"},
  D: {sky: [["0", "#0B1630"], [".55", "#1C2A4E"], ["1", "#5A4A4A"]], sun: "#FFF1C8", sunGlow: "#FFCF6A", far: "#213A44", far2: "#1A3038", farGold: "#5A4A2A", hazeA: "#7A6A40", jungle: "#17352E", jungleHi: "#22483A", jungleD: "#0F2622",
    gold: "#D9A53A", goldHi: "#FFD86A", goldSh: "#9E6E1E", goldDk: "#6E4A12", stair: "#F2C85A", door: "#2A1A08", wall: "#B89A5E", wallSh: "#8E7444", wallFar: "#6A5A3E", win: "#3A2A14", winLit: "#FFD86A",
    water: [["0", "#FFE48A"], ["1", "#C98A24"]], rockTop: "#4A5442", rock: "#343E32", rockSh: "#262E25", rockDk: "#181E18", bankFace: "#5E4A26", bankFaceSh: "#3E3018", bankHi: "#24462F", bankDk: "#0C1C14", reed: "#1A3A26", stone: "#4A4E44", cliff: "#24382E", cliffSh: "#182A22", cliffDk: "#12201A", grass: "#21402E", plaza: "#8A7448", plazaLn: "#6E5A34", bank: "#162E22", leaf: "#0E2A1C", leaf2: "#143A26", leafHi: "#1E4A30",
    cloud: "#2A3A60", cloudSh: "#33466E", star: "#FFF6DE", dust: "#FFE27A", bird1: "#C8443A", bird2: "#3A6AB0", emerald: "#3AE0A0", ruby: "#FF6A5A", sapph: "#5A9AF0", flower: "#C85A78", flower2: "#C8862E",
    fallBack: "#C8861E", fallMid: "#FFCB4A", fallFront: "#FFF0B0", foam: "#FFE9A8", mist: "#FFE9A8", banner1: "#A8382E", banner2: "#1E7A58", wood: "#4A3018"}};

module.exports = (dk, o = {}) => { const NO = o.no || "03", OF = o.of || 10, KIND = o.kind || "FOUNDER"; const c = C[dk ? "D" : "L"], id = "cg" + (dk ? "d" : "l"); seed(41);
  let defs = lin(id + "sky", c.sky) + rad(id + "sun", [[0, c.sunGlow, .95], [.4, c.sunGlow, .4], [1, c.sunGlow, 0]]) + lin(id + "wat", c.water)
    + lin(id + "haze", [[0, c.hazeA, 0], [.6, c.hazeA, dk ? .25 : .55], [1, c.hazeA, 0]]) + rad(id + "lamp", [[0, "#FFE27A", .9], [1, "#FFE27A", 0]])
    + lin(id + "shine", [[0, "#FFFFFF", 0], [.5, "#FFFFFF", dk ? .35 : .6], [1, "#FFFFFF", 0]], 1, 0) + lin(id + "gold", [[0, c.goldHi], [.5, c.gold], [1, c.goldSh]], 1, 1);
  let b = `<rect width="${W}" height="${H}" fill="url(#${id}sky)"/>`;
  // ---------- sky ----------
  if (dk) { let st = ""; for (let i = 0; i < 120; i++) st += circ(R(0, W), R(0, 380), R(.5, 1.5)); b += P(st, c.star, `opacity=".8"`); b += [[180, 50], [760, 90], [1120, 50], [560, 36], [980, 170], [880, 30]].map(([x, y], i) => AN("s-tw", P(sparkle(x, y, 7), c.star), `animation-delay:${-i * .7}s`)).join(""); }
  const sx = 330, sy = 190;
  b += `<circle cx="${sx}" cy="${sy}" r="330" fill="url(#${id}sun)"/>`;
  let rays = "", rays2 = ""; for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2, a2 = a + .07; rays += poly([[sx + Math.cos(a) * 100, sy + Math.sin(a) * 100], [sx + Math.cos(a) * 360, sy + Math.sin(a) * 360], [sx + Math.cos(a2) * 360, sy + Math.sin(a2) * 360]]);
    const b1 = a + .13, b2 = b1 + .02; rays2 += poly([[sx + Math.cos(b1) * 110, sy + Math.sin(b1) * 110], [sx + Math.cos(b1) * 300, sy + Math.sin(b1) * 300], [sx + Math.cos(b2) * 300, sy + Math.sin(b2) * 300]]); }
  b += AN("s-spin", P(rays, c.sunGlow, `opacity="${dk ? .06 : .3}"`), "animation-duration:140s") + `<g class="sa" style="transform-origin:50% 50%;animation:s-spin 200s linear infinite reverse">${P(rays2, "#FFFFFF", `opacity="${dk ? .04 : .35}"`)}</g>`;
  b += Sk(circ(sx, sy, 112) + circ(sx, sy, 128), c.sunGlow, 2, `opacity="${dk ? .3 : .55}"`);
  if (dk) { defs += `<mask id="${id}mo"><rect width="${W}" height="${H}" fill="#fff"/><circle cx="${sx + 42}" cy="${sy - 14}" r="86" fill="#000"/></mask>`; b += `<g mask="url(#${id}mo)">${P(circ(sx, sy, 90), c.sun)}</g>`; }
  else b += P(circ(sx, sy, 90), c.sun) + P(circ(sx, sy, 76), "#FFFBE6", `opacity=".6"`);
  const cl = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${P("M-80 0C-82 -18 -60 -28 -44 -20C-38 -40 -8 -46 8 -30C20 -44 50 -40 54 -20C72 -24 88 -10 80 0Z", c.cloud, `opacity="${dk ? .8 : .95}"`)}${P("M-80 0C-68 -7 -46 -7 -34 -2C-18 -9 22 -9 38 -2C54 -9 74 -7 80 0Z", c.cloudSh)}${dk ? "" : Sk("M-44 -20C-38 -40 -8 -46 8 -30C20 -44 50 -40 54 -20", "#FFFFFF", 3, `opacity=".9"`)}</g>`;
  b += AN("s-drift", cl(0, 96, 1.2), "animation-duration:150s;animation-delay:-30s") + AN("s-drift", cl(0, 170, .8), "animation-duration:120s;animation-delay:-80s") + AN("s-drift", cl(0, 60, .9), "animation-duration:170s;animation-delay:-125s");
  // ---------- far range (only the great pyramid stands in this city) ----------
  const r1 = ridge(392, [[26, 120, .4], [14, 46, 1.3]], 8), r2 = ridge(446, [[30, 160, 2.1], [12, 38, .2]], 8);
  b += P(below(r1), c.far);
  b += P(below(r2), c.far2);
  let bumps = ""; r2.forEach((p, i) => { if (i % 2 === 0) bumps += circ(p[0], p[1] + 6, R(10, 18)); }); b += P(bumps, c.far2);
  b += `<rect x="0" y="320" width="${W}" height="220" fill="url(#${id}haze)"/>`;
  // ---------- the cliff with the golden mask and the falls ----------
  const cliffTop = [[900, 640], [918, 420], [950, 340], [1010, 300], [1080, 282], [1160, 290], [1230, 272], [1300, 282], [1300, 660]];
  b += P(poly(cliffTop), c.cliff) + P(poly([[1170, 300], [1230, 272], [1300, 282], [1300, 660], [1180, 660], [1200, 480]]), c.cliffSh) + P(poly([[918, 420], [950, 340], [1010, 300], [984, 380], [944, 470], [924, 560]]), c.jungleHi, `opacity=".25"`);
  // (the ledges are kept clear of the hanging vines below, so no ledge crosses a vine)
  let ledges = ""; [[926, 476, 36], [946, 520, 44], [1206, 390, 70], [1214, 470, 60], [1230, 560, 60], [936, 600, 40]].forEach(([x, y, w]) => { ledges += seg(x, y, x + w, y + R(-5, 5)); }); b += Sk(ledges, c.cliffDk, 4, `opacity=".7"`);
  let ctop = "", chi = ""; for (let x = 930; x < 1300; x += 26) { const y = yAt(cliffTop.slice(1, 8), x) + 2, t = canopy(x, y - 8, R(20, 30), 6); ctop += t.d; chi += t.hi; } b += P(ctop, c.jungle) + P(chi, c.jungleHi);
  // vines with flowers hanging down the cliff
  let cv = "", cf = ""; [[960, 330, 120], [1000, 300, 90], [1210, 290, 150], [1250, 280, 110]].forEach(([x, y, L]) => { cv += `M${x} ${y}q${n1(R(-8, 8))} ${L / 2} ${n1(R(-4, 4))} ${L}`; for (let k = 20; k < L; k += 26) cf += circ(x + R(-3, 3), y + k, 3.2); });
  b += Sk(cv, c.jungleD, 2.4) + P(cf, c.flower);
  // the giant golden mask set into the cliff
  const mx = 1090, my = 372;
  let mrays = "", mrays2 = ""; for (let i = 0; i < 16; i++) { const a = Math.PI + i / 15 * Math.PI, a1 = a - .08, a2 = a + .08, L = i % 2 ? 92 : 104, d = poly([[mx + Math.cos(a1) * 64, my + Math.sin(a1) * 64], [mx + Math.cos(a) * L, my + Math.sin(a) * L], [mx + Math.cos(a2) * 64, my + Math.sin(a2) * 64]]); if (i % 2) mrays2 += d; else mrays += d; }
  b += P(ell(mx, my + 4, 108, 96), c.cliffDk, `opacity=".55"`);
  b += P(mrays, c.gold) + P(mrays2, c.goldSh);
  b += P(circ(mx, my, 70), c.goldDk) + P(circ(mx, my, 64), `url(#${id}gold)`);
  b += Sk(circ(mx, my, 56), c.goldSh, 2.4) + P("M" + PT(mx - 46, my - 22) + "Q" + PT(mx - 26, my - 36) + " " + PT(mx - 8, my - 22) + "Q" + PT(mx - 26, my - 14) + " " + PT(mx - 46, my - 22) + "Z" + "M" + PT(mx + 46, my - 22) + "Q" + PT(mx + 26, my - 36) + " " + PT(mx + 8, my - 22) + "Q" + PT(mx + 26, my - 14) + " " + PT(mx + 46, my - 22) + "Z", c.goldDk);
  b += AN("s-glow", P(circ(mx - 27, my - 23, 5) + circ(mx + 27, my - 23, 5), c.emerald), "--lo:.6;animation-duration:3s");
  b += P(`M${mx - 7} ${my - 18}L${mx - 10} ${my + 4}Q${mx} ${my + 10} ${mx + 10} ${my + 4}L${mx + 7} ${my - 18}Z`, c.goldSh) + Sk(`M${mx - 40} ${my - 40}Q${mx - 26} ${my - 50} ${mx - 10} ${my - 40}M${mx + 40} ${my - 40}Q${mx + 26} ${my - 50} ${mx + 10} ${my - 40}`, c.goldDk, 3);
  b += P(`M${mx - 26} ${my + 18}Q${mx} ${my + 12} ${mx + 26} ${my + 18}Q${mx + 20} ${my + 40} ${mx} ${my + 42}Q${mx - 20} ${my + 40} ${mx - 26} ${my + 18}Z`, c.goldDk) + P(`M${mx - 20} ${my + 22}Q${mx} ${my + 17} ${mx + 20} ${my + 22}Q${mx + 15} ${my + 36} ${mx} ${my + 37}Q${mx - 15} ${my + 36} ${mx - 20} ${my + 22}Z`, "#3A2208");
  b += P(rect(mx - 46, my - 62, 92, 6), c.goldHi) + P([-36, -18, 0, 18, 36].map(x => circ(mx + x, my - 59, 3)).join(""), c.ruby);
  // glints that hop round the mask one at a time, only on its face: the rim, the crown band, the cheeks and brow
  { const ms = [[44, -46, 10], [-58, 22, 8], [10, -59, 7], [62, 14, 8], [-36, -46, 8], [-30, 4, 7], [48, -16, 7], [-24, 48, 8], [34, 6, 7], [-50, -8, 7], [40, 44, 8], [-6, -30, 6]];
    const MT = n1(ms.length * .9);
    b += ms.map(([dx, dy, r], i) => AN("s-glint", P(sparkle(mx + dx, my + dy, r), "#FFFFFF"), `animation-delay:${n1(i * .9 - ms.length * .9)}s;animation-duration:${MT}s`)).join(""); }
  // upper fall from the mouth into the basin, then the wide cascade to the river
  const F1 = K.waterfall({id: id + "f1", x: mx, top: my + 30, bot: 486, w0: 30, w1: 40, n: 8, back: c.fallBack, mid: c.fallMid, front: c.fallFront, foam: c.foam, speed: 1.1});
  const F2 = K.waterfall({id: id + "f2", x: mx, top: 534, bot: 628, w0: 170, w1: 190, n: 22, back: c.fallBack, mid: c.fallMid, front: c.fallFront, foam: c.foam, mist: c.mist, strands: [[-.72, .26], [-.2, .3], [.3, .26], [.76, .22]]});
  defs += F1.defs + F2.defs;
  // the rock shelf the basin stands on: a slab of pale stone that juts out of the cliff. Its top catches the light, its ragged front
  // face is in shade with cracks, moss and ferns grow where it meets the cliff, and the lower falls pour over its front lip,
  // so the basin rests on the mountain instead of hanging in the air
  { const X = d => n1(mx + d), lipD = `M${X(-196)} 504Q${X(-120)} 538 ${X(0)} 540Q${X(120)} 538 ${X(196)} 502`;
    const bot = [[200, 512], [190, 534], [172, 548], [158, 566], [134, 576], [108, 592], [80, 600], [40, 608], [0, 610], [-40, 608], [-80, 600], [-108, 590], [-132, 578], [-156, 562], [-176, 550], [-192, 532], [-204, 514]];
    const path = pts => pts.map(([d, y]) => `L${X(d)} ${y}`).join("");
    const face = lipD + `L${X(200)} 512` + path(bot) + "Z";
    const top = `M${X(-196)} 504Q${X(-150)} 482 ${X(-60)} 478Q${X(0)} 476 ${X(60)} 478Q${X(150)} 482 ${X(196)} 502Q${X(120)} 538 ${X(0)} 540Q${X(-120)} 538 ${X(-196)} 504Z`;
    b += P(`M${X(-206)} 520` + path(bot.slice().reverse().map(([d, y]) => [d * 1.05, y + 16])) + `L${X(204)} 516Z`, c.cliffDk, `opacity=".6"`); // its shadow on the cliff below
    b += P(face, c.rock) + P(`M${X(30)} 540Q${X(120)} 538 ${X(196)} 502L${X(200)} 512` + path(bot.slice(0, 8)) + "Z", c.rockSh);
    b += P(`M${X(-204)} 514L${X(-196)} 504Q${X(-120)} 538 ${X(0)} 540L${X(0)} 548Q${X(-120)} 546 ${X(-204)} 514Z`, c.rockTop, `opacity=".35"`); // light on the lip's edge
    b += Sk(`M${X(-172)} 522L${X(-160)} 538L${X(-164)} 556M${X(-120)} 538L${X(-128)} 560L${X(-118)} 578M${X(-60)} 546L${X(-66)} 572M${X(118)} 536L${X(110)} 558L${X(120)} 578M${X(168)} 516L${X(176)} 534M${X(-186)} 530H${X(-168)}M${X(140)} 550L${X(158)} 546`, c.rockDk, 2, `opacity=".75"`);
    b += P(top, c.rockTop) + Sk(lipD, "#FFFFFF", 1.6, `opacity="${dk ? .12 : .35}"`);
    b += P(`M${X(-60)} 478Q${X(0)} 476 ${X(60)} 478Q${X(150)} 482 ${X(196)} 502Q${X(150)} 492 ${X(60)} 488Q${X(0)} 486 ${X(-60)} 488Q${X(-150)} 492 ${X(-196)} 504Q${X(-150)} 482 ${X(-60)} 478Z`, c.rockSh, `opacity=".75"`); // where the slab goes into the cliff
    // moss and ferns at both ends, and trailing over the lip
    b += P(ell(X(-178), 500, 22, 9) + ell(X(-150), 494, 14, 7) + ell(X(176), 496, 20, 9) + ell(X(150), 490, 13, 6) + ell(X(-198), 520, 8, 12) + ell(X(200), 516, 7, 11) + ell(X(-150), 532, 10, 5) + ell(X(158), 528, 9, 5), c.jungle)
       + P(ell(X(-180), 496, 12, 4) + ell(X(174), 492, 11, 4) + ell(X(-150), 491, 7, 3), c.jungleHi, `opacity=".85"`);
    b += Sk(`M${X(-152)} 534q-2 10 2 18M${X(-144)} 534q2 8 -1 14M${X(156)} 530q2 10 -2 18M${X(164)} 530q-2 8 1 13`, c.jungle, 2.2);
    // stone joints and pebbles on the top, a few leaves fallen on it
    b += Sk(`M${X(-176)} 500Q${X(-158)} 506 ${X(-140)} 504M${X(-124)} 494L${X(-112)} 508M${X(124)} 492L${X(114)} 506M${X(140)} 502Q${X(160)} 506 ${X(178)} 498`, c.rockSh, 1.6, `opacity=".8"`)
       + P(ell(X(-132), 518, 4, 2) + ell(X(-108), 526, 3, 1.6) + ell(X(132), 516, 4, 2) + ell(X(184), 506, 3, 1.5), c.rockSh); }

  // the grass runs on under the foot of the falls to the river's edge (laid before the falls, so their foam stays on top)
  b += P(poly([[940, 556], [1000, 612], [1014, 646], [840, 660], [840, 652]]), c.grass);
  b += F2.body;
  // the basin: a round gold bowl on a short stem and foot, standing in a shallow pool on the rock shelf. The upper fall lands in
  // the bowl (its water seen from above, inside the rim, ringed with ripples); three thin streams spill over the front of the
  // rim and splash into the pool, which runs across the shelf and over its front lip into the lower falls
  { const rx = 78, ry = 10, cy = 484, d3 = [-44, 0, 44];
    // the pool on the shelf: wet stone round it, ripples across it, and foam where it tips over the lip
    b += P(`M${mx - 70} 519Q${mx} 512 ${mx + 70} 519L${mx + 88} 532Q${mx} 546 ${mx - 88} 532Z`, c.rockDk, `opacity="${dk ? .5 : .3}"`)
      + P(`M${mx - 64} 520Q${mx} 514 ${mx + 64} 520L${mx + 84} 533Q${mx} 544 ${mx - 84} 533Z`, c.fallMid)
      + P(`M${mx - 54} 523Q${mx} 518 ${mx + 54} 523L${mx + 66} 530Q${mx} 538 ${mx - 66} 530Z`, c.fallFront, `opacity=".35"`)
      + Sk(`M${mx - 76} 531Q${mx - 40} 537 ${mx - 12} 537M${mx + 20} 537Q${mx + 46} 536 ${mx + 72} 531`, "#FFFFFF", 1.1, `opacity="${dk ? .25 : .45}"`)
      + Sk(`M${mx - 84} 533Q${mx} 544 ${mx + 84} 533`, c.foam, 3, `opacity=".9"`);
    // its shadow in the pool, then the foot, the stem and the bowl
    b += P(ell(mx + 8, 527, 50, 5), "#000000", `opacity="${dk ? .3 : .16}"`)
      + P(ell(mx, 525, 34, 5), c.goldSh) + P(`M${mx - 34} 525A34 5 0 0 1 ${mx + 34} 525V521A34 5 0 0 0 ${mx - 34} 521Z`, c.gold) + P(ell(mx, 521, 34, 5), c.goldHi)
      + P(`M${mx - 13} 521L${mx - 10} 510H${mx + 10}L${mx + 13} 521Z`, c.gold) + P(`M${mx + 3} 521L${mx + 3} 510H${mx + 10}L${mx + 13} 521Z`, c.goldSh)
      + Sk(`M${mx - 16} 516H${mx + 16}`, c.goldDk, 2.4, `opacity=".7"`);
    const bowl = `M${mx - rx} ${cy}C${mx - rx + 2} ${cy + 16} ${mx - 52} ${cy + 27} ${mx - 22} ${cy + 28}H${mx + 22}C${mx + 52} ${cy + 27} ${mx + rx - 2} ${cy + 16} ${mx + rx} ${cy}Z`;
    b += P(bowl, c.gold)
      + P(`M${mx + 18} ${cy}H${mx + rx}C${mx + rx - 2} ${cy + 16} ${mx + 52} ${cy + 27} ${mx + 22} ${cy + 28}H${mx + 10}C${mx + 34} ${cy + 22} ${mx + 40} ${cy + 10} ${mx + 18} ${cy}Z`, c.goldSh)
      + P(`M${mx - rx + 8} ${cy + 4}C${mx - rx + 10} ${cy + 14} ${mx - 56} ${cy + 22} ${mx - 40} ${cy + 25}C${mx - 58} ${cy + 18} ${mx - 64} ${cy + 10} ${mx - 62} ${cy + 4}Z`, c.goldHi, `opacity=".7"`)
      // a band round the bowl, set with emeralds and rubies
      + Sk(`M${mx - rx + 3} ${cy + 9}Q${mx} ${cy + 22} ${mx + rx - 3} ${cy + 9}`, c.goldDk, 1.6, `opacity=".7"`)
      + P([-52, -18, 18, 52].map((d, i) => i % 2 ? "" : circ(mx + d, n1(cy + 9 + 13 * (1 - (d / rx) ** 2) * .95), 2.6)).join(""), c.emerald)
      + P([-52, -18, 18, 52].map((d, i) => i % 2 ? circ(mx + d, n1(cy + 9 + 13 * (1 - (d / rx) ** 2) * .95), 2.4) : "").join(""), c.ruby);
    // the rim, and the water inside it seen from above
    b += P(ell(mx, cy, rx, ry), c.goldHi) + P(ell(mx, cy + .8, rx - 5, ry - 3), c.goldSh)
      + P(ell(mx, cy + 1.6, rx - 7, ry - 4), c.fallMid) + P(ell(mx - 10, cy + 2.6, rx - 30, ry - 6.6), c.fallFront, `opacity=".45"`)
      + Sk(`M${mx - 30} ${cy + 1}A30 3.6 0 0 0 ${mx + 30} ${cy + 1}M${mx - 52} ${cy + 1}A52 5 0 0 0 ${mx + 52} ${cy + 1}`, "#FFFFFF", 1, `opacity="${dk ? .3 : .55}"`)
      + Sk(`M${mx - rx} ${cy}A${rx} ${ry} 0 0 0 ${mx + rx} ${cy}`, c.goldDk, 1.2, `opacity=".45"`);
    // three streams over the front of the rim, splashing into the pool
    const yE = d => cy + (d ? 41 : 50);   // the middle one falls past the front of the foot, so it lands in the pool too
    const st = d3.map(d => `M${mx + d - 3} ${cy + 8}Q${mx + d * 1.12 - 3} ${cy + 18} ${n1(mx + d * 1.22 - 2)} ${yE(d)}H${n1(mx + d * 1.22 + 3)}Q${mx + d * 1.12 + 3} ${cy + 18} ${mx + d + 3} ${cy + 8}Z`).join("");
    b += P(d3.map(d => ell(mx + d, cy + 8.4, 6, 2.2)).join(""), c.fallMid) + P(st, c.fallMid) + Sk(d3.map(d => `M${mx + d} ${cy + 9}Q${mx + d * 1.12} ${cy + 18} ${n1(mx + d * 1.22)} ${yE(d) - 2}`).join(""), c.fallFront, 1.4, `opacity=".85"`)
      + P(d3.map(d => circ(n1(mx + d * 1.22 - 4), yE(d), 3) + circ(n1(mx + d * 1.22 + 3), yE(d) - .6, 3.6) + circ(n1(mx + d * 1.22), yE(d) + 1.6, 2.6)).join(""), c.foam)
      + P(d3.map(d => circ(n1(mx + d * 1.22 - 7), yE(d) - 5, 1.2) + circ(n1(mx + d * 1.22 + 7), yE(d) - 6, 1)).join(""), c.foam, `opacity=".8"`); }
  b += F1.body;
  // a rainbow in the mist (by day)
  if (!dk) b += AN("s-glow", ["#FF8A8A", "#FFC46A", "#FFF07A", "#8AE0A0", "#8AB8FF", "#B88AFF"].map((col, i) => Sk(`M${mx - 150 + i * 5} 640A${150 - i * 5} ${120 - i * 4} 0 0 1 ${mx + 150 - i * 5} 640`, col, 5, `opacity=".38"`)).join(""), "--lo:.4;animation-duration:6s");
  // ---------- the far city on the hillside ----------
  let fw2 = "", fd2 = ""; for (let i = 0; i < 16; i++) { const x = 560 + i * 26 + R(-6, 6), yb = 530 + R(-8, 8), w = R(16, 24), h = R(18, 46); fw2 += rect(x - w / 2, yb - h, w, h); if (i % 3 === 0) fd2 += `M${n1(x - w * .4)} ${n1(yb - h)}A${n1(w * .4)} ${n1(w * .4)} 0 0 1 ${n1(x + w * .4)} ${n1(yb - h)}Z`; else if (i % 3 === 1) fd2 += poly([[x - w * .5, yb - h], [x, yb - h - w * .8], [x + w * .5, yb - h]]); }
  b += P(fw2, c.wallFar, `opacity=".95"`) + P(fd2, c.goldSh, `opacity=".8"`);
  if (dk) { let fl = ""; for (let i = 0; i < 30; i++) fl += rect(R(560, 960), R(490, 528), 2.4, 3.4); b += P(fl, c.winLit, `opacity=".8"`); }
  // jungle behind the city
  let jb = "", jbh = ""; for (let x = 520; x < 940; x += 34) { const t = canopy(x, 548 + R(-6, 6), R(18, 26), 6); jb += t.d; jbh += t.hi; } b += P(jb, c.jungleD) + P(jbh, c.jungle);
  // ---------- ground: grass bank and the gold plaza ----------
  const top = [[1300, 618], [1150, 624], [1000, 632], [840, 650], [640, 662], [420, 668], [200, 670], [-20, 664]], bot = [[-20, 744], [220, 748], [460, 742], [700, 726], [900, 704], [1060, 680], [1200, 664], [1300, 662]];
  const river = smooth(top, false) + "L" + smooth(bot, false).slice(1) + "Z";
  b += P(poly([[500, 556], [940, 556], [1000, 616], [840, 652], [640, 666], [420, 672], [200, 676], [-20, 670], [-20, 600], [120, 590]]), c.grass);
  // the temple's paved plaza: stone slabs laid in staggered courses, deeper toward the front, each with a lit top edge and a
  // few lighter or darker; all of it clipped to the plaza, so no joint runs out onto the grass, and a stone kerb along its edge
  const PZ = [[60, 612], [610, 612], [640, 664], [420, 670], [200, 672], [40, 668]];
  { const ys = [612, 620, 629, 639, 650, 662, 676]; let grout = "", slab = "", lite = "", dark = "", lip = "";
    for (let r = 0; r < ys.length - 1; r++) { const y0 = ys[r], y1 = ys[r + 1], tw = 30 + r * 5, off = r % 2 ? tw / 2 : 0;
      for (let x = 30 - off, k = 0; x < 660; x += tw, k++) { const d = rect(x + .9, y0 + .9, tw - 1.8, y1 - y0 - 1.8), h = (k * 7 + r * 13) % 11;
        slab += d; if (h === 2 || h === 7) lite += d; else if (h === 5) dark += d; lip += seg(x + 2, y0 + 1.6, x + tw - 2, y0 + 1.6); } }
    grout = poly(PZ);
    b += `<clipPath id="${id}plz"><path d="${poly(PZ)}"/></clipPath><g clip-path="url(#${id}plz)">${P(grout, c.plazaLn)}${P(slab, c.plaza)}${P(lite, "#FFFFFF", `opacity="${dk ? .06 : .22}"`)}${P(dark, c.plazaLn, `opacity=".35"`)}${Sk(lip, "#FFFFFF", 1, `opacity="${dk ? .1 : .4}"`)}</g>`;
    // an edging course of dressed stones frames the paving on both sides and along the front, so every row of slabs ends
    // cleanly under it (no slab is left cut off at a slant), with a squared corner stone at each front corner
    const IN = [[71, 612], [599, 612], [626, 658], [420, 663], [200, 665], [50, 661]];
    const kerb = `M${PZ.map(p => p.join(" ")).join("L")}Z M${IN.slice().reverse().map(p => p.join(" ")).join("L")}Z`;
    const lerp = (a, b2, t) => [a[0] + (b2[0] - a[0]) * t, a[1] + (b2[1] - a[1]) * t];
    let kj = "";
    const sides = [[PZ[5], PZ[0], IN[5], IN[0], 5], [PZ[1], PZ[2], IN[1], IN[2], 5], [PZ[2], PZ[3], IN[2], IN[3], 7], [PZ[3], PZ[4], IN[3], IN[4], 7], [PZ[4], PZ[5], IN[4], IN[5], 6]];
    sides.forEach(([a, b2, ia, ib, n]) => { for (let k = 1; k < n; k++) { const t = k / n, o = lerp(a, b2, t), q = lerp(ia, ib, t); kj += `M${n1(o[0])} ${n1(o[1])}L${n1(q[0])} ${n1(q[1])}`; } });
    b += P(kerb, c.plazaLn) + P(kerb, "#000000", `fill-opacity="${dk ? .12 : .06}" fill-rule="evenodd"`)
      + Sk(kj, c.goldSh, 1.2, `opacity=".55"`)
      + Sk(`M${IN.map(p => p.join(" ")).join("L")}Z`, "#000000", 1.4, `opacity="${dk ? .3 : .16}"`)
      + Sk(`M${PZ[5].join(" ")}L${PZ[0].join(" ")}M${PZ[1].join(" ")}L${PZ[2].join(" ")}`, "#FFFFFF", 1.2, `opacity="${dk ? .12 : .5}"`)
      + P(rect(34, 659, 22, 13) + rect(624, 655, 22, 13), c.plazaLn) + P(rect(34, 659, 22, 3) + rect(624, 655, 22, 3), "#FFFFFF", `opacity="${dk ? .1 : .45}"`)
      + Sk(rect(34, 659, 22, 13) + rect(624, 655, 22, 13), c.goldSh, 1.2, `opacity=".7"`);
    b += Sk("M610 612L640 664L420 670L200 672L40 668", c.goldSh, 2.6, `opacity="${dk ? .7 : .8}"`); }
  // ---------- the city of domes and towers ----------
  const cityAt = b.length;   // (the city, its palms and all, is mirrored in the river below)
  const bl = [[588, 560, 46, 64, 1], [640, 548, 40, 84, 3], [694, 562, 56, 56, 1], [752, 536, 36, 104, 2], [800, 560, 58, 54, 1], [858, 552, 44, 76, 3], [910, 566, 40, 48, 1],
    [570, 604, 52, 46, 0], [628, 608, 60, 42, 1], [690, 600, 50, 52, 0], [748, 612, 58, 40, 0], [812, 606, 54, 52, 1], [872, 612, 50, 40, 0], [930, 614, 40, 36, 1]];
  // each row is drawn whole, its bushes with it, back row first: a front building then covers what's behind it
  // each building stands on the ground: a stone footing a little wider than its walls, a soft shadow cast to the right on the
  // grass, and a door at street level; the walls have a lit left edge, the windows sills, the roofline a moulding, the domes
  // light on their left and gold finials
  const row = list => { let walls = "", wsh = "", wins = "", domes = "", dsh = "", spires = "", trims = "", gardens = "", gflow = "";
    let shad = "", foot = "", footHi = "", doors = "", doorF = "", sills = "", wlit = "", mould = "", dhi = "", fin = "";
  list.forEach(([x, yb, w, h, kind, j]) => { walls += rect(x - w / 2, yb - h, w, h); wsh += rect(x + w * .22, yb - h, w * .28, h); trims += rect(x - w / 2 - 2, yb - h, w + 4, 4);
    shad += `M${n1(x - w / 2 - 2)} ${yb}L${n1(x + w / 2 + 3)} ${yb}L${n1(x + w / 2 + 16)} ${yb + 5}L${n1(x - w / 2 + 8)} ${yb + 5}Z`;
    foot += rect(x - w / 2 - 2.5, yb - 6, w + 5, 6.5); footHi += rect(x - w / 2 - 2.5, yb - 6, w + 5, 1.4);
    wlit += rect(x - w / 2, yb - h + 4, 2.2, h - 10); mould += rect(x - w / 2 - 1, yb - h + 4, w + 2, 1.6);
    const rows = Math.floor((h - 14) / 18), door = h >= 36;
    for (let r = 0; r < rows; r++) for (let k = -1; k <= 1; k += 2) { const wx = x + k * w * .2 - 4, wy = yb - h + 10 + r * 18; if (door && wy + 10 > yb - 18 && Math.abs(wx + 4 - x) < 10) continue;
      wins += `M${n1(wx)} ${n1(wy + 10)}V${n1(wy + 4)}Q${n1(wx)} ${n1(wy)} ${n1(wx + 4)} ${n1(wy)}Q${n1(wx + 8)} ${n1(wy)} ${n1(wx + 8)} ${n1(wy + 4)}V${n1(wy + 10)}Z`; sills += rect(wx - 1, wy + 10, 10, 1.6); }
    if (door) { const dw = Math.min(10, w * .22), dh = Math.min(16, h * .3); doors += `M${n1(x - dw / 2)} ${yb - 6}V${n1(yb - dh + dw / 2)}A${n1(dw / 2)} ${n1(dw / 2)} 0 0 1 ${n1(x + dw / 2)} ${n1(yb - dh + dw / 2)}V${yb - 6}Z`;
      doorF += `M${n1(x - dw / 2 - 1.6)} ${yb - 6}V${n1(yb - dh + dw / 2)}A${n1(dw / 2 + 1.6)} ${n1(dw / 2 + 1.6)} 0 0 1 ${n1(x + dw / 2 + 1.6)} ${n1(yb - dh + dw / 2)}V${yb - 6}Z`; }
    if (kind === 1) { dhi += `M${n1(x - w * .36)} ${yb - h}A${n1(w * .36)} ${n1(w * .36)} 0 0 1 ${n1(x - w * .1)} ${n1(yb - h - w * .35)}Q${n1(x - w * .3)} ${n1(yb - h - w * .2)} ${n1(x - w * .26)} ${yb - h}Z`; fin += circ(x, yb - h - w * .44 - 13, 2.4); }
    else if (kind === 2) { dhi += poly([[x - w * .5, yb - h], [x - w * .34, yb - h], [x - w * .04, yb - h - w * 1.02], [x, yb - h - w * 1.1]]); fin += circ(x, yb - h - w * 1.1 - 11, 2.2); }
    else if (kind === 3) { dhi += `M${n1(x - w * .42)} ${yb - h}C${n1(x - w * .42)} ${n1(yb - h - w * .4)} ${n1(x - w * .14)} ${n1(yb - h - w * .55)} ${n1(x - w * .04)} ${n1(yb - h - w * .85)}C${n1(x - w * .2)} ${n1(yb - h - w * .5)} ${n1(x - w * .3)} ${n1(yb - h - w * .35)} ${n1(x - w * .28)} ${yb - h}Z`; fin += circ(x, yb - h - w * 1.0 - 2, 2.4); }
    if (kind === 1) { domes += `M${x - w * .44} ${yb - h}A${w * .44} ${w * .44} 0 0 1 ${x + w * .44} ${yb - h}Z`; dsh += `M${x + w * .1} ${yb - h}A${w * .44} ${w * .44} 0 0 0 ${x + w * .44} ${yb - h}A${w * .44} ${w * .44} 0 0 0 ${x + w * .1} ${yb - h - w * .42}Z`; spires += seg(x, yb - h - w * .44, x, yb - h - w * .44 - 12); }
    else if (kind === 2) { domes += poly([[x - w * .5, yb - h], [x + w * .5, yb - h], [x, yb - h - w * 1.1]]); dsh += poly([[x, yb - h - w * 1.1], [x + w * .5, yb - h], [x + w * .1, yb - h]]); spires += seg(x, yb - h - w * 1.1, x, yb - h - w * 1.1 - 10); }
    else if (kind === 3) { domes += `M${x - w * .5} ${yb - h}C${x - w * .5} ${yb - h - w * .5} ${x - w * .1} ${yb - h - w * .6} ${x} ${yb - h - w * 1.0}C${x + w * .1} ${yb - h - w * .6} ${x + w * .5} ${yb - h - w * .5} ${x + w * .5} ${yb - h}Z`; dsh += `M${x + w * .12} ${yb - h}C${x + w * .3} ${yb - h - w * .4} ${x + w * .1} ${yb - h - w * .6} ${x} ${yb - h - w * 1.0}C${x + w * .1} ${yb - h - w * .6} ${x + w * .5} ${yb - h - w * .5} ${x + w * .5} ${yb - h}Z`; }
    else { domes += rect(x - w / 2 - 3, yb - h - 8, w + 6, 8) + rect(x - w / 2 + 2, yb - h - 15, 8, 7) + rect(x - 4, yb - h - 15, 8, 7) + rect(x + w / 2 - 10, yb - h - 15, 8, 7); gardens += ell(x - w * .3, yb - h - 8, 9, 6) + ell(x + w * .25, yb - h - 9, 10, 6); gflow += circ(x - w * .32, yb - h - 12, 2.2) + circ(x + w * .3, yb - h - 13, 2.2); }
    // flowering bushes on the ground at the foot of the walls (they used to sit halfway up them, in the air)
    if (j % 4 === 1) { gardens += ell(x - w / 2 - 3, yb - 3, 9, 5.5) + ell(x + w / 2 + 3, yb - 3, 8, 5); gflow += circ(x - w / 2 - 4, yb - 6, 2) + circ(x + w / 2 + 3, yb - 6, 2); } });
  return P(shad, "#000000", `opacity="${dk ? .3 : .14}"`) + P(walls, c.wall) + P(wsh, c.wallSh) + P(wlit, "#FFFFFF", `opacity="${dk ? .08 : .4}"`) + P(mould, c.wallSh)
      + P(trims, c.goldSh) + P(sills, c.wallSh) + P(wins, dk ? c.winLit : c.win, dk ? "" : `opacity=".8"`)
      + P(doorF, c.goldSh) + P(doors, dk ? c.winLit : c.door, dk ? `opacity=".85"` : "")
      + P(foot, c.plazaLn) + P(footHi, "#FFFFFF", `opacity="${dk ? .1 : .45}"`)
      + P(gardens, c.jungle) + P(gflow, c.flower)
      + P(domes, c.gold) + P(dsh, c.goldSh) + P(dhi, c.goldHi, `opacity=".75"`) + Sk(spires, c.goldDk, 2.4) + P(fin, c.goldHi); };
  const blj = bl.map((r, j) => r.concat(j));
  b += row(blj.slice(0, 7)) + row(blj.slice(7));
  // more of the city to the left of the pyramid: towers climbing the hill behind it, and houses at the plaza's back edge
  const blL = [[14, 590, 40, 74, 2, 2], [62, 586, 44, 98, 3, 2], [112, 584, 38, 66, 1, 5], [-8, 610, 44, 42, 1, 9], [38, 610, 48, 54, 0, 3], [90, 608, 40, 38, 1, 1]];
  b += row(blL.slice(0, 3)) + row(blL.slice(3));
  // a gold sky-bridge between two towers, and banners on the towers
  b += P(`M660 468Q697 452 734 468V474Q697 460 660 474Z`, c.gold) + Sk(`M660 462Q697 446 734 462`, c.goldDk, 1.6);   // (high enough to pass over the dome between them)
  const flag = (x, y, col, d) => Sk(seg(x, y, x, y - 30), c.goldDk, 2) + AN("s-sway", P(`M${x} ${y - 30}h20l-5 6l5 6h-20Z`, col), `--a:6deg;animation-duration:1.8s;animation-delay:${d}s;transform-origin:0% 50%`);
  b += flag(752, n1(536 - 104 - 36 * 1.1 - 8), c.banner1, 0) + flag(640, 548 - 84 - 40, c.banner2, -.6) + flag(858, 552 - 76 - 44, c.banner1, -1.1);
  if (dk) b += AN("s-glow", P(bl.concat(blL).map(([x, yb, w, h]) => circ(x, yb - h * .5, w * .7)).join(""), `url(#${id}lamp)`, `opacity=".35"`), "--lo:.25;animation-duration:4s");
  // glints on the gold roofs: one spot on each roof (a dome's shoulder, a spire's slope, an onion's belly, a parapet), never the tip,
  // and only one lit at a time, hopping round the city (s-glint is dark for all but a short flash of its cycle)
  const gsp = bl.map(([x, yb, w, h, kind], j) => { const s = j % 2 ? 1 : -1, top = yb - h;
    if (kind === 1) { const r = w * .44 * .72, a = (j % 3 === 0 ? 40 : 58) * Math.PI / 180; return [x + s * r * Math.cos(a), top - r * Math.sin(a)]; }
    if (kind === 2) return [x + s * w * .5 * .45 * .55, top - w * 1.1 * .45];
    if (kind === 3) return [x + s * w * .24, top - w * .32];
    return [x + s * w * .22, top - 4]; });
  gsp.push([697, 462]); // the sky-bridge
  const GT = n1(gsp.length * .85);
  b += gsp.map((_, k) => gsp[(k * 7) % gsp.length]).map(([x, y], i) => AN("s-glint", P(sparkle(n1(x), n1(y), 7), "#FFFFFF"), `animation-delay:${n1(i * .85 - gsp.length * .85)}s;animation-duration:${GT}s`)).join("");
  // palms
  // a palm: a tapering trunk that curves up to the crown, ringed where old fronds fell, lit on its left; a crown of feathery
  // fronds (a midrib with leaflets down both sides, drooping toward the tips), the ones behind darker, and coconuts under it
  const palm = (x, y, h, lean) => { const tx = x + lean, ty = y - h, cx = x + lean * .2, cyy = y - h * .6;
    const at = t => { const u = 1 - t; return [u * u * x + 2 * u * t * cx + t * t * tx, u * u * y + 2 * u * t * cyy + t * t * ty]; };
    const nT = t => { const u = 1 - t, dx = 2 * u * (cx - x) + 2 * t * (tx - cx), dy = 2 * u * (cyy - y) + 2 * t * (ty - cyy), l = Math.hypot(dx, dy); return [-dy / l, dx / l]; };
    const tw = t => 3.6 - 1.6 * t, Lp = [], Rp = []; for (let i = 0; i <= 10; i++) { const t = i / 10, [px2, py2] = at(t), [nx, ny] = nT(t); Lp.push([px2 - nx * tw(t), py2 - ny * tw(t)]); Rp.push([px2 + nx * tw(t), py2 + ny * tw(t)]); }
    let rings = ""; for (let t = .1; t < .95; t += .085) { const [px2, py2] = at(t), [nx, ny] = nT(t), w2 = tw(t); rings += `M${n1(px2 - nx * w2)} ${n1(py2 - ny * w2)}Q${n1(px2 + 1.4)} ${n1(py2 + 1.6)} ${n1(px2 + nx * w2)} ${n1(py2 + ny * w2)}`; }
    const trunk = poly(Lp.concat(Rp.slice().reverse())), lit = poly(Lp.concat(Lp.map(([px2, py2], i) => { const [mx2, my2] = at(i / 10); return [(px2 + mx2) / 2, (py2 + my2) / 2]; }).reverse()));
    const frond = (a, L) => { const ex = tx + Math.cos(a) * L, ey = ty + Math.sin(a) * L * .5 + L * .42, qx = (tx + ex) / 2, qy = (ty + ey) / 2 - L * .34;
      const pt = t => { const u = 1 - t; return [u * u * tx + 2 * u * t * qx + t * t * ex, u * u * ty + 2 * u * t * qy + t * t * ey]; };
      // a broad leaf along the midrib, its upper edge smooth, its lower edge cut into pointed fingers (as palm fronds split)
      const A = [], B = [], N = 14, side = ex < tx ? -1 : 1; for (let i = 1; i < N; i++) { const t = i / N, [px2, py2] = pt(t), [px1, py1] = pt(t - .02), dx = px2 - px1, dy = py2 - py1, l = Math.hypot(dx, dy) || 1;
        let nx = -dy / l, ny = dx / l; if (ny > 0) { nx = -nx; ny = -ny; }   // n points up, off the midrib
        const W = L * .2 * Math.pow(Math.sin(Math.PI * t), .8), up = L * .05 * Math.sin(Math.PI * t), f = i % 2 ? 1 : .35;
        A.push([px2 + nx * up, py2 + ny * up]); B.push([px2 - nx * W * f + dx / l * W * .5 * f * side * 0, py2 - ny * W * f + W * .25 * f]); }
      return {d: poly([[tx, ty]].concat(A, [[ex, ey]], B.reverse())), hi: poly([[tx, ty]].concat(A, [[ex, ey]], A.slice().reverse().map(([u, v], i2) => [u, v + 1.4]))), rib: `M${tx} ${ty}Q${n1(qx)} ${n1(qy)} ${n1(ex)} ${n1(ey)}`}; };
    const back = [-2.85, -2.32, -1.82, -1.32, -.82, -.28].map(a => frond(a, h * .5)), front = [-2.6, -2.05, -1.57, -1.05, -.5].map(a => frond(a, h * .58));
    const crown = P(back.map(f => f.d).join(""), c.jungleD) + Sk(back.map(f => f.rib).join(""), c.jungleD, 1.4)
      + P(front.map(f => f.d).join(""), c.jungle) + P(front.map(f => f.hi).join(""), c.jungleHi, `opacity=".8"`) + Sk(front.map(f => f.rib).join(""), c.jungleD, 1, `opacity=".6"`)
      + P(circ(tx - 3, ty + 4, 3.6) + circ(tx + 3, ty + 5, 3.4) + circ(tx, ty + 8, 3.2), c.goldDk) + P(circ(tx - 4, ty + 3, 1.2) + circ(tx + 2, ty + 4, 1.1), c.goldHi, `opacity=".8"`);
    return P(ell(x + 5, y + .5, 11, 2.4), "#000000", `opacity="${dk ? .3 : .14}"`) + P(trunk, c.goldDk) + P(lit, c.goldSh, `opacity=".8"`) + Sk(rings, "#000000", 1, `opacity="${dk ? .35 : .22}"`)
      + AN("s-swayb", crown, `--a:3deg;animation-duration:${n1(4 + h / 40)}s;transform-origin:50% 40%`); };
  b += [[548, 616, 84, 10], [664, 620, 70, -8], [784, 624, 76, 12], [968, 622, 84, -12]].map(q => palm(...q)).join("");
  const cityRefl = b.slice(cityAt);
  // ---------- the great pyramid ----------
  const px = 320, pyB = 612, tiers = 7, th = 44; let pyr = "", pyrStatic = "", pclip = "";
  { let riser = "", ledge = "", shade = "", under = "", frieze = "", fret = "", gemE = "", gemR = "";
    for (let i = 0; i < tiers; i++) { const w = 470 - i * 56, yb = pyB - i * th, x0 = px - w / 2;
      riser += rect(x0, yb - th, w, th); pclip += rect(x0, yb - th, w, th); ledge += rect(x0 - 5, yb - th, w + 10, 7); under += rect(x0, yb - 4, w, 4);
      shade += poly([[px + w * .24, yb - th + 7], [x0 + w, yb - th + 7], [x0 + w, yb], [px + w * .3, yb]]);
      frieze += rect(x0 + 6, yb - th + 13, w - 12, 20);
      for (let x = x0 + 12; x < x0 + w - 22; x += 22) { if (Math.abs(x + 9 - px) < 58) continue; const yy = yb - th + 15;
        if (i % 2 === 0) fret += `M${x} ${yy + 16}V${yy + 2}H${x + 16}V${yy + 12}H${x + 6}V${yy + 7}H${x + 11}`; else fret += circ(x + 9, yy + 8, 6) + `M${x + 9} ${yy + 2}V${yy + 14}M${x + 3} ${yy + 8}H${x + 15}`; }
      gemE += circ(x0 + 3, yb - th + 22, 4); gemR += circ(x0 + w - 3, yb - th + 22, 4); }
    pyrStatic += P(riser, c.gold) + P(frieze, c.goldHi, `opacity=".45"`) + P(shade, c.goldSh) + P(ledge, c.goldHi) + P(under, c.goldDk, `opacity=".5"`) + Sk(fret, c.goldDk, 2, `opacity=".6"`) + P(gemE, c.emerald) + P(gemR, c.ruby);
    const sTop = pyB - tiers * th; pyrStatic += P(poly([[px - 44, pyB], [px + 44, pyB], [px + 30, sTop], [px - 30, sTop]]), c.stair);
    let steps = ""; for (let y = sTop + 8; y < pyB; y += 8) { const t = (y - sTop) / (pyB - sTop), hw = 30 + 14 * t; steps += seg(px - hw, y, px + hw, y); } pyrStatic += Sk(steps, c.goldSh, 1.5, `opacity=".7"`);
    pyrStatic += P(poly([[px - 54, pyB], [px - 44, pyB], [px - 30, sTop], [px - 38, sTop]]) + poly([[px + 44, pyB], [px + 54, pyB], [px + 38, sTop], [px + 30, sTop]]), c.goldDk);
    const ty = sTop; pclip += rect(px - 72, ty - 84, 144, 84);
    pyrStatic += P(rect(px - 66, ty - 74, 132, 74), c.gold) + P(rect(px + 22, ty - 74, 44, 74), c.goldSh) + P(rect(px - 72, ty - 84, 144, 12), c.goldHi) + P(rect(px - 72, ty - 74, 144, 3), c.goldDk, `opacity=".5"`);
    pyrStatic += P([-56, -40, 32, 48].map(x => rect(px + x, ty - 70, 8, 70)).join(""), c.goldHi) + P([-56, -40, 32, 48].map(x => rect(px + x + 5, ty - 70, 3, 70)).join(""), c.goldSh);
    pyrStatic += P(`M${px - 20} ${ty}V${ty - 42}Q${px - 20} ${ty - 60} ${px} ${ty - 60}Q${px + 20} ${ty - 60} ${px + 20} ${ty - 42}V${ty}Z`, c.goldDk) + P(`M${px - 15} ${ty}V${ty - 40}Q${px - 15} ${ty - 54} ${px} ${ty - 54}Q${px + 15} ${ty - 54} ${px + 15} ${ty - 40}V${ty}Z`, dk ? "#FFCF5A" : c.door);
    pyrStatic += P(poly([[px - 56, ty - 84], [px + 56, ty - 84], [px + 34, ty - 126], [px - 34, ty - 126]]), c.gold) + P(poly([[px + 10, ty - 84], [px + 56, ty - 84], [px + 34, ty - 126], [px + 8, ty - 126]]), c.goldSh);
    let lat = ""; for (let k = 0; k < 4; k++) lat += rect(px - 36 + k * 20, ty - 116, 10, 22); pyrStatic += P(lat, dk ? "#FFD86A" : c.goldDk, `opacity=".75"`);
    pyrStatic += P(circ(px, ty - 148, 26), c.goldHi) + P(circ(px, ty - 148, 17), c.gold) + P(circ(px - 6, ty - 151, 2.8) + circ(px + 6, ty - 151, 2.8) + `M${px - 7} ${ty - 142}Q${px} ${ty - 136} ${px + 7} ${ty - 142}Z`, c.goldDk) + P(circ(px, ty - 165, 4), c.ruby);
    let sunr = ""; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; sunr += poly([[px + Math.cos(a - .13) * 28, ty - 148 + Math.sin(a - .13) * 28], [px + Math.cos(a) * 40, ty - 148 + Math.sin(a) * 40], [px + Math.cos(a + .13) * 28, ty - 148 + Math.sin(a + .13) * 28]]); }
    pyr = AN("s-spin", P(sunr, c.goldHi), "animation-duration:30s") + pyrStatic;
    defs += `<clipPath id="${id}pc"><path d="${pclip}"/></clipPath>`;
    pyr += `<g clip-path="url(#${id}pc)">${AN("s-shine", P(`M${px - 40} ${pyB + 20}L${px + 20} ${pyB + 20}L${px + 120} ${ty - 200}L${px + 60} ${ty - 200}Z`, `url(#${id}shine)`))}</g>`;
    pyr += [[px - 233, pyB - 22], [px + 233, pyB - 22], [px - 177, pyB - 110], [px + 177, pyB - 154], [px - 121, pyB - 198], [px + 93, pyB - 242]].map(([x, y], i) => AN("s-tw", P(sparkle(x, y, 8), "#FFFFFF"), `animation-delay:${-i * .7}s;animation-duration:3.4s`)).join("");
    [[-70, c.banner1], [60, c.banner2]].forEach(([dx, col], i) => { pyr += AN("s-sway", P(`M${px + dx} ${ty - 72}h10v40l-5 -6l-5 6Z`, col) + P(rect(px + dx, ty - 72, 10, 4), c.goldHi), `--a:4deg;animation-duration:3s;animation-delay:${-i}s`); });
    if (dk) pyr += AN("s-glow", P(circ(px, ty - 30, 50), `url(#${id}lamp)`), "--lo:.5");
  }
  b += pyr;
  // feathered-serpent heads at the foot of the stair
  const serp = (x, flip) => `<g transform="translate(${x} ${pyB}) scale(${flip ? -1 : 1} 1)">${P("M0 0V-26H14C26 -26 34 -20 36 -10H40V0Z", c.gold)}${P("M14 -26C26 -26 34 -20 36 -10H40V0H24Z", c.goldSh)}${P(circ(16, -16, 3.4), c.goldDk)}${P(circ(16, -16, 1.6), c.emerald)}${P("M30 0L32 -6L34 0Z M36 0L37.5 -5L39 0Z", "#FFFFFF")}${P("M2 -26C-2 -40 6 -48 14 -44C10 -40 10 -34 12 -26Z", c.banner1)}${P("M8 -26C8 -38 16 -44 22 -40C18 -36 18 -30 18 -26Z", c.banner2)}</g>`;
  b += serp(px + 54, false) + serp(px - 54, true);
  // braziers with flames on the plaza
  [[px - 100, pyB + 10], [px + 100, pyB + 10], [px - 210, pyB + 10], [px + 210, pyB + 10]].forEach(([x, y], i) => { b += P(poly([[x - 12, y - 18], [x + 12, y - 18], [x + 6, y], [x - 6, y]]), c.goldDk) + P(rect(x - 14, y - 22, 28, 5), c.gold);
    b += AN("s-flick", P(`M${x} ${y - 50}C${x + 10} ${y - 38} ${x + 12} ${y - 28} ${x + 6} ${y - 22}H${x - 6}C${x - 12} ${y - 28} ${x - 10} ${y - 38} ${x} ${y - 50}Z`, "#FF9A3D") + P(`M${x} ${y - 40}C${x + 6} ${y - 32} ${x + 6} ${y - 26} ${x + 3} ${y - 22}H${x - 3}C${x - 6} ${y - 26} ${x - 6} ${y - 32} ${x} ${y - 40}Z`, "#FFE27A"), `animation-delay:${n1(-i * .7)}s`);
    if (dk) b += AN("s-glow", P(circ(x, y - 34, 36), `url(#${id}lamp)`), "--lo:.5;animation-duration:2.4s"); });
  // ---------- the river ----------
  defs += `<clipPath id="${id}rc"><path d="${river}"/></clipPath>`;
  b += P(river, `url(#${id}wat)`);
  // reflections: what stands on the far bank is mirrored about the water's level beneath it (the plaza and the city stand about
  // 13 above the water, so their mirror line is just below their feet, at 626), faint and fading with depth; the bank's own
  // face is mirrored under the waterline further down, and covers the foot of these
  defs += lin(id + "rfade", [[0, "#FFFFFF", 1], [1, "#FFFFFF", .35]]);   // (the mask itself is made with the bank below: it starts under the bank's mirrored face)
  b += `<g clip-path="url(#${id}rc)"><g mask="url(#${id}rfm)"><g opacity="${dk ? .3 : .3}" transform="translate(0 ${2 * 626}) scale(1 -1)">${cityRefl}${pyrStatic}</g></g>${P(rect(mx - 90, 640, 180, 60), c.fallFront, `opacity=".3"`)}</g>`;
  // depth in the water: darker toward both banks, clearest in the middle
  defs += lin(id + "deep", [[0, dk ? "#000000" : "#7A4A08", dk ? .35 : .15], [.3, "#000000", 0], [.78, "#000000", 0], [1, dk ? "#000000" : "#7A4A08", dk ? .28 : .16]]);
  b += P(river, `url(#${id}deep)`);
  // the far bank has a face: an earth bank (a cut stone quay below the plaza) dropping into the water, the water dark in its
  // shadow; it thins out by the falls, which pour straight into the river
  { const ex = x => { const q = top.slice().sort((a, b2) => a[0] - b2[0]); for (let k = 1; k < q.length; k++) if (x <= q[k][0]) { const [x0, y0] = q[k - 1], [x1, y1] = q[k]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return q[q.length - 1][1]; };
    const fall = x => Math.min(1, Math.max(0, (Math.abs(x - mx) - 96) / 30)), hh = x => (x < 650 ? 13 : 10) * fall(x);
    const xs = []; for (let x = -20; x <= 1300; x += 10) xs.push(x);
    const band = (f, add) => `M-20 ${n1(ex(-20) - 30)}` + xs.map(x => `L${x} ${n1(ex(x) + f(x) + add)}`).join("") + `L1300 ${n1(ex(1300) - 30)}Z`;
    let quay = "", qj = ""; for (let x = 40; x < 640; x += 22) { const y = ex(x); quay += `M${x} ${n1(y - 4)}V${n1(y + 13)}`; } for (let x = 51; x < 640; x += 44) qj += `M${x} ${n1(ex(x) + 6)}h22`;
    // the bank's face upside down in the water, just under the waterline
    // the reflections show only in the open water below that mirrored face, never on the bank or its mirror
    defs += `<mask id="${id}rfm"><path d="M-20 ${n1(ex(-20) + 2 * hh(-20) + 2)}${xs.map(x => `L${x} ${n1(ex(x) + 2 * hh(x) + 2)}`).join("")}L1300 780L-20 780Z" fill="url(#${id}rfade)"/></mask>`;
    const mirror = `M-20 ${n1(ex(-20) + hh(-20))}` + xs.map(x => `L${x} ${n1(ex(x) + hh(x))}`).join("") + xs.slice().reverse().map(x => `L${x} ${n1(ex(x) + 2 * hh(x) + 1)}`).join("") + "Z";
    b += `<g clip-path="url(#${id}rc)">${P(mirror, c.bankFace, `opacity=".55"`)}<g clip-path="url(#${id}rcq)">${P(mirror, c.plazaLn, `opacity=".6"`)}</g>${P(band(x => hh(x) + 14 * fall(x), 0), "#000000", `opacity="${dk ? .22 : .1}"`)}${P(band(hh, 0), c.bankFace)}`
      + `<g clip-path="url(#${id}rcq)">${P(band(hh, 0), c.plazaLn)}${Sk(quay + qj, c.bankFaceSh, 1.4, `opacity=".7"`)}</g>`
      + P(band(x => hh(x) * .45, 0), "#FFFFFF", `opacity="${dk ? .05 : .16}"`) + Sk(xs.map((x, i) => (i && fall(xs[i - 1]) > 0 ? "L" : "M") + x + " " + n1(ex(x) + hh(x))).filter((d, i) => fall(xs[i]) > 0 || (i && fall(xs[i - 1]) > 0)).join(""), c.bankFaceSh, 1.6, `opacity=".8"`) + `</g>`;
    // the falls pour on into the river (no bank under them): they churn it white where they land, and rings of ripples spread
    // out from there across the river
    { const y0 = n1(ex(mx)), xsF = []; for (let x = mx - 92; x <= mx + 92; x += 12) xsF.push(x);
      b += Sk([[9, 104, 4, 0], [16, 122, 4, 18], [24, 140, 3, 36]].map(([dy, w, h, g]) => `M${mx - w} ${y0 + dy}Q${mx - w / 2} ${y0 + dy + h * 1.6} ${mx - g} ${y0 + dy + h * 1.9}M${mx + g} ${y0 + dy + h * 1.9}Q${mx + w / 2} ${y0 + dy + h * 1.6} ${mx + w} ${y0 + dy}`).join(""), "#FFFFFF", 1.4, `opacity="${dk ? .3 : .55}"`)
        + P(xsF.map((x, i) => circ(x, n1(ex(x) + 3 - (i % 2) * 2), 7 + (i * 7 % 5))).join(""), c.foam)
        + P(xsF.filter((x, i) => i % 2).map(x => circ(x - 3, n1(ex(x) - 1), 3)).join(""), "#FFFFFF", `opacity="${dk ? .4 : .8}"`); }
    defs += `<clipPath id="${id}rcq"><rect x="40" y="560" width="600" height="160"/></clipPath>`; }
  // wakes round the boats
  b += Sk(ell(712, 712, 74, 6) + ell(712, 716, 92, 8) + ell(540, 736, 44, 4) + ell(540, 739, 56, 5), "#FFFFFF", 1.6, `opacity="${dk ? .25 : .55}"`);
  let sh = ""; for (let i = 0; i < 40; i++) { const x = R(20, 1200), yt = yAt(top.slice().reverse(), x) + 6, yb2 = yAt(bot, x) - 6; if (yb2 > yt) { const y = R(yt, yb2), l = R(18, 52); sh += AN("s-shim", Sk(seg(x, y, x + l, y), "#FFFFFF", 2.4, `opacity=".9"`), `animation-delay:${n1(-R(0, 4))}s;--sx:${n1(R(6, 16))}px`); } }
  b += sh;
  // stone steps from the plaza down into the water: they stand out in front of the quay, each a lit tread and a shaded riser,
  // between two stone side walls, the lowest step going under the water (which laps at it) and mirrored below
  { const L = px - 62, Wd = 124, top0 = 671, st = 6, n = 5, wl = top0 + 4 * st;   // the water meets the stair's front at wl
    const wat = dk ? "#E2B254" : "#EAA83A";
    let tr = "", ri = "", rr = "";
    for (let k = 0; k < n; k++) { const y = top0 + k * st; tr += rect(L, y, Wd, 2.6); ri += rect(L, y + 2.6, Wd, st - 2.6); }
    for (let k = 0; k < 3; k++) rr += rect(L, wl + 2 + k * st, Wd, st - 2.6);   // the risers' reflections, upside down under the water
    const cheek = x0 => P(rect(x0, top0 - 4, 12, wl - top0 + 6), c.plaza) + P(rect(x0, wl - 4, 12, 6), c.plazaLn) + P(rect(x0 + 8, top0 - 4, 4, wl - top0 + 6), c.plazaLn, `opacity=".7"`) + P(rect(x0, top0 - 4, 12, 2), "#FFFFFF", `opacity="${dk ? .1 : .5}"`);
    b += `<g clip-path="url(#${id}rc)">${P(rr, c.plazaLn, `opacity=".3"`)}</g>`;
    b += P(ri, c.plazaLn) + P(tr, c.plaza) + P(tr, "#FFFFFF", `opacity="${dk ? .06 : .3}"`) + Sk(seg(L, top0 - .5, L + Wd, top0 - .5), c.goldSh, 1.2, `opacity=".6"`);
    b += P(rect(L, wl + 1.5, Wd, 4), wat, `opacity=".85"`) + Sk(seg(L - 12, wl + 1.5, L + Wd + 12, wl + 1.5), "#FFFFFF", 1.4, `opacity="${dk ? .35 : .7}"`);
    b += cheek(L - 12) + cheek(L + Wd); }
  // floating lanterns on the river, drawn before the boats (they go behind them) and kept clear of both boats and the lotuses
  // in open water between the lotuses, clear of both boats (the big one at 712, the small one at 540) and the steps; the same random draws as before, so nothing else moves
  const LANT = [190, 470, 872, 1052, 1250, 40, 1128];
  // a height on the river at x: t of the way from its far edge (top) to its near edge (bot)
  const edge = (pts, x) => { const q = pts.slice().sort((a, b) => a[0] - b[0]); for (let k = 1; k < q.length; k++) if (x <= q[k][0]) { const [x0, y0] = q[k - 1], [x1, y1] = q[k]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return q[q.length - 1][1]; };
  const riverY = (x, t) => edge(top, x) + (edge(bot, x) - edge(top, x)) * t;
  if (dk) { let fl = ""; for (let i = 0; i < 7; i++) { R(80, 1180); const x = LANT[i], y = riverY(x, .45 + (R(690, 736) - 690) / 46 * .3); fl += AN("s-bob", P(circ(x, y - 6, 22), `url(#${id}lamp)`) + P(`M${n1(x - 7)} ${n1(y)}h14l-2 -12h-10Z`, "#FFD86A") + P(rect(x - 8, y, 16, 3), c.goldDk), `--b:-4px;animation-duration:${n1(R(4, 6))}s;animation-delay:${n1(-R(0, 4))}s`); } b += fl; }
  // boats
  const boat = (x, y, s, sail) => `<g transform="translate(${x} ${y}) scale(${s})">${P("M-62 -6H62C52 12 30 18 0 18C-30 18 -52 12 -62 -6Z", c.goldDk)}${P("M-62 -6H62C58 0 54 4 48 6H-48C-54 4 -58 0 -62 -6Z", c.goldHi)}${P("M58 -6C66 -16 72 -26 70 -34C64 -26 58 -18 50 -6Z", c.gold)}${P("M-58 -6C-66 -16 -72 -26 -70 -34C-64 -26 -58 -18 -50 -6Z", c.gold)}${sail ? `${Sk("M0 -6V-92", c.goldDk, 3.4)}${P("M4 -88C34 -70 44 -40 40 -14H4Z", dk ? "#E8C46A" : "#FFF3CF")}${P("M-4 -80C-26 -62 -34 -38 -30 -14H-4Z", dk ? "#D9B05A" : "#FFE6A8")}${P(circ(22, -46, 9), c.gold)}${P("M3 -92L22 -86L3 -80Z", c.banner1)}` : `${P(rect(-24, -24, 48, 18), c.banner1)}${P(poly([[-30, -24], [0, -40], [30, -24]]), c.gold)}`}${P(circ(-30, -1, 3) + circ(-10, -1, 3) + circ(10, -1, 3) + circ(30, -1, 3), c.goldSh)}</g>`;
  // each boat upside down under it in the water, bobbing the other way
  b += `<g clip-path="url(#${id}rc)" opacity="${dk ? .22 : .25}">` + AN("s-bob", `<g transform="translate(0 ${2 * 710}) scale(1 -1)">${boat(712, 692, 1, true)}</g>`, "--b:5px;animation-duration:4.5s") + AN("s-bob", `<g transform="translate(0 ${2 * 734.8}) scale(1 -1)">${boat(540, 724, .6, false)}</g>`, "--b:4px;animation-duration:5.2s;animation-delay:-2s") + `</g>`;
  b += AN("s-bob", boat(712, 692, 1, true), "--b:-5px;animation-duration:4.5s") + AN("s-bob", boat(540, 724, .6, false), "--b:-4px;animation-duration:5.2s;animation-delay:-2s");
  b += AN("s-tw", P(sparkle(758, 640, 9), "#FFFFFF"), "animation-duration:3s;animation-delay:-1s");
  // a water lily: a round pad with its notch, veins and a lighter middle, and a gold flower opening on it in three rings of
  // petals (deep behind, bright in front) round a glowing heart
  const lotus = (x, y, s) => { const pad = [[0, 4]]; for (let i = 0; i <= 24; i++) { const t = .32 + i / 24 * (Math.PI * 2 - .5); pad.push([n1(26 * Math.cos(t)), n1(4 + 7 * Math.sin(t))]); }
    let vein = ""; for (let i = 0; i < 9; i++) { const t = .7 + i * .62; vein += `M0 4L${n1(22 * Math.cos(t))} ${n1(4 + 5.8 * Math.sin(t))}`; }
    const pet = (a, L, w, dy) => { const ca = Math.cos(a), sa = Math.sin(a), tip = [L * sa, dy - L * ca], l1 = [w * ca - L * .5 * -sa * 0 + L * .45 * sa, dy - L * .45 * ca + w * sa], r1 = [-w * ca + L * .45 * sa, dy - L * .45 * ca - w * sa];
      return `M0 ${dy}Q${n1(l1[0])} ${n1(l1[1])} ${n1(tip[0])} ${n1(tip[1])}Q${n1(r1[0])} ${n1(r1[1])} 0 ${dy}Z`; };
    const ring = (as, L, w, dy) => as.map(a => pet(a, L, w, dy)).join("");
    return `<g transform="translate(${x} ${y}) scale(${s})">${P(poly(pad), dk ? "#1E4A30" : "#4E9A5E")}${P(ell(-3, 3.4, 15, 3.6), dk ? "#2A5A3A" : "#6CB878", `opacity=".8"`)}${Sk(vein, dk ? "#2E6440" : "#8ACB90", .8, `opacity=".8"`)}`
      + P(ring([-1.35, -.7, 0, .7, 1.35], 20, 7, 0), c.goldSh) + P(ring([-1, -.34, .34, 1], 22, 7, 1), c.gold) + P(ring([-.5, 0, .5], 18, 6, 3), c.goldHi)
      + Sk(ring([-.5, 0, .5], 12, 2, 3), "#FFFFFF", .8, `opacity="${dk ? .25 : .5}"`) + P(ell(0, -.6, 4.4, 2.4), "#FFD24A") + P([-3.4, -2, -.7, .7, 2, 3.4].map((d, i) => circ(d, n1(-1.4 - (i % 2) * 1.2 - (1 - Math.abs(d) / 4) * .8), .7)).join(""), c.goldDk) + `</g>`; };
  b += [[120, 712, .9], [250, 730, .7], [430, 734, .8], [630, 716, .6], [930, 694, .7], [1190, 676, .6]].map(([x, y, s2], i) => AN("s-bob", lotus(x, y, s2), `--b:-3px;animation-duration:${n1(5 + i * .7)}s;animation-delay:${-i}s`)).join("");
  // ---------- the near bank ----------
  // the near bank: lit grass along its rim, a dark wet line where it meets the water, stones at the waterline, grass blades
  // and reeds leaning out over the river, and the ground darkening toward the front
  { const bank = smooth(bot, false) + `L1300 820L-20 820Z`;
    defs += `<clipPath id="${id}bk"><path d="${bank}"/></clipPath>` + lin(id + "bankg", [[0, c.bankHi], [.18, c.bank], [1, c.bankDk]]);
    let q = 11; const rr = (a, z) => a + (z - a) * ((q = q * 16807 % 2147483647) / 2147483647);
    const ey = x => { for (let k = 1; k < bot.length; k++) if (x <= bot[k][0]) { const [x0, y0] = bot[k - 1], [x1, y1] = bot[k]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); } return bot[bot.length - 1][1]; };
    b += P(bank, `url(#${id}bankg)`) + `<g clip-path="url(#${id}bk)">${Sk(smooth(bot, false), c.bankHi, 9)}${Sk(smooth(bot.map(([x, y]) => [x, y + 6]), false), c.bank, 3, `opacity=".6"`)}</g>`;
    let st = "", stH = "", bl = "", rd = "";
    for (let x = 0; x < 1290; x += rr(26, 48)) { const y = ey(x); if (x > 900 && x < 1020) continue;
      let sw = 0; if (rr(0, 1) < .45) { const w = rr(5, 10); sw = w; st += ell(x, y + 1, w, w * .5); stH += ell(x - w * .25, y - w * .1, w * .5, w * .2); }
      // grass grows beside a stone, never on it: a blade that would land on one is moved out to its edge
      for (let k = 0; k < 3; k++) { let bx = x + rr(-8, 8); if (sw && Math.abs(bx - x) < sw + 2) bx = x + (bx < x ? -1 : 1) * (sw + 2 + k); const h = rr(7, 14), lean = rr(-5, 5); bl += `M${n1(bx - 1.6)} ${n1(y + 3)}Q${n1(bx + lean * .3)} ${n1(y - h * .6)} ${n1(bx + lean)} ${n1(y - h)}Q${n1(bx + lean * .2 + .8)} ${n1(y - h * .5)} ${n1(bx + 1.6)} ${n1(y + 3)}Z`; } }
    [[70, 1], [380, -1], [600, 1], [836, -1]].forEach(([x, s2]) => { const y = ey(x); for (let k = 0; k < 6; k++) { const bx = x + k * 4 - 10, h = 26 + (k % 3) * 9; rd += `M${bx - 1.6} ${n1(y + 4)}Q${n1(bx + s2 * 3 - 1)} ${n1(y - h * .6)} ${n1(bx + s2 * (6 + k))} ${n1(y - h)}Q${n1(bx + s2 * 3 + 1)} ${n1(y - h * .55)} ${bx + 1.6} ${n1(y + 4)}Z`; } });
    b += Sk(smooth(bot, false), c.bankDk, 2.4, `opacity=".7"`) + P(st, c.stone) + P(stH, "#FFFFFF", `opacity="${dk ? .12 : .4}"`)
      + AN("s-swayb", P(rd, c.reed) + Sk(rd, c.jungleD, .6, `opacity=".5"`)
        // cattails: a stalk standing out of each clump, a brown head with a lit edge and a thin spike on top
        + Sk([[70, 1], [380, -1], [600, 1], [836, -1]].map(([x, s2]) => `M${x + s2 * 4} ${n1(ey(x) + 2)}Q${x + s2 * 8} ${n1(ey(x) - 22)} ${x + s2 * 13} ${n1(ey(x) - 46)}`).join(""), c.reed, 1.6)
        + [[70, 1], [380, -1], [600, 1], [836, -1]].map(([x, s2]) => `<g transform="rotate(${s2 * 12} ${x + s2 * 12} ${n1(ey(x) - 36)})">${P(ell(x + s2 * 12, n1(ey(x) - 36), 2.9, 8), c.wood)}${P(ell(x + s2 * 12 - 1, n1(ey(x) - 37), 1, 5.6), "#FFFFFF", `opacity="${dk ? .12 : .3}"`)}${Sk(seg(x + s2 * 12, n1(ey(x) - 44), x + s2 * 12, n1(ey(x) - 51)), c.wood, 1.2)}</g>`).join(""), "--a:3deg;animation-duration:4.6s")
      + P(bl, c.bankHi);
    // texture on the ground itself: soft light and shade patches, and tufts thinning out toward the front
    let pl = "", pd = "", tf = ""; for (let i = 0; i < 46; i++) { const x = rr(10, 1270), y = rr(ey(x) + 16, 800); if (x > 890 && x < 1030 && y > 650) continue;
      if (i % 3 === 0) pl += ell(x, y, rr(30, 70), rr(5, 9)); else if (i % 3 === 1) pd += ell(x, y, rr(26, 60), rr(4, 8));
      for (let k = 0; k < 3; k++) { const bx = x + k * 4 - 4, h = rr(5, 10) * (1 - (y - 680) / 260); tf += `M${n1(bx - 1.2)} ${n1(y)}Q${n1(bx)} ${n1(y - h * .6)} ${n1(bx + (k - 1) * 2)} ${n1(y - h)}Q${n1(bx + .4)} ${n1(y - h * .4)} ${n1(bx + 1.2)} ${n1(y)}Z`; } }
    b += `<g clip-path="url(#${id}bk)">${P(pl, c.bankHi, `opacity=".35"`)}${P(pd, c.bankDk, `opacity=".3"`)}${P(tf, c.bankHi, `opacity=".7"`)}</g>`; }
  // the founder stela: a bevelled gold tablet on a two-step stone plinth. The tablet's face is lit from the upper left, with a
  // recessed panel whose lettering is cut into it (a dark letter over a lit lower lip), an emerald set in a little gold sun at
  // the top, studs at the panel's corners, and grass and stones round its foot
  { const arch = (w, yb, yt, k) => `M${-w} ${yb}V${yt + k}Q${-w} ${yt - 4} 0 ${yt - 8}Q${w} ${yt - 4} ${w} ${yt + k}V${yb}Z`;
    defs += lin(id + "stf", [[0, c.goldHi], [.45, c.gold], [1, c.goldSh]], 1, 1) + lin(id + "stp", [[0, c.goldSh], [1, c.goldDk]]);
    const T = (x, y, size, wt, ls, txt) => [[.9, c.goldHi, dk ? .35 : .75], [0, c.goldDk, 1]].map(([dy, col, op]) => `<text x="${x}" y="${n1(y + dy)}" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="${wt}" font-size="${size}" letter-spacing="${ls}" fill="${col}" fill-opacity="${op}">${txt}</text>`).join("");
    let rays = ""; for (let i = 0; i < 12; i++) { const a2 = i / 12 * Math.PI * 2; rays += seg(n1(Math.cos(a2) * 11), n1(-101 + Math.sin(a2) * 11), n1(Math.cos(a2) * 14.5), n1(-101 + Math.sin(a2) * 14.5)); }
    // a cut emerald held in four gold claws: an octagonal stone, its flat table in the middle and a ring of facets round it, each catching
    // the light differently (bright up and to the left, deep down and to the right), with a sparkle on the table
    const oct = (r, cy) => [...Array(8)].map((_, k) => { const a = (k * 45 + 22.5) * Math.PI / 180; return [n1(Math.cos(a) * r), n1(cy + Math.sin(a) * r)]; });
    const G = oct(7, -101), T8 = oct(3.6, -101), shade = [.32, .42, .3, .12, -.18, -.3, -.12, .14];   // per facet, from the lower right round to the right
    const gem = P(poly(oct(7.8, -101)), c.goldDk)
      + P(poly(G), "#13865E")
      + G.map((g, k) => { const g2 = G[(k + 1) % 8], t = T8[k], t2 = T8[(k + 1) % 8], v = shade[k]; return P(poly([g, g2, t2, t]), v > 0 ? "#000000" : "#FFFFFF", `opacity="${Math.abs(v)}"`); }).join("")
      + P(poly(T8), c.emerald) + P(poly([T8[4], T8[5], T8[6], [0, -101]]), "#FFFFFF", `opacity=".35"`)
      + Sk(G.map((g, k) => `M${g[0]} ${g[1]}L${T8[k][0]} ${T8[k][1]}`).join("") + "M" + T8.map(t => t.join(" ")).join("L") + "Z", "#0B5A3E", .5, `opacity=".55"`)
      + P(poly([[-5.4, -104.2], [-3.2, -106.4], [-1.6, -104], [-3.6, -102.4]]), "#FFFFFF", `opacity=".8"`)
      + P(sparkle(-1.6, -103, 2), "#FFFFFF", `opacity=".95"`)
      + P([45, 135, 225, 315].map(d => { const a = d * Math.PI / 180, x = Math.cos(a) * 6.9, y = -101 + Math.sin(a) * 6.9; return circ(n1(x), n1(y), 1.5); }).join(""), c.goldHi) + Sk([45, 135, 225, 315].map(d => { const a = d * Math.PI / 180; return `M${n1(Math.cos(a) * 5.9)} ${n1(-101 + Math.sin(a) * 5.9)}L${n1(Math.cos(a) * 7.9)} ${n1(-101 + Math.sin(a) * 7.9)}`; }).join(""), c.goldDk, .8);
    b += `<g transform="translate(960 756)">`
      + P(ell(4, 9, 70, 7), "#000000", `opacity="${dk ? .4 : .22}"`)
      // the plinth: two steps, each a lit top and a shaded front, darker on the right
      + P(rect(-62, -6, 124, 14), `url(#${id}stp)`) + P(rect(-62, -9, 124, 4), c.gold) + P(rect(20, -6, 42, 14), "#000000", `opacity=".12"`)
      + P(rect(-52, -17, 104, 11), c.goldSh) + P(rect(-52, -20, 104, 4), c.goldHi) + P(rect(14, -17, 38, 11), "#000000", `opacity=".12"`)
      + Sk(seg(-62, -5, 62, -5) + seg(-52, -16, 52, -16), c.goldDk, 1, `opacity=".5"`)
      // the tablet: a dark rim, the bevel (lit left and top, shaded right) and the face
      + P(arch(47, -18, -110, 0), c.goldDk) + P(arch(43, -18, -108, 0), c.goldSh) + P(`M-43 -18V-108Q-43 -112 0 -116Q22 -114 34 -110L-36 -18Z`, c.goldHi, `opacity=".55"`)
      + P(arch(38, -18, -104, 0), `url(#${id}stf)`) + P(`M14 -18V-107Q34 -103 38 -98V-18Z`, "#000000", `opacity=".08"`)
      // the recessed panel: shadow along its top and left edges, light along its bottom and right
      + P(arch(30, -24, -86, 0), c.goldSh, `opacity=".28"`) + Sk(`M-30 -24V-86Q-30 -90 0 -94Q30 -90 30 -86`, c.goldDk, 1.6, `opacity=".6"`) + Sk(`M30 -86V-24H-30`, c.goldHi, 1.2, `opacity="${dk ? .4 : .8}"`)
      + P(circ(-26, -28, 1.6) + circ(26, -28, 1.6) + circ(-26, -82, 1.6) + circ(26, -82, 1.6), c.goldDk, `opacity=".7"`)
      // the emerald in a little gold sun
      + Sk(rays, c.goldDk, 1.8, `opacity=".75"`) + P(circ(0, -101, 10), c.goldDk) + P(circ(0, -101, 8.6), c.goldHi) + gem
      // the lettering, cut into the gold
      + T(0, -66, 9.5, 700, 2, KIND) + T(0, -40, 24, 800, 0, `Nº ${NO}`) + T(0, -30, 8, 700, 1.5, `OF ${OF}`)
      + P(rect(-20, -27, 40, 2.4), c.goldDk) + P(poly([[-24, -25.8], [-21, -28], [-18, -25.8], [-21, -23.6]]) + poly([[24, -25.8], [21, -28], [18, -25.8], [21, -23.6]]), c.goldDk)
      // grass and stones round its foot
      + P(ell(-60, 6, 9, 4.6) + ell(66, 7, 8, 4), c.stone) + P(ell(-62, 4.4, 4.6, 1.6) + ell(64, 5.6, 4, 1.4), "#FFFFFF", `opacity="${dk ? .12 : .4}"`)
      + P([[-70, 1], [-50, -1], [54, 1], [74, -1], [-40, 1], [44, -1]].map(([x, d]) => `M${x - 2} 8Q${x + d * 2} -2 ${x + d * 6} -10Q${x + d * 1.2} 0 ${x + 2} 8ZM${x + 2} 8Q${x + d * 4} 0 ${x + d * 9} -4Q${x + d * 3} 2 ${x + 5} 8Z`).join(""), c.bankHi)
      + `</g>`; }
  b += AN("s-tw", P(sparkle(990, 646, 9), "#FFFFFF"), "animation-duration:2.6s");
  // ---------- jungle framing ----------
  const leaf = (x, y, L, w, a, col, hi) => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12, ww = w * Math.sin(Math.PI * Math.pow(t, .75)); pts.push([t * L, -ww]); } for (let i = 11; i > 0; i--) { const t = i / 12, ww = w * Math.sin(Math.PI * Math.pow(t, .75)); pts.push([t * L, ww]); }
    const ca = Math.cos(a), sa = Math.sin(a), tr = pts.map(([u, v]) => [x + u * ca - v * sa, y + u * sa + v * ca]); let vein = ""; for (let i = 1; i < 6; i++) { const t = i / 6, u = t * L, ww = w * Math.sin(Math.PI * Math.pow(t, .75)) * .8; vein += seg(x + u * ca, y + u * sa, x + (u + ww * .5) * ca - ww * sa, y + (u + ww * .5) * sa + ww * ca) + seg(x + u * ca, y + u * sa, x + (u + ww * .5) * ca + ww * sa, y + (u + ww * .5) * sa - ww * ca); }
    // one half of the leaf catches the light (it folds along the midrib), and a darker edge rims it
    const half = poly(tr.slice(0, 13).concat([[x + L * ca, y + L * sa], [x, y]]));
    return P(poly(tr), col) + P(half, hi, `opacity="${dk ? .1 : .22}"`) + Sk(poly(tr), "#000000", 1.2, `opacity="${dk ? .25 : .12}"`) + Sk(seg(x, y, x + L * ca, y + L * sa), hi, 2.6, `opacity=".7"`) + Sk(vein, hi, 1.6, `opacity=".5"`); };
  b += AN("s-swayb", leaf(-20, 820, 230, 50, -1.1, c.leaf, c.leafHi) + leaf(-10, 830, 260, 56, -.62, c.leaf2, c.leafHi) + leaf(30, 830, 190, 42, -.22, c.leaf, c.leafHi), "--a:2deg;animation-duration:5s");
  b += AN("s-swayb", leaf(1300, 830, 240, 52, -2.1, c.leaf2, c.leafHi) + leaf(1290, 830, 260, 54, -2.55, c.leaf, c.leafHi) + leaf(1270, 840, 180, 38, -2.95, c.leaf2, c.leafHi), "--a:2deg;animation-duration:6s;animation-delay:-2s");
  // leaves and flowers sit on the stem where it actually is: it bows out (up to 6) toward its middle, so each one follows that curve,
  // a leaf touching the stem on one side and a little cluster of flowers on the other, overlapping it so none floats free
  const vine = (x, len, d) => { let lv = "", fl = ""; const sx = y => { const t = (y + 10) / (len + 10); return x + 24 * t * (1 - t); };
    for (let y = 20, i = 0; y < len; y += 26, i++) { const side = i % 2 ? -1 : 1; lv += ell(sx(y) + side * 7.5, y, 8, 4.4); if (i % 3 === 1) { const fy = y + 5; fl += circ(sx(fy) - side * 4, fy, 4) + circ(sx(fy - 3) - side * 7.5, fy - 3, 3); } }
    return AN("s-sway", Sk(`M${x} -10Q${x + 12} ${len / 2} ${x} ${len}`, c.jungleD, 3) + P(lv, c.jungle) + P(fl, c.flower) + P(circ(x, len + 4, 5), c.flower2), `--a:2deg;animation-delay:${d}s;animation-duration:4.4s`); };
  b += vine(40, 210, 0) + vine(84, 150, -1.4) + vine(1196, 180, -2) + vine(1240, 250, -.6);
  const bfly = (x, y, d) => AN("s-bob", `<g transform="translate(${x} ${y})">${AN("s-flap", P("M0 0C-6 -12 -16 -14 -18 -6C-18 0 -8 2 0 0Z M0 0C6 -12 16 -14 18 -6C18 0 8 2 0 0Z", c.goldHi) + P("M0 0C-4 6 -12 10 -14 6C-14 2 -6 0 0 0Z M0 0C4 6 12 10 14 6C14 2 6 0 0 0Z", c.gold), "animation-duration:.35s")}${Sk(seg(0, -4, 0, 4), c.goldDk, 1.6)}</g>`, `--b:-18px;animation-duration:${n1(3 + d)}s;animation-delay:${-d}s`);
  b += bfly(180, 560, 0) + bfly(1010, 560, 1.2) + bfly(470, 470, 2.1);
  // a macaw in flight, facing right: long two-tone tail, a body that tapers to it, a round head with the white face patch and a
  // hooked beak, and two wings hinged at the shoulder (the flap turns each about its root, so a wing never leaves the body);
  // the far wing is darker and a beat behind the near one
  const macaw = (col, wing, tip) => {
    const W = "M3 -2C3.5 -9 8 -15.5 15 -19.5C14.6 -13 12.6 -6.5 9.4 -2Z", Wtip = "M11 -12.6C12.4 -15.6 13.6 -17.6 15 -19.5C14.8 -16.4 14.2 -13.4 13.2 -10.8Z";
    const flap = (d, fill, tp, st) => AN("s-flap", P(d, fill) + P(Wtip, tp), "transform-origin:22% 100%;" + st);
    return flap(W, col, tip, "opacity:.55;animation-delay:-.22s")
      + P("M-1 -1C-9 0 -19 2.4 -31 7.6C-21 1.2 -11 -2 -1 -2.4Z", col) + P("M-1 .6C-9 2.6 -17 5.8 -26 11C-18 4.2 -10 1.2 -1 -.6Z", wing)
      + P("M-3 -.6C1 -5 10 -6 15 -3.4C18 -1.6 18 1.8 15 3C10 5 1 4 -3 .8Z", col) + P("M1 1.6C5 3.4 11 3.6 15 2.4C11 4.6 4 4.2 1 1.6Z", "#000", `opacity=".14"`)
      + P(circ(15, -1.2, 3.6), col)
      // the beak, under the face patch and eye: the lower jaw rooted in the face and tucked under the hooked upper beak, which overlaps it
      + P("M17 -.4C18.4 -.6 19.8 0 20.7 1.2C20.2 2.2 19.2 2.8 18 2.7C17.2 2.6 16.8 1.6 17 -.4Z", "#4A3C48")
      + P("M17.2 -3.2C21.4 -3.6 23 -.4 21.2 2.4C20.8 .8 20 -.2 17.4 .2Z", "#2B2233") + P("M17.8 -2.6C19.4 -2.9 20.6 -2.5 21.4 -1.6", "none", `stroke="#FFFFFF" stroke-opacity=".25" stroke-width=".5" stroke-linecap="round"`)
      + P(ell(16.6, -1.3, 2, 1.7), "#FFF4EC") + P(circ(17, -1.4, .75), "#2B2233")
      + flap(W, wing, tip, ""); };
  b += [[150, 0, 1.8, c.bird1, "#FFC83D", "#3A78C8"], [110, -12, 1.4, c.bird2, "#FFE27A", "#2FA67A"], [200, -24, 1.6, c.bird1, "#3A78C8", "#FFC83D"]].map(([y, d, s, col, wg, tp], i) => AN("s-fly", `<g transform="translate(0 ${y}) scale(${s})">${macaw(col, wg, tp)}</g>`, `animation-delay:${d}s;animation-duration:${30 + i * 6}s`)).join("");
  let dust = ""; for (let i = 0; i < 48; i++) { const x = R(120, 1200), y = R(420, 660); dust += AN("s-rise", P(circ(x, y, R(1.2, 3)), c.dust), `animation-delay:${n1(-R(0, 9))}s;animation-duration:${n1(R(7, 11))}s;--h:${n1(-R(140, 300))}px`); }
  b += dust;
  if (dk) { let ff = ""; for (let i = 0; i < 22; i++) ff += AN("s-glow", P(circ(R(40, 1240), R(560, 790), 2.6), "#FFE27A"), `animation-delay:${n1(-R(0, 3))}s`); b += ff; }
  // a soft vignette that settles the eye on the middle
  defs += rad(id + "vig", [[.55, "#000000", 0], [1, dk ? "#000000" : "#6A3A06", dk ? .38 : .16]], ` cx=".5" cy=".46" r=".75"`);
  b += `<rect width="${W}" height="${H}" fill="url(#${id}vig)" pointer-events="none"/>`;
  return svg(b, defs, "City of Gold: a golden pyramid, a waterfall from a golden mask, and a city of gold in the jungle");
};
