// -- batch beehive engines
function beehive_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function beehive_env(T, a, b, c, d) { return T <= a || T >= d ? 0 : T < b ? beehive_ease((T - a) / (b - a)) : T <= c ? 1 : 1 - beehive_ease((T - c) / (d - c)); }
// a list of [path, fill] or [path, stroke, width] made ready for the canvas, and put on it
function beehive_pre(list) { var o = [], d = '', c = null, end = function () { if (d) o.push([new Path2D(d), c, 0]); d = ''; }; list.forEach(function (i) { if (!i[0]) return; if (i[2]) { end(); o.push([new Path2D(i[0]), i[1], i[2]]); return; } if (i[1] !== c) end(); c = i[1]; d += i[0]; }); end(); return o; }
function beehive_put(c, p) { for (var i = 0; i < p.length; i++) { var q = p[i]; if (q[2]) { c.strokeStyle = q[1]; c.lineWidth = q[2]; c.stroke(q[0]); } else { c.fillStyle = q[1]; c.fill(q[0]); } } }
// a bee made ready: her two sets of three legs (seen from above only), her body and two pairs of wings
function beehive_make(C, o) { var L = beehive_bee(C, o), t = o.view === 'top', k = t ? 2 : 0; return {top: t, l: t ? [beehive_pre([L.body[0]]), beehive_pre([L.body[1]])] : [], b: beehive_pre(L.body.slice(k)), n: beehive_pre(L.near), f: beehive_pre(L.far), hn: L.hn, hf: L.hf}; }
// drawn at (x, y), size s. q: r turned, f -1 to face left (side view), a wings turned, w how far a beating wing reaches, k how much of her
// width shows (she rolls over as she lands), l the legs' swing. Angles in radians
function beehive_show(c, B, x, y, s, q) { var k = q.k || 1, wing = function (p, h, d) { c.save(); c.translate(h[0], h[1]); c.rotate(d * (q.a || 0)); if (q.w) c.scale(B.top ? q.w : 1, B.top ? 1 : q.w); beehive_put(c, p); c.restore(); };
  c.save(); c.translate(x, y); if (q.r) c.rotate(q.r); if (B.top) c.scale(s * k, s); else c.scale(s * (q.f || 1), s * k);
  if (B.top) { [1, -1].forEach(function (d, i) { c.save(); c.translate(0, -18); c.rotate(d * (q.l || 0)); c.translate(0, 18); beehive_put(c, B.l[i]); c.restore(); }); beehive_put(c, B.b); wing(B.f, B.hf, -1); wing(B.n, B.hn, 1); } else { wing(B.f, B.hf, 1); beehive_put(c, B.b); wing(B.n, B.hn, 1); }
  c.restore(); }
// an angle brought into -PI..PI
function beehive_turn(a) { a %= Math.PI * 2; return a > Math.PI ? a - Math.PI * 2 : a < -Math.PI ? a + Math.PI * 2 : a; }

