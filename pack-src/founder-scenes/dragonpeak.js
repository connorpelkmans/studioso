/* Dragon's Peak: a mountain temple above a sea of clouds, with a jade dragon asleep, coiled round the peak.
   Dawn by day; by night, lanterns float up past the moon. */
const K = require("./kit.js");
const {W, H, poly, rect, circ, ell, seg, seed, R, ridge, below, smooth, P, Sk, lin, rad, AN, sparkle, svg, n1, PT, yAt} = K;
const C = {
  L: {sky: [["0", "#A9C4EE"], [".5", "#F6C9D4"], ["1", "#FFE2C4"]], sun: "#FFF3DE", sunGlow: "#FFD6B0", far: "#C9B8DA", far2: "#B3A3CC", rock: "#8C8FB4", rockHi: "#A9ACCD", rockSh: "#6E7198", rockDk: "#5A5C82",
    cloud: "#FFFFFF", cloudSh: "#F4DDE6", cloudSh2: "#E9D2E4", cloudDk: "#DCC2DA", pine: "#3E7A68", pineHi: "#58977E", pineDk: "#2C5E50", bark: "#4E343C", trunk: "#6A4A52", roof: "#3F8C78", roofHi: "#5BB094", roofEdge: "#E0B24A", pillar: "#D8473F", wall: "#FFF1DE", wallSh: "#EAD7C4",
    jade: "#5DBF96", jadeHi: "#9BE3BE", jadeSh: "#3E9C78", jadeDk: "#2E7E60", belly: "#FFEBC2", bellySh: "#EFD39C", fin: "#E8604E", horn: "#F2C14E", lantern: "#E8604E", glowA: "#FFD08A", crane: "#FFFFFF", craneSh: "#E6D6E6", craneInk: "#2E2A3E", craneBeak: "#C8B48A", star: "rgba(0,0,0,0)", fall: "#EAF4FF"},
  D: {sky: [["0", "#0D1238"], [".55", "#2B2A66"], ["1", "#5B4A84"]], sun: "#FFF4D8", sunGlow: "#B9A6FF", far: "#2E2C5C", far2: "#25244E", rock: "#3B3E6C", rockHi: "#4C5082", rockSh: "#2C2E56", rockDk: "#222446",
    cloud: "#7C7AB8", cloudSh: "#605E9C", cloudSh2: "#4E4C88", cloudDk: "#423F78", pine: "#1C3A40", pineHi: "#26504E", pineDk: "#122A2E", bark: "#1C1626", trunk: "#2A2236", roof: "#1F4E4A", roofHi: "#2C6A60", roofEdge: "#C89A3A", pillar: "#9E3434", wall: "#FFD88A", wallSh: "#E0B060",
    jade: "#3E9C80", jadeHi: "#6CC8A4", jadeSh: "#2B7A62", jadeDk: "#1E5A48", belly: "#E8D6A8", bellySh: "#C8B07E", fin: "#C84A3E", horn: "#E8B444", lantern: "#FF8A4A", glowA: "#FFB860", crane: "#DDE0FF", craneSh: "#A9A8DA", craneInk: "#1C1A38", craneBeak: "#A8987A", star: "#FFF6E0", fall: "#B8C4F0"}};

