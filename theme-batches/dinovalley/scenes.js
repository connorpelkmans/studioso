// -- batch dinovalley
// ---------- drawing helpers. A shape is [polygons, colour]; a polygon is a flat list x, y, x, y ... The scene turns shapes into SVG paths and the
// engine draws the very same shapes on its canvas, so a dinosaur that moves is the dinosaur of the still picture ----------
function dinovalley_wind(p) { var s = 0, n = p.length, i, o; for (i = 0; i < n; i += 2) { var j = (i + 2) % n; s += p[i] * p[j + 1] - p[j] * p[i + 1]; } if (s >= 0) return p; o = []; for (i = n - 2; i >= 0; i -= 2) o.push(p[i], p[i + 1]); return o; }
// points that hardly bend the line are left out (a tenth of a pixel on a big shape, a quarter on a small one); written as whole tenths, each from the last, to keep the picture small
var dinovalley_tol = 1;
function dinovalley_thin(p) { var n = p.length / 2, o = [], a = 0, i, j; if (n < 7) return p; var tol = (n > 70 ? 0.12 : 0.32) * dinovalley_tol; o.push(p[0], p[1]); while (a < n - 1) { var b = a + 1; for (i = a + 2; i < n && i < a + 14; i++) { var x0 = p[a * 2], y0 = p[a * 2 + 1], dx = p[i * 2] - x0, dy = p[i * 2 + 1] - y0, l = Math.sqrt(dx * dx + dy * dy) || 0.01, bad = false; for (j = a + 1; j < i; j++) { var u = p[j * 2] - x0, v = p[j * 2 + 1] - y0, d = (u * dx + v * dy) / l; if (Math.abs(u * dy - v * dx) / l > tol || d < 0 || d > l) { bad = true; break; } } if (bad) break; b = i; } o.push(p[b * 2], p[b * 2 + 1]); a = b; } return o; }
function dinovalley_pd(p) { if (p.length < 6) return ''; p = dinovalley_wind(dinovalley_thin(p)); var x = Math.round(p[0] * 10), y = Math.round(p[1] * 10), o = 'M' + x + (y < 0 ? '' : ' ') + y + 'l', first = true; for (var i = 2; i < p.length; i += 2) { var a = Math.round(p[i] * 10), b = Math.round(p[i + 1] * 10), dx = a - x, dy = b - y; if (!dx && !dy) continue; o += (dx < 0 || first ? '' : ' ') + dx + (dy < 0 ? '' : ' ') + dy; first = false; x = a; y = b; } return first ? '' : o + 'z'; }
function dinovalley_d(ps) { return ps.map(dinovalley_pd).join(''); }
// a smooth closed outline through points [x, y] (a third value 1 makes that point a corner)
function dinovalley_cr(P, k) { var n = P.length, o = []; k = k || 6;
  for (var i = 0; i < n; i++) { var a = P[(i + n - 1) % n], b = P[i], c = P[(i + 1) % n], d = P[(i + 2) % n], t1x = b[2] ? 0 : (c[0] - a[0]) / 2, t1y = b[2] ? 0 : (c[1] - a[1]) / 2, t2x = c[2] ? 0 : (d[0] - b[0]) / 2, t2y = c[2] ? 0 : (d[1] - b[1]) / 2;
    for (var j = 0; j < k; j++) { var u = j / k, u2 = u * u, u3 = u2 * u, h1 = 2 * u3 - 3 * u2 + 1, h2 = u3 - 2 * u2 + u, h3 = -2 * u3 + 3 * u2, h4 = u3 - u2; o.push(h1 * b[0] + h2 * t1x + h3 * c[0] + h4 * t2x, h1 * b[1] + h2 * t1y + h3 * c[1] + h4 * t2y); } }
  return o; }
function dinovalley_el(x, y, rx, ry, a, n) { n = n || 20; var o = [], c = Math.cos(a || 0), s = Math.sin(a || 0); for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2, u = Math.cos(t) * rx, v = Math.sin(t) * ry; o.push(x + u * c - v * s, y + u * s + v * c); } return o; }
// moved, turned and scaled: about 0,0, then to (x, y); sx < 0 looks the other way
function dinovalley_tf(p, x, y, sx, sy, a) { var o = [], c = Math.cos(a || 0), s = Math.sin(a || 0); for (var i = 0; i < p.length; i += 2) { var u = p[i] * sx, v = p[i + 1] * sy; o.push(x + u * c - v * s, y + u * s + v * c); } return o; }
function dinovalley_tfs(S, x, y, sx, sy, a) { return S.map(function (q) { return [q[0].map(function (p) { return dinovalley_tf(p, x, y, sx, sy, a); }), q[1]]; }); }
// a brush line through points [x, y, half width]
function dinovalley_ln(P, k) { var T = dinovalley_tube(P, k || 5), o = [], i; for (i = 0; i < T.n; i++) o.push(T.x[i] + T.nx[i] * T.r[i], T.y[i] + T.ny[i] * T.r[i]); for (i = T.n - 1; i >= 0; i--) o.push(T.x[i] - T.nx[i] * T.r[i], T.y[i] - T.ny[i] * T.r[i]); return o; }

// ---------- a tube: a centre line through points [x, y, radius]. A neck, a back and a tail are one tube, and its markings are placed on it by
// (u, v): u counts the points along it, v goes from -1 (throat and belly) to 1 (the back), so they bend with it ----------
function dinovalley_tube(P, k) { var n = P.length, T = {x: [], y: [], r: [], nx: [], ny: [], sp: [], k: k, n: 0, m: n - 1}, i, j;
  for (i = 0; i < n - 1; i++) { var a = P[i ? i - 1 : 0], b = P[i], c = P[i + 1], d = P[i + 2 < n ? i + 2 : n - 1];
    for (j = 0; j < k + (i === n - 2 ? 1 : 0); j++) { var u = j / k, u2 = u * u, u3 = u2 * u, h = [2 * u3 - 3 * u2 + 1, u3 - 2 * u2 + u, -2 * u3 + 3 * u2, u3 - u2], g = [6 * u2 - 6 * u, 3 * u2 - 4 * u + 1, -6 * u2 + 6 * u, 3 * u2 - 2 * u];
      var t1x = (c[0] - a[0]) / 2, t1y = (c[1] - a[1]) / 2, t2x = (d[0] - b[0]) / 2, t2y = (d[1] - b[1]) / 2, dx = g[0] * b[0] + g[1] * t1x + g[2] * c[0] + g[3] * t2x, dy = g[0] * b[1] + g[1] * t1y + g[2] * c[1] + g[3] * t2y, l = Math.sqrt(dx * dx + dy * dy) || 1;
      T.x.push(h[0] * b[0] + h[1] * t1x + h[2] * c[0] + h[3] * t2x); T.y.push(h[0] * b[1] + h[1] * t1y + h[2] * c[1] + h[3] * t2y); T.nx.push(dy / l); T.ny.push(-dx / l); T.sp.push(l);
      T.r.push(h[0] * b[2] + h[1] * (c[2] - a[2]) / 2 + h[2] * c[2] + h[3] * (d[2] - b[2]) / 2); T.n++; } }
  return T; }
function dinovalley_at(T, u, v, out) { var f = Math.max(0, Math.min(T.n - 1.001, u * T.k)), i = Math.floor(f), t = f - i, j = i + 1, r = (T.r[i] + (T.r[j] - T.r[i]) * t) * v; out.push(T.x[i] + (T.x[j] - T.x[i]) * t + (T.nx[i] + (T.nx[j] - T.nx[i]) * t) * r, T.y[i] + (T.y[j] - T.y[i]) * t + (T.ny[i] + (T.ny[j] - T.ny[i]) * t) * r); }
function dinovalley_num(f, u) { return typeof f === 'function' ? f(u) : f; }
// the strip of a tube between two v's (numbers, or functions of u), from u0 to u1
function dinovalley_strip(T, u0, u1, va, vb, du) { var o = [], n = Math.max(2, Math.ceil((u1 - u0) / (du || 1 / T.k))), i, u; for (i = 0; i <= n; i++) { u = u0 + (u1 - u0) * i / n; dinovalley_at(T, u, dinovalley_num(va, u), o); } for (i = n; i >= 0; i--) { u = u0 + (u1 - u0) * i / n; dinovalley_at(T, u, dinovalley_num(vb, u), o); } return o; }
function dinovalley_k(T, u) { return 1 / Math.max(20, T.sp[Math.max(0, Math.min(T.n - 1, Math.round(u * T.k)))]); }
// a stripe draped over the back: w px half as wide at the top, down to v = ve, leaning by l
function dinovalley_stripe(T, u, w, ve, l) { var k = dinovalley_k(T, u), a = [], b = [], n = 8, i, t; for (i = 0; i <= n; i++) { var q = i / n, v = 1.005 + (ve - 1.005) * q, h = w * k * Math.pow(Math.max(0, 1 - Math.pow(q, 5)), 0.5) * (1 - 0.42 * q) * (1 + 0.1 * Math.sin(q * 5 + u * 9)), c = u + (l || 0) * k * q * q; dinovalley_at(T, c - h, v, a); t = []; dinovalley_at(T, c + h, v, t); b.unshift(t[0], t[1]); } return a.concat(b); }
function dinovalley_spot(T, u, v, rx, ry, h) { var k = dinovalley_k(T, u), r = Math.max(4, T.r[Math.max(0, Math.min(T.n - 1, Math.round(u * T.k)))]), o = [], n = 11; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2, w = 1 + 0.16 * Math.sin(a * 2 + h * 9) + 0.1 * Math.sin(a * 3 + h * 23); dinovalley_at(T, u + Math.cos(a) * rx * w * k, v + Math.sin(a) * ry * w / r, o); } return o; }
// dry brush: bristle marks along the tube, each [u, v, length in px, half width in px], thin at both ends
function dinovalley_bristles(T, B) { return B.map(function (b) { var k = dinovalley_k(T, b[0]), r = Math.max(4, T.r[Math.max(0, Math.min(T.n - 1, Math.round(b[0] * T.k)))]), h = b[3] / r, o = [], L = b[2] * k; dinovalley_at(T, b[0], b[1], o); dinovalley_at(T, b[0] + L * 0.25, b[1] + h, o); dinovalley_at(T, b[0] + L * 0.7, b[1] + h * 0.7, o); dinovalley_at(T, b[0] + L, b[1], o); dinovalley_at(T, b[0] + L * 0.6, b[1] - h * 0.8, o); dinovalley_at(T, b[0] + L * 0.2, b[1] - h * 0.5, o); return o; }); }

