/* Dragon's Peak: a mountain temple above a sea of clouds, with a jade dragon asleep, coiled round the peak.
   Dawn by day; by night, lanterns float up past the moon. The light always comes from the sun's (moon's) side, the upper right.
   The wide and the tall (phone) picture are built from the same parts: each part takes a place and a size. */
const K = require("./kit.js");
const {W, H, poly, rect, circ, ell, seg, seed, R, smooth, P, Sk, lin, rad, AN, sparkle, n1, PT} = K;

const C = {
  L: {sky: [["0", "#7FA9E6"], [".4", "#BDBCE9"], [".68", "#F5C2CF"], ["1", "#FFDDB9"]], sun: "#FFF6E4", sunGlow: "#FFDDAE", star: "none",
    far: ["#CDBCE0", "#B9A8D6", "#A395C8"], rk: ["#E3C6CC", "#B3A3C8", "#857DB0", "#5F5B8E", "#47446F"], stone: ["#F2E2DC", "#D3C2CE", "#A698B8", "#776C96"],
    cl: ["#FFFFFF", "#FBE6EA", "#EFCBDC", "#D5B4D8", "#B9A3D2"],
    jade: ["#A3E2BF", "#57C096", "#35977A", "#1F7565", "#69CCA2"], jline: "#1D6A5A", belly: ["#FFF0CC", "#EBCB90", "#BF9254"], red: ["#F98259", "#E4523F", "#AE3036"], gold: ["#FBD983", "#F0B843", "#BC7C28"],
    pine: ["#6BAE7E", "#3E8468", "#265E54"], bark: ["#8A6258", "#553A42"], wall: ["#FFF6E4", "#EBD6C6", "#C9AFB4"], roof: ["#54AE8F", "#37917A", "#216459"], wood: ["#E2574A", "#C23B36", "#852A32"],
    glass: "#6E3A38", glow: "#FFD48A", lamp: "#FFE9B4", ink: "#33294A", plum: ["#FFE1E8", "#FBB2C6", "#E58AA8"], fall: ["#FFFFFF", "#DCEBFB", "#A9C6EA"], crane: ["#FFFFFF", "#DCD0E6"], haze: "#FBDCE0", pane: "#F3D9B4", door: ["#5A2A30", "#8A4A38"], board: "#FFE8B0", txt: "#8E1F2A"},
  D: {sky: [["0", "#0A0F34"], [".5", "#25276A"], ["1", "#5A4B8C"]], sun: "#FFF6DC", sunGlow: "#A9A0FF", star: "#FFF6E0",
    far: ["#3A3974", "#312F66", "#282858"], rk: ["#7E86C0", "#4B5190", "#33376C", "#22254E", "#171938"], stone: ["#8088BE", "#5C6298", "#3E4274", "#2A2C56"],
    cl: ["#B4B6EC", "#8486C8", "#5F60A6", "#464788", "#34356E"],
    jade: ["#6FCDA9", "#35947A", "#216459", "#143F46", "#44A68A"], jline: "#113B40", belly: ["#F0DFAE", "#B99C70", "#7A6250"], red: ["#DF6A4B", "#BE3E3C", "#741F33"], gold: ["#F2C765", "#D69A38", "#8A5A2A"],
    pine: ["#3E7C74", "#23504F", "#142F38"], bark: ["#4A3A50", "#241B30"], wall: ["#FFDF9C", "#D9A860", "#8E6458"], roof: ["#358072", "#22605A", "#12383E"], wood: ["#C4483F", "#912E34", "#561C2C"],
    glass: "#FFE9A6", glow: "#FFB65C", lamp: "#FFF0BC", ink: "#12102A", plum: ["#E6A6C6", "#B96C9A", "#7E4678"], fall: ["#DCE4FF", "#A2B0E4", "#6673B4"], crane: ["#E2E5FF", "#A9ABDA"], haze: "#5A5AA0", pane: "#FFE08C", door: ["#B8642E", "#FFC766"], board: "#FFE3A0", txt: "#7E1826", dk: true}};

/* ---------- small helpers ---------- */
const Q = p => p.map(([x, y]) => n1(x) + " " + n1(y)).join("L");
const V3 = {add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }};

/* ---------- the dragon's body: a real tube in space, wound round the peak ----------
   Its spine is a line of points [x, height, depth, thickness, twist] seen from a little above. Every sample knows which way its back, its
   belly and the light are, so the shade bands, the scales, the belly plates and the fins all turn with it as it goes round
   the rock. Pieces are painted far to near, so each loop covers itself the way a rope does. */
const EYE = .24, VW = [0, Math.sin(EYE), Math.cos(EYE)], LT = V3.unit([.62, .72, .42]);
const proj = p => [p[0], -p[1] * Math.cos(EYE) + p[2] * Math.sin(EYE)];
const spineOf = (ctrl, per) => { const n = ctrl.length, g = i => ctrl[Math.max(0, Math.min(n - 1, i))], out = [];
  for (let i = 0; i < n - 1; i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2);
    for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t; out.push([0, 1, 2, 3, 4].map(j => .5 * (2 * b[j] + (-a[j] + c[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (-a[j] + 3 * b[j] - 3 * c[j] + d[j]) * t3))); } }
  out.push(g(n - 1).slice()); return out; };
const tube = (ctrl, axisX, per = 10) => { const raw = spineOf(ctrl, per), N = raw.length - 1;
  return raw.map((p, i) => { const a = raw[Math.max(0, i - 1)], b = raw[Math.min(N, i + 1)], T = V3.unit(V3.sub(b.slice(0, 3), a.slice(0, 3)));
    // the back points up and out from the rock (turned by the twist, for the tail and the neck)
    const out = V3.unit([p[0] - axisX, 0, p[2]]), up = p[4] || 0;
    let D = V3.add(V3.mul(out, .42 * (1 - up)), [0, 1, 0]); D = V3.add(D, [0, 0, up * .35]);
    D = V3.unit(V3.sub(D, V3.mul(T, V3.dot(D, T)))); const B = V3.cross(T, D), r = p[3] / 2;
    const ang = v => Math.atan2(V3.dot(v, B), V3.dot(v, D)), len = v => Math.hypot(V3.dot(v, B), V3.dot(v, D));
    return {c: p.slice(0, 3), r, T, D, B, vis: ang(VW), lit: ang(LT), ll: len(LT), z: p[2], i, s: 0}; }).map((q, i, A) => { if (i) q.s = A[i - 1].s + Math.hypot(...V3.sub(q.c, A[i - 1].c)); return q; }); };
const on = (q, phi, k = 1) => proj(V3.add(q.c, V3.add(V3.mul(q.D, q.r * k * Math.cos(phi)), V3.mul(q.B, q.r * k * Math.sin(phi)))));
const facing = (q, phi) => Math.cos(phi - q.vis);
const wrapA = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
// belly from 106 degrees off the back, on both flanks
const BEL = 1.86, HP = Math.PI / 2;
// strips along the body from sample a to b, between two angles; where the strip is empty (null) it breaks off
const strips = (S, a, b, f) => { let o = "", A = [], Z = [], q0, v0, q1, v1;
  const arc = (q, [lo, hi]) => { const n = Math.floor((hi - lo) / .5), g = []; for (let k = 1; k <= n; k++) g.push(on(q, lo + (hi - lo) * k / (n + 1))); return g; };   // the cut ends are round, like the body
  const end = () => { if (A.length > 1) o += "M" + Q(A.concat(arc(q1, v1), Z.reverse(), arc(q0, v0).reverse())) + "Z"; A = []; Z = []; };
  for (let i = a; i <= b; i++) { const v = f(S[i]); if (!v) { end(); continue; } if (A.length && Math.abs(wrapA(v[0] - v1[0])) > 1) end(); if (!A.length) { q0 = S[i]; v0 = v; } q1 = S[i]; v1 = v; A.push(on(q1, v[0])); Z.push(on(q1, v[1])); } end(); return o; };
// the part of what we see that lies within "half" of an angle
const within = (q, mid, half) => { const d = wrapA(mid - q.vis), lo = Math.max(-HP, d - half), hi = Math.min(HP, d + half); return hi > lo + .02 ? [q.vis + lo, q.vis + hi] : null; };
const cone = (q, t) => t / q.ll >= 1 ? 0 : t / q.ll <= -1 ? Math.PI : Math.acos(t / q.ll);
const belly = q => within(q, Math.PI, Math.PI - BEL);
function bodyRun(S, i0, i1, c, hid = () => false) {
  const pieces = [], step = 4; let o = "";
  for (let a = i0; a < i1;) { let e = Math.min(i1, a + step); while (e < i1 && e - a < 16 && Math.abs(V3.dot(S[e].T, VW)) < .45) e++; pieces.push([a, e]); a = e; }
  // where the body turns toward us it's seen end-on: its round section, under everything, keeps the outline smooth
  for (let i = i0; i <= i1; i += 2) { const q = S[i]; if (Math.abs(V3.dot(q.T, VW)) > .6 && !hid(proj(q.c), q)) o += "M" + Q([...Array(14)].map((_, k) => on(q, k * Math.PI / 7))) + "Z"; } o = P(o, c.jade[2]);
  pieces.filter(([a, b]) => !hid(proj(S[a].c), S[a]) || !hid(proj(S[b].c), S[b])).map(p => ({p, z: V3.dot(S[Math.round((p[0] + p[1]) / 2)].c, VW)})).sort((x, y) => x.z - y.z).forEach(({p: [a, b]}) => { const a0 = Math.max(i0, a - 1), b0 = Math.min(i1, b + 1);
    o += P(strips(S, a0, b0, q => [q.vis - HP, q.vis + HP]), c.jade[2])
      + P(strips(S, a0, b0, q => within(q, q.lit, cone(q, .12))), c.jade[1]) + P(strips(S, a0, b0, q => within(q, q.lit, cone(q, .8))), c.jade[4])
      + P(strips(S, a0, b0, q => within(q, q.lit + Math.PI, cone(q, .34))), c.jade[3])
      + P(strips(S, a0, b0, belly), c.belly[0]) + P(strips(S, a0, b0, q => { const r = belly(q); if (!r) return null; const w = r[1] - r[0]; return r[1] >= q.vis + HP - .01 ? [r[0] + w * .5, r[1]] : [r[0], r[0] + w * .5]; }), c.belly[1]); });
  return o; }
// scales, belly plates and the row of fins, over one run. "hid" says where the rock covers it, so nothing is drawn for nothing.
let useN = 0;
const rq = (a, m, b) => `q${n1(m[0] - a[0])} ${n1(m[1] - a[1])} ${n1(b[0] - a[0])} ${n1(b[1] - a[1])}`;
function bodyDetail(S, i0, i1, c, id, hid = () => false, fk = 1) {
  const at = s => { let i = i0; while (i < i1 - 1 && S[i + 1].s < s) i++; const a = S[i], b = S[Math.min(i1, i + 1)], t = Math.max(0, Math.min(1, (s - a.s) / ((b.s - a.s) || 1))), mix = (u, v) => u.map((x, k) => x + (v[k] - x) * t);
    const D = V3.unit(mix(a.D, b.D)), B = V3.unit(mix(a.B, b.B)), T = V3.unit(mix(a.T, b.T)); const ang = v => Math.atan2(V3.dot(v, B), V3.dot(v, D));
    return {c: mix(a.c, b.c), r: a.r + (b.r - a.r) * t, D, B, T, vis: ang(VW), lit: ang(LT), ll: Math.hypot(V3.dot(LT, B), V3.dot(LT, D)), s, i}; };
  const s0 = S[i0].s, s1 = S[i1].s, cl = s => Math.max(s0, Math.min(s1, s)); let line = "", plate = "", fins = "", finHi = "", ring = 0;
  // scales: rings of overlapping U shapes, each ring half a scale round from the last, their free edge toward the tail
  for (let s = s0; s < s1; ring++) { const q = at(s), L = Math.max(6.5, q.r * .6), n = 4, dp = BEL / n; if (hid(proj(q.c), q) || s < s0 + L) { s += L * .8; continue; }
    const q1 = at(cl(s - L * .1)), q2 = at(cl(s - L * 1.24));
    let open = false; for (let k = -n; k <= n; k++) { const ph = (k + (ring % 2 ? .5 : 0)) * dp; if (Math.abs(ph) > BEL - dp * .35 || facing(q, ph) < .16 || facing(q2, ph) < .12) { open = false; continue; }
      const A = on(q1, ph - dp * .5), Z = on(q1, ph + dp * .5), m1 = on(q2, ph - dp * .5), m2 = on(q2, ph + dp * .5); line += (open ? "" : `M${PT(...A)}`) + `C${PT(...m1)} ${PT(...m2)} ${PT(...Z)}`; open = true; }
    s += L * .8; }
  // belly plates: bands across, each lapping the next
  for (let s = s0 + 3; s < s1;) { const q = at(s), r = belly(q); if (r && r[1] - r[0] > .12 && Math.abs(V3.dot(q.T, VW)) < .8 && !hid(proj(q.c), q)) { const A = on(q, r[0]), Z = on(q, r[1]); plate += `M${PT(...A)}${rq(A, on(at(cl(s - q.r * .2)), (r[0] + r[1]) / 2), Z)}`; } s += Math.max(5.5, q.r * .4); }
  // fins: a row of flames along the back, leaning toward the tail (none where the back runs straight at us)
  for (let s = s0 + 4, k = 0; s < s1 - 2; k++) { const q = at(s), w = q.r * .66, h = q.r * (.58 + (k % 2) * .22) * fk; s += w * 1.1; if (Math.abs(V3.dot(q.T, VW)) > .8 || (hid.fin || hid)(proj(q.c), q)) continue;
    const p = (sh, up) => { const g = at(cl(q.s + sh * w)); return proj(V3.add(g.c, V3.mul(g.D, g.r * .9 + up * h))); }, tip = proj(V3.add(V3.add(q.c, V3.mul(q.D, q.r * .9 + h)), V3.mul(q.T, -w * .95)));
    const a = p(.62, -.1), b = p(-.5, -.1), e = p(.5, .02), g = p(.12, .02); fins += `M${PT(...a)}${rq(a, p(.42, .62), tip)}${rq(tip, p(-.28, .34), b)}Z`; finHi += `M${PT(...e)}${rq(e, p(.3, .56), tip)}${rq(tip, p(.1, .4), g)}Z`; }
  const u = id + "sc" + useN++;
  return {scales: line ? `<g fill="none" stroke-width="1.4"><path id="${u}" d="${line}" stroke="${c.jline}" opacity=".6"/>${hid.length ? "" : `<use href="#${u}" x="${n1(Math.min(1.1, S[Math.round((i0 + i1) / 2)].r * .035))}" y="${n1(-Math.min(1.5, S[Math.round((i0 + i1) / 2)].r * .045))}" stroke="${c.jade[0]}" opacity=".32"/>`}</g>` : "", plates: Sk(plate, c.belly[2], 1.2, `opacity=".75"`), fins: P(fins, c.red[1]) + P(finHi, c.red[0])}; }

/* ---------- tapered strokes: hair, whiskers, antlers, branches ---------- */
// a smooth line through pts, as wide at each point as wf(0..1) says
const taper = (pts, wf, pr) => { const n = pts.length, g = i => pts[Math.max(0, Math.min(n - 1, i))], c = [], per = pr || (n > 3 ? 2 : 4);
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < per; k++) { const t = k / per, t2 = t * t, t3 = t2 * t, a = g(i - 1), b = g(i), d = g(i + 1), e = g(i + 2); c.push([0, 1].map(j => .5 * (2 * b[j] + (-a[j] + d[j]) * t + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * t2 + (-a[j] + 3 * b[j] - 3 * d[j] + e[j]) * t3))); }
  c.push(pts[n - 1]); const m = c.length - 1, A = [], Z = [];
  c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(m, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = wf(i / m) / 2, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; A.push([p[0] + nx, p[1] + ny]); Z.push([p[0] - nx, p[1] - ny]); });
  return smooth(A, false) + "L" + smooth(Z.reverse(), false).slice(1) + "Z"; };
const LOCK = w => t => w * Math.min(1, Math.sqrt(t / .16)) * Math.pow(Math.cos(Math.PI / 2 * Math.max(0, (t - .16) / .84)), .75) + .3;      // a lock of hair: full, then a fine tip
const HORN = (a, b) => t => a + (b - a) * t;
// a lock, with a light strand along its lit edge
const lock = (pts, w, c1, c2) => P(taper(pts, LOCK(w)), c1) + (c2 ? P(taper(pts.map(([x, y], i) => [x + w * .1, y - w * .16]), LOCK(w * .36), pts.length > 4 ? 1 : 2), c2) : "");

/* ---------- the head: a broad noble head in profile, facing right, asleep; the neck comes in at 0,0 ----------
   Returned in parts, so the forelegs and the pearl can go between them: the far side and mane, the skull, then the near side. */
