// -- batch pointgrey
function pointgrey_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function pointgrey_pg(p) { return poly(pointgrey_area(p) < 0 ? p.slice().reverse() : p); }
function pointgrey_e(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0 Z '; }
function pointgrey_c(x, y, r) { return pointgrey_e(x, y, r, r); }
function pointgrey_r(x, y, w, h) { return pointgrey_pg([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); }
// y of a polyline (sorted by x) at x
function pointgrey_yAt(pts, x) { if (x <= pts[0][0]) return pts[0][1]; for (var i = 1; i < pts.length; i++) if (pts[i][0] >= x) { var a = pts[i - 1], b = pts[i], f = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * f; } return pts[pts.length - 1][1]; }
// a pointed (Gothic) arch, two-centred: w wide, h tall, its sill at (x, y)
function pointgrey_arch(x, y, w, h) { var r = w * 0.8, c0 = x - w / 2 + r, a = Math.acos((w / 2 - r) / r), rise = r * Math.sin(a), k = Math.min(1, h * 0.8 / rise), ys = y - h + rise * k, n = 7, L = [], i;
  for (i = 0; i <= n; i++) { var g = Math.PI - (Math.PI - a) * i / n; L.push([c0 + r * Math.cos(g), ys - r * Math.sin(g) * k]); }
  var R = L.slice(0, n).reverse().map(function (p) { return [2 * x - p[0], p[1]]; });
  return [[x - w / 2, y]].concat(L, R, [[x + w / 2, y]]); }
// the outline of a pointed arch, t thick (an arch with a hole)
function pointgrey_archRing(x, y, w, h, t) { var o = pointgrey_arch(x, y, w, h), i = pointgrey_arch(x, y - t * 0.2, w - t * 2, h - t * 1.2);
  if (pointgrey_area(o) < 0) o.reverse(); if (pointgrey_area(i) > 0) i.reverse(); return poly(o) + poly(i); }
// a fir: a narrow ragged spire, h tall, standing on (x, y)
function pointgrey_firPts(x, y, h, w, n, rnd) { var L = [], R = [], st = h * 0.86 / n, k;
  L.push([x - w * 0.08, y + 2]); R.push([x + w * 0.08, y + 2]);
  for (k = 0; k < n; k++) { var yb = y - h * 0.1 - k * st, f = 1 - k / n, wk = w * Math.pow(f, 0.7) * (0.8 + rnd() * 0.4);
    L.push([x - wk, yb + st * 0.25], [x - wk * 0.3, yb - st * 0.45]); R.push([x + wk * (0.85 + rnd() * 0.3), yb + st * 0.2], [x + wk * 0.3, yb - st * 0.5]); }
  return L.concat([[x, y - h]], R.reverse()); }
// a red oak in autumn: trunk standing on (x, y), its crown s across
var pointgrey_CROWN = [[0, -0.62, 0.42], [-0.34, -0.48, 0.36], [0.36, -0.5, 0.36], [-0.56, -0.24, 0.3], [0.58, -0.26, 0.3], [-0.2, -0.22, 0.4], [0.22, -0.2, 0.4], [-0.42, -0.02, 0.26], [0.44, -0.02, 0.26], [0, -0.04, 0.3]];
function pointgrey_oak(x, y, s, rnd, o) {
  var tH = s * 0.7, cy = y - tH - s * 0.1, tw = s * 0.06, k;
  o.trunk += pointgrey_pg([[x - tw * 1.5, y + 1], [x - tw, y - tH * 0.5], [x - tw * 2.6, y - tH * 1.05], [x - tw * 1.9, y - tH * 1.1], [x - tw * 0.2, y - tH * 0.66], [x + tw * 0.3, y - tH * 1.15], [x + tw * 1.2, y - tH * 1.15], [x + tw, y - tH * 0.5], [x + tw * 1.5, y + 1]]);
  o.tshade += pointgrey_pg([[x + tw * 0.2, y + 1], [x + tw * 0.4, y - tH * 0.5], [x + tw, y - tH * 0.5], [x + tw * 1.5, y + 1]]);
  pointgrey_CROWN.forEach(function (c) { var r = c[2] * s * 0.82 * (0.88 + rnd() * 0.22), cx = x + c[0] * s * 0.85 + (rnd() - 0.5) * s * 0.06, cyy = cy + c[1] * s * 0.85;
    // a lumpy clump: a ring of small lobes round a core
    var cl = pointgrey_c(cx, cyy, r * 0.78), lt = '';
    for (k = 0; k < 7; k++) { var a = k / 7 * Math.PI * 2 + rnd(), rr = r * (0.3 + rnd() * 0.14); cl += pointgrey_c(cx + Math.cos(a) * r * 0.66, cyy + Math.sin(a) * r * 0.6, rr);
      if (Math.sin(a) < -0.1 || Math.cos(a) < -0.4) lt += pointgrey_c(cx + Math.cos(a) * r * 0.62 - r * 0.06, cyy + Math.sin(a) * r * 0.56 - r * 0.08, rr * 0.6); }
    o.crown += cl; o.lite += lt + pointgrey_c(cx - r * 0.25, cyy - r * 0.3, r * 0.32);
    if (c[1] > -0.3) o.dark += pointgrey_e(cx + r * 0.12, cyy + r * 0.42, r * 0.62, r * 0.3); });
  for (k = 0; k < 9; k++) { var gx = x + (rnd() - 0.5) * s * 0.9, gy = cy - s * 0.5 + rnd() * s * 0.4; o.gold += pointgrey_c(gx, gy, s * (0.012 + rnd() * 0.016)); }
  return [x, cy - s * 0.25, s * 0.62]; }
// a lamp post on (x, y), h tall
function pointgrey_lamp(x, y, h, o) { var w = Math.max(1.2, h * 0.025);
  o.post += pointgrey_r(x - w, y - h, w * 2, h) + pointgrey_r(x - w * 2.4, y - h * 0.06, w * 4.8, h * 0.06) + pointgrey_pg([[x - h * 0.07, y - h * 0.97], [x + h * 0.07, y - h * 0.97], [x + h * 0.04, y - h * 1.04], [x - h * 0.04, y - h * 1.04]]);
  o.lampG += pointgrey_pg([[x - h * 0.055, y - h * 0.97], [x + h * 0.055, y - h * 0.97], [x + h * 0.045, y - h * 0.84], [x - h * 0.045, y - h * 0.84]]);
  o.post += pointgrey_r(x - h * 0.06, y - h * 0.845, h * 0.12, h * 0.03);
  return [x, y - h * 0.9, h]; }

// a ring (a circle with a hole), for tracery
function pointgrey_ring(x, y, r, t) { var ri = r - t; return pointgrey_c(x, y, r) + 'M' + PT(x - ri, y) + ' a' + n1(ri) + ' ' + n1(ri) + ' 0 1 0 ' + n1(2 * ri) + ' 0 a' + n1(ri) + ' ' + n1(ri) + ' 0 1 0 ' + n1(-2 * ri) + ' 0 Z '; }
// a clock hand from (x, y), len long, at angle a (0 = twelve o'clock)
function pointgrey_hand(x, y, len, w, a) { var s = Math.sin(a), c = -Math.cos(a), nx = -c, ny = s; return pointgrey_pg([[x + nx * w - s * len * 0.15, y + ny * w - c * len * 0.15], [x + s * len + nx * w * 0.4, y + c * len + ny * w * 0.4], [x + s * len - nx * w * 0.4, y + c * len - ny * w * 0.4], [x - nx * w - s * len * 0.15, y - ny * w - c * len * 0.15]]); }
// crenellations: merlons along a parapet from x0 to x1 standing on y
function pointgrey_mer(x0, x1, y, mw) { var o = '', n = Math.max(2, Math.round((x1 - x0) / (mw * 1.7))), st = (x1 - x0) / n; for (var m = 0; m < n; m++) o += pointgrey_r(x0 + m * st + st * 0.2, y - mw * 0.85, st * 0.6, mw * 0.85 + 1); return o; }
// a layer's fills from a list of [path, colour] in drawing order (32 at most: a..p then A..P)
function pointgrey_paint(L, list) { var keys = 'abcdefghijklmnopABCDEFGHIJKLMNOP', j = 0, last = null;
  list.forEach(function (it) { if (!it[0]) return; if (last && last.c === it[1]) { last.d += it[0]; return; } var k = keys[j++]; if (!k) throw new Error('pointgrey: too many fills');
    if (!L[k]) L[k] = E(); L[k].d = it[0]; L[k].c = it[1]; last = L[k]; }); }

// The library: a Collegiate Gothic hall of grey granite. A tall centre with a great three-light window over a pointed doorway,
// octagonal turrets at its corners, and long buttressed wings either side with paired lancet windows; crenellations all along.
function pointgrey_library(B, lx, b, u, dk, wins) {
  var cw = 112 * u, ch = 176 * u, ww = 104 * u, wh = 116 * u, tw = 26 * u, k, m;
  // the wings
  [-1, 1].forEach(function (sd) { var x0 = sd < 0 ? lx - cw / 2 - ww : lx + cw / 2, x1 = x0 + ww, nb = 4, bay = ww / nb;
    B.stone += pointgrey_r(x0, b - wh, ww, wh) + pointgrey_mer(x0, x1, b - wh, 7 * u);
    B.lit += pointgrey_r(x0 - 1, b - wh - 1.5 * u, ww + 2, 2.6 * u);
    for (k = 0; k < nb; k++) { var bx = x0 + bay * (k + 0.5);
      [-0.2, 0.2].forEach(function (o) { var wx = bx + o * bay, up = pointgrey_arch(wx, b - wh * 0.46, bay * 0.2, wh * 0.34), lo = pointgrey_r(wx - bay * 0.1, b - wh * 0.32, bay * 0.2, wh * 0.2);
        B.shade += pointgrey_pg(pointgrey_arch(wx + 1.2 * u, b - wh * 0.46 + 1.5 * u, bay * 0.2 + 2.4 * u, wh * 0.34 + 3 * u));
        var lit1 = dk && hash(bx * 0.37 + o * 11) < 0.5, lit2 = dk && hash(bx * 0.71 + o * 7) < 0.35;
        if (lit1) { B.winLit += pointgrey_pg(up); wins.push([wx - bay * 0.1, b - wh * 0.8, bay * 0.2, wh * 0.34, 0]); } else B.win += pointgrey_pg(up);
        if (lit2) { B.winLit += lo; wins.push([wx - bay * 0.1, b - wh * 0.32, bay * 0.2, wh * 0.2, 0]); } else B.win += lo;
        B.trace += pointgrey_r(wx - 0.5 * u, b - wh * 0.7, 1 * u, wh * 0.24) + pointgrey_r(wx - bay * 0.1, b - wh * 0.6, bay * 0.2, 1 * u) + pointgrey_r(wx - 0.5 * u, b - wh * 0.32, 1 * u, wh * 0.2); }); }
    // buttresses between the bays, stepped near the top
    for (k = 0; k <= nb; k++) { var px = x0 + bay * k, bw = 7 * u; if ((k === 0 && sd > 0) || (k === nb && sd < 0)) continue;
      B.stone += pointgrey_pg([[px - bw / 2, b], [px - bw / 2, b - wh * 0.62], [px - bw * 0.3, b - wh * 0.8], [px - bw * 0.3, b - wh + 3 * u], [px + bw * 0.3, b - wh + 3 * u], [px + bw * 0.3, b - wh * 0.8], [px + bw / 2, b - wh * 0.62], [px + bw / 2, b]]);
      B.lit += pointgrey_r(px - bw / 2, b - wh * 0.62, bw * 0.3, wh * 0.62);
      B.shade += pointgrey_pg([[px + bw * 0.15, b], [px + bw * 0.15, b - wh * 0.8], [px + bw * 0.3, b - wh * 0.8], [px + bw * 0.3, b - wh * 0.62], [px + bw / 2, b - wh * 0.62], [px + bw / 2, b]]); }
    B.lit += pointgrey_r(x0, b - wh * 0.55, ww, 1.6 * u);
    for (k = 1; k < 9; k++) B.joint += pointgrey_r(x0, b - wh * k / 9, ww, 0.7);
  });
  // the centre block
  B.stone += pointgrey_r(lx - cw / 2, b - ch, cw, ch) + pointgrey_mer(lx - cw / 2, lx + cw / 2, b - ch, 9 * u);
  B.lit += pointgrey_r(lx - cw / 2 - 1, b - ch - 2 * u, cw + 2, 3 * u);
  for (k = 1; k < 16; k++) B.joint += pointgrey_r(lx - cw / 2, b - ch * k / 16, cw, 0.7);
  B.shade += pointgrey_r(lx + cw * 0.36, b - ch, cw * 0.14, ch);
  // the great window: a deep reveal, three lights, tracery and a rose at its head
  var gw = cw * 0.56, gh = ch * 0.5, gs = b - ch * 0.36, top = gs - gh, sp = gs - gh + gw * 0.62;
  B.shade += pointgrey_pg(pointgrey_arch(lx, gs + 4 * u, gw + 12 * u, gh + 12 * u));
  B.deep += pointgrey_pg(pointgrey_arch(lx + 2 * u, gs + 2 * u, gw + 4 * u, gh + 5 * u));
  if (dk) { B.winLit += pointgrey_pg(pointgrey_arch(lx, gs, gw, gh)); wins.push([lx - gw / 2, top, gw, gh, 2]); } else B.win += pointgrey_pg(pointgrey_arch(lx, gs, gw, gh));
  var lw = gw / 3;
  for (k = 0; k < 2; k++) B.trace += pointgrey_r(lx - gw / 2 + lw * (k + 1) - 1.2 * u, sp - 2 * u, 2.4 * u, gs - sp + 2 * u);
  for (k = 0; k < 3; k++) { B.trace += pointgrey_r(lx - gw / 2, gs - (gs - sp) * (0.3 + k * 0.33), gw, 1.4 * u); }
  for (k = 0; k < 3; k++) { var ax = lx - gw / 2 + lw * (k + 0.5); B.trace += pointgrey_archRing(ax, sp + lw * 0.5, lw - 2.4 * u, lw * 1.25, 1.3 * u) + pointgrey_ring(ax, sp - lw * 0.2, lw * 0.18, 1 * u); }
  B.trace += pointgrey_ring(lx, top + gh * 0.2, gw * 0.2, 1.6 * u) + pointgrey_ring(lx, top + gh * 0.2, gw * 0.08, 1.2 * u);
  for (k = 0; k < 4; k++) { var ra = k / 4 * Math.PI * 2 + Math.PI / 4; B.trace += pointgrey_ring(lx + Math.cos(ra) * gw * 0.13, top + gh * 0.2 + Math.sin(ra) * gw * 0.13, gw * 0.055, 1 * u); }
  // a band of blind arcading over the doorway
  for (k = 0; k < 7; k++) B.shade += pointgrey_pg(pointgrey_arch(lx - cw * 0.36 + k * cw * 0.12, gs + ch * 0.08, cw * 0.075, ch * 0.065));
  B.lit += pointgrey_r(lx - cw / 2, gs + 3 * u, cw, 2 * u) + pointgrey_r(lx - cw / 2, gs + ch * 0.095, cw, 1.6 * u);
  // the pointed doorway, with steps
  var dw = cw * 0.3, dh = ch * 0.22;
  B.shade += pointgrey_pg(pointgrey_arch(lx, b, dw + 12 * u, dh + 9 * u));
  B.lit += pointgrey_pg(pointgrey_arch(lx, b, dw + 6 * u, dh + 5 * u));
  B.deep += pointgrey_pg(pointgrey_arch(lx, b, dw, dh));
  if (dk) { B.winLit += pointgrey_pg(pointgrey_arch(lx, b - 2 * u, dw * 0.7, dh * 0.75)); wins.push([lx - dw * 0.35, b - dh * 0.75, dw * 0.7, dh * 0.75, 0]); }
  B.lit += pointgrey_r(lx - dw * 0.9, b - 2 * u, dw * 1.8, 2 * u) + pointgrey_r(lx - dw * 1.1, b, dw * 2.2, 2 * u);
  // the octagonal turrets at the corners: lit, front and shaded faces, a corbelled crown, arrow slits
  [-1, 1].forEach(function (sd) { var tx = lx + sd * cw / 2, th = ch + 38 * u, tt = b - th;
    B.stone += pointgrey_r(tx - tw / 2, tt, tw, th);
    B.lit += pointgrey_r(tx - tw / 2, tt, tw * 0.28, th);
    B.shade += pointgrey_r(tx + tw * 0.22, tt, tw * 0.28, th);
    B.stone += pointgrey_r(tx - tw * 0.62, tt - 6 * u, tw * 1.24, 7 * u) + pointgrey_mer(tx - tw * 0.62, tx + tw * 0.62, tt - 6 * u, 7 * u);
    B.lit += pointgrey_r(tx - tw * 0.62, tt - 6 * u, tw * 1.24, 1.6 * u);
    B.shade += pointgrey_pg([[tx - tw * 0.62, tt + 1 * u], [tx + tw * 0.62, tt + 1 * u], [tx + tw / 2, tt + 5 * u], [tx - tw / 2, tt + 5 * u]]);
    for (m = 0; m < 5; m++) B.deep += pointgrey_pg(pointgrey_arch(tx, tt + 26 * u + m * th * 0.17, 3.6 * u, 12 * u));
    for (m = 1; m < 22; m++) B.joint += pointgrey_r(tx - tw / 2, tt + th * m / 22, tw, 0.7); });
  // the plinth
  B.deep += pointgrey_r(lx - cw / 2 - ww, b - 4 * u, cw + ww * 2, 4 * u);
  return {l: lx - cw / 2 - ww, r: lx + cw / 2 + ww, top: b - ch - 38 * u}; }

// The clock tower: a slim shaft of board-marked concrete on four corner piers, open between them, with a tie beam every few
// storeys; the carillon's frame high up, a clock on each face and a thin flat roof.
function pointgrey_tower(B, x, b, w, h, u, anim) {
  var T = b - h, k;
  B.conc += pointgrey_r(x - w * 0.8, b - 8 * u, w * 1.6, 8 * u) + pointgrey_r(x - w / 2, T + w * 0.5, w, h - w * 0.5);
  B.cshade += pointgrey_r(x - w * 0.8, b - 2 * u, w * 1.6, 2 * u);
  // the open shaft between the piers, crossed by tie beams
  var s0 = T + w * 2.55, s1 = b - 14 * u, n = 7, st = (s1 - s0) / n;
  for (k = 0; k < n; k++) B.cdark += pointgrey_r(x - w * 0.3, s0 + k * st + 2.6 * u, w * 0.6, st - 2.6 * u);
  for (k = 0; k < n; k++) B.cshade += pointgrey_r(x - w * 0.02, s0 + k * st + 2.6 * u, w * 0.04, st - 2.6 * u);
  // board marks on the piers
  for (k = 0; k < 40; k++) { var yy = T + w * 2.6 + k * (h - w * 2.6) / 40; B.cshade += pointgrey_r(x - w / 2, yy, w * 0.2, 0.6) + pointgrey_r(x + w * 0.3, yy, w * 0.2, 0.6); }
  // the carillon frame: an open storey with its bells
  B.cdark += pointgrey_r(x - w * 0.38, T + w * 1.62, w * 0.76, w * 0.8);
  for (k = 0; k < 3; k++) { var bx = x - w * 0.22 + k * w * 0.22; B.cshade += pointgrey_pg([[bx - w * 0.07, T + w * 2.3], [bx - w * 0.05, T + w * 2.06], [bx, T + w * 1.98], [bx + w * 0.05, T + w * 2.06], [bx + w * 0.07, T + w * 2.3]]); }
  B.cshade += pointgrey_r(x - w * 0.38, T + w * 1.86, w * 0.76, 1 * u);
  // the clock storey, a little proud of the shaft, and the roof slab
  B.conc += pointgrey_r(x - w * 0.6, T + w * 0.28, w * 1.2, w * 1.32) + pointgrey_r(x - w * 0.72, T, w * 1.44, w * 0.3);
  B.cshade += pointgrey_r(x - w * 0.72, T + w * 0.24, w * 1.44, w * 0.06) + pointgrey_r(x + w * 0.38, T + w * 0.28, w * 0.22, w * 1.32) + pointgrey_r(x + w * 0.3, T + w * 0.5, w * 0.2, h - w * 0.5 - 8 * u);
  var clock = {x: x, y: T + w * 0.94, r: w * 0.43};
  B.clock += pointgrey_c(clock.x, clock.y, clock.r);
  B.hands += pointgrey_ring(clock.x, clock.y, clock.r, Math.max(0.8, clock.r * 0.08));
  for (k = 0; k < 12; k++) { var a = k / 12 * Math.PI * 2; B.hands += pointgrey_hand(clock.x + Math.sin(a) * clock.r * 0.72, clock.y - Math.cos(a) * clock.r * 0.72, clock.r * 0.14, Math.max(0.35, clock.r * (k % 3 ? 0.03 : 0.06)), a); }
  if (!anim) B.hands += pointgrey_hand(clock.x, clock.y, clock.r * 0.48, clock.r * 0.07, -1.05) + pointgrey_hand(clock.x, clock.y, clock.r * 0.7, clock.r * 0.05, 1.05) + pointgrey_c(clock.x, clock.y, clock.r * 0.08);
  return clock; }

// The concert hall: a tall drum clad in standing-seam zinc, with a low glass lobby wrapped round its side
function pointgrey_drum(B, x, b, R, h, u, side, dk, wins) {
  var ry = R * 0.12, k, band = function (f0, f1) { var p = [], n = 10, i;
      for (i = 0; i <= n; i++) { var f = f0 + (f1 - f0) * i / n; p.push([x + R * f, b - h + ry * Math.sqrt(Math.max(0, 1 - f * f)) * 0]); }
      for (i = n; i >= 0; i--) { var g = f0 + (f1 - f0) * i / n; p.push([x + R * g, b + ry * Math.sqrt(Math.max(0, 1 - g * g))]); } return pointgrey_pg(p); };
  B.zinc += band(-1, 1);
  B.zlite += band(-0.62, -0.22);
  B.zshade += band(0.35, 1) + band(0.72, 1);
  // standing seams, closer together towards the edges
  for (k = 1; k < 24; k++) { var f = -Math.cos(k / 24 * Math.PI), sx = x + R * f, by = b + ry * Math.sqrt(1 - f * f); B.zshade += pointgrey_r(sx - 0.5, b - h, 1, by - (b - h)); }
  for (k = 1; k < 4; k++) { var yy = b - h * k / 4; B.zshade += pointgrey_pg([[x - R, yy], [x + R, yy], [x + R, yy + 1], [x - R, yy + 1]]); }
  B.zcap += pointgrey_e(x, b - h, R, ry) + pointgrey_r(x - R - 2 * u, b - h - 1.5 * u, R * 2 + 4 * u, 3 * u);
  // the glass lobby on one side
  var lx0 = side > 0 ? x + R * 0.55 : x - R * 0.55 - 96 * u, lw = 96 * u, lh = 40 * u;
  B.glass2 += pointgrey_r(lx0, b - lh, lw, lh + ry);
  for (k = 0; k <= 8; k++) B.zcap += pointgrey_r(lx0 + lw * k / 8 - 0.8 * u, b - lh, 1.6 * u, lh + ry);
  B.zcap += pointgrey_r(lx0 - 6 * u, b - lh - 4 * u, lw + 12 * u, 4.5 * u) + pointgrey_r(lx0, b - lh * 0.5, lw, 1.2 * u);
  if (dk) for (k = 0; k < 8; k++) if (hash(k + 61) < 0.55) { wins.push([lx0 + lw * k / 8 + 1, b - lh + 1, lw / 8 - 2, lh - 2, 3]); }
  return {l: Math.min(x - R, lx0), r: Math.max(x + R, lx0 + lw)}; }

// Point Grey
var pointgrey_C = {
  L: {glow: 'rgba(255,252,240,0.85)', mist: 'rgba(255,255,255,0.55)', cloud: 'rgba(255,255,255,0.85)', star: 'rgba(255,255,255,0)',
    back: '#A9BCD0', backSnow: '#EEF3F9', mtn: '#6E8C9C', mtnShade: '#5A7787', snow: '#FAFCFF', forest: '#4A6B62', shore: '#2F4D44', city: '#C9CED2', water2: 'rgba(255,255,255,0.35)',
    hull: '#3A4250', hullRed: '#A2392E', cabin: '#F4F2EC', fir: '#2D4A3C', firShade: 'rgba(14,30,24,0.35)',
    lawn: '#83AF5C', lawnFar: '#79A656', path: '#DCD4C3', pathLine: 'rgba(120,104,84,0.35)', curb: '#B7AC98', hedge: 'rgba(40,74,30,0.32)',
    stone: '#CFC8B8', lit: '#E2DCCD', shade: '#ABA391', deep: '#6E675A', joint: 'rgba(110,96,74,0.22)', trace: '#E8E2D4', win: '#435468', winLit: '#435468',
    glass: '#9CC0D6', glassD: '#7AA4C0', roof: '#5A6470', conc: '#C9C4BA', cshade: '#A6A197', cdark: '#5C5A56', clock: '#F7F3E8', hands: '#2A2E36',
    zinc: '#A4AEB8', zlite: 'rgba(255,255,255,0.28)', zshade: 'rgba(30,44,60,0.2)', zcap: '#6A747E', glass2: '#9CC0D6',
    fwater: '#86C0DA', fstone: '#CFC7B5', fshade: '#A59B88', spray: 'rgba(255,255,255,0.9)',
    cairn: '#C93A2E', clite: 'rgba(255,255,255,0.22)', cpaint: '#F3C433', cbase: '#9A9384',
    trunk: '#5B4537', tshade: 'rgba(30,20,14,0.35)', crown: '#B8432C', lite: '#DD7434', dark: 'rgba(96,22,18,0.35)', gold: '#EDB040',
    crown2: '#B04A2E', lite2: '#D68236', post: '#2C3440', lampG: '#F3EEDD', rose: '#E8628E', bush: '#3F6B3A', ski: 'rgba(255,255,255,0)'},
  D: {glow: 'rgba(120,140,220,0.16)', mist: 'rgba(120,150,210,0.12)', cloud: 'rgba(110,130,190,0.35)', star: 'rgba(255,250,235,0.85)',
    back: '#25335A', backSnow: '#4A5E8A', mtn: '#1A2645', mtnShade: '#141E38', snow: '#8A9CC4', forest: '#121D33', shore: '#0B1426', city: '#FFD98A', water2: 'rgba(160,190,255,0.12)',
    hull: '#161C28', hullRed: '#4A1C1C', cabin: '#5A6070', fir: '#0C1A1A', firShade: 'rgba(0,0,0,0.35)',
    lawn: '#22402C', lawnFar: '#1E3828', path: '#4A4E5C', pathLine: 'rgba(10,10,20,0.4)', curb: '#3A3E4A', hedge: 'rgba(0,8,4,0.35)',
    stone: '#5C5966', lit: '#6C6976', shade: '#45434F', deep: '#24232C', joint: 'rgba(10,8,20,0.25)', trace: '#77737F', win: '#262C42', winLit: '#F2B866',
    glass: '#263A5E', glassD: '#1C2C4A', roof: '#1A1D26', conc: '#565A68', cshade: '#424653', cdark: '#1E2029', clock: '#FFF0C4', hands: '#1A1A22',
    zinc: '#3E4656', zlite: 'rgba(160,180,220,0.12)', zshade: 'rgba(0,0,10,0.3)', zcap: '#22262F', glass2: '#7A5E3A',
    fwater: '#203C62', fstone: '#4E5260', fshade: '#383B47', spray: 'rgba(200,220,255,0.6)',
    cairn: '#7A2A28', clite: 'rgba(255,255,255,0.08)', cpaint: '#8A7030', cbase: '#3A3C46',
    trunk: '#2A2024', tshade: 'rgba(0,0,0,0.4)', crown: '#5C2A30', lite: '#7A3A34', dark: 'rgba(10,4,12,0.4)', gold: '#9A6A30',
    crown2: '#56303A', lite2: '#74443A', post: '#14171F', lampG: '#FFE3A0', rose: '#8A3A58', bush: '#14281A', ski: 'rgba(255,246,220,0.9)'}
};
SCENES.pointgrey = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(14), bg = Lay(0.7), mid = Lay(0), near = Lay(0), C = pointgrey_C[dk ? 'D' : 'L'], k, x;
  var S = ph ? 0.62 : Math.max(0.6, Math.min(1.1, H / 820)), hz = H * (ph ? 0.41 : 0.44), gy = H * (ph ? 0.5 : 0.545), cx = W * 0.5;
  var sky = dk ? 'linear-gradient(180deg,#0A1330 0%,#1B2652 50%,#3C3A66 100%)' : 'linear-gradient(180deg,#9FCAEA 0%,#D6E8F3 52%,#F1EEE2 100%)';
  var sea = dk ? 'linear-gradient(180deg,#1A2B50 0%,#0F1D3A 40%,#0A1428 100%)' : 'linear-gradient(180deg,#7FB0CC 0%,#4F8DB2 30%,#3F7DA4 100%)';
  // the mall: its half-width at height y; t is how near a point on the ground is (0 at the far end, 1 at the bottom)
  var depth = function (yy) { return Math.max(0, (yy - gy) / (H - gy)); }, hw = function (yy) { return W * 0.012 + W * (ph ? 0.3 : 0.17) * depth(yy); };
  var yOf = function (t) { return gy + (H - gy) * t; };
  var R = [], M = [], N = [];

  // -- sky
  add(far, 'a', pointgrey_e(cx, hz - H * 0.12, W * 0.8, H * 0.1), C.glow);
  add(far, 'b', pointgrey_e(W * 0.25, hz - H * 0.07, W * 0.4, H * 0.02) + pointgrey_e(W * 0.8, hz - H * 0.09, W * 0.35, H * 0.018), C.mist);
  if (!dk) { var cl = ''; [[0.14, 0.09, 1], [0.48, 0.05, 0.75], [0.84, 0.13, 0.95]].forEach(function (c) { var x0 = W * c[0], y0 = H * c[1], s = c[2] * (ph ? 0.55 : 1); cl += pointgrey_e(x0, y0, 92 * s, 15 * s) + pointgrey_c(x0 - 30 * s, y0 - 9 * s, 26 * s) + pointgrey_c(x0 + 22 * s, y0 - 13 * s, 30 * s); }); add(far, 'c', cl, C.cloud); }
  else { var st = ''; for (k = 0; k < (ph ? 40 : 90); k++) st += pointgrey_c(rnd() * W, rnd() * hz * 0.75, 0.5 + rnd() * 1.1); R.push([st + pointgrey_c(W * 0.8, H * 0.12, 15 * S), C.star]);
    add(far, 'c', pointgrey_c(W * 0.8, H * 0.12, 70 * S), 'rgba(255,240,200,0.14)'); }

  // -- the North Shore mountains across the water
  var mh = ph ? 0.7 : 1;
  var BACK = [[-0.1, 0.12], [0.08, 0.2], [0.24, 0.16], [0.4, 0.23], [0.56, 0.18], [0.7, 0.25], [0.86, 0.19], [1.1, 0.14]];
  var FRONT = ph ? [[-0.1, 0.09], [0.05, 0.15], [0.2, 0.12], [0.36, 0.17], [0.52, 0.13], [0.68, 0.18], [0.84, 0.14], [1.1, 0.1]]
    : [[-0.06, 0.08], [0.04, 0.13], [0.14, 0.11], [0.24, 0.16], [0.33, 0.12], [0.44, 0.15], [0.55, 0.11], [0.64, 0.17], [0.74, 0.13], [0.84, 0.16], [0.95, 0.11], [1.08, 0.09]];
  function range(list, jag, dip) { var pts = [];
    list.forEach(function (q, j) { var P = [W * q[0], hz - H * q[1] * mh];
      if (j) { var A = list[j - 1], n = 6; for (k = 1; k < n; k++) { var u = k / n, bx = W * (A[0] + (q[0] - A[0]) * u), sag = Math.sin(u * Math.PI) * H * Math.min(A[1], q[1]) * dip * mh;
          pts.push([bx, hz - H * (A[1] + (q[1] - A[1]) * u) * mh + sag + (rnd() - 0.5) * jag * S]); } }
      pts.push(P); });
    return pts; }
  var back = range(BACK, 6, 0.35), front = range(FRONT, 7, 0.4);
  R.push([pointgrey_pg(back.concat([[back[back.length - 1][0], hz + 4], [back[0][0], hz + 4]])), C.back]);
  var bsn = ''; BACK.forEach(function (q) { if (q[1] < 0.18) return; var px = W * q[0], py = hz - H * q[1] * mh, d = H * q[1] * mh * 0.22;
    bsn += pointgrey_pg([[px, py], [px + d * 1.2, py + d], [px + d * 0.6, py + d * 0.8], [px + d * 0.1, py + d * 1.15], [px - d * 0.4, py + d * 0.75], [px - d * 1.1, py + d]]); });
  // the twin rock spires on the high ridge
  var tw = W * 0.7, tt = hz - H * 0.25 * mh - 4 * S;
  bsn += pointgrey_pg([[tw - 14 * S, tt + 18 * S], [tw - 11 * S, tt + 4 * S], [tw - 7 * S, tt - 4 * S], [tw - 3 * S, tt + 6 * S], [tw - 1 * S, tt + 18 * S]]) + pointgrey_pg([[tw + 2 * S, tt + 18 * S], [tw + 5 * S, tt + 2 * S], [tw + 9 * S, tt - 6 * S], [tw + 13 * S, tt + 4 * S], [tw + 16 * S, tt + 18 * S]]);
  R.push([bsn, C.backSnow]);
  R.push([pointgrey_pg(front.concat([[front[front.length - 1][0], hz + 4], [front[0][0], hz + 4]])), C.mtn]);
  var shd = '', snw = '';
  FRONT.forEach(function (q, j) { var px = W * q[0], py = hz - H * q[1] * mh, hh = hz - py; if (j === 0 || j === FRONT.length - 1) return;
    shd += pointgrey_pg([[px, py], [px + hh * 1.3, hz + 4], [px + hh * 0.2, hz + 4]]);
    if (q[1] >= 0.15) { var d = hh * 0.16; snw += pointgrey_pg([[px, py], [px + d * 1.3, py + d], [px + d * 0.5, py + d * 0.7], [px, py + d * 1.2], [px - d * 0.6, py + d * 0.8], [px - d * 1.2, py + d]]); } });
  R.push([shd, C.mtnShade], [snw, C.snow]);
  var fo = [[-20, hz + 4]]; for (x = -20; x <= W + 20; x += ph ? 4 : 5) { var fh = H * (ph ? 0.022 : 0.03) * (0.7 + 0.5 * Math.sin(x / 70 + 1) * Math.sin(x / 29)) + 3 + rnd() * 4 * S; fo.push([x - 2, hz - fh * 0.5], [x, hz - fh]); }
  fo.push([W + 20, hz + 4]); R.push([pointgrey_pg(fo), C.forest], [pointgrey_r(-20, hz - 2, W + 40, 4), C.shore]);
  if (dk) { var sk = '', ct = '';
    // lit ski runs fanning down two slopes from a lodge near the top, and the far shore's lights
    [[ph ? 0.22 : 0.24, 0.13], [ph ? 0.72 : 0.64, 0.15]].forEach(function (q, j) { var x0 = W * q[0], top = hz - H * q[1] * mh * 0.78, bot = hz - H * 0.025;
      sk += pointgrey_r(x0 - 4 * S, top - 2, 8 * S, 2.4);
      for (k = 0; k < 3; k++) { var dx = (k - 1) * (18 + j * 6) * S; for (var u = 1; u <= 9; u++) { var f = u / 9, wob = Math.sin(f * 5 + k * 2) * 4 * S; sk += pointgrey_c(x0 + dx * f + wob * f, top + (bot - top) * f, 0.8 + (1 - f) * 0.3); } } });
    for (x = 4; x < W; x += 3 + rnd() * 9) ct += pointgrey_c(x, hz - 1 - rnd() * 3, 0.6 + rnd() * 0.6);
    R.push([sk, C.ski], [ct, C.city]); }
  // -- the water: glints and two ships at anchor
  var gl = ''; for (k = 0; k < (ph ? 14 : 30); k++) gl += pointgrey_r(rnd() * W, hz + 6 + rnd() * (gy - hz - 10), 6 + rnd() * 18 * S, 0.9);
  var ships = [[ph ? 0.3 : 0.36, 0.38, 1], [ph ? 0.12 : 0.52, 0.2, 0.7]], hullD = '', redD = '', cab = '';
  ships.forEach(function (s) { var sx = W * s[0], sy = hz + (gy - hz) * s[1], L = (ph ? 46 : 70) * S * s[2], h = L * 0.09;
    hullD += pointgrey_pg([[sx - L / 2, sy - h], [sx + L / 2, sy - h], [sx + L * 0.45, sy], [sx - L * 0.47, sy]]);
    redD += pointgrey_pg([[sx - L * 0.47, sy - h * 0.25], [sx + L * 0.46, sy - h * 0.25], [sx + L * 0.45, sy], [sx - L * 0.47, sy]]);
    cab += pointgrey_r(sx + L * 0.28, sy - h * 3.2, L * 0.12, h * 2.3) + pointgrey_r(sx + L * 0.25, sy - h * 1.6, L * 0.18, h * 0.7);
    for (k = 0; k < 4; k++) cab += pointgrey_r(sx - L * 0.4 + k * L * 0.15, sy - h * 1.9, L * 0.12, h * 0.95); });
  R.push([gl, C.water2], [hullD, C.hull], [redD, C.hullRed], [cab, C.cabin]);
  pointgrey_paint(bg, R);

  // -- the forest at the cliff edge, the vista open down the mall
  var firs = '', fsh = '';
  for (x = -10; x < W + 10; x += (ph ? 11 : 16) * S * (0.7 + rnd() * 0.6)) { if (Math.abs(x - cx) < W * (ph ? 0.14 : 0.12)) continue;
    var fhh = H * (ph ? 0.06 : 0.075) * (0.6 + rnd() * 0.6) * (Math.abs(x - cx) < W * 0.2 ? 0.7 : 1);
    firs += pointgrey_pg(pointgrey_firPts(x, gy + 3, fhh, fhh * 0.2, 7, rnd)); fsh += pointgrey_pg([[x, gy + 3], [x, gy - fhh * 0.95], [x + fhh * 0.12, gy - fhh * 0.3], [x + fhh * 0.2, gy + 3]]); }
  M.push([firs, C.fir], [fsh, C.firShade]);
  // -- the lawns, mown in stripes, and the mall
  M.push([pointgrey_r(-20, gy - 1, W + 40, H - gy + 30), C.lawnFar]);
  var stripes = '';
  [-1, 1].forEach(function (sd) { for (k = 0; k < 7; k++) { var a0 = 0.35 + k * 0.5, a1 = a0 + 0.25, f = W * 0.24 * (ph ? 0.6 : 1);
    stripes += pointgrey_pg([[cx + sd * (hw(gy) + 6 + k * 14), gy], [cx + sd * (hw(gy) + 13 + k * 14), gy], [cx + sd * (hw(H) + f * a1), H + 30], [cx + sd * (hw(H) + f * a0), H + 30]]); } });
  M.push([stripes, C.lawn]);
  M.push([pointgrey_pg([[cx - hw(gy) - 3, gy], [cx + hw(gy) + 3, gy], [cx + hw(H + 30) * 1.06, H + 30], [cx - hw(H + 30) * 1.06, H + 30]]) + pointgrey_e(cx, gy + 2, W * 0.05, H * 0.008), C.curb]);
  M.push([pointgrey_pg([[cx - hw(gy), gy], [cx + hw(gy), gy], [cx + hw(H + 30), H + 30], [cx - hw(H + 30), H + 30]]), C.path]);
  var pl = ''; for (k = 1; k < 26; k++) { var yy = yOf(1 / (1 + k * 0.32)); pl += seg(cx - hw(yy), yy, cx + hw(yy), yy); }
  stk(mid, 's', pl + seg(cx, gy, cx, H + 30), C.pathLine, 1);
  // the flagpole on the lookout at the end of the mall
  var fpH = H * (ph ? 0.08 : 0.1), flag = {x: cx + 1, y: gy - fpH + 2, w: 18 * S, h: 9 * S};
  stk(mid, 't', seg(cx, gy + 2, cx, gy - fpH), C.hands, 1.6);
  if (!ANIM) M.push([pointgrey_r(flag.x, flag.y, flag.w * 0.25, flag.h) + pointgrey_r(flag.x + flag.w * 0.75, flag.y, flag.w * 0.25, flag.h), dk ? '#A8241A' : '#D52B1E'], [pointgrey_r(flag.x + flag.w * 0.25, flag.y, flag.w * 0.5, flag.h), dk ? '#C8C8D0' : '#FFFFFF']);

  // -- the buildings
  var B = {}, wins = []; ['bconc', 'bshade', 'glass', 'glassD', 'roof', 'stone', 'lit', 'shade', 'deep', 'joint', 'win', 'winLit', 'trace', 'conc', 'cdark', 'cshade', 'clock', 'hands', 'zinc', 'zlite', 'zshade', 'glass2', 'zcap'].forEach(function (n) { B[n] = ''; });
  var u = (ph ? 0.85 : 1) * S;
  // a long modernist hall behind, left of the mall: two bands of ribbon windows over a recessed ground floor on columns
  var mbY = yOf(0.07), mx0 = ph ? -W * 0.3 : -W * 0.02, mx1 = ph ? W * 0.3 : W * 0.41, mH = 66 * u;
  B.bconc += pointgrey_r(mx0, mbY - mH, mx1 - mx0, mH * 0.72) + pointgrey_r(mx0 - 4, mbY - mH - 4 * u, mx1 - mx0 + 8, 4 * u);
  B.bshade += pointgrey_r(mx0, mbY - mH * 0.3, mx1 - mx0, mH * 0.3);
  for (k = 0; k < 2; k++) { var by = mbY - mH * (0.86 - k * 0.3); B.win += pointgrey_r(mx0, by, mx1 - mx0, mH * 0.14);
    for (var w2 = 0; w2 < 14; w2++) { var wx = mx0 + (mx1 - mx0) * w2 / 14; B.bconc += pointgrey_r(wx - 1, by, 2, mH * 0.14); if (dk && hash(k * 13 + w2 + 40) < 0.4) wins.push([wx + 2, by + 1, (mx1 - mx0) / 14 - 4, mH * 0.14 - 2, 0]); } }
  for (k = 0; k <= 16; k++) B.bconc += pointgrey_r(mx0 + (mx1 - mx0) * k / 16 - 2 * u, mbY - mH * 0.3, 4 * u, mH * 0.3);
  // the library, right of the mall, and modern glass wings behind it
  var lbY = yOf(ph ? 0.11 : 0.1), lx = ph ? W * 0.78 : W * 0.77, lu = (ph ? 0.72 : 1) * S;
  var gx0 = lx + (56 + 104) * lu - 20 * lu, gw = W - gx0 + 20, gh = 92 * lu;
  B.glass += pointgrey_r(gx0, lbY - gh, gw, gh) + pointgrey_r(lx - 60 * lu, lbY - 140 * lu, 120 * lu, 30 * lu);
  B.glassD += pointgrey_pg([[gx0, lbY - gh], [gx0 + gw * 0.25, lbY - gh], [gx0 + gw * 0.1, lbY], [gx0, lbY]]);
  for (k = 0; k < 10; k++) B.roof += pointgrey_r(gx0 + gw * k / 10, lbY - gh, 1.2, gh);
  for (k = 1; k < 4; k++) B.roof += pointgrey_r(gx0, lbY - gh * k / 4, gw, 1.2);
  B.roof += pointgrey_r(gx0 - 4, lbY - gh - 5 * lu, gw + 8, 5 * lu);
  for (k = 0; k < 10; k++) for (var q = 0; q < 4; q++) if (dk && hash(k * 7 + q * 3 + 1) < 0.24) wins.push([gx0 + gw * k / 10 + 3, lbY - gh * (q + 1) / 4 + 3, gw / 10 - 6, gh / 4 - 6, 1]);
  var lib = pointgrey_library(B, lx, lbY, lu, dk, wins);
  // the clock tower, standing in the garden in front of the library
  var ctX = ph ? W * 0.56 : W * 0.6, ctY = yOf(ph ? 0.2 : 0.15), ctW = 30 * u, ctH = (ph ? 250 : 300) * u;
  var clock = pointgrey_tower(B, ctX, ctY, ctW, ctH, u, !!ANIM);
  // the concert hall's zinc drum, left of the mall
  var drX = ph ? W * 0.14 : W * 0.2, drY = yOf(ph ? 0.16 : 0.13), drm = pointgrey_drum(B, drX, drY, (ph ? 64 : 84) * u, (ph ? 96 : 116) * u, u, 1, dk, wins);
  // (the library draws its own lit windows; the hall's ribbon windows, the glass wing's and the lobby's are lit here)
  wins.forEach(function (w) { if (w[4] === 1 || w[4] === 3 || (w[4] === 0 && w[0] < cx)) B.winLit += pointgrey_r(w[0], w[1], w[2], w[3]); });
  M.push([B.bconc, C.conc], [B.bshade, C.cshade], [B.glass, C.glass], [B.glassD, C.glassD], [B.roof, C.roof], [B.stone, C.stone], [B.lit, C.lit], [B.shade, C.shade], [B.deep, C.deep], [B.joint, C.joint],
    [B.win, C.win], [B.winLit, C.winLit], [B.trace, C.trace], [B.conc, C.conc], [B.cdark, C.cdark], [B.cshade, C.cshade], [B.clock, C.clock], [B.hands, C.hands],
    [B.zinc, C.zinc], [B.zlite, C.zlite], [B.zshade, C.zshade], [B.glass2, C.glass2], [B.zcap, C.zcap]);
  pointgrey_paint(mid, M);

  // -- the near ground: the fountain on the mall, the red oaks down both sides with lamps between them, a painted cairn, a bench, roses
  var fy = yOf(ph ? 0.36 : 0.4), frx = hw(fy) * 1.25, fry = frx * 0.24, fu = depth(fy) * (ph ? 1.4 : 2.2) * S, fnt = '', fst = '', fsh2 = '', fw = '';
  fsh2 += pointgrey_e(cx, fy + 5 * fu, frx + 6 * fu, fry + 3 * fu);
  fst += pointgrey_e(cx, fy, frx + 6 * fu, fry + 3 * fu);
  fw += pointgrey_e(cx, fy, frx, fry);
  fsh2 += pointgrey_r(cx - 7 * fu, fy - 22 * fu, 14 * fu, 22 * fu) + pointgrey_e(cx, fy - 20 * fu, 28 * fu, 6 * fu);
  fst += pointgrey_r(cx - 5 * fu, fy - 22 * fu, 6 * fu, 22 * fu) + pointgrey_e(cx, fy - 22 * fu, 28 * fu, 5.5 * fu) + pointgrey_r(cx - 3 * fu, fy - 34 * fu, 6 * fu, 12 * fu) + pointgrey_e(cx, fy - 34 * fu, 12 * fu, 2.6 * fu);
  var spray = ''; if (!ANIM) { spray += seg(cx, fy - 34 * fu, cx, fy - 70 * fu); for (k = -3; k <= 3; k++) if (k) { var ex = cx + k * 9 * fu, mx = cx + k * 4 * fu; spray += 'M' + PT(cx, fy - 66 * fu) + ' Q' + PT(mx, fy - 80 * fu) + ' ' + PT(ex, fy - 22 * fu) + ' '; } }
  stk(near, 't', spray, C.spray, Math.max(1, 1.4 * fu / 2));
  var oaksN = {trunk: '', tshade: '', crown: '', lite: '', dark: '', gold: ''}, oaksF = {trunk: '', tshade: '', crown: '', lite: '', dark: '', gold: ''}, lampO = {post: '', lampG: ''}, oaks = [], lamps = [], hedge = '';
  var rowT = []; for (k = 0; k < 14; k++) { var tz = 1 / (1 + (k + (ph ? 0.9 : 0.75)) * 0.55); if (tz > 0.05) rowT.push(tz); }
  rowT.forEach(function (t) { [-1, 1].forEach(function (sd) { var yy = yOf(t), off = hw(yy) + W * (ph ? 0.06 : 0.04) * t + 8 * t, xx = cx + sd * off, s = (ph ? 140 : 200) * S * t;
    if (t < (ph ? 0.3 : 0.32) && t > 0.075) return;      // the buildings stand here
    var o = t > 0.42 ? oaksN : oaksF; oaks.push(pointgrey_oak(xx, yy, s, rnd, o));
    var ly = yOf(t * 0.88); lamps.push(pointgrey_lamp(cx + sd * (hw(ly) + 3 * t), ly, (ph ? 70 : 95) * S * t * 0.88, lampO));
    hedge += pointgrey_e(xx + sd * s * 0.12, yy + 1, s * 0.42, s * 0.07); }); });
  var leaves = '';
  oaks.forEach(function (o, j) { var n = Math.round(o[2] / 6); for (k = 0; k < n; k++) { var a = hash(j * 31 + k) * 6.28, d = o[2] * (0.4 + hash(j * 17 + k) * 1.1), lx2 = o[0] + Math.cos(a) * d * 1.3, ly2 = o[1] + o[2] * 1.62 + Math.sin(a) * d * 0.18, r2 = Math.max(0.8, o[2] * 0.035);
      if (Math.abs(lx2 - cx) > hw(ly2) - 2) leaves += pointgrey_e(lx2, ly2, r2 * 1.3, r2 * 0.6); } });
  // the cairn: a stone cairn under a fresh coat of red paint, as the engineering students leave it
  var cnX = ph ? W * 0.13 : W * 0.24, cnY = H * (ph ? 0.9 : 0.88), cs = (ph ? 0.75 : 1.05) * S, cairn = '', clite = '', cpaint = '';
  var cP = [[-34, 0], [-33, -8], [-29, -12], [-30, -20], [-25, -26], [-24, -35], [-18, -40], [-16, -50], [-9, -55], [-6, -62], [3, -63], [9, -57], [15, -52], [17, -43], [23, -38], [24, -29], [29, -24], [29, -14], [33, -9], [34, 0]].map(function (p) { return [cnX + p[0] * cs, cnY + p[1] * cs]; });
  cairn += pointgrey_pg(cP);
  clite += pointgrey_pg([[cnX - 30 * cs, cnY], [cnX - 27 * cs, cnY - 18 * cs], [cnX - 22 * cs, cnY - 36 * cs], [cnX - 14 * cs, cnY - 52 * cs], [cnX - 5 * cs, cnY - 61 * cs], [cnX - 8 * cs, cnY - 40 * cs], [cnX - 14 * cs, cnY]]);
  for (k = 0; k < 5; k++) { var ry2 = cnY - (10 + k * 10) * cs; clite += pointgrey_r(cnX - (26 - k * 4) * cs, ry2, (52 - k * 8) * cs, 1.2 * cs); }
  cpaint += pointgrey_pg([[cnX - 26 * cs, cnY - 24 * cs], [cnX + 25 * cs, cnY - 26 * cs], [cnX + 24 * cs, cnY - 20 * cs], [cnX + 20 * cs, cnY - 20 * cs], [cnX + 19 * cs, cnY - 14 * cs], [cnX + 16 * cs, cnY - 20 * cs], [cnX - 4 * cs, cnY - 19 * cs], [cnX - 6 * cs, cnY - 12 * cs], [cnX - 8 * cs, cnY - 19 * cs], [cnX - 27 * cs, cnY - 18 * cs]]);
  var cbase = pointgrey_e(cnX, cnY + 1, 36 * cs, 6 * cs);
  // a bench and a bed of roses
  var bnX = ph ? W * 0.4 : W * 0.08, bnY = H * 0.95, bs = (ph ? 0.7 : 1.1) * S, bench = '';
  if (!ph) { bench += pointgrey_r(bnX - 42 * bs, bnY - 22 * bs, 84 * bs, 5 * bs) + pointgrey_r(bnX - 42 * bs, bnY - 34 * bs, 84 * bs, 5 * bs) + pointgrey_r(bnX - 42 * bs, bnY - 28 * bs, 84 * bs, 3 * bs);
    bench += pointgrey_r(bnX - 38 * bs, bnY - 20 * bs, 4 * bs, 20 * bs) + pointgrey_r(bnX + 34 * bs, bnY - 20 * bs, 4 * bs, 20 * bs) + pointgrey_r(bnX - 30 * bs, bnY - 34 * bs, 3 * bs, 14 * bs) + pointgrey_r(bnX + 27 * bs, bnY - 34 * bs, 3 * bs, 14 * bs); }
  var rbX = ph ? W * 0.9 : W * 0.88, rbY = H * 0.97, rs = (ph ? 0.8 : 1.2) * S, bush = '', rose = '';
  for (k = 0; k < 7; k++) { var bx = rbX + (k - 3) * 26 * rs, byy = rbY - (3 - Math.abs(k - 3)) * 3 * rs; bush += pointgrey_e(bx, byy, 22 * rs, 18 * rs);
    for (q = 0; q < 4; q++) rose += pointgrey_c(bx + (rnd() - 0.5) * 30 * rs, byy - 4 * rs - rnd() * 14 * rs, 4 * rs); }
  N.push([hedge, C.hedge], [leaves, C.lite], [fsh2, C.fshade], [fst, C.fstone], [fw, C.fwater], [cbase, C.cbase], [cairn, C.cairn], [cpaint, C.cpaint], [clite, C.clite],
    [oaksF.trunk + oaksN.trunk, C.trunk], [oaksF.crown, C.crown2], [oaksF.lite, C.lite2], [oaksN.crown, C.crown], [oaksN.lite, C.lite], [oaksN.dark + oaksF.dark + oaksN.tshade + oaksF.tshade, C.dark], [oaksN.gold + oaksF.gold, C.gold],
    [bush, C.bush], [rose, C.rose], [lampO.post + bench, C.post], [lampO.lampG, C.lampG]);
  pointgrey_paint(near, N);
  if (ANIM) {
    ANIM.C = C; ANIM.S = S; ANIM.hz = hz; ANIM.gy = gy; ANIM.ph = ph; ANIM.clock = clock; ANIM.flag = flag; ANIM.wins = wins; ANIM.lamps = lamps; ANIM.oaks = oaks;
    ANIM.mall = {cx: cx, gy: gy, H: H, w0: W * 0.012, w1: W * (ph ? 0.3 : 0.17)}; ANIM.ships = ships.map(function (s) { return [W * s[0], hz + (gy - hz) * s[1]]; });
    ANIM.tower = [ctX, ctY - ctH, ctW]; ANIM.fountain = {x: cx, y: fy, rx: frx, ry: fry, u: fu}; ANIM.lib = lib; ANIM.drum = drm;
  }
  return {sky: sky, far: far, refl: bg, mid: mid, near: near, band: {top: hz, bg: sea}};
};