// ---------- the long-neck. 0, 0 is the ground at the edge of the picture it walks out of; it looks left. The computer picture shows the front half of it ----------
var dinovalley_POSE = {
  desk: {neck: [[-654, -652, 30], [-596, -694, 34], [-522, -700, 41], [-460, -648, 51], [-416, -562, 67], [-346, -466, 97], [-244, -392, 136]], back: [[-110, -346, 164], [50, -336, 168], [190, -360, 140], [300, -380, 90]], head: 1.08, ang: -0.22, legs: [[-232, 1], [-120, 0.93], [78, 1.06], [6, 0.96]], ls: 1},
  phone: {neck: [[-278, -620, 21], [-246, -652, 24], [-210, -624, 28], [-204, -550, 34], [-222, -464, 42], [-216, -376, 57], [-168, -304, 82]], back: [[-90, -262, 104], [14, -250, 108], [110, -262, 92], [180, -276, 60]], head: 0.78, ang: -0.1, legs: [[-146, 1], [-74, 0.93], [50, 1.06], [2, 0.96]], ls: 0.66}
};
// a leg: a column with loose folds at the knee. A titanosaur's front foot is a bare round pad (no nails); the hind foot has three claws. x is the middle of the foot
function dinovalley_leg(x, s, C, far, hind) { var o = [], f = function (P) { return dinovalley_cr(P.map(function (p) { return [x + p[0] * s, p[1] * s, p[2]]; }), 5); };
  var L = hind ? [[-86, -330], [-96, -250], [-66, -176], [-42, -120], [-40, -62], [-50, -22], [-52, -2, 1], [46, 0, 1], [48, -18], [40, -60], [50, -112], [82, -178], [104, -250], [100, -340]] : [[-46, -350], [-64, -262], [-58, -190], [-44, -134], [-38, -92], [-39, -52], [-47, -22], [-50, -2, 1], [46, 1, 1], [48, -18], [38, -54], [41, -98], [52, -156], [70, -226], [74, -300], [40, -372], [-6, -392]];
  o.push([[f(L)], far ? C.skinSh : C.skin]);
  if (!far) { var B = hind ? [[100, -340], [104, -250], [82, -178], [50, -112], [40, -60], [48, -18], [46, 0, 1], [12, 0, 1], [18, -56], [16, -110], [34, -176], [50, -250], [60, -330]] : [[70, -318, 1], [72, -226], [53, -156], [42, -98], [38, -54], [48, -18], [46, 1, 1], [14, 0, 1], [18, -54], [13, -98], [18, -150], [36, -214], [54, -262]];
    o.push([[f(B)], C.skinSh]);
    var br = []; for (var i = 0; i < 26; i++) { var yy = -300 + ((i * 67) % 26) / 26 * 250, u = (yy + 300) / 300, xe = (hind ? 40 : 44) - 34 * Math.sin(Math.min(1, u * 1.15) * 1.5) + (yy > -120 ? 5 : 0), xx = xe - 3 - ((i * 41) % 17) * (1.7 - u), ln = 16 + (i * 29) % 34, hw = 0.8 + (i % 4) * 0.45; br.push([(x + xx * s), yy * s, x + (xx - hw) * s, (yy + ln * 0.3) * s, x + (xx - hw * 0.4 - 1 - u) * s, (yy + ln) * s, x + (xx + hw * 0.7) * s, (yy + ln * 0.5) * s]); } o.push([br, C.skinSh]);
    o.push([[f([[-39, -112], [-18, -104], [4, -108], [16, -118, 1], [2, -103], [-20, -99], [-39, -106]]), f([[-37, -92], [-22, -86], [-6, -90, 1], [-22, -82], [-37, -87]]), f([[17, -66], [28, -62], [39, -67, 1], [28, -58], [17, -61]])], C.ink]);
    o.push(hind ? [[f([[-53, -1, 1], [-52, -14], [-42, -19], [-33, -11], [-34, 0, 1]]), f([[-30, 0, 1], [-29, -14], [-19, -19], [-10, -11], [-11, 0, 1]]), f([[-6, 0, 1], [-5, -12], [4, -16], [12, -10], [11, 0, 1]])], C.buff] : [[f([[-48, -15, 1], [-20, -9], [12, -10], [16, -9, 1], [12, -6], [-20, -5]]), f([[-30, -1, 1], [-31, -7, 1], [-28, -1, 1]]), f([[-6, -1, 1], [-8, -7, 1], [-4, -1, 1]])], C.skinSh]); }
  else if (hind) o.push([[f([[-51, -1, 1], [-50, -12], [-41, -16], [-33, -10], [-33, 0, 1]]), f([[-29, 0, 1], [-28, -12], [-19, -16], [-11, -10], [-12, 0, 1]])], C.buffLn]);
  return o; }
// the head, 120 long, joint at 0,0; jaw 0 shut .. 1 open, lid 0 open .. 1 shut, look -1 .. 1
function dinovalley_head(C, jaw, lid, look) { var o = [], cr = dinovalley_cr, a = -jaw * 0.24, J = function (P) { return dinovalley_tf(cr(P.map(function (p) { return [p[0] + 30, p[1] - 6, p[2]]; }), 6), -30, 6, 1, 1, a); };
  if (jaw > 0.05) o.push([[cr([[-36, 0], [-114, 6], [-112, 14 + jaw * 20], [-60, 20 + jaw * 12], [-30, 14]], 5)], C.mouth]);
  o.push([[J([[-34, -2], [-60, 12], [-88, 15], [-108, 11], [-115, 16], [-109, 27], [-88, 34], [-56, 37], [-24, 36], [6, 32], [14, 4]])], C.skin]);
  o.push([[J([[-114, 19, 1], [-92, 24], [-60, 27], [-28, 25], [8, 17], [12, 30], [-24, 38], [-56, 39], [-88, 36], [-108, 28]])], C.buff]);
  o.push([[cr([[24, -29], [6, -39], [-16, -50], [-39, -54], [-58, -47], [-72, -33], [-88, -26], [-106, -22], [-118, -10], [-117, 5], [-106, 12], [-86, 14], [-62, 12], [-42, 5], [-30, 8], [-14, 20], [2, 27], [12, 21], [22, 2]], 6)], C.skin]);
  o.push([[cr([[17, 11, 1], [4, 14], [-10, 14], [-22, 9], [-15, 19], [-3, 26], [5, 27], [12, 21]], 5)], C.skinSh]);
  o.push([[cr([[20, -31, 1], [4, -40], [-16, -50], [-39, -54], [-58, -47], [-69, -35, 1], [-55, -40], [-38, -44], [-18, -40], [-2, -31]], 5)], C.coral]);
  // a smile: one brush line from the lips up into the cheek
  if (jaw < 0.3) o.push([[dinovalley_ln([[-117, 6, 0.8], [-104, 13, 1.5], [-84, 15, 1.7], [-60, 12, 1.7], [-41, 4, 1.6], [-31, -5, 0.6]], 5)], C.ink]);
  else o.push([[dinovalley_ln([[-45, 7, 0.6], [-38, 3, 1.5], [-30, -6, 0.6]], 5)], C.ink]);
  o.push([[cr([[-104, -11], [-97, -16], [-90, -12], [-97, -10]], 4)], C.ink]);
  var ex = -43, ey = -18;
  o.push([[cr([[ex - 16, ey + 3], [ex - 11, ey - 10], [ex + 1, ey - 14], [ex + 13, ey - 9], [ex + 17, ey + 4], [ex + 10, ey + 11], [ex - 3, ey + 13], [ex - 13, ey + 10]], 5)], C.eyeP]);
  if (lid < 0.92) { o.push([[dinovalley_el(ex - 1.5 + look * 3, ey, 10.8, 12, 0.1, 18)], C.inkD]); o.push([[dinovalley_el(ex - 5.5 + look * 4, ey - 4.5, 3.7, 4, 0, 10), dinovalley_el(ex + 3.5 + look * 4, ey + 6, 1.7, 1.7, 0, 8)], C.white]); }
  var y1 = ey + 12 * lid, q = -19 + lid * 29;
  if (lid > 0.02) o.push([[cr([[ex - 20, ey + 3], [ex - 13, ey - 12], [ex + 2, ey - 18], [ex + 16, ey - 11], [ex + 21, ey + 5], [ex + 13, ey + q * 0.62 + 5], [ex, ey + q + 4], [ex - 13, ey + q * 0.7 + 5]], 5)], C.skinHi]);
  o.push([[dinovalley_ln([[ex - 20, ey + 5, 0.6], [ex - 13, ey + q * 0.6 + 1 + 3 * lid, 1.9], [ex + 1, ey + q + 2, 2.4], [ex + 14, ey + q * 0.6 + 1 + 4 * lid, 2], [ex + 20, ey + 6, 0.6]], 6)], C.inkD]);
  return o; }
// every marking of the neck and flank, worked out once: seeded, so no two pictures differ
function dinovalley_marks(rnd, ph) { var M = {stripes: [], spots: [], brushD: [], brushH: [], hatch: []}, i, u, f = ph ? 0.68 : 1;
  var U = [0.92, 1.34, 1.84, 2.5, 3.06, 3.76, 4.3, 5.0, 5.56, 6.26, 6.74, 7.42, 7.86, 8.5], w = [9, 7, 13, 10, 17, 11, 20, 14, 26, 15, 28, 16, 27, 14], e = [0.2, 0.52, 0.06, 0.4, 0.0, 0.46, 0.1, 0.56, 0.2, 0.62, 0.3, 0.66, 0.34, 0.6];
  U.forEach(function (q, k) { M.stripes.push([q, w[k] * f, e[k], (6 + k * 1.6) * f]); });
  for (i = 0; i < 46; i++) { u = 1.1 + i / 46 * 7.6 + (rnd() - 0.5) * 0.12; var big = u > 5; M.spots.push([u, (big ? 0.0 : -0.2) + (rnd() - 0.62) * (big ? 0.62 : 0.42), (3 + rnd() * (big ? 8 : 3.5)) * f, (2.6 + rnd() * (big ? 6 : 2.6)) * f, rnd()]); }
  for (i = 0; i < 94; i++) { u = 0.7 + Math.pow(rnd(), 0.8) * 8.3; var e0 = u < 4.6 ? 0.48 : -0.3, d = Math.pow(rnd(), 1.7); M.brushD.push([u, u < 4.6 ? e0 - d * 0.7 : e0 + d * 0.62, (14 + rnd() * 46) * f * (u > 4.6 ? 1.6 : 1), (0.7 + rnd() * 1.5) * f]); }
  for (i = 0; i < 50; i++) { u = 4.9 + rnd() * 4; M.brushH.push([u, 0.93 - Math.pow(rnd(), 1.6) * 0.5, (24 + rnd() * 80) * f, (0.7 + rnd() * 1.6) * f]); }
  return M; }
