// -- batch vetmed engines
// ---------- the same animals from the side, for when they're off the table (all facing left, like at rest)
// the big dog at a run: head and all where the sitting dog has it, feet at y = -14
function vetmed_run(C) { var b = vetmed_b, coat = vetmed_coat, H = vetmed_dog(C).filter(function (p) { return ['head', 'tongue', 'eyes', 'look', 'lids', 'ear'].indexOf(p.n) >= 0; }).map(function (p) { return {n: p.n, at: p.n === 'head' ? [10, -290] : p.at, o: p.n === 'head' ? null : p.o, k: p.k}; });
  var fore = function (n, x, near) { return {n: n, at: [x, -200], k: [
      [b([[x - 34, -214], [x - 32, -170], [x - 20, -150, 1], [x - 24, -128], [x - 18, -96, 1], [x + 24, -98, 1], [x + 34, -124], [x + 28, -142, 1], [x + 42, -168], [x + 40, -214]]), near ? C.blk : C.blk2],
      near ? [b([[x - 22, -112, 1], [x + 28, -116, 1], [x + 25, -74], [x + 27, -40, 1], [x - 21, -38, 1], [x - 18, -78]]), C.wrap] : [b([[x - 22, -104, 1], [x + 27, -106, 1], [x + 24, -72, 1], [x + 4, -80], [x - 18, -70, 1]]), C.rust],
      near ? [b([[x + 10, -115, 1], [x + 28, -116, 1], [x + 25, -74], [x + 27, -40, 1], [x + 12, -39, 1], [x + 12, -76]]) + b([[x - 20, -92, 1], [x + 4, -88], [x + 26, -92, 1], [x + 4, -83], [x - 20, -87, 1]]) + b([[x - 19, -64, 1], [x + 4, -60], [x + 25, -66, 1], [x + 4, -55], [x - 19, -59, 1]]), C.wrapDk] : null,
      [b([[x - 19, near ? -42 : -78, 1], [x + 25, near ? -44 : -80, 1], [x + 22, -34], [x + 26, -14, 1], [x - 34, -14, 1], [x - 40, -24], [x - 32, -36], [x - 18, -42]]), C.wht],
      [b([[x - 31, -27], [x - 27, -20], [x - 29, -14, 1], [x - 33, -20]]) + b([[x - 20, -29], [x - 16, -21], [x - 18, -14, 1], [x - 22, -21]]) + b([[x - 9, -29], [x - 5, -21], [x - 7, -14, 1], [x - 11, -21]]), C.whtSh],
      near ? [b([[x, -62, 1], [x - 9, -72], [x - 7, -82], [x, -78, 1], [x + 8, -83], [x + 10, -73]]), C.heart] : null].filter(Boolean)}; };
  var hind = function (n, x, near) { return {n: n, at: [x, -210], k: [
      [b([[x - 52, -226], [x - 58, -186], [x - 44, -160, 1], [x - 42, -140], [x - 22, -118], [x + 4, -104, 1], [x + 8, -84, 1], [x + 36, -90, 1], [x + 40, -120], [x + 56, -136, 1], [x + 52, -164], [x + 62, -186, 1], [x + 50, -226]]), near ? C.blk : C.blk2],
      near ? [b([[x - 20, -204], [x + 14, -206], [x + 34, -178], [x + 32, -140], [x + 20, -124, 1], [x + 16, -160], [x, -184, 1]]), C.blk2] : null,
      [b([[x + 6, -100, 1], [x + 38, -106, 1], [x + 34, -76], [x + 32, -58, 1], [x + 18, -68], [x + 4, -56, 1]]), C.rust], [b([[x + 5, -64, 1], [x + 19, -72], [x + 33, -64, 1], [x + 28, -40], [x + 30, -14, 1], [x - 32, -14, 1], [x - 36, -26], [x - 22, -38], [x - 2, -44]]), C.wht],
      [b([[x - 27, -28], [x - 23, -20], [x - 25, -14, 1], [x - 29, -20]]) + b([[x - 16, -31], [x - 12, -21], [x - 14, -14, 1], [x - 18, -21]]) + b([[x - 5, -32], [x - 1, -22], [x - 3, -14, 1], [x - 7, -22]]), C.whtSh]].filter(Boolean)}; };
  return [
    {n: 'tail', at: [292, -262], k: [[b('276 -282,318 -290,356 -318,384 -362,392 -402*,404 -378,414 -390*,416 -356,430 -358*,416 -322,424 -314*,392 -278,394 -266*,350 -244,342 -232*,300 -232,276 -240'), C.blk],
      [b('392 -402*,404 -378,414 -390*,416 -356,430 -358*,416 -322,412 -312*,400 -328,390 -322*,390 -342,378 -350*,386 -372'), C.wht], [coat('300 -262,346 -270,384 -306', 8, 32, 5, 0.1, 9), C.blk2]]},
    fore('leg1', 44, 0), hind('leg2', 232, 0),
    {n: 'body', at: [130, -200], k: [
      [b('40 -330,-30 -322,-70 -292*,-60 -272,-76 -246*,-60 -230,-66 -202*,-46 -186,-46 -164*,-20 -162,2 -146*,34 -154,60 -138*,86 -152,116 -142*,140 -156,176 -152*,206 -172,250 -168,296 -190,312 -226,304 -262,280 -286,238 -296*,214 -288,176 -294*,148 -286,112 -300*,92 -308,70 -330'), C.blk],
      [b('40 -300,-30 -322,-70 -292*,-60 -272,-76 -246*,-60 -230,-66 -202*,-46 -186,-46 -164*,-20 -162,2 -146*,10 -166,-4 -182*,12 -196,2 -216*,16 -232,6 -254*,22 -276'), C.wht], [b('-6 -254,8 -240,6 -254*,22 -276,40 -300*,20 -296,-20 -290,-54 -276*,-30 -274') + b('-46 -240,-36 -216*,-34 -198,-28 -210,-36 -230') + b('-14 -224,-8 -200*,-8 -182,0 -196,-6 -214'), C.whtSh],
      [b('96 -290,136 -278,176 -282*,206 -278,250 -282*,282 -262,262 -250*,228 -262,190 -258*,150 -262,112 -260*'), C.blk2], [coat('110 -272,170 -272,236 -272', 8, 30, 5, 0.25, 61) + coat('90 -200,140 -186,196 -190', 6, 26, 4, 0.3, 15), C.blkHi]]},
    fore('leg3', 14, 1), hind('leg4', 262, 1)].concat(H); }
