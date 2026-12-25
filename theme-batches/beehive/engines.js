// -- batch beehive engines
function beehive_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function beehive_env(T, a, b, c, d) { return T <= a || T >= d ? 0 : T < b ? beehive_ease((T - a) / (b - a)) : T <= c ? 1 : 1 - beehive_ease((T - c) / (d - c)); }
// a list of [path, fill] or [path, stroke, width] made ready for the canvas, and put on it
function beehive_pre(list) { var o = [], d = '', c = null, end = function () { if (d) o.push([new Path2D(d), c, 0]); d = ''; }; list.forEach(function (i) { if (!i[0]) return; if (i[2]) { end(); o.push([new Path2D(i[0]), i[1], i[2]]); return; } if (i[1] !== c) end(); c = i[1]; d += i[0]; }); end(); return o; }
function beehive_put(c, p) { for (var i = 0; i < p.length; i++) { var q = p[i]; if (q[2]) { c.strokeStyle = q[1]; c.lineWidth = q[2]; c.stroke(q[0]); } else { c.fillStyle = q[1]; c.fill(q[0]); } } }
// a bee made ready: her body and two pairs of wings
function beehive_make(C, o) { var L = beehive_bee(C, o); return {b: beehive_pre(L.body), n: beehive_pre(L.near), f: beehive_pre(L.far), hn: L.hn, hf: L.hf}; }
// drawn at (x, y): size s, sx -1 to face left, turned rot, wings open by wa (all in radians) and beating by wf (1 open, less as they fold)
function beehive_show(c, B, x, y, s, sx, rot, wa, wf) { c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.scale(s * (sx || 1), s);
  [[B.f, B.hf, -1], [B.n, B.hn, 1]].forEach(function (w) { c.save(); c.translate(w[1][0], w[1][1]); c.rotate(w[2] * wa); if (wf !== undefined) c.scale(1, wf); beehive_put(c, w[0]); c.restore(); }); beehive_put(c, B.b); c.restore(); }
// a drop of honey, its foot at (x, y), w wide, h tall, drawn out to a point above
function beehive_drop(c, x, y, w, h, C) { var a = w / 2, P = function (k, dx) { c.beginPath(); c.moveTo(x + dx * 0.4, y - h); c.bezierCurveTo(x + a * 0.12 * k + dx, y - h * 0.72, x + a * k + dx, y - h * 0.62, x + a * k + dx, y - a * 0.96); c.bezierCurveTo(x + a * k + dx, y - a * 0.96 + a * 1.3 * k, x - a * k + dx, y - a * 0.96 + a * 1.3 * k, x - a * k + dx, y - a * 0.96); c.bezierCurveTo(x - a * k + dx, y - h * 0.62, x - a * 0.12 * k + dx, y - h * 0.72, x + dx * 0.4, y - h); c.fill(); };
  c.fillStyle = C.honB[0]; P(1, 0); c.fillStyle = C.hon[0]; P(0.72, -a * 0.13); c.fillStyle = C.honA[0]; c.beginPath(); c.moveTo(x - a * 0.56, y - a * 0.7); c.quadraticCurveTo(x - a * 0.62, y - a * 1.5, x - a * 0.2, y - a * 2 - h * 0.08); c.quadraticCurveTo(x - a * 0.36, y - a * 1.4, x - a * 0.36, y - a * 0.62); c.closePath(); c.fill(); }