function dinovalley_mk(T, C, M, u0, u1) { var o = [], inn = function (a) { return a[0] >= u0 && a[0] <= u1; }, st = dinovalley_strip;
  var ease = function (a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  var wob = function (u) { return 0.035 * Math.sin(u * 7.3) + 0.025 * Math.sin(u * 13.7 + 1); };
  o.push([[st(T, u0, u1, 1, -1)], C.skin]);
  // the shaded side: the back of the neck, going over to the underside of the body
  if (u0 < 4.7) o.push([[st(T, Math.max(u0, 0), Math.min(u1, 4.7), 1, function (u) { return 1 - (0.46 + wob(u)) * ease(-0.4, 1, u) * (1 - ease(2.9, 4.7, u)); })], C.skinSh]);
  if (u1 > 3.4) o.push([[st(T, Math.max(u0, 3.4), u1, -1, function (u) { return -1 + (0.72 + wob(u)) * ease(3.4, 6, u); })], C.skinSh]);
  o.push([dinovalley_bristles(T, M.brushD.filter(inn)), C.skinSh]);
  if (u1 > 4.4) { o.push([[st(T, Math.max(u0, 4.4), u1, 1, function (u) { return 1 - (0.13 + wob(u)) * ease(4.4, 6.2, u); })], C.skinHi]); o.push([dinovalley_bristles(T, M.brushH.filter(inn)), C.skinHi]); }
  o.push([M.spots.filter(inn).map(function (q) { return dinovalley_spot(T, q[0], q[1], q[2], q[3], q[4]); }), C.must]);
  o.push([M.stripes.filter(inn).map(function (q) { return dinovalley_stripe(T, q[0], q[1], q[2], q[3]); }), C.coral]);
  // the throat, chest and belly
  o.push([[st(T, u0, u1, -1, function (u) { return -0.5 - 0.12 * ease(3.5, 6, u) + wob(u + 3); })], C.buff]);
  if (u1 > 4.2) o.push([[st(T, Math.max(u0, 4.2), u1, -1, function (u) { return -1 + (0.24 + wob(u)) * ease(4.2, 6, u); })], C.buffSh]);
  var cr = [], i; for (i = 1; i < 34; i++) { var uu = 0.35 + i * 0.27; if (uu < u0 || uu > u1) continue; var p = [], q = [], z, k = dinovalley_k(T, uu), w = uu > 4 ? 1.7 : 1.1, len = -0.62 - 0.1 * Math.sin(i * 5.1); for (z = 0; z <= 4; z++) { var v = -0.985 + (len + 0.985) * z / 4, hh = w * k * (1 - z / 5), du = 8 * k * Math.sin(z / 4 * 1.6); dinovalley_at(T, uu + du - hh, v, p); var t = []; dinovalley_at(T, uu + du + hh, v, t); q.unshift(t[0], t[1]); } cr.push(p.concat(q)); }
  o.push([cr, C.buffLn]);
  return o; }

var dinovalley_C = {
  L: {skyT: '#9CC7BC', skyM: '#DAD8B4', skyL: '#F1BE88', sun: '#F9E9BF', cloud: '#F6E6C4', cloudSh: '#E9C79C', star: '#FFFFFF',
    skin: '#3F8E80', skinHi: '#79B296', skinSh: '#27686A', ink: '#1C4A4E', inkD: '#1A3034', buff: '#EED9A9', buffSh: '#CFAE7C', buffLn: '#C79F6C', coral: '#D2694B', coralSh: '#A44B3E', must: '#DDA63C', mustHi: '#EBC574', mustSh: '#B27C2C', plum: '#5A3B4C', mouth: '#7E3440', eyeP: '#F4E6C2', white: '#FFF9EA',
    mesa: '#DE9B70', mesaSh: '#B8726A', mesaLn: '#C98467', mesaFar: '#EBB98C', mesaFarSh: '#D9A07F', fall: '#F6EED3', fallSh: '#CBDDCB', shore: '#A8B78D', shoreSh: '#86A084', shoreDk: '#5E8272',
    lake: '#B4D2C2', lakeLn: '#E9EDD2', lakeDk: '#93BDB1', herdA: '#8FB9A8', herdASh: '#78A899', herdB: '#69A095', herdBSh: '#528A85',
    land: '#E0C386', landHi: '#EAD39C', landSh: '#B78F62', earth: '#6B4551', earthHi: '#8C5E5D', earthDk: '#4E3140', puddle: '#BFD6C2',
    bark: '#6B4650', barkHi: '#96695F', barkDk: '#4B303E', green: '#648B62', greenHi: '#8EAA72', greenSh: '#3E6A58', greenDk: '#26524D',
    trike: '#C0705A', trikeHi: '#D68F6C', trikeSh: '#94504C', horn: '#F2E2BA', hornSh: '#C9AC82', wing: '#7A5059', wingSh: '#5A3B4C',
    egg: '#F2E3BD', eggSh: '#CFB48A', pink: '#EBAE9E', pinkSh: '#CB7F78'},
  D: {skyT: '#0B272D', skyM: '#133B3E', skyL: '#2C5F56', sun: '#EFE4BC', cloud: '#1D4A4A', cloudSh: '#163F41', star: '#D9DDB8',
    skin: '#1E5A53', skinHi: '#7FA98C', skinSh: '#123F41', ink: '#0A2A2E', inkD: '#071B1F', buff: '#8C9B7E', buffSh: '#58735F', buffLn: '#2F524C', coral: '#9A4F40', coralSh: '#6A3633', must: '#B98E40', mustHi: '#D9B565', mustSh: '#6F5B31', plum: '#22262D', mouth: '#4A2430', eyeP: '#C4C8A2', white: '#F3EFD4',
    mesa: '#2B5B55', mesaSh: '#183F42', mesaLn: '#21504D', mesaFar: '#2F645B', mesaFarSh: '#275650', fall: '#A9BE9F', fallSh: '#5E8674', shore: '#1F4E49', shoreSh: '#173F3F', shoreDk: '#0F3135',
    lake: '#3A6F64', lakeLn: '#7FA489', lakeDk: '#2A5B55', herdA: '#265850', herdASh: '#1D4A47', herdB: '#17413F', herdBSh: '#103436',
    land: '#24493F', landHi: '#33594A', landSh: '#163533', earth: '#14292B', earthHi: '#26403C', earthDk: '#0B1C20', puddle: '#5C8872',
    bark: '#2E3937', barkHi: '#55604B', barkDk: '#19262A', green: '#2A5444', greenHi: '#4B7257', greenSh: '#1A3F38', greenDk: '#0D2A2B',
    trike: '#6E4540', trikeHi: '#93705A', trikeSh: '#472F33', horn: '#B3B28E', hornSh: '#7D8468', wing: '#2A3436', wingSh: '#1A2529',
    egg: '#BFC29C', eggSh: '#768468', pink: '#A9766B', pinkSh: '#744B4A'}
};
function dinovalley_svg(S) { var o = '', last = null; S.forEach(function (q) { var d = dinovalley_d(q[0]); if (!d) return; if (q[1] === last) o = o.slice(0, -3) + d + '"/>'; else o += '<path fill="' + q[1] + '" d="' + d + '"/>'; last = q[1]; }); return o; }
function dinovalley_poly(P) { var o = []; P.forEach(function (p) { o.push(p[0], p[1]); }); return o; }
// the part of a polygon above the line y = Y
function dinovalley_above(p, Y) { var o = []; for (var i = 0; i < p.length; i += 2) { var j = (i + 2) % p.length, a = p[i + 1] <= Y, b = p[j + 1] <= Y; if (a) o.push(p[i], p[i + 1]); if (a !== b) { var t = (Y - p[i + 1]) / (p[j + 1] - p[i + 1]); o.push(p[i] + (p[j] - p[i]) * t, Y); } } return o; }

// ---------- the other animals, each in its own units with 0, 0 on the ground, looking left ----------
// a small long-neck: the mother's own drawing at another age. o: {nod, sway, tail, jaw, lid, look}
function dinovalley_calf(C, o) { o = o || {}; var n = o.nod || 0, s = o.sway || 0, tl = o.tail || 0, S = [], i;
  var T = dinovalley_tube([[-60 + s - n * 14, -116 + n * 44, 12], [-47 + s * 0.9 - n * 11, -121 + n * 36, 14], [-35 + s * 0.6 - n * 5, -106 + n * 20, 16.5], [-28 + s * 0.2, -84 + n * 5, 22], [-6, -65, 32], [26, -62, 33], [54, -66, 23], [78, -58, 13], [98, -42 - tl * 3, 8], [118, -28 - tl * 9, 4.6], [138, -24 - tl * 18, 1.4]], 6);
  S = S.concat(dinovalley_leg(-2, 0.185, C, 1, 0), dinovalley_leg(40, 0.185, C, 1, 1));
  S.push([[dinovalley_strip(T, 0, 10, 1, -1)], C.skinHi2 || C.skinHi], [[dinovalley_strip(T, 0.6, 10, -1, function (u) { return -0.5 + 0.1 * Math.sin(u * 5); })], C.skin]);
  S.push([dinovalley_bristles(T, [[3.3, -0.3, 30, 1], [3.9, -0.12, 34, 1.2], [4.5, -0.34, 30, 1], [5.1, -0.1, 26, 1.1], [1.6, -0.24, 16, 0.8], [2.3, -0.2, 20, 0.8]]), C.skin]);
  S.push([[1.1, 2.0, 2.9, 3.7, 4.4, 5.1, 5.8, 6.6, 7.3].map(function (u, k) { return dinovalley_stripe(T, u, [2.6, 4.2, 3, 5.4, 4, 6, 4, 3.4, 2.4][k], [0.4, 0.2, 0.5, 0.25, 0.55, 0.3, 0.5, 0.2, 0.3][k], 3); }), C.coral]);
  S.push([[[2.4, -0.1, 1.8], [3.3, 0.06, 2.2], [4.1, -0.12, 2.8], [4.7, 0.1, 2.4], [5.4, -0.05, 2.6], [6.1, 0, 2]].map(function (q, k) { return dinovalley_spot(T, q[0], q[1], q[2], q[2] * 0.8, k); }), C.must]);
  S.push([[dinovalley_strip(T, 0.2, 6.4, -1, function (u) { return -0.7 + 0.05 * Math.sin(u * 7); })], C.buff]);
  var L = dinovalley_leg(-20, 0.19, C, 0, 0).concat(dinovalley_leg(58, 0.18, C, 0, 1)); if (C.skinHi) L.forEach(function (q) { S.push([q[0], q[1] === C.skin ? C.skinHi : q[1] === C.skinSh ? C.skin : q[1]]); });
  var hc = {}; for (i in C) hc[i] = C[i]; hc.skin = C.skinHi; hc.skinSh = C.skin; hc.skinHi = C.buff;
  return S.concat(dinovalley_tfs(dinovalley_head(hc, o.jaw || 0, o.lid || 0, o.look || 0), T.x[0], T.y[0], 0.52, 0.52, -0.1 + s * 0.012 - n * 0.35 + (o.up || 0))); }

function dinovalley_tleg(x, w, h, C, col, sh) { var f = function (P) { return dinovalley_cr(P.map(function (p) { return [x + p[0] * w, p[1] * h, p[2]]; }), 4); };
  var o = [[[f([[-0.62, -1], [-0.52, -0.6], [-0.4, -0.34], [-0.5, -0.1], [-0.52, 0, 1], [0.5, 0, 1], [0.5, -0.12], [0.42, -0.34], [0.6, -0.62], [0.74, -1]])], col]];
  if (sh) o.push([[f([[0.74, -1, 1], [0.6, -0.62], [0.42, -0.34], [0.5, -0.12], [0.5, 0, 1], [0.14, 0, 1], [0.14, -0.3], [0.26, -0.6], [0.4, -0.9]])], sh], [[f([[-0.53, 0, 1], [-0.5, -0.12], [-0.36, -0.14], [-0.27, 0, 1]]), f([[-0.22, 0, 1], [-0.17, -0.13], [-0.03, -0.13], [0.03, 0, 1]]), f([[0.08, 0, 1], [0.13, -0.11], [0.25, -0.1], [0.3, 0, 1]])], C.hornSh]);
  return o; }
// a triceratops, about 210 long. o: {nod, tail, lid, chew}; one brow horn of the old one is broken off
function dinovalley_trike(C, o) { o = o || {}; var S = [], cr = dinovalley_cr, tl = o.tail || 0, young = o.young;
  var T = dinovalley_tube([[-48, -66, 30], [-16, -76, 41], [24, -78, 44], [58, -73, 37], [84, -58, 21], [106, -42 - tl * 3, 11], [128, -27 - tl * 10, 5], [144, -20 - tl * 18, 1.4]], 6);
  S = S.concat(dinovalley_tleg(-8, 25, 62, C, C.trikeSh), dinovalley_tleg(40, 27, 66, C, C.trikeSh));
  S.push([[dinovalley_strip(T, 0, 7, 1, -1)], C.trike], [[dinovalley_strip(T, 0, 7, -1, function (u) { return -0.42 + 0.08 * Math.sin(u * 6); })], C.trikeSh], [[dinovalley_strip(T, 0.6, 5, 1, function (u) { return 0.84 - 0.05 * Math.sin(u * 5); })], C.trikeHi]);
  if (!young) S.push([dinovalley_bristles(T, [[0.9, -0.2, 34, 1.1], [1.3, -0.08, 28, 0.9], [1.9, -0.26, 40, 1.2], [2.3, -0.06, 30, 0.9], [2.8, -0.2, 34, 1.1], [3.4, -0.1, 26, 0.9], [1.6, 0.1, 20, 0.7], [2.7, 0.12, 22, 0.8]]), C.trikeSh], [dinovalley_bristles(T, [[1, 0.7, 36, 1], [1.8, 0.62, 44, 1.2], [2.6, 0.72, 34, 1], [1.4, 0.5, 26, 0.7], [2.9, 0.54, 28, 0.8]]), C.trikeHi]);
  S.push([[[1.5, 0.4, 5, 4], [2.1, 0.62, 4, 3], [2.4, 0.3, 6, 4], [3, 0.5, 4.5, 3.4], [3.4, 0.2, 5, 3.6], [3.9, 0.45, 3.4, 2.6]].map(function (q, k) { return dinovalley_spot(T, q[0], q[1], q[2], q[3], k); }), C.must]);
  S = S.concat(dinovalley_tleg(-26, 27, 62, C, C.trike, C.trikeSh), dinovalley_tleg(60, 31, 74, C, C.trike, C.trikeSh));
  var H = [];
  H.push([[cr([[8, 22], [20, 4], [24, -22], [14, -48], [-6, -61], [-29, -57], [-41, -39], [-38, -14], [-22, 8]], 5)], C.coralSh]);
  H.push([[[22, 0, 0.1], [23, -17, 0], [20, -34, -0.35], [10, -51, -0.8], [-5, -60, -1.35], [-21, -59, -1.8], [-35, -49, -2.4]].map(function (q) { return dinovalley_tf([-3, -5.4, 4.6, -0.6, -3, 4.6], q[0], q[1], 1, 1, q[2]); }), C.horn]);
  H.push([[cr([[4, 14], [14, 0], [17, -22], [9, -42], [-7, -53], [-26, -49], [-35, -35], [-31, -14], [-16, 6]], 5)], C.trikeHi]);
  H.push([[cr([[-2, -36], [6, -42], [11, -32], [7, -20], [0, -24]], 4), cr([[-22, -44], [-13, -46], [-10, -36], [-17, -31], [-24, -35]], 4)], C.skin]);
  if (!young) H.push([[dinovalley_poly([[-30, -30], [-40, -33], [-47, -44], [-43, -46], [-41, -44], [-38, -47], [-24, -34]])], C.hornSh]);
  H.push([[cr([[0, -4], [-8, -24], [-26, -32], [-44, -24], [-58, -10], [-72, 3], [-82, 15], [-81, 29], [-68, 27], [-58, 24], [-42, 28], [-22, 24], [-6, 14]], 5)], C.trike]);
  H.push([[cr([[-42, 28], [-22, 24], [-6, 14], [0, -4, 1], [-12, 8], [-28, 14], [-44, 16], [-56, 24, 1]], 5)], C.trikeSh]);
  H.push([[cr([[-66, 0, 1], [-76, 7], [-85, 16], [-84, 31, 1], [-75, 28], [-66, 25], [-64, 13]], 5)], C.hornSh]);
  H.push([young ? [cr([[-40, -21, 1], [-44, -30], [-49, -39, 1], [-38, -34], [-29, -27, 1]], 4), cr([[-61, -6, 1], [-65, -13, 1], [-55, -12, 1]], 3)] : [cr([[-40, -20, 1], [-50, -40], [-70, -58, 1], [-56, -42], [-28, -27, 1]], 5), cr([[-62, -5, 1], [-69, -20, 1], [-54, -13, 1]], 4)], C.horn]);
  H.push([[dinovalley_ln([[-66, 17, 0.8], [-54, 18, 1.2], [-44, 13, 1.2], [-38, 5, 0.5]], 4)], C.ink]);
  var L = o.lid || 0; H.push([[dinovalley_el(-34, -8, 5, 5 * (1 - L * 0.8), 0, 12)], C.inkD]); if (L < 0.5) H.push([[dinovalley_el(-36, -10, 1.6, 1.6, 0, 7)], C.white]); H.push([[dinovalley_ln([[-42, -7, 0.5], [-36, -14 + L * 8, 1.3], [-27, -6, 0.5]], 4)], C.ink]);
  return S.concat(dinovalley_tfs(H, -52, -72 + (young ? -4 : 0), young ? 1.24 : 1, young ? 1.24 : 1, (o.nod || 0))); }

// one of the herd, wading: 0, 0 is the water at its legs. kind 0 neck up, 1 drinking, 2 a calf, 3 neck low; lift 0..1 raises the head to call
var dinovalley_HERD = [
  [[-92, -150, 4.5], [-81, -158, 6], [-69, -153, 7], [-62, -132, 9], [-54, -106, 13], [-36, -78, 20], [-8, -62, 27], [26, -60, 28], [54, -64, 19], [80, -56, 9], [104, -42, 4.5], [126, -34, 1.5]],
  [[-118, -8, 4], [-112, -20, 5.4], [-101, -42, 7.4], [-82, -62, 10], [-64, -72, 13], [-38, -74, 20], [-8, -62, 27], [26, -60, 28], [54, -64, 19], [80, -56, 9], [104, -42, 4.5], [126, -30, 1.5]],
  [[-46, -82, 4.4], [-39, -88, 5], [-31, -84, 5.4], [-27, -70, 7], [-22, -56, 9], [-12, -43, 13], [2, -36, 16], [20, -36, 16], [37, -38, 10], [52, -32, 5], [68, -24, 2.4], [78, -20, 1]],
  [[-126, -106, 4.5], [-116, -115, 6], [-102, -112, 7], [-86, -101, 9], [-66, -88, 13], [-38, -74, 20], [-8, -62, 27], [26, -60, 28], [54, -64, 19], [80, -56, 9], [104, -40, 4.5], [126, -28, 1.5]]];
function dinovalley_wader(kind, col, sh, sway, lift, st) { lift = lift || 0; st = st || 0; var B = dinovalley_HERD[kind], U = dinovalley_HERD[0], P = B.map(function (p, i) { var w = i < 6 ? Math.pow((6 - i) / 6, 1.5) : 0, x = p[0], y = p[1]; if (kind === 1 || kind === 3) { x += (U[i][0] - x) * lift; y += (U[i][1] - y) * lift; } else y -= lift * w * 12; return [x + (sway || 0) * w * 7, y, p[2]]; });
  var T = dinovalley_tube(P, 4), h = kind === 2 ? 0.66 : 1, a0 = kind === 1 ? -0.95 : kind === 3 ? 0.02 : -0.06, a = a0 + (0.42 - a0) * lift, lg = function (x, w, s) { s = Math.sin(st + s) * w * 0.45 * (st ? 1 : 0); return dinovalley_poly([[x - w, -50 * h], [x + w * 1.1, -50 * h], [x + w * 0.8 + s * 0.6, -20 * h], [x + w * 0.9 + s, 1], [x - w * 0.9 + s, 1], [x - w * 0.7 + s * 0.6, -22 * h]]); };
  var hd = dinovalley_tf(dinovalley_cr([[7, -4], [-1, -8], [-8, -7], [-14, -3], [-21, -1], [-21, 3], [-10, 5], [2, 5], [8, 3]], 3), T.x[0], T.y[0], h, h, a);
  return [[kind === 2 ? [lg(4, 5, 0), lg(27, 5, 3)] : [lg(-4, 8, 0), lg(48, 9, 3)], sh], [[dinovalley_strip(T, 0, T.m, 1, -1), hd].concat(kind === 2 ? [lg(-5, 5, 3), lg(18, 5.5, 0)] : [lg(-20, 9, 3), lg(32, 10, 0)]), col], [[dinovalley_strip(T, 4, T.m, -1, function (u) { return -0.25 + 0.12 * Math.sin(u * 3); })], sh]]; }
// its broken mirror picture in the water
function dinovalley_wake(w, k) { var o = []; [[-0.56, 0.5, 2, 2.2], [-0.4, 0.24, 7, 2.4], [0.32, 0.62, 8, 1.6], [-0.5, -0.1, 13, 1.8], [0.02, 0.4, 14, 1.5], [-0.34, -0.12, 20, 1.3]].forEach(function (q, i) { var s = Math.sin(k + i * 1.9) * 0.05; o.push(dinovalley_poly([[(q[0] + s) * w, q[2] + 0.6], [(q[0] + q[1]) / 2 * w, q[2] - q[3] * 0.4], [(q[1] + s) * w, q[2]], [(q[0] * 0.3 + q[1] * 0.7) * w, q[2] + q[3]], [(q[0] * 0.8 + q[1] * 0.2) * w, q[2] + q[3] * 0.9]])); }); return o; }

// a pterosaur seen from below and one side, gliding to the left; f -1 .. 1 is the beat of its wings
function dinovalley_ptero(C, f) { var S = [], cr = dinovalley_cr, w = function (P, s) { return P.map(function (p) { var d = Math.abs(p[0]) / 120; return [p[0] * (1 - 0.08 * Math.abs(f)), p[1] - f * s * d * d * 58 - f * s * d * 10, p[2]]; }); };
  S.push([[cr(w([[4, -4, 1], [-10, -26], [-24, -40], [-58, -56], [-96, -60, 1], [-66, -44], [-44, -26], [-26, -8], [-6, 6]], 1), 5)], C.wingSh]);
  S.push([[cr([[-14, -6], [2, -9], [18, -4], [34, 4], [46, 12, 1], [30, 11], [10, 9], [-8, 6]], 5), dinovalley_poly([[34, 6], [54, 10], [52, 13], [34, 9]])], C.wing]);
  S.push([[cr(w([[-6, -4, 1], [10, -24], [28, -34], [70, -42], [128, -30, 1], [92, -24], [70, -8], [52, -4], [42, 6], [20, 8]], 1), 5)], C.wing]);
  S.push([[cr(w([[-6, -4, 1], [10, -24], [28, -34], [70, -42], [128, -30, 1], [74, -35], [32, -27], [12, -14]], 1), 5)], C.trikeHi]);
  S.push([[dinovalley_ln([[-10, -2, 5], [-22, -8, 4], [-30, -10, 4]], 4), cr([[-26, -16], [-38, -16], [-54, -8], [-78, 0, 1], [-54, 0], [-38, -2], [-27, -4]], 5)], C.buff]);
  S.push([[cr([[-30, -15, 1], [-20, -24], [-4, -32, 1], [-14, -18], [-25, -8]], 5)], C.coral], [[dinovalley_el(-36, -10, 1.8, 1.8, 0, 8)], C.inkD]);
  return S; }

// ---------- plants, each a real kind that grew with these animals ----------
// a ginkgo leaf: a fan with a split, on its stalk; 0,0 is where the stalk leaves the twig, r long. kind 0..2
function dinovalley_fan(r, kind, h) { var o = [-r * 0.012 - 0.4, 0, -r * 0.02 - 0.5, r * 0.6], n = 10, i, w = 0.84 + h * 0.26, split = kind === 1 ? 0.52 : kind === 2 ? 0.86 : 0.68; for (i = 0; i <= n; i++) { var a = -(i / n - 0.5) * 2 * w, q = i === 5 ? split : (1 - 0.09 * Math.abs(Math.sin(i * 2.7 + h * 9))) * (i === 0 || i === n ? 0.86 : 1) * (i === 4 || i === 6 ? 1.04 : 1); o.push(Math.sin(a) * r * 0.92 * q, r * 0.55 + Math.cos(a) * r * q * 0.72); } o.push(r * 0.02 + 0.5, r * 0.6, r * 0.012 + 0.4, 0); return o; }
// a spray of them hanging from a spur: [x, y, size, angle, kind, seed, colour]
function dinovalley_spray(x, y, r, n, a0, rnd) { var L = []; for (var i = 0; i < n; i++) { var a = a0 + (i - (n - 1) / 2) * (0.86 + rnd() * 0.24) + (rnd() - 0.5) * 0.3, s = r * (0.72 + rnd() * 0.44); L.push([x + (i - (n - 1) / 2) * r * 0.16, y + rnd() * r * 0.12, s, a, Math.floor(rnd() * 3), rnd(), rnd() < 0.42 ? 'mustHi' : 'must']); } return L; }
function dinovalley_leafS(l, C, da) { var r = l[2], p = dinovalley_fan(r, l[4], l[5]), a = l[3] + (da || 0), f = function (q) { return dinovalley_tf(q, l[0], l[1], 1, 1, a); }, S = [[[f(p)], C[l[6]]]], half = [0, r * 0.58]; for (var i = 14; i < 26; i++) half.push(p[i]);
  S.push([[f(half)], C.mustSh]); if (r > 17) { var v = [[0.3, 0.98], [0.52, 0.84], [0.12, 1]][l[4]]; S.push([[f([0, r * 0.6, r * v[0], r * (0.24 + v[1]), r * v[0] + r * 0.035, r * (0.22 + v[1])])], l[6] === 'must' ? C.mustSh : C.must]); } return S; }
// horsetail: jointed stems, a dark toothed collar at every joint, thin whorls or a cone on top. q [x, y foot, height, lean, whorls 0/1]
function dinovalley_horsetail(q, C, bend) { var x = q[0], y = q[1], h = q[2], S = [], w = h * 0.021 + 1.6, n = Math.max(4, Math.round(h / 34)), st = [], col = [], wh = [], hi = [], i, k, at = function (u) { return [x + (q[3] + (bend || 0)) * h * u * u, y - h * u]; };
  for (i = 0; i < n; i++) { var u0 = Math.pow(i / n, 0.93), u1 = Math.pow((i + 1) / n, 0.93), a = at(u0), b = at(u1), w0 = w * (1 - 0.55 * u0), w1 = w * (1 - 0.55 * u1); st.push([a[0] - w0, a[1], b[0] - w1 * 0.9, b[1], b[0] + w1 * 0.9, b[1], a[0] + w0, a[1]]); hi.push([a[0] + w0 * 0.35, a[1], b[0] + w1 * 0.3, b[1], b[0] + w1 * 0.9, b[1], a[0] + w0, a[1]]);
    if (i) col.push([a[0] - w0 * 1.15, a[1] + w0 * 1.4, a[0] - w0 * 1.3, a[1] - w0 * 1.3, a[0] - w0 * 0.6, a[1] - w0 * 0.4, a[0], a[1] - w0 * 1.7, a[0] + w0 * 0.6, a[1] - w0 * 0.4, a[0] + w0 * 1.3, a[1] - w0 * 1.3, a[0] + w0 * 1.15, a[1] + w0 * 1.4]);
    if (q[4] && i > 1) { var L = h * 0.17 * (1 - u0 * 0.72); for (k = -3; k <= 3; k++) { if (!k) continue; var g = k / 3; wh.push([a[0] + g * w0, a[1], a[0] + g * L * 0.6, a[1] - L * 0.16 - 1, a[0] + g * L * (1.02 - 0.08 * (i % 3)), a[1] - L * (0.62 - 0.36 * Math.abs(g)), a[0] + g * L * 0.6, a[1] - L * 0.16 + 1.2]); } } }
  var tp = at(1), wt = w * 0.95; S.push([wh, C.greenSh], [st, C.green], [hi, C.greenHi], [col, C.ink]);
  S.push([[q[4] ? dinovalley_poly([[tp[0] - wt * 0.4, tp[1] + 1], [tp[0] + 1, tp[1] - wt * 3], [tp[0] + wt * 0.4, tp[1] + 1]]) : dinovalley_cr([[tp[0] - wt, tp[1] + 1], [tp[0] - wt * 0.9, tp[1] - wt * 2.4], [tp[0], tp[1] - wt * 4], [tp[0] + wt, tp[1] - wt * 2.2], [tp[0] + wt, tp[1] + 1]], 4)], q[4] ? C.green : C.barkHi]); return S; }
// a pinnate frond: a rib curving from (x, y), L long, starting at angle a and curling by b; leaflets both sides, a few missing
function dinovalley_frond(x, y, L, a, b, w, col, rib, h) { var P = [], i, n = 7, ax = x, ay = y, lf = [], st = L / n; for (i = 0; i <= n; i++) { P.push([ax, ay, Math.max(0.5, L * 0.011 * (1 - i / n) + 0.5)]); var g = a + b * Math.pow(i / n, 1.3); ax += Math.cos(g) * st; ay += Math.sin(g) * st; }
  var T = dinovalley_tube(P, 5), m = Math.round(L / (w * 0.36 + 1)); for (i = 1; i < m; i++) { var u = i / m, k = Math.floor(u * (T.n - 1)), sz = w * Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.88)), 0.62) * (0.92 + 0.12 * Math.sin(i * 3.1 + h)), tx = -T.ny[k], ty = T.nx[k];
    [-1, 1].forEach(function (s) { if (Math.sin(i * 12.9 + s * 4 + h * 7) > 0.93) return; var nx = T.nx[k] * s, ny = T.ny[k] * s, lx = nx * 0.86 + tx * 0.52, ly = ny * 0.86 + ty * 0.52, bw = sz * 0.16 + 0.8; lf.push([T.x[k], T.y[k], T.x[k] + lx * sz * 0.5 - tx * bw, T.y[k] + ly * sz * 0.5 - ty * bw, T.x[k] + lx * sz, T.y[k] + ly * sz, T.x[k] + lx * sz * 0.4 + tx * bw, T.y[k] + ly * sz * 0.4 + ty * bw]); }); }
  return [[lf, col], [[dinovalley_ln(P, 4)], rib]]; }