function dragonHead(c) {
  const dkMouth = c.red[2];
  const J = c.jade, F = c.red, G = c.gold, B = c.belly, ln = c.jline;
  // an antler: a beam that sweeps up and back, with a brow tine and two more, each growing out of it
  const antler = (dx, dy, k, dk) => { const m = p => p.map(([x, y]) => [dx + x * k, dy + y * k]), a = dk ? G[2] : G[1], beam = m([[0, 0], [-6, -22], [-22, -42], [-46, -56], [-74, -62]]), t1 = m([[-3, -14], [6, -30], [6, -46]]), t2 = m([[-19, -39], [-17, -58], [-24, -74]]), t3 = m([[-44, -55], [-50, -70], [-62, -82]]);
    let o = P(taper(t1, HORN(8 * k, 1.6)) + taper(t2, HORN(8 * k, 1.6)) + taper(t3, HORN(6.5 * k, 1.4)) + taper(beam, t => 12 * k * (1 - t * .84)), a);
    o += P(ell(dx, dy + 1, 8.4 * k, 4.4 * k), a); if (!dk) { const h = (p, w) => taper(p.map(([x, y]) => [x + w * .22, y - w * .1]), HORN(w * .42, .4)); o += P(h(beam, 11 * k) + h(t1, 6 * k) + h(t2, 6 * k), G[0]) + Sk(`M${PT(dx - 5 * k, dy - 5)}q${n1(5 * k)} 3 ${n1(9 * k)} 1M${PT(dx - 6 * k, dy - 10)}q${n1(5 * k)} 3 ${n1(8 * k)} 1`, G[2], 1.1); }
    return o; };
  // the mane streams back from the nape and the cheek, lock over lock
  const mane = (list, a, b) => list.map(([p, w]) => lock(p, w, a, b)).join("");
  const maneFar = mane([[[[18, -38], [-14, -56], [-46, -52], [-78, -70], [-96, -62]], 14], [[[12, -34], [-24, -44], [-62, -38], [-98, -54], [-120, -44]], 17], [[[8, -10], [-30, -6], [-74, 12], [-116, 6], [-134, 18]], 17]], F[2]);
  const maneMid = mane([[[[14, -34], [-18, -46], [-52, -36], [-86, -48], [-104, -40]], 14], [[[8, -26], [-26, -28], [-66, -16], [-104, -28], [-126, -18]], 17], [[[8, -12], [-24, -12], [-60, 4], [-96, -4], [-120, 8]], 16], [[[10, 2], [-20, 6], [-54, 22], [-88, 16], [-106, 28]], 15]], F[1], F[0]);
  const maneNear = mane([[[[28, -30], [2, -40], [-26, -32], [-54, -42], [-70, -34]], 13], [[[24, -20], [-6, -22], [-36, -12], [-64, -20], [-84, -10]], 13]], F[1], F[0]) + mane([[[[26, -11], [0, -10], [-26, 2], [-56, -4], [-72, 6]], 12]], F[1], F[0]) + mane([[[[27, -1], [4, 2], [-20, 14], [-46, 10], [-64, 20]], 12], [[[30, 9], [10, 14], [-12, 26], [-34, 24], [-50, 34]], 11]], F[1], F[0]);
  // skull
  const skull = "M-8 -31C2 -42 14 -49 28 -51C40 -53 52 -54 61 -50C68 -47 72 -40 79.2 -36.6C85.6 -33.5 93.6 -33.7 101.6 -33.6C106.4 -37 112 -43.7 120 -43.7C128.8 -43.7 135.2 -37 136.8 -28C137.6 -22.4 136 -17.9 134.4 -13.4C138.4 -9 140.8 -2.2 140 6C139.2 11.6 134.4 13.8 129.6 11.6C124 8.2 119.2 9.3 112.8 11.6C106.4 13.8 100.8 8.2 94.4 7.7C87.2 7 84 14 76 13C68 13 62 8 56 9C52 20 42 29 26 31C12 32 0 32 -8 30Z";
  const jaw = "M44 6C60 12 70 15 79.2 14.4C87.2 13.4 90.4 9.5 96.8 10.1C104.8 11.6 109.6 16.1 116.8 13.8C122.4 11.6 127.2 11.6 131.2 14.9C133.6 21.7 132 29.5 125.6 32.9C114.4 36.2 98.4 33.6 85.6 32C66 32 44 34 22 32Z";
  let sk = P("M52 4L128 2L134 14L60 16Z", dkMouth) + P(jaw, B[0]) + P("M130.4 18.3C132.8 23.9 130.4 30.6 125.6 32.9C114.4 36.2 98.4 33.6 85.6 32C66 32 44 34 22 32L30 24C54 26 76 24 92 25.8C108 26.1 122.4 28.4 130.4 18.3Z", B[1]) + Sk("M64 28l3 4.5M77 27l2.5 5.5M90 27l1.5 5.5M103 27l.5 5.5M115 27l-1 5", B[2], 1.2, `opacity="0.8"`)
    + P("M113.6 10.5L112.4 22.8Q116 18.3 118.4 10.5ZM100 9.3L100 17.2Q102.8 13.8 104 9.9Z", "#FFFDF4") + P(skull, J[1]);
  // shade under the cheek and jaw line, light along the brow and the bridge of the nose
  sk += P("M-8 30C0 32 12 32 26 31C42 29 52 20 56 9C62 8 68 13 76 13C84 14 87.2 7 94.4 7.7C100.8 8.2 106.4 13.8 112.8 11.6C119.2 9.3 124 8.2 129.6 11.6C134.4 13.8 139.2 11.6 140 6C133.6 8.2 128.8 2.6 121.6 2.6C112.8 2.6 108 6 101.6 2.6C95.2 -2.2 88.8 -1.1 84 3.6C77.6 8.2 68 6 60 1C52 -2 50 6 44 12C36 20 18 22 -8 18Z", J[2])
    + P("M28 -51C40 -53 52 -54 61 -50C68 -47 72 -40 79.2 -36.6C85.6 -33.5 93.6 -33.7 101.6 -33.6C106.4 -37 112 -43.7 120 -43.7C128.8 -43.7 135.2 -37 136.8 -28C132 -35.8 125.6 -38.1 119.2 -37C112.8 -35.8 108 -29.1 101.6 -26.9C92 -24.8 82.4 -26.8 76 -31C66 -38 60 -44 48 -45C38 -46 30 -45 22 -42C16 -40 10 -36 4 -31C10 -42 18 -49 28 -51Z", J[4])
    + P("M60 -50.5C68 -47 72 -40 79.2 -36.6C85.6 -33.5 93.6 -33.7 101.6 -33.6C106.4 -37 112 -43.7 120 -43.7C127.2 -43.7 132.8 -39.2 135.6 -33C131.2 -39.2 125.6 -40.9 120 -40.3C112.8 -39.8 108 -33 101.6 -30.8C93.6 -29.4 85.6 -30.4 79.2 -33.5C71 -37.5 67 -45 60 -50.5Z", J[0]);
  // the bridge wrinkles, the muzzle's fold and the big flared nostril, curled like a cloud
  sk += Sk("M85.6 -31.4C84.8 -26.1 86.4 -21 89.6 -18.2M92.8 -30.9C92 -25.9 93.6 -20.7 96.8 -18.2M100 -30.2C99.6 -25.7 100.8 -21.3 103.2 -19", J[3], 1.7, `opacity="0.75"`)
    + P("M109.6 -22.4C108 -33.6 114.4 -41.4 122.4 -40.3C131.2 -39.2 136 -30.2 134.4 -20.2C132.8 -11.2 125.6 -9 120 -11.2C114.4 -12.3 110.4 -15.7 109.6 -22.4Z", J[4]) + P("M109.6 -22.4C110.4 -15.7 114.4 -12.3 120 -11.2C125.6 -9 132.8 -11.2 134.4 -20.2C129.6 -15.7 124 -15.7 119.2 -16.8C115.2 -17.9 112 -19 109.6 -22.4Z", J[2])
    + P("M120 -22.4C119.2 -29.1 124 -32.5 128 -30.2C132 -28 132.8 -21.3 129.6 -17.9C130.4 -22.4 128.8 -25.8 125.6 -25.8C123.2 -25.8 121.6 -23.5 120 -22.4Z", J[3]) + Sk("M115.2 -15.7C112 -20.2 112 -29.1 116.8 -33.6", J[3], 1.5, `opacity="0.6"`)
    + Sk("M140 6C133.6 8.2 128.8 2.6 121.6 2.6C112.8 2.6 108 6 101.6 2.6C95.2 -2.2 88.8 -1.1 84 3.6C77.6 8.2 68 6 60 1C56 -1 53 2 51 6", J[4], 2);
  // cheek: a round jowl with a few scales, and the frill behind the jaw
  let sc = ""; [[34, -8], [44, -14], [25, -16], [36, -22], [26, -1], [16, -8], [17, -24], [44, 0]].forEach(([x, y]) => { sc += `M${x} ${y - 5}q-8 .5 -8 5q0 4.5 8 5`; }); sk += Sk(sc, ln, 1.4, `opacity=".55"`);
  // the eye: a deep socket; under the lid is an amber eye for the moment it wakes
  const eye = P("M50 -27C54 -35 66 -38 77 -31C80 -28 80 -23 76 -20C68 -15 55 -17 50 -27Z", J[3])
    + `<g opacity="0" class="s-f-on s-dp-eye">${P("M53 -26.5C58 -33 68 -34.5 76 -28C73 -20 60 -18 53 -26.5Z", "#FFE9A8") + P(circ(66, -26.3, 5.6), "#F09A2C") + P(circ(66, -26.3, 3.8), "#F7BE4E") + P("M66 -31.5C68 -28 68 -24.5 66 -21C64 -24.5 64 -28 66 -31.5Z", "#2A1A22") + P(circ(67.8, -28.6, 1.3), "#FFFFFF")}</g>`
    + `<g class="s-dp-lid">${P("M51 -26.5C56 -36 69 -37 78.5 -29.5C78 -24 74 -19.5 67 -18.5C60 -17.5 54 -20.5 51 -26.5Z", J[1]) + P("M52 -27.5C57 -36 69 -37 78 -30C70 -33.5 60 -33 52 -27.5Z", J[4]) + Sk("M51 -26C55 -19.5 61 -17.5 67 -18.5C73 -19.5 77.5 -23.5 78.5 -29.5", ln, 2.6) + Sk("M55 -30C61 -34 69 -34.5 75 -31", J[2], 1.4)}</g>`;
  // the brow: three flames of gold over the eye, swept back
  const brow = lock([[83, -33], [68, -41], [50, -44], [28, -58]], 11, G[1], G[0]) + lock([[74, -35], [58, -40], [44, -38], [22, -44]], 9, G[1], G[0]) + lock([[86, -35], [77, -47], [62, -54], [48, -70]], 9, G[1], G[0]);
  const ear = P("M30 -30C20 -42 0 -46 -20 -62C-22 -44 -8 -22 18 -19C26 -19 31 -24 30 -30Z", J[2]) + P("M30 -30C20 -42 0 -46 -20 -62C-16 -46 2 -34 24 -26C28 -26 30 -28 30 -30Z", J[4]) + P("M20 -27C6 -31 -8 -42 -15 -52C-14 -40 -4 -27 14 -23C18 -23 20 -25 20 -27Z", F[2]);
  // beard and the frill behind the jaw, in gold
  const beard = [[[[46, 24], [38, 34], [26, 40], [8, 42]], 9], [[[58, 27], [52, 40], [40, 48], [24, 52]], 10], [[[72, 28], [68, 42], [58, 54], [44, 60]], 9]].map(([p, w]) => lock(p, w, G[1], G[0])).join("");
  const chin = [[[[117, 30], [119, 41], [114, 51], [118, 62]], 8], [[[124, 28], [129, 38], [126, 47], [132, 54]], 7], [[[108, 31], [109, 41], [102, 50], [104, 60]], 7]].map(([p, w]) => lock(p, w, G[1], G[0])).join("");
  const wh1 = taper([[127, -8], [146, -20], [168, -19], [182, -4], [200, 3], [215, -8]], t => 4.6 * Math.min(1, .3 + t * 9) * (1 - t * .85)), wh2 = taper([[121, -3], [112, 14], [94, 22], [80, 38], [80, 60], [64, 76]], t => 4.4 * Math.min(1, .3 + t * 9) * (1 - t * .85));
  return {far: antler(38, -47, .82, true) + maneFar, mid: maneMid, skull: sk + eye, near: ear + maneNear + antler(26, -47, 1, false) + brow, beard, chin, wh1: P(wh1, G[0]) + Sk("", G[2], 1), wh2: P(wh2, G[0])}; }

/* ---------- legs ---------- */
// a paw: four long toes with curved ivory claws, spread to grip; the wrist is at 0,0 and the toes point right
const TOES = [[[-4, 6], [2, 17], [2, 27], [-5, 46]], [[2, 5], [17, 14], [24, 26], [23, 46]], [[4, 0], [24, 2], [36, 11], [43, 30]], [[0, -7], [18, -14], [35, -12], [51, -1]]];
function paw(c, dk) { const J = c.jade; let o = P(taper([[-8, 4], [-20, 9], [-27, 20]], HORN(8, .6)), dk ? c.belly[2] : c.belly[1]) + P(taper([[-3, 1], [-14, 6]], () => 11) + circ(-14, 6, 5.5), dk ? J[3] : J[2]) + P(ell(-3, 0, 14, 13), dk ? J[3] : J[2]);
  TOES.slice().reverse().forEach(([a, b, d, e]) => { const m = [d[0] + (e[0] - d[0]) * .5 + (e[1] - d[1]) * .22, d[1] + (e[1] - d[1]) * .5 - (e[0] - d[0]) * .22], t = [a, b, d];
    o += P(taper([[d[0] - (m[0] - d[0]) * .3, d[1] - (m[1] - d[1]) * .3], m, e], HORN(10, .6)), dk ? c.belly[2] : c.belly[1]) + (dk ? "" : P(taper([[d[0] + .8, d[1] - .8], [m[0] + .9, m[1] - .6], e], HORN(4, .4)), c.belly[0]))
      + P(taper(t, () => 12) + circ(d[0], d[1], 6.6) + circ(b[0], b[1], 6.6), dk ? J[3] : J[2]) + P(taper(t.map(([x, y]) => [x + 1.4, y - 2]), () => dk ? 6 : 7.6) + circ(d[0] + 1.2, d[1] - 1.8, dk ? 3 : 4) + circ(b[0] + 1.2, b[1] - 1.8, dk ? 3 : 4.2), dk ? J[2] : J[1]); });
  return o + P(ell(-1, -2, 12, 10.5), dk ? J[2] : J[1]) + (dk ? "" : P(ell(3, -5.5, 7, 4), J[4])); }
// a limb from shoulder to elbow to wrist, muscled at the top, with a tuft of fire at the elbow and scales down the thigh
function limb(c, id, sh, el, wr, w, rot, o = {}) { const J = c.jade, dk = o.dk, k = w / 34, a = Math.atan2(wr[1] - el[1], wr[0] - el[0]), mid = [(sh[0] + el[0]) / 2 + (o.bx || 0), (sh[1] + el[1]) / 2 + (o.by || 0)], fm = [(el[0] + wr[0]) / 2, (el[1] + wr[1]) / 2 - 2 * k];
  const form = (f, dx, dy) => { const m = ([x, y]) => [x + dx, y + dy]; return taper([sh, mid, el].map(m), t => w * f * (1.25 - .5 * t)) + taper([el, fm, wr].map(m), t => w * f * (.8 - .24 * t)) + circ(el[0] + dx, el[1] + dy, w * f * .39) + circ(sh[0] + dx, sh[1] + dy, w * f * .62); };
  const bx = el[0] - Math.cos(a) * w * .1, by = el[1] - Math.sin(a) * w * .1, tuft = [.55, 0, -.5].map((q, i) => { const d = l => [bx - Math.cos(a + q * l) * w * l, by - Math.sin(a + q * l) * w * l]; return lock([d(.05), d(.5), d(.85), d(1.25 - i * .12)], 9 * k, dk ? c.red[2] : c.red[1], dk ? null : c.red[0]); }).join("");
  let s = ""; if (!dk) for (let i = 0; i < 4; i++) for (let j = 0; j < 2 + (i % 2); j++) { const t = .05 + i * .2, x = sh[0] + (el[0] - sh[0]) * t + (o.bx || 0) * .8 + (j - .5 - (i % 2) * .5) * w * .34 + 3 * k, y = sh[1] + (el[1] - sh[1]) * t + (o.by || 0) * .8; s += `M${PT(x - 5 * k, y - 2 * k)}q${n1(1 * k)} ${n1(6 * k)} ${n1(5 * k)} ${n1(6 * k)}q${n1(4 * k)} 0 ${n1(5 * k)} ${n1(-6 * k)}`; }
  const hand = `<g transform="translate(${PT(...wr)}) rotate(${rot}) scale(${n1((o.s || 1) * 100) / 100})"><use href="#${id}p${dk ? "d" : "w"}"/></g>`;
  return (o.sh ? `<g transform="translate(${n1(-w * .2)} ${n1(w * .26)})" opacity="${c.dk ? .5 : .4}">${P(taper([[lerp(el[0], wr[0], .3), lerp(el[1], wr[1], .3)], fm, wr], t => w * .7) + ell(wr[0] - w * .1, wr[1] + w * .34, w * .4, w * .5), c.rk[4])}</g>` : "") + tuft + P(form(1, 0, 0), dk ? J[3] : J[2]) + (dk ? P(form(.5, w * .08, -w * .14), J[2]) : P(form(.66, w * .08, -w * .12), J[1]) + P(taper([[el[0] + w * .3, el[1] - w * .24], [fm[0], fm[1] - w * .2], [wr[0], wr[1] - w * .13]], t => w * .16 * Math.sin(Math.PI * t) + .4), J[4]) + Sk(s, c.jline, 1.2, `opacity=".5"`)) + hand; }
