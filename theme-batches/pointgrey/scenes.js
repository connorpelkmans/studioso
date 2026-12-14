// -- batch pointgrey
// ---------- drawing helpers ----------
function pointgrey_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function pointgrey_pg(p) { return poly(pointgrey_area(p) < 0 ? p.slice().reverse() : p); }
function pointgrey_e(x, y, rx, ry) { if (rx <= 0 || ry <= 0) return ''; return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0 Z '; }
function pointgrey_c(x, y, r) { return pointgrey_e(x, y, r, r); }
function pointgrey_r(x, y, w, h) { if (w <= 0 || h <= 0) return ''; return pointgrey_pg([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); }
// the parts of [x, x + w] that no occluder [a, b] covers
function pointgrey_clip(x, w, occ, yb) { var segs = [[x, x + w]];
  (occ || []).forEach(function (o) { if (o[2] != null && yb != null && yb <= o[2]) return; var nx = []; segs.forEach(function (s) { if (o[1] <= s[0] || o[0] >= s[1]) nx.push(s); else { if (o[0] > s[0]) nx.push([s[0], o[0]]); if (o[1] < s[1]) nx.push([o[1], s[1]]); } }); segs = nx; });
  return segs; }
function pointgrey_cr(x, y, w, h, occ) { var o = ''; pointgrey_clip(x, w, occ, y + h).forEach(function (s) { if (s[1] - s[0] > 0.3) o += pointgrey_r(s[0], y, s[1] - s[0], h); }); return o; }
function pointgrey_in(x, occ, yb) { return (occ || []).some(function (o) { return x > o[0] && x < o[1] && !(o[2] != null && yb != null && yb <= o[2]); }); }
// a pointed (Gothic) arch, two-centred: w wide, h tall, its sill at (x, y)
function pointgrey_arch(x, y, w, h) { var r = w * 0.8, c0 = x - w / 2 + r, a = Math.acos((w / 2 - r) / r), rise = r * Math.sin(a), k = Math.min(1, h * 0.8 / rise), ys = y - h + rise * k, n = 7, L = [], i;
  for (i = 0; i <= n; i++) { var g = Math.PI - (Math.PI - a) * i / n; L.push([c0 + r * Math.cos(g), ys - r * Math.sin(g) * k]); }
  var R = L.slice(0, n).reverse().map(function (p) { return [2 * x - p[0], p[1]]; });
  return [[x - w / 2, y]].concat(L, R, [[x + w / 2, y]]); }
function pointgrey_archRing(x, y, w, h, t) { var o = pointgrey_arch(x, y, w, h), i = pointgrey_arch(x, y - t * 0.2, w - t * 2, h - t * 1.2);
  if (pointgrey_area(o) < 0) o.reverse(); if (pointgrey_area(i) > 0) i.reverse(); return poly(o) + poly(i); }
function pointgrey_ring(x, y, r, t) { var ri = r - t; if (ri <= 0) return pointgrey_c(x, y, r); return pointgrey_c(x, y, r) + 'M' + PT(x - ri, y) + ' a' + n1(ri) + ' ' + n1(ri) + ' 0 1 0 ' + n1(2 * ri) + ' 0 a' + n1(ri) + ' ' + n1(ri) + ' 0 1 0 ' + n1(-2 * ri) + ' 0 Z '; }
function pointgrey_eRing(x, y, rx, ry, t) { var a = pointgrey_e(x, y, rx, ry), ix = rx - t, iy = ry - t * ry / rx; if (ix <= 0 || iy <= 0) return a;
  return a + 'M' + PT(x - ix, y) + ' a' + n1(ix) + ' ' + n1(iy) + ' 0 1 0 ' + n1(2 * ix) + ' 0 a' + n1(ix) + ' ' + n1(iy) + ' 0 1 0 ' + n1(-2 * ix) + ' 0 Z '; }
// a clock hand from (x, y), len long, at angle a (0 = twelve o'clock)
function pointgrey_hand(x, y, len, w, a) { var s = Math.sin(a), c = -Math.cos(a), nx = -c, ny = s; return pointgrey_pg([[x + nx * w - s * len * 0.15, y + ny * w - c * len * 0.15], [x + s * len + nx * w * 0.4, y + c * len + ny * w * 0.4], [x + s * len - nx * w * 0.4, y + c * len - ny * w * 0.4], [x - nx * w - s * len * 0.15, y - ny * w - c * len * 0.15]]); }
// crenellations: merlons along a parapet from x0 to x1 standing on y
function pointgrey_mer(x0, x1, y, mw) { var o = '', n = Math.max(2, Math.round((x1 - x0) / (mw * 1.7))), st = (x1 - x0) / n; for (var m = 0; m < n; m++) o += pointgrey_r(x0 + m * st + st * 0.2, y - mw * 0.85, st * 0.6, mw * 0.85 + 1); return o; }
// a slim Gothic pinnacle (a spirelet) standing on (x, y), w wide and h tall
function pointgrey_pin(x, y, w, h) { return pointgrey_pg([[x - w / 2, y], [x - w / 2, y - h * 0.34], [x - w * 0.62, y - h * 0.38], [x - w * 0.3, y - h * 0.42], [x, y - h], [x + w * 0.3, y - h * 0.42], [x + w * 0.62, y - h * 0.38], [x + w / 2, y - h * 0.34], [x + w / 2, y]]) + pointgrey_c(x, y - h - w * 0.2, w * 0.24); }
// a layer's fills from a list of [path, colour] in drawing order (32 at most: a..p then A..P); neighbours of one colour share a fill
function pointgrey_paint(L, list) { var keys = 'abcdefghijklmnopABCDEFGHIJKLMNOP', j = 0, last = null;
  list.forEach(function (it) { if (!it[0]) return; if (last && last.c === it[1]) { last.d += it[0]; return; } var k = keys[j++]; if (!k) throw new Error('pointgrey: too many fills');
    if (!L[k]) L[k] = E(); L[k].d = it[0]; L[k].c = it[1]; last = L[k]; }); }

// ---------- mountains ----------
// a ridge line from x0 to x1 over base: the highest of the peaks [x, h, half-width, steepness] at each x, roughened
function pointgrey_ridge(x0, x1, base, peaks, rnd, step, rough) {
  var p0 = rnd() * 6, p1 = rnd() * 6, p2 = rnd() * 6, pts = [], x;
  for (x = x0; x <= x1; x += step) { var h = 0;
    peaks.forEach(function (p) { var d = Math.abs(x - p[0]) / p[2]; if (d < 1) h = Math.max(h, p[1] * Math.pow(1 - d, p[3] || 1.4)); });
    var n = Math.sin(x / 31 + p0) * 0.5 + Math.sin(x / 13 + p1) * 0.32 + Math.sin(x / 5.3 + p2) * 0.18;
    h += rough * n * Math.min(1, h / (rough * 3 + 1)) + (rnd() - 0.5) * rough * 0.3;
    pts.push([x, base - Math.max(1, h)]); }
  return pts; }
// a range: its ridge, and for each peak the index of its top and of the valleys either side
function pointgrey_range(W, base, list, rnd, step, rough) {
  var x0 = -30, pts = pointgrey_ridge(x0, W + 30, base, list, rnd, step, rough);
  var idx = function (x) { return Math.max(0, Math.min(pts.length - 1, Math.round((x - x0) / step))); };
  var pk = []; list.forEach(function (p) { if (p[2] > W) return; var a = idx(p[0] - p[2] * 0.15), b = idx(p[0] + p[2] * 0.15), m = a; for (var i = a; i <= b; i++) if (pts[i][1] < pts[m][1]) m = i; if (pk.indexOf(m) < 0) pk.push(m); });
  pk.sort(function (a, b) { return a - b; });
  var peaks = pk.map(function (m, j) { var r = j < pk.length - 1 ? pk[j + 1] : pts.length - 1, l = j ? pk[j - 1] : 0, vr = m, vl = m, i;
    for (i = m; i <= r; i++) if (pts[i][1] > pts[vr][1]) vr = i; for (i = l; i <= m; i++) if (pts[i][1] > pts[vl][1]) vl = i; return {i: m, vl: vl, vr: vr}; });
  return {pts: pts, idx: idx, peaks: peaks, base: base}; }
// the shape between the ridge (on top) and bot(x) below it, over the ridge's points i0..i1
function pointgrey_cols(pts, i0, i1, bot) { var o = '', top = [], btm = [], i;
  function flush() { if (top.length > 1) o += pointgrey_pg(top.concat(btm.reverse())); top = []; btm = []; }
  for (i = Math.max(0, i0); i <= Math.min(pts.length - 1, i1); i++) { var p = pts[i], b = bot(p[0], p[1]); if (b > p[1] + 0.4) { top.push(p); btm.push([p[0], b]); } else flush(); }
  flush(); return o; }
// paints a range into o: body, shaded faces, lit faces, gullies, snow (and its shade), forest on the lower slopes
function pointgrey_mountains(o, R, W, H, rnd, opt) {
  var pts = R.pts, base = R.base, k;
  o.body += pointgrey_pg(pts.concat([[pts[pts.length - 1][0], base + 3], [pts[0][0], base + 3]]));
  R.peaks.forEach(function (q) { var P = pts[q.i], L = pts[q.vl], Rv = pts[q.vr];
    // the face away from the light: right of a line falling steeply from the peak
    o.shade += pointgrey_cols(pts, q.i, q.vr, function (x) { return Math.min(base + 2, P[1] + (x - P[0]) * opt.kS); });
    // the lit face: a band under the ridge, widest at the peak
    o.lit += pointgrey_cols(pts, q.vl, q.i, function (x, y) { var f = (x - L[0]) / Math.max(1, P[0] - L[0]); return y + (base - y) * 0.42 * (0.25 + 0.75 * f); });
    // gullies and spurs running down both faces
    var hh = base - P[1]; if (hh < 12) return;
    for (k = 0; k < opt.gullies; k++) { var side = k % 2 ? 1 : -1, i0 = side < 0 ? q.vl + Math.floor((q.i - q.vl) * (0.25 + rnd() * 0.6)) : q.i + Math.floor((q.vr - q.i) * (0.1 + rnd() * 0.6));
      var g = pts[Math.max(0, Math.min(pts.length - 1, i0))], len = (base - g[1]) * (0.35 + rnd() * 0.45), dx = side * len * (0.15 + rnd() * 0.25), gw = (0.6 + rnd() * 1.2) * opt.s;
      if (len < 6) continue;
      o.gully += pointgrey_pg([[g[0] - gw * 0.3, g[1] + 2], [g[0] + gw * 0.3, g[1] + 2], [g[0] + dx * 0.4 + gw, g[1] + len * 0.4], [g[0] + dx, g[1] + len], [g[0] + dx * 0.4 - gw, g[1] + len * 0.45]]); } });
  // snow above the snow line, reaching down the gullies in fingers
  var f0 = rnd() * 6, f1 = rnd() * 6, sl = base - opt.snow;
  var sb = function (x) { return sl + Math.pow(0.5 + 0.5 * Math.sin(x / (6.3 * opt.s) + f0), 4) * opt.snow * 0.16 + Math.pow(0.5 + 0.5 * Math.sin(x / (17 * opt.s) + f1), 3) * opt.snow * 0.1; };
  if (opt.snow > 0) {
    o.snow += pointgrey_cols(pts, 0, pts.length - 1, function (x) { return sb(x); });
    R.peaks.forEach(function (q) { var P = pts[q.i]; o.snowShade += pointgrey_cols(pts, q.i, q.vr, function (x) { return Math.min(sb(x), P[1] + (x - P[0]) * opt.kS); }); }); }
  // the forest: tree tips all over the lower slopes
  var nT = opt.trees, ty = base - opt.tree;
  for (k = 0; k < nT; k++) { var x = rnd() * W, ry = pts[R.idx(x)][1], y0 = Math.max(ry + 4 * opt.s, ty), y = y0 + rnd() * (base - y0); if (y >= base - 1 || y < ry + 3) continue;
    var th = (2.4 + rnd() * 2.6) * opt.s * (0.6 + 0.6 * (y - ty) / Math.max(1, base - ty)), tw = th * 0.34;
    o.trees += pointgrey_pg([[x - tw, y], [x, y - th], [x + tw, y]]); }
}

// ---------- ships at anchor ----------
// a ship on the waterline y, L long, facing d (1 right, -1 left): 'b' a bulk carrier, 'c' a container ship, 'v' a car carrier, 't' a tug
function pointgrey_ship(o, x, y, L, type, d, rnd) {
  var h = L * (type === 't' ? 0.16 : 0.075), X = function (f) { return x + d * f * L; }, k;
  var hull = [[X(-0.5), y - h], [X(0.46), y - h], [X(0.53), y - h * 1.18], [X(0.47), y], [X(-0.47), y]];
  o.hull += pointgrey_pg(hull);
  if (type !== 't') o.hullRed += pointgrey_pg([[X(-0.48), y - h * 0.3], [X(0.48), y - h * 0.3], [X(0.47), y], [X(-0.47), y]]);
  o.white += pointgrey_pg([[X(-0.5), y - h], [X(0.46), y - h], [X(0.465), y - h * 0.9], [X(-0.5), y - h * 0.9]]);
  var bw = L * 0.03;
  if (type === 'b') { // bridge aft, hatches and deck cranes
    o.white += pointgrey_r(Math.min(X(-0.46), X(-0.34)), y - h * 4.2, L * 0.12, h * 3.3) + pointgrey_r(Math.min(X(-0.47), X(-0.31)), y - h * 3.1, L * 0.16, h * 0.4);
    o.hull += pointgrey_r(Math.min(X(-0.44), X(-0.4)), y - h * 5.4, L * 0.04, h * 1.3);
    for (k = 0; k < 3; k++) o.hull += pointgrey_r(Math.min(X(-0.45), X(-0.35)), y - h * (3.9 - k * 0.8), L * 0.1, h * 0.22);
    for (k = 0; k < 5; k++) { var hx = X(-0.27 + k * 0.15); o.hullRed += pointgrey_r(hx - L * 0.05, y - h * 1.45, L * 0.1, h * 0.45); }
    for (k = 0; k < 4; k++) { var cx2 = X(-0.2 + k * 0.15); o.boxO += pointgrey_r(cx2 - bw * 0.25, y - h * 3.2, bw * 0.5, h * 2.2) + pointgrey_pg([[cx2, y - h * 3.1], [cx2 + d * L * 0.09, y - h * 1.9], [cx2 + d * L * 0.09, y - h * 1.7], [cx2, y - h * 2.8]]); } }
  else if (type === 'c') { // stacks of containers, bridge two-thirds aft
    var cols = ['boxO', 'boxB', 'boxT', 'white', 'hullRed'];
    for (k = 0; k < 18; k++) { var f = -0.42 + k * 0.047; if (f > -0.2 && f < -0.13) continue; var nh = 2 + Math.floor(rnd() * 3);
      for (var m = 0; m < nh; m++) { var key = cols[Math.floor(rnd() * cols.length)]; o[key] += pointgrey_r(Math.min(X(f), X(f + 0.043)), y - h * (1.55 + m * 0.62), L * 0.043, h * 0.56); } }
    o.white += pointgrey_r(Math.min(X(-0.2), X(-0.13)), y - h * 5.2, L * 0.07, h * 4.3);
    for (k = 0; k < 4; k++) o.hull += pointgrey_r(Math.min(X(-0.195), X(-0.135)), y - h * (4.9 - k * 0.9), L * 0.06, h * 0.25); }
  else if (type === 'v') { // a tall boxy car carrier
    o.white += pointgrey_pg([[X(-0.5), y - h], [X(0.43), y - h], [X(0.47), y - h * 1.6], [X(0.45), y - h * 4.6], [X(-0.49), y - h * 4.6]]);
    o.hullRed += pointgrey_r(Math.min(X(-0.49), X(0.44)), y - h * 2.3, L * 0.93, h * 0.3);
    o.hull += pointgrey_r(Math.min(X(0.3), X(0.4)), y - h * 4.2, L * 0.1, h * 0.35) + pointgrey_r(Math.min(X(-0.45), X(-0.38)), y - h * 5.4, L * 0.07, h * 0.8); }
  else { // a tug
    o.white += pointgrey_r(Math.min(X(-0.1), X(0.2)), y - h * 2.3, L * 0.3, h * 1.3) + pointgrey_r(Math.min(X(0), X(0.18)), y - h * 3, L * 0.18, h * 0.7);
    o.hullRed += pointgrey_r(Math.min(X(-0.15), X(-0.05)), y - h * 3.2, L * 0.1, h * 1.2);
    o.hull += pointgrey_r(Math.min(X(0.02), X(0.16)), y - h * 2.8, L * 0.14, h * 0.35); }
}

// ---------- trees ----------
// a Douglas fir: a tall spire of drooping tiers, h tall, standing on (x, y)
function pointgrey_fir(x, y, h, rnd) { var w = h * 0.2, n = Math.max(5, Math.round(h / 7)), L = [], R = [], st = h * 0.9 / n, k;
  L.push([x - w * 0.06, y + 2]); R.push([x + w * 0.06, y + 2]);
  for (k = 0; k < n; k++) { var yb = y - h * 0.08 - k * st, f = 1 - k / n, wk = w * Math.pow(f, 0.8) * (0.75 + rnd() * 0.5), dr = st * (0.2 + rnd() * 0.25);
    L.push([x - wk * 0.35, yb - st * 0.1], [x - wk, yb + dr], [x - wk * 0.55, yb - st * 0.35]); R.push([x + wk * 0.35, yb - st * 0.05], [x + wk * (0.85 + rnd() * 0.3), yb + dr], [x + wk * 0.5, yb - st * 0.4]); }
  return {p: pointgrey_pg(L.concat([[x, y - h]], R.reverse())), lit: pointgrey_pg([[x, y - h], [x - w * 0.15, y - h * 0.55], [x - w * 0.7, y - h * 0.1], [x - w * 0.3, y - h * 0.12], [x - w * 0.05, y - h * 0.4]])}; }
// a red oak in autumn: trunk on (x, y), crown s across. o gets trunk, crown, lite, dark, gold
var pointgrey_CROWN = [[0, -0.7, 0.36], [-0.3, -0.62, 0.32], [0.3, -0.64, 0.32], [-0.52, -0.42, 0.3], [0.54, -0.44, 0.3], [-0.2, -0.4, 0.36], [0.2, -0.38, 0.36],
  [-0.62, -0.16, 0.26], [0.64, -0.18, 0.26], [-0.36, -0.14, 0.3], [0.38, -0.14, 0.3], [0, -0.16, 0.32], [-0.16, 0.02, 0.24], [0.18, 0.02, 0.24]];
function pointgrey_oak(x, y, s, rnd, o, far) {
  var tH = s * 0.62, cy = y - tH - s * 0.12, tw = s * 0.055, k;
  // trunk and the main limbs fanning up into the crown, a few twigs showing under it
  o.trunk += pointgrey_pg([[x - tw * 1.6, y + 1], [x - tw * 1.1, y - tH * 0.3], [x - tw, y - tH * 0.62], [x - tw * 3.2, y - tH * 1.15], [x - tw * 2.4, y - tH * 1.2], [x - tw * 0.4, y - tH * 0.8], [x - tw * 0.2, y - tH * 1.3], [x + tw * 0.7, y - tH * 1.3], [x + tw * 0.6, y - tH * 0.82], [x + tw * 2.6, y - tH * 1.18], [x + tw * 3.3, y - tH * 1.1], [x + tw, y - tH * 0.58], [x + tw * 1.1, y - tH * 0.3], [x + tw * 1.7, y + 1]]);
  for (k = 0; k < 4; k++) { var bx = x + (k - 1.5) * s * 0.22, by = cy + s * 0.12; o.trunk += pointgrey_pg([[bx, by], [bx + (k - 1.5) * s * 0.04, by + s * 0.07], [bx + (k - 1.5) * s * 0.04 + tw * 0.25, by + s * 0.07], [bx + tw * 0.4, by]]); }
  o.tdark += pointgrey_pg([[x + tw * 0.25, y + 1], [x + tw * 0.4, y - tH * 0.62], [x + tw * 1.05, y - tH * 0.58], [x + tw * 1.15, y - tH * 0.3], [x + tw * 1.7, y + 1]]);
  pointgrey_CROWN.forEach(function (c, j) { if (far && j > 11) return;
    var r = c[2] * s * 0.82 * (0.86 + rnd() * 0.24), cx = x + c[0] * s * 0.85 + (rnd() - 0.5) * s * 0.05, cyy = cy + c[1] * s * 0.85;
    var cl = pointgrey_c(cx, cyy, r * 0.74), lt = '', nl = far ? 7 : 10;
    for (k = 0; k < nl; k++) { var a = k / nl * Math.PI * 2 + rnd() * 0.6, rr = r * (0.26 + rnd() * 0.14), lx = cx + Math.cos(a) * r * 0.7, ly = cyy + Math.sin(a) * r * 0.62;
      cl += pointgrey_c(lx, ly, rr);
      // leaf tips round the edge of the clump: a ragged outline
      if (!far && rnd() < 0.7) cl += pointgrey_c(cx + Math.cos(a) * r * 0.98, cyy + Math.sin(a) * r * 0.88, rr * 0.36);
      if (Math.sin(a) < -0.05 || Math.cos(a) < -0.5) lt += pointgrey_c(lx - r * 0.05, ly - r * 0.07, rr * 0.62); }
    o.crown += cl; o.lite += lt + pointgrey_c(cx - r * 0.22, cyy - r * 0.3, r * 0.3);
    if (c[1] > -0.5) o.dark += pointgrey_e(cx + r * 0.1, cyy + r * 0.46, r * 0.62, r * 0.26);
    if (!far) for (k = 0; k < 3; k++) o.dark += pointgrey_c(cx + (rnd() - 0.3) * r * 0.9, cyy + (rnd() - 0.1) * r * 0.7, r * (0.08 + rnd() * 0.06)); });
  for (k = 0; k < (far ? 5 : 16); k++) { var gx = x + (rnd() - 0.5) * s * 1.05, gy = cy - s * 0.62 + rnd() * s * 0.6; o.gold += pointgrey_c(gx, gy, s * (0.01 + rnd() * 0.014)); }
  return [x, cy - s * 0.25, s * 0.62]; }
// a lamp post on (x, y), h tall, with a banner on the side sd
function pointgrey_lamp(x, y, h, sd, o) { var w = Math.max(1, h * 0.022);
  o.post += pointgrey_r(x - w, y - h * 0.94, w * 2, h * 0.94) + pointgrey_pg([[x - w * 2.6, y], [x + w * 2.6, y], [x + w * 1.8, y - h * 0.1], [x - w * 1.8, y - h * 0.1]]);
  o.post += pointgrey_r(x - h * 0.06, y - h * 0.86, h * 0.12, h * 0.025) + pointgrey_pg([[x - h * 0.075, y - h * 0.985], [x + h * 0.075, y - h * 0.985], [x + h * 0.03, y - h * 1.05], [x - h * 0.03, y - h * 1.05]]) + pointgrey_c(x, y - h * 1.065, h * 0.016);
  o.lampG += pointgrey_pg([[x - h * 0.055, y - h * 0.98], [x + h * 0.055, y - h * 0.98], [x + h * 0.04, y - h * 0.86], [x - h * 0.04, y - h * 0.86]]);
  o.post += pointgrey_r(x - w * 0.3, y - h * 0.98, w * 0.6, h * 0.12);
  // a plain navy banner with a gold hem, on a bracket
  var bx = x + sd * w, bw = h * 0.13, bt = y - h * 0.74, bh = h * 0.3, x0 = sd > 0 ? bx : bx - bw;
  o.post += pointgrey_r(sd > 0 ? bx : bx - bw * 1.08, bt - h * 0.012, bw * 1.08, h * 0.012) + pointgrey_r(sd > 0 ? bx : bx - bw * 1.08, bt + bh - h * 0.006, bw * 1.08, h * 0.01);
  o.navy += pointgrey_r(x0, bt, bw, bh * 0.86);
  o.gold += pointgrey_pg([[x0, bt + bh * 0.86], [x0 + bw, bt + bh * 0.86], [x0 + bw, bt + bh * 0.97], [x0 + bw / 2, bt + bh * 1.05], [x0, bt + bh * 0.97]]);
  o.lampG += pointgrey_r(x0 + bw * 0.44, bt + bh * 0.16, bw * 0.12, bh * 0.52);
  return [x, y - h * 0.92, h]; }
// a student sitting on the grass, s tall, facing f (1 right, -1 left); top: the shirt's colour key
function pointgrey_sitter(o, x, y, s, f, top, book, rnd) { var u = s / 30, X = function (a) { return x + f * a * u; };
  o.shadow += pointgrey_e(x + f * 2 * u, y + 0.5 * u, 13 * u, 2.2 * u);
  o.navy += pointgrey_pg([[X(-6), y], [X(-4), y - 5 * u], [X(7), y - 9 * u], [X(11), y - 7 * u], [X(10), y], [X(6), y - 4 * u], [X(4), y - 1 * u]]);
  o[top] += pointgrey_pg([[X(-7), y - 3 * u], [X(-6.5), y - 16 * u], [X(-3), y - 19 * u], [X(1), y - 18 * u], [X(2), y - 9 * u], [X(4), y - 6 * u], [X(1), y - 3 * u]]);
  o.skin += pointgrey_c(X(-2.6), y - 22.6 * u, 3.7 * u) + pointgrey_c(X(5), y - 8 * u, 1.4 * u);
  o.post += pointgrey_pg([[X(-6.6), y - 22.6 * u], [X(-5.6), y - 26.2 * u], [X(-2.4), y - 27 * u], [X(0.8), y - 25 * u], [X(0.6), y - 23.4 * u], [X(-3), y - 24 * u], [X(-4.2), y - 19.6 * u]]);
  if (book) o.lampG += pointgrey_pg([[X(3), y - 9 * u], [X(9), y - 11 * u], [X(9.5), y - 9.6 * u], [X(3.6), y - 7.6 * u]]);
  else o.post += pointgrey_r(Math.min(X(-12), X(-6)), y - 7 * u, 6 * u, 7 * u); }

// ---------- buildings ----------
// The library: a Collegiate Gothic hall of grey granite. A tall centre with a great traceried window over a deep pointed doorway,
// octagonal turrets at its corners, long buttressed wings either side with paired lancets, pinnacles and crenellations,
// slate roofs behind the parapets, ivy on the wings.
function pointgrey_library(B, lx, b, u, dk, wins, rnd) {
  var cw = 112 * u, ch = 176 * u, ww = 106 * u, wh = 116 * u, tw = 26 * u, k, m;
  var blocks = function (x0, y0, w, h) { var rh = 4.6 * u, y, x; for (y = y0 + rh; y < y0 + h - 1; y += rh) for (x = x0 + rnd() * 6 * u; x < x0 + w - 3 * u; x += (7 + rnd() * 9) * u) { var bw = (5 + rnd() * 8) * u, v = rnd(); bw = Math.min(bw, x0 + w - x); if (v < 0.1) B.HI += pointgrey_r(x, y, bw, rh - 0.7 * u); else if (v < 0.24) B.LO += pointgrey_r(x, y, bw, rh - 0.7 * u); }
    for (y = y0 + rh; y < y0 + h; y += rh) B.LO += pointgrey_r(x0, y - 0.35 * u, w, 0.5 * u); };
  // the wings
  [-1, 1].forEach(function (sd) { var x0 = sd < 0 ? lx - cw / 2 - ww : lx + cw / 2, x1 = x0 + ww, nb = 5, bay = ww / nb, top = b - wh;
    // slate roof behind the parapet, with chimneys and a dormer
    B.slate += pointgrey_pg([[x0 + 3 * u, top], [x0 + 12 * u, top - 26 * u], [x1 - 12 * u, top - 26 * u], [x1 - 3 * u, top]]);
    for (k = 1; k < 6; k++) B.LO += pointgrey_r(x0 + (3 + 9 * k / 6) * u, top - 26 * u * k / 6, ww - (6 + 18 * k / 6) * u, 0.7 * u);
    B.HI += pointgrey_r(x0 + 12 * u, top - 26 * u, ww - 24 * u, 1.2 * u);
    var chx = sd < 0 ? x0 + 22 * u : x1 - 30 * u; B.stone += pointgrey_r(chx, top - 36 * u, 8 * u, 14 * u) + pointgrey_r(chx - 1 * u, top - 38 * u, 10 * u, 3 * u); B.LO += pointgrey_r(chx + 5 * u, top - 35 * u, 3 * u, 13 * u);
    var dx = (x0 + x1) / 2 - sd * 6 * u; B.stone += pointgrey_pg([[dx - 6 * u, top - 4 * u], [dx - 6 * u, top - 15 * u], [dx, top - 21 * u], [dx + 6 * u, top - 15 * u], [dx + 6 * u, top - 4 * u]]); B.win += pointgrey_pg(pointgrey_arch(dx, top - 6 * u, 5 * u, 9 * u));
    // the wall, its parapet and string courses
    B.stone += pointgrey_r(x0, top, ww, wh) + pointgrey_mer(x0, x1, top, 7 * u);
    blocks(x0, top, ww, wh);
    B.trace += pointgrey_r(x0 - 1, top - 1.5 * u, ww + 2, 2.4 * u) + pointgrey_r(x0, top + 6 * u, ww, 1.6 * u) + pointgrey_r(x0, b - wh * 0.5, ww, 1.8 * u);
    B.LO += pointgrey_r(x0, top + 7.6 * u, ww, 1.4 * u) + pointgrey_r(x0, b - wh * 0.5 + 1.8 * u, ww, 1.2 * u);
    for (k = 0; k < nb; k++) { var bx = x0 + bay * (k + 0.5);
      [-0.2, 0.2].forEach(function (o) { var wx = bx + o * bay, lw = bay * 0.22, ut = b - wh * 0.86, us = b - wh * 0.56, lt = b - wh * 0.42, ls = b - wh * 0.12;
        // an upper lancet under a hood mould, with leaded lights; below it a square-headed window with a mullion and transom
        B.LO += pointgrey_pg(pointgrey_arch(wx + 1 * u, us + 1.6 * u, lw + 2.6 * u, us - ut + 3.4 * u)) + pointgrey_r(wx - lw / 2 - 1 * u, lt - 1 * u, lw + 2.8 * u, ls - lt + 2.6 * u);
        var lit1 = dk && rnd() < 0.5, lit2 = dk && rnd() < 0.38;
        if (lit1) { B.winLit += pointgrey_pg(pointgrey_arch(wx, us, lw, us - ut)); wins.push([wx - lw / 2, ut, lw, us - ut, 0]); } else B.win += pointgrey_pg(pointgrey_arch(wx, us, lw, us - ut));
        if (lit2) { B.winLit += pointgrey_r(wx - lw / 2, lt, lw, ls - lt); wins.push([wx - lw / 2, lt, lw, ls - lt, 0]); } else B.win += pointgrey_r(wx - lw / 2, lt, lw, ls - lt);
        B.trace += pointgrey_archRing(wx, us + 0.4 * u, lw + 3 * u, us - ut + 2.6 * u, 1 * u) + pointgrey_r(wx - lw / 2 - 1.4 * u, us, lw + 2.8 * u, 1.2 * u) + pointgrey_r(wx - lw / 2 - 1.4 * u, ls, lw + 2.8 * u, 1.4 * u);
        B.lead += pointgrey_r(wx - 0.3 * u, ut + 3 * u, 0.6 * u, us - ut - 3 * u) + pointgrey_r(wx - 0.3 * u, lt, 0.6 * u, ls - lt) + pointgrey_r(wx - lw / 2, lt + (ls - lt) * 0.36, lw, 0.6 * u);
        for (m = 1; m < 4; m++) B.lead += pointgrey_r(wx - lw / 2, ut + (us - ut) * (0.25 + m * 0.18), lw, 0.45 * u); }); }
    // buttresses between the bays, stepped twice, each with a pinnacle above the parapet
    for (k = 0; k <= nb; k++) { var px = x0 + bay * k, bw = 6.4 * u; if ((k === 0 && sd > 0) || (k === nb && sd < 0)) continue;
      B.stone += pointgrey_pg([[px - bw / 2, b], [px - bw / 2, b - wh * 0.5], [px - bw * 0.36, b - wh * 0.58], [px - bw * 0.36, b - wh * 0.86], [px - bw * 0.26, b - wh * 0.92], [px - bw * 0.26, top], [px + bw * 0.26, top], [px + bw * 0.26, b - wh * 0.92], [px + bw * 0.36, b - wh * 0.86], [px + bw * 0.36, b - wh * 0.58], [px + bw / 2, b - wh * 0.5], [px + bw / 2, b]]);
      B.stone += pointgrey_pin(px, top - 5 * u, bw * 0.56, 16 * u);
      B.HI += pointgrey_r(px - bw / 2, b - wh * 0.5, bw * 0.28, wh * 0.5) + pointgrey_r(px - bw * 0.36, b - wh * 0.86, bw * 0.22, wh * 0.28) + pointgrey_pg([[px - bw / 2, b - wh * 0.5], [px + bw / 2, b - wh * 0.5], [px + bw * 0.36, b - wh * 0.58], [px - bw * 0.36, b - wh * 0.58]]);
      B.LO += pointgrey_r(px + bw * 0.16, b - wh * 0.5, bw * 0.34, wh * 0.5) + pointgrey_r(px + bw * 0.12, b - wh * 0.86, bw * 0.24, wh * 0.28) + pointgrey_r(px + bw * 0.08, top - 21 * u, bw * 0.18, 16 * u); }
    // ivy climbing the wing's outer end and spreading along its foot
    var ivx = sd < 0 ? x0 + 4 * u : x1 - 4 * u, nI = 70;
    for (k = 0; k < nI; k++) { var f = rnd(), iy = b - f * wh * 0.92, spread = (1 - f) * 26 * u + 6 * u, ix = ivx - sd * rnd() * spread, ir = (1.6 + rnd() * 2.6) * u;
      B.ivy += pointgrey_c(ix, iy, ir); if (rnd() < 0.45) B.ivyLit += pointgrey_c(ix - ir * 0.3, iy - ir * 0.35, ir * 0.55); }
    for (k = 0; k < 40; k++) { var jx = x0 + rnd() * ww, jy = b - rnd() * wh * 0.18, jr = (1.4 + rnd() * 2.2) * u; B.ivy += pointgrey_c(jx, jy, jr); if (rnd() < 0.4) B.ivyLit += pointgrey_c(jx - jr * 0.3, jy - jr * 0.3, jr * 0.5); }
  });
  // the centre block: roof, wall, a raised middle to its parapet with a niche
  var ct = b - ch;
  B.slate += pointgrey_pg([[lx - cw / 2 + 4 * u, ct], [lx - cw * 0.3, ct - 22 * u], [lx + cw * 0.3, ct - 22 * u], [lx + cw / 2 - 4 * u, ct]]);
  B.stone += pointgrey_r(lx - cw / 2, ct, cw, ch) + pointgrey_mer(lx - cw / 2, lx - cw * 0.18, ct, 9 * u) + pointgrey_mer(lx + cw * 0.18, lx + cw / 2, ct, 9 * u);
  B.stone += pointgrey_pg([[lx - cw * 0.18, ct + 1], [lx - cw * 0.18, ct - 12 * u], [lx - cw * 0.08, ct - 12 * u], [lx - cw * 0.08, ct - 18 * u], [lx, ct - 26 * u], [lx + cw * 0.08, ct - 18 * u], [lx + cw * 0.08, ct - 12 * u], [lx + cw * 0.18, ct - 12 * u], [lx + cw * 0.18, ct + 1]]);
  B.LO += pointgrey_pg(pointgrey_arch(lx, ct - 2 * u, 7 * u, 14 * u));
  blocks(lx - cw / 2, ct, cw, ch);
  B.trace += pointgrey_r(lx - cw / 2 - 1, ct - 2 * u, cw + 2, 3 * u) + pointgrey_r(lx - cw / 2, ct + 8 * u, cw, 2 * u);
  B.LO += pointgrey_r(lx + cw * 0.36, ct, cw * 0.14, ch) + pointgrey_r(lx - cw / 2, ct + 10 * u, cw, 1.6 * u);
  // the great window: a deep moulded reveal, three lights with leading, cusped heads and a rose
  var gw = cw * 0.56, gh = ch * 0.5, gs = b - ch * 0.36, top = gs - gh, sp = gs - gh + gw * 0.62, lw = gw / 3;
  B.LO += pointgrey_pg(pointgrey_arch(lx + 1 * u, gs + 5 * u, gw + 14 * u, gh + 14 * u));
  B.trace += pointgrey_archRing(lx, gs + 3 * u, gw + 10 * u, gh + 10 * u, 2 * u);
  B.deep += pointgrey_pg(pointgrey_arch(lx + 2 * u, gs + 2 * u, gw + 4 * u, gh + 5 * u));
  if (dk) { B.winLit += pointgrey_pg(pointgrey_arch(lx, gs, gw, gh)); wins.push([lx - gw / 2, top, gw, gh, 2]); } else B.win += pointgrey_pg(pointgrey_arch(lx, gs, gw, gh));
  for (k = 0; k < 3; k++) { var ax = lx - gw / 2 + lw * (k + 0.5); for (m = 0; m < 8; m++) B.lead += pointgrey_r(ax - lw / 2, sp + (gs - sp) * (m + 1) / 9, lw, 0.45 * u); B.lead += pointgrey_r(ax - 0.25 * u, sp, 0.5 * u, gs - sp); }
  B.HI += pointgrey_pg([[lx - gw / 2, gs], [lx - gw / 2 + lw * 0.5, gs], [lx - gw * 0.2, top + gh * 0.4], [lx - gw / 2, top + gh * 0.5]]);
  for (k = 0; k < 2; k++) B.trace += pointgrey_r(lx - gw / 2 + lw * (k + 1) - 1.2 * u, sp - 2 * u, 2.4 * u, gs - sp + 2 * u);
  B.trace += pointgrey_r(lx - gw / 2, gs - (gs - sp) * 0.5, gw, 1.6 * u);
  for (k = 0; k < 3; k++) { var ax2 = lx - gw / 2 + lw * (k + 0.5); B.trace += pointgrey_archRing(ax2, sp + lw * 0.5, lw - 2.4 * u, lw * 1.25, 1.3 * u) + pointgrey_ring(ax2, sp - lw * 0.2, lw * 0.18, 1 * u); }
  B.trace += pointgrey_ring(lx, top + gh * 0.2, gw * 0.2, 1.6 * u) + pointgrey_ring(lx, top + gh * 0.2, gw * 0.075, 1.2 * u);
  for (k = 0; k < 8; k++) { var ra = k / 8 * Math.PI * 2; B.trace += pointgrey_r(lx + Math.cos(ra) * gw * 0.075 - 0.5 * u, top + gh * 0.2 + Math.sin(ra) * gw * 0.075 - 0.5 * u, 1 * u, 1 * u) + pointgrey_ring(lx + Math.cos(ra) * gw * 0.138, top + gh * 0.2 + Math.sin(ra) * gw * 0.138, gw * 0.05, 0.9 * u); }
  // a band of blind arcading and a carved string course over the doorway
  for (k = 0; k < 9; k++) { var bxa = lx - cw * 0.4 + k * cw * 0.1; B.LO += pointgrey_pg(pointgrey_arch(bxa, gs + ch * 0.085, cw * 0.065, ch * 0.06)); B.trace += pointgrey_r(bxa + cw * 0.047, gs + ch * 0.02, 1.4 * u, ch * 0.065); }
  B.trace += pointgrey_r(lx - cw / 2, gs + 4 * u, cw, 2 * u) + pointgrey_r(lx - cw / 2, gs + ch * 0.095, cw, 1.8 * u);
  // the doorway: three orders of moulding, oak doors, a lantern either side and steps
  var dw = cw * 0.3, dh = ch * 0.22;
  B.LO += pointgrey_pg(pointgrey_arch(lx + 1.5 * u, b, dw + 16 * u, dh + 12 * u));
  B.trace += pointgrey_archRing(lx, b, dw + 14 * u, dh + 10 * u, 2.2 * u) + pointgrey_archRing(lx, b, dw + 8 * u, dh + 6 * u, 1.6 * u);
  B.deep += pointgrey_pg(pointgrey_arch(lx, b, dw + 2 * u, dh + 1 * u));
  if (dk) { B.winLit += pointgrey_pg(pointgrey_arch(lx, b - 2 * u, dw * 0.8, dh * 0.82)); wins.push([lx - dw * 0.4, b - dh * 0.82, dw * 0.8, dh * 0.82, 0]); }
  else { for (k = 1; k < 6; k++) B.LO += pointgrey_r(lx - dw / 2 + dw * k / 6 - 0.4 * u, b - dh * 0.8, 0.8 * u, dh * 0.8); B.trace += pointgrey_c(lx - 2.2 * u, b - dh * 0.4, 0.9 * u) + pointgrey_c(lx + 2.2 * u, b - dh * 0.4, 0.9 * u); }
  [-1, 1].forEach(function (sd) { var qx = lx + sd * (dw / 2 + 12 * u); B.win += pointgrey_r(qx - 2.4 * u, b - dh * 0.72, 4.8 * u, 7 * u) + pointgrey_r(qx - 0.5 * u, b - dh * 0.72 + 7 * u, 1 * u, 4 * u);
    B.winLit += pointgrey_r(qx - 1.6 * u, b - dh * 0.72 + 1.4 * u, 3.2 * u, 4.4 * u); if (dk) wins.push([qx - 2 * u, b - dh * 0.72, 4 * u, 6 * u, 0]); });
  B.trace += pointgrey_r(lx - dw * 0.9, b - 2 * u, dw * 1.8, 2 * u) + pointgrey_r(lx - dw * 1.05, b, dw * 2.1, 2 * u) + pointgrey_r(lx - dw * 1.2, b + 2 * u, dw * 2.4, 2 * u);
  B.LO += pointgrey_r(lx - dw * 0.9, b - 0.6 * u, dw * 1.8, 0.6 * u) + pointgrey_r(lx - dw * 1.05, b + 1.4 * u, dw * 2.1, 0.6 * u);
  // the octagonal turrets at the corners: lit, front and shaded faces, a corbel table and crenellated crown, arrow slits
  [-1, 1].forEach(function (sd) { var tx = lx + sd * cw / 2, th = ch + 40 * u, tt = b - th;
    B.stone += pointgrey_r(tx - tw / 2, tt, tw, th);
    blocks(tx - tw / 2, tt, tw, th);
    B.HI += pointgrey_r(tx - tw / 2, tt, tw * 0.26, th);
    B.LO += pointgrey_r(tx + tw * 0.24, tt, tw * 0.26, th) + pointgrey_r(tx + tw * 0.36, tt, tw * 0.14, th);
    B.stone += pointgrey_r(tx - tw * 0.64, tt - 7 * u, tw * 1.28, 8 * u) + pointgrey_mer(tx - tw * 0.64, tx + tw * 0.64, tt - 7 * u, 7 * u);
    B.trace += pointgrey_r(tx - tw * 0.64, tt - 7 * u, tw * 1.28, 1.6 * u);
    for (m = 0; m < 6; m++) B.LO += pointgrey_pg(pointgrey_arch(tx - tw * 0.54 + m * tw * 0.216, tt + 4 * u, tw * 0.13, 4 * u));
    B.LO += pointgrey_pg([[tx - tw * 0.64, tt + 1 * u], [tx + tw * 0.64, tt + 1 * u], [tx + tw / 2, tt + 6 * u], [tx - tw / 2, tt + 6 * u]]);
    for (m = 0; m < 5; m++) { var sy = tt + 24 * u + m * th * 0.17; B.deep += pointgrey_pg(pointgrey_arch(tx, sy, 3.4 * u, 12 * u)); B.trace += pointgrey_r(tx - 3 * u, sy, 6 * u, 1 * u); }
    for (m = 1; m < 4; m++) B.trace += pointgrey_r(tx - tw / 2, tt + th * m / 4, tw, 1.4 * u); });
  // the plinth
  B.deep += pointgrey_r(lx - cw / 2 - ww, b - 4 * u, cw + ww * 2, 4 * u);
  B.HI += pointgrey_r(lx - cw / 2 - ww, b - 4.6 * u, cw + ww * 2, 0.8 * u);
  return {l: lx - cw / 2 - ww, r: lx + cw / 2 + ww, top: b - ch - 47 * u}; }

// The clock tower: a slim shaft of board-marked concrete on four corner piers, open between them and crossed by tie beams;
// the carillon's bells in an open storey high up, a clock on each face, a thin roof slab. Stands on a stepped plinth in a paved circle.
function pointgrey_tower(T, x, b, w, h, u, anim) {
  var top = b - h, k, pw = w * 0.22;
  T.tconc += pointgrey_e(x, b + 2 * u, w * 2.6, w * 0.34);
  T.tshade += pointgrey_eRing(x, b + 2 * u, w * 2.6, w * 0.34, 1.2 * u);
  for (k = 0; k < 7; k++) { var a = k / 7 * Math.PI; T.tshade += pointgrey_r(x + Math.cos(a) * w * 2.2 - 0.4 * u, b + 2 * u + Math.sin(a) * w * 0.2, 0.8 * u, w * 0.1); }
  T.tconc += pointgrey_r(x - w * 0.9, b - 10 * u, w * 1.8, 10 * u) + pointgrey_r(x - w * 1.1, b - 4 * u, w * 2.2, 4 * u);
  T.tshade += pointgrey_r(x - w * 0.9, b - 4.6 * u, w * 1.8, 0.8 * u) + pointgrey_r(x + w * 0.5, b - 10 * u, w * 0.4, 6 * u) + pointgrey_r(x + w * 0.6, b - 4 * u, w * 0.5, 4 * u);
  // the open shaft: the far piers seen through it, tie beams, then the near piers
  var s0 = top + w * 2.7, s1 = b - 10 * u, n = 8, st = (s1 - s0) / n;
  T.tdark += pointgrey_r(x - w / 2 + pw, s0, w - pw * 2, s1 - s0);
  T.tshade += pointgrey_r(x - w * 0.1, s0, w * 0.2, s1 - s0);
  for (k = 0; k <= n; k++) T.tconc += pointgrey_r(x - w / 2, s0 + k * st - 2.6 * u, w, 2.6 * u);
  for (k = 0; k <= n; k++) T.tshade += pointgrey_r(x - w / 2 + pw, s0 + k * st - 0.6 * u, w - pw * 2, 0.6 * u);
  T.tconc += pointgrey_r(x - w / 2, top + w * 0.5, pw, h - w * 0.5) + pointgrey_r(x + w / 2 - pw, top + w * 0.5, pw, h - w * 0.5);
  for (k = 0; k < 60; k++) { var yy = s0 + k * (s1 - s0) / 60; T.tshade += pointgrey_r(x - w / 2, yy, pw, 0.45) + pointgrey_r(x + w / 2 - pw, yy, pw, 0.45); }
  T.tshade += pointgrey_r(x + w / 2 - pw * 0.55, top + w * 0.5, pw * 0.55, h - w * 0.5 - 10 * u) + pointgrey_r(x - w / 2 + pw * 0.4, s0, 0.6 * u, s1 - s0);
  // the carillon storey: an open frame with bells on a headstock, louvres below
  var cy0 = top + w * 1.6, ch2 = w * 1.05;
  T.tdark += pointgrey_r(x - w / 2 + pw, cy0, w - pw * 2, ch2);
  T.tconc += pointgrey_r(x - w / 2 + pw, cy0 + ch2 * 0.12, w - pw * 2, 1.2 * u);
  [[-0.17, 0.42, 0.16], [0.05, 0.38, 0.14], [0.2, 0.44, 0.1], [-0.12, 0.78, 0.1], [0.06, 0.8, 0.08], [0.18, 0.79, 0.07]].forEach(function (q) { var bx = x + q[0] * w, by = cy0 + q[1] * ch2, bs = q[2] * w;
    T.bronze += pointgrey_pg([[bx - bs, by + bs * 1.3], [bx - bs * 0.85, by + bs * 1.1], [bx - bs * 0.6, by], [bx - bs * 0.5, by - bs * 0.5], [bx, by - bs * 0.7], [bx + bs * 0.5, by - bs * 0.5], [bx + bs * 0.6, by], [bx + bs * 0.85, by + bs * 1.1], [bx + bs, by + bs * 1.3]]); });
  T.tconc += pointgrey_r(x - w / 2 + pw, cy0 + ch2 * 0.58, w - pw * 2, 1 * u);
  for (k = 0; k < 6; k++) T.tconc += pointgrey_r(x - w / 2 + pw, top + w * 2.7 - 4 * u - k * 1.6 * u, w - pw * 2, 0.7 * u);
  // the clock storey, proud of the shaft, and the roof slab with its shadow
  T.tconc += pointgrey_r(x - w * 0.62, top + w * 0.3, w * 1.24, w * 1.34) + pointgrey_r(x - w * 0.74, top, w * 1.48, w * 0.3);
  T.tshade += pointgrey_r(x - w * 0.74, top + w * 0.24, w * 1.48, w * 0.06) + pointgrey_r(x + w * 0.4, top + w * 0.3, w * 0.22, w * 1.34) + pointgrey_r(x - w * 0.62, top + w * 0.3, w * 1.24, w * 0.08) + pointgrey_r(x - w * 0.62, top + w * 1.58, w * 1.24, w * 0.05);
  var clock = {x: x - w * 0.04, y: top + w * 0.97, r: w * 0.42};
  T.clock += pointgrey_c(clock.x, clock.y, clock.r);
  T.hands += pointgrey_ring(clock.x, clock.y, clock.r, Math.max(0.8, clock.r * 0.09)) + pointgrey_ring(clock.x, clock.y, clock.r * 0.84, Math.max(0.3, clock.r * 0.02));
  for (k = 0; k < 12; k++) { var a2 = k / 12 * Math.PI * 2; T.hands += pointgrey_hand(clock.x + Math.sin(a2) * clock.r * 0.74, clock.y - Math.cos(a2) * clock.r * 0.74, clock.r * 0.12, Math.max(0.35, clock.r * (k % 3 ? 0.03 : 0.06)), a2); }
  // the side face, seen edge-on
  T.clock += pointgrey_e(x + w * 0.51, clock.y, w * 0.05, clock.r * 0.9);
  if (!anim) T.hands += pointgrey_hand(clock.x, clock.y, clock.r * 0.5, clock.r * 0.07, -1.05) + pointgrey_hand(clock.x, clock.y, clock.r * 0.72, clock.r * 0.05, 1.05) + pointgrey_c(clock.x, clock.y, clock.r * 0.08);
  return clock; }

// The arts hall: a long modernist block of board-formed concrete, two storeys of deep-set windows between thin fins
// over a recessed glazed ground floor on columns
function pointgrey_hall(B, x0, x1, b, h, u, dk, wins, occ, rnd) {
  var w = x1 - x0, k, up = h * 0.66, gf = h - up, top = b - h, bay = 15 * u, nb = Math.floor(w / bay);
  B.conc += pointgrey_r(x0, top, w, up) + pointgrey_r(x0 - 4 * u, top - 4 * u, w + 8 * u, 4 * u);
  B.slate += pointgrey_cr(x0 - 4 * u, top - 5 * u, w + 8 * u, 1.4 * u, occ) + pointgrey_cr(x0 + w * 0.6, top - 12 * u, w * 0.12, 8 * u, occ);
  B.win += pointgrey_cr(x0, top + up, w, gf, occ);
  for (k = 0; k < 2; k++) { var fy = top + 6 * u + k * up * 0.47, fh = up * 0.36;
    B.win += pointgrey_cr(x0 + 2 * u, fy, w - 4 * u, fh, occ);
    B.LO += pointgrey_cr(x0, fy + fh, w, 2 * u, occ);
    for (var q = 0; q <= nb; q++) { var fx = x0 + q * bay; if (pointgrey_in(fx, occ, fy + fh)) continue; B.conc += pointgrey_r(fx - 1.1 * u, fy - 1, 2.2 * u, fh + 2); B.HI += pointgrey_r(fx - 1.1 * u, fy - 1, 0.8 * u, fh + 2); B.LO += pointgrey_r(fx + 1.1 * u, fy, 1.6 * u, fh);
      if (dk && q < nb && rnd() < 0.35 && !pointgrey_in(fx + bay / 2, occ, fy + fh)) { B.winLit += pointgrey_r(fx + 1.4 * u, fy + 1, bay - 2.8 * u, fh - 2); wins.push([fx + 1.4 * u, fy + 1, bay - 2.8 * u, fh - 2, 1]); } } }
  for (k = 0; k <= Math.floor(w / (bay * 2)); k++) { var cx = x0 + k * bay * 2; if (pointgrey_in(cx, occ, b)) continue; B.conc += pointgrey_r(cx - 1.6 * u, top + up, 3.2 * u, gf); B.LO += pointgrey_r(cx + 1.6 * u, top + up, 1.4 * u, gf); }
  B.LO2 += pointgrey_cr(x0, top + up, w, gf * 0.3, occ);
  B.HI += pointgrey_cr(x0 - 4 * u, top - 4 * u, w + 8 * u, 1 * u, occ);
  for (k = 0; k < 14; k++) B.LO += pointgrey_cr(x0, top + up * k / 14, w, 0.45, occ); }

// The concert hall: a tall drum clad in standing-seam zinc, with a glass lobby and canopy beside it
function pointgrey_drum(B, x, b, R, h, u, dk, wins) {
  var ry = R * 0.12, k, band = function (f0, f1, t0, t1) { var p = [], n = 12, i;
      for (i = 0; i <= n; i++) { var f = f0 + (f1 - f0) * i / n; p.push([x + R * f, b - h * t1]); }
      for (i = n; i >= 0; i--) { var g = f0 + (f1 - f0) * i / n; p.push([x + R * g, b - h * t0 + (t0 === 0 ? ry * Math.sqrt(Math.max(0, 1 - g * g)) : 0)]); } return pointgrey_pg(p); };
  // the lobby, behind the drum's right side
  var lx0 = x + R * 0.7, lw = 104 * u, lh = 44 * u;
  B.glass += pointgrey_r(lx0, b - lh, lw, lh + ry * 0.6);
  B.zinc += band(-1, 1, 0, 1);
  B.HI += band(-0.7, -0.3, 0, 1) + band(-0.55, -0.42, 0, 1);
  B.LO += band(0.3, 1, 0, 1) + band(0.68, 1, 0, 1) + band(-1, -0.9, 0, 1);
  for (k = 1; k < 30; k++) { var f = -Math.cos(k / 30 * Math.PI), sx = x + R * f, by = b + ry * Math.sqrt(1 - f * f); B.LO += pointgrey_r(sx - 0.45, b - h, 0.9, by - (b - h)); }
  for (k = 1; k < 5; k++) { var yy = b - h * k / 5; B.LO += band(-1, 1, k / 5 - 0.004, k / 5); }
  B.slate += pointgrey_e(x, b - h, R + 3 * u, ry * 1.2) + pointgrey_r(x - R - 3 * u, b - h - 2.5 * u, R * 2 + 6 * u, 2.5 * u);
  B.LO2 += band(-1, 1, 0.97, 0.995);
  B.slate += pointgrey_cr(lx0, b - lh, 1.6 * u, lh, null);
  for (k = 1; k <= 8; k++) B.slate += pointgrey_r(lx0 + lw * k / 8 - 0.8 * u, b - lh, 1.6 * u, lh + ry * 0.6);
  B.slate += pointgrey_r(lx0 - 4 * u, b - lh - 4 * u, lw + 14 * u, 4.5 * u) + pointgrey_r(lx0, b - lh * 0.5, lw, 1.2 * u) + pointgrey_r(lx0 + lw * 0.3, b - lh * 0.34, lw * 0.4, 2.4 * u);
  B.HI += pointgrey_pg([[lx0 + lw * 0.1, b - lh], [lx0 + lw * 0.22, b - lh], [lx0 + lw * 0.08, b], [lx0 - lw * 0.02, b]]) + pointgrey_pg([[lx0 + lw * 0.55, b - lh], [lx0 + lw * 0.6, b - lh], [lx0 + lw * 0.48, b], [lx0 + lw * 0.43, b]]);
  if (dk) for (k = 0; k < 8; k++) if (hash(k + 61) < 0.6) { B.winLit += pointgrey_r(lx0 + lw * k / 8 + 1.2 * u, b - lh + 1, lw / 8 - 2.4 * u, lh * 0.48); wins.push([lx0 + lw * k / 8 + 1, b - lh + 1, lw / 8 - 2, lh - 2, 3]); }
  return {l: x - R, r: lx0 + lw}; }

// The glass learning centre beside the library: a curtain wall of tinted glass, its mullions and spandrels, a thin roof
function pointgrey_glassWing(B, x0, x1, b, h, u, dk, wins, occ) {
  var w = x1 - x0, k, q, nx = Math.max(4, Math.round(w / (16 * u))), ny = 5;
  B.glass += pointgrey_r(x0, b - h, w, h);
  for (k = 0; k < 4; k++) { var dx0 = x0 + w * (0.05 + k * 0.28); B.glassD += pointgrey_pg([[dx0, b - h], [dx0 + w * 0.12, b - h], [dx0 + w * 0.02, b], [dx0 - w * 0.1, b]]); }
  for (k = 0; k <= nx; k++) { var mx = x0 + w * k / nx; if (!pointgrey_in(mx, occ)) B.slate += pointgrey_r(mx - 0.6 * u, b - h, 1.2 * u, h); }
  for (k = 1; k < ny; k++) { B.slate += pointgrey_cr(x0, b - h * k / ny - 0.6 * u, w, 1.2 * u, occ); B.HI += pointgrey_cr(x0, b - h * k / ny - 3.4 * u, w, 2.6 * u, occ); }
  B.slate += pointgrey_cr(x0 - 4 * u, b - h - 5 * u, w + 8 * u, 5 * u, occ);
  for (k = 0; k < nx; k++) for (q = 0; q < ny; q++) { var cx = x0 + w * (k + 0.5) / nx; if (dk && !pointgrey_in(cx, occ) && hash(k * 7 + q * 3 + 1) < 0.3) { B.winLit += pointgrey_r(x0 + w * k / nx + 1.2 * u, b - h * (q + 1) / ny + 1, w / nx - 2.4 * u, h / ny - 4 * u); wins.push([x0 + w * k / nx + 2, b - h * (q + 1) / ny + 2, w / nx - 4, h / ny - 5, 1]); } } }

// ---------- the buildings near the crossing (painted last in their layer, with their own colours) ----------
// rough ashlar: a few lighter and darker blocks in courses, and the bed joints
function pointgrey_blocks(F, x0, y0, w, h, v, rnd) { var rh = 2.2 * v, y, x;
  for (y = y0 + rh; y < y0 + h - 1; y += rh) { F.tex += pointgrey_r(x0, y - 0.15 * v, w, 0.22 * v);
    for (x = x0 + rnd() * 3 * v; x < x0 + w - 2 * v; x += (3.5 + rnd() * 4.5) * v) { var bw = Math.min((2.5 + rnd() * 4) * v, x0 + w - x); if (rnd() < 0.16) F.tex += pointgrey_r(x, y, bw, rh - 0.3 * v); } } }
// A stone hall of the 1920s, like the first buildings on the mall: three storeys of paired mullioned windows in granite,
// a crenellated entrance tower with a Tudor-arched door and an oriel over it, end bays set forward. x0 is the end nearer the mall.
function pointgrey_oldHall(F, x0, x1, b, h, sd, dk, wins, rnd) {
  var v = h / 60, w = Math.abs(x1 - x0), L = Math.min(x0, x1), R = Math.max(x0, x1), top = b - h, k, fl;
  F.stone += pointgrey_r(L, top, w, h) + pointgrey_mer(L, R, top, 3.2 * v);
  pointgrey_blocks(F, L, top, w, h, v, rnd);
  F.HI += pointgrey_r(L, top - 0.8 * v, w, 1 * v) + pointgrey_r(L, top + 3 * v, w, 0.8 * v) + pointgrey_r(L, b - h * 0.36, w, 0.7 * v);
  F.LO += pointgrey_r(L, top + 3.8 * v, w, 0.6 * v) + pointgrey_r(L, b - 3 * v, w, 3 * v);
  // the end bay at the mall end, set forward: lit on its face, a shadowed return
  var eb = 16 * v, ex = sd < 0 ? R - eb : L;
  F.stone += pointgrey_r(ex, top - 2 * v, eb, h + 2 * v) + pointgrey_mer(ex, ex + eb, top - 2 * v, 3.2 * v);
  pointgrey_blocks(F, ex, top - 2 * v, eb, h + 2 * v, v, rnd);
  F.LO += pointgrey_r(sd < 0 ? ex - 1.4 * v : ex + eb, top - 2 * v, 1.4 * v, h + 2 * v);
  F.HI += pointgrey_r(ex, top - 2.8 * v, eb, 1 * v);
  // the entrance tower
  var tx = sd < 0 ? R - 48 * v : L + 48 * v, tw = 24 * v, tt = top - 16 * v;
  F.stone += pointgrey_r(tx - tw / 2, tt, tw, b - tt) + pointgrey_mer(tx - tw / 2, tx + tw / 2, tt, 3.2 * v);
  pointgrey_blocks(F, tx - tw / 2, tt, tw, b - tt, v, rnd);
  F.LO += pointgrey_r(tx + tw / 2 - 2.4 * v, tt, 2.4 * v, b - tt) + pointgrey_r(tx + tw / 2, top, 1.6 * v, h);
  F.HI += pointgrey_r(tx - tw / 2, tt - 0.8 * v, tw, 1 * v) + pointgrey_r(tx - tw / 2, tt, 1.4 * v, b - tt);
  // windows: paired lights with a mullion, a transom and a sill, on each floor
  var bay = 11 * v;
  for (fl = 0; fl < 3; fl++) { var wy = top + 8 * v + fl * 17 * v, wh = fl === 0 ? 9 * v : 10 * v;
    for (var x = L + 3 * v; x < R - 8 * v; x += bay) { if (Math.abs(x + 4 * v - tx) < tw / 2 + 3 * v) continue; var ww = 8 * v;
      var lit = dk && rnd() < 0.4; F.LO += pointgrey_r(x + 0.6 * v, wy + 0.6 * v, ww, wh); if (lit) { F.lit += pointgrey_r(x, wy, ww, wh); wins.push([x, wy, ww, wh, 0]); } else F.dark += pointgrey_r(x, wy, ww, wh);
      F.HI += pointgrey_r(x + ww / 2 - 0.4 * v, wy, 0.8 * v, wh) + pointgrey_r(x, wy + wh * 0.32, ww, 0.6 * v) + pointgrey_r(x - 0.8 * v, wy + wh, ww + 1.6 * v, 1 * v) + pointgrey_r(x - 0.8 * v, wy - 1.4 * v, ww + 1.6 * v, 0.9 * v); } }
  // the door: a four-centred arch in a moulded surround, and steps; an oriel of three lights over it
  var dw = 9 * v, dh = 14 * v, dyy = b - 3 * v;
  F.HI += pointgrey_pg(pointgrey_arch(tx, dyy, dw + 4 * v, dh + 3 * v));
  F.dark += pointgrey_pg(pointgrey_arch(tx, dyy, dw, dh));
  if (dk) { F.lit += pointgrey_pg(pointgrey_arch(tx, dyy, dw * 0.7, dh * 0.75)); wins.push([tx - dw * 0.35, dyy - dh * 0.75, dw * 0.7, dh * 0.75, 0]); }
  F.HI += pointgrey_r(tx - dw, b - 3 * v, dw * 2, 1.2 * v) + pointgrey_r(tx - dw * 1.3, b - 1.6 * v, dw * 2.6, 1.2 * v);
  var oy = tt + 14 * v, ow = 14 * v, oh = 16 * v;
  F.stone += pointgrey_pg([[tx - ow / 2 - 1.5 * v, oy - 2 * v], [tx + ow / 2 + 1.5 * v, oy - 2 * v], [tx + ow / 2 + 1.5 * v, oy + oh + 1 * v], [tx + ow * 0.3, oy + oh + 5 * v], [tx - ow * 0.3, oy + oh + 5 * v], [tx - ow / 2 - 1.5 * v, oy + oh + 1 * v]]);
  F.LO += pointgrey_pg([[tx - ow / 2 - 1.5 * v, oy + oh + 1 * v], [tx + ow / 2 + 1.5 * v, oy + oh + 1 * v], [tx + ow * 0.3, oy + oh + 5 * v], [tx - ow * 0.3, oy + oh + 5 * v]]);
  if (dk) { F.lit += pointgrey_r(tx - ow / 2, oy, ow, oh); wins.push([tx - ow / 2, oy, ow, oh, 0]); } else F.dark += pointgrey_r(tx - ow / 2, oy, ow, oh);
  for (k = 1; k < 3; k++) F.HI += pointgrey_r(tx - ow / 2 + ow * k / 3 - 0.5 * v, oy, 1 * v, oh); F.HI += pointgrey_r(tx - ow / 2, oy + oh * 0.3, ow, 0.7 * v);
  // a plain panel under the parapet of the tower
  F.LO += pointgrey_r(tx - 5 * v, tt + 4 * v, 10 * v, 6 * v); F.HI += pointgrey_r(tx - 4.2 * v, tt + 4.8 * v, 8.4 * v, 4.4 * v);
  return {l: L, r: R, top: tt}; }
// The new library across the crossing: pale stone panels with tall slot windows, a colonnade along its foot,
// a full-height glazed drum at the corner nearest the mall, a sunshade of slats on the roof. x1 is the end nearer the mall.
function pointgrey_newLib(F, x0, x1, b, h, sd, dk, wins, rnd) {
  var v = h / 60, w = Math.abs(x1 - x0), L = Math.min(x0, x1), R = Math.max(x0, x1), top = b - h, k;
  F.conc += pointgrey_r(L, top, w, h);
  F.dark += pointgrey_r(L - 1 * v, top - 1.4 * v, w + 2 * v, 1.4 * v);
  for (k = 1; k < 9; k++) F.LO += pointgrey_r(L, top + h * k / 9, w, 0.25 * v);
  // two storeys of tall slot windows between the panels
  var bay = 7 * v;
  for (var x = L + 3 * v; x < R - 4 * v; x += bay) { var wy = top + 5 * v, wh = 30 * v;
    var lit = dk && rnd() < 0.45; F.LO += pointgrey_r(x + 2.6 * v, wy, 0.8 * v, wh); if (lit) { F.lit += pointgrey_r(x, wy, 2.6 * v, wh); wins.push([x, wy, 2.6 * v, wh, 1]); } else F.dark += pointgrey_r(x, wy, 2.6 * v, wh);
    F.HI += pointgrey_r(x, wy + wh * 0.5, 2.6 * v, 0.6 * v); }
  F.HI += pointgrey_r(L, top + 38 * v, w, 1 * v);
  // the colonnade: a recessed glazed ground floor behind slender columns under a deep slab
  F.glass += pointgrey_r(L, top + 41 * v, w, h - 41 * v);
  F.LO += pointgrey_r(L, top + 41 * v, w, 3 * v);
  for (k = 0; k < w / (14 * v); k++) { var gx = L + k * 14 * v; F.dark += pointgrey_r(gx + 6 * v, top + 41 * v, 0.6 * v, h - 41 * v); if (dk && rnd() < 0.5) { F.lit += pointgrey_r(gx + 1 * v, top + 45 * v, 12 * v, h - 46 * v); wins.push([gx + 1 * v, top + 45 * v, 12 * v, h - 46 * v, 3]); } }
  for (k = 0; k < w / (7 * v); k++) { var px = L + k * 7 * v + 2 * v; F.conc += pointgrey_r(px, top + 41 * v, 1.4 * v, h - 41 * v); F.LO += pointgrey_r(px + 1.4 * v, top + 44 * v, 1 * v, h - 44 * v); }
  F.conc += pointgrey_r(L, top + 39 * v, w, 3 * v);
  // the glazed drum at the corner, rising above the roof, with its floor bands and mullions
  var rx = sd < 0 ? R - 2 * v : L + 2 * v, rr = 14 * v, rt = top - 10 * v, ry = rr * 0.18, n = 14;
  var drum = []; for (k = 0; k <= 16; k++) { var a = Math.PI + k / 16 * Math.PI; drum.push([rx + Math.cos(a) * rr, rt + Math.sin(a) * ry]); }
  for (k = 16; k >= 0; k--) { var a2 = Math.PI + k / 16 * Math.PI; drum.push([rx + Math.cos(a2) * rr, b - Math.sin(a2) * ry]); }
  F.glass += pointgrey_pg(drum);
  if (dk) for (k = 0; k < 4; k++) { if (k === 1) continue; var ly = rt + 6 * v + k * (b - rt - 4 * v) / 4, lh = (b - rt - 4 * v) / 4 - 4 * v; F.lit += pointgrey_r(rx - rr * (0.5 + k * 0.08), ly, rr * (0.9 + k * 0.12), lh); wins.push([rx - rr * 0.5, ly, rr, lh, 1]); }
  for (k = 1; k < n; k++) { var f = -Math.cos(k / n * Math.PI); F.dark += pointgrey_r(rx + f * rr - 0.3 * v, rt, 0.6 * v, b - rt); }
  for (k = 0; k < 4; k++) { var by = rt + 4 * v + k * (b - rt - 4 * v) / 4; F.conc += pointgrey_r(rx - rr, by, rr * 2, 1.4 * v); }
  F.HI += pointgrey_pg([[rx - rr * 0.6, rt], [rx - rr * 0.35, rt], [rx - rr * 0.5, b], [rx - rr * 0.75, b]]);
  F.conc += pointgrey_e(rx, rt, rr + 1.4 * v, ry + 1 * v); F.dark += pointgrey_r(rx - rr - 1.4 * v, rt - 1.6 * v, rr * 2 + 2.8 * v, 1.6 * v);
  // the roof's sunshade
  var sx0 = sd < 0 ? L + 6 * v : L + 22 * v, sw = Math.min(w * 0.5, 50 * v); F.dark += pointgrey_r(sx0, top - 6 * v, sw, 0.8 * v);
  for (k = 0; k <= sw / (3 * v); k++) F.dark += pointgrey_r(sx0 + k * 3 * v, top - 6 * v, 0.6 * v, 6 * v);
  return {l: L, r: R, top: rt}; }

// ---------- palette ----------
var pointgrey_C = {
  L: {glow: 'rgba(255,250,232,0.65)', haze: 'rgba(255,255,255,0.6)', cloud: 'rgba(255,255,255,0.92)', cloudSh: 'rgba(196,214,232,0.75)', star: '#FFFFFF', moon: '#FFFFFF', mare: 'rgba(0,0,0,0)',
    far: '#B2C4D6', farSnow: '#EEF3F8', farShade: 'rgba(70,95,125,0.16)',
    mtn: '#6D8A9C', mtnShade: 'rgba(26,46,68,0.3)', mtnLit: 'rgba(255,255,255,0.14)', gully: 'rgba(26,46,68,0.22)', trees: 'rgba(28,62,50,0.45)', snow: '#F7FAFD', snowShade: 'rgba(112,144,186,0.36)', ski: 'rgba(255,255,255,0.32)',
    hill: '#4D705F', hillShade: 'rgba(16,36,28,0.28)', hillLit: 'rgba(255,255,230,0.08)', hillTrees: 'rgba(20,44,34,0.4)', house: '#EDE7D9', roofs: 'rgba(84,58,44,0.55)', shore: '#2C4A3F', beach: '#D9CEB2', lhRed: '#B63A30',
    refl: 'rgba(48,82,104,0.2)', wave: 'rgba(255,255,255,0.34)', glit: 'rgba(255,253,236,0.95)',
    hull: '#29303D', hullRed: '#A2392E', white: '#F2F0EA', boxO: '#D8723A', boxB: '#3E6EA2', boxT: '#4A988C',
    fir: '#2A4839', firLit: 'rgba(160,200,120,0.2)', lawnFar: '#7DA857', lawn: '#8BB761', grass: 'rgba(40,82,22,0.2)', curb: '#C8BEAC', path: '#DED6C5', pathLine: 'rgba(120,104,84,0.3)',
    bush: '#3E6A37', rose: '#C8323A', pink: '#EA7898', yellow: '#F2C94C', flagW: '#FFFFFF', pole: '#3A3F48',
    conc: '#CFCAC0', glass: '#9CBFD5', zinc: '#A6B0BA', slate: '#5A6370', stone: '#CDC5B3', win: '#3D4D61', winLit: '#3D4D61', glassD: '#7EA2BE', lead: 'rgba(200,214,226,0.35)',
    ivy: '#4C7838', ivyLit: '#79A44F', deep: '#5C5447', LO: 'rgba(60,46,28,0.15)', LO2: 'rgba(30,24,16,0.3)', HI: 'rgba(255,255,248,0.3)', trace: '#E8E2D3',
    fStone: '#C9C0AC', fConc: '#E2DDD2', fGlass: '#8FB4CC', fDark: '#3A4A5E', fLit: '#3A4A5E', fLO: 'rgba(60,46,28,0.16)', fHI: 'rgba(255,255,248,0.4)',
    tconc: '#CAC5BB', tshade: 'rgba(40,40,50,0.2)', tdark: '#4C4A47', bronze: '#9C7B3C', clock: '#F8F4E8', hands: '#2A2E36',
    shadow: 'rgba(28,52,18,0.22)', leafA: '#C2402C', leafB: '#E8A23A', fshade: '#A59B88', fstone: '#D3CBB9', fwater: '#7EB9D6', fHi: 'rgba(255,255,255,0.6)', spray: 'rgba(255,255,255,0.9)',
    cairn: '#C93A2E', cHi: 'rgba(255,255,255,0.22)', cpaint: '#F3C433', wood: '#9A6B43',
    trunk: '#54402F', tdark2: 'rgba(20,12,8,0.3)', crownF: '#B0462E', liteF: '#D77A3A', crownN: '#B7402A', liteN: '#E07B36', odark: 'rgba(92,20,14,0.3)', gold: '#EDB040',
    skin: '#D7A27A', red: '#B8433A', navy: '#1F3A68', post: '#2B323E', lampG: '#F4EFDF', bush2: '#3E6A3A', rose2: '#E8628E'},
  D: {glow: 'rgba(120,140,220,0.16)', haze: 'rgba(120,150,210,0.12)', cloud: 'rgba(92,110,168,0.32)', cloudSh: 'rgba(40,50,90,0.3)', star: 'rgba(255,250,235,0.9)', moon: '#F4EEDA', mare: 'rgba(170,160,140,0.35)',
    far: '#23315A', farSnow: '#46598A', farShade: 'rgba(0,0,20,0.2)',
    mtn: '#19254A', mtnShade: 'rgba(0,0,16,0.34)', mtnLit: 'rgba(150,170,240,0.08)', gully: 'rgba(0,0,16,0.26)', trees: 'rgba(0,8,14,0.45)', snow: '#7E92C0', snowShade: 'rgba(30,40,90,0.4)', ski: 'rgba(255,246,220,0.95)',
    hill: '#111C34', hillShade: 'rgba(0,0,10,0.3)', hillLit: 'rgba(140,160,230,0.05)', hillTrees: 'rgba(0,0,8,0.4)', house: '#FFD88A', roofs: 'rgba(0,0,0,0)', shore: '#0A1326', beach: '#FFD98A', lhRed: '#FFE2A0',
    refl: 'rgba(120,150,230,0.07)', wave: 'rgba(160,190,255,0.14)', glit: 'rgba(255,244,210,0.8)',
    hull: '#141A26', hullRed: '#3E1A1E', white: '#4E5466', boxO: '#5A3A2A', boxB: '#24304E', boxT: '#1E3A3C',
    fir: '#0B1818', firLit: 'rgba(110,140,210,0.07)', lawnFar: '#1D3626', lawn: '#22402C', grass: 'rgba(0,10,4,0.3)', curb: '#3A3E4A', path: '#484C5A', pathLine: 'rgba(10,10,20,0.4)',
    bush: '#13261A', rose: '#7A2A34', pink: '#7A3A52', yellow: '#8A7232', flagW: '#C8C8D0', pole: '#14171F',
    conc: '#555966', glass: '#253A5E', zinc: '#3C4454', slate: '#1A1D26', stone: '#5A5764', win: '#252B40', winLit: '#F2B866', glassD: '#1B2B48', lead: 'rgba(60,40,20,0.35)',
    ivy: '#1A2C22', ivyLit: '#2A4232', deep: '#232129', LO: 'rgba(0,0,12,0.2)', LO2: 'rgba(0,0,10,0.34)', HI: 'rgba(170,180,230,0.1)', trace: '#74707E',
    fStone: '#55525E', fConc: '#62656F', fGlass: '#24385A', fDark: '#20263A', fLit: '#F2B866', fLO: 'rgba(0,0,12,0.22)', fHI: 'rgba(170,180,230,0.12)',
    tconc: '#545866', tshade: 'rgba(0,0,12,0.25)', tdark: '#1C1E27', bronze: '#6A5232', clock: '#FFF0C4', hands: '#1A1A22',
    shadow: 'rgba(0,6,2,0.3)', leafA: '#6A2A28', leafB: '#7A5A2C', fshade: '#373A46', fstone: '#4E5260', fwater: '#1F3B60', fHi: 'rgba(170,200,255,0.3)', spray: 'rgba(200,220,255,0.6)',
    cairn: '#7A2A28', cHi: 'rgba(255,255,255,0.07)', cpaint: '#8A7030', wood: '#3E2E24',
    trunk: '#2A2024', tdark2: 'rgba(0,0,0,0.35)', crownF: '#552A30', liteF: '#6E3A36', crownN: '#5C2A30', liteN: '#7A3A34', odark: 'rgba(10,4,12,0.4)', gold: '#9A6A30',
    skin: '#7A604E', red: '#5A2A2E', navy: '#1A2648', post: '#12151C', lampG: '#FFE3A0', bush2: '#14281A', rose2: '#8A3A58'}
};

// ---------- the scene ----------
SCENES.pointgrey = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(14), bg = Lay(0.7), mid = Lay(0), near = Lay(0), C = pointgrey_C[dk ? 'D' : 'L'], k, x, q;
  var S = ph ? 0.62 : Math.max(0.6, Math.min(1.1, H / 820)), hz = H * (ph ? 0.4 : 0.43), gy = H * (ph ? 0.5 : 0.54), cx = W * 0.5, mh = ph ? 0.72 : 1;
  var sky = dk ? 'linear-gradient(180deg,#081028 0%,#16204A 45%,#34355E 100%)' : 'linear-gradient(180deg,#8CBFE6 0%,#C4DDF0 48%,#EEEBDD 100%)';
  var sea = dk ? 'linear-gradient(180deg,#18284C 0%,#0E1B38 40%,#091326 100%)' : 'linear-gradient(180deg,#86B4CE 0%,#5A94B6 30%,#3F7BA2 100%)';
  var depth = function (yy) { return Math.max(0, (yy - gy) / (H - gy)); }, hw = function (yy) { return W * 0.012 + W * (ph ? 0.3 : 0.17) * depth(yy); };
  var yOf = function (t) { return gy + (H - gy) * t; };
  var sunX = W * (ph ? 0.78 : 0.8), sunY = H * (ph ? 0.1 : 0.12);

  // ---- the far sky (blurred): a glow round the sun or moon, haze on the horizon, soft clouds
  add(far, 'a', pointgrey_e(sunX, sunY, W * 0.16, H * 0.13), C.glow);
  add(far, 'b', pointgrey_e(W * 0.3, hz - H * 0.06, W * 0.5, H * 0.03) + pointgrey_e(W * 0.85, hz - H * 0.08, W * 0.35, H * 0.025), C.haze);
  if (!dk) { var cl = '', cs = ''; [[0.12, 0.08, 1], [0.42, 0.04, 0.7], [0.62, 0.15, 0.6], [0.9, 0.06, 0.9]].forEach(function (c) { var x0 = W * c[0], y0 = H * c[1], s = c[2] * (ph ? 0.6 : 1) * S;
      cl += pointgrey_e(x0, y0, 110 * s, 16 * s) + pointgrey_c(x0 - 40 * s, y0 - 10 * s, 28 * s) + pointgrey_c(x0 + 6 * s, y0 - 18 * s, 36 * s) + pointgrey_c(x0 + 50 * s, y0 - 8 * s, 24 * s);
      cs += pointgrey_e(x0 + 6 * s, y0 + 10 * s, 96 * s, 8 * s); });
    add(far, 'c', cs, C.cloudSh); add(far, 'd', cl, C.cloud); }
  else add(far, 'c', pointgrey_c(sunX, sunY, 80 * S), 'rgba(255,240,200,0.12)');

  // ---- the backdrop (lightly blurred): stars and moon, three ranges of mountains, the far shore, the water and its ships
  var R = [];
  var o = {star: '', moon: '', mare: ''};
  if (dk) { for (k = 0; k < (ph ? 60 : 130); k++) { var sr = rnd() < 0.08 ? 1.3 + rnd() * 0.6 : 0.4 + rnd() * 0.7; o.star += pointgrey_c(rnd() * W, rnd() * hz * 0.8, sr); }
    var mr = 15 * S; o.moon += pointgrey_c(sunX, sunY, mr); o.mare += pointgrey_c(sunX - mr * 0.3, sunY - mr * 0.2, mr * 0.28) + pointgrey_c(sunX + mr * 0.25, sunY + mr * 0.15, mr * 0.34) + pointgrey_c(sunX - mr * 0.1, sunY + mr * 0.45, mr * 0.16); }
  R.push([o.star, C.star], [o.moon, C.moon], [o.mare, C.mare]);
  // the Coast Mountains behind, pale and snowy
  var base = hz + 2, step = ph ? 3 : 4;
  var FAR = [[0.5, 0.13, 3, 0.25], [0.04, 0.2], [0.16, 0.25], [0.29, 0.22], [0.4, 0.28], [0.53, 0.24], [0.66, 0.29], [0.79, 0.25], [0.92, 0.27], [1.04, 0.22]].map(function (p) { return [W * p[0], H * p[1] * mh, W * (p[2] ? p[2] : 0.1), p[3] || 1.3]; });
  var rf = pointgrey_range(W, base, FAR, rnd, step, 5 * S), of = {body: '', shade: '', lit: '', gully: '', snow: '', snowShade: '', trees: ''};
  pointgrey_mountains(of, rf, W, H, rnd, {kS: 2.4, gullies: 4, snow: H * 0.2 * mh, trees: 0, tree: 0, s: S});
  R.push([of.body, C.far], [of.shade + of.gully, C.farShade], [of.snow, C.farSnow]);
  // the North Shore mountains: twin rock spires on the high ridge left of centre, a ski hill with its runs right of it
  var lionX = W * (ph ? 0.28 : 0.31), skiX = W * (ph ? 0.66 : 0.63);
  var MAIN = [[0.5, 0.075, 3, 0.25], [-0.06, 0.1, 0.2], [0.09, 0.14, 0.13], [0.2, 0.155, 0.11], [0.31, 0.17, 0.12], [0.43, 0.155, 0.11], [0.53, 0.135, 0.1], [0.63, 0.172, 0.12], [0.75, 0.15, 0.1], [0.87, 0.188, 0.13], [1.03, 0.14, 0.15]]
    .map(function (p) { return [W * p[0], H * p[1] * mh, W * p[2], p[3] || 1.4]; });
  MAIN.push([lionX - W * 0.011, H * 0.212 * mh, W * 0.0085, 0.9], [lionX + W * 0.011, H * 0.204 * mh, W * 0.008, 0.9]);
  var rm = pointgrey_range(W, base, MAIN, rnd, step, 6 * S), om = {body: '', shade: '', lit: '', gully: '', snow: '', snowShade: '', trees: ''};
  pointgrey_mountains(om, rm, W, H, rnd, {kS: 2, gullies: 7, snow: H * 0.145 * mh, trees: ph ? 520 : 1100, tree: H * 0.1 * mh, s: S});
  // ski runs cut through the forest down the ski hill, a lodge at the top
  var ski = '', sk0 = rm.pts[rm.idx(skiX)];
  for (k = 0; k < (ph ? 0 : 3); k++) { var dxs = (k - 1.5) * 16 * S, wob = (k % 2 ? 1 : -1) * 7 * S, y0s = sk0[1] + 8 * S + k * 2 * S, y1s = base - H * 0.012;
    if (dk) { for (q = 1; q <= 10; q++) { var fq = q / 10; ski += pointgrey_c(skiX + dxs * fq * 1.6 + Math.sin(fq * 5 + k) * wob, y0s + (y1s - y0s) * fq, 0.9 * S); } }
    else { var L = [], Rr = []; for (q = 0; q <= 8; q++) { var fq2 = q / 8, sx2 = skiX + dxs * fq2 * 1.6 + Math.sin(fq2 * 5 + k) * wob, sy2 = y0s + (y1s - y0s) * fq2, sw = (0.8 + fq2 * 1.4) * S; L.push([sx2 - sw, sy2]); Rr.push([sx2 + sw, sy2]); } ski += pointgrey_pg(L.concat(Rr.reverse())); } }
  ski += pointgrey_r(skiX - 7 * S, sk0[1] + 3 * S, 14 * S, 4 * S);
  R.push([om.body, C.mtn], [om.lit, C.mtnLit], [om.shade + om.gully, C.mtnShade], [om.trees, C.trees], [om.snow, C.snow], [om.snowShade, C.snowShade], [ski, C.ski]);
  // the foothills down to the far shore, terraced with houses; the city's towers at the far right
  var HILL = [[-0.04, 0.05, 0.22], [0.16, 0.062, 0.2], [0.36, 0.05, 0.2], [0.55, 0.042, 0.18], [0.72, 0.03, 0.16], [0.9, 0.02, 0.16]].map(function (p) { return [W * p[0], H * p[1] * mh, W * p[2], 1.1]; });
  var rh = pointgrey_range(W, base, HILL, rnd, step, 2.5 * S), oh = {body: '', shade: '', lit: '', gully: '', snow: '', snowShade: '', trees: ''};
  pointgrey_mountains(oh, rh, W, H, rnd, {kS: 3, gullies: 0, snow: 0, trees: ph ? 160 : 360, tree: H * 0.07, s: S * 0.8});
  var houses = '', roofs = '';
  for (k = 0; k < (ph ? 110 : 260); k++) { var hx = rnd() * W * 0.86, hry = rh.pts[rh.idx(hx)][1], hy = hry + (base - hry) * (0.35 + rnd() * 0.62); if (hy > base - 2) continue;
    var hw2 = (1.8 + rnd() * 2.2) * S, hh2 = (1.2 + rnd()) * S;
    if (dk) { if (rnd() < 0.6) houses += pointgrey_r(hx, hy, Math.max(0.9, hw2 * 0.5), Math.max(0.9, hh2 * 0.7)); } else { houses += pointgrey_r(hx, hy, hw2, hh2); roofs += pointgrey_r(hx - 0.3, hy - 0.8 * S, hw2 + 0.6, 0.9 * S); } }
  { var tx0 = W * 0.88; for (k = 0; k < (ph ? 7 : 12); k++) { var tx = tx0 + k * W * 0.011 + rnd() * W * 0.004, th = (6 + rnd() * 16) * S, tw = (3 + rnd() * 3) * S;
      if (dk) { for (q = 0; q < th / (2.4 * S); q++) if (rnd() < 0.5) houses += pointgrey_r(tx + rnd() * (tw - 1), base - th + q * 2.4 * S, 0.9, 0.9); roofs += pointgrey_r(tx, base - th, tw, th); }
      else { houses += pointgrey_r(tx, base - th, tw, th); roofs += pointgrey_r(tx + tw * 0.6, base - th, tw * 0.4, th); } } }
  R.push([oh.body, C.hill], [oh.lit, C.hillLit], [oh.shade, C.hillShade], [oh.trees, C.hillTrees], [dk ? roofs : '', C.hill], [houses, C.house], [dk ? '' : roofs, C.roofs]);
  // the shoreline, the lit far shore by night, and a lighthouse on its rocky point
  var shore = pointgrey_r(-20, base - 1.6 * S, W + 40, 2.4 * S), beach = '';
  if (dk) for (x = 2; x < W; x += 2 + rnd() * 7) beach += pointgrey_c(x, base - 1 - rnd() * 2.6, 0.5 + rnd() * 0.6);
  else for (x = 0; x < W; x += 40 + rnd() * 80) beach += pointgrey_r(x, base - 0.6 * S, 10 + rnd() * 30 * S, 0.9 * S);
  var lhX = W * (ph ? 0.08 : 0.06), lhs = (ph ? 0.8 : 1.1) * S, lh = '', lhr = '';
  shore += pointgrey_pg([[lhX - 22 * lhs, base + 1], [lhX - 14 * lhs, base - 4 * lhs], [lhX - 4 * lhs, base - 6 * lhs], [lhX + 8 * lhs, base - 4 * lhs], [lhX + 20 * lhs, base + 1]]);
  lh += pointgrey_pg([[lhX - 2.4 * lhs, base - 5 * lhs], [lhX - 1.6 * lhs, base - 17 * lhs], [lhX + 1.6 * lhs, base - 17 * lhs], [lhX + 2.4 * lhs, base - 5 * lhs]]) + pointgrey_r(lhX + 3 * lhs, base - 9 * lhs, 5 * lhs, 4 * lhs);
  lhr += pointgrey_r(lhX - 2 * lhs, base - 20 * lhs, 4 * lhs, 3 * lhs) + pointgrey_pg([[lhX - 2.4 * lhs, base - 20 * lhs], [lhX, base - 23 * lhs], [lhX + 2.4 * lhs, base - 20 * lhs]]) + pointgrey_pg([[lhX + 2.6 * lhs, base - 9 * lhs], [lhX + 5.5 * lhs, base - 11 * lhs], [lhX + 8.4 * lhs, base - 9 * lhs]]);
  if (dk) beach += lhr;
  R.push([shore, C.shore], [beach, C.beach]);
  // the water: the mountains' reflection, rows of small waves, the glitter under the sun (or moon)
  var refl = pointgrey_pg(rm.pts.map(function (p) { return [p[0], base + (base - p[1]) * 0.16]; }).concat([[W + 30, base], [-30, base]]));
  var wv = '', gl = '';
  for (k = 0; k < (ph ? 90 : 220); k++) { var dd = Math.pow(rnd(), 0.7), wy = base + 4 + dd * (gy - base - 4), wl = (5 + dd * 30 * rnd() + 4) * S; wv += pointgrey_r(rnd() * W - wl / 2, wy, wl, 0.6 + dd * 0.8); }
  for (k = 0; k < (ph ? 40 : 90); k++) { var gd = rnd(), gy2 = base + 3 + gd * (gy - base - 5), spread = (10 + gd * 70) * S; gl += pointgrey_r(sunX + (rnd() - 0.5) * 2 * spread - 4 * S, gy2, (3 + rnd() * 10) * S * (0.5 + gd), 0.7 + gd); }
  R.push([refl, C.refl], [wv, C.wave], [gl, C.glit]);
  // freighters at anchor in the bay, a car carrier, a tug
  var sh = {hull: '', hullRed: '', white: '', boxO: '', boxB: '', boxT: ''};
  var SHIPS = ph ? [[0.2, 0.3, 0.9, 'b', 1], [0.8, 0.5, 1, 'c', -1], [0.58, 0.18, 0.55, 'v', 1]]
    : [[0.15, 0.5, 0.9, 'c', 1], [0.3, 0.28, 0.8, 'b', 1], [0.46, 0.14, 0.5, 'v', -1], [0.64, 0.3, 0.8, 'b', -1], [0.78, 0.46, 1, 'c', -1], [0.38, 0.62, 0.3, 't', 1]];
  var ships = SHIPS.map(function (s) { var sx = W * s[0], sy = base + (gy - base) * s[1], L = (ph ? 60 : 92) * S * s[2] * (0.75 + s[1] * 0.5); pointgrey_ship(sh, sx, sy, L, s[3], s[4], rnd); return [sx, sy]; });
  R.push([sh.hull, C.hull], [sh.hullRed + (dk ? '' : lhr), C.hullRed], [sh.white + lh, C.white], [sh.boxO, C.boxO], [sh.boxB, C.boxB], [sh.boxT, C.boxT]);
  pointgrey_paint(bg, R);

  // ---- the campus (mid): the cliff-top firs, the lawns and the mall, the rose-garden lookout, the buildings
  var M = [], m = {fir: '', firLit: '', lawnFar: '', lawn: '', grass: '', curb: '', path: '', bush: '', rose: '', pink: '', yellow: '', flagW: '', conc: '', glass: '', zinc: '', slate: '', stone: '',
    win: '', winLit: '', glassD: '', lead: '', ivy: '', ivyLit: '', deep: '', LO: '', LO2: '', HI: '', trace: ''};
  // Douglas firs along the cliff edge, the view left open down the mall
  for (x = -10; x < W + 10; x += (ph ? 12 : 17) * S * (0.6 + rnd() * 0.7)) { var dc = Math.abs(x - cx); if (dc < W * (ph ? 0.15 : 0.12)) continue;
    var fh = H * (ph ? 0.065 : 0.085) * (0.55 + rnd() * 0.65) * (dc < W * 0.2 ? 0.7 : 1), f = pointgrey_fir(x, gy + 3, fh, rnd); m.fir += f.p; m.firLit += f.lit; }
  for (x = cx - W * 0.17; x < cx + W * 0.17; x += 7 * S) { if (Math.abs(x - cx) < W * (ph ? 0.12 : 0.09)) continue; m.fir += pointgrey_c(x, gy + 1, (4 + rnd() * 4) * S); }
  // lawns mown in stripes, flecked with grass
  m.lawnFar += pointgrey_r(-20, gy - 1, W + 40, H - gy + 30);
  [-1, 1].forEach(function (sd) { for (k = 0; k < 8; k++) { var a0 = 0.3 + k * 0.5, a1 = a0 + 0.25, fw = W * 0.24 * (ph ? 0.6 : 1);
    m.lawn += pointgrey_pg([[cx + sd * (hw(gy) + 6 + k * 14), gy], [cx + sd * (hw(gy) + 13 + k * 14), gy], [cx + sd * (hw(H) + fw * a1), H + 30], [cx + sd * (hw(H) + fw * a0), H + 30]]); } });
  for (k = 0; k < (ph ? 500 : 1200); k++) { var gdp = Math.pow(rnd(), 0.6), gyy = yOf(gdp), gxx = rnd() * W; if (Math.abs(gxx - cx) < hw(gyy) + 4) continue; var gs = (0.5 + gdp * 2.4) * S;
    m.grass += pointgrey_pg([[gxx - gs * 0.6, gyy], [gxx - gs * 0.2, gyy - gs * 1.6], [gxx, gyy - gs * 0.4], [gxx + gs * 0.3, gyy - gs * 1.9], [gxx + gs * 0.6, gyy]]); }
  // the mall: curbs, paving, joints, and a path across to the library
  // two walks either side of a lawn median, as the real mall runs
  var mw = function (yy) { return hw(yy) * 0.36; }, Y1 = H + 30;
  [-1, 1].forEach(function (sd) {
    m.curb += pointgrey_pg([[cx + sd * (mw(gy) - 1.5), gy], [cx + sd * (hw(gy) + 3), gy], [cx + sd * hw(Y1) * 1.06, Y1], [cx + sd * mw(Y1) * 0.94, Y1]]);
    m.path += pointgrey_pg([[cx + sd * mw(gy), gy], [cx + sd * hw(gy), gy], [cx + sd * hw(Y1), Y1], [cx + sd * mw(Y1), Y1]]); });
  var lbT = ph ? 0.11 : 0.1, lbY = yOf(lbT), lx = ph ? W * 0.78 : W * 0.77, lu = (ph ? 0.72 : 1) * S;
  var xpY = yOf(lbT + 0.012), xpH = yOf(lbT + (ph ? 0.03 : 0.05)) - xpY;
  m.curb += pointgrey_pg([[cx + hw(xpY), xpY - 1.5], [lx - 26 * lu, xpY - 1.5], [lx - 34 * lu, xpY + xpH + 1.5], [cx + hw(xpY + xpH), xpY + xpH + 1.5]]);
  m.path += pointgrey_pg([[cx + hw(xpY) - 2, xpY], [lx - 24 * lu, xpY], [lx - 32 * lu, xpY + xpH], [cx + hw(xpY + xpH) - 2, xpY + xpH]]);
  var pl = ''; for (k = 1; k < 34; k++) { var yy = yOf(1 / (1 + k * 0.26)); pl += seg(cx - hw(yy), yy, cx - mw(yy), yy) + seg(cx + mw(yy), yy, cx + hw(yy), yy); }
  [-1, 1].forEach(function (sd) { pl += seg(cx + sd * (mw(gy) + hw(gy)) / 2, gy, cx + sd * (mw(Y1) + hw(Y1)) / 2, Y1); });
  stk(mid, 's', pl, C.pathLine, 1);
  // the crossing: a path at right angles to the mall, through a round paved plaza with the fountain in its middle
  var tf = ph ? 0.36 : 0.4, fy = yOf(tf), frx = hw(fy) * 1.25, fry = frx * 0.24, cy0 = yOf(tf - (ph ? 0.025 : 0.03)), cy1 = yOf(tf + (ph ? 0.03 : 0.035));
  var cm0 = cy0 + (cy1 - cy0) * 0.34, cm1 = cy0 + (cy1 - cy0) * 0.64;
  m.curb += pointgrey_r(-20, cy0 - 2, W + 40, cm0 - cy0 + 3.5) + pointgrey_r(-20, cm1 - 1.5, W + 40, cy1 - cm1 + 3.5) + pointgrey_e(cx, fy + fry * 0.2, frx * 1.75 + 3, fry * 2 + 2);
  m.path += pointgrey_r(-20, cy0, W + 40, cm0 - cy0) + pointgrey_r(-20, cm1, W + 40, cy1 - cm1) + pointgrey_e(cx, fy + fry * 0.2, frx * 1.75, fry * 2);
  var cpl = '';
  for (k = -28; k <= 28; k++) { var jx = cx + k * W * 0.0225, jxa = function (yy) { return cx + (jx - cx) * (yy - gy) / (fy - gy); }; if (Math.abs(jx - cx) > frx * 1.6) cpl += seg(jxa(cy0), cy0, jxa(cm0), cm0) + seg(jxa(cm1), cm1, jxa(cy1), cy1); }
  cpl += 'M' + PT(cx - frx * 1.5, fy + fry * 0.2) + ' a' + n1(frx * 1.5) + ' ' + n1(fry * 1.7) + ' 0 1 1 ' + n1(frx * 3) + ' 0 a' + n1(frx * 1.5) + ' ' + n1(fry * 1.7) + ' 0 1 1 ' + n1(-frx * 3) + ' 0 ';
  stk(mid, 's', cpl, C.pathLine, 1);
  // the flagpole plaza at the end of the mall: a round paved circle with ring and radial joints, a stepped plinth and the flagpole,
  // a stone balustrade on its far side with piers and caps; beyond it the rose garden's white pergolas hung with climbing roses,
  // the view left open on the axis; formal hedged rose beds either side of the circle
  var lr = W * (ph ? 0.13 : 0.075), lry = H * (ph ? 0.014 : 0.016), pcy = gy + lry * 0.55, rq = S * (ph ? 0.85 : 1);
  var yRail = function (x) { var f = (x - cx) / lr; return pcy - lry * Math.sqrt(Math.max(0, 1 - f * f)) - 5 * rq; };
  m.curb += pointgrey_e(cx, pcy, lr + 3, lry + 1.5);
  m.path += pointgrey_e(cx, pcy, lr, lry);
  var ppl = '';
  [0.28, 0.55, 0.82].forEach(function (f) { ppl += 'M' + PT(cx - lr * f, pcy) + ' a' + n1(lr * f) + ' ' + n1(lry * f) + ' 0 1 1 ' + n1(lr * f * 2) + ' 0 a' + n1(lr * f) + ' ' + n1(lry * f) + ' 0 1 1 ' + n1(-lr * f * 2) + ' 0 '; });
  for (k = 0; k < 24; k++) { var ra = k / 24 * Math.PI * 2; ppl += seg(cx + Math.cos(ra) * lr * 0.28, pcy + Math.sin(ra) * lry * 0.28, cx + Math.cos(ra) * lr, pcy + Math.sin(ra) * lry); }
  stk(mid, 's', ppl, C.pathLine, 1);
  // the balustrade along the far half of the circle: balusters, piers with caps, a top rail and a coping
  var bal = '', piers = '';
  for (k = 0; k <= 40; k++) { var a = Math.PI + k / 40 * Math.PI, bx = cx + Math.cos(a) * lr, by = pcy + Math.sin(a) * lry;
    if (k % 5 === 0) { piers += pointgrey_r(bx - 1.3 * rq, by - 6.4 * rq, 2.6 * rq, 6.4 * rq) + pointgrey_r(bx - 1.8 * rq, by - 7.2 * rq, 3.6 * rq, 1 * rq); m.LO += pointgrey_r(bx + 0.4 * rq, by - 6.4 * rq, 0.9 * rq, 6.4 * rq); }
    else bal += pointgrey_pg([[bx - 0.5 * rq, by], [bx - 0.7 * rq, by - 1.2 * rq], [bx - 0.35 * rq, by - 2.6 * rq], [bx - 0.55 * rq, by - 4 * rq], [bx + 0.55 * rq, by - 4 * rq], [bx + 0.35 * rq, by - 2.6 * rq], [bx + 0.7 * rq, by - 1.2 * rq], [bx + 0.5 * rq, by]]); }
  var rail = []; for (k = 0; k <= 30; k++) { var a2 = Math.PI + k / 30 * Math.PI; rail.push([cx + Math.cos(a2) * lr, pcy + Math.sin(a2) * lry - 5.2 * rq]); }
  var railB = rail.slice().reverse().map(function (p2) { return [p2[0], p2[1] + 1.3 * rq]; });
  m.trace += bal + piers + pointgrey_pg(rail.concat(railB));
  m.LO += pointgrey_pg(rail.map(function (p2) { return [p2[0], p2[1] + 1.3 * rq]; }).concat(rail.slice().reverse().map(function (p2) { return [p2[0], p2[1] + 1.9 * rq]; })));
  // the rose garden behind it: rose bushes showing over the rail, two pergolas with climbing roses, the axis open
  var gb = '', gw2 = '', gred = '', gpink = '', gyel = '';
  var roses = function (x, y, r, n) { for (var j = 0; j < n; j++) { var px = x + (rnd() - 0.5) * r * 2, py = y + (rnd() - 0.6) * r, rr = (0.7 + rnd() * 0.5) * rq, c = rnd(); if (c < 0.35) gred += pointgrey_c(px, py, rr); else if (c < 0.65) gpink += pointgrey_c(px, py, rr); else if (c < 0.85) gyel += pointgrey_c(px, py, rr); else gw2 += pointgrey_c(px, py, rr); } };
  for (x = cx - lr * 0.98; x < cx + lr * 0.98; x += 3.2 * rq) { if (Math.abs(x - cx) < lr * 0.1) continue; var ry0 = yRail(x); gb += pointgrey_e(x, ry0 + 0.6 * rq, 2.4 * rq, 2.2 * rq); roses(x, ry0 - 0.6 * rq, 2 * rq, 2); }
  [-1, 1].forEach(function (sd) { var xa = cx + sd * lr * 0.26, xb = cx + sd * lr * 1.05, top = gy - (ph ? 16 : 19) * rq, x0 = Math.min(xa, xb), x1 = Math.max(xa, xb), np = Math.round((x1 - x0) / (6 * rq));
    for (k = 0; k <= np; k++) { var px = x0 + (x1 - x0) * k / np, pb = Math.abs(px - cx) < lr ? yRail(px) : gy; gw2 += pointgrey_r(px - 0.6 * rq, top, 1.2 * rq, pb - top); m.LO += pointgrey_r(px + 0.2 * rq, top + 1.6 * rq, 0.4 * rq, pb - top - 1.6 * rq); }
    gw2 += pointgrey_r(x0 - 2 * rq, top - 0.4 * rq, x1 - x0 + 4 * rq, 1.4 * rq) + pointgrey_r(x0 - 2 * rq, top + 1.6 * rq, x1 - x0 + 4 * rq, 0.8 * rq);
    for (var rx3 = x0 - 1.5 * rq; rx3 <= x1 + 1.5 * rq; rx3 += 2.2 * rq) gw2 += pointgrey_r(rx3 - 0.3 * rq, top - 1.6 * rq, 0.6 * rq, 1.4 * rq);
    m.LO += pointgrey_r(x0 - 2 * rq, top + 1 * rq, x1 - x0 + 4 * rq, 0.6 * rq);
    // the climbing roses: leaves along the beams and down the posts, flowers in them
    for (k = 0; k < np * 3; k++) { var lx2 = x0 + rnd() * (x1 - x0), ly2 = top + (rnd() < 0.7 ? rnd() * 2.5 * rq : rnd() * 9 * rq); gb += pointgrey_c(lx2, ly2, (1 + rnd() * 1.1) * rq); if (rnd() < 0.6) roses(lx2, ly2, 1.4 * rq, 1); }
    // hedged rose beds on the lawn beside the circle
    for (var bi = 0; bi < 2; bi++) { var bx0 = cx + sd * (lr + (6 + bi * 22) * rq), bx1 = bx0 + sd * 18 * rq, by0 = gy + 1 + bi * 0.5 * rq, by1 = by0 + (ph ? 4 : 5) * rq;
      var L2 = Math.min(bx0, bx1), R2 = Math.max(bx0, bx1);
      m.LO += pointgrey_r(L2 + 1 * rq, by1, R2 - L2, 1 * rq);
      gb += pointgrey_r(L2, by0, R2 - L2, by1 - by0);
      for (k = 0; k < 7; k++) { var fx = L2 + (R2 - L2) * (k + 0.5) / 7; gb += pointgrey_e(fx, by0, 1.6 * rq, 1.8 * rq); roses(fx, by0 - 0.5 * rq, 1.6 * rq, 2); } } });
  m.bush += gb; m.flagW += gw2; m.rose += gred; m.pink += gpink; m.yellow += gyel;
  // the flagpole on a two-step plinth: a tapered pole with a gold ball, the flag
  var fpH = H * (ph ? 0.09 : 0.11), fbx = cx, fby = pcy - lry * 0.05, flag = {x: cx + 1.2 * rq, y: gy - fpH + 3 * rq, w: 24 * S, h: 12 * S};
  m.trace += pointgrey_e(fbx, fby, 9 * rq, 2.4 * rq) + pointgrey_r(fbx - 9 * rq, fby - 1.6 * rq, 18 * rq, 1.6 * rq) + pointgrey_e(fbx, fby - 1.6 * rq, 9 * rq, 2.4 * rq)
    + pointgrey_e(fbx, fby - 2 * rq, 5.5 * rq, 1.5 * rq) + pointgrey_r(fbx - 5.5 * rq, fby - 3.6 * rq, 11 * rq, 1.6 * rq) + pointgrey_e(fbx, fby - 3.6 * rq, 5.5 * rq, 1.5 * rq);
  m.LO += pointgrey_pg([[fbx + 2 * rq, fby + 2.2 * rq], [fbx + 9 * rq, fby], [fbx + 9 * rq, fby - 1.6 * rq], [fbx + 4 * rq, fby + 0.8 * rq]]) + pointgrey_r(fbx + 3 * rq, fby - 3.6 * rq, 2.5 * rq, 1.6 * rq);
  m.trace += pointgrey_pg([[cx - 1.1 * rq, fby - 3.6 * rq], [cx + 1.1 * rq, fby - 3.6 * rq], [cx + 0.55 * rq, gy - fpH], [cx - 0.55 * rq, gy - fpH]]);
  m.LO += pointgrey_pg([[cx + 0.2 * rq, fby - 3.6 * rq], [cx + 1.1 * rq, fby - 3.6 * rq], [cx + 0.55 * rq, gy - fpH], [cx + 0.25 * rq, gy - fpH]]);
  m.yellow += pointgrey_c(cx, gy - fpH - 1.2 * rq, 1.5 * rq);
  if (!ANIM) { m.rose += pointgrey_r(flag.x, flag.y, flag.w * 0.25, flag.h) + pointgrey_r(flag.x + flag.w * 0.75, flag.y, flag.w * 0.25, flag.h);
    m.flagW += pointgrey_r(flag.x + flag.w * 0.25, flag.y, flag.w * 0.5, flag.h);
    m.rose += pointgrey_pg([[flag.x + flag.w * 0.5, flag.y + flag.h * 0.16], [flag.x + flag.w * 0.56, flag.y + flag.h * 0.4], [flag.x + flag.w * 0.64, flag.y + flag.h * 0.36], [flag.x + flag.w * 0.6, flag.y + flag.h * 0.62], [flag.x + flag.w * 0.51, flag.y + flag.h * 0.6], [flag.x + flag.w * 0.51, flag.y + flag.h * 0.82], [flag.x + flag.w * 0.49, flag.y + flag.h * 0.82], [flag.x + flag.w * 0.49, flag.y + flag.h * 0.6], [flag.x + flag.w * 0.4, flag.y + flag.h * 0.62], [flag.x + flag.w * 0.36, flag.y + flag.h * 0.36], [flag.x + flag.w * 0.44, flag.y + flag.h * 0.4]]); }
  // the buildings
  var wins = [], u = (ph ? 0.85 : 1) * S;
  var drX = ph ? W * 0.14 : W * 0.2, drY = yOf(ph ? 0.16 : 0.13), drR = (ph ? 64 : 84) * u, drH = (ph ? 100 : 122) * u, drOcc = [[drX - drR, drX + drR], [drX + drR * 0.7, drX + drR * 0.7 + 118 * u, drY - 48 * u]];
  var mbY = yOf(0.07), mx0 = ph ? -W * 0.3 : -W * 0.02, mx1 = ph ? W * 0.32 : W * 0.41;
  pointgrey_hall(m, mx0, mx1, mbY, 70 * u, u, dk, wins, drOcc, rnd);
  var drm = pointgrey_drum(m, drX, drY, drR, drH, u, dk, wins);
  var gx0 = lx + (56 + 106) * lu - 24 * lu, libOcc = [[lx - (56 + 106) * lu, lx + (56 + 106) * lu]];
  pointgrey_glassWing(m, gx0, W + 20, lbY, 96 * lu, lu, dk, wins, libOcc);
  var lib = pointgrey_library(m, lx, lbY, lu, dk, wins, rnd);
  var F = {stone: '', tex: '', conc: '', glass: '', dark: '', lit: '', LO: '', HI: ''}, fbY = yOf(tf - (ph ? 0.035 : 0.042)), fbH = (H - gy) * (ph ? 0.2 : 0.3);
  var nlib = pointgrey_newLib(F, ph ? -W * 0.2 : -W * 0.04, ph ? W * 0.2 : W * 0.235, fbY, fbH, -1, dk, wins, rnd);
  var ohall = pointgrey_oldHall(F, ph ? W * 0.84 : W * 0.765, ph ? W * 1.3 : W * 1.05, fbY, fbH, 1, dk, wins, rnd);
  M.push([m.fir, C.fir], [m.lawnFar, C.lawnFar], [m.lawn, C.lawn], [m.grass, C.grass], [m.curb, C.curb], [m.path, C.path], [m.bush, C.bush], [m.flagW, C.flagW], [m.rose, C.rose], [m.pink, C.pink], [m.yellow, C.yellow],
    [m.conc, C.conc], [m.glass, C.glass], [m.zinc, C.zinc], [m.slate, C.slate], [m.stone, C.stone], [m.win, C.win], [m.winLit, C.winLit],
    [m.ivy, C.ivy], [m.deep, C.deep], [m.LO + m.LO2 + m.glassD, C.LO], [m.HI + m.lead + m.ivyLit, C.HI], [m.trace, C.trace],
    [F.stone, C.fStone], [F.tex, C.fLO], [F.conc, C.fConc], [F.glass, C.fGlass], [F.dark, C.fDark], [F.lit, C.fLit], [F.LO, C.fLO], [F.HI, C.fHI]);
  pointgrey_paint(mid, M);

  // ---- the near ground: the clock tower, the fountain, red oaks down both sides with lamps, students on the grass, a painted cairn, benches, roses
  var N = [], n = {tconc: '', tshade: '', tdark: '', bronze: '', clock: '', hands: '', shadow: '', leafA: '', leafB: '', fshade: '', fstone: '', fwater: '', fHi: '', cairn: '', cHi: '', cpaint: '', wood: '',
    trunk: '', tdark2: '', crownF: '', liteF: '', crownN: '', liteN: '', odark: '', gold: '', skin: '', red: '', navy: '', post: '', lampG: '', bush2: '', rose2: ''};
  var ctX = ph ? W * 0.63 : W * 0.6, ctY = yOf(ph ? 0.2 : 0.15), ctW = 30 * u, ctH = (ph ? 250 : 300) * u;
  var clock = pointgrey_tower(n, ctX, ctY, ctW, ctH, u, !!ANIM);
  n.shadow += pointgrey_pg([[ctX - ctW * 0.6, ctY + 2], [ctX + ctW * 0.6, ctY + 2], [ctX + ctW * 4, ctY + ctW * 0.9], [ctX + ctW * 2.6, ctY + ctW * 0.95]]);
  // the fountain: a wide round basin, a two-tier pedestal, water and its rim catching the light
  var fy = yOf(ph ? 0.36 : 0.4), frx = hw(fy) * 1.25, fry = frx * 0.24, fu = depth(fy) * (ph ? 1.4 : 2.2) * S;
  n.shadow += pointgrey_e(cx + 4 * fu, fy + 6 * fu, frx + 8 * fu, fry + 4 * fu);
  n.fshade += pointgrey_e(cx, fy + 3 * fu, frx + 6 * fu, fry + 3 * fu);
  n.fstone += pointgrey_e(cx, fy, frx + 6 * fu, fry + 3 * fu);
  n.fwater += pointgrey_e(cx, fy + 1.2 * fu, frx - 1 * fu, fry - 0.6 * fu);
  n.fHi += pointgrey_eRing(cx, fy, frx + 5 * fu, fry + 2.5 * fu, 1.2 * fu) + pointgrey_e(cx - frx * 0.3, fy + fry * 0.3, frx * 0.25, fry * 0.1) + pointgrey_e(cx + frx * 0.35, fy + fry * 0.45, frx * 0.18, fry * 0.07);
  n.fshade += pointgrey_r(cx - 7 * fu, fy - 22 * fu, 14 * fu, 22 * fu) + pointgrey_e(cx, fy - 20 * fu, 28 * fu, 6 * fu) + pointgrey_e(cx, fy - 33 * fu, 13 * fu, 3 * fu);
  n.fstone += pointgrey_r(cx - 5 * fu, fy - 22 * fu, 6 * fu, 22 * fu) + pointgrey_e(cx, fy - 22.5 * fu, 28 * fu, 5.5 * fu) + pointgrey_r(cx - 3 * fu, fy - 34 * fu, 5 * fu, 12 * fu) + pointgrey_e(cx, fy - 34.5 * fu, 12 * fu, 2.6 * fu);
  n.fwater += pointgrey_e(cx, fy - 23.4 * fu, 25 * fu, 4 * fu) + pointgrey_e(cx, fy - 35 * fu, 10 * fu, 1.8 * fu);
  n.fHi += pointgrey_r(cx - 5 * fu, fy - 20 * fu, 1.4 * fu, 18 * fu) + pointgrey_e(cx - 10 * fu, fy - 24 * fu, 10 * fu, 1.2 * fu);
  var spray = ''; if (!ANIM) { spray += seg(cx, fy - 35 * fu, cx, fy - 72 * fu); for (k = -3; k <= 3; k++) if (k) { var ex = cx + k * 9 * fu, mx = cx + k * 4 * fu; spray += 'M' + PT(cx, fy - 68 * fu) + ' Q' + PT(mx, fy - 82 * fu) + ' ' + PT(ex, fy - 24 * fu) + ' '; }
    for (k = 0; k < 14; k++) { var ang = k / 14 * Math.PI * 2; spray += 'M' + PT(cx + Math.cos(ang) * 22 * fu, fy - 22 * fu + Math.sin(ang) * 4 * fu) + ' Q' + PT(cx + Math.cos(ang) * 28 * fu, fy - 20 * fu) + ' ' + PT(cx + Math.cos(ang) * 30 * fu, fy - 2 * fu + Math.sin(ang) * fry * 0.3) + ' '; } }
  stk(near, 't', spray, C.spray, Math.max(1, 1.3 * fu / 2));
  // the oaks, the lamps between them, benches facing the mall
  var oN = {trunk: '', tdark: '', crown: '', lite: '', dark: '', gold: ''}, oF = {trunk: '', tdark: '', crown: '', lite: '', dark: '', gold: ''}, oaks = [], lamps = [];
  var rowT = []; for (k = 0; k < 15; k++) { var tz = 1 / (1 + (k + (ph ? 0.9 : 0.75)) * 0.55); if (tz > 0.04) rowT.push(tz); }
  rowT.forEach(function (t, j) { [-1, 1].forEach(function (sd) { var yy = yOf(t), off = hw(yy) + W * (ph ? 0.06 : 0.04) * t + 8 * t, xx = cx + sd * off, s = (ph ? 140 : 200) * S * t;
    if (yy > cy0 - (cy1 - cy0) * 0.3 && yy < cy1 + (cy1 - cy0) * 0.5) return;      // not in the crossing
    var o2 = t > 0.42 ? oN : oF; oaks.push(pointgrey_oak(xx, yy, s, rnd, o2, t < 0.3));
    n.shadow += pointgrey_e(xx + sd * s * 0.1 + s * 0.12, yy + 1, s * 0.5, s * 0.075);
    var ly = yOf(t * 0.88); lamps.push(pointgrey_lamp(cx + sd * (hw(ly) + 3 * t), ly, (ph ? 70 : 95) * S * t * 0.88, sd, n));
    // a bench on the grass verge every other bay, facing the mall
    if (j % 2 === 0 && t > 0.3) { var bt = t * 0.94, byy = yOf(bt), bxx = cx + sd * (hw(byy) + 14 * bt * S + W * 0.012 * bt), bs = bt * (ph ? 0.9 : 1.2) * S;
      n.shadow += pointgrey_e(bxx, byy + 1, 24 * bs, 3 * bs);
      n.wood += pointgrey_r(bxx - 22 * bs, byy - 12 * bs, 44 * bs, 3 * bs) + pointgrey_r(bxx - 22 * bs, byy - 20 * bs, 44 * bs, 2.6 * bs) + pointgrey_r(bxx - 22 * bs, byy - 24.5 * bs, 44 * bs, 2.6 * bs);
      n.post += pointgrey_r(bxx - 20 * bs, byy - 12 * bs, 2.2 * bs, 12 * bs) + pointgrey_r(bxx + 18 * bs, byy - 12 * bs, 2.2 * bs, 12 * bs) + pointgrey_r(bxx - 20 * bs + sd * 1.5 * bs, byy - 25 * bs, 2 * bs, 13 * bs) + pointgrey_r(bxx + 18 * bs + sd * 1.5 * bs, byy - 25 * bs, 2 * bs, 13 * bs); } }); });
  // at the flagpole plaza: lamps either side of its mouth, benches round its edge, urns of flowers on the balustrade's ends
  var pmY = pcy + lry * 1.15;
  [-1, 1].forEach(function (sd) { lamps.push(pointgrey_lamp(cx + sd * (hw(pmY) + 4 * rq), pmY, 30 * rq, sd, n));
    [0.62, 0.86].forEach(function (f) { var a = Math.PI / 2 - sd * f * 1.1, bxx = cx + Math.cos(a) * lr * 0.93, byy = pcy + Math.sin(a) * lry * 0.93 - lry * 0.15, bs = rq * 0.42;
      if (Math.abs(bxx - cx) < hw(byy) + 6 * rq) return;
      n.shadow += pointgrey_e(bxx, byy + 0.5, 20 * bs, 2.4 * bs);
      n.wood += pointgrey_r(bxx - 18 * bs, byy - 10 * bs, 36 * bs, 2.6 * bs) + pointgrey_r(bxx - 18 * bs, byy - 17 * bs, 36 * bs, 2.2 * bs) + pointgrey_r(bxx - 18 * bs, byy - 21 * bs, 36 * bs, 2.2 * bs);
      n.post += pointgrey_r(bxx - 16 * bs, byy - 10 * bs, 2 * bs, 10 * bs) + pointgrey_r(bxx + 14 * bs, byy - 10 * bs, 2 * bs, 10 * bs); });
    var ux = cx + sd * lr, uy = pcy - 7.2 * rq;
    n.fstone += pointgrey_pg([[ux - 1.2 * rq, uy], [ux - 2.2 * rq, uy - 2.4 * rq], [ux - 1.6 * rq, uy - 3 * rq], [ux + 1.6 * rq, uy - 3 * rq], [ux + 2.2 * rq, uy - 2.4 * rq], [ux + 1.2 * rq, uy]]);
    n.bush2 += pointgrey_e(ux, uy - 3.4 * rq, 2.6 * rq, 1.8 * rq);
    for (k = 0; k < 5; k++) n.rose2 += pointgrey_c(ux + (rnd() - 0.5) * 4.4 * rq, uy - 3.6 * rq - rnd() * 1.6 * rq, 0.6 * rq); });
  // fallen leaves on the grass round each oak, and blown along the edges of the mall
  oaks.forEach(function (o3, j) { var cnt = Math.round(o3[2] / 3.5); for (k = 0; k < cnt; k++) { var a = hash(j * 31 + k) * 6.28, d = o3[2] * (0.3 + hash(j * 17 + k) * 1.3), fx = o3[0] + Math.cos(a) * d * 1.4, fy2 = o3[1] + o3[2] * 1.62 + Math.sin(a) * d * 0.2, r2 = Math.max(0.7, o3[2] * 0.03);
    if (Math.abs(fx - cx) > hw(fy2) - 2 || hash(j + k * 3) < 0.25) { var leaf = pointgrey_pg([[fx - r2 * 1.4, fy2], [fx - r2 * 0.4, fy2 - r2 * 0.7], [fx + r2 * 1.4, fy2 - r2 * 0.2], [fx + r2 * 0.3, fy2 + r2 * 0.6]]); if (hash(j * 7 + k) < 0.6) n.leafA += leaf; else n.leafB += leaf; } } });
  // the cairn: a heap of stones under a fresh coat of red paint, as the engineering students leave it
  var cnX = ph ? W * 0.13 : W * 0.24, cnY = H * (ph ? 0.9 : 0.88), cs2 = (ph ? 0.75 : 1.05) * S;
  var cP = [[-34, 0], [-33, -8], [-29, -12], [-30, -20], [-25, -26], [-24, -35], [-18, -40], [-16, -50], [-9, -55], [-6, -62], [3, -63], [9, -57], [15, -52], [17, -43], [23, -38], [24, -29], [29, -24], [29, -14], [33, -9], [34, 0]].map(function (p) { return [cnX + p[0] * cs2, cnY + p[1] * cs2]; });
  n.shadow += pointgrey_e(cnX + 6 * cs2, cnY + 1, 42 * cs2, 7 * cs2);
  n.cairn += pointgrey_pg(cP);
  n.cHi += pointgrey_pg([[cnX - 30 * cs2, cnY], [cnX - 27 * cs2, cnY - 18 * cs2], [cnX - 22 * cs2, cnY - 36 * cs2], [cnX - 14 * cs2, cnY - 52 * cs2], [cnX - 5 * cs2, cnY - 61 * cs2], [cnX - 8 * cs2, cnY - 40 * cs2], [cnX - 14 * cs2, cnY]]);
  // the stones' outlines under the paint
  [[-28, -6, 16, 6], [-10, -5, 18, 5], [10, -6, 18, 6], [-24, -16, 14, 5], [-6, -15, 16, 5], [12, -16, 14, 5], [-18, -28, 14, 5], [0, -27, 14, 5], [-12, -40, 12, 5], [4, -39, 10, 4], [-6, -51, 10, 4]].forEach(function (s2) {
    n.cHi += pointgrey_r(cnX + s2[0] * cs2, cnY + (s2[1] - s2[3]) * cs2, s2[2] * cs2, 1 * cs2) + pointgrey_r(cnX + s2[0] * cs2, cnY + (s2[1] - s2[3]) * cs2, 1 * cs2, s2[3] * cs2); });
  n.cpaint += pointgrey_pg([[cnX - 26 * cs2, cnY - 24 * cs2], [cnX + 25 * cs2, cnY - 26 * cs2], [cnX + 24 * cs2, cnY - 20 * cs2], [cnX + 20 * cs2, cnY - 20 * cs2], [cnX + 19 * cs2, cnY - 14 * cs2], [cnX + 16 * cs2, cnY - 20 * cs2], [cnX - 4 * cs2, cnY - 19 * cs2], [cnX - 6 * cs2, cnY - 12 * cs2], [cnX - 8 * cs2, cnY - 19 * cs2], [cnX - 27 * cs2, cnY - 18 * cs2]]);
  n.cairn += pointgrey_c(cnX - 18 * cs2, cnY + 2 * cs2, 2 * cs2) + pointgrey_c(cnX + 26 * cs2, cnY + 3 * cs2, 1.6 * cs2) + pointgrey_c(cnX + 8 * cs2, cnY + 4 * cs2, 1.2 * cs2);
  // students on the grass with books and bags
  var SIT = ph ? [[0.1, 0.62, 1, 'red', 1], [0.16, 0.64, -1, 'gold', 0], [0.88, 0.58, -1, 'navy', 1]]
    : [[0.08, 0.6, 1, 'red', 1], [0.12, 0.62, -1, 'gold', 0], [0.84, 0.56, -1, 'navy', 1], [0.9, 0.58, -1, 'red', 0], [0.72, 0.84, 1, 'gold', 1], [0.29, 0.5, 1, 'navy', 0]];
  SIT.forEach(function (s3) { var t3 = s3[1], sy3 = yOf(t3); pointgrey_sitter(n, W * s3[0], sy3, (ph ? 44 : 56) * S * t3, s3[2], s3[3], s3[4], rnd); });
  // a bed of roses in the corner
  var rbX = ph ? W * 0.9 : W * 0.88, rbY = H * 0.97, rs = (ph ? 0.8 : 1.2) * S;
  for (k = 0; k < 8; k++) { var rbx = rbX + (k - 3.5) * 24 * rs, rby = rbY - (3.5 - Math.abs(k - 3.5)) * 3 * rs; n.bush2 += pointgrey_e(rbx, rby, 21 * rs, 17 * rs);
    for (q = 0; q < 5; q++) { var rx2 = rbx + (rnd() - 0.5) * 30 * rs, ry3 = rby - 3 * rs - rnd() * 14 * rs; n.rose2 += pointgrey_c(rx2, ry3, 3.6 * rs) + pointgrey_c(rx2 + 2.6 * rs, ry3 + 1 * rs, 2.4 * rs); } }
  N.push([n.tdark, C.tdark], [n.tconc, C.tconc], [n.tshade, C.tshade], [n.bronze, C.bronze], [n.clock, C.clock], [n.hands, C.hands],
    [n.shadow, C.shadow], [n.leafA, C.leafA], [n.leafB, C.leafB], [n.fshade, C.fshade], [n.fstone, C.fstone], [n.fwater, C.fwater], [n.fHi, C.fHi],
    [n.cairn, C.cairn], [n.cHi, C.cHi], [n.cpaint, C.cpaint], [n.wood, C.wood],
    [oF.trunk + oN.trunk, C.trunk], [oF.tdark + oN.tdark, C.tdark2], [oF.crown, C.crownF], [oF.lite, C.liteF], [oN.crown, C.crownN], [oN.lite, C.liteN], [oN.dark + oF.dark, C.odark], [oN.gold + oF.gold + n.gold, C.gold],
    [n.skin, C.skin], [n.red, C.red], [n.navy, C.navy], [n.post, C.post], [n.lampG, C.lampG], [n.bush2, C.bush2], [n.rose2, C.rose2]);
  pointgrey_paint(near, N);
  if (ANIM) {
    ANIM.C = C; ANIM.S = S; ANIM.hz = hz; ANIM.gy = gy; ANIM.ph = ph; ANIM.clock = clock; ANIM.flag = flag; ANIM.wins = wins; ANIM.lamps = lamps; ANIM.oaks = oaks;
    ANIM.mall = {cx: cx, gy: gy, H: H, w0: W * 0.012, w1: W * (ph ? 0.3 : 0.17)}; ANIM.ships = ships;
    ANIM.tower = [ctX, ctY - ctH, ctW]; ANIM.fountain = {x: cx, y: fy, rx: frx, ry: fry, u: fu}; ANIM.lib = lib; ANIM.drum = drm; ANIM.cross = {y0: cy0, y1: cy1};
  }
  return {sky: sky, far: far, refl: bg, mid: mid, near: near, band: {top: hz, bg: sea}};
};