// a monkey puzzle: a bare ringed trunk, then whorls of scaly ropes that go out level and turn up at the tips; s about its height
function dinovalley_puzzle(x, y, s, C, rnd, far) { var S = [], lean = (rnd() - 0.5) * 0.09, i, k, z, R = [], B = [], nw = far ? 4 : 5, at = function (h) { return x + lean * s * h * h; };
  S.push([[dinovalley_ln([[x, y, s * 0.022], [at(0.45), y - s * 0.45, s * 0.015], [at(0.95), y - s * 0.95, s * 0.005]], 4)], far ? C.shoreDk : C.bark]);
  if (!far) { var ring = []; for (i = 0; i < 9; i++) { var h = 0.06 + i * 0.062 + rnd() * 0.02; ring.push(dinovalley_poly([[at(h) + s * 0.017, y - h * s], [at(h) - s * 0.008, y - h * s + s * 0.008], [at(h) + s * 0.016, y - h * s + s * 0.006]])); } S.push([ring, C.barkHi]); }
  for (i = 0; i < nw; i++) { var hh = 0.62 + i * 0.34 / nw + rnd() * 0.02, L0 = s * (0.4 - 0.27 * Math.pow(i / (nw - 1), 1.4)); [-1, 1, -0.55, 0.5].forEach(function (g, j) { if (far && j > 1 && i % 2) return; if (rnd() < 0.12) return; var L = L0 * Math.abs(g) * (0.82 + rnd() * 0.3), d = g < 0 ? -1 : 1, y0 = y - hh * s, dr = s * (0.02 + 0.02 * rnd()) * (1 - i / nw), up = s * (0.05 + rnd() * 0.05) + L * 0.18;
      var T = dinovalley_tube([[at(hh), y0, s * 0.008], [at(hh) + d * L * 0.45, y0 + dr, s * 0.012], [at(hh) + d * L * 0.86, y0 - up * 0.35, s * 0.013], [at(hh) + d * L * 1.02, y0 - up, s * 0.004]], far ? 3 : 6), o = [];
      for (k = 0; k < T.n; k++) { z = T.r[k] * (k % 2 ? 1.8 : 0.8); o.push(T.x[k] + T.nx[k] * z, T.y[k] + T.ny[k] * z); } for (k = T.n - 1; k >= 0; k--) { z = T.r[k] * (k % 2 ? 0.8 : 1.8); o.push(T.x[k] - T.nx[k] * z, T.y[k] - T.ny[k] * z); } (j > 1 ? B : R).push(o); }); }
  S.push([R, far ? C.shoreDk : C.greenSh], [B, far ? C.shoreDk : C.green]); return S; }
