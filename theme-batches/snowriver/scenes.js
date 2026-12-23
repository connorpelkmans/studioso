// -- batch snowriver
function snowriver_area(p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return s; }
function snowriver_pg(p) { return poly(snowriver_area(p) < 0 ? p.slice().reverse() : p); }
function snowriver_e(x, y, rx, ry) { return 'M' + PT(x - rx, y) + ' a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(2 * rx) + ' 0 a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(-2 * rx) + ' 0 Z '; }
// y of a polyline (sorted by x) at x
function snowriver_yAt(pts, x) { if (x <= pts[0][0]) return pts[0][1]; for (var i = 1; i < pts.length; i++) if (pts[i][0] >= x) { var a = pts[i - 1], b = pts[i], f = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * f; } return pts[pts.length - 1][1]; }
function snowriver_ss(u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }
// a fir: narrow drooping tiers standing on (x, y), h tall, w its half-width at the bottom
function snowriver_firPts(x, y, h, w, n) {
  var Lp = [], Rp = [], st = h * 0.86 / n, k;
  Lp.push([x - w * 0.08, y + 1]); Rp.push([x + w * 0.08, y + 1]);
  for (k = 0; k < n; k++) { var yb = y - h * 0.08 - k * st, f = 1 - k / n, wk = w * Math.pow(f, 0.85) * (k % 2 ? 0.88 : 1);
    Lp.push([x - wk, yb + st * 0.3], [x - wk * 0.3, yb - st * 0.45]); Rp.push([x + wk, yb + st * 0.3], [x + wk * 0.3, yb - st * 0.45]); }
  return Lp.concat([[x, y - h]], Rp.reverse()); }
function snowriver_fir(x, y, h, w, n) { return snowriver_pg(snowriver_firPts(x, y, h, w, n)); }
// a small far fir in two strokes of colour: its shadowed shape, and the snow-lit left side and cap
function snowriver_hillFir(x, y, h, w) { return poly([[x, y - h], [x + w * 0.5, y - h * 0.5], [x + w * 0.22, y - h * 0.48], [x + w, y], [x - w, y], [x - w * 0.22, y - h * 0.48], [x - w * 0.5, y - h * 0.5]]); }
function snowriver_hillFirSnow(x, y, h, w) { return poly([[x, y - h], [x - w * 0.5, y - h * 0.5], [x - w * 0.3, y - h * 0.44], [x - w * 0.75, y - h * 0.08], [x - w * 0.42, y - h * 0.14], [x - w * 0.05, y - h * 0.5], [x + w * 0.16, y - h * 0.6]]); }
// a ragged blob, for the haze of fine twigs in a bare crown
function snowriver_blobP(x, y, rx, ry, rnd) { var p = []; for (var i = 0; i < 14; i++) { var t = i / 14 * Math.PI * 2, r = 0.72 + rnd() * 0.36; p.push([x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r]); } return snowriver_pg(p); }
// the snow lying on top of each tier of a fir, and a cap on its tip
function snowriver_firSnow(x, y, h, w, n, amt) {
  var o = '', st = h * 0.86 / n, k, a = amt || 1;
  for (k = 0; k < n; k++) { var yb = y - h * 0.08 - k * st, f = 1 - k / n, wk = w * Math.pow(f, 0.85) * (k % 2 ? 0.88 : 1), d = st * 0.22 * a;
    o += snowriver_pg([[x - wk * 0.3, yb - st * 0.45], [x - wk * 0.98, yb + st * 0.28], [x - wk * 0.72, yb + st * 0.24 + d * 0.4], [x - wk * 0.3, yb - st * 0.45 + d]]);
    o += snowriver_pg([[x + wk * 0.3, yb - st * 0.45], [x + wk * 0.98, yb + st * 0.28], [x + wk * 0.72, yb + st * 0.24 + d * 0.4], [x + wk * 0.3, yb - st * 0.45 + d]]); }
  o += snowriver_pg([[x, y - h + st * 0.08], [x + w * 0.09, y - h + st * 0.6], [x, y - h + st * 0.48], [x - w * 0.09, y - h + st * 0.6]]);
  return o; }