// the cat, out of its box: feet at y = 26
function vetmed_stroll(C) { var b = vetmed_b, H = vetmed_cat(C).filter(function (p) { return ['head', 'eyes', 'pupL', 'pupR', 'lids'].indexOf(p.n) >= 0; }).map(function (p) { return p.n === 'head' ? {n: 'head', at: [-6, -46], k: p.k} : p; });
  var leg = function (n, x, near, hind) { return {n: n, at: [x, -20], k: [[b(hind ? [[x - 16, -34], [x - 18, -14], [x - 6, 0, 1], [x - 4, 16, 1], [x + 9, 16, 1], [x + 10, 2, 1], [x + 17, -12], [x + 16, -34]] : [[x - 10, -30], [x - 9, 16, 1], [x + 7, 16, 1], [x + 11, -30]]), near ? C.tab : C.tabDk], [b(hind ? [[x - 6, 12, 1], [x + 10, 10, 1], [x + 10, 26, 1], [x - 14, 26, 1], [x - 16, 20], [x - 8, 16]] : [[x - 10, 9, 1], [x + 8, 11, 1], [x + 9, 26, 1], [x - 15, 26, 1], [x - 17, 20], [x - 11, 15]]), C.wht], [vetmed_h1(x - 11, 20, 1.5, 6, 1.6, 0) + vetmed_h1(x - 5.6, 19.4, 1.5, 6.6, 1.6, 0) + vetmed_h1(x, 20, 1.5, 6, 1.6, 0), C.whtDk]]}; };
  return [{n: 'tail', at: [118, -48], k: [[b('110 -58,128 -60,140 -78,142 -104,132 -122,120 -122,114 -132,124 -140,142 -138,156 -120,158 -92,150 -64,134 -42,114 -36'), C.tab], [b('141 -108*,158 -106*,158 -94*,142 -96*') + b('139 -80*,155 -76*,151 -64*,133 -70*') + b('124 -140*,142 -138,152 -128*,140 -120*,132 -122,120 -122,114 -132'), C.tabDk]]},
    leg('leg1', 26, 0, 0), leg('leg2', 104, 0, 1),
    {n: 'body', at: [50, -30], k: [[b('-22 -56,10 -66,46 -62,84 -68,114 -60,128 -38,122 -14,98 -6,60 -4,26 0,-4 -4,-22 -20'), C.tab], [b('-22 -20,-4 -20,30 -14,66 -18,100 -20,126 -30*,122 -14,98 -6,60 -4,26 0,-4 -4'), C.tabDk], [b('26 -65*,32 -44*,38 -63*') + b('46 -62*,54 -38*,60 -65*') + b('68 -66*,78 -40*,82 -68*') + b('90 -67*,102 -44*,104 -64*'), C.tabDk], [b('-24 -46,-10 -40,-4 -24,-10 -10*,-20 -16,-26 -32'), C.wht]]},
    leg('leg3', 4, 1, 0), leg('leg4', 118, 1, 1)].concat(H); }
// the hen, awake: two legs under her and a wing that opens
function vetmed_strut(C) { var b = vetmed_b, R = vetmed_hen(C), leg = function (n, x) { return {n: n, at: [x, -8], k: [[b([[x - 6, -14, 1], [x + 8, -14, 1], [x + 3, -2, 1], [x - 3, -2, 1]]), C.henSh], [b([[x - 2, -4, 1], [x + 2, -4, 1], [x + 2, 20, 1], [x - 2, 20, 1]]) + b([[x - 1, 17, 1], [x + 1, 22, 1], [x - 15, 26, 1], [x - 15, 23.6, 1]]) + b([[x - 1, 19, 1], [x + 2, 22, 1], [x - 4, 27, 1], [x - 7, 26, 1]]) + b([[x, 18, 1], [x + 9, 24, 1], [x + 7, 26, 1], [x - 1, 22, 1]]), C.beak]]}; };
  return [leg('leg1', 10), R[0], R[1], leg('leg2', -6), R[2], R[3], R[4], {n: 'wing', at: [2, -48], k: [[b('-6 -52,10 -60,34 -58,58 -66*,54 -54,66 -52*,54 -42,58 -34*,38 -34,20 -30,0 -36'), C.hen], [b('58 -66*,54 -54,66 -52*,54 -42,58 -34*,38 -34,36 -42*,46 -46,38 -52*'), C.henDk], [b('0 -36,20 -30,38 -34,36 -42*,16 -42'), C.henSh]]}]; }
// a first prize rosette, 0, 0 = its middle, about 46 across
function vetmed_rosette(col, dk, c, C) { var p = '', q = '', i, a, r, P = [], b = vetmed_b; for (i = 0; i < 26; i++) { a = i / 26 * Math.PI * 2; r = i % 2 ? 19.6 : 23 + hash(i) * 1.4; P.push([Math.cos(a) * r, Math.sin(a) * r, 1]); } p = b(P); for (i = 0; i < 13; i++) q += vetmed_h1(Math.cos((i + 0.5) / 13 * 6.283) * 11, Math.sin((i + 0.5) / 13 * 6.283) * 11, (i + 0.5) / 13 * 6.283, 10, 2, 0);
  return [[b('-12 10*,2 14*,-4 50*,-11 43*,-20 47*'), dk], [b('-1 14*,13 9*,21 45*,12 42*,7 50*'), col], [p, col], [q, dk], [vetmed_e(0, 0, 12.6, 12.6), c.paper], [vetmed_e(0, 3, 4.6, 3.8) + vetmed_e(-5.8, -2, 1.9, 2.4) + vetmed_e(-2.2, -5.4, 2, 2.5) + vetmed_e(2.4, -5.4, 2, 2.5) + vetmed_e(5.9, -1.9, 1.9, 2.4), dk]]; }