// a cycad: a stump of old leaf scars, stiff fronds, a cone sitting in the middle
function dinovalley_cycad(x, y, s, C, rnd) { var S = [], i, sc = []; S.push([[dinovalley_cr([[x - s * 0.13, y], [x - s * 0.15, y - s * 0.2], [x - s * 0.1, y - s * 0.38], [x + s * 0.1, y - s * 0.38], [x + s * 0.14, y - s * 0.18], [x + s * 0.12, y]], 4)], C.bark]);
  for (i = 0; i < 11; i++) { var cx = x + (-0.1 + 0.1 * (i % 3) + (Math.floor(i / 3) % 2) * 0.05 - 0.02) * s, cy = y - (0.05 + Math.floor(i / 3) * 0.09) * s; sc.push(dinovalley_poly([[cx - s * 0.025, cy], [cx, cy - s * 0.03], [cx + s * 0.025, cy], [cx, cy + s * 0.012]])); } S.push([sc, C.barkHi]);
  [[-2.95, 0.55, 0], [-2.62, 0.5, 1], [-0.2, -0.55, 0], [-0.55, -0.5, 1], [-2.2, 0.36, 0], [-0.95, -0.34, 0], [-1.86, 0.2, 1], [-1.3, -0.2, 1]].forEach(function (q, k) { S = S.concat(dinovalley_frond(x, y - s * 0.36, s * (0.72 + rnd() * 0.16), q[0], -q[1] * 1.3, s * 0.13, q[2] ? C.green : C.greenSh, q[2] ? C.greenHi : C.green, k)); });
  S.push([[dinovalley_cr([[x - s * 0.055, y - s * 0.36], [x - s * 0.06, y - s * 0.5], [x, y - s * 0.6], [x + s * 0.06, y - s * 0.49], [x + s * 0.05, y - s * 0.36]], 4)], C.coralSh]); return S; }
// a magnolia flower half open, s across
function dinovalley_bloom(x, y, s, a, C) { var f = function (P) { return dinovalley_tf(dinovalley_cr(P, 5), x, y, s, s, a); };
  return [[[f([[-0.1, 0.2], [-0.5, -0.05], [-0.58, -0.5], [-0.3, -0.42], [0, -0.1]]), f([[0.1, 0.2], [0.44, 0.02], [0.62, -0.38], [0.36, -0.4], [0.05, -0.1]])], C.pinkSh], [[f([[-0.05, 0.22], [-0.26, -0.1], [-0.18, -0.66], [0.02, -0.72], [0.2, -0.36], [0.16, 0.06]])], C.pink], [[f([[-0.05, 0.24], [-0.4, 0.1], [-0.52, -0.22], [-0.3, -0.2], [-0.02, 0.02]]), f([[0.05, 0.24], [0.34, 0.16], [0.5, -0.12], [0.28, -0.16], [0.04, 0.04]])], C.buff], [[f([[0.12, 0.2, 1], [0.34, 0.16], [0.5, -0.12, 1], [0.32, 0.02]])], C.pink], [[f([[-0.06, 0.2], [0.06, 0.2], [0.05, 0.36], [-0.04, 0.36]])], C.greenSh]]; }
function dinovalley_mleaf(x, y, L, a, C, dk) { var f = function (P) { return dinovalley_tf(dinovalley_cr(P, 5), x, y, L, L, a); }; return [[[f([[0, 0, 1], [0.3, -0.17], [0.7, -0.17], [1, 0, 1], [0.68, 0.16], [0.28, 0.15]])], dk ? C.greenDk : C.greenSh], [[f([[0, 0, 1], [0.3, -0.17], [0.7, -0.17], [1, 0, 1], [0.6, -0.01]])], dk ? C.greenSh : C.green]]; }

// ---------- the nest ----------
// an egg standing on 0,0, about 72 tall, the shade on its left. k picks its speckles; o: {crack, eye -1..1, lid}
function dinovalley_egg(C, k, o) { o = o || {}; var cr = dinovalley_cr, S = [], sp = [], i, r = SR(91 + k * 17), E0 = [[-30, -28], [-27, -51], [-13, -68], [1, -72], [15, -67], [28, -49], [31, -27], [20, -7], [0, 0], [-19, -6]];
  S.push([[cr(E0, 5)], C.egg], [[cr([[-1, -72, 1], [-13, -68], [-27, -51], [-30, -28], [-19, -6], [0, 0], [17, -5, 1], [-6, -12], [-17, -29], [-15, -52]], 5)], C.eggSh]);
  for (i = 0; i < 17; i++) { var y = -8 - r() * 58, w = 27 * Math.sqrt(Math.max(0.05, 1 - Math.pow((y + 32) / 42, 2))), x = (r() - 0.5) * 2 * w * 0.86, q = 1.2 + Math.pow(r(), 2) * 4.4; sp.push(dinovalley_cr([[x - q, y], [x - q * 0.2, y - q * 0.8], [x + q, y - q * 0.2], [x + q * 0.3, y + q * 0.7]], 3)); }
  S.push([sp.slice(0, 10), k % 2 ? C.coral : C.skin], [sp.slice(10), k % 2 ? C.coralSh : C.skinSh]);
  if (o.crack) { S.push([[dinovalley_poly([[-16, -52], [-8, -45], [-4, -52], [5, -46], [11, -52], [15, -38], [8, -32], [2, -36], [-6, -30], [-13, -37]])], C.inkD]);
    S.push([[dinovalley_el(-0.5, -42, 7.6, 7, 0, 14)], C.eyeP]); if ((o.lid || 0) < 0.8) S.push([[dinovalley_el(-0.8 + (o.eye || 0) * 2.4, -41.6, 5, 5.6, 0, 12)], C.inkD], [[dinovalley_el(-2.6 + (o.eye || 0) * 2.4, -43.8, 1.6, 1.6, 0, 7)], C.white]); else S.push([[dinovalley_el(-0.5, -42.4, 8, 7.4, 0, 14)], C.skinHi], [[dinovalley_ln([[-7, -41, 0.5], [0, -38, 1.4], [7, -41, 0.5]], 4)], C.inkD]);
    S.push([[dinovalley_poly([[11, -52], [16, -60], [14, -66], [18, -60], [13, -51]]), dinovalley_poly([[-13, -37], [-19, -32], [-18, -26], [-21, -33], [-15, -38]])], C.inkD]); }
  return S; }
// the nest's back rim, and the front one that the eggs sit behind; w is half its width
function dinovalley_nest(w, C, front, rnd) { var S = [], o = [], i, u, tw = [], hi = [], n = 26; for (i = 0; i <= n; i++) { u = i / n * 2 - 1; o.push([u * w * (1 + (rnd() - 0.5) * 0.02), front ? -w * 0.1 + w * 0.13 * (1 - u * u) - (rnd() * 0.055) * w : -w * 0.2 - w * 0.12 * (1 - u * u) - rnd() * 0.05 * w]); }
  if (front) o.push([w * 1.08, w * 0.12], [w * 0.8, w * 0.29], [w * 0.2, w * 0.36], [-w * 0.4, w * 0.35], [-w * 0.9, w * 0.26], [-w * 1.1, w * 0.1]); else o.push([w, w * 0.06], [-w, w * 0.06]);
  S.push([[dinovalley_poly(o)], front ? C.earthHi : C.earthDk]);
  for (i = 0; i < (front ? 30 : 9); i++) { u = rnd() * 2 - 1; var x = u * w * 0.98, y = front ? w * (0.03 + rnd() * 0.24) * (1 - 0.3 * u * u) : -w * 0.18 - w * 0.1 * (1 - u * u), L = w * (0.14 + rnd() * 0.24), a = (front ? 0.24 : 0.5) * (rnd() - 0.5) * 2 - u * (front ? 0.22 : 0); (i % 3 ? tw : hi).push(dinovalley_ln([[x - L * Math.cos(a), y - L * Math.sin(a), 0.6], [x, y - w * 0.012, w * 0.013 + 0.5], [x + L * Math.cos(a), y + L * Math.sin(a), 0.5]], 3)); }
  S.push([tw, C.earthDk], [hi, C.landSh]); return S; }
// a hatchling long-neck standing up in its egg: up 0..1 how far out. Returns its shapes, and where the top of its shell sits: [x, y, turn]
function dinovalley_hatch(C, k, up, o) { var S = [], y = -34 * up, hc = {}, q, s = o.sway || 0; for (q in C) hc[q] = C[q]; hc.skin = C.skinHi; hc.skinSh = C.skin; hc.skinHi = C.buff; if (k % 2) hc.coral = C.must;
  var T = dinovalley_tube([[-4 + s * 4, -52 + y, 11], [2 + s * 2, -40 + y * 0.9, 12], [4, -24 + y * 0.5, 17], [3, -8, 21]], 5), a = 0.04 + s * 0.1 + (o.jaw || 0) * 0.24;
  S.push([[dinovalley_strip(T, 0, 3, 1, -1)], hc.skin], [[dinovalley_strip(T, 0, 3, -0.35, -1)], C.buff], [[dinovalley_stripe(T, 0.6, 3, 0.2, 2), dinovalley_stripe(T, 1.3, 3.4, 0.35, 2)], hc.coral]);
  return {S: S.concat(dinovalley_tfs(dinovalley_head(hc, o.jaw || 0, o.lid || 0, 0), T.x[0], T.y[0] - 2, 0.42, 0.42, a)), cap: [T.x[0] - 7, T.y[0] - 17, a]}; }