// a bare cottonwood: tapered limbs (filled), fine twigs (stroked) and the haze of its crown
function snowriver_bare(x, y, h, rnd, out) {
  var lean = (rnd() - 0.5) * 0.16;
  function br(x0, y0, ang, len, wid, depth) {
    var x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len, w1 = wid * 0.62, nx = -Math.sin(ang), ny = Math.cos(ang);
    if (depth >= 3) out.limb += snowriver_pg([[x0 + nx * wid / 2, y0 + ny * wid / 2], [x1 + nx * w1 / 2, y1 + ny * w1 / 2], [x1 - nx * w1 / 2, y1 - ny * w1 / 2], [x0 - nx * wid / 2, y0 - ny * wid / 2]]);
    else if (depth >= 2) out.br += seg(x0, y0, x1, y1); else out.twig += 'M' + PT(x0, y0) + ' l' + n1(x1 - x0) + ' ' + n1(y1 - y0) + ' ';
    if (depth <= 0) { var a2 = ang + (rnd() - 0.5) * 0.9, l2 = len * (0.5 + rnd() * 0.4); out.twig += 'l' + n1(Math.cos(a2) * l2) + ' ' + n1(Math.sin(a2) * l2) + ' '; return; }
    var nb = depth === 4 ? 3 : rnd() < 0.2 ? 3 : 2, spread = (depth === 4 ? 0.3 : 0.36) + rnd() * 0.2;
    for (var i = 0; i < nb; i++) { var t = nb === 2 ? (i ? 1 : -1) : i - 1, a = ang + t * spread + (rnd() - 0.5) * 0.22;
      a = a + (-Math.PI / 2 - a) * 0.22; br(x1, y1, a, len * (0.72 + rnd() * 0.14), w1, depth - 1); } }
  var tw = Math.max(2, h * 0.034);
  br(x, y + 2, -Math.PI / 2 + lean, h * 0.27, tw, 4);
  out.crown.push([x + lean * h * 0.6, y - h * 0.62, h * (0.26 + rnd() * 0.08), h * 0.3]);
}