const PEARL = (c, x, y, r, id) => P(circ(x, y, r * 2.4), `url(#${id}pg)`) + P(circ(x, y, r), `url(#${id}pl)`) + P(`M${PT(x - r * .62, y + r * .5)}A${n1(r * .82)} ${n1(r * .82)} 0 0 0 ${PT(x + r * .74, y + r * .3)}A${n1(r)} ${n1(r)} 0 0 1 ${PT(x - r * .62, y + r * .5)}Z`, "#FFFFFF", `opacity=".5"`) + P(ell(x + r * .3, y - r * .42, r * .3, r * .22), "#FFFFFF", `opacity=".95"`);

/* ---------- rock: granite pillars, split by upright joints, lit from the upper right ---------- */
const lerp = (a, b, t) => a + (b - a) * t;
function column(c, o) { const {x: [xl, xr], y, b: [bl, br], yb} = o, k = c.rk, w = xr - xl, u = o.u || 1;
  const edge = (xa, ya, xb, out) => { const p = [[xa, ya]]; for (let yy = ya + R(24, 50) * u; yy < yb - 20 * u; yy += R(34, 74) * u) { const x = lerp(xa, xb, (yy - ya) / (yb - ya)) + R(-3, 3) * u; p.push([x, yy]); if (R(0, 1) < .5) p.push([x + out * R(3, 8) * u, yy + R(2, 5) * u]); } p.push([xb, yb]); return p; };
  const L = edge(xl, y + R(12, 22) * u, bl, -1), Rr = edge(xr, y + R(7, 14) * u, br, 1), tl = [xl + R(5, 10) * u, y + R(2, 5) * u], tr = [xr - R(6, 12) * u, y + R(-1, 2) * u];
  const dv = o.div || .42, D = [[xl + w * dv, y + 1]]; for (let yy = y + R(20, 34) * u, i = 0; yy < yb; yy += R(30, 60) * u, i++) D.push([lerp(xl + w * dv, bl + (br - bl) * dv, (yy - y) / (yb - y)) + (i % 2 ? 1 : -1) * R(1, 5) * u, yy]); D.push([bl + (br - bl) * dv, yb]);
  const at = (E, yy) => { for (let i = 1; i < E.length; i++) if (E[i][1] >= yy) { const a = E[i - 1], q = E[i]; return lerp(a[0], q[0], (yy - a[1]) / ((q[1] - a[1]) || 1)); } return E[E.length - 1][0]; };
  let g = P(poly([tl, ...L].reverse().concat([tl, tr], Rr)), k[1]) + P(poly([...L].reverse().concat([tl], D)), k[2]);
  // facets: blocks between the joints, lit on the right side and deep on the left
  let lit = "", dp = "", ledge = "";
  for (let yy = y + R(4, 14) * u; yy < yb - 40 * u; yy += R(80, 140) * u) { const h = R(60, 120) * u, f = R(.3, .6), a = at(D, yy), z = at(Rr, yy), a2 = at(D, yy + h), z2 = at(Rr, yy + h); lit += poly([[lerp(a, z, f), yy + R(8, 22) * u], [lerp(a, z, .8), yy + R(0, 5) * u], [z - .5, yy + R(6, 14) * u], [z2 - .5, yy + h + R(-6, 14) * u], [lerp(a2, z2, f + R(-.05, .25)), yy + h - R(16, 40) * u]]); }
  for (let yy = y + R(20, 50) * u; yy < yb - 40 * u; yy += R(60, 120) * u) { const h = R(44, 90) * u, f = R(.35, .62), a = at(L, yy), z = at(D, yy), a2 = at(L, yy + h), z2 = at(D, yy + h); dp += poly([[a + .5, yy + R(0, 6) * u], [lerp(a, z, f), yy + R(8, 20) * u], [lerp(a2, z2, f + R(-.2, .08)), yy + h - R(10, 26) * u], [a2 + .5, yy + h + R(0, 10) * u]]); }
  // ledges break across the joints: a lit lip with a dark undercut
  for (let i = 0; i < (o.ledges == null ? 2 : o.ledges); i++) { const yy = lerp(y + 40 * u, yb - 60 * u, (i + R(.2, .8)) / (o.ledges || 2)), a = at(D, yy), z = at(Rr, yy), x1 = lerp(a, z, R(.1, .4)), x2 = lerp(a, z, R(.7, 1.04)); ledge += P(poly([[x1, yy + 1], [x2, yy + 2], [x2 - 6 * u, yy + 9 * u], [lerp(x1, x2, .4), yy + 6 * u]]), k[3], `opacity=".55"`) + P(poly([[x1 - 2, yy], [lerp(x1, x2, .5), yy - 3 * u], [x2 + 2, yy - 1], [x2, yy + 2.5 * u], [x1, yy + 2 * u]]), k[0]); }
  let cr = crack(D.slice(0, 6), 3.4 * u); const f2 = R(.62, .8); const cl2 = R(90, 170) * u; cr += crack([0, 1, 2, 3].map(i => { const yy = y + 5 * u + cl2 * i / 3; return [lerp(at(D, yy), at(Rr, yy), f2) + R(-2, 2) * u, yy]; }), 2.6 * u);
  const f3 = R(.3, .6), ys = R(y + 60 * u, yb - 160 * u); cr += taper([0, 1, 2].map(i => { const yy = ys + i * 34 * u; return [lerp(at(L, yy), at(D, yy), f3) + R(-3, 3) * u, yy]; }), t => (2.4 * Math.sin(Math.PI * t) + .3) * u);
  return mini(g + P(dp, k[3], `opacity=".6"`) + P(lit, k[0], `opacity=".72"`) + ledge + P(cr, k[3]) + P(poly([tl, tr, [xr, Rr[0][1]], [xr - w * .3, y + 6 * u], [xl + w * .3, y + 7 * u], [xl, L[0][1]]]), k[0], `opacity=".8"`), 0); }

const crack = (p, w) => { const n = p.length - 1; return poly(p.map(([x, y], i) => [x - w * (1 - i / n) / 2, y]).concat(p.slice(0, n).reverse().map(([x, y], i) => [x + w * (1 - (n - 1 - i) / n) / 2 + .2, y]))); };

/* ---------- pines: the flat-topped pines of the granite peaks ---------- */
const pad = (c, x, y, rx, ry) => { const n = Math.max(4, Math.round(rx / ry * 1.6)), top = [], q = (k, dy) => { let d = `M${PT(x - rx * k, y + dy)}`; for (let i = 1; i <= n; i++) { const t0 = -1 + 2 * (i - 1) / n, t1 = -1 + 2 * i / n, e = t => Math.pow(1 - t * t, .5) * ry * k; d += `Q${PT(x + rx * k * (t0 + t1) / 2 + top[i - 1][0], y + dy - e((t0 + t1) / 2) - ry * .42 * top[i - 1][1] * k)} ${PT(x + rx * k * t1, y + dy - e(t1) * .86)}`; } return d; };
  for (let i = 0; i < n; i++) top.push([R(-2, 2) * ry / 10, R(.7, 1.4)]);
  let nd = ""; for (let i = 0; i < n + 2; i++) { const t = -.86 + 1.72 * i / (n + 1); nd += `L${PT(x + rx * -t - rx * .05, y + ry * .22 + R(0, .14) * ry)}L${PT(x + rx * -t - rx * .1, y + ry * .02)}`; }
  return P(q(1, 0) + `${nd}Z`, c.pine[2]) + P(q(.9, -ry * .16) + `Q${PT(x, y + ry * .1)} ${PT(x - rx * .9, y - ry * .16)}Z`, c.pine[1]) + P([...Array(Math.max(2, Math.round(n * .55)))].map((_, i, a) => { const t = lerp(-.45, .72, i / (a.length - 1 || 1)) + R(-.06, .06), w = rx * R(.16, .24), yy = y - Math.sqrt(1 - t * t) * ry * .72 - ry * .18; return `M${PT(x + rx * t - w, yy + ry * .3)}q${n1(w * .9)} ${n1(-ry * .62)} ${n1(w * 2)} ${n1(ry * .04)}q${n1(-w)} ${n1(-ry * .1)} ${n1(-w * 2)} ${n1(-ry * .04)}Z`; }).join(""), c.pine[0]); };
const wood = (c, pts, a, b) => P(taper(pts, HORN(a, b)), c.bark[1]) + P(taper(pts.map(([x, y]) => [x + a * .16, y - a * .06]), HORN(a * .46, b * .4)), c.bark[0]);
// three trees: one leaning out over the drop, one upright, one old and wind-bent
const PINES = c => [
  wood(c, [[0, 2], [3, -14], [-3, -28], [8, -44], [26, -54]], 6.4, 2.4) + wood(c, [[1, -20], [-12, -26], [-24, -25]], 3.4, 1.4) + wood(c, [[4, -38], [2, -54], [8, -64]], 3, 1.2) + pad(c, -26, -27, 21, 7.5) + pad(c, 14, -46, 16, 6) + pad(c, 12, -65, 22, 8) + pad(c, 40, -56, 29, 9),
  wood(c, [[0, 2], [-2, -18], [3, -36], [-1, -58]], 6, 1.8) + wood(c, [[0, -22], [14, -28], [22, -27]], 3, 1.2) + wood(c, [[1, -34], [-14, -40], [-22, -39]], 3, 1.2) + pad(c, 22, -28, 19, 6.5) + pad(c, -22, -41, 21, 7) + pad(c, 10, -50, 17, 6) + pad(c, -3, -63, 19, 8),
  wood(c, [[0, 3], [8, -10], [4, -24], [18, -36], [42, -38], [60, -46]], 8, 2) + wood(c, [[12, -32], [6, -46], [14, -56]], 3.6, 1.3) + wood(c, [[34, -38], [46, -28], [58, -27]], 3.4, 1.2) + pad(c, 58, -27, 20, 6.5) + pad(c, 30, -44, 17, 6) + pad(c, 14, -58, 25, 8.5) + pad(c, 66, -48, 31, 9.5)];

/* ---------- the sea of clouds ---------- */
// one crest: a row of billows of every size along a rising and falling line; o.f(t) is its height along the way
function crest(id, x0, x1, yb, f, r, fill, o = {}) { const cs = []; for (let x = x0; x < x1;) { const t = (x - x0) / (x1 - x0), h = Math.max(0, f(t)), q = lerp(r[0], r[1], Math.pow(R(0, 1), 1.7)) * (.7 + .3 * Math.min(1, h / (o.hm || 70))); cs.push([x, yb - h + q * .55, q]); x += Math.max(r[0] * .8, q * R(.8, 1.15)); }
  const yAt = (i, x) => { const [cx, cy, q] = cs[i], dx = Math.min(q, Math.abs(x - cx)); return cy - Math.sqrt(q * q - dx * dx); };
  const top = x => { let b = -1, by = yb; cs.forEach((q, i) => { if (Math.abs(x - q[0]) < q[2]) { const y = yAt(i, x); if (y < by) { by = y; b = i; } } }); return b; };
  let d = "", cur = -1, from = 0; const X0 = x0 - r[1], X1 = x1 + r[1]; for (let x = X0; x <= X1; x += 1.5) { const i = top(x); if (i === cur) continue;
    if (cur >= 0) { const q = cs[cur], e = Math.min(x, q[0] + q[2]); if (e - from > 1) d += `A${n1(q[2])} ${n1(q[2])} 0 0 1 ${PT(e, yAt(cur, e))}`; if (i < 0) d += "L" + PT(e, yb); }
    if (i >= 0) { const y = yAt(i, x); d += cur < 0 ? (d ? "L" : "M") + PT(x, yb) + "L" + PT(x, y) : Math.abs(yAt(cur, x) - y) > 2 ? "L" + PT(x, y) : ""; }
    cur = i; from = x; }
  if (cur >= 0) d += `L${PT(X1, yb)}`; d += "Z";
  return mini(P(d, `url(#${id}${fill})`), 0); }
// a bank of cloud: big heaped masses, each edged with small billows, in rows; every row's white crests stand against the
// shaded foot of the row behind it. m: the masses [middle 0..1, half width, height]
const bank = (id, x0, x1, yb, m, r, fill, rows = 3) => { const w = x1 - x0; return [1, .7, .42, .22].slice(0, rows).map((k, i) => { const big = [];
    m.forEach(([c, hw, h]) => { const n = i ? 3 : 2 + (hw * w > 60 ? 1 : 0); for (let j = 0; j < n; j++) { const q = R(.42, .72) * Math.min(hw * w, h * k * .9 + 14); big.push([x0 + c * w + (j - (n - 1) / 2) * hw * w * .72 + R(-6, 6) + i * R(-16, 16), yb - h * k * (1 - Math.abs(j - (n - 1) / 2) * R(.14, .34)) + q, q]); } });
    const f = t => { const x = x0 + t * w; let y = yb - 14 * k; big.forEach(([cx, cy, q]) => { const d = Math.abs(x - cx); y = Math.min(y, cy - q + (d < q ? q * (1 - Math.sqrt(1 - .8 * d * d / q / q)) : q * .55 + (d - q) * 1.1)); }); const e = Math.min(1, t * 8, (1 - t) * 8); return (yb - y) * e * (2 - e); };
    return crest(id, x0 - 6, x1 + 6, yb, f, [r[0], r[1] * (1 - i * .12)], fill); }).join(""); };
const hump = (...k) => t => k.reduce((s, [c, w, h]) => s + h * Math.exp(-Math.pow((t - c) / w, 2)), 0);
// thin mist: a long blade that fades at both ends
const mist = (id, x, y, w, h, op = 1) => P(ell(x, y, w * .46, h * .8), `url(#${id}ms)`, `opacity="${op}"`) + blade(id, x + w * .06, y - h * .1, w * .8, h * .5, op);
const blade = (id, x, y, w, h, op) => P(`M${PT(x - w / 2, y)}C${PT(x - w * .3, y - h * .5)} ${PT(x - w * .1, y - h * .2)} ${PT(x + w * .06, y - h * .5)}C${PT(x + w * .2, y - h * .8)} ${PT(x + w * .34, y - h * .3)} ${PT(x + w / 2, y)}C${PT(x + w * .28, y + h * .4)} ${PT(x + w * .08, y + h * .2)} ${PT(x - w * .1, y + h * .5)}C${PT(x - w * .26, y + h * .6)} ${PT(x - w * .36, y + h * .3)} ${PT(x - w / 2, y)}Z`, `url(#${id}mist)`, `opacity="${op}"`);

/* ---------- the stair: one way up. Lanes lie one behind the other, straight up the page by LN: a flight comes in on the front lane of a
   landing, you turn on its far half, and the next flight leaves from the lane behind. One rail runs up a flight and round its landing ---------- */
const LN = 7.5, RH = 12.5;   // depth of a lane and height of the rail, in units of u
const rails = (c, runs, u) => { let hi = "", lo = "", post = "", cap = ""; runs.forEach(([ps, posts]) => { hi += "M" + ps.map(p => PT(p[0], p[1] - RH * u)).join("L"); lo += "M" + ps.map(p => PT(p[0], p[1] - RH * .5 * u)).join("L"); posts.forEach(([x, y, k]) => { const w = (k || 1) * .95 * u; post += rect(x - w, y - RH * u - (k > 1 ? 2 * u : 0), 2 * w, RH * u + (k > 1 ? 2 * u : 0)); if (k > 1) cap += circ(x, y - (RH + 3.2) * u, 1.7 * u); }); });
  return `<path d="${lo}" stroke="${c.wood[1]}" fill="none" stroke-width="${n1(1.1 * u)}"/>` + P(post, c.wood[1]) + `<path d="${hi}" stroke="${c.wood[0]}" fill="none" stroke-width="${n1(1.9 * u)}"/>` + P(cap, c.gold[1]); };
// the steps: from [x1, y1] on one landing to the edge [x2, y2] of the next. The stone under them is cut level where it stands on the landing
function flight(c, [x1, y1], [x2, y2], u) { const S = c.stone, n = Math.max(2, Math.round(Math.abs(y2 - y1) / (4.6 * u))), dx = (x2 - x1) / n, dy = (y2 - y1) / n, th = 8 * u, m = Math.abs(dy / dx), d = Math.sign(dx); let tr = "", nose = "", fr = `M${PT(x1, y1)}`;
  for (let i = 0; i < n; i++) { const x = x1 + dx * i, y = y1 + dy * (i + 1); tr += rect(Math.min(x, x + dx), y - LN * u, Math.abs(dx), LN * u); nose += seg(x, y + .6 * u, x + dx, y + .6 * u); fr += `V${n1(y)}H${n1(x + dx)}`; }
  fr += `V${n1(y2 + th)}L${PT(x1 + d * th / m, y1)}Z`;
  return P(tr, S[0]) + P(fr, S[2]) + P(poly([[x1 + d * th / m, y1], [x2, y2 + th], [x2, y2 + th - 2 * u], [x1 + d * (th - 2 * u) / m, y1]]), S[3], `opacity=".6"`) + Sk(nose, S[1], 1.3 * u); }