var dinovalley_ZIG = [[-34, -38], [-22, -44], [-14, -35], [-4, -45], [6, -36], [15, -46], [23, -37], [36, -43]];

// ---------- small life ----------
// a dragonfly from above, all four wings out, looking left; b -1..1 is the beat of its wings
function dinovalley_fly(C, b) { var k = 0.72 + 0.28 * Math.abs(b), w = function (P, s) { return dinovalley_cr(P.map(function (p) { return [p[0], p[1] * s, p[2]]; }), 4); }, F = [[-7, -2, 1], [-16, -20], [-15, -46], [-7, -48], [-1, -24], [-2, -2, 1]], B = [[-1, -2, 1], [0, -20], [8, -42], [17, -42], [13, -18], [4, -2, 1]];
  return [[[w(F, k), w(B, k), w(F, -k * 0.8), w(B, -k * 0.8)], C.lakeLn], [[w([[-7, -2, 1], [-16, -20], [-15, -46], [-13, -22], [-5, -2, 1]], k), w([[-1, -2, 1], [0, -20], [8, -42], [3, -19], [1, -2, 1]], k)], C.barkHi], [[dinovalley_ln([[-14, 0, 3.6], [-5, 0, 4.4], [5, 0, 3.4], [24, 1, 1.9], [48, 2, 1.6], [53, 2, 0.8]], 4), dinovalley_el(-17, 0, 4, 4.4, 0, 10)], C.coralSh], [[dinovalley_el(-18.6, -2.4, 2, 2.2, 0, 8), dinovalley_el(-18.6, 2.4, 2, 2.2, 0, 8)], C.inkD]]; }
// a shrew-sized mammal keeping well out of it, looking left
function dinovalley_shrew(C) { return [[[dinovalley_ln([[14, -5, 1.5], [24, -3, 1.1], [32, -8, 0.8], [38, -7, 0.4]], 4), dinovalley_cr([[-20, -5, 1], [-12, -11], [-4, -15], [8, -15], [17, -8], [15, -1], [-6, 0], [-12, -3]], 5)], C.barkDk], [[dinovalley_el(-3, -15, 3.4, 3.8, 0.2, 10)], C.barkHi], [[dinovalley_el(-11.5, -7.4, 1.1, 1.1, 0, 7)], C.white]]; }

// ---------- where everything stands, for a computer (1200 x 800, everything measured from the bottom right corner) and a phone (390 x 844) ----------
var dinovalley_LAY = {
  desk: {w: 1200, h: 800, y0: 772, hz: 450, sun: [772, 186, 90],
    mesas: [[70, 336, 452, 286, 0], [452, 596, 452, 372, 1]], fall: [262, 300, 452], trees: [[24, 456, 74], [372, 456, 112], [401, 455, 62], [585, 455, 150], [660, 456, 58]], waders: [[640, 512, 0.8, 0, 1], [742, 506, 0.6, 2, 0], [512, 522, 0.62, 3, 0], [392, 502, 0.46, 1, 0]],
    shore: [[-40, 560], [120, 568], [300, 556], [420, 572], [560, 584], [700, 578], [860, 590], [1000, 580], [1240, 592]], trikes: [[196, 604, 0.62, 1, 0.12], [262, 612, 0.86, 0, 0.2], [372, 628, 0.6, 1, -0.06]], cycad: [856, 640, 118], puzzle: null,
    nest: [404, 716, 150], eggs: [[-96, 0, -0.3], [-40, 1, -0.07], [18, 2, 0.08, 1], [76, 3, 0.26]], eggS: 1, calf: [668, 758, 1.14], prints: [[822, 786, 26], [768, 756, 24], [806, 726, 21], [762, 700, 19], [790, 676, 17], [752, 655, 15], [774, 636, 13], [748, 619, 11], [764, 604, 9]],
    tails: [[150, 806, 262, 0.05, 1], [196, 812, 196, -0.05, 0], [116, 808, 176, -0.1, 0], [222, 806, 118, 0.12, 1]], trunk: [[70, 716, 38], [62, 620, 29], [70, 470, 25], [58, 300, 24], [66, 120, 21], [52, -60, 19]], limb: [[62, 232, 13], [130, 168, 10], [228, 150, 7.5], [318, 158, 5], [386, 146, 2.4]], limb2: [[58, 92, 11], [120, 44, 8], [206, 22, 5], [280, 30, 2.4]],
    sprays: [[126, 176, 38, 3, 0.25], [190, 158, 34, 3, -0.1], [250, 156, 40, 3, 0.2], [312, 160, 32, 3, -0.2], [356, 154, 30, 2, 0.5], [110, 56, 40, 3, 0.1], [172, 34, 36, 3, -0.2], [236, 28, 40, 3, 0.15], [284, 34, 30, 2, -0.3], [34, 330, 30, 3, 1.1], [20, 120, 38, 3, 0.4]], bare: [[380, 149], [362, 153], [340, 158]],
    bloom: [[1108, 704, 92, -0.25], [1176, 640, 70, 0.3]], fly: [514, 582], ptero: [[1046, 118, 0.92], [628, 326, 0.34]], clouds: [[950, 214, 1], [186, 232, 0.7]], flies: [[246, 566, 2.6], [150, 520, 2.1], [330, 668, 2.4], [548, 640, 2.8], [498, 566, 1.9], [712, 610, 2.5], [842, 556, 2.2], [896, 676, 2.7], [1072, 610, 2.3], [610, 690, 2], [84, 756, 2.3], [776, 742, 2.1]], shrew: [560, 780, 0.9], earth: [[-40, 742], [60, 728], [170, 742], [300, 768], [420, 786], [560, 792], [700, 812]], earthR: [[930, 812], [1010, 790], [1090, 772], [1240, 752]], fr: 1},
  phone: {w: 390, h: 844, y0: 772, hz: 486, sun: [272, 236, 58],
    mesas: [[-30, 104, 488, 372, 0], [262, 420, 488, 330, 1]], fall: [70, 380, 488], trees: [[118, 490, 60], [6, 489, 44]], waders: [[92, 548, 0.5, 0, 1], [36, 528, 0.32, 2, 0], [20, 560, 0.4, 3, 0]],
    shore: [[-20, 594], [60, 602], [140, 596], [230, 606], [420, 600]], trikes: [[96, 668, 0.56, 0, 0.18], [24, 676, 0.4, 1, 0.1]], cycad: null, puzzle: null,
    nest: [112, 786, 92], eggs: [[-92, 0, -0.3], [-36, 1, -0.07], [22, 2, 0.08, 1], [80, 3, 0.26]], eggS: 0.62, calf: [318, 822, 0.8], prints: [[214, 812, 17], [186, 790, 0], [206, 768, 12], [184, 742, 11], [198, 716, 9], [178, 694, 8], [190, 672, 7], [174, 654, 6]],
    tails: [[14, 850, 150, 0.04, 1], [40, 852, 92, -0.06, 0], [-2, 850, 110, 0.05, 0]], trunk: null, limb: [[-190, -10, 15], [-24, 34, 11], [34, 50, 8], [92, 44, 5.5], [152, 54, 3.4], [190, 46, 1.6]], limb2: [[30, 50, 5], [26, 72, 3.4], [6, 100, 1.8]],
    sprays: [[8, 100, 26, 2, 0.35], [44, 54, 24, 2, -0.35], [98, 50, 37, 3, 0.2], [128, 54, 23, 1, 0.5], [180, 50, 29, 3, -0.2]], bare: [],
    bloom: null, fly: [186, 704], ptero: [[318, 128, 0.52], [250, 330, 0.2]], clouds: [[262, 282, 0.4]], flies: [[40, 640, 1.7], [128, 690, 1.9], [22, 728, 1.5], [176, 716, 1.6], [240, 676, 1.8], [330, 690, 1.7], [150, 634, 1.4], [312, 744, 1.6], [90, 572, 1.4]], shrew: [222, 834, 0.7], earth: [[-20, 800], [60, 806], [150, 822], [240, 834], [320, 850]], earthR: null, fr: 0.62}
};
// a cloud: one long brushed shape, torn at one end
function dinovalley_cloud(k, C) { var P = k ? [[-120, 6, 1], [-70, -2], [-34, -16], [6, -22], [30, -12], [64, -14], [92, -3], [150, 0, 1], [96, 7], [40, 9], [-20, 13], [-64, 9]] : [[-190, 10, 1], [-120, 2], [-92, -14], [-44, -20], [-20, -36], [34, -40], [64, -24], [104, -26], [128, -10], [188, -8], [236, 2, 1], [150, 8], [120, 16], [40, 13], [-30, 22], [-96, 14]];
  return [[[dinovalley_cr(P, 6)], C.cloud], [k ? [dinovalley_cr([[-70, 5, 1], [-10, -3], [46, -1], [96, 3, 1], [40, 9], [-20, 13]], 5)] : [dinovalley_cr([[-96, 10, 1], [-30, -2], [30, 2], [70, -6], [150, 4, 1], [120, 16], [40, 13], [-30, 22], [-86, 15]], 5), dinovalley_poly([[-150, 20], [-104, 17], [-50, 24], [-110, 23]]), dinovalley_poly([[140, 18], [200, 12], [250, 15], [190, 19]])], C.cloudSh]]; }
// the shadow something w wide and h long throws on the ground, away from the sun behind it
function dinovalley_shadow(x, y, w, h, L) { var dx = x - L.sun[0], dy = Math.max(40, y - L.hz), l = Math.sqrt(dx * dx + dy * dy), vx = dx / l * h, vy = dy / l * h * 0.5; return dinovalley_cr([[x - w / 2, y - 3], [x + w / 2, y - 3], [x + w * 0.56 + vx * 0.5, y + vy * 0.5], [x + w * 0.36 + vx, y + vy], [x - w * 0.3 + vx * 1.06, y + vy * 1.02], [x - w * 0.56 + vx * 0.5, y + vy * 0.55]], 5); }
function dinovalley_hill(P, L, bottom) { var o = P.map(function (p) { return [p[0], p[1]]; }); o.unshift([L.x0 - 60, P[0][1]]); var c = [], T = dinovalley_tube(o.map(function (p) { return [p[0], p[1], 0]; }), 8), i; for (i = 0; i < T.n; i++) c.push(T.x[i], T.y[i] + 1.3 * Math.sin(i * 1.7) + 0.9 * Math.sin(i * 4.1)); c.push(o[o.length - 1][0], bottom, L.x0 - 60, bottom); return c; }
// dry brush along an edge: strokes that run out of ink
function dinovalley_dry(P, L, n, len, w, dy, rnd) { var T = dinovalley_tube([[L.x0 - 60, P[0][1], 0]].concat(P.map(function (p) { return [p[0], p[1], 0]; })), 8), o = []; for (var i = 0; i < n; i++) { var k = Math.floor(rnd() * (T.n - 2)), x = T.x[k], y = T.y[k] + dy * Math.pow(rnd(), 1.5) + (dy > 0 ? 1 : -1), a = Math.atan2(T.y[k + 1] - T.y[k], T.x[k + 1] - T.x[k]) + (rnd() - 0.5) * 0.08, l = len * (0.4 + rnd()), h = w * (0.5 + rnd()); o.push(dinovalley_tf([0, 0, l * 0.3, -h, l * 0.8, -h * 0.5, l, 0, l * 0.6, h * 0.7, l * 0.2, h * 0.5], x, y, 1, 1, a)); } return o; }
// a table rock: x0..x1 at its foot, top at yt; the sun is to its right, so the shade is cut in from the left
function dinovalley_mesa(q, C, rnd) { var x0 = q[0], x1 = q[1], yb = q[2], yt = q[3], far = q[4], w = x1 - x0, h = yb - yt, P = [[-0.02, 1], [0.07, 0.86], [0.1, 0.66], [0.15, 0.62], [0.16, 0.34], [0.2, 0.3], [0.21, 0.09], [0.25, 0.03], [0.42, 0], [0.6, 0.02], [0.63, 0.07], [0.78, 0.09], [0.8, 0.3], [0.84, 0.36], [0.86, 0.6], [0.92, 0.68], [0.95, 0.88], [1.03, 1]].map(function (p) { return [x0 + (p[0] + (rnd() - 0.5) * 0.014) * w, yt + (p[1] + (rnd() - 0.5) * 0.02) * h]; });
  var f = function (Q) { return dinovalley_poly(Q.map(function (p) { return [x0 + p[0] * w, yt + p[1] * h]; })); }, S = [[[dinovalley_poly(P)], far ? C.mesaFar : C.mesa]];
  S.push([[f([[-0.02, 1], [0.07, 0.86], [0.1, 0.66], [0.15, 0.62], [0.16, 0.34], [0.2, 0.3], [0.21, 0.09], [0.25, 0.03], [0.34, 0.015], [0.31, 0.12], [0.33, 0.34], [0.28, 0.4], [0.3, 0.63], [0.23, 0.7], [0.24, 0.86], [0.18, 1]]), f([[0.44, 0.03], [0.47, 0.03], [0.46, 0.3], [0.49, 0.42], [0.47, 0.7], [0.43, 0.5]]), f([[0.63, 0.07], [0.67, 0.08], [0.655, 0.32], [0.69, 0.44], [0.66, 0.66], [0.63, 0.4]]), f([[0.8, 0.3], [0.84, 0.36], [0.86, 0.6], [0.92, 0.68], [0.83, 0.66], [0.81, 0.46]])], far ? C.mesaFarSh : C.mesaSh]);
  if (!far) { var ln = []; for (var i = 0; i < 13; i++) { var u = 0.3 + rnd() * 0.42, v = [0.14, 0.17, 0.44, 0.47, 0.5, 0.76, 0.8][i % 7] + rnd() * 0.02, l = Math.min(0.06 + rnd() * 0.14, (v < 0.33 ? 0.76 : v < 0.7 ? 0.81 : 0.9) - u); ln.push(f([[u, v], [u + l * 0.5, v - 0.01], [u + l, v + 0.004], [u + l * 0.5, v + 0.012]])); } S.push([ln, C.mesaLn]); } return S; }