// the crown the honey throws up when the big drop lands: a ring of tongues, u its life from 0 to 1, about 200 tall at its height
function beehive_crown(c, C, u, seed) { var n = 13, up = Math.sin(Math.PI * Math.pow(u, 0.62)), sp = 0.74 + 0.4 * beehive_ease(u * 2), bx = 92 * sp, by = 16 * sp, tx = 146 * sp, ty = 27 * sp, H = function (k) { return beehive_h(seed + k); }, i, T = [], V = [];
  if (up <= 0.01) return; for (i = 0; i < n; i++) { var a = (i + (H(i) - 0.5) * 0.3) / n * Math.PI * 2 + 0.22, h = up * (98 + 52 * H(i + 20)), b = (i + 0.5) / n * Math.PI * 2 + 0.22; T.push([Math.cos(a) * tx, Math.sin(a) * ty - h, a]); V.push([Math.cos(b) * (tx * 0.5 + bx * 0.5), Math.sin(b) * (ty * 0.5 + by * 0.5) - up * (56 + 12 * H(i + 40)), b]); }
  // one side of the wall, from angle a0 to a1; w how much of a tongue's width is drawn
  var wall = function (front, k, dx) { c.beginPath(); var on = false, list = []; for (i = 0; i < n; i++) { list.push([T[i][2], T[i], 1]); list.push([V[i][2], V[i], 0]); } var lo = front ? 0 : Math.PI, L = list.map(function (q) { var a = ((q[0] - lo) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2); return [a, q[1], q[2]]; }).filter(function (q) { return q[0] < Math.PI; }).sort(function (a, b) { return a[0] - b[0]; }), s = front ? 1 : -1;
    c.moveTo(s * bx * k + dx, 2); c.quadraticCurveTo(s * bx * 1.04 * k + dx, -up * 22, s * (tx * 0.5 + bx * 0.5) * k + dx, -up * 50);
    L.forEach(function (q) { var p = q[1], x = p[0] * k + dx, y = p[1] * (k < 1 ? 0.9 : 1); if (q[2]) { var dw = 9 * s * k; c.quadraticCurveTo(x * 0.93 + dw, y * 0.62, x + dw * 0.62, y); c.quadraticCurveTo(x, y - 9 * up, x - dw * 0.62, y); c._px = x; c._py = y; on = true; } else { if (on) c.quadraticCurveTo(c._px * 0.93 - 9 * s * k, c._py * 0.62, x, y); else c.lineTo(x, y); on = false; } });
    c.quadraticCurveTo(-s * bx * 1.04 * k + dx, -up * 22, -s * bx * k + dx, 2); c.ellipse(dx, 0, bx * k, by * k, 0, front ? Math.PI : 0, front ? 0 : Math.PI, true); c.closePath(); c.fill(); };
  c.fillStyle = C.poolB; c.beginPath(); c.ellipse(0, 4, bx * 1.34, by * 1.5, 0, 0, 7); c.fill(); c.fillStyle = C.honB[1]; wall(false, 1, 0); c.fillStyle = C.pool[2]; c.beginPath(); c.ellipse(0, 0, bx * 0.95, by * 0.9, 0, 0, 7); c.fill(); c.fillStyle = C.honB[0]; wall(true, 1, 0); c.fillStyle = C.hon[0]; wall(true, 0.82, -7 * sp);
  // a bead on every tongue, and drops thrown clear
  c.fillStyle = C.hon[0]; c.beginPath(); T.forEach(function (t, i) { var r = (4.5 + 4 * H(i + 60)) * Math.min(1, up * 1.6), y = t[1] - 7 * up - Math.pow(u, 1.4) * 26 * (H(i + 70) - 0.2); c.moveTo(t[0] + r, y); c.ellipse(t[0], y, r, r * 1.2, 0, 0, 7); }); for (i = 0; i < 16; i++) { var d = H(i + 90) * 2 - 1, v = 0.5 + H(i + 110) * 0.6, x = d * (60 + 170 * u), y = -v * 250 * (u * 1.9 - u * u * 1.9) - 6, r = 2.2 + 3.6 * H(i + 130); if (y > -4) continue; c.moveTo(x + r, y); c.ellipse(x, y, r, r * 1.25, 0, 0, 7); } c.fill();
  c.fillStyle = C.honA[0]; c.beginPath(); T.forEach(function (t, i) { if (Math.sin(t[2]) < 0.1 || i % 2) return; var x = t[0] - 5, y = t[1] * 0.92; c.moveTo(x, y); c.quadraticCurveTo(x * 0.93 - 4, y * 0.6, x * 0.84 - 2, y * 0.34); c.quadraticCurveTo(x * 0.93 + 1, y * 0.6, x + 3, y); c.closePath(); }); c.fill(); }