// a landing at a turn, two lanes deep, flagged; it stands on a shoulder of the rock
function landing(c, id, [x, y], w, dir, u, o = {}) { const S = c.stone, k = c.rk, X = x + dir * w, a = Math.min(x, X), e = Math.max(x, X), dp = (o.lanes || 2) * LN * u, q = t => lerp(a, e, t), v = 1.6 * u; let b = "";
  if (o.rock !== 0) b += P(poly([[a - 2 * u, y + 4 * u], [e + 2 * u, y + 4 * u], [q(.98), y + 13 * u], [q(.84), y + 19 * u], [q(.74), y + 31 * u], [q(.5), y + 42 * u], [q(.34), y + 28 * u], [q(.12), y + 17 * u]]), k[2]) + P(poly([[q(.52), y + 4 * u], [e + 2 * u, y + 4 * u], [q(.98), y + 13 * u], [q(.84), y + 19 * u], [q(.74), y + 31 * u], [q(.6), y + 24 * u]]), k[1]) + P(poly([[a - 2 * u, y + 4 * u], [e + 2 * u, y + 4 * u], [q(.99), y + 11 * u], [q(.03), y + 11 * u]]), k[3], `opacity=".6"`);
  b += P(rect(a, y - dp, e - a, dp), S[0]) + Sk([.3, .62].map(t => seg(q(t), y - dp, q(t), y)).join("") + (o.lanes === 1 ? "" : seg(a, y - dp / 2, e, y - dp / 2)), S[1], .9 * u) + P(rect(a, y - dp, e - a, 1.6 * u), S[1]) + P(rect(a - v / 2, y, e - a + v, 6.5 * u), S[2]) + P(rect(a - v, y, e - a + 2 * v, 2.2 * u), S[1]);
  return b + (o.lamp === 0 ? "" : lamp(c, id, X - dir * 6 * u, y - dp + 3 * u, .56 * u)); }
// a level walk along the rock from [x, y] to the foot of the first flight
const walk = (c, [x, y], x2, u) => P(rect(x, y - LN * u, x2 - x, LN * u), c.stone[0]) + Sk([.2, .4, .6, .8].map(t => seg(lerp(x, x2, t), y - LN * u, lerp(x, x2, t), y)).join(""), c.stone[1], .9 * u) + P(rect(x, y, x2 - x, 6.5 * u), c.stone[2]) + P(rect(x, y, x2 - x, 2.2 * u), c.stone[1]) + P(poly([[x + 2, y + 6.5 * u], [x2 + 14 * u, y + 6.5 * u], [x2, y + 12 * u], [lerp(x, x2, .5), y + 10 * u], [x + 8, y + 13 * u]]), c.rk[3], `opacity=".6"`);
// from a foot [x, y] up through the turns [[x, y, landing width (0: the turn is out of sight), landing options]]; "from": where a walk
// leads in. Drawn from the top down, so each flight stands in front of the one that leaves behind it
function stair(c, id, foot, turns, u, from) { const f = []; let p = foot; turns.forEach(t => { const d = Math.sign(t[0] - p[0]); f.push({a: p, b: t, d}); p = [t[0] + d * t[2] * .44, t[1] - LN * u]; });
  let o = P(f.map(({a, b}) => poly([[a[0], a[1] - LN * u], [a[0], a[1] - 17 * u], [b[0], b[1] - 17 * u], [b[0], b[1] - LN * u]])).join(""), c.rk[3], `opacity=".3"`); const L = i => f[i] && f[i].b[2] ? landing(c, id, f[i].b, f[i].b[2], f[i].d, u, f[i].b[3]) : "";
  o += L(f.length - 1); for (let i = f.length - 1; i >= 0; i--) { const {a, b, d} = f[i], w = b[2]; o += (i ? L(i - 1) : from ? walk(c, [from, a[1]], a[0], u) : "") + flight(c, a, b, u);
    const line = [], ps = [], n = Math.max(1, Math.round(Math.abs(b[0] - a[0]) / (17 * u))); if (!i && from) { line.push([from, a[1]]); const k = Math.round((a[0] - from) / (17 * u)); for (let j = 0; j < k; j++) ps.push([lerp(from, a[0], j / k), a[1]]); }
    line.push(a, [b[0], b[1]]); ps.push([a[0], a[1], 1.3]); for (let j = 1; j < n; j++) ps.push([lerp(a[0], b[0], j / n), lerp(a[1], b[1], j / n)]);
    if (w) { const X = b[0] + d * (w - 1.2 * u); line.push([X, b[1]]); ps.push([b[0], b[1], 1.3], [b[0] + d * w / 2, b[1]], [X, b[1], 1.3]); }
    o += rails(c, [[line, ps]], u); }
  return o; }
// a stone lamp: foot, shaft, light box with a round opening, a cap with turned-up corners
const lamp = (c, id, x, y, s) => `<g transform="translate(${PT(x, y)}) scale(${n1(s * 100) / 100})">${P(`M-8 0L-6.5 -5H6.5L8 0ZM-3.2 -5L-2.6 -19H2.6L3.2 -5ZM-7.5 -19L-6 -23H6L7.5 -19Z`, c.stone[2])}${P(rect(-5.5, -34, 11, 11), c.stone[1])}${P(rect(1.5, -34, 4, 11), c.stone[0])}${P(rect(-3.2, -32.4, 6.4, 8), c.lamp)}${P(`M-11 -33Q-6 -35.5 -3 -41H3Q6 -35.5 11 -33L9 -32H-9Z`, c.stone[2])}${P(`M0 -41H3Q6 -35.5 11 -33L9 -32H2Z`, c.stone[1])}${P(circ(0, -43, 2.4), c.stone[1])}</g>` + P(circ(x, y - 28 * s, 26 * s), `url(#${id}lg)`, `opacity="${c.dk ? .9 : .4}"`);

/* ---------- buildings: tiled roofs, brackets, columns ---------- */
const bal = (x, y, w, h, col, t, gap) => `<path d="M${PT(x, y)}h${n1(w)}" stroke="${col}" stroke-width="${h}" stroke-linecap="butt" stroke-dasharray="${t} ${n1((gap - t) * 100) / 100}"/>`;   // a row of balusters
// a hipped roof: eaves that sweep up at the corners, rows of round tiles, a gold edge, rafters in the shade beneath
function roof(c, x, y, w, tw, h, o = {}) { const u = o.u || 1, F = c.roof, G = c.gold, m = w / 2, t2 = tw / 2, up = (o.up || 9) * u, k = 30 * u, X = v => n1(x + v), Y = v => n1(y + v);
  const eave = dy => `M${X(-m)} ${Y(-up + dy)}Q${X(-m + k * .55)} ${Y(dy)} ${X(-m + k)} ${Y(dy)}H${X(m - k)}Q${X(m - k * .55)} ${Y(dy)} ${X(m)} ${Y(-up + dy)}`;
  const hipR = `C${X(m - 10 * u)} ${Y(-up + 1)} ${X(t2 + (m - t2) * .42)} ${Y(-h * .42)} ${X(t2)} ${Y(-h)}`, hipL = `C${X(-t2 - (m - t2) * .42)} ${Y(-h * .42)} ${X(-m + 10 * u)} ${Y(-up + 1)} ${X(-m)} ${Y(-up)}`;
  const ey = q => { const a = Math.abs(q); return a > m - k ? -up * Math.pow((a - m + k) / k, 1.7) : 0; };
  // (the rafters and the round tile ends are dashes along the eave's own line)
  const n = Math.round(w / (8.4 * u)), dash = (d, col, wd, da, cap, cut) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${n1(wd)}" stroke-dasharray="${da}"${cap ? "" : ` stroke-linecap="butt"`}${cut ? ` stroke-dashoffset="${n1(cut)}"` : ""}/>`;
  let rib = ""; for (let i = 1; i < n; i++) { const t = -1 + 2 * i / n, bx = t * (m - 5 * u), tx = t * t2; rib += `M${PT(x + tx, y - h + 1)}Q${PT(x + lerp(tx, bx, .42), y - h * .36)} ${PT(x + bx, y + ey(bx) - 1)}`; }
  const raf = dash(eave(4.4 * u), G[2], 4 * u, `${n1(2.6 * u)} ${n1(3.4 * u)}`), cap = dash(eave(.2 * u), F[0], 3.8 * u, `0 ${n1((w - 10 * u) / n * 100) / 100}`, true, -5 * u);
  return P(eave(3 * u) + `L${X(m - 16 * u)} ${Y(8 * u)}H${X(-m + 16 * u)}Z`, c.wood[2]) + raf + P(eave(0) + hipR + `H${X(-t2)}` + hipL + "Z", F[1])
    + P(`M${X(-m)} ${Y(-up)}Q${X(-m + k * .55)} ${Y(0)} ${X(-m + k)} ${Y(0)}H${X(-m * .3)}Q${X(-m * .22)} ${Y(-h * .5)} ${X(-t2 * .3)} ${Y(-h)}H${X(-t2)}` + hipL + "Z", F[2], `opacity=".62"`)
    + P(`M${X(m)} ${Y(-up)}Q${X(m - k * .55)} ${Y(0)} ${X(m - k)} ${Y(0)}H${X(m * .46)}Q${X(m * .3)} ${Y(-h * .5)} ${X(t2 * .5)} ${Y(-h)}H${X(t2)}C${X(t2 + (m - t2) * .42)} ${Y(-h * .42)} ${X(m - 10 * u)} ${Y(-up + 1)} ${X(m)} ${Y(-up)}Z`, F[0], `opacity=".55"`)
    + Sk(rib, F[2], 1.3 * u, `opacity=".6"`) + Sk(eave(1.6 * u), G[1], 2.6 * u) + cap
    + Sk(`M${X(-t2)} ${Y(-h)}` + hipL, F[2], 3 * u) + Sk(`M${X(m)} ${Y(-up)}` + hipR, F[0], 3 * u)
    + P(`M${X(-m + 3 * u)} ${Y(-up - 1)}q${n1(-6 * u)} ${n1(-3 * u)} ${n1(-8 * u)} ${n1(-9 * u)}q${n1(-1 * u)} ${n1(8 * u)} ${n1(6 * u)} ${n1(12 * u)}ZM${X(m - 3 * u)} ${Y(-up - 1)}q${n1(6 * u)} ${n1(-3 * u)} ${n1(8 * u)} ${n1(-9 * u)}q${n1(1 * u)} ${n1(8 * u)} ${n1(-6 * u)} ${n1(12 * u)}Z`, G[1])
    + (tw ? P(rect(x - t2 - 2 * u, y - h - 4 * u, tw + 4 * u, 5 * u), F[2]) + P(rect(x - t2 - 2 * u, y - h - 4.5 * u, tw + 4 * u, 1.8 * u), G[1]) : ""); }
// bracket sets under the eaves: stacked blocks and arms, painted jade, on a red beam with gold ends
const brackets = (c, x, y, w, h, n) => { let a = "", d = "", g = ""; const st = w / n; for (let i = 0; i < n; i++) { const q = x - w / 2 + st * (i + .5), k = st * .42; a += `M${PT(q - k, y - h)}H${n1(q + k)}L${PT(q + k * .5, y - h * .55)}H${n1(q - k * .5)}Z`; d += rect(q - k * .62, y - h * .55, k * 1.24, h * .22); g += rect(q - k * .28, y - h * .34, k * .56, h * .34); }
  return P(rect(x - w / 2, y - h, w, h), c.wood[2]) + P(a, c.roof[0]) + P(d, c.gold[1]) + P(g, c.roof[1]); };
const post = (c, x, y, w, h, base = true) => P(rect(x - w / 2, y - h, w, h), c.wood[1]) + P(rect(x + w * .08, y - h, w * .3, h), c.wood[0]) + (base ? P(rect(x - w * .8, y - w * .5, w * 1.6, w * .5), c.stone[2]) + P(rect(x, y - w * .5, w * .8, w * .5), c.stone[1]) : "");
// a lattice window: paper behind a grid of thin bars (the paper glows at night)
const lattice = (c, x, y, w, h) => { let g = ""; const n = Math.max(2, Math.round(w / 5)), m = Math.max(2, Math.round(h / 6)); for (let i = 1; i < n; i++) g += seg(x + w * i / n, y, x + w * i / n, y + h); for (let j = 1; j < m; j++) g += seg(x, y + h * j / m, x + w, y + h * j / m); return P(rect(x - 1.6, y - 1.6, w + 3.2, h + 3.2), c.wood[2]) + P(rect(x, y, w, h), c.pane) + Sk(g, c.wood[2], .9, `opacity=".8"`); };
const lantern = (c, id, x, y, s, st = "") => `<g transform="translate(${PT(x, y)})">${AN("s-sway", (c.dk ? P(circ(0, 15 * s, 30 * s), `url(#${id}lg)`) : "") + Sk(`M0 0V${n1(7 * s)}`, c.gold[2], 1) + P(ell(0, 15 * s, 8 * s, 8.6 * s), c.wood[1]) + P(ell(1.5 * s, 14.6 * s, 5.2 * s, 8.2 * s), c.wood[0]) + P(ell(2 * s, 14.4 * s, 2.2 * s, 7.6 * s), c.red[0]) + P(rect(-4 * s, 5.4 * s, 8 * s, 2.4 * s) + rect(-4 * s, 22.2 * s, 8 * s, 2.4 * s), c.gold[1]) + Sk(`M${n1(-1.5 * s)} ${n1(25 * s)}v${n1(6 * s)}M${n1(1.5 * s)} ${n1(25 * s)}v${n1(6 * s)}`, c.gold[1], 1 * s) + (c.dk ? P(ell(2 * s, 15 * s, 3.4 * s, 6 * s), c.lamp, `opacity=".7"`) : ""), `--a:4deg;${st}`)}</g>`;

/* the three-storey temple. Foot of its stone base at 0,0; 300 high */
function pagoda(c, id) { const S = c.stone, Wd = c.wood, G = c.gold, WL = c.wall; let o = "";
  // the stone base: a moulded plinth with steps up the middle and a red rail along the top
  o += P(rect(-112, -5, 224, 5), S[2]) + P(rect(-106, -15, 212, 10), S[1]) + P(rect(40, -15, 66, 10), S[0]) + P(rect(-110, -19, 220, 5), S[0]) + P(rect(-110, -15, 220, 1.6), S[2]) + Sk([-90, -72, -54, 54, 72, 90].map(x => seg(x, -13, x, -5)).join(""), S[2], 1);
  let bars = rect(-108, -32, 82, 2.4) + rect(26, -32, 82, 2.4) + rect(-108, -25, 82, 1.6) + rect(26, -25, 82, 1.6);
  const rail = P(bars, Wd[0]) + bal(-106, -26, 82, 12, Wd[0], 2.2, 9.6) + bal(28, -26, 82, 12, Wd[0], 2.2, 9.6) + P([-108, -26, 26, 108].map(x => rect(x - 2, -35, 4, 16) + circ(x, -36, 2.4)).join(""), Wd[1]);
  const storey = (y, w, h, np, door) => { let s = P(rect(-w / 2, y - h, w, h), WL[0]) + P(rect(-w / 2, y - h, w * .34, h), WL[1]) + P(rect(-w / 2, y - h, w, h * .16), WL[2], `opacity=".75"`) + P(rect(-w / 2, y - 5, w, 5), Wd[2]); const bw = w / np;
    for (let i = 0; i < np; i++) { const x0 = -w / 2 + bw * i + 6, ww = bw - 12; if (door && i === (np - 1) / 2) continue; s += lattice(c, x0, y - h * .76, ww, h * .52); }
    if (door) { const dw = 17, dh = h * .82; s += P(rect(-dw - 3, y - dh - 3, dw * 2 + 6, dh + 3), Wd[2]) + P(rect(-dw, y - dh, dw * 2, dh), c.door[0]) + P(`M-8 ${y}V${n1(y - dh * .62)}H8V${y}Z`, c.door[1]) + P(ell(0, y - dh * .3, 4.5, 6), c.lamp, `opacity=".9"`) + P(`M${-dw} ${n1(y - dh)}L-9.5 ${n1(y - dh + 4)}V${n1(y - 2.5)}L${-dw} ${y}Z`, Wd[1]) + P(`M${dw} ${n1(y - dh)}L9.5 ${n1(y - dh + 4)}V${n1(y - 2.5)}L${dw} ${y}Z`, Wd[0]) + P([.3, .5, .7].map(q => circ(-13, y - dh * q, 1.1) + circ(13, y - dh * q, 1.1)).join(""), G[1]) + P(rect(-dw - 3, y - 2.5, dw * 2 + 6, 2.5), S[2]); }
    for (let i = 0; i <= np; i++) s += post(c, -w / 2 + bw * i + (i ? (i === np ? -3 : 0) : 3), y, 6.4, h, y > -40);
    return s + P(rect(-w / 2 - 3, y - h - 1, w + 6, 6), Wd[0]) + P(rect(-w / 2 - 3, y - h + 3.4, w + 6, 1.6), Wd[2]) + P([...Array(np)].map((_, i) => rect(-w / 2 + bw * (i + .5) - 8, y - h + .2, 16, 3)).join(""), c.roof[0]) + P([...Array(np)].map((_, i) => rect(-w / 2 + bw * (i + .5) - 2.5, y - h + .2, 5, 3)).join(""), G[0]); };
  const balcony = (y, w) => { return P(rect(-w / 2 - 3, y - 2, w + 6, 4), Wd[2]) + bal(-w / 2, y - 5, w, 10, Wd[0], 1.8, (w - 1.8) / Math.round(w / 8)) + P(rect(-w / 2 - 2, y - 11, w + 4, 2.2), Wd[0]); };
  o += storey(-19, 156, 48, 5, true) + brackets(c, 0, -67, 166, 10, 11) + roof(c, 0, -79, 216, 116, 27);
  o += rail + P(`M-22 0H22L18 -19H-18Z`, S[1]) + P([0, 1, 2, 3].map(i => `M${n1(-22 + i)} ${n1(-i * 4.75)}h${n1(44 - i * 2)}l-.6 -2.2h${n1(-42.8 + i * 2)}Z`).join(""), S[0]) + P(`M-27 0L-21 -21H-17L-22 0ZM27 0L21 -21H17L22 0Z`, S[2]);
  o += storey(-106, 118, 36, 5) + balcony(-106, 134) + brackets(c, 0, -142, 128, 9, 9) + roof(c, 0, -153, 170, 86, 24);
  o += storey(-177, 84, 30, 3) + balcony(-177, 98) + brackets(c, 0, -207, 92, 8, 7) + roof(c, 0, -217, 132, 26, 34);
  // name board with one word on it, "mountain"
  o += P(rect(-17, -76, 34, 17), G[2]) + P(rect(-16, -76, 32, 15.5), G[1]) + P(rect(-13.5, -73.5, 27, 10.5), c.roof[2]) + Sk("M0 -72V-65M-6 -69V-65H6V-69", G[0], 1.6);
  // the finial: lotus seat, nine rings growing smaller, a flame round the pearl
  o += P("M-15 -254H15L12 -249H-12ZM-10 -262Q0 -268 10 -262L13 -254H-13Z", G[2]) + P("M0 -266Q6 -265 10 -262L13 -254H1Z", G[1]) + P(rect(-1.6, -296, 3.2, 32), G[2]) + [0, 1, 2, 3, 4, 5].map(i => P(ell(0, -268 - i * 4.4, 8.4 - i * 1.05, 1.9), i % 2 ? G[1] : G[0])).join("")
    + P("M0 -311C5 -305 7 -301 5.5 -297C4.5 -294 2 -293 0 -293C-2 -293 -4.5 -294 -5.5 -297C-7 -301 -3 -303 0 -311Z", G[1]) + P(circ(0, -298.4, 3), "#FFFFFF");
  if (c.dk) o += P(ell(0, -44, 96, 44), `url(#${id}lg)`, `opacity=".75"`) + P(ell(0, -124, 74, 34), `url(#${id}lg)`, `opacity=".6"`) + P(ell(0, -192, 54, 28), `url(#${id}lg)`, `opacity=".5"`);
  return o + [[-92, -80], [92, -80], [-70, -154], [70, -154]].map(([x, y], i) => lantern(c, id, x, y, .8, `animation-duration:${[3, 3.4, 2.8, 3.2][i]}s;animation-delay:-${i * .7}s`)).join(""); }

/* an open pavilion with the temple's bronze bell. Foot at 0,0; 74 high */
const bellHouse = (c, id) => P("M-25 0L-23 -6H23L25 0Z", c.stone[2]) + P(rect(-23, -8, 46, 3), c.stone[0]) + P(rect(-12, -42, 3, 34) + rect(9, -42, 3, 34), c.wood[2]) + post(c, -17, -8, 4.6, 36) + post(c, 17, -8, 4.6, 36) + P(rect(-20, -45, 40, 4), c.wood[0]) + brackets(c, 0, -44, 42, 5, 6) + roof(c, 0, -51, 68, 14, 19, {u: .72})
  + P(circ(0, -73, 2.6) + rect(-1.2, -75, 2.4, 5), c.gold[1]) + `<g transform="translate(0 -42)">${AN("s-sway", Sk("M0 0V5", c.ink, 1.4) + P("M-8.5 24C-8.5 12 -7.5 5 0 5C7.5 5 8.5 12 8.5 24Z", c.gold[2]) + P("M0 5C7.5 5 8.5 12 8.5 24H1C3 18 3 10 0 5Z", c.gold[1]) + P(rect(-9.5, 23, 19, 3), c.gold[1]) + Sk("M-8 15H8.5M-7.5 12.5H8", c.gold[0], .8), "--a:3deg;animation-duration:4s")}</g>`;

/* a plum tree in flower. Foot at 0,0; about 110 high */
function plum(c) { const p = (x, y, r) => { const n = 7; let d = "", a0 = R(0, 1); for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, b = a0 + (i + 1) / n * 6.283, m = (a + b) / 2, q = r * R(1.25, 1.45); d += (i ? "" : `M${PT(x + Math.cos(a) * r, y + Math.sin(a) * r * .82)}`) + `Q${PT(x + Math.cos(m) * q, y + Math.sin(m) * q * .82)} ${PT(x + Math.cos(b) * r, y + Math.sin(b) * r * .82)}`; } return d + "Z"; };
  const cl = [[-34, -62, 13], [-20, -78, 15], [2, -90, 15], [22, -80, 14], [40, -68, 12], [-46, -48, 10], [8, -70, 12], [50, -52, 9], [-6, -60, 9]]; let o = wood(c, [[0, 2], [4, -18], [-6, -34], [0, -56], [-4, -78]], 8, 2) + wood(c, [[-4, -30], [-20, -44], [-34, -52], [-48, -48]], 4.4, 1.4) + wood(c, [[-1, -44], [16, -56], [30, -62], [48, -54]], 4.4, 1.4) + wood(c, [[14, -55], [18, -70], [28, -80]], 2.6, 1);
  o += P(cl.map(([x, y, r]) => p(x, y, r)).join(""), c.plum[2]) + P(cl.map(([x, y, r]) => p(x + r * .16, y - r * .2, r * .78)).join(""), c.plum[1]) + P(cl.map(([x, y, r]) => p(x + r * .32, y - r * .42, r * .42)).join(""), c.plum[0]);
  let f = "", g = ""; for (let i = 0; i < 15; i++) { const [x, y, r] = cl[i % 9], a = R(0, 6.3), q = r * R(.3, .95), fx = x + Math.cos(a) * q, fy = y + Math.sin(a) * q * .8; f += circ(fx, fy, 1.8); g += circ(fx, fy, .9); }
  return o + Sk(f, "#FFFFFF", 2.7, `stroke-dasharray="0 2.26" opacity="${c.dk ? .75 : .95}"`) + P(g, c.gold[1]); }