var snowriver_C = {
  L: {glow: 'rgba(246,248,250,0.55)', hill: '#98A3AD', hillSnow: '#E4E9EE', fir1: '#46545D', fir2: '#53616A', firSnow: '#F1F4F7',
    fog: 'rgba(222,228,234,0.88)', fogLow: 'rgba(226,231,236,0.74)', reflDark: 'rgba(58,54,70,0.5)', reflSky: 'rgba(222,229,236,0.42)', reflCab: 'rgba(200,140,80,0.22)', reflSnow: 'rgba(255,255,255,0.16)', moon: 'rgba(0,0,0,0)',
    haze: 'rgba(124,116,136,0.24)', limb: '#6E6672', frost: 'rgba(248,248,252,0.3)', twig: 'rgba(96,88,104,0.6)', pine: '#3E4B4D', pineSnow: '#EEF2F5', ripple: 'rgba(236,240,245,0.4)',
    snow: '#F3F6F9', snowShade: '#C9D3DD', rock: '#5E636A', rockTop: '#E6EBF0', gap: '#3A2218', log: '#8A5234', logHi: 'rgba(214,150,98,0.55)', end: '#D9A86E', endC: '#9A6436', roof: '#3C6E5C', trim: '#5A3624', win: '#2E3644', lit: '#F7C46E', door: '#6E3E26', doorB: '#542C1A', stone: '#8C8E94', stone2: '#A9ABB0', ice: '#DDEBF6', mull: 'rgba(48,26,16,0.8)', shrub: '#3E3842', shrubTw: 'rgba(70,62,76,0.7)', grass: '#9A8466'},
  D: {glow: 'rgba(120,140,180,0.14)', hill: '#2A3448', hillSnow: '#46536E', fir1: '#121A26', fir2: '#18212E', firSnow: '#7486A2',
    fog: 'rgba(96,110,140,0.32)', fogLow: 'rgba(90,104,134,0.3)', reflDark: 'rgba(4,6,14,0.5)', reflSky: 'rgba(120,140,180,0.14)', reflCab: 'rgba(255,184,96,0.3)', reflSnow: 'rgba(160,180,215,0.14)', moon: 'rgba(200,214,240,0.3)',
    haze: 'rgba(58,62,88,0.3)', limb: '#2C2E3E', frost: 'rgba(150,166,200,0.14)', twig: 'rgba(60,64,88,0.7)', pine: '#0E151E', pineSnow: '#6A7C98', ripple: 'rgba(150,170,205,0.2)',
    snow: '#8A9AB4', snowShade: '#4A5874', rock: '#1C222C', rockTop: '#7A8AA6', gap: '#140C0A', log: '#3C2620', logHi: 'rgba(120,84,60,0.4)', end: '#6E5038', endC: '#3A2418', roof: '#1E3A32', trim: '#241612', win: '#1A1E28', lit: '#FFC66E', door: '#33201A', doorB: '#22140E', stone: '#343842', stone2: '#444854', ice: '#8EA2C2', mull: 'rgba(16,8,6,0.85)', shrub: '#14121A', shrubTw: 'rgba(30,30,44,0.8)', grass: '#4A4038'}
};
SCENES.snowriver = function (W, H, dk, rnd) {
  var ph = H > W, far = Lay(1.2), bg = Lay(ph ? 12 : 18), mid = Lay(0.7), near = Lay(0), C = snowriver_C[dk ? 'D' : 'L'], i, k, x, y;
  var S = ph ? 0.62 : Math.max(0.6, Math.min(1.1, H / 820)), hz = H * (ph ? 0.6 : 0.615);
  var sky = dk ? 'linear-gradient(180deg,#0E1524 0%,#1B2537 48%,#2C3850 100%)' : 'linear-gradient(180deg,#B4BFCB 0%,#CDD5DE 46%,#E2E7EC 100%)';
  var river = dk ? 'linear-gradient(180deg,#1E2838 0%,#172030 40%,#121A28 100%)' : 'linear-gradient(180deg,#8C97A2 0%,#7D8893 34%,#6C7781 72%,#737E88 100%)';
  // the far bank's waterline, a little lower on the right
  var wl = function (xx) { return hz + (xx / W - 0.5) * H * 0.022 + Math.sin(xx / 61) * 1.4 + Math.sin(xx / 23) * 0.6; };
  var WL = []; for (x = -40; x <= W + 40; x += 8) WL.push([x, wl(x)]);
  var bank = function (xx) { return wl(xx) - (9 + Math.sin(xx / 37) * 3 + Math.sin(xx / 11) * 1.2) * S; };
  // the hill: rises from the mist on the left to a rounded top near the right edge
  var x0 = W * (ph ? -0.1 : 0.24), x1 = W * (ph ? 0.86 : 0.84), yTop = H * (ph ? 0.33 : 0.27), yLow = hz - H * 0.07;
  var ridgeY = function (xx) { var u = (xx - x0) / (x1 - x0), b = yLow - (yLow - yTop) * snowriver_ss(u * 1.04);
    if (xx > x1) b += (xx - x1) / W * H * 0.08; return b + Math.sin(xx / 29) * 2.2 * S + Math.sin(xx / 9) * 1.1 * S; };
  var RG = []; for (x = x0 - 60; x <= W + 60; x += 6) RG.push([x, ridgeY(x)]);


  var cab = {x: W * (ph ? 0.62 : 0.6), u: S * (ph ? 1.05 : 1.4)}; cab.y = bank(cab.x) + 1;
  // -- the hill, its snowy clearings and its firs
  add(far, 'c', poly(RG.concat([[W + 60, hz + 6], [x0 - 60, hz + 6]])), C.hill);
  var clear = '', f1 = '', f2 = '', fs = '', sparks = [];
  // clearings: long pale streaks running down the slope
  for (k = 0; k < (ph ? 4 : 7); k++) { var cx = x0 + (x1 - x0) * (0.25 + 0.75 * rnd()) + W * 0.05, cy = ridgeY(cx) + (hz - ridgeY(cx)) * (0.15 + rnd() * 0.4), cw = (18 + rnd() * 26) * S, chh = (30 + rnd() * 60) * S;
    clear += snowriver_pg(rotp([[-cw, -chh * 0.4], [-cw * 0.3, -chh * 0.55], [cw * 0.6, -chh * 0.2], [cw, chh * 0.3], [cw * 0.2, chh * 0.55], [-cw * 0.7, chh * 0.2]], cx, cy, -28 + rnd() * 20)); }
  add(far, 'd', clear, C.hillSnow);
  var cellW = 16 * S, cellH = 11 * S;
  spread(x0, yTop - 10, W + 40 - x0, hz - yTop, cellW, cellH, rnd, 0.9).forEach(function (p, j) {
    var top = ridgeY(p.x), dpt = (p.y - yTop) / (hz - yTop), hh = (14 + dpt * 14 + rnd() * 8) * S;
    if (p.y < top + hh * 0.35 || p.y > hz - 6 * S) return;
    // gaps here and there, more of them up in the cloud
    var thin = p.x < x0 + (x1 - x0) * 0.3 ? 0.35 : 0.12; if (rnd() < thin) return;
    var ww = hh * (0.3 + rnd() * 0.08), path = snowriver_hillFir(p.x, p.y, hh, ww);
    if (j % 3) f1 += path; else f2 += path; fs += snowriver_hillFirSnow(p.x, p.y, hh, ww);
    if (rnd() < 0.08) sparks.push([p.x, p.y - hh * 0.6]); });
  add(far, 'e', f1, C.fir1); add(far, 'f', f2, C.fir2); add(far, 'g', fs, C.firSnow);

  // -- mist over the hill, and the river's soft reflections (a strongly blurred layer)
  add(bg, 'a', snowriver_e(W * (ph ? 0.1 : 0.28), yTop - H * 0.01, W * (ph ? 0.42 : 0.26), H * 0.07) + snowriver_e(W * (ph ? -0.05 : 0.05), hz - H * 0.17, W * 0.24, H * 0.1), C.fog);
  add(bg, 'b', snowriver_e(W * 0.6, hz - H * 0.075, W * 0.6, H * 0.04) + snowriver_e(W * 0.98, yTop - H * 0.03, W * 0.16, H * 0.04), C.fogLow);
  add(bg, 'e', rect(cab.x - 34 * cab.u, wl(cab.x) + 2, 26 * cab.u, H * 0.05), C.reflCab);
  var rd = []; for (x = -40; x <= W + 40; x += 20) rd.push([x, wl(x) + H * (0.05 + 0.025 * Math.sin(x / 70) + 0.015 * rnd())]);
  add(bg, 'c', poly(WL.map(function (p) { return [p[0], p[1] - 2]; }).concat(rd.reverse())), C.reflDark);
  add(bg, 'd', snowriver_e(W * 0.46, hz + (H - hz) * 0.36, W * 0.62, H * 0.03), C.reflSky);
  if (dk) add(bg, 'g', snowriver_e(W * 0.24, H * 0.14, W * 0.12, H * 0.08), C.moon);
  add(bg, 'h', snowriver_e(W * 0.5, yTop - H * 0.08, W * 0.7, H * 0.1), C.glow);

  // -- the far bank: frosted cottonwoods, a stand of tall firs on the left, ripples on the river
  var bt = {limb: '', br: '', twig: '', crown: []}, haze = '', frost = '', pn = '', pns = '', plops = [];
  for (x = W * (ph ? 0.28 : 0.19) + rnd() * 20; x < W + 30; x += (ph ? 30 : 40) * S * (0.6 + rnd() * 0.9)) {
    if (rnd() < 0.18) { x += 30 * S; continue; }
    var th = H * (ph ? 0.19 : 0.25) * (0.65 + rnd() * 0.5); snowriver_bare(x, bank(x) + 1, th, rnd, bt); }
  bt.crown.forEach(function (c) { haze += snowriver_blobP(c[0], c[1], c[2], c[3], rnd); frost += snowriver_blobP(c[0] - c[2] * 0.1, c[1] - c[3] * 0.3, c[2] * 0.7, c[3] * 0.55, rnd); });
  var FIRS = ph ? [[0.03, 0.3], [0.12, 0.24], [0.2, 0.2], [0.27, 0.14]] : [[0.015, 0.34], [0.06, 0.4], [0.1, 0.3], [0.145, 0.36], [0.19, 0.25], [0.235, 0.18], [0.985, 0.2]];
  FIRS.forEach(function (q) { x = W * q[0] + (rnd() - 0.5) * 10; var hh = H * q[1] * (ph ? 0.8 : 1), ww = hh * 0.2, n = Math.max(6, Math.round(hh / (14 * S))), yb = bank(x) + 2;
    pn += snowriver_fir(x, yb, hh, ww, n); pns += snowriver_firSnow(x, yb, hh, ww, n, 0.8);
    for (k = 1; k < n - 1; k += 2) plops.push([x + (rnd() < 0.5 ? -1 : 1) * ww * (1 - k / n) * 0.7, yb - hh * 0.08 - k * hh * 0.86 / n, S]); });
  add(mid, 'a', haze, C.haze); add(mid, 'b', frost, C.frost); add(mid, 'c', bt.limb, C.limb); add(mid, 'd', pn, C.pine); add(mid, 'e', pns, C.pineSnow);
  stk(mid, 's', bt.twig, C.twig, 0.7); stk(mid, 't', bt.br, C.limb, ph ? 1.2 : 1.6);
  var rip = '';
  for (k = 0; k < (ph ? 60 : 120); k++) { var u = rnd(), ry = hz + 10 + Math.pow(u, 0.8) * (H - hz - 10), dd = (ry - hz) / (H - hz), rx = rnd() * W, rl = (5 + dd * 26) * S * (0.6 + rnd() * 0.8);
    if (ry < wl(rx) + 5) continue; rip += seg(rx, ry, rx + rl, ry) + (rnd() < 0.4 ? seg(rx + rl * 0.3, ry + 2 + dd * 3, rx + rl * 0.8, ry + 2 + dd * 3) : ''); }
  stk(far, 's', rip, C.ripple, ph ? 1 : 1.3);

  // -- the near side of the far bank: snow, rocks and the cabin
  var bk = []; for (x = -40; x <= W + 40; x += 8) bk.push([x, bank(x)]);
  var snowP = poly(bk.concat(WL.slice().reverse().map(function (p) { return [p[0], p[1] + 1]; })));
  var shade = poly(WL.map(function (p) { return [p[0], p[1] - 3 * S]; }).concat(WL.slice().reverse().map(function (p) { return [p[0], p[1] + 1.5]; })));
  var rocks = '', rockT = '';
  for (x = W * 0.04; x < W; x += (12 + rnd() * 30) * S) { if (rnd() < 0.35) continue; var rr = (3 + rnd() * 5) * S, yy = wl(x) - rr * 0.2;
    rocks += snowriver_e(x, yy, rr * 1.3, rr * 0.7); rockT += snowriver_e(x - rr * 0.15, yy - rr * 0.45, rr * 0.95, rr * 0.28); }
  var u = cab.u, cx0 = cab.x, cy0 = cab.y, k2, logs = '', logHi = '', gaps = '', ends = '', endC = '', roof = '', rsnow = '', ice = '', trim = '', winD = '', winL = '', door = '', st1 = '', st2 = '', lamp = '', doorB = '', mull = '', wins = [];
  // stacked round logs, their cut ends sticking out at the corners, carried on up into the front gable
  var LH = 4.4 * u, wallH = 30 * u, gabH = 28 * u;
  gaps += rect(cx0 - 40 * u, cy0 - wallH, 80 * u, wallH) + snowriver_pg([[cx0 - 40 * u, cy0 - wallH], [cx0, cy0 - wallH - gabH], [cx0 + 40 * u, cy0 - wallH]]);
  for (k2 = 0; k2 * LH < wallH + gabH - LH * 0.6; k2++) {
    var ly = cy0 - (k2 + 1) * LH, lh = LH * 0.9, over = k2 * LH < wallH;
    var half = over ? 40 * u : 40 * u * (1 - (cy0 - ly - LH * 0.5 - wallH) / gabH);
    if (half < 3 * u) break;
    var ext = over ? (k2 % 2 ? 3.4 : 2.2) * u : 0;
    logs += rrect(cx0 - half - ext, ly + LH * 0.05, (half + ext) * 2, lh, lh / 2); logHi += rrect(cx0 - half - ext + 1.2 * u, ly + LH * 0.2, (half + ext) * 2 - 2.4 * u, lh * 0.28, lh * 0.14);
    if (over) [-1, 1].forEach(function (sd) { var ex = cx0 + sd * (half + ext - lh * 0.45); ends += snowriver_e(ex, ly + LH * 0.5, lh * 0.5, lh * 0.5); endC += snowriver_e(ex, ly + LH * 0.5, lh * 0.16, lh * 0.16); }); }
  // a steep metal roof under a thick blanket of snow, icicles along its edges
  var rp = cy0 - wallH - gabH - 4 * u, re = cy0 - wallH + 2 * u, rw = 52 * u;
  roof += snowriver_pg([[cx0 - rw, re], [cx0, rp], [cx0 + rw, re], [cx0 + rw - 5 * u, re], [cx0, rp + 5.4 * u], [cx0 - rw + 5 * u, re]]);
  var sn = [[cx0 - rw - 2.6 * u, re + 0.6 * u], [cx0 - rw - 1.4 * u, re - 3 * u], [cx0, rp - 4.6 * u], [cx0 + rw + 1.4 * u, re - 3 * u], [cx0 + rw + 2.6 * u, re + 0.6 * u]];
  for (k2 = 0; k2 <= 10; k2++) { var fx = 1 - k2 / 10, bump = k2 % 2 ? 1.2 * u : 0; sn.push([cx0 + (rw - 1 * u) * fx, re - 1 * u - (re - rp - 5 * u) * (1 - fx) + bump]); }
  for (k2 = 9; k2 >= 0; k2--) { var fx2 = 1 - k2 / 10, bump2 = k2 % 2 ? 1.2 * u : 0; sn.push([cx0 - (rw - 1 * u) * fx2, re - 1 * u - (re - rp - 5 * u) * (1 - fx2) + bump2]); }
  rsnow += snowriver_pg(sn);
  [-1, 1].forEach(function (sd) { for (k2 = 0; k2 < 6; k2++) { var ix = cx0 + sd * (rw - 7 * u - k2 * 5.6 * u), iy = re - (re - rp - 5.4 * u) * (1 - (rw - 7 * u - k2 * 5.6 * u) / (rw - 5 * u)) + 1.2 * u, il = (2.4 + rnd() * 4) * u;
    ice += snowriver_pg([[ix - 1 * u, iy - 0.6 * u], [ix + 1 * u, iy - 0.6 * u], [ix, iy + il]]); } });
  // the porch roof across the front, on two posts
  var pr = cy0 - 18 * u;
  roof += rect(cx0 - 45 * u, pr - 1.4 * u, 90 * u, 3 * u);
  rsnow += rrect(cx0 - 46.5 * u, pr - 4.6 * u, 93 * u, 4 * u, 2 * u);
  for (k2 = 0; k2 < 14; k2++) { var ix2 = cx0 - 42 * u + k2 * 6.4 * u + rnd() * 2 * u, il2 = (1.6 + rnd() * 4.4) * u; if (Math.abs(ix2 - cx0) < 10 * u) continue; ice += snowriver_pg([[ix2 - 0.9 * u, pr + 1.4 * u], [ix2 + 0.9 * u, pr + 1.4 * u], [ix2, pr + 1.4 * u + il2]]); }
  gaps += rect(cx0 - 43.6 * u, pr + 1.6 * u, 2.4 * u, 18 * u - 1.6 * u) + rect(cx0 + 41.2 * u, pr + 1.6 * u, 2.4 * u, 18 * u - 1.6 * u) + rect(cx0 - 45 * u, cy0 - 2.4 * u, 90 * u, 2.4 * u);
  // a plank door, a lit window beside it, a dark one on the other side, and a small window up in the loft
  // the door: vertical planks held by a Z-brace, in a pale wooden frame, on a log step
  var dL = cx0 - 5.6 * u, dT = cy0 - 15 * u, dW = 11.2 * u, dB = cy0 - 2.2 * u;
  ends += rect(dL - 1.5 * u, dT - 1.5 * u, dW + 3 * u, dB - dT + 1.5 * u);
  door += rect(dL, dT, dW, dB - dT);
  mull += seg(dL + dW / 3, dT, dL + dW / 3, dB) + seg(dL + dW * 2 / 3, dT, dL + dW * 2 / 3, dB);
  doorB += rect(dL + 0.6 * u, dT + 2.2 * u, dW - 1.2 * u, 1.5 * u) + rect(dL + 0.6 * u, dB - 3.7 * u, dW - 1.2 * u, 1.5 * u)
    + snowriver_pg([[dL + 1 * u, dB - 3.7 * u], [dL + 2.6 * u, dB - 3.7 * u], [dL + dW - 1 * u, dT + 3.7 * u], [dL + dW - 2.6 * u, dT + 3.7 * u]]);
  lamp += snowriver_e(dL + dW - 1.8 * u, (dT + dB) / 2 + 0.4 * u, 0.6 * u, 0.6 * u);
  ends += rrect(dL - 3 * u, dB - 0.2 * u, dW + 6 * u, 2.4 * u, 1.2 * u); rsnow += rrect(dL - 3.4 * u, dB + 1.2 * u, dW + 6.8 * u, 1.4 * u, 0.7 * u);
  // a small lantern on a bracket beside the door
  var lx = cx0 + 10.6 * u, ly = cy0 - 11.6 * u;
  trim += rect(lx - 1.8 * u, ly - 4.6 * u, 2.8 * u, 0.7 * u) + rect(lx - 1.3 * u, ly - 4 * u, 2.6 * u, 0.9 * u) + rect(lx - 1.5 * u, ly + 1.6 * u, 3 * u, 0.9 * u);
  lamp += rect(lx - 1 * u, ly - 3.1 * u, 2 * u, 4.7 * u);
  [[cx0 - 30 * u, cy0 - 15 * u, 14 * u, 10 * u, 1, 1], [cx0 + 16 * u, cy0 - 15 * u, 14 * u, 10 * u, 0, 0], [cx0 - 5 * u, cy0 - wallH - 15 * u, 10 * u, 9 * u, 0, 1]].forEach(function (w) {
    trim += rect(w[0] - 1.6 * u, w[1] - 1.6 * u, w[2] + 3.2 * u, w[3] + 3.2 * u); rsnow += rect(w[0] - 2.2 * u, w[1] - 2.8 * u, w[2] + 4.4 * u, 1.6 * u);
    if ((dk ? w[5] : w[4])) winL += rect(w[0], w[1], w[2], w[3]); else winD += rect(w[0], w[1], w[2], w[3]);
    mull += seg(w[0] + w[2] / 2, w[1], w[0] + w[2] / 2, w[1] + w[3]) + seg(w[0], w[1] + w[3] / 2, w[0] + w[2], w[1] + w[3] / 2);
    if (dk ? w[5] : w[4]) wins.push(w); });
  // a fieldstone chimney up the right-hand wall
  var chX = cx0 + 45.5 * u, chTop = rp + 14 * u;
  gaps += rect(chX - 5 * u, chTop, 10 * u, cy0 - chTop);
  for (k2 = 0; (k2 + 1) * 4 * u < cy0 - chTop; k2++) { var sy2 = cy0 - (k2 + 0.5) * 4 * u, off = k2 % 2 ? 2.5 * u : 0, wd = 10 * u + (k2 < 3 ? (3 - k2) * 1.2 * u : 0);
    for (var q2 = -wd / 2 + off; q2 < wd / 2 - 1 * u; q2 += 5 * u) { var sw = Math.min(4.6 * u, wd / 2 - q2), st = snowriver_e(chX + q2 + sw / 2, sy2, sw / 2, 1.8 * u); if ((k2 + Math.round(q2 / u)) % 3) st1 += st; else st2 += st; } }
  rsnow += rrect(chX - 6 * u, chTop - 2.4 * u, 12 * u, 3.4 * u, 1.6 * u);
  // a woodpile under the snow by the left wall
  for (k2 = 0; k2 < 3; k2++) for (var q3 = 0; q3 < 4 - k2; q3++) { var wx = cx0 - 64 * u + q3 * 4.4 * u + k2 * 2.2 * u, wy = cy0 - 2 * u - k2 * 3.8 * u; ends += snowriver_e(wx, wy, 2.1 * u, 2.1 * u); endC += snowriver_e(wx, wy, 0.7 * u, 0.7 * u); }
  rsnow += snowriver_e(cx0 - 57.4 * u, cy0 - 11.2 * u, 8.6 * u, 2 * u);
  var chimTop = [chX, chTop - 2 * u];
  var drift = snowriver_e(cx0 - 26 * u, cy0 + 1.4 * u, 22 * u, 2 * u) + snowriver_e(cx0 + 28 * u, cy0 + 1.4 * u, 18 * u, 1.8 * u) + snowriver_e(cx0 + 46 * u, cy0 + 0.6 * u, 9 * u, 2.6 * u) + snowriver_e(cx0 - 58 * u, cy0 + 0.8 * u, 11 * u, 2.4 * u);

  // -- the near bank, bottom left: snow, a bare shrub and dry grass
  var nb = ph ? [[-10, 0.9], [0.1, 0.92], [0.24, 0.965], [0.34, 1.01]] : [[-10, 0.885], [0.06, 0.9], [0.14, 0.935], [0.2, 0.975], [0.24, 1.01]];
  var nbP = [[-20, H + 20]]; nb.forEach(function (q) { nbP.push([q[0] < 0 ? -20 : W * q[0], H * q[1]]); }); nbP.push([nbP[nbP.length - 1][0], H + 20]);
  var nbShade = snowriver_e(W * (ph ? 0.14 : 0.1), H * 0.985, W * (ph ? 0.14 : 0.08), H * 0.018);
  var shrub = '', tw = '';
  function twig(x0b, y0b, ang, len, d) { var x1b = x0b + Math.cos(ang) * len, y1b = y0b + Math.sin(ang) * len; if (d > 2) shrub += seg(x0b, y0b, x1b, y1b); else tw += seg(x0b, y0b, x1b, y1b);
    if (d <= 0) return; var nn = rnd() < 0.4 ? 3 : 2; for (var q = 0; q < nn; q++) twig(x1b, y1b, ang + (q - (nn - 1) / 2) * (0.45 + rnd() * 0.3) + (rnd() - 0.5) * 0.3, len * (0.62 + rnd() * 0.2), d - 1); }
  (ph ? [[0.03, -1.45, 0.11], [0.09, -1.75, 0.09]] : [[0.018, -1.4, 0.13], [0.05, -1.7, 0.1], [0.085, -1.9, 0.08]]).forEach(function (q) { twig(W * q[0], H * 1.01, q[1], H * q[2] * 0.6, 5); });
  var grass = ''; for (x = W * (ph ? 0.14 : 0.11); x < W * (ph ? 0.3 : 0.2); x += (12 + rnd() * 16) * S) { y = H * 0.995; for (k = 0; k < 4; k++) { var lean2 = (k - 1.5) * 5 + (rnd() - 0.5) * 6, gh = (14 + rnd() * 20) * S; grass += 'M' + PT(x + k * 2, y) + ' Q' + PT(x + k * 2 + lean2 * 0.2, y - gh * 0.6) + ' ' + PT(x + k * 2 + lean2 * S, y - gh) + ' '; } }

  add(near, 'a', shade, C.snowShade); add(near, 'b', snowP, C.snow); add(near, 'c', rocks, C.rock); add(near, 'd', rockT, C.rockTop);
  add(near, 'e', gaps, C.gap); add(near, 'f', logs, C.log); add(near, 'g', logHi, C.logHi); add(near, 'h', ends, C.end); add(near, 'i', endC, C.endC);
  add(near, 'j', roof, C.roof); add(near, 'k', st1, C.stone); add(near, 'l', st2, C.stone2); add(near, 'm', trim, C.trim); add(near, 'n', winD, C.win); add(near, 'o', winL, C.lit); add(near, 'p', door, C.door); near.F = E(); add(near, 'F', doorB, C.doorB);
  near.A = E(); near.B = E(); near.C = E(); near.D = E(); near.E = E();
  add(near, 'A', rsnow + drift, C.snow); add(near, 'B', ice, C.ice); add(near, 'C', lamp, C.lit); add(near, 'D', poly(nbP), C.snow); add(near, 'E', nbShade, C.snowShade);
  stk(near, 's', mull + tw, C.mull, 0.9); stk(near, 't', shrub + grass, C.shrub, 1.6);
  if (ANIM) {
    ANIM.C = C; ANIM.hz = hz; ANIM.S = S; ANIM.wl = WL; ANIM.ridge = RG; ANIM.yTop = yTop; ANIM.plops = plops; ANIM.sparks = sparks.concat(bk.filter(function (p, j) { return j % 9 === 4; }).map(function (p) { return [p[0], p[1] + 3]; }));
    ANIM.cab = {x: cx0, y: cy0, u: u, chim: chimTop, wins: wins, lamp: [lx, ly - 0.8 * u]};
  }
  return {sky: sky, far: far, refl: bg, mid: mid, near: near, band: {top: hz - H * 0.015, bg: river}};
};