ENGINES.beehive = function (A, v, dk) {
  var G = beehive_geo(v.bw, v.bh), C = beehive_C[dk ? 'D' : 'L'], ph = G.ph, w = G.w, h = G.h, vx = G.vx, vy = G.vy, R = G.R, RS = R / 200, PI = Math.PI, HH = beehive_h, T0 = -99, i, M = beehive_mix;
  var door = new Path2D(G.door(0.998)), notLip = new Path2D(beehive_r(-20, -20, w + 40, h + 40) + G.door(1.135, true));
  // ---- the meadow
  var clouds = beehive_clouds(C).map(beehive_pre), land = beehive_pre(beehive_land(C)), flowers = beehive_FL.map(function (f, i) { return {f: f, p: beehive_pre(beehive_flower(C, f, i + 1)), z: HH(i + 3) * 6}; });
  var wingP = new Path2D('M0 0C-4 -12 -16 -15 -18 -8C-19 -2 -10 2 -14 7C-12 13 -3 9 0 0Z'), flies = []; for (i = 0; i < 9; i++) flies.push([HH(i + 200) * 330 - 165, 20 + HH(i + 210) * 110, HH(i + 220) * 6, 0.5 + HH(i + 230) * 0.6]);
  // ---- the cells that fill and are capped while you watch; every cell for the big moment
  var fill = A.fill.map(function (q, i) { var c = beehive_cell(G, q[0], q[1]); return {c: c, lip: c.P(c.m - 0.07, 0.02, c.ox), lit: c.P(0.74, 0, c.ox, -0.13), hole: beehive_wob(c), ph: 0.13 + i * 0.234, a: M(C.honA, c.t), b: M(C.honB, c.t), h: M(C.hon, c.t), k: M(C.cap, c.t), kb: M(C.capA, c.t), kc: M(C.capB, c.t)}; });
  var wave = beehive_cells(G).filter(function (c) { return A.skip.indexOf(c.k + '.' + c.i) < 0; }).map(function (c) { return {c: c, lip: c.P(c.m - 0.07, 0.02, c.ox), lit: c.P(0.72, 0, c.ox, -0.13), at: 0.45 + 1.75 * Math.pow(c.t, 0.8) + 0.25 * HH(c.z + 8), end: 4.5 + 0.7 * HH(c.z + 9)}; });
  // ---- the bees
  var mk = function (o) { return beehive_make(C, o); }, sleepy = function (o) { return mk(Object.assign({}, o, {eye: 'shut'})); };
  var fl = beehive_floor(G), dance = beehive_DANCE.map(function (d) { return {d: d, up: mk(d[0]), zz: dk ? sleepy(d[0]) : null}; }), hang = beehive_HANG.map(mk), hangZ = beehive_HANG.map(sleepy);
  var run = {view: 'fly', f: 1.05, z: 2}, work = [{full: mk(Object.assign({}, run, {pol: 1})), bare: mk(run), t0: 7, T: 27, p: ph ? [[-0.2, 0.1, 0.05], [-0.05, 0.3, 0.16], [-0.42, 0.62, 0.42], [-0.98, 0.5, 0.62], [-0.98, 0.5, 0.62], [-0.7, 0.2, 0.5], [-0.2, 0.2, 0.2], [0.5, -0.3, 0.05]] : [[-0.3, 0.1, 0.06], [-0.1, 0.3, 0.2], [-0.62, 0.05, 0.6], [-1.52, 0.52, 0.9], [-1.52, 0.52, 0.9], [-1.1, -0.3, 0.8], [-0.4, 0.1, 0.32], [0.3, -0.3, 0.06]]},
    {full: mk({view: 'fly', f: 0.9, z: 7, old: 1, dark: 1, pol: 2}), bare: mk({view: 'fly', f: 0.9, z: 7, old: 1, dark: 1}), t0: 20, T: 27, p: ph ? [[0.4, -0.1, 0.05], [0.3, 0.1, 0.16], [0.5, 0.6, 0.4], [1.0, 1.0, 0.56], [1.0, 1.0, 0.56], [0.8, 0.5, 0.46], [0.3, 0.25, 0.2], [-0.4, -0.2, 0.05]] : [[0.5, -0.1, 0.06], [0.3, 0.2, 0.2], [0.7, 0.6, 0.5], [1.34, 0.86, 0.8], [1.34, 0.86, 0.8], [1.15, 0.3, 0.7], [0.4, 0.2, 0.3], [-0.4, -0.2, 0.06]]}];
  work.forEach(function (W, i) { var b = A.bins[i]; if (b) [3, 4].forEach(function (k) { W.p[k] = [b[0], b[1] - 0.06, W.p[k][2]]; }); });
  var fan = dk ? [[-0.36, 0.955, 0.52], [0.05, 1, 0.46]].map(function (q, i) { var s = q[2] * (ph ? 0.7 : 1); return {b: mk({view: 'fly', f: 0.95 + i * 0.12, z: 20 + i, dark: i}), x: vx + q[0] * R, y: vy + R * q[1] - 34 * s, s: s}; }) : [];
  // ---- the queen
  var qn = beehive_queen(C), Q = {b: beehive_pre(qn.body), o: beehive_pre(qn.open), z: beehive_pre(qn.shut), n: beehive_pre(qn.near), f: beehive_pre(qn.far), a: beehive_pre(qn.arm), a2: beehive_pre(qn.arm2)}, bal = beehive_pre(A.bal);
  // ---- honey: the slow drip, the big drop, rings on the pool
  var strips = beehive_strips(G), drips = A.D.slice(0, ph ? 1 : 3).map(function (d, i) { var x = d[0], y = d[2] + d[1] * 0.1; return {x: x, y0: y, r: d[1] * 0.42, pool: G.pool(x) + (ph ? 14 : 18), T: 13 + i * 6, o: 4 + i * 7.3}; }), rings = [], nextR = drips.map(function () { return -1; });
  var big = {x: ph ? w * 0.4 : vx - 34, y: ph ? h - 84 : 750, s: ph ? 0.84 : 1.3}, mote = 0, dancePos = {x: 0, y: 0, a: 0.24, wag: 0}, da = 0.24;
  function shape(c, p, path) { c.beginPath(); for (var j = 0; j < p.length; j++) c[j ? 'lineTo' : 'moveTo'](p[j][0], p[j][1]); if (path !== 0) c.closePath(); }
  function yr(p) { var a = 1e9, b = -1e9; p.forEach(function (q) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); }); return [a, b]; }
  // honey in an open cell up to lv, then its lid closing in by cp (0 to 1)
  function honey(c, F, lv, cp, cols) { var y = yr(F.lip), yy = lerp(y[1], y[0], lv), b = beehive_below(F.lip, yy); if (b.length < 3) return; c.fillStyle = cols[1]; shape(c, b); c.fill(); var l = beehive_clip(F.lit, b); if (l.length > 2) { c.fillStyle = cols[0]; shape(c, l); c.fill(); } if (lv < 0.995) { l = beehive_clip(beehive_above(b, yy + F.c.r * 0.1), b); if (l.length > 2) { c.fillStyle = cols[2]; shape(c, l); c.fill(); } }
    if (cp > 0.01) { var q = 1 - cp, o = F.hole, z; c.fillStyle = F.k; c.beginPath(); F.lip.forEach(function (p, j) { c[j ? 'lineTo' : 'moveTo'](p[0], p[1]); }); c.closePath(); if (q > 0.02) { for (z = o.length; z >= 0; z--) { var p = o[z % o.length], x = F.c.x + p[0] * q, yv = F.c.y + p[1] * q; c[z === o.length ? 'moveTo' : 'lineTo'](x, yv); } c.closePath(); } c.fill('evenodd');
      c.strokeStyle = F.kc; c.lineWidth = F.c.r * 0.03; c.globalAlpha = Math.min(1, cp * 3); if (q > 0.02) { c.beginPath(); for (z = 0; z <= o.length; z++) { p = o[z % o.length]; c[z ? 'lineTo' : 'moveTo'](F.c.x + p[0] * q, F.c.y + p[1] * q); } c.stroke(); } c.globalAlpha = beehive_ease((cp - 0.75) * 4); if (cp > 0.75) { c.fillStyle = F.kb; c.beginPath(); for (z = 0; z < o.length; z++) { p = o[z]; c[z ? 'lineTo' : 'moveTo'](F.c.x - F.c.r * 0.08 + p[0] * 0.55, F.c.y - F.c.r * 0.1 + p[1] * 0.55); } c.closePath(); c.fill(); } c.globalAlpha = 1; } }
  // the waggle dance: a straight run, shaking, then round to the start by the right; the run again, round by the left
  function waggle(t) { var T = 5.6, u = (t % T) / T, s = 1; if (u > 0.5) { u -= 0.5; s = -1; } u *= 2; var L = 25; if (u < 0.52) { var r = u / 0.52; return [0, lerp(L, -L, r), 0, Math.min(1, Math.min(r, 1 - r) * 8)]; } var q = (u - 0.52) / 0.48 * PI; return [s * 34 * Math.sin(q), -L * Math.cos(q), s * (q < 0.5 ? lerp(0, PI / 2 + 0.35, q / 0.5) : q > PI - 0.5 ? lerp(PI * 1.5 - 0.35, PI * 2, (q - PI + 0.5) / 0.5) : lerp(PI / 2 + 0.35, PI * 1.5 - 0.35, (q - 0.5) / (PI - 1))), 0]; }
  function curve(p, u) { var n = p.length - 1, a = Math.max(0, Math.min(n - 0.0001, u * n)), k = Math.floor(a), t = a - k, g = function (j) { return p[Math.max(0, Math.min(n, j))]; }, o = [], j; for (j = 0; j < 3; j++) { var p0 = g(k - 1)[j], p1 = g(k)[j], p2 = g(k + 1)[j], p3 = g(k + 2)[j]; o.push(p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)))); } return o; }
  return {
    step: function (dt, t, f) { var tt = t * f.s, k; for (k = rings.length - 1; k >= 0; k--) { rings[k].a += dt; if (rings[k].a > 3.4) rings.splice(k, 1); }
      drips.forEach(function (d, i) { var n = Math.floor((tt + d.o) / d.T); if (nextR[i] < 0) nextR[i] = n; var u = ((tt + d.o) % d.T); if (nextR[i] === n && u > d.T - 0.42) { nextR[i] = n + 1; rings.push({x: d.x, y: d.pool, a: 0, s: d.r / 13}); } }); },
    draw: function (ca, cb, t, f) { var tt = t * f.s, T = t - T0, u = G.u, c = ca, k, p, on = T < 6, party = on ? beehive_env(T, 0.3, 0.9, 4.7, 5.6) : 0, beat = Math.sin(t * 17), sway = Math.sin(t * 8.5);
      c.save(); c.scale(u, u); c.lineCap = c.lineJoin = 'round';
      // ---- outside
      c.save(); c.clip(door); c.save(); c.translate(vx, vy); c.scale(RS, RS);
      [[0, 74, -88, 2.2, 340], [1, -84, -52, 1.4, 330]].forEach(function (q) { var x = ((q[1] + tt * q[3] + 200 + 100) % (q[4] * 1.76)) - 300; c.save(); c.translate(x, q[2]); beehive_put(c, clouds[q[0]]); c.restore(); });
      beehive_put(c, land);
      var wind = function (x) { return (Math.sin(tt * 0.9 - x * 0.012) * 0.7 + Math.sin(tt * 2.1 - x * 0.02) * 0.3) * f.a; };
      flowers.forEach(function (F) { var q = F.f, d = wind(q[1]) * 5 * q[4]; c.strokeStyle = C.stem; c.lineWidth = 3.2 * q[4]; c.beginPath(); c.moveTo(q[3], 210); c.quadraticCurveTo(q[3] + (q[1] - q[3]) * 0.2, (q[2] + 210) / 2, q[1] + d, q[2] + 6); c.stroke(); c.save(); c.translate(q[1] + d, q[2]); c.rotate((q[5] + d * 1.2) * PI / 180); c.scale(q[4], q[4]); beehive_put(c, F.p); c.restore(); });
      if (dk) { // fireflies low over the grass, and a moth that comes to look in
        flies.forEach(function (q) { var a = Math.max(0, Math.sin(tt * q[3] + q[2]) - 0.2) / 0.8, x = q[0] + Math.sin(tt * 0.3 + q[2]) * 16, y = q[1] + Math.sin(tt * 0.43 + q[2] * 2) * 9; if (a <= 0) return; c.globalAlpha = Math.min(1, a * 2); c.fillStyle = C.lamp; c.beginPath(); c.ellipse(x, y, 2.6, 2.1, 0, 0, 7); c.fill(); }); c.globalAlpha = 1; }
      var mu = (tt / 23 + 0.3) % 1; if (mu < 0.62) { var m = mu / 0.62, mx = lerp(-230, 235, m) + Math.sin(tt * 1.3) * 18, my = (dk ? 10 : 34) - 60 * Math.sin(m * PI) + Math.sin(tt * 2.7) * 12, fp = 0.35 + 0.65 * Math.abs(Math.sin(tt * (dk ? 15 : 9))); c.save(); c.translate(mx, my); c.rotate(0.35 + Math.sin(tt * 1.9) * 0.2); c.fillStyle = dk ? C.wax[1] : C.daisy[0]; [-1, 1].forEach(function (s) { c.save(); c.scale(s * fp, 1); c.fill(wingP); c.restore(); }); c.fillStyle = C.ink; c.beginPath(); c.ellipse(0, 0, 1.7, 7, 0, 0, 7); c.fill(); c.restore(); }
      c.restore();
      // the foragers while they are still small and far off
      if (!dk) flyers(c, false); c.restore();
      // ---- the comb
      c.save(); c.clip(notLip);
      fill.forEach(function (F) { var q = (tt / 46 + F.ph) % 1, lv = q < 0.52 ? q / 0.52 : q < 0.9 ? 1 : 1 - (q - 0.9) / 0.1, cp = beehive_env(q, 0.55, 0.68, 0.82, 0.9); lv = 0.02 + 0.98 * beehive_ease(lv) * 0.55 + 0.98 * lv * 0.45; honey(c, F, Math.min(1, lv), cp, [F.h, F.b, F.a]); });
      if (on && T > 0.4 && T < 5.5) wave.forEach(function (F) { if (T < F.at) return; var lv = beehive_ease((T - F.at) / 0.55), a = 1 - beehive_ease((T - F.end) / 0.4); if (a <= 0) return; c.globalAlpha = a; honey(c, F, lv, 0, [C.hon[0], C.honB[0], C.honA[0]]); c.globalAlpha = 1; });
      c.restore();
      // the chain of bees hanging from the new wax
      var ch = beehive_chain(G, (Math.sin(tt * 0.8) * 0.028 + party * sway * 0.05) * f.a); ch.forEach(function (q, i) { beehive_show(c, dk && !(on && T < 5.3) ? hangZ[i] : hang[i], q[0], q[1], q[3], 1, q[2] / 57.3 + party * beat * 0.07, 0.42 + 0.03 * Math.sin(tt * 1.2 + i)); });
      // ---- the dance
      var act = dk ? party : 1, wg = waggle(on ? t : tt), S = fl[2]; dance.forEach(function (D, i) { var d = D.d, x = d[1], y = d[2], r = d[4] / 57.3, wa = 0.38; if (i === 0) { var sh = wg[3] * act; x += (wg[0] + Math.sin(t * 46) * 3.2 * sh) * act; y += wg[1] * act * 0.9; r += (wg[2] > PI ? wg[2] - PI * 2 : wg[2]) * act + Math.sin(t * 46) * 0.17 * sh; wa = -0.14 + 0.12 * Math.sin(t * 60) * sh; if (!act) wa = 0.38; dancePos = [x, y]; } else { var tx = dancePos[0] - x, ty = dancePos[1] - 12 - y, goal = Math.atan2(tx, -ty) - r; r += Math.max(-0.4, Math.min(0.4, goal)) * 0.7 * act; x += Math.sin(tt * 2.2 + i * 2) * 1.6 * act + tx * 0.07 * act; y += ty * 0.07 * act; if (party) r += beat * 0.13 * party; wa = i === 1 ? -0.14 : 0.1; }
        if (!act) { y += Math.sin(tt * 1.1 + i) * 0.5; } beehive_show(c, dk && act < 0.35 ? D.zz : D.up, fl[0] + x * S, fl[1] + y * S, S * d[3], 1, r, wa); });
      // at night: two at the door, fanning the damp out of the honey
      fan.forEach(function (q, i) { beehive_show(c, q.b, q.x, q.y + party * Math.abs(sway) * -5 * q.s, q.s, 1, -0.07 + party * beat * 0.1, 0.25 + 0.2 * Math.sin(t * 31 + i * 2), 0.8 + 0.2 * Math.sin(t * 43 + i)); });
      c.restore();

      // ==== in front
      c = cb; c.save(); c.scale(u, u); c.lineCap = c.lineJoin = 'round';
      // light on the pool, and rings where a drop went in
      strips.forEach(function (q, i) { var a = q[2] * (1 + 0.07 * Math.sin(tt * 0.7 + i * 1.9) * f.a), x = q[0] + Math.sin(tt * 0.5 + i * 2.3) * 7 * f.a, y = q[1], z = q[3]; if (y > h + 6) return; c.fillStyle = C.poolA; c.beginPath(); c.moveTo(x - a, y + 1); c.quadraticCurveTo(x - a * 0.4, y - z * 0.9, x + a * 0.3, y - z * 0.5); c.quadraticCurveTo(x + a * 0.7, y - z * 0.4, x + a, y + 0.6); c.quadraticCurveTo(x + a * 0.4, y + z * 0.9, x - a * 0.2, y + z * 0.5); c.quadraticCurveTo(x - a * 0.7, y + z * 0.4, x - a, y + 1); c.fill(); });
      rings.forEach(function (r) { for (k = 0; k < 3; k++) { var a = r.a - k * 0.42; if (a <= 0 || a > 2.4) continue; var x = beehive_ease(a / 2.6) * 74 * r.s + 6; c.globalAlpha = Math.min(1, (2.4 - a) / 1.4); c.strokeStyle = k & 1 ? C.poolB : C.poolA; c.lineWidth = 2.6 * (1 - a / 3) * Math.min(1.6, r.s + 0.3); c.beginPath(); c.ellipse(r.x, r.y, x, x * 0.17, 0, 0.12 + k, 5.4 + k); c.stroke(); } }); c.globalAlpha = 1;
      // the queen looks about, breathes, and beats time with her dipper
      var q = A.q, bl = Math.sin(tt * 0.83) > 0.988 || (tt % 7.3) < 0.13, br = Math.sin(tt * 1.5), up = beehive_env(T, 0.05, 0.55, 4.6, 5.5); c.save(); c.translate(q[0], q[1]); c.scale(q[2], q[2]); c.save(); c.rotate((Math.sin(tt * 0.6) * 0.012 + party * sway * 0.07) * f.a); c.scale(1, 1 + br * 0.006 * f.a);
      [[Q.f, qn.hf, 1], [Q.n, qn.hn, -1]].forEach(function (g) { c.save(); c.translate(g[1][0], g[1][1]); c.rotate(g[2] * (0.05 * Math.sin(tt * 1.5 + 1) + party * 0.22 * Math.sin(t * 40))); beehive_put(c, g[0]); c.restore(); });
      beehive_put(c, Q.b); beehive_put(c, bl && !on ? Q.z : Q.o); beehive_put(c, Q.a2); c.save(); c.translate(qn.ha[0], qn.ha[1]); c.rotate(-0.24 + 0.1 * Math.sin(tt * 0.9) * f.a + up * (0.16 * sway - 0.3)); c.translate(0, -up * 16); beehive_put(c, Q.a); c.restore(); c.restore(); beehive_put(c, bal); c.restore();
      if (!dk) flyers(c, true);
      // the drip: a bead gathers at the end of a run, draws out, lets go
      drips.forEach(function (d) { var z = (tt + d.o) % d.T, g = d.T - 0.42 - 0.62, r = d.r; if (z < g) { var e = Math.pow(z / g, 2.2); beehive_drop(c, d.x, d.y0 + r * 1.3 * e + 24 * Math.pow(e, 6), r * 2 * (0.55 + 0.45 * e), r * (2 + 3 * Math.pow(e, 4)), C); } else if (z < g + 0.62) { var s = (z - g) / 0.62, y = lerp(d.y0 + r * 1.3 + 24, d.pool + r, s * s); beehive_drop(c, d.x, y, r * 1.9, r * (5 - 1.6 * s), C); } });
      if (on) moment(c, T); c.restore();

      // a forager's whole trip: in through the door with pollen, to a cell, out again without
      function flyers(c, near) { work.forEach(function (W, i) { var z = (tt + W.t0) % W.T, D = 13.5; if (z > D) return; var e = z / D, e2 = e < 0.36 ? beehive_ease(e / 0.36) * 0.4286 : e < 0.58 ? 0.4286 + (e - 0.36) / 0.22 * 0.1429 : 0.5714 + Math.pow((e - 0.58) / 0.42, 1.3) * 0.4286, p = curve(W.p, e2), q = curve(W.p, Math.min(1, e2 + 0.012)), s = p[2] * (ph ? 0.98 : 1), inside = p[2] > 0.34; if (inside !== near) return; var dx = q[0] - p[0]; if (e > 0.36 && e < 0.58) dx = i ? 1 : -1; if (Math.abs(dx) > 0.0004) W.sx = (W.sx || (dx < 0 ? -1 : 1)) + ((dx < 0 ? -1 : 1) - (W.sx || 0)) * 0.16;
          var bob = Math.sin(tt * 2.6 + i) * 5 * s * f.a, still = e > 0.38 && e < 0.56, x = vx + p[0] * R, y = vy + p[1] * R + (still ? 0 : bob), sx = W.sx < 0 ? Math.min(-0.25, W.sx) : Math.max(0.25, W.sx || 1); if (still) y += Math.sin(t * 24) * 0.7;
          beehive_show(c, e < 0.47 ? W.full : W.bare, x, y + party * sway * 6, s, sx, (still ? 0.12 : -0.05 + Math.sin(tt * 1.7 + i) * 0.06) * (sx < 0 ? -1 : 1) + party * beat * 0.12, still ? 0.5 : 0.1 + 0.42 * Math.sin(t * 38 + i), still ? 1 : 0.75 + 0.25 * Math.sin(t * 38 + i + 1)); }); }
      // the one great drop, and what the honey does when it lands
      function moment(c, T) { var B = big, g = beehive_ease((T - 1.0) / 1.9), s = B.s, y; if (T > 1.0 && T < 3.3) { var W = 104 * s * (0.3 + 0.7 * g), top = -14;
            if (T < 2.92) { y = 34 + 150 * s * g * g; c.fillStyle = C.honB[0]; c.beginPath(); c.moveTo(B.x - 90 * s, top); c.bezierCurveTo(B.x - 40 * s, 2, B.x - 16 * s, 8 + 10 * g, B.x - W * 0.13, y - W * 0.9); c.lineTo(B.x + W * 0.13, y - W * 0.9); c.bezierCurveTo(B.x + 16 * s, 8 + 10 * g, B.x + 40 * s, 2, B.x + 96 * s, top); c.closePath(); c.fill(); beehive_drop(c, B.x, y, W, W * 1.55, C); }
            else { var z = (T - 2.92) / 0.38; y = lerp(34 + 150 * s, B.y + W * 0.7, z * z); if (z < 0.6) { c.fillStyle = C.honB[0]; c.beginPath(); var l = 1 - z / 0.6; c.moveTo(B.x - 90 * s * l, top); c.quadraticCurveTo(B.x - 12, 0, B.x, 10 + 60 * l * l); c.quadraticCurveTo(B.x + 12, 0, B.x + 96 * s * l, top); c.closePath(); c.fill(); }
              c.save(); c.beginPath(); c.rect(-20, -40, w + 40, B.y + 50); c.clip(); beehive_drop(c, B.x, y, W * (1 - 0.1 * z), W * (1.7 + 0.3 * z), C); c.restore(); } }
        if (T > 3.24 && T < 4.75) { c.save(); c.translate(B.x, B.y); c.scale(s, s); beehive_crown(c, C, Math.min(1, (T - 3.24) / 1.5), 5); c.restore(); }
        if (T > 3.3 && !B.r) { B.r = 1; rings.push({x: B.x, y: B.y + 4, a: 0, s: 3.2 * s}); } if (T > 4.2 && B.r === 1) { B.r = 2; rings.push({x: B.x, y: B.y + 4, a: 0, s: 2.2 * s}); } } },
    finish: function (t) { if (t - T0 < 6) return; T0 = t; big.r = 0; }
  };
};
// an uneven ring round a cell's middle: the last opening in a lid
function beehive_wob(c) { var o = [], i; for (i = 0; i < 12; i++) { var a = i * Math.PI / 6, r = c.r * (0.74 + 0.1 * (beehive_h(c.z + i * 3) - 0.5)); o.push([Math.cos(a) * r, Math.sin(a) * r]); } return o; }
UIC.beehive = {L: ['#B9772C', '#6E4726', 'rgba(255,250,236,0.88)', '#3B2010', '#75553A', '#A9451F', '#A9451F', '#E8A12C', '#FFFFFF'], D: ['#4C2F15', '#24130A', 'rgba(38,23,12,0.84)', '#F7ECCF', '#C9B48C', '#EFB64E', '#EFB64E', '#D9694A', '#2B1A0C']};