/* ---------- the gate: a Chinese memorial gate (paifang) of four posts and three roofs, with the member's number on its board ----------
   Middle of its foot at 0,0; 212 wide, 192 high */
function paifang(c, id, {no, of, kind}) { const S = c.stone, Wd = c.wood, G = c.gold, F = c.roof; let o = "";
  // painted beam: red, with jade fields, gold edges and a cloud scroll in each
  const beam = (x, y, w, h, n) => { let f = "", g = "", k = ""; const st = w / n; for (let i = 0; i < n; i++) { const a = x + st * i + 3, b = st - 6; f += `M${PT(a, y + h / 2)}l4 ${n1(-h / 2 + 1.8)}h${n1(b - 8)}l4 ${n1(h / 2 - 1.8)}l-4 ${n1(h / 2 - 1.8)}h${n1(8 - b)}Z`; const m = a + b / 2; k += `M${PT(m - 7, y + h * .62)}q3 ${n1(-h * .5)} 7 ${n1(-h * .14)}q4 ${n1(-h * .36)} 7 ${n1(h * .14)}`; g += circ(a + b / 2, y + h * .62, .9); }
    return P(rect(x, y, w, h), Wd[1]) + P(rect(x, y, w, 1.6), Wd[0]) + P(rect(x, y + h - 1.4, w, 1.4), Wd[2]) + P(f, F[1]) + Sk(k, G[0], 1.1); };
  const drum = (x, w) => P(rect(x - w * .95, -9, w * 1.9, 9), S[2]) + P(rect(x + w * .1, -9, w * .85, 9), S[1]) + P(rect(x - w * .95, -10, w * 1.9, 2.2), S[0]) + `<g transform="translate(0 ${n1(9.4 - w * .78)})">` + P(circ(x, -18, w * .78), S[2]) + P(circ(x + 1, -18.6, w * .62), S[1]) + Sk(circ(x + 1, -18.6, w * .36), S[2], 1.1) + P(`M${n1(x - w * .6)} -25Q${x} ${n1(-31 - w * .3)} ${n1(x + w * .6)} -25L${n1(x + w * .5)} -23H${n1(x - w * .5)}Z`, S[1]) + '</g>';
  // side bays: two beams with a pierced panel between, brackets, a small roof
  [-1, 1].forEach(k => { const x = k * 79; o += beam(x - 25, -72, 50, 8, 1) + P(rect(x - 23, -64, 46, 10), F[2]) + Sk([0, 1, 2, 3].map(i => `M${n1(x - 19 + i * 10)} -59q2.5 -4 5 0q2.5 4 5 0`).join(""), G[1], 1.2) + beam(x - 25, -54, 50, 6, 1) + P(`M${x - 21} -48q9 1 12 7q-8 -1 -12 -1ZM${x + 21} -48q-9 1 -12 7q8 -1 12 -1Z`, F[1]); });
  [-100, 100].forEach(x => { o += post(c, x, 0, 9, 86, false); }); [-56, 56].forEach(x => { o += post(c, x, 0, 11.5, 136, false); });
  [-100, 100].forEach(x => { o += P(rect(x - 6, -86, 12, 3.4), G[1]) + drum(x, 9); }); [-56, 56].forEach(x => { o += P(rect(x - 7.5, -140, 15, 4), G[1]) + P(rect(x - 6, -40, 12, 2.2), G[1]) + drum(x, 11.5); });
  [-1, 1].forEach(k => { o += brackets(c, k * 82, -72, 58, 8, 5) + roof(c, k * 84, -82, 74, 34, 17, {u: .74, up: 9}); });
  // the middle bay: lower beam, the board, upper beam, brackets, the great roof
  o += beam(-51, -70, 102, 9, 3) + P(`M-50 -61q14 1 18 10q-12 -2 -18 -2ZM50 -61q-14 1 -18 10q12 -2 18 -2Z`, F[1]) + beam(-51, -138, 102, 9, 3) + brackets(c, 0, -138, 124, 10, 9) + roof(c, 0, -150, 164, 92, 27, {up: 12});
  // the ridge: a curling fish-tail at each end, as on temple roofs, and a jewel in the middle
  o += [-1, 1].map(k => P(`M${k * 44} -177C${k * 52} -178 ${k * 56} -184 ${k * 52} -192C${k * 50} -188 ${k * 47} -187 ${k * 45} -189C${k * 45} -185 ${k * 42} -182 ${k * 38} -181L${k * 38} -177Z`, k > 0 ? G[1] : G[2])).join("") + P("M-7 -181Q0 -186 7 -181ZM0 -197C4 -192 5 -189 3.5 -186H-3.5C-5 -189 -3 -191 0 -197Z", G[1]);
  // the board
  const long = kind.length > 9; o += P(rect(-49, -128, 98, 56), Wd[2]) + P(rect(-47, -127, 94, 53), F[1]) + P(rect(-47, -127, 94, 2), F[0]) + P(rect(-42, -122.5, 84, 44), G[1]) + P(rect(-40.5, -121, 81, 41), c.board) + P([[-44.5, -124.7], [44.5, -124.7], [-44.5, -76.4], [44.5, -76.4]].map(([x, y]) => circ(x, y, 1.6)).join(""), G[0])
    + `<g text-anchor="middle" font-family="Lexend, sans-serif" fill="${c.txt}"><text y="-111.5" font-weight="700" font-size="${long ? 7 : 9}" letter-spacing="${long ? .25 : 1.6}">${kind}</text><text y="-91.5" font-weight="800" font-size="21.5">Nº ${no}</text><text y="-82" font-weight="700" font-size="7.8" letter-spacing="1">OF ${of}</text></g>`;
  if (c.dk) o += P(ell(0, -60, 70, 60), `url(#${id}lg)`, `opacity=".45"`);
  return o + [-79, 79].map((x, i) => lantern(c, id, x, -48, .84, `animation-duration:${3 + i * .4}s;animation-delay:-${i}s`)).join(""); }

/* a guardian lion on its plinth, seated, mane in curls; one rests a paw on a ball, the other on its cub. Foot at 0,0; 58 high */
function lion(c, cub) { const S = c.stone; let o = P(rect(-17, -5, 34, 5), S[2]) + P(rect(-14, -13, 28, 8), S[1]) + P(rect(5, -13, 9, 8), S[0]) + P(rect(-16, -16, 32, 3.4), S[0]) + Sk("M-9 -9q3 -3 6 0t6 0t6 0", S[2], 1);
  o += P("M-13 -16C-16 -26 -12 -36 -4 -38H6C13 -34 15 -26 13 -16Z", S[2]) + P("M0 -38H6C13 -34 15 -26 13 -16H6C9 -24 6 -32 0 -38Z", S[1]) + P("M-9 -16C-10 -24 -8 -32 -5 -35H0C1 -28 -1 -22 -1 -16ZM4 -35C7 -30 7 -26 6.5 -23L3 -22Z", S[1]) + P("M-10.5 -18.5H.5V-16H-10.5Z", S[0]);
  o += cub ? P(ell(8, -20, 6, 4.2), S[2]) + P(circ(12, -23.5, 3.4), S[1]) + P(ell(5, -23, 4.4, 2.6), S[1]) : P(circ(8, -20.5, 5), S[2]) + P(circ(9, -21.5, 3.6), S[1]) + Sk("M4 -22q4 3 8 0M8 -25v9", S[2], .8) + P(ell(5.5, -25, 4.4, 2.6), S[1]);
  let m = "", cu = ""; for (let i = 0; i < 11; i++) { const a = -3.6 + i * .5, x = 1 + Math.cos(a) * 11, y = -46 + Math.sin(a) * 10; m += circ(x, y, 4.2); cu += circ(x + .8, y - .8, 2.1); }
  return o + P("M-9 -54L-13 -60L-5 -58ZM11 -54L15 -60L7 -58Z", S[2]) + P(m + circ(1, -45, 10), S[2]) + P(cu, S[1]) + P("M-7 -51C-6 -55 -2 -56.5 1 -56.5C5 -56.5 9 -55 9.5 -51C11 -46 11 -39 7 -36.5H-5C-9 -39 -9 -46 -7 -51Z", S[1]) + P("M2 -56.5C6 -56.5 9 -55 9.5 -51C11 -46 11 -39 7 -36.5H4C6 -43 6 -51 2 -56.5Z", S[0])
    + P("M-6.5 -42C-3 -40.5 5 -40.5 8.5 -42C8.5 -38 6 -36.8 1 -36.8C-4 -36.8 -6.5 -38 -6.5 -42Z", S[3]) + P("M-5.4 -41.6L-4.3 -39.2L-3 -41.2ZM7.4 -41.6L6.3 -39.2L5 -41.2Z", S[0]) + P(ell(-3.2, -43.4, 4.4, 2.6) + ell(5.2, -43.4, 4.4, 2.6), S[1]) + P(ell(5.8, -43.8, 3.4, 2), S[0]) + P("M-3 -47.5Q1 -49.5 5 -47.5Q5.4 -44.5 1 -44Q-3.4 -44.5 -3 -47.5Z", S[2])
    + P(circ(-3.6, -49.6, 2.3) + circ(5.6, -49.6, 2.3), S[0]) + P(circ(-3.2, -49.4, 1.1) + circ(5.2, -49.4, 1.1), S[3]) + P(circ(-6.4, -52.6, 1.9) + circ(-3.2, -53.4, 1.9) + circ(8.4, -52.6, 1.9) + circ(5.2, -53.4, 1.9), S[2]); }
// a carved stone rail: posts with lotus-bud caps, panels between
const railing = (c, pts, u = 1) => { const S = c.stone; let o = "", caps = ""; pts.forEach(([x, y], i) => { const n = pts[i + 1]; if (n) { const [a, b] = n; o += P(poly([[x, y - 12 * u], [a, b - 12 * u], [a, b - 1 * u], [x, y - 1 * u]]), S[1]) + P(poly([[x, y - 13.5 * u], [a, b - 13.5 * u], [a, b - 11 * u], [x, y - 11 * u]]), S[0]) + Sk(seg(lerp(x, a, .2), lerp(y, b, .2) - 6 * u, lerp(x, a, .8), lerp(y, b, .8) - 6 * u), S[2], 2.4 * u); } caps += P(rect(x - 2.6 * u, y - 16 * u, 5.2 * u, 16.5 * u), S[2]) + P(rect(x, y - 16 * u, 2.6 * u, 16.5 * u), S[1]) + P(`M${PT(x - 2.4 * u, y - 16 * u)}Q${PT(x - 3.4 * u, y - 20 * u)} ${PT(x, y - 22.5 * u)}Q${PT(x + 3.4 * u, y - 20 * u)} ${PT(x + 2.4 * u, y - 16 * u)}Z`, S[0]); }); return o + caps; };