// ---------- drawing a rig on canvas
function vetmed_mk(list) { return list.filter(function (f) { return f[0]; }).map(function (f) { return [new Path2D(f[0]), f[1]]; }); }
function vetmed_mkR(R) { return R.map(function (p) { return {n: p.n, o: p.o, at: p.at, k: vetmed_mk(p.k)}; }); }
function vetmed_fill(c, K) { for (var i = 0; i < K.length; i++) { c.fillStyle = K[i][1]; c.fill(K[i][0]); } }
// pose = {part: [turn in degrees, dx, dy, sx, sy, shown]}, the same as in the still picture
function vetmed_put(c, R, x, y, sx, sy, rot, pose, a) { var M = {}, i, p, q, m; c.save(); if (a != null) c.globalAlpha = a; c.translate(x, y); if (rot) c.rotate(rot); c.scale(sx, sy); var B = c.getTransform();
  for (i = 0; i < R.length; i++) { p = R[i]; q = pose[p.n]; m = p.o ? M[p.o] || B : B; if (q) { c.setTransform(m); c.translate(p.at[0] + (q[1] || 0), p.at[1] + (q[2] || 0)); if (q[0]) c.rotate(q[0] * Math.PI / 180); if (q[3] != null) c.scale(q[3], q[4] == null ? 1 : q[4]); c.translate(-p.at[0], -p.at[1]); m = c.getTransform(); }
    M[p.n] = m; if (q && q[5] === 0) continue; c.setTransform(m); vetmed_fill(c, p.k); }
  c.restore(); }
