// -- batch dinovalley engines
function dinovalley_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function dinovalley_env(T, a, b, c, d) { if (T <= a || T >= d) return 0; if (T < b) return dinovalley_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - dinovalley_ease((T - c) / (d - c)); }
// up past its place and back to it: how something pops out
function dinovalley_pop(u) { if (u <= 0) return 0; if (u >= 1) return 1; var c = 1.9; return 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); }
// the scene's shapes on a canvas: straight away (a thing that bends), or as finished paths (a thing that only moves)
function dinovalley_trace(c, P) { c.beginPath(); for (var j = 0; j < P.length; j++) { var p = dinovalley_wind(P[j]), n = p.length; if (n < 6) continue; c.moveTo(p[0], p[1]); for (var k = 2; k < n; k += 2) c.lineTo(p[k], p[k + 1]); c.closePath(); } }
function dinovalley_draw(c, S) { var cut = null; for (var i = 0; i < S.length; i++) { var k = S[i][2] || null; if (k !== cut) { if (cut) c.restore(); cut = k; if (cut) { c.save(); dinovalley_trace(c, cut); c.clip(); } } c.fillStyle = S[i][1]; dinovalley_trace(c, S[i][0]); c.fill(); } if (cut) c.restore(); }
function dinovalley_make(S) { var c0 = null, c1 = null; return S.map(function (q) { if (q[2] && q[2] !== c0) { c0 = q[2]; c1 = new Path2D(dinovalley_d(c0)); } return [new Path2D(dinovalley_d(q[0])), q[1], q[2] ? c1 : null]; }); }
function dinovalley_show(c, M) { c.scale(0.1, 0.1); for (var i = 0; i < M.length; i++) { c.fillStyle = M[i][1]; if (M[i][2]) { c.save(); c.clip(M[i][2]); c.fill(M[i][0]); c.restore(); } else c.fill(M[i][0]); } c.scale(10, 10); }
function dinovalley_put(c, M, x, y, sx, sy, a) { c.save(); c.translate(x, y); if (a) c.rotate(a); c.scale(sx, sy); dinovalley_show(c, M); c.restore(); }
var dinovalley_gc = null;
ENGINES.dinovalley = function (A, v, dk) {
  var ph = A.ph, Q = dinovalley_LAY[ph ? 'phone' : 'desk'], C = dinovalley_C[dk ? 'D' : 'L'], P = dinovalley_POSE[ph ? 'phone' : 'desk'], S = A.S, x0 = A.x0, y0 = A.y0, fr = Q.fr, T0 = -99, i, E = dinovalley_ease, env = dinovalley_env, rn = Math.random, tf = dinovalley_tfs, make = dinovalley_make, put = dinovalley_put, draw = dinovalley_draw;
  var hero = [Q.w, Q.y0], legM = make(dinovalley_leg(P.legs[0][0], P.ls, C, 0, 0)), clouds = Q.clouds.map(function (q, j) { return {m: make(dinovalley_cloud(j, C)), x: q[0], y: q[1], s: q[2], v: 2.6 - j * 0.8, w: 260 * q[2]}; });
  var leaves = A.leaves.map(function (l, j) { return {m: make(dinovalley_leafS([0, 0, l[2], 0, l[4], l[5], l[6]], C, 0)), x: l[0], y: l[1], a: l[3], h: j * 1.7, tip: Math.max(0, 1 - Math.abs(l[0] - Q.limb[Q.limb.length - 1][0]) / (190 * fr))}; });
  var nestF = make(dinovalley_nest(Q.nest[2], C, 1, SR(10))), tails = Q.tails.map(function (q) { return {m: make(dinovalley_horsetail([0, 0, q[2], q[3], q[4]], C, 0)), x: q[0], y: q[1], h: q[2]}; }), ferns = Q.bloom ? [0, 1].map(function (k) { return {m: make(dinovalley_ferns(C, k)), x: k ? 1040 : 1010, y: k ? 812 : 806}; }) : [];
  var flyA = make(dinovalley_fly(C, 1)), flyB = make(dinovalley_fly(C, 0.2));
  // the eggs: whole, and cut along the crack
  var zig = new Path2D(), zag = new Path2D(), Z = dinovalley_ZIG; Z.forEach(function (p, k) { (k ? zig.lineTo(p[0], p[1]) : zig.moveTo(p[0], p[1])); (k ? zag.lineTo(p[0], p[1]) : zag.moveTo(p[0], p[1])); }); zig.lineTo(60, 20); zig.lineTo(-60, 20); zig.closePath(); zag.lineTo(60, -100); zag.lineTo(-60, -100); zag.closePath();
  var eggs = Q.eggs.map(function (q, k) { return {m: make(dinovalley_egg(C, q[1], {})), k: q[1], x: Q.nest[0] + q[0] * Q.eggS, y: Q.nest[1] + 5 * Q.eggS, a: q[2], crack: q[3], wob: 0, at: 1.32 + k * 0.36}; });
  var herd = Q.waders.map(function (q, j) { return {x: q[0], y: q[1], s: q[2], k: q[3], c: q[4] ? [C.herdB, C.herdBSh] : [C.herdA, C.herdASh], v: (3.4 + q[2] * 2.4) * fr, h: j * 2.1, d: j * 0.22}; }), hx1 = ph ? 330 : 1060;
  var birds = Q.ptero.map(function (q, j) { return {x: q[0], y: q[1], s: q[2], k: j % 2, v: (j ? 13 : 34) * fr, h: j * 3, f: 0}; }), flock = [], bits = [], puffs = [], falls = [], nextFall = 3, blink = {t: 2.5, a: -1}, blinkC = {t: 4, a: -1}, nextWob = 4;
  var streaks = []; for (i = 0; i < 6; i++) streaks.push([(hash(i + 3) - 0.5) * 1.5, hash(i + 11), 0.12 + hash(i + 19) * 0.16]);
  var glint = []; for (i = 0; i < 9; i++) glint.push([Q.sun[0] + (hash(i + 31) - 0.5) * Q.sun[2] * 1.3, Q.hz + 14 + Math.pow(hash(i + 41), 1.2) * (Q.shore[2][1] - Q.hz - 20), 10 + hash(i + 51) * 16, i * 1.3]);
  var petal = make([[[dinovalley_cr([[0, -8, 1], [6, -2], [5, 6], [0, 9, 1], [-5, 5], [-5, -3]], 4)], C.pink], [[dinovalley_cr([[0, -8, 1], [6, -2], [5, 6], [0, 9, 1], [2, 1]], 4)], C.pinkSh]]), shellB = make([[[dinovalley_poly([[-6, -3], [-1, -6], [6, -4], [4, 1], [6, 5], [-1, 3], [-5, 5]])], C.egg], [[dinovalley_poly([[-6, -3], [-1, -6], [0, -2], [-5, 5]])], C.eggSh]]);
  var fan = [0, 1, 2].map(function (k) { return make(dinovalley_leafS([0, -12, 24, 0, k, 0.3 + k * 0.2, k === 1 ? 'mustHi' : 'must'], C, 0)); }), dust = make([[[dinovalley_cr([[-30, 4, 1], [-22, -6], [-12, -9], [-4, -17], [8, -15], [14, -8], [26, -6], [34, 3, 1], [12, 6], [-8, 5]], 4)], dk ? C.landHi : C.landHi], [[dinovalley_cr([[-30, 4, 1], [-14, -1], [4, -3], [20, 0], [34, 3, 1], [12, 6], [-8, 5]], 4)], C.landSh]]);
  var glow = null; if (dk) { glow = (dinovalley_gc || (dinovalley_gc = document.createElement('canvas').getContext('2d'))).createRadialGradient(0, 0, 0, 0, 0, 1); glow.addColorStop(0, 'rgba(244,222,138,0.75)'); glow.addColorStop(1, 'rgba(244,222,138,0)'); }
  var flies = dk ? Q.flies.map(function (q, j) { return {x: q[0], y: q[1], r: q[2], h: j * 2.4}; }) : [];
  // the neck's pose: sway w, and c 0..1 for the call, head up
  var CALL = ph ? [[8, 6], [0, 6], [-8, 0], [-4, -4], [0, 0]] : [[-6, 30], [-14, 54], [-18, 72], [-14, 54], [-6, 26]], tick = function (b, dt, gap) { if (b.a >= 0) { b.a += dt; if (b.a > 0.26) { b.a = -1; b.t = gap * (0.6 + rn() * 0.9); } } else { b.t -= dt; if (b.t <= 0) b.a = 0; } }, lidOf = function (b) { return b.a < 0 ? 0 : Math.sin(Math.min(1, b.a / 0.26) * Math.PI); };
  function bit(k, x, y, vx, vy, life, age) { return {k: k, x: x, y: y, vx: vx * fr, vy: vy * fr, r: rn() * 6.28, vr: (rn() - 0.5) * 5, s: (0.75 + rn() * 0.5) * (ph ? 0.72 : 1), life: life, age: -age, h: rn() * 6}; }
  return { minDpr: 2, maxDpr: 2,
    step: function (dt, t, f) {
      var T = t - T0, d = dt * f.s, k;
      clouds.forEach(function (c) { c.x -= c.v * d; if (c.x < x0 - c.w) c.x = Q.w + c.w; });
      herd.forEach(function (h) { h.x -= h.v * d * (1 - env(T, 2, 2.8, 5, 6)); if (h.x < x0 - 170 * h.s) h.x = hx1 + 130 * h.s; });
      birds.forEach(function (b, j) { b.x -= b.v * d; var e = j ? 0 : Math.max(0, (ph ? 330 : 1060) - b.x); b.up = j ? 0 : ph ? Math.min(118, 0.0045 * e * e) : -0.0011 * e * e; b.tilt = j ? 0 : ph ? (b.up < 118 ? -0.004 * e : 0) : Math.atan(0.0018 * e); if (b.x < x0 - 160 * b.s || b.up < -230) { b.x = Q.w + 150 * b.s; b.y = Q.ptero[j][1] + (rn() - 0.5) * 60 * fr; } b.f = Math.max(Math.pow(Math.max(0, Math.sin(t * 0.55 + b.h)), 3), b.up < 0 ? Math.min(1, -b.up / 60) : 0); b.lean = (b.lean || 0) + ((b.tilt || 0) - (b.lean || 0)) * Math.min(1, d * 2); });
      tick(blink, dt, 4.6); tick(blinkC, dt, 3.8);
      if (t > nextWob && T > 7) { nextWob = t + 4.5 + rn() * 5; eggs[rn() < 0.6 ? 2 : Math.floor(rn() * 4)].wob = 1; } eggs.forEach(function (e) { e.wob = Math.max(0, e.wob - dt / 1.5); });
      if (t > nextFall && T > 6.5) { nextFall = t + 5 + rn() * 6; var tip = Q.limb[Q.limb.length - 1]; falls.push({x: tip[0] - rn() * 150 * fr, y: tip[1] + 34 * fr, age: 0, h: rn() * 6, k: Math.floor(rn() * 3), y1: (ph ? 700 : 660) + rn() * 40}); }
      falls.forEach(function (q) { q.age += dt; if (q.y < q.y1) { q.y += 46 * fr * d * (1 + 0.4 * Math.sin(t * 2.4 + q.h)); q.x += Math.cos(t * 2.4 + q.h) * 30 * fr * d; } else q.land = (q.land || 0) + dt; }); falls = falls.filter(function (q) { return (q.land || 0) < 5; });
      bits.forEach(function (b) { b.age += dt; if (b.age < 0) return; b.vy += 150 * fr * dt; b.vy *= Math.pow(b.k === 3 ? 0.9 : 0.42, dt); b.vx *= Math.pow(0.5, dt); b.x += (b.vx + Math.sin(b.age * 3 + b.h) * 26 * fr) * dt; b.y += b.vy * dt; b.r += b.vr * dt; }); bits = bits.filter(function (b) { return b.age < b.life; });
      puffs.forEach(function (q) { q.age += dt; }); puffs = puffs.filter(function (q) { return q.age < 1.1; });
      flock.forEach(function (b) { b.age += dt; }); flock = flock.filter(function (b) { return b.age < 4.6; });
    },
    draw: function (ca, cb, t, f) {
      var tt = t * f.s, T = t - T0, call = env(T, 2.3, 3.1, 4.7, 5.8), c, k, th = 0, up1 = 0;
      // the two thumps: its front foot goes up, comes down, and everything on the ground hops
      [[0.1, 0.62], [0.8, 1.22]].forEach(function (q, j) { var u = (T - q[0]) / (q[1] - q[0]); if (u > 0 && u < 1) up1 = Math.sin(Math.pow(u, 0.7) * Math.PI) * (j ? 0.7 : 1); var w = T - q[1]; if (w > 0 && w < 0.5) th = Math.max(th, Math.sin(w / 0.5 * Math.PI) * (j ? 0.75 : 1)); });
      ca.save(); ca.translate(A.ox, A.oy); ca.scale(S, S); cb.save(); cb.translate(A.ox, A.oy); cb.scale(S, S);
      // ---- far: clouds, the big glider, the falls, light on the water, the herd
      clouds.forEach(function (q) { put(ca, q.m, q.x, q.y, q.s, q.s, 0); });
      var Fl = Q.fall, fw = (Fl[2] - Fl[1]) * 0.055 + 2; ca.fillStyle = C.fallSh; streaks.forEach(function (q) { var u = (q[1] + tt * 0.42) % 1, y = Fl[1] + 6 + (Fl[2] - Fl[1] - 14) * u, l = (Fl[2] - Fl[1]) * q[2]; ca.beginPath(); ca.moveTo(Fl[0] + q[0] * fw * 0.5, y); ca.lineTo(Fl[0] + q[0] * fw * 0.62 + 0.9 * fr, Math.min(Fl[2] - 5, y + l * 0.6)); ca.lineTo(Fl[0] + q[0] * fw * 0.66, Math.min(Fl[2] - 3, y + l)); ca.lineTo(Fl[0] + q[0] * fw * 0.6 - 1.1 * fr, Math.min(Fl[2] - 5, y + l * 0.5)); ca.fill(); });
      ca.fillStyle = C.sun; glint.forEach(function (g) { var l = g[2] * fr * (0.4 + 0.6 * Math.pow(Math.max(0, Math.sin(tt * 0.9 + g[3])), 0.7)), x = g[0] + Math.sin(tt * 0.4 + g[3]) * 5; ca.beginPath(); ca.moveTo(x - l, g[1]); ca.lineTo(x - l * 0.2, g[1] - 1.6 * fr); ca.lineTo(x + l, g[1] - 0.4); ca.lineTo(x + l * 0.4, g[1] + 1.7 * fr); ca.fill(); });
      for (k = herd.length - 1; k >= 0; k--) { var h = herd[k], hl = env(T, 2.7 + h.d, 3.4 + h.d, 4.9 + h.d * 0.4, 6), dr = h.k === 1 ? Math.pow(Math.max(0, Math.sin(tt * 0.23 + 1)), 4) * 0.55 : 0; ca.save(); ca.translate(h.x, h.y + Math.sin(tt * 1.3 + h.h) * 0.8); ca.scale(h.s, h.s);
        draw(ca, [[dinovalley_wake(190 * (h.k === 2 ? 0.55 : 1), tt * 1.6 + h.h), h.c[1]]]); draw(ca, dinovalley_wader(h.k, h.c[0], h.c[1], Math.sin(tt * 0.6 + h.h) * 0.8, Math.max(dr, hl), h.h * 0 + tt * 1.1 + h.h + 0.01)); ca.restore(); }
      birds.forEach(function (b) { ca.save(); ca.translate(b.x, b.y + (b.up || 0) + Math.sin(tt * 0.5 + b.h) * 7 * fr); ca.rotate(-0.06 + (b.lean || 0) + Math.sin(tt * 0.5 + b.h + 1.6) * 0.05); ca.scale(b.s, b.s); draw(ca, dinovalley_ptero(C, 0.1 + b.f * Math.sin(tt * 5.2 + b.h) * 0.75, b.k)); ca.restore(); });
      flock.forEach(function (b) { if (b.age < 0) return; var u = b.age / 4.6, x = Q.w + 170 - (Q.w - x0 + 340) * u, y = Q.hz * (b.y + b.r * E(u * 1.35)); ca.save(); ca.translate(x, y); ca.rotate(-0.05 - 0.14 * Math.sin(Math.PI * Math.min(1, u * 1.35))); ca.scale(b.s, b.s); draw(ca, dinovalley_ptero(C, 0.15 + Math.sin(t * 6.4 + b.h) * 0.7 * (0.4 + 0.6 * Math.max(0, Math.sin(b.age * 2 + b.h))), b.k)); ca.restore(); });
      // ---- the triceratops family
      Q.trikes.forEach(function (q, j) { var y = q[3], sl = dk && y, a = q[4] + (sl ? 0 : (0.11 * Math.sin(tt * 0.7 + j * 2) + 0.05 * Math.sin(tt * 1.9 + j))) - call * 0.5; ca.save(); ca.translate(q[0], q[1] - th * (y ? 12 : 5) * fr); ca.scale(q[2] * q[5], q[2]);
        draw(ca, dinovalley_trike(C, {young: y, nod: a, tail: Math.sin(tt * (y ? 2.1 : 1.2) + j * 1.4), lid: sl ? 1 - env(T, 0.6, 0.8, 5.4, 6.2) : (Math.sin(tt * 0.8 + j * 2.6) > 0.985 ? 1 : 0)})); ca.restore(); });

      // ---- the ginkgo; the branch shivers when a leaf is pulled off it
      var cyc = (tt % 15) / 15, reach = env(cyc, 0.7, 0.78, 0.8, 0.9), tug = env(cyc, 0.77, 0.79, 0.8, 0.88) * Math.sin(tt * 17), busy = env(T, 0, 0.2, 6.3, 6.5);
      leaves.forEach(function (l) { put(cb, l.m, l.x, l.y, 1, 1, l.a + Math.sin(tt * 1.1 + l.h * 0.6 + l.x * 0.01) * 0.07 + tug * 0.13 * l.tip * (1 - busy) + th * Math.sin(l.h * 5) * 0.4); });
      falls.forEach(function (q) { cb.globalAlpha = q.land ? 1 - E(q.land - 4) : Math.min(1, q.age * 4); put(cb, fan[q.k], q.x, q.y, (q.land ? 0.9 : 0.75 + 0.25 * Math.sin(t * 2.4 + q.h)) * fr, q.land ? fr * 0.45 : fr * 0.9, q.land ? 1.2 : Math.cos(t * 2.4 + q.h) * 0.8); cb.globalAlpha = 1; });
      // ---- the long-neck: neck, front leg, head. It chews, swallows, and every quarter of a minute reaches for the next leaf
      var sw = Math.sin(tt * 0.5) * 5 * fr, sv = Math.sin(tt * 0.36 + 1) * 4 * fr, wt = [1, 0.82, 0.56, 0.28, 0.08], N = P.neck.map(function (p, j) { if (j > 4) return p; var w = wt[j]; return [p[0] + sw * w - reach * (1 - busy) * 13 * fr * w + CALL[j][0] * call, p[1] + sv * w + CALL[j][1] * call - up1 * 5 * w * fr + th * 4 * w * fr, p[2]]; });
      var chew = (1 - busy) * (1 - reach) * (0.5 + 0.5 * Math.sin(tt * 0.42 + 0.5) > 0.2 ? 1 : 0) * Math.max(0, Math.sin(tt * 5.4)) * 0.16, jaw = chew + reach * (1 - busy) * 0.3 * (cyc < 0.79 ? 1 : 0) + call * (0.75 + 0.1 * Math.sin(tt * 9));
      var X = dinovalley_tube(N.concat(P.back), 10), spr = 1 - env(T, 0.3, 0.5, 5.9, 6.5); if (cyc > 0.76 && cyc < 0.82) spr = Math.min(spr, 1 - env(cyc, 0.76, 0.77, 0.79, 0.82));
      cb.save(); cb.translate(hero[0], hero[1]); draw(cb, dinovalley_mk(X, C, 0, 6));
      put(cb, legM, 0, -up1 * 30 * fr, 1, 1, up1 * 0.03);
      draw(cb, dinovalley_heroHead(C, P, X, sw * 0.006 / fr + chew * 0.12 + call * (ph ? 0.44 : 0.72) + tug * 0.02 * (1 - busy), Math.max(dk ? 0.3 * (1 - call) : 0.1 * (1 - call), lidOf(blink), call * 0.35), jaw, spr, Math.sin(tt * 0.31) * 0.6)); cb.restore();
      // ---- the nest
      var er = Q.eggS; eggs.forEach(function (e) { var up = E((T - e.at) / 0.16) - E((T - 5.55) / 0.55), out = T > e.at && T < 6.1, ju = out ? Math.max(0, up) * (T < e.at + 0.6 ? dinovalley_pop((T - e.at) / 0.6) : 1) : 0, wb = Math.sin((1 - e.wob) * 24) * 0.13 * e.wob + (T > 0.6 && T < e.at ? Math.sin(tt * 34 + e.k) * 0.05 : 0);
        cb.save(); cb.translate(e.x, e.y - th * 11 * er * (0.6 + 0.4 * hash(e.k + 5))); cb.rotate(e.a * (1 - ju * 0.5) + wb); cb.scale(er, er);
        if (!out) { dinovalley_show(cb, e.m); if (e.crack) { var full = dinovalley_egg(C, e.k, {crack: 1}); draw(cb, full.slice(4)); } else if (T > e.at - 0.5 && T < e.at || T >= 6.1 && T < 6.5) { cb.strokeStyle = C.inkD; cb.lineWidth = 1.6; cb.globalAlpha = T < e.at ? 1 : 1 - (T - 6.1) / 0.4; cb.beginPath(); Z.forEach(function (p, j) { if (j && j < 7) { if (j > 1) cb.lineTo(p[0], p[1]); else cb.moveTo(p[0], p[1]); } }); cb.stroke(); cb.globalAlpha = 1; } }
        else { var sing = env(T, 3.3 + e.k * 0.14, 3.6 + e.k * 0.14, 4.5, 5.1), Ht = dinovalley_hatch(C, e.k, ju, {sway: Math.sin(tt * 3.4 + e.k * 1.9) * 0.8 * Math.min(1, ju), jaw: sing * 0.9, lid: sing > 0.5 ? 1 : (Math.sin(tt * 1.7 + e.k * 3) > 0.96 ? 1 : 0)}), m = Math.max(0, Math.min(1, ju)), cp = Ht.cap;
          if (m > 0.04) { cb.save(); cb.beginPath(); cb.rect(-90, -190, 180, 160); cb.clip(); draw(cb, Ht.S); cb.restore(); }
          cb.save(); cb.clip(zig); dinovalley_show(cb, e.m); cb.restore();
          cb.save(); cb.translate(cp[0] * m, (cp[1] + 6) * m); cb.rotate(cp[2] * m - 0.1 * m); cb.scale(1 - 0.24 * m, 1 - 0.24 * m); cb.translate(0, 40 * m); cb.clip(zag); dinovalley_show(cb, e.m); cb.restore(); }
        cb.restore(); });
      put(cb, nestF, Q.nest[0], Q.nest[1], 1, 1, 0);
      // ---- the calf: awake it watches the eggs; at night it sleeps, and lifts its head for the noise
      var cf = Q.calf, wake = env(T, 0.7, 1.1, 5.2, 6.3), hop = env(T, 2.5, 2.7, 2.7, 3.0) + env(T, 3.2, 3.4, 3.4, 3.7) + env(T, 3.9, 4.1, 4.1, 4.4), cur = eggs[2].wob > 0 ? Math.sin(Math.min(1, (1 - eggs[2].wob) * 1.2) * Math.PI) : 0; cb.save(); cb.translate(cf[0], cf[1] - th * 7 * fr - (dk ? 0 : hop * 20 * fr)); cb.scale(cf[2], cf[2]);
      draw(cb, dk ? dinovalley_asleep(C, (0.5 - 0.5 * Math.cos(tt * 1.2)) * 1.6, wake, 1 - wake) : dinovalley_calf(C, {sway: Math.sin(tt * 0.9) * 2.4, tail: Math.sin(tt * 2.3) * (1 + busy), nod: 0.06 + 0.06 * Math.sin(tt * 0.7) + cur * 0.4 - wake * 0.12, look: -0.6 + 0.5 * Math.sin(tt * 0.4), lid: lidOf(blinkC), jaw: hop * 0.6 + call * 0.3, up: wake * 0.12})); cb.restore();
      // ---- plants in front, nodding
      tails.concat(ferns).forEach(function (q, j) { cb.save(); cb.translate(q.x, q.y); cb.transform(1, 0, -(Math.sin(tt * 0.9 + j * 1.3) * 0.022 + th * 0.02 * (j % 2 ? 1 : -1)), 1, 0, 0); if (!q.h) cb.translate(-q.x, -q.y); dinovalley_show(cb, q.m); cb.restore(); });
      // ---- the dragonfly hovers, then darts to a new place
      if (!dk) { var n = Math.floor(tt / 3.4), u = E(((tt / 3.4) % 1 - 0.72) / 0.28), pt = function (m) { return m ? [Q.fly[0] - hash(m * 3 + 1) * 44 * fr, Q.fly[1] - hash(m * 3 + 2) * 54 * fr] : Q.fly; }, a0 = pt(n), a1 = pt(n + 1), fx = a0[0] + (a1[0] - a0[0]) * u + Math.sin(tt * 2.2) * 3, fy = a0[1] + (a1[1] - a0[1]) * u + Math.sin(tt * 3.1) * 3, fs = 0.8 * fr + 0.1; put(cb, Math.sin(t * 60) > 0 ? flyA : flyB, fx, fy, fs, fs, 0.12 + (a1[1] - a0[1]) * u * (1 - u) * 0.004); }
      // ---- the finish: dust from its foot, pieces of shell, petals and ginkgo leaves
      puffs.forEach(function (q) { if (q.age < 0) return; var u = q.age / 1.1; cb.globalAlpha = 1 - E((u - 0.5) / 0.5); put(cb, dust, q.x + q.d * E(u) * 46 * fr, q.y - u * 8 * fr, q.d * (0.5 + E(u) * 0.8) * q.s, (0.5 + 0.7 * E(u)) * q.s, 0); cb.globalAlpha = 1; });
      bits.forEach(function (b) { if (b.age < 0) return; cb.globalAlpha = Math.min(1, b.age * 8) * (1 - E((b.age / b.life - 0.75) / 0.25)); var fl = 0.35 + 0.65 * Math.abs(Math.cos(b.age * 2.6 + b.h)); put(cb, b.k === 3 ? shellB : b.k === 4 ? petal : fan[b.k], b.x, b.y, b.s * (b.k === 3 ? 1 : fl), b.s, b.r); }); cb.globalAlpha = 1;
      // ---- fireflies, the night's only glow
      flies.forEach(function (q) { var a = Math.pow(0.5 + 0.5 * Math.sin(tt * 1.3 + q.h * 2), 1.4) * 0.85 + 0.15, x = q.x + Math.sin(tt * 0.34 + q.h) * 26 * fr + Math.sin(tt * 0.9 + q.h * 3) * 6 * fr, y = q.y + Math.cos(tt * 0.28 + q.h * 1.7) * 18 * fr - call * 40 * fr * hash(q.h); cb.save(); cb.translate(x, y); cb.globalAlpha = a; cb.save(); cb.scale(q.r * 5, q.r * 5); cb.fillStyle = glow; cb.beginPath(); cb.arc(0, 0, 1, 0, 7); cb.fill(); cb.restore(); cb.fillStyle = '#FBF0B8'; cb.beginPath(); cb.arc(0, 0, q.r, 0, 7); cb.fill(); cb.restore(); });
      ca.restore(); cb.restore();
    },
    finish: function (t) { T0 = t; bits = []; puffs = []; flock = []; falls = []; eggs.forEach(function (e) { e.wob = 0; });
      var fx = hero[0] + P.legs[0][0], n = Q.nest, k; [0.62, 1.22].forEach(function (q, j) { [-1, 1].forEach(function (d) { puffs.push({x: fx + d * 34 * fr, y: hero[1], d: d, s: (j ? 0.9 : 1.2) * fr, age: -q}); }); });
      eggs.forEach(function (e) { for (k = 0; k < 5; k++) bits.push(bit(3, e.x + (rn() - 0.5) * 30 * fr, e.y - 40 * Q.eggS, (rn() - 0.5) * 210, -150 - rn() * 170, 1.5, e.at)); });
      for (k = 0; k < (ph ? 34 : 56); k++) { var s = k / (ph ? 34 : 56); bits.push(bit(k % 3 ? Math.floor(rn() * 3) : 4, x0 + (Q.w - x0) * (0.06 + 0.88 * rn()), Q.h + 20, (rn() - 0.5) * 220, -760 - rn() * 560, 3.4 + rn() * 0.7, 2.35 + s * 0.75)); }
      A.leaves.forEach(function (l, j) { if (j % 2) bits.push(bit(j % 3, l[0], l[1] + 20 * fr, (rn() - 0.3) * 90, -30 - rn() * 60, 3, 0.6 + rn() * 0.7)); });
      [[0, 0.95, 0.12, 0.62], [0.35, 0.66, 0.24, 0.6], [0.6, 0.8, 0.04, 0.58], [0.95, 0.5, 0.19, 0.64], [1.25, 0.62, 0.08, 0.6]].forEach(function (q, j) { flock.push({age: -2.35 - q[0] * 0.8, s: q[1] * (ph ? 0.55 : 1), y: q[2], r: q[3], h: j * 1.3, k: j % 2}); }); }
  };
};
UIC.dinovalley = {L: ['#27686A', '#1C4A4E', 'rgba(255,250,238,0.88)', '#1F3336', '#576560', '#A9452F', '#A9452F', '#BB5430', '#FFFFFF'], D: ['#12393B', '#08201F', 'rgba(10,34,36,0.84)', '#F0EBD2', '#AFBFA9', '#E3A64A', '#E3A64A', '#D9B565', '#10272A']};