const at = (x, y, s, g, flip) => `<g transform="translate(${PT(x, y)}) scale(${flip ? "-" : ""}${n1(s * 100) / 100}${flip ? " " + n1(s * 100) / 100 : ""})">${g}</g>`;
/* ---------- far away ---------- */
// a line of distant granite needles, each fading down into the haze: [x, top, width, height]
function needles(c, id, list, fill, hi, trees) { let d = "", l = "", t = ""; list.forEach(([x, y, w, h]) => { const L = [], Rr = []; let yy = y + R(3, 8), wl = w * .1, wr = w * .1, q = 0; while (yy < y + h) { const g = q++ < 4 ? .085 : .03; wl += R(0, w * g); wr += R(0, w * g); L.push([x - wl, yy]); Rr.push([x + wr, yy]); const st = R(h * .06, h * .15); yy += st; L.push([x - wl - R(0, 2), yy]); Rr.push([x + wr + R(0, 2), yy]); yy += R(1, 4); }
    L.push([x - wl, y + h]); Rr.push([x + wr, y + h]); d += poly(L.slice().reverse().concat([[x - w * .1, y], [x + w * .08, y - R(0, 3)]], Rr)); const n = Math.ceil(Rr.length * .7); l += poly([[x + w * .02, y - 1]].concat(Rr.slice(0, n), Rr.slice(0, n).reverse().map(([a, q], i) => [lerp(x, a, .42 + (i % 2) * .14), q + 3])));
    if (trees) for (let k = 0; k < 3; k++) { const e = k ? (R(0, 1) < .5 ? L : Rr)[Math.floor(R(1, 6))] : [x, y]; const s = R(.6, 1) * trees; t += `M${PT(e[0] - 9 * s, e[1] - 3 * s)}q${n1(9 * s)} ${n1(-9 * s)} ${n1(18 * s)} 0ZM${PT(e[0] - 5 * s, e[1] - 7 * s)}q${n1(6 * s)} ${n1(-8 * s)} ${n1(12 * s)} 0Z`; } });
  return mini(P(d, `url(#${id}${fill})`) + P(l, `url(#${id}${hi})`), 0) + (t ? P(t, c.far[2], `opacity=".7"`) : ""); }
// a tiny pagoda in the haze
const farPagoda = (x, y, s, col) => { let d = rect(x - .8 * s, y - 52 * s, 1.6 * s, 14 * s); for (let k = 0; k < 3; k++) { const w = (26 - k * 6) * s, q = y - k * 12 * s; d += rect(x - w * .36, q - 9 * s, w * .72, 9 * s) + `M${PT(x - w * .66, q - 9.5 * s)}Q${PT(x - w * .5, q - 7 * s)} ${PT(x - w * .36, q - 7 * s)}H${n1(x + w * .36)}Q${PT(x + w * .5, q - 7 * s)} ${PT(x + w * .66, q - 9.5 * s)}Q${PT(x + w * .36, q - 10.5 * s)} ${PT(x + w * .28, q - 14 * s)}H${n1(x - w * .28)}Q${PT(x - w * .36, q - 10.5 * s)} ${PT(x - w * .66, q - 9.5 * s)}Z`; } return P(d, col); };
// red-crowned cranes: neck out, legs trailing, black edges to the wings. The wing beats from the shoulder: it sits in a group whose
// box is centred on the joint (an empty square round it), so .s-wing's middle is the shoulder.
function crane(c, s, d) { const [A, B] = c.crane, I = c.ink, hinge = (x, y, inner) => `<rect x="${x - 30}" y="${y - 30}" width="60" height="60" fill="none"/>${inner}`;
  const wing = f => P("M5.4 -19.4Q3.6 -17.6 5 -16.2Q3.6 -14.2 5.4 -12.8Q4.2 -10.6 6 -9.4Q5 -7.2 6.6 -6.2Q5.8 -4.2 7.6 -3.4L11 -3.1C9.6 -8.2 9 -14 8.8 -19.8Z", I) + P("M19 -3C20.2 -9 18.6 -16 14 -21.6C12.8 -23.2 11 -24.8 9.4 -26.2C9.6 -24.8 9.4 -24 8.8 -23.4L7.6 -25.2C7.6 -24 7.4 -23.2 7 -22.6L5.8 -23.8C5.8 -22.6 5.8 -21.8 5.6 -21.2L4.6 -21.8C5.6 -19.6 7.2 -15.4 8.4 -11.4C9.4 -8 10.2 -5.4 11 -3.1C13.6 -2.8 16.4 -2.7 19 -3Z", f) + Sk("M17.8 -4.4C18.6 -9.4 17.4 -14.8 14 -19.6M15.4 -4.2C15.8 -8.6 14.8 -12.8 12.4 -16.4", B, .6);
  return `<g transform="scale(${s})">` + AN("s-wing", hinge(15.4, -2.8, `<g transform="translate(3.4 -.4) scale(.86 .92)">${wing(B)}</g>`), `animation-duration:2.2s;animation-delay:${n1(d + .2)}s`) + Sk("M3 1L-13 2.4M3.6 .2L-12.4 .9", I, 1)
    + P("M7.6 -2.4C3.6 -3.6 -1.6 -3.2 -4.6 -1.2C-1.6 -.8 2.8 -.4 7.6 0Z", I) + P("M2.2 -.4C4.2 -3.8 11.6 -4.8 18.4 -3.4C21.6 -2.7 23.8 -1.8 25.2 -.8C23.2 1.8 18 3.4 12.4 3.4C7.2 3.4 3.2 2.2 2.2 -.4Z", A) + P("M4.4 1.4C9.4 3 17.4 3 23.8 .4C19 2.8 10.4 3.2 4.4 1.4Z", B)
    + P("M21.6 -2.6C26 -3.4 31 -4.2 35.2 -4.6L35.8 -2.8C31.4 -2.4 26.6 -1.2 23.4 .2Z", I) + Sk("M25.6 -3.2C28.6 -3.8 31 -4.1 33 -4.3", A, .7) + P(circ(36.4, -3.7, 1.8), I) + P("M35.4 -5C36.2 -5.8 37.6 -5.6 38 -4.6C37 -4.6 36.2 -4.5 35.4 -5Z", c.red[1]) + P("M37.8 -4.3L43.6 -3.4L37.9 -2.7Z", c.belly[1]) + AN("s-wing", hinge(14, -2.6, wing(A)), `animation-duration:2.2s;animation-delay:${d}s`) + `</g>`; }
// a paper sky lantern, lit from inside
const skyLantern = (c, id) => (c.dk ? P(circ(0, 2, 26), `url(#${id}lg)`) : "") + P("M-7.4 -12.6C-3 -14.4 3 -14.4 7.4 -12.6C9.8 -4 10.8 4 10 10.4C4 11.8 -4 11.8 -10 10.4C-10.8 4 -9.8 -4 -7.4 -12.6Z", c.dk ? "#F2743C" : c.red[1]) + P("M-3 -13.6C-1 -14 1 -14 3.4 -13.4C5 -4 5.6 4 5 11C2 11.5 -1.6 11.5 -4.6 11C-5 4 -4.4 -4 -3 -13.6Z", "#FFC05E", `opacity="${c.dk ? .9 : .6}"`) + P(ell(0, 10.6, 10.2, 2), c.gold[2]) + P(ell(0, 10.4, 4, 1.4), c.lamp);

/* ---------- the falls: water out of a cleft high in the rock, a first drop to a ledge, then the long one into the cloud ---------- */
function falls(c, id, n, pts, o = {}) { // pts: [y, left, right] from the lip down
  const F = c.fall, wob = (k, q) => Math.sin(k * 2.3 + q) * 1.6, Lp = pts.map(([y, a], i) => [a + wob(i, 0), y]), Rr = pts.map(([y, , z], i) => [z + wob(i, 2), y]), d = smooth(Lp, false) + "L" + smooth(Rr.slice().reverse(), false).slice(1) + "Z", y0 = pts[0][0], y1 = pts[pts.length - 1][0], cid = id + "wf" + n;
  const x = (t, y) => { let i = 1; while (i < pts.length - 1 && pts[i][0] < y) i++; const a = pts[i - 1], q = pts[i], k = (y - a[0]) / (q[0] - a[0]); return lerp(lerp(a[1], q[1], k), lerp(a[2], q[2], k), t); };
  let s1 = "", s2 = ""; const per = 80, m = o.n || 7; for (let i = 0; i < m; i++) { const t = (i + .5) / m; for (let y = y0 - per + R(0, 40), k = 0; y < y1; y += per, k++) { const len = 26 + (i * 17 % 30), a = [x(t, Math.max(y0, y)), y], z = [x(t, Math.min(y1, y + len)), y + len]; if (i % 2) s1 += `M${PT(...a)}L${PT(...z)}`; else s2 += `M${PT(...a)}L${PT(...z)}`; } }
  return {defs: `<clipPath id="${cid}"><path d="${d}"/></clipPath>`, body: P(d, F[2]) + `<g clip-path="url(#${cid})">${P(poly(Lp.map(([a, y], i) => [lerp(a, Rr[i][0], .3), y]).concat(Rr.slice().reverse())), F[1])}<g class="sa s-flow" style="--f:${per}px;animation-duration:1.9s">${Sk(s1, F[0], 2.6, `opacity=".9"`)}${Sk(s2, F[2], 1.6, `opacity=".7"`)}</g></g>`}; }

/* ---------- the dragon, placed ----------
   o: cx axis of the peak, r how far its middle lies from the axis (tail, neck), y the height of the loops, w how thick, tail and neck: more points, head where, hs its size */
function dragon(c, id, o) { const PI = Math.PI, cyl = (a, y, r, th, tw = 0) => [o.cx + r * Math.cos(a), -y / Math.cos(EYE), r * Math.sin(a), th, tw];
  const ctrl = o.tail.map(([x, y, z, th, tw]) => [x, -(y - z * Math.sin(EYE)) / Math.cos(EYE), z, th, tw]), n = o.n || 26, cnt = ctrl.length;
  for (let k = 0; k <= n; k++) { const u = k / n, a = lerp(o.a[0], o.a[1], u); ctrl.push(cyl(a, lerp(o.y[0], o.y[1], u) + (o.sag || 0) * Math.sin(u * PI), lerp(o.r[0], o.r[1], u), o.w(u))); }
  o.neck.forEach(([x, y, z, th, tw]) => ctrl.push([x, -(y - z * Math.sin(EYE)) / Math.cos(EYE), z, th, tw]));
  const S = tube(ctrl, o.cx, o.per || 4), N = S.length - 1, t0 = cnt * (o.per || 4); // samples before t0 are the tail
  const runs = []; let from = 0; for (let i = 1; i <= N; i++) { const f = q => S[q].i < t0 ? false : S[q].z > 0; if (f(i) !== f(i - 1) || i === N) { runs.push([Math.max(0, from - 1), i, f(i - 1)]); from = i; } }
  const half = o.rock, hid = ([x], q) => q.i > t0 && Math.abs(x - o.cx) < half - q.r - 6; hid.fin = ([x], q) => q.i > t0 && Math.abs(x - o.cx) < half;   // no fin tips over the plateau
  const draw = ([a, z, f]) => { const d = bodyDetail(S, a, z, c, id, f ? undefined : hid, o.fin || 1); return (f || a < 3 ? "" : d.fins) + bodyRun(S, a, z, c, f ? undefined : hid) + d.plates + d.scales + (f || a < 3 ? d.fins : ""); };
  const sh = runs.filter(r => r[2]).map(([a, z]) => { let i = a, j = z; while (i < z && Math.abs(S[i].c[0] - o.cx) > half - 8) i++; while (j > i && Math.abs(S[j].c[0] - o.cx) > half - 8) j--; return j > i + 2 ? strips(S, i, j, q => [q.vis - HP, q.vis + HP]) : ""; }).join("");
  // the tail's tuft: flames of hair
  const t = proj(S[0].c), t1 = proj(S[2].c), ta = Math.atan2(t[1] - t1[1], t[0] - t1[0]) * 180 / PI, ts = o.ts || 1;
  const tuft = `<g transform="translate(${PT(...t)}) rotate(${n1(ta)}) scale(${ts})"><g class="sa s-dp-tail">${[[[[-6, 0], [16, -12], [34, -10], [56, -26]], 13, 1], [[[-6, 0], [16, 10], [36, 8], [60, 22]], 13, 1], [[[-6, 0], [14, -4], [30, -20], [40, -36]], 10, 2], [[[-6, 0], [14, 6], [28, 20], [44, 32]], 10, 2], [[[-8, 0], [18, 0], [42, -4], [74, 2]], 16, 1]].map(([p, w, k]) => lock(p, w, c.red[k], k === 1 ? c.red[0] : null)).join("")}</g></g>`;
  return {back: tuft + runs.filter(r => !r[2]).map(draw).join(""), front: runs.filter(r => r[2]).map(draw).join(""), shade: P(sh, c.rk[4], `opacity="${c.dk ? .5 : .42}" transform="translate(-9 15)"`), S, t0, at: u => S[Math.round(t0 + (N - t0) * u)]}; }
