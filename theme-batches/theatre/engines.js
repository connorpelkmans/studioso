// -- batch theatre engines
function theatre_env(T, a, b, c, d) { if (T < a || T > d) return 0; if (T < b) return theatre_ez((T - a) / (b - a)); if (T <= c) return 1; return 1 - theatre_ez((T - c) / (d - c)); }
var theatre_gc = null;
function theatre_ctx() { return theatre_gc || (theatre_gc = document.createElement('canvas').getContext('2d')); }
// a round light with radius 1 at 0,0, fading out
function theatre_rg(a, b) { var g = theatre_ctx().createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgba(' + a + ',0.75)'); g.addColorStop(0.4, 'rgba(' + b + ',0.28)'); g.addColorStop(1, 'rgba(' + b + ',0)'); return g; }
function theatre_glow(c, g, x, y, r, a) { if (a <= 0.004 || r <= 0) return; c.save(); c.globalAlpha *= Math.min(1, a); c.translate(x, y); c.scale(r, r); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, 7); c.fill(); c.restore(); }
// a list of [path, color, stroke] made ready for canvas, and drawn
function theatre_comp(list) { return list.filter(function (q) { return q[0]; }).map(function (q) { var o = q[2] && typeof q[2] === 'object' ? q[2] : {w: q[2] || 0}; return {p: new Path2D(q[0]), c: q[1], w: o.w || 0, butt: o.butt, da: o.da ? o.da.split(' ').map(Number) : null, off: o.off || 0}; }); }
function theatre_put(c, L) { for (var i = 0; i < L.length; i++) { var q = L[i]; if (q.w) { c.strokeStyle = q.c; c.lineWidth = q.w; c.lineCap = q.butt ? 'butt' : 'round'; c.lineJoin = 'round'; if (q.da) { c.setLineDash(q.da); c.lineDashOffset = q.off; } c.stroke(q.p); if (q.da) c.setLineDash([]); } else { c.fillStyle = q.c; c.fill(q.p); } } }
function theatre_lin(x0, y0, x1, y1, st) { var g = theatre_ctx().createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }

ENGINES.theatre = function (A, v, dk) {
  var W = v.bw, H = v.bh, G = A.G, ph = G.ph, u = G.u, cx = G.cx, hw = G.hw, C = theatre_C[dk ? 'D' : 'L'], TAU = Math.PI * 2, T0 = -99, END = 7;
  // ---- made once: the painted pieces
  var va = theatre_valance(G, C), VAL = theatre_comp(va), JAB = theatre_comp(theatre_jabot(C)), JAT = va.at, SHIP = theatre_comp([[theatre_pg([[-140, 36], [146, 36], [128, 74], [-124, 74]]), C.hullD]].concat(theatre_ship(C))), BAG = theatre_comp(theatre_bag(C)), TIE = {};
  var WAVE = G.waves.map(function (w) { return theatre_comp(theatre_wave(C, w)); }), SKY = theatre_sky(G).map(function (q) { q.L = theatre_comp(theatre_piece(C, q)); return q; });
  var ls = A.ls, SPOT = G.spots.map(function (n) { var l = A.lm[n]; return {x: l[0], y: l[1], a: l[2] * Math.PI / 180, r: (l[4] ? 90 : 58) * ls, L: theatre_comp(theatre_lamp(C, C.gels[l[3]], l[4]))}; });
  // the stars that come down for the show: where (in half-stages from the middle, in heights), how big. None of them hangs before a sail
  var LIT = {moon: '#FFF3C6', moonSh: '#FFD776'}, STARS = (ph ? [[-0.86, 0.33, 9], [-0.6, 0.372, 7.5], [0.3, 0.345, 7.5], [0.88, 0.43, 9], [0.99, 0.35, 7], [-1.0, 0.445, 7.5], [0.2, 0.238, 8], [-0.8, 0.245, 8]]
    : [[-1.14, 0.36, 11], [-0.93, 0.262, 15], [-0.66, 0.195, 10], [-1, 0.5, 13], [-0.79, 0.565, 9], [-1.2, 0.6, 10], [0.99, 0.225, 14], [1.12, 0.37, 11], [0.93, 0.325, 9], [1.24, 0.27, 12], [1.02, 0.49, 12]]).map(function (q, n) { return {x: cx + hw * q[0], y: H * q[1], r: q[2] * 1.2, a: (hash(n * 3 + 8) - 0.5) * 0.7, d: 1 + 0.5 * hash(n * 7 + 2), n: n}; });
  SKY.forEach(function (q) { if (q.k === 'star') STARS.push({sky: q, x: q.x, y: q.y, r: q.r}); });
  STARS.slice().sort(function (a, b) { return a.x - b.x; }).forEach(function (s, i, l) { s.on = 2 + 1.25 * i / (l.length - 1); });
  STARS.forEach(function (s, n) { s.L = theatre_comp(theatre_tin(C, s.r, n)); s.B = theatre_comp(theatre_tin(LIT, s.r, n)); });
  var gLamp = theatre_rg('255,233,176', '255,199,102'), gStar = theatre_rg('255,240,190', '255,214,120'), sw = (ph ? 66 : 200) * u, rim = C.cDeep, rgb = [1, 3, 5].map(function (i) { return parseInt(rim.slice(i, i + 2), 16); }).join(','), EDGE = [theatre_lin(0, 0, sw, 0, [[0, 'rgba(' + rgb + ',0.6)'], [1, 'rgba(' + rgb + ',0)']]), theatre_lin(W - sw, 0, W, 0, [[0, 'rgba(' + rgb + ',0)'], [1, 'rgba(' + rgb + ',0.6)']])];
  var BEAM = theatre_lin(0, 0, 0, H * 0.8, [[0, 'rgba(255,241,205,0.5)'], [0.55, 'rgba(255,241,205,0.17)'], [1, 'rgba(255,241,205,0.03)']]);
  var MOON = theatre_comp(theatre_moon({ply: C.ply, moon: '#FFE08C', moonHi: '#FFF6D2', moonSh: '#F6BF55'}));
  // the house lights that flicker a little at night: some of the lamps on the balconies
  var TW = dk ? A.lamps.filter(function (l, i) { return hash(i * 5 + 3) > 0.35; }) : [];

  function trace(c, p, on) { var n = p.length; if (on) c.lineTo(p[0][0], p[0][1]); else c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < n - 1; i++) { var a = p[i], b = p[i + 1]; if (i === n - 2) c.quadraticCurveTo(a[0], a[1], b[0], b[1]); else c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } }
  function fillPts(c, a, col) { c.fillStyle = col; c.beginPath(); a.forEach(function (s) { trace(c, s[0], 0); trace(c, s[1].slice().reverse(), 1); c.closePath(); }); c.fill(); }
  function line(c, a, col, w) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); a.forEach(function (p) { trace(c, p, 0); }); c.stroke(); }
  function at(c, L, x, y, s, r) { c.save(); c.translate(x, y); if (r) c.rotate(r); c.scale(s, s); theatre_put(c, L); c.restore(); }
  function curtain(c, s, cl, t) { var q = theatre_curtain(G, s, cl, t, 5 * u), k = 1 + cl * 0.5; fillPts(c, q.base, C.cBase); fillPts(c, q.shade, C.cShade); line(c, q.deep, C.cDeep, 3.4 * u * k); fillPts(c, q.light, C.cLight); line(c, q.hi, C.cHi, 3 * u * k); line(c, [q.edge], C.fringeD, 8 * u); line(c, [q.edge], C.fringe, 4.6 * u);
    c.fillStyle = EDGE[s < 0 ? 0 : 1]; c.fillRect(s < 0 ? 0 : W - sw, 0, sw, G.cur.yb);
    if (cl < 0.12) { c.save(); c.globalAlpha *= 1 - cl / 0.12; if (!TIE[s]) { var q0 = theatre_curtain(G, s, 0, 0, 0); TIE[s] = {L: theatre_comp(theatre_tie(G, q0, s, C)), x: q0.tie[0]}; } c.translate(q.tie[0] - TIE[s].x, 0); theatre_put(c, TIE[s].L); c.restore(); } }
  // the page of the script that turns over in the draft, q from 0 (right) to 1 (left); in the stool's own measure
  function page(c, q) { var a = Math.PI * theatre_ez(q), ex = Math.cos(a), up = Math.sin(a), hx = -1.5, x0 = hx + 26 * ex, x1 = hx + 22 * ex, y0 = -63 - 23 * up, y1 = -69 - 22 * up, bow = 7 * up; c.fillStyle = ex > 0 ? C.sail : C.sailSh; c.beginPath(); c.moveTo(-2, -57); c.quadraticCurveTo(hx + 12 * ex - bow, -60 - 15 * up, x0, y0); c.lineTo(x1, y1); c.quadraticCurveTo(hx + 10 * ex - bow, -67 - 14 * up, -1, -64); c.closePath(); c.fill(); }

  return {
    step: function () {},
    draw: function (ca, cb, t, f) {
      var T = t - T0, on = T >= 0 && T < END, c1 = 0, dim = 0, aim = 0, sw1 = 0, drop = 0, n, k, x, y;
      if (on) { c1 = T < 3 ? theatre_ez((T - 0.05) / 1.15) : 1 - theatre_ez((T - 5.3) / 1.35); dim = theatre_env(T, 0.3, 1.15, 5.2, 6.5); aim = theatre_env(T, 0.2, 1.3, 5.3, 6.9); sw1 = theatre_env(T, 1.2, 2.6, 4.9, 6.6); drop = theatre_env(T, 1, 2, 5, 6.1); }
      // ==== at night a few of the balcony lamps burn a little brighter, then less
      if (dk && c1 < 1) TW.forEach(function (l, i) { theatre_glow(ca, gLamp, l[0], l[1], l[2] * 3.4, 0.62 * Math.pow(0.5 + 0.5 * Math.sin(t * (0.7 + 0.5 * hash(i + 3)) + i * 2.3), 3)); });
      curtain(ca, -1, c1, t); curtain(ca, 1, c1, t); theatre_put(ca, VAL); JAT.forEach(function (j) { at(ca, JAB, j[0], j[1], j[2], j[3] * Math.PI / 180); });
      // what hangs over the ship, each on its ropes
      var place = function (q) { var a = Math.sin(t * 0.7 + q.n * 1.9) * 0.011 * (1 + sw1 * 0.6), l = q.y + 60 + Math.sin(t * 0.5 + q.n * 2.3) * 3.4 * u; return [a, l]; };
      SKY.forEach(function (q) { var p = place(q); ca.save(); ca.translate(q.x, -60); ca.rotate(p[0]); ca.strokeStyle = C.hempD; ca.lineWidth = 2.4 * u; ca.lineCap = 'round'; ca.beginPath(); q.r0.forEach(function (r) { ca.moveTo(r[0] * q.s, 0); ca.lineTo(r[0] * q.s, p[1] + r[1] * q.s); }); ca.stroke(); ca.translate(0, p[1]); if (q.a) ca.rotate(q.a * Math.PI / 180); ca.scale(q.s, q.s); theatre_put(ca, q.L); ca.restore(); });
      // the extra stars, let down on strings
      if (on && drop > 0) STARS.forEach(function (s) { if (s.sky) return; var d = T < 3.5 ? theatre_ez((T - s.d) / 0.95) : 1 - theatre_ez((T - 4.75 - (s.d - 1) * 0.7) / 1); s.py = -40 * u + (s.y + 40 * u) * d; if (d <= 0) return; s.pr = s.a + Math.sin(t * 0.9 + s.n * 1.7) * 0.12; ca.strokeStyle = C.hempD; ca.lineWidth = 1.5 * u; ca.beginPath(); ca.moveTo(s.x, -20); ca.lineTo(s.x, s.py - s.r * 0.7 * u); ca.stroke(); at(ca, s.L, s.x, s.py, u, s.pr); });
      // ==== the painted sea on its tracks, with the ship between the rows
      var wave = function (n) { x = cx + [0, -16, 12][n] * u + (Math.sin(t * 0.55 + n * 2.1) * 12 + Math.sin(t * 1.9 + n * 2) * 20 * sw1) * u; y = G.waves[n].y + (n < 2 ? (Math.sin(t * 1.1 + n * 1.7) * 2.4 + Math.sin(t * 1.9 + n * 2.6) * 6 * sw1) * u : 0); ca.save(); ca.translate(x, y); theatre_put(ca, WAVE[n]); ca.restore(); };
      wave(0);
      x = G.ship[0] + (Math.sin(t * 0.42) * 5 + Math.sin(t * 0.95 + 0.7) * (ph ? 15 : 30) * sw1) * u; y = G.ship[1] + (Math.sin(t * 1.1) * 3.2 + (Math.sin(t * 1.9) * 7 - 2) * sw1) * u; ca.save(); ca.translate(x, y); ca.rotate(-0.026 + Math.sin(t * 0.9) * 0.014 + Math.sin(t * 1.9 - 1.2) * 0.036 * sw1); ca.scale(G.ship[2], G.ship[2]); theatre_put(ca, SHIP);
      theatre_FLAGS.forEach(function (fl, n) { var p = theatre_flag(fl, t + n * 1.3 + 0.6); ca.beginPath(); p.forEach(function (q, i) { if (i) ca.lineTo(q[0], q[1]); else ca.moveTo(q[0], q[1]); }); ca.closePath(); ca.fillStyle = n === 1 ? C.trim : C.stripe; ca.fill(); }); ca.restore();
      wave(1); wave(2);
      // ==== nearer to us: a page of the script, the sandbags (one up as the next goes down), the two lamps that turn
      var pq = (t % 11 - 6) / 1.3; if (pq > 0 && pq < 1) { cb.save(); cb.translate(A.T[2][0], A.T[2][1]); cb.scale(A.T[2][2], A.T[2][2]); page(cb, pq); cb.restore(); }
      G.bags.forEach(function (b, n) { var y = b[1] + ((theatre_ez(0.5 + 0.9 * Math.sin(t * 0.22 + 0.6 + (n % 2) * Math.PI)) - 0.5) * 44 - 54 * drop) * u; cb.save(); cb.translate(b[0], -20); cb.rotate(Math.sin(t * 0.9 + n * 2) * 0.01); line(cb, [[[0, 0], [0, y / 2], [0, y + 20]]], C.hempD, 5 * u); line(cb, [[[0, 0], [0, y / 2], [0, y + 20]]], C.hemp, 2.2 * u); cb.translate(0, y + 20 + 8 * u); cb.scale(b[2] * u, b[2] * u); theatre_put(cb, BAG); cb.restore(); });
      var tr = on ? theatre_ez((T - 0.3) / 1.2) : 0, sp = [-1, 1].map(function (s) { return ph ? [lerp(cx + s * W * 0.5, cx + s * W * 0.075, tr), H * lerp(0.72, 0.525, tr), W * lerp(0.26, 0.475, tr)] : [lerp(cx + s * hw * 1.05, cx + s * hw * 0.22, tr), H * lerp(0.74, 0.455, tr), H * lerp(0.2, 0.365, tr)]; });
      SPOT.forEach(function (l, j) { var a = l.a + Math.sin(t * 0.37 + j * 2.4) * 0.075; if (on) a = lerp(a, -Math.atan2(sp[j][0] - l.x, sp[j][1] - l.y), aim); l.w = a; l.ox = l.x - Math.sin(a) * l.r; l.oy = l.y + Math.cos(a) * l.r; at(cb, l.L, l.x, l.y, ls, a); if (dk) theatre_glow(cb, gLamp, l.ox, l.oy, 46 * ls, 1); });
      // ==== the show: the stage goes dark but for two round pools of light on the ship
      var R = null; if (dim > 0.004) { R = [0, 1].map(function (j) { var p = new Path2D(); p.rect(-5, -5, W + 10, H + 10); p.moveTo(sp[j][0] + sp[j][2], sp[j][1]); p.arc(sp[j][0], sp[j][1], sp[j][2], 0, TAU); return p; }); cb.save(); cb.globalAlpha = dim; cb.fillStyle = dk ? 'rgba(5,7,20,0.24)' : 'rgba(44,14,52,0.2)'; cb.fill(R[0], 'evenodd'); cb.fill(R[1], 'evenodd'); cb.clip(R[0], 'evenodd'); cb.clip(R[1], 'evenodd'); cb.fillStyle = dk ? 'rgba(5,7,20,0.5)' : 'rgba(44,14,52,0.5)'; cb.fillRect(-5, -5, W + 10, H + 10); cb.restore(); }
      SPOT.forEach(function (l, j) { var al = lerp(dk ? (ph ? 0.17 : 0.34) : 0, dk ? 0.6 : 0.66, dim); if (al < 0.01) return; cb.save(); cb.globalAlpha = al; if (R) cb.clip(R[j], 'evenodd'); cb.translate(l.ox, l.oy); cb.rotate(l.w); cb.fillStyle = BEAM; var b = 12 * ls, d = Math.hypot(sp[j][0] - l.ox, sp[j][1] - l.oy), r = sp[j][2], k = Math.asin(Math.min(0.9, (r - b) / d)); cb.beginPath();
        if (dim > 0) { var e = theatre_ez(dim * 1.6), L = H * 0.8, w0 = L * 0.15, ty = lerp(L, d - r * Math.sin(k), e), tx = lerp(w0, r * Math.cos(k), e); cb.moveTo(-b, 0); cb.lineTo(b, 0); cb.lineTo(tx, ty); cb.lineTo(-tx, ty); } else { cb.moveTo(-b, 0); cb.lineTo(b, 0); cb.lineTo(H * 0.12, H * 0.8); cb.lineTo(-H * 0.12, H * 0.8); } cb.closePath(); cb.fill(); cb.restore(); });
      // the stars light up, from one side of the stage to the other, and the moon last
      if (on && T > 3) { var ml = theatre_env(T, 3.1, 3.6, 4.5, 5.3), mq = SKY[0], mp = place(mq); if (ml > 0) { cb.save(); cb.globalAlpha = ml; cb.translate(mq.x, -60); cb.rotate(mp[0]); cb.translate(0, mp[1]); cb.rotate(mq.a * Math.PI / 180); cb.scale(mq.s, mq.s); theatre_put(cb, MOON); cb.restore(); } }
      if (on && T > 1.9) STARS.forEach(function (s, i) { var l = theatre_ez((T - s.on) / 0.3) * (1 - theatre_ez((T - 4.55 - (s.on - 2) * 0.25) / 0.5)), x = s.x, y = s.py, r = s.pr; if (l <= 0) return; if (s.sky) { var p = place(s.sky); x = s.x - Math.sin(p[0]) * p[1]; y = -60 + Math.cos(p[0]) * p[1]; r = p[0] + s.sky.a * Math.PI / 180; } var pop = 1 + 0.22 * Math.sin(Math.PI * Math.min(1, Math.max(0, (T - s.on) / 0.5))); theatre_glow(cb, gStar, x, y, s.r * 2.5 * u, l * (0.62 + 0.12 * Math.sin(t * 2.2 + i * 1.9))); cb.save(); cb.globalAlpha = l; at(cb, s.B, x, y, u * pop, r); cb.restore(); });
    },
    finish: function (t) { T0 = t; }
  };
};
UIC.theatre = {L: ['#C62B57', '#8A1B3E', 'rgba(255,253,252,0.9)', '#2E1B2C', '#6C5262', '#B8264F', '#B8264F', '#12697C', '#FFFFFF'], D: ['#2A3C5E', '#0F1A2F', 'rgba(18,29,49,0.86)', '#F2EEF6', '#B4B8CE', '#F2BC48', '#F2BC48', '#EE6E92', '#1D1826']};