function vetmed_ease(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
function vetmed_env(T, a, b, c, d) { if (T <= a || T >= d) return 0; if (T < b) return vetmed_ease((T - a) / (b - a)); if (T <= c) return 1; return 1 - vetmed_ease((T - c) / (d - c)); }
function vetmed_in(T, a, b) { return Math.max(0, Math.min(1, (T - a) / (b - a))); }
// a small thing that happens now and then: 0..1..0 for `len` seconds every `every`, starting at `off`
function vetmed_now(t, every, off, len) { var u = ((t - off) % every + every) % every; return u < len ? Math.sin(u / len * Math.PI) : 0; }
// a spring that swings out: 1 at u = 0, settling to 0
function vetmed_boing(u, w, d) { return u < 0 ? 0 : Math.exp(-u * d) * Math.cos(u * w); }

ENGINES.vetmed = function (A, v, dk) {
  var W = v.bw, H = v.bh, G = A.G || vetmed_geo(W, H), ph = G.ph, u = G.u, c = vetmed_R[dk ? 'D' : 'L'], T0 = -99, i, D = G.door, dw = D[2] - D[0], dh = D[3] - D[1];
  var lamp = vetmed_ink(dk, '#33290F', 0.24), room = vetmed_ink(dk, '#22301F', 0.36), dogC = vetmed_ink(dk, '#2E2413', 0.14), catC = vetmed_ink(dk, '#22301F', 0.3, ' catEye ');
  var R0 = vetmed_cast(dk), R = {}, REST = {}; for (i in R0) { R[i] = vetmed_mkR(R0[i]); REST[i] = vetmed_rest(i, dk); }
  R.run = vetmed_mkR(vetmed_run(dogC)); R.stroll = vetmed_mkR(vetmed_stroll(catC)); R.strut = vetmed_mkR(vetmed_strut(room));
  var CONE = R.dog.filter(function (p) { return p.n === 'cone' || p.n === 'rim'; }), BOX = {cat: 0, head: 0, eyes: 0, pupL: 0, pupR: 0, lids: 0, paw: 0};
  var JAR = vetmed_mk(vetmed_jar(c, lamp)), LID = vetmed_mk(vetmed_lid(c)), BIS = [new Path2D(vetmed_bone(0, 0, 24, 0)), new Path2D(vetmed_bone(0, 0, 24, 0.02))], PAW = new Path2D(vetmed_paw(0, 0, 11, Math.PI));
  var L0 = vetmed_C.L, ROS = [[L0.red, '#8E2F1E'], [L0.blue, L0.blueDk], [L0.wrap, L0.wrapDk], ['#6E9851', '#47693A'], ['#C8704A', '#8E3F24'], ['#F1E6C8', '#47693A']].map(function (q) { return vetmed_mk(vetmed_rosette(dk ? mix(q[0], '#2E2413', 0.18) : q[0], dk ? mix(q[1], '#2E2413', 0.18) : q[1], {paper: dk ? '#E4D9B8' : '#FBF4E2'}, L0)); });
  var SH = [vetmed_mk(vetmed_sheep(0, 0, 1, 0, c)), vetmed_mk(vetmed_sheep(0, 0, 1, 1, c))], shAt = [[D[0] + dw * 0.79, D[1] + dh * 0.71, u * 0.8], [D[0] + dw * 0.66, D[1] + dh * 0.745, u * 0.95]];
  var LEAF = new Path2D(vetmed_b('-7 1*,-3 -4,3 -4,8 0*,3 3,-3 3')), MOTH = [new Path2D(vetmed_b('0 0*,-9 -7,-10 0,-4 4')), new Path2D(vetmed_b('0 0*,9 -7,10 0,4 4'))];
  var leaves = [], nextLeaf = 1.2, bis = [], prints = [], jarHit = -9, burst = 0, lastStep = 0;
  // where everyone ends up for the photograph (x, foot line, size), left to right: hen, rabbit, tortoise, dog, cat
  var F = ph ? {hen: [0.545, 0.99, 0.74], rabbit: [0.2, 0.955 - 99 * u / H, 0.8], dog: [0.42, 0.935, 0.56], cat: [0.735, 0.94, 0.8]} : {hen: [0.085, 0.965, 1], rabbit: [0.215, 0.965, 1.06], dog: [0.505, 0.955, 0.84], cat: [0.86, 0.97, 1.16]}, k; for (k in F) { F[k][0] *= W; F[k][1] *= H; F[k][2] *= u; }
  var Q = G.rabbit, dogS = G.dog[2], dy0 = G.dog[1] - 6 * u;
  // from a to b along an arc h high; s0..s1 in size
  function arc(p, a, b, h) { return [lerp(a[0], b[0], p), lerp(a[1], b[1], p) - Math.sin(p * Math.PI) * h, lerp(a[2], b[2], Math.min(1, p * 1.2))]; }
  function ros(cb, n, x, y, s, T, a) { var o = vetmed_in(T, a, a + 0.32), z = 1 - vetmed_ease(vetmed_in(T, 5.75, 6.15)); if (o <= 0 || z <= 0) return; s *= (1 + 0.35 * Math.sin(o * Math.PI)) * Math.min(1, o * 1.6) * z; cb.save(); cb.translate(x, y); cb.rotate(0.1 * Math.sin(T * 5 + n)); cb.scale(s, s); vetmed_fill(cb, ROS[n]); cb.restore(); }
  // the shared jump at 3.15 s
  function jump(T, lag) { var q = vetmed_in(T, 3.05 + lag, 3.85 + lag); return q > 0 && q < 1 ? Math.sin(q * Math.PI) : 0; }
  function shadow(cb, x, y, w, up) { cb.fillStyle = dk ? 'rgba(12,8,4,' + (0.42 - up * 0.2) + ')' : 'rgba(84,40,20,' + (0.34 - up * 0.16) + ')'; cb.beginPath(); cb.ellipse(x, y, w * (1 - up * 0.25), 6.5 * u * (1 - up * 0.3), 0, 0, 7); cb.fill(); }
  function toss(n, x, y, pow) { for (var j = 0; j < n; j++) { var a = -1.75 + (Math.random() - 0.5) * 1.5; bis.push({x: x + (Math.random() - 0.5) * 20 * u, y: y, vx: Math.cos(a) * pow * (0.5 + Math.random() * 0.8), vy: Math.sin(a) * pow * (0.6 + Math.random() * 0.7), r: Math.random() * 6, w: (Math.random() - 0.5) * 14, s: (0.8 + Math.random() * 0.5) * u * (ph ? 0.85 : 1), k: j % 3, fl: H * (0.9 + Math.random() * 0.09), n: 0}); } }
  return {
    step: function (dt, t, f) {
      var T = t - T0, j, g = 1500 * u;
      if (t > nextLeaf) { nextLeaf = t + 5 + Math.random() * 6; leaves.push({x: D[0] + dw * (0.8 + Math.random() * 0.14), y: D[1] + dh * (0.5 + Math.random() * 0.1), p: Math.random() * 6, a: 0}); }
      leaves.forEach(function (q) { q.a += dt * f.s; q.y += (15 + 7 * Math.sin(q.a * 2.6 + q.p)) * u * dt * f.s; q.x += (-7 + 24 * Math.cos(q.a * 1.7 + q.p)) * u * dt * f.s; }); leaves = leaves.filter(function (q) { return q.y < D[1] + dh * 0.94; });
      if (T < 7) {
        if (burst < 1 && T > 0.62) { burst = 1; jarHit = t; toss(ph ? 5 : 8, G.jar[0], G.jar[1] - 80 * G.jar[2], 380 * u); }
        if (burst < 2 && T > 2.95) { burst = 2; jarHit = t; toss(ph ? 26 : 44, G.jar[0], G.jar[1] - 80 * G.jar[2], 760 * u); }
        bis.forEach(function (q) { q.vy += g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.r += q.w * dt; if (q.y > q.fl && q.vy > 0) { q.y = q.fl; q.n++; q.vy *= -0.32; q.vx *= 0.5; q.w *= 0.4; if (q.n > 3) { q.vy = 0; q.vx = 0; q.w = 0; } } });
        // muddy prints, wherever the dog has been
        j = where(T); if (j && j.up < 0.05 && T > 1.2 && Math.abs(j.x - lastStep) > 44 * F.dog[2] && prints.length < 40) { lastStep = j.x; prints.push({x: j.x + 60 * F.dog[2] + (Math.random() - 0.5) * 8 * u, y: j.y + (prints.length % 2 ? 9 : -4) * u, t: T, r: 0.9 + Math.random() * 0.25}); }
      } else if (bis.length || prints.length) { bis.length = 0; prints.length = 0; }
    },
    draw: function (ca, cb, t, f) {
      var s = f.s, tt = t * s, T = t - T0, on = T >= 0 && T < 6.8, j, q, P, x, y, k, pose, E = vetmed_env;
      // ---- outside the half door
      ca.save(); ca.beginPath(); ca.rect(D[0], D[1], dw, dh); ca.clip();
      for (j = 0; j < 2; j++) { q = shAt[j]; ca.save(); ca.translate(q[0], q[1]); ca.scale(q[2], q[2]); if (!j) ca.rotate(-0.16 * vetmed_now(tt, 11, 3, 4)); else ca.scale(1, 1 + 0.03 * Math.sin(tt * 1.3)); vetmed_fill(ca, SH[j]); ca.restore(); }
      leaves.forEach(function (q) { ca.save(); ca.globalAlpha = Math.min(1, q.a * 2); ca.translate(q.x, q.y); ca.rotate(Math.sin(q.a * 2 + q.p) * 0.9); ca.scale(u, u * (0.5 + 0.5 * Math.abs(Math.cos(q.a * 2.2)))); ca.fillStyle = dk ? '#3E5A34' : '#D99A2E'; ca.fill(LEAF); ca.restore(); });
      // the pony chews, blinks and minds everybody's business
      var joy = E(T, 0.7, 1.1, 5, 5.8), chew = vetmed_env((tt % 9), 0.6, 1, 6.4, 7), cy = tt * 5.2, bl = Math.max(vetmed_now(tt, 5.3, 2, 0.22), vetmed_now(tt, 5.3, 2.4, 0.2));
      pose = {}; for (k in REST.pony) pose[k] = REST.pony[k]; pose.neck = [Math.sin(tt * 0.55) * 1.2 - joy * (5 + 5 * Math.sin(T * 9)) - 7 * jump(T, 0.05), 0, Math.sin(tt * 1.1) * 1.4];
      pose.head = [Math.sin(tt * 0.55 + 1) * 1.6 + joy * 7 * Math.sin(T * 9 + 1), 0, 0]; pose.jaw = [joy * (6 + 5 * Math.sin(T * 18)), Math.cos(cy) * 3 * chew * (1 - joy), Math.max(0, Math.sin(cy)) * 3.4 * chew * (1 - joy)];
      pose.earN = [vetmed_now(tt, 7, 1, 0.5) * -14 + Math.sin(tt * 0.5) * 2, 0, 0]; pose.earF = [vetmed_now(tt, 7, 4.1, 0.6) * 16, 0, 0]; pose.lock = [Math.sin(tt * 0.8) * 1.6 + joy * 5 * Math.sin(T * 9 - 1), 0, 0];
      q = REST.pony.eye ? 0.62 : 1; pose.eye = [0, 0, REST.pony.eye ? 3 : 0, 1, q * (1 - 0.92 * bl)]; pose.lid = [0, 0, (REST.pony.lid ? 6 : 0) + bl * 7];
      vetmed_put(ca, R.pony, G.pony[0], D[3], G.pony[1], G.pony[1], 0, pose);
      if (on) ros(ca, 4, G.pony[0] - 50 * G.pony[1], D[3] - 66 * G.pony[1], G.pony[1] * 0.95, T, 2.1);
      ca.restore();
      // muddy prints on the tiles
      if (on && prints.length) { ca.fillStyle = dk ? 'rgba(18,11,6,0.6)' : 'rgba(92,58,34,0.62)'; prints.forEach(function (q) { ca.save(); ca.globalAlpha = Math.min(1, (T - q.t) * 5) * (1 - vetmed_ease((T - 5.1) / 1.1)); ca.translate(q.x, q.y); ca.scale(q.r * u * (ph ? 0.8 : 1.15), q.r * u * (ph ? 0.8 : 1.15)); ca.fill(PAW); ca.restore(); }); }
      // ---- the hen, asleep unless there's a party
      var hOut = on ? vetmed_in(T, 1, 1.75) : 0, hIn = on ? vetmed_in(T, 4.15, 4.95) : 0, peek = vetmed_env((tt % 17), 8, 8.2, 10, 10.3), base = [G.hen[0], D[3] - 5 * u, G.hen[1]], br = Math.sin(tt * 1.5);
      var hen = function () { var P, hb = [F.hen[0], F.hen[1] - 26 * F.hen[2], F.hen[2]]; P = hIn > 0 ? arc(vetmed_ease(hIn), hb, base, 90 * u) : arc(vetmed_ease(hOut), base, hb, 70 * u); var air = hIn > 0 || hOut < 1 ? 1 : 0, hj = air ? 0 : jump(T, 0.06), flap = air || hj ? Math.sin(T * 34) : Math.sin(tt * 2) * 0.1, hs = air || hj ? 0 : Math.sin(T * 11);
        if (!air) shadow(cb, P[0], F.hen[1], 34 * P[2], hj); vetmed_put(cb, R.strut, P[0], P[1] - hj * 105 * u - (air || hj ? 0 : Math.abs(hs) * 3 * u), P[2], P[2], air ? -0.12 : hj * -0.1, {shut: [0, 0, 0, 1, 1, 0], leg1: [air || hj ? 24 + flap * 8 : hs * 22, 0, 0], leg2: [air || hj ? 30 - flap * 8 : -hs * 22, 0, 0], head: [air ? -5 : hs * 5, air ? 0 : hs * -3, 0], wing: [air || hj ? -48 + flap * 44 : -4, 0, 0, 1, air || hj ? 1.25 : 0.94], tail: [flap * 4, 0, 0]});
        ros(cb, 0, P[0] - 18 * P[2], P[1] - hj * 105 * u - 24 * P[2], P[2] * 0.72, T, 2); }, hout = hOut > 0 && hIn < 1;
      if (hout) { if (!ph) hen(); } else { vetmed_put(cb, R.hen, base[0], base[1], base[2], base[2] * (1 + br * 0.012), 0, {head: [br * 0.8 - 5 * peek, 0, br * 0.6 - peek * 2], open: [0, 0, 0, 1, 1, peek > 0.4 ? 1 : 0], shut: [0, 0, 0, 1, 1, peek > 0.4 ? 0 : 1], tail: [br * 1.2, 0, 0]}); if (on) ros(cb, 0, base[0] - 18 * base[2], base[1] - 24 * base[2], base[2] * 0.72, T, 2); }
      // ---- the jar: its lid jumps off, twice
      var jt = t - jarHit, ju = jt >= 0 && jt < 1.5 ? jt : -1, tip = ju >= 0 ? vetmed_boing(ju, 15, 3.4) * (burst > 1 ? 0.24 : 0.1) * (1 - vetmed_ease((ju - 1) / 0.5)) : 0, lu = ju >= 0 ? Math.sin(Math.min(1, ju / 1.1) * Math.PI) : 0;
      cb.save(); cb.translate(G.jar[0], G.jar[1]); cb.scale(G.jar[2], G.jar[2]); cb.rotate(tip); vetmed_fill(cb, JAR); cb.translate(lu * 16, -lu * (burst > 1 ? 150 : 70)); cb.translate(0, -78); cb.rotate(lu * 2.2 * (burst > 1 ? 1 : 0.4)); cb.translate(0, 78); vetmed_fill(cb, LID); cb.restore();
      // ---- the scale, and the rabbit that has stopped caring
      var rOut = on ? vetmed_in(T, 1.15, 1.8) : 0, rIn = on ? vetmed_in(T, 4.3, 5) : 0, off = rOut > 0 && rIn < 1, tw = vetmed_now(tt, 8.5, 3, 0.45), sh = vetmed_now(tt, 13, 9.4, 0.9), nd = 151;
      if (on) nd = rIn >= 1 ? 151 + 46 * vetmed_boing(T - 5, 17, 3.2) * (1 - vetmed_ease((T - 6) / 0.7)) : rOut > 0 ? 151 * vetmed_boing(T - 1.15, 15, 4) : 151; else nd += Math.sin(t * 13) * 5 * sh + Math.sin(tt * 1.6) * 0.8;
      var dip = off ? -3 * (1 - vetmed_boing(T - 1.15, 15, 5)) : on && rIn >= 1 ? 4 * vetmed_boing(T - 5, 17, 5) : 0, panY = Q[1] - 112 * Q[2];
      vetmed_put(cb, R.scale, Q[0], Q[1], Q[2], Q[2], 0, {needle: [nd, 0, 0], pan: [0, 0, dip]});
      var rb = [Q[0] + 3 * Q[2], panY + dip * Q[2], Q[2]], rg = [F.rabbit[0], F.rabbit[1], F.rabbit[2]], rot = 0, st = 1, rj = 0; pose = {}; for (k in REST.rabbit) pose[k] = REST.rabbit[k];
      P = rb; if (off) { P = rIn > 0 ? arc(vetmed_ease(rIn), rg, rb, 150 * u) : arc(vetmed_ease(rOut), rb, rg, 60 * u); if (rOut >= 1 && rIn <= 0) { rj = jump(T, 0.02); P = [rg[0], rg[1], rg[2]]; q = rj ? 0 : Math.abs(Math.sin(T * 7)); if (!ph) shadow(cb, P[0], rg[1], 58 * P[2], rj); P[1] -= rj * 135 * u + q * 16 * u; rot = rj ? -0.16 : -0.05 * Math.sin(T * 14); st = 1 + (rj ? 0.06 : 0.05 * (q - 0.4)); } else { rot = (rIn > 0 ? -1 : 1) * -0.3 * Math.cos((rIn || rOut) * Math.PI); st = 1.05; } }
      q = off || joy > 0.5 ? 1 : 0; if (q) { pose.eye = [0, 0, 0, 1.1, 1.15]; pose.lid = [0, 0, -4, 1, 1, 0]; } else { k = REST.rabbit.eye ? 0.3 : 1 - 0.9 * vetmed_now(tt, 6.1, 4, 0.5); pose.eye = [0, 0, REST.rabbit.eye ? 1 : 0, 1, k]; pose.lid = [0, 0, REST.rabbit.eye ? 5 : (1 - k) * 6]; }
      pose.earN = [tw * -13 + sh * Math.sin(t * 22) * 5 - (q ? 8 + 8 * Math.sin(T * 14) : 0), 0, 0]; pose.earF = [sh * Math.sin(t * 22) * 4 - (q ? 10 * Math.sin(T * 14) : 0) + tw * 3, 0, 0]; pose.head = [Math.sin(tt * 0.9) * 0.9, 0, Math.sin(tt * 1.8) * 0.7]; pose.tail = [q * 12 * Math.sin(T * 24), 0, 0];
      var rp = P, rq = pose, rabbit = function () { vetmed_put(cb, R.rabbit, rp[0], rp[1], rp[2], rp[2] * st * (1 + Math.sin(tt * 1.8) * 0.008), rot, rq); if (on) ros(cb, 1, rp[0] + 12 * rp[2], rp[1] - 34 * rp[2], rp[2] * 0.76, T, 2.15); }; if (!ph || !off) rabbit();
      // ---- the carrier; on a phone it stands in front of the table, so it goes on last
      var cOut = on ? vetmed_in(T, 1.35, 2.05) : 0, cIn = on ? vetmed_in(T, 4.3, 5.1) : 0, gone = cOut > 0 && cIn < 1, K = G.cat, to = G.tort[0] - K[0];
      var carrier = function () { var p = {}, z, w = REST.cat.pupL ? 1.75 : 1; if (gone) for (z in BOX) p[z] = [0, 0, 0, 1, 1, 0]; else { z = vetmed_now(tt, 7.7, 5, 1.1); var lk = vetmed_env((tt % 12), 2, 2.6, 6, 7), lx = -1.6 + 5 * lk * (to > 0 ? 1 : -1), up = on ? E(T, 0.3, 0.5, 1.2, 1.35) : 0; w = Math.max(w * (1 - 0.35 * lk), up * 2);
          p.pupL = [0, lx, 1.5 * lk, w, 1.05 + up * 0.2]; p.pupR = [0, lx, 1.5 * lk, w, 1.05 + up * 0.2]; p.eyes = [0, 0, 0, 1, 1 - z * 0.85]; p.lids = [0, 0, z * 5 - up * 4]; p.head = [Math.sin(tt * 0.7) * 1 + 2.4 * lk, 0, Math.sin(tt * 1.4) * 0.7 - up * 4]; p.paw = [vetmed_now(tt, 9, 7, 0.35) * -8, 0, 0]; }
        vetmed_put(cb, R.cat, K[0], K[1], K[2], K[2], on && cIn >= 1 ? 0.03 * vetmed_boing(T - 5.1, 22, 6) : 0, p); };
      if (!ph) carrier();
      // ---- the tortoise, on its way
      var tj = on ? jump(T, 0.12) : 0, X = G.tort, reach = vetmed_env((tt % 14), 3, 5, 8, 10), stp = vetmed_now(tt, 14, 10.4, 1.4), sb = vetmed_now(tt, 14, 11.4, 1.4), jy = joy * Math.sin(T * 8);
      var tort = function () { shadow(cb, X[0] + 2 * X[2], X[1] + 1 * X[2], 72 * X[2], tj);
      vetmed_put(cb, R.tort, X[0], X[1] - tj * 15 * u, X[2], X[2], 0, {head: [reach * 9 + Math.sin(tt * 0.8) * 1.2 + joy * 8 + jy * 4, -reach * 5 - joy * 4, 0], eye: [0, 0, 0, 1, 1 - 0.9 * vetmed_now(tt, 6.7, 1, 0.5)], legA: [stp * 15 + jy * 10, -stp * 2, -stp * 3], legB: [sb * -13 - jy * 10, 0, -sb * 3], legC: [-jy * 10 + sb * 8, 0, 0], legD: [jy * 10 - stp * 8, 0, 0], shell: [0, 0, Math.sin(tt * 1.1) * 0.6 - stp], tail: [jy * 14, 0, 0]});
      if (on) ros(cb, 3, X[0] - 32 * X[2], X[1] - (40 + tj * 15) * X[2], X[2] * 0.8, T, 2.3); }; if (!ph) tort();
      // ---- the big dog on the table
      var sit = !on || T < 0.58 || T > 4.95, look = vetmed_env((tt % 11), 6.4, 6.7, 8.6, 8.9), wag = 0.35 + 0.65 * Math.max(look, vetmed_env((tt % 11), 1, 1.4, 2.6, 3.2)), db = Math.max(vetmed_now(tt, 4.7, 1.5, 0.2), vetmed_now(tt, 11, 6.35, 0.22)), pant = 0.5 + 0.5 * Math.sin(tt * 7);
      if (sit) { var X0 = G.dog[0], Y0 = dy0, sy = 1 + Math.sin(tt * 1.7) * 0.004, sx = 1, wig = 0, cone = 1, cy0 = 0, ca0 = Math.sin(tt * 0.6) * 1.1 + look * 4.5, hd = 0;
        if (on && T < 1) { q = vetmed_in(T, 0, 0.42); wig = Math.sin(T * 46) * 5 * Math.sin(q * Math.PI); k = vetmed_ease(vetmed_in(T, 0.3, 0.6)); sy *= 1 - 0.1 * Math.sin(k * Math.PI); wag = 2.2; ca0 += wig; cone = T < 0.42 ? 1 : 0; look = 1; pant = 1; }
        if (on && T > 4.9) { q = vetmed_in(T, 4.95, 5.5); X0 += (1 - vetmed_ease(q)) * 420 * dogS; k = Math.abs(Math.sin(q * Math.PI * 2)); Y0 -= k * 26 * dogS * (q < 1 ? 1 : 0); q = T - 5.5; sy *= 1 - 0.05 * vetmed_boing(q, 16, 6) * (q > 0 ? 1 : 0); cone = T > 5.62 ? 1 : 0; cy0 = cone ? -520 * Math.pow(1 - vetmed_in(T, 5.62, 5.95), 1.6) : 0; hd = T > 5.95 ? 7 * vetmed_boing(T - 5.95, 20, 6) : 0; wag = 1.6 - 1.2 * vetmed_in(T, 5.9, 6.8); look = 1 - vetmed_in(T, 6.3, 6.8) * (1 - look); }
        if (on && T > 6.2) look *= 1; pose = {}; for (k in REST.dog) pose[k] = REST.dog[k];
        pose.tail = [Math.sin(tt * 6.2) * 7 * wag + 1, 0, 0]; pose.legL = [0, 0, 0]; pose.cone = [ca0 + Math.sin(tt * 1.7) * 0.2, 0, Math.sin(tt * 1.7) * 1.4 + hd, 1, 1, 0]; pose.rim = [0, 0, 0, 1, 1, 0];
        pose.look = [0, look * 7.5, look * 1.5 + (1 - look) * (vetmed_now(tt, 11, 0.5, 5) > 0.2 ? 1.2 : 0)]; pose.eyes = [0, 0, db * 3, 1, 1 - db * 0.9]; k = REST.dog.lids ? 7 * (1 - E(T, 0, 0.2, 6, 6.6)) : 0; pose.lids = [0, 0, k + db * 9 - (on ? 0 : look * 2)];
        pose.ear = [Math.sin(tt * 6.2 - 1) * 1.1 * wag + (REST.dog.ear ? 2 : 0) + wig * -1.4, 0, 0]; pose.tongue = [0, 0, 0, 1, 1 + 0.16 * pant * (0.4 + look * 0.6)];
        // body, then the plastic behind the head, the head, and the near rim
        var body = {tail: 0, body: 0, legL: 0, legR: 0}, pB = {}, pH = {}, pC = {}; for (k in pose) { pB[k] = pose[k]; pH[k] = pose[k]; pC[k] = pose[k]; }
        ['cone', 'head', 'tongue', 'eyes', 'look', 'lids', 'ear', 'rim'].forEach(function (n) { var z = pB[n] || [0, 0, 0]; pB[n] = [z[0], z[1], z[2], z[3] == null ? 1 : z[3], z[4] == null ? 1 : z[4], 0]; }); for (k in body) pH[k] = [0, 0, 0, 1, 1, 0];
        vetmed_put(cb, R.dog, X0 + wig * dogS, Y0, dogS * sx, dogS * sy, wig * 0.002, pB);
        var pc = [pose.cone[0], 0, pose.cone[2] + cy0]; if (cone) vetmed_put(cb, [CONE[0]], X0 + wig * dogS, Y0, dogS, dogS * sy, 0, {cone: pc});
        vetmed_put(cb, R.dog, X0 + wig * dogS, Y0, dogS, dogS * sy, 0, pH); if (cone) vetmed_put(cb, [CONE[0], CONE[1]], X0 + wig * dogS, Y0, dogS, dogS * sy, 0, {cone: [pc[0], pc[1], pc[2], 1, 1, 0]}); }
      // ---- the cone, off
      if (on && T >= 0.42 && T < 1.6) { q = (T - 0.42) / 1.18; cb.save(); cb.translate(G.dog[0] - 22 * dogS - q * W * (ph ? 0.75 : 0.62), dy0 - 378 * dogS - (900 * q - 560 * q * q) * u * (ph ? 0.75 : 1)); cb.rotate(-q * 7); k = 0.25 + 0.75 * Math.abs(Math.cos(q * 8)); cb.scale(dogS, dogS * k); cb.translate(22, 378); vetmed_fill(cb, CONE[0].k); vetmed_fill(cb, CONE[1].k); cb.restore(); }
      // ---- the cat, who came out for the photograph only
      var prowl = function () { var P, q, pose, cb0 = [K[0] + 10 * K[2], K[1] - 26 * K[2], K[2]], cg = [F.cat[0], F.cat[1] - 26 * F.cat[2], F.cat[2]], cj = 0, air2 = 1; if (cIn > 0) P = arc(vetmed_ease(cIn), cg, cb0, (ph ? 70 : 190) * u); else if (cOut < 1) P = arc(vetmed_ease(cOut), cb0, cg, (ph ? 60 : 110) * u); else { air2 = 0; cj = jump(T, 0.09); P = [cg[0], cg[1], cg[2]]; shadow(cb, P[0] + 50 * P[2], F.cat[1], 78 * P[2], cj); P[1] -= cj * 84 * u; }
        q = air2 || cj ? 0 : Math.sin(T * 9); pose = {leg3: [air2 || cj ? 40 : q * 24, 0, 0], leg1: [air2 || cj ? 30 : -q * 24, 0, 0], leg4: [air2 || cj ? -40 : -q * 20, 0, 0], leg2: [air2 || cj ? -30 : q * 20, 0, 0], tail: [Math.sin(T * 5) * 12 + (air2 ? 40 : 0), 0, 0], pupL: [0, cj ? 1 : -1.6, 0, 1.7, 1.1], pupR: [0, cj ? 1 : -1.6, 0, 1.7, 1.1], lids: [0, 0, cj || air2 ? -4 : 0], head: [q * 2, 0, Math.abs(q) * 2]};
        vetmed_put(cb, R.stroll, P[0], P[1] - Math.abs(q) * 2 * u, P[2], P[2], air2 ? (cIn > 0 ? -0.1 : 0.12) * Math.cos((cIn || cOut) * Math.PI) : 0, pose); ros(cb, 5, P[0] + 44 * P[2], P[1] - 28 * P[2], P[2] * 0.72, T, 2.4); };
      if (gone && (cOut < 1 || cIn > 0)) prowl();
      // ---- the big dog, loose
      P = on ? where(T) : null; if (P) { var g = P.gait, ru = g ? Math.sin(P.run) : 0, rv = g ? Math.cos(P.run) : 0, ds = P.s, up = P.up; if (P.ground) shadow(cb, P.x + 130 * ds, P.y, 190 * ds, Math.min(1, up / (120 * u)));
        pose = up > 30 * u ? {leg3: [52, 0, 0], leg1: [40, 0, 0], leg4: [-46, 0, 0], leg2: [-34, 0, 0]} : {leg3: [ru * 34 * g, 0, -Math.max(0, rv) * 10 * g], leg1: [-ru * 34 * g, 0, 0], leg4: [-ru * 30 * g, 0, -Math.max(0, -rv) * 8 * g], leg2: [ru * 30 * g, 0, 0]};
        pose.tail = [Math.sin(T * 21) * 14, 0, 0]; pose.head = [Math.sin(T * 10) * 4 * (1 - g * 0.5) - (up > 30 * u ? 6 : 0), 0, ru * 3 * g]; pose.ear = [-18 * Math.min(1, up / (60 * u)) - Math.sin(T * 14) * 9 - 6 * g, 0, 0]; pose.tongue = [Math.sin(T * 12) * 8, 0, 0, 1.15, 1.7]; k = P.home ? 0 : E(T, 1.6, 1.9, 4, 4.2); pose.look = [0, 7.5 * k, 1.5 * k]; pose.eyes = [0, 0, 0, 1, 1 - 0.9 * vetmed_now(T, 1.9, 1.3, 0.2)]; pose.lids = [0, 0, -2];
        y = P.y - up - Math.abs(ru) * 9 * u * g; vetmed_put(cb, R.run, P.x, y + 14 * ds, ds, ds, P.rot, pose); cb.save(); cb.translate(P.x, y + 14 * ds); cb.rotate(P.rot); ros(cb, 2, 74 * ds, -222 * ds, ds * 1.35, T, 1.95); cb.restore(); }
      if (ph) { carrier(); if (off) rabbit(); }
      if (gone && cOut >= 1 && cIn <= 0) prowl();
      if (ph) { if (hout) hen(); tort(); }
      // ---- biscuits
      if (on) bis.forEach(function (q) { cb.save(); cb.globalAlpha = 1 - vetmed_ease((T - 5.3) / 0.9); cb.translate(q.x, q.y); cb.rotate(q.r); cb.scale(q.s * (dk ? 1 : 1), q.s); cb.fillStyle = q.k ? c.bis : c.bisDk; cb.fill(BIS[0]); cb.restore(); });
      // ---- a moth that has found the lamp
      if (dk) { var L = G.lamp, a1 = tt * 1.9 + Math.sin(tt * 0.7) * 2, mx = L[0] + (Math.cos(a1) * 44 + Math.sin(tt * 3.1) * 12) * L[2] * (ph ? 1.2 : 1), my = L[1] + (L[3] + 66 + Math.sin(a1 * 1.6) * 16) * L[2]; cb.save(); cb.translate(mx, my); cb.rotate(Math.sin(a1) * 0.5); cb.scale(u * (ph ? 0.6 : 0.75), u * (ph ? 0.6 : 0.75)); k = 0.35 + 0.65 * Math.abs(Math.sin(t * 17)); cb.fillStyle = '#E9D9A6'; cb.save(); cb.scale(k, 1); cb.fill(MOTH[0]); cb.fill(MOTH[1]); cb.restore(); cb.fillStyle = '#6B5530'; cb.fillRect(-1.2, -4, 2.4, 9); cb.restore(); }
    },
    finish: function (t) { T0 = t; burst = 0; lastStep = -999; bis.length = 0; prints.length = 0; jarHit = -9; }
  };
  // the loose dog at T: where its feet are, how far up, how it runs. Down off the table, along the front, the big jump, and out to the left
  function where(T) { if (T < 0.58 || T > 4.95) return null; var S0 = dogS, S1 = F.dog[2], x1 = F.dog[0], y1 = F.dog[1], x0 = G.dog[0], y0 = dy0, q, land = x1 + (ph ? 40 : 190) * u;
    if (T < 1.25) { q = (T - 0.58) / 0.67; return {x: lerp(x0, land, q), y: lerp(y0, y1, q * q), up: Math.sin(q * Math.PI) * 150 * u, s: lerp(S0, S1, q), rot: lerp(0.14, -0.12, q) * Math.sin(Math.min(1, q * 4) * Math.PI / 2), gait: 0, run: 0}; }
    if (T < 2) { q = vetmed_in(T, 1.25, 2); return {x: lerp(land, x1, vetmed_ease(q)), y: y1, up: 0, s: S1, rot: -0.12 * (1 - vetmed_in(T, 1.25, 1.4)), gait: 1 - q, run: T * 13, ground: 1}; }
    if (T < 4.2) { q = jump(T, 0); return {x: x1, y: y1, up: q * (ph ? 80 : 130) * u + (q ? 0 : Math.abs(Math.sin(T * 8)) * 8 * u), s: S1, rot: q ? -0.1 * Math.cos(vetmed_in(T, 3.05, 3.85) * Math.PI) * -1 : 0, gait: 0, run: 0, ground: 1}; }
    q = vetmed_in(T, 4.2, 4.95); return {x: x1 - q * q * (x1 + 460 * S1), y: y1, up: 0, s: S1, rot: 0, gait: vetmed_in(T, 4.2, 4.35), run: T * 15, ground: 1, home: 1}; }
};
UIC.vetmed = {L: ['#4F7B3B', '#355529', 'rgba(255,250,236,0.9)', '#33291F', '#6B5A46', '#4F7B3B', '#4F7B3B', '#E3A62F', '#FFFFFF'], D: ['#24382A', '#131D16', 'rgba(24,26,18,0.84)', '#F4EBD2', '#BDB393', '#E8B347', '#E8B347', '#8DB86C', '#231A08']};