function dinovalley_flow(q, C, k) { var x = q[0], y0 = q[1], y1 = q[2], w = (y1 - y0) * 0.055 + 2; return [[[dinovalley_poly([[x - w, y0 - 2], [x + w * 0.9, y0], [x + w * 1.1, y0 + (y1 - y0) * 0.5], [x + w * 1.5, y1 + 1], [x - w * 1.5, y1 + 1], [x - w * 1.05, y0 + (y1 - y0) * 0.4]])], C.fall], [[dinovalley_poly([[x - w * 0.7, y0 + 4], [x - w * 0.2, y0 + 6], [x - w * 0.5, y1 - 8], [x - w * 0.9, y1 - 14]]), dinovalley_poly([[x + w * 0.5, y0 + 18], [x + w * 0.8, y0 + 22], [x + w * 0.9, y1 - 2], [x + w * 0.5, y1 - 6]])], C.fallSh]]; }
// a footprint pressed in the mud, with last night's rain in it
function dinovalley_print(q, C) { var x = q[0], y = q[1], r = q[2]; if (!r) return []; var e = function (dx, dy, a, b, k) { return dinovalley_cr([[x + dx - a, y + dy + b * 0.1], [x + dx - a * 0.6, y + dy - b * 0.85], [x + dx + a * 0.1, y + dy - b], [x + dx + a * 0.8, y + dy - b * 0.7], [x + dx + a, y + dy + b * 0.2 * k], [x + dx + a * 0.5, y + dy + b], [x + dx - a * 0.4, y + dy + b * 0.92]], 4); }; return [[[e(0, 0, r * 1.14, r * 0.5, 1)], C.landSh], [[e(1, r * 0.06, r * 0.94, r * 0.36, -1)], C.puddle], [[dinovalley_poly([[x - r * 0.5, y + r * 0.02], [x + r * 0.2, y - r * 0.05], [x + r * 0.5, y + r * 0.02], [x, y + r * 0.07]])], C.lakeLn]]; }

