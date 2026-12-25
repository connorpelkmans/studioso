// -- batch aviation engines
function aviation_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function aviation_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return aviation_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - aviation_ease((T - c) / (d - c)); }
var aviation_gc = null;
function aviation_ctx() { return aviation_gc || (aviation_gc = document.createElement('canvas').getContext('2d')); }
// a lamp: a flat dot
function aviation_dot(c, col, x, y, r, a) { if (a <= 0.01 || r <= 0) return; c.globalAlpha = Math.min(1, a); c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; }
// a list of [path, color, stroke] made ready for canvas, and drawn
function aviation_comp(list) { return list.filter(function (q) { return q[0]; }).map(function (q) { var o = q[2] && typeof q[2] === 'object' ? q[2] : {w: q[2] || 0}; return {p: new Path2D(q[0]), c: q[1], w: o.w || 0, eo: o.eo, butt: o.butt, da: o.da ? o.da.split(' ').map(Number) : null, off: o.off || 0}; }); }
function aviation_put(c, L) { for (var i = 0; i < L.length; i++) { var q = L[i]; if (q.w) { c.strokeStyle = q.c; c.lineWidth = q.w; c.lineCap = q.butt ? 'butt' : 'round'; c.lineJoin = 'round'; if (q.da) { c.setLineDash(q.da); c.lineDashOffset = q.off; } c.stroke(q.p); if (q.da) c.setLineDash([]); } else { c.fillStyle = q.c; c.fill(q.p, q.eo ? 'evenodd' : 'nonzero'); } } }
function aviation_vg(y0, y1, st) { var g = aviation_ctx().createLinearGradient(0, y0, 0, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }

ENGINES.aviation = function (A, v, dk) {
  var W = v.bw, H = v.bh, ph = A.ph, S = A.S, u = A.u, C = aviation_C[dk ? 'D' : 'L'], cx = A.cx, RX = ph ? A.cx : W * 0.47, hz = A.hz, T0 = -99, i, k, TAU = Math.PI * 2, OFF = -99;
  var sx = A.sun[0], sy = A.sun[1], sr = A.sun[2], END = 6.3;
  // ---- things made once
  var PLANE = aviation_comp(aviation_plane(C)), DINO = aviation_comp(aviation_dino(C, A.dino[2])), YOKE = A.yokes.map(function (y) { return aviation_comp(aviation_yoke(C, y[2], y[3])); }), LEV = A.levs.map(function (l) { return aviation_comp(aviation_lever(C, l.k, l.bx - l.x, l.by - l.y, u * (ph ? 1.12 : 1.02))); });
  // the scene's own clouds, each drawn once and thrown about after that
  function puff(k, s, f, c) { var cv = document.createElement('canvas'); cv.width = 650; cv.height = 550; var o = cv.getContext('2d'), m = {A: [131, 26], B: [159, 12], C: [173, 20], D: [63, 6]}[k], q = aviation_cloud(k, 325 - f * m[0] * s, 275 + m[1] * s, s, f); [[q[0], c[0]], [q[1], c[1]]].forEach(function (z) { if (z[0]) { o.fillStyle = z[1]; o.fill(new Path2D(z[0])); } }); return cv; }
  var PUFF = [puff('A', 2.4, 1, C.clN), puff('C', 1.8, -1, C.clN), puff('B', 1.95, 1, C.clN)], WISP = [puff('D', 4.6, 1, C.clM), puff('D', 4.6, -1, C.clM)];
  // numbers for the screens, each made the first time it's wanted
  var NUM = {}; function num(s, h) { var key = s + '|' + h; return NUM[key] || (NUM[key] = new Path2D(aviation_tx(s, 0, 0, h))); }
  function text(c, s, x, y, h, col, w) { c.save(); c.translate(x, y); c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(num(String(s), h)); c.restore(); }
  // the dials' moving parts
  var DIAL = A.dials.filter(function (d) { return d[0] !== 'inop'; }).map(function (d, n) { var r = d[3], D = aviation_DIALS[d[0]], o = {k: d[0], x: d[1], y: d[2], r: r, D: D, n: n, top: aviation_comp(aviation_dialTop(C, d))};
    if (d[0] === 'adi') { var l = ''; for (k = -3; k <= 3; k++) if (k) l += aviation_ln([[-r * (k % 2 ? 0.14 : 0.28), k * r * 0.17], [r * (k % 2 ? 0.14 : 0.28), k * r * 0.17]]); o.lad = new Path2D(l + aviation_ln([[-r * 1.4, 0], [r * 1.4, 0]])); o.clip = new Path2D(aviation_c(0, 0, r * 0.93)); }
    else if (d[0] === 'dg') { var B = []; aviation_card(B, 0, 0, r, 0, C); o.card = aviation_comp(B); }
    else if (d[0] === 'tc') o.pl = new Path2D(aviation_tcp(r));
    else if (d[0] === 'clk') { o.hr = new Path2D(aviation_needle(0, 0, 0, r * 0.46, r * 0.07, r * 0.1)); o.mn = new Path2D(aviation_needle(0, 0, 0, r * 0.72, r * 0.05, r * 0.12)); o.sc = new Path2D(aviation_needle(0, 0, 0, r * 0.78, r * 0.02, r * 0.2)); }
    else { o.long = new Path2D(aviation_needle(0, 0, 0, r * 0.78, r * 0.05, r * 0.2)); o.short = new Path2D(aviation_needle(0, 0, 0, r * 0.46, r * 0.06, r * 0.1)); }
    return o; });
  // the map: a route that never ends, with fields of land beside it
  var ROUTE = []; for (k = 0; k < 14; k++) ROUTE.push((hash(k * 3.7) - 0.5) * 0.36); var LAND = []; for (k = 0; k < 7; k++) LAND.push([(k % 2 ? 1 : -1) * (0.3 + 0.16 * hash(k * 5)), k / 7, 0.09 + 0.08 * hash(k * 9), hash(k) * 6]);
  // the compass card: read off its near side, so the numbers grow to the left
  var K0 = A.card, CARD = (function () { var d = '', t = ''; for (var h = -30; h < 400; h += 10) { var xx = -h * 1.05 * u, hh = (h + 360) % 360; d += 'M' + PT(xx, K0[3] * 0.4) + 'V' + n1(h % 30 ? K0[3] * 0.24 : K0[3] * 0.12); if (h % 30 === 0) t += aviation_tx(({0: 'N', 90: 'E', 180: 'S', 270: 'W'})[hh] || String(hh / 10), xx, -K0[3] * 0.12, 10 * u); } return [new Path2D(d), new Path2D(t)]; })();
  var gFlood = aviation_vg(A.gs, A.gs + H * 0.34, [[0, dk ? 'rgba(150,176,186,0)' : 'rgba(255,226,160,0)'], [0.16, dk ? 'rgba(150,176,186,1)' : 'rgba(255,226,160,1)'], [0.45, dk ? 'rgba(130,156,166,0.4)' : 'rgba(255,220,150,0.4)'], [1, dk ? 'rgba(130,156,166,0)' : 'rgba(255,220,150,0)']]);
  // ---- things that live
  var wisps = []; for (k = 0; k < 3; k++) wisps.push({x: hash(k * 7.7) * (W + 300) - 150, y: hz - (22 + 60 * hash(k * 1.3)) * u, s: (0.12 + 0.13 * hash(k * 3)) * u, v: (6 + 7 * hash(k * 5)), p: k % 2});
  var birds = [], nextB = dk ? 1e9 : 5, liner = null, nextL = 3;
  // needles: where each one is, chasing where it should be
  var ND = DIAL.map(function (d) { return d.D.v == null ? 0 : d.D.v; }), roll = 0, pitch = 0, head = 92, alt = 3500, eng = 0.68, dist = 0, prop = 0;
  // ---- the take-off run: the ground coming at us; h is the horizon, sc how far we've rolled
  var gSkyR = aviation_vg(-H * 0.5, 0, dk ? [[0, '#070C14'], [0.45, '#101C26'], [0.8, '#22333A'], [1, '#39443F']] : [[0, '#5E9BC2'], [0.45, '#98C0CE'], [0.8, '#E2DDBE'], [1, '#F2C68C']]);
  var gGrass = aviation_vg(0, H * 0.4, dk ? [[0, '#1C2A2A'], [0.2, '#152120'], [1, '#0D1615']] : [[0, '#C9C088'], [0.18, '#A5AE66'], [1, '#869450']]), gTar = aviation_vg(0, H * 0.4, dk ? [[0, '#171F22'], [1, '#090D0F']] : [[0, '#878A80'], [1, '#525652']]);
  var HILL = (function () { var a = [], b = []; for (var x = -400; x <= W + 400; x += 26) { a.push([x, -(16 + 10 * Math.sin(x * 0.011) + 7 * Math.sin(x * 0.027 + 2)) * (ph ? 0.8 : 1)]); b.push([x, -(7 + 4 * Math.sin(x * 0.019 + 1) + 3 * Math.sin(x * 0.05)) * (ph ? 0.8 : 1)]); } var f = function (p) { return new Path2D(aviation_pg(p.concat([[W + 400, 2], [-400, 2]]))); }; return [f(a), f(b)]; })();
  var RW = W * (ph ? 0.36 : 0.3), RH = H * 0.24, SPAN = 9;   // half the runway's width and the eye's height where z = 1, and how far it goes on
  function pz(z) { return RH / z; }
  // a clump of trees along the boundary, cut out in two pieces
  function tree(c, x, y, s, id) { c.save(); c.translate(x, y); c.scale(s * (id % 2 ? -1 : 1), s); c.fillStyle = C.wood; c.fill(TREE[id % 3]); c.fillStyle = C.hedge; c.fill(TREE[3 + id % 3]); c.restore(); }
  var TREE = ['M-0.9 0C-1.1 -0.5 -0.8 -0.7 -0.6 -0.7C-0.7 -1.3 -0.3 -1.7 0 -1.6C0.2 -1.3 0.2 -1 0.5 -1C0.9 -0.9 0.9 -0.4 0.8 0Z', 'M-0.4 0L-0.1 0V-0.4C-0.5 -0.6 -0.5 -1.4 0 -2.1C0.4 -1.5 0.5 -0.6 0.1 -0.4V0H1.2C1.3 -0.4 0.9 -0.6 0.8 -0.5C0.6 -0.8 0.3 -0.6 0.3 0Z', 'M-1.2 0C-1.2 -0.5 -0.9 -0.8 -0.5 -0.7C-0.3 -1.1 0.2 -1.2 0.5 -0.8C1 -0.9 1.3 -0.4 1.2 0Z', 'M0 -1.6C0.2 -1.3 0.2 -1 0.5 -1C0.9 -0.9 0.9 -0.4 0.8 0H0.3C0.4 -0.5 0 -0.6 0.1 -0.9C0.1 -1.2 -0.1 -1.3 0 -1.6Z', 'M0 -2.1C0.4 -1.5 0.5 -0.6 0.1 -0.4C0.2 -0.9 0.1 -1.5 0 -2.1Z', 'M0.5 -0.8C1 -0.9 1.3 -0.4 1.2 0H0.4C0.6 -0.3 0.3 -0.5 0.5 -0.8Z'].map(function (d) { return new Path2D(d); });
  function towerAt(c, x, y, s) { c.fillStyle = C.twr; c.fillRect(x - 0.16 * s, y - 2.2 * s, 0.32 * s, 2.2 * s); c.fillStyle = C.bldgSh; c.fillRect(x + 0.03 * s, y - 2.2 * s, 0.13 * s, 2.2 * s); c.fillStyle = C.glass; c.beginPath(); c.moveTo(x - 0.42 * s, y - 2.78 * s); c.lineTo(x + 0.42 * s, y - 2.78 * s); c.lineTo(x + 0.3 * s, y - 2.2 * s); c.lineTo(x - 0.3 * s, y - 2.2 * s); c.fill(); c.fillStyle = C.bldg; c.fillRect(x - 0.5 * s, y - 2.92 * s, s, 0.16 * s); c.fillRect(x - 0.34 * s, y - 2.26 * s, 0.68 * s, 0.1 * s); c.fillRect(x - 1.7 * s, y - 0.66 * s, 1.5 * s, 0.66 * s); c.fillStyle = C.glass; c.fillRect(x - 1.56 * s, y - 0.48 * s, 1.2 * s, 0.2 * s); }
  function hangar(c, x, y, s) { c.fillStyle = C.bldg; c.fillRect(x - s, y - 0.62 * s, 2 * s, 0.62 * s); c.fillStyle = C.roof; c.beginPath(); c.ellipse(x, y - 0.58 * s, 1.06 * s, 0.5 * s, 0, Math.PI, 0); c.fill(); c.fillStyle = dk ? C.glass : C.bldgSh; c.fillRect(x - 0.64 * s, y - 0.56 * s, 1.28 * s, 0.56 * s); c.fillStyle = dk ? '#A8702A' : '#A19C88'; for (var q = -1; q < 2; q++) c.fillRect(x + q * 0.32 * s - 0.02 * s, y - 0.56 * s, 0.04 * s, 0.56 * s); }
  function runway(c, T) {
    var go = Math.max(0, T - 0.45), s = 1.1 * go + 2.6 * go * go, rise = aviation_ease((T - 2.0) / 1.25), hY = hz + (ph ? 8 : 14) + rise * H * 0.3, rl = -rise * 0.17, sh = Math.min(1, go) * (1 - rise) * 1.4;
    c.save(); c.translate(RX + Math.sin(T * 61) * sh * 0.6, hY + Math.sin(T * 47) * sh); c.rotate(rl);
    c.fillStyle = gSkyR; c.fillRect(-W, -H * 1.1, W * 2, H * 1.1 + 2);
    aviation_dot(c, C.sunC, sx - RX, sy - hz - 6, sr, 1);
    c.save(); c.translate(-RX, 0); c.fillStyle = dk ? '#2B3A3D' : '#C9BE94'; c.fill(HILL[0]); c.fillStyle = dk ? '#17211F' : '#93A06A'; c.fill(HILL[1]); c.restore();
    c.fillStyle = gGrass; c.fillRect(-W, 0, W * 2, H);
    var lift = 1 + rise * 2.4, RHl = RH * lift, y = function (z) { return RHl / z; }, x = function (q, z) { return q * RW / z; }, band = function (q0, q1, z0, z1) { c.moveTo(x(q0, z0), y(z0)); c.lineTo(x(q1, z0), y(z0)); c.lineTo(x(q1, z1), y(z1)); c.lineTo(x(q0, z1), y(z1)); c.closePath(); };
    // mown stripes, the tarmac, its white edges, the center line running at us
    var per = 1.6, off = s % per, z, n, zn = 0.36;
    c.fillStyle = dk ? 'rgba(170,190,170,0.05)' : 'rgba(120,132,66,0.22)'; c.beginPath(); for (n = 0; n < 9; n++) { z = n * per - off; if (z + per * 0.5 < zn) continue; band(-9, 9, Math.max(zn, z), z + per * 0.5); } c.fill();
    c.fillStyle = gTar; c.beginPath(); band(-1, 1, zn, 40); c.fill();
    c.fillStyle = C.mark; c.beginPath(); band(-0.96, -0.9, zn, 40); band(0.9, 0.96, zn, 40); for (n = 0; n < 16; n++) { z = n * 0.8 - s % 0.8; if (z + 0.42 < zn) continue; band(-0.035, 0.035, Math.max(zn, z), z + 0.42); }
    // the threshold's bars and the touchdown marks go by first
    [[1.1, 1.7]].forEach(function (q) { var a = q[0] - s, b = q[1] - s; if (b > zn) for (n = 0; n < 8; n++) { var q0 = -0.8 + n * 0.205 + (n > 3 ? 0.05 : 0); band(q0, q0 + 0.11, Math.max(zn, a), b); } }); [3.4, 5.4, 7.4].forEach(function (q) { if (q + 0.7 - s > zn) [-0.6, -0.4, 0.3, 0.5].forEach(function (q0) { band(q0, q0 + 0.1, Math.max(zn, q - s), q + 0.7 - s); }); }); c.fill();
    // what stands along the field: trees, hangars, the tower, far ones first
    var items = []; for (n = 0; n < 20; n++) { z = n * 1.05 + 0.5 - (s * 1) % 1.05; var id = n + Math.floor(s / 1.05); if (z < 0.42 || z > 14) continue; if (hash(id * 1.7) > 0.34) items.push([z, -1, id]); if (hash(id * 2.9) > 0.5) items.push([z + 0.2, 1, id]); }
    [[4.6, 'h'], [6.4, 'h'], [9.4, 't'], [13.5, 'h']].forEach(function (q) { z = q[0] - s; if (z > 0.42) items.push([z, q[1], 0]); }); items.sort(function (a, b) { return b[0] - a[0]; });
    items.forEach(function (q) { var zz = q[0], sc = RW * 0.34 / zz; if (q[1] === 'h') hangar(c, x(2.6, zz), y(zz), sc * 1.5); else if (q[1] === 't') towerAt(c, x(2.5, zz), y(zz), sc * 1.5); else tree(c, x(q[1] * (2.1 + 1.5 * hash(q[2] * 3.3)), zz), y(zz), sc * (0.8 + 0.5 * hash(q[2])), q[2]); });
    // the lamps: posts by day, streaks of light by night, all of them hurtling past
    c.save(); var spd = (1.1 + 5.2 * go) * 0.034; c.lineCap = 'round';
    for (n = 16; n >= 0; n--) { z = n * 0.55 + 0.2 - s % 0.55; if (z < zn) continue; [-1.12, 1.12].forEach(function (q) { var px = x(q, z), py = y(z), r = (ph ? 5 : 8) / z, z2 = z + spd * Math.min(1.6, z), qx = x(q, z2), qy = y(z2); c.fillStyle = C.body; c.fillRect(px - r * 0.26, py - r * 1.2, r * 0.52, r * 1.2); c.strokeStyle = dk ? 'rgba(242,168,70,0.6)' : 'rgba(255,253,242,0.6)'; c.lineWidth = r * 0.8; c.beginPath(); c.moveTo(px, py - r * 1.5); c.lineTo(qx, qy - r * 1.5 * z / z2); c.stroke(); aviation_dot(c, C.lampW, px, py - r * 1.5, r * 0.72, 1); }); }
    c.restore(); c.restore(); }
  // puffs streaming: out from ahead of us (into the cloud), or down past the glass (climbing out of it)
  var RUSH = []; for (k = 0; k < 22; k++) RUSH.push([hash(k * 2.3) * TAU, 0.15 + 0.85 * hash(k * 4.9), hash(k * 7.1), k % 3]);
  function rush(c, p, a) { if (p <= 0 || p >= 1) return; c.save(); c.globalAlpha = a; RUSH.forEach(function (q) { var w = p * 1.5 - q[2] * 0.5; if (w <= 0) return; var z = w * w * 1.9, x = RX + Math.cos(q[0]) * (z + 0.34) * W * 0.62 * q[1], y = hz + Math.sin(q[0]) * (z + 0.34) * H * 0.42 * q[1], s = (0.12 + z * 2.6) * u; c.globalAlpha = a * Math.min(1, w * 3); c.drawImage(PUFF[q[3]], x - 130 * s, y - 110 * s, 260 * s, 220 * s); }); c.restore(); }
  function fall(c, p) { if (p <= 0 || p >= 1) return; c.save(); RUSH.forEach(function (q, n) { if (n > 15) return; var y = H * (-0.35 + p * p * 1.5 + p * 0.3 * q[1]) + q[2] * H * 0.5 - H * 0.1, x = (n + 0.5) / 16 * W, s = (1.3 + q[1] * 1.5) * u; c.globalAlpha = 1 - aviation_ease((p - 0.6) / 0.4); c.drawImage(PUFF[q[3]], x - 130 * s, y - 110 * s, 260 * s, 220 * s); }); c.restore(); }
  // ---- the formation: in from the left, once round the sun, away to the right, three trails of smoke behind it
  var LR = (ph ? 74 : 112), LY = sy + (ph ? 4 : 2), L1 = sx + (ph ? 120 : 260), L2 = W - sx + 220, LC = TAU * LR, LEN = L1 + LC + L2, SM = [C.body, C.wing, C.stripe];
  function path(s, r) { var R = LR + r; if (s < L1) return [sx - L1 + s, LY + R, 0]; s -= L1; if (s < LC) { var a = s / LR; return [sx + Math.sin(a) * R, LY + Math.cos(a) * R, -a]; } s -= LC; var e = s / L2; return [sx + s, LY + R - e * e * H * 0.1, -e * 0.16]; }
  function flight(T) { return LEN * (0.98 * Math.max(0, Math.min(1, (T - 3.25) / 2.35))); }
  var ENDS = [-25, 0, 25].map(function (r) { return r * (ph ? 0.72 : 1); });
  function formation(c, T) { var s = flight(T), a = 1 - aviation_ease((T - 5.0) / 0.9); if (T < 3.25 || T > 6) return;
    ENDS.forEach(function (r, n) { var end = s - (n === 1 ? 0 : 74 * u), st = Math.max(0, end - 60 * u); if (end <= 0) return; if (a > 0) { c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; var p = new Path2D(), q; for (var z = 0; z <= end - 40 * u; z += 9) { q = path(z, r); if (z) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]); }
        c.globalAlpha = a; c.strokeStyle = SM[n]; c.lineWidth = (8.4 + (1 - a) * 7) * u; c.stroke(p); c.restore(); }
      q = path(end, r); flyer(c, q[0], q[1], (ph ? 0.4 : 0.52), q[2], T * 9 + n); }); }
  // one biplane, with its scarf streaming and its propeller turning
  function flyer(c, x, y, s, rot, sc) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s); var f = aviation_scarf(sc); c.fillStyle = C.scarf; c.beginPath(); f.forEach(function (q, n) { if (n) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fill(); aviation_put(c, PLANE);
    var pa = Math.abs(Math.cos(prop)); c.fillStyle = dk ? 'rgba(220,214,190,0.22)' : 'rgba(255,250,232,0.5)'; c.beginPath(); c.ellipse(53.4, 0.5, 2.6, 21, 0, 0, 7); c.fill(); c.fillStyle = C.strut; c.beginPath(); c.ellipse(53.4, 0.5, 1.5, 3 + 18 * pa, 0, 0, 7); c.fill(); c.fillStyle = C.bodyHi; c.beginPath(); c.arc(53, 0.5, 3.2, 0, 7); c.fill();
    // by night: green on the wing we can see (its right one), white on the tail
    if (dk) { aviation_dot(c, C.lampG, -15, 21, 2.6, 1); aviation_dot(c, C.lampW, -59, -14, 2.8, Math.sin(sc * 0.42) > 0.9 ? 1 : 0.25); } c.restore(); }

  return {
    step: function (dt, t, f) {
      var T = t - T0, q, fin = T < END, g = Math.min(1, dt * 3.2);
      prop += dt * 26; dist += dt * (0.055 + (fin ? aviation_env(T, 0, 0.6, 4.6, 6) * 0.3 : 0));
      // the air: a slow turn one way and the other, banking into it, and what the finish does
      var wr = -0.055 * Math.cos(t * 0.19 * f.s) + 0.014 * Math.sin(t * 0.91 + 1), wp = 0.03 * Math.sin(t * 0.29 + 2) + 0.01 * Math.sin(t * 1.3);
      if (fin) { var up = aviation_env(T, 2.0, 2.9, 3.4, 4.8); wr = wr * (1 - aviation_env(T, 0, 0.3, 4.6, 6)) - up * 0.42; wp += up * 0.42; }
      roll += (wr - roll) * g; pitch += (wp - pitch) * g; head += (92 + 5 * Math.sin(t * 0.19 * f.s) + (fin ? 26 * aviation_env(T, 2.1, 3.4, 3.6, 5.8) : 0) - head) * g;
      // down to the runway in the cloud, then all the way back up
      alt += ((fin ? 3500 * (T < 0.45 ? 1 - aviation_ease(T / 0.45) : aviation_ease((T - 2.1) / 2.7)) : 3500 + 14 * Math.sin(t * 0.23)) - alt) * Math.min(1, dt * 14);
      eng += ((fin && T < 5 ? 0.9 : 0.68 + 0.012 * Math.sin(t * 1.1)) - eng) * Math.min(1, dt * 2.6);
      DIAL.forEach(function (d, n) { if (d.D.v == null) return; var w = d.D.v, z = Math.sin(t * (1.7 + n * 0.23) + n * 2) * 0.008 + Math.sin(t * 5.3 + n) * 0.003;
        if (fin) { if (d.k === 'asi') w = T < 0.5 ? 0.03 : T < 4.6 ? 0.03 + 0.57 * aviation_ease((T - 0.5) / 2.3) : w; else if (d.k === 'vsi') w += 0.3 * aviation_env(T, 2.1, 2.8, 3.8, 5); else if (d.k === 'rpm') w += 0.105 * aviation_env(T, 0.1, 0.6, 4.6, 5.8) + (n % 2) * 0.006; else if (d.k === 'oil') w += 0.12 * aviation_env(T, 0.2, 0.9, 4.6, 5.8); }
        ND[n] += (w + z - ND[n]) * Math.min(1, dt * 4); });
      wisps.forEach(function (w) { w.x -= w.v * dt * f.s; if (w.x < -190 * w.s) { w.x = W + 190 * w.s; w.y = hz - (22 + 60 * Math.random()) * u; } });
      if (t > nextB) { nextB = t + 16 + Math.random() * 10; var y0 = H * (0.27 + Math.random() * 0.05), n = ph ? 5 : 7; birds = []; for (q = 0; q < n; q++) { var e = Math.ceil(q / 2); birds.push({x: -20 - e * 15 * u, y: y0 + (q % 2 ? -1 : 1) * e * 6 * u, p: q * 0.7}); } }
      birds.forEach(function (b) { b.x += dt * 34 * u; b.y -= dt * 1.6; }); if (birds.length && birds[birds.length - 1].x > W + 40) birds = [];
      if (t > nextL) { nextL = t + 17 + Math.random() * 8; liner = {t: 0}; } if (liner) { liner.t += dt; if (liner.t > 11) liner = null; }
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, fin = T < END, k2, q, busy = fin ? aviation_env(T, 0, 0.4, 5, 6.1) : 0;
      // ================ outside the glass ================
      // geese going home
      if (birds.length) { ca.strokeStyle = '#46524C'; ca.lineWidth = 1.7 * u; ca.lineCap = ca.lineJoin = 'round'; ca.beginPath(); birds.forEach(function (b) { var w = Math.sin(tt * 7 + b.p) * 3.4 * u; ca.moveTo(b.x - 6 * u, b.y - w); ca.quadraticCurveTo(b.x - 2.6 * u, b.y - w * 0.7 - 1.4 * u, b.x, b.y); ca.quadraticCurveTo(b.x + 2.6 * u, b.y - w * 0.7 - 1.4 * u, b.x + 6 * u, b.y - w); }); ca.stroke(); }
      wisps.forEach(function (w) { ca.drawImage(WISP[w.p], w.x - 130 * w.s, w.y - 110 * w.s, 260 * w.s, 220 * w.s); }); ca.globalAlpha = 1;
      // the runway: lights running up both edges, the tower's beacon, and now and then someone taking off
      var gd = A.gnd, pj = function (X0, Z) { return [gd.vx + (X0 + gd.Xo) * gd.K / Z, hz + gd.Hh / Z]; }, run = (tt * 0.75) % 1.5;
      for (k2 = 0; k2 < 13; k2++) { var z1 = 1.08 + k2 * 0.17 + k2 * k2 * 0.0042, on = Math.max(0, 1 - Math.abs(k2 / 13 - run) * 7); if (on > 0) [-1.2, 1.2].forEach(function (s) { var p = pj(s, z1); aviation_dot(ca, C.lampW, p[0], p[1], (1.6 + 2.2 * on) * u / Math.sqrt(z1), 1); }); }
      aviation_dot(ca, C.lampR, A.beacon[0], A.beacon[1], (1.6 + 2.6 * Math.pow(Math.max(0, Math.sin(tt * 2.2)), 8)) * u, 1);
      if (liner) { var lt = liner.t, zl = 1.32 + 0.34 * lt * lt * 0.32, rise = Math.max(0, lt - 3.6), pl = pj(0, Math.min(zl, 3.9 + lt * 0.2)), sl = gd.K / Math.min(zl, 3.9 + lt * 0.2) * 0.62, yl = pl[1] - rise * rise * 4.6 * u, al = Math.min(1, lt * 2) * (1 - aviation_ease((lt - 8.6) / 2.2)); if (lt > 3.6) sl *= 1 - (lt - 3.6) * 0.05;
        ca.save(); ca.globalAlpha = al; if (rise < 1.6) { ca.fillStyle = 'rgba(20,34,66,' + (0.3 * (1 - rise / 1.6)) + ')'; ca.beginPath(); ca.ellipse(pl[0], pl[1] + 1, sl * 0.9, sl * 0.12, 0, 0, 7); ca.fill(); } ca.translate(pl[0] + rise * rise * 0.8 * u, yl); ca.rotate(rise * 0.02); ca.fillStyle = C.wing; ca.beginPath(); ca.moveTo(-sl, -sl * 0.3); ca.lineTo(sl, -sl * 0.3); ca.lineTo(sl * 0.2, -sl * 0.12); ca.lineTo(-sl * 0.2, -sl * 0.12); ca.fill(); ca.beginPath(); ca.arc(0, -sl * 0.26, sl * 0.19, 0, 7); ca.fill(); ca.fillRect(-sl * 0.42, -sl * 0.5, sl * 0.84, sl * 0.07); ca.fillStyle = C.body; ca.fillRect(-sl * 0.045, -sl * 0.82, sl * 0.09, sl * 0.5); if (dk) { aviation_dot(ca, C.lampR, -sl, -sl * 0.24, sl * 0.09, 1); aviation_dot(ca, C.lampG, sl, -sl * 0.24, sl * 0.09, 1); aviation_dot(ca, C.lampW, 0, -sl * 0.82, sl * 0.1, Math.sin(tt * 9) > 0.6 ? 1 : 0.2); } ca.restore(); }
      // our friend in the biplane: off for the finish (one of the three that loop is this one), back at the end of it
      var B = A.bp, bx = B[0] + Math.sin(tt * 0.23) * (ph ? 16 : 40), by = B[1] + Math.sin(tt * 0.51) * 7 * u + Math.sin(tt * 0.17 + 1) * 9 * u, br = -0.05 + 0.05 * Math.cos(tt * 0.51) + 0.035 * Math.sin(tt * 1.7) * Math.max(0, Math.sin(tt * 0.2)), away = 0;
      if (fin) away = T < 3 ? aviation_ease((T - 0.1) / 0.9) : 1 - aviation_ease((T - 4.95) / 1.3);
      if (away < 0.999) flyer(ca, bx + (T < 3 && fin ? 1 : -1) * away * W * 0.62, by - away * H * 0.06, B[2], br - away * 0.12, tt * 9);
      // ---------------- the finish: cloud, runway, cloud, light
      if (fin) {
        if (T > 0.42 && T < 3.42) runway(ca, T);
        rush(ca, T / 0.95, 1); rush(ca, (T - 2.35) / 1.15, 1);
        var wh = Math.max(aviation_env(T, 0.12, 0.42, 0.55, 1.0), aviation_env(T, 2.55, 3.2, 3.42, 3.95)); if (wh > 0) { ca.globalAlpha = wh; ca.fillStyle = C.clN[0]; ca.fillRect(-40, -40, W + 80, H * 0.75); ca.globalAlpha = 1; }
        fall(ca, (T - 3.35) / 1.0);
        // out on top: the whole sky warms and the sun swells a little
        var ry = aviation_env(T, 3.35, 3.9, 5, 6.1); if (ry > 0) { ca.globalAlpha = ry * (dk ? 0.16 : 0.34); ca.fillStyle = dk ? '#A9BBC0' : '#FFE9B4'; ca.fillRect(-40, -40, W + 80, H * 0.75); ca.globalAlpha = 1; aviation_dot(ca, '#FFFAE6', sx, sy, sr * (1 + 0.2 * ry), dk ? 0 : ry); }
        formation(ca, T); }

      // ================ inside ================
      var sec = (dk ? 564 : 412) * 60 + 8 + Math.floor(t), clock = [Math.floor(sec / 3600) % 12, Math.floor(sec / 60) % 60, sec % 60];   // 6:52 in the morning, 9:24 at night, and on from there
      DIAL.forEach(function (d) { var c = cb, r = d.r; c.save(); c.translate(d.x, d.y);
        if (d.k === 'adi') { c.save(); c.clip(d.clip); c.rotate(roll); var py = pitch * r * 1.7 + r * 0.1; c.fillStyle = C.adSky; c.fillRect(-r * 1.5, -r * 2, r * 3, r * 2 + py + 1); c.fillStyle = C.adGnd; c.fillRect(-r * 1.5, py, r * 3, r * 2.5); c.translate(0, py); c.strokeStyle = C.adLn; c.lineWidth = Math.max(1, r * 0.03); c.lineCap = 'round'; c.stroke(d.lad); c.restore(); }
        else if (d.k === 'dg') { c.rotate(-head * Math.PI / 180); aviation_put(c, d.card); }
        else if (d.k === 'tc') { c.translate(0, -r * 0.08); c.rotate(-roll * 1.1); c.fillStyle = C.needleB; c.fill(d.pl); }
        else if (d.k === 'clk') { var hh = clock[0] + clock[1] / 60; [[d.hr, hh * TAU / 12, C.needleB], [d.mn, (clock[1] + clock[2] / 60) * TAU / 60, C.needleB], [d.sc, clock[2] * TAU / 60, C.needle]].forEach(function (h) { c.save(); c.rotate(h[1]); c.fillStyle = h[2]; c.fill(h[0]); c.restore(); }); aviation_dot(c, C.hub, 0, 0, r * 0.08, 1); }
        else { if (d.k === 'alt') { c.save(); c.rotate(alt / 10000 * TAU); c.fillStyle = C.needleB; c.fill(d.short); c.restore(); }
          c.save(); c.rotate(d.k === 'alt' ? alt / 1000 * TAU : d.D.a0 + d.D.sw * ND[d.n]); c.fillStyle = C.needle; c.fill(d.long); c.restore(); c.fillStyle = C.hub; c.beginPath(); c.arc(0, 0, r * 0.13, 0, 7); c.fill(); }
        c.restore(); aviation_put(c, d.top); });
      // the screens
      A.scr.forEach(function (s, n) { var x0 = s[0], y0 = s[1], w = s[2], h = s[3]; cb.save(); cb.beginPath(); cb.rect(x0 + 1, y0 + 1, w - 2, h - 2); cb.clip(); cb.lineCap = cb.lineJoin = 'round';
        if (n || ph) { var ax = x0 + w * 0.5, ay = y0 + h * 0.8, leg = 0.52, m = dist / leg, i0 = Math.floor(m), fr = m - i0, wpx = function (j) { return ROUTE[((j % 14) + 14) % 14]; }, here = lerp(wpx(i0), wpx(i0 + 1), fr);
          cb.fillStyle = C.land2; LAND.forEach(function (l) { var ly = ((l[1] + dist * 0.55) % 1.3) - 0.15, lx = ax + (l[0] - here * 0.6) * w, lr = l[2] * w; cb.beginPath(); for (k2 = 0; k2 < 9; k2++) { var an = k2 / 9 * TAU, rr = lr * (0.8 + 0.3 * Math.sin(an * 3 + l[3])); if (k2) cb.lineTo(lx + Math.cos(an) * rr * 0.8, y0 + ly * h + Math.sin(an) * rr); else cb.moveTo(lx + Math.cos(an) * rr * 0.8, y0 + ly * h + Math.sin(an) * rr); } cb.closePath(); cb.fill(); });
          cb.strokeStyle = C.mag; cb.lineWidth = 2 * u; cb.beginPath(); for (k2 = -1; k2 < 4; k2++) { var wx = ax + (wpx(i0 + k2) - here) * w, wy = ay - (k2 - fr) * leg * h; if (k2 > -1) cb.lineTo(wx, wy); else cb.moveTo(wx, wy); } cb.stroke();
          cb.fillStyle = C.white; for (k2 = 0; k2 < 4; k2++) { cb.beginPath(); cb.arc(ax + (wpx(i0 + k2) - here) * w, ay - (k2 - fr) * leg * h, 2.8 * u, 0, 7); cb.fill(); }
          cb.strokeStyle = C.scrLn; cb.lineWidth = 1.2 * u; [0.62, 0.36].forEach(function (g2) { cb.beginPath(); cb.arc(ax, ay, h * g2, -Math.PI * 0.86, -Math.PI * 0.14); cb.stroke(); });
          text(cb, ('0' + Math.round(head)).slice(-3), x0 + 15 * u, y0 + h * 0.12, 7 * u, C.green, 1.1 * u); cb.fillStyle = C.white; cb.beginPath(); cb.moveTo(ax, ay - 8 * u); cb.lineTo(ax + 5.6 * u, ay + 6 * u); cb.lineTo(ax, ay + 3 * u); cb.lineTo(ax - 5.6 * u, ay + 6 * u); cb.closePath(); cb.fill(); }
        else { [0.27, 0.73].forEach(function (g3, j) { var gx = x0 + w * g3, gy = y0 + h * 0.34, r = h * 0.22, e = eng + 0.006 * Math.sin(tt * 2.3 + j * 2), ag = -Math.PI * 1.15 + Math.PI * 1.3 * e, col = e > 0.86 ? C.amber : C.green; cb.strokeStyle = col; cb.lineWidth = 4.4; cb.beginPath(); cb.arc(gx, gy, r, -Math.PI * 1.15, ag); cb.stroke(); cb.strokeStyle = C.white; cb.lineWidth = 2; cb.beginPath(); cb.moveTo(gx, gy); cb.lineTo(gx + Math.cos(ag) * r * 0.86, gy + Math.sin(ag) * r * 0.86); cb.stroke(); text(cb, Math.round(e * 110), gx, gy + r * 0.76, 9, col, 1.4); });
          [0.7, 0.72, 0.5, 0.56, 0.84, 0.4].forEach(function (b, j) { var hh = Math.min(1, b + 0.04 * Math.sin(tt * 1.3 + j * 1.7) + busy * 0.22 * (j < 4 ? 1 : 0)); cb.fillStyle = j === 4 ? C.amber : C.green; cb.fillRect(x0 + w * (0.1 + j * 0.145), y0 + h * (0.68 + 0.22 * (1 - hh)), w * 0.055, h * 0.22 * hh); }); }
        cb.restore(); });
      // the compass swings in its oil
      cb.save(); cb.beginPath(); cb.rect(K0[0] - K0[2] / 2 + 3 * u, K0[1] - K0[3] / 2, K0[2] - 6 * u, K0[3]); cb.clip(); cb.translate(K0[0] + (head + 1.6 * Math.sin(tt * 0.9)) * 1.05 * u, K0[1]); cb.strokeStyle = C.tick; cb.lineWidth = 1.1 * u; cb.lineCap = cb.lineJoin = 'round'; cb.stroke(CARD[0]); cb.strokeStyle = C.num; cb.lineWidth = 1.4 * u; cb.stroke(CARD[1]); cb.restore();
      cb.strokeStyle = C.needle; cb.lineWidth = 1.4 * u; cb.beginPath(); cb.moveTo(K0[0], K0[1] - K0[3] / 2); cb.lineTo(K0[0], K0[1] + K0[3] / 2); cb.stroke();
      // the gear light is red while the wheels are on their way up
      if (fin && T > 2.35 && T < 3.5 && A.warn.length) { cb.fillStyle = C.ledR; cb.beginPath(); cb.roundRect(A.warn[0], A.warn[1], A.warn[2], A.warn[3], 2); cb.fill(); }
      // the levers: pushed all the way forward for the finish
      var pu = fin ? aviation_env(T, 0.02, 0.5, 4.9, 6.1) : 0; A.levs.forEach(function (l, n) { var a = pu, jit = Math.sin(tt * 1.3 + n) * 0.5 * u; cb.save(); cb.translate(lerp(l.x, l.tx, a), lerp(l.y, l.ty, a) + (l.k === 'thr' ? jit : 0)); var s = 1 - a * 0.1; cb.scale(s, s); aviation_put(cb, LEV[n]); cb.restore(); });
      // the yokes turn with the roll and come back when the nose lifts
      A.yokes.forEach(function (y, n) { cb.save(); var pull = fin ? aviation_env(T, 1.95, 2.6, 3.3, 4.6) : 0; cb.translate(y[0], y[1] + (pitch * 26 + pull * 7) * y[2]); cb.scale(1 + pull * 0.05, 1 + pull * 0.05); cb.rotate(-roll * 0.9); aviation_put(cb, YOKE[n]); cb.restore(); });
      // the dinosaur rocks on its putty, a lot when things get exciting
      cb.save(); cb.translate(A.dino[0], A.dino[1]); cb.rotate(0.028 * Math.sin(tt * 2.1) + busy * 0.1 * Math.sin(tt * 15) * (1 - aviation_ease((T - 3) / 2))); aviation_put(cb, DINO); cb.restore();
      // light on the flight deck: lamps flicking by, then the sun flooding in
      if (fin) { var lum = Math.max(aviation_env(T, 3.3, 3.8, 5, 6.1), (dk ? 0.5 : 0.24) * aviation_env(T, 0.6, 0.9, 2.1, 2.6) * Math.pow(0.5 + 0.5 * Math.sin((T - 0.45) * (T - 0.45) * 28), 3)); if (lum > 0) { cb.save(); cb.globalCompositeOperation = 'lighter'; cb.globalAlpha = lum * (dk ? 0.42 : 0.12); cb.fillStyle = gFlood; cb.fillRect(-40, A.gs, W + 80, H * 0.34); cb.restore(); } }
    },
    finish: function (t) { T0 = t; birds = []; }
  };
};
UIC.aviation = {L: ['#2F5A64', '#1C3A42', 'rgba(255,253,244,0.88)', '#1C2A2C', '#51615F', '#2F5A64', '#2F5A64', '#7C958D', '#FFFFFF'], D: ['#1B2429', '#0B1013', 'rgba(14,19,22,0.84)', '#F4EEDD', '#B3AE9C', '#FFB650', '#FFB650', '#F0742A', '#1A1206']};