// the head lying on its forelegs, the pearl under its claw. Neck end at 0,0; the ledge is 72 below
function headGroup(c, id) { const h = dragonHead(c);
  const wake = (k, g) => `<g class="s-dp-${k}">${g}</g>`;
  return {back: wake("head", wake("mane", h.far)) + limb(c, id, [0, 30], [50, 60], [150, 58], 24, 10, {dk: 1, s: .82}),
    front: wake("head", wake("mane", h.mid) + h.beard + h.skull) + P(circ(134, 57, 44), `url(#${id}pg)`) + PEARL(c, 134, 57, 16, id) + `<g opacity="0" class="s-f-on s-f-fade" style="--t:.9s;--l:5.6s">${P(circ(134, 57, 92), `url(#${id}pg)`)}${P(circ(134, 57, 60), `url(#${id}pg)`)}${P(circ(134, 57, 16), "#FFFFFF", `opacity=".75"`)}</g>` + limb(c, id, [-50, 12], [-30, 53], [86, 48], 36, 0, {s: .92, bx: -8})
      + wake("head", h.chin + h.near + `<g class="sa s-sway" style="--a:2deg;animation-duration:5s;transform-origin:0 0">${wake("wh", h.wh1)}</g>${wake("wh", h.wh2)}`)}; }

/* ---------- its breath: asleep, a small wisp; awake (the finish moment), a long curl of glowing cloud ---------- */
// one curled head of cloud, the way it's carved and painted: a round lobe with the line winding into it; the stream comes in from the left
const curl = (c, x, y, r, f, turn = 1, more) => { const q = []; for (let i = 0; i <= 8; i++) { const a = -2.7 + i * .66, k = r * (.8 - i * .075); q.push([x + Math.cos(a) * k, y + Math.sin(a) * k * turn]); } return P(circ(x, y, r) + (more ? circ(x - r * .95, y + r * .5 * turn, r * .62) + circ(x + r * .85, y + r * .55 * turn, r * .56) + circ(x - r * .1, y + r * .8 * turn, r * .7) : ""), f[0]) + P(taper(q, t => r * (.05 + .13 * Math.sin(Math.PI * Math.min(1, t * .7 + .3))), 1), f[1], `opacity=".85"`); };
const wisp = (c, x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" opacity=".8">${[0, 1].map(i => `<g class="sa s-dp-bre" style="animation-delay:-${2.6 + i * 3.5}s">${P(taper([[0, 0], [10, 1], [20, -3], [29, -9]], t => 2 + 5 * t), c.cl[0], `opacity=".6"`) + curl(c, 31, -13, 5.4, [c.cl[0], c.cl[2]], 1, 1)}</g>`).join("")}</g>`;
// pts: the way it winds out from the nostril (0,0); heads: [x, y, r, turn, when]
const breath = (c, id, x, y, pts, heads, w) => { const f = [c.dk ? "#EAF6FF" : "#FFFFFF", c.dk ? "#A6D8F4" : "#F9C9B8"], end = pts[pts.length - 1];
  return `<g transform="translate(${x} ${y})"><g opacity="0" class="s-f-on s-dp-blow">${P(ell(end[0] * .62, end[1] * .62, Math.abs(end[0]) * .5 + w * 4, Math.abs(end[1]) * .5 + w * 4), `url(#${id}pg)`)}`
    + P(taper(pts.map(([a, b], i) => [a, b + (i && w * .5)]), t => w * (.35 + 1.1 * Math.sin(Math.PI * Math.min(1, t * .8 + .1))) + 1, 3), f[1], `opacity=".55"`) + P(taper(pts, t => w * (.25 + 1.05 * Math.sin(Math.PI * Math.min(1, t * .8 + .1))), 3), f[0], `opacity=".95"`)
    + P(taper(pts.map(([a, b], i) => [a + i * w * .1, b - w * .16]), t => w * .3 * Math.sin(Math.PI * t) + .5, 3), f[1], `opacity=".7"`)
    + heads.map(([a, b, r, turn, t]) => `<g class="s-dp-puff" style="--t:${t}s;transform-origin:${a}px ${b}px">${curl(c, a, b, r, f, turn, 1)}</g>`).join("") + `</g></g>`; };
// the lanterns let go from the gate: [x, y, size, across, up, when]
const letGo = (c, id, L) => L.map(([x, y, k, dx, h, t]) => `<g transform="translate(${x} ${y})"><g opacity="0" class="s-f-on s-f-rise" style="--t:${t}s;--l:${n1(6.8 - t)}s;--dx:${dx}px;--h:${-h}px"><g transform="scale(${k})">${P(circ(0, 2, 24), `url(#${id}lg)`)}${skyLantern(c, id)}</g></g></g>`).join("");

/* ---------- smaller path data: one decimal, relative where that's shorter ---------- */
const mini = (svg, dec = 1) => svg.replace(/ d="([^"]+)"/g, (_, d) => { const t = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || []; let i = 0, cmd = "", X = 0, Y = 0, sx = 0, sy = 0, out = "", prev = ""; const M10 = dec ? 10 : 1, f = v => { v = Math.round(v * 10) / 10; let q = String(v); if (q.startsWith("0.")) q = q.slice(1); else if (q.startsWith("-0.")) q = "-" + q.slice(2); return q; };
  const join = a => a.map((v, k) => { const q = f(v); return k && q[0] !== "-" ? " " + q : q; }).join(""), put = (C, a) => { const q = join(a); out += (C === prev && C !== "m" && C !== "M" ? (q[0] === "-" ? "" : " ") : C) + q; prev = C; }, LEN = {M: 2, L: 2, H: 1, V: 1, C: 6, Q: 4, A: 7, S: 4, T: 2};
  // (what's written is rounded, so the pen's place is tracked as written: the errors don't add up)
  const r = v => Math.round(v * M10) / M10;
  let ref = null;   // (a curve that carries straight on from the last one needs only its second handle: that's S)
  while (i < t.length) { if (/[a-zA-Z]/.test(t[i])) cmd = t[i++]; if (cmd === "Z" || cmd === "z") { out += "z"; prev = "z"; X = sx; Y = sy; continue; } const up = cmd.toUpperCase(), rel = cmd !== up, n = LEN[up], v = t.slice(i, i + n).map(Number); i += n; const ox = rel ? X : 0, oy = rel ? Y : 0; let was = null;
    if (up === "H") { const x = v[0] + ox; const dx = r(x - X); put("h", [dx]); X = r(X + dx); } else if (up === "V") { const y = v[0] + oy, dy = r(y - Y); put("v", [dy]); Y = r(Y + dy); }
    else if (up === "A") { const dx = r(v[5] + ox - X), dy = r(v[6] + oy - Y); put("a", [v[0], v[1], v[2], v[3], v[4], dx, dy]); X = r(X + dx); Y = r(Y + dy); }
    else { const a = v.map((q, k) => r(q + (k % 2 ? oy : ox) - (k % 2 ? Y : X))); if (up === "M") { X = r(v[0] + ox); Y = r(v[1] + oy); put("M", [X, Y]); sx = X; sy = Y; cmd = rel ? "l" : "L"; } else { if (up === "L" && a[1] === 0) put("h", [a[0]]); else if (up === "L" && a[0] === 0) put("v", [a[1]]); else if (up === "C" && ref && Math.abs(a[0] - ref[0]) < .26 && Math.abs(a[1] - ref[1]) < .26) put("s", a.slice(2)); else put(up.toLowerCase(), a); was = up === "C" || up === "S" ? [a[n - 2] - a[n - 4], a[n - 1] - a[n - 3]] : null; X = r(X + a[n - 2]); Y = r(Y + a[n - 1]); } } ref = was; }
  return ` d="${out}"`; });

/* ---------- the pictures ---------- */
const DEFS = (c, id) => { const K1 = c.cl, g = (n, st, ...a) => lin(id + n, st, ...a), dk = c.dk;
  return g("sky", c.sky) + rad(id + "sun", [[0, c.sunGlow, dk ? .8 : .95], [.45, c.sunGlow, dk ? .26 : .4], [1, c.sunGlow, 0]]) + rad(id + "lg", [[0, c.glow, dk ? .8 : .5], [.4, c.glow, dk ? .32 : .16], [1, c.glow, 0]])
    + rad(id + "pg", [[0, dk ? "#CFE6FF" : "#FFF6DC", dk ? .85 : .8], [.4, dk ? "#A9C8FF" : "#FFE9B8", dk ? .4 : .35], [1, dk ? "#8FB0FF" : "#FFE0A0", 0]]) + rad(id + "pl", [[0, "#FFFFFF"], [.55, dk ? "#D6E8FF" : "#E6F0FF"], [1, dk ? "#8FA8E8" : "#A9BCEB"]], ` cx=".62" cy=".32" r=".8"`)
    // clouds, front to far: lit tops, pink undersides, melting away at the foot
    + g("ca", [[0, K1[0]], [.1, K1[0]], [.34, K1[1]], [.62, K1[2]], [1, K1[2]]], .4, 1, .6) + g("cb", [[0, dk ? K1[1] : K1[0]], [.14, K1[1]], [.4, K1[2]], [.66, K1[3], .8], [1, K1[3], 0]], .4, 1, .6) + g("cc", [[0, K1[1]], [.4, K1[2]], [1, K1[3], .9]]) + g("cd", [[0, K1[1], .95], [.5, K1[2], .8], [1, K1[3], 0]])
    + g("mist", [[0, K1[1], 0], [.3, K1[1], .85], [.62, K1[0], .95], [1, K1[1], 0]], 1, 0)
    + rad(id + "ms", [[0, K1[0], .75], [.5, K1[1], .5], [1, K1[1], 0]]) + g("f1", [[0, c.far[1]], [.55, c.far[0], .9], [1, c.haze, 0]]) + g("f1h", [[0, c.far[0]], [1, c.haze, 0]]) + g("f2", [[0, c.far[2]], [.5, c.far[1]], [1, c.haze, .1]]) + g("f2h", [[0, dk ? c.far[0] : "#D9C3DC"], [.8, c.far[0], .5], [1, c.haze, 0]])
    + g("fog", [[0, K1[2], 0], [.45, K1[2], .85], [1, K1[2]]]); };
const layer = (dur, del, g, amp) => `<g class="sa s-dp-sea" style="--x:${amp || 14}px;animation-duration:${dur}s;animation-delay:${del}s">${g}</g>`;
const twinkle = (x, y, r, col, del) => AN("s-tw", P(sparkle(x, y, r), col), `animation-delay:${del}s`);
function skyAndSun(c, id, b, sx, sy, r) { const [x0, y0, w, h] = b; let o = `<rect x="${x0}" y="${y0}" width="${w}" height="${h}" fill="url(#${id}sky)"/>`;
  if (c.dk) { let st = "", s2 = ""; for (let i = 0; i < w * h / 9500; i++) { const x = x0 + R(0, w), y = y0 + R(0, .62) * h; if (Math.hypot(x - sx, y - sy) < r * 2) continue; if (i % 5) st += circ(x, y, R(.5, 1)); else s2 += circ(x, y, R(1.1, 1.7)); } o += P(st, c.star, `opacity=".6"`) + P(s2, c.star, `opacity=".9"`); }
  o += P(circ(sx, sy, r * 3.7), `url(#${id}sun)`) + P(circ(sx, sy, r * 1.32), c.sun, `opacity=".22"`) + P(circ(sx, sy, r), c.sun);
  if (c.dk) o += P(circ(sx - r * .3, sy - r * .22, r * .24) + circ(sx + r * .26, sy + r * .3, r * .17) + circ(sx + r * .1, sy - r * .5, r * .11) + ell(sx - r * .42, sy + r * .34, r * .2, r * .13), "#E6DDC4", `opacity=".7"`);
  return o; }
const tree = (id, i) => `<use href="#${id}t${i}"/>`;
// the wide picture
function wide(c, id, o) { let D = "", b = ""; const cx = 640, top = 300;
  b += skyAndSun(c, id, [0, 0, W, H], 1018, 196, 62);
  b += layer(26, -4, mist(id, 960, 214, 300, 13, .9) + mist(id, 1110, 240, 220, 9, .7) + mist(id, 300, 150, 340, 10, .5), 20);
  // needles of rock in the haze, a temple on two of them
  b += needles(c, id, [[60, 330, 120, 260], [318, 372, 90, 220], [392, 330, 80, 270], [470, 400, 90, 200], [842, 392, 80, 210], [925, 338, 100, 260], [985, 400, 70, 200], [1250, 320, 130, 280]], "f1", "f1h", .8) + farPagoda(392, 334, .8, c.far[1]) + farPagoda(925, 342, .7, c.far[1]);
  b += layer(34, -9, crest(id, -40, 700, 560, hump([.2, .16, 70], [.62, .2, 96], [.9, .1, 50]), [8, 32], "cd") + crest(id, 760, 1330, 560, hump([.2, .14, 60], [.5, .1, 130], [.7, .16, 80], [1, .2, 60]), [8, 34], "cd"), 10);
  // cranes, a small flock
  b += [[372, 142, 1.25, 0], [310, 176, 1, -.5], [438, 186, .9, -.9]].map(([x, y, k, d], i) => `<g transform="translate(${x} ${y})"><g class="sa s-dp-fly" style="--fx:${990 + i * 10}px;--bx:${-455 - i * 5}px;animation-delay:-${i * .6}s">${crane(c, k, d)}</g></g>`).join("");
  // the hermit's rock on the left and the falls' rock on the right
  seed(311); b += [{x: [128, 176], y: 372, b: [96, 178], yb: 800}, {x: [236, 282], y: 402, b: [226, 312], yb: 800, div: .3}, {x: [160, 250], y: 300, b: [140, 262], yb: 800, ledges: 4}].map(q => column(c, q)).join("");
  b += at(262, 402, .8, tree(id, 0)) + at(142, 374, .7, tree(id, 1)) + at(238, 304, .95, tree(id, 0)) + at(200, 304, .72, shrine(c, id));
  seed(97); const wf = falls(c, id, 1, [[444, 1108, 1112], [458, 1104, 1115], [470, 1100, 1120], [500, 1097, 1125], [560, 1093, 1128], [566, 1084, 1140], [640, 1080, 1144], [740, 1074, 1150]], {n: 8}); D += wf.defs;
  b += column(c, {x: [1086, 1144], y: 414, b: [1080, 1150], yb: 800, ledges: 1, div: .5}) + P(poly([[1092, 428], [1112, 416], [1130, 424], [1132, 470], [1122, 486], [1100, 486], [1092, 468]]), c.rk[3]);
  b += column(c, {x: [1044, 1100], y: 392, b: [1010, 1098], yb: 800, ledges: 3}) + column(c, {x: [1122, 1196], y: 344, b: [1132, 1232], yb: 800, ledges: 4, div: .3}) + column(c, {x: [1190, 1250], y: 420, b: [1212, 1300], yb: 800});
  b += wf.body + P(poly([[1090, 470], [1100, 466], [1104, 478], [1094, 484]]) + poly([[1118, 472], [1134, 468], [1130, 486], [1122, 482]]), c.rk[1]) + P(poly([[1078, 560], [1096, 556], [1100, 566], [1084, 572]]) + poly([[1122, 558], [1146, 562], [1140, 572], [1124, 567]]), c.rk[1]);
  b += at(1160, 350, 1, tree(id, 2), true) + at(1066, 396, .72, tree(id, 0), true) + at(1222, 424, .8, tree(id, 1)) + P(poly([[1124, 458], [1153, 459], [1147, 466], [1135, 463]]), c.rk[3], `opacity=".55"`) + P(poly([[1121, 457], [1138, 454], [1156, 456], [1153, 459], [1124, 459]]), c.rk[0]) + at(1136, 456, .5, tree(id, 2));
  b += `<rect x="-40" y="540" width="1360" height="280" fill="url(#${id}fog)"/>` + layer(30, -14, bank(id, -30, 450, 780, [[.1, .14, 170], [.42, .1, 140], [.7, .12, 196], [.95, .08, 150]], [7, 22], "cb") + bank(id, 870, 1330, 800, [[.1, .12, 160], [.36, .1, 128], [.66, .12, 190], [.92, .14, 236]], [7, 22], "cb"), 12);
  // ---- the dragon's far side, then the peak it lies round ----
  const PI = Math.PI, dr = dragon(c, id, {cx, rock: 176, r: [214, 184], a: [-.05 * PI, -3.6 * PI], y: [604, 326], n: 24, per: 4, w: u => 40 + 50 * Math.sin(Math.min(1, u * 1.15 + .08) * PI * .72), ts: .95,
    tail: [[996, 566, 30, 6, 1], [1004, 604, 30, 13, 1], [976, 640, 20, 21, 1], [930, 640, 0, 29, .9], [884, 616, -30, 36, .6]], neck: [[788, 386, 170, 60, .3], [830, 388, 165, 54, .5]]});
  b += dr.back; seed(23);
  const peak = [{x: [462, 520], y: 352, b: [418, 508], yb: 810, ledges: 3}, {x: [770, 826], y: 340, b: [790, 878], yb: 810, div: .3, ledges: 3}, {x: [464, 584], y: top + 4, b: [446, 578], yb: 810}, {x: [690, 792], y: top + 2, b: [694, 812], yb: 810, div: .36}, {x: [566, 704], y: top, b: [560, 712], yb: 810, ledges: 0}];
  b += peak.map(q => column(c, q)).join("");
  // the ledge where it rests its head
  const ledge = [[744, 452], [800, 455], [900, 458], [1004, 461], [1012, 468], [992, 484], [958, 496], [930, 520], [892, 532], [872, 556], [864, 604], [853, 642], [806, 724], [780, 640]];
  b += P(poly(ledge), c.rk[1]) + P(poly([[744, 470], [866, 474], [842, 530], [826, 590], [780, 600]]), c.rk[2]) + P(poly([[900, 470], [1010, 468], [992, 484], [958, 496], [930, 520], [908, 526]]), c.rk[0], `opacity=".5"`) + P(poly([[744, 452], [800, 455], [900, 458], [1004, 461], [1012, 468], [940, 471], [840, 468], [760, 470]]), c.rk[0])
    + P(taper([[866, 474], [858, 500], [846, 530]], t => 2.6 - 2 * t) + taper([[930, 472], [926, 490], [912, 512]], t => 2.4 - 2 * t), c.rk[3]);
  // the plateau's edge, then the stair, from the bridge's foot up to the temple
  b += P(poly([[460, 306], [486, 298], [780, 298], [800, 304], [796, 311], [660, 309], [560, 313], [468, 312]]), c.rk[0]);
  const u = 1.15; b += stair(c, id, [566, 706], [[642, 665, 46], [540, 604, 0]], u, 474) + stair(c, id, [548, 512], [[640, 463, 46], [540, 405, 0]], u);
  b += at(452, 560, .55, tree(id, 1)) + at(740, 520, .5, tree(id, 0));
  // the temple and its yard
  b += at(530, 301, .86, plum(c)) + at(497, 304, .86, bellHouse(c, id)) + at(cx, 301, .84, pagoda(c, id)) + lamp(c, id, 762, 302, .8) + stair(c, id, [552, 356], [[622, 312, 36, {lamp: 0, lanes: 1}]], u);
  if (c.dk) b += warm(id, 640, 312, 190, 34, .5) + warm(id, 680, 634, 60, 44, .5) + warm(id, 678, 432, 60, 44, .5) + warm(id, 754, 300, 50, 34, .5);
  // the dragon on this side: hind legs, the loops, the head on its forelegs
  const p2 = dr.at(.4), q2 = proj(p2.c); b += dr.shade;
  b += limb(c, id, [716, 560], [762, 600], [736, 634], 42, 78, {dk: 1, s: .9, sh: 1}) + dr.front + limb(c, id, [512, 548], [556, 600], [520, 636], 54, 72, {s: 1.05, bx: 6, by: -8, sh: 1});
  const hd = headGroup(c, id), hx = 836, hy = 386, hs = 1; b += `<g transform="translate(${hx} ${hy}) rotate(2) scale(${hs})">${hd.back}${hd.front}</g>` + wisp(c, 971, 370, .9) + breath(c, id, 971, 362, [[0, 0], [30, 6], [62, -8], [92, -44], [128, -62], [160, -44]], [[52, 4, 9, 1, 2.1], [80, -40, 13, -1, 2.3], [108, -40, 11, 1, 2.5], [122, -76, 18, -1, 2.6], [150, -48, 14, 1, 2.8], [172, -66, 22, -1, 3]], 15);
  // mist crossing the rock, then the clouds at its foot
  b += layer(22, -3, mist(id, 470, 480, 190, 15, .85) + mist(id, 830, 628, 260, 20, .9) + mist(id, 690, 748, 240, 16, .8), 22);
  b += layer(28, -8, bank(id, 330, 1330, 860, [[.06, .06, 120], [.2, .07, 136], [.4, .09, 112], [.62, .07, 168], [.78, .05, 120], [.95, .08, 150]], [7, 22], "cb"), 12);
  b += letGo(c, id, [[150, 640, .9, -60, 560, .9], [316, 640, 1, 60, 600, 1.1], [180, 600, .8, 10, 620, 1.7], [280, 560, 1.05, 170, 520, 1.5], [240, 540, .85, 90, 560, 2], [340, 660, .9, 250, 640, 2.2], [130, 660, .8, 20, 590, 2.4], [300, 560, .75, 330, 540, 2.6], [220, 560, .95, -90, 520, 2.8]]);
  // ---- the terrace with the gate ----
  b += `<g transform="translate(12 0)">${terrace(c, id, o, true)}</g>`;
  b += layer(24, -2, bank(id, -40, 1330, 860, [[.01, .05, 96], [.17, .06, 52], [.335, .05, 116], [.46, .07, 84], [.65, .055, 128], [.8, .07, 84], [.96, .06, 128]], [7, 22], "ca"), 10);
  // a pine bough hanging in at the top right
  b += `<g class="sa s-swayb" style="--a:.7deg;animation-duration:7s;transform-origin:100% 40%">${wood(c, [[1300, 44], [1220, 62], [1160, 56], [1096, 84], [1036, 92]], 13, 3)}${wood(c, [[1164, 58], [1186, 40], [1214, 32]], 5, 2)}${pad(c, 1236, 34, 54, 14)}${pad(c, 1168, 60, 62, 16)}${pad(c, 1086, 88, 52, 13)}${pad(c, 1024, 100, 34, 9)}</g>`;
  b += drift(c, id, [[396, 560, .9], [930, 250, .8], [880, 90, .62], [1040, 610, 1], [330, 300, .6]].concat(c.dk ? [[430, 650, 1.1], [720, 700, .8], [980, 700, .9], [300, 470, .7], [1180, 560, .7], [560, 220, .5]] : []), [[430, 250], [478, 330], [402, 404], [560, 120], [350, 520], [610, 660], [880, 560], [1010, 330], [780, 150], [300, 250], [700, 420]]);
  return {D, b}; }
// warm light falling on rock, stone or cloud (night only)
const warm = (id, x, y, rx, ry, op) => P(ell(x, y, rx, ry), `url(#${id}lg)`, `opacity="${op}"`);
// lanterns and petals adrift; each hangs somewhere sensible when it's standing still
const drift = (c, id, L, F) => L.map(([x, y, k], i) => `<g transform="translate(${x} ${y})"><g class="sa s-dp-lan" style="animation-duration:${26 + i * 3 % 11}s;animation-delay:-${i * 7 % 5}s"><g transform="scale(${k})">${skyLantern(c, id)}</g></g></g>`).join("")
  + F.map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="sa s-dp-pet" style="animation-duration:${15 + i * 5 % 9}s;animation-delay:-${i * 3 % 4}s">${P(`M-4 1C-3.600 -2.600 1 -4 4.400 -1.600L3.400 .2L4.600 1.600C1.600 4 -3 3.600 -4 1Z`.replace(/00\b/g, ""), c.plum[i % 3 ? 1 : 0], `transform="rotate(${i * 47 % 180})"`)}</g></g>`).join("");
// the hermit's hut on the left rock
const shrine = (c, id) => P("M-30 0L-27 -8H27L30 0Z", c.stone[2]) + P(rect(-27, -11, 54, 4), c.stone[0]) + P(rect(-20, -39, 40, 28), c.wall[0]) + P(rect(-20, -39, 14, 28), c.wall[1]) + P(rect(-20, -39, 40, 4), c.wall[2]) + lattice(c, -15, -32, 8, 14) + lattice(c, 7, -32, 8, 14) + P(rect(-4.5, -33, 9, 22), c.door[0]) + P("M-2.5 -11V-24H2.5V-11Z", c.door[1]) + [-20, -6, 6, 20].map(x => post(c, x, -11, 4, 28)).join("") + brackets(c, 0, -39, 46, 5, 6) + roof(c, 0, -46, 78, 34, 17, {u: .72}) + P("M-4 -66Q0 -69 4 -66ZM0 -74C2.5 -71 3 -69 2 -67H-2C-3 -69 -2 -70 0 -74Z", c.gold[1]) + (c.dk ? P(ell(0, -24, 40, 26), `url(#${id}lg)`, `opacity=".8"`) : "");
// the terrace: flagged, walled in dressed stone, with a low carved rail, lions and the way through to the bridge
function terrace(c, id, o, bridge) { const S = c.stone, k = c.rk; let b = "";
  // the bridge over the gap to the stair, one arch with a red rail
  if (bridge) b += P("M372 700Q412 676 462 706L462 713.5Q412 690.5 372 716Z", S[2]) + P("M372 700Q412 676 462 706L462 697.3Q412 670 374 695Z", S[0]) + Sk("M372 688Q412 662 462 691.3M372 694Q412 669 462 698.7", c.wood[0], 1.6) + P([[374, 699], [390, 691], [408, 687], [426, 688], [444, 694], [462, 705]].map(([x, y]) => rect(x - 1, y - 14, 2, 14)).join(""), c.wood[1]);
  b += P("M52 706L98 668H358L386 706L388 830H40Z", S[1]) + P("M52 706L98 668H358L386 706Z", S[0]);
  let jn = ""; [680, 692].forEach(y => { const t = (y - 668) / 38; jn += seg(98 - 46 * t, y, 358 + 28 * t, y); }); [[132, 98], [172, 148], [212, 198], [252, 250], [292, 300], [330, 346]].forEach(([a, q]) => { jn += seg(a, 668, q, 706); }); b += Sk(jn, S[1], 1.2);
  // the wall below, in courses, darker toward the left
  let cs = ""; [724, 743, 762, 781].forEach((y, i) => { cs += seg(n1(52.8 - (y - 706) * 12 / 124), y, 385.8, y); for (let x = 70 + (i % 2) * 24; x < 380; x += 48) cs += seg(x, y - 18, x, y); });
  b += P("M52 706H200L190 830H40Z", S[2], `opacity=".6"`) + Sk(cs, S[2], 1.2) + P("M48 706H390V712H48Z", S[2]) + P("M48 704H390V708H48Z", S[0]);
  b += railing(c, [[100, 672], [128, 670]], .9) + railing(c, [[330, 670], [358, 672]], .9);
  b += at(228, 686, 1, paifang(c, id, o)) + burner(c, id, 228, 703, .8);
  b += railing(c, [[108, 709], [130, 709], [152, 709], [174, 709]], 1) + railing(c, [[284, 709], [306, 709], [328, 709], [350, 709]], 1) + at(80, 710, 1.12, lion(c)) + at(372, 710, 1.12, lion(c, 1), true);
  if (c.dk) b += warm(id, 149, 688, 74, 17, .9) + warm(id, 307, 688, 74, 17, .9);
  // steps down toward us between the rails
  b += [0, 1, 2, 3, 4, 5].map(i => P(rect(180 - i * 3, 708 + i * 9, 96 + i * 6, 4.5), S[0]) + P(rect(180 - i * 3, 712.5 + i * 9, 96 + i * 6, 4.5), S[2])).join("");
  return b; }
// a bronze incense burner on three legs, a thread of smoke
const burner = (c, id, x, y, s) => at(x, y, s, P("M-10 0L-8 -10H-4L-6 0ZM10 0L8 -10H4L6 0ZM-1.8 -2H1.800V-9H-1.800Z".replace(/00/g, ""), c.gold[2]) + P("M-15 -20C-15 -10 -9 -7 0 -7C9 -7 15 -10 15 -20Z", c.gold[2]) + P("M2 -7C10 -7.5 15 -10 15 -20H7C8 -14 6 -10 2 -7Z", c.gold[1]) + P(rect(-17, -23, 34, 4), c.gold[1]) + P("M-17 -23C-20 -28 -18 -32 -14 -31L-14 -28C-16 -28 -16 -26 -14 -23ZM17 -23C20 -28 18 -32 14 -31L14 -28C16 -28 16 -26 14 -23Z", c.gold[1]) + Sk("M-9 -15q3 -3 6 0t6 0t6 0", c.gold[0], 1))
  + [0, 1, 2].map(i => AN("s-rise", P(ell(x + (i - 1) * 2, y - 30 * s - i * 9, 3.4 - i * .5, 5), c.cl[1], `opacity=".7"`), `animation-duration:6s;animation-delay:-${i * 2}s;--h:-34px`)).join("");

const TREES = (c, id) => PINES(c).map((p, i) => `<g id="${id}t${i}">${p}</g>`).join("") + `<g id="${id}pw">${paw(c)}</g><g id="${id}pd">${paw(c, true)}</g>`;
module.exports = (dk, o = {}) => { const c = C[dk ? "D" : "L"], id = "dp" + (dk ? "d" : "l") + (o.tall ? "t" : ""), a = {no: o.no || "03", of: o.of || 10, kind: o.kind || "FOUNDER"}; seed(5); useN = 0; const TR = TREES(c, id); seed(7);
  const {D, b} = (o.tall ? tall : wide)(c, id, a);
  return mini((`<svg viewBox="${o.tall ? "0 0 390 844" : `0 0 ${W} ${H}`}" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" data-fin="7" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="Dragon's Peak: a mountain temple above the clouds, with a jade dragon asleep, coiled round the peak"><defs>${DEFS(c, id)}${TR}${D}</defs>${b}</svg>`).replace(/(<path[^>]*) stroke-linecap="round" stroke-linejoin="round"/g, "$1")); };
// the phone's picture: the temple at the top, the dragon round its peak with its head in view, the stair, and the gate at the foot
function tall(c, id, o) { let D = "", b = ""; const cx = 172, top = 268, PI = Math.PI;
  b += skyAndSun(c, id, [-130, 0, 650, 844], 322, 148, 38) + layer(26, -4, mist(id, 300, 160, 190, 9, .9) + mist(id, 30, 128, 200, 8, .5), 12);
  b += needles(c, id, [[-90, 300, 90, 240], [-20, 340, 60, 200], [34, 306, 62, 260], [330, 330, 60, 220], [386, 296, 70, 260], [470, 330, 80, 240]], "f1", "f1h", .7) + farPagoda(34, 310, .7, c.far[1]) + farPagoda(386, 300, .7, c.far[1]);
  b += layer(34, -9, crest(id, -160, 560, 520, hump([.1, .12, 70], [.34, .1, 60], [.7, .1, 84], [.95, .12, 60]), [8, 30], "cd"), 8);
  b += [[34, 150, .95, 0], [66, 176, .75, -.5]].map(([x, y, k, d], i) => `<g transform="translate(${x} ${y})"><g class="sa s-dp-fly" style="--fx:${620 + i * 10}px;--bx:${-285 - i * 5}px;animation-duration:40s;animation-delay:-${i * .6}s">${crane(c, k, d)}</g></g>`).join("");
  // rocks either side: seen whole on a tablet, their edges on a phone
  seed(311); b += [{x: [-116, -78], y: 372, b: [-134, -70], yb: 844}, {x: [-84, -22], y: 318, b: [-100, -10], yb: 844}, {x: [-30, 4], y: 420, b: [-44, 18], yb: 844, div: .3}].map(q => column(c, {...q, u: .8})).join("") + at(-22, 420, .6, tree(id, 0)) + at(-66, 320, .74, tree(id, 0)) + at(-54, 321, .6, shrine(c, id)) + at(-104, 374, .6, tree(id, 1));
  seed(97); const wf = falls(c, id, 1, [[450, 451, 454], [462, 447, 459], [474, 444, 462], [500, 442, 464], [560, 440, 467], [566, 434, 476], [640, 430, 480], [760, 426, 486]], {n: 6}); D += wf.defs;
  b += column(c, {x: [436, 476], y: 424, b: [430, 480], yb: 844, u: .8, ledges: 1, div: .5}) + column(c, {x: [404, 446], y: 410, b: [380, 444], yb: 844, u: .8}) + column(c, {x: [462, 518], y: 366, b: [470, 540], yb: 844, u: .8, div: .3}) + P(poly([[438, 432], [454, 424], [468, 430], [469, 470], [462, 484], [446, 484], [438, 468]]), c.rk[3]) + wf.body;
  b += at(492, 370, .76, tree(id, 2), true) + at(420, 414, .6, tree(id, 0), true) + `<rect x="-130" y="540" width="650" height="310" fill="url(#${id}fog)"/>`;
  b += layer(30, -14, bank(id, -160, 70, 800, [[.2, .2, 150], [.6, .2, 190], [.95, .1, 130]], [6, 17], "cb") + bank(id, 260, 560, 800, [[.12, .12, 120], [.4, .12, 176], [.8, .2, 150]], [6, 17], "cb"), 8);
  const dr = dragon(c, id, {cx, rock: 114, r: [146, 120], a: [-.3 * PI, -3.58 * PI], y: [500, 298], n: 24, per: 4, w: u => 27 + 35 * Math.sin(Math.min(1, u * 1.15 + .08) * PI * .72), ts: .66,
    tail: [[356, 522, 20, 5, 1], [364, 552, 20, 9, 1], [354, 575, 14, 13, 1], [334, 583, 0, 17, .9], [306, 574, -20, 22, .6], [276, 546, -60, 26, .4]], neck: [[262, 348, 112, 41, .3], [290, 350, 108, 38, .5]]});
  b += dr.back; seed(23);
  b += [{x: [58, 94], y: 312, b: [28, 86], yb: 800}, {x: [252, 290], y: 304, b: [270, 326], yb: 800, div: .3}, {x: [57, 136], y: top + 3, b: [46, 132], yb: 800}, {x: [204, 270], y: top + 2, b: [206, 282], yb: 800, div: .36}, {x: [124, 214], y: top, b: [120, 220], yb: 800, ledges: 3}].map(q => column(c, {...q, u: .72})).join("");
  const lg = [[232, 402], [270, 404], [330, 406], [392, 408], [397, 413], [384, 422], [362, 430], [344, 446], [320, 456], [313, 472], [311, 520], [301, 560], [270, 622], [250, 560]];
  b += P(poly(lg), c.rk[1]) + P(poly([[232, 414], [308, 418], [292, 456], [274, 496], [250, 500]]), c.rk[2]) + P(poly([[330, 414], [395, 413], [384, 422], [362, 430], [344, 446], [332, 450]]), c.rk[0], `opacity=".5"`) + P(poly([[232, 402], [270, 404], [330, 406], [392, 408], [397, 413], [350, 415], [290, 413], [240, 414]]), c.rk[0]) + P(crack([[308, 417], [304, 432], [296, 448]], 2.4) + crack([[350, 415], [346, 428], [338, 440]], 2.2), c.rk[3]);
  b += P(poly([[54, 273], [70, 267], [262, 267], [274, 272], [270, 277], [180, 275], [110, 278], [60, 277]]), c.rk[0]);
  const u = .84; b += stair(c, id, [246, 706], [[288, 676, 30], [238, 629, 26], [281, 585, 30], [168, 482, 0]], u) + stair(c, id, [118, 446], [[190, 408, 32], [120, 366, 0]], u);
  b += at(100, 269, .62, plum(c)) + at(77, 271, .62, bellHouse(c, id)) + at(cx + 4, 269, .6, pagoda(c, id)) + lamp(c, id, 260, 270, .56) + stair(c, id, [110, 312], [[163, 277, 27, {lamp: 0, lanes: 1}]], u);
  if (c.dk) b += warm(id, 172, 278, 120, 22, .5) + warm(id, 313, 652, 44, 34, .5) + warm(id, 217, 605, 40, 30, .5) + warm(id, 297, 560, 44, 34, .5) + warm(id, 217, 386, 44, 30, .5);
  b += dr.shade + limb(c, id, [214, 466], [246, 494], [230, 516], 29, 78, {dk: 1, s: .62, sh: 1}) + dr.front + limb(c, id, [84, 462], [114, 496], [90, 516], 38, 76, {s: .7, bx: 4, by: -6, sh: 1});
  const hd = headGroup(c, id); b += `<g transform="translate(256 350) rotate(2) scale(.7)">${hd.back}${hd.front}</g>` + wisp(c, 349, 337.5, .6) + breath(c, id, 349, 332, [[0, 0], [10, -14], [2, -40], [-18, -66], [-14, -100], [8, -120]], [[12, -24, 5.5, 1, 2.1], [-14, -52, 7.5, -1, 2.3], [-6, -76, 6.5, 1, 2.5], [-24, -90, 11, -1, 2.6], [0, -108, 9, 1, 2.8], [8, -128, 14, 1, 3]], 9);
  b += layer(22, -3, mist(id, 60, 420, 130, 11, .85) + mist(id, 300, 520, 170, 13, .8), 12);
  b += layer(28, -8, bank(id, -150, 100, 830, [[.1, .16, 130], [.45, .12, 100], [.86, .16, 120]], [6, 17], "cb") + bank(id, 240, 560, 836, [[.14, .1, 100], [.36, .1, 132], [.7, .12, 170], [.96, .1, 130]], [6, 17], "cb"), 8);
  b += letGo(c, id, [[92, 670, .72, -60, 560, .9], [214, 670, .75, 26, 590, 1.1], [110, 600, .62, -30, 520, 1.6], [196, 590, .7, 58, 500, 1.5], [150, 580, .6, 6, 540, 2], [240, 690, .66, -22, 640, 2.2], [66, 690, .6, -44, 600, 2.5], [180, 580, .6, 84, 530, 2.7]]);
  b += `<g transform="translate(153 744) scale(.9) translate(-228 -706)">${terrace(c, id, o)}</g>`;
  b += layer(24, -2, bank(id, -150, 40, 880, [[.1, .2, 130], [.5, .2, 100], [.9, .1, 118]], [6, 17], "ca") + P("M20 890V822A15 15 0 0 1 48 814A10 10 0 0 1 63 822A12 12 0 0 1 81 833A9 9 0 0 1 93 843L96 890Z", `url(#${id}ca)`) + bank(id, 262, 560, 880, [[.08, .08, 110], [.3, .1, 146], [.6, .12, 120], [.92, .12, 170]], [6, 17], "ca") + bank(id, -150, 560, 890, [[.2, .2, 60], [.6, .2, 66], [.9, .1, 70]], [6, 17], "ca", 2), 6);
  b += `<g class="sa s-swayb" style="--a:.7deg;animation-duration:7s;transform-origin:100% 40%">${wood(c, [[540, 74], [480, 92], [430, 88], [384, 104], [352, 106]], 9, 2)}${pad(c, 492, 72, 40, 11)}${pad(c, 440, 92, 42, 11)}${pad(c, 384, 108, 34, 9)}${pad(c, 344, 112, 22, 6.5)}</g>`;
  b += drift(c, id, [[36, 236, .6], [352, 252, .6], [300, 612, .7], [18, 604, .66]].concat(c.dk ? [[352, 660, .7], [24, 480, .5], [270, 96, .4], [-60, 560, .8], [440, 580, .8]] : []), [[58, 214], [10, 300], [110, 120], [260, 210], [20, 552], [336, 480], [-50, 240], [450, 260]]);
  return {D, b}; }