SCENES.dinovalley = function (W, H, dk, rnd) {
  var ph = H > W, C = dinovalley_C[dk ? 'D' : 'L'], Q = dinovalley_LAY[ph ? 'phone' : 'desk'], S = Math.min(W / Q.w, H / Q.h), ox = W - Q.w * S, oy = H - Q.h * S, L = {x0: -ox / S, y0: -oy / S}, i, k, far = Lay(0), mid = Lay(0), near = Lay(0), F = [], M = [], N = [], f = dinovalley_tfs, live = !ANIM, r2 = SR(77), r3 = SR(31), r4 = SR(58), rn = SR(12);
  dinovalley_tol = 1 / Math.min(1, S); L.sun = Q.sun; L.hz = Q.hz; var X1 = Q.w + 40, yb = Q.h + 30, put = function (Ly, A) { Ly.raw = (Ly.raw || '') + '<g transform="translate(' + n1(ox) + ' ' + n1(oy) + ') scale(' + Math.round(S * 1000) / 10000 + ')">' + dinovalley_svg(A) + '</g>'; };
  // ---- sky: one plain disc; stars as small uneven dots, big ones few
  if (dk) { var st = [], sb = []; spread(L.x0, L.y0, Q.w - L.x0, Q.hz - 60 - L.y0, ph ? 34 : 46, ph ? 34 : 46, rnd, 1).forEach(function (c) { var d = Math.hypot(c.x - Q.sun[0], c.y - Q.sun[1]); if (c.q > 0.5 || d < Q.sun[2] + 14) return; (c.q < 0.07 ? sb : st).push(dinovalley_el(c.x, c.y, c.q < 0.07 ? 1.9 : 0.6 + c.r * 0.7, c.q < 0.07 ? 1.8 : 0.6 + c.r * 0.7, 0, c.q < 0.07 ? 9 : 6)); }); F.push([st, C.lakeLn], [sb, C.star]); }
  F.push([[dinovalley_el(Q.sun[0], Q.sun[1], Q.sun[2], Q.sun[2], 0, 72)], C.sun]);
  Q.clouds.forEach(function (q, j) { if (live) F = F.concat(f(dinovalley_cloud(j, C), q[0], q[1], q[2], q[2], 0)); });
  put(far, F); 
  // ---- table rocks, the far shore, the lake
  var extra = L.x0 < -150 ? [[L.x0 + 40, L.x0 + 190, Q.hz + 2, Q.hz - 96, 1]] : [];
  extra.concat(Q.mesas.slice().reverse()).forEach(function (q) { M = M.concat(dinovalley_mesa(q, C, rnd)); });
  var bank = []; for (i = 0; i <= 40; i++) { var bx = L.x0 - 40 + (X1 - L.x0 + 40) * i / 40; bank.push([bx, Q.hz - 3 - 5 * Math.abs(Math.sin(i * 0.9 + 1)) - 4 * Math.abs(Math.sin(i * 2.3))]); } M.push([[dinovalley_poly(bank.concat([[X1, Q.hz + 14], [L.x0 - 40, Q.hz + 14]]))], C.shore]);
  Q.trees.forEach(function (q) { M = M.concat(dinovalley_puzzle(q[0], q[1], q[2], C, r2, 1)); });
  M.push([[dinovalley_poly(bank.map(function (p, j) { return [p[0], p[1] + 5 + (j % 3) * 2]; }).concat([[X1, Q.hz + 14], [L.x0 - 40, Q.hz + 14]]))], C.shoreSh]);
  M.push([[rectP(L.x0 - 40, Q.hz + 8, X1 - L.x0 + 40, 200)], C.lake]);
  M = M.concat(dinovalley_flow(Q.fall, C, 0));
  // where the falls land, and the rocks' reflections
  var fx = Q.fall[0]; M.push([[dinovalley_cr([[fx - 26 * Q.fr, Q.hz + 9], [fx - 9 * Q.fr, Q.hz + 1], [fx + 2, Q.hz + 4], [fx + 14 * Q.fr, Q.hz], [fx + 30 * Q.fr, Q.hz + 10], [fx, Q.hz + 14]], 4)], C.fall]);
  function rectP(x, y, w, h) { return [x, y, x + w, y, x + w, y + h, x, y + h]; }
  var dash = function (n, x0, x1, y0, y1, l0, col, g) { var o = []; for (var j = 0; j < n; j++) { var v = Math.pow(rn(), 1.2), y = y0 + (y1 - y0) * v, l = l0 * (0.4 + rn()) * (0.5 + v), x = x0 + rn() * (x1 - x0), hh = (0.8 + 1.4 * v) * (g || 1); o.push([x - l, y, x - l * 0.2, y - hh, x + l, y - hh * 0.2, x + l * 0.4, y + hh]); } M.push([o, col]); };
  dash(ph ? 9 : 26, L.x0, Q.w, Q.hz + 14, Q.shore[2][1] - 14, 40 * Q.fr, C.lakeDk); dash(ph ? 7 : 15, L.x0, Q.w, Q.hz + 18, Q.shore[2][1] - 6, 30 * Q.fr, C.lakeLn);
  // the sun's (or the moon's) own path on the water, right under it
  dash(ph ? 9 : 16, Q.sun[0] - Q.sun[2] * 0.62, Q.sun[0] + Q.sun[2] * 0.62, Q.hz + 12, Q.shore[2][1] - 4, 26 * Q.fr, C.sun, 1.3);
  if (live) Q.waders.slice().reverse().forEach(function (q, j) { var a = q[4] ? [C.herdB, C.herdBSh] : [C.herdA, C.herdASh]; M.push([dinovalley_wake(190 * (q[3] === 2 ? 0.55 : 1), j).map(function (p) { return dinovalley_tf(p, q[0], q[1], q[2], q[2], 0); }), a[1]]); M = M.concat(f(dinovalley_wader(q[3], a[0], a[1], 0, 0), q[0], q[1], q[2], q[2], 0)); });
  // ---- the near shore
  var land = dinovalley_hill(Q.shore, L, yb); M.push([[dinovalley_tf(land, 0, -5, 1, 1, 0)], C.landSh], [[land], C.land]); M.push([dinovalley_dry(Q.shore, L, ph ? 18 : 34, 46 * Q.fr, 1.8, 20 * Q.fr, r3), C.landHi]);
  var fk = []; for (i = 0; i < (ph ? 22 : 40); i++) { var gx = L.x0 + r3() * (Q.w - L.x0), gy = Q.shore[1][1] + 26 + Math.pow(r3(), 0.8) * (Q.h - Q.shore[1][1] - 30), g = 1 + r3() * 1.6; fk.push([gx - g * 2, gy, gx, gy - g * 0.6, gx + g * 2, gy + g * 0.2, gx, gy + g * 0.6]); } M.push([fk, C.landSh]);
  Q.prints.slice().reverse().forEach(function (q) { M = M.concat(dinovalley_print(q, C)); });
  Q.trikes.forEach(function (q) { M.push([[dinovalley_shadow(q[0] + 10 * q[2], q[1], 150 * q[2], 70 * q[2], L)], C.landSh]); });
  if (Q.cycad) { M.push([[dinovalley_shadow(Q.cycad[0], Q.cycad[1], Q.cycad[2] * 0.3, 60, L)], C.landSh]); M = M.concat(dinovalley_cycad(Q.cycad[0], Q.cycad[1], Q.cycad[2], C, r2)); }
  if (L.x0 < -170) { var cx = L.x0 * 0.66, cz = 168 * (ph ? 0.6 : 1), cy = Q.shore[1][1] + (ph ? 96 : 116); M.push([[dinovalley_shadow(cx, cy, cz * 0.3, 74 * Q.fr, L)], C.landSh]); M = M.concat(dinovalley_cycad(cx, cy, cz, C, r2)); }
  if (live) Q.trikes.forEach(function (q) { M = M.concat(f(dinovalley_trike(C, {young: q[3], nod: q[4], lid: dk && q[3] ? 1 : 0}), q[0], q[1], -q[2], q[2], 0)); });
  if (live) Q.ptero.forEach(function (q, j) { M = M.concat(f(dinovalley_ptero(C, 0.12 - j * 0.4), q[0], q[1], q[2], q[2], -0.06)); });
  put(mid, M);

  // ---- the long-neck. With the animation on, the engine draws its neck, head and front leg; the rest stands here
  var P = dinovalley_POSE[ph ? 'phone' : 'desk'], T = dinovalley_tube(P.neck.concat(P.back), 10), mk = dinovalley_marks(SR(5), ph), hero = [];
  P.legs.forEach(function (l) { hero.push([[dinovalley_shadow(Q.w + l[0], Q.y0, 96 * P.ls, 70 * P.ls, L)].map(function (p) { return dinovalley_tf(p, -Q.w, -Q.y0, 1, 1, 0); }), C.landSh]); });
  hero = hero.concat(f(dinovalley_leg(P.legs[1][0], P.ls * P.legs[1][1], C, 1, 0), 0, -9 * P.ls, 1, 1, 0), f(dinovalley_leg(P.legs[3][0], P.ls * P.legs[3][1], C, 1, 1), 0, -9 * P.ls, 1, 1, 0));
  hero = hero.concat(dinovalley_mk(T, C, mk, live ? 0 : 5.9, 9), dinovalley_leg(P.legs[2][0], P.ls * P.legs[2][1], C, 0, 1));
  if (live) hero = hero.concat(dinovalley_leg(P.legs[0][0], P.ls, C, 0, 0), dinovalley_heroHead(C, P, T, 0, dk ? 0.3 : 0.1, 0, 1));
  // ---- the ginkgo it is eating
  var G = []; if (Q.trunk) { G.push([[dinovalley_shadow(Q.trunk[0][0], Q.trunk[0][1] - 4, 84, 110, L)], C.landSh]); var tk = Q.trunk.concat(L.y0 < -40 ? [[56, L.y0 - 40, 17]] : []), TK = dinovalley_tube(tk, 8);
    G.push([[dinovalley_strip(TK, 0, tk.length - 1, 1, -1), dinovalley_cr([[30, 720, 1], [44, 690], [96, 686], [112, 716, 1], [140, 726, 1], [98, 726], [70, 722], [14, 730, 1]], 4)], C.bark]);
    G.push([[dinovalley_strip(TK, 0, tk.length - 1, function (u) { return -0.36 - 0.14 * Math.sin(u * 4.1); }, -1)], C.barkHi]); var bk = []; for (i = 0; i < 40; i++) bk.push([rnd() * (tk.length - 1.2), -0.55 + rnd() * 1.35, 16 + rnd() * 46, 0.8 + rnd() * 1.5]); G.push([dinovalley_bristles(TK, bk), C.barkDk]); }
  var spr = Q.sprays, lb = null; if (L.x0 < -20) { lb = Q.trunk ? [[56, 150, 12], [-20, 70, 8], [-120, 60, 6], [Math.max(L.x0 - 20, -380), 110, 2]] : [[-190, -10, 15], [-24, 34, 11]]; var LT = dinovalley_tube(lb, 8); (Q.trunk ? [1.15, 1.5, 1.85, 2.3, 2.55, 2.86] : [0.3, 0.52, 0.8]).forEach(function (u, j) { var a = []; dinovalley_at(LT, u, -0.6, a); if (a[0] > L.x0 - 30 && a[1] > L.y0 - 10) spr = spr.concat([[a[0], a[1] + 4 * Q.fr, [38, 30, 40, 27, 36, 28][j] * (Q.trunk ? 1 : 0.8), [3, 2, 3, 2, 3, 2][j], [0.2, -0.4, 0.05, 0.35, -0.15, 0.5][j]]]); }); }
  G.push([[dinovalley_ln(Q.limb2, 6), dinovalley_ln(Q.limb, 6)].concat(lb && Q.trunk ? [dinovalley_ln(lb, 6)] : []), C.bark]);
  G.push([spr.map(function (q, j) { return dinovalley_ln([[q[0] - 7, q[1] - 5, 2.6 * Q.fr], [q[0], q[1] + 1, 2.2 * Q.fr]], 2); }).concat(Q.bare.map(function (q, j) { return dinovalley_ln([[q[0] - 3, q[1] - 2, 1.3], [q[0] + (j - 1) * 5, q[1] + 9 + j * 3, 0.7], [q[0] + (j - 1) * 9, q[1] + 16 + j * 4, 0.5]], 3); })), C.bark]);
  var leaves = []; spr.forEach(function (q) { leaves = leaves.concat(dinovalley_spray(q[0], q[1], q[2], q[3], q[4], r4)); });
  if (live) leaves.forEach(function (l) { G = G.concat(dinovalley_leafS(l, C, 0)); });

  // ---- the foreground: dark earth, the nest, a magnolia
  var E0 = [], ea = dinovalley_hill(Q.earth, L, yb); E0.push([dinovalley_dry(Q.earth, L, ph ? 14 : 34, 50 * Q.fr, 1.8, -10, r3), C.earth], [[ea], C.earth]);
  var ns = Q.nest; E0.push([[dinovalley_shadow(ns[0], ns[1] + ns[2] * 0.2, ns[2] * 1.9, ns[2] * 0.5, L)], C.landSh]); E0 = E0.concat(f(dinovalley_nest(ns[2], C, 0, SR(9)), ns[0], ns[1], 1, 1, 0));
  var E1 = []; if (live) { Q.eggs.forEach(function (q) { E1 = E1.concat(f(dinovalley_egg(C, q[1], q[3] ? {crack: 1, eye: 0.8, lid: dk ? 1 : 0} : {}), ns[0] + q[0] * Q.eggS, ns[1] + 5 * Q.eggS, Q.eggS, Q.eggS, q[2])); }); }
  var nf = f(dinovalley_nest(ns[2], C, 1, SR(10)), ns[0], ns[1], 1, 1, 0); if (live) E1 = E1.concat(nf);
  E1.push([[dinovalley_shadow(Q.calf[0], Q.calf[1], 96 * Q.calf[2], 40 * Q.calf[2], L)], C.landSh]);
  E1 = E1.concat(f(dinovalley_shrew(C), Q.shrew[0], Q.shrew[1], Q.shrew[2], Q.shrew[2], 0));
  if (live) { E1 = E1.concat(f(dk ? dinovalley_asleep(C, 0) : dinovalley_calf(C, {look: -0.6}), Q.calf[0], Q.calf[1], Q.calf[2], Q.calf[2], 0)); }
  if (live) Q.tails.forEach(function (q) { E1 = E1.concat(dinovalley_horsetail(q, C, 0)); });
  if (Q.earthR) { E1.push([dinovalley_dry(Q.earthR.slice(1), {x0: 1010}, 12, 46, 1.8, -9, r3), C.earth], [[dinovalley_poly(Q.earthR.concat([[1240, yb], [930, yb]]))], C.earth]); }
  if (Q.bloom) { if (live) E1 = E1.concat(dinovalley_ferns(C, 0), dinovalley_ferns(C, 1)); E1.push([[dinovalley_ln([[1236, 800, 9], [1180, 760, 7], [1128, 742, 4.5], [1108, 728, 3]], 5), dinovalley_ln([[1190, 766, 5], [1186, 700, 4], [1176, 664, 2.6]], 5)], C.bark]);
    [[1128, 744, 74, 2.7, 1], [1160, 754, 92, 1.9, 0], [1186, 706, 62, 3.4, 1], [1186, 700, 74, -0.5, 0], [1140, 746, 66, -2.2, 0], [1200, 770, 84, -0.9, 1]].forEach(function (q) { E1 = E1.concat(dinovalley_mleaf(q[0], q[1], q[2], q[3], C, q[4])); }); Q.bloom.forEach(function (q) { E1 = E1.concat(dinovalley_bloom(q[0], q[1], q[2], q[3], C)); }); }
  if (live && !dk) E1 = E1.concat(f(dinovalley_fly(C, 1), Q.fly[0], Q.fly[1], 0.8 * Q.fr + 0.1, 0.8 * Q.fr + 0.1, 0.12));
  N = f(hero, Q.w, Q.y0, 1, 1, 0).concat(G, E0, E1); put(near, N);
  if (live && dk) near.raw += '<defs><radialGradient id="dinovalley-ff"><stop offset="0" stop-color="#F4DE8A" stop-opacity=".75"/><stop offset="1" stop-color="#F4DE8A" stop-opacity="0"/></radialGradient></defs>' + Q.flies.map(function (q) { var x = n1(ox + q[0] * S), y = n1(oy + q[1] * S), r = q[2] * S; return '<circle cx="' + x + '" cy="' + y + '" r="' + n1(r * 5) + '" fill="url(#dinovalley-ff)"/><circle cx="' + x + '" cy="' + y + '" r="' + n1(r) + '" fill="#FBF0B8"/>'; }).join('');
  if (ANIM) { ANIM.S = S; ANIM.ox = ox; ANIM.oy = oy; ANIM.ph = ph; ANIM.x0 = L.x0; ANIM.y0 = L.y0; ANIM.leaves = leaves; }
  return {sky: 'linear-gradient(180deg,' + C.skyT + ' 0%,' + C.skyM + ' ' + Math.round((oy + Q.hz * 0.52 * S) / H * 100) + '%,' + C.skyL + ' ' + Math.round((oy + Q.hz * S) / H * 100) + '%,' + C.skyL + ' 100%)', far: far, mid: mid, near: near};
};
// the two fern fronds at its feet (computer picture)
function dinovalley_ferns(C, k) { return k ? dinovalley_frond(1040, 812, 170, -1.5, 0.5, 28, C.green, C.greenHi, 5) : dinovalley_frond(1010, 806, 150, -2.1, -0.7, 26, C.greenSh, C.green, 3); }
// the long-neck's head on the end of its neck, with the sprig it is chewing; da turns it, jaw, lid and look as for the head
function dinovalley_heroHead(C, P, T, da, lid, jaw, sprig, look) { var S = [], x = T.x[0], y = T.y[0], a = P.ang + (da || 0), hs = P.head, at = function (p) { return dinovalley_tf(p, x, y, hs, hs, a); };
  var H = dinovalley_tfs(dinovalley_head(C, jaw || 0, lid, look || 0), x, y, hs, hs, a);
  if (sprig > 0.02) { var s0 = at; at = function (p) { return s0(dinovalley_tf(p.slice(), -96 * (1 - sprig), 10 * (1 - sprig), sprig, sprig, 0)); }; S.push([[at(dinovalley_ln([[-96, 10, 1.6], [-122, 20, 1.5], [-138, 34, 1]], 3))], C.bark]); [[-118, 18, 27, 0.5, 0, 0.3, 'must'], [-134, 30, 24, 1.1, 1, 0.6, 'mustHi'], [-136, 32, 25, 0.1, 2, 0.1, 'must']].forEach(function (l) { dinovalley_leafS(l, C, jaw * 0.2).forEach(function (q) { S.push([q[0].map(at), q[1]]); }); }); }
  return S.concat(H); }
// the calf asleep: legs folded under, neck stretched out, chin on the ground. br is its breath, up 0..1 lifts its head to look, lid its eye
function dinovalley_asleep(C, br, up, lid) { up = up || 0; var S = [], hc = {}, i, N = [[-72, -14, 11], [-60, -22, 13], [-46, -36, 15.5], [-30, -42 - br, 22]], K = [[-60, -92, 12], [-48, -97, 14], [-37, -80, 16.5], [-29, -58, 22]]; N = N.map(function (p, j) { return [p[0] + (K[j][0] - p[0]) * up, p[1] + (K[j][1] - p[1]) * up, p[2]]; });
  var T = dinovalley_tube(N.concat([[-4, -34 - br * 1.6, 31 + br], [28, -32 - br * 1.6, 32 + br], [56, -26 - br, 23], [80, -13, 13], [104, -8, 8], [126, -7, 4.6], [146, -6, 1.6]]), 6); for (i in C) hc[i] = C[i]; hc.skin = C.skinHi; hc.skinSh = C.skin; hc.skinHi = C.buff;
  S.push([[dinovalley_strip(T, 0, 10, 1, -1)], C.skinHi], [[dinovalley_strip(T, 0.6, 10, -1, function (u) { return -0.36 + 0.1 * Math.sin(u * 5); })], C.skin]);
  S.push([[1.1, 2.0, 2.9, 3.7, 4.4, 5.1, 5.8, 6.6, 7.3].map(function (u, k) { return dinovalley_stripe(T, u, [2.6, 4.2, 3, 5.4, 4, 6, 4, 3.4, 2.4][k], [0.4, 0.2, 0.5, 0.25, 0.55, 0.3, 0.5, 0.2, 0.3][k], 3); }), C.coral]);
  S.push([[dinovalley_cr([[-44, 0, 1], [-45, -6], [-36, -10], [-20, -10], [-14, -24], [4, -27], [14, -14], [9, 0, 1]], 5), dinovalley_cr([[18, 0, 1], [17, -6], [25, -10], [36, -9], [42, -27], [60, -31], [75, -17], [73, 0, 1]], 5)], C.skinHi], [[dinovalley_cr([[-20, 0, 1], [-8, -4], [2, -15], [4, -26, 1], [14, -14], [9, 0, 1]], 4), dinovalley_cr([[40, 0, 1], [56, -4], [64, -14], [64, -29, 1], [75, -17], [73, 0, 1]], 4)], C.skin]);
  return S.concat(dinovalley_tfs(dinovalley_head(hc, 0, lid == null ? 1 : lid, 0), T.x[0], T.y[0] - 3, 0.52, 0.52, -0.04 + up * 0.3)); }