ENGINES.beehive = function (A, v, dk) {
  var G = beehive_geo(v.bw, v.bh), C = beehive_C[dk ? 'D' : 'L'], ph = G.ph, w = G.w, h = G.h, vx = G.vx, vy = G.vy, R = G.R, RS = R / 100, PI = Math.PI, HH = beehive_h, M = beehive_mix, ease = beehive_ease, env = beehive_env, T0 = -99, i;
  var door = new Path2D(beehive_o(vx, vy, R * 0.998)), comb = new Path2D(beehive_r(-20, -20, w + 40, h + 40) + beehive_o(vx, vy, R * 1.123)), wall = new Path2D(beehive_r(-20, -20, w + 40, h + 40) + beehive_o(vx, vy, R));
  var top = {view: 'top'}, bee = beehive_make(C, top), side = beehive_make(C, {view: 'side'}), topP = [1, 2, 3, 4].map(function (p) { return beehive_make(C, {view: 'top', pol: p}); }), sideP = [1, 2, 3, 4].map(function (p) { return beehive_make(C, {view: 'side', pol: p}); });
  // ---- the meadow: clouds, flowers, by night glow-worms on the wing
  var clouds = beehive_CL.map(function (q) { return beehive_pre(beehive_cloud(C, 0, 0, q[2], q[3])); }), flowers = beehive_FL.map(function (f) { return {f: f, p: beehive_pre(beehive_flower(C, f))}; }), flies = []; for (i = 0; i < 7; i++) flies.push([HH(i + 200) * 150 - 75, 26 + HH(i + 210) * 44, HH(i + 220) * 6, 0.45 + HH(i + 230) * 0.4]);
  // ---- the cells
  var L = A.cells.map(function (q) { var c = beehive_cell(G, q[0], q[1]); c.kind = q[2]; c.lv = q[3]; c.pc = q[4]; return c; }), pick = function (f) { return L.filter(f)[0]; };
  var gold = dk ? ['#FFC94C', '#C98A24', '#FFEDB4'] : ['#FFCB3C', '#F2A71C', '#FFF3BE'];
  // each cell in the finish moment: honey comes up to the brim in the open ones, light runs over the lids
  var wave = L.filter(function (c) { return !c.kind || c.kind === 'honey' || c.kind === 'cap' || c.kind === 'half'; }).map(function (c) { var m = beehive_M, lip = beehive_clip(c.P(m - 0.07, 0.02), c.P(m - 0.05)), ys = lip.map(function (p) { return p[1]; }), lid = c.kind === 'cap' || c.kind === 'half', a = c.a + 0.35, r = c.r;
    return {c: c, lid: lid, lip: lip, lit: c.P(0.76, 0, -0.12), y0: Math.min.apply(0, ys), y1: Math.max.apply(0, ys), lv: c.kind ? c.lv : 0, at: 0.45 + 1.9 * Math.pow(c.t, 0.75) + 0.2 * HH(c.z + 8), h: M(C.hon, c.t), b: M(C.honB, c.t), k: M(C.honA, c.t),
      p: lid ? new Path2D(beehive_rnd(c.P(m - 0.07, 0, 0.03), 0.18)) : null, g: new Path2D('M' + PT(c.x - Math.cos(a) * r * 0.5 - Math.sin(a) * r * 0.27, c.y - Math.sin(a) * r * 0.5 + Math.cos(a) * r * 0.27) + 'Q' + PT(c.x - Math.cos(a) * r * 0.63, c.y - Math.sin(a) * r * 0.63) + ' ' + PT(c.x - Math.cos(a) * r * 0.5 + Math.sin(a) * r * 0.27, c.y - Math.sin(a) * r * 0.5 - Math.cos(a) * r * 0.27))}; });
  function shape(c, p) { c.beginPath(); for (var j = 0; j < p.length; j++) c[j ? 'lineTo' : 'moveTo'](p[j][0], p[j][1]); c.closePath(); c.fill(); }
  function honey(c, F, lv, k) { var y = lerp(F.y1, F.y0, lv), b = lv > 0.995 ? F.lip : beehive_below(F.lip, y); if (b.length < 3) return; c.fillStyle = k[1]; shape(c, b); var l = beehive_clip(F.lit, b); if (l.length > 2) { c.fillStyle = k[0]; shape(c, l); } if (lv < 0.97) { l = beehive_clip(beehive_above(b, y + F.c.r * 0.1), b); if (l.length > 2) { c.fillStyle = k[2]; shape(c, l); } } }
  // ---- the lid being closed: its opening, drawn at full size round (0, 0), and the bee who works at its edge
  var S = pick(function (c) { return c.kind === 'shut'; }), gap = null; if (S) { var gr = S.r * 0.42, sc = function (o) { return o.map(function (q) { return [q[0], M(q[1], S.t), q[2]]; }); }; gap = {x: S.x - Math.cos(S.a) * S.r * 0.08, y: S.y - Math.sin(S.a) * S.r * 0.08, r: gr, p: beehive_pre(sc([[beehive_o(0, 0, gr), C.capB], [beehive_o(gr * 0.05, gr * 0.1, gr * 0.92), C.honB], [beehive_o(gr * 0.12, gr * 0.2, gr * 0.78), C.hon], ['M' + PT(-gr * 0.42, gr * 0.36) + 'A' + PT(gr * 0.6, gr * 0.6) + ' 0 0 1 ' + PT(gr * 0.02, -gr * 0.24), C.honA, gr * 0.1]]))}; }
  // how open it is: shut over 46 s, left alone, opened again for the honey, left open
  function open(t) { var z = (t + 80) % 88; return z < 46 ? 1 - ease(z / 46) * 0.45 - z / 46 * 0.55 : z < 60 ? 0 : z < 76 ? ease((z - 60) / 16) : 1; }
  // ---- the bees that walk. A walker turns towards where she is going, then goes; near it she settles and faces the way she should
  var B = A.bees, walkers = [], fl = B.slice(-3), pool = B.filter(function (b) { return b[0].view === 'side' && b[6] < -20; })[0], tops = B.slice(0, -3).filter(function (b) { return b[0].view === 'top'; });
  // on a phone the one at the lid is an extra bee, standing where the open cell is
  if (ph && gap) tops.push([top, gap.x + 34, gap.y - 58, 0.5, 1, 24, 2]);
  tops.forEach(function (b, i) { var X = b[1], Y = b[2], a = b[5] * PI / 180, k = {x: X, y: Y, s: b[3], r: a, v: 0, leg: 0, act: 0, n: 0, wait: 6 + i * 5, a: b[6] * PI / 180, fan: 0, job: gap && i === tops.length - 1, fans: ph ? Y < vy - 90 : i === (dk ? 1 : 0)};
    k.to = [[X, Y, a], k.job ? [X, Y, a] : ph ? (X > w / 2 ? [X - 6, Y + 60, 2.6] : Y > vy - 90 ? [X - 6, Y + 30, 2.4] : [X + 34, Y - 44, 0.7]) : X > vx + 350 ? [X + 46, Y + 84, 2.2] : X > vx ? [X + 42, Y - 66, 0.9] : [X - 36, Y + 78, 3.6]]; walkers.push(k); });
  function walk(b, dt, tx, ty, face, v) { var dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy), go = d > (b.go ? 3 : 14); b.go = go; var e = beehive_turn((go ? Math.atan2(dy, dx) + PI / 2 : face) - b.r), tn = Math.max(-2, Math.min(2, e * 4)), sp = go ? v * Math.pow(Math.max(0, Math.cos(e)), 2) * Math.min(1, d / 24 + 0.2) : 0;
    b.r += tn * dt; b.v += (sp - b.v) * Math.min(1, dt * 6); b.x += Math.sin(b.r) * b.v * dt; b.y -= Math.cos(b.r) * b.v * dt; if (!go) { var k = 1 - Math.exp(-dt * 1.6); b.x += dx * k; b.y += dy * k; }
    var act = Math.min(1, b.v / 18 + Math.abs(tn) * 0.8); b.act += (act - b.act) * Math.min(1, dt * 8); b.leg += dt * (b.v * 0.3 / b.s + Math.abs(tn) * 5 + 2 * act); return go; }
  // ---- flight. From (x0, y0) far off in the meadow to (x1, y1) on the comb, coming in along the direction a. e: how far along, 0 to 1
  function fly(F, e) { var k = R * F.b, px = F.x1 - Math.cos(F.a) * k, py = F.y1 - Math.sin(F.a) * k, u = 1 - e; return {x: u * u * F.x0 + 2 * u * e * px + e * e * F.x1, y: u * u * F.y0 + 2 * u * e * py + e * e * F.y1, s: F.s0 * Math.pow(F.s1 / F.s0, e < F.ec ? 0.92 * e / F.ec : 0.92 + 0.08 * (e - F.ec) / (1 - F.ec)), h: Math.atan2(u * (py - F.y0) + e * (F.y1 - py), u * (px - F.x0) + e * (F.x1 - px))}; }
  // (as near as the comb by the time she is through the hole: ec is where she crosses its rim)
  function rim(F) { F.ec = 1; for (var e = 0.1; e < 1; e += 0.02) { var p = fly(F, e); if (Math.hypot(p.x - vx, p.y - vy) > R * 0.98) { F.ec = e; break; } } return F; }
  // a bee at one moment of it. roll 0: seen from the side, 1: from above, down on the comb. back: on her way out, heading the other way
  function flyer(c, S, T, p, t, roll, back, z, seed) { var hd = p.h + (back ? PI : 0), s = p.s, f = Math.cos(z + (back ? PI : 0)) >= 0 ? 1 : -1, bt = Math.sin(t * 38 + seed), d = Math.hypot(p.x - vx, p.y - vy) / R, on = ease((d - 1.1) / 0.16), q = roll * PI / 2, o = 10 * s, dn = ease(roll * 1.4 - 0.4);
    if (on > 0) { c.globalAlpha = on; c.fillStyle = C.shade; c.beginPath(); c.ellipse(p.x + 9 * s + (1 - dn) * 10 * s, p.y + lerp(44, 12, dn) * s, lerp(15, 26, dn) * s, 48 * s, hd + PI / 2, 0, 7); c.fill(); c.globalAlpha = 1; }
    if (q < PI / 4) { o *= roll; beehive_show(c, S, p.x + Math.cos(hd) * o, p.y + Math.sin(hd) * o, s, {r: f > 0 ? hd : hd - PI, f: f, a: 0.05 + 0.36 * bt, w: 0.8 + 0.2 * bt, k: Math.cos(q)}); }
    else { o *= roll - 1; beehive_show(c, T, p.x + Math.cos(hd) * o, p.y + Math.sin(hd) * o, s, {r: hd + PI / 2, a: -0.95 + 0.22 * bt, w: 0.86 + 0.14 * bt, k: Math.sin(q)}); } }
  // the foragers, by day: in from the meadow with full baskets, down past a pollen cell, back over it to leave the load, and out again
  var trips = []; if (!dk) [[0, 0], [3, 15]].forEach(function (q, n) { var P = L.filter(function (c) { return c.kind === 'pol' && c.pc === q[0] && c.y < G.py - 90; }).sort(function (a, b) { return a.r - b.r; }), c = q[0] ? P.filter(function (c) { return c.x > vx; })[0] || P[0] : P[P.length - 1]; if (!c) return; var a = Math.atan2(c.y - vy, c.x - vx), s = ph ? 0.56 : 0.86, g = c.r * 0.5 + 46 * s; trips.push({c: c, pc: q[0], a: a, o: q[1], s: s, F: rim({x0: vx + (n ? 0.22 : -0.06) * R, y0: vy + 0.2 * R, s0: 0.05, x1: c.x + Math.cos(a) * g, y1: c.y + Math.sin(a) * g, s1: s, a: a, b: 0.62})}); });
  function trip(c, W, t) { var z = (t + 27 + W.o) % 30, F = W.F, a = W.a, ca = Math.cos(a), sa = Math.sin(a), s = W.s, k = W.pc, r0 = a + PI / 2, x = F.x1, y = F.y1;
    if (z < 3.2) { var u = z / 3.2, e = 1 - Math.pow(1 - u, 1.7), p = fly(F, e); c.globalAlpha = 1; p.y += Math.sin(t * 5) * 3 * p.s * (1 - u); flyer(c, sideP[k], topP[k], p, t, ease((u - 0.8) / 0.2), false, a, W.o); return; }
    if (z < 10.6) { var bk = env(z, 3.9, 4.9, 7.4, 8.4), rub = env(z, 4.9, 5.2, 6.8, 7.2), tn = ease((z - 8.7) / 1.5), mv = env(z, 3.8, 4.0, 4.8, 5) + env(z, 7.3, 7.5, 8.3, 8.5) + env(z, 8.6, 8.8, 10, 10.2), g = W.c.r * 0.34 * bk; x -= ca * g; y -= sa * g; var hd = r0 + tn * PI + rub * 0.06 * Math.sin(t * 13), fold = z < 4 ? ease((z - 3.2) / 0.7) : 1 - ease((z - 10.1) / 0.5);
      c.fillStyle = C.shade; c.beginPath(); c.ellipse(x + 9 * s, y + 12 * s, 26 * s, 48 * s, hd, 0, 7); c.fill();
      // the two loads, left behind in the cell and trodden in
      if (z > 6 && z < 9.6) { var q = ease((z - 7) / 2.4), kx = F.x1 - ca * W.c.r * 0.34, ky = F.y1 - sa * W.c.r * 0.34; c.globalAlpha = 1 - q; c.fillStyle = C.pol[k][0]; c.beginPath(); [-1, 1].forEach(function (d) { var lx = d * 26 * s * (1 - 0.3 * q), ly = 11 * s, X = kx + lx * Math.cos(r0) - ly * Math.sin(r0), Y = ky + lx * Math.sin(r0) + ly * Math.cos(r0); c.moveTo(X + 6 * s, Y); c.ellipse(X, Y, 5.6 * s, 8 * s, r0, 0, 7); }); c.fill(); c.globalAlpha = 1; }
      beehive_show(c, z < 6 ? topP[k] : bee, x, y, s, {r: hd, a: lerp(-0.95 + 0.22 * Math.sin(t * 38), 0.05, fold), l: 0.14 * Math.sin(t * 11) * Math.min(1, mv + rub * 0.6)}); return; }
    if (z < 13.6) { u = (z - 10.6) / 3; e = 1 - Math.pow(u, 1.7); p = fly(F, e); flyer(c, side, bee, p, t, 1 - ease(u / 0.2), true, a, W.o); } }
  // a bee going from flower to flower outside, in hundredths of the hole's radius
  var stops = [[-55, 24], [-41, 58], [54, 52], [78, 24], [40, 66]], ss = ph ? 0.25 : 0.2;
  function visitor(c, t) { var N = stops.length, D = 5.4, q = (t + 2.6) / D, n = Math.floor(q), z = (q - n) * D, a = stops[n % N], b = stops[(n + 1) % N], prev = stops[(n + N - 1) % N], u = ease((z - 3.4) / 2), f0 = a[0] >= prev[0] ? 1 : -1, f1 = b[0] >= a[0] ? 1 : -1, f = lerp(f0, f1, ease((z - 3.2) / 0.5)), sit = env(z, -0.3, 0.3, 3, 3.5), bt = Math.sin(t * 38), x = lerp(a[0], b[0], u), y = lerp(a[1], b[1], u) - Math.sin(u * PI) * 26 + (1 - sit) * Math.sin(t * 6) * 1.2;
    x += wind(x, t) * 2.4 * sit; if (Math.abs(f) < 0.12) f = f < 0 ? -0.12 : 0.12; beehive_show(c, side, x, y - 5, ss, {r: (-0.17 + 0.05 * Math.sin(t * 2.3)) * f, f: f, a: lerp(0.05 + 0.36 * bt, -0.7, sit), w: lerp(0.8 + 0.2 * bt, 1, sit)}); }
  function wind(x, t) { return Math.sin(t * 0.9 - x * 0.024) * 0.7 + Math.sin(t * 2.1 - x * 0.04) * 0.3; }
  // the waggle dance: a straight run, shaking, then round to the start by the right; the run again, round by the left. x, y, turn, shake
  function waggle(t) { var T = 5.8, u = (t % T) / T, s = 1, N = 27, r, q; if (u > 0.5) { u -= 0.5; s = -1; } u *= 2; if (u < 0.52) { r = u / 0.52; return [0, lerp(N, -N, r), 0, Math.min(1, Math.min(r, 1 - r) * 8)]; } q = (u - 0.52) / 0.48 * PI; r = q < 0.5 ? lerp(0, PI / 2 + 0.35, q / 0.5) : q > PI - 0.5 ? lerp(PI * 1.5 - 0.35, PI * 2, (q - PI + 0.5) / 0.5) : lerp(PI / 2 + 0.35, PI * 1.5 - 0.35, (q - 0.5) / (PI - 1)); return [s * 28 * Math.sin(q), -N * Math.cos(q), s * r, 0]; }
  var floor = beehive_floor(G), FS = floor[2], lag = [0, 0];
  // ---- honey: light on the pool, one slow drip, rings where it lands
  var strips = beehive_strips(G), D = A.D[1], drip = {x: D[0], y: D[2] + 4, r: D[1] * 0.46, pool: G.pool(D[0]) + (ph ? 14 : 22), T: 17}, rings = [], next = -1;
  function drop(c, x, y, r, up) { c.fillStyle = C.hon[1]; c.beginPath(); c.moveTo(x, y - r - up); c.bezierCurveTo(x + r * 0.3, y - r - up * 0.5, x + r, y - r * 0.9, x + r, y); c.arc(x, y, r, 0, PI); c.bezierCurveTo(x - r, y - r * 0.9, x - r * 0.3, y - r - up * 0.5, x, y - r - up); c.fill(); c.strokeStyle = C.honA[0]; c.lineWidth = r * 0.26; c.beginPath(); c.moveTo(x - r * 0.45, y - r * 0.3); c.quadraticCurveTo(x - r * 0.55, y + r * 0.1, x - r * 0.35, y + r * 0.4); c.stroke(); }
  // ---- the finish moment: a ring of bees round the hole, with a gap by the dancers and the grubs
  var ring = [], spots = ph ? [18, 54, 126, 162, 198, 234, 270, 306, 342] : [8, 38, 113, 156, 187, 217, 247, 278, 308, 338]; for (i = 0; i < spots.length; i++) { var an = spots[i] * PI / 180; an += (HH(i + 500) - 0.5) * 0.09; var rr = R * (ph ? 1.33 : 1.37) * (1 + (HH(i + 510) - 0.5) * 0.09), rs = (ph ? 0.5 : 0.66) * (0.94 + HH(i + 520) * 0.14), nn = i * 3 % 10;
    var here = function (x, y, z) { return Math.hypot(vx + Math.cos(an) * rr - x, vy + Math.sin(an) * rr - y) < (rs + z) * 48; }; if (walkers.some(function (b) { return b.to.some(function (q) { return here(q[0], q[1], b.s); }); })) continue;
    ring.push({trip: trips.filter(function (W) { return here(W.F.x1, W.F.y1, W.s) || here(W.c.x, W.c.y, W.s); }), a: an, at: 0.1 + nn * 0.12, go: 4.25 + (i * 7 % 10) * 0.05, pc: [0, 1, 3, 2, 0, 3, 1, 0, 2, 1][i], rr: rr, s: rs, z: HH(i + 530) * 6, F: rim({x0: vx + (HH(i + 540) - 0.5) * R * 0.7, y0: vy + (0.1 + HH(i + 550) * 0.16) * R, s0: 0.05, x1: vx + Math.cos(an) * rr, y1: vy + Math.sin(an) * rr, s1: rs, a: an, b: 0.55})}); }
  function rally(c, T, t) { var bz = env(T, 2.85, 3.15, 4.0, 4.25);
    ring.forEach(function (Q) { var p, u, z = T - Q.at, q = T - Q.go, F = Q.F, s = Q.s, sh = Math.sin(t * 42 + Q.z) * bz, r = Q.a + PI / 2; if (z <= 0 || Q.off) return;
      if (dk) { // by night nobody flies: they walk in over the wood, fan together, and walk out again
        u = q > 0 ? ease((q - 0.35) / 1.1) : 1 - ease(z / 1.5); if (u >= 1) return; var mv = q > 0 ? 1 : 1 - ease((z - 1.3) / 0.2), rr = lerp(Q.rr, R * 0.74, u), x = vx + Math.cos(Q.a) * rr, y = vy + Math.sin(Q.a) * rr, tn = ease(q / 0.5) * PI, fan = env(T, 2.3, 2.8, 4.0, 4.3); c.fillStyle = C.shade; c.beginPath(); c.ellipse(x + 9 * s, y + 12 * s, 26 * s, 48 * s, r + tn, 0, 7); c.fill();
        beehive_show(c, bee, x, y, s, {r: r + tn, a: lerp(0.06, -0.5 + 0.16 * Math.sin(t * 34 + Q.z), fan), l: 0.15 * Math.sin(t * 17 + Q.z) * mv}); return; }
      if (z < 1.35) { u = z / 1.35; p = fly(F, 1 - Math.pow(1 - u, 1.7)); flyer(c, sideP[Q.pc], topP[Q.pc], p, t, ease((u - 0.78) / 0.22), false, Q.a, Q.z); return; }
      if (q < 0.5) { var tu = ease(q / 0.5), fold = ease((z - 1.35) / 0.4) * (1 - ease((q - 0.25) / 0.25)); x = F.x1 + Math.cos(r) * sh * 3 * s; y = F.y1 + Math.sin(r) * sh * 3 * s; c.fillStyle = C.shade; c.beginPath(); c.ellipse(x + 9 * s, y + 12 * s, 26 * s, 48 * s, r + tu * PI, 0, 7); c.fill();
        beehive_show(c, topP[Q.pc], x, y, s, {r: r + sh * 0.14 + tu * PI, a: lerp(-0.95 + 0.22 * Math.sin(t * 38), 0.04 - 0.3 * bz, fold), l: 0.14 * Math.sin(t * 16 + Q.z) * (tu > 0 && tu < 1 ? 1 : 0)}); return; }
      u = (q - 0.5) / 0.95; if (u >= 1) return; p = fly(F, 1 - Math.pow(u, 1.6)); flyer(c, sideP[Q.pc], topP[Q.pc], p, t, 1 - ease(u / 0.22), true, Q.a, Q.z); }); }
  function flow(c, T) { c.save(); c.clip(comb, 'evenodd'); var out = 1 - ease((T - 4.7) / 1.1);
    wave.forEach(function (F) { var z = T - F.at; if (z <= 0) return; if (F.lid) { var a = ease(z / 0.35) * (1 - ease((z - 0.35) / 1.1)); if (a <= 0) return; c.globalAlpha = a * (dk ? 0.3 : 0.62); c.fillStyle = dk ? '#7F92DC' : '#FFFFFF'; c.fill(F.p); return; }
      var e = ease(z / 0.75), lv = lerp(F.lv, 1, e), g = ease(z / 0.5); c.globalAlpha = out; if (F.lv < 1) honey(c, F, lv, [F.h, F.b, F.k]); c.globalAlpha = g * out; honey(c, F, lv, gold); if (e > 0.6) { c.globalAlpha = (e - 0.6) / 0.4 * out; c.strokeStyle = gold[2]; c.lineWidth = F.c.r * 0.075; c.stroke(F.g); } }); c.globalAlpha = 1; c.restore(); }

  return {
    step: function (dt, t) { var k; for (k = rings.length - 1; k >= 0; k--) { rings[k].a += dt; if (rings[k].a > 3.4) rings.splice(k, 1); }
      var n = Math.floor((t + 9) / drip.T); if (next < 0) next = n; if (next === n && (t + 9) % drip.T > drip.T - 0.3) { next = n + 1; rings.push({a: 0}); }
      walkers.forEach(function (b, i) { b.n += dt;
        if (b.job) { var q = open(t), z = (t + 80) % 88, away = z > 48 && z < 57; if (away) walk(b, dt, b.to[0][0], b.to[0][1], b.to[0][2], 30); else { var an = 0.75 + 0.55 * Math.sin(t * 0.13), d = gap.r * q + (q > 0.03 ? 50 : 44) * b.s; walk(b, dt, gap.x + Math.cos(an) * d, gap.y + Math.sin(an) * d, an - PI / 2, 34); } b.nib = away || b.go ? 0 : 1; return; }
        var to = b.to[b.k || 0], go = walk(b, dt, to[0], to[1], to[2], 26); if (go) b.n = 0; else if (b.n > b.wait + 10) { b.k = (b.k ? 0 : 1); b.n = 0; b.go = true; } b.fan += ((!go && b.n > 1.5 && b.n < b.wait + 8.6 && b.fans ? 1 : 0) - b.fan) * Math.min(1, dt * 2.5); }); },
    draw: function (ca, cb, t) { var T = t - T0, u = G.u, c = ca, on = T >= 0 && T < 6;
      c.save(); c.scale(u, u); c.lineCap = c.lineJoin = 'round';
      // ---- outside
      c.save(); c.clip(door); c.save(); c.translate(vx, vy); c.scale(RS, RS);
      beehive_CL.forEach(function (q, i) { var x = (q[0] + t * (0.5 + 0.12 * i) + 150) % 300 - 150; c.save(); c.translate(x, q[1]); beehive_put(c, clouds[i]); c.restore(); });
      flowers.forEach(function (F) { var q = F.f, d = wind(q[1], t) * 5 * q[4]; c.strokeStyle = C.stem; c.lineWidth = 1.7; c.beginPath(); c.moveTo(q[3], 106); c.quadraticCurveTo(q[3] + (q[1] - q[3]) * 0.2, (q[2] + 106) / 2, q[1] + d, q[2] + (q[0] === 'b' ? -2 : 3)); c.stroke(); c.save(); c.translate(q[1] + d, q[2]); c.rotate((q[5] + d * 1.6) * PI / 180); c.scale(q[4], q[4]); beehive_put(c, F.p); c.restore(); });
      if (dk) { c.fillStyle = C.poolA; flies.forEach(function (q) { var a = Math.max(0, Math.sin(t * q[3] + q[2]) - 0.25) / 0.75; if (a <= 0) return; c.globalAlpha = Math.min(1, a * 2); c.beginPath(); c.ellipse(q[0] + Math.sin(t * 0.3 + q[2]) * 9, q[1] + Math.sin(t * 0.43 + q[2] * 2) * 5, 1.15, 0.95, 0, 0, 7); c.fill(); }); c.globalAlpha = 1; } else visitor(c, t);
      c.restore(); c.restore();
      // ---- the comb
      if (on && T > 0.4) flow(c, T);
      if (gap) { var q = open(t); if (q > 0.02) { c.save(); c.translate(gap.x, gap.y); c.scale(q, q); beehive_put(c, gap.p); c.restore(); } }
      walkers.forEach(function (b) { var s = b.s, nib = b.nib ? Math.sin(t * 5.2) * Math.max(0, Math.sin(t * 0.9)) * 0.05 : 0; c.fillStyle = C.shade; c.beginPath(); c.ellipse(b.x + 9 * s, b.y + 12 * s, 26 * s, 50 * s, b.r, 0, 7); c.fill(); beehive_show(c, bee, b.x, b.y, s, {r: b.r + nib, a: lerp(b.a, -0.42 + 0.2 * Math.sin(t * 33), b.fan), l: 0.14 * Math.sin(b.leg) * b.act}); });
      // the dance: two follow her, feeling with their antennae
      var wg = dk ? [0, 0, 0, 0] : waggle(t), sh = Math.sin(t * 46) * wg[3]; fl.forEach(function (b, i) { if (!i) return; var fx = b[1] + (b[1] - floor[0]) * (dk ? 0 : 0.42), fy = b[2] + (dk ? 0 : 8 * FS), k = [wg[0] * 0.3, wg[1] * 0.42], r = b[5] * PI / 180; if (!dk) { var hx = floor[0] + wg[0] * FS - fx - k[0] * FS, hy = floor[1] + wg[1] * FS - fy - k[1] * FS, e = beehive_turn(Math.atan2(hy, hx) + PI / 2 - r); r += Math.max(-0.5, Math.min(0.5, e)) * 0.7; } dancer(c, b, fx + k[0] * FS, fy + k[1] * FS, r + 0.03 * Math.sin(t * 1.7 + i * 2), b[6] * PI / 180, dk ? 0 : 0.09 * Math.sin(t * 7 + i)); });
      var lead = fl[0], a0 = lead[5] * PI / 180, X = wg[0] * Math.cos(a0) - wg[1] * Math.sin(a0), Y = wg[0] * Math.sin(a0) + wg[1] * Math.cos(a0); dancer(c, lead, lead[1] + (X + sh * 3.4 * Math.cos(a0)) * FS, lead[2] + (Y + sh * 3.4 * Math.sin(a0)) * FS, a0 + wg[2] + sh * 0.16 + (dk ? 0.02 * Math.sin(t * 1.1) : 0), lead[6] * PI / 180, dk ? 0 : 0.12 * Math.sin(t * 9));
      trips.forEach(function (W) { trip(c, W, t); });
      if (on) { if (dk) { c.save(); c.clip(wall, 'evenodd'); rally(c, T, t); c.restore(); } else rally(c, T, t); }
      c.restore();

      // ==== in front: light on the pool, rings, a bee drinking, the drip
      c = cb; c.save(); c.scale(u, u); c.lineCap = c.lineJoin = 'round';
      strips.forEach(function (q, i) { var a = q[2] * (1 + 0.06 * Math.sin(t * 0.7 + i * 1.9)), x = q[0] + Math.sin(t * 0.5 + i * 2.3) * 7, y = q[1], z = q[3] / 2; c.fillStyle = C.poolA; c.beginPath(); c.moveTo(x - a, y); c.bezierCurveTo(x - a * 0.7, y - z * 1.2, x + a * 0.7, y - z * 1.2, x + a, y); c.bezierCurveTo(x + a * 0.7, y + z * 1.2, x - a * 0.7, y + z * 1.2, x - a, y); c.fill(); });
      rings.forEach(function (r) { for (var k = 0; k < 2; k++) { var a = r.a - 0.3 - k * 0.5; if (a <= 0 || a > 2.4) continue; var x = ease(a / 2.8) * (ph ? 40 : 60) + 5; c.globalAlpha = Math.min(1, (2.4 - a) / 1.6) * 0.8; c.strokeStyle = C.poolA; c.lineWidth = 2.4 * (1 - a / 3.4); c.beginPath(); c.ellipse(drip.x, drip.pool, x, x * 0.17, 0, 0, 7); c.stroke(); } }); c.globalAlpha = 1;
      if (pool) { var s = pool[3], sip = Math.sin(t * 0.8) * 0.5 + 0.5, px = pool[1], py = pool[2]; c.fillStyle = C.shade; c.beginPath(); c.ellipse(px + 9 * s, py + 27 * s, 44 * s, 15 * s, 0, 0, 7); c.fill(); c.save(); c.translate(px, py + 32 * s); c.rotate(-0.035 * sip); c.translate(-px, -py - 32 * s); beehive_show(c, side, px, py, s, {r: pool[5] * PI / 180, f: pool[4], a: pool[6] * PI / 180 + 0.02 * Math.sin(t * 1.3), k: 1 + 0.012 * Math.sin(t * 6)}); c.restore(); }
      var z = (t + 9) % drip.T, g = drip.T - 0.9, r = drip.r; if (z < g) { var e = Math.pow(z / g, 2.4); drop(c, drip.x, drip.y - r * 1.1 + r * 1.9 * e + 16 * Math.pow(e, 7), r * (0.72 + 0.28 * e), r * (0.4 + 1.6 * Math.pow(e, 4))); } else if (z < g + 0.6) { e = (z - g) / 0.6; c.save(); c.beginPath(); c.rect(drip.x - 40, -20, 80, drip.pool + 22); c.clip(); drop(c, drip.x, lerp(drip.y + r * 0.8 + 16, drip.pool + r * 1.4, e * e), r, r * (2 - e)); c.restore(); }
      c.restore();
      function dancer(c, b, x, y, r, a, l) { var s = b[3]; c.fillStyle = C.shade; c.beginPath(); c.ellipse(x + 9 * s, y + 12 * s, 26 * s, 50 * s, r, 0, 7); c.fill(); beehive_show(c, bee, x, y, s, {r: r, a: a, l: l}); } },
    finish: function (t) { if (t - T0 < 6) return; T0 = t; ring.forEach(function (Q) { Q.off = Q.trip.some(function (W) { var z = (t + 27 + W.o) % 30; return z < 12.2 || z > 25.5; }); }); }
  };
};
UIC.beehive = {L: ['#F7B927', '#DB8F10', 'rgba(255,255,255,0.88)', '#22294A', '#5B6384', '#1C68AE', '#1C68AE', '#F0A51E', '#FFFFFF'], D: ['#26327A', '#131A44', 'rgba(20,27,66,0.84)', '#EEF2FF', '#B4BEE6', '#FFC043', '#FFC043', '#7FB9F0', '#161D49']};