module.exports = (dk, o = {}) => { const c = C[dk ? "D" : "L"], id = "dp" + (dk ? "d" : "l"); seed(7);
  const NO = o.no || "03", OF = o.of || 10, KIND = o.kind || "FOUNDER";
  let defs = lin(id + "sky", c.sky) + rad(id + "sun", [[0, c.sunGlow, .9], [.5, c.sunGlow, .3], [1, c.sunGlow, 0]]) + rad(id + "lg", [[0, c.glowA, .85], [1, c.glowA, 0]])
    + lin(id + "jade", [[0, c.jade], [1, c.jadeSh]]);
  let b = `<rect width="${W}" height="${H}" fill="url(#${id}sky)"/>`;
  if (dk) { let st = ""; for (let i = 0; i < 130; i++) st += circ(R(0, W), R(0, 420), R(.5, 1.5)); b += P(st, c.star, `opacity=".85"`); b += [[150, 70], [420, 40], [1040, 120], [1180, 50], [860, 30]].map(([x, y], i) => AN("s-tw", P(sparkle(x, y, 7), c.star), `animation-delay:${-i * .8}s`)).join(""); }
  // the sun (moon by night), low behind the far range on the right
  const sx = 1010, sy = 250; b += `<circle cx="${sx}" cy="${sy}" r="240" fill="url(#${id}sun)"/>` + P(circ(sx, sy, 104), c.sun, `opacity="${dk ? .08 : .14}"`) + P(circ(sx, sy, 82), c.sun, `opacity="${dk ? .14 : .26}"`) + P(circ(sx, sy, 64), c.sun) + P(circ(sx - 8, sy - 8, 52), "#FFFFFF", `opacity="${dk ? .25 : .45}"`);
  if (dk) b += P(circ(sx - 18, sy - 10, 12) + circ(sx + 20, sy + 16, 8) + circ(sx + 6, sy - 26, 6), "#E8DFC4", `opacity=".6"`);
  // wisps across the sun
  b += AN("s-drift", P(ell(0, 230, 120, 7) + ell(60, 246, 80, 5), c.cloud, `opacity=".7"`), "animation-duration:120s;animation-delay:-50s");
  // far ranges: sharp peaks in haze
  const r1 = ridge(440, [[70, 70, .3], [40, 31, 1.1], [16, 13, 2]], 6, true), r2 = ridge(500, [[80, 90, 2.4], [30, 37, .7], [12, 11, .1]], 6, true);
  const R1 = r1.map(([x, y]) => [x, y - 60]), R2 = r2.map(([x, y]) => [x, y - 40]);
  // tiny far pagodas on the distant peaks, in the haze
  const farPag = (x, y, s, col) => { let d = ""; for (let k = 0; k < 3; k++) { const w = (26 - k * 6) * s, yy = y - k * 12 * s; d += rect(x - w * .36, yy - 9 * s, w * .72, 9 * s) + `M${PT(x - w * .62, yy - 8 * s)}Q${PT(x, yy - 12 * s)} ${PT(x + w * .62, yy - 8 * s)}L${PT(x + w * .3, yy - 14 * s)}H${PT(x - w * .3, yy - 14 * s).split(" ")[0]}Z`; }
    return P(d + rect(x - .8 * s, y - 50 * s, 1.6 * s, 14 * s), col); };
  b += P(below(R1), c.far, `opacity=".75"`) + farPag(330, yAt(R1, 330) + 4, 1, c.far2) + farPag(905, yAt(R1, 905) + 4, .8, c.far2) + P(below(R2), c.far2) + farPag(1240, yAt(R2, 1240) + 4, 1.1, c.far);
  // red-crowned cranes flying far off: neck out, legs trailing, black bustle and wing edges, a red crown. Each wing beats from
  // the shoulder: it sits in a group whose box is centred on the shoulder (an empty square round it), so .s-wing's
  // transform-origin (50% 50%) is the joint and the wing stays attached as it sweeps down past the body.
  const hinge = (x, y, inner) => `<rect x="${x - 30}" y="${y - 30}" width="60" height="60" fill="none"/>${inner}`;
  // the wing raised: white coverts, four primaries spread like fingers at the tip, black secondaries scalloped along the trailing edge
  const wing = (fill, edge) => P("M5.4 -19.4Q3.6 -17.6 5 -16.2Q3.6 -14.2 5.4 -12.8Q4.2 -10.6 6 -9.4Q5 -7.2 6.6 -6.2Q5.8 -4.2 7.6 -3.4L11 -3.1C9.6 -8.2 9 -14 8.8 -19.8Z", edge)
    + P("M19 -3C20.2 -9 18.6 -16 14 -21.6C12.8 -23.2 11 -24.8 9.4 -26.2C9.6 -24.8 9.4 -24 8.8 -23.4L7.6 -25.2C7.6 -24 7.4 -23.2 7 -22.6L5.8 -23.8C5.8 -22.6 5.8 -21.8 5.6 -21.2L4.6 -21.8C5.6 -19.6 7.2 -15.4 8.4 -11.4C9.4 -8 10.2 -5.4 11 -3.1C13.6 -2.8 16.4 -2.7 19 -3Z", fill)
    + Sk("M17.8 -4.4C18.6 -9.4 17.4 -14.8 14 -19.6M15.4 -4.2C15.8 -8.6 14.8 -12.8 12.4 -16.4", c.craneSh, .6, `opacity=".9"`);
  const crane = (s, d) => { const beat = `animation-delay:${d}s`;
    return `<g transform="scale(${s})">`
      // the far wing, a shade darker and a beat behind
      + AN("s-wing", hinge(15.44, -2.79, `<g transform="translate(3.4 -.4) scale(.86 .92)">${wing(c.craneSh, c.craneInk)}</g>`), `animation-delay:${d + .12}s`)
      // legs trailing behind, then the tail with the black bustle over it
      + Sk("M3 1L-13 2.4M3.6 .2L-12.4 .9", c.craneInk, 1) + Sk("M-13 2.4L-15 2.2M-12.4 .9L-14.4 .5", c.craneInk, .7)
      + P("M5 -1.6C1.6 -2 -2.4 -1.4 -5 -.2C-2.6 1.2 1.6 1.8 5 1.4Z", c.crane) + P("M7.6 -2.4C3.6 -3.6 -1.6 -3.2 -4.6 -1.2C-1.6 -.8 2.8 -.4 7.6 0Z", c.craneInk)
      // the body, with a soft shade along the belly
      + P("M2.2 -.4C4.2 -3.8 11.6 -4.8 18.4 -3.4C21.6 -2.7 23.8 -1.8 25.2 -.8C23.2 1.8 18 3.4 12.4 3.4C7.2 3.4 3.2 2.2 2.2 -.4Z", c.crane)
      + P("M4.4 1.4C9.4 3 17.4 3 23.8 .4C19 2.8 10.4 3.2 4.4 1.4Z", c.craneSh)
      // the long black neck, a white nape, the head with its red crown and a long pale beak
      + P("M21.6 -2.6C26 -3.4 31 -4.2 35.2 -4.6L35.8 -2.8C31.4 -2.4 26.6 -1.2 23.4 .2Z", c.craneInk) + Sk("M25.6 -3.2C28.6 -3.8 31 -4.1 33 -4.3", c.crane, .7)
      + P(circ(36.4, -3.7, 1.75), c.craneInk) + P("M35.4 -5C36.2 -5.8 37.6 -5.6 38 -4.6C37 -4.6 36.2 -4.5 35.4 -5Z", "#D8473F") + P(circ(36.4, -5.1, .75), "#D8473F")
      + P("M37.8 -4.3L43.6 -3.4L37.9 -2.7Z", c.craneBeak)
      // the near wing, over the body
      + AN("s-wing", hinge(14, -2.6, wing(c.crane, c.craneInk)), beat)
      + `</g>`; };
  b += [[170, 0, 1.3], [200, -6, 1], [146, -9, 1.1]].map(([y, d, s], i) => AN("s-fly", `<g transform="translate(0 ${y})">${crane(s, -i * .37)}</g>`, `animation-delay:${d - i * 1.5}s;animation-duration:${44 + i * 3}s`)).join("");
  // the cloud sea, back rows
  // cumulus clouds: a crown of round puffs over a row of broad low ones, so the underside is softly lumpy, never a flat plate.
  // Shaded as one shape: the cloud's own outline is filled in its underside tone, then the same outline, lifted, is laid
  // over it in a mid tone and lifted again in the lit tone, both clipped to the cloud. That leaves two smooth bands of shade
  // following the bumps along the bottom, with no seams between the puffs.
  const puffs = (x, y, w, h) => { const o = [], k = Math.max(4, Math.round(w / h * 2));
    for (let i = 0; i < k; i++) { const t = i / (k - 1), r = h * (.3 + .36 * Math.sin(t * Math.PI)) * R(.88, 1.1); o.push([x + (t - .5) * w * .74 + R(-4, 4), y - r * .48 - h * .08, r]); }
    const m = Math.max(3, Math.round(k * .7)); for (let j = 0; j < m; j++) { const t = j / (m - 1), r = h * R(.26, .32) * (1 - Math.abs(t - .5) * .45); o.push([x + (t - .5) * w * .8, y + h * .02 - r * .2, r]); }
    return o; };
  let cloudN = 0;
  const cloudArt = (list, h, tones) => { const [dkC, md, lt] = tones, d = list.map(([cx, cy, r]) => circ(cx, cy, r)).join(""), cid = id + "cl" + cloudN++;
    defs += `<clipPath id="${cid}"><path d="${d}"/></clipPath>`;
    return P(d, dkC) + `<g clip-path="url(#${cid})">${P(d, md, `transform="translate(0 ${n1(-h * .1)})"`)}${P(d, lt, `transform="translate(0 ${n1(-h * .2)})"`)}</g>`; };
  const T = {front: [c.cloudSh2, c.cloudSh, c.cloud], back: [c.cloudDk, c.cloudSh2, c.cloudSh], far: [c.cloudDk, c.cloudDk, c.cloudSh2]};
  const cloudRow = (y, h, tones, n, dur, del) => { let list = []; for (let i = 0; i < n; i++) list = list.concat(puffs(-100 + i * (1500 / (n - 1)) + R(-30, 30), y, R(220, 320), h)); return `<g class="sa s-cloudx" style="animation-duration:${dur}s;animation-delay:${del}s">${cloudArt(list, h, tones)}</g>`; };
  b += cloudRow(560, 90, T.far, 9, 16, 0);
  // side pinnacles with pines (left and right)
  const pin = (x, top, w, flip) => { const pts = [[x - w * .5, 820], [x - w * .42, top + 140], [x - w * .3, top + 40], [x - w * .12, top + 6], [x + w * .1, top], [x + w * .3, top + 30], [x + w * .4, top + 120], [x + w * .5, 820]];
    let o = P(smooth(pts, true), c.rock) + P(smooth([[x + w * .02, top + 2], [x + w * .3, top + 30], [x + w * .4, top + 120], [x + w * .5, 820], [x + w * .12, 820], [x + w * .1, top + 140]], true), c.rockSh);
    let cr = ""; for (let i = 0; i < 6; i++) { const yy = top + 60 + i * 60; cr += `M${PT(x - w * .3 + R(0, 20), yy)}q${n1(w * .18)} ${n1(R(-6, 6))} ${n1(w * .34)} ${n1(R(4, 14))}`; } o += Sk(cr, c.rockDk, 3, `opacity=".5"`) + Sk(cr, c.rockHi, 1.6, `transform="translate(0 3)" opacity=".5"`);
    o += P(smooth([[x - w * .38, top + 140], [x - w * .3, top + 40], [x - w * .12, top + 6], [x - w * .2, top + 70]], true), c.rockHi, `opacity=".8"`); return o; };
  // pine foliage pads, the way they grow on mountain pines: a flat-bottomed cloud of needles with a scalloped crown. Shaded as
  // one shape (like the clouds): dark needles underneath, the mid green lifted over it, and lit tufts along the top.
  let padN = 0;
  const pad = (x, y, rx, ry) => { const o = [], n = Math.max(4, Math.round(rx / ry * 1.5) + 2);
    for (let i = 0; i < n; i++) { const t = -1 + 2 * i / (n - 1), r = ry * (.62 + .34 * (1 - t * t)); o.push([x + t * rx * .8, y - (1 - t * t) * ry * .32 - ry * .1, r]); }
    const d = o.map(([cx, cy, r]) => circ(cx, cy, r)).join("") + ell(x, y + ry * .18, rx * .96, ry * .5), cid = id + "pd" + padN++;
    defs += `<clipPath id="${cid}"><path d="${d}"/></clipPath>`;
    let tuft = ""; o.forEach(([cx, cy, r]) => { tuft += circ(cx - r * .12, cy - r * .32, r * .58); });
    let ndl = ""; for (let i = 0; i < n * 2; i++) { const t = -.9 + 1.8 * i / (n * 2 - 1), nx = x + t * rx * .9, ny = y + ry * .5 * Math.sqrt(1 - t * t * .8); ndl += `M${PT(nx, ny - ry * .32)}l${n1(-ry * .12)} ${n1(ry * .3)}M${PT(nx + ry * .14, ny - ry * .3)}l${n1(ry * .1)} ${n1(ry * .28)}`; }
    return P(d, c.pineDk) + `<g clip-path="url(#${cid})">${P(d, c.pine, `transform="translate(0 ${n1(-ry * .28)})"`)}${P(tuft, c.pineHi, `opacity=".8"`)}</g>` + Sk(ndl, c.pineDk, Math.max(.8, ry * .1), `opacity=".7"`); };
  // a trunk: dark bark with a lighter lit side
  const trunk = (d, w) => Sk(d, c.bark, w) + Sk(d, c.trunk, w * .55, `transform="translate(${n1(-w * .18)} 0)"`);
  const pine = (x, y, s, flip) => `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})">${trunk("M0 0C2 -14 -2 -26 6 -40C12 -50 22 -54 34 -56", 5.4)}${trunk("M4 -24C-8 -28 -18 -26 -26 -32", 3.4)}${trunk("M10 -44C14 -52 12 -60 16 -66", 2.6)}
    ${pad(14, -46, 18, 6.5)}${pad(-26, -36, 22, 7.5)}${pad(36, -60, 30, 9.5)}${pad(50, -71, 20, 7.5)}</g>`;
  b += pin(150, 300, 220) + pin(1150, 360, 200);
  const WF = K.waterfall({id: id + "wf", x: 1112, top: 450, bot: 650, w0: 56, w1: 74, strands: [[-.62, .3], [.36, .5]], n: 9, back: dk ? "#6E7CB8" : "#B9D3EE", mid: dk ? "#94A4DC" : "#E2EEFF", front: dk ? "#C8D2FF" : "#FFFFFF", foam: c.cloud, mist: c.cloud, speed: .8}); defs += WF.defs;
  b += AN("s-sway", pine(170, 304, 1.3, false), "--a:1.5deg;animation-duration:5s") + AN("s-sway", pine(1130, 364, 1.2, true), "--a:1.5deg;animation-duration:5.6s");
  // a hermit's shrine on the left pinnacle's summit, in front of its pine; its windows and lantern lit at night
  let sb = ""; { const x = 141, y = 304, sh = dk ? "#00000033" : "#5A5C8233", wood = dk ? "#7A2A2A" : "#A8352E", lit = dk ? "#FFE6A0" : "#F6E2C0";
    // a stone terrace set into the summit (its foot sunk into the rock so nothing hangs over the edge), with steps up the front
    sb += P(`M${x - 22} ${y}L${x + 23} ${y}L${x + 21} ${y + 12}Q${x} ${y + 15} ${x - 19} ${y + 12}Z`, c.rockDk) + P(rect(x - 23, y - 2, 47, 3.4), c.rockHi)
      + Sk(`M${x - 19} ${y + 6}H${x - 6}M${x + 6} ${y + 6}H${x + 20}M${x - 14} ${y + 1.6}V${y + 6}M${x + 14} ${y + 1.6}V${y + 6}M${x - 2} ${y + 6}V${y + 11}`, c.rockSh, 1, `opacity=".8"`)
      + P(rect(x - 6, y + 1.4, 12, 3) + rect(x - 7.5, y + 4.4, 15, 3) + rect(x - 9, y + 7.4, 18, 3), c.rockHi) + Sk(`M${x - 6} ${y + 4.4}H${x + 6}M${x - 7.5} ${y + 7.4}H${x + 7.5}`, c.rockSh, .7);
    // the hall: white walls, red posts and beam, lattice windows either side of an open door
    sb += P(rect(x - 15, y - 21, 30, 19), c.wall) + P(rect(x - 15, y - 6, 30, 4), c.wallSh)
      + P(rect(x - 16, y - 22, 3.2, 20) + rect(x + 12.8, y - 22, 3.2, 20) + rect(x - 5.6, y - 22, 2.2, 20) + rect(x + 3.4, y - 22, 2.2, 20) + rect(x - 16, y - 23, 32, 2.6), c.pillar)
      + P(rect(x - 3.4, y - 17, 6.8, 15) , dk ? lit : "#5A2A28") + (dk ? "" : P(rect(x - 3.4, y - 17, 6.8, 3), "#7A3A34"))
      + P(rect(x - 11.6, y - 17, 5.4, 7) + rect(x + 6.2, y - 17, 5.4, 7), dk ? lit : "#E9D3B4")
      + Sk(`M${x - 8.9} ${y - 17}V${y - 10}M${x - 11.6} ${y - 13.5}H${x - 6.2}M${x + 8.9} ${y - 17}V${y - 10}M${x + 6.2} ${y - 13.5}H${x + 11.6}`, wood, .8)
      + P(rect(x - 15, y - 21, 30, 2), sh);
    // the roof: deep eaves sweeping up at the corners, a gold edge, ridge and finial, and a lantern hanging from the eave
    sb += P(`M${x - 27} ${y - 29}Q${x - 22} ${y - 23} ${x - 14} ${y - 23.5}H${x + 14}Q${x + 22} ${y - 23} ${x + 27} ${y - 29}Q${x + 20} ${y - 27} ${x + 14} ${y - 31}L${x + 8} ${y - 40}H${x - 8}L${x - 14} ${y - 31}Q${x - 20} ${y - 27} ${x - 27} ${y - 29}Z`, c.roof)
      + P(`M${x - 8} ${y - 40}H${x + 8}L${x + 11} ${y - 35}Q${x} ${y - 33.6} ${x - 11} ${y - 35}Z`, c.roofHi)
      + Sk(`M${x - 27} ${y - 29}Q${x - 22} ${y - 23} ${x - 14} ${y - 23.5}H${x + 14}Q${x + 22} ${y - 23} ${x + 27} ${y - 29}`, c.roofEdge, 1.8)
      + Sk(`M${x - 9.5} ${y - 40.6}H${x + 9.5}`, c.roofEdge, 1.8) + Sk(`M${x - 9.5} ${y - 40.6}l-2 -2.4M${x + 9.5} ${y - 40.6}l2 -2.4`, c.roofEdge, 1.4)
      + P(rect(x - .9, y - 47, 1.8, 6) + circ(x, y - 48.4, 2.2), c.roofEdge)
      + Sk(`M${x - 20} ${y - 25.6}V${y - 22}`, c.roofEdge, .7) + P(`M${x - 22.4} ${y - 22}H${x - 17.6}L${x - 17} ${y - 15.6}H${x - 23}Z`, c.lantern) + P(rect(x - 21, y - 21, 2, 4.6), dk ? lit : "#FFD6A0", `opacity=".7"`);
    if (dk) sb += AN("s-glow", P(circ(x, y - 12, 26), `url(#${id}lg)`), "--lo:.4") + AN("s-glow", P(circ(x - 20, y - 19, 9), `url(#${id}lg)`), "--lo:.5"); }
  b += sb;
  // a waterfall spilling from a cleft in the right pinnacle down into the clouds
  b += P(poly([[1066, 450], [1074, 440], [1150, 438], [1166, 446], [1160, 458], [1150, 470], [1136, 462], [1120, 474], [1100, 464], [1084, 472], [1070, 462]]), c.rockSh) + P(poly([[1070, 448], [1076, 441], [1150, 439], [1162, 446], [1150, 444], [1080, 446]]), c.rockHi) + P(ell(1112, 444, 30, 3.4), dk ? "#94A4DC" : "#E2EEFF") + AN("s-shim", Sk(seg(1096, 444, 1114, 444), "#FFFFFF", 1.4), "--sx:8px");
  b += WF.body;
  // cloud row in front of the pinnacles
  b += cloudRow(680, 100, T.back, 8, 20, -6);
  // ---- the central peak, a broad crag with a flat top and a ledge on the right where the dragon rests its head ----
  const cx = 640, topY = 318;
  const hw = y => 150 + (y - topY) * .3;   // half-width of the peak at height y
  // the dragon's spine, tail to neck, with depth (z > 0 in front of the peak)
  const ctrl = [[380, 664, 1], [418, 624, 1], [500, 596, 1], [630, 574, 1], [760, 548, 1], [846, 512, 1], [884, 474, 0], [846, 444, -1], [700, 428, -1], [560, 424, -1], [452, 414, -1], [404, 388, 0], [432, 360, 1], [530, 350, 1], [640, 344, 1], [742, 336, 1], [800, 318, 1]];
  const sp = []; { const n = ctrl.length, g = i => ctrl[Math.max(0, Math.min(n - 1, i))];
    for (let i = 0; i < n - 1; i++) { const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2); for (let k = 0; k < 14; k++) { const t = k / 14, t2 = t * t, t3 = t2 * t;
      const f = j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3); sp.push({x: f(0), y: f(1), z: p1[2] + (p2[2] - p1[2]) * t}); } }
    sp.push({x: ctrl[n - 1][0], y: ctrl[n - 1][1], z: 1}); }
  const N = sp.length - 1; sp.forEach((p, i) => { const u = i / N; p.w = u < .4 ? 6 + 40 * Math.pow(u / .4, .7) : 46 - 10 * Math.pow((u - .4) / .6, 1.5); });
  const tan = i => { const a = sp[Math.max(0, i - 1)], q = sp[Math.min(N, i + 1)], dx = q.x - a.x, dy = q.y - a.y, l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; };
  const runs = front => { const out = []; let cur = []; sp.forEach((p, i) => { if ((p.z > 0) === front) cur.push(i); else if (cur.length) { out.push(cur); cur = []; } }); if (cur.length) out.push(cur); return out; };
  // one run of body, shaded like a tube: underside, body, highlight, belly plates, two rows of scales and swept-back spines
  const bodyRun = (idx, front) => { const ix = idx.slice(); for (let k = 0; k < 2; k++) { if (ix[0] > 0) ix.unshift(ix[0] - 1); if (ix[ix.length - 1] < N) ix.push(ix[ix.length - 1] + 1); }
    const mid = ix[Math.floor(ix.length / 2)], [mtx, mty] = tan(mid), sg = mtx > 0 ? 1 : -1;   // "down" is the travel direction's right-hand side when travelling right
    const dn = i => { const [tx, ty] = tan(i); return [-ty * sg, tx * sg]; };
    const band = (a, b2) => { const A = [], B = []; ix.forEach(i => { const p = sp[i], [dx, dy] = dn(i); A.push([p.x + dx * p.w * a, p.y + dy * p.w * a]); B.push([p.x + dx * p.w * b2, p.y + dy * p.w * b2]); });
      return smooth(A, false) + "L" + smooth(B.slice().reverse(), false).slice(1) + "Z"; };
    let spines = "", sc = "", plates = "";
    ix.forEach((i, k) => { const p = sp[i], [dx, dy] = dn(i), [tx, ty] = tan(i), dir = sg;
      // a dorsal fin: its foot sunk into the top of the body, a convex leading edge and a hollow trailing edge sweeping back
      // toward the tail (the old fin's two edges crossed, pinching it into a triangle with a loose hook floating above it,
      // and on the coils behind the peak it swept toward the head)
      if (i % 5 === 0 && i > 10 && i < N - 6) { const w = p.w, bx = p.x - dx * w * .4, by = p.y - dy * w * .4, h = w * .56,
          at = (f, u) => PT(bx + tx * w * f - dx * h * u, by + ty * w * f - dy * h * u);
        spines += `M${at(.2, 0)}Q${at(.1, .8)} ${at(-.38, 1)}Q${at(-.2, .38)} ${at(-.24, 0)}Z`; }
      if (front && i % 3 === 0) { const qx = p.x + dx * p.w * .32, qy = p.y + dy * p.w * .32; plates += seg(qx - dx * p.w * .16, qy - dy * p.w * .16, qx + dx * p.w * .16, qy + dy * p.w * .16); }
      if (i % 3 === 1 && p.w > 14) [-.22, .0].forEach((o, r) => { const qx = p.x + dx * p.w * o + tx * (r ? 4 : 0), qy = p.y + dy * p.w * o + ty * (r ? 4 : 0), rr = p.w * .1; sc += `M${PT(qx - tx * rr, qy - ty * rr)}Q${PT(qx + dx * rr * 1.4, qy + dy * rr * 1.4)} ${PT(qx + tx * rr, qy + ty * rr)}`; }); });
    return P(spines, c.fin) + P(band(-.5, .5), c.jadeDk) + P(band(-.5, .3), c.jadeSh) + P(band(-.5, .12), c.jade) + P(band(-.42, -.26), c.jadeHi, `opacity=".8"`)
      + (front ? P(band(.18, .5), c.belly) + Sk(plates, c.bellySh, 1.8) : "") + Sk(sc, c.jadeDk, 1.5, `opacity=".45"`); };
  // a leg: thigh from the body, forearm down to a paw with three gold claws
  const leg = (i, ox, oy, near) => { const p = sp[i], x2 = p.x + ox, y2 = p.y + oy, kx = p.x + ox * .2 - oy * .35, ky = p.y + oy * .55;
    if (oy > 20) return P(ell(p.x - 4, p.y + p.w * .18, p.w * .42, p.w * .32), near ? c.jadeSh : c.jadeDk) + Sk(`M${PT(p.x - 4, p.y + p.w * .2)}L${PT(kx, ky)}L${PT(x2, y2)}`, near ? c.jadeSh : c.jadeDk, p.w * .34) + Sk(`M${PT(p.x - 4, p.y + p.w * .2)}L${PT(kx, ky)}L${PT(x2, y2)}`, near ? c.jade : c.jadeSh, p.w * .2) + P(ell(p.x - 6, p.y + p.w * .12, p.w * .3, p.w * .2), near ? c.jade : c.jadeSh)
      + P(ell(x2, y2 + 2, 11, 7), near ? c.jade : c.jadeSh) + P(`M${PT(x2 - 9, y2 + 5)}l-3 7l5 -4ZM${PT(x2 - 1, y2 + 7)}l0 8l3 -7ZM${PT(x2 + 7, y2 + 5)}l4 7l-1 -7Z`, c.horn);
    return Sk(`M${PT(p.x, p.y)}Q${PT(p.x + ox * .2, y2 - 6)} ${PT(x2, y2)}`, near ? c.jadeSh : c.jadeDk, p.w * .42) + Sk(`M${PT(p.x, p.y)}Q${PT(p.x + ox * .2, y2 - 6)} ${PT(x2, y2)}`, near ? c.jade : c.jadeSh, p.w * .26)
      + P(ell(x2, y2 + 2, 11, 7), near ? c.jade : c.jadeSh) + P(`M${PT(x2 - 9, y2 + 5)}l-3 7l5 -4ZM${PT(x2 - 1, y2 + 7)}l0 8l3 -7ZM${PT(x2 + 7, y2 + 5)}l4 7l-1 -7Z`, c.horn); };
  const iHind = Math.round(N * .26), iFront = N - 9;
  // back coils first, behind the peak
  let dBack = ""; runs(false).forEach(r => dBack += bodyRun(r, false)); b += dBack;
  // the peak
  const pk = [[cx - hw(820), 820], [cx - hw(720) - 12, 720], [cx - hw(600) + 6, 600], [cx - hw(500) - 10, 500], [cx - hw(400) + 4, 400], [cx - 156, 340], [cx - 150, topY], [cx - 60, topY - 4], [cx + 60, topY - 4], [cx + 150, topY],
    [cx + 196, 322], [cx + 262, 330], [cx + 270, 344], [cx + 236, 356], [cx + 190, 370], [cx + hw(440) + 4, 440], [cx + hw(560) - 6, 560], [cx + hw(680) + 10, 680], [cx + hw(820), 820]];
  b += P(poly(pk), c.rock);
  b += P(poly([[cx + 40, topY - 3], [cx + 150, topY], [cx + 196, 322], [cx + 262, 330], [cx + 270, 344], [cx + 236, 356], [cx + 190, 370], [cx + hw(440) + 4, 440], [cx + hw(560) - 6, 560], [cx + hw(680) + 10, 680], [cx + hw(820), 820], [cx + 90, 820], [cx + 70, 600], [cx + 90, 420]]), c.rockSh);
  b += P(poly([[cx - 150, topY], [cx - 40, topY - 3], [cx - 90, 390], [cx - hw(500) - 10, 500], [cx - hw(400) + 4, 400], [cx - 156, 340]]), c.rockHi, `opacity=".75"`);
  b += P(poly([[cx - 150, topY], [cx + 150, topY], [cx + 196, 322], [cx + 262, 330], [cx + 254, 336], [cx + 150, 328], [cx - 150, 328]]), c.rockHi, `opacity=".55"`);
  // a rock shelf jutting from the plateau's left corner, for the bell pavilion to stand on
  { const L = [[cx - 146, topY - 1], [cx - 188, topY - 1], [cx - 191, topY + 4], [cx - 182, topY + 12], [cx - 172, topY + 22], [cx - 162, topY + 30], [cx - 154, topY + 26], [cx - 150, topY + 10]];
    b += P(poly(L), c.rock) + P(poly([[cx - 191, topY + 4], [cx - 182, topY + 12], [cx - 172, topY + 22], [cx - 162, topY + 30], [cx - 154, topY + 26], [cx - 168, topY + 14], [cx - 180, topY + 7]]), c.rockSh)
      + P(poly([[cx - 188, topY - 1], [cx - 146, topY - 1], [cx - 146, topY + 4], [cx - 189, topY + 3]]), c.rockHi, `opacity=".8"`) + Sk(`M${cx - 180} ${topY + 12}q8 2 14 8`, c.rockDk, 2, `opacity=".4"`); }
  let crk = ""; for (let i = 0; i < 12; i++) { const yy = 390 + i * 36, x0 = cx - hw(yy) + R(24, 80); crk += `M${PT(x0, yy)}q${n1(R(30, 50))} ${n1(R(-6, 6))} ${n1(R(60, 110))} ${n1(R(2, 10))}`; } b += Sk(crk, c.rockDk, 3, `opacity=".4"`) + Sk(crk, c.rockHi, 1.6, `transform="translate(0 3)" opacity=".55"`);
  // chiselled facets down the lit face
  b += P(poly([[cx - 130, 360], [cx - 70, 352], [cx - 110, 470]]) + poly([[cx - 170, 520], [cx - 100, 540], [cx - 150, 640]]) + poly([[cx - 40, 600], [cx + 20, 610], [cx - 30, 700]]), c.rockSh, `opacity=".28"`);
  // carved stairs switching back up the crag, with red railing posts and two small gates on the turns
  const zz = [[cx - 30, 800], [cx + 90, 730], [cx - 80, 660], [cx + 70, 600], [cx - 60, 520], [cx + 40, 450], [cx - 20, 390], [cx, topY + 6]];
  b += Sk(smooth(zz, false), c.rockDk, 18, `opacity=".55"`) + Sk(smooth(zz, false), c.rockHi, 12) + Sk(smooth(zz, false), c.rockSh, 12, `stroke-dasharray="2 5" opacity=".9"`);
  // gates stand astride the stairs at the turns, where the drawn curve runs straight up: stand both feet level on
  // either side of where the path crosses that height, so the steps below run between the legs and the steps above pass behind
  const gpt = (k, t) => { const g = i => zz[Math.max(0, Math.min(zz.length - 1, i))], p0 = g(k - 1), p1 = g(k), p2 = g(k + 1), p3 = g(k + 2);
    const q = [p1, [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6], p2], u = 1 - t;
    const B = j => u * u * u * q[0][j] + 3 * u * u * t * q[1][j] + 3 * u * t * t * q[2][j] + t * t * t * q[3][j];
    const D = j => 3 * u * u * (q[1][j] - q[0][j]) + 6 * u * t * (q[2][j] - q[1][j]) + 3 * t * t * (q[3][j] - q[2][j]);
    return {x: B(0), y: B(1), dx: D(0), dy: D(1)}; };
  const torii = (k, s) => {
    const best = gpt(k, 0);
    const r = best.dx / best.dy, fy = best.y + 5 * s, x = best.x + 5 * s * r, hw = 9 * Math.sqrt(1 + r * r) + 6 * s, top = fy - 34 * s, bw = 2.2 * s;
    const pil = rect(x - hw - bw, top, bw * 2, fy - top) + rect(x + hw - bw, top, bw * 2, fy - top) + rect(x - hw - 3 * s, top + 7 * s, hw * 2 + 6 * s, 3.4 * s);
    const ft = rect(x - hw - bw - 1.5 * s, fy - 2.5 * s, bw * 2 + 3 * s, 2.5 * s) + rect(x + hw - bw - 1.5 * s, fy - 2.5 * s, bw * 2 + 3 * s, 2.5 * s);
    const kas = `M${PT(x - hw - 8 * s, top)}Q${PT(x, top + 4 * s)} ${PT(x + hw + 8 * s, top)}L${PT(x + hw + 10 * s, top - 5 * s)}Q${PT(x, top - 1 * s)} ${PT(x - hw - 10 * s, top - 5 * s)}Z`;
    return P(pil, c.pillar) + P(ft, c.rockDk) + P(kas, c.rockDk);
  };
  // a railing along the open (downhill) edge of the stairs: posts at an even spacing along the path, each standing on the
  // edge, joined by a thin rail. It breaks at the turns (where the path runs steeply and has no downhill side) and at the gates.
  { const pts = []; for (let k = 0; k < zz.length - 1; k++) for (let i = 0; i < 60; i++) { const g = gpt(k, i / 60); pts.push({...g, k}); }
    const runs = [[]], gap = 24, edge = 10.5, ph = 7; let acc = gap / 2;
    pts.forEach((g, i) => { if (i) acc += Math.hypot(g.x - pts[i - 1].x, g.y - pts[i - 1].y);
      const l = Math.hypot(g.dx, g.dy) || 1, nx = -g.dy / l, ny = g.dx / l, sd = ny >= 0 ? 1 : -1, x = g.x + nx * edge * sd, y = g.y + ny * edge * sd;
      const steep = Math.abs(ny) < .55, nearGate = [2, 4, 6].some(k => Math.hypot(g.x - zz[k][0], g.y - zz[k][1]) < 30), top = g.y < topY + 40;
      if (steep || nearGate || top) { if (runs[runs.length - 1].length) runs.push([]); acc = gap / 2; return; }
      if (acc >= gap) { acc = 0; runs[runs.length - 1].push([x, y]); } });
    let posts = "", rail = "";
    runs.filter(r => r.length > 1).forEach(r => { r.forEach(([x, y]) => { posts += rect(x - 1.2, y - ph, 2.4, ph + .6); });
      rail += "M" + r.map(([x, y]) => PT(x, y - ph + 1.2)).join("L"); });
    b += Sk(rail, c.pillar, 1.3, `opacity=".8"`) + P(posts, c.pillar); }
  b += torii(2, 1) + torii(4, .9) + torii(6, .8);
  b += pine(cx - 200, 680, .8, true) + pine(cx + 220, 720, .7, false) + pine(cx - 120, 470, .6, true);
  // ---- the temple on the plateau: a three-tier pagoda, a bell pavilion, a blossom tree and lanterns ----
  const ty = topY;
  // a curved roof with tile ribs, gold ridge, upturned gold tips and a little bell on each tip
  const roof = (x, y, w, h, bells) => { let o = P(`M${x - w / 2 - 18} ${y + 4}Q${x - w / 2} ${y} ${x - w / 2 + 10} ${y - h * .4}L${x - w * .2} ${y - h}H${x + w * .2}L${x + w / 2 - 10} ${y - h * .4}Q${x + w / 2} ${y} ${x + w / 2 + 18} ${y + 4}Q${x} ${y - 6} ${x - w / 2 - 18} ${y + 4}Z`, c.roof);
    let rib = ""; for (let k = 1; k < 10; k++) { const t = k / 10, bx = x - w / 2 - 8 + (w + 16) * t, tx = x - w * .2 + w * .4 * t; rib += `M${PT(bx, y + 1 - Math.sin(t * Math.PI) * 3)}L${PT(tx, y - h + 2)}`; } o += Sk(rib, c.roofHi, 1.4, `opacity=".55"`);
    o += P(`M${x - w * .2} ${y - h}H${x + w * .2}L${x + w * .1} ${y - h * .6}H${x - w * .1}Z`, c.roofHi, `opacity=".5"`) + P(rect(x - w * .2 - 2, y - h - 3, w * .4 + 4, 4), c.roofEdge);
    o += P(`M${x - w / 2 - 18} ${y + 4}Q${x} ${y - 6} ${x + w / 2 + 18} ${y + 4}L${x + w / 2 + 14} ${y + 9}Q${x} ${y} ${x - w / 2 - 14} ${y + 9}Z`, c.roofEdge);
    o += P(`M${x - w / 2 - 18} ${y + 4}l-8 -9l4 10Z M${x + w / 2 + 18} ${y + 4}l8 -9l-4 10Z`, c.roofEdge);
    if (bells) o += [-1, 1].map(sg => AN("s-sway", Sk(seg(x + sg * (w / 2 + 16), y + 6, x + sg * (w / 2 + 16), y + 13), c.roofEdge, 1) + P(`M${x + sg * (w / 2 + 16) - 3} ${y + 18}Q${x + sg * (w / 2 + 16)} ${y + 10} ${x + sg * (w / 2 + 16) + 3} ${y + 18}Z`, c.roofEdge), "--a:10deg;animation-duration:2.2s")).join("");
    return o; };
  // the blossom tree behind the left of the plateau
  const blossom = (x, y, s) => { let o = Sk(`M${x} ${y}C${x - 4} ${y - 30 * s} ${x + 10 * s} ${y - 50 * s} ${x - 6 * s} ${y - 76 * s}M${x + 2 * s} ${y - 40 * s}C${x + 18 * s} ${y - 50 * s} ${x + 26 * s} ${y - 62 * s} ${x + 36 * s} ${y - 70 * s}`, c.trunk, 6 * s);
    const bl = [[-6, -84, 30], [22, -82, 26], [-30, -70, 22], [40, -70, 22], [6, -100, 24], [-22, -96, 20], [26, -102, 18]]; o += P(bl.map(([dx, dy, r]) => circ(x + dx * s, y + dy * s, r * s)).join(""), dk ? "#B4709A" : "#F6A8C0");
    o += P(bl.map(([dx, dy, r]) => circ(x + dx * s - r * s * .25, y + dy * s - r * s * .3, r * s * .55)).join(""), dk ? "#D08AB4" : "#FFC8D8", `opacity=".9"`);
    let dots = ""; for (let k = 0; k < 18; k++) dots += circ(x + R(-50, 60) * s, y + R(-118, -56) * s, 1.8 * s); return o + P(dots, "#FFFFFF", `opacity=".7"`); };
  b += blossom(cx - 108, ty - 4, 1);   // its foot goes behind the terrace's stone base, so it stands on the plateau (clear of the banner pole)
  // terrace: stone base, a balustrade and steps in the middle
  b += P(rect(cx - 112, ty - 8, 224, 10), c.rockDk) + P(rect(cx - 102, ty - 20, 204, 13), c.wallSh) + P(rect(cx - 102, ty - 20, 204, 3), c.wall);
  { let bal = ""; for (let x = cx - 100; x <= cx + 96; x += 9) if (Math.abs(x - cx) > 18) bal += rect(x, ty - 28, 3, 8); b += P(bal + rect(cx - 102, ty - 30, 84, 3) + rect(cx + 18, ty - 30, 84, 3), c.pillar); }
  // the bell pavilion on the left, its bell swinging
  { const bx = cx - 152, by = ty - 2; b += P(rect(bx - 22, by - 6, 44, 7), c.rockDk) + P(rect(bx - 17, by - 46, 5, 40) + rect(bx + 12, by - 46, 5, 40), c.pillar) + roof(bx, by - 46, 40, 18, false);
    b += `<g transform="translate(${bx} ${by - 44})">${AN("s-sway", Sk(seg(0, 0, 0, 6), c.trunk, 1.4) + P("M-9 22Q-9 6 0 6Q9 6 9 22Z", c.roofEdge) + P(rect(-10, 21, 20, 3), c.horn) + P(ell(-3, 13, 2, 5), "#FFFFFF", `opacity=".45"`), "--a:7deg;animation-duration:3s")}</g>`; }
  // the pagoda: three tiers, each with red pillars, lattice windows and a bracket band
  const tier = (yb, w, h, door) => { let o = P(rect(cx - w / 2, yb - h, w, h), c.wall) + P(rect(cx + w * .2, yb - h, w * .3, h), c.wallSh);
    const np = Math.max(4, Math.round(w / 34)); let pil = ""; for (let k = 0; k <= np; k++) pil += rect(cx - w / 2 + (w - 7) * k / np, yb - h, 7, h); o += P(pil, c.pillar);
    o += P(rect(cx - w / 2 - 4, yb - h - 6, w + 8, 7), c.pillar) + P([...Array(Math.round(w / 10))].map((_, k) => rect(cx - w / 2 + 2 + k * 10, yb - h - 5, 5, 4)).join(""), c.roofEdge, `opacity=".9"`);
    const win = dk ? "#FFE6A0" : "#7A3A34";
    for (let k = 0; k < np; k++) { const x0 = cx - w / 2 + (w - 7) * k / np + 7, x1 = cx - w / 2 + (w - 7) * (k + 1) / np, wx = (x0 + x1) / 2, ww = Math.min(16, (x1 - x0) * .6);
      if (door && k === Math.floor(np / 2)) { o += P(`M${wx - 12} ${yb}V${yb - h * .62}Q${wx} ${yb - h * .86} ${wx + 12} ${yb - h * .62}V${yb}Z`, win) + P(circ(wx - 4, yb - h * .35, 1.4) + circ(wx + 4, yb - h * .35, 1.4), c.roofEdge); continue; }
      o += P(rect(wx - ww / 2, yb - h * .72, ww, h * .44), win, `opacity=".9"`) + Sk(`M${wx} ${yb - h * .72}V${yb - h * .28}M${wx - ww / 2} ${yb - h * .5}H${wx + ww / 2}`, c.wall, 1.2, `opacity=".9"`); }
    return o; };
  b += tier(ty - 30, 170, 50, true) + roof(cx, ty - 84, 196, 30, true);
  b += tier(ty - 108, 126, 38, false) + roof(cx, ty - 152, 148, 26, true);
  b += tier(ty - 174, 88, 30, false) + roof(cx, ty - 210, 106, 24, true);
  // the spire: gold rings and a pearl on top
  b += P(rect(cx - 2.5, ty - 268, 5, 40), c.roofEdge) + P([0, 1, 2, 3, 4].map(k => ell(cx, ty - 238 - k * 6, 9 - k, 2.2)).join(""), c.horn) + P(circ(cx, ty - 272, 6), dk ? "#FFF4D8" : "#FFFFFF") + P(circ(cx - 2, ty - 274, 2), "#FFFFFF");
  if (dk) b += AN("s-glow", P(circ(cx, ty - 272, 16), `url(#${id}lg)`), "--lo:.4");
  // a name board over the door
  b += P(rect(cx - 22, ty - 96, 44, 14), c.roof) + P(rect(cx - 19, ty - 93, 38, 8), c.roofEdge) + Sk(`M${cx - 12} ${ty - 89}H${cx + 12}`, c.pillar, 1.6);
  // banners on black lacquered poles (gold bands, unlike the tree bark) either side of the steps
  [cx - 92, cx + 92].forEach((x, i) => { b += P(rect(x - 1.6, ty - 86, 3.2, 58), dk ? "#14122A" : "#2E2A3E") + P(rect(x - 2.2, ty - 60, 4.4, 2) + rect(x - 2.2, ty - 34, 4.4, 2), c.roofEdge) + P(circ(x, ty - 88, 3), c.roofEdge); b += AN("s-sway", P(`M${x + 1.5} ${ty - 82}h${i ? -16 : 16}v34l${i ? 8 : -8} -6l${i ? 8 : -8} 6V${ty - 82}Z`, i ? c.roof : c.pillar) + Sk(`M${x + (i ? -8 : 8)} ${ty - 74}v18`, c.roofEdge, 1.6), `--a:5deg;animation-duration:${2.6 + i * .4}s;transform-origin:${i ? "100%" : "0%"} 0%`); });
  // a bronze incense burner in front of the door, smoke curling up
  b += P(rect(cx - 9, ty - 40, 18, 10) + rect(cx - 12, ty - 42, 24, 3), c.rockDk) + P(rect(cx - 7, ty - 30, 3, 4) + rect(cx + 4, ty - 30, 3, 4), c.rockDk);
  b += [0, -1.6, -3.2].map(d => AN("s-rise", P(circ(cx - 2, ty - 50, 3.4) + circ(cx + 3, ty - 58, 2.6), dk ? "#B8B4E0" : "#FFFFFF", `opacity=".8"`), `animation-delay:${d}s;animation-duration:5s;--h:-50px`)).join("");
  // stone lanterns at the plateau corners
  [cx - 122, cx + 120].forEach(x => { b += P(rect(x - 4, ty - 26, 8, 22) + rect(x - 10, ty - 6, 20, 6), c.rockDk) + P(rect(x - 9, ty - 40, 18, 14), c.rockHi) + P(poly([[x - 13, ty - 40], [x, ty - 50], [x + 13, ty - 40]]), c.rockDk) + P(rect(x - 4, ty - 37, 8, 8), dk ? "#FFE6A0" : "#FFF1DE"); if (dk) b += AN("s-glow", P(circ(x, ty - 33, 18), `url(#${id}lg)`), "--lo:.4"); });
  // prayer flags from the spire down to the bell pavilion
  { const x1 = cx - 71, y1 = ty - 206, x2 = cx - 150, y2 = ty - 66; let fl = "", cols = [c.pillar, c.horn, c.roofHi, "#FFFFFF", "#6F86DA"]; b += Sk(`M${x1} ${y1}Q${(x1 + x2) / 2 - 16} ${(y1 + y2) / 2 + 6} ${x2} ${y2}`, c.trunk, .9, `opacity=".7"`);
    for (let k = 1; k < 7; k++) { const t = k / 7, mx = (1 - t) * (1 - t) * x1 + 2 * (1 - t) * t * ((x1 + x2) / 2 - 16) + t * t * x2, my = (1 - t) * (1 - t) * y1 + 2 * (1 - t) * t * ((y1 + y2) / 2 + 6) + t * t * y2;
      b += AN("s-sway", P(rect(mx - 3.5, my, 7, 9), cols[k % 5]), `--a:9deg;animation-duration:${1.8 + (k % 3) * .3}s;animation-delay:${-k * .3}s;transform-origin:50% 0%`); } }
  // lanterns hanging from the eaves, swaying
  const lant = (x, y) => AN("s-sway", `${Sk(seg(x, y, x, y + 12), c.trunk, 1.4)}${P(ell(x, y + 22, 9, 11), c.lantern)}${P(rect(x - 5, y + 10, 10, 3) + rect(x - 5, y + 31, 10, 3), c.roofEdge)}${Sk(seg(x, y + 34, x, y + 42), c.roofEdge, 1.4)}${dk ? P(circ(x, y + 22, 22), `url(#${id}lg)`) : ""}`, "--a:6deg;animation-duration:2.8s");
  b += lant(cx - 74, ty - 82) + lant(cx + 74, ty - 82) + lant(cx - 52, ty - 150) + lant(cx + 52, ty - 150);
  if (dk) b += AN("s-glow", P(circ(cx, ty - 60, 90), `url(#${id}lg)`), "--lo:.5");
  // the dragon in front: far hind leg, front coils, near hind leg, tail tuft
  let dF = leg(iHind + 6, 14, 30, false) + leg(iFront - 6, 16, 22, false);   // far legs first, so the body covers their tops
  runs(true).forEach(r => { dF += bodyRun(r, true); });
  dF += leg(iHind, -2, 32, true);
  const t0 = sp[0], [ttx, tty] = tan(0);
  dF += AN("s-sway", `<g transform="translate(${n1(t0.x)} ${n1(t0.y)}) rotate(${n1(Math.atan2(tty, ttx) * 180 / Math.PI + 180)})">${P("M-2 0C10 -16 30 -20 44 -12C34 -10 30 -6 40 0C30 6 34 10 44 12C30 20 10 16 -2 0Z", c.fin)}${P("M2 0C12 -8 24 -10 32 -6C24 -2 24 2 32 6C24 10 12 8 2 0Z", c.horn, `opacity=".9"`)}</g>`, "--a:8deg;animation-duration:2.6s;transform-origin:0% 50%");
  b += dF;
  // wisps of cloud wrap the two places where the coil passes behind the peak, big and low enough to hide the cut end of the
  // front run (and the 8px the wisp drifts), so no stub of body pokes out beneath them
  const wisp = (x, y, w, h, d) => `<g class="sa s-cloudx" style="--x:8px;animation-duration:9s;animation-delay:${d}s">${cloudArt(puffs(x, y, w, h), h, T.front)}</g>`;
  runs(true).forEach(r => [r[0], r[r.length - 1]].forEach(i => { if (i > 0 && i < N) { const p = sp[i]; b += wisp(n1(p.x + (p.x > cx ? 14 : -14)), n1(p.y + 18), 186, 77, n1(-i % 7)); } }));
  // the head, resting on the ledge, eyes closed; front paws over the edge
  const hp = sp[N], hx = n1(hp.x - 8), hy = n1(hp.y + 2);
  // the belly runs on unbroken from the neck along the throat to the chin: its first stretch traces the body's own belly band
  // (the same points, so it lies exactly over it), then it follows the underside of the jaw
  let throat = ""; { const A = [], B = [], pl = [];
    for (let i = N - 12; i <= N; i++) { const p = sp[i], [tx, ty] = tan(i), sg = tx >= 0 ? 1 : -1, dx = -ty * sg, dy = tx * sg, x = p.x - hx, y = p.y - hy;
      A.push([x + dx * p.w * .18, y + dy * p.w * .18]); B.push([x + dx * p.w * .5, y + dy * p.w * .5]);
      if (i % 3 === 0) { const qx = x + dx * p.w * .32, qy = y + dy * p.w * .32; pl.push(seg(qx - dx * p.w * .16, qy - dy * p.w * .16, qx + dx * p.w * .16, qy + dy * p.w * .16)); } }
    A.push([30, 4], [60, 2.6], [88, .6], [104, -2]); const L = [[92, 12], [60, 12.4], [34, 12.6]].concat(B.reverse());
    throat = P(smooth(A, false) + "C108 4 104 12 92 12L" + smooth(L, false).slice(1) + "Z", c.belly)
      + Sk(pl.join("") + "M48 5V12M62 5V12M76 4V12M88 3V11", c.bellySh, 1.6); }
  b += AN("s-bob", `<g transform="translate(${hx} ${hy})">
    ${P("M10 -24C-8 -40 -40 -40 -52 -30C-40 -34 -26 -28 -16 -16L6 -12Z M14 -32C-10 -56 -36 -60 -50 -52C-36 -52 -22 -44 -14 -30L4 -22Z M18 -36C-2 -64 -22 -72 -38 -70C-24 -64 -12 -52 -8 -38L8 -30Z", c.fin)}
    ${P("M14 -34L10 -40C2 -58 -10 -74 -30 -80C-20 -70 -14 -62 -10 -54C-20 -58 -28 -58 -36 -54C-24 -50 -14 -46 -6 -38L4 -30Z", c.horn)}${P("M26 -36L24 -42C22 -62 14 -78 -2 -90C4 -76 8 -66 8 -58C0 -64 -8 -66 -16 -64C-4 -58 6 -52 12 -40L18 -34Z", c.horn)}
    ${P("M-8 -6C-12 -26 4 -44 28 -44C44 -44 52 -36 58 -30C74 -30 94 -28 108 -22C118 -18 120 -8 116 -2C112 4 104 6 94 6H4C-4 6 -8 2 -8 -6Z", c.jade)}
    ${P("M-8 -6C-6 0 -2 6 4 6H94C104 6 112 4 116 -2C108 2 60 2 20 -2C8 -3 -2 -4 -8 -6Z", c.jadeSh)}
    ${throat}
    ${P("M8 -38C20 -44 40 -44 54 -34C40 -38 22 -38 8 -32Z", c.jadeHi, `opacity=".8"`)}${P("M64 -28C80 -28 96 -26 106 -22C94 -24 78 -24 64 -24Z", c.jadeHi, `opacity=".7"`)}
    ${Sk("M30 -32Q40 -38 50 -32", c.jadeDk, 3)}${Sk("M32 -22Q41 -16 50 -22", c.jadeDk, 3)}${Sk("M34 -21l-4 4M41 -19l-1 5M48 -21l3 4", c.jadeDk, 1.6)}
    ${P(ell(104, -16, 4, 2.6), c.jadeDk)}${P("M90 6L94 14L98 6Z", "#FFFFFF")}${P(ell(46, -6, 9, 4.4), "#FF8FA0", `opacity=".55"`)}
    ${P("M8 -16C-2 -22 -14 -20 -20 -12C-12 -12 -6 -8 -4 -2C0 -8 4 -12 8 -16Z", c.fin)}
    ${AN("s-sway", Sk("M100 -20C116 -32 136 -30 140 -16C144 -4 132 4 126 -4", c.horn, 2.4), "--a:5deg;animation-duration:3.4s;transform-origin:0% 50%")}${AN("s-sway", Sk("M96 -8C110 6 112 22 100 30C92 36 84 28 90 22", c.horn, 2.2), "--a:6deg;animation-duration:3s;animation-delay:-1s;transform-origin:0% 0%")}
    ${P(circ(14, -24, 1.6) + circ(20, -14, 1.6) + circ(8, -30, 1.4) + circ(70, -14, 1.4) + circ(78, -20, 1.4), c.jadeDk, `opacity=".4"`)}</g>`, "--b:-2px;animation-duration:6s");
  b += leg(iFront, 42, 12, true);
  // the dragon's pearl, glowing on the ledge by its paw
  { const px = hp.x + 76, py = hp.y + 20; b += AN("s-bob", (dk ? "" : "") + P(circ(px, py, 22), `url(#${id}lg)`, `opacity="${dk ? .9 : .6}"`) + P(circ(px, py, 10), dk ? "#E6F0FF" : "#FFFFFF") + P(circ(px + 2, py + 2, 8), "#CFE2FF", `opacity=".6"`) + P(circ(px - 3, py - 3, 3), "#FFFFFF"), "--b:-3px;animation-duration:3s");
    b += AN("s-tw", P(sparkle(px + 14, py - 12, 5), c.horn), "animation-duration:2.4s"); }
  // sleepy puffs from its nose
  b += [0, -2, -4].map(d => AN("s-rise", P(circ(hp.x + 112, hp.y - 26, 6) + circ(hp.x + 120, hp.y - 32, 4.5), c.cloud, `opacity=".9"`), `animation-delay:${d}s;animation-duration:6s;--h:-60px`)).join("");
  b += [0, -1.5].map(d => AN("s-tw", `<text x="${n1(hp.x + 128 + (d ? 10 : 0))}" y="${n1(hp.y - 54 - (d ? 16 : 0))}" font-family="Lexend, sans-serif" font-weight="800" font-size="${d ? 12 : 16}" fill="${dk ? "#DDE0FF" : "#6E7198"}">z</text>`, `animation-delay:${d}s;animation-duration:3s`)).join("");
  // the front cloud sea
  b += cloudRow(790, 96, T.front, 10, 18, -3);
  // a red gate on the left foreground ledge, with the founder plaque
  b += P(smooth([[-40, 820], [-30, 640], [40, 610], [180, 618], [270, 660], [300, 820]], true), c.rockSh) + P(smooth([[-30, 640], [40, 610], [180, 618], [270, 660], [200, 650], [40, 630]], true), c.rock);
  const gx = 120, gy = 632, pilSh = dk ? "#6E2424" : "#B8362E";
  // two pillars, shaded down one side, on black plinths with gold collars; a tie beam whose ends run through them
  b += P(rect(gx - 62, gy - 120, 12, 120) + rect(gx + 50, gy - 120, 12, 120), c.pillar) + P(rect(gx - 54, gy - 120, 4, 120) + rect(gx + 58, gy - 120, 4, 120), pilSh)
    + P(rect(gx - 66, gy - 14, 20, 14) + rect(gx + 46, gy - 14, 20, 14), c.rockDk) + P(rect(gx - 66, gy - 16, 20, 3) + rect(gx + 46, gy - 16, 20, 3), c.roofEdge)
    + P(rect(gx - 80, gy - 97, 160, 11), c.pillar) + P(rect(gx - 80, gy - 89, 160, 3), pilSh) + P(rect(gx - 84, gy - 98, 6, 13) + rect(gx + 78, gy - 98, 6, 13), c.roofEdge);
  // the top: a red lintel, then a green-tiled cap sweeping up at both ends, with tile ribs and a gold edge
  b += P(`M${gx - 86} ${gy - 120}Q${gx} ${gy - 113} ${gx + 86} ${gy - 120}L${gx + 86} ${gy - 112}Q${gx} ${gy - 105} ${gx - 86} ${gy - 112}Z`, c.pillar)
    + P(`M${gx - 96} ${gy - 126}Q${gx} ${gy - 117} ${gx + 96} ${gy - 126}L${gx + 106} ${gy - 146}Q${gx + 70} ${gy - 134} ${gx} ${gy - 134}Q${gx - 70} ${gy - 134} ${gx - 106} ${gy - 146}Z`, c.roof)
    + P(`M${gx - 100} ${gy - 140}Q${gx - 70} ${gy - 132} ${gx} ${gy - 132}Q${gx + 70} ${gy - 132} ${gx + 100} ${gy - 140}L${gx + 104} ${gy - 144}Q${gx + 70} ${gy - 136} ${gx} ${gy - 136}Q${gx - 70} ${gy - 136} ${gx - 104} ${gy - 144}Z`, c.roofHi)
    + Sk(Array.from({length: 17}, (_, k) => { const x = gx - 80 + k * 10; return `M${x} ${gy - 120 - 7 * (1 - Math.pow((x - gx) / 96, 2)) - 1}l0 -9`; }).join(""), c.pine, 1.1, `opacity=".55"`)
    + Sk(`M${gx - 96} ${gy - 126}Q${gx} ${gy - 117} ${gx + 96} ${gy - 126}`, c.roofEdge, 2.4) + P(circ(gx - 106, gy - 146, 2.6) + circ(gx + 106, gy - 146, 2.6), c.roofEdge);
  { const lab = KIND.length > 9 ? 5.8 : 8.5, ls = KIND.length > 9 ? .4 : 1.2;
    b += `<g transform="translate(${gx} ${gy - 66})">${P(rect(-40, -30, 80, 60), c.roof)}${P(rect(-35, -25, 70, 50), c.roofEdge)}${Sk(`M-31 -21H31V21H-31Z`, c.pillar, .8, `opacity=".6"`)}${P(circ(-36.5, -26.5, 1.8) + circ(36.5, -26.5, 1.8) + circ(-36.5, 26.5, 1.8) + circ(36.5, 26.5, 1.8), c.horn)}<text x="0" y="-12" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="700" font-size="${lab}" letter-spacing="${ls}" fill="${c.pillar}">${KIND}</text><text x="0" y="8" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="800" font-size="17" fill="${c.pillar}">Nº ${NO}</text><text x="0" y="19" text-anchor="middle" font-family="Lexend, sans-serif" font-weight="700" font-size="8" letter-spacing="1" fill="${c.pillar}">OF ${OF}</text></g>`;
    // paper lanterns hanging from the crossbeam
    b += [gx - 80, gx + 80].map((x, i) => AN("s-sway", Sk(seg(x, gy - 120, x, gy - 78), c.trunk, 1.2) + P(ell(x, gy - 68, 7, 9), c.lantern) + P(rect(x - 4, gy - 79, 8, 2.4) + rect(x - 4, gy - 60, 8, 2.4), c.roofEdge) + (dk ? P(circ(x, gy - 68, 18), `url(#${id}lg)`) : ""), `--a:6deg;animation-duration:${2.6 + i * .3}s`)).join(""); }
  b += Sk(seg(gx - 30, gy - 96, gx - 26, gy - 94) + seg(gx + 26, gy - 94, gx + 30, gy - 96), c.roofEdge, 2);
  b += AN("s-sway", pine(250, 650, 1.1, false), "--a:2deg;animation-duration:6s");
  // a foreground pine branch hanging in from the top right
  b += AN("s-sway", `${trunk("M1300 40C1220 60 1160 50 1100 80C1060 100 1030 96 1000 110", 10)}${trunk("M1150 60C1160 44 1180 40 1200 30", 5)}${pad(1230, 36, 50, 13)}${pad(1170, 52, 60, 15)}${pad(1080, 80, 56, 14)}${pad(1010, 106, 42, 11)}`, "--a:1.4deg;animation-duration:6s");
  // drifting puffs in front
  b += AN("s-drift", `<g opacity=".88">${cloudArt(puffs(0, 520, 180, 50), 50, T.front)}</g>`, "animation-duration:70s;animation-delay:-20s") + AN("s-drift", `<g opacity=".75">${cloudArt(puffs(0, 420, 120, 34), 34, T.front)}</g>`, "animation-duration:90s;animation-delay:-62s");
  // sky lanterns floating up (more by night)
  const nL = dk ? 14 : 5; let sl = ""; for (let i = 0; i < nL; i++) { const x = R(280, 1240), y = R(560, 760), s = R(.6, 1.1);
    sl += AN("s-rise", `<g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s)})">${dk ? P(circ(0, 0, 26), `url(#${id}lg)`) : ""}${P("M-7.4 -12.6C-3 -14 3 -14 7.4 -12.6C9.6 -4 10.6 4 10 10.4C4 11.8 -4 11.8 -10 10.4C-10.6 4 -9.6 -4 -7.4 -12.6Z", c.lantern)}${P("M-3.4 -12.6C-1 -13.2 1 -13.2 3.4 -12.6C4.6 -4 5 4 4.6 10.8C1.6 11.4 -1.6 11.4 -4.6 10.8C-5 4 -4.6 -4 -3.4 -12.6Z", "#FFD27A", `opacity="${dk ? .85 : .55}"`)}${Sk("M-4.6 -12.2C-5.8 -4 -6.4 4 -6.2 10.8M4.6 -12.2C5.8 -4 6.4 4 6.2 10.8M-8.6 -3H8.6", "#B8402F", .6, `opacity=".55"`)}${P(ell(0, 10.8, 10.2, 2), c.roofEdge)}${P(ell(0, 10.8, 3, 1.3), dk ? "#FFF4C8" : "#FFE6A0")}</g>`, `animation-delay:${n1(-R(0, 20))}s;animation-duration:${n1(R(18, 26))}s;--h:${n1(-R(500, 700))}px`); }
  b += sl;
  // petals drifting down
  let pt = ""; for (let i = 0; i < 14; i++) pt += AN("s-fall", P(ell(R(200, 1240), R(-40, 200), 4.5, 2.6), dk ? "#E8A0C0" : "#FF9EB8"), `animation-delay:${n1(-R(0, 14))}s;animation-duration:${n1(R(12, 18))}s;--dx:${n1(R(-160, -40))}px;--h:${n1(R(600, 760))}px`);
  b += pt;
  return svg(b, defs, "Dragon's Peak: a mountain temple above the clouds, with a jade dragon asleep round the peak");
};
