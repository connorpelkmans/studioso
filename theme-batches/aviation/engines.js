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
  var sx = A.sun[0], sy = A.sun[1], sr = A.sun[2], END = 6.8;
  // ---- things made once
  var YOKE = A.yokes.map(function (y) { return aviation_comp(aviation_yoke(C, y[2], y[3])); }), LEV = A.levs.map(function (l) { return aviation_comp(aviation_lever(C, l.k, l.bx - l.x, l.by - l.y, u * (ph ? 1.12 : 1.02))); });
  // the scene's own thin clouds, each drawn once and moved about after that
  function puff(k, s, f, c) { var cv = document.createElement('canvas'); cv.width = 650; cv.height = 550; var o = cv.getContext('2d'), q = aviation_cloud(k, 325 - f * 43 * s, 275 + 11 * s, s, f); [[q[0], c[0]], [q[1], c[1]], [q[3], c[1]]].forEach(function (z) { if (z[0]) { o.fillStyle = z[1]; o.fill(new Path2D(z[0])); } }); return cv; }
  var WISP = [puff('D', 5.4, 1, C.clM), puff('D', 5.4, -1, C.clM)];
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
  var ND = DIAL.map(function (d) { return d.D.v == null ? 0 : d.D.v; }), roll = 0, pitch = 0, head = 92, alt = 3500, eng = 0.68, dist = 0;
  // ---- the landing. First the cloud: eight big ones that slide in from both sides until the glass is full, and out again
  var BIG = ['A', 'C', 'B'].map(function (k) { return aviation_cloud(k, 0, 0, 1, 1).map(function (d) { return new Path2D(d); }); }), BW = ph ? 560 : Math.max(1100, W * 0.92);
  var BANKS = [[-1, 1, 0.2, 1, 0, 0.12], [1, 0, 0.27, 0.9, 1, 0.02], [-1, 0, 0.36, 0.95, 1, 0], [1, 2, 0.4, 1.1, 0, 0.14], [-1, 2, 0.47, 1.1, 0, 0.1], [1, 1, 0.55, 1.05, 1, 0.04], [-1, 1, 0.62, 1.05, 1, 0.02], [1, 0, 0.72, 0.95, 0, 0.1]];   // side, shape, height, size, shade, how late
  function shut(T, a, b, c, d) { return T < a || T > d ? 0 : T < b ? (T - a) / (b - a) : T <= c ? 1 : 1 - (T - c) / (d - c); }
  function bank(c, p) { if (p <= 0) return; c.save(); var fill = aviation_ease((p - 0.62) / 0.36); if (fill > 0) { c.globalAlpha = fill; c.fillStyle = C.clM[1]; c.fillRect(-60, -60, W + 120, H * 0.76 + 60); c.globalAlpha = 1; }
    BANKS.forEach(function (b) { var q = aviation_ease((p * 1.16 - b[5]) / 1.02), s = BW / 290 * b[3], x = (b[0] < 0 ? -0.16 : 1.16) * W + b[0] * (1 - q) * (BW * b[3] + W * 0.1) + b[0] * -0.02 * W * p; c.save(); c.translate(x, H * b[2] + (1 - q) * 26 * u); c.scale(b[0] < 0 ? s : -s, s); var col = b[4] ? C.clN : C.clM; c.fillStyle = col[0]; c.fill(BIG[b[1]][0]); c.fillStyle = col[1]; c.fill(BIG[b[1]][1]); c.restore(); }); c.restore(); }
  // then the ground, seen down the glide path: z is how far ahead, q how far aside in half runways, w a place along the field
  var RW = W * (ph ? 0.36 : 0.27), THR = 7.3, LONG = 24, AIM = 2.3, YA = (A.gs - hz) * 0.345, HOR = hz + (ph ? 8 : 12);
  var gHaze = aviation_vg(0, 46 * u, [[0, C.haze], [0.25, dk ? 'rgba(56,66,62,0.7)' : 'rgba(243,211,162,0.75)'], [1, dk ? 'rgba(56,66,62,0)' : 'rgba(243,211,162,0)']]);
  var HILL = (function () { var a = []; for (var x = -500; x <= W + 500; x += 34) a.push([x, -(5 + 9 * Math.pow(Math.sin(x * 0.0042 + 0.4), 2) + 5 * hash(x * 0.7)) * u]); return new Path2D(aviation_pg(a.concat([[W + 500, 3], [-500, 3]]))); })();
  // a clump of trees, in two pieces
  var TREE = ['M-0.9 0C-1.1 -0.5 -0.8 -0.7 -0.6 -0.7C-0.7 -1.3 -0.3 -1.7 0 -1.6C0.2 -1.3 0.2 -1 0.5 -1C0.9 -0.9 0.9 -0.4 0.8 0Z', 'M-1.2 0C-1.2 -0.5 -0.9 -0.8 -0.5 -0.7C-0.3 -1.1 0.2 -1.2 0.5 -0.8C1 -0.9 1.3 -0.4 1.2 0Z', 'M0 -1.6C0.2 -1.3 0.2 -1 0.5 -1C0.9 -0.9 0.9 -0.4 0.8 0H0.3C0.4 -0.5 0 -0.6 0.1 -0.9C0.1 -1.2 -0.1 -1.3 0 -1.6Z', 'M0.5 -0.8C1 -0.9 1.3 -0.4 1.2 0H0.4C0.6 -0.3 0.3 -0.5 0.5 -0.8Z'].map(function (d) { return new Path2D(d); });
  function tree(c, x, y, s, id) { c.save(); c.translate(x, y); c.scale(s * (id % 3 ? -1 : 1), s); c.fillStyle = C.hedge; c.fill(TREE[id % 2]); c.fillStyle = C.wood; c.fill(TREE[2 + id % 2]); c.restore(); }
  function towerAt(c, x, y, s) { var R = function (col, a, b, w, h) { c.fillStyle = col; c.fillRect(x + a * s, y - b * s, w * s, h * s); }; R(C.bldg, -1.7, 0.66, 1.56, 0.66); R(C.bldgSh, -1.7, 0.66, 1.56, 0.1); R(C.glass, -1.52, 0.44, 1.14, 0.17); R(C.twr, -0.16, 2.2, 0.32, 2.2); R(C.bldgSh, -0.16, 2.2, 0.12, 2.2); c.fillStyle = C.glass; c.beginPath(); c.moveTo(x - 0.42 * s, y - 2.78 * s); c.lineTo(x + 0.42 * s, y - 2.78 * s); c.lineTo(x + 0.3 * s, y - 2.2 * s); c.lineTo(x - 0.3 * s, y - 2.2 * s); c.fill(); R(C.bldg, -0.5, 2.92, 1, 0.16); R(C.bldg, -0.34, 2.26, 0.68, 0.1); }
  function hangar(c, x, y, s) { c.fillStyle = C.bldg; c.fillRect(x - s, y - 0.62 * s, 2 * s, 0.62 * s); c.fillStyle = C.roof; c.beginPath(); c.ellipse(x, y - 0.58 * s, 1.06 * s, 0.5 * s, 0, Math.PI, 0); c.fill(); c.fillStyle = dk ? C.glass : C.bldgSh; c.fillRect(x - 0.64 * s, y - 0.46 * s, 1.28 * s, 0.46 * s); }
  var DIG = [[0, 0, 0.26, 1], [0.74, 0, 0.26, 1], [0.26, 0, 0.48, 0.16], [0.26, 0.84, 0.48, 0.16]], NINE = [[0, 0.84, 1, 0.16], [0, 0.42, 1, 0.16], [0, 0.58, 0.26, 0.26], [0.74, 0.16, 0.26, 0.68], [0.06, 0, 0.94, 0.16]];
  function land(c, T) {
    var s = 1.27 * (T - 0.92), za = THR + AIM - s, off = 0.42 * (1 - aviation_ease((T - 1.2) / 2.7)), hY = HOR + aviation_ease((T - 4.5) / 0.9) * H * 0.022, k, n, w, z;
    var y = function (z) { return YA * za / z; }, x = function (q, z) { return (q - off) * RW / z; }, zn = y(1) / (H * 0.32);
    var band = function (q0, q1, w0, w1) { var a = Math.max(zn, w0 - s), b = w1 - s; if (b <= a) return; c.moveTo(x(q0, a), y(a)); c.lineTo(x(q1, a), y(a)); c.lineTo(x(q1, b), y(b)); c.lineTo(x(q0, b), y(b)); c.closePath(); }, fill = function (col, list) { c.fillStyle = col; c.beginPath(); list.forEach(function (q) { band(q[0], q[1], q[2], q[3]); }); c.fill(); };
    // a soft ring of light round the sun or moon once the cloud opens
    var ring = aviation_env(T, 1.5, 2.6, 4.8, 5.6); aviation_dot(c, C.sunC, sx, sy, sr * (1.2 + 0.5 * ring), ring * (dk ? 0.12 : 0.3)); aviation_dot(c, C.sunC, sx, sy, sr * (1.3 + 1.2 * ring), ring * (dk ? 0.07 : 0.2));
    c.save(); c.translate(RX, hY); c.rotate(roll * 0.6);
    c.save(); c.translate(-RX, 0); c.fillStyle = C.haze; c.fill(HILL); c.restore();
    c.fillStyle = C.land; c.fillRect(-W, 0, W * 2, H);
    // fields either side of the airfield
    for (n = 12; n >= 0; n--) for (k = -8; k < 8; k++) { w = 1.5 + n * 2.6 + n * n * 0.25; var w2 = 1.5 + (n + 1) * 2.6 + (n + 1) * (n + 1) * 0.25, q0 = k * 4.4 + 2.2 * hash(n * 5.1); if (w2 - s < zn || Math.abs(x(q0 + 2, w2 - s)) > W + 200) continue; fill(C.fields[Math.floor(hash(k * 7.3 + n * 3.1 + 11) * 7)], [[q0, q0 + 4.4, w, w2]]); }
    fill(C.grass, [[-3, 7.6, THR - 5.6, THR + LONG + 3]]);
    fill(C.taxi, [[2.3, 2.9, THR + 0.4, THR + LONG - 4], [0.9, 2.4, THR + 0.4, THR + 1.1], [0.9, 2.4, THR + 9, THR + 10], [2.8, 6.4, THR + 4.4, THR + 8.6]]);
    fill(C.rwyEdge, [[-1.08, 1.08, THR, THR + LONG]]); fill(C.rwy, [[-1, 1, THR + 0.05, THR + LONG]]);
    // the paint: eight bars, 09, the aiming marks and the center line
    var P = []; for (n = 0; n < 8; n++) { var b0 = -0.86 + n * 0.215 + (n > 3 ? 0.105 : 0); P.push([b0, b0 + 0.11, THR + 0.2, THR + 0.95]); }
    [[DIG, -0.46], [NINE, 0.08]].forEach(function (g) { g[0].forEach(function (r) { P.push([g[1] + r[0] * 0.38, g[1] + (r[0] + r[2]) * 0.38, THR + 1.2 + r[1] * 0.8, THR + 1.2 + (r[1] + r[3]) * 0.8]); }); });
    for (n = 0; n < 17; n++) P.push([-0.04, 0.04, THR + 2.4 + n * 1.25, THR + 3 + n * 1.25]); [3.4, 5.6].forEach(function (a, m) { P.push([-0.68, m ? -0.54 : -0.4, THR + a, THR + a + 0.8], [m ? 0.54 : 0.4, 0.68, THR + a, THR + a + 0.8]); }); fill(C.mark, P);
    c.save(); c.translate(-RX, 0); c.fillStyle = gHaze; c.fillRect(-W, 0, W * 3, 46 * u); c.restore();
    // what stands along the field, far ones first
    var it = []; for (n = 0; n < 24; n++) { w = 2.4 + n * 1.3; if (hash(n * 1.7) > 0.3) it.push([w - s, -3.2 - 2.2 * hash(n * 3.3), n]); if (hash(n * 2.9) > 0.45) it.push([w + 0.4 - s, 8 + 3 * hash(n * 4.1), n]); } it.push([THR + 8.4 - s, 4, 'h'], [THR + 8.4 - s, 5.4, 'h'], [THR + 5.2 - s, 5.6, 't']);
    it.sort(function (a, b) { return b[0] - a[0]; }).forEach(function (q) { z = q[0]; if (z < zn * 0.9) return; var m = RW / z; if (q[2] === 'h') hangar(c, x(q[1], z), y(z), m * 0.6); else if (q[2] === 't') { towerAt(c, x(q[1], z), y(z), m * 0.72); aviation_dot(c, C.lampR, x(q[1], z), y(z) - m * 0.72 * 3.06, (1.4 + 1.8 * Math.pow(Math.max(0, Math.sin(T * 3)), 8)) * u * Math.min(1.6, 6 / z), 1); } else tree(c, x(q[1], z), y(z), m * (0.34 + 0.24 * hash(q[2])), q[2]); });
    // the lights, one after another: the approach bars running away from us to the threshold, the green line, then both edges to the far end
    var lit = function (col, q, w, on, r) { var z = w - s; if (z < zn) return; var a = aviation_ease((T - on) / 0.2), pop = T > on ? Math.max(0, 1 - (T - on) / 0.4) : 0, X = x(q, z), Y = y(z), R = Math.max((dk ? 1.2 : 1) * u, Math.min(7 * u, (ph ? 7 : 10) * (r || 1) / z)); if (a < 1) aviation_dot(c, C.hub, X, Y, R * 0.6, 1 - a); if (a > 0) { aviation_dot(c, col, X, Y, R * (2.3 + 1.6 * pop), a * (dk ? 0.24 : 0.34)); aviation_dot(c, col, X, Y, R * (1 + 0.5 * pop), a); } };
    for (n = 40; n >= 0; n--) { w = THR + 0.12 + n * 0.6; if (w > THR + LONG) continue; [-1.18, 1.18].forEach(function (q) { lit(C.lampW, q, w, 2.9 + n * 0.042); }); }
    for (n = 0; n < 8; n++) lit(C.lampG, -1.05 + n * 0.3, THR - 0.06, 2.66 + Math.abs(n - 3.5) * 0.03);
    [0, 1, 2, 3].forEach(function (m) { lit(m < 2 ? C.lampW : C.lampR, -2.15 + m * 0.2, THR + 3.4, 2.95 + m * 0.07, 1.2); });   // two white, two red: on the glide path
    for (n = 10; n >= 0; n--) { w = THR - 0.45 - n * 0.45; for (k = -2; k < 3; k++) lit(C.lampW, k * (0.13), w, 1.6 + (10 - n) * 0.095); if (n === 4) for (k = 3; k < 8; k++) [-1, 1].forEach(function (d) { lit(C.lampW, d * k * 0.13, w, 1.6 + 6 * 0.095 + k * 0.02); }); }
    c.restore(); }

  return {
    step: function (dt, t, f) {
      var T = t - T0, q, fin = T < END, g = Math.min(1, dt * 3.2);
      dist += dt * 0.055;
      // the air: a slow turn one way and the other, banking into it, and what the finish does
      var wr = -0.055 * Math.cos(t * 0.19 * f.s) + 0.014 * Math.sin(t * 0.91 + 1), wp = 0.03 * Math.sin(t * 0.29 + 2) + 0.01 * Math.sin(t * 1.3);
      // on the way in we're a little to the right, so: a gentle bank left, one back, then level, and the nose comes up at the end
      if (fin) { var hold = aviation_env(T, 0.1, 0.9, 5.5, 6.7); wr = wr * (1 - hold) + 0.075 * aviation_env(T, 1.2, 1.9, 2.1, 2.8) - 0.055 * aviation_env(T, 2.5, 3.1, 3.3, 4); wp = wp * (1 - hold) - 0.05 * aviation_env(T, 0.2, 1, 4.2, 4.8) + 0.13 * aviation_env(T, 4.4, 5, 5.3, 6.4); }
      roll += (wr - roll) * g; pitch += (wp - pitch) * g; head += ((fin ? lerp(92 + 5 * Math.sin(t * 0.19 * f.s), 90, aviation_env(T, 0.1, 0.9, 5.5, 6.7)) : 92 + 5 * Math.sin(t * 0.19 * f.s)) - head) * g;
      // down through the cloud, down the glide path, and back up behind the next one
      alt += ((fin ? T < 1.9 ? lerp(3500, 430, aviation_ease(T / 1.9)) : T < 5.2 ? lerp(430, 40, (T - 1.9) / 3.3) : lerp(40, 3500, aviation_ease((T - 5.2) / 1.4)) : 3500 + 14 * Math.sin(t * 0.23)) - alt) * Math.min(1, dt * 14);
      eng += ((fin && T < 5.3 ? T < 4.5 ? 0.44 : 0.3 : 0.68 + 0.012 * Math.sin(t * 1.1)) - eng) * Math.min(1, dt * 2.6);
      DIAL.forEach(function (d, n) { if (d.D.v == null) return; var w = d.D.v, z = Math.sin(t * (1.7 + n * 0.23) + n * 2) * 0.008 + Math.sin(t * 5.3 + n) * 0.003;
        if (fin) { if (d.k === 'asi') w -= 0.17 * aviation_env(T, 0.2, 1.6, 5.2, 6.7); else if (d.k === 'vsi') w -= 0.16 * aviation_env(T, 0.1, 0.8, 4.4, 5.2); else if (d.k === 'rpm') w -= (0.16 + (n % 2) * 0.006) * aviation_env(T, 0.1, 0.9, 5.2, 6.6); }
        ND[n] += (w + z - ND[n]) * Math.min(1, dt * 4); });
      wisps.forEach(function (w) { w.x -= w.v * dt * f.s; if (w.x < -190 * w.s) { w.x = W + 190 * w.s; w.y = hz - (22 + 60 * Math.random()) * u; } });
      // the sky's traffic goes while the cloud is shut
      if (fin && T > 0.95 && T < 5.8) { birds = []; liner = null; nextB = Math.max(nextB, t + 9); nextL = Math.max(nextL, t + 7); }
      if (t > nextB) { nextB = t + 16 + Math.random() * 10; var y0 = H * (0.27 + Math.random() * 0.05), n = ph ? 5 : 7; birds = []; for (q = 0; q < n; q++) { var e = Math.ceil(q / 2); birds.push({x: -20 - e * 15 * u, y: y0 + (q % 2 ? -1 : 1) * e * 6 * u, p: q * 0.7}); } }
      birds.forEach(function (b) { b.x += dt * 34 * u; b.y -= dt * 1.6; }); if (birds.length && birds[birds.length - 1].x > W + 40) birds = [];
      if (t > nextL) { nextL = t + 17 + Math.random() * 8; liner = {t: 0}; } if (liner) { liner.t += dt; if (liner.t > 11) liner = null; }
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, fin = T < END, k2;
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
      // ---------------- the finish: cloud, the landing, cloud
      if (fin) { if (T > 0.92 && T < 5.84) land(ca, T); bank(ca, T < 3 ? shut(T, 0, 0.88, 1.04, 2.3) : shut(T, 4.95, 5.74, 5.88, END)); }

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
          [0.7, 0.72, 0.5, 0.56, 0.84, 0.4].forEach(function (b, j) { var hh = Math.min(1, b + 0.04 * Math.sin(tt * 1.3 + j * 1.7)); cb.fillStyle = j === 4 ? C.amber : C.green; cb.fillRect(x0 + w * (0.1 + j * 0.145), y0 + h * (0.68 + 0.22 * (1 - hh)), w * 0.055, h * 0.22 * hh); }); }
        cb.restore(); });
      // the compass swings in its oil
      cb.save(); cb.beginPath(); cb.rect(K0[0] - K0[2] / 2 + 3 * u, K0[1] - K0[3] / 2, K0[2] - 6 * u, K0[3]); cb.clip(); cb.translate(K0[0] + (head + 1.6 * Math.sin(tt * 0.9)) * 1.05 * u, K0[1]); cb.strokeStyle = C.tick; cb.lineWidth = 1.1 * u; cb.lineCap = cb.lineJoin = 'round'; cb.stroke(CARD[0]); cb.strokeStyle = C.num; cb.lineWidth = 1.4 * u; cb.stroke(CARD[1]); cb.restore();
      cb.strokeStyle = C.needle; cb.lineWidth = 1.4 * u; cb.beginPath(); cb.moveTo(K0[0], K0[1] - K0[3] / 2); cb.lineTo(K0[0], K0[1] + K0[3] / 2); cb.stroke();
      // the gear light: red while the wheels are on their way down, then green
      if (fin && T > 0.35 && T < 5.5 && A.warn.length) { cb.fillStyle = T < 1.5 ? C.ledR : C.ledG; cb.beginPath(); cb.roundRect(A.warn[0], A.warn[1], A.warn[2], A.warn[3], 2); cb.fill(); }
      // the levers: to land, the throttles come back and the propellers and mixtures go all the way forward
      var pu = fin ? aviation_env(T, 0.05, 0.9, 5.2, 6.5) : 0; A.levs.forEach(function (l, n) { var a = pu * (l.k === 'thr' ? -0.42 : 0.9), jit = Math.sin(tt * 1.3 + n) * 0.5 * u; cb.save(); cb.translate(lerp(l.x, l.tx, a), lerp(l.y, l.ty, a) + (l.k === 'thr' ? jit : 0)); var s = 1 - Math.max(0, a) * 0.1; cb.scale(s, s); aviation_put(cb, LEV[n]); cb.restore(); });
      // the yokes turn with the roll and come back when the nose lifts
      A.yokes.forEach(function (y, n) { cb.save(); var pull = fin ? aviation_env(T, 4.4, 5, 5.3, 6.4) : 0; cb.translate(y[0], y[1] + (pitch * 26 + pull * 7) * y[2]); cb.scale(1 + pull * 0.05, 1 + pull * 0.05); cb.rotate(-roll * 0.9); aviation_put(cb, YOKE[n]); cb.restore(); });
      // the light coming in when the cloud opens
      if (fin) { var lum = aviation_env(T, 1.3, 2.3, 4.9, 5.6); if (lum > 0) { cb.save(); cb.globalCompositeOperation = 'lighter'; cb.globalAlpha = lum * (dk ? 0.3 : 0.12); cb.fillStyle = gFlood; cb.fillRect(-40, A.gs, W + 80, H * 0.34); cb.restore(); } }
    },
    finish: function (t) { T0 = t; }
  };
};
UIC.aviation = {L: ['#2F5A64', '#1C3A42', 'rgba(255,253,244,0.88)', '#1C2A2C', '#51615F', '#2F5A64', '#2F5A64', '#7C958D', '#FFFFFF'], D: ['#1B2429', '#0B1013', 'rgba(14,19,22,0.84)', '#F4EEDD', '#B3AE9C', '#FFB650', '#FFB650', '#F0742A', '#1A1206']};
